import {riverGoal,riverTargets,validRiverGame,pairLimit} from './river.mjs';
import {stageKind,stageMatch,tileVeil} from './stages.mjs';
import { GARDEN_RULES, gateBlocked, mechanicLabel, validMechanics } from './mechanics.mjs';
import { validGoal } from './challenge.mjs';
import { MAX_LEVELS, RULES_VERSION, validateLevel, validPlayAudit } from "./level-format.mjs";
// 规则层只处理 JSON 数据，不访问 DOM，便于迁移到 Unity 并复用测试场景。
export const VERSION = 1;
export const copy = (value) => JSON.parse(JSON.stringify(value));
export function random(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(values, rng) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
}
// 返回具体阻挡原因，UI 不再让玩家猜测是哪一侧受阻。
export function blockedReason(tiles,tile) {
  if(!tile || tile.place!=='board')return '';
  if(gateBlocked(tiles,tile))return mechanicLabel(tiles,tile);
  if(tiles.some(o=>o.place==='board'&&o.z>tile.z&&Math.abs(o.y-tile.y)<2&&Math.abs(o.x-tile.x)<2))return '上方有牌覆盖，先消除上层牌。';
  return !isFree(tiles,tile)?'左右两侧都被挡住，先打开任意一侧。':'';
}
export function isFree(tiles, tile) {
  if (!tile || tile.place !== "board" || gateBlocked(tiles,tile)) return false;
  let left = false,
    right = false;
  for (const other of tiles) {
    if (
      other.id === tile.id ||
      other.place !== "board" ||
      Math.abs(other.y - tile.y) >= 2
    )
      continue;
    const dx = other.x - tile.x;
    if (other.z > tile.z && Math.abs(dx) < 2) return false;
    if (other.z === tile.z) {
      left ||= dx === -2;
      right ||= dx === 2;
    }
  }
  return !(left && right);
}
// 点到被压牌时只标出真正挡路的牌。机关锁沿用各自的解锁线索。
export function blockingTiles(tiles,tile){
  if(!tile||tile.place!=='board'||gateBlocked(tiles,tile)||isFree(tiles,tile))return [];
  const row=tiles.filter(t=>t.place==='board'&&Math.abs(t.y-tile.y)<2);
  const above=row.filter(t=>t.z>tile.z&&Math.abs(t.x-tile.x)<2);
  return (above.length?above:row.filter(t=>t.z===tile.z&&Math.abs(t.x-tile.x)===2)).map(t=>t.id);
}
// 线索完全由当前牌面推导。无需写入存档，撤销和续局也不会留下过期指引。
export function tableCue(g){
  if(!g||g.status!=='playing'||g.lesson)return null;
  if(g.tray.length===3){
    const visible=new Set(g.revealed||[]);
    const ids=g.tiles.filter(t=>isFree(g.tiles,t)&&!tileVeil(g,t,visible)&&
      g.tray.some(i=>g.tiles[i].face===t.face)).map(t=>t.id);
    return {ids,key:ids.length?'仅剩一格，先配金边牌':'仅剩一格，留意托盘'};
  }
  if(g.level!==5||g.levelRevision!==4||(g.mode&&g.mode!=='main')||g.shuffleCount)return null;
  const ids=[24,28,0,12], [a,b,c,d]=ids.map(i=>g.tiles[i]);
  if(!a||!b||!c||!d||a.face!==d.face||b.face!==c.face||a.face===b.face||
    g.tiles.some(t=>!ids.includes(t.id)&&t.place!=='board'))return null;
  const top=[a,b].filter(t=>isFree(g.tiles,t)).map(t=>t.id);
  if(top.length)return {ids:top,key:top.length===2?'先暂存一张金边上层牌':'再取另一张，露出同伴'};
  const mates=[c,d].filter(t=>isFree(g.tiles,t)&&g.tray.some(i=>g.tiles[i].face===t.face));
  return mates.length?{ids:mates.map(t=>t.id),key:'配掉下层同伴，腾出空格'}:null;
}
export function hint(state) {
  if (state.status !== "playing") return [];
  const free = state.tiles.filter((t) => isFree(state.tiles, t));
  for (const id of state.tray) {
    const pair = free.find((t) => t.face === state.tiles[id].face);
    if (pair) return [id, pair.id];
  }
  for (let i = 0; i < free.length; i++) {
    const pair = free.slice(i + 1).find((t) => t.face === free[i].face);
    if (pair) return [free[i].id, pair.id];
  }
  return [];
}
const faces = [
  "dot1",
  "dot2",
  "dot3",
  "dot4",
  "dot5",
  "dot6",
  "bam2",
  "bam3",
  "bam6",
  "bam8",
  "char1",
  "char2",
  "char3",
  "red",
  "green",
  "white",
  "flower1",
  "flower2",
];
function layout(level) {
  const columns = level < 3 ? 4 : 6;
  const rows = Math.min(7, 4 + Math.floor(level / 5));
  const tiles = [];
  const add = (x, y, z) =>
    tiles.push({ id: tiles.length, x, y, z, face: "", place: "board" });
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) add(x * 2, y * 2, 0);
  if (level > 1)
    for (let y = 1; y < rows - 1; y++)
      for (let x = 1; x < columns - 1; x++) add(x * 2 - 1, y * 2 - 1, 1);
  if (level > 7) for (let x = 1; x < 3; x++) add(x * 2, 3, 2);
  return tiles;
}
// 先求几何拆牌顺序，再给每一步的两张牌发同一花色，确保开局存在解。
export function deal(tiles, rng, pairFaces = null) {
  const remaining = tiles.filter((t) => t.place === "board");
  const path = [];
  while (path.length < remaining.length) {
    const free = remaining.filter((t) => isFree(tiles, t));
    if (free.length < 2) {
      for (const t of remaining) t.place = "board";
      return false;
    }
    shuffle(free, rng);
    free[0].place = free[1].place = "matched";
    path.push(free[0], free[1]);
  }
  for (let i = 0; i < path.length; i += 2) {
    const face = pairFaces
      ? pairFaces[i / 2]
      : faces[Math.floor(rng() * faces.length)];
    path[i].face = path[i + 1].face = face;
  }
  remaining.forEach((t) => (t.place = "board"));
  return true;
}
// 教学按当前可选牌引导。玩家先点了别的牌时，优先帮他配掉托盘里的牌。
export function lessonCue(g) {
  if(!g?.lesson||g.status!=='playing')return {ids:[],message:''};
  const stage=g.lessonStage||0;
  const face=['dot1','red','green'][stage];
  const preferred=g.tiles.filter(t=>t.face===face&&isFree(g.tiles,t)).map(t=>t.id);
  if(g.tray.length)return {ids:hint(g),message:'再选一张相同的牌，完成配对。'};
  if(preferred.length===2)return {ids:preferred,message:[
    '先配对两端的圆纹牌，解锁中间的红中。',
    '上下相邻不影响配对。试试先消除中间的两张红中。',
    '先配对上层的绿发，解锁被覆盖的底牌。'
  ][stage]};
  return {ids:hint(g),message:'配对亮框里的两张牌，清空牌桌。'};
}
function lessonTiles(stage) {
  const tiles = [0, 1, 2, 3].map((index) => ({
    id: index,
    x: stage === 1 ? 0 : index * 2,
    y: stage === 1 ? index * 2 : 0,
    z: 0,
    face: index === 0 || index === 3 ? "dot1" : "red",
    place: "board",
  }));
  if (stage === 2) {
    tiles.push(
      { id: 4, x: 1, y: 0, z: 1, face: "green", place: "board" },
      { id: 5, x: 5, y: 0, z: 1, face: "green", place: "board" },
    );
  }
  return tiles;
}
export function newGame(
  level = 1,
  seed = Date.now() >>> 0,
  lesson = false,
  lessonStage = 0,
) {
  const tiles = lesson ? lessonTiles(lessonStage) : layout(level);
  if (!lesson && !deal(tiles, random(seed))) throw Error("Invalid layout");
  return {
    version: VERSION,
    clockVersion: 1,
    level,
    seed,
    lesson,
    lessonStage,
    tiles,
    tray: [],
    history: [],
    score: 0,
    combo: 0,
    bestCombo: 0,
    lastMatch: 0,
    elapsed: 0,
    status: "playing",
    tools: { hint: 5, undo: 10, shuffle: 3 },
    revives: 0,
  };
}
export function pick(state, id, now = Date.now()) {
  if (state.status !== "playing" || !isFree(state.tiles, state.tiles[id]))
    return { ok: false };
  const closed=state.mode==='quest'?state.tiles.filter(t=>gateBlocked(state.tiles,t)).map(t=>t.id):[];
  const before = {
    tiles: copy(state.tiles),
    tray: [...state.tray],
    score: state.score,
    combo: state.combo,
    bestCombo: state.bestCombo,
    lastMatch: state.lastMatch,
  };
  if(state.stageFaces)Object.assign(before,{stageWon:!!state.stageWon,stageMiss:!!state.stageMiss,keyFound:!!state.keyFound});
  if(state.riverFaces)before.riverLit=state.riverLit;
  state.history.push(before);
  const tile = state.tiles[id];
  tile.place = "tray";
  const mate = state.tray.find(
    (other) => state.tiles[other].face === tile.face,
  );
  const matched = mate !== undefined;
  if (matched) {
    state.tray = state.tray.filter((other) => other !== mate);
    tile.place = state.tiles[mate].place = "matched";
    state.combo = now - state.lastMatch < 8000 ? state.combo + 1 : 1;
    state.lastMatch = now;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    if(state.stageFaces)stageMatch(state,tile);
    if(state.riverFaces&&!state.riverLit){
      const goal=riverGoal(state);
      if(goal&&!goal.pending.length&&state.tiles.filter(t=>t.place==='matched').length<=2*pairLimit(state.level))state.riverLit=true;
    }
    state.score += 100 + Math.min(10, state.combo - 1) * 20;
  } else state.tray.push(id);
  if (state.tray.length === 4) {state.status = "lost";state.failedAttempts=(state.failedAttempts||0)+1;}
  else if (state.tiles.every((t) => t.place === "matched"))
    state.status = "won";
  return { ok: true, matched, ids: matched ? [id, mate] : [id], unlocked:closed.filter(id=>!gateBlocked(state.tiles,state.tiles[id])) };
}
export function undo(state) {
  if (
    state.status === "won" ||
    !state.history.length ||
    (state.level > 1 && state.tools.undo <= 0)
  )
    return false;
  Object.assign(state, state.history.pop());
  if (state.level > 1) state.tools.undo--;
  state.status = "playing";
  return true;
}
export function revive(state) {
  if (state.status !== "lost") return false;
  for (const id of state.tray) state.tiles[id].place = "board";
  state.tray = [];
  state.history = [];
  state.status = "playing";
  state.combo = 0;
  state.lastMatch = 0;
  state.revives++;
  return true;
}
export function useHint(state) {
  if (state.status !== "playing" || (state.level > 1 && state.tools.hint <= 0))
    return [];
  const ids = hint(state);
  if (ids.length && state.level > 1) state.tools.hint--;
  return ids;
}
export function reshuffle(state) {
  if (state.mode==='quest' || state.status !== "playing" || state.level < 6 || state.tools.shuffle <= 0)
    return false;
  const next = copy(state);
  for (const id of next.tray) next.tiles[id].place = "board";
  next.tray = [];
  const live = next.tiles.filter((t) => t.place === "board");
  const counts = {};
  live.forEach((t) => (counts[t.face] = (counts[t.face] || 0) + 1));
  const pairs = Object.entries(counts).flatMap(([face, n]) =>
    Array(n / 2).fill(face),
  );
  const rng = random(
    (state.seed + state.score + (state.shuffleCount ?? 0) * 7919) >>> 0,
  );
  shuffle(pairs, rng);
  if (!deal(next.tiles, rng, pairs)) {
    // 取牌可能形成单列残局；洗牌时铺开剩余牌，再保证可解。
    live.forEach((t, i) => {
      t.x = (i % 6) * 2;
      t.y = Math.floor(i / 6) * 2;
      t.z = 0;
    });
    if (!deal(next.tiles, rng, pairs)) return false;
  }
  next.history = [];
  if(next.revealed)next.revealed=[];
  next.tools.shuffle--;
  next.shuffleCount = (state.shuffleCount ?? 0) + 1;
  next.combo = 0;
  next.lastMatch = 0;
  Object.assign(state, next);
  return true;
}
export function validGame(s) {
  if(!s||!validRiverGame(s))return false;
  if(['stageWon','stageMiss','keyFound'].some(k=>s?.[k]!==undefined&&typeof s[k]!=='boolean'))return false;
  if(s?.stageFaces!==undefined&&(!Array.isArray(s.stageFaces)||s.stageFaces.length!==2||s.stageFaces.some(f=>!faces.includes(f))))return false;
  if(s?.tier!==undefined&&(s.mode!=='daily'||![0,2,4,6].includes(s.tier)||(s.tier&&s.tier!==s.level)))return false;
  if(s?.rulesVersion===GARDEN_RULES && (s.mode!=='quest'||!Number.isInteger(s.questId)||s.questId<1||s.questId>24||s.questId!==s.level))return false;
  if(s?.mode==='quest'&&s.rulesVersion!==GARDEN_RULES)return false;
  if(!validMechanics(s?.tiles,s?.rulesVersion))return false;
  if(s?.revealed!==undefined&&(!Array.isArray(s.revealed)||s.revealed.length>s.tiles.length||
    new Set(s.revealed).size!==s.revealed.length||s.revealed.some(id=>!Number.isInteger(id)||id<0||id>=s.tiles.length)))return false;
  if(s?.customDeck!==undefined&&typeof s.customDeck!=='boolean')return false;
  if(s?.rulesVersion===GARDEN_RULES && (!s.initialTiles||s.tiles.some((t,i)=>JSON.stringify(t.gate)!==JSON.stringify(s.initialTiles[i]?.gate)||t.key!==s.initialTiles[i]?.key||t.face!==s.initialTiles[i]?.face)))return false;

  if(!validGoal(s?.dailyGoal)||!validPlayAudit(s?.playAudit)||(s?.failedAttempts!==undefined&&(!Number.isInteger(s.failedAttempts)||s.failedAttempts<0||s.failedAttempts>1e8)))return false;
  if (s?.initialTiles !== undefined) {
    const errors = validateLevel({
      schemaVersion: 1,
      rulesVersion: s.rulesVersion,
      number: s.level,
      id: s.levelId,
      revision: s.levelRevision,
      seed: s.seed,
      template: "saved",
      pace: s.pace,
      reward: s.reward,
      tiles: s.initialTiles,
      solution: Array.isArray(s.initialTiles)
        ? s.initialTiles.map((tile) => tile?.id)
        : [],
    });
    if (
      errors.length ||
      !Array.isArray(s.tiles) ||
      s.tiles.length !== s.initialTiles.length
    )
      return false;
    // 洗牌可以改变坐标和牌面分布，但不能新增或丢失牌面。
    const faces = (tiles) =>
      tiles
        .map((tile) => tile?.face)
        .sort()
        .join(",");
    if (faces(s.tiles) !== faces(s.initialTiles)) return false;
  }
  if (s?.lessonStage !== undefined && ![0, 1, 2].includes(s.lessonStage))
    return false;
  if (
    !s ||
    s.version !== VERSION ||
    !Number.isInteger(s.level) ||
    s.level < 1 ||
    s.level > MAX_LEVELS ||
    !Array.isArray(s.tiles) ||
    !s.tiles.length ||
    s.tiles.length > 100 ||
    s.tiles.length % 2 ||
    !Array.isArray(s.tray) ||
    s.tray.length > 4 ||
    !Array.isArray(s.history)
  )
    return false;
  if (
    !["playing", "lost", "won"].includes(s.status) ||
    !Number.isFinite(s.score) ||
    !Number.isFinite(s.elapsed) ||
    !s.tools ||
    !["hint", "undo", "shuffle"].every(
      (k) => Number.isInteger(s.tools[k]) && s.tools[k] >= 0,
    )
  )
    return false;
  if (
    !["seed", "combo", "bestCombo", "lastMatch", "revives"].every(
      (k) => Number.isFinite(s[k]) && s[k] >= 0,
    ) ||
    s.score < 0 ||
    s.elapsed < 0 ||
    s.history.length > s.tiles.length
  )
    return false;
  if (
    (s.status === "lost" && s.tray.length !== 4) ||
    (s.status === "won" && s.tiles.some((t) => t?.place !== "matched")) ||
    (s.status === "playing" &&
      (s.tray.length >= 4 || s.tiles.every((t) => t?.place === "matched")))
  )
    return false;
  if (
    !s.history.every(
      (h) =>
        h &&
        Object.keys(h).every((k) =>
          [
            "tiles",
            "tray",
            "score",
            "combo",
            "bestCombo",
            "lastMatch", "riverLit", "stageWon", "stageMiss", "keyFound",
          ].includes(k),
        ) &&
        validGame({ ...s, ...h, status: "playing", history: [] }),
    )
  )
    return false;
  return (
    s.tiles.every(
      (t, i) =>
        t &&
        t.id === i &&
        typeof t.face === "string" &&
        ["board", "tray", "matched"].includes(t.place) &&
        ["x", "y", "z"].every((k) => Number.isInteger(t[k])),
    ) &&
    new Set(s.tray).size === s.tray.length &&
    s.tray.every((id) => s.tiles[id]?.place === "tray") &&
    s.tiles.filter((t) => t?.place === "tray").length === s.tray.length
  );
}

// 仅在剩余牌全部可选、总数不超过 12 时收尾；预演整条路径成功才允许执行。
// 不改写牌面，不额外使用道具，执行时仍经过正常 pick，保证计分和存档一致。
export function finishPlan(state) {
  if (!state || state.status !== "playing" || state.lesson) return [];
  const remaining = state.tiles.filter((tile) => tile.place !== "matched");
  if (remaining.length > 12 || remaining.length === 0) return [];
  if (
    remaining.some(
      (tile) => tile.place === "board" && !isFree(state.tiles, tile),
    )
  )
    return [];
  const trial = copy(state);
  const plan = [];
  while (trial.status === "playing") {
    const pair = hint(trial);
    if (!pair.length) return [];
    for (const id of pair) {
      if (trial.tiles[id].place !== "board") continue;
      if (!pick(trial, id).ok) return [];
      plan.push(id);
    }
  }
  return trial.status === "won" ? plan : [];
}

// 固定关卡保存完整初始牌局。重开优先使用这个快照，避免升级关卡包改变当前尝试。
export function gameFromLevel(level) {
  const errors = validateLevel(level);
  if (errors.length) throw new Error(errors.join("; "));
  const state = newGame(1, level.seed, true);
  Object.assign(state, {
    level: level.number,
    lesson: false,
    lessonStage: 0,
    levelId: level.id,
    levelRevision: level.revision,
    rulesVersion: level.rulesVersion,
    tiles: copy(level.tiles).map((tile) => ({ ...tile, place: "board" })),
    initialTiles: copy(level.tiles),
    reward: copy(level.reward),
    pace: level.pace,
    tools: { hint: 0, undo: 0, shuffle: 0 },
  });
  if(level.rulesVersion===RULES_VERSION&&level.template!=='saved'){
    const targets=riverTargets(level);
    if(targets)Object.assign(state,{riverFaces:targets,riverLit:false});
  }
  // 从证书解的前几对选目标，保证每关有至少一条兼得路线，不把整份解写进存档。
  if(['treasure','luck','bloom'].includes(stageKind(level.number))){
    const first=[...new Set(level.solution.slice(0,12).map(i=>level.tiles[i].face))];
    const idx=level.seed%Math.max(1,Math.min(4,first.length));
    if(first.length>=2)state.stageFaces=[first[0],first[1]];
    if(stageKind(level.number)==='luck'&&state.stageFaces)state.stageFaces[0]=first[idx];
  }
  return state;
}
export function replayLevel(state) {
  if (!state.initialTiles)
    return newGame(
      state.level,
      state.seed,
      state.lesson,
      state.lessonStage ?? 0,
    );
  const replay=gameFromLevel({
    schemaVersion: 1,
    rulesVersion: state.rulesVersion || RULES_VERSION,
    number: state.level,
    id: state.levelId,
    revision: state.levelRevision,
    seed: state.seed,
    template: "saved",
    pace: state.pace,
    reward: state.reward,
    tiles: state.initialTiles,
    solution: state.initialTiles.map((tile) => tile.id),
  });
  if(state.riverFaces)Object.assign(replay,{riverFaces:[...state.riverFaces],riverLit:false});
  if(state.stageFaces)replay.stageFaces=[...state.stageFaces];else delete replay.stageFaces;
  if(state.mode==='quest'){replay.mode='quest';replay.questId=state.questId;}
  return replay;
}
// 构造器给出的解必须经真实取牌规则重放；只看配对数量不能证明四格托盘下可通关。
export function verifySolution(level) {
  try {
    const game = gameFromLevel(level);
    for (const id of level.solution) {
      if (!pick(game, id, 10000).ok || game.status === "lost") return false;
      game.history = [];
    }
    return game.status === "won";
  } catch {
    return false;
  }
}

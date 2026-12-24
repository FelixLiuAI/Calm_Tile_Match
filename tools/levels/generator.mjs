import {
  random,
  isFree,
  gameFromLevel,
  pick,
  copy,
  verifySolution,
} from "../../web/core.mjs";
import {
  LEVEL_SCHEMA,
  RULES_VERSION,
  FACES,
  validateLevel,
} from "../../web/level-format.mjs";
export const GENERATOR_VERSION = "1.6.0";
// 首发前的显式调优表：只调整这些开场关，其余已发布牌阵逐字段保持不变。
export const OPENING_TUNING = {
  4:{faces:6,minRate:1},5:{faces:6,pace:'normal',minRate:1},
  7:{faces:8,minRate:1},8:{faces:8,minRate:1},9:{faces:8,minRate:.95},10:{faces:8,minRate:.9},
  12:{faces:8,minRate:.95},13:{faces:8,minRate:.95},14:{faces:8,minRate:.95},15:{faces:10,minRate:.85},
  20:{faces:10,layers:2,minRate:.8},25:{faces:12,layers:2,rows:5,minRate:.75},30:{faces:12,minRate:.7},
};
const LEGACY_TEMPLATES = [
  "garden",
  "twin",
  "diamond",
  "steps",
  "butterfly",
  "courtyard",
  "bridge",
  "crown",
];
export const TEMPLATES = [...LEGACY_TEMPLATES,
  "hourglass", "cross", "terraces", "ribbon",
  "gates", "petals", "islands", "lantern",
];
function shuffled(values, rng) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function makeLayout(template, rows, layers) {
  const slots = [];
  const add = (x, y, z) =>
    slots.push({ id: slots.length, x, y, z, face: "", place: "board" });
  // 模板左右成对，保持几何可拆；实际发牌后仍须重放解法才允许入库。
  const shape = (x, y) => {
    if (template === "hourglass") return y === 0 || y === rows - 1 || (x >= 2 && x <= 3);
    if (template === "cross") return Math.abs(y - (rows - 1) / 2) <= 1 || (x >= 2 && x <= 3);
    if (template === "terraces") { const inset = 2 - y % 3; return x >= inset && x < 6 - inset; }
    if (template === "ribbon") return x >= y % 3 && x < y % 3 + 4;
    if (template === "gates") return y === 0 || y === rows - 1 ? x >= 1 && x <= 4 : x < 2 || x > 3;
    if (template === "petals") return y === 0 || y === rows - 1 ? x === 1 || x === 4 : x < 2 || x > 3;
    if (template === "islands") return y !== Math.floor(rows / 2) && (x < 2 || x > 3);
    if (template === "lantern") return y === 0 || y === rows - 1 ? x >= 1 && x <= 4 : true;
    if (template === "twin") return x !== 2 && x !== 3;
    if (template === "diamond")
      return y === 0 || y === rows - 1
        ? x >= 2 && x <= 3
        : y === 1 || y === rows - 2
          ? x >= 1 && x <= 4
          : true;
    if (template === "steps") return x < 2 + 2 * (y % 3);
    if (template === "butterfly")
      return y === Math.floor(rows / 2) ? x >= 2 && x <= 3 : x !== 2 && x !== 3;
    if (template === "courtyard")
      return y === 0 || y === rows - 1 || x < 2 || x > 3;
    if (template === "bridge")
      return y === Math.floor(rows / 2) || x < 2 || x > 3;
    if (template === "crown")
      return y > 1 || x % 2 === 0 || (y === 1 && x === 5);
    return true;
  };
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < 6; x++) if (shape(x, y)) add(x * 2, y * 2, 0);
  if (slots.length % 2) slots.pop();
  for (let z = 1; z < layers; z++) {
    const lower = slots.filter((t) => t.z === z - 1);
    const available = [];
    for (let y = 1; y < rows - 1; y++)
      for (let x = 1; x < 5; x++) {
        const px = x * 2 - (z % 2),
          py = y * 2 - (z % 2);
        if (lower.some((t) => Math.abs(t.x - px) < 2 && Math.abs(t.y - py) < 2))
          available.push([px, py]);
      }
    if (available.length % 2) available.pop();
    available.forEach(([x, y]) => add(x, y, z));
  }
  return slots;
}
export function generateLevel(number, attempt = 0, design = null) {
  const seed = (0x43414c4d + number * 104729 + attempt * 7919) >>> 0;
  const rng = random(seed);
  const chapter = Math.floor((number - 1) / 10);
  const position = (number - 1) % 10;
  const opening = design || OPENING_TUNING[number];
  const pace =
    opening?.pace || (position === 0 || position === 5
      ? "rest"
      : position === 4 || position === 9
        ? "challenge"
        : "normal");
  // 前 100 关冻结；新关卡使用独立的章节种子，避免牌阵总是绑定同一种难度。
  const later = number > 100;
  const chapterTemplates = later ? shuffled(TEMPLATES, random(0x57415645 + chapter * 997)) : LEGACY_TEMPLATES;
  const template = design?.shape ?? (number === 1 ? "garden" : later ? chapterTemplates[position] : LEGACY_TEMPLATES[(number - 2) % LEGACY_TEMPLATES.length]);
  const rows = opening?.rows ?? (number < 4 ? 4 : pace === "rest" ? (later && chapter % 2 ? 5 : 4) : later ? 5 + chapter % 2 : 5 + (chapter > 1 ? 1 : 0));
  const layers =
    opening?.layers ?? (number < 3 || pace === "rest"
      ? 1
      : pace === "challenge" && number >= 20
        ? 3
        : 2);
  const tiles =
    number === 1
      ? Array.from({ length: 16 }, (_, id) => ({
          id,
          x: (id % 4) * 2,
          y: Math.floor(id / 4) * 2,
          z: 0,
          face: "",
          place: "board",
        }))
      : makeLayout(template, rows, layers);
  const path = [];
  while (path.length < tiles.length) {
    const free = shuffled(
      tiles.filter((t) => isFree(tiles, t)),
      rng,
    );
    if (free.length < 2)
      throw Object.assign(new Error(`Undealable geometry ${number}`), {
        code: "NO_GEOMETRIC_PATH",
      });
    for (const tile of free.slice(0, 2)) {
      tile.place = "matched";
      path.push(tile.id);
    }
  }
  const variety = Math.min(
    opening?.faces ?? (number < 4 ? 4 : pace === "rest" ? 6 : pace === "challenge" ? 14 : 10),
    FACES.length,
    tiles.length / 2,
  );
  const palette = shuffled(FACES, rng).slice(0, variety);
  const pairFaces = shuffled(
    Array.from(
      { length: tiles.length / 2 },
      (_, i) => palette[i % palette.length],
    ),
    rng,
  );
  path.forEach((id, i) => (tiles[id].face = pairFaces[Math.floor(i / 2)]));
  const level = {
    schemaVersion: LEVEL_SCHEMA,
    rulesVersion: RULES_VERSION,
    number,
    id: `main-${String(number).padStart(5, "0")}`,
    revision: opening ? 3 : [10, 15].includes(number) ? 2 : 1,
    seed,
    generatorVersion: opening ? "1.4.0" : later ? "1.3.0" : "1.1.0",
    template,
    pace,
    reward: { hint: 2, undo: 3, shuffle: 1 },
    tiles: tiles.map(({ place, ...tile }) => tile),
    solution: path,
  };
  const errors = validateLevel(level);
  if (errors.length || !verifySolution(level))
    throw new Error(`Invalid generated level ${number}: ${errors.join(", ")}`);
  return level;
}
// 模拟器只估计选择压力，不声称这是真人通关率。不会用道具，也不读取构造解。
export function measure(level, runs = 12, seedOffset = 0) {
  let wins = 0,
    pressure = 0,
    noPairSteps = 0;
  for (let run = 0; run < runs; run++) {
    const rng = random((level.seed + run * 65537 + seedOffset) >>> 0),
      state = gameFromLevel(level);
    while (state.status === "playing") {
      const free = shuffled(
        state.tiles.filter((t) => isFree(state.tiles, t)),
        rng,
      );
      if (!free.length) break;
      let ids = [];
      const mate = free.find((t) =>
        state.tray.some((id) => state.tiles[id].face === t.face),
      );
      if (mate) ids = [mate.id];
      else {
        const first = free.find((t) =>
          free.some((other) => other.id !== t.id && other.face === t.face),
        );
        if (first)
          ids = [
            first.id,
            free.find((t) => t.id !== first.id && t.face === first.face).id,
          ];
        else {
          ids = [free[0].id];
          noPairSteps++;
        }
      }
      for (const id of ids) {
        pick(state, id, 10000);
        state.history = [];
        pressure = Math.max(pressure, state.tray.length);
      }
    }
    if (state.status === "won") wins++;
  }
  const state = gameFromLevel(level),
    free = state.tiles.filter((t) => isFree(state.tiles, t));
  return {
    runs,
    wins,
    greedyWinRate: Math.round((wins / runs) * 1000) / 1000,
    maxTray: pressure,
    noPairSteps,
    tileCount: level.tiles.length,
    layers: Math.max(...level.tiles.map((t) => t.z)) + 1,
    openingFree: free.length,
  };
}
// 花色名称映射后再判重，避免仅换皮的相同初始配对关系重复入库。
export function fingerprint(level) {
  const names = new Map();
  return JSON.stringify(
    [...level.tiles]
      .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)
      .map((t) => {
        if (!names.has(t.face)) names.set(t.face, names.size);
        return [t.x, t.y, t.z, names.get(t.face)];
      }),
  );
}
export function buildLevels(count, { runs = 12 } = {}) {
  const levels = [],
    seen = new Set();
  for (let n = 1; n <= count; n++) {
    let accepted;
    for (let attempt = 0; attempt < 80; attempt++) {
      let candidate;
      try {
        candidate = generateLevel(n, attempt);
      } catch (error) {
        if (error.code === "NO_GEOMETRIC_PATH") continue;
        throw error;
      }
      const fp = fingerprint(candidate);
      if (seen.has(fp)) continue;
      // 新增关卡增加采样次数，挑战关也设下限；不会为了关卡序号增长无限堆牌。
      const metrics = measure(candidate, n > 100 ? Math.max(24, runs) : runs);
      const minimum =
        OPENING_TUNING[n]?.minRate ?? (n > 100 ? {rest: 0.9, normal: 0.55, challenge: 0.35}[candidate.pace] : n <= 3
          ? 1
          : candidate.pace === "rest"
            ? 0.8
            : candidate.pace === "normal"
              ? 0.35
              : 0.1);
      if (metrics.greedyWinRate < minimum) continue;
      candidate.metrics = metrics;
      accepted = candidate;
      // 每十关的收束关才适度增加选择压力；前百关和中途休息关保持原牌阵。
      // 筛选只看训练种子，发布前使用 review-levels 的独立种子再次验收。
      if(n>100 && n%10===0 && metrics.greedyWinRate>.9) {
        let distance=1;
        for(let extra=1;extra<=20;extra++) {
          let alternative;
          try{alternative=generateLevel(n,attempt+extra);}catch(error){if(error.code==='NO_GEOMETRIC_PATH')continue;throw error;}
          if(seen.has(fingerprint(alternative)))continue;
          const measured=measure(alternative,24);
          if(measured.greedyWinRate<.65 || measured.greedyWinRate>.9)continue;
          const delta=Math.abs(measured.greedyWinRate-.8);
          if(delta<distance){distance=delta;alternative.metrics=measured;alternative.revision=2;accepted=alternative;}
          if(delta<.025)break;
        }
      }
      seen.add(fingerprint(accepted));
      break;
    }
    if (!accepted)
      throw new Error(
        `No accepted candidate for level ${n}; nothing published`,
      );
    // 旧目录的抽样次序独立保留，新版只替换白名单牌面，最后统一复核去重。
    const previous=needsCrossing(n)?weaveCrossing(accepted):accepted;
    levels.push(retune(previous));
  }
  if(new Set(levels.map(fingerprint)).size!==levels.length)throw Error('Duplicate crossing layout');
  return levels;
}

// 只重排指定关卡。前 14 关、休息关、特殊机关目标的原始配置保持不变。
export function needsCrossing(n){
  return n>=15&&(n%5===0||(n>=23&&n%10===3));
}
// 选两处不同的上下遮挡，让两张上层牌的同伴互藏在对方下面。
// 两种牌各只有一对，因此无论走哪条路，都要暂存至少两张不同的牌。
// 其余牌沿已验证的拆牌顺序两两配对，最多额外占一格。几何、奖励和机关不变。
export function weaveCrossing(base,tuned=false){
  const rng=random(base.seed^0x54a6b923);
  const {tiles,solution}=base;
  const covers=[];
  for(const a of tiles)for(const b of tiles)
    if(a.z===b.z+1&&Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)<2)covers.push([a.id,b.id]);
  const options=[];
  for(const [a,b] of covers)for(const [c,d] of covers){
    if(a>=c||b===d||tiles[a].z!==tiles[c].z)continue;
    const far=(i,j)=>Math.hypot(tiles[i].x-tiles[j].x,tiles[i].y-tiles[j].y)>2.9;
    if(far(a,d)&&far(c,b))options.push([a,b,c,d]);
  }
  // 第 5 关把交叉放在两处外沿。两张顶牌任意顺序开，正好露出彼此的同伴。
  if(tuned&&base.number===5)options.splice(0,options.length,[24,0,28,12]);
  const palette=[...new Set(tiles.map(t=>t.face))];
  const available=gameFromLevel(base).tiles;
  const free=available.filter(t=>isFree(available,t)).map(t=>t.id);
  const count=base.pace==='challenge'?4:5;
  let best=null,penalty=Infinity;
  const adjacent=tiles.map(t=>tiles.find(u=>u.z===t.z&&u.y===t.y&&u.x===t.x+2)?.id);
  for(let attempt=0;attempt<160&&options.length;attempt++){
    const [a,b,c,d]=options[Math.floor(rng()*options.length)];
    const [one,two,...others]=shuffled(palette,rng);
    const deal=[];
    deal[a]=deal[d]=one;deal[b]=deal[c]=two;
    const rest=solution.filter(i=>!deal[i]);
    const bag=shuffled(Array.from({length:rest.length/2},(_,i)=>others[i%others.length]),rng);
    rest.forEach((id,i)=>deal[id]=bag[Math.floor(i/2)]);
    const seen=new Set();let pairs=0;
    for(const i of free){if(seen.delete(deal[i]))pairs++;else seen.add(deal[i]);}
    if(pairs===0)continue;
    const beside=adjacent.filter((j,i)=>j!==undefined&&deal[i]===deal[j]).length;
    // 同一张牌可以和多张同图牌组合，按组合而非不重叠对子衡量找牌难度。
    const choices=tuned?openingPairs(free,deal):0;
    const cost=tuned?beside*5+Math.abs(choices-(base.number===5?4:3)):beside*4+Math.max(0,pairs-count)*2+Math.abs(pairs-2)*.2;
    if(cost>=penalty)continue;
    const candidate={...base,revision:base.revision+1,generatorVersion:"1.5.0",
      tiles:tiles.map(t=>({...t,face:deal[t.id]})),crossing:[a,b,c,d]};
    const metrics=measure(candidate,24);
    const min=tuned ? (base.number<=10 ? .87 : .76) : base.number<=30 ? .72 : base.pace==='normal' ? .67 : .5;
    if(metrics.greedyWinRate<min)continue;
    best={...candidate,metrics};penalty=cost;
    if(!cost)break;
  }
  if(!best&&tuned)return null;
  if(!best||!verifySolution(best))throw Error('No safe crossing on '+base.number);
  return best;
}

// 前三章手排节拍。每行依次为选定的发牌序号、牌阵、行数、层数、图案数、是否需要交叉暂存。
// 特殊关沿用主线的原有判奖，交叉只改变牌的分布，不改变配对规则。
export const SCORE = {
  3:[126,'terraces',4,2,6], 4:[128,'diamond',5,2,6], 5:[110,'garden',4,2,6,true],
  6:[114,'ribbon',4,1,6], 7:[100,'lantern',5,2,8], 8:[127,'diamond',6,2,8],
  9:[106,'steps',5,2,8,true], 10:[103,'garden',5,2,8,true],
  11:[102,'terraces',5,1,6], 13:[116,'ribbon',6,2,8,true], 14:[131,'crown',5,2,8],
  // 雾牌教学需要开局同时有可翻的雾牌和可消除的明牌。
  16:[101,'lantern',4,1,6], 17:[101,'steps',6,2,10,true], 19:[119,'diamond',6,2,10],
  22:[114,'lantern',6,2,10,true], 24:[104,'cross',6,2,10], 27:[101,'crown',6,2,10,true],
  28:[131,'ribbon',6,2,10], 29:[104,'terraces',6,2,10,true],
};
export function openingPairs(free,faces){
  const counts=new Map();let pairs=0;
  for(const i of free){
    const n=counts.get(faces[i])||0;
    pairs+=n; counts.set(faces[i],n+1);
  }
  return pairs;
}
export function retune(previous){
  const n=previous.number, spec=SCORE[n];
  // 后续章节的第七关每隔一章加一次开路练习，避开第七关的寻宝教学。
  if(!spec&&!(n>30&&n<=1000&&n%20===17))return previous;
  // 固定评审过的发牌序号，避免重新构建时搜索并换掉已经试玩过的牌局。
  let level=previous;
  if(spec){
    const [attempt,shape,rows,layers,faces,cross]=spec;
    level=generateLevel(n,attempt,{shape,rows,layers,faces,pace:previous.pace});
    if(cross)level=weaveCrossing(level,true);
    if(!level)throw Error('No candidate for '+n);
  }else{
    level=weaveCrossing(previous,true);
    if(!level)throw Error('No tested crossing for '+n);
  }
  // 第八关强制体验梨园，普通牌谱要能在首章的其他九关集齐全部图案。
  if(n===6)for(const t of level.tiles)if(t.face==='dot5')t.face='bam2';
  if(n===5){
    const [a,b,c,d]=level.crossing, lead=[a,c,b,d];
    level.solution=[...lead,...level.solution.filter(i=>!lead.includes(i))];
  }
  const metrics=level.metrics||measure(level,24);
  if(!verifySolution(level))throw Error('Invalid revised solution '+n);
  return {...level,metrics,revision:previous.revision+1,generatorVersion:GENERATOR_VERSION};
}

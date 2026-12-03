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
export const GENERATOR_VERSION = "1.4.0";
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
export function generateLevel(number, attempt = 0) {
  const seed = (0x43414c4d + number * 104729 + attempt * 7919) >>> 0;
  const rng = random(seed);
  const chapter = Math.floor((number - 1) / 10);
  const position = (number - 1) % 10;
  const opening = OPENING_TUNING[number];
  const pace =
    opening?.pace || (position === 0 || position === 5
      ? "rest"
      : position === 4 || position === 9
        ? "challenge"
        : "normal");
  // 前 100 关冻结；新关卡使用独立的章节种子，避免牌阵总是绑定同一种难度。
  const later = number > 100;
  const chapterTemplates = later ? shuffled(TEMPLATES, random(0x57415645 + chapter * 997)) : LEGACY_TEMPLATES;
  const template = number === 1 ? "garden" : later ? chapterTemplates[position] : LEGACY_TEMPLATES[(number - 2) % LEGACY_TEMPLATES.length];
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
    generatorVersion: opening ? GENERATOR_VERSION : later ? "1.3.0" : "1.1.0",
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
    levels.push(accepted);
  }
  return levels;
}

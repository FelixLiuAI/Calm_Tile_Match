import { GARDEN_RULES, validMechanics } from './mechanics.mjs';
// 所有客户端共享的数据契约；规则变化必须升级 rulesVersion，不能悄悄改变老关卡。
export const LEVEL_SCHEMA = 1;
export const RULES_VERSION = "tray-four-v1";
export const MAX_LEVELS = 10000;
export const FACES = [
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
export const TOOL_KEYS = ["hint", "undo", "shuffle"];
export function validReward(value) {
  return (
    value &&
    TOOL_KEYS.every(
      (key) =>
        Number.isInteger(value[key]) && value[key] >= 0 && value[key] <= 100,
    )
  );
}
export function validateLevel(level) {
  const errors = [];
  if (
    !level ||
    level.schemaVersion !== LEVEL_SCHEMA ||
    ![RULES_VERSION,GARDEN_RULES].includes(level.rulesVersion)
  )
    return ["Unsupported level format or rules"];
  if (
    !Number.isInteger(level.number) ||
    level.number < 1 ||
    level.number > MAX_LEVELS ||
    level.id !== `main-${String(level.number).padStart(5, "0")}`
  )
    errors.push("Invalid level ID");
  if (
    !Number.isInteger(level.revision) ||
    level.revision < 1 ||
    !Number.isInteger(level.seed) ||
    level.seed < 0 ||
    level.seed > 0xffffffff
  )
    errors.push("Invalid revision or seed");
  if (
    !["rest", "normal", "challenge"].includes(level.pace) ||
    typeof level.template !== "string"
  )
    errors.push("Invalid design metadata");
  if (!validReward(level.reward)) errors.push("Invalid reward");
  if (
    !Array.isArray(level.tiles) ||
    level.tiles.length < 4 ||
    level.tiles.length > 100 ||
    level.tiles.length % 2
  )
    return [...errors, "Invalid tile count"];
  if(!validMechanics(level.tiles,level.rulesVersion))errors.push("Invalid tile mechanics");
  const counts = {};
  level.tiles.forEach((tile, index) => {
    if (
      !tile ||
      tile.id !== index ||
      !FACES.includes(tile.face) ||
      !["x", "y", "z"].every(
        (key) =>
          Number.isInteger(tile[key]) &&
          tile[key] >= 0 &&
          tile[key] <= (key === "z" ? 3 : 20),
      )
    ) {
      errors.push(`Invalid tile ${index}`);
      return;
    }
    counts[tile.face] = (counts[tile.face] || 0) + 1;
    if (
      level.tiles
        .slice(0, index)
        .some(
          (other) =>
            other &&
            other.z === tile.z &&
            Math.abs(other.x - tile.x) < 2 &&
            Math.abs(other.y - tile.y) < 2,
        )
    )
      errors.push(`Overlapping tile ${index}`);
    if (
      tile.z > 0 &&
      !level.tiles.some(
        (other) =>
          other &&
          other.z === tile.z - 1 &&
          Math.abs(other.x - tile.x) < 2 &&
          Math.abs(other.y - tile.y) < 2,
      )
    )
      errors.push(`Floating tile ${index}`);
  });
  if (Object.values(counts).some((n) => n % 2)) errors.push("Odd face count");
  if (
    !Array.isArray(level.solution) ||
    level.solution.length !== level.tiles.length ||
    new Set(level.solution).size !== level.tiles.length ||
    level.solution.some(
      (id) => !Number.isInteger(id) || id < 0 || id >= level.tiles.length,
    )
  )
    errors.push("Invalid solution certificate");
  return errors;
}
export function validManifest(manifest) {
  if (
    manifest?.schemaVersion !== LEVEL_SCHEMA ||
    manifest.rulesVersion !== RULES_VERSION ||
    !Number.isInteger(manifest.total) ||
    manifest.total < 1 ||
    manifest.total > MAX_LEVELS ||
    !Number.isInteger(manifest.chapterSize) ||
    manifest.chapterSize !== 10 ||
    !validReward(manifest.chapterReward) ||
    !Array.isArray(manifest.packs)
  )
    return false;
  let next = 1;
  const files = new Set();
  for (const pack of manifest.packs) {
    if (
      !pack ||
      pack.first !== next ||
      !Number.isInteger(pack.last) ||
      pack.last < pack.first ||
      pack.last - pack.first >= 50 ||
      !/^pack-\d{4}\.json$/.test(pack.file) ||
      files.has(pack.file)
    )
      return false;
    files.add(pack.file);
    next = pack.last + 1;
  }
  return next === manifest.total + 1;
}

// 仅校验历史对局统计字段，避免规则模块依赖旧活动系统。
export function validPlayAudit(a){return a===undefined||(a&&typeof a.done==='boolean'&&Number.isFinite(a.startElapsed)&&a.startElapsed>=0&&a.startElapsed<=1e8&&Number.isInteger(a.failures)&&a.failures>=0&&a.failures<=1e8);}

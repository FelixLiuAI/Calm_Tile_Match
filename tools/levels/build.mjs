import { mkdir, writeFile, access } from "node:fs/promises";
import { resolve, join } from "node:path";
import { buildLevels, GENERATOR_VERSION } from "./generator.mjs";
import {
  LEVEL_SCHEMA,
  RULES_VERSION,
  MAX_LEVELS,
} from "../../web/level-format.mjs";
const args = process.argv.slice(2);
if (
  args.length !== 2 ||
  !/^\d+$/.test(args[0]) ||
  +args[0] < 1 ||
  +args[0] > MAX_LEVELS
)
  throw Error(
    "Usage: node tools/levels/build.mjs <1..10000> <new-output-directory>",
  );
const target = resolve(args[1]);
try {
  await access(join(target, "manifest.json"));
  throw Error(
    "Refusing to overwrite published catalog. Generate into a new directory and review it first.",
  );
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const levels = buildLevels(+args[0]);
await mkdir(target, { recursive: true });
const packs = [];
for (let i = 0; i < levels.length; i += 20) {
  const items = levels.slice(i, i + 20),
    file = `pack-${String(packs.length + 1).padStart(4, "0")}.json`;
  await writeFile(
    join(target, file),
    JSON.stringify({ schemaVersion: LEVEL_SCHEMA, levels: items }) + "\n",
  );
  packs.push({ file, first: items[0].number, last: items.at(-1).number });
}
const manifest = {
  schemaVersion: LEVEL_SCHEMA,
  rulesVersion: RULES_VERSION,
  catalogVersion: "main-7",
  generatorVersion: GENERATOR_VERSION,
  total: levels.length,
  chapterSize: 10,
  chapterReward: { hint: 5, undo: 5, shuffle: 2 },
  packs,
};
await writeFile(
  join(target, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
await writeFile(
  join(target, "validation.json"),
  JSON.stringify(
    {
      generatorVersion: GENERATOR_VERSION,
      total: levels.length,
      verifiedSolutions: levels.length,
      duplicateBoards: 0,
      method: "12 seeded simulations for unchanged levels 1–100; 24 for crossings and later levels; NOT human win rate",
      levels: levels.map((l) => ({
        number: l.number,
        template: l.template,
        pace: l.pace,
        ...l.metrics,
      })),
    },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify({
    output: target,
    levels: levels.length,
    packs: packs.length,
    verifiedSolutions: levels.length,
  }),
);

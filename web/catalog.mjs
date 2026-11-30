import { validManifest } from "./level-format.mjs";
import { verifySolution, copy } from "./core.mjs";
// 按 20 关分包加载，不把一万关同时放进手机内存；失败的请求可重试。
export function createCatalog(
  fetchJSON = async (path) => {
    const response = await fetch(path);
    if (!response.ok) throw Error(`Level request failed: ${response.status}`);
    return response.json();
  },
  base = "./levels/",
) {
  let manifest;
  const cache = new Map();
  return {
    get manifest() {
      return manifest;
    },
    async init() {
      const value = await fetchJSON(base + "manifest.json");
      if (!validManifest(value)) throw Error("Invalid level manifest");
      manifest = value;
      cache.clear();
      return copy(manifest);
    },
    async get(number) {
      if (!manifest || !Number.isInteger(number))
        throw Error("Catalog is not ready");
      const entry = manifest.packs.find(
        (pack) => number >= pack.first && number <= pack.last,
      );
      if (!entry) throw Error("Level is not in the catalog");
      let pending = cache.get(entry.file);
      if (!pending) {
        pending = (async () => {
          const pack = await fetchJSON(base + entry.file);
          if (
            pack?.schemaVersion !== 1 ||
            !Array.isArray(pack.levels) ||
            pack.levels.length !== entry.last - entry.first + 1 ||
            pack.levels.some(
              (level, index) =>
                level.number !== entry.first + index || !verifySolution(level),
            )
          )
            throw Error("Invalid level pack");
          return pack.levels;
        })();
        cache.set(entry.file, pending);
        try {
          await pending;
        } catch (error) {
          cache.delete(entry.file);
          throw error;
        }
        // 最多保留最近 3 包；存档另有完整初始牌局，不依赖包继续驻留。
        if (cache.size > 3) cache.delete(cache.keys().next().value);
      }
      const levels = await pending;
      return copy(levels[number - entry.first]);
    },
  };
}

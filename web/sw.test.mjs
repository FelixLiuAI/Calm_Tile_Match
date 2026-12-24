import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("./sw.js", import.meta.url), "utf8");
function worker({ cache, network, openFails = false }) {
  const handlers = {};
  vm.runInNewContext(source, {
    URL,
    Response,
    self: {
      location: { origin: "http://localhost" },
      addEventListener: (type, fn) => (handlers[type] = fn),
    },
    caches: {
      open: async () => {
        if (openFails) throw Error("Storage unavailable");
        return cache;
      },
    },
    fetch: network,
  });
  return (request) => {
    let response;
    handlers.fetch({ request, respondWith: (value) => (response = value) });
    return response;
  };
}
test("service worker does not cache APIs or write requests", () => {
  const run = worker({});
  assert.equal(
    run({ url: "http://localhost/api/leaderboard", method: "GET" }),
    undefined,
  );
  assert.equal(
    run({ url: "http://localhost/api/players", method: "POST" }),
    undefined,
  );
});
test("cache quota failure must not turn successful online resources into failures", async () => {
  const run = worker({
    cache: {
      put: async () => {
        throw Error("Quota");
      },
    },
    network: async () => new Response("fresh"),
  });
  assert.equal(
    await (
      await run({ url: "http://localhost/app.mjs", method: "GET" })
    ).text(),
    "fresh",
  );
});
test("network failure uses cached navigation shell and reports uncached resources", async () => {
  const run = worker({
    cache: {
      match: async (key) =>
        key === "./index.html" ? new Response("offline shell") : undefined,
    },
    network: async () => {
      throw Error("Offline");
    },
  });
  assert.equal(
    await (
      await run({ url: "http://localhost/", method: "GET", mode: "navigate" })
    ).text(),
    "offline shell",
  );
  assert.equal(
    (
      await run({
        url: "http://localhost/levels/pack-0500.json",
        method: "GET",
      })
    ).status,
    503,
  );
});
test("unavailable Cache API falls back to ordinary online requests", async () => {
  const run = worker({
    openFails: true,
    network: async () => new Response("online"),
  });
  assert.equal(
    await (await run({ url: "http://localhost/", method: "GET" })).text(),
    "online",
  );
});
test('install prepares all fifty first-release packs without preloading an unlimited catalogue', async () => {
  const handlers = {}, batches = []; let activated = false;
  vm.runInNewContext(source, {
    URL, Response,
    self: { addEventListener: (type, fn) => handlers[type] = fn, skipWaiting: () => { activated = true; } },
    caches: { open: async () => ({ addAll: async urls => batches.push([...urls]), match: async () => ({ json: async () => ({packs: Array.from({length: 500}, (_, i) => ({file: `pack-${String(i + 1).padStart(4, '0')}.json`}))}) }) }) },
  });
  let work; handlers.install({waitUntil: promise => work = promise}); await work;
  assert.equal(activated, true);
  for(const name of ['jade','mini/jade-ui','mini/tile-table','mini/jade-browser','lantern-board','deck-art'])
    assert.ok(batches[0].includes('./'+name+'.mjs'));
  for(const old of ['journey','rankings','lifecycle','liveops-config','activities','profile','app'])
    assert.ok(!batches[0].includes('./'+old+'.mjs'));
  assert.equal(batches[1].length, 50);
  assert.equal(batches[1][49], './levels/pack-0050.json');
});

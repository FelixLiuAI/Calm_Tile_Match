/* 只缓存游戏资源；排行榜和访客接口始终走网络，避免把其他身份的数据放入离线缓存。 */
const CACHE = "calm-tile-match-shell-v39";
const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./heritage.css",
  "./heritage-art.mjs",
  "./heritage-browser.mjs",
  "./app.mjs",
  "./lobby.mjs",
  "./travel.mjs",
  "./voyage.mjs",
  "./prints.mjs",
  "./panorama.mjs",
  "./stages.mjs",
  "./lobby-art.mjs",
  "./adventure.mjs",
  "./mechanics.mjs",
  "./collection.mjs",
  "./collection-art.mjs",
  "./opera-art.mjs",
  "./art/opera-atlas-v2.jpg",
  "./expedition.mjs",
  "./trail-layouts.mjs",
  "./effects.mjs",
  "./match-motion.mjs",
  "./debug.mjs",
  "./core.mjs",
  "./faces.mjs",
  "./face-canvas.mjs",
  "./i18n.mjs",
  "./catalog.mjs",
  "./level-format.mjs",
  "./progress.mjs",
  "./activities.mjs",
  "./lantern.mjs",
  "./lantern-levels.mjs",
  "./lantern-art.mjs",
  "./lantern-motion.mjs",
  "./festivals.mjs",
  "./festival-config.mjs",
  "./festival-art.mjs",
  "./journey.mjs",
  "./challenge.mjs",
  "./engagement.mjs",
  "./retention.mjs",
  "./advisor.mjs",
  "./storage.mjs",
  "./profile.mjs",
  "./profile-art.mjs",
  "./profile-browser.mjs",
  "./rankings.mjs",
  "./lifecycle.mjs",
  "./liveops-config.mjs",
  "./levels/manifest.json",
  "./levels/pack-0001.json",
  "./manifest.webmanifest",
  "./icons/app-512.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (cache) => {
        await cache.addAll(SHELL);
        const manifest = await (await cache.match("./levels/manifest.json")).json();
        // 首发 1000 关全部预缓存；未来扩展仍以 50 包限制浏览器空间。
        await cache.addAll(manifest.packs.slice(0, 50).filter(p => /^pack-\d+\.json$/.test(p.file)).map(p => "./levels/" + p.file));
      })
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("calm-tile-match-shell-") && name !== CACHE)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/")
  )
    return;
  event.respondWith(
    (async () => {
      let cache;
      try {
        cache = await caches.open(CACHE);
      } catch {
        return fetch(event.request);
      }
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          try {
            await cache.put(event.request, response.clone());
            // 首包永久保留，其余保留 49 包，覆盖千关版本并限制未来缓存增长。
            if (/\/levels\/pack-\d+\.json$/.test(url.pathname)) {
              const packs = (await cache.keys()).filter(
                (request) =>
                  /\/levels\/pack-\d+\.json$/.test(
                    new URL(request.url).pathname,
                  ) && !request.url.endsWith("pack-0001.json"),
              );
              for (const request of packs.slice(0, -49))
                await cache.delete(request);
            }
          } catch {
            // 缓存空间不足只影响离线能力，不能让已经成功的在线请求失败。
          }
        }
        return response;
      } catch {
        const cached = await cache.match(event.request).catch(() => null);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          const page = await cache.match("./index.html").catch(() => null);
          if (page) return page;
        }
        return new Response("Offline resource unavailable", {
          status: 503,
          headers: { "Content-Type": "text/plain" },
        });
      }
    })(),
  );
});

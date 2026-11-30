import { isIP } from "node:net";
import {
  initializeCloud,
  recoverPlayer,
  newRecoveryCode,
  readCloud,
  writeCloud,
} from "./cloud.mjs";
import { validAvatar, validFrame } from "../web/profile.mjs";
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, dirname, extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyRun } from "./verify-run.mjs";
import { dayKey } from "../web/activities.mjs";
import { validManifest } from "../web/level-format.mjs";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  web = join(root, "web");
const dbFile = process.env.CALM_DB_PATH || join(root, ".local", "game.sqlite");
await mkdir(dirname(dbFile), { recursive: true });
const db = new DatabaseSync(dbFile);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,player TEXT NOT NULL REFERENCES players(id),season TEXT NOT NULL,level INTEGER NOT NULL,score INTEGER NOT NULL,elapsed INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS best(player TEXT NOT NULL REFERENCES players(id),season TEXT NOT NULL,level INTEGER NOT NULL,score INTEGER NOT NULL,elapsed INTEGER NOT NULL,PRIMARY KEY(player,season,level));
CREATE INDEX IF NOT EXISTS best_season ON best(season);`);
const manifest = JSON.parse(
  await readFile(join(web, "levels/manifest.json"), "utf8"),
);
if (!validManifest(manifest)) throw Error("Invalid catalog");
const levelCache = new Map();
async function level(number) {
  const pack = manifest.packs.find(
    (p) => p.first <= number && p.last >= number,
  );
  if (!pack) throw Error("Unknown level");
  if (!levelCache.has(pack.file))
    levelCache.set(
      pack.file,
      JSON.parse(await readFile(join(web, "levels", pack.file), "utf8")).levels,
    );
  return levelCache.get(pack.file)[number - pack.first];
}
// 增量迁移只添加默认字段，不重建表、不丢弃已有访客与排名。
const playerColumns = new Set(
  db
    .prepare("PRAGMA table_info(players)")
    .all()
    .map((column) => column.name),
);
if (!playerColumns.has("avatar"))
  db.exec(
    "ALTER TABLE players ADD COLUMN avatar TEXT NOT NULL DEFAULT 'bamboo'",
  );
if (!playerColumns.has("frame"))
  db.exec("ALTER TABLE players ADD COLUMN frame TEXT NOT NULL DEFAULT 'plain'");
initializeCloud(db);
const hash = (token) => createHash("sha256").update(token).digest("hex");
const limits = new Map();
const trustedProxies = new Set(
  (process.env.CALM_TRUSTED_PROXIES || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
);
function limit(key, max) {
  const now = Date.now();
  if (limits.size > 5000)
    for (const [k, v] of limits) if (now - v.time > 60000) limits.delete(k);
  const record = limits.get(key);
  if (!record || now - record.time > 60000) {
    limits.set(key, { time: now, count: 1 });
    return false;
  }
  return ++record.count > max;
}
function send(res, status, value) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(value));
}
async function body(req) {
  let length = 0;
  const chunks = [];
  for await (const chunk of req) {
    length += chunk.length;
    if (length > (req.url === "/api/save" ? 3500000 : 400000))
      throw Error("Request too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}
function player(req) {
  const token = req.headers.authorization?.match(
    /^Bearer ([a-f0-9]{64})$/,
  )?.[1];
  if (!token) return null;
  const direct = db
    .prepare("SELECT id,name,avatar,frame FROM players WHERE token_hash=?")
    .get(hash(token));
  return (
    direct ||
    db
      .prepare(
        "SELECT p.id,p.name,p.avatar,p.frame FROM sessions s JOIN players p ON p.id=s.player WHERE s.token_hash=?",
      )
      .get(hash(token))
  );
}
const boardSQL = `WITH totals AS (SELECT p.id,p.name,p.avatar,p.frame,SUM(b.score) score,COUNT(*) clears,SUM(b.elapsed) elapsed FROM best b JOIN players p ON p.id=b.player WHERE b.season=? GROUP BY p.id), ranked AS (SELECT *,ROW_NUMBER() OVER (ORDER BY score DESC,clears DESC,elapsed ASC,id ASC) rank FROM totals) SELECT * FROM ranked`;
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) {
      const remote = req.socket.remoteAddress || "unknown";
      // 只有显式配置的反向代理可提供客户端地址，不能信任任意来访者的伪造请求头。
      const forwarded =
        typeof req.headers["x-forwarded-for"] === "string"
          ? req.headers["x-forwarded-for"].split(",")[0].trim()
          : "";
      const ip =
        trustedProxies.has(remote) && isIP(forwarded) ? forwarded : remote;
      if (limit(ip, 180)) return send(res, 429, { error: "TOO_MANY_REQUESTS" });
      if (
        req.method !== "GET" &&
        req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host
      )
        return send(res, 403, { error: "ORIGIN_REJECTED" });
      if (req.method === "GET" && url.pathname === "/api/health")
        return send(res, 200, {
          status: "ok",
          day: dayKey(),
          catalog: manifest.catalogVersion,
        });
      if (req.method === "POST" && url.pathname === "/api/players") {
        if (limit("signup:" + ip, 10))
          return send(res, 429, { error: "TOO_MANY_REQUESTS" });
        const id = randomUUID(),
          token = randomBytes(32).toString("hex"),
          name = "Player " + id.slice(0, 4).toUpperCase();
        db.prepare(
          "INSERT INTO players (id,token_hash,name,created_at) VALUES (?,?,?,?)",
        ).run(id, hash(token), name, new Date().toISOString());
        return send(res, 201, {
          id,
          token,
          name,
          avatar: "bamboo",
          frame: "plain",
        });
      }
      if (req.method === "POST" && url.pathname === "/api/recover") {
        if (limit("recover:" + ip, 10))
          return send(res, 429, { error: "TOO_MANY_REQUESTS" });
        const recovered = recoverPlayer(db, await body(req));
        return send(
          res,
          recovered ? 200 : 401,
          recovered || { error: "INVALID_RECOVERY_CODE" },
        );
      }
      const user = player(req);
      if (!user) return send(res, 401, { error: "AUTH_REQUIRED" });
      if (req.method === "POST" && url.pathname === "/api/recovery-code")
        return send(res, 200, newRecoveryCode(db, user));
      if (req.method === "GET" && url.pathname === "/api/save") {
        const snapshot = readCloud(db, user);
        return send(
          res,
          snapshot ? 200 : 404,
          snapshot || { error: "NO_CLOUD_SAVE" },
        );
      }
      if (req.method === "PUT" && url.pathname === "/api/save") {
        const result = writeCloud(db, user, await body(req));
        return send(res, result.status, result);
      }
      if (req.method === "GET" && url.pathname === "/api/profile")
        return send(res, 200, user);
      if (req.method === "GET" && url.pathname === "/api/leaderboard") {
        const season = dayKey().slice(0, 7);
        const entries = db
          .prepare(boardSQL + " ORDER BY rank LIMIT 100")
          .all(season);
        const me = db
          .prepare(boardSQL + " WHERE id=?")
          .get(season, user.id) || {
          id: user.id,
          name: user.name,
          rank: null,
          score: 0,
          clears: 0,
        };
        return send(res, 200, { season, entries, me });
      }
      if (req.method === "PATCH" && url.pathname === "/api/profile") {
        const value = await body(req),
          name = typeof value.name === "string" ? value.name.trim() : "";
        if (!/^[\p{L}\p{N} _.-]{2,16}$/u.test(name))
          return send(res, 400, { error: "INVALID_NAME" });
        const avatar = value.avatar ?? user.avatar,
          frame = value.frame ?? user.frame;
        if (!validAvatar(avatar) || !validFrame(frame))
          return send(res, 400, { error: "INVALID_AVATAR" });
        db.prepare("UPDATE players SET name=?,avatar=?,frame=? WHERE id=?").run(
          name,
          avatar,
          frame,
          user.id,
        );
        return send(res, 200, { id: user.id, name, avatar, frame });
      }
      if (req.method === "POST" && url.pathname === "/api/runs") {
        const run = await body(req),
          exists = db
            .prepare("SELECT player FROM runs WHERE id=?")
            .get(run.runId ?? "");
        if (exists)
          return send(res, exists.player === user.id ? 200 : 409, {
            duplicate: true,
          });
        let verified;
        try {
          verified = verifyRun(await level(run.level), run);
        } catch {
          return send(res, 422, { error: "INVALID_RUN" });
        }
        const concurrent = db
          .prepare("SELECT player FROM runs WHERE id=?")
          .get(run.runId);
        if (concurrent)
          return send(res, concurrent.player === user.id ? 200 : 409, {
            duplicate: true,
          });
        const season = dayKey().slice(0, 7);
        db.exec("BEGIN IMMEDIATE");
        try {
          db.prepare("INSERT INTO runs VALUES (?,?,?,?,?,?)").run(
            run.runId,
            user.id,
            season,
            verified.level,
            verified.score,
            verified.elapsed,
          );
          db.prepare(
            `INSERT INTO best VALUES (?,?,?,?,?) ON CONFLICT(player,season,level) DO UPDATE SET score=excluded.score,elapsed=excluded.elapsed WHERE excluded.score>best.score OR (excluded.score=best.score AND excluded.elapsed<best.elapsed)`,
          ).run(
            user.id,
            season,
            verified.level,
            verified.score,
            verified.elapsed,
          );
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
        return send(res, 200, { accepted: true, ...verified });
      }
      return send(res, 404, { error: "NOT_FOUND" });
    }
    if (req.method !== "GET" && req.method !== "HEAD")
      return send(res, 405, { error: "METHOD_NOT_ALLOWED" });
    const file = resolve(
      web,
      "." +
        decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname),
    );
    if (!file.startsWith(web + sep))
      return send(res, 403, { error: "FORBIDDEN" });
    const types = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".mjs": "text/javascript; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".webmanifest": "application/manifest+json; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".png": "image/png",
    };
    const contents = await readFile(file);
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : contents);
  } catch (error) {
    send(res, error.code === "ENOENT" ? 404 : 400, { error: "REQUEST_FAILED" });
  }
});
server.requestTimeout = 30000;
server.headersTimeout = 10000;
server.listen(
  Number(process.env.CALM_PORT || 4173),
  process.env.CALM_HOST || "127.0.0.1",
  () =>
    console.log(
      `Calm Tile Match: http://${process.env.CALM_HOST || "127.0.0.1"}:${server.address().port}`,
    ),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () =>
    server.close(() => {
      db.close();
      process.exit(0);
    }),
  );

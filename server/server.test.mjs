import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { defaults } from "../web/progress.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
const pack = JSON.parse(
  await readFile(
    new URL("../web/levels/pack-0001.json", import.meta.url),
    "utf8",
  ),
);
test("real HTTP service: rankings, profiles, cloud conflicts, identity recovery and live backup restoration", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "calm-api-test-"));
  let child;
  let activeDb = join(folder, "test.sqlite");
  const launch = async () => {
    child = spawn(
      process.execPath,
      [new URL("./server.mjs", import.meta.url).pathname],
      {
        env: {
          ...process.env,
          CALM_PORT: "0",
          CALM_DB_PATH: activeDb,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    return new Promise((resolve, reject) => {
      let log = "";
      const timer = setTimeout(
        () => reject(Error("Service did not start: " + log)),
        10000,
      );
      child.stderr.on("data", (chunk) => (log += chunk));
      child.stdout.on("data", (chunk) => {
        log += chunk;
        const match = log.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) {
          clearTimeout(timer);
          resolve(match[0]);
        }
      });
      child.once("exit", (code) => {
        clearTimeout(timer);
        reject(Error(`Service exited ${code}: ${log}`));
      });
    });
  };
  const stop = async () => {
    if (child && child.exitCode === null) {
      const exit = once(child, "exit");
      child.kill("SIGTERM");
      await exit;
    }
  };
  t.after(async () => {
    await stop();
    await rm(folder, { recursive: true, force: true });
  });
  let base = await launch();
  const api = async (path, method = "GET", token, body) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, body: await response.json() };
  };
  assert.equal((await api("/api/leaderboard")).status, 401);
  const a = (await api("/api/players", "POST")).body,
    b = (await api("/api/players", "POST")).body;
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.token, b.token);
  const level = pack.levels[0],
    run = {
      runId: "00000000-0000-0000-0000-000000000001",
      level: 1,
      revision: 1,
      elapsed: 20,
      events: level.solution.map((id, i) => ({ type: "pick", id, at: i })),
      score: 99999999,
    };
  const accepted = await api("/api/runs", "POST", a.token, run);
  assert.equal(accepted.status, 200);
  assert.ok(accepted.body.score < run.score);
  assert.equal(
    (await api("/api/runs", "POST", a.token, run)).body.duplicate,
    true,
  );
  assert.equal((await api("/api/runs", "POST", b.token, run)).status, 409);
  const bad = {
    ...run,
    runId: "00000000-0000-0000-0000-000000000002",
    events: run.events.slice(0, 3),
  };
  assert.equal((await api("/api/runs", "POST", a.token, bad)).status, 422);
  assert.equal(
    (await api("/api/profile", "PATCH", a.token, { name: "<script>" })).status,
    400,
  );
  assert.equal(
    (await api("/api/profile", "PATCH", a.token, { name: "竹林玩家" })).status,
    200,
  );
  assert.equal(
    (
      await api("/api/profile", "PATCH", a.token, {
        name: "竹林玩家",
        avatar: "lotus",
        frame: "gold",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await api("/api/profile", "PATCH", a.token, {
        name: "竹林玩家",
        avatar: "<img>",
      })
    ).status,
    400,
  );
  assert.equal(
    (await api("/api/profile", "GET", a.token)).body.avatar,
    "lotus",
  );
  const board = (await api("/api/leaderboard", "GET", b.token)).body;
  assert.equal(board.entries[0].avatar, "lotus");
  assert.equal(board.entries[0].frame, "gold");
  assert.equal(board.entries.length, 1);
  assert.equal(board.entries[0].name, "竹林玩家");
  assert.equal(board.entries[0].score, accepted.body.score);
  assert.equal(board.me.rank, null);
  const save = defaults();
  save.lessonDone = true;
  save.completed[1] = { score: 100, elapsed: 20 };
  save.unlocked = 2;
  assert.equal(
    (await api("/api/save", "PUT", a.token, { revision: 0, save })).body
      .revision,
    1,
  );
  assert.equal((await api("/api/save", "GET", b.token)).status, 404);
  assert.equal(
    (await api("/api/save", "PUT", a.token, { revision: 0, save })).status,
    409,
  );
  assert.equal(
    (
      await api("/api/save", "PUT", a.token, {
        revision: 1,
        save: { ...save, inventory: { hint: -1 } },
      })
    ).status,
    422,
  );
  const concurrent = await Promise.all([
    api("/api/save", "PUT", a.token, { revision: 1, save }),
    api("/api/save", "PUT", a.token, { revision: 1, save }),
  ]);
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [200, 409]);
  const recovery = (await api("/api/recovery-code", "POST", a.token)).body;
  const restored = (
    await api("/api/recover", "POST", undefined, { code: recovery.code })
  ).body;
  assert.equal(restored.id, a.id);
  assert.notEqual(restored.token, a.token);
  assert.equal(
    (await api("/api/save", "GET", restored.token)).body.revision,
    2,
  );
  const rotated = (await api("/api/recovery-code", "POST", restored.token))
    .body;
  assert.equal(
    (await api("/api/recover", "POST", undefined, { code: recovery.code }))
      .status,
    401,
  );
  assert.equal(
    (await api("/api/recover", "POST", undefined, { code: rotated.code }))
      .status,
    200,
  );
  assert.equal((await api("/api/profile", "GET", a.token)).status, 200);
  const backupFile = join(folder, "snapshot.sqlite");
  const backup = await promisify(execFile)(
    process.execPath,
    [new URL("../tools/backup-db.mjs", import.meta.url).pathname, backupFile],
    { env: { ...process.env, CALM_DB_PATH: join(folder, "test.sqlite") } },
  );
  assert.equal(JSON.parse(backup.stdout).integrity, "ok");
  await assert.rejects(
    promisify(execFile)(
      process.execPath,
      [new URL("../tools/backup-db.mjs", import.meta.url).pathname, backupFile],
      { env: { ...process.env, CALM_DB_PATH: join(folder, "test.sqlite") } },
    ),
  );
  await stop();
  activeDb = backupFile;
  base = await launch();
  assert.equal(
    (await api("/api/save", "GET", restored.token)).body.save.unlocked,
    2,
  );
  assert.equal((await api("/api/leaderboard", "GET", a.token)).body.me.rank, 1);
  assert.equal((await fetch(base + "/")).status, 200);
  assert.match(
    (await fetch(base + "/sw.js")).headers.get("content-type"),
    /javascript/,
  );
  assert.equal((await fetch(base + "/../server/server.mjs")).status, 404);
});

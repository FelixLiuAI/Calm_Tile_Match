import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  copy,
  gameFromLevel,
  replayLevel,
  verifySolution,
  pick,
  useHint,
  undo,
  reshuffle,
  validGame,
} from "./core.mjs";
import { validateLevel, validManifest } from "./level-format.mjs";
import { createCatalog } from "./catalog.mjs";
import {
  defaults,
  normalizeSave,
  settleWin,
  spendTool,
  syncTools,
} from "./progress.mjs";
import {
  activityView,
  signIn,
  recordMatch,
  recordClear,
  claimTask,
  claimEvent,
  validActivities,
  dayKey,
  weekKey,
} from "./activities.mjs";
import { buildLevels, fingerprint, OPENING_TUNING, needsCrossing, SCORE } from "../tools/levels/generator.mjs";
import { verifyRun } from "../server/verify-run.mjs";
const read = (path) =>
  readFile(new URL(path, import.meta.url), "utf8").then(JSON.parse);
const manifest = await read("./levels/manifest.json");
const levels = (
  await Promise.all(manifest.packs.map((pack) => read("./levels/" + pack.file)))
).flatMap((pack) => pack.levels);
const finish = (level) => {
  const game = gameFromLevel(level);
  for (const id of level.solution) pick(game, id, 10000);
  return game;
};
test("published 1000 levels: format, proof, unique pairing and deterministic regeneration", () => {
  assert.ok(validManifest(manifest));
  assert.equal(levels.length, 1000);
  assert.equal(new Set(levels.map(fingerprint)).size, 1000);
  assert.equal(new Set(levels.map((l) => l.template)).size, 16);
  for (const level of levels) {
    assert.deepEqual(validateLevel(level), []);
    assert.ok(verifySolution(level));
  }
  assert.deepEqual(buildLevels(1000), levels);
});
test("onboarding revision preserves every level outside the explicit 13-level tuning list", async () => {
  const old=await read('../design/levels/releases/main-4/manifest.json');
  for(const pack of old.packs){
   const pack5=(await read('../design/levels/releases/main-5/'+pack.file)).levels;
   for(const previous of (await read('../design/levels/releases/main-4/'+pack.file)).levels){
    const current=pack5.find(l=>l.number===previous.number);
    if(!OPENING_TUNING[previous.number])assert.deepEqual(current,previous);
    else assert.ok(current.revision>previous.revision);
   }
  }
});
test("early difficulty introduces tile varieties and third layer gradually while old sessions retain their board", async () => {
  for(const level of levels.slice(0,30)){
    const faces=new Set(level.tiles.map(t=>t.face)).size,layers=Math.max(...level.tiles.map(t=>t.z))+1;
    assert.ok(faces<=(level.number<=2?4:level.number<=6?6:level.number<=14?8:level.number<=24?10:12));
    assert.ok(layers<=(level.number<30?2:3));
  }
  const old=(await read('../design/levels/releases/main-4/pack-0001.json')).levels[4];
  const game=gameFromLevel(old);pick(game,old.solution[0],10000);
  const save=defaults();save.game=game;save.lessonDone=true;save.unlocked=5;
  for(let n=1;n<5;n++)save.completed[n]={score:100,elapsed:10};
  const restored=normalizeSave(copy(save)).data.game;
  assert.deepEqual(restored,game);assert.deepEqual(replayLevel(restored).tiles,gameFromLevel(old).tiles);
  assert.notDeepEqual(gameFromLevel(levels[4]).tiles,gameFromLevel(old).tiles);
});
test("fixed restart keeps exact board and save survives history with no reward data loss", () => {
  const level = levels[59],
    game = gameFromLevel(level);
  pick(game, level.solution[0], 10000);
  assert.ok(validGame(game));
  assert.deepEqual(replayLevel(game).tiles, gameFromLevel(level).tiles);
  const save = defaults();
  for (let n = 1; n < 60; n++) save.completed[n] = { score: 100, elapsed: 10 };
  save.unlocked = 60;
  save.game = game;
  assert.deepEqual(normalizeSave(copy(save)).data.game, game);
  game.initialTiles[0].face = "unknown";
  assert.equal(validGame(game), false);
});
test("malformed configurations and incorrect proof are rejected", () => {
  for (const change of [
    (l) => (l.tiles[0].x = -1),
    (l) => (l.tiles[1].x = l.tiles[0].x),
    (l) => (l.reward.hint = -1),
    (l) => (l.rulesVersion = "future"),
    (l) => (l.tiles[0] = null),
    (l) => l.solution.pop(),
  ]) {
    const l = copy(levels[0]);
    change(l);
    assert.ok(validateLevel(l).length);
  }
  const l = copy(levels[0]);
  const blocked = l.solution.indexOf(1);
  [l.solution[0], l.solution[blocked]] = [l.solution[blocked], l.solution[0]];
  assert.equal(verifySolution(l), false);
  const m = copy(manifest);
  m.packs[1].first++;
  assert.equal(validManifest(m), false);
});
test("catalog lazy loading, copy isolation, corrupt-pack retry and concurrent requests", async () => {
  const calls = [];
  let fail = true;
  const catalog = createCatalog(async (path) => {
    calls.push(path);
    if (path.endsWith("pack-0002.json") && fail) {
      fail = false;
      return { levels: [] };
    }
    return read(path);
  });
  await catalog.init();
  assert.equal(calls.length, 1);
  const [a, b] = await Promise.all([catalog.get(1), catalog.get(2)]);
  assert.equal(calls.length, 2);
  a.tiles[0].face = "red";
  assert.deepEqual(await catalog.get(1), levels[0]);
  assert.equal(b.number, 2);
  await assert.rejects(catalog.get(21));
  assert.equal((await catalog.get(21)).number, 21);
  assert.equal((await catalog.get(1000)).number, 1000);
  await assert.rejects(catalog.get(1001));
});
test("first-clear and chapter rewards settle once even after refresh and replay", () => {
  const save = defaults();
  let first;
  for (let n = 0; n < 10; n++) {
    first = settleWin(save, finish(levels[n]), 100, manifest.chapterReward);
  }
  assert.equal(save.unlocked, 11);
  assert.equal(first.chapter, 1);
  // 第 4 关福运与第 7 关寻宝首胜分别额外给一次提示、一次撤销。
  assert.deepEqual(save.inventory, { hint: 25, undo: 33, shuffle: 11 });
  const before = copy(save.inventory);
  assert.equal(
    settleWin(save, finish(levels[9]), 100, manifest.chapterReward).firstClear,
    false,
  );
  assert.deepEqual(save.inventory, before);
  const restored = normalizeSave(copy(save)).data;
  settleWin(restored, finish(levels[9]), 100, manifest.chapterReward);
  assert.deepEqual(restored.inventory, before);
});
test("tools persist across restart and invalid operations never consume", () => {
  const save = defaults(),
    game = gameFromLevel(levels[5]);
  syncTools(save, game);
  assert.equal(spendTool(save, game, undo), false);
  assert.deepEqual(save.inventory, defaults().inventory);
  assert.ok(spendTool(save, game, useHint).length);
  assert.equal(save.inventory.hint, 9);
  const restarted = replayLevel(game);
  syncTools(save, restarted);
  assert.equal(restarted.tools.hint, 9);
  assert.ok(spendTool(save, game, reshuffle));
  assert.equal(save.inventory.shuffle, 4);
  const first = gameFromLevel(levels[0]);
  spendTool(save, first, useHint);
  assert.equal(save.inventory.hint, 9);
});
test("legacy save migration preserves progression, settings and active game and rejects corrupt balances", () => {
  const raw = {
    version: 1,
    unlocked: 30,
    lessonDone: true,
    completed: { 1: { score: 50, elapsed: 20 } },
    settings: { language: "en" },
    game: null,
  };
  const { data, migrated } = normalizeSave(raw);
  assert.ok(migrated);
  assert.equal(data.unlocked, 2);
  assert.equal(data.settings.language, "en");
  data.inventory.hint = -1;
  assert.throws(() => normalizeSave(data));
  const bad = defaults();
  bad.game = { tiles: [] };
  assert.equal(normalizeSave(bad).discardedGame, true);
});
const day = (value) => Date.parse(value + "T01:00:00+08:00");
test("7-day sign-in cycle, duplicates, missed day, clock rollback and timezone boundary", () => {
  const save = defaults();
  const before = copy(save.inventory);
  assert.equal(dayKey(Date.parse("2026-11-30T15:59:59Z")), "2026-11-30");
  assert.equal(dayKey(Date.parse("2026-11-30T16:00:00Z")), "2026-12-01");
  for (let i = 0; i < 7; i++) {
    const now = day("2026-11-23") + i * 86400000;
    assert.ok(signIn(save, now));
    assert.equal(signIn(save, now), null);
  }
  assert.equal(activityView(save, day("2026-11-30")).signIndex, 0);
  assert.equal(signIn(save, day("2026-11-20")), null);
  assert.ok(signIn(save, day("2026-12-02")));
  assert.equal(save.activities.streak, 1);
  assert.ok(save.inventory.shuffle > before.shuffle);
  assert.ok(validActivities(save.activities));
});
test("task and weekly event progress cannot be inflated by clearing the same level; claims are idempotent", () => {
  const save = defaults(),
    now = day("2026-11-30");
  assert.equal(weekKey("2026-12-06"), "2026-11-30");
  assert.equal(claimTask(save, "pairs", now), null);
  for (let i = 0; i < 20; i++) recordMatch(save, 4, now);
  assert.ok(claimTask(save, "pairs", now));
  assert.equal(claimTask(save, "pairs", now), null);
  assert.ok(claimTask(save, "combo", now));
  for (let i = 0; i < 12; i++) {
    recordClear(save, i + 1, now);
    recordClear(save, i + 1, now);
  }
  assert.equal(activityView(save, now).weekly.clears.length, 12);
  assert.ok(claimTask(save, "clears", now));
  for (const n of [3, 7, 12]) {
    assert.ok(claimEvent(save, n, now));
    assert.equal(claimEvent(save, n, now), null);
  }
  const next = activityView(save, day("2026-12-07"));
  assert.equal(next.daily.pairs, 0);
  assert.equal(next.weekly.clears.length, 0);
  assert.ok(validActivities(save.activities));
  assert.deepEqual(normalizeSave(copy(save)).data.activities, save.activities);
});
test("server computes score from legal actions, rejecting forged wins and timestamps", () => {
  const level = levels[0];
  const run = {
    runId: "00000000-0000-0000-0000-000000000001",
    level: 1,
    revision: 1,
    elapsed: 20,
    events: level.solution.map((id, i) => ({ type: "pick", id, at: i })),
  };
  const verified = verifyRun(level, run);
  assert.ok(verified.score > 0);
  assert.equal(
    verifyRun(level, { ...run, score: 999999 }).score,
    verified.score,
  );
  const repeat = copy(run);
  repeat.events[1].id = repeat.events[0].id;
  assert.throws(() => verifyRun(level, repeat));
  assert.throws(() => verifyRun(level, { ...run, elapsed: 1 }));
  assert.throws(() =>
    verifyRun(level, { ...run, events: run.events.slice(0, -1) }),
  );
});

test("concurrent loads beyond cache capacity still resolve their own pack", async () => {
  const catalog = createCatalog(read);
  await catalog.init();
  const results = await Promise.all(
    [1, 21, 41, 61, 81].map((n) => catalog.get(n)),
  );
  assert.deepEqual(
    results.map((level) => level.number),
    [1, 21, 41, 61, 81],
  );
});

test("server replay remains deterministic after hint, undo and shuffle", () => {
  const level = levels[5],
    game = gameFromLevel(level),
    events = [];
  game.tools = { hint: 10, undo: 15, shuffle: 5 };
  let at = 0;
  const record = (type, id) => {
    events.push({ type, ...(id === undefined ? {} : { id }), at: at++ });
  };
  const take = (id) => {
    assert.ok(pick(game, id, 10000 + at * 1000).ok);
    record("pick", id);
  };
  useHint(game);
  record("hint");
  take(level.solution[0]);
  take(level.solution[1]);
  assert.ok(undo(game));
  record("undo");
  take(level.solution[1]);
  for (const id of level.solution.slice(2, -4)) take(id);
  assert.ok(reshuffle(game));
  record("shuffle");
  while (game.status !== "won") {
    const pair = useHint(game);
    assert.ok(pair.length);
    record("hint");
    for (const id of pair) if (game.tiles[id].place === "board") take(id);
  }
  const result = verifyRun(level, {
    runId: "00000000-0000-0000-0000-000000000009",
    level: 6,
    revision: level.revision,
    elapsed: at,
    events,
  });
  assert.equal(result.score, game.score);
});

test('main-7 preserves untuned boards and requires two slots on 353 crossings',async()=>{
  const dir='../design/levels/releases/main-5/';
  const manifest5=await read(dir+'manifest.json');
  let changed=0,crossings=0;
  for(const pack of manifest5.packs)for(const old of (await read(dir+pack.file)).levels){
    const now=levels[old.number-1];
    const n=old.number;
    if(!needsCrossing(n)&&!SCORE[n]&&!(n>30&&n%20===17)){
      assert.deepEqual(now,old);
      continue;
    }
    changed++;
    assert.ok(now.revision>old.revision);
    assert.equal(now.pace,old.pace);
    assert.deepEqual(now.reward,old.reward);
    if(SCORE[n]&&!SCORE[n][5])continue;
    crossings++;
    assert.notEqual(now.pace,'rest');
    const coords=l=>l.tiles.map(t=>[t.id,t.x,t.y,t.z]);
    if(!SCORE[n])assert.deepEqual(coords(now),coords(old));
    const [a,b,c,d]=now.crossing.map(i=>now.tiles[i]);
    const covers=(u,v)=>u.z===v.z+1&&Math.abs(u.x-v.x)<2&&Math.abs(u.y-v.y)<2;
    assert.ok(covers(a,b)&&covers(c,d));
    assert.equal(a.face,d.face);assert.equal(c.face,b.face);assert.notEqual(a.face,c.face);
    for(const face of [a.face,c.face])assert.equal(now.tiles.filter(t=>t.face===face).length,2);
    // 两张下层牌互为另一叠上牌的唯一同伴。第二叠揭开前，第一张不能离开托盘。
    const g=gameFromLevel(now);
    let peak=0;
    for(const id of now.solution){assert.ok(pick(g,id).ok);peak=Math.max(peak,g.tray.length);}
    assert.equal(g.status,'won');assert.ok(peak>=2&&peak<4);
  }
  assert.equal(changed,364);assert.equal(crossings,353);
});

test('main-5 active game stays on its own layout across the upgrade and replay',async()=>{
  const previous=(await read('../design/levels/releases/main-5/pack-0001.json')).levels[14];
  const g=gameFromLevel(previous),s=defaults();
  for(let n=1;n<15;n++)s.completed[n]={score:100,elapsed:60};
  s.game=g;s.unlocked=15;s.lessonDone=true;
  for(const id of previous.solution.slice(0,5))pick(g,id);
  const loaded=normalizeSave(copy(s));
  assert.equal(loaded.discardedGame,false);
  assert.deepEqual(loaded.data.game.tiles,g.tiles);
  assert.deepEqual(replayLevel(loaded.data.game).initialTiles,previous.tiles);
  assert.notDeepEqual(levels[14].tiles,previous.tiles);
});

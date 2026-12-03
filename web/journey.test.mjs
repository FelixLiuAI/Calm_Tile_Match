import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, normalizeSave, settleWin } from './progress.mjs';
import { dailyGame, settleDaily, recordJourneyWin, recordJourneyMatch, claimAchievement } from './journey.mjs';
import { copy, isFree, random, pick, undo, validGame } from './core.mjs';
import { createSaveStore } from './storage.mjs';
function solve(game) {
  const tiles = copy(game.tiles), rng = random(game.seed), path = [];
  while (tiles.some(t => t.place === 'board')) {
    const free = tiles.filter(t => isFree(tiles, t));
    for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    assert.equal(free[0].face, free[1].face);
    for (const tile of free.slice(0, 2)) { tile.place = 'matched'; path.push(tile.id); }
  }
  return path;
}
test('daily dates are deterministic and 366 consecutive layouts replay to victory', () => {
  for (let i = 0; i < 366; i++) {
    const date = new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10);
    const game = dailyGame(date);
    assert.deepEqual(game, dailyGame(date));
    for (const id of solve(game)) pick(game, id, 10000);
    assert.equal(game.status, 'won');
    assert.ok(validGame(game));
  }
  assert.throws(() => dailyGame('2026-02-30'));
  assert.throws(() => dailyGame('9999-01-01'));
});
test('daily rewards, statistics and claims are idempotent across save reload and never unlock main levels', () => {
  let save = defaults();
  const game = dailyGame('2026-01-01');
  for (const id of solve(game)) { pick(game, id, 10000); recordJourneyMatch(save, game); }
  save.dailyGame = game;
  assert.equal(settleWin(save, game, 100, {hint: 5, undo: 5, shuffle: 2}), null);
  assert.ok(settleDaily(save, game).firstClear);
  recordJourneyWin(save, game);
  const inventory = copy(save.inventory);
  save = normalizeSave(copy(save)).data;
  assert.equal(settleDaily(save, save.dailyGame).firstClear, false);
  recordJourneyWin(save, save.dailyGame);
  assert.equal(save.journey.wins, 1);
  assert.deepEqual(save.inventory, inventory);
  assert.deepEqual(save.completed, {});
  assert.equal(save.unlocked, 1);
  assert.ok(claimAchievement(save, 'jade'));
  assert.equal(claimAchievement(save, 'jade'), null);
  assert.ok(save.journey.frames.includes('jade'));
});
test('undo/rematch does not farm cumulative pairs; locked collection cannot be selected by import', () => {
  const save = defaults(), game = dailyGame('2026-01-02'), pair = solve(game).slice(0, 2);
  for (const id of pair) pick(game, id, 10000);
  recordJourneyMatch(save, game);
  assert.equal(save.journey.pairs, 1);
  undo(game); pick(game, pair[1], 10001); recordJourneyMatch(save, game);
  assert.equal(save.journey.pairs, 1);
  save.settings.theme = 'plum'; save.localProfile.frame = 'gold';
  const loaded = normalizeSave(save).data;
  assert.equal(loaded.settings.theme, 'jade'); assert.equal(loaded.localProfile.frame, 'plain');
  assert.equal(claimAchievement(save, 'plum'), null);
});
test('v2 migration preserves inventory, selected theme and main game while isolating invalid daily game', () => {
  const raw = defaults(); raw.version = 2; delete raw.journey; delete raw.localProfile; delete raw.dailyGame;
  raw.settings.theme = 'plum'; raw.completed[1] = {score: 100, elapsed: 20};
  const result = normalizeSave(raw);
  assert.ok(result.migrated); assert.equal(result.data.journey.wins, 1);
  assert.ok(result.data.journey.themes.includes('plum'));
  assert.deepEqual(result.data.inventory, raw.inventory);
  result.data.dailyGame = {mode: 'daily', dailyDate: '2026-02-30'};
  assert.ok(normalizeSave(result.data).discardedGame);
  assert.deepEqual(normalizeSave(result.data).data.completed, raw.completed);
});
function memory() {
  const map = new Map();
  return { map, getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
}
test('rotating backup restores valid save and retains corrupt raw data; no-op autosave does not overwrite backup', () => {
  const storage = memory(), store = createSaveStore(storage, 'game'), save = defaults();
  assert.ok(store.write(save)); save.inventory.hint = 20; assert.ok(store.write(save));
  assert.ok(store.write(save)); assert.equal(store.backup().inventory.hint, 10);
  storage.setItem('game', '{broken');
  const recoveryStore = createSaveStore(storage, 'game'), loaded = recoveryStore.load();
  assert.ok(loaded.recovered); assert.equal(loaded.data.inventory.hint, 10);
  assert.equal(storage.getItem('game.recovery'), '{broken');
  assert.equal(store.write(loaded.data), false); // 旧页面必须让出写入，恢复由重新读取后的会话完成。
  assert.ok(recoveryStore.write(loaded.data));
  assert.equal(store.backup().inventory.hint, 10);
});
test('quota failures retain last durable save; invalid saves cannot replace it', () => {
  const storage = memory(), store = createSaveStore(storage, 'game'), save = defaults();
  store.write(save); const before = storage.getItem('game');
  storage.setItem = () => { throw Error('Quota'); };
  save.inventory.hint++; assert.equal(store.write(save), false);
  assert.equal(storage.getItem('game'), before);
  const broken = defaults(); broken.inventory.hint = -1;
  assert.equal(store.write(broken), false);
  assert.equal(storage.getItem('game'), before);
});

test('new free frames migrate once without replacing an old equipped avatar, frame or balances',()=>{
  const old=defaults();old.journey.frames=['plain','jade'];old.localProfile={name:'旅人',avatar:'moon',frame:'jade'};
  const loaded=normalizeSave(copy(old)).data;
  assert.deepEqual(loaded.localProfile,old.localProfile);assert.deepEqual(loaded.inventory,old.inventory);
  assert.deepEqual(loaded.journey.frames,['plain','jade','lilac','ink']);
  assert.deepEqual(normalizeSave(copy(loaded)).data.journey.frames,loaded.journey.frames);
  loaded.localProfile.avatar='seal';loaded.localProfile.frame='lilac';assert.deepEqual(normalizeSave(copy(loaded)).data.localProfile,loaded.localProfile);
});

test('new collectible frames require earned milestones and claims survive restart exactly once',()=>{
  const save=defaults();for(const id of ['frame-star','frame-coral','frame-ice'])assert.equal(claimAchievement(save,id),null);
  for(let n=1;n<=100;n++)save.completed[n]={score:100,elapsed:10};
  save.journey.pairs=1000;for(let n=1;n<=7;n++)save.journey.daily[`2026-11-0${n}`]={score:100,elapsed:10};
  for(const [id,frame]of [['frame-star','star'],['frame-coral','coral'],['frame-ice','ice']]){assert.equal(claimAchievement(save,id).frame,frame);assert.ok(save.journey.frames.includes(frame));}
  const restored=normalizeSave(copy(save)).data;
  for(const id of ['frame-star','frame-coral','frame-ice'])assert.equal(claimAchievement(restored,id),null);
  assert.equal(new Set(restored.journey.frames).size,restored.journey.frames.length);
  restored.localProfile.frame='gold';assert.equal(normalizeSave(restored).data.localProfile.frame,'plain');
});

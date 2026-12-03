import test from 'node:test';
import assert from 'node:assert/strict';
import { debugAvailable, debugComplete, debugUnlockDeck } from './debug.mjs';
import { newGame, pick, isFree, validGame, copy } from './core.mjs';
import { defaults, normalizeSave, settleWin } from './progress.mjs';
import { dailyGame, settleDaily } from './journey.mjs';

test('Local opera unlock preserves gameplay and survives save normalization', () => {
  const save = defaults();
  save.game = newGame(1, 1);
  save.collection.claimed = ['treasure-20'];
  save.collection.placed = ['treasure-20'];
  const before = structuredClone(save);
  assert.equal(debugUnlockDeck(save, 'opera', 'game.example'), false);
  assert.equal(debugUnlockDeck(save, 'unknown', 'localhost'), false);
  assert.deepEqual(save, before);
  assert.equal(debugUnlockDeck(save, 'opera', 'localhost'), true);
  assert.equal(save.collection.claimed.length, 6);
  assert.ok(save.collection.claimed.includes('treasure-20'));
  assert.equal(save.settings.deck, 'opera');
  assert.equal(save.settings.operaStage, true);
  const first = structuredClone(save);
  assert.equal(debugUnlockDeck(save, 'opera', 'localhost'), true);
  assert.deepEqual(save, first);
  assert.equal(normalizeSave(save).data.settings.deck, 'opera');
  const preserved = structuredClone(save);
  preserved.settings = before.settings;
  preserved.collection.claimed = before.collection.claimed;
  assert.deepEqual(preserved, before);
});

test('Debug entry is restricted to loopback hosts',()=>{
  for(const host of ['localhost','127.0.0.1','[::1]','::1']) assert.equal(debugAvailable(host),true);
  for(const host of ['game.example','localhost.example','192.168.1.2','']) assert.equal(debugAvailable(host),false);
});
test('Debug completes partial and full-tray games without spending tools or repeating rewards',()=>{
  for(const lost of [false,true]) {
    const save=defaults(); save.completed[1]={score:100,elapsed:10}; save.unlocked=2; save.game=newGame(2,1);
    const game=save.game;
    if(lost) {
      // 构造规则允许的满托盘状态，不依赖某个随机种子恰好能走到失败。
      for(let i=0;i<4;i++) { game.tiles[i].place='tray'; game.tray.push(i); }
      game.status='lost';
    } else pick(game,game.tiles.find(t=>isFree(game.tiles,t)).id,10000);
    const tools=copy(game.tools), elapsed=game.elapsed;
    assert.equal(debugComplete(game),true);
    assert.equal(validGame(game),true); assert.deepEqual(game.tray,[]);
    assert.deepEqual(game.tools,tools); assert.equal(game.elapsed,elapsed);
    assert.equal(game.combo,0); assert.equal(game.debugCompleted,true);
    assert.equal(settleWin(save,game,100,{hint:1,undo:1,shuffle:1}).firstClear,true);
    const balance=copy(save.inventory), score=game.score;
    assert.equal(debugComplete(game),false);
    assert.equal(settleWin(save,game,100,{hint:1,undo:1,shuffle:1}).firstClear,false);
    assert.deepEqual(save.inventory,balance); assert.equal(game.score,score);
    const restored=normalizeSave(copy(save));
    assert.equal(restored.discardedGame,false); assert.equal(restored.data.game.debugCompleted,true);
  }
});
test('Debug supports tutorial and daily win flows without unlocking main campaign for daily',()=>{
  const lesson=newGame(1,1,true); assert.equal(debugComplete(lesson),true); assert.equal(validGame(lesson),true);
  const save=defaults(); save.dailyGame=dailyGame('2026-11-30',Date.parse('2026-11-30T12:00:00+08:00'));
  assert.equal(debugComplete(save.dailyGame),true);
  assert.equal(settleDaily(save,save.dailyGame).firstClear,true);
  const balance=copy(save.inventory);
  assert.equal(settleDaily(save,save.dailyGame).firstClear,false);
  assert.deepEqual(save.inventory,balance); assert.equal(save.unlocked,1);
  assert.equal(normalizeSave(copy(save)).data.dailyGame.status,'won');
});

test('Debug inventory supports add/subtract/set, syncs both games and persists', async()=>{
  const {debugInventory}=await import('./debug.mjs');
  const save=defaults();save.game=newGame(1,1);
  save.dailyGame=dailyGame('2026-11-30',Date.parse('2026-11-30T12:00:00+08:00'));
  const active=newGame(1,2);
  assert.equal(debugInventory(save,'hint','set','42',active).value,42);
  assert.equal(debugInventory(save,'hint','add','8',active).value,50);
  assert.equal(debugInventory(save,'hint','subtract','60',active).value,0);
  assert.equal(debugInventory(save,'undo','set','99999',active).value,99999);
  assert.equal(debugInventory(save,'undo','add','10',active).value,100000);
  assert.equal(debugInventory(save,'shuffle','set','0',active).value,0);
  for(const game of [save.game,save.dailyGame,active]) assert.deepEqual(game.tools,save.inventory);
  assert.deepEqual(normalizeSave(copy(save)).data.inventory,save.inventory);
  assert.deepEqual(save.completed,{});
});
test('Debug inventory rejects invalid input without mutation',async()=>{
  const {debugInventory}=await import('./debug.mjs');
  const save=defaults(),before=copy(save);
  for(const input of ['', ' ', '-1','1.5','1e3','Infinity','100001','not a number']) assert.equal(debugInventory(save,'hint','add',input).ok,false);
  assert.equal(debugInventory(save,'unknown','add','1').ok,false);
  assert.equal(debugInventory(save,'hint','unknown','1').ok,false);
  assert.deepEqual(save,before);
});
test('Debug button stays within screen edges after drag or resize',async()=>{
  const {clampDebugPosition}=await import('./debug.mjs');
  const bounds={left:8,top:8,right:352,bottom:632};
  assert.deepEqual(clampDebugPosition(-500,900,70,32,bounds),{x:8,y:600});
  assert.deepEqual(clampDebugPosition(500,-20,70,32,bounds),{x:282,y:8});
  assert.deepEqual(clampDebugPosition(50,70,70,32,bounds),{x:50,y:70});
});

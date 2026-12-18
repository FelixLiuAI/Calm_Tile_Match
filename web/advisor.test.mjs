import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeEndgame } from './advisor.mjs';
import { newGame, pick, copy } from './core.mjs';
test('endgame advice replays to a win without mutating live board and respects a strict node budget', () => {
  const game = newGame(1, 2), before = copy(game), result = analyzeEndgame(game);
  assert.equal(result.status, 'solved'); assert.deepEqual(game, before);
  for (const id of result.plan) pick(game, id);
  assert.equal(game.status, 'won');
  assert.equal(analyzeEndgame(before, {maxNodes: 0}).status, 'unknown');
  assert.equal(analyzeEndgame(newGame(20, 4)).status, 'unknown');
});
test('distinguishes a provably blocked tray from a board needing an unlocking move', () => {
  const game = newGame(1, 1, true);
  game.tiles = Array.from({length: 8}, (_, id) => ({id, x: 0, y: 0, z: id, face: ['a','b','c','d','a','b','c','d'][id], place: 'board'}));
  game.tray = [];
  assert.equal(analyzeEndgame(game).status, 'unsolvable');
  game.tiles = Array.from({length: 4}, (_, id) => ({id, x: 0, y: 0, z: id, face: ['a','b','a','b'][id], place: 'board'}));
  const advice = analyzeEndgame(game);
  assert.equal(advice.status, 'solved'); assert.deepEqual(advice.plan, [3,2,1,0]);
  for (const id of advice.plan) pick(game, id);
  assert.equal(game.status, 'won');
});

test('crossings offer a playable single-tile hint even when no visible pair remains',async()=>{
  const {readFileSync}=await import('node:fs');
  const {hint,gameFromLevel}=await import('./core.mjs');
  const {adviceForHint}=await import('./advisor.mjs');
  const read=file=>JSON.parse(readFileSync(new URL('./levels/'+file,import.meta.url)));
  let checked=0;
  for(const pack of read('manifest.json').packs)for(const level of read(pack.file).levels){
    if(!level.crossing)continue;
    const g=gameFromLevel(level);
    for(let pair=hint(g);pair.length;pair=hint(g))for(const id of pair)assert.ok(pick(g,id).ok);
    assert.equal(g.status,'playing');
    const result=adviceForHint(g);
    assert.equal(result.status,'solved','level '+level.number);
    for(const id of result.plan)assert.ok(pick(g,id).ok);
    assert.equal(g.status,'won');checked++;
  }
  assert.equal(checked,296);
});

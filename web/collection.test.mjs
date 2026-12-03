import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {QUEST_LEVELS,questGame,questUnlocked,settleQuest} from './expedition.mjs';
import {DECKS,COLLECTIBLES,claimCollectible,placeCollectible,equipDeck,normalizeCollection,emptyCollection,collectionReady,collectibleProgress,nextCollectible,nextDeck} from './collection.mjs';
import {startLantern,lanternView,hintLantern,turnLantern} from './lantern.mjs';
import {gateProgress,gateBlocked,GARDEN_RULES} from './mechanics.mjs';
import {defaults,normalizeSave} from './progress.mjs';
import {isFree,pick,undo,revive,replayLevel,verifySolution,validGame,reshuffle,copy} from './core.mjs';
import {analyzeEndgame} from './advisor.mjs';
import {GameSession} from './mini/session.mjs';
const manifest=JSON.parse(readFileSync(new URL('./levels/manifest.json',import.meta.url))),pack=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url)));
function setup(){const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},catalog={manifest,get:n=>copy(pack.levels[n-1])};const session=new GameSession({storage,catalog,now:()=>Date.parse('2026-12-01T12:00:00+08:00')});session.save.lessonDone=true;for(let n=1;n<=3;n++)session.save.completed[n]={score:100,elapsed:10};session.save.unlocked=4;return {session,storage,catalog};}
function finish(g){for(const id of QUEST_LEVELS[g.questId-1].solution)assert.ok(pick(g,id,10000).ok);assert.equal(g.status,'won');}
test('lantern-only play collects eight permanent items and unlocks opera without fabricating Mahjong progress',()=>{
 let save=defaults();const inventory={...save.inventory};
 for(let n=1;n<=20;n++){
  startLantern(save,n);let moves=0;
  while(!lanternView(save).won){const h=hintLantern(save);turnLantern(save,h.index,Date.parse('2026-12-01'));assert.ok(++moves<80);}
  for(const item of collectionReady(save)){assert.ok(claimCollectible(save,item.id));assert.equal(claimCollectible(save,item.id),false);placeCollectible(save,item.id);}
  save=normalizeSave(copy(save)).data;
  if(n===10)assert.equal(equipDeck(save,'opera'),false);
  if(n===12){assert.equal(save.collection.claimed.length,6);assert.equal(equipDeck(save,'opera'),true);assert.equal(nextDeck(save).id,'animals');}
 }
 assert.equal(save.collection.claimed.length,8);assert.equal(save.collection.placed.length,8);assert.deepEqual(save.inventory,inventory);
 assert.deepEqual(save.completed,{});assert.deepEqual(save.collection.quests,{});assert.deepEqual(save.journey.daily,{});assert.equal(nextCollectible(save,'lantern'),null);assert.equal(nextDeck(save),null);
});
test('original collection routes stay valid and either route grants the same item only once',()=>{
 const save=defaults(),stone=COLLECTIBLES[1];
 assert.equal(claimCollectible(save,stone.id),false);
 for(let n=1;n<=3;n++)save.completed[n]={score:1,elapsed:1};
 assert.ok(collectibleProgress(save,stone).ready);assert.ok(claimCollectible(save,stone.id));
 startLantern(save,1);while(!lanternView(save).won){const h=hintLantern(save);turnLantern(save,h.index);}
 assert.equal(claimCollectible(save,stone.id),false);assert.equal(save.collection.claimed.filter(id=>id===stone.id).length,1);
 assert.ok(nextCollectible(save,'main'));assert.doesNotThrow(()=>normalizeSave(save));
});
test('24 garden puzzles have valid gate dependencies and executable proofs; source catalog stays immutable',()=>{
 assert.equal(QUEST_LEVELS.length,24);for(const l of QUEST_LEVELS){const original=JSON.stringify(l);assert.ok(verifySolution(l),l.number);const g=questGame(l.number);assert.ok(validGame(g));finish(g);assert.ok(validGame(g));assert.equal(JSON.stringify(l),original);}
 assert.ok(QUEST_LEVELS.slice(16).some(l=>new Set(l.tiles.filter(t=>t.gate).map(t=>t.gate.kind)).size===2));
});
test('a key must be matched, not held in the tray; undo restores both the key and lock',()=>{
 const g=questGame(1),locked=g.tiles.find(t=>t.gate),[a,b]=locked.gate.sources;
 assert.equal(isFree(g.tiles,locked),false);pick(g,a);assert.equal(gateBlocked(g.tiles,locked),true);pick(g,b);assert.equal(gateBlocked(g.tiles,locked),false);assert.ok(undo(g));assert.equal(gateBlocked(g.tiles,locked),true);assert.equal(g.tiles[a].place,'tray');assert.ok(validGame(g));
});
test('bud dew depends on nearby matched tiles; unrelated pairs do not open it',()=>{
 const g=questGame(9),bud=g.tiles.find(t=>t.gate),[a,b]=bud.gate.sources;
 pick(g,2);pick(g,3);assert.equal(gateProgress(g.tiles,bud).count,0);pick(g,a);pick(g,b);assert.equal(gateProgress(g.tiles,bud).open,true);g.tools.undo=5;assert.ok(undo(g));assert.equal(gateProgress(g.tiles,bud).count,0);
});
test('endgame solver uses gate-aware moves and its suggested path really wins',()=>{
 for(const n of [1,9,17]){const g=questGame(n);const result=analyzeEndgame(g,{maxTiles:40,maxNodes:10000});assert.equal(result.status,'solved');for(const id of result.plan)assert.ok(pick(g,id,10000).ok);assert.equal(g.status,'won');}
});
test('exact replay preserves mechanics; shuffle rejects without spending or changing the board',()=>{
 const g=questGame(17);g.tools={hint:5,undo:5,shuffle:5};pick(g,QUEST_LEVELS[16].solution[0]);const before=copy(g);assert.equal(reshuffle(g),false);assert.deepEqual(g,before);const next=replayLevel(g);assert.equal(next.mode,'quest');assert.equal(next.questId,17);assert.deepEqual(next.initialTiles,g.initialTiles);assert.ok(validGame(next));
});
test('all 24 real session clears unlock the next puzzle and rewards never repeat on replay/import',()=>{
 const {session:s,storage,catalog}=setup();assert.equal(s.startQuest(2).invalid,true);const main=copy(s.save.completed),inventory=copy(s.save.inventory);
 for(let n=1;n<=24;n++){assert.ok(s.startQuest(n).ok);for(const id of QUEST_LEVELS[n-1].solution)assert.ok(s.select(id).ok);assert.ok(s.save.collection.quests[n]);s.settle();}
 assert.deepEqual(s.save.completed,main);assert.equal(s.save.inventory.hint,inventory.hint+24);assert.equal(s.save.inventory.undo,inventory.undo+24);assert.equal(s.save.retention.gardenDays.length,1);
 const loaded=new GameSession({storage,catalog});assert.equal(Object.keys(loaded.save.collection.quests).length,24);assert.deepEqual(loaded.save.inventory,s.save.inventory);loaded.importSave(loaded.exportSave());assert.deepEqual(loaded.save.inventory,s.save.inventory);
});
test('switching main, daily and garden retains all three independent unfinished games',()=>{
 const {session:s}=setup();s.start(4);s.select(pack.levels[3].solution[0]);const main=copy(s.game);s.start(null,{date:'2026-12-01'});const daily=copy(s.game);s.startQuest(1);s.select(0);const quest=copy(s.game);s.start();assert.deepEqual(s.game,main);assert.deepEqual(s.save.dailyGame,daily);assert.deepEqual(s.save.questGame,quest);s.startQuest(1);assert.deepEqual(s.game,quest);s.restart();assert.equal(s.game.tray.length,0);assert.deepEqual(s.save.game,main);assert.equal(s.failedSave,false);
});
test('debug clears never award garden completion or bypass the sequential gate',()=>{
 const s=defaults();for(let n=1;n<=3;n++)s.completed[n]={score:100,elapsed:10};const g=questGame(1);finish(g);g.debugCompleted=true;const balance=copy(s.inventory);assert.equal(settleQuest(s,g).firstClear,false);assert.deepEqual(s.inventory,balance);assert.equal(questUnlocked(s,2),false);
});
test('24 permanent treasures claim once, place freely and unlock all decks with no tool cost',()=>{
 const s=defaults(),balance=copy(s.inventory);assert.equal(equipDeck(s,'animals'),false);assert.equal(claimCollectible(s,'treasure-1'),false);
 for(let i=1;i<=30;i++)s.completed[i]={score:100,elapsed:10};for(let i=1;i<=24;i++)s.collection.quests[i]={score:100,elapsed:10};for(let i=1;i<=5;i++)s.journey.daily[`2026-11-0${i}`]={score:100,elapsed:10};
 for(const c of COLLECTIBLES){assert.equal(claimCollectible(s,c.id),true);assert.equal(claimCollectible(s,c.id),false);assert.equal(placeCollectible(s,c.id),true);}for(const d of DECKS)assert.ok(equipDeck(s,d.id));assert.deepEqual(s.inventory,balance);assert.equal(s.collection.placed.length,24);assert.ok(placeCollectible(s,'treasure-1'));assert.equal(s.collection.placed.length,23);const restored=normalizeSave(s).data;assert.deepEqual(restored.collection,s.collection);assert.equal(restored.settings.deck,DECKS.at(-1).id);
});
test('old saves migrate and malformed collection ownership/gates are rejected or isolated',()=>{
 const raw=defaults();delete raw.collection;delete raw.settings.deck;assert.deepEqual(normalizeSave(raw).data.collection,emptyCollection());assert.equal(normalizeSave(raw).data.settings.deck,'classic');
 const c=emptyCollection();c.placed=['treasure-1'];assert.throws(()=>normalizeCollection(c));c.placed=[];c.quests[25]={score:1,elapsed:1};assert.throws(()=>normalizeCollection(c));
 const s=defaults();s.questGame=questGame(1);s.questGame.tiles[6].gate.sources=[999,0];assert.equal(normalizeSave(s).discardedGame,true);s.questGame=questGame(1);s.questGame.rulesVersion='tray-four-v1';assert.equal(validGame(s.questGame),false);s.questGame=questGame(1);s.game=s.questGame;s.questGame=null;assert.equal(normalizeSave(s).data.game,null);
});

test('opera deck requires six claimed treasures and survives save restore without changing progress',()=>{
 const s=defaults();for(let i=1;i<=10;i++)s.completed[i]={score:100,elapsed:20};for(let i=1;i<=3;i++)s.collection.quests[i]={score:100,elapsed:20};
 const progress=copy(s.completed),inventory=copy(s.inventory);
 for(let i=0;i<5;i++)assert.ok(claimCollectible(s,COLLECTIBLES[i].id));
 assert.equal(equipDeck(s,'opera'),false);assert.equal(s.settings.deck,'classic');
 assert.ok(claimCollectible(s,COLLECTIBLES[5].id));assert.ok(equipDeck(s,'opera'));
 const restored=normalizeSave(s).data;assert.equal(restored.settings.deck,'opera');assert.deepEqual(restored.inventory,inventory);assert.deepEqual(restored.completed,progress);
 s.settings.operaStage=false;assert.equal(normalizeSave(s).data.settings.operaStage,false);
 const locked=defaults();locked.settings.deck='opera';assert.equal(normalizeSave(locked).data.settings.deck,'classic');
});

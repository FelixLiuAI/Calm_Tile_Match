import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,normalizeSave} from './progress.mjs';
import {GameSession} from './mini/session.mjs';
import {gameFromLevel,isFree,validGame} from './core.mjs';
import {deckOwned,equipDeck} from './collection.mjs';
import {roleAt,mainStage,stageDeck,stageKind,tileVeil,revealTile,revealHints} from './stages.mjs';
import {albumEntries,rewardCards} from './travel.mjs';
import {claimAchievement,OPERA_STAMPS} from './journey.mjs';
import {claimAndEquip,rewardQueue} from './engagement.mjs';
import {visit} from './adventure.mjs';
import {lobbyView} from './lobby.mjs';
import {FESTIVALS} from './festival-config.mjs';
import {festivalViews,recordFestivalWin} from './festivals.mjs';

const now=Date.UTC(2026,11,18,4),tr=k=>k;
const read=file=>JSON.parse(readFileSync(new URL('./levels/'+file,import.meta.url)));
const manifest=read('manifest.json');
const levels=manifest.packs.slice(0,2).flatMap(p=>read(p.file).levels);
function session(){
 const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const catalog={manifest,get:n=>structuredClone(levels[n-1])};
 return ()=>new GameSession({storage,catalog,now:()=>now});
}
function win(s,n){
 assert.ok(s.start(n).ok);
 for(const id of levels[n-1].solution)assert.ok(s.select(id).ok);
 return s.receipt;
}
test('map first win skips completed teaching, including on legacy saves; deck notice clears on equip',()=>{
 const reload=session(),s=reload();win(s,1);
 assert.ok(lobbyView(s.save,1000,now,tr).fresh);
 assert.ok(equipDeck(s.save,'botanical'));
 assert.equal(lobbyView(s.save,1000,now,tr).fresh,false);
 s.save.lessonDone=false;s.persist();
 const next=reload();assert.ok(next.start().ok);assert.equal(next.game.level,2);assert.ok(!next.game.lesson);
 assert.equal(next.save.settings.deck,'botanical');
});
test('special levels leave tutorials, quests and daily unchanged; bonus applies once per level',()=>{
 assert.deepEqual([1,2,3,4,7,8,10,12,16,19,24].map(stageKind),['','','','luck','treasure','opera','finale','ice','mist','bloom','luck']);
 for(const other of [{lesson:true},{mode:'daily'},{mode:'quest'}])assert.equal(mainStage({level:8,...other}),'');
 const reload=session();let s=reload();
 for(let n=1;n<=7;n++){
  const first=win(s,n);
  if(n!==4&&n!==7)continue;
  assert.equal(first.reward[n===4?'hint':'undo'],2);
  const inventory=structuredClone(s.save.inventory);s=reload();
  assert.equal(win(s,n).firstClear,false);assert.deepEqual(s.save.inventory,inventory);
 }
});
for(const n of [12,16])test('veil on '+n+' survives reload, invalid IDs are rejected, reveal costs no tools or slots',()=>{
 const reload=session(),s=reload();
 for(let i=1;i<n;i++)s.save.completed[i]={score:10,elapsed:10};
 s.save.unlocked=n;s.save.lessonDone=true;s.start(n);
 const g=s.game,t=g.tiles.find(t=>isFree(g.tiles,t)&&tileVeil(g,t,new Set()));
 const balance=structuredClone(s.save.inventory);
 assert.ok(t);assert.ok(revealTile(g,t));assert.ok(!revealTile(g,t));s.persist();
 const loaded=reload();assert.deepEqual(loaded.game.revealed,[t.id]);
 assert.deepEqual(loaded.game.tray,[]);assert.deepEqual(loaded.save.inventory,balance);
 const other=g.tiles.find(v=>v!==t&&tileVeil(g,v,new Set()));
 revealHints(g,[other.id]);assert.ok(g.revealed.includes(other.id));
 assert.ok(validGame(g));assert.ok(!validGame({...g,revealed:[g.tiles.length]}));
});
test('opera trials are temporary, stamps are awarded for distinct roles and frame needs claiming',()=>{
 const s=defaults(),g=gameFromLevel(levels[7]);assert.equal(stageDeck(g,s.settings),'opera');
 assert.equal(deckOwned(s,'opera'),false);g.customDeck=true;assert.equal(stageDeck(g,s.settings),s.settings.face);
 assert.deepEqual(OPERA_STAMPS.map(roleAt),['生','旦','净','丑']);
 for(const n of OPERA_STAMPS){assert.equal(claimAchievement(s,'opera-roles'),null);s.completed[n]={score:10,elapsed:10};}
 assert.ok(!s.journey.frames.includes('opera'));assert.ok(claimAndEquip(s,'frame','opera'));
 assert.equal(claimAchievement(s,'opera-roles'),null);assert.equal(normalizeSave(s).data.localProfile.frame,'opera');
});
test('album lists the five tabletops; unlock and selection survive save migration',()=>{
 const s=defaults();assert.equal(albumEntries(s,now,1,tr).filter(e=>e.theme).length,5);
 for(const [id,target]of [['night',6],['maple',16]]){
  for(let n=1;n<target;n++)s.completed[n]={score:10,elapsed:10};
  assert.equal(claimAndEquip(s,'theme',id),false);
  s.completed[target]={score:10,elapsed:10};assert.ok(claimAndEquip(s,'theme',id));
  assert.equal(normalizeSave(s).data.settings.theme,id);
 }
});
test('returning next day prioritizes daily once, all reward tabs use the same total',()=>{
 const s=defaults();visit(s,now);
 for(let n=1;n<=9;n++)s.completed[n]={score:10,elapsed:10};
 const tomorrow=now+86400000;visit(s,tomorrow);
 assert.equal(lobbyView(s,1000,tomorrow,tr).goal.action,'daily');
 s.completed[10]={score:10,elapsed:10};
 assert.equal(lobbyView(s,1000,tomorrow,tr).goal.action,'chapter-one');
 for(let tab=0;tab<4;tab++){
  const v=rewardCards(s,tomorrow,tab,tr,()=>'+1');assert.ok(v.cards.length);
  assert.equal(v.count,rewardQueue(s,tomorrow).length);assert.ok(albumEntries(s,tomorrow,tab,tr).length);
 }
});
test('each festival uses independent progress and dates',()=>{
 const s=defaults();for(let i=1;i<=3;i++)s.completed[i]={score:10,elapsed:10};
 for(const c of FESTIVALS){
  const at=Date.parse(c.startsAt);
  assert.deepEqual(festivalViews(s,at).filter(f=>f.status==='active').map(f=>f.config.id),[c.id]);
  recordFestivalWin(s,{status:'won',level:1,finishedAt:at},at);
  assert.deepEqual(s.festivals.records[c.id].main,[1]);
 }
 assert.equal(Object.keys(normalizeSave(s).data.festivals.records).length,3);
});

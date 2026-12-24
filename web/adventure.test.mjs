import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaults, normalizeSave } from './progress.mjs';
import { collectEarned, placeCollectible, deckOwned, equipDeck, routesFor, albumCount, albumMonth, earlyGoal, DECKS, COLLECTIBLES, COURTS } from './collection.mjs';
import { trialBoard, trialPick, trialTile, visit, welcomeGift, checkStar } from './adventure.mjs';
import { GameSession } from './mini/session.mjs';
import { trackOutcome } from './retention.mjs';
const manifest=JSON.parse(readFileSync(new URL('./levels/manifest.json',import.meta.url)));
const levels=manifest.packs.slice(0,2).flatMap(p=>JSON.parse(readFileSync(new URL('./levels/'+p.file,import.meta.url))).levels);
const catalog={manifest,get:n=>structuredClone(levels[n-1])};
function setup(){
 const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 const s=new GameSession({storage,catalog});s.save.lessonDone=true;
 return {s,reload:()=>new GameSession({storage,catalog})};
}
function win(s,n){
 assert.ok(s.start(n).ok);
 for(const id of levels[n-1].solution)assert.ok(s.select(id).ok);
 return s.receipt;
}
test('automatic collection, a stored decoration, Opera at six, active board and replay survive restart',()=>{
 const {s,reload}=setup();
 assert.deepEqual(win(s,1).decks.map(d=>d.id),['botanical']);
 assert.ok(placeCollectible(s.save,'treasure-1'));assert.ok(equipDeck(s.save,'botanical'));
 for(let n=2;n<20;n++)win(s,n);
 assert.equal(s.save.collection.claimed.length,5);assert.equal(equipDeck(s.save,'opera'),false);
 assert.deepEqual(win(s,20).decks.map(d=>d.id),['opera']);assert.ok(equipDeck(s.save,'opera'));
 const balance=structuredClone(s.save.inventory);
 assert.equal(win(s,20).items.length,0);assert.deepEqual(s.save.inventory,balance);
 s.start(21);s.select(levels[20].solution[0]);const loaded=reload();
 assert.equal(loaded.save.settings.deck,'opera');assert.equal(loaded.save.collection.placed.includes('treasure-1'),false);
 assert.deepEqual(loaded.game.tray,s.game.tray);assert.equal(loaded.save.collection.claimed.length,6);
});
test('legacy backfill only awards eligible items, preserves court and previously put-away items',()=>{
 const s=defaults();delete s.adventure;
 for(let i=1;i<=6;i++)s.completed[i]={score:100,elapsed:20};
 s.collection.claimed=['treasure-1'];s.collection.court=2;
 const next=normalizeSave(s).data;assert.deepEqual(next.collection.placed,['treasure-2','treasure-3']);
 assert.equal(next.collection.court,2);assert.deepEqual(next.inventory,s.inventory);
 assert.deepEqual(normalizeSave(next).data.collection,next.collection);assert.equal(deckOwned(next,'opera'),false);
});
test('trial pairs require two different matching tiles, can finish with no campaign writes',()=>{
 const {s}=setup();s.start(1);s.select(4);const before=structuredClone(s.save),t=trialBoard('opera');
 trialPick(t,0);trialPick(t,0);assert.deepEqual(t.matched,[]);trialPick(t,0);trialPick(t,1);assert.deepEqual(t.matched,[]);
 for(const i of [4,0,5,2,7,3,6])trialPick(t,i);
 assert.equal(t.matched.length,8);assert.deepEqual(s.save,before);assert.equal(trialBoard('missing'),null);
 assert.equal(routesFor(s.save).some(g=>g.route.metric==='quest'),false);
});
test('new clears earn streak chests once and full trays interrupt even after revival',()=>{
 const {s}=setup();win(s,1);win(s,2);assert.equal(win(s,3).chest,'hint');
 assert.equal(win(s,3).chest,null);assert.equal(s.save.adventure.streak,3);
 s.start(4);s.game.failedAttempts=1;s.game.status='lost';trackOutcome(s.save,s.game,s.time());assert.equal(s.save.adventure.streak,0);
 assert.ok(s.tool('revive').ok);for(const i of levels[3].solution)s.select(i);
 assert.equal(s.save.adventure.streak,0);
 const result=win(s,5);assert.equal(result.star,true);assert.equal(win(s,5).star,false);assert.deepEqual(s.save.adventure.stars,[5]);
});
test('return gift needs three calendar days, cannot be repeated or triggered by rollback',()=>{
 const s=defaults(),today=Date.parse('2026-12-01T10:00:00+08:00'),day=86400000;
 visit(s,today);visit(s,today+day);assert.equal(welcomeGift(s),false);
 visit(s,today+4*day);assert.ok(welcomeGift(s));visit(s,today);visit(s,today+4*day);assert.equal(welcomeGift(s),false);
 assert.equal(s.inventory.hint,11);
});
test('monthly flower cards count distinct dates in one month, with permanent rewards for catch-up',()=>{
 const s=defaults();for(const date of ['2026-11-01','2026-12-02'])s.journey.daily[date]={score:1,elapsed:1};
 collectEarned(s);assert.equal(s.collection.claimed.includes('treasure-73'),false);
 s.journey.daily['2026-11-02']={score:2,elapsed:1};assert.ok(collectEarned(s).items.some(t=>t.id==='treasure-73'));
 assert.equal(albumCount(s,'2026-12'),1);assert.equal(collectEarned(s).items.length,0);
});
import { lessonCue, newGame, pick, isFree } from './core.mjs';
import { translate } from './i18n.mjs';
import { drawTreasure } from './collection-art.mjs';

test('each tutorial cue is playable, follows changing faces and matches a tray tile first',()=>{
 for(let stage=0;stage<3;stage++){
  const g=newGame(1,1,true,stage);
  if(stage===1)pick(g,0,0); // 不按教程顺序，先拿最上方的圆纹牌。
  while(g.status==='playing'){
   const pair=lessonCue(g).ids;
   assert.equal(pair.length,2);
   assert.equal(g.tiles[pair[0]].face,g.tiles[pair[1]].face);
   if(g.tray.length)assert.ok(g.tray.includes(pair[0]));
   const id=pair.find(id=>isFree(g.tiles,g.tiles[id]));
   assert.ok(pick(g,id,0).ok);
  }
  assert.equal(g.status,'won');
 }
});
test('trial fog, ice and key variants always offer a solution and cannot bypass locks',()=>{
 for(let kind=1;kind<=3;kind++)for(const d of DECKS){
  const t=trialBoard(d.id,kind);
  if(kind===1){
   const i=t.faces.findIndex(f=>f!==t.faces[0]);
   assert.ok(trialTile(t,0).hidden);trialPick(t,0);trialPick(t,i);
   assert.deepEqual(t.miss,[0,i]);assert.ok(!trialTile(t,i).hidden);
   trialPick(t,0);assert.ok(trialTile(t,i).hidden);trialPick(t,0);
  }else{
   const blocked=t.faces.findIndex((_,i)=>trialTile(t,i).blocked);
   assert.ok(blocked>=0);trialPick(t,blocked);assert.equal(t.selected,null);
  }
  for(let turn=0;turn<4;turn++){
   const a=t.faces.findIndex((_,i)=>!t.matched.includes(i)&&!trialTile(t,i).blocked);
   assert.ok(a>=0);
   const b=t.faces.findIndex((f,i)=>i!==a&&f===t.faces[a]);
   trialPick(t,a);assert.ok(trialPick(t,b));
  }
  assert.equal(t.matched.length,8);
 }
});
test('all 80 court items have drawings, are attainable, and stay owned without re-placing after migration',()=>{
 const s=defaults();
 for(let i=1;i<=1000;i++)s.completed[i]={score:1,elapsed:2};
 for(let i=1;i<=24;i++)s.collection.quests[i]={score:1,elapsed:2};
 for(let i=1;i<=16;i++)s.journey.daily['2026-11-'+String(i).padStart(2,'0')]={score:1,elapsed:2};
 assert.equal(collectEarned(s).items.length,80);assert.equal(COURTS.length,8);
 assert.equal(new Set(COLLECTIBLES.map(t=>t.id)).size,80);
 for(const d of DECKS)assert.ok(equipDeck(s,d.id));
 for(const [index,item] of COLLECTIBLES.entries()){
  let draws=0;
  const ctx=new Proxy({},{get:(_,k)=>()=>{if(['stroke','fill','fillRect'].includes(k))draws++;}});
  drawTreasure(ctx,index,0,0,60);
  assert.ok(draws>0,item.name);assert.ok(placeCollectible(s,item.id));
 }
 assert.equal(collectEarned(s).items.length,0);assert.deepEqual(s.collection.placed,[]);
 assert.equal(routesFor(s).length,0);
});
test('Opera home goal changes with progress, alternative paths remain visible and do not double count',()=>{
 const s=defaults();s.completed[1]={score:100,elapsed:2};collectEarned(s);
 assert.match(earlyGoal(s,(k,v)=>translate('zh',k,v)).title,/1\/6/);
 assert.deepEqual(routesFor(s).filter(g=>g.item.name==='石灯').map(g=>g.route.metric),['lantern','main']);
 s.lantern.completed[1]={};s.completed[2]=s.completed[3]={score:100,elapsed:2};
 assert.equal(collectEarned(s).items.length,1);
 assert.match(earlyGoal(s,(k,v)=>translate('en',k,v)).title,/2\/6/);
 s.journey.daily={'2026-10-10':{},'2026-10-11':{},'2026-11-11':{}};
 assert.equal(albumMonth(s,'2026-12-01'),'2026-10');
 s.journey.daily['2026-11-12']={};assert.equal(albumMonth(s,'2026-12-01'),'2026-11');
});
test('an old settlement cannot imply no undos, and a real undo precludes a challenge star',()=>{
 const s=defaults(),g={level:10,status:'won',playAudit:{done:true}};
 assert.equal(checkStar(s,g),false);
 g.playAudit.starEligible=true;g.usedUndo=true;assert.equal(checkStar(s,g),false);
 g.usedUndo=false;assert.ok(checkStar(s,g));assert.equal(checkStar(s,g),false);
});

test('an optional wish survives restart and never unlocks a deck, spends items or forces equip',async()=>{
 const {wishDeck,wishLabel,toggleWish}=await import('./collection.mjs');
 const {homeGoal}=await import('./lobby.mjs');
 const {translate}=await import('./i18n.mjs');
 const tr=(k,args)=>translate('zh',k,args);
 const {s,reload}=setup();
 win(s,1);
 const before=structuredClone(s.save.collection.claimed);
 assert.equal(toggleWish(s.save,'classic'),false);
 assert.equal(toggleWish(s.save,'missing'),false);
 assert.ok(toggleWish(s.save,'animals'));
 assert.ok(toggleWish(s.save,'opera'));
 assert.equal(equipDeck(s.save,'opera'),false);
 assert.deepEqual(s.save.collection.claimed,before);
 s.persist();const saved=reload().save;
 assert.equal(wishDeck(saved).id,'opera');
 assert.equal(homeGoal(saved,{count:1},s.time(),tr).text,'心愿 · 梨园雅集还差 5 件');
 for(let i=2;i<=20;i++)saved.completed[i]={score:10,elapsed:12};
 collectEarned(saved);
 assert.equal(wishLabel(saved,tr),'心愿达成 · 换上梨园雅集');
 assert.equal(saved.settings.deck,'classic');
 assert.ok(equipDeck(saved,'opera'));assert.equal(wishDeck(saved),undefined);
 assert.ok(toggleWish(saved,'animals'));assert.ok(toggleWish(saved,'animals'));
 assert.equal(wishLabel(saved,tr),'');
});
test('Opera ensemble pairs all four different marked costumes in any order, not regular tiles',()=>{
 assert.equal(trialBoard('tea',4),null);
 const trial=trialBoard('opera',4);
 const ids=trial.faces.map((_,i)=>i);
 const marked=ids.filter(i=>trialTile(trial,i).mark==='戏');
 const other=ids.filter(i=>!marked.includes(i));
 assert.equal(new Set(marked.map(i=>trial.faces[i])).size,4);
 const walk=(t,left)=>{
  if(!left.length){
   const [i,j,k,l]=other.sort((a,b)=>t.faces[a].localeCompare(t.faces[b]));
   assert.equal(trialPick(t,i),false);assert.equal(trialPick(t,j),true);
   assert.equal(trialPick(t,k),false);assert.equal(trialPick(t,l),true);
   assert.equal(t.matched.length,8);return;
  }
  for(const i of left){
   const next=structuredClone(t);
   assert.equal(trialPick(next,i),left.length%2===1);
   walk(next,left.filter(n=>n!==i));
  }
 };
 walk(trial,marked);
 trialPick(trial,marked[0]);assert.equal(trialPick(trial,other[0]),false);
 assert.equal(trial.matched.length,0);
});

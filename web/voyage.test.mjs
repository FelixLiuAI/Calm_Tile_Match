import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,normalizeSave,settleWin} from './progress.mjs';
import {earnedSeals,sceneView,selectScene,recordVoyage,monthSeal,sealName,traveler,secretBoard,finishSecret,voyageCards} from './voyage.mjs';
import {dailyGame,dailyTier,settleDaily,claimAchievement} from './journey.mjs';
import {stageFeat,stageKind,tileVeil,revealTile} from './stages.mjs';
import {trialPick} from './adventure.mjs';
import {pick,gameFromLevel,validGame,undo,replayLevel} from './core.mjs';
import {GameSession} from './mini/session.mjs';
import {claimAvailable} from './engagement.mjs';
import {rewardCards} from './travel.mjs';
import {dayKey,activityView} from './activities.mjs';
const read=file=>JSON.parse(readFileSync(new URL('./levels/'+file,import.meta.url)));
const manifest=read('manifest.json'),levels=manifest.packs.flatMap(p=>read(p.file).levels);
const sat=Date.parse('2026-12-19T10:00:00+08:00'),day=86400000;
const win=(s,n,t=sat)=>recordVoyage(s,{status:'won',level:n},t);
test('eight landscapes follow first clears, old save restores without expenditure or forced selection',()=>{
 const s=defaults(),balance={...s.inventory};delete s.voyage;
 for(let n=1;n<=19;n++)s.completed[n]={score:30,elapsed:10};
 const v=normalizeSave(s).data;
 assert.equal(sceneView(v).pieces,5);assert.ok(!selectScene(v,0));
 v.completed[20]={score:20,elapsed:8};assert.ok(selectScene(v,0));
 assert.equal(normalizeSave(v).data.voyage.scene,0);
 assert.deepEqual(v.inventory,balance);
 assert.equal(selectScene(v,1),false);
 for(let n=21;n<=500;n++)v.completed[n]={score:30,elapsed:10};
 for(let i=0;i<8;i++)assert.ok(selectScene(v,i));
 assert.ok(selectScene(v,-1));assert.equal(v.voyage.scene,-1);
});
test('weekend bonus is independent, cannot be farmed, expired or rolled back',()=>{
 const s=defaults();win(s,1);win(s,1);win(s,2);assert.equal(secretBoard(s,sat),null);
 win(s,3);const board=secretBoard(s,sat);assert.ok(board);
 assert.equal(finishSecret(s,board,sat),false);
 for(const face of new Set(board.faces))board.faces.forEach((f,i)=>{if(face===f)trialPick(board,i);});
 assert.ok(finishSecret(s,board,sat));assert.equal(finishSecret(s,board,sat),false);
 assert.equal(s.game,null);assert.equal(s.voyage.stamps.length,3);
 for(let i=4;i<=12;i++)win(s,i);assert.equal(s.voyage.wins.length,10);
 assert.equal(s.voyage.stamps.length,5);const loaded=normalizeSave(s).data;
 win(loaded,1,sat+day*2);win(loaded,3,sat);assert.equal(loaded.voyage.wins.length,1);
 assert.equal(secretBoard(loaded,sat+2*day),null);assert.equal(finishSecret(loaded,board,sat+2*day),false);
 assert.equal(voyageCards(loaded,sat+2*day,x=>x).some(c=>c.action==='hunt'),false);
 assert.throws(()=>normalizeSave({...s,voyage:{...s.voyage,weekend:['m1','m1']}}));
});
test('monthly stamps use challenge date and first dates ramp up before standard size',()=>{
 const s=defaults();
 for(let i=0;i<5;i++){
  const d=dayKey(sat-(6-i)*day),tier=dailyTier(s,d),g=dailyGame(d,sat,tier);
  assert.equal(tier,[2,4,6,0,0][i]);if(i<3)assert.equal(g.tiles.length,[20,32,42][i]);
  g.status='won';settleDaily(s,g);assert.equal(dailyTier(s,d),tier);
 }
 monthSeal(s,'2026-12');assert.deepEqual(s.voyage.stamps,['month-2026-12']);
 assert.equal(sealName(s.voyage.stamps[0]),'冬梅');assert.equal(traveler(s).xp,85);
 assert.equal(normalizeSave(s).data.journey.daily['2026-12-13'].tier,2);
});
test('each optional feat is attainable on the published solution, with no change to the board',()=>{
 let checked=0;
 for(const level of levels){
  if(!['luck','treasure','bloom'].includes(stageKind(level.number)))continue;
  const g=gameFromLevel(level);
  for(const id of level.solution){assert.ok(pick(g,id).ok);g.history=[];}
  assert.equal(stageFeat(g),true,'level '+g.level);
  assert.deepEqual(replayLevel(g).stageFaces,g.stageFaces);checked++;
 }
 assert.equal(checked,150);
});
test('undo removes key progress, repeated wins never duplicate feats or supplies',()=>{
 const g=gameFromLevel(levels[6]),s=defaults(),ids=levels[6].solution;
 g.tools.undo=1;pick(g,ids[0]);pick(g,ids[1]);assert.ok(g.keyFound);
 assert.ok(undo(g));assert.ok(!g.keyFound);assert.ok(validGame(g));
 for(const id of ids.slice(1))pick(g,id);
 assert.ok(settleWin(s,g,1000,manifest.chapterReward).feat);
 const balance={...s.inventory};
 assert.ok(!settleWin(s,g,1000,manifest.chapterReward).feat);
 assert.deepEqual(s.inventory,balance);assert.deepEqual(s.voyage.feats,[7]);
});
test('late mist keeps one preview, chapter two finale mixes two reversible veils',()=>{
 const g=gameFromLevel(levels[35]),fog=g.tiles.filter(t=>tileVeil(g,t,new Set()));
 revealTile(g,fog[0]);revealTile(g,fog[1]);assert.deepEqual(g.revealed,[fog[1].id]);
 const f=gameFromLevel(levels[19]);
 assert.deepEqual(new Set(f.tiles.map(t=>tileVeil(f,t,new Set()))),new Set(['','冰','雾']));
});
test('first week: seven distinct days, seven-day frame, sustainable tool grants and actionable recommendations',()=>{
 let t=sat-day;const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const catalog={manifest,get:n=>structuredClone(levels[n-1])};
 const session=new GameSession({storage,catalog,now:()=>t});session.save.lessonDone=true;
 for(let i=0;i<7;i++){
  session.show();
  for(let n=i*5+1;n<=i*5+5;n++){
   assert.ok(session.start(n).ok);
   for(const id of levels[n-1].solution){t+=1500;assert.ok(session.select(id).ok);}
   assert.ok(!session.failedSave);
  }
  session.mutate(claimAvailable);
  assert.ok(rewardCards(session.save,t,0,k=>k,()=>'+').cards.every(c=>c.detail!=='已领取'&&!c.detail.endsWith(' · 已领取')));
  session.hide();t+=day;
 }
 const s=session.save;
 assert.ok(s.journey.frames.includes('panda'));assert.equal(claimAchievement(s,'panda-week'),null);
 assert.equal(s.localProfile.frame,'plain');
 console.log('Seven days without tool use:',s.inventory);
 assert.ok(s.inventory.hint<65&&s.inventory.undo<80&&s.inventory.shuffle<32);
 assert.ok(!normalizeSave(s).discardedGame);
});

test('undoing and matching the same pair cannot inflate daily progress or spend twice',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const catalog={manifest,get:n=>structuredClone(levels[n-1])};
 const s=new GameSession({storage,catalog,now:()=>sat});s.save.lessonDone=true;s.save.unlocked=2;
 s.start(2);const [a,b]=levels[1].solution;s.select(a);s.select(b);
 assert.equal(s.save.journey.pairs,1);assert.ok(s.tool('undo').ok);s.select(b);
 assert.equal(s.save.journey.pairs,1);assert.equal(activityView(s.save,sat).daily.pairs,1);
 assert.deepEqual(normalizeSave(s.save).data.retention.usage,{hint:0,undo:1,shuffle:0});
});

test('legacy month progress unlocks one keepsake and has one correctly routed claim card',()=>{
 const s=defaults();delete s.voyage;
 for(let i=1;i<=5;i++)s.journey.daily['2026-11-0'+i]={elapsed:30,score:20};
 const v=normalizeSave(s).data;
 assert.deepEqual(v.voyage.stamps,['month-2026-11']);
 assert.deepEqual(v.inventory,s.inventory);
 const cards=rewardCards(v,sat,0,k=>k,()=>'+').cards;
 assert.deepEqual(cards.filter(c=>c.ready&&c.month).map(c=>c.month),['2026-11']);
 assert.ok(!cards.some(c=>c.action==='daily'&&c.ready));
 assert.deepEqual(normalizeSave(v).data.voyage.stamps,v.voyage.stamps);
});

test('weekend settlement reports both earned stamps, without adding later prizes on revisit',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const catalog={manifest,get:n=>structuredClone(levels[n-1])};
 const s=new GameSession({storage,catalog,now:()=>sat});s.save.lessonDone=true;
 for(let n=1;n<=3;n++){s.start(n);for(const id of levels[n-1].solution)s.select(id);}
 const line=()=>earnedSeals(s.save,s.game,k=>k);
 assert.equal(line(),'✦ 初登印 · 周末宝印  +20 XP');
 s.save.voyage.stamps.push('secret-2026-12-14');
 assert.ok(!line().includes('夜市寻灯'));
});

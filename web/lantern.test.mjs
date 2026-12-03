import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, normalizeSave } from './progress.mjs';
import { LANTERN_LEVELS, rotateMask, lanternReach } from './lantern-levels.mjs';
import { startLantern, restartLantern, turnLantern, undoLantern, hintLantern, lanternView, normalizeLantern } from './lantern.mjs';
import { FESTIVALS } from './festival-config.mjs';
import { festivalViews, recordFestivalWin, claimFestivalMission, claimFestivalStage, recordFestivalLantern } from './festivals.mjs';
import { claimAvailable } from './engagement.mjs';
import { lanternMilestones, claimAchievement } from './journey.mjs';
import { newGame } from './core.mjs';
const now=Date.parse(FESTIVALS[0].startsAt)+1000,id=FESTIVALS[0].id;
function solve(save,n,time=now){
 assert.equal(startLantern(save,n),true);
 let turns=0;
 while(!lanternView(save).won){const h=hintLantern(save);assert.ok(h);assert.equal(turnLantern(save,h.index,time),true);assert.ok(++turns<=75,'bounded real rotations must solve');}
 return turns;
}
test('year-round milestones count unique clears, preserve Mahjong and remain claimable for old saves',()=>{
 const offSeason=Date.parse('2026-12-01T10:00:00+08:00');let s=defaults();s.game=newGame(1,1);
 const board=structuredClone(s.game),inventory={...s.inventory};
 for(const m of lanternMilestones(s))assert.equal(claimAchievement(s,m.id),null);
 for(let n=1;n<=20;n++){
  solve(s,n,offSeason);
  if(n===1){restartLantern(s);solve(s,1,offSeason);assert.equal(lanternMilestones(s)[1].value,1);}
  s=normalizeSave(JSON.parse(JSON.stringify(s))).data;
 }
 assert.deepEqual(s.festivals.records,{});assert.deepEqual(s.completed,{});assert.deepEqual(s.game,board);assert.deepEqual(s.inventory,inventory);
 assert.ok(lanternMilestones(s).every(m=>m.ready));
 for(const m of lanternMilestones(s)){assert.ok(claimAchievement(s,m.id));assert.equal(claimAchievement(s,m.id),null);}
 s=normalizeSave(JSON.parse(JSON.stringify(s))).data;
 assert.ok(s.journey.claimed.includes('lantern-20'));assert.ok(lanternMilestones(s).every(m=>m.claimed&&!m.ready));
 assert.deepEqual(s.inventory,{hint:inventory.hint+2,undo:inventory.undo+2,shuffle:inventory.shuffle+1});
});
test('hint rotation counts reach the displayed reference without rotating automatically',()=>{
 const s=defaults();
 for(let n=1;n<=20;n++){
  startLantern(s,n);let steps=0;
  while(!lanternView(s).won){
   const before=lanternView(s),hint=hintLantern(s);
   assert.ok(hint.rotations>=1&&hint.rotations<=3);
   assert.equal(rotateMask(before.masks[hint.index],hint.rotations),hint.mask);
   assert.deepEqual(lanternView(s).masks,before.masks);
   turnLantern(s,hint.index,now);assert.ok(++steps<=75);
  }
 }
});
test('20 hand-authored lantern boards have connected certificates, distinct layouts and non-winning starts',()=>{
 assert.equal(LANTERN_LEVELS.length,20);assert.equal(new Set(LANTERN_LEVELS.map(l=>JSON.stringify(l.solution))).size,20);
 for(const l of LANTERN_LEVELS){assert.ok(l.goals.every(i=>lanternReach(l,l.solution).has(i)));assert.equal(l.goals.every(i=>lanternReach(l,l.solution.map((m,i)=>rotateMask(m,l.turns[i]))).has(i)),false);}
 assert.equal(rotateMask(1),2);assert.equal(rotateMask(8),1);assert.equal(rotateMask(5,2),5);
});
test('connections are reciprocal and cannot wrap around row boundaries',()=>{
 const l={size:2};assert.deepEqual([...lanternReach(l,[2,2,0,0])],[0]);
 assert.deepEqual([...lanternReach(l,[2,10,8,0])],[0,1]);
 assert.deepEqual([...lanternReach(l,[4,0,1,0])],[0,2]);
});
test('rotations, undo, hints and reload preserve independent unfinished play without spending tools',()=>{
 let s=defaults();const old=structuredClone(s);assert.equal(startLantern(s,2),false);assert.equal(startLantern(s,1),true);
 const v=lanternView(s),i=v.masks.findIndex((m,i)=>m&&i>0),before=[...s.lantern.games[1].turns];
 assert.equal(turnLantern(s,0,now),false);assert.equal(turnLantern(s,-1,now),false);assert.equal(turnLantern(s,100,now),false);
 assert.equal(turnLantern(s,i,now),true);s=normalizeSave(JSON.parse(JSON.stringify(s))).data;assert.equal(s.lantern.games[1].moves,1);
 assert.equal(undoLantern(s),true);assert.deepEqual(s.lantern.games[1].turns,before);
 assert.ok(hintLantern(s));assert.deepEqual(s.inventory,old.inventory);assert.deepEqual(s.completed,old.completed);assert.equal(s.game,null);
 solve(s,1);startLantern(s,2);turnLantern(s,1,now);const board=structuredClone(s.lantern.games[2]);startLantern(s,1);startLantern(s,2);assert.deepEqual(s.lantern.games[2],board);
 restartLantern(s);assert.equal(lanternView(s).moves,0);assert.ok(s.lantern.completed[1]);
});
test('normal play through all 20 unlocks sequentially, survives restoration and earns all seasonal rewards without Mahjong',()=>{
 let s=defaults();claimAvailable(s,now);const inventory={...s.inventory};
 for(let n=1;n<=20;n++){solve(s,n);assert.ok(s.lantern.completed[n]);s=normalizeSave(JSON.parse(JSON.stringify(s))).data;}
 assert.equal(Object.keys(s.completed).length,0);assert.deepEqual(s.inventory,inventory);
 const view=festivalViews(s,now)[0];assert.equal(view.unlocked,true);assert.ok(view.missions.every(m=>m.ready&&m.value===0));
 claimAvailable(s,now);assert.equal(festivalViews(s,now)[0].badge,true);assert.deepEqual(s.inventory,{hint:inventory.hint+15,undo:inventory.undo+14,shuffle:inventory.shuffle+5});
 const after={...s.inventory};assert.equal(claimAvailable(s,now).count,0);
 startLantern(s,1);restartLantern(s);solve(s,1);assert.equal(s.festivals.records[id].lantern.length,20);claimAvailable(s,now);assert.deepEqual(s.inventory,after);
 assert.equal(turnLantern(s,1,now),false);assert.equal(undoLantern(s),false);
});
test('festival alternatives do not double count and old snapshots acquire only the additive alternative rules',()=>{
 const s=defaults();for(let n=1;n<=3;n++)s.completed[n]={score:1,elapsed:1};
 for(let n=1;n<=3;n++)recordFestivalWin(s,{status:'won',level:n,finishedAt:now},now);
 const r=s.festivals.records[id];r.config.revision=1;for(const m of r.config.missions)delete m.lanternTarget;delete r.lantern;
 assert.ok(claimFestivalMission(s,id,'main-3',now));assert.ok(claimFestivalStage(s,id,'gate',now));const inventory={...s.inventory};
 for(let n=1;n<=3;n++)recordFestivalLantern(s,n,now);
 assert.equal(claimFestivalMission(s,id,'main-3',now),null);assert.equal(claimFestivalStage(s,id,'gate',now),null);assert.deepEqual(s.inventory,inventory);assert.equal(r.config.missions[0].target,3);assert.equal(r.config.missions[0].lanternTarget,3);assert.doesNotThrow(()=>normalizeSave(s));
});
test('off-season play cannot earn historical festival progress; a new period requires another real clear',()=>{
 const s=defaults();solve(s,1,Date.parse(FESTIVALS[0].startsAt)-1);assert.deepEqual(s.festivals.records,{});
 startLantern(s,1);assert.equal(turnLantern(s,1,now),false);assert.deepEqual(s.festivals.records,{});
 restartLantern(s);solve(s,1);assert.deepEqual(s.festivals.records[id].lantern,[1]);
 recordFestivalLantern(s,2,Date.parse(FESTIVALS[0].endsAt));assert.deepEqual(s.festivals.records[id].lantern,[1]);
});
test('old saves migrate and malformed lantern saves cannot silently overwrite valid progress',()=>{
 const s=defaults();delete s.lantern;assert.deepEqual(normalizeSave(s).data.lantern,{current:1,games:{},completed:{}});
 const ready=defaults();startLantern(ready);const raw=ready.lantern;
 for(const change of [r=>r.current=21,r=>r.current=2,r=>r.games[1].turns[0]=1,r=>r.games[1].turns[1]=8,r=>r.games[1].history=[0],r=>r.completed[2]={moves:1,clears:1}]){const bad=structuredClone(raw);change(bad);assert.throws(()=>normalizeLantern(bad));}
});

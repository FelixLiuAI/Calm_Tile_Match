import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gameFromLevel,pick,replayLevel,reshuffle,validGame} from './core.mjs';
import {GameSession} from './mini/session.mjs';
import {normalizeSave,defaults} from './progress.mjs';
import {recordVoyage,selectScene,voyagePanel} from './voyage.mjs';
import {riverGoal,riverLevel,riverView,wearRiver,riverHint,pairLimit} from './river.mjs';
import {translate} from './i18n.mjs';
import {trackStart,trackOutcome} from './retention.mjs';

const read=name=>JSON.parse(readFileSync(new URL('./levels/'+name,import.meta.url)));
const manifest=read('manifest.json'),levels=manifest.packs.flatMap(p=>read(p.file).levels);
const now=Date.parse('2026-12-20T23:59:55+08:00'),tr=(k,v)=>translate('zh',k,v);
const catalog={manifest,get:n=>structuredClone(levels[n-1])};
function sessions(){
 const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 return (time=now)=>new GameSession({catalog,storage,now:()=>time});
}
test('all campaign certificates meet the two-lantern deadline, never replacing mechanics or stars',()=>{
 let targets=0;
 for(const level of levels){
  const g=gameFromLevel(level),n=level.number;
  assert.equal(!!riverGoal(g),riverLevel(n));
  if(!riverGoal(g))continue;
  targets++;
  assert.equal(new Set(g.riverFaces).size,2);
  for(const id of level.solution){
    assert.ok(pick(g,id).ok);
    if(g.riverLit)break;
  }
  assert.equal(riverGoal(g).won,true,'level '+n);
  assert.ok(g.tiles.filter(t=>t.place==='matched').length<=pairLimit(n)*2);
  assert.ok(validGame(g));
 }
 assert.equal(targets,449);
});
test('resume mid-flight, roll back the second light, replay before and after weekly rollover',()=>{
 const reload=sessions(),s=reload(),l=levels[1];
 s.save.lessonDone=true;s.save.unlocked=2;s.save.completed[1]={score:100,elapsed:10};
 assert.ok(s.start(2).ok);
 let n=0;
 while(!s.game.riverLit)assert.ok(s.select(l.solution[n++]).ok);
 assert.ok(!s.failedSave);assert.equal(s.save.voyage.river,undefined);
 const next=reload();assert.ok(next.start().ok);assert.deepEqual(next.game.riverFaces,s.game.riverFaces);
 assert.ok(next.tool('undo').ok);assert.ok(!next.game.riverLit);
 for(const id of l.solution.slice(n-1))assert.ok(next.select(id).ok);
 assert.equal(next.game.status,'won');assert.deepEqual(next.save.voyage.river,[2]);
 assert.equal(next.game.playAudit.riverAt,1);assert.equal(next.save.voyage.prints.classic[0],s.game.riverFaces[0]);
 assert.ok(next.mutate(v=>wearRiver(v,true)));next.settle();
 const monday=reload(now+12000);assert.equal(monday.save.voyage.night,true);
 assert.ok(monday.start(2).ok);for(const id of l.solution)monday.select(id);
 assert.equal(monday.game.playAudit.riverAt,undefined);
 assert.deepEqual(monday.save.voyage.river,[2]);assert.deepEqual(monday.save.voyage.wins,['m2']);
 assert.equal(monday.save.voyage.week,'2026-12-21');
});
test('late match wins normally and can be replayed, shuffle cannot move the deadline, legacy saves keep no targets',()=>{
 const l=levels[8],g=gameFromLevel(l),s=defaults();
 // 刻意把第二个目标设为后半局才出现的图案，隔离超时分支，不改正式关卡表。
 const early=l.solution.slice(0,10).map(i=>l.tiles[i].face);
 g.riverFaces[1]=l.tiles.find(t=>!early.includes(t.face)).face;
 trackStart(s,g);
 for(const id of l.solution)assert.ok(pick(g,id).ok);
 assert.equal(g.status,'won');assert.ok(riverGoal(g).miss);trackOutcome(s,g,now);
 assert.equal(s.voyage.river,undefined);assert.equal(s.voyage.wins.length,1);assert.equal(s.voyage.prints.classic.length,1);
 const r=replayLevel(g);assert.ok(!r.riverLit);assert.deepEqual(r.riverFaces,g.riverFaces);
 for(const id of l.solution.slice(0,4))pick(r,id);
 const left=riverGoal(r).left;r.tools.shuffle=1;assert.ok(reshuffle(r));assert.equal(riverGoal(r).left,left);
 delete r.riverLit;delete r.riverFaces;assert.ok(validGame(r));assert.equal(riverGoal(replayLevel(r)),null);
});
test('permanent scene unlocks in four steps, rejects duplicate data and never bypasses the other eight scenes',()=>{
 const s=defaults();assert.equal(wearRiver(s,true),false);
 for(const n of [2,3,6,9,11,13,14,17,21,22,23]){
  const l=levels[n-1],g=gameFromLevel(l);trackStart(s,g);for(const id of l.solution)pick(g,id);trackOutcome(s,g,now);
  const v=riverView(s,tr);
  assert.equal(v.step,[1,3,6,10].filter(t=>v.count>=t).length);
  assert.equal(selectScene(s,0),false);
 }
 assert.equal(s.voyage.river.length,10);assert.ok(wearRiver(s,true));
 assert.ok(normalizeSave(s).data.voyage.night);
 for(const river of [[2,2],[1],[4],['2'],null])assert.throws(()=>normalizeSave({...s,voyage:{...s.voyage,river}}));
 assert.ok(selectScene(s,-1));assert.equal(s.voyage.night,false);
});
test('no light from tutorials, previews or side modes, bilingual prompts have no untranslated placeholders',()=>{
 const level=levels[1],g=gameFromLevel(level);
 for(const id of level.solution)pick(g,id);
 for(const override of [{lesson:true},{mode:'daily',dailyDate:'2026-12-20'},{mode:'quest',questId:1},{debugCompleted:true}]){
   const s=defaults();recordVoyage(s,{...g,...override,playAudit:{}},now);
   assert.equal(s.voyage.river,undefined);
 }
 const en=(k,v)=>translate('en',k,v),s=defaults();s.unlocked=3;
 const view=voyagePanel(s,now,'river',en);
 assert.ok(view.rows.find(r=>r.go==='river-level'&&r.value===2));
 assert.doesNotMatch(JSON.stringify(view)+riverHint(riverGoal(gameFromLevel(level)),en),/[\u4e00-\u9fff]|\{n\}/);
});

test('the weekly ladder resets on Monday while a completed river scene stays lit',()=>{
 const s=defaults();
 for(const n of [2,3,6,9,11,13,14,17,21,22]){
   const l=levels[n-1],g=gameFromLevel(l);trackStart(s,g);
   for(const id of l.solution)pick(g,id);
   trackOutcome(s,g,now);
 }
 const view=t=>voyagePanel(s,t,'climb',tr).rows.find(r=>r.climb).climb;
 assert.equal(view(now).value,10);assert.ok(view(now).stops.every(s=>s.done));
 assert.equal(view(now+9000).value,0);assert.ok(view(now+9000).stops.every(s=>!s.done));
 assert.equal(riverView(s,tr).count,10);
});

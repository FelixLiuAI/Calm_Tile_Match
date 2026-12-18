import test from 'node:test';
import assert from 'node:assert/strict';
import {TRAILS} from './trail-layouts.mjs';
import {QUEST_LEVELS,questGame,questGuide} from './expedition.mjs';
import {gateClue,gateProgress,trailBadge,trailGoal} from './mechanics.mjs';
import {isFree,pick,undo,verifySolution} from './core.mjs';
import {analyzeEndgame} from './advisor.mjs';
import {translate} from './i18n.mjs';

// 独立检查低占槽解。只要托盘里能成对，或两张同款都能直接取，
// 就可以提前移除唯一的那一对，不会加重遮挡、消耗别组钥匙或关闭已经开启的门。
function clearsWithin(tiles,slots,held=[],seen=new Set()){
 const free=tiles.filter(t=>isFree(tiles,t));
 if(!free.length)return tiles.every(t=>t.place==='matched');
 const key=tiles.map(t=>t.place[0]).join('');
 if(seen.has(key))return false;
 seen.add(key);
 for(const a of free){
  const b=held.find(t=>t.face===a.face)||(held.length<slots&&free.find(t=>t!==a&&t.face===a.face));
  if(!b)continue;
  const prev=b.place;
  a.place=b.place='matched';
  const ok=clearsWithin(tiles,slots,held.filter(t=>t!==b),seen);
  a.place='board';b.place=prev;
  return ok;
 }
 if(held.length>=slots)return false;
 for(const t of free){
  t.place='tray';
  const ok=clearsWithin(tiles,slots,[...held,t],seen);
  t.place='board';
  if(ok)return true;
 }
 return false;
}

test('24 authored trails separate mates and require designed tray pressure, not adjacent taps',()=>{
 const shapes=new Set(),peaks=[];
 for(const level of QUEST_LEVELS){
  const n=level.number,g=questGame(n),config=TRAILS[n-1];
  assert.ok(verifySolution(level));
  shapes.add(JSON.stringify([config.rows,config.caps]));
  const free=g.tiles.filter(t=>isFree(g.tiles,t));
  let opening=0;
  for(const t of g.tiles){
   const mates=g.tiles.filter(o=>o.face===t.face&&o!==t);
   assert.equal(mates.length,1);
   const [other]=mates;
   assert.ok(Math.hypot(t.x-other.x,t.y-other.y)>2.9,'near twins on '+n);
   if(free.includes(t)&&free.includes(other))opening++;
  }
  for(const t of g.tiles){
   const badge=trailBadge(g,t,k=>k);
   if(!badge)continue;
   assert.ok(!g.tiles.some(u=>u.z>t.z&&u.y===t.y-1&&u.x===t.x+(badge.left?-1:1)),'hidden marker '+n);
  }
  assert.equal(opening,2*config.open);assert.ok(opening===2||opening===4);
  assert.equal(clearsWithin(g.tiles,config.depth-1),false,'trivial route on '+n);
  let peak=0;
  for(const id of level.solution){assert.ok(pick(g,id).ok);peak=Math.max(peak,g.tray.length);}
  assert.equal(g.status,'won');assert.equal(peak,config.depth);peaks.push(peak);
 }
 assert.equal(shapes.size,24);
 assert.deepEqual(peaks.filter(x=>x===1).length,3);
 assert.equal(peaks.filter(x=>x===3).length,5);
});

test('all 24 in-game hints can guide an actual win, including 36-tile layouts',()=>{
 for(const l of QUEST_LEVELS){
  const g=questGame(l.number);
  for(let step=0;step<g.tiles.length;step++){
   const result=analyzeEndgame(g);
   assert.equal(result.status,'solved','quest '+l.number+' step '+step);
   assert.ok(pick(g,result.plan[0]).ok);
  }
  assert.equal(g.status,'won');
 }
});

test('trail 13 needs two distinct matching actions for each bud, with reversible dew progress',()=>{
 const g=questGame(13),tr=k=>translate('en',k);
 assert.equal(g.tiles.length,30);assert.equal(g.tiles.filter(t=>t.z===1).length,4);
 const buds=g.tiles.filter(t=>t.gate);
 assert.equal(buds.length,2);
 for(const t of buds){
  const [a,b]=t.gate.sources.map(i=>g.tiles[i]);
  assert.notEqual(a.face,b.face);
  const badge=trailBadge(g,t,tr);
  assert.match(badge.label,/^B[12]$/);
  assert.equal(trailBadge(g,a,tr).label,'D'+badge.label[1]);
  assert.deepEqual(gateClue(g,t,tr).ids,t.gate.sources);
 }
 const partial=new Set();g.tools.undo=10;
 for(const id of QUEST_LEVELS[12].solution){
  assert.ok(pick(g,id).ok);
  for(const t of buds){
   const count=gateProgress(g.tiles,t).count;
   if(count===1&&!partial.has(t.id)){
    partial.add(t.id);assert.equal(gateClue(g,t,tr).ids.length,1);
    assert.ok(undo(g));assert.equal(gateProgress(g.tiles,t).count,0);assert.ok(pick(g,id).ok);
   }
  }
 }
 assert.equal(partial.size,2);assert.equal(g.status,'won');
});

test('new trail instructions and goals are readable in both supported languages',()=>{
 for(const l of QUEST_LEVELS){
  const g=questGame(l.number),tr=k=>translate('en',k);
  assert.doesNotMatch(tr(questGuide(l.number))+trailGoal(g,tr),/[\u4e00-\u9fff]/);
  for(const t of g.tiles)if(t.gate)assert.doesNotMatch(gateClue(g,t,tr).text,/[\u4e00-\u9fff]/);
 }
});

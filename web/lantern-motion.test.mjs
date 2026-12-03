import test from 'node:test';
import assert from 'node:assert/strict';
import { createLanternMotion, sampleLanternMotion } from './lantern-motion.mjs';
import { defaults, normalizeSave } from './progress.mjs';
import { startLantern, turnLantern, lanternView } from './lantern.mjs';
const s=defaults();startLantern(s);turnLantern(s,1);const before=lanternView(s);turnLantern(s,1);const after=lanternView(s);
test('rotation animates clockwise, connection light waits then settles, without mutating game state',()=>{
 const snapshot=JSON.stringify(s),fx=createLanternMotion(before,after,1000,{index:1});
 const first=sampleLanternMotion(after,fx,1000),middle=sampleLanternMotion(after,fx,1110),end=sampleLanternMotion(after,fx,2400);
 assert.equal(first.angle,-Math.PI/2);assert.ok(middle.angle>first.angle&&middle.angle<0);assert.equal(first.light[1],0);assert.equal(end.light[1],1);assert.equal(end.active,false);assert.equal(end.angle,0);assert.equal(JSON.stringify(s),snapshot);assert.doesNotThrow(()=>normalizeSave(s));
});
test('reverse rotation, reduced motion, stale-level effects and late frames remain deterministic',()=>{
 const reverse=createLanternMotion(after,before,0,{index:1,direction:-1});assert.equal(sampleLanternMotion(before,reverse,0).angle,Math.PI/2);
 const fx=createLanternMotion(before,after,0,{index:1});assert.equal(createLanternMotion(before,after,0,{reduced:true}),null);
 for(const frame of [sampleLanternMotion(after,fx,10,true),sampleLanternMotion(after,{...fx,level:999},10),sampleLanternMotion(after,fx,5000)]){assert.equal(frame.angle,0);assert.deepEqual(frame.light,after.masks.map((_,i)=>after.lit.has(i)?1:0));assert.equal(frame.active,false);}
});
test('win effect ends on schedule and never creates rewards or progress',()=>{
 const v={level:{id:99,size:2,goals:[3]},masks:[6,12,3,9],lit:new Set([0,1,2,3]),won:true};const old={...v,won:false,lit:new Set([0])};
 const fx=createLanternMotion(old,v,0,{index:1});assert.equal(fx.win,true);assert.equal(sampleLanternMotion(v,fx,0).sparks[0].p,0);assert.ok(sampleLanternMotion(v,fx,1000).victory>0);assert.equal(sampleLanternMotion(v,fx,1350).active,false);
});

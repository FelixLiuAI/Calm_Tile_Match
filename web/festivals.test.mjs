import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FESTIVALS } from './festival-config.mjs';
import { festivalViews, recordFestivalWin, claimFestivalMission, claimFestivalStage, reconcileFestivals, normalizeFestivals, validateFestivalCatalog } from './festivals.mjs';
import { defaults, normalizeSave } from './progress.mjs';
import { claimAvailable } from './engagement.mjs';
import { reconcilePeriods } from './lifecycle.mjs';
import { GameSession } from './mini/session.mjs';
const config = FESTIVALS[0], id = config.id;
const start = Date.parse(config.startsAt), end = Date.parse(config.endsAt), close = Date.parse(config.claimUntil);
function ready() { const s = defaults(); for (let i=1;i<=3;i++) s.completed[i]={score:1,elapsed:1}; return s; }
const win = (level, now, extra={}) => ({status:'won',level,finishedAt:now,...extra});
function complete(s, now=start) {
  for(let n=1;n<=8;n++) recordFestivalWin(s,win(n,now),now);
  for(let n=1;n<=4;n++) recordFestivalWin(s,win(1,now,{mode:'daily',dailyDate:`2027-01-0${n}`}),now);
}

test('festival boundaries, unlock gate and preview do not grant progress or create participation',()=>{
  const s=defaults();assert.equal(festivalViews(s,start-1)[0].status,'upcoming');
  assert.deepEqual(s.festivals.records,{});
  recordFestivalWin(s,win(1,start),start);assert.deepEqual(s.festivals.records,{});
  assert.equal(festivalViews(s,start)[0].unlocked,false);
  const active=ready();recordFestivalWin(active,win(4,start),start);assert.deepEqual(active.festivals.records[id].main,[4]);
  recordFestivalWin(active,win(5,end),end);assert.deepEqual(active.festivals.records[id].main,[4]);
  assert.equal(festivalViews(active,end)[0].status,'claim');assert.equal(festivalViews(active,close)[0].status,'ended');
});

test('different main levels and challenge dates deduplicate; tutorial, debug, quest and historical wins excluded',()=>{
  const s=ready();const games=[win(4,start),win(4,start),win(5,start,{lesson:true}),win(6,start,{debugCompleted:true}),win(7,start,{mode:'quest'}),win(8,start-1),win(9,start+1),{status:'won',level:10},win(11,start,{status:'lost'})];
  games.forEach(g=>recordFestivalWin(s,g,start));
  for(let i=0;i<2;i++)recordFestivalWin(s,win(1,start,{mode:'daily',dailyDate:'2027-01-01'}),start);
  recordFestivalWin(s,win(1,start,{mode:'daily',dailyDate:'2027-02-01'}),start);
  const r=s.festivals.records[id];assert.deepEqual(r.main,[4]);assert.deepEqual(r.daily,['2027-01-01']);
});

test('full event: missions, four rewards, permanent badge, duplicate claims and save restoration',()=>{
  const s=ready(),before={...s.inventory};complete(s);
  assert.equal(claimFestivalStage(s,id,'gate',start),null);
  for(const m of config.missions){assert.equal(claimFestivalMission(s,id,m.id,start).amount,m.amount);assert.equal(claimFestivalMission(s,id,m.id,start),null);}
  assert.equal(festivalViews(s,start)[0].amount,16);
  for(const stage of config.stages){assert.deepEqual(claimFestivalStage(s,id,stage.id,start),stage.reward);assert.equal(claimFestivalStage(s,id,stage.id,start),null);}
  for(const k of ['hint','undo','shuffle'])assert.equal(s.inventory[k],before[k]+config.stages.reduce((n,t)=>n+t.reward[k],0));
  const restored=normalizeSave(JSON.parse(JSON.stringify(s))).data;
  assert.equal(festivalViews(restored,close)[0].badge,true);assert.deepEqual(restored.inventory,s.inventory);
  assert.equal(claimFestivalStage(restored,id,'moon',close),null);
});

test('end collects achieved missions, grace permits reward claims, expiry auto-delivers once even after clock rollback',()=>{
  const s=ready();complete(s);const before={...s.inventory};
  assert.equal(reconcileFestivals(s,end).length,0);assert.equal(festivalViews(s,end)[0].amount,16);assert.deepEqual(s.inventory,before);
  assert.ok(claimFestivalStage(s,id,'gate',end));
  assert.equal(reconcilePeriods(s,close).delivered.filter(r=>r.name==='节日奖励自动补发').length,3);
  const inventory={...s.inventory};assert.equal(reconcileFestivals(s,close+86400000).length,0);
  const restored=normalizeSave(JSON.parse(JSON.stringify(s))).data;
  recordFestivalWin(restored,win(9,start),start);assert.equal(festivalViews(restored,start)[0].status,'ended');
  assert.deepEqual(restored.festivals.records[id].main,[1,2,3,4,5,6,7,8]);assert.deepEqual(restored.inventory,inventory);
  assert.equal(restored.lifecycle.receipts.filter(r=>r.name==='节日奖励自动补发').length,3);
});

test('partial participation only receives earned rewards; inventory caps and auto-delivery receipt survive restart',()=>{
  const s=ready();s.inventory={hint:99999,undo:100000,shuffle:100000};
  for(let i=1;i<=3;i++)recordFestivalWin(s,win(i,start),start);
  assert.equal(reconcileFestivals(s,close).length,1);assert.deepEqual(s.inventory,{hint:100000,undo:100000,shuffle:100000});
  assert.equal(festivalViews(s,close)[0].badge,false);assert.equal(normalizeSave(s).discardedGame,false);
});

test('frozen participation survives configuration changes/removal and separate editions do not share progress',()=>{
  const s=ready();complete(s);
  const edited=structuredClone(config);edited.name='新版本';edited.missions[0].amount=10;
  assert.equal(festivalViews(s,start,[edited])[0].config.name,config.name);
  assert.equal(festivalViews(s,start,[])[0].config.name,config.name);
  const next={...structuredClone(config),id:'spring-lantern-2028',startsAt:'2028-01-01T00:00:00+08:00',endsAt:'2028-01-10T00:00:00+08:00',claimUntil:'2028-01-12T00:00:00+08:00'};
  const later=Date.parse(next.startsAt);recordFestivalWin(s,win(1,later),later,[next]);
  assert.deepEqual(s.festivals.records[next.id].main,[1]);assert.equal(s.festivals.records[id].badge,true);
});

test('legacy save migration and invalid snapshots fail without silently erasing claims',()=>{
  const old=defaults();delete old.festivals;assert.deepEqual(normalizeSave(old).data.festivals,{clock:0,records:{}});
  const s=ready();complete(s);
  for(const mutate of [r=>r.main.push(1),r=>r.claimed.push('gate'),r=>r.missions.push('unknown'),r=>r.badge=true,r=>r.config.stages[0].reward.hint=-1,r=>r.closed=true]){
    const bad=structuredClone(s.festivals);mutate(bad.records[id]);assert.throws(()=>normalizeFestivals(bad));
  }
  for(const change of [c=>c.endsAt=c.startsAt,c=>c.missions[0].amount=-1,c=>c.stages[0].target=99999,c=>c.startsAt='2027-02-30T00:00:00+08:00']){
    const c=structuredClone(config);change(c);assert.throws(()=>validateFestivalCatalog([c]));
  }
  assert.throws(()=>validateFestivalCatalog([config,config]));
});

test('claim all collects lantern missions and newly unlocked stages in one operation',()=>{
  const s=ready();complete(s);claimAvailable(s,start);
  assert.equal(festivalViews(s,start)[0].badge,true);const before={...s.inventory};
  assert.equal(claimAvailable(s,start).count,0);assert.deepEqual(s.inventory,before);
});

test('real session clears feed festival progress and restart does not double credit',()=>{
  const manifest=JSON.parse(readFileSync(new URL('./levels/manifest.json',import.meta.url)));
  const pack=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url)));
  const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
  const catalog={manifest,get:n=>structuredClone(pack.levels.find(l=>l.number===n))};
  const session=new GameSession({storage,catalog,now:()=>start});session.save.lessonDone=true;
  for(let n=1;n<=5;n++){session.start(n,{confirmed:true});for(const tile of catalog.get(n).solution)assert.equal(session.select(tile).ok,true);}
  assert.deepEqual(session.save.festivals.records[id].main,[3,4,5]);
  const restored=new GameSession({storage,catalog,now:()=>start});assert.equal(festivalViews(restored.save,start)[0].missions[0].ready,true);
  restored.settle();assert.deepEqual(restored.save.festivals.records[id].main,[3,4,5]);assert.equal(restored.failedSave,false);
});

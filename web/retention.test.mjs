import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,normalizeSave,spendTool} from './progress.mjs';
import {emptyRetention,normalizeRetention,trackStart,trackOutcome,playNotes,paceLabel} from './retention.mjs';
import {gameFromLevel,pick,undo,useHint,validGame,copy} from './core.mjs';
import {claimAchievement} from './journey.mjs';
import {COLLECTIBLES,claimCollectible} from './collection.mjs';
import {homeFocus} from './engagement.mjs';
import {GameSession} from './mini/session.mjs';
const pack=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))),level=pack.levels[0];
const now=Date.parse('2026-11-30T12:00:00+08:00');
function finish(save,g,t=now){for(const id of level.solution)pick(g,id,10000);g.elapsed=30;trackOutcome(save,g,t);assert.equal(g.status,'won');}
test('old saves migrate to empty garden; malformed dates and counters fail import',()=>{
 const raw=defaults();delete raw.retention;assert.deepEqual(normalizeSave(raw).data.retention,emptyRetention());
 for(const change of [r=>r.gardenDays=['2026-02-30'],r=>r.gardenDays=['2026-11-30','2026-11-30'],r=>r.stats='invalid',r=>r.stats={'main-1':{starts:0,wins:1,losses:0,seconds:0,tools:0}}]){const r=emptyRetention();change(r);assert.throws(()=>normalizeRetention(r));}
});
test('resume and duplicate settlement are idempotent; restart counts a new attempt',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},catalog={manifest:{total:1000,chapterReward:{hint:5,undo:5,shuffle:2}},get:n=>pack.levels[n-1]};
 let s=new GameSession({storage,catalog,now:()=>now});s.save.lessonDone=true;s.start(1);s.start();assert.equal(s.save.retention.stats['main-1'].starts,1);
 s.restart();assert.equal(s.save.retention.stats['main-1'].starts,2);for(const id of level.solution)assert.ok(s.select(id).ok);s.settle();
 s=new GameSession({storage,catalog,now:()=>now});assert.equal(s.save.retention.stats['main-1'].wins,1);assert.equal(s.save.retention.gardenDays.length,1);
});
test('seven nonconsecutive real win days grow seven scenes; main and catch-up challenges share today',()=>{
 let s=defaults();for(let i=0;i<9;i++)for(const mode of ['main','daily']){const g=gameFromLevel(level);if(mode==='daily'){g.mode='daily';g.dailyDate='2026-01-01';}trackStart(s,g);finish(s,g,now+i*2*86400000);}
 assert.equal(s.retention.gardenDays.length,7);assert.equal(s.retention.gardenDays[1],'2026-12-02');assert.ok(!s.retention.gardenDays.includes('2026-01-01'));
 const balance=copy(s.inventory);assert.ok(claimAchievement(s,'garden-7'));assert.equal(claimAchievement(s,'garden-7'),null);assert.deepEqual(s.inventory,balance);s=normalizeSave(s).data;assert.ok(s.journey.claimed.includes('garden-7'));assert.equal(playNotes(s).wins,18);
});
test('tutorial, debug and legacy wins never fabricate garden visits',()=>{
 const s=defaults();for(const mode of ['lesson','debug','legacy']){const g=gameFromLevel(level);if(mode==='lesson')g.lesson=true;if(mode!=='legacy')trackStart(s,g);if(mode==='debug')g.debugCompleted=true;finish(s,g);}
 assert.deepEqual(s.retention.gardenDays,[]);assert.equal(playNotes(s).wins,0);
});
test('full tray failures survive undo, reload and repeated outcome handling',()=>{
 let s=defaults(),g=gameFromLevel(level);g.tiles.forEach((t,i)=>{t.x=i*3;t.y=0;t.z=0;t.face=String(i%4);});delete g.initialTiles;
 trackStart(s,g);for(const id of [0,1,2,3]){pick(g,id,10000);trackOutcome(s,g,now);}assert.equal(g.status,'lost');assert.equal(g.failedAttempts,1);assert.equal(playNotes(s).losses,1);
 assert.ok(undo(g));pick(g,3,10000);trackOutcome(s,g,now);trackOutcome(s,g,now);assert.equal(playNotes(s).losses,2);s.game=g;s=normalizeSave(s).data;assert.equal(s.game.failedAttempts,2);assert.equal(playNotes(s).losses,2);
});
test('only spent tools count; damaged audit is isolated, missing imported stats remain valid',()=>{
 let s=defaults(),g=gameFromLevel(pack.levels[1]);trackStart(s,g);assert.ok(spendTool(s,g,useHint).length);assert.equal(playNotes(s).tools,1);s.inventory.hint=0;spendTool(s,g,useHint);assert.equal(playNotes(s).tools,1);
 s.game=g;g.playAudit.startElapsed=-1;assert.equal(validGame(g),false);assert.equal(normalizeSave(s).discardedGame,true);
 s=defaults();g=gameFromLevel(level);trackStart(s,g);delete s.retention.stats['main-1'];finish(s,g);assert.doesNotThrow(()=>normalizeSave(s));assert.equal(playNotes(s).starts,1);
});
test('home goal prioritizes earned collections then progression and a non-resetting garden',()=>{
 const s=defaults();assert.equal(homeFocus(s,1000,now).action,'play');for(let n=1;n<=10;n++)s.completed[n]={score:100,elapsed:10};assert.equal(homeFocus(s,1000,now).action,'collection');for(const c of COLLECTIBLES)claimCollectible(s,c.id);s.collection.quests[1]={score:100,elapsed:10};for(const c of COLLECTIBLES)claimCollectible(s,c.id);assert.equal(homeFocus(s,1000,now).action,'achievements');claimAchievement(s,'plum');
 // 10 关时已有两套达标背景，全部领取后才切到每日目标。
 assert.equal(homeFocus(s,1000,now).detail,'星夜行舟');
 assert.ok(claimAchievement(s,'night-table'));assert.equal(homeFocus(s,1000,now).action,'daily');
 for(let n=1;n<=3;n++)s.journey.daily[`2026-11-0${n}`]={score:100,elapsed:10};claimAchievement(s,'blue');for(const c of COLLECTIBLES)claimCollectible(s,c.id);assert.equal(homeFocus(s,1000,now).action,'garden');s.retention.gardenDays=['2026-11-30'];assert.equal(homeFocus(s,1000,now).title,'今日已留足迹');assert.equal(homeFocus(s,1000,now+86400000).value,1);
 assert.equal(paceLabel({level:1}),'轻松入门');assert.equal(paceLabel({level:10,pace:'challenge'}),'巧思一局');
});

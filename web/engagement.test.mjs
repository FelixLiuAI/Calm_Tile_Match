import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, normalizeSave, spendTool } from './progress.mjs';
import { dailyGame, settleDaily, claimAchievement } from './journey.mjs';
import { dailyGoal, goalWon } from './challenge.mjs';
import { claimAvailable, rewardQueue, claimAndEquip, unlockView, chapterView } from './engagement.mjs';
import { activityView, recordDailyClear, claimTask, claimEvent, taskCount, eventCount, settlePastActivities } from './activities.mjs';
import { pick, isFree, copy, random, useHint, reshuffle, undo, validGame, blockedReason } from './core.mjs';
import { GameSession } from './mini/session.mjs';
const now=Date.parse('2026-12-18T12:00:00+08:00');
function solution(game){const tiles=copy(game.tiles),rng=random(game.seed),path=[];while(tiles.some(t=>t.place==='board')){const free=tiles.filter(t=>isFree(tiles,t));for(let i=free.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[free[i],free[j]]=[free[j],free[i]];}for(const t of free.slice(0,2)){path.push(t.id);t.place='matched';}}return path;}
function dateFor(id){return ['2026-11-01','2026-11-02','2026-11-03'].find(d=>dailyGoal(d).id===id);}
function win(game){for(const id of solution(game))assert.ok(pick(game,id,10000).ok);assert.equal(game.status,'won');return game;}
test('three date-based goals are stable, earned by real clears, persist and never repay first-clear tools',()=>{
  for(const id of ['no-shuffle','no-hint','combo']){
    let save=defaults();const date=dateFor(id),g=win(dailyGame(date,now));save.dailyGame=g;
    const first=settleDaily(save,g);assert.equal(first.newStamp,true);assert.equal(first.stamp,true);
    const balance=copy(save.inventory);save=normalizeSave(save).data;
    assert.equal(save.journey.daily[date].stamp,true);assert.equal(settleDaily(save,save.dailyGame).newStamp,false);assert.deepEqual(save.inventory,balance);
  }
});
test('successful hint use survives undo and reload; failed hint does not disqualify a goal',()=>{
  let save=defaults(),g=dailyGame(dateFor('no-hint'),now);save.dailyGame=g;
  const path=solution(g);pick(g,path[0],10000);pick(g,path[1],10000);
  assert.ok(spendTool(save,g,useHint).length);assert.ok(spendTool(save,g,undo));assert.deepEqual(g.dailyGoal.used,['hint','undo']);
  save=normalizeSave(save).data;g=save.dailyGame;assert.deepEqual(g.dailyGoal.used,['hint','undo']);
  g.status='won';assert.equal(goalWon(g),false);
  const fresh=dailyGame(dateFor('no-hint'),now);save.inventory.hint=0;assert.deepEqual(spendTool(save,fresh,useHint),[]);assert.deepEqual(fresh.dailyGoal.used,[]);
});
test('shuffle disqualifies only the optional stamp; replay can earn it without repeating basic rewards',()=>{
  const save=defaults(),date=dateFor('no-shuffle'),g=dailyGame(date,now);
  assert.ok(spendTool(save,g,reshuffle));assert.ok(g.dailyGoal.used.includes('shuffle'));
  g.status='won';const first=settleDaily(save,g);assert.equal(first.firstClear,true);assert.equal(first.stamp,false);
  const balance=copy(save.inventory),replay=win(dailyGame(date,now));assert.equal(settleDaily(save,replay).newStamp,true);assert.deepEqual(save.inventory,balance);
  replay.dailyGoal.used=['shuffle'];settleDaily(save,replay);assert.equal(save.journey.daily[date].stamp,true);
});
test('old saved challenge and debug clears never earn unrecorded optional goals',()=>{
  const g=win(dailyGame(dateFor('no-hint'),now));delete g.dailyGoal;assert.equal(goalWon(g),false);assert.ok(validGame(g));
  const d=win(dailyGame(dateFor('combo'),now));d.debugCompleted=true;assert.equal(goalWon(d),false);
  const raw=defaults();raw.dailyGame=copy(d);raw.dailyGame.dailyGoal.used=['invented'];assert.equal(normalizeSave(raw).discardedGame,true);
  raw.dailyGame=null;raw.journey.daily['2026-11-01']={score:100,elapsed:10,stamp:'yes'};assert.throws(()=>normalizeSave(raw));
});
test('date task and moon event count catch-up dates once, survive reload and pay only eligible stages',()=>{
  let save=defaults(),v=activityView(save,now);assert.equal(v.event.metric,'challenges');assert.ok(v.tasks.some(t=>t.metric==='challenges'));
  recordDailyClear(save,'2026-11-01',now);recordDailyClear(save,'2026-11-01',now);recordDailyClear(save,'2026-11-02',now);
  v=activityView(save,now);assert.equal(eventCount(v.weekly),2);assert.equal(taskCount(v.daily,v.tasks.find(t=>t.metric==='challenges')),2);
  assert.ok(claimEvent(save,2,now));assert.equal(claimEvent(save,4,now),null);
  save=normalizeSave(save).data;assert.equal(claimEvent(save,2,now),null);assert.ok(claimTask(save,'daily-one',now));assert.equal(claimTask(save,'daily-one',now),null);
});
test('past challenge tasks and events are compensated once across week boundary',()=>{
  const save=defaults();for(let i=1;i<=7;i++)recordDailyClear(save,`2026-11-0${i}`,now);
  const delivered=settlePastActivities(save,now+7*86400000);assert.ok(delivered.length>=4);const balance=copy(save.inventory);assert.deepEqual(settlePastActivities(save,now+7*86400000),[]);assert.deepEqual(save.inventory,balance);assert.doesNotThrow(()=>normalizeSave(save));
});
test('batch claim includes earned cosmetics/month/season and sign-in, is durable and never takes rescue supplies',()=>{
  let save=defaults();for(let i=1;i<=10;i++)save.completed[i]={score:100,elapsed:10};for(let i=1;i<=5;i++)save.journey.daily[`2026-11-0${i}`]={score:100,elapsed:10};
  save.lifecycle.seasons['2026-11-23']={rank:5,score:100,reward:{hint:3,undo:3,shuffle:2},claimed:false};save.inventory={hint:0,undo:0,shuffle:0};
  const q=rewardQueue(save,now);assert.ok(q.some(x=>x.type==='month'));assert.ok(q.some(x=>x.type==='season'));const result=claimAvailable(save,now);assert.ok(result.count>=6);assert.ok(save.journey.themes.includes('blue'));assert.deepEqual(save.lifecycle.rescue,{});
  save=normalizeSave(save).data;const balance=copy(save.inventory);assert.equal(claimAvailable(save,now).count,0);assert.deepEqual(save.inventory,balance);assert.equal(save.lifecycle.receipts.at(-1).name,'一键领取奖励');
});
test('claim-and-equip never bypasses requirements; already claimed theme remains equipable',()=>{
  const save=defaults();assert.equal(claimAndEquip(save,'theme','blue'),false);assert.equal(save.settings.theme,'jade');
  for(let i=1;i<=3;i++)save.journey.daily[`2026-11-0${i}`]={score:100,elapsed:5};assert.equal(unlockView(save,'theme','blue').ready,true);
  assert.equal(claimAndEquip(save,'theme','blue'),true);assert.equal(save.settings.theme,'blue');assert.equal(claimAchievement(save,'blue'),null);assert.equal(claimAndEquip(save,'theme','blue'),true);
  assert.equal(claimAndEquip(save,'theme','unknown'),false);assert.equal(claimAndEquip(save,'frame','plain'),true);assert.doesNotThrow(()=>normalizeSave(save));
});
test('200/500/1000 milestone badges and ten-stamp badge preserve inventory and survive save migration',()=>{
  const save=defaults();for(let i=1;i<=1000;i++)save.completed[i]={score:100,elapsed:10};for(let i=1;i<=10;i++)save.journey.daily[`2026-11-${String(i).padStart(2,'0')}`]={score:100,elapsed:10,stamp:true};
  const balance=copy(save.inventory);for(const id of ['journey-200','journey-500','journey-1000','stamps-10']){assert.ok(claimAchievement(save,id));assert.equal(claimAchievement(save,id),null);}assert.deepEqual(save.inventory,balance);assert.doesNotThrow(()=>normalizeSave(save));assert.equal(chapterView(save,1000).name,'归心雅境');assert.equal(chapterView(save,1000).done,10);
});
test('session challenge settlement and restart share rules and do not duplicate daily task progress',()=>{
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};let s=new GameSession({storage,catalog:{manifest:{total:1000}},now:()=>now});
  s.start(null,{date:dateFor('no-hint')});assert.ok(s.tool('hint').ok);s.restart();assert.deepEqual(s.game.dailyGoal.used,[]);
  for(const id of solution(s.game))assert.ok(s.select(id).ok);assert.equal(s.receipt.newStamp,true);const balance=copy(s.save.inventory);
  s=new GameSession({storage,catalog:{manifest:{total:1000}},now:()=>now});assert.deepEqual(s.save.inventory,balance);assert.equal(activityView(s.save,now).daily.challenges.length,1);assert.equal(s.save.dailyGame.status,'won');
});
test('blocked tile explanation distinguishes upper covers from two blocked sides',()=>{
  const t=(id,x,z=0)=>({id,x,y:0,z,place:'board'});assert.match(blockedReason([t(0,0),t(1,0,1)],t(0,0)),/上方/);assert.match(blockedReason([t(0,0),t(1,-2),t(2,2)],t(0,0)),/左右/);assert.equal(blockedReason([t(0,0),t(1,-2)],t(0,0)),'');
});

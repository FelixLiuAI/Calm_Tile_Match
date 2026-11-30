import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, normalizeSave } from './progress.mjs';
import { activityView, recordMatch, recordClear, claimTask, claimEvent, validActivities } from './activities.mjs';
import { recordRankingWin, rankingView } from './rankings.mjs';
import { reconcilePeriods, effectiveNow, claimSeason, claimMonth, monthView, claimRescue, campaignView, activeClock, needsSwitchConfirmation } from './lifecycle.mjs';
import { LIVEOPS, tasksForDay, eventForWeek } from './liveops-config.mjs';
import { newGame, pick, hint, copy, undo } from './core.mjs';
const at = date => Date.parse(date + 'T12:00:00+08:00');
const won = (level, score, finishedAt) => ({level, score, finishedAt, status:'won', lesson:false});

test('midnight settles earned unclaimed tasks once, preserves receipt and does not reward incomplete or missed days', () => {
  let save = defaults(); const day = at('2026-11-30');
  for (let i=0;i<20;i++) recordMatch(save, 4, day);
  assert.ok(claimTask(save, 'combo', day));
  const balance = copy(save.inventory);
  const change = reconcilePeriods(save, at('2026-12-01'));
  assert.equal(change.delivered.length, 1);
  assert.equal(save.inventory.hint, balance.hint + 2);
  assert.equal(save.inventory.undo, balance.undo);
  save = normalizeSave(copy(save)).data;
  assert.equal(reconcilePeriods(save, at('2026-12-10')).delivered.length, 0);
  assert.equal(save.lifecycle.receipts.length, 1);
  assert.equal(Object.keys(save.activities.days).length, 1);
  assert.ok(validActivities(save.activities));
});
test('first post-midnight match settles before pruning and uses the new daily task snapshot', () => {
  const save=defaults(); const now=at('2026-11-30');
  for(let i=0;i<20;i++) recordMatch(save,4,now);
  recordMatch(save,1,at('2026-12-01'));
  assert.ok(save.activities.days['2026-11-30'].claimed.includes('pairs'));
  assert.ok(save.lifecycle.receipts.length >= 2);
  assert.equal(activityView(save,at('2026-12-01')).daily.pairs,1);
  assert.ok(validActivities(save.activities));
});
test('task pool rotates, event cycle rotates, and saved snapshots survive future config changes', () => {
  const save=defaults(), now=at('2026-11-30');
  const original=copy(activityView(save,now).tasks);
  assert.notDeepEqual(tasksForDay('2026-11-30'),tasksForDay('2026-12-01'));
  assert.notDeepEqual(eventForWeek('2026-11-30'),eventForWeek('2026-12-07'));
  const before=LIVEOPS.taskSets[0][0].reward.hint;
  try {
    LIVEOPS.taskSets[0][0].reward.hint=999;
    assert.deepEqual(activityView(save,now).tasks,original);
    assert.deepEqual(normalizeSave(copy(save)).data.activities.days['2026-11-30'].tasks,original);
  } finally { LIVEOPS.taskSets[0][0].reward.hint=before; }
});
test('unfinished weekly event rewards carry once across a long absence, while unearned stages do not pay', () => {
  const save=defaults(), now=at('2026-11-30');
  for(let n=1;n<=7;n++) recordClear(save,n,now);
  claimEvent(save,3,now);
  const balance=copy(save.inventory);
  reconcilePeriods(save,at('2027-01-01'));
  assert.ok(save.activities.weeks['2026-11-30'].claimed.includes(7));
  assert.ok(!save.activities.weeks['2026-11-30'].claimed.includes(12));
  // 两个主线关卡的日任务也会补发，和周阶段奖励各自仅结算一次。
  assert.equal(save.inventory.hint,balance.hint+4);
  const after=copy(save.inventory);
  reconcilePeriods(save,at('2027-01-02'));
  assert.deepEqual(save.inventory,after);
});
test('weekly results freeze at Sunday close, support delayed claim and cannot be claimed twice after reload', () => {
  let save=defaults(); const week='2026-11-30', sunday=Date.parse('2026-12-06T23:59:59+08:00');
  recordRankingWin(save,won(1,10000,sunday));
  const expected=rankingView(save,'week',sunday).me;
  reconcilePeriods(save,at('2026-12-07'));
  const result=copy(save.lifecycle.seasons[week]);
  assert.equal(result.rank,expected.rank); assert.equal(result.score,expected.score);
  const before=copy(save.inventory);
  assert.ok(claimSeason(save,week,at('2026-12-21')));
  save=normalizeSave(copy(save)).data;
  assert.equal(claimSeason(save,week,at('2026-12-22')),null);
  assert.equal(save.inventory.hint,before.hint+result.reward.hint);
  assert.deepEqual({...save.lifecycle.seasons[week],claimed:false},result);
});
test('emergency supplies require empty inventory, allow each tool once per day and freeze clock rollback', () => {
  let save=defaults(), now=at('2026-11-30');
  assert.equal(claimRescue(save,'hint',now),null);
  save.inventory.hint=0;
  assert.equal(claimRescue(save,'hint',now).hint,3);
  save.inventory.hint=0;
  assert.equal(claimRescue(save,'hint',now),null);
  save=normalizeSave(copy(save)).data;
  assert.equal(claimRescue(save,'hint',at('2026-11-29')),null);
  assert.ok(effectiveNow(save,at('2026-11-29'))>=Date.parse('2026-11-30T00:00:00+08:00'));
  assert.equal(claimRescue(save,'hint',at('2026-12-01')).hint,3);
  assert.equal(claimRescue(save,'unknown',now),null);
});
test('monthly goals use leap-year calendar, permit catch-up and persist a unique full-month collectible', () => {
  let save=defaults(); const now=at('2026-11-30');
  for(let i=1;i<=28;i++) save.journey.daily['2024-02-'+String(i).padStart(2,'0')]={score:100,elapsed:20};
  assert.equal(monthView(save,'2024-02',now).days,29);
  assert.equal(claimMonth(save,'2024-02','full',now),null);
  assert.ok(claimMonth(save,'2024-02','5',now));
  assert.ok(claimMonth(save,'2024-02','15',now));
  save.journey.daily['2024-02-29']={score:100,elapsed:20};
  assert.ok(claimMonth(save,'2024-02','full',now));
  save=normalizeSave(copy(save)).data;
  assert.equal(claimMonth(save,'2024-02','full',now),null);
  assert.ok(save.lifecycle.months['2024-02'].includes('full'));
  assert.equal(monthView(save,'2025-02',now).days,28);
  assert.equal(monthView(save,'2026-04',now).days,30);
  assert.equal(monthView(save,'2026-01',now).days,31);
});
test('campaign completion opens again when new levels arrive; active main games require switch confirmation', () => {
  const save=defaults(); for(let n=1;n<=100;n++) save.completed[n]={score:100,elapsed:10};
  assert.equal(campaignView(save,100).complete,true);
  assert.deepEqual(campaignView(save,120),{complete:false,next:101,count:100});
  const game=newGame(3,10);
  assert.ok(needsSwitchConfirmation(game,1));
  assert.ok(needsSwitchConfirmation({...game,status:'lost'},3));
  assert.equal(needsSwitchConfirmation({...game,status:'won'},1),false);
  assert.equal(needsSwitchConfirmation(game,null),false);
});
test('main and daily combo clocks only advance with active elapsed time; paused time is excluded', () => {
  for(const mode of ['main','daily']) {
    const game=newGame(2,10); game.mode=mode;
    for(let n=0;n<2;n++) {
      const pair=hint(game); assert.equal(pair.length,2);
      for(const id of pair) pick(game,id,activeClock(game));
      // 弹窗、切后台不更改 elapsed，恢复后只计有效游戏的一秒。
      game.elapsed++;
    }
    assert.equal(game.bestCombo,2);
    assert.ok(undo(game));
    game.elapsed+=9;
    const pair=hint(game);
    for(const id of pair) pick(game,id,activeClock(game));
    assert.equal(game.combo,1);
  }
});
test('guide state and receipts migrate safely; malformed new records are rejected', () => {
  const old=defaults(); old.version=3; delete old.lifecycle;
  const save=normalizeSave(old).data;
  assert.deepEqual(save.lifecycle.guides,[]);
  save.lifecycle.guides.push('daily','shuffle');
  assert.deepEqual(normalizeSave(copy(save)).data.lifecycle.guides,['daily','shuffle']);
  save.lifecycle.guides.push('unknown');
  assert.throws(()=>normalizeSave(save));
});
test('legacy in-progress activities get a durable snapshot on migration instead of rotating mid-period', () => {
  const old=defaults(); old.version=3;
  old.activities.days['2026-12-01']={pairs:20,combo:4,clears:[1,2],claimed:[]};
  old.activities.weeks['2026-12-07']={clears:[1,2,3],claimed:[]};
  const migrated=normalizeSave(old).data;
  assert.equal(migrated.activities.days['2026-12-01'].tasks[0].id,'pairs');
  assert.equal(migrated.activities.weeks['2026-12-07'].event.name,'竹园漫步');
  assert.ok(claimTask(migrated,'pairs',at('2026-12-01')));
  assert.equal(normalizeSave(copy(migrated)).data.activities.days['2026-12-01'].tasks[0].reward.hint,2);
});
test('season retention automatically delivers old unclaimed prizes before removing history', () => {
  const save=defaults(), origin=Date.parse('2025-01-06T12:00:00+08:00');
  for(let n=0;n<54;n++) {
    const now=origin+n*7*86400000;
    recordRankingWin(save,won(1,1000,now));
    reconcilePeriods(save,now+7*86400000);
  }
  assert.equal(Object.keys(save.lifecycle.seasons).length,52);
  assert.equal(save.lifecycle.receipts.filter(r=>r.name==='周榜奖励自动补发').length,2);
  const balance=copy(save.inventory);
  reconcilePeriods(save,origin+55*7*86400000);
  assert.deepEqual(save.inventory,balance);
  assert.doesNotThrow(()=>normalizeSave(save));
});

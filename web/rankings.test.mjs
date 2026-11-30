import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, normalizeSave } from './progress.mjs';
import { rankingView, recordRankingWin, normalizeRanking } from './rankings.mjs';
const monday = Date.parse('2026-11-30T00:00:00+08:00');
const win = (level, score, finishedAt = monday) => ({ level, score, finishedAt, status: 'won', lesson: false });

test('offline rivals stay deterministic across reload/language; own profile is real and no input is mutated', () => {
  const save = defaults(), snapshot = structuredClone(save);
  const first = rankingView(save, 'week', monday);
  assert.equal(first.entries.length, 30);
  assert.equal(new Set(first.entries.map(r => r.id)).size, 30);
  assert.equal(first.entries.filter(r => r.simulated).length, 29);
  assert.equal(first.ranked, false);
  assert.equal(first.me.rank, 30);
  assert.deepEqual(first, rankingView(normalizeSave(save).data, 'week', monday));
  assert.deepEqual(save, snapshot);
  save.settings.language = 'en'; save.localProfile.name = '<test>';
  const changed = rankingView(save, 'week', monday);
  assert.deepEqual(changed.entries.filter(r => r.simulated), first.entries.filter(r => r.simulated));
  assert.equal(changed.me.name, '<test>');
});
test('weekly bests survive save round trip; duplicate, worse and daily wins cannot inflate points', () => {
  let save = defaults(); recordRankingWin(save, win(1, 1000));
  recordRankingWin(save, win(1, 900)); recordRankingWin(save, win(1, 1000));
  recordRankingWin(save, {...win(2, 9000), mode: 'daily'});
  recordRankingWin(save, {...win(2, 9000), lesson: true});
  recordRankingWin(save, {...win(2, 9000), status: 'playing'});
  save = normalizeSave(structuredClone(save)).data;
  assert.equal(rankingView(save, 'week', monday).me.score, 1000);
  recordRankingWin(save, win(1, 1500)); recordRankingWin(save, win(2, 2000));
  const board = rankingView(save, 'week', monday);
  assert.equal(board.me.score, 3500); assert.ok(board.me.rank < 30);
  assert.equal(rankingView(save, 'all', monday).me.score, 0);
});
test('Sunday completion remains in its own week after Monday reload; total standings never reset', () => {
  const save = defaults();
  save.completed[1] = {score: 1000, elapsed: 20};
  recordRankingWin(save, win(1, 1000, monday - 1));
  assert.equal(rankingView(save, 'week', monday - 1).me.score, 1000);
  assert.equal(rankingView(save, 'week', monday).me.score, 0);
  assert.equal(rankingView(save, 'all', monday).me.score, 1000);
  recordRankingWin(save, win(1, 1000, monday - 1));
  assert.equal(rankingView(save, 'week', monday).me.score, 0);
  assert.equal(rankingView(save, 'week', monday).resets, '2026-12-07');
});
test('weekly rivals progress only at day boundaries; ties and top rank are deterministic', () => {
  const save = defaults(), first = rankingView(save, 'week', monday);
  const later = rankingView(save, 'week', monday + 86400000);
  for (const row of first.entries.filter(r => r.simulated)) {
    assert.ok(later.entries.find(r => r.id === row.id).score > row.score);
  }
  assert.deepEqual(first, rankingView(save, 'week', monday + 1000));
  recordRankingWin(save, win(1, first.entries[0].score));
  assert.equal(rankingView(save, 'week', monday).me.rank, 2);
  recordRankingWin(save, win(1, first.entries[0].score + 1));
  assert.equal(rankingView(save, 'week', monday).me.rank, 1);
  assert.equal(rankingView(save, 'week', monday).gap, 0);
});
test('old saves migrate without fabricated weekly wins, retain eight weeks, reject corrupt ranking data', () => {
  const save = defaults(); delete save.ranking;
  assert.deepEqual(normalizeSave(save).data.ranking, {weeks: {}});
  save.ranking = {weeks: {}};
  for (let i = 0; i < 10; i++) recordRankingWin(save, win(1, 1000, monday + i * 7 * 86400000));
  assert.equal(Object.keys(normalizeRanking(save.ranking).weeks).length, 8);
  assert.throws(() => normalizeRanking({weeks: {'2026-11-30': {'1': -1}}}));
  assert.throws(() => normalizeRanking({weeks: {'2026-12-01': {'1': 1000}}}));
  assert.throws(() => normalizeRanking({weeks: {'2026-11-30': {'10001': 1000}}}));
});

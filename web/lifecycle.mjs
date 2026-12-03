import { reconcileFestivals } from './festivals.mjs';
import { dayKey, weekKey, settlePastActivities } from './activities.mjs';
import { rankingView } from './rankings.mjs';
import { validDate, grantReward } from './journey.mjs';
import { LIVEOPS, GUIDE_CONFIG } from './liveops-config.mjs';

const DAY = 86400000;
const tools = ['hint', 'undo', 'shuffle'];
export const emptyLifecycle = () => ({ lastDay: '', rescue: {}, guides: [], months: {}, seasons: {}, receipts: [] });
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const rewardOK = value => object(value) && tools.every(k => Number.isInteger(value[k]) && value[k] >= 0 && value[k] <= 100000);
const validMonth = month => typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) && validDate(month + '-01');
export function normalizeLifecycle(raw) {
  if (raw === undefined) return emptyLifecycle();
  if (!object(raw) || !(raw.lastDay === '' || validDate(raw.lastDay)) || !object(raw.rescue) || !object(raw.months) || !object(raw.seasons) || !Array.isArray(raw.guides) || !Array.isArray(raw.receipts)) throw Error('Invalid lifecycle');
  if (Object.keys(raw.rescue).length > 35 || Object.keys(raw.months).length > 1200 || Object.keys(raw.seasons).length > 52 || raw.receipts.length > 50) throw Error('Excessive lifecycle history');
  const unique = (values, allowed) => Array.isArray(values) && values.length === new Set(values).size && values.every(v => allowed.includes(v));
  if (!unique(raw.guides, Object.keys(GUIDE_CONFIG))) throw Error('Invalid guides');
  for (const [day, claims] of Object.entries(raw.rescue)) if (!validDate(day) || !unique(claims, tools)) throw Error('Invalid rescue claims');
  for (const [month, claims] of Object.entries(raw.months)) if (!validMonth(month) || !unique(claims, ['5','15','full'])) throw Error('Invalid monthly claims');
  for (const [week, result] of Object.entries(raw.seasons)) {
    if (!validDate(week) || weekKey(week) !== week || !result || !Number.isInteger(result.rank) || result.rank < 1 || result.rank > 30 || !Number.isFinite(result.score) || result.score <= 0 || !rewardOK(result.reward) || typeof result.claimed !== 'boolean') throw Error('Invalid season result');
  }
  if (raw.receipts.some(r => !r || !validDate(r.date) || typeof r.name !== 'string' || r.name.length > 120 || !rewardOK(r.reward))) throw Error('Invalid receipt');
  return structuredClone(raw);
}
// 设备时间回拨时冻结日界线，避免签到/补给退回已经处理的周期。仍是离线规则，不声称服务器防作弊。
export function effectiveNow(save, now = Date.now()) {
  const floor = save.lifecycle.lastDay ? Date.parse(save.lifecycle.lastDay + 'T00:00:00+08:00') : -Infinity;
  return Math.max(now, floor);
}
function receipt(save, date, name, reward) {
  save.lifecycle.receipts.push({date, name, reward: {...reward}});
  save.lifecycle.receipts = save.lifecycle.receipts.slice(-50);
}
export function reconcilePeriods(save, now = Date.now()) {
  now = effectiveNow(save, now);
  const day = dayKey(now), week = weekKey(day), previous = save.lifecycle.lastDay;
  save.lifecycle.lastDay = day;
  const delivered = settlePastActivities(save, now);
  for (const item of delivered) receipt(save, item.date, item.name, item.reward);
  for (const date of Object.keys(save.ranking.weeks).sort()) {
    if (date >= week || save.lifecycle.seasons[date]) continue;
    const end = Date.parse(date + 'T00:00:00+08:00') + 7 * DAY - 1;
    const board = rankingView(save, 'week', end);
    if (!board.ranked) continue;
    const reward = LIVEOPS.leagueRewards.find(tier => board.me.rank <= tier.maxRank).reward;
    // 固定保存最后一天的对手成绩所对应的名次，换周后不继续漂移。
    save.lifecycle.seasons[date] = {rank: board.me.rank, score: board.me.score, reward: {...reward}, claimed: false};
  }
  for (const date of Object.keys(save.lifecycle.seasons).sort().slice(0, -52)) {
    const result = save.lifecycle.seasons[date];
    if (!result.claimed) { grantReward(save, result.reward); receipt(save, date, '周榜奖励自动补发', result.reward); }
    delete save.lifecycle.seasons[date];
  }
  Object.keys(save.lifecycle.rescue).sort().slice(0, -35).forEach(key => delete save.lifecycle.rescue[key]);
  delivered.push(...reconcileFestivals(save, now));
  return { changed: previous !== day, delivered, day, week };
}
export function claimSeason(save, week, now = Date.now()) {
  reconcilePeriods(save, now);
  const result = save.lifecycle.seasons[week];
  if (!result || result.claimed || week >= weekKey(dayKey(effectiveNow(save, now)))) return null;
  result.claimed = true;
  grantReward(save, result.reward);
  receipt(save, week, '周榜结算奖励', result.reward);
  return result.reward;
}
export function monthView(save, month, now = Date.now()) {
  if (!validMonth(month)) throw Error('Invalid month');
  const today = dayKey(effectiveNow(save, now));
  const [year, number] = month.split('-').map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const count = Object.keys(save.journey.daily).filter(date => date.startsWith(month + '-') && date <= today).length;
  return { month, count, days, stages: LIVEOPS.monthly.map(stage => ({...stage, target: stage.target === 'full' ? days : stage.target, claimed: (save.lifecycle.months[month] || []).includes(stage.id)})) };
}
export function claimMonth(save, month, id, now = Date.now()) {
  const view = monthView(save, month, now), stage = view.stages.find(s => s.id === id);
  if (!stage || stage.claimed || view.count < stage.target) return null;
  (save.lifecycle.months[month] ||= []).push(id);
  grantReward(save, stage.reward);
  receipt(save, month + '-01', id === 'full' ? '全月挑战纪念奖励' : '月度挑战奖励', stage.reward);
  return stage.reward;
}
export function rescueView(save, kind, now = Date.now()) {
  const date = dayKey(effectiveNow(save, now));
  return { date, amount: LIVEOPS.rescue[kind] || 0, available: tools.includes(kind) && save.inventory[kind] === 0 && !(save.lifecycle.rescue[date] || []).includes(kind) };
}
export function claimRescue(save, kind, now = Date.now()) {
  reconcilePeriods(save, now);
  const view = rescueView(save, kind, now);
  if (!view.available) return null;
  (save.lifecycle.rescue[view.date] ||= []).push(kind);
  const reward = {hint: 0, undo: 0, shuffle: 0, [kind]: view.amount};
  grantReward(save, reward);
  receipt(save, view.date, '每日应急补给', reward);
  return reward;
}
export function campaignView(save, total) {
  let next = 1;
  while (next <= total && save.completed[next]) next++;
  return {complete: next > total, next: Math.min(next, total), count: Object.keys(save.completed).filter(n => +n <= total).length};
}
export function activeClock(game) { return 10000 + game.elapsed * 1000; }
export function needsSwitchConfirmation(current, targetLevel) {
  return Boolean(current && !current.lesson && ['playing', 'lost'].includes(current.status) && targetLevel !== null);
}

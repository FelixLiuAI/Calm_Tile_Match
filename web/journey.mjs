import {monthSeal} from './voyage.mjs';
import { collectEarned } from './collection.mjs';
import { dailyGoal, goalWon } from './challenge.mjs';
import { newGame } from './core.mjs';
import { dayKey } from './activities.mjs';
import { validAvatar, validFrame, FRAMES, FREE_FRAMES } from './profile.mjs';

export const emptyJourney = () => ({ daily: {}, claimed: [], themes: ['jade'], frames: [...FREE_FRAMES], pairs: 0, wins: 0, bestCombo: 0 });
export const defaultProfile = () => ({ name: '竹林旅人', avatar: 'bamboo', frame: 'plain' });
export function validDate(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}
export function validProfile(p) {
  return p && typeof p.name === 'string' && p.name.trim().length >= 1 && p.name.length <= 16 && !/[\x00-\x1f\x7f]/.test(p.name) && validAvatar(p.avatar) && validFrame(p.frame);
}
export const OPERA_STAMPS=[8,18,28,38];
export const ACHIEVEMENTS = [
  {id:'panda-week',name:'七日云游',metric:'visits',target:7,frame:'panda'},
  {id:'opera-roles',name:'生旦净丑齐登台',metric:'roles',target:4,frame:'opera'},
  // 灯阵的永久目标复用成就领取账本；不受节日排期影响，老玩家按已有通关数补领。
  { id: 'lantern-1', name: '初灯相逢', metric: 'lantern', target: 1, reward: { hint: 2 } },
  { id: 'lantern-5', name: '五灯成径', metric: 'lantern', target: 5, reward: { undo: 2 } },
  { id: 'lantern-10', name: '十灯映庭', metric: 'lantern', target: 10, reward: { shuffle: 1 } },
  { id: 'lantern-20', name: '巡灯人', metric: 'lantern', target: 20, badge: true },
  { id: 'first', name: '初见宁静', metric: 'main', target: 1, reward: { hint: 3, undo: 2, shuffle: 1 } },
  { id: 'pairs', name: '百次相逢', metric: 'pairs', target: 100, reward: { hint: 5, undo: 3, shuffle: 2 } },
  { id: 'night-table', name: '星夜行舟', metric: 'main', target: 6, theme: 'night' },
  { id: 'maple-table', name: '枫林漫步', metric: 'main', target: 16, theme: 'maple' },
  { id: 'plum', name: '紫藤小径', metric: 'main', target: 10, theme: 'plum' },
  { id: 'blue', name: '每日一刻', metric: 'daily', target: 3, theme: 'blue' },
  { id: 'jade', name: '行云流水', metric: 'bestCombo', target: 8, frame: 'jade' },
  { id: 'gold', name: '常来常静', metric: 'wins', target: 30, frame: 'gold' },
  { id: 'frame-star', name: '百关星旅', metric: 'main', target: 100, frame: 'star' },
  { id: 'frame-coral', name: '千次花开', metric: 'pairs', target: 1000, frame: 'coral' },
  ...[200,500,1000].map(target=>({id:'journey-'+target,name:({200:'双百游园',500:'五百寻幽',1000:'千关归心'})[target],metric:'main',target,badge:true})),
  {id:'garden-7',name:'七日成园',metric:'visits',target:7,badge:true},
  {id:'stamps-10',name:'十日雅印',metric:'stamps',target:10,badge:true},
  { id: 'frame-ice', name: '七日清辉', metric: 'daily', target: 7, frame: 'ice' },
];
export function achievementValue(save, item) {
  if(item.metric==='roles')return OPERA_STAMPS.filter(n=>save.completed[n]).length;
  if(item.metric==='lantern')return Object.keys(save.lantern?.completed||{}).length;
  if(item.metric==='visits')return save.retention?.gardenDays.length||0;
  if(item.metric==='stamps')return Object.values(save.journey.daily).filter(r=>r.stamp===true).length;
  return item.metric === 'main' ? Object.keys(save.completed).length : item.metric === 'daily' ? Object.keys(save.journey.daily).length : save.journey[item.metric];
}
export function lanternMilestones(save) {
  return ACHIEVEMENTS.filter(a=>a.metric==='lantern').map(a=>({
    ...a, value:Math.min(a.target,achievementValue(save,a)),
    claimed:save.journey.claimed.includes(a.id),
    ready:!save.journey.claimed.includes(a.id)&&achievementValue(save,a)>=a.target,
  }));
}
export function grantReward(save, reward) {
  for (const key of ['hint', 'undo', 'shuffle']) save.inventory[key] = Math.min(100000, save.inventory[key] + (reward[key] || 0));
}
export function claimAchievement(save, id) {
  const item = ACHIEVEMENTS.find(a => a.id === id);
  if (!item || save.journey.claimed.includes(id) || achievementValue(save, item) < item.target) return null;
  save.journey.claimed.push(id);
  if (item.reward) grantReward(save, item.reward);
  if (item.theme && !save.journey.themes.includes(item.theme)) save.journey.themes.push(item.theme);
  if (item.frame && !save.journey.frames.includes(item.frame)) save.journey.frames.push(item.frame);
  return item;
}
export function normalizeJourney(raw, completed, theme) {
  if (raw === undefined) {
    const result = emptyJourney();
    result.wins = Object.keys(completed).length;
    if (theme !== 'jade') result.themes.push(theme); // 旧存档已选装扮继续保留。
    return result;
  }
  const integer = v => Number.isSafeInteger(v) && v >= 0 && v <= 100000000;
  if (!raw || !raw.daily || Array.isArray(raw.daily) || Object.keys(raw.daily).length > 10000 || !['pairs', 'wins', 'bestCombo'].every(k => integer(raw[k]))) throw Error('Invalid journey');
  for (const [date, record] of Object.entries(raw.daily)) {
    if (!validDate(date) || !record || (record.tier!==undefined&&![0,2,4,6].includes(record.tier))|| (record.stamp!==undefined && typeof record.stamp!=='boolean') || !Number.isFinite(record.score) || record.score < 0 || !Number.isFinite(record.elapsed) || record.elapsed < 0) throw Error('Invalid daily record');
  }
  for (const [key, allowed] of Object.entries({ claimed: ACHIEVEMENTS.map(a => a.id), themes: ['jade', 'plum', 'blue', 'night', 'maple'], frames: Object.keys(FRAMES) })) {
    if (!Array.isArray(raw[key]) || raw[key].length !== new Set(raw[key]).size || raw[key].some(v => !allowed.includes(v))) throw Error('Invalid collection');
  }
  if (!raw.themes.includes('jade') || !raw.frames.includes('plain')) throw Error('Missing default collection');
  // 免费新饰框补发给旧存档；只合并默认收藏，不改动玩家当前佩戴或成就领取记录。
  const result=structuredClone(raw);
  for(const id of FREE_FRAMES)if(!result.frames.includes(id))result.frames.push(id);
  return result;
}
// 每日牌局仅由日期和规则版本决定，不依赖联网或设备随机数。将种子写入存档，重开仍是同一局。
// 首三个不同日期分别使用入门牌局。已保存的日期重玩沿用其难度，不给旧档重复发奖励。
export function dailyTier(save,date){
 const old=save.journey.daily[date];
 if(old)return old.tier||0;
 if(save.dailyGame?.dailyDate===date)return save.dailyGame.tier||0;
 return [2,4,6][Object.keys(save.journey.daily).length]||0;
}
export function dailyGame(date, now = Date.now(), tier=0) {
  if (!validDate(date) || date > dayKey(now)) throw Error('Unavailable daily date');
  let seed = 2166136261;
  for (const char of 'daily-v1:' + date) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  if(![0,2,4,6].includes(tier))throw Error('Invalid daily tier');
  return { ...newGame(tier||12 + seed % 8, seed), tier, mode: 'daily', dailyDate: date, dailyGoal: dailyGoal(date) };
}
export function recordJourneyMatch(save, game) {
  // 以本局已消除对数的最高值计数，撤销后重配同一段不能重复累计成就。
  const pairs = game.tiles.filter(t => t.place === 'matched').length / 2;
  const delta = Math.max(0, pairs - (game.statsPairs || 0));
  save.journey.pairs += delta;
  game.statsPairs = Math.max(pairs, game.statsPairs || 0);
  save.journey.bestCombo = Math.max(save.journey.bestCombo, game.bestCombo);
  return delta > 0;
}
export function recordJourneyWin(save, game) {
  if (game.status !== 'won' || game.lesson || game.statsWon) return;
  game.statsWon = true;
  save.journey.wins++;
  save.journey.bestCombo = Math.max(save.journey.bestCombo, game.bestCombo);
}
export function settleDaily(save, game) {
  if (game.mode !== 'daily' || game.status !== 'won' || !validDate(game.dailyDate)) return null;
  const old = save.journey.daily[game.dailyDate];
  save.journey.daily[game.dailyDate] = { tier:game.tier||0, score: Math.max(old?.score || 0, game.score), elapsed: Math.min(old?.elapsed ?? Infinity, game.elapsed), stamp: !!old?.stamp || goalWon(game) };
  monthSeal(save,game.dailyDate.slice(0,7));
  if(!old&&game.playAudit)game.playAudit.sealEnd=save.voyage.stamps.length;
  const reward = old ? { hint: 0, undo: 0, shuffle: 0 } : { hint: 1, undo: 1, shuffle: 0 };
  grantReward(save, reward);
  return { ...collectEarned(save), firstClear: !old, chapter: 0, reward, stamp: goalWon(game), newStamp: !old?.stamp && goalWon(game) };
}

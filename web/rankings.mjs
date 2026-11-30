import { dayKey, weekKey } from './activities.mjs';
import { random } from './core.mjs';
import { AVATARS } from './profile.mjs';

const DAY = 86400000;
const NAMES = [
  ['竹间风', 'Bamboo Breeze'], ['月光茶', 'Moonlit Tea'], ['小石桥', 'Stone Bridge'],
  ['雨后青山', 'Misty Hills'], ['晨露', 'Morning Dew'], ['慢慢来', 'Easy Pace'],
  ['一叶舟', 'Little Boat'], ['紫藤花', 'Wisteria'], ['暖阳', 'Sunbeam'],
  ['白云悠悠', 'Cloud Walker'], ['林中鹿', 'Forest Deer'], ['浅浅溪', 'Quiet Brook'],
  ['听雨', 'Rain Listener'], ['南风', 'South Wind'], ['向日葵', 'Sunflower'],
  ['小满', 'Little Joy'], ['星河', 'Starlight'], ['橘子茶', 'Orange Tea'],
  ['花间眠', 'Garden Dream'], ['青苔', 'Soft Moss'], ['远山', 'Far Hills'],
  ['山雀', 'Chickadee'], ['云朵糖', 'Cloud Candy'], ['晴空', 'Clear Sky'],
  ['松果', 'Pinecone'], ['小荷', 'Lotus Bud'], ['晚风', 'Evening Breeze'],
  ['春水', 'Spring Water'], ['秋叶', 'Autumn Leaf'],
];
export const emptyRanking = () => ({ weeks: {} });
function validWeek(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value && weekKey(value) === value;
}
export function normalizeRanking(raw) {
  if (raw === undefined) return emptyRanking();
  if (!raw || !raw.weeks || Array.isArray(raw.weeks) || typeof raw.weeks !== 'object' || Object.keys(raw.weeks).length > 8) throw Error('Invalid ranking history');
  const result = emptyRanking();
  for (const [week, records] of Object.entries(raw.weeks)) {
    if (!validWeek(week) || !records || typeof records !== 'object' || Array.isArray(records)) throw Error('Invalid ranking week');
    result.weeks[week] = {};
    for (const [level, score] of Object.entries(records)) {
      if (!/^[1-9]\d{0,4}$/.test(level) || +level > 10000 || !Number.isSafeInteger(score) || score < 0 || score > 1000000000) throw Error('Invalid ranked score');
      result.weeks[week][level] = score;
    }
  }
  return result;
}
export function recordRankingWin(save, game) {
  // 周榜只接收已完成的主线局，以完成时刻归属周次；启动恢复和重复结算只取最高分。
  if (game.lesson || game.mode === 'daily' || game.status !== 'won' ||
      !Number.isFinite(game.finishedAt) || !Number.isFinite(new Date(game.finishedAt).getTime()) ||
      !Number.isInteger(game.level) || game.level < 1 || game.level > 10000 ||
      !Number.isSafeInteger(game.score) || game.score < 0 || game.score > 1000000000) return;
  const week = weekKey(dayKey(game.finishedAt));
  const records = save.ranking.weeks[week] ||= {};
  records[game.level] = Math.max(records[game.level] || 0, game.score);
  Object.keys(save.ranking.weeks).sort().slice(0, -8).forEach(key => delete save.ranking.weeks[key]);
}
function seedFor(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
  return value;
}
export function rankingView(save, mode = 'week', now = Date.now()) {
  const day = dayKey(now), week = weekKey(day);
  const weekly = mode !== 'all';
  const dayIndex = (Date.parse(day) - Date.parse(week)) / DAY;
  const rng = random(seedFor(weekly ? 'league-v1:' + week : 'league-all-v1'));
  const avatars = Object.keys(AVATARS);
  // 对手按赛季固定种子生成，刷新不会重抽。周榜模拟积分每日增长；永不伪称实时玩家。
  const rivals = NAMES.map(([zh, en], index) => {
    const strength = index / (NAMES.length - 1);
    const base = weekly ? 400 + strength ** 1.6 * 16000 : 600 + strength ** 1.7 * 190000;
    const growth = weekly ? dayIndex * (80 + strength * 1600) : 0;
    return {
      id: 'rival-' + String(index).padStart(2, '0'), zh, en,
      avatar: avatars[Math.floor(rng() * avatars.length)], frame: strength > .85 ? 'gold' : 'plain',
      score: Math.round((base + growth + rng() * (weekly ? 300 : 800)) / 20) * 20,
      simulated: true,
    };
  });
  const records = weekly ? Object.values(save.ranking.weeks[week] || {}) : Object.values(save.completed).map(record => record.score);
  const score = records.reduce((sum, value) => sum + value, 0);
  const me = { id: 'self', name: save.localProfile.name, avatar: save.localProfile.avatar, frame: save.localProfile.frame, score, simulated: false };
  const entries = [...rivals, me].sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  entries.forEach((entry, i) => entry.rank = i + 1);
  const next = entries[me.rank - 2];
  return {
    mode: weekly ? 'week' : 'all', week,
    resets: new Date(Date.parse(week) + 7 * DAY).toISOString().slice(0, 10),
    entries, me, ranked: score > 0,
    gap: next ? Math.max(1, Math.ceil(next.score - score + 1)) : 0,
  };
}

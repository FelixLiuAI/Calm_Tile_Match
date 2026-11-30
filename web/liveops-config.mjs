// 首版离线运营配置。修改下一期配置不会改变已开始周期的任务/活动快照。
export const LIVEOPS = {
  version: 1,
  anchorDay: '2026-11-30',
  taskSets: [
    [
      { id: 'pairs', metric: 'pairs', name: '配对 20 次', target: 20, reward: {hint: 2, undo: 0, shuffle: 0} },
      { id: 'clears', metric: 'clears', name: '完成 2 个不同关卡', target: 2, reward: {hint: 0, undo: 3, shuffle: 0} },
      { id: 'combo', metric: 'combo', name: '达成 4 连击', target: 4, reward: {hint: 0, undo: 0, shuffle: 1} },
    ],
    [
      { id: 'pairs30', metric: 'pairs', name: '配对 30 次', target: 30, reward: {hint: 3, undo: 0, shuffle: 0} },
      { id: 'clears3', metric: 'clears', name: '完成 3 个不同关卡', target: 3, reward: {hint: 0, undo: 4, shuffle: 0} },
      { id: 'combo6', metric: 'combo', name: '达成 6 连击', target: 6, reward: {hint: 0, undo: 1, shuffle: 1} },
    ],
  ],
  events: [
    { id: 'bamboo-v1', name: '竹园漫步', stages: [
      {target: 3, reward: {hint: 3, undo: 3, shuffle: 1}},
      {target: 7, reward: {hint: 4, undo: 4, shuffle: 2}},
      {target: 12, reward: {hint: 5, undo: 5, shuffle: 3}},
    ]},
    { id: 'lotus-v1', name: '荷塘寻静', stages: [
      {target: 2, reward: {hint: 2, undo: 2, shuffle: 1}},
      {target: 5, reward: {hint: 3, undo: 4, shuffle: 2}},
      {target: 10, reward: {hint: 5, undo: 5, shuffle: 3}},
    ]},
  ],
  rescue: {hint: 3, undo: 3, shuffle: 1},
  monthly: [
    {id: '5', target: 5, reward: {hint: 3, undo: 3, shuffle: 1}},
    {id: '15', target: 15, reward: {hint: 5, undo: 5, shuffle: 2}},
    {id: 'full', target: 'full', reward: {hint: 8, undo: 8, shuffle: 4}},
  ],
  leagueRewards: [
    {maxRank: 3, reward: {hint: 5, undo: 5, shuffle: 3}},
    {maxRank: 10, reward: {hint: 3, undo: 3, shuffle: 2}},
    {maxRank: 30, reward: {hint: 2, undo: 2, shuffle: 1}},
  ],
};
const cycleIndex = (period, unit, length) => ((Math.floor((Date.parse(period) - Date.parse(LIVEOPS.anchorDay)) / unit) % length) + length) % length;
export const tasksForDay = day => structuredClone(LIVEOPS.taskSets[cycleIndex(day, 86400000, LIVEOPS.taskSets.length)]);
export const eventForWeek = week => structuredClone(LIVEOPS.events[cycleIndex(week, 7 * 86400000, LIVEOPS.events.length)]);
export const GUIDE_CONFIG = {
  shuffle: { title: '洗牌已解锁', text: '洗牌会重新排列剩余牌，并把托盘里的牌一起放回。每次消耗一个洗牌道具，不能撤销洗牌。' },
  daily: { title: '每天一局新挑战', text: '挑战与主线分别保存。每个日期首次通关可领奖，补玩过去日期也计入对应月份的目标。' },
  achievements: { title: '慢慢积累，解锁装扮', text: '完成成就后手动领取奖励。背景和头像框解锁后，可在主题与个人资料中使用。' },
  leaderboard: { title: '加入本地模拟排行', text: '本周榜和总榜只统计主线最佳分。对手是模拟角色；周一结算上一周名次，奖励可稍后领取。' },
};

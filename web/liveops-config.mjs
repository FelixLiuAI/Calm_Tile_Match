// 首版离线运营配置。修改下一期配置不会改变已开始周期的任务/活动快照。
export const LIVEOPS = {
  version: 3,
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
    [
      {id:'daily-one',metric:'challenges',name:'完成 1 个日期挑战',target:1,reward:{hint:2,undo:0,shuffle:0}},
      {id:'pairs24',metric:'pairs',name:'配对 24 次',target:24,reward:{hint:0,undo:3,shuffle:0}},
      {id:'combo4',metric:'combo',name:'达成 4 连击',target:4,reward:{hint:0,undo:0,shuffle:1}},
    ],
    [
      {id:'daily-two',metric:'challenges',name:'完成 2 个日期挑战',target:2,reward:{hint:3,undo:0,shuffle:0}},
      {id:'main-one',metric:'clears',name:'完成 1 个主线关卡',target:1,reward:{hint:0,undo:3,shuffle:0}},
      {id:'pairs40',metric:'pairs',name:'配对 40 次',target:40,reward:{hint:0,undo:1,shuffle:1}},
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
    {id:'moon-v1',name:'月下巡游',metric:'challenges',stages:[
      {target:2,reward:{hint:2,undo:2,shuffle:1}},
      {target:4,reward:{hint:3,undo:4,shuffle:2}},
      {target:7,reward:{hint:5,undo:5,shuffle:3}},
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
// 新周期降低重复道具产出，不动存档中的在途任务与历史补发。
const small=(kind,n=1)=>({hint:0,undo:0,shuffle:0,[kind]:n});
const variants=[
 [['pairs',16,'配对 16 次'],['clears',2,'完成 2 个不同关卡'],['combo',5,'达成 5 连击']],
 [['combo',3,'达成 3 连击'],['challenges',1,'完成 1 个日期挑战'],['pairs',32,'配对 32 次']],
 [['clears',1,'完成 1 个主线关卡'],['pairs',18,'配对 18 次'],['combo',4,'达成 4 连击']]
].map((set,i)=>set.map(([metric,target,name],j)=>({id:'trip-'+i+'-'+j,metric,target,name,reward:small(['hint','undo','shuffle'][j])})));
export const tasksForDay = day => {
 if(day<'2026-12-18')return structuredClone(LIVEOPS.taskSets[cycleIndex(day,86400000,LIVEOPS.taskSets.length)]);
 const sets=[...LIVEOPS.taskSets,...variants];
 const tasks=structuredClone(sets[(cycleIndex(day,86400000,sets.length)+5)%sets.length]);
 return tasks.map((task,i)=>({...task,reward:small(['hint','undo','shuffle'][i])}));
};
export function eventForWeek(week){
 const event=structuredClone(LIVEOPS.events[cycleIndex(week,7*86400000,LIVEOPS.events.length)]);
 if(week>='2026-12-14')event.stages.forEach((s,i)=>{s.reward=small(['hint','undo','shuffle'][i],i===2?1:2);});
 return event;
}
export const GUIDE_CONFIG = {
  lantern: { title:'先点亮第一盏灯', text:'点击道路顺时针旋转，让灯源连到所有灯笼。两块道路的接口要对齐。没有倒计时，提示和撤销免费；通关能获得永久里程碑与旅途藏品。' },
  quests: { title:'带着金钥去探索', text:'完成 3 个主线关卡后开启。先消除钥匙牌开锁，再学习配对催花；每种机关入场前都有说明。游历与主线分别保存，通关可以收集旅途藏品。' },
  collection: { title:'把旅途收获摆进画卷', text:'藏品就是画卷里的风物。比如过第 1 关得青竹，自动摆进画卷，还会解锁花木牌面。收起不影响数量。' },
  decks: { title:'换一套喜欢的牌面', text:'想换京剧？先免费试玩。过关自动得风物，集齐 6 件后点「使用这套牌面」。点「去收集」就能找到下一件。' },
  festivals: { title:'逛灯会，留住纪念', text:'节日按公布日期开放，可选麻将或灯阵完成任务。先收取灯笼，再领取灯景奖励；同一奖励只领一次，纪念章永久保留。活动外仍可免费玩灯阵。' },
  event: { title:'按自己的节奏领收获', text:'每日任务与每周活动随本机日期更新。完成目标后可手动领取或一键领取；不需要连续登录，也不用为参与活动购买门票。' },
  shuffle: { title: '洗牌已解锁', text: '洗牌会重新排列剩余牌，并把托盘里的牌一起放回。每次消耗一个洗牌道具，不能撤销洗牌。' },
  daily: { title: '每天一局新挑战', text: '挑战与主线分别保存。每个日期首次通关可领奖，补玩过去日期也计入对应月份的目标。' },
  achievements: { title: '慢慢积累，解锁装扮', text: '完成成就后手动领取奖励。背景和头像框解锁后，可在主题与个人资料中使用。' },
  leaderboard: { title: '加入本地模拟排行', text: '本周榜和总榜只统计主线最佳分。对手是模拟角色；周一结算上一周名次，奖励可稍后领取。' },
};
// 两种界面和直达链接使用同一入口映射，避免某个路径绕过首次说明。
export const guideForPanel = panel => ({ranks:'leaderboard',daily:'daily',achievements:'achievements',lantern:'lantern',quests:'quests',collection:'collection',decks:'decks',festivals:'festivals',event:'event'}[panel]);
export function acknowledgeGuide(save,id){
 if(!Object.hasOwn(GUIDE_CONFIG,id)||save.lifecycle.guides.includes(id))return false;
 save.lifecycle.guides.push(id);return true;
}

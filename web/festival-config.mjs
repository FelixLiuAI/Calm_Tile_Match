// 每期使用独立 ID；时间均为北京时间，结束边界不包含在活动内。
// 这是产品运营排期，不是法定假期表。参与后会冻结配置，后续改表不追改玩家奖励。
export const FESTIVALS = [{
  id: 'spring-lantern-2027', revision: 2, enabled: true,
  name: '新春灯会', description: '闯关拾灯，点亮新春画卷。', skin: 'lantern',
  startsAt: '2027-01-30T00:00:00+08:00',
  endsAt: '2027-02-21T00:00:00+08:00',
  claimUntil: '2027-02-24T00:00:00+08:00', unlockClears: 3,
  currency: '灯笼', badge: '灯火团圆',
  missions: [
    {id: 'main-3', lanternTarget: 3, name: '完成 3 个不同主线关卡', metric: 'main', target: 3, amount: 3},
    {id: 'main-8', lanternTarget: 8, name: '完成 8 个不同主线关卡', metric: 'main', target: 8, amount: 5},
    {id: 'daily-2', lanternTarget: 12, name: '完成 2 个不同日期挑战', metric: 'daily', target: 2, amount: 4},
    {id: 'daily-4', lanternTarget: 20, name: '完成 4 个不同日期挑战', metric: 'daily', target: 4, amount: 4},
  ],
  stages: [
    {id: 'gate', name: '迎春门', target: 3, reward: {hint: 2, undo: 2, shuffle: 0}},
    {id: 'path', name: '花灯径', target: 6, reward: {hint: 3, undo: 2, shuffle: 1}},
    {id: 'pavilion', name: '团圆亭', target: 10, reward: {hint: 3, undo: 3, shuffle: 1}},
    {id: 'moon', name: '满庭灯火', target: 16, reward: {hint: 5, undo: 5, shuffle: 2}},
  ],
}];

// 两段独立的季节活动沿用现有四阶段玩法，按各自的 ID 保存任务和永久纪念章。
for(const [id,name,description,badge,start,end,close] of [
 ['lotus-2027','夏夜荷灯','在荷塘边拾灯，点亮夏夜。','荷香入梦','06-12','06-27','06-30'],
 ['moon-2027','秋山月会','循着月色，点亮山间的灯。','桂影满月','09-10','09-26','09-29']
]){
 const date=d=>'2027-'+d+'T00:00:00+08:00';
 const base=FESTIVALS[0];
 FESTIVALS.push({...base,id,revision:1,name,description,badge,startsAt:date(start),endsAt:date(end),claimUntil:date(close),
  missions:base.missions.map(m=>({...m})),
  stages:base.stages.map((s,i)=>({...s,reward:{...s.reward},name:(id==='lotus-2027'?['莲叶','流萤','画舫','夏夜荷灯']:['秋风','山路','桂树','秋山月会'])[i]}))});
}

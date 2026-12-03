// 每期使用独立 ID；时间均为北京时间，结束边界不包含在活动内。
// 这是产品运营排期，不是法定假期表。参与后会冻结配置，后续改表不追改玩家奖励。
export const FESTIVALS = [{
  id: 'spring-lantern-2027', revision: 2, enabled: true,
  name: '新春灯会', description: '闯关拾灯，点亮新春庭院。', skin: 'lantern',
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

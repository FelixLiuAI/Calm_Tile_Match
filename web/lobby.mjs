import { campaignView } from './lifecycle.mjs';
import { rewardQueue } from './engagement.mjs';
import { wishLabel, DECKS, nextCollectible, nextDeck } from './collection.mjs';
import { dayKey } from './activities.mjs';

// 入口从首日就能访问。引导只占一行，不额外强制弹窗，也不更改解锁条件。
export const HOME_NAV = [
  ['levels','闯关地图'], ['daily','每日挑战'], ['rewards','活动奖励'], ['more','更多']
];
export const MORE_LINKS = [
  ['album','收藏图鉴','风物 · 牌面 · 印章'],
  ['lantern','灯阵寻路','旋转道路'],
  ['quests','机关游历','金钥开锁 · 花露催花'],
  ['ranks','排行榜','本地模拟'],
  ['butterfly','蝶舞连消','两张直消 · 集彩蝶']
];
export function moreLinks(save) {
  return MORE_LINKS.map(([action,name,detail])=>({
    action,name,detail:action==='quests'&&Object.keys(save.completed).length<3?'主线过 3 关开放':detail
  }));
}
export function milestone(save,n){
  if(n===3&&!save.collection.quests[1]&&!save.lifecycle.guides.includes('quests'))
    return {action:'quests',key:'机关游历已开启，试试金钥开锁'};
  if(n===5&&!Object.keys(save.journey.daily).length&&!save.lifecycle.guides.includes('daily'))
    return {action:'daily',key:'每日挑战，集花笺装点画卷'};
  if(n===10)return {action:'chapter-one',key:'首章完成，查看章节奖励与挑战星'};
  return null;
}
export function homeGoal(save,progress,now,tr) {
  const prompt=(action,key,args)=>({action,text:tr(key,args)});
  const count=progress.count,n=save.collection.claimed.length;
  if(save.adventure.welcome)return prompt('welcome','欢迎回来 · 领取提示 +1');
  if((save.game?.failedAttempts||0)>=2&&save.game.status!=='won')
    return prompt('lantern','换个心情，试试灯阵寻路');
  if(!count&&!n)return prompt('play','首关得青竹，解锁四时花木牌面');
  if(!count&&n)return prompt('play','主线首胜，收集青竹');
  const wish=wishLabel(save,tr);
  if(wish)return {action:'decks',text:wish};
  const tip=milestone(save,count);
  if(tip)return prompt(tip.action,tip.key);
  if(n===6&&save.settings.deck!=='opera')return prompt('decks','京剧牌面已解锁，去换上');
  if(n===5)return prompt('opera','再收集 1 件风物，解锁京剧牌面');
  if(count===1&&!save.voyage.river?.length)return prompt('river','第 2 关配灯牌，解锁夜景首页');
  if(save.voyage.night&&save.voyage.river.length<10&&count%2===0)return prompt('river','收集河灯，点亮整幅夜景');
  if(count>5&&!save.journey.daily[dayKey(now)]&&(count%4===3||save.adventure.dailyPrompt===count))
    return prompt('daily','今日挑战未完成，赢取一枚花笺');
  if([20,40,60,100,160,240,360,500].includes(count))return prompt('panorama','画卷已集齐，去换首页');
  if(count>10&&count%4===1){
    const deck=nextDeck(save);
    if(deck)return prompt('decks','再收藏 {count} 件，解锁 {name}',{count:deck.need-n,name:tr(deck.name)});
  }
  const goal=nextCollectible(save,'main');
  if(goal&&!progress.complete)return prompt('play','再过 {n} 关，画卷添上{name}',{n:goal.route.target-goal.route.value,name:tr(goal.item.name)});
  return prompt('collection','查看游记收藏 · {n}/80',{n});
}
export function lobbyView(save,total,now,tr){
  const progress=campaignView(save,total),g=save.game;
  const playing=g&&g.status!=='won'&&!g.lesson;
  const play=playing?tr('继续 · 第 {level} 关',{level:g.level}):progress.complete?tr('主线已全部完成'):tr(progress.count?'继续 · 第 {level} 关':'开始 · 第 {level} 关',{level:progress.next});
  const ready=rewardQueue(save,now);
  // 新手未完成任何玩法前，签到仍可领取，但不单独用红点抢开局的注意力。
  const started=progress.count>0||Object.keys(save.journey.daily).length>0||Object.keys(save.lantern.completed).length>0;
  const fresh=DECKS.some(d=>d.need>(save.collection.deckSeen||0)&&d.need<=save.collection.claimed.length);
  return {fresh,play,goal:homeGoal(save,progress,now,tr),dot:ready.some(v=>v.type!=='signin'||started)};
}

// 用逻辑宽度 390 统一 H5、微信的绘图与触摸坐标。长屏把多余高度留给画景。
export function lobbyLayout(height,top,bottom){
  const room=height-top-bottom;
  const compact=room<565,head=compact?54:62,bar=compact?69:80;
  const nav=height-bottom-bar,playH=compact?54:64;
  const playY=nav-(compact?17:26)-playH;
  const tip=playY-(compact?46:53);
  const sceneY=top+head;
  const cards=Math.min(143,Math.max(82,(tip-sceneY)*.36));
  return {cards,top,nav,bar,playY,playH,tip,sceneY,sceneH:tip-sceneY,compact};
}
export function lobbyTargets(layout,view,tr){
  const {top,nav,bar,playY,playH,tip,sceneY,sceneH,cards}=layout;
  return [
    {action:'profile',label:tr('个人资料'),x:10,y:top,w:56,h:sceneY-top},
    {action:'settings',label:tr('设置'),x:324,y:top,w:56,h:sceneY-top},
    {action:'collection',label:tr('山水游记'),x:0,y:sceneY,w:390,h:sceneH-cards},
    {action:'decks',label:tr('换牌面'),x:76,y:tip-cards,w:238,h:cards},
    {action:view.goal.action,label:view.goal.text,x:20,y:tip,w:350,h:playY-tip},
    {action:'play',label:view.play,x:24,y:playY,w:342,h:playH+4},
    ...HOME_NAV.map(([action,name],i)=>({action,label:tr(name),x:i*97.5,y:nav,w:97.5,h:bar}))
  ];
}

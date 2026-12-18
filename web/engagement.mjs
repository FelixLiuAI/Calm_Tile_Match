import { festivalReady, claimFestivalMission, claimFestivalStage } from './festivals.mjs';
import { collectionReady, COLLECTIBLES } from './collection.mjs';
import { eventCount } from './activities.mjs';
import { activityView, taskCount, claimTask, claimEvent, signIn, dayKey } from './activities.mjs';
import { ACHIEVEMENTS, achievementValue, claimAchievement, lanternMilestones } from './journey.mjs';
import { monthView, claimMonth, claimSeason, reconcilePeriods } from './lifecycle.mjs';
import { FRAMES } from './profile.mjs';

export const REGIONS=['竹海听风','梅岭寻香','荷塘映月','云山小径','枫桥晚照','雪村煮茶','松间清泉','桃源春晓','星河渡口','归心雅境'];
export function chapterView(save,level,total=1000) {
  const chapter=Math.ceil(level/10),first=(chapter-1)*10+1,last=Math.min(chapter*10,total);
  const done=Array.from({length:last-first+1},(_,i)=>first+i).filter(n=>save.completed[n]).length;
  return {chapter,first,last,done,total:last-first+1,name:REGIONS[Math.floor((chapter-1)/10)%REGIONS.length],claimed:!!save.chapters[chapter]};
}
export function unlockView(save,kind,id) {
  const owned=kind==='theme'?save.journey.themes.includes(id):save.journey.frames.includes(id);
  const item=ACHIEVEMENTS.find(a=>a[kind]===id);
  return {owned,item,value:item?Math.min(item.target,achievementValue(save,item)):0,ready:!!item&&achievementValue(save,item)>=item.target};
}
export function claimAndEquip(save,kind,id) {
  if(!['theme','frame'].includes(kind))return false;
  const view=unlockView(save,kind,id);
  if(!view.owned && (!view.ready || !claimAchievement(save,view.item.id)))return false;
  if(kind==='theme'){save.settings.theme=id;save.settings.operaStage=false;}else save.localProfile.frame=id;
  return true;
}
export function metricName(metric) {return {roles:'戏印',main:'完成关卡',daily:'挑战天数',pairs:'累计配对',bestCombo:'最高连击',wins:'累计胜局',stamps:'挑战印章',visits:'游玩天数',lantern:'灯阵通关'}[metric];}
export function prizeName(item) {return item.badge?'纪念徽章':item.theme?({plum:'紫藤背景',blue:'湖蓝背景',night:'星夜背景',maple:'枫林背景'})[item.theme]:item.frame?FRAMES[item.frame]:'道具奖励';}
// 所有入口复用同一份领取清单。一次领取只收取已达标奖励，不领取应急补给，不自动换装。
export function rewardQueue(save,now=Date.now()) {
  const v=activityView(save,now),items=[];
  if(!v.signed)items.push({type:'signin',id:v.day});
  for(const task of v.tasks)if(!v.daily.claimed.includes(task.id)&&taskCount(v.daily,task)>=task.target)items.push({type:'task',id:task.id});
  for(const stage of v.event.stages)if(!v.weekly.claimed.includes(stage.target)&&eventCount(v.weekly)>=stage.target)items.push({type:'event',id:stage.target});
  for(const a of ACHIEVEMENTS)if(!save.journey.claimed.includes(a.id)&&achievementValue(save,a)>=a.target)items.push({type:'achievement',id:a.id});
  for(const month of new Set(Object.keys(save.journey.daily).map(d=>d.slice(0,7)))){const view=monthView(save,month,now);for(const stage of view.stages)if(!stage.claimed&&view.count>=stage.target)items.push({type:'month',id:stage.id,month});}
  for(const [week,s]of Object.entries(save.lifecycle.seasons))if(!s.claimed)items.push({type:'season',id:week});
  items.push(...festivalReady(save,now));
  return items;
}
export function claimAvailable(save,now=Date.now()) {
  reconcilePeriods(save,now);
  const before={...save.inventory},items=rewardQueue(save,now);let count=0;
  for(const item of items){
    const result=item.type==='festival-mission'?claimFestivalMission(save,item.event,item.id,now):item.type==='festival-stage'?claimFestivalStage(save,item.event,item.id,now):item.type==='signin'?signIn(save,now):item.type==='task'?claimTask(save,item.id,now):item.type==='event'?claimEvent(save,item.id,now):item.type==='achievement'?claimAchievement(save,item.id):item.type==='month'?claimMonth(save,item.month,item.id,now):claimSeason(save,item.id,now);
    if(result)count++;
  }
  // 灯笼任务领取后，新达标的灯景奖励在同一次一键领取里完成。
  for(const item of festivalReady(save,now).filter(i=>i.type==='festival-stage'))if(claimFestivalStage(save,item.event,item.id,now))count++;
  const reward=Object.fromEntries(['hint','undo','shuffle'].map(k=>[k,save.inventory[k]-before[k]]));
  if(count){save.lifecycle.receipts.push({date:dayKey(now),name:'一键领取奖励',reward});save.lifecycle.receipts=save.lifecycle.receipts.slice(-50);}
  return {count,reward};
}
export function growthView(save,game,total,now=Date.now()) {
  const v=activityView(save,now),chapter=chapterView(save,game.level,total);
  return {chapter,tasks:v.tasks.map(t=>({...t,value:Math.min(t.target,taskCount(v.daily,t))})),ready:rewardQueue(save,now).length,
    next:ACHIEVEMENTS.filter(a=>!save.journey.claimed.includes(a.id)).map(a=>({...a,value:Math.min(a.target,achievementValue(save,a))})).sort((a,b)=>b.value/b.target-a.value/a.target).slice(0,2)};
}

// 首页只突出一个当前目标；奖励不堆叠成多层弹窗，不制造假倒计时。
export function homeFocus(save,total,now=Date.now()){
  const garden=save.retention?.gardenDays||[],day=dayKey(now),done=Object.keys(save.completed).length;
  const lantern=lanternMilestones(save).find(m=>m.ready);
  if(lantern)return {title:'灯阵奖励待领取',detail:lantern.name,action:'lantern-rewards',value:lantern.value,target:lantern.target};
  const treasures=collectionReady(save);if(treasures.length)return {title:'新藏品待收录',detail:treasures[0].name,action:'collection',value:save.collection.claimed.length,target:COLLECTIBLES.length};
  if(done>=3&&!save.collection.quests[1])return {title:'金钥开新径',detail:'开启机关游历，收集画卷珍藏',action:'quests',value:0,target:24};
  const ready=ACHIEVEMENTS.find(a=>(a.theme||a.frame||a.badge)&&!save.journey.claimed.includes(a.id)&&achievementValue(save,a)>=a.target);
  if(ready)return {title:'成就奖励待领取',detail:ready.name,action:'achievements',value:1,target:1};
  if(done<10)return {title:'第一程 · 竹海听风',detail:'完成 10 关，解锁紫藤背景',action:'play',value:done,target:10};
  if(!save.journey.themes.includes('blue'))return {title:'下一景 · 湖蓝月色',detail:'完成 3 个日期挑战，解锁湖蓝',action:'daily',value:Math.min(3,Object.keys(save.journey.daily).length),target:3};
  if(garden.length<7)return {title:garden.includes(day)?'今日已留足迹':'七日足迹 · 一天一景',detail:garden.includes(day)?'明天完成一局，再添一景':'任意一天完成一局，中断不清零',action:'garden',value:garden.length,target:7};
  const chapter=chapterView(save,Math.min(save.unlocked,total),total);
  return {title:chapter.name,detail:'完成本章，领取章节奖励',action:'levels',value:chapter.done,target:chapter.total};
}

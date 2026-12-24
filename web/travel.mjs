import {printView} from './prints.mjs';
import {voyageCards,sealName} from './voyage.mjs';
import {activityView, taskCount, eventCount, SIGN_REWARDS} from './activities.mjs';
import {ACHIEVEMENTS, OPERA_STAMPS, achievementValue} from './journey.mjs';
import {festivalViews} from './festivals.mjs';
import {metricName, prizeName, rewardQueue, unlockView} from './engagement.mjs';
import {COLLECTIBLES, COURTS, DECKS} from './collection.mjs';
import {AVATARS, FRAMES} from './profile.mjs';

export const REWARD_TABS=['推荐','每日','活动','成就'];
export const ALBUM_TABS=['风物','装扮','印章','称号'];
import {ROLES} from './stages.mjs';
// 先看可以立即领取的，再看最接近达成的。领奖后重新推导，不在存档缓存顺序。
export function orderedAchievements(save){
 const rank=item=>save.journey.claimed.includes(item.id)?2:1-Math.min(1,achievementValue(save,item)/item.target);
 return [...ACHIEVEMENTS].sort((a,b)=>rank(a)-rank(b));
}
export function rewardCards(save,now,tab,tr,reward){
 const v=activityView(save,now),q=rewardQueue(save,now);
 const done=tr('已领取'),ready=tr('可领取');
 const card=(action,title,detail,value,total,style)=>({action,title:tr(title),detail,value,total,style});
 const sign=card('signin','每日签到',(v.signed?done:ready)+' · '+reward(SIGN_REWARDS[v.signIndex]),v.signIndex+Number(v.signed),7,0);
 const task=v.tasks.find(t=>!v.daily.claimed.includes(t.id)&&taskCount(v.daily,t)>=t.target)||v.tasks.find(t=>!v.daily.claimed.includes(t.id));
 const tasks=card('tasks','每日任务',task?tr(task.name)+' · '+reward(task.reward):done,task?Math.min(task.target,taskCount(v.daily,task)):v.tasks.length,task?.target||v.tasks.length,1);
 const stage=v.event.stages.find(s=>!v.weekly.claimed.includes(s.target));
 const week=card('event','本周活动',tr(v.event.name)+' · '+(stage?reward(stage.reward):done),Math.min(eventCount(v.weekly),stage?.target||v.event.stages.at(-1).target),stage?.target||v.event.stages.at(-1).target,2);
 const fest=festivalViews(save,now).find(f=>['active','claim'].includes(f.status));
 const festival=card('festivals','节日活动',fest?tr(fest.config.name)+' · '+tr(fest.config.badge):tr('查看节日安排'),fest?.amount||0,fest?.stages.at(-1).target||0,3);
 const [panorama,garden,...events]=voyageCards(save,now,tr);
 const next=orderedAchievements(save).find(a=>!save.journey.claimed.includes(a.id));
 const achievement=next?card('achievements','成就与收藏',tr(next.name)+' · '+(next.reward?reward(next.reward):tr(prizeName(next))),Math.min(next.target,achievementValue(save,next)),next.target,3)
   :card('achievements','成就与收藏',done,ACHIEVEMENTS.length,ACHIEVEMENTS.length,3);
 const album=card('album','收藏图鉴',tr('查看藏品和获取路线'),save.collection.claimed.length,80,1);
 const extras=[];
 const monthly=q.find(i=>i.type==='month');
 if(monthly)extras.push({...card('months','月度挑战奖励',monthly.month+' · '+ready,1,1,0),month:monthly.month});
 if(q.some(i=>i.type==='season'))extras.push(card('ranks','排行榜',tr('往期结算与领奖'),1,1,1));
 const all=[sign,tasks,week,festival,achievement,garden,album,panorama,...events,...extras];
 const eligible={signin:'signin',task:'tasks',event:'event',achievement:'achievements',month:'months',season:'ranks'};
 for(const c of all)c.ready=q.some(i=>(eligible[i.type]||'festivals')===c.action);
 const recommended=all.filter(c=>c.ready);
 for(const c of [...events.filter(c=>c.action==='climb'&&c.value>0),...events.filter(c=>c.action==='hunt'),panorama,garden,tasks,week,...events])
   if(recommended.length<3&&(c.value<c.total||c.action==='hunt'&&!save.voyage.stamps.includes('secret-'+save.voyage.week))&&!recommended.includes(c)&&c.detail!==done&&!c.detail.endsWith(' · '+done))recommended.push(c);
 if(!recommended.length)recommended.push(album);
 return {count:q.length,cards:[recommended,[sign,tasks,garden],[...events,week,festival,...extras],[panorama,achievement,album]][tab]||recommended};
}
export function albumEntries(save,now,tab,tr){
 const rows=[];
 const add=(name,detail,action,owned,art={})=>rows.push({title:tr(name),detail,action,owned,...art});
 const goal=(metric,n)=>tr(metricName(metric))+' '+n;
 if(tab===0){
  for(const [court,name]of COURTS.entries()){
    const items=COLLECTIBLES.filter(t=>t.court===court),count=items.filter(t=>save.collection.claimed.includes(t.id)).length;
    add(name,tr('查看风物')+' · '+count+'/'+items.length,'collection',count===items.length,{court,treasure:COLLECTIBLES.indexOf(items.find(t=>save.collection.claimed.includes(t.id))||items[0]),preview:count>0});
  }
 }else if(tab===1){
  for(const d of DECKS){
   const owned=save.collection.claimed.length>=d.need;
   add(d.name,(owned?tr(save.settings.deck===d.id?'使用中':'已解锁'):tr('风物')+' '+save.collection.claimed.length+'/'+d.need)+' · '+tr('牌谱')+' '+printView(save,d.id).count+'/18','deck-preview',owned,{deck:d.id,preview:true});
  }
  for(const [theme,name,color] of [['jade','青竹','#34594e'],['plum','紫藤','#655567'],['blue','湖蓝','#426272'],['night','星夜','#223856'],['maple','枫林','#904d40']]){
   const v=unlockView(save,'theme',theme);
   add(name,v.owned?tr('已获得'):v.ready?tr('可领取'):goal(v.item.metric,v.item.target),'themes',v.owned,{theme,color,preview:true});
  }
  for(const [frame,name]of Object.entries(FRAMES)){
   const v=unlockView(save,'frame',frame);
   add(name,v.owned?tr('已获得'):v.ready?tr('可领取'):goal(v.item.metric,v.item.target),'profile',v.owned,{frame});
  }
  for(const [avatar,name]of Object.entries(AVATARS))add(name,tr('已获得'),'profile',true,{avatar});
 }else if(tab===2){
  for(const [i,n]of OPERA_STAMPS.entries())add(tr('戏印')+' · '+tr(ROLES[i]),tr('第 {level} 关',{level:n}),'levels',!!save.completed[n],{page:i});
  for(const id of [...save.voyage.stamps].reverse())add(sealName(id),id.slice(id.indexOf('-')+1),'rewards',true);
  for(const f of festivalViews(save,now))add(f.config.badge,tr(f.config.name),'festivals',!!f.badge,{event:f.config.id});
  const last=Math.min(100,Math.ceil(save.unlocked/10)+1);
  for(let i=1;i<=last;i++)add(tr('第 {chapter} 章',{chapter:i}),tr('集齐本章十关')+' · '+(i*10-9)+'–'+i*10,'levels',!!save.chapters[i],{page:i-1});
 }else{
  for(const a of ACHIEVEMENTS){
    const value=Math.min(a.target,achievementValue(save,a)),owned=save.journey.claimed.includes(a.id);
    add(a.name,owned?tr(prizeName(a)):value===a.target?tr('可领取'):goal(a.metric,value)+'/'+a.target,'achievements',owned);
  }
 }
 return rows;
}

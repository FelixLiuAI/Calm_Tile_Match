import {lightRiver,validRiver,riverView,RIVER_STEPS,RIVER_NAMES} from './river.mjs';
import {validatePrints,recordPrints,weeklyDeck,printView} from './prints.mjs';
import {trialBoard} from './adventure.mjs';
import {dayKey,weekKey} from './activities.mjs';

// 画片由不同的主线首胜数推导。旧档直接展示画面，重玩不多发，装备始终手动。
export const SCENES=[
 ['烟雨江南','油纸伞',20],['长安灯市','长安灯',40],['蜀山竹海','竹叶笛',60],['梨园春色','折扇',100],
 ['敦煌飞天','飞天飘带',160],['西湖月夜','莲花灯',240],['雪落故城','红梅',360],['万里山河','山河印',500]
];
const TITLES=['初游山水','寻芳客','行云客','山河画师','万里行者'];
const SEASONS=['冬梅','春樱','夏荷','秋枫'];
export const emptyVoyage=()=>({scene:-1,week:'',wins:[],weekend:[],stamps:[],feats:[],best:0});
export function sceneView(save,i=-1){
 const count=Object.keys(save.completed).length;
 if(i<0||i>=SCENES.length)i=SCENES.findIndex(s=>s[2]>=count);
 if(i<0)i=SCENES.length-1;
 const [name,gift,end]=SCENES[i],start=i?SCENES[i-1][2]:0;
 const steps=[1,3,5,8,10,20].map(n=>start+Math.ceil((end-start)*n/20));
 const pieces=steps.filter(n=>count>=n).length;
 return {i,name,gift,count,steps,pieces,done:pieces===6,next:steps[pieces],end};
}
export function selectScene(save,i){
 if(!Number.isInteger(i)||i< -1||i>=SCENES.length||i>=0&&!sceneView(save,i).done)return false;
 if(save.voyage.night)save.voyage.night=false;
 save.voyage.scene=i;return true;
}
export function normalizeVoyage(v,save){
 if(v===undefined)return emptyVoyage();
 const list=(a,max,re)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&a.every(x=>typeof x==='string'&&re.test(x));
 if(!v||!validRiver(v)||!validatePrints(v,save)||!Number.isInteger(v.scene)||v.scene< -1||v.scene>=SCENES.length||
    typeof v.week!=='string'||(v.week&&(!/^\d{4}-\d\d-\d\d$/.test(v.week)||!Number.isFinite(Date.parse(v.week))||weekKey(v.week)!==v.week))||
    !list(v.wins,10,/^(m|q)\d{1,5}$|^d\d{4}-\d\d-\d\d$/)||!list(v.weekend,3,/^(m|q)\d{1,5}$|^d\d{4}-\d\d-\d\d$/)||
    !list(v.stamps,4096,/^(peak|box|month|secret|hill|ridge)-\d{4}-\d\d(-\d\d)?$/)||
    !Array.isArray(v.feats)||v.feats.length>1000||new Set(v.feats).size!==v.feats.length||v.feats.some(n=>!Number.isInteger(n)||n<1||n>10000)||
    !Number.isInteger(v.best)||v.best<0||v.best>10000)throw Error('Invalid travel journal');
 const result=structuredClone(v);
 if(result.scene>=0&&!sceneView(save,result.scene).done)result.scene=-1;
 return result;
}
export function traveler(save){
 const xp=Object.keys(save.completed).length*10+Object.keys(save.collection.quests).length*12+
   Object.keys(save.lantern.completed).length*8+Object.keys(save.journey.daily).length*15+
   save.adventure.stars.length*5+save.voyage.feats.length*5+save.voyage.stamps.length*10;
 const level=Math.floor(xp/50)+1;
 return {xp,level,title:TITLES[[1,5,13,31,81].filter(n=>level>=n).length-1],left:50-xp%50};
}
// 每周只记最多十个关卡标识。周末另算，过期后只保留已达成的纪念章。
export function recordVoyage(save,g,now){
 if(g.lesson||g.debugCompleted||g.status!=='won')return;
 const day=dayKey(now),week=weekKey(day),v=save.voyage;

 const id=g.mode==='daily'?'d'+g.dailyDate:g.mode==='quest'?'q'+g.questId:'m'+g.level;
 // 回拨日期不能刷新登高奖励，正常消除仍可补齐永久牌谱。
 lightRiver(v,g);
 recordPrints(save,g,now,week>v.week||week===v.week&&v.wins.length<10&&!v.wins.includes(id));
 if(week<v.week)return;
 if(v.week!==week){v.week=week;v.wins=[];v.weekend=[];}
 const stamp=key=>{if(!v.stamps.includes(key)&&v.stamps.length<4096){v.stamps.push(key);}};
 if(v.wins.length<10&&!v.wins.includes(id))v.wins.push(id);
 if(v.wins.length===3)stamp('hill-'+week);
 if(v.wins.length===6)stamp('ridge-'+week);
 if(v.wins.length===10)stamp('peak-'+week);
 if([0,6].includes(new Date(day).getUTCDay())){
  if(v.weekend.length<3&&!v.weekend.includes(id))v.weekend.push(id);
  if(v.weekend.length===3)stamp('box-'+week);
 }
}
export function monthSeal(save,month){
 const key='month-'+month,v=save.voyage;
 if(!v.stamps.includes(key)&&v.stamps.length<4096&&Object.keys(save.journey.daily).filter(d=>d.startsWith(month+'-')).length>=5)v.stamps.push(key);
}
// 周末三局开启的隐藏关单独运行，不能覆盖普通试玩或主线进度。跨周不补发未完成的挑战。
export function secretBoard(save,now){
 const day=dayKey(now),v=save.voyage;
 if(![6,0].includes(new Date(day).getUTCDay())||v.week!==weekKey(day)||v.weekend.length<3)return null;
 return {...trialBoard('lanterns',1),secret:v.week};
}
export function finishSecret(save,t,now){
 const v=save.voyage,day=dayKey(now),key='secret-'+v.week;
 if(!t?.secret||v.week!==t.secret||weekKey(day)!==v.week||v.weekend.length<3||t.matched.length!==8||v.stamps.includes(key)||v.stamps.length>=4096)return false;
 v.stamps.push(key);return true;
}
export function sealName(id){
 if(id.startsWith('secret-'))return '夜市寻灯';
 if(id.startsWith('hill-'))return '初登印';
 if(id.startsWith('ridge-'))return '远眺印';
 if(id.startsWith('box-'))return '周末宝印';
 if(id.startsWith('peak-'))return '凌云印';
 return SEASONS[Math.floor((+id.slice(11,13)%12)/3)];
}
// 结算只展示本次通关刚点亮的印章，重复进入结算不再发奖。
export function earnedSeals(save,g,tr){
 const start=g?.playAudit?.sealStart;
 if(!Number.isInteger(start)||start<0||g.status!=='won')return '';
 const seals=save.voyage.stamps.slice(start,g.playAudit.sealEnd);
 return seals.length?'✦ '+seals.map(id=>tr(sealName(id))).join(' · ')+'  +'+seals.length*10+' XP':'';
}
// 周进度用实际关卡标识，不以战绩条数代替不同胜局。
export function climbView(save,now,tr){
 const v=save.voyage,active=v.week===weekKey(dayKey(now));
 const value=active?v.wins.length:0;
 const stops=[3,6,10].map((n,i)=>({n,name:tr(['初登印','远眺印','凌云印'][i]),done:value>=n}));
 const next=stops.find(s=>!s.done);
 const detail=next?tr('再赢 {n} 局得{name}',{n:next.n-value,name:next.name}):tr('已收入印章册');
 return {value,stops,detail};
}
export function voyageCards(save,now,tr){
 const today=dayKey(now),week=weekKey(today),month=today.slice(0,7),v=save.voyage;
 const active=v.week===week,days=save.retention.gardenDays.length;
 const targets=Object.keys(save.journey.daily).filter(d=>d.startsWith(month+'-')).length;
 const card=(action,title,detail,value,total,style)=>({action,title:tr(title),detail:tr(detail),value:Math.min(value,total),total,style});
 const weekend=[6,0].includes(new Date(today).getUTCDay());
 const opera=[8,18,28,38],role=opera.filter(n=>save.completed[n]).length;
 const scene=sceneView(save),featured=weeklyDeck(now);
 const climbDetail=printView(save,featured.id).count===18?tr('本周赢十个不同牌局，获凌云印'):tr(featured.name)+' · '+tr('本周不同关各赠一图');
 const cards=[
  card('panorama','山河拼图',tr(scene.name)+' · '+tr('集齐可设为首页'),scene.pieces,6,1),
  card('garden','七日游历','赢满七天，领取云游熊猫头像框',days,7,2),
  {...card('climb','登高挑战',climbDetail,active?v.wins.length:0,10,3),artDeck:featured.id},
  card('daily','四季雅集',tr('本月挑战五天')+' · '+tr(sealName('month-'+month)),targets,5,1),
  card('show','梨园开戏','集齐四枚戏印，点亮戏台',role,4,3),
  card('fortune','福运连胜','主线连胜开宝箱',((save.adventure.streak-1)%10+1),10,0)
 ];
 if(weekend)cards.splice(2,0,card('hunt','周末寻宝','周六日赢三个不同牌局，获周末宝印',active?v.weekend.length:0,3,0));
 return cards;
}
export function panoramaSummary(save,tr){
 const v=sceneView(save),p=traveler(save);
 return tr(v.name)+'  '+v.pieces+'/6  ·  '+tr(p.title)+' Lv.'+p.level;
}
export function journeySteps(save,tr){
 const days=save.retention.gardenDays.length;
 const names=['初遇青竹','石灯引路','花笺寄情','溪边观鱼','花开有时','山外有山','熊猫归来'];
 return names.map((key,i)=>({title:tr(key),day:i+1,done:days>i,detail:days>i?save.retention.gardenDays[i]:tr(['赢一局主线','试试不使用提示','试试每日挑战','试试机关游历','试试四连击','试试挑战星','赢一局，领限定头像框'][i])}));
}

// 共享面板只返回纯数据，界面负责绘制和派发按钮，两个客户端使用相同目标、日期和领奖状态。
export function voyagePanel(save,now,id,tr,index){
 const rows=[],text=t=>rows.push({text:t}),button=(label,go,value,disabled=false,primary=false)=>rows.push({label:tr(label),go,value,disabled,primary});
 const v=save.voyage,p=traveler(save),card=voyageCards(save,now,tr).find(c=>c.action===id);
 if(id==='river'){
   const view=riverView(save,tr);
   rows.push({river:view});
   text(tr('前 5 对配齐两种灯牌，第 9 关起限前 4 对。'));
   text(tr('通关放灯，灯牌优先入谱。每关一次，错过可重玩。'));
   if(view.count)button(v.night?'恢复默认首页':'设为首页','wear-river',v.night?0:1,false,true);
   if(view.count<10&&view.level<=save.unlocked)button(tr('去第 {n} 关放灯',{n:view.level}),'river-level',view.level,false,!view.count);
   else button('继续闯关','play',null,false,!view.count);
   RIVER_STEPS.forEach((n,i)=>text((view.count>=n?'✓ ':'◇ ')+n+'  ·  '+tr(RIVER_NAMES[i])));
   text(tr('河灯永久保留，每周登高另计。'));
   button('登高挑战','climb');
   return {title:tr('灯河夜游'),rows};
 }
 const title=card?.title||tr('周末寻宝');
 if(id==='panorama'){
   const scene=sceneView(save,index);
   text(tr(scene.name)+'   '+scene.pieces+'/6   ·   '+tr('熊猫旅行'));
   rows.push({panorama:scene});
   if(scene.done){
     text(tr('熊猫带回')+' · '+tr(scene.gift));
     const selected=v.scene===scene.i;
     button(selected?'恢复默认首页':'设为首页', 'wear-scene',selected?-1:scene.i,false,true);
   }else{
     text(tr('再过 {n} 关，拼入下一景',{n:scene.next-scene.count}));
     button('继续闯关','play',null,false,true);
   }
   text(tr('每幅六景，集齐可换首页。重玩不重复计数。'));
   SCENES.forEach(([name],i)=>{
     const item=sceneView(save,i);
     rows.push({label:(item.done?'✓ ':'')+tr(name)+'   '+item.pieces+'/6'+(v.scene===i?' · '+tr('使用中'):''),go:'scene',value:i,disabled:i===scene.i});
   });
   text(tr('旅人等级')+'   Lv.'+p.level+' · '+tr(p.title)+' · '+p.xp+' XP');
   text(tr('主线首胜 +10，首次完成日期挑战 +15，挑战星和巧解各 +5。'));
   button('收藏图鉴','album');
 }else if(id==='show'){
   const seals=[8,18,28,38].map(n=>!!save.completed[n]);
   rows.push({cast:seals});
   text(tr('梨园流光')+'  '+card.value+'/4  ·  '+tr('集齐四枚戏印，点亮戏台'));
   text([8,18,28,38].map((n,i)=>(seals[i]?'✓ ':'')+tr(['生','旦','净','丑'][i])+' '+n).join('   '));
   if(card.value===4)button(save.journey.frames.includes('opera')?'使用这枚头像框':'领取并使用','wear-frame','opera',false,true);
   else button('去主线闯关','play',null,false,true);
   button('查看戏印','role-stamps');
 }else if(id==='fortune'){
   text(tr('连胜宝箱')+'   '+save.adventure.streak+'   ·   '+tr('最佳')+' '+v.best);
   for(const [n,k] of [[3,'提示'],[5,'撤销'],[10,'洗牌']])text((((save.adventure.streak-1)%10+1)>=n?'✓ ':'◇ ')+n+'  ·  '+tr(k)+' +1');
   text(tr('主线首胜连续 3、5、10 关各开一次宝箱。满盘会中断，已获奖励保留。'));
   button('继续闯关','play',null,false,true);
 }else if(card){
   text(card.detail+(id==='climb'?'   '+card.value+'/10':''));
   if(id==='climb'){
     rows.push({climb:climbView(save,now,tr)});
     const deck=weeklyDeck(now),v=printView(save,deck.id);
     const preview=card.value<10&&v.missing.length;
     text(tr(preview?'下次赢新关，优先赠左起第一张缺图':v.missing.length?'本周赠图已领完':'全套集齐'));
     rows.push({samples:deck.id,faces:[...v.missing,...v.found].slice(0,4)});
     button('去主线闯关','play',null,false,true);
     text(tr('本周前十个不同胜局，各送一张当期缺图。集齐后仍可得印章。'));
     button(tr('查看牌谱')+' · '+tr(deck.name)+' '+v.count+'/18','deck-preview',deck.id);
     button(tr('灯河夜游')+'  '+riverView(save,tr).count+'/10  ›','river');
     text(tr('三层初登，六层远眺，十层凌云。每枚印章 +10 XP。'));
   }
   if(id==='hunt'&&card.value===3)button(v.stamps.includes('secret-'+v.week)?'重玩隐藏关':'开启隐藏关','secret',null,false,true);
   text(tr('周一重置。主线、机关或每日挑战均可，重复同一局只计一次。'));
   if(id!=='climb')rows.push({card:{...card,action:'levels'}});
   if(card.value===card.total)text('✓ '+tr('已收入印章册'));
   if(id!=='climb')button('去主线闯关','play',null,false,true);
   button('去每日挑战','daily');button('查看印章','role-stamps');
 }else text(tr('每周六、周日开放'));
 return {title,rows};
}
export function dailyLabel(tier,tr){
 return tr(tier===2?'入门 · 20 张':tier===4?'轻松 · 32 张':tier===6?'进阶 · 42 张':'标准 · 54–64 张');
}
export function arrival(save,g,receipt,tr){
 if(!receipt?.firstClear||g.mode||g.lesson)return '';
 const count=Object.keys(save.completed).length;
 for(const [i] of SCENES.entries()){
   const v=sceneView(save,i);
   if(v.steps.includes(count))return tr(v.name)+' · '+(v.done?tr('已集齐，可设为首页'):tr('山河拼图')+' '+v.pieces+'/6');
 }
 return '';
}

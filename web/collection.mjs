// 永久收藏采用确定性条件；没有随机重复卡、倒计时清零或联网身份。
import {DECKS} from './decks.mjs';
export {DECKS};
export const COURTS=['竹海听风','荷塘小筑','梅岭茶叙','溪山春晓','金桂秋山','雪岭寻香','星河夜市','月下花溪'];
const names=['青竹','石灯','石径','木椅','池塘','石桥','锦鲤','竹亭','荷叶','荷花','白鹭','莲灯','曲廊','游鱼','小舟','荷亭','红梅','茶桌','茶壶','风铃','松树','山石','灯笼','月门'];
export const COLLECTIBLES=names.map((name,i)=>({id:'treasure-'+(i+1),name,court:Math.floor(i/8),slot:i%8,metric:i<4?'main':i<8?'quest':i<12?'main':i<16?'quest':i<20?'daily':'quest',target:[1,3,6,10,1,3,5,8,15,20,25,30,9,11,13,16,1,2,3,5,17,19,21,24][i]}));
// 追加获取路线，不替换原条件和藏品 ID；任选一路达标即可，不能重复领取。
for(const [number,target] of [[2,1],[3,3],[5,5],[8,8],[12,10],[15,12],[23,16],[24,20]])
 COLLECTIBLES[number-1].alternatives=[{metric:'lantern',target}];
// 前 24 件保留原 ID 和获取路线。每一座新院落拥有独立的风物及主线目标。
const additions=[
 ['春笋','风车','溪柳','纸鸢','山雀','木筏','小桥','紫藤','青瓷瓶','水车','云松','听泉亭'],
 ['桂树','菊篱','柿枝','枫叶','桂花糕','秋千','金鱼灯','石磨','稻穗','酒坛','芦花','望月楼'],
 ['寒松','雪兔','腊梅','炭炉','围巾','暖茶','竹篱','冰灯','仙鹤','雪人','红伞','暖阁'],
 ['星灯','糖葫芦','团扇','花鼓','锦旗','风筝','莲花灯','戏鼓','彩幡','纸马','走马灯','戏台'],
 ['迎春','玉兰','桃枝','月季','石榴花','睡莲','木槿','金桂']
];
additions.forEach((group,g)=>group.forEach((name,slot)=>{
 const n=g*12+slot;
 COLLECTIBLES.push({id:'treasure-'+(25+n),name,court:g+3,slot,metric:g===4?'album':'main',
  target:g===4?(slot+1)*2:Math.round(4+n*96/47)*10});
}));
// 补玩可以累计到以前的月份。进度和“去收集”必须指向同一个月，同分优先最近的月份。
export function albumMonth(save,today){
 const counts={};let best=today.slice(0,7);
 for(const date of Object.keys(save.journey.daily)){
  const m=date.slice(0,7);
  counts[m]=(counts[m]||0)+1;
  if(counts[m]>(counts[best]||0)||(counts[m]===counts[best]&&m>best))best=m;
 }
 return best;
}
export function albumCount(save,month){
 const counts={};for(const day of Object.keys(save.journey.daily)){const key=day.slice(0,7);counts[key]=(counts[key]||0)+1;}
 return month?(counts[month]||0):Math.max(0,...Object.values(counts));
}
export const emptyCollection=()=>({claimed:[],deckSeen:0,placed:[],court:0,quests:{},seen:[]});
export function normalizeCollection(raw){
 if(raw===undefined)return emptyCollection();
 if(!raw||!Number.isInteger(raw.court)||raw.court<0||raw.court>=COURTS.length||!raw.quests||typeof raw.quests!=='object'||Array.isArray(raw.quests))throw Error('Invalid collection');
 for(const key of ['claimed','placed'])if(!Array.isArray(raw[key])||raw[key].length>COLLECTIBLES.length||new Set(raw[key]).size!==raw[key].length||raw[key].some(id=>!COLLECTIBLES.some(c=>c.id===id)))throw Error('Invalid collection items');
 if(raw.placed.some(id=>!raw.claimed.includes(id)))throw Error('Unowned decoration');
 for(const [id,r]of Object.entries(raw.quests))if(!/^([1-9]|1\d|2[0-4])$/.test(id)||!r||!Number.isFinite(r.score)||r.score<0||!Number.isFinite(r.elapsed)||r.elapsed<0)throw Error('Invalid quest record');
 if(!Array.isArray(raw.seen)||new Set(raw.seen).size!==raw.seen.length||raw.seen.some(x=>!['lock','bloom','mixed'].includes(x)))throw Error('Invalid quest guide');
 // 旧存档不为已拥有的整套牌反复亮新标。新解锁只在打开换牌面后消除提示。
 const result=structuredClone(raw);
 // 心愿只是导航偏好，旧档没有也有效。无效偏好不应让整个收藏丢失。
 if(!DECKS.some(d=>d.need&&d.id===result.wish))delete result.wish;
 result.deckSeen=Number.isInteger(raw.deckSeen)&&raw.deckSeen>=0&&raw.deckSeen<=raw.claimed.length?raw.deckSeen:raw.claimed.length;
 return result;
}
export function collectibleValue(save,item){
 if(item.metric==='album')return albumCount(save);
 return Object.keys(({main:save.completed,daily:save.journey.daily,lantern:save.lantern?.completed||{},quest:save.collection.quests})[item.metric]).length;
}
export function collectibleProgress(save,item){
 const records={main:save.completed,daily:save.journey.daily,quest:save.collection.quests,lantern:save.lantern?.completed||{}};
 const routes=[{metric:item.metric,target:item.target},...(item.alternatives||[])].map(r=>({...r,value:Math.min(r.target,r.metric==='album'?albumCount(save):Object.keys(records[r.metric]).length)}));
 return {routes,ready:routes.some(r=>r.value>=r.target),owned:save.collection.claimed.includes(item.id)};
}
export function nextCollectible(save,metric){
 // 按目标从小到大取第一个未拥有的风物，只查询一次关卡记录。
 const owned=new Set(save.collection.claimed);
 let item=null,target=Infinity;
 for(const c of COLLECTIBLES){
  if(owned.has(c.id))continue;
  const n=c.metric===metric?c.target:c.alternatives?.find(r=>r.metric===metric)?.target;
  if(n<target){item=c;target=n;}
 }
 if(!item)return null;
 const progress=collectibleProgress(save,item);
 return {item,...progress,route:progress.routes.find(r=>r.metric===metric)};
}
export function nextDeck(save){return DECKS.find(d=>d.need>save.collection.claimed.length)||null;}
export const collectionMetricName=metric=>({main:'完成关卡',daily:'挑战天数',quest:'游历通关',lantern:'灯阵通关',album:'单月挑战天数'}[metric]);
export function claimCollectible(save,id){const item=COLLECTIBLES.find(c=>c.id===id);if(!item||save.collection.claimed.includes(id)||!collectibleProgress(save,item).ready)return false;save.collection.claimed.push(id);return true;}
export function placeCollectible(save,id){if(!save.collection.claimed.includes(id))return false;const list=save.collection.placed,index=list.indexOf(id);if(index<0)list.push(id);else list.splice(index,1);return true;}
export function deckOwned(save,id){const d=DECKS.find(d=>d.id===id);return !!d&&save.collection.claimed.length>=d.need;}
export function wishDeck(save){
 return DECKS.find(d=>d.id===save.collection.wish&&d.need>0);
}
export function toggleWish(save,id){
 if(save.collection.wish===id){delete save.collection.wish;return true;}
 if(!DECKS.some(d=>d.id===id&&d.need>save.collection.claimed.length))return false;
 save.collection.wish=id;return true;
}
export function wishLabel(save,tr){
 const d=wishDeck(save);
 if(!d)return '';
 const left=d.need-save.collection.claimed.length;
 return tr(left>0?'心愿 · {name}还差 {count} 件':'心愿达成 · 换上{name}',{count:left,name:tr(d.name)});
}
export function equipDeck(save,id){if(!deckOwned(save,id))return false;
 if(save.collection.wish===id)delete save.collection.wish;
 save.settings.deck=id;save.collection.deckSeen=save.collection.claimed.length;if(id==='opera')save.settings.operaStage=true;return true;}
// 按玩法一次统计，避免每次落盘或刷新都为每件藏品遍历全部千关。
export function collectionReady(save){
 const count={main:Object.keys(save.completed).length,quest:Object.keys(save.collection.quests).length,
  daily:Object.keys(save.journey.daily).length,lantern:Object.keys(save.lantern?.completed||{}).length,album:albumCount(save)};
 const owned=new Set(save.collection.claimed);
 return COLLECTIBLES.filter(c=>!owned.has(c.id)&&(count[c.metric]>=c.target||c.alternatives?.some(a=>count[a.metric]>=a.target)));
}
// 只摆放这一次新得到的物件。玩家主动收起的风物、当前主题和已选画卷不会被补发覆盖。
export function collectEarned(save){
 const items=collectionReady(save),before=save.collection.claimed.length;
 for(const item of items){save.collection.claimed.push(item.id);save.collection.placed.push(item.id);}
 return {items,decks:DECKS.filter(d=>before<d.need&&d.need<=before+items.length)};
}
export function deckProgress(save,d,tr){
 const n=save.collection.claimed.length;
 return n>=d.need?tr(save.settings.deck===d.id?'使用中':'已解锁'):
 tr('藏品 {n}/{total} · 还差 {left} 件',{n,total:d.need,left:d.need-n});
}
export function deckOrder(save,day){
 const other=DECKS.slice(1).filter(d=>d.id!=='opera');
 const featured=other[Math.floor(Date.parse(day)/86400000)%other.length];
 return [...new Set([DECKS.find(d=>d.id==='opera'),featured,DECKS.find(d=>d.id===save.settings.deck),...DECKS])];
}
export function routesFor(save){
 return ['main','lantern','daily','quest','album'].map(metric=>nextCollectible(save,metric)).filter(Boolean)
  .filter(g=>g.route.metric!=='quest'||Object.keys(save.completed).length>=3)
  .sort((a,b)=>(a.route.target-a.route.value)-(b.route.target-b.route.value));
}
export function routeLabel(g,tr){
 return tr('去{mode} · 再完成 {n} {unit}得{name}',{mode:tr(({main:'主线闯关',daily:'每日挑战',album:'每日挑战·同月',quest:'机关游历',lantern:'灯阵寻路'})[g.route.metric]),
  n:g.route.target-g.route.value,unit:tr(['daily','album'].includes(g.route.metric)?'天':'关'),name:tr(g.item.name)});
}


// 首次得到风物后，先讲清它与牌面的关系，再逐步展示成就、活动等目标。
export function earlyGoal(save,tr){
 const n=save.collection.claimed.length;
 if(n<1||n>=6)return null;
 const goal=nextCollectible(save,'main');
 return {title:tr('已集 {n}/6 件 · 再得 {left} 件换京剧',{n,left:6-n}),detail:routeLabel(goal,tr)};
}

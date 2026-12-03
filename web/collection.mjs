// 永久收藏采用确定性条件；没有随机重复卡、倒计时清零或联网身份。
export const DECKS=[{id:'classic',name:'经典麻将',need:0},{id:'botanical',name:'四时花木',need:1},{id:'tea',name:'茶点雅集',need:4},{id:'opera',name:'梨园雅集',need:6},{id:'animals',name:'山林萌物',need:8}];
export const COURTS=['竹庭听风','荷塘小筑','梅院茶叙'];
const names=['青竹','石灯','石径','木椅','池塘','石桥','锦鲤','竹亭','荷叶','荷花','白鹭','莲灯','曲廊','游鱼','小舟','荷亭','红梅','茶桌','茶壶','风铃','松树','山石','灯笼','月门'];
export const COLLECTIBLES=names.map((name,i)=>({id:'treasure-'+(i+1),name,court:Math.floor(i/8),slot:i%8,metric:i<4?'main':i<8?'quest':i<12?'main':i<16?'quest':i<20?'daily':'quest',target:[1,3,6,10,1,3,5,8,15,20,25,30,9,11,13,16,1,2,3,5,17,19,21,24][i]}));
// 追加获取路线，不替换原条件和藏品 ID；任选一路达标即可，不能重复领取。
for(const [number,target] of [[2,1],[3,3],[5,5],[8,8],[12,10],[15,12],[23,16],[24,20]])
 COLLECTIBLES[number-1].alternatives=[{metric:'lantern',target}];
export const emptyCollection=()=>({claimed:[],placed:[],court:0,quests:{},seen:[]});
export function normalizeCollection(raw){
 if(raw===undefined)return emptyCollection();
 if(!raw||!Number.isInteger(raw.court)||raw.court<0||raw.court>2||!raw.quests||typeof raw.quests!=='object'||Array.isArray(raw.quests))throw Error('Invalid collection');
 for(const key of ['claimed','placed'])if(!Array.isArray(raw[key])||raw[key].length>24||new Set(raw[key]).size!==raw[key].length||raw[key].some(id=>!COLLECTIBLES.some(c=>c.id===id)))throw Error('Invalid collection items');
 if(raw.placed.some(id=>!raw.claimed.includes(id)))throw Error('Unowned decoration');
 for(const [id,r]of Object.entries(raw.quests))if(!/^([1-9]|1\d|2[0-4])$/.test(id)||!r||!Number.isFinite(r.score)||r.score<0||!Number.isFinite(r.elapsed)||r.elapsed<0)throw Error('Invalid quest record');
 if(!Array.isArray(raw.seen)||new Set(raw.seen).size!==raw.seen.length||raw.seen.some(x=>!['lock','bloom','mixed'].includes(x)))throw Error('Invalid quest guide');
 return structuredClone(raw);
}
export function collectibleValue(save,item){return Object.keys(item.metric==='main'?save.completed:item.metric==='daily'?save.journey.daily:save.collection.quests).length;}
export function collectibleProgress(save,item){
 const records={main:save.completed,daily:save.journey.daily,quest:save.collection.quests,lantern:save.lantern?.completed||{}};
 const routes=[{metric:item.metric,target:item.target},...(item.alternatives||[])].map(r=>({...r,value:Math.min(r.target,Object.keys(records[r.metric]).length)}));
 return {routes,ready:routes.some(r=>r.value>=r.target),owned:save.collection.claimed.includes(item.id)};
}
export function nextCollectible(save,metric){
 return COLLECTIBLES.filter(item=>!save.collection.claimed.includes(item.id)).map(item=>({item,...collectibleProgress(save,item)}))
  .filter(v=>v.routes.some(r=>r.metric===metric)).map(v=>({...v,route:v.routes.find(r=>r.metric===metric)}))
  .sort((a,b)=>(b.ready-a.ready)||(a.route.target-a.route.value)-(b.route.target-b.route.value)||a.route.target-b.route.target)[0]||null;
}
export function nextDeck(save){return DECKS.find(d=>d.need>save.collection.claimed.length)||null;}
export const collectionMetricName=metric=>({main:'完成关卡',daily:'挑战天数',quest:'游历通关',lantern:'灯阵通关'}[metric]);
export function claimCollectible(save,id){const item=COLLECTIBLES.find(c=>c.id===id);if(!item||save.collection.claimed.includes(id)||!collectibleProgress(save,item).ready)return false;save.collection.claimed.push(id);return true;}
export function placeCollectible(save,id){if(!save.collection.claimed.includes(id))return false;const list=save.collection.placed,index=list.indexOf(id);if(index<0)list.push(id);else list.splice(index,1);return true;}
export function deckOwned(save,id){const d=DECKS.find(d=>d.id===id);return !!d&&save.collection.claimed.length>=d.need;}
export function equipDeck(save,id){if(!deckOwned(save,id))return false;save.settings.deck=id;if(id==='opera')save.settings.operaStage=true;return true;}
export function collectionReady(save){return COLLECTIBLES.filter(c=>!save.collection.claimed.includes(c.id)&&collectibleProgress(save,c).ready);}

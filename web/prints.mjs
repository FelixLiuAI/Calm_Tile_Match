import {riverGoal,riverBanked} from './river.mjs';
import { DECKS, deckOwned } from './collection.mjs';
import { FACES } from './level-format.mjs';
import { stageDeck } from './stages.mjs';
import { dayKey, weekKey } from './activities.mjs';

// 牌谱只记录图案，不增加风物数量。限时体验和登高可以先集图，不能借此穿戴未解锁的套装。
export const EDGES=['素边','青玉边','鎏金边','朱漆边'];
const ROTATION=['opera','lanterns','tea','porcelain','animals','seal','botanical'];
const deckFor=id=>DECKS.find(d=>d.id===id);
const deckId=style=>style==='simple'?'classic':style;
export function weeklyDeck(now){
 const index=(Date.parse(weekKey(dayKey(now)))-Date.parse('2026-12-14'))/604800000;
 return deckFor(ROTATION[(index%7+7)%7]);
}
// 对应 main-7 首章，测试逐项对照实际牌局。梨园体验关不作为补图指引。
const FIRST=[2,1,3,1,1,3,6,2,5,9,4,3,7,4,3,2,1,3];
export function printView(save,id){
 const found=save.voyage.prints?.[id]||[],count=found.length;
 const missing=FACES.filter(f=>!found.includes(f));
 const next=missing.length?Math.min(...missing.map(f=>FIRST[FACES.indexOf(f)])):null;
 const tier=Math.floor(count/6);
 return {found,count,missing,next,tier,edge:save.voyage.edges?.[id]||0,owned:deckOwned(save,id)};
}
export function edgeFor(save,style){
 return save.voyage.edges?.[deckId(style)]||0;
}
export function chooseEdge(save,id,edge){
 if(!deckOwned(save,id)||!Number.isInteger(edge)||edge<0||edge>printView(save,id).tier)return false;
 (save.voyage.edges||={})[id]=edge;
 return true;
}
export function validatePrints(v,save){
 for(const key of ['prints','edges']){
  const data=v[key];
  if(data===undefined)continue;
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  for(const [id,val] of Object.entries(data)){
   if(!deckFor(id))return false;
   if(key==='prints'){
    if(!Array.isArray(val)||val.length>18||new Set(val).size!==val.length||!val.every(f=>FACES.includes(f)))return false;
   }else if(!Number.isInteger(val)||val<0||val>3||val*6>(v.prints?.[id]?.length||0)||!deckOwned(save,id))return false;
  }
 }
 return true;
}
// 跟随同一局的 playAudit.done 一起落盘。重玩可补牌局中尚缺的一张，周奖只走原登高的不同关卡账本。
export function recordPrints(save,g,now,weekly){
 if(!g.playAudit||!g.tiles?.length||g.status!=='won'||g.lesson||g.debugCompleted)return;
 const v=save.voyage,prints=v.prints||={},gains=[];
 function add(id,choices,source){
  const known=prints[id]||[];
  const face=choices.find(f=>FACES.includes(f)&&!known.includes(f));
  if(!face)return;
  prints[id]=[...known,face];
  gains.push({id,face,source,count:known.length+1});
 }
 // 双灯达成时优先把本局灯牌收入牌谱，已有图案向后顺延，保持一局一张。
 const choices=g.tiles.filter(t=>t.place==='matched').map(t=>t.face);
 if(riverGoal(g)?.won&&(!riverBanked(save,g)||g.playAudit.riverAt))choices.unshift(...g.riverFaces);
 add(deckId(stageDeck(g,save.settings)),choices,'game');
 if(weekly)add(weeklyDeck(now).id,FACES,'week');
 if(gains.length)g.playAudit.printGains=gains;
}
// 结算只显示本次已入册的记录，兼容没有牌谱字段的旧对局。
export function printReceipts(save,g,tr){
 const gains=g?.playAudit?.printGains;
 if(!Array.isArray(gains)||g.status!=='won')return [];
 return gains.slice(0,2).filter(x=>x&&deckFor(x.id)&&save.voyage.prints?.[x.id]?.includes(x.face)&&Number.isInteger(x.count)&&x.count>0&&x.count<=18).map(x=>{
  const label=x.count%6===0?tr('解锁')+' '+tr(EDGES[x.count/6]):tr(x.source==='week'?'登高赠图':'新入牌谱');
  return {...x,label,detail:tr(deckFor(x.id).name)+' '+x.count+'/18'};
 });
}
export function albumGoal(save,id,tr){
 const {count,tier,next,owned}=printView(save,id);
 const goal=tier<3?tr('再集 {n} 图解锁{name}',{n:6*(tier+1)-count,name:tr(EDGES[tier+1])}):tr('全套集齐');
 const route=!owned?tr('集图不解锁套装，收集风物后可使用。'):next?tr('使用本套通关第 {n} 关可补新图',{n:next}):tr('本套三款牌边均可使用');
 return {goal,route};
}

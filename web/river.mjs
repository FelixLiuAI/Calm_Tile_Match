import {stageKind} from './stages.mjs';

// 不抢教学、机关和挑战星的提示位。只认主线，周活动和永久夜景互不重置。
export const RIVER_STEPS=[1,3,6,10];
export const RIVER_NAMES=['荷灯初放','虹桥流光','画舫归来','满城花火'];
export const riverLevel=n=>Number.isInteger(n)&&n>=2&&n<=10000&&n%5!==0&&!stageKind(n);
export const pairLimit=n=>n<=6?5:4;

export function riverTargets(level){
 if(!riverLevel(level.number))return;
 // 证书以单张为单位，按实际凑成对子的位置选图案，不能假设相邻两步一定配对。
 const held=new Set(),pairs=[];
 for(const i of level.solution){
  const f=level.tiles[i].face;
  if(held.delete(f))pairs.push(f);else held.add(f);
  if(pairs.length>=pairLimit(level.number))break;
 }
 const choices=[...new Set(pairs)];
 if(choices.length>=2)return [choices[0],choices[choices.length-1]];
}
export function riverGoal(g){
 if(!g?.riverFaces||g.lesson||(g.mode&&g.mode!=='main')||!riverLevel(g.level))return null;
 const matched=g.tiles.filter(t=>t.place==='matched');
 const left=Math.max(0,pairLimit(g.level)-matched.length/2);
 const pending=g.riverFaces.filter(f=>!matched.some(t=>t.face===f));
 const won=!!g.riverLit,miss=!won&&(left<pending.length||!left);
 return {left,pending,won,miss,lit:miss?0:2-pending.length};
}
export function riverBanked(save,g){
 const ids=save.voyage.river||[];
 return ids.length>=10||ids.includes(g.level);
}
export function riverHint(goal,tr){
 if(goal.won)return tr('双灯已亮，通关放灯');
 if(goal.miss)return tr('下次再试，继续清牌');
 return tr('剩 {n} 对，配齐两种灯牌',{n:goal.left})+'  '+goal.lit+'/2';
}
export function validRiverGame(g){
 if(g.riverFaces===undefined)return g.riverLit===undefined;
 const faces=g.riverFaces;
 return Array.isArray(faces)&&faces.length===2&&faces[0]!==faces[1]&&riverLevel(g.level)&&
   typeof g.riverLit==='boolean'&&Array.isArray(g.tiles)&&faces.every(f=>typeof f==='string'&&
    g.tiles.some(t=>t?.face===f&&(!g.riverLit||t.place==='matched')));
}
export function validRiver(v){
 const ids=v?.river===undefined?[]:v.river;
 return Array.isArray(ids)&&ids.length<=10&&new Set(ids).size===ids.length&&ids.every(riverLevel)&&
   (v?.night===undefined||typeof v.night==='boolean'&&(!v.night||ids.length>0&&v.scene===-1));
}
export function lightRiver(v,g){
 if(!g.playAudit||!riverGoal(g)?.won||g.status!=='won')return;
 const ids=v.river||=[];
 if(ids.length>=10||ids.includes(g.level))return;
 ids.push(g.level);
 g.playAudit.riverAt=ids.length;
}
export function riverView(save,tr){
 const ids=save.voyage.river||[],count=ids.length;
 const next=RIVER_STEPS.findIndex(n=>n>count);
 const step=next<0?4:next;
 const title=tr(RIVER_NAMES[Math.max(0,step-1)]);
 const hint=step===4?tr('夜景已集齐'):tr('再放 {n} 盏 · {name}',{n:RIVER_STEPS[step]-count,name:tr(RIVER_NAMES[step])});
 let level=2;
 while(!riverLevel(level)||ids.includes(level))level++;
 return {count,title,hint,step,level};
}
export function wearRiver(save,on){
 if(on&&!save.voyage.river?.length)return false;
 if(on)save.voyage.scene=-1;
 save.voyage.night=on;
 return true;
}
export function riverReceipt(g,tr){
 const n=g.playAudit?.riverAt;
 if(!n)return '';
 const i=RIVER_STEPS.indexOf(n);
 return i>=0?tr('解锁')+' · '+tr(RIVER_NAMES[i]):tr('河灯')+' +1';
}

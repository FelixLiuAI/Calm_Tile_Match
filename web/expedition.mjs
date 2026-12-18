import { collectEarned } from './collection.mjs';
import { GARDEN_RULES } from './mechanics.mjs';
import { gameFromLevel, verifySolution, copy } from './core.mjs';
import { FACES } from './level-format.mjs';
export const QUEST_COUNT=24;
export const QUEST_TITLES=['初识金钥','双门迎客','曲径开门','竹影寻钥','连环小径','桥畔两门','回廊寻宝','竹庭开宴','初见花苞','花间露珠','双枝含苞','莲池初绽','绕池寻芳','层层花开','花径回环','荷塘盛景','钥启花开','梅院双径','花影重门','月下寻芳','庭前连环','繁花曲廊','四时同游','游历圆满'];
// 24 个独立配置：三条双列小径，按阅读顺序引入单机关、多机关和组合。
// 每对牌的布局与依赖经过真实 pick 重放验证；不把主线随机局当作机关教学。
function design(n){
 const pairs=n===1||n===9?6:8+(n-1)%4*2,tiles=[];
 for(let p=0;p<pairs;p++){const lane=p%3,row=Math.floor(p/3);for(let side=0;side<2;side++)tiles.push({id:tiles.length,x:lane*(n%4===2?4:5)+side*2,y:row*3,z:0,face:FACES[(p+n*3)%FACES.length]});}
 const kind=n<=8?'lock':n<=16?'bloom':'mixed';
 const targets=n===1||n===9?[3]:Array.from({length:pairs-3},(_,i)=>i+3).filter(p=>n%4===1?p%3===0:n%4===2?p%3!==2:true);
 for(const [index,p]of targets.entries()){
  const source=p-3,type=kind==='mixed'?(index%2?'bloom':'lock'):kind;
  if(type==='lock'){tiles[source*2].key=true;tiles[source*2+1].key=true;}
  for(const side of [0,1])tiles[p*2+side].gate={kind:type,sources:[source*2,source*2+1],need:2};
 }
 // 后段额外覆盖形成上下层选择；只覆盖没有依赖的末对，先拆上层再走小径。
 let solution=tiles.map(t=>t.id);
 if(n>=12){const p=pairs-1;if(!tiles[p*2].gate){for(const side of [0,1])Object.assign(tiles[p*2+side],{x:tiles[4+side].x,y:tiles[4+side].y,z:1});solution=[p*2,p*2+1,...solution.filter(id=>id<p*2)];}}
 // 后段让非钥匙的自由牌共享牌面，保留可选路线，不改变钥匙唯一性。
 if(n>=17){const freePairs=Array.from({length:pairs},(_,i)=>i).filter(p=>!tiles[p*2].key&&!tiles[p*2].gate);if(freePairs.length>=2){const a=freePairs[0],b=freePairs[1];tiles[b*2].face=tiles[b*2+1].face=tiles[a*2].face;}}

 return {schemaVersion:1,rulesVersion:GARDEN_RULES,number:n,id:`main-${String(n).padStart(5,'0')}`,revision:1,seed:0x51a000+n,template:'garden-path-'+((n-1)%4),pace:n%4===0?'challenge':'normal',reward:{hint:1,undo:1,shuffle:0},tiles,solution};
}
export const QUEST_LEVELS=Array.from({length:QUEST_COUNT},(_,i)=>design(i+1));
export function questKind(n){return n<=8?'lock':n<=16?'bloom':'mixed';}
export function questUnlocked(save,n){return Number.isInteger(n)&&n>=1&&n<=QUEST_COUNT&&Object.keys(save.completed).length>=3&&(n===1||!!save.collection.quests[n-1]);}
export function questGame(n){const level=QUEST_LEVELS[n-1];if(!level||!verifySolution(level))throw Error('Invalid garden quest');const g=gameFromLevel(level);g.mode='quest';g.questId=n;return g;}
export function settleQuest(save,g){
 if(g?.mode!=='quest'||g.status!=='won'||g.debugCompleted)return {firstClear:false,reward:{hint:0,undo:0,shuffle:0}};
 const old=save.collection.quests[g.questId],reward=old?{hint:0,undo:0,shuffle:0}:{hint:1,undo:1,shuffle:0};
 save.collection.quests[g.questId]={score:Math.max(old?.score||0,g.score),elapsed:Math.min(old?.elapsed??Infinity,g.elapsed)};
 for(const k of ['hint','undo','shuffle'])save.inventory[k]=Math.min(100000,save.inventory[k]+reward[k]);
 return {firstClear:!old,reward:copy(reward),...collectEarned(save)};
}
export function questGuide(n){return questKind(n)==='lock'?'先配对带金钥标记的两张牌，打开同一路径上的锁。':questKind(n)==='bloom'?'先配对花苞上一排的两张牌，收集两滴花露，让花苞开放。':'金钥开锁，邻近配对催花。观察同一路径上的先后顺序。';}

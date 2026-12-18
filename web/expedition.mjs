import { TRAILS } from './trail-layouts.mjs';
import { collectEarned } from './collection.mjs';
import { GARDEN_RULES } from './mechanics.mjs';
import { gameFromLevel, verifySolution, copy } from './core.mjs';
import { FACES } from './level-format.mjs';
export const QUEST_COUNT=24;
export const QUEST_TITLES=['初识金钥','双门迎客','曲径开门','竹影寻钥','连环小径','桥畔两门','回廊寻宝','竹庭开宴','初见花苞','花间露珠','双枝含苞','莲池初绽','绕池寻芳','层层花开','花径回环','荷塘盛景','钥启花开','梅院双径','花影重门','月下寻芳','庭前连环','繁花曲廊','四时同游','游历圆满'];
// 配置中只记录牌位，面值按关卡轮换。每组有且仅有一对，金钥不会被其他同面牌消耗。
export const QUEST_REVISION=2;
function design(layout,index){
 const n=index+1,{rows,caps,pairs,locks,buds,solution}=layout,tiles=[];
 const width=Math.max(...rows);
 const add=(x,y,z)=>tiles.push({id:tiles.length,x,y,z});
 [...rows].forEach((size,row)=>{
  for(let i=0;i<Number(size);i++)add(width-Number(size)+2*i,2*row,0);
 });
 for(const [x,y] of caps)add(x,y,1);
 pairs.forEach(([a,b],i)=>{
  tiles[a].face=tiles[b].face=FACES[(n*5+i*7)%FACES.length];
 });
 for(const [kind,list] of [['lock',locks],['bloom',buds]]){
  for(const [target,a,b] of list){
   if(kind==='lock')tiles[a].key=tiles[b].key=true;
   tiles[target].gate={kind,sources:[a,b],need:2};
  }
 }
 return {schemaVersion:1,rulesVersion:GARDEN_RULES,number:n,id:'main-'+String(n).padStart(5,'0'),
  revision:QUEST_REVISION,seed:0x51b000+n,template:'trail-'+n,pace:layout.depth===3?'challenge':layout.depth===1?'rest':'normal',
  reward:{hint:1,undo:1,shuffle:0},tiles,solution:[...solution]};
}
export const QUEST_LEVELS=TRAILS.map(design);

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

export function legacyQuest(save,n){
 const g=save.questGame;
 return g?.questId===n&&g.status!=='won'&&g.levelRevision<QUEST_REVISION;
}
export function questGuide(n,legacy=false){
 if(legacy)return '这是旧版未完牌局。可继续原局，或换新版重新挑战。';
 if(n===1)return '先找两张带钥匙的同款牌。配对后，同号的锁会打开。';
 if(n===9)return '先消除两张露珠牌，给同号花苞浇水。';
 if(n===13)return '上层四张牌压住了花径。露珠牌要各自找同款，先拆上层再接花露。';
 if(n<=8)return '先从两侧拆牌，为钥匙腾出通路。配对同号钥匙开锁，暂存单牌时留出空位。';
 if(n<=16)return '同号露珠可能在不同牌面上。分别找同款消除，集齐两滴，花苞就会开放。';
 return '同号钥匙开锁，露珠催花。点锁或花苞查看关联牌，给托盘留一个空位。';
}

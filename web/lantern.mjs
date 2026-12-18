import { collectEarned } from './collection.mjs';
import { LANTERN_LEVELS, rotateMask, lanternReach } from './lantern-levels.mjs';
import { recordFestivalLantern } from './festivals.mjs';
export const emptyLantern = () => ({current:1,games:{},completed:{}});
const integer=(n,max=1000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function lanternUnlocked(save,id){return Number.isInteger(id)&&id>=1&&id<=LANTERN_LEVELS.length&&(id===1||!!save.lantern.completed[id-1]);}
export function lanternView(save,id=save.lantern.current){
  const level=LANTERN_LEVELS[id-1];if(!level)return null;
  const g=save.lantern.games[id],turns=g?.turns||level.turns;
  const masks=level.solution.map((m,i)=>rotateMask(m,turns[i])),lit=lanternReach(level,masks);
  return {level,masks,lit,won:level.goals.every(i=>lit.has(i)),moves:g?.moves||0,hints:g?.hints||0,undo:!!g?.history.length};
}
function fresh(id){return{turns:[...LANTERN_LEVELS[id-1].turns],moves:0,hints:0,history:[]};}
export function startLantern(save,id=save.lantern.current){if(!lanternUnlocked(save,id))return false;save.lantern.current=id;save.lantern.games[id]||=fresh(id);return true;}
export function restartLantern(save){const id=save.lantern.current;if(!lanternUnlocked(save,id))return false;save.lantern.games[id]=fresh(id);return true;}
export function turnLantern(save,index,now=Date.now()){
  const id=save.lantern.current;if(!lanternUnlocked(save,id))return false;
  startLantern(save,id);const v=lanternView(save),g=save.lantern.games[id];
  if(!Number.isInteger(index)||index<=0||index>=v.masks.length||!v.masks[index]||v.won||g.moves>=1000000)return false;
  g.history.push(index);if(g.history.length>64)g.history.shift();g.turns[index]=(g.turns[index]+1)%4;g.moves++;
  if(lanternView(save).won){
    const old=save.lantern.completed[id];save.lantern.completed[id]={moves:Math.min(old?.moves??Infinity,g.moves),clears:Math.min(1000000,(old?.clears||0)+1)};
    // 独立玩法不消耗麻将道具；每期按不同关卡计数，重玩可以参加新一期。
    recordFestivalLantern(save,id,now);
    collectEarned(save);
  }
  return true;
}
export function undoLantern(save){const g=save.lantern.games[save.lantern.current];if(!g?.history.length||lanternView(save).won)return false;const i=g.history.pop();g.turns[i]=(g.turns[i]+3)%4;return true;}
export function hintLantern(save){
  startLantern(save);const v=lanternView(save);if(v.won)return null;
  // 展示一个参考方向，不直接完成关卡；允许玩家用不同于参考解的路线通关。
  const index=v.masks.findIndex((mask,i)=>i>0&&mask!==v.level.solution[i]);
  if(index<0)return null;const g=save.lantern.games[save.lantern.current];g.hints=Math.min(1000000,g.hints+1);
  let rotations=1;while(rotateMask(v.masks[index],rotations)!==v.level.solution[index])rotations++;
  return{index,mask:v.level.solution[index],rotations};
}
export function normalizeLantern(raw){
  if(raw===undefined)return emptyLantern();
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  if(!object(raw)||!integer(raw.current,20)||raw.current<1||!object(raw.games)||!object(raw.completed))throw Error('Invalid lantern save');
  for(const [id,r]of Object.entries(raw.completed))if(!/^(?:[1-9]|1\d|20)$/.test(id)||!object(r)||!integer(r.moves)||r.moves<1||!integer(r.clears)||r.clears<1||(+id>1&&!raw.completed[+id-1]))throw Error('Invalid lantern completion');
  const save={lantern:raw};if(!lanternUnlocked(save,raw.current))throw Error('Locked lantern progress');
  for(const [id,g]of Object.entries(raw.games)){
    const level=LANTERN_LEVELS[+id-1];
    if(!/^(?:[1-9]|1\d|20)$/.test(id)||!lanternUnlocked(save,+id)||!object(g)||!Array.isArray(g.turns)||g.turns.length!==level.solution.length||!g.turns.every((n,i)=>integer(n,3)&&(i!==0&&level.solution[i]||n===0))||!integer(g.moves)||!integer(g.hints)||!Array.isArray(g.history)||g.history.length>Math.min(64,g.moves)||!g.history.every(i=>Number.isInteger(i)&&i>0&&i<level.solution.length&&level.solution[i]))throw Error('Invalid lantern board');
    if(lanternView(save,+id).won&&!raw.completed[id])throw Error('Missing lantern completion');
  }
  return structuredClone(raw);
}

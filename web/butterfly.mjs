// 蝶舞连消独立于四格主线。牌阵每一行的数字表示宽度，0 留空，后面的数组逐层叠放。
// 每关首次通关收录一只彩蝶，重玩只更新最佳成绩。配对不计时，连消看连续成功的选择。
import {random,isFree,blockingTiles} from './core.mjs';
import {FACES} from './level-format.mjs';

export const FLIGHTS=[
  ['春信','Spring', [4,6,6,6,4],[2,2]],
  ['双溪','Brook', [6,4,6,4,6],[4,2,4]],
  ['花间','Bloom', [4,6,4,6,4],[2,4,2]],
  ['归燕','Swallow', [2,6,6,6,6,2],[4,6,4],[2]],
  ['云关','Cloud Pass', [4,6,6,6,6,4],[6,6,6],[4,4]],
  ['听雨','Rain', [4,6,4,4,6,4],[2,4,2]],
  ['飞瀑','Falls', [6,6,4,6,4,6,6],[4,2,4]],
  ['清荷','Lotus', [4,6,6,4,6,6,4],[6,4,4,6],[2,2]],
  ['流萤','Fireflies', [6,6,6,6,6,6],[4,6,4,6,4],[4,4]],
  ['月宫','Moon Palace', [4,6,6,6,6,6,4],[6,6,4,4,6,6],[4,4,4]]
];
export const WINGS=['#ffac59','#64d5f2','#f58aa7','#a5da74','#d4a2fb','#88aaff','#ff876d','#67e3bf','#eee782','#ffc64e'];
export const BUTTERFLY_KEY='calm-tile-match.butterfly.v1';
const flowers=face=>face==='flower1'||face==='flower2';
const family=f=>flowers(f)?'flower':f;
const playable=t=>t.place==='board';
export function choices(tiles){
  const free=tiles.filter(t=>isFree(tiles,t)),pairs=[];
  for(const [i,a] of free.entries())for(const b of free.slice(i+1))
    if(family(a.face)===family(b.face))pairs.push([a.id,b.id]);
  return {free,pairs};
}
function shuffle(items,rng){
  for(let i=items.length-1;i>0;i--){
    const k=Math.floor(rng()*(i+1));[items[i],items[k]]=[items[k],items[i]];
  }
  return items;
}
function shape(layers){
  const tiles=[];
  layers.forEach((rows,z)=>rows.forEach((width,r)=>{
    for(let i=0;i<width;i++)tiles.push({id:tiles.length,x:2*i+1-width,y:2*r+1-rows.length,z,place:'board'});
  }));
  return tiles;
}
// 先排可拆顺序，再发牌。优先跨排、相隔较远的对子，避免开场两张同牌贴在一起。
// 任意余局可能只剩一张孤立顶牌，不能直接按原几何重排。此时收拢余牌，仍保留每一张图案。
function pathFor(tiles,rng,limit=Infinity){
  const work=tiles.map(t=>({...t})),path=[];
  const opening=new Set(work.filter(t=>isFree(work,t)).map(t=>t.id));
  let direct=0;
  while(work.some(playable)){
    const free=work.filter(t=>isFree(work,t));
    if(free.length<2)return null;
    const fresh=free.filter(t=>!opening.has(t.id));
    const picks=direct>=limit&&fresh.length?fresh:free;
    const a=picks[Math.floor(rng()*picks.length)];
    let best=-Infinity,b;
    for(const t of free)if(a!==t){
      // 尽量让第一轮拆牌持续露出下一轮，让高层优先有出口。
      const cost=rng()*8+(a.y!==t.y?2:0)+(Math.abs(a.x-t.x)+Math.abs(a.y-t.y)>=5?2:0)+t.z;
      if(cost>best){best=cost;b=t;}
    }
    if(opening.has(a.id)&&opening.has(b.id))direct++;
    path.push([a.id,b.id]);a.place=b.place='matched';
  }
  return path;
}
function deal(tiles,bag,rng,limit){
  let path;
  for(let n=0;n<18&&!path;n++)path=pathFor(tiles,rng,limit);
  if(!path){
    const widths=[];
    for(let left=bag.length*2;left>0;left-=6)widths.push(Math.min(6,left));
    const flat=shape([widths]);
    tiles.filter(playable).forEach((t,i)=>Object.assign(t,flat[i],{id:t.id}));
    path=pathFor(tiles,rng);
  }
  path.forEach(([a,b],i)=>{[tiles[a].face,tiles[b].face]=bag[i];});
  return path;
}
export function butterflyBoard(level,attempt=0,layout=null){
  if(!Number.isInteger(level)||!FLIGHTS[level-1])throw Error('Unknown butterfly stage');
  // 终关首发保留两个开局落点，避免高层一开始就能整排扫空。
  const rng=random(84731+level*3491+(attempt+(level===10?1:0))*443);
  const base=layout||shape(FLIGHTS[level-1].slice(2));
  const palette=shuffle(['red','green','char1','dot1','dot3','dot5','bam3','bam6','char3','dot4','dot2','bam8','char2','dot6','bam2','white'],rng)
    .slice(0,Math.min(16,level>=4?12+level:8+level));
  let best,penalty=Infinity;
  for(let j=0;j<14;j++){
    const tiles=base.map(t=>({...t}));
    const bag=shuffle(Array.from({length:tiles.length/2},(_,i)=>[palette[i%palette.length],palette[i%palette.length]]),rng);
    if(level>=3){
      bag[level===3?0:1]=['flower1','flower2'];
      if(level>=5)bag[Math.floor(bag.length*.6)]=['flower2','flower1'];
    }
    const path=deal(tiles,bag,rng,level%5===0?1:3);
    const {pairs,free}=choices(tiles);
    const adjacent=tiles.filter(t=>tiles.some(b=>b.z===t.z&&family(b.face)===family(t.face)&&Math.abs(t.x-b.x)+Math.abs(t.y-b.y)===2)).length;
    const cost=adjacent+Math.abs(pairs.length-(level<=2?5:level%5===0?2:4))*3+
      (level===3&&free.filter(t=>flowers(t.face)).length!==2?20:0);
    if(cost<penalty){best={tiles,path};penalty=cost;}
    if(!cost)break;
  }
  return best;
}
export function newFlight(level,attempt=0){
  return {level,attempt,tiles:butterflyBoard(level,attempt).tiles,selected:null,points:0,combo:0,peak:0,
    charge:0,bursts:0,openings:0,used:0,shuffles:0,history:[]};
}
export function remaining(g){return g.tiles.filter(playable).length/2;}
function snapshot(g){
  const {history,selected,...data}=g;
  return {...data,tiles:g.tiles.map(t=>({...t}))};
}
function remember(g){
  g.history.push(snapshot(g));
  if(g.history.length>32)g.history.shift();
}
function mix(g){
  const rng=random(g.level*113111+g.attempt*53+(++g.shuffles)*1949);
  const byType=new Map(),bag=[];
  for(const t of g.tiles.filter(playable)){
    const k=family(t.face);
    if(byType.has(k)){bag.push([byType.get(k),t.face]);byType.delete(k);}
    else byType.set(k,t.face);
  }
  const live=g.tiles.filter(playable),original=live.map(t=>t.face);
  for(let n=0;n<6;n++){
    deal(g.tiles,shuffle(bag,rng),rng);
    if(live.some((t,i)=>t.face!==original[i]))break;
  }
  g.selected=null;
}
// 破局援助只在确实无对时触发，绝不把一局判输。自动重排和蝶消与之前的一手同时撤销。
export function rescueFlight(g){
  if(!remaining(g)||choices(g.tiles).pairs.length)return false;
  mix(g);return true;
}
export function flightTool(g,kind){
  if(!remaining(g))return null;
  if(kind==='undo'){
    if(!g.history.length)return null;
    const used=g.used;Object.assign(g,g.history.pop(),{selected:null,used:used+1});
  }else if(kind==='shuffle'){
    remember(g);mix(g);g.used++;g.combo=0;
  }else if(kind==='hint'){
    const pair=bestPair(g);
    if(!pair)return null;
    g.selected=null;g.used++;return pair;
  }else return null;
  return [];
}
// 彩蝶优先消除能打开更多牌位的一对，平分时优先打开高层。
export function bestPair(g){
  let best=null,value=-Infinity;
  const {free,pairs}=choices(g.tiles);
  for(const pair of pairs){
    const [a,b]=pair.map(i=>g.tiles[i]);
    a.place=b.place='matched';
    const opened=g.tiles.filter(t=>isFree(g.tiles,t)).length-free.length+2;
    const score=opened*10+a.z+b.z;
    a.place=b.place='board';
    if(score>value){best=pair;value=score;}
  }
  return best;
}
export function selectFlight(g,id){
  const t=g.tiles[id];
  if(!Number.isInteger(id)||!t||!playable(t))return null;
  if(!isFree(g.tiles,t))return {kind:'blocked',ids:blockingTiles(g.tiles,t)};
  const a=g.tiles[g.selected];
  if(a===t){g.selected=null;return {kind:'cancel'};}
  if(!a||family(t.face)!==family(a.face)){
    g.selected=id;
    if(a)g.combo=0;
    return {kind:a?'switch':'select'};
  }
  remember(g);
  g.selected=null;g.combo++;g.peak=Math.max(g.peak,g.combo);
  // 第四关起鼓励先拆压住多张牌的对子。只计手选产生的新亮牌，不把蝶消、重排计入。
  const before=g.level>=4?new Set(choices(g.tiles).free):null;
  a.place=t.place='matched';
  const opened=before?choices(g.tiles).free.filter(tile=>!before.has(tile)).map(tile=>tile.id):[];
  const opening=opened.length>=2;
  if(opening)g.openings++;
  const points=100+Math.min(5,g.combo-1)*20+(opening?40:0);
  g.points+=points;
  if(g.assist!==false)g.charge++;
  const pairs=[[a.id,t.id]];
  let bonusTiles;
  let rescued=false;
  if(g.charge===3){
    rescued=rescueFlight(g);
    g.charge=0;
    const bonus=bestPair(g);
    if(bonus){
      if(rescued)bonusTiles=bonus.map(i=>({...g.tiles[i]}));
      for(const i of bonus)g.tiles[i].place='matched';
      pairs.push(bonus);g.points+=200;g.bursts++;
    }
  }
  return {kind:'match',pairs,bonusTiles,points,opened,rescued:rescueFlight(g)||rescued,won:remaining(g)===0};
}
export function flightBook(){
  return {best:Array(FLIGHTS.length).fill(0),gold:Array(FLIGHTS.length).fill(false),game:null};
}
// 独立本机进度，主线分数、道具、周榜和奖品均不互通。保存残局时保留撤销栈。
export function perfectFlight(g){
  return !remaining(g)&&!g.used&&g.combo+g.bursts===g.tiles.length/2;
}
export function saveFlight(book,g){
  if(remaining(g)===0){
    book.best[g.level-1]=Math.max(book.best[g.level-1],g.points);
    // 金蝶要求全局不断连且不用道具。系统救场无须玩家承担代价，不能抹掉过去的金蝶。
    if(perfectFlight(g))book.gold[g.level-1]=true;
    book.game=null;
  }else book.game=g;
}
export function readFlight(storage){
  const book=flightBook();
  try{
    const raw=JSON.parse(storage.getItem(BUTTERFLY_KEY)||'null');
    if(!raw)return book;
    if(!Array.isArray(raw.best)||raw.best.length!==FLIGHTS.length)throw Error();
    for(const [i,v] of raw.best.entries()){
      if(!Number.isSafeInteger(v)||v<0||v>99999||(v&&i&&!book.best[i-1]))throw Error();
      book.best[i]=v;
      book.gold[i]=v>0&&raw.gold?.[i]===true;
    }
    const g=raw.game;
    if(!g)return book;
    if(!Number.isInteger(g.level)||!FLIGHTS[g.level-1]||g.level>1&&!book.best[g.level-2]||
       !Array.isArray(g.history)||g.history.length>32)throw Error();
    const size=shape(FLIGHTS[g.level-1].slice(2)).length;
    for(const state of [g,...g.history]){
      state.openings??=0;
      if(state.level!==g.level||!['openings','attempt','points','combo','peak','charge','bursts','used','shuffles'].every(k=>Number.isSafeInteger(state[k])&&state[k]>=0)||
        state.charge>2||!Array.isArray(state.tiles)||state.tiles.length!==size)throw Error();
      const counts=new Map();
      for(const [i,t] of state.tiles.entries()){
        if(![t.x,t.y,t.z].every(v=>Number.isInteger(v)&&Math.abs(v)<=12)||!FACES.includes(t.face)||t.id!==i||!['board','matched'].includes(t.place))throw Error();
        if(playable(t))counts.set(family(t.face),1+(counts.get(family(t.face))||0));
      }
      if([...counts.values()].some(v=>v%2)||!choices(state.tiles).pairs.length)throw Error();
    }
    g.selected=null;book.game=g;
  }catch{book.damaged=true;}
  return book;
}

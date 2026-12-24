// 三条进度各自保存。旧客户端的原始存档只读，绝不把新版进度回写到旧键。
import {gameFromLevel,validGame,random} from './core.mjs';
import {butterflyBoard,choices,remaining} from './butterfly.mjs';
import {FACES} from './level-format.mjs';
import {DECKS} from './decks.mjs';
import {normalizeLantern} from './lantern-board.mjs';

export const JADE_KEY='calm-tile-match.jade.v1';
export const TOTAL=1000;
export const NIGHT_DAYS=3;
export function calendarDay(now){return new Date(now+8*3600000).toISOString().slice(0,10);}
// main-7 筛选条件为交叉开路、30 至 54 张。冻结题号，更新目录不能改变当天轮换。
const DAILY=[5,9,10,13,15,17,20,22,23,25,27,29,30,33,35,37,43,53,55,57,63,70,73,75,77,83,93,95,97,105,110,113,115,117,125,130,133,135,137,143,145,150,153,155,157,160,163,165,170,173,175,177,185,190,193,197,205,210,213,217,220,223,225,230,233,237,240,245,250,253,255,257,263,265,270,273,277,283,285,290,293,295,297,300,303,305,310,313,315,317,320,323,325,330,333,337,340,343,345,350,353,357,360,365,370,373,377,385,390,393,397,400,403,405,410,413,415,417,420,425,430,433,437,440,443,445,450,453,455,457,465,470,473,475,477,483,485,490,493,495,497,500,503,505,510,513,517,523,525,530,533,535,537,543,545,550,553,557,560,563,565,570,573,577,580,583,585,590,593,595,597,603,605,610,613,615,617,620,623,625,630,633,637,640,643,645,650,653,657,660,663,665,670,673,675,677,685,690,693,697,703,705,710,713,717,720,723,725,730,733,735,737,740,743,745,750,753,757,760,763,765,770,773,777,785,790,793,797,803,805,810,813,815,817,820,825,830,833,837,843,845,850,853,857,863,865,870,873,875,877,880,883,885,890,893,897,905,910,913,917,920,923,925,930,933,935,937,940,945,950,953,955,957,960,963,965,970,973,975,977,983,985,990,993,997];
export const DAILY_COUNT=DAILY.length;
export function dailyNumber(day){
  // 每天锁定同一关号、同一初始发牌和道具数。轮换避开旧版前六个教学关。
  const serial=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
  return DAILY[((serial*137)%DAILY.length+DAILY.length)%DAILY.length];
}
export function dailyBoard(catalog,day){
  const g=gameFromLevel(catalog.get(dailyNumber(day)));
  // 四格只保留暂存策略，不沿用原关号触发的节庆、灯牌或特殊目标。
  for(const key of ['stageFaces','riverFaces','riverLit'])delete g[key];
  g.tools={hint:3,undo:3,shuffle:1};g.day=day;
  return g;
}
// 轻松局和高峰局的基础行宽都为偶数。每片上层都由下层完整支撑，避免孤立顶牌。
function terraces(n,step){
  const rng=random(n*2417),hard=step%5===0,short=step===1||step===6;
  const rows=hard?7:short?5:6,tiles=[];
  for(let r=0;r<rows;r++){
    const edge=r===0||r===rows-1;
    const width=hard&&!edge?6:rng()<.55?6:4;
    const upper=edge?(rng()<.45?2:0):Math.min(width,hard?4+(rng()<.44?2:0):rng()<.45?2:4);
    const crown=hard&&r>=2&&r<=4?(rng()<.5?2:4):0;
    let start=0,parent=width;
    for(const [z,w] of [width,upper,crown].entries()){
      if(z)start+=2*Math.floor(rng()*((parent-w)/2+1));
      for(let i=0;i<w;i++)tiles.push({id:tiles.length,x:start+2*i+1-width,y:2*r+1-rows,z,place:'board'});
      parent=w;
    }
  }
  return tiles;
}
export function campaignDeal(catalog,n,attempt=0){
  if(!Number.isInteger(n)||n<1||n>TOTAL)throw Error('Unknown stage');
  const step=(n-1)%10+1;
  // 旧关卡只拿几何位置，不使用依赖暂存的配对顺序。短局、挑战关单独控制牌量。
  let layout=null,pattern=step;
  if(n>10){
    const source=catalog.get(n);
    pattern=[6,4,7,8,5,6,7,8,9,10][step-1];
    const min=step%5===0?52:step===1||step===6?30:36;
    if(n%3&&source.tiles.some(t=>t.z)&&source.tiles.length>=min&&source.tiles.length<=(step===1||step===6?44:68))
      layout=source.tiles.map(({id,x,y,z})=>({id,x,y,z,place:'board'}));
    else layout=terraces(n,step);
  }
  const seed=(n<=10?0:n*10000)+attempt;
  let board=butterflyBoard(pattern,seed,layout);
  for(let i=1;i<=3&&choices(board.tiles).pairs.length<2;i++)board=butterflyBoard(pattern,seed+i*971,layout);
  return board;
}
export function mainBoard(catalog,n,attempt=0){
  // 每章第 3、8 关才有蝶助。普通关全部由玩家主动配对。
  return {level:n,attempt,tiles:campaignDeal(catalog,n,attempt).tiles,assist:[3,8].includes(n%10),
    selected:null,points:0,combo:0,peak:0,charge:0,bursts:0,openings:0,used:0,shuffles:0,history:[]};
}
export function stageOf(s){return s.main?.level||Math.min(TOTAL,s.best.length+1);}
export function owns(s,d){return Math.max(s.inherited,s.best.length)>=d.need;}
export function nextStyle(s){return DECKS.find(d=>!owns(s,d));}
export function days(s){return Object.keys(s.scores).length;}
export function finishMain(s,g){
  if(remaining(g)||g.level>s.best.length+1||s.main!==g)return null;
  const before=nextStyle(s),i=g.level-1;
  s.best[i]=Math.max(s.best[i]||0,g.points);
  s.main=null;
  return before&&owns(s,before)?before:null;
}
export function finishDay(s,g){
  if(g.status!=='won'||s.daily!==g)return false;
  const before=days(s);
  s.scores[g.day]=Math.max(g.score,s.scores[g.day]||0);
  s.daily=null;
  return before<NIGHT_DAYS&&days(s)>=NIGHT_DAYS;
}
function legacy(storage,key){
  for(const suffix of ['','.backup']){
    try{
      const data=JSON.parse(storage.getItem(key+suffix)||'null');
      if(data?.settings&&data?.collection&&Array.isArray(data.collection.claimed))return data;
    }catch{}
  }
  return {};
}
function fresh(storage,oldKey){
  const old=legacy(storage,oldKey),cfg=old.settings||{};
  let lantern;
  try{lantern=normalizeLantern(old.lantern);}catch{lantern=normalizeLantern();}
  const s={version:1,lantern,best:[],main:null,daily:null,scores:{},night:false,
    language:cfg.language==='en'?'en':'zh',motion:cfg.motion!==false,large:!!cfg.large,
    inherited:Math.min(80,old.collection?.claimed.length||0),deck:'classic'};
  if(DECKS.some(d=>d.id===cfg.deck&&owns(s,d)))s.deck=cfg.deck;
  return s;
}
function validMain(g){
  const uint=v=>Number.isSafeInteger(v)&&v>=0;
  if(!Array.isArray(g.history)||g.history.length>32||!Array.isArray(g.tiles)||g.tiles.length>88)return false;
  for(const state of [g,...g.history]){
    if(state.level!==g.level||!['attempt','points','combo','peak','charge','bursts','openings','used','shuffles'].every(k=>uint(state[k]))||
      state.charge>2||state.tiles.length!==g.tiles.length)return false;
    const counts=new Map();
    for(const [i,t] of state.tiles.entries()){
      if(i!==t.id||![t.x,t.y,t.z].every(v=>Number.isInteger(v)&&Math.abs(v)<=16)||!FACES.includes(t.face)||!['board','matched'].includes(t.place))return false;
      if(t.place==='board'){
        const face=t.face.startsWith('flower')?'flower':t.face;
        counts.set(face,(counts.get(face)||0)+1);
      }
    }
    if([...counts.values()].some(v=>v%2)||!choices(state.tiles).pairs.length)return false;
  }
  return true;
}
function parse(raw){
  const s=JSON.parse(raw),validDay=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d));
  if(!s||s.version!==1||!Array.isArray(s.best)||s.best.length>TOTAL||s.best.some(v=>!Number.isSafeInteger(v)||v<=0)||
    !s.scores||Array.isArray(s.scores)||typeof s.scores!=='object'||Object.entries(s.scores).some(([d,v])=>!validDay(d)||!Number.isSafeInteger(v)||v<=0)||
    !Number.isInteger(s.inherited)||s.inherited<0||s.inherited>80||!DECKS.some(d=>d.id===s.deck&&owns(s,d))||
    !['zh','en'].includes(s.language)||![s.large,s.night,s.motion].every(v=>typeof v==='boolean')||
    s.night&&days(s)<NIGHT_DAYS)throw Error('Invalid progress');
  s.lantern=normalizeLantern(s.lantern);
  if(s.main){
    const n=s.main.level;
    if(!Number.isInteger(n)||n<1||n>Math.min(TOTAL,s.best.length+1)||!validMain(s.main))throw Error('Invalid board');
    s.main.selected=null;
  }
  if(s.daily&&(!validDay(s.daily.day)||s.daily.level!==dailyNumber(s.daily.day)||!validGame(s.daily)||s.daily.status==='won'))throw Error('Invalid daily');
  return s;
}
// 防止另一个标签页拿旧快照覆盖新成绩。读取损坏时保留原始数据，只有确认可恢复的快照才轮换。
export function openJade(storage,oldKey='calm-tile-match.wechat.v1'){
  let last,data,blocked=false,recovered=false,valid=false;
  try{
    last=storage.getItem(JADE_KEY)??null;
    if(last){data=parse(last);valid=true;}
    else data=fresh(storage,oldKey);
  }catch{
    try{data=parse(storage.getItem(JADE_KEY+'.backup'));recovered=true;}
    catch{data=fresh(storage,oldKey);blocked=true;}
  }
  return {data,recovered,blocked,write(){
    try{
      if(blocked||(storage.getItem(JADE_KEY)??null)!==last)return false;
      const next=JSON.stringify(data);
      if(next===last)return true;
      if(valid&&last)storage.setItem(JADE_KEY+'.backup',last);
      storage.setItem(JADE_KEY,next);last=next;valid=true;return true;
    }catch{return false;}
  }};
}

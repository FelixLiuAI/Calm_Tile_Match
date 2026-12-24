import {JourneyMap} from './journey-map.mjs';
import {TileTable,medallion} from './tile-table.mjs';
import {openJade,stageOf,mainBoard,dailyBoard,calendarDay,finishMain,finishDay,days,NIGHT_DAYS,TOTAL,owns,nextStyle} from '../jade.mjs';
import {DECKS} from '../decks.mjs';
import {faceCanvas} from '../face-canvas.mjs';
import {prepareOperaArt} from '../opera-art.mjs';
import {grad,round,dot,glow,label,backdrop,tileArt,flightFace,toolIcon,butterfly} from '../butterfly-art.mjs';
import {selectFlight,flightTool} from '../butterfly.mjs';
import {pick,undo,reshuffle,useHint,blockingTiles} from '../core.mjs';
import {startLantern,restartLantern,lanternView,rotateLantern,hintLantern,undoLantern,lanternUnlocked} from '../lantern-board.mjs';
import {createLanternMotion} from '../lantern-motion.mjs';
import {drawLanternBoard} from '../lantern-art.mjs';

const gold='#ffdc94',paper='#fff6dc',jade='#103f3c',mint='#c2e0cd';
const names=['Mahjong','Botanicals','Tea time','Opera','Wildlife','Porcelain','Lanterns','Seals'];
const sample=['green','red','dot1'];
export class JadeGame extends TileTable {
  constructor(p,catalog){
    super();this.ui=this;this.p=p;this.catalog=catalog;this.c=p.canvas.getContext('2d');
    this.store=openJade(p.storage,p.oldKey);this.s=this.store.data;this.faces=new Map();
    this.L=(zh,en)=>this.s.language==='en'?en:zh;
    this.now=0;this.targets=[];this.unsaved=this.store.blocked;
    this.journey=new JourneyMap(this);
    this.resize();this.goHome();
    p.onScroll?.(dy=>{if(this.overlay==='map'&&!this.pointer)this.journey.scroll(-dy/this.scale);});
    prepareOperaArt(p.loadImage).then(ok=>{if(ok)this.faces.clear();});
    p.onResize(()=>this.resize());
    p.onHide(()=>{this.hidden=true;this.pointer=null;if(this.frame)p.cancelFrame(this.frame);this.frame=null;if(this.unsaved)this.persist();});
    p.onShow(()=>{this.hidden=false;this.loop();});
    p.onTouch({start:t=>{
      if(!t||this.pointer||this.hidden||!this.targets.length)return;
      this.pointer={id:t.identifier??t.pointerId,x:t.clientX,y:t.clientY};
      if(this.overlay==='map'&&this.journey.inside(t.clientY/this.scale))this.pointer.origin=this.journey.offset;
    },move:t=>{
      const p=this.pointer;
      if(!p||!t||(t.identifier??t.pointerId)!==p.id)return;
      if(p.origin!=null&&(p.drag||Math.abs(t.clientY-p.y)>6)){
        p.drag=true;this.journey.shift(p.origin+(t.clientY-p.y)/this.scale);
      }else if(Math.hypot(t.clientX-p.x,t.clientY-p.y)>15)this.pointer=null;
    },cancel:()=>{this.pointer=null;},end:t=>{
      if(!t||!this.pointer||(t.identifier??t.pointerId)!==this.pointer.id)return;
      const start=this.pointer;this.pointer=null;
      if(start.drag||this.hidden||Math.hypot(t.clientX-start.x,t.clientY-start.y)>15)return;
      const x=t.clientX/this.scale,y=t.clientY/this.scale;
      const hit=[...this.targets].reverse().find(a=>x>=a.x&&y>=a.y&&x<=a.x+a.w&&y<=a.y+a.h);
      if(hit)hit.action();
    }});
    this.loop();
  }
  loop(){
    if(this.hidden||this.frame)return;
    this.frame=this.p.requestFrame(t=>{
      this.frame=null;
      if(!this.hidden&&(t-this.now>=30||!this.now))this.draw(t);
      this.loop();
    });
  }
  resize(){
    const i=this.p.info();this.scale=i.width/390;this.height=i.height/this.scale;
    this.top=i.top/this.scale+7;this.bottom=this.height-i.bottom/this.scale-10;this.space=this.bottom-this.top;
    this.ratio=i.dpr*this.scale;
    this.p.canvas.width=Math.round(i.width*i.dpr);this.p.canvas.height=Math.round(i.height*i.dpr);
    this.targets=[];this.pointer=null;this.effects=[];this.bg=null;
  }
  persist(){this.unsaved=!this.store.write();}
  today(){return calendarDay(this.p.now());}
  goHome(){this.screen='home';this.modal(null);this.until=0;this.g=null;this.launch=this.now;this.lock=0;}
  enter(mode,n){
    const s=this.s;
    if(mode==='main'){
      if(n&&n>Math.min(TOTAL,s.best.length+1))return;
      if(n&&s.main&&s.main.level!==n){this.want=n;this.modal('replace');return;}
      s.main||=mainBoard(this.catalog,n||stageOf(s));
      this.begin(s.main);
    }else if(mode==='daily'){
      if(s.daily&&s.daily.day!==this.today()){this.modal('yesterday');return;}
      s.daily||=dailyBoard(this.catalog,this.today());
      this.begin(s.daily);
      if(s.daily.status==="lost")this.modal("lost");
    }else{
      if(!startLantern(s,n||s.lantern.current))return;
      this.lightFx=this.lampHint=null;this.modal(null);this.until=0;this.lock=0;
    }
    this.screen=mode;this.reward=null;this.persist();
  }
  resetGame(){
    const s=this.s;
    if(this.screen==='daily')s.daily=dailyBoard(this.catalog,this.g.day);
    else if(this.screen==='main')s.main=mainBoard(this.catalog,this.g.level,this.g.attempt+1);
    else {restartLantern(s);this.enter('lamp');return;}
    this.begin(this.screen==='daily'?s.daily:s.main);this.persist();
  }
  deckName(d){return this.L(d.name,names[DECKS.indexOf(d)]);}
  art(face,deck=this.s.deck){
    const key=deck+face;
    if(!this.faces.has(key)){
      const create=()=>this.p.createCanvas();
      const special=deck==='classic'&&(face.startsWith('bam')||face==='dot1');
      if(this.faces.size>=58)this.faces.delete(this.faces.keys().next().value);
      this.faces.set(key,special?flightFace(create(),face):faceCanvas(face,deck,create));
    }
    return this.faces.get(key);
  }
  tile(face,x,y,w,h,free=true,accent=null,deck=this.s.deck,angle=0){
    const c=this.c;c.save();c.translate(x,y);c.rotate(angle);
    const wild=this.screen==='main'&&!this.overlay&&face.startsWith('flower');
    tileArt(c,this.art(face,deck),w,h,free,accent,wild);
    if(wild){dot(c,w*.31,-h*.34,6,'#a55815');label(c,'✿',w*.31,-h*.34,10,paper);}
    c.restore();
  }
  text(t,x,y,size=16,color=paper,w=346,weight=600){
    label(this.c,t,x,y,size+(this.s.large&&size<=18?2:0),color,w,weight);
  }
  pill(id,title,x,y,w,action,bright=false,h=46){
    const c=this.c;
    round(c,x-w/2,y-h/2+3,w,h,h/2,bright?'#8e5627':'#04252680');
    round(c,x-w/2,y-h/2,w,h,h/2,bright?grad(c,y-h/2,h,'#fff2bc','#ffc563'):'#103f42ed',bright?'#fff3b4':'#b8ab7f');
    this.text(title,x,y,bright?18:15,bright?'#533411':paper,w-18);
    this.target(x,y,w,Math.max(42,h),id,action);
  }
  bgPaint(base){
    const key=[base,this.s.night,this.height].join('/');
    if(!this.bg||this.bgKey!==key){
      const canvas=this.p.createCanvas();canvas.width=this.p.canvas.width;canvas.height=this.p.canvas.height;
      const c=canvas.getContext('2d');c.scale(this.ratio,this.ratio);backdrop(c,this.height,base,this.s.night);
      this.bg=canvas;this.bgKey=key;
    }
    this.c.drawImage(this.bg,0,0,390,this.height);
  }
  home(){
    const s=this.s,L=this.L,c=this.c,t=this.top,n=stageOf(s),time=this.motion?this.now/1000:0;
    const small=this.space<575,bar=small?69:80,nav=this.bottom-bar;
    const playH=small?55:62,playY=nav-(small?18:26)-playH/2;
    const w=Math.min(92,(playY-t)*.19),center=t+(playY-t)*.655;
    const base=center-Math.min(90,(center-t)*.225);
    this.bgPaint(base);
    c.save();c.shadowColor='#08343c';c.shadowBlur=6;c.shadowOffsetY=2;
    c.font='bold 24px "Songti SC",serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=paper;c.fillText(L('悠悠闯关乐','Jade Pairs'),195,t+26,174);c.restore();
    for(const [key,x,title] of [['more',55,L('更多','More')],['options',335,L('设置','Settings')]]){
      round(c,x-42,t+7,84,38,19,'#092f35cc','#d5c88d80');
      this.icon(key,x-25,t+26);
      this.text(title,x+10,t+26,14,paper,54);
      this.target(x,t+26,88,46,key,()=>this.modal(key));
    }
    for(let i=0;i<11;i++){
      const x=16+(i*127+time*7)%354,y=t+66+(center-t-40)*((i*19+time*4)%53)/53;
      glow(c,x,y,5+3*Math.sin(i+time),'#ffe7a683');
    }
    glow(c,195,center,w*1.9,'#ffdc875d');
    for(const i of [-1,1,0])this.tile(sample[i+1],195+i*w*.9,center+Math.abs(i)*10+3*Math.sin(time*1.8),w,w*1.29,true,null,s.deck,i*.24);
    const title=s.main?L('继续','Resume'):s.best.length===TOTAL?L('重玩','Replay'):s.best.length?L('闯关','Play'):L('开始','Play');
    const y=playY-playH/2;
    round(c,24,y+5,342,playH,18,'#995925');
    round(c,24,y,342,playH,18,grad(c,y,playH,'#ffedb4','#edb65f'),'#fff1b3');
    round(c,27,y+3,336,playH-6,15,null,'#fff0b568');
    this.text(title+L('  ·  第 '+n+' 关','  ·  Stage '+n),195,playY,22,'#533411',303);
    this.target(195,playY,342,playH,'play',()=>this.enter('main'));

    // 图标与热区跟随同一个入口列表等分，底部安全区只延伸底色。
    const tabs=[
      ['map',L('闯关地图','Stages'),()=>this.map()],
      ['daily',L('每日挑战','Daily'),()=>this.enter('daily')],
      ['lamp',L('灯阵寻路','Lanterns'),()=>this.enter('lamp')]
    ];
    c.fillStyle=grad(c,nav,bar,'#123d3e','#082e33');c.fillRect(0,nav,390,this.height-nav);
    c.fillStyle='#f9d18885';c.fillRect(0,nav,390,1);
    const width=390/tabs.length,cy=nav+bar/2;
    tabs.forEach(([id,text,action],i)=>{
      const x=width*(i+.5);
      if(i){c.fillStyle='#e4c38755';c.fillRect(x-width/2,cy-16,1,32);}
      this.icon(id,x,cy-12);
      this.text(text,x,cy+17,16,paper,width-12);
      this.target(x,cy,width,bar,id,action);
    });
  }
  icon(id,x,y){
    const c=this.c;c.save();c.translate(x,y);c.lineJoin=c.lineCap='round';
    const line=(...ps)=>{
      c.beginPath();c.moveTo(ps[0],ps[1]);for(let i=2;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);
      c.strokeStyle=gold;c.lineWidth=2;c.stroke();
    };
    if(id==='more'){
      for(const a of [-8,2])for(const b of [-8,2])round(c,a,b,6,6,1.5,gold);
    }else if(id==='options'){
      for(let i=0;i<8;i++){c.rotate(Math.PI/4);line(0,-7,0,-9);}
      c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.stroke();dot(c,0,0,2.6,gold);
    }else if(id==='map'){
      line(-14,-9,-5,-13,5,-9,14,-13,14,9,5,13,-5,9,-14,13,-14,-9);
      line(-5,-13,-5,9);line(5,-9,5,13);dot(c,0,0,3,'#fb9168');
    }else if(id==='daily'){
      line(-12,-10,12,-10,12,12,-12,12,-12,-10);line(-12,-4,12,-4);
      line(-6,-13,-6,-7);line(6,-13,6,-7);line(-5,3,-1,7,6,0);
    }else if(id==='lamp'){
      line(-7,-11,7,-11);line(-7,10,7,10);line(0,11,0,14);
      for(const r of [12,6])round(c,-r,-9,r*2,18,9,r===6?'#ea7655':'#9c392b',gold);
    }
    c.restore();
  }
  moreMenu(){
    const c=this.c,L=this.L,y=this.top+53;
    this.target(195,this.top+this.space/2,390,this.space,'dismiss',()=>this.modal(null));
    const items=[['rules',L('玩法说明','How to play')],['options',L('设置','Settings')]];
    const h=items.length*52+10;
    round(c,13,y,202,h,17,grad(c,y,h,'#235f57','#0c343c'),gold);
    items.forEach(([id,title],i)=>{
      const cy=y+31+i*52;
      if(i){c.fillStyle='#ffe1aa40';c.fillRect(29,cy-26,170,1);}
      this.text(title,103,cy,16,paper,135);this.text('›',190,cy,20,gold);
      this.target(114,cy,202,52,id,()=>this.modal(id));
    });
  }
  map(){
    this.journey.focus(Math.min(TOTAL,this.s.best.length+1));this.modal('map');
  }
  pick(id){
    const g=this.g,L=this.L,old=this.positions;
    let fx,won,lock=false;
    this.mark=[];this.until=0;
    if(!this.free.has(id)){
      this.showObstruction(id,blockingTiles(g.tiles,g.tiles[id]));return;
    }
    if(this.screen==='daily'){
      const before=g.score,mate=g.tray.find(i=>g.tiles[i].face===g.tiles[id].face);
      const result=pick(g,id,this.p.now());
      if(!result.ok)return;
      if(result.matched){
        const pair=[old[id],this.slots[g.history[g.history.length-1].tray.indexOf(mate)]];
        fx={pairs:[pair],points:g.score-before};
      }
      lock=g.status!=='playing';won=g.status==='won';
      if(won)this.reward=finishDay(this.s,g)?'night':null;
      if(g.status==='lost')this.modal('lost');
    }else{
      const r=selectFlight(g,id);
      if(r.kind==='cancel'||r.kind==='select')return;
      if(r.kind==='switch'){
        this.say(L('已换选，连击重新计算','Switched · streak reset'),1000);this.persist();return;
      }
      const pairs=r.pairs.map(pair=>pair.map(i=>old[i]));
      if(r.bonusTiles)pairs[1]=r.bonusTiles.map(this.positionOf);
      fx={pairs,points:r.points};
      if(r.opened.length>=2)this.say(L('开路 +40  ·  点亮 '+r.opened.length+' 张','Open +40  ·  '+r.opened.length+' freed'),980);
      if(r.rescued)this.say(L('无牌可配，已免费重排','No pairs · free shuffle'));
      lock=r.rescued||r.won;won=r.won;
      if(won)this.reward=finishMain(this.s,g);
    }
    // 同一帧允许点击紧接着露出的牌。每日挑战中暂存位置即时更新，连点也能从正确的槽位飞出。
    if(this.screen==='daily')this.slotLayout();
    this.update(!lock);this.persist();
    if(fx&&this.motion){
      this.effects.push({...fx,at:this.now});
      if(lock)this.lock=this.now+(fx.pairs.length>1?800:440);
    }
    if(won)this.modal('won');
  }
  tool(kind){
    const g=this.g,L=this.L;
    this.effects=[];this.mark=[];this.until=0;
    if(this.screen==='main'){
      const ids=flightTool(g,kind);if(!ids)return;
      this.mark=ids;
    }else if(kind==='hint'){
      this.mark=useHint(g);
      if(!this.mark.length){
        this.say(L('暂无明对，先暂存边牌开路','No exposed pair · store an edge tile'));return;
      }
    }else if(kind==='undo'){
      if(!undo(g))return;this.modal(null);
    }else if(!reshuffle(g))return;
    if(kind==='hint')this.say(this.L('金边标出一对可配的牌','Match the highlighted pair'),3000);
    if(kind==='shuffle'){this.opened=null;this.say(L('已重新洗牌','Reshuffled'));}
    this.update();this.persist();
  }
  slotLayout(){
    this.slots=this.g.tray.map((id,i)=>({x:111+56*i,y:this.top+95,w:45,h:57,face:this.g.tiles[id].face}));
  }
  cue(){
    const L=this.L,g=this.g;
    if(g.status==='won'||this.screen==='main'&&!this.left)return L('清台成功','Board cleared');
    if(this.now<this.until)return this.message;
    if(this.screen==='daily'){
      if(g.tray.length===3){
        const canMatch=g.tray.some(id=>this.stack.some(t=>this.free.has(t.id)&&t.face===g.tiles[id].face));
        return canMatch?L('仅剩一格，优先匹配槽内的牌','Last slot · match a stored tile'):
          L('没有能配上的牌，可撤销、洗牌或重来','No tray match · undo, shuffle or retry');
      }
      return g.tray.length?L('同图案自动配对，四格占满则失败','Match a stored tile before the tray fills'):L('点亮牌放入四格，凑成相同两张','Tap to store tiles. Identical tiles pair off.');
    }
    if(g.selected!=null)return g.tiles[g.selected].face.startsWith('flower')?L('金边花牌可互配','Gold flowers match each other'):L('再点一张相同的亮牌','Tap its matching bright tile');
    if(g.level<=2&&!g.points)return L('点两张相同的亮牌，暗牌要先解开','Match two identical bright tiles');
    if(g.level===3&&!g.points)return L('金边花牌，图案不同也能消','Gold flowers can match each other');
    if(this.left<=3-g.charge)return L('还剩 '+this.left+' 对，马上清台','Only '+this.left+' pairs left');
    if(g.assist)return L('再配 '+(3-g.charge)+' 对，彩蝶帮消一对','Match '+(3-g.charge)+' more for a bonus pair');
    if(this.left<=3)return L('还剩 '+this.left+' 对，马上清台','Only '+this.left+' pairs left');
    if(g.level<4)return L('连续配对会获得更高分数','Keep your streak for more points');
    return L('一次点亮至少两张暗牌，开路 +40 分','Free two or more tiles for +40');
  }
  play(){
    const g=this.g,t=this.top,b=this.bottom,c=this.c,L=this.L,daily=this.screen==='daily';
    this.bgPaint(t+93);
    this.pill('pause',L('暂停','Pause'),48,t+23,74,()=>this.modal('pause'),false,38);
    this.pill('options',L('设置','Settings'),337,t+23,86,()=>this.modal('options'),false,38);
    const title=daily?L('每日挑战  ','Daily  ')+g.day.slice(5):L('第 '+g.level+' 关','Stage '+g.level)+(g.assist?L(' · 蝶舞',' · Wings'):g.level%5===0?L(' · 挑战',' · Hard'):'');
    c.save();c.shadowColor='#093735';c.shadowBlur=5;
    this.text(title,195,t+12,16,paper,190);
    this.text(daily?g.score:g.points,195,t+43,31,gold,182);
    c.restore();
    if(daily){
      this.slotLayout();
      round(c,78,t+61,234,72,14,'#08332fdf','#dfc789');
      for(let i=0;i<4;i++){
        const p=this.slots[i];
        if(!p){round(c,88+56*i,t+67,46,59,6,'#c3e5d029');continue;}
        this.tile(p.face,p.x,p.y,p.w,p.h,true,this.mark.includes(g.tray[i])&&this.now<this.until?'#ffaf21':null);
      }
    }
    const sy=t+(daily?151:84);
    round(c,70,sy-15,250,30,15,'#092f34df','#cdb276');
    this.text(daily?L('余 '+this.stack.length+' 张',this.stack.length+' left'):L('剩 '+this.left+' 对',this.left+' pairs'),130,sy,14, paper,94);
    if(g.assist)butterfly(c,195,sy,18,gold,this.motion?this.now/240:0);
    this.text(L(g.combo+' 连击','Combo '+g.combo),255,sy,14,gold,94);
    const age=this.motion?this.now-this.opened:600;
    this.board(sy+21,b-95,age);
    this.effects=this.effects.filter(f=>this.now-f.at<(f.pairs.length>1?940:530));
    for(const f of this.effects)this.feedback(f);
    this.text(this.cue(),195,b-79,14,paper,360);
    for(const [i,kind] of ['shuffle','hint','undo'].entries()){
      const x=78+i*117,y=b-40,disable=(kind==='undo'&&!g.history.length)||(daily&&g.tools[kind]===0);
      c.save();if(disable)c.globalAlpha=.44;
      medallion(c,x,y,22);toolIcon(c,kind,x,y);
      this.text([L('洗牌','Shuffle'),L('提示','Hint'),L('撤销','Undo')][i]+(daily?' '+g.tools[kind]:''),x,y+32,13);
      c.restore();
      if(!disable)this.target(x,y+6,90,64,kind,()=>this.tool(kind));
    }
    if(age<450)this.targets=[];
  }
  rotate(index){
    const s=this.s,before=lanternView(s);
    if(!rotateLantern(s,index))return;
    const after=lanternView(s);
    this.lampHint=null;
    this.lightFx=createLanternMotion(before,after,this.now,{index,reduced:!this.motion});
    if(after.won){this.lock=this.now+(this.motion?900:0);this.targets=[];}
    this.persist();
  }
  lamp(){
    const s=this.s,L=this.L,t=this.top,b=this.bottom,v=lanternView(s),n=v.level.size,id=s.lantern.current;
    this.bgPaint(t+100);
    this.pill('home',L('首页','Home'),48,t+22,75,()=>this.goHome(),false,38);
    this.pill('stages',L('选关','Stages'),342,t+22,75,()=>this.modal('lights'),false,38);
    this.text(L('灯阵寻路 · '+id,'Lanterns · '+id),195,t+21,19,paper,200);
    const w=Math.min(338,this.space-216),y=t+99+(this.space-216-w)/2,x=(390-w)/2;
    round(this.c,43,t+56,304,32,16,'#0a333bdc');
    this.text(v.won?L('灯火相连  ·  '+v.moves+' 步','All lit · '+v.moves+' moves'):L('点按道路旋转，连通灯源和红灯笼','Rotate paths to connect the lanterns'),195,t+72,15,gold);
    drawLanternBoard(this.c,x,y,w,v,this.lampHint,{motion:this.lightFx,now:this.now,reduced:!this.motion});
    const cell=w/n;
    if(!v.won)v.masks.forEach((mask,i)=>{
      if(mask&&i)this.target(x+(i%n+.5)*cell,y+(Math.floor(i/n)+.5)*cell,cell,cell,'lamp'+i,()=>this.rotate(i));
    });
    const best=s.lantern.completed[id]?.moves;
    this.text(this.lampHint?L('金边格子再转 '+this.lampHint.rotations+' 次','Rotate the marked tile '+this.lampHint.rotations+' times'):
      L('已走 '+v.moves+' 步','Moves '+v.moves)+(best?L('   最佳 '+best,'   Best '+best):''),195,b-87,15);
    if(v.won){
      this.pill('replay',L('重玩','Replay'),91,b-36,120,()=>this.resetGame());
      this.pill('next',id<20?L('下一阵','Next'):L('灯阵全通 · 首页','All lit · Home'),249,b-36,181,()=>id<20?this.enter('lamp',id+1):this.goHome(),true);
    }else{
      this.pill('restart',L('重来','Reset'),75,b-36,102,()=>this.modal('reset'));
      this.pill('hint',L('提示','Hint'),195,b-36,102,()=>{this.lampHint=hintLantern(s);this.persist();},true);
      if(v.undo)this.pill('undo',L('撤销','Undo'),315,b-36,102,()=>{if(undoLantern(s)){this.lightFx=this.lampHint=null;this.persist();}});
      else this.text(L('撤销','Undo'),315,b-36,15,'#87a69c');
    }
  }
  dialog(){
    const s=this.s,c=this.c,L=this.L,type=this.overlay,g=this.g,daily=this.screen==='daily';
    const h=Math.min(470,this.space-8),y=this.top+(this.space-h)/2;
    this.targets=[];c.fillStyle='#031c28bd';c.fillRect(0,0,390,this.height);
    if(type==='more')return this.moreMenu();
    round(c,16,y,358,h,24,grad(c,y,h,'#225f5a','#0c343c'),'#e6c27d');
    round(c,22,y+6,346,h-12,20,null,'#fad8964c');
    const line=(title,p,size=16,color=paper)=>this.text(title,195,y+h*p,size,color,310);
    const btn=(key,title,p,action,primary=false,x=195,w=276)=>this.pill(key,title,x,y+h*p,w,action,primary,44);
    const close=()=>this.modal(null);
    if(type==='ranges')return this.journey.ranges();
    if(type==='rules'){
      line(L('玩法说明','How to play'),.09,23,gold);
      line(L('主线闯关','Main journey')+'   '+s.best.length+' / '+TOTAL,.207,17,gold);
      line(L('点两张相同亮牌，金边花牌可以互配','Match identical tiles or two gold flowers'),.288,15);
      const best=s.scores[this.today()];
      line(L('每日挑战','Daily')+(s.daily?L('  ·  有未完牌局','  ·  In progress'):best?L('  ·  今日最佳 ','  ·  Best ')+best:''),.413,17,gold);
      line(L('四格暂存，相同牌自动配对，满格失败','Store up to four tiles. Pair before it fills.'),.49,15);
      line(L('北京时间零点换题，跨天可续局','New board at midnight UTC+8'),.555,14,mint);
      line(L('灯阵寻路','Lanterns')+'   '+Object.keys(s.lantern.completed).length+' / 20',.684,17,gold);
      line(L('点击旋转道路，从灯源连通所有灯笼','Rotate paths to light all lanterns'),.764,15);
      btn('back',L('返回','Back'),.904,()=>this.modal('more'));
    }else if(type==='decks'){
      line(L('换牌面','Choose tiles'),.082,23,gold);
      DECKS.forEach((d,i)=>{
        const x=114+(i%2)*162,cy=y+h*(.218+Math.floor(i/2)*.186),active=d.id===s.deck,owned=owns(s,d);
        round(c,x-77,cy-h*.088,154,h*.176,12,active?'#387564':'#0c393d',active?gold:'#6e9280');
        for(let j=-1;j<=1;j++)this.tile(sample[j+1],x+35*j,cy-14,31,39,true,null,d.id,j*.06);
        this.text(this.deckName(d),x,cy+15,13,paper,144);
        this.text(active?L('使用中','Equipped'):owned?L('点击换上','Equip'):L('过第 '+d.need+' 关解锁','Clear stage '+d.need),x,cy+31,12,active||!owned?gold:mint,144);
        this.target(x,cy,154,h*.177,d.id,()=>{
          if(owned){s.deck=d.id;this.persist();close();}
          else {this.preview=d;this.modal('preview');}
        });
      });
      btn('back',L('返回设置','Settings'),.922,()=>this.modal('options'));
    }else if(type==='preview'){
      const d=this.preview;
      line(this.deckName(d),.13,22,gold);
      for(let i=0;i<6;i++)this.tile(['dot1','dot2','dot3','bam3','green','red'][i],111+84*(i%3),y+h*(.315+Math.floor(i/3)*.23),74,94,true,null,d.id);
      line(L('主线通关第 '+d.need+' 关解锁','Clear stage '+d.need+' to unlock'),.74,17);
      btn('back',L('返回牌面','Back'),.89,()=>this.modal('decks'));
    }else if(type==='options'){
      // 局内只调当前牌桌相关的显示偏好。两处读写同一份存档，不重新创建牌局。
      const inGame=this.screen==='main'||daily;
      const deck=DECKS.find(d=>d.id===s.deck);
      line(inGame?L('局内设置','Table settings'):L('游戏设置','Game settings'),inGame?.15:.09,22,gold);
      btn('decks',L('换牌面    ','Tile set    ')+this.deckName(deck)+'  ›',inGame?.32:.205,()=>this.modal('decks'));
      if(!inGame)btn('language',L('语言    简体中文  ›','Language    English  ›'),.325,()=>{s.language=L('en','zh');this.persist();});
      btn('large',L('大字模式','Larger text')+'   '+(s.large?L('开','On'):L('关','Off')),inGame?.47:.445,()=>{s.large=!s.large;this.persist();});
      btn('motion',L('减少动效','Reduce motion')+'   '+(!s.motion?L('开','On'):L('关','Off')),inGame?.62:.565,()=>{s.motion=!s.motion;this.persist();});
      if(!inGame){
        if(days(s)>=NIGHT_DAYS)btn('night',L('夜景','Night')+'   '+(s.night?L('开','On'):L('关','Off')),.685,()=>{s.night=!s.night;this.persist();});
        else line(L('每日挑战累计通关 3 天解锁夜景','Finish 3 daily boards for Night'),.685,15,gold);
        line(L('单机游戏，进度保存在本机','Offline · saved on this device'),.78,14,mint);
      }
      btn('back',inGame?L('继续游戏','Resume'):L('完成','Done'),inGame?.83:.898,close,true);
    }else if(type==='lights'){
      line(L('选择灯阵','Lanterns'),.1,23,gold);
      for(let i=0;i<20;i++){
        const n=1+i,x=66+i%5*64.5,cy=y+h*(.24+Math.floor(i/5)*.145);
        const done=s.lantern.completed[n],open=lanternUnlocked(s,n);
        round(c,x-28,cy-26,56,52,11,done?'#35785e':open?'#ffda8e':'#122f39',done?mint:open?gold:'#446260');
        this.text(n,x,cy-(done?7:0),16,done?paper:open?jade:'#90aaa6',51);
        if(done)this.text(L(done.moves+' 步',done.moves+' moves'),x,cy+13,11,gold,49);
        if(open)this.target(x,cy,59,54,'stage'+n,()=>this.enter('lamp',n));
      }
      btn('back',L('返回','Back'),.915,close);
    }else if(type==='pause'){
      line(daily?L('每日挑战','Daily'):L('主线闯关','Journey'),.1,23,gold);
      line(daily?L('亮牌暂存，凑齐相同两张自动消除','Tap bright tiles to store and pair them'):L('顶部无遮挡，至少一侧空开即可选','Clear the top and free either side'),.23);
      line(daily?L('四格占满就失败，可撤销或重试','Full tray ends the round. Undo or retry.'):L('同图案配对，金边花牌可以互配','Match identical or gold-edged flowers'),.31);
      line(daily?L('北京时间零点换题，跨天可续局','New board at midnight UTC+8'):g.level>=4?L('一手点亮至少两张暗牌，额外得 40 分','Free two or more tiles for +40'):L('连续配对会获得更高分数','Keep your streak for more points'),.39,14,gold);
      if(daily)line(L('累计完成 '+days(s)+' 天，满 3 天解锁夜景',days(s)+' days cleared · 3 for Night'),.47,14,mint);
      btn('resume',L('继续','Resume'),.592,close,true);
      btn('restart',L('重新开始','Restart'),.73,()=>this.modal('reset'));
      btn('home',L('保存并回首页','Save & exit'),.87,()=>{this.persist();if(!this.unsaved)this.goHome();});
    }else if(type==='won'){
      line(daily?L('挑战完成','Daily cleared'):L('第 '+g.level+' 关 · 清台','Stage '+g.level+' cleared'),.105,22,gold);
      line((daily?g.score:g.points)+L(' 分',' points'),.241,32);
      line(L('最高连击  ','Peak combo  ')+(daily?g.bestCombo:g.peak)+'    '+L('最佳  ','Best  ')+(daily?s.scores[g.day]:s.best[g.level-1]),.347,15,mint);
      if(daily){
        line(g.day+'  ·  '+L('累计完成 '+days(s)+' 天',days(s)+' days cleared'),.46);
        line(days(s)<3?L('再完成 '+(3-days(s))+' 天解锁夜景','Night in '+(3-days(s))+' more days'):L('夜景已解锁','Night unlocked'),.535,16,gold);
        if(days(s)>=3&&!s.night)btn('wear',L('换上夜景','Use night'),.66,()=>{s.night=true;this.persist();});
      }else if(this.reward){
        for(let i=-1;i<=1;i++)this.tile(sample[i+1],195+43*i,y+h*.459,38,48,true,null,this.reward.id);
        line(L('解锁 · ','Unlocked · ')+this.deckName(this.reward),.56,16,gold);
        line(L('可在「设置」里更换牌面','Choose your tile set in Settings'),.662,15,mint);
      }else{
        const d=nextStyle(s);
        line(d?L('第 '+d.need+' 关解锁「'+d.name+'」','Stage '+d.need+' · '+this.deckName(d)):L('全部牌面已解锁','All tile sets unlocked'),.53,17,gold);
      }
      const last=!daily&&g.level===TOTAL;
      btn('next',daily?(g.day===this.today()?L('再挑战一次','Retry'):L('开始今日挑战','Play today')):last?L('查看闯关地图','View stages'):L('下一关  ·  '+(g.level+1),'Next  ·  '+(g.level+1)),.79,()=>{
        if(last){this.goHome();this.map();}else if(daily)this.enter('daily');else this.enter('main',g.level+1);
      },true);
      btn('home',L('回到首页','Home'),.912,()=>this.goHome());
    }else if(type==='lost'){
      line(L('四格已满','Tray full'),.16,24,gold);
      line(L('下一手先找能配上槽内牌的亮牌','Match a stored tile to free a slot'),.32);
      if(g.tools.undo&&g.history.length)btn('undo',L('撤销一步','Undo last move'),.52,()=>this.tool('undo'),true);
      btn('again',L('重试同一盘','Retry same board'),.67,()=>this.resetGame());
      btn('home',L('回到首页','Home'),.84,()=>this.goHome());
    }else if(type==='yesterday'){
      line(L('上一局还没完成','Unfinished board'),.18,22,gold);
      line(s.daily.day,.3);
      line(L('开新题将替换这盘，既有纪录保留','Starting today replaces this board'),.395,15);
      btn('continue',L('继续旧局','Resume'),.55,()=>{this.screen='daily';this.begin(s.daily);if(this.g.status==='lost')this.modal('lost');},true);
      btn('today',L('开始今日挑战','Play today'),.7,()=>{s.daily=null;this.enter('daily');});
      btn('back',L('取消','Cancel'),.85,close);
    }else{
      line(L('替换当前牌局？','Replace current board?'),.26,22,gold);
      line(L('当前局面将重置，已获成绩保留','Progress on this board will reset'),.41);
      btn('confirm',L('确定','Confirm'),.63,()=>{
        if(type==='replace'){s.main=null;this.enter('main',this.want);}else this.resetGame();
      },true);
      btn('back',L('取消','Cancel'),.79,type==='replace'?()=>this.modal('map'):close);
    }
  }
  draw(now){
    this.now=now;this.motion=this.s.motion&&!this.p.reducedMotion?.();this.targets=[];
    this.c.setTransform(this.ratio,0,0,this.ratio,0,0);
    this.opened??=now;
    if(this.screen==='daily'&&this.g.status==='lost'&&!this.overlay)this.modal('lost');
    if(['map','ranges','replace'].includes(this.overlay))this.journey.draw();
    else if(this.screen==='home')this.home();
    else if(this.screen==='lamp')this.lamp();
    else this.play();
    if(now<this.lock)this.targets=[];
    else if(this.overlay&&this.overlay!=='map')this.dialog();
    if(this.unsaved||this.store.recovered&&now<4500){
      round(this.c,45,this.top,300,32,16,'#a63d2c');
      this.text(this.unsaved?this.L('无法保存，请检查空间或其他页面','Save failed · check space or tabs'):this.L('已恢复上一份存档','Recovered backup'),195,this.top+16,14);
    }
  }
}

import {TileTable,medallion} from './tile-table.mjs';
import {BUTTERFLY_KEY,FLIGHTS,WINGS,perfectFlight,newFlight,remaining,choices,selectFlight,flightTool,saveFlight,readFlight} from '../butterfly.mjs';
import {grad,dot,glow,round,label,butterfly,backdrop,tileArt,toolIcon,flightFace} from '../butterfly-art.mjs';

const gold='#ffdf90',cream='#fff6d7',ink='#123d3b';
const flower=t=>t.face.startsWith('flower');
export class ButterflyGame extends TileTable {
  constructor(ui){
    super();
    this.ui=ui;this.c=ui.ctx;this.L=(zh,en)=>ui.label(zh,en);
    this.faces=new Map();
    this.book=readFlight(ui.p.storage);
    this.motion=ui.s.save.settings.motion&&!ui.p.reducedMotion?.();
    const first=this.book.best.indexOf(0);
    this.begin(this.book.game||newFlight(first+1||1));
    if(this.book.damaged)this.say(this.L('蝶舞存档异常，已保留可读取的成绩','Save issue · readable records kept'),4000);
  }
  persist(){
    saveFlight(this.book,this.g);
    try{
      this.ui.p.storage.setItem(BUTTERFLY_KEY,JSON.stringify(this.book));this.unsaved=false;
    }catch{this.unsaved=true;}
  }
  name(n){return FLIGHTS[n-1][this.ui.english()?1:0];}
  leave(){
    if(this.unsaved&&this.overlay!=='leave'){this.persist();if(this.unsaved)return this.modal('leave');}
    const u=this.ui;
    if(u.p.leaveFlight)return u.p.leaveFlight();
    u.screen='home';u.homeReadyAt=null;u.butterfly=null;u.targets=[];u.pointer=null;
  }
  start(n){
    this.begin(newFlight(n,n===this.g.level?this.g.attempt+1:0));this.persist();
  }
  pick(id){
    const g=this.g,L=this.L;
    // 先记录位置，再结算。哪怕最后一手触发自动重排或中途切后台，也不会丢分或重复消除。
    const old=this.positions;
    const result=selectFlight(g,id);
    if(!result)return;
    this.mark=[];this.until=0;
    if(result.kind==='blocked'){
      this.showObstruction(id,result.ids);
    }else if(result.kind==='match'){
      this.update(!result.rescued&&!result.won);
      if(result.opened.length>=2){
        this.say(L('开路 +40  ·  点亮 '+result.opened.length+' 张牌','Open +40  ·  '+result.opened.length+' tiles freed'),1100);
      }
      if(result.rescued)this.say(L('没有可配的牌，已免费重排','No pairs · reshuffled for free'));
      if(this.motion){
        const pairs=result.pairs.map(pair=>pair.map(i=>old[i]));
        if(result.bonusTiles)pairs[1]=result.bonusTiles.map(this.positionOf);
        this.effects.push({at:this.now,pairs,points:result.points});
        if(result.won||result.rescued)this.lock=this.now+(pairs.length>1?780:420);
      }
      if(result.won){
        this.first=!this.book.best[g.level-1];
        this.gilded=perfectFlight(g);
      }
      this.persist();
    }else if(result.kind==='switch'){
      this.say(L('已换选 · 连击重计，彩蝶能量保留','Switched · streak reset, charge kept'),1350);
      this.persist();
    }
  }
  tool(kind){
    const ids=flightTool(this.g,kind);if(!ids)return;
    this.effects=[];this.mark=ids;this.until=0;
    if(kind==='hint')this.say(this.L('金边标记的两张可以配对','Match the two highlighted tiles'),3200);
    if(kind==='shuffle'){this.opened=null;this.say(this.L('已洗牌 · 彩蝶能量保留','Shuffled · charge kept'));}
    this.update();this.persist();
  }
  cue(){
    const g=this.g,L=this.L;
    if(this.now<this.until)return this.message;
    if(g.level>=3&&(g.selected!==null&&flower(g.tiles[g.selected])||
      g.level===3&&!g.points))return L('金边花牌，图案不同也能配对','Gold flowers match even when different');
    if(g.selected!==null)return L('再点一张相同的亮牌','Tap another bright tile with the same face');
    if(!g.points&&g.level===1)return L('点两张相同的亮牌，暗牌要先解开','Match identical bright tiles to open dark ones');
    if(this.left<=3-g.charge)return L('快清台了，收下这只彩蝶','Almost there · collect your butterfly');
    if(g.level>=4&&!g.points)return L('一手点亮至少 2 张暗牌，开路 +40 分','Free 2 or more tiles in one match for +40');
    if(g.level>1&&!g.points)return L('不用道具，全程不断连可获得金蝶','Full streak without tools earns gold');
    if(!g.charge&&g.bursts)return L('彩蝶已帮消一对  ·  继续配对','Butterfly cleared a pair · keep going');
    return L('再配 '+(3-g.charge)+' 对，彩蝶帮消一对', 'Match '+(3-g.charge)+' more for a bonus pair');
  }
  background(base){
    const u=this.ui,c=this.c,night=this.g.level>5,key=[night,u.height,base,u.pixelScale].join('/');
    if(this.backKey!==key){
      const canvas=u.p.createCanvas();
      canvas.width=u.p.canvas.width;canvas.height=u.p.canvas.height;
      const ctx=canvas.getContext('2d');ctx.scale(u.pixelScale,u.pixelScale);
      backdrop(ctx,u.height,base,night);this.back=canvas;this.backKey=key;
    }
    c.drawImage(this.back,0,0,390,u.height);
  }
  header(top,base,compact){
    const c=this.c,g=this.g,L=this.L,t=this.motion?this.now:0;
    medallion(c,34,top+24,21);
    for(const x of [28,36])round(c,x,top+16,4,16,2,cream);
    this.target(34,top+24,52,47,'pause',()=>this.modal('menu'));
    medallion(c,356,top+24,21);
    butterfly(c,356,top+24,14,WINGS[g.level-1],t/460);
    this.target(356,top+24,52,47,'album',()=>this.modal('album'));
    const title=L('第 '+g.level+' 关','Stage '+g.level)+'  ·  '+this.name(g.level);
    c.save();c.shadowColor='#083634';c.shadowBlur=5;c.shadowOffsetY=1;
    label(c,title,195,top+13,17,cream,210);
    label(c,String(g.points),195,top+(compact?42:49),compact?32:39,'#fff1b2');
    c.restore();
    const y=base-3;
    round(c,52,y-16,286,32,16,'#063736e8','#bfa76d');
    label(c,L('剩 '+this.left+' 对',this.left+' pairs'),98,y,14,cream,80);
    label(c,g.combo?L(g.combo+' 连击','Combo ×'+g.combo):L('连击 0','Combo 0'),292,y,14,g.combo>1?gold:cream,80);
    butterfly(c,166,y,20,WINGS[g.level-1],t/180);
    for(let j=0;j<3;j++){
      const x=199+j*17;
      if(j<g.charge)glow(c,x,y,13,'#ffb81a99');
      dot(c,x,y,5.4,'#baac75');dot(c,x,y,4.5,j<g.charge?'#ffe789':'#153f42');
    }
  }
  tile(face,x,y,w,h,free,accent){
    const c=this.c;c.save();c.translate(x,y);
    if(!this.faces.has(face)){
      const special=face==='dot1'||face.startsWith('bam');
      this.faces.set(face,special?flightFace(this.ui.p.createCanvas(),face):this.ui.face(face,'classic',0));
    }
    tileArt(c,this.faces.get(face),w,h,free,accent,face.startsWith('flower'));
    c.restore();
  }
  footer(end){
    const c=this.c,L=this.L;
    label(c,this.cue(),195,end-89,this.ui.s.save.settings.large?17:15,cream,350,500);
    for(const [j,kind] of ['shuffle','hint','undo'].entries()){
      const x=75+j*120,y=end-45,disabled=kind==='undo'&&!this.g.history.length;
      c.save();if(disabled)c.globalAlpha=.46;
      medallion(c,x,y,25);toolIcon(c,kind,x,y);
      label(c,[L('洗牌','Shuffle'),L('提示','Hint'),L('撤销','Undo')][j],x,y+36,14,cream);
      c.restore();
      if(!disabled)this.target(x,y+8,86,70,kind,()=>this.tool(kind));
    }
  }
  dialog(){
    const u=this.ui,c=this.c,g=this.g,L=this.L,type=this.overlay;
    const count=this.book.best.filter(Boolean).length;
    const top=(u.height-u.bottom+u.top)/2-201;
    u.targets=[];c.fillStyle='#041c28af';c.fillRect(0,0,390,u.height);
    round(c,23,top,344,402,25,grad(c,top,402,'#276361','#0c3d41','#112e3a'),'#ebc57e');
    round(c,29,top+6,332,390,21,null,'#d5b77e69');
    const text=(s,y,size=16,col=cream)=>label(c,s,195,top+y,size,col,304);
    const button=(s,y,key,action,primary=false,x=195,w=270)=>{
      const cy=top+y;
      round(c,x-w/2,cy-22,w,44,22,primary?grad(c,cy-22,44,'#fff2ba','#f5bf63'):'#0d333a','#debf7d');
      label(c,s,x,cy,16,primary?ink:cream,w-12);
      this.target(x,cy,w,44,key,action);
    };
    const back=()=>this.modal(this.left?null:'won');
    if(type==='album'){
      text(L('彩蝶图鉴','Butterfly album')+'  '+count+'/10',41,22,gold);
      text(L('清台收彩蝶 · 不用道具全程连击得金蝶','Clear to collect · Full streak without tools for gold'),78,14);
      WINGS.forEach((color,i)=>{
        const x=75+i%5*60,y=top+139+Math.floor(i/5)*88,done=this.book.best[i];
        if(this.book.gold[i]){glow(c,x,y,34,'#ffce59b0');round(c,x-26,y-26,52,52,26,null,gold);}
        c.save();if(!done)c.globalAlpha=.42;
        butterfly(c,x,y,22,done?color:'#6d8e90');c.restore();
        label(c,done?this.name(i+1):String(i+1),x,y+32,13,done?gold:'#c4d0c3',55);
        if(done)this.target(x,y+6,58,77,'level'+(i+1),()=>{
          this.replay=i+1;this.modal('replay');
        });
      });
      text(L('点亮的彩蝶可以查看纪录、重玩','Tap a collected butterfly to replay'),302,14);
      button(L('返回','Back'),351,'back',back,true);
    }else if(type==='menu'){
      text(L('蝶舞连消','Butterfly Pairs'),43,24,gold);
      text(L('上方无遮挡，左右至少一侧空开','Clear the top and at least one side'),94);
      text(L('亮牌相同就能消，选错可直接换牌','Match bright tiles. Tap another to switch.'),123);
      text(L('每配三对，彩蝶帮消一对','Match three pairs for a bonus pair'),152);
      text(g.level>=4?L('一手点亮 2 张或更多暗牌，开路 +40 分','Free 2 or more tiles in one match for +40'):
        L('不用道具，全程不断连可获得金蝶','Full streak without tools earns gold'),181,14,gold);
      text(L('免费道具 · 独立本机存档','Free tools · Separate local save'),207,13);
      button(L('继续游戏','Resume'),244,'resume',back,true);
      button(L('重新发牌','Redeal'),299,'restart',()=>{this.replay=g.level;this.modal('replay');});
      button(L('回到首页','Home'),354,'home',()=>this.leave());
    }else if(type==='replay'||type==='leave'){
      const quit=type==='leave';
      text(quit?L('保存失败','Could not save'):this.name(this.replay),55,23,gold);
      butterfly(c,195,top+130,45,WINGS[(quit?g.level:this.replay)-1]);
      if(!quit)text(L('最佳成绩  ','Best  ')+this.book.best[this.replay-1],205);
      text(quit?L('离开将丢失未保存进度','Leaving will discard unsaved progress'):
        this.left?L('重新发牌将替换当前牌局','Replace the current game?'):L('重新挑战一次？','Play again?'),246,15);
      button(quit?L('离开','Leave'):L('重新发牌','Redeal'),301,'confirm',()=>quit?this.leave():this.start(this.replay),true);
      button(L('取消','Cancel'),355,'cancel',back);
    }else{
      text(this.gilded?L('完美连击 · 金蝶','Perfect · Gold'):this.first?L('收集新蝶','New butterfly'):L('清台成功','Board cleared'),39,23,gold);
      glow(c,195,top+112,95,'#ffcd706b');
      butterfly(c,195,top+113,53,WINGS[g.level-1],this.motion?this.now/160:0);
      text(this.name(g.level)+'  ·  '+count+'/10',179,17);
      text(g.points+' '+L('分','pts'),219,26,gold);
      text(L('最高 '+g.peak+' 连击    彩蝶帮消 '+g.bursts+' 对','Best streak '+g.peak+'    Bonus pairs '+g.bursts)+
        (g.level>=4?L('    开路 '+g.openings+' 次','    Open '+g.openings):''),253,15);
      const next=g.level+1;
      if(next<=10)button(L(next%5===0?'挑战关':'下一关',next%5===0?'Challenge':'Next')+'  ·  '+this.name(next),302,'next',()=>this.start(next),true);
      else button(L('十蝶集齐 · 回到首页','All collected · Home'),302,'home',()=>this.leave(),true);
      button(L('彩蝶图鉴','Album'),355,'album',()=>this.modal('album'),false,123,130);
      if(next<=10)button(L('回到首页','Home'),355,'home',()=>this.leave(),false,267,130);
      else button(L('再来一局','Replay'),355,'again',()=>this.start(1),false,267,130);
    }
  }
  draw(now){
    this.now=now;this.opened??=now;
    const u=this.ui,top=u.top,end=u.height-u.bottom,compact=end-top<620;
    const base=top+(compact?85:106),age=this.motion?now-this.opened:600;
    this.background(base);this.header(top,base,compact);
    this.board(base+22,end-106,age);
    this.effects=this.effects.filter(f=>now-f.at<(f.pairs.length===2?940:530));
    for(const f of this.effects)this.feedback(f);
    this.footer(end);
    if(age<455||now<this.lock)u.targets=[];
    else if(!this.left&&!this.overlay)this.modal('won');
    if(this.overlay)this.dialog();
    if(this.unsaved){
      round(this.c,70,top,250,28,14,'#932d22');
      label(this.c,this.L('本机保存失败，请留意存储空间','Save failed · check storage'),195,top+14,14,cream);
    }
  }
}

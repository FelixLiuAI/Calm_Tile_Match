import {TOTAL,owns} from '../jade.mjs';
import {DECKS} from '../decks.mjs';
import {dot,round,glow,grad} from '../butterfly-art.mjs';

const step=67,gold='#ffdc94',paper='#fff6dc';
const roadX=n=>195-102*Math.sin((n-1)*Math.PI/4);

// 地图只管理视口。最高开放关始终由首通数决定，重玩早期关卡不改变主线位置。
export class JourneyMap {
  constructor(ui){this.ui=ui;this.offset=0;}
  get top(){return this.ui.top+75;}
  get bottom(){return this.ui.bottom-76;}
  get span(){return Math.max(0,this.bottom-this.top-88);}
  inside(y){return y>=this.top&&y<=this.bottom;}
  shift(value){
    this.offset=Math.max(0,Math.min((TOTAL-1)*step-this.span,value));
    this.ui.targets=[];
  }
  scroll(dy){this.shift(this.offset+dy);}
  focus(n){this.shift((n-1)*step-this.span*.37);}
  draw(){
    const u=this.ui,{c,L,s,top:t,bottom:b}=u,count=s.best.length,current=Math.min(TOTAL,count+1);
    this.offset=Math.max(0,Math.min((TOTAL-1)*step-this.span,this.offset));
    const origin=this.bottom-44+this.offset,Y=n=>origin-(n-1)*step;
    const near=this.inside(Y(current))?current:Math.round(1+(this.offset+this.span*.5)/step);
    const lo=Math.max(1,Math.floor(this.offset/step)-1),hi=Math.min(TOTAL,Math.ceil((this.offset+this.span)/step)+3);
    u.bgPaint(t+277);
    c.save();c.beginPath();c.rect(0,this.top,390,this.bottom-this.top);c.clip();
    // 仅画视野内的一段山道。已走过的路铺金色，远处的路以青色收淡。
    const path=(end,width,ink)=>{
      if(end<=lo)return;
      c.beginPath();c.moveTo(roadX(lo),Y(lo));
      for(let k=lo*12+1;k<=end*12;k++)c.lineTo(roadX(k/12),Y(k/12));
      c.lineWidth=width;c.strokeStyle=ink;c.stroke();
    };
    c.lineCap=c.lineJoin='round';
    path(hi,19,'#062b327a');path(hi,13,'#8ab3a2');path(hi,10,'#517d77');
    path(Math.min(hi,current),12,'#f7cd80');path(Math.min(hi,current),7,'#c18e55');
    for(let i=lo;i<hi;i++)for(const f of [.33,.67])dot(c,roadX(i+f),Y(i+f),2,i<current?'#fff1bb':'#c7dcc5');
    for(let n=lo;n<=hi;n++){
      const x=roadX(n),y=Y(n),score=s.best[n-1],done=n<=count,active=n===current;
      const side=x<195?1:-1,r=active?29:24;
      if(active)glow(c,x,y,46+(u.motion?3*Math.sin(u.now*.003):0),'#ffe790cc');
      dot(c,x,y+4,r+2,'#092d37a8');
      dot(c,x,y,r+1,active?'#ffecaa':done?'#ffe3a2':'#b7d0c3');
      dot(c,x,y,r-1,active?'#b77835':done?'#10554c':'#38555e');
      dot(c,x,y-2,r-3,active?grad(c,y-r,r*2,'#fff4b9','#ffc258'):done?'#28846c':'#45656c');
      u.text(n,x,y-1,n>999?15:18,active?'#603619':done?paper:'#d9e5da',r*1.63);
      if(done){
        dot(c,x+17,y-17,9,gold);c.strokeStyle='#10554c';c.lineWidth=2;
        c.beginPath();c.moveTo(x+13,y-17);c.lineTo(x+16,y-14);c.lineTo(x+21,y-20);c.stroke();
      }else if(!active){
        round(c,x+12,y-25,9,12,4,'#34535b','#e4e6c9');
        round(c,x+10,y-20,13,9,2,'#e4e6c9');dot(c,x+16.5,y-16,1.5,'#34535b');
      }
      const deck=DECKS.find(d=>d.need===n&&!owns(s,d));
      const badge=active&&!done?(s.main?.level===n?L('继续闯关','Resume'):L('当前关','Play')):
        done?L('最佳 ','Best ')+score:deck?L('解锁','Unlock ')+u.deckName(deck):'';
      const w=active&&!done?94:122,bx=x+side*(r+11+w/2);
      if(badge){
        round(c,bx-w/2,y-15,w,30,15,active?'#9a4029':'#0b333ae8',active?gold:'#92b19d84');
        u.text(badge,bx,y,14,done&&!active?paper:gold,w-12);
      }
      // 节点完全进入视野才开放点击，避免滑动时误点工具栏下的半个节点。
      if(this.inside(y-30)&&this.inside(y+30)&&n<=current){
        const left=Math.min(x-30,bx-w/2),right=Math.max(x+30,bx+w/2);
        u.target((left+right)/2,y,right-left,60,'stage'+n,()=>u.enter('main',n));
      }
    }
    c.restore();
    c.fillStyle='#0a353bef';c.fillRect(0,0,390,this.top);c.fillRect(0,this.bottom,390,u.height-this.bottom);
    c.fillStyle='#f4d09f80';c.fillRect(0,this.top-1,390,1);c.fillRect(0,this.bottom,390,1);
    u.pill('back',L('‹ 返回','‹ Back'),53,t+33,80,()=>u.modal(null),false,40);
    u.text(L('闯关地图','Journey'),195,t+19,21,gold,172);
    u.text(L('已通关 ','Cleared ')+count+' / '+TOTAL,195,t+48,14,paper,179);
    u.pill('ranges',L('选区间','Jump'),337,t+33,82,()=>{this.group=Math.floor((near-1)/100);u.modal('ranges');},false,40);
    const visible=this.inside(Y(current)-30)&&this.inside(Y(current)+30);
    u.text(count===TOTAL?L('全部通关','All cleared'):L('上下滑动查看','Drag to explore'),82,b-35,14,'#c2e0cd',145);
    const action=visible?(count===TOTAL?L('重玩','Replay'):L('挑战','Play')):L('定位','Find');
    u.pill('locate',action+L('第 '+current+' 关',' stage '+current),264,b-35,218,()=>visible?u.enter('main',current):this.focus(current),true,47);
  }
  ranges(){
    const u=this.ui,{c,L}=u,y=u.top+(u.space-464)/2;
    u.text(L('快速定位','Jump to stages'),195,y+36,21,gold);
    u.text(L('选择百关区间','Select a range'),195,y+78,14);
    for(let i=0;i<Math.ceil(TOTAL/100);i++){
      const x=65+(i%5)*65,cy=y+119+Math.floor(i/5)*52,active=i===this.group;
      round(c,x-30,cy-23,60,46,10,active?'#ffe09b':'#10383d',active?gold:'#83a295');
      u.text(i*100+1+'–',x,cy-9,13,active?'#593112':paper,55);
      u.text(Math.min(TOTAL,i*100+100),x,cy+9,13,active?'#593112':paper,55);
      u.target(x,cy,60,46,'group'+i,()=>{this.group=i;u.targets=[];});
    }
    u.text(L('选择要查看的关卡段','View a section'),195,y+225,15,gold);
    for(let i=0;i<10;i++){
      const n=this.group*100+i*10+1;
      if(n>TOTAL)break;
      const x=65+(i%5)*65,cy=y+269+Math.floor(i/5)*54;
      round(c,x-30,cy-23,60,46,10,'#10383d','#83a295');
      u.text(n+'–',x,cy-9,13,paper,54);u.text(Math.min(n+9,TOTAL),x,cy+9,13,paper,54);
      u.target(x,cy,60,46,'range'+n,()=>{this.shift((n-1)*step);u.modal('map');});
    }
    u.text(L('定位不会解锁未通过的关卡','Viewing a section does not unlock it'),195,y+371,14,'#c2e0cd');
    u.pill('back',L('返回地图','Back to map'),195,y+420,250,()=>u.modal('map'));
  }
}

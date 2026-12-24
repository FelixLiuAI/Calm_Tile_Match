import {remaining,choices,WINGS} from '../butterfly.mjs';
import {grad,round,dot,glow,label,butterfly} from '../butterfly-art.mjs';
const gold='#ffdf90',cream='#fff6d7';
const clamp=p=>Math.max(0,Math.min(1,p));
const ease=p=>1-(1-clamp(p))**3;
const center=([a,b])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export function medallion(c,x,y,r){
  dot(c,x,y+3,r,'#072d32a8');
  round(c,x-r,y-r,r*2,r*2,r,grad(c,y-r,2*r,'#32736c','#0b383b'),'#edc77e');
  round(c,x-r+3,y-r+3,2*r-6,2*r-6,r-3,null,'#f7d98b49');
}

export class TileTable {
  begin(game){
    this.g=game;this.opened=null;this.until=0;this.mark=[];this.obstruction=null;this.effects=[];
    this.lock=0;this.overlay=null;this.ui.targets=[];this.ui.pointer=null;
    this.update();
  }
  update(keepTiles=false){
    this.free=new Set(choices(this.g.tiles).free.map(t=>t.id));
    this.left=remaining(this.g);
    this.stack=this.g.tiles.filter(t=>t.place==='board').sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);
    // 连点可能来自同一渲染帧。只保留位置不变的余牌，洗牌、撤销、过关都要等重绘。
    this.ui.targets=keepTiles?this.ui.targets.filter(t=>Number.isInteger(t.flight)&&this.g.tiles[t.flight]?.place==='board'):[];
  }
  say(message,ms=2000){this.message=message;this.until=(this.now||0)+ms;}
  target(x,y,w,h,key,action){
    this.ui.targets.push({x:x-w/2,y:y-h/2,w,h,flight:key,action});
  }
  modal(type){this.overlay=type;this.ui.targets=[];this.ui.pointer=null;}
  showObstruction(id,ids){
    if(!ids.length)return;
    // 遮盖优先。只有顶面露出后才提示两边，避免玩家误以为移走侧牌就能取牌。
    const covered=this.g.tiles[ids[0]].z>this.g.tiles[id].z;
    this.mark=ids;
    this.obstruction={id,ids,covered,at:this.now};
    this.say(covered?this.L('上面有牌，先移开高亮的上层牌','Covered · clear the highlighted tiles above')
      :this.L('左右被挡住了，先打通任意一侧','Blocked on both sides · free either side'),1800);
  }
  drawLocks(fx,elapsed){
    const c=this.c,{x,y,w,h}=this.positions[fx.id];
    const scale=Math.min(1.14,w/48),pop=this.motion?1+.16*Math.sin(Math.PI*clamp(elapsed/210)):1;
    const markers=fx.covered?[[x,y-h*.29]]:[[x-w*.5-1,y],[x+w*.5+1,y]];
    for(const [cx,cy] of markers){
      c.save();c.translate(cx,cy);c.scale(scale*pop,scale*pop);
      if(this.motion)c.globalAlpha=clamp((this.until-this.now)/240);
      glow(c,0,0,19,'#ffdc6bce');
      c.beginPath();c.moveTo(-4,0);c.lineTo(-4,-4);c.arc(0,-4,4,Math.PI,Math.PI*2);c.lineTo(4,0);
      c.strokeStyle='#713c14';c.lineWidth=4.5;c.stroke();
      c.strokeStyle='#fff3bf';c.lineWidth=2.6;c.stroke();
      round(c,-8,-2,16,12,3,grad(c,-2,12,'#ffe593','#f0a134'),'#844111');
      round(c,-6,-1,12,9,2,null,'#fff1ac');
      dot(c,0,3,1.8,'#783b16');round(c,-.9,3,1.8,4,1,'#783b16');
      c.restore();
    }
  }
  board(top,end,age){
    const u=this.ui,c=this.c,g=this.g;
    // 按整盘外框缩放，移去边缘后其余牌不跳位。高层最后绘制，点击倒序命中同一张牌。
    const xs=g.tiles.map(t=>t.x),ys=g.tiles.map(t=>t.y);
    const mx=(Math.max(...xs)+Math.min(...xs))/2,my=(Math.max(...ys)+Math.min(...ys))/2;
    const rows=(Math.max(...ys)-Math.min(...ys))/2+1,cols=(Math.max(...xs)-Math.min(...xs))/2+1;
    const pitch=Math.min(60,360/cols,(end-top-16)/rows/1.25);
    const w=pitch-2,h=pitch*1.25-4,mid=(top+end)/2;
    this.positionOf=t=>({x:198+(t.x-mx)*pitch/2-t.z*4,y:mid+(t.y-my)*pitch*.625-t.z*6+2,w,h,face:t.face});
    // 受阻提示和道具提示都使用描边，但只有点暗牌才震动。新操作替换 mark 后立即失效。
    const fx=this.obstruction?.ids===this.mark&&this.now<this.until?this.obstruction:null;
    const elapsed=fx?this.now-fx.at:0;
    const phase=clamp(elapsed/380);
    const shake=fx&&this.motion?Math.min(4,w*.085)*Math.sin(phase*Math.PI*5)*(1-phase)**1.4:0;
    this.positions=[];
    for(const t of this.stack){
      const {x,y}=this.positions[t.id]=this.positionOf(t);
      const selected=g.selected===t.id,mark=this.mark.includes(t.id)&&this.now<this.until;
      const p=ease((age-(t.y-my+7)*10-t.z*44)/260);
      if(!p)continue;
      c.save();c.translate(x+(195-x)*(1-p)*.42,y+30*(1-p)-(selected?5:0));
      // 只偏移绘制位置。命中、选中和消除动画仍使用棋盘原坐标。
      if(mark&&shake){
        if(fx.covered)c.translate(0,-shake);
        else c.translate(Math.sign(t.x-g.tiles[fx.id].x)*shake,0);
      }
      if(p<1){c.globalAlpha=p;c.scale(.72+.28*p,.72+.28*p);}
      if(selected)glow(c,0,0,w,'#ffcc40bf');
      this.tile(t.face,0,0,w,h,this.free.has(t.id),selected?'#ffb700':mark?'#ff9034':null);
      if(selected){
        dot(c,w*.36,-h*.37,8,'#e87a16');
        c.strokeStyle='#fff9dd';c.lineWidth=2;c.beginPath();c.moveTo(w*.36-4,-h*.37);c.lineTo(w*.36-1,-h*.37+3);c.lineTo(w*.36+4,-h*.37-3);c.stroke();
      }
      c.restore();
      this.target(x,y+1,pitch,h+5,t.id,()=>this.pick(t.id));
    }
    if(fx)this.drawLocks(fx,elapsed);
  }
  feedback(fx){
    const c=this.c,age=this.now-fx.at,color=WINGS[(this.g.level-1)%10];
    const from=center(fx.pairs[0]);
    if(fx.pairs[1]&&age>145&&age<610){
      const to=center(fx.pairs[1]),p=clamp((age-145)/410);
      const x=from.x+(to.x-from.x)*p,y=from.y+(to.y-from.y)*p-44*Math.sin(p*Math.PI);
      glow(c,x,y,46,'#ffdb52aa');butterfly(c,x,y,26,color,age/28);
    }
    fx.pairs.forEach((pair,i)=>{
      const elapsed=age-i*410;
      if(elapsed>530)return;
      const p=clamp(elapsed/235),q=ease(p),dest=center(pair);
      if(p<1)for(const [j,t] of pair.entries()){
        const s=1+.08*Math.sin(p*Math.PI)-.97*p**3;
        c.save();c.globalAlpha=1-p**4;c.translate(t.x+(dest.x-t.x)*q,t.y+(dest.y-t.y)*q-19*Math.sin(p*Math.PI));
        c.rotate((j?1:-1)*.22*Math.sin(p*Math.PI));c.scale(s,s);
        this.tile(t.face,0,0,t.w,t.h,true,i?'#ffa837':'#ffcd50');c.restore();
      }
      if(elapsed<135)return;
      const b=clamp((elapsed-135)/395);
      c.save();c.globalAlpha=1-b*b;
      glow(c,dest.x,dest.y,43,'#ffda7ec4');
      for(let k=0;k<10;k++){
        const a=k*2.4,r=(13+k%4*8)*ease(b);
        dot(c,dest.x+r*Math.cos(a),dest.y+r*Math.sin(a)+10*b,b<1?2*(1-b):0,k%2?gold:cream);
      }
      c.shadowColor='#143724';c.shadowBlur=6;
      label(c,'+'+(i?200:fx.points),dest.x,dest.y-29*b,23,cream);
      c.restore();
    });
  }
}

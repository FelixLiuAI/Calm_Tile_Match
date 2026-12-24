// 两端共用同一条时间线。坐标是牌的中心点，时长单位为毫秒；这里不改变牌局或奖励。
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-clamp(t))**3;
const smooth=t=>{const q=clamp(t);return q*q*(3-2*q);};
const mix=(a,b,p)=>a+(b-a)*p;
export const MATCH_MS=400;
export const LAST_MS=660;
export function pairFrame(source,mate,finish,elapsed){
  const last=!!finish,duration=last?LAST_MS:MATCH_MS;
  // 普通消除占用配对槽及其右方的空位，左侧已存的牌一直可见。
  const x=finish?finish.x:mate.x+mate.w*1.06,y=finish?finish.y:mate.y+mate.h*.46;
  const approach=last?212:140,impact=last?292:196;
  const travel=smooth(elapsed/approach),arc=Math.sin(Math.PI*travel);
  const close=smooth((elapsed-approach)/(impact-approach));
  const vanish=clamp((elapsed-impact)/(last?104:76));
  const size=last?1.2:1;
  const tiles=[mate,source].map((r,i)=>{
    const side=i?1:-1;
    // 两张牌相碰后再收缩，让玩家看清消掉的是哪一对。
    const offset=mate.w*size*(.64-.16*close)*(1-ease(vanish));
    const cx=mix(r.x+r.w/2,x+side*offset,travel)+side*arc*9;
    const cy=mix(r.y+r.h/2,y,travel)-arc*(i?24:8)-vanish*5;
    const w=mix(r.w,mate.w*size,travel),h=mix(r.h,mate.h*size,travel);
    return {x:cx-w/2,y:cy-h/2,w,h,alpha:1-vanish**2,scale:1+.055*close-.94*smooth(vanish),angle:side*(.12*travel*(1-close)+.14*vanish)};
  });
  return {x,y,tiles,duration,progress:clamp((elapsed-impact)/(duration-impact)),slide:smooth((elapsed-impact)/135)};
}
// 一道渐细的金线留在牌后方，取样范围只覆盖最近 54 毫秒，避免遮挡整条牌路。
export function drawFlight(c,sample,elapsed,duration,accent){
  if(elapsed<=0||elapsed>=duration+54)return;
  c.save();
  let prev;
  for(let i=0;i<=9;i++){
    const t=elapsed-(9-i)*6;
    if(t<0||t>duration)continue;
    const r=sample(t),x=r.x+r.w/2,y=r.y+r.h/2;
    if(prev){
      c.globalAlpha=.065*i;c.strokeStyle=accent?'#ffcb71':'#aee8d2';
      c.lineWidth=i*.63;c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(x,y);c.stroke();
      if(i%3===0){c.fillStyle='#fff0b6';gleam(c,x+5*Math.sin(i),y,4);}
    }
    prev={x,y};
  }
  c.restore();
}
function gleam(c,x,y,r){
  c.beginPath();c.moveTo(x,y-r);
  for(const [dx,dy] of [[.67,0],[0,1],[-.67,0],[0,-1]])c.quadraticCurveTo(x,y,x+r*dx,y+r*dy);
  c.fill();
}
function petal(c,x,y,angle,r,ink){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);c.fillStyle=ink;
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.96,-.5,-.54,-1.4,0,-1.1);
  c.bezierCurveTo(.54,-1.4,.96,-.5,0,0);c.fill();
  c.fillStyle='#fff9d78c';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.5,-.38,-.2,-.88);c.fill();
  c.restore();
}
// 花心与金屑只在相碰处出现。按时间计算旋转和落势，低帧率跳帧不累积粒子。
export function drawMatch(c,frame,last,accent=false){
  const p=frame.progress;
  if(p<=0||p>=1)return;
  c.save();c.translate(frame.x,frame.y);
  const rise=ease(p*1.75),fade=1-smooth((p-.48)/.52),flash=Math.sin(Math.PI*clamp(p*1.65));
  const radius=last?98:accent?58:46;
  const glow=c.createRadialGradient?.(0,0,0,0,0,radius*.69);
  if(glow){
    glow.addColorStop(0,'#fff5b5c7');glow.addColorStop(1,'#f8ac4600');
    c.globalAlpha=.75*flash;c.fillStyle=glow;c.fillRect(-radius,-radius,radius*2,radius*2);
  }
  c.globalAlpha=fade*rise;
  if(!last){
    // 碰牌迸出的玉片先快后慢，落下时翻面；高连击增加细金边碎片。
    for(let i=0;i<(accent?10:7);i++){
      const a=i*2.4+1.4,d=(22+i%4*10)*ease(p);
      c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d*.78+26*p*p-9*rise);
      c.rotate(a+p*(i%2?5:-6));c.scale(.4+.6*Math.abs(Math.cos(a+p*5)),1);
      c.fillStyle=i%3?'#fff8dc':'#98e3ca';
      c.beginPath();c.moveTo(-3,-5);c.lineTo(4,-2);c.lineTo(1,5);c.lineTo(-3,3);c.fill();
      c.fillStyle='#edba6b';c.fillRect(-3,-2,1,5);c.restore();
    }
  }
  if(last){
    // 收尾用一朵五瓣梅，开花后花瓣分离，亮点围绕花蕊散开。
    const drift=smooth((p-.51)/.49);
    for(let i=0;i<5;i++){
      const a=2*i*Math.PI/5+.33*rise;
      petal(c,Math.sin(a)*drift*16,-Math.cos(a)*drift*16,a+drift*.35,(19+10*rise)*(1-.4*drift),i%2?'#ffd1b3':'#f79a88');
    }
    c.fillStyle='#fff3ad';
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9;gleam(c,Math.cos(a)*9,Math.sin(a)*9,3.4);}
  }
  const count=last?12:accent?8:6;
  for(let i=0;i<count;i++){
    const a=2*Math.PI*(i+.16)/count;
    const distance=radius*(.64+.35*((i*7)%5)/4)*(1-(1-p)**2.6);
    const dx=Math.cos(a)*distance,dy=Math.sin(a)*distance*(last?.74:.6)-11*rise+21*p*p;
    if(i%2)petal(c,dx,dy,a+3*p,(last?10:7)*(1-p*.42),i%4===1?'#ffbc9d':'#ffe1a2');
    else{c.fillStyle='#ffedac';gleam(c,dx,dy,3+5*Math.sin(p*Math.PI));}
  }
  c.fillStyle='#fffde3';gleam(c,0,0,flash*(last?30:23));
  c.restore();
}

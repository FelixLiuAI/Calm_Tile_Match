import {drawBamboo} from './face-canvas.mjs';
// 蝶舞牌桌按 390 逻辑宽度绘制。远山、楼阁、花枝只绘入静态底图，动画帧单画飞蝶与花瓣。
import {random} from './core.mjs';
export function round(c,x,y,w,h,r,ink,line=null){
  r=Math.min(r,w/2,h/2);
  c.beginPath();c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(ink){c.fillStyle=ink;c.fill();}
  if(line){c.strokeStyle=line;c.lineWidth=1;c.stroke();}
}
export function grad(c,y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
}
export function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
export function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#ffe39b00');dot(c,x,y,r,g);
}
export function label(c,s,x,y,size,color,max=370,weight=600){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font=weight+' '+size+'px "PingFang SC","Microsoft Yahei",sans-serif';
  c.fillText(s,x,y,max);
}
function stroke(c,points,color,w=1){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
}
export function butterfly(c,x,y,r,color,phase=0){
  c.save();c.translate(x,y);c.scale(r/25,r/25);c.rotate(-.13);
  for(const sign of [-1,1]){
    c.save();c.scale(sign*(.84+.16*Math.cos(phase)),1);
    c.beginPath();c.moveTo(0,1);c.bezierCurveTo(0,-11,18,-24,26,-21);
    c.bezierCurveTo(27,-8,22,-2,13,1);c.bezierCurveTo(28,5,15,16,12,19);
    c.bezierCurveTo(4,17,0,8,0,1);
    c.fillStyle='#432e43';c.fill();c.strokeStyle='#ffdf95';c.lineWidth=1.4;c.stroke();
    c.beginPath();c.moveTo(1,0);c.bezierCurveTo(5,-10,15,-17,23,-18);c.bezierCurveTo(19,-4,16,-2,1,0);
    c.moveTo(2,2);c.bezierCurveTo(20,-1,20,6,11,15);c.bezierCurveTo(6,13,4,9,2,2);
    c.fillStyle=grad(c,-17,33,color,'#fff0a6',color);c.fill();
    stroke(c,[[1,1],[13,-7],[22,-16]],'#6c372bb0',.9);
    stroke(c,[[2,2],[10,7],[12,15]],'#6c372bb0',.9);
    for(const [a,b] of [[20,-6],[17,-4],[16,9],[14,12]])dot(c,a,b,1.15,'#fff8ce');
    stroke(c,[[0,-4],[3,-13],[7,-17]],'#ffdd8c',1.2);dot(c,7,-17,1.4,'#fff3c5');
    c.restore();
  }
  round(c,-1.65,-7,3.3,19,2,'#3c2132','#ffdc80');dot(c,0,-8,2.1,'#ffde92');c.restore();
}
function blossom(c,x,y,r,angle,light){
  c.save();c.translate(x,y);c.rotate(angle);
  for(let j=0;j<5;j++){
    c.rotate(Math.PI*.4);c.fillStyle=light?'#fff3db':'#f7a5a3';
    c.beginPath();c.ellipse(0,-r*.54,r*.39,r*.57,0,0,7);c.fill();
    dot(c,0,-r*.26,r*.21,light?'#ffaca6':'#df6b78');
  }
  dot(c,0,0,r*.23,'#ffdc7d');c.restore();
}
function branch(c,x,y,mirror,seed){
  const rng=random(seed);
  c.save();c.translate(x,y);c.scale(mirror,1);c.lineCap='round';
  for(const arm of [
    [[-9,0],[13,18],[46,26],[77,48],[103,53]],
    [[-6,32],[14,56],[38,64],[49,85]],
    [[15,20],[41,17],[67,2]],
    [[44,27],[62,46],[62,62],[81,76]],
    [[12,56],[19,89],[35,111]]]){
    for(let i=1;i<arm.length;i++){
      const [a,b]=arm[i-1],[x,y]=arm[i];
      stroke(c,[[a,b],[x,y]],'#482934',Math.max(1,6-i*1.4));
      for(let j=0;j<5;j++){
        const d=rng();blossom(c,a+(x-a)*d+rng()*14-7,b+(y-b)*d+rng()*18-9,2+rng()*4,rng()*4,rng()>.65);
      }
    }
  }
  c.restore();
}
function tower(c,x,y){
  c.save();c.translate(x,y);
  stroke(c,[[0,-65],[0,0]],'#213f46',1.4);
  for(let i=0;i<4;i++){
    const w=9+i*4,h=-49+i*13;
    c.fillStyle='#17494a';c.fillRect(-w*.62,h,w*1.24,15);
    for(let j=-1;j<=1;j++)c.fillStyle='#ffca78',c.fillRect(j*4-1,h+4,2,6);
    c.beginPath();c.moveTo(-w,h-3);c.quadraticCurveTo(-w*.55,h,0,h-9);
    c.quadraticCurveTo(w*.55,h,w,h-3);c.lineTo(w-4,h+2);c.lineTo(4-w,h+2);c.fillStyle='#153a41';c.fill();
    stroke(c,[[-w,h-3],[4-w,h],[w-4,h],[w,h-3]],'#e4ad65',1);
  }
  c.restore();
}
export function backdrop(c,H,base,night){
  const rng=random(864);
  c.fillStyle=grad(c,0,base,night?'#101d3a':'#104559',night?'#23395a':'#387987',night?'#877095':'#e4bd90');c.fillRect(0,0,390,H);
  const x=301,y=base-58;
  glow(c,x,y,72,'#ffe6a39c');dot(c,x,y,26,night?'#fff2ca':'#ffdd8e');
  for(let k=0;k<4;k++){
    const floor=base-42+k*18;
    c.beginPath();c.moveTo(-1,H);
    let rough=0;
    for(let x=0;x<=392;x+=2){
      rough=rough*.8+(rng()-.5)*4;
      const rise=18*Math.sin(x*.036+k*4)+8*Math.cos(x*.059+k)+rough;
      c.lineTo(x,floor+rise);
    }
    c.lineTo(392,H);c.fillStyle=(night?['#48547780','#364666aa','#223855','#142c47']:['#78a8a67f','#487f83ae','#286669','#124d52'])[k];c.fill();
    if(k===1)tower(c,328,base-19);
  }
  for(let i=0;i<7;i++){
    const x=rng()*380,y=base-76+rng()*52;
    round(c,x,y,15+45*rng(),1,1,'#fff6d93d');
  }
  for(const [x,y,w] of [[74,base-66,7],[89,base-75,4],[61,base-77,5]])
    stroke(c,[[x-w,y-2],[x-2,y-1],[x,y+1],[x+2,y-1],[x+w,y-3]],'#213a46',1.3);
  branch(c,0,base-166,1,7);branch(c,390,base-188,-1,19);
  // 棋盘中心留出干净的亮区，纹样只沿边缘。
  c.fillStyle=grad(c,base-26,36,'#0c383900',night?'#162e44':'#114943');
  c.fillRect(0,base-26,390,H-base+26);
  const fade=c.createRadialGradient(195,H*.55,15,195,H*.57,H*.65);
  fade.addColorStop(0,night?'#205b78':'#247562');fade.addColorStop(1,night?'#091c33':'#062d30');
  c.fillStyle=fade;c.fillRect(0,base+10,390,H);
  c.fillStyle=grad(c,base+10,48,night?'#162e44':'#114943',night?'#162e4400':'#11494300');
  c.fillRect(0,base+10,390,48);
  for(let i=0;i<380;i++){
    const x=rng()*390,y=base+rng()*(H-base);
    c.fillStyle='#fff3ad0a';c.fillRect(x,y,2+rng()*6,.7);
  }
  for(const d of [0,390]){
    for(let i=0;i<12;i++){
      c.save();c.translate(d+(d?-1:1)*rng()*19,H-50-rng()*170);
      c.rotate((d?-1:1)*rng()*1.8);
      c.beginPath();c.ellipse(0,0,4,28,0,0,7);c.fillStyle='#a1d79812';c.fill();c.restore();
    }
  }
}
// 牌背为青玉夹层。暗牌保留图案对比度，顶部棱线用于区分同色叠牌。
export function tileArt(c,image,w,h,bright,accent,flower){
  c.save();
  const x=-w/2,y=-h/2,r=Math.min(7,w*.115),lip=w*.12;
  round(c,x+1,y+lip+2,w,h,r,'#041a2190');
  round(c,x,y+lip,w,h,r,bright?'#457f68':'#284f4c','#0d413d');
  round(c,x,y+lip*.59,w,h,r,bright?'#92bea0':'#557c70');
  round(c,x,y+lip*.3,w,h,r,bright?'#cbb987':'#72877c');
  round(c,x,y,w,h,r,grad(c,y,h,'#fffef6',flower?'#ffecb5':'#f4edda'),accent||'#e3d8b9');
  c.drawImage(image,x+1,y+1,w-2,h-2);
  if(!bright)round(c,x,y,w,h,r,'#15393687');
  if(flower||accent){
    c.lineWidth=2.3;c.strokeStyle=accent||'#e29d32';c.stroke();
    round(c,x+3,y+3,w-6,h-6,r-2,null,accent?'#fff4b5':'#e6a24b');
  }
  c.restore();
}
export function toolIcon(c,kind,x,y){
  c.save();c.translate(x,y);c.lineWidth=2.6;c.lineCap='round';c.lineJoin='round';const ink='#fcdfa2';
  c.strokeStyle=ink;c.fillStyle=ink;
  if(kind==='undo'){
    c.beginPath();c.moveTo(-13,-4);c.lineTo(4,-4);c.bezierCurveTo(18,-4,16,11,1,11);c.lineTo(-4,11);c.stroke();
    stroke(c,[[-5,-11],[-13,-4],[-5,3]],ink,2.6);
  }else if(kind==='shuffle'){
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(-13,8*d);c.bezierCurveTo(-2,8*d,-3,-8*d,12,-8*d);c.stroke();
      stroke(c,[[7,-13*d],[12,-8*d],[7,-3*d]],ink,2.6);
    }
  }else{
    c.beginPath();c.arc(0,-4,8,2.25,7.18);c.lineTo(4,8);c.lineTo(-4,8);c.closePath();c.stroke();
    stroke(c,[[-3,12],[3,12]],ink,2.6);
    for(let i=0;i<5;i++){
      const a=i*Math.PI/4;stroke(c,[[Math.cos(a)*12,-4-Math.sin(a)*12],[Math.cos(a)*15,-4-Math.sin(a)*15]],ink,2);
    }
  }
  c.restore();
}

// 蝶舞小屏专用图案。二条纵向、三条三角、六条双列、八条中间斜排，靠轮廓区分，不依赖色觉。
export function flightFace(canvas,face){
  canvas.width=144;canvas.height=184;
  const c=canvas.getContext('2d');
  c.lineCap='round';
  if(face==='dot1'){
    c.translate(72,92);
    for(const [r,col] of [[55,'#164d60'],[50,'#f0c862'],[47,'#116c64']])dot(c,0,0,r,col);
    for(let i=0;i<12;i++){
      c.rotate(Math.PI/6);
      c.beginPath();c.ellipse(0,-32,5,11,0,0,Math.PI*2);c.fillStyle='#ffedb9';c.fill();
    }
    dot(c,0,0,21,'#ffdc81');dot(c,0,0,17,'#c7362b');dot(c,-4,-5,6,'#ffe394');
    return canvas;
  }
  drawBamboo(c,face);
  return canvas;
}

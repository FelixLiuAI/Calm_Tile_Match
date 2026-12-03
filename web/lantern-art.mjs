import { sampleLanternMotion } from './lantern-motion.mjs';
function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function glow(c,x,y,r,alpha){c.save();for(let k=4;k>0;k--){c.globalAlpha=alpha*(5-k)*.035;c.fillStyle='#ffc66a';c.beginPath();c.arc(x,y,r*k/3,0,Math.PI*2);c.fill();}c.restore();}
// 春节朱红纸灯、铜座和暖木石板。所有尺寸按格宽缩放，H5 与微信共用，不依赖图片网络。
function lamp(c,x,y,s,light,source){
 c.save();c.translate(x,y);glow(c,0,0,s*.42,light);
 if(source){
  c.strokeStyle='#c39449';c.lineWidth=s*.025;c.beginPath();c.arc(0,0,s*.235,0,Math.PI*2);c.stroke();
  c.fillStyle='#7e432b';c.beginPath();c.ellipse(0,s*.13,s*.2,s*.08,0,0,Math.PI*2);c.fill();
  c.fillStyle='#d9ac69';c.fillRect(-s*.15,s*.1,s*.3,s*.035);
  c.fillStyle='#ef9c50';c.beginPath();c.moveTo(0,-s*.27);c.bezierCurveTo(s*.25,-s*.05,s*.18,s*.12,0,s*.1);c.bezierCurveTo(-s*.18,s*.12,-s*.13,-s*.06,0,-s*.27);c.fill();
  c.fillStyle='#fff1bc';c.beginPath();c.ellipse(0,0,s*.045,s*.09,0,0,Math.PI*2);c.fill();
 }else{
  c.strokeStyle='#bfa17b';c.lineWidth=s*.018;c.beginPath();c.moveTo(0,-s*.32);c.lineTo(0,-s*.23);c.stroke();
  const fill=c.createLinearGradient(-s*.2,0,s*.2,0);fill.addColorStop(0,light>.1?'#bd1628':'#824840');fill.addColorStop(.45,light>.1?'#ef4337':'#b77b6b');fill.addColorStop(1,light>.1?'#b51c28':'#885047');c.fillStyle=fill;
  c.beginPath();c.ellipse(0,0,s*.2,s*.235,0,0,Math.PI*2);c.fill();
  c.strokeStyle=light>.1?'#ffd27c':'#c9a184';c.lineWidth=s*.012;
  for(const a of [.075,.15]){c.beginPath();c.ellipse(0,0,s*a,s*.235,0,0,Math.PI*2);c.stroke();}
  c.fillStyle='#bd8b3e';rounded(c,-s*.115,-s*.26,s*.23,s*.04,s*.01);c.fill();rounded(c,-s*.115,s*.22,s*.23,s*.04,s*.01);c.fill();
  c.beginPath();c.moveTo(0,s*.26);c.lineTo(0,s*.37);c.stroke();for(let k=-2;k<=2;k++){c.beginPath();c.moveTo(k*s*.022,s*.34);c.lineTo(k*s*.03,s*.43);c.stroke();}
  c.save();c.globalAlpha=light*.38;c.fillStyle='#ffb366';c.beginPath();c.ellipse(0,0,s*.055,s*.13,0,0,Math.PI*2);c.fill();c.restore();
 }
 c.restore();
}
export function drawLanternBoard(c,x,y,width,view,hint=null,options={}){
 const {level,masks}=view,n=level.size,cell=width/n;
 const frame=sampleLanternMotion(view,options.motion,options.now||0,options.reduced);
 c.save();c.translate(x,y);rounded(c,0,0,width,width,cell*.17);c.clip();
 const base=c.createLinearGradient(0,0,width,width);base.addColorStop(0,'#bd926c');base.addColorStop(1,'#956a48');c.fillStyle=base;c.fillRect(0,0,width,width);
 for(let i=0;i<masks.length;i++){
  const cx=(i%n+.5)*cell,cy=(Math.floor(i/n)+.5)*cell,light=frame.light[i],mask=masks[i],goal=level.goals.includes(i),r=cell*.12;
  if(!mask){
   c.strokeStyle='#7f382421';c.lineWidth=1;rounded(c,cx-cell*.44,cy-cell*.44,cell*.88,cell*.88,r);c.stroke();
   // 空白石板用细枝纹理弱化，不与可旋转道路争夺注意力。
   c.save();c.translate(cx,cy);c.rotate((i%4)*Math.PI/2);c.strokeStyle='#8e462d40';c.lineWidth=cell*.015;c.beginPath();c.moveTo(-cell*.13,cell*.13);c.quadraticCurveTo(0,0,cell*.09,-cell*.12);c.stroke();
   for(const k of [-1,1]){c.beginPath();c.ellipse(k*cell*.045,-cell*.025,cell*.055,cell*.022,k*.7,0,Math.PI*2);c.stroke();}c.restore();continue;
  }
  c.fillStyle='#62371965';rounded(c,cx-cell*.46,cy-cell*.44+cell*.045,cell*.92,cell*.89,r);c.fill();
  const stone=c.createLinearGradient(cx,cy-cell*.45,cx,cy+cell*.45);stone.addColorStop(0,'#f2dcb9');stone.addColorStop(.14,'#dfbf96');stone.addColorStop(1,'#bd916a');c.fillStyle=stone;rounded(c,cx-cell*.45,cy-cell*.45,cell*.9,cell*.88,r);c.fill();
  c.strokeStyle='#fff1c080';c.lineWidth=cell*.012;c.stroke();
  if(light>0){c.save();c.globalAlpha=light*.13;c.fillStyle='#f4b46b';c.fill();c.restore();}
  c.save();c.translate(cx,cy);if(frame.index===i)c.rotate(frame.angle);
  const road=(bits,color,line)=>{c.strokeStyle=color;c.lineWidth=line;c.lineCap='round';c.lineJoin='round';c.beginPath();for(const [bit,dx,dy]of [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]])if(bits&bit){c.moveTo(0,0);c.lineTo(dx*cell*.5,dy*cell*.5);}c.stroke();};
  road(mask,'#875d40',cell*.19);road(mask,'#b7a087',cell*.115);road(mask,'#e5d6be',cell*.034);
  if(light>0){c.save();c.globalAlpha=light;road(mask,'#946541',cell*.15);c.shadowColor='#ffd48b';c.shadowBlur=cell*.11;road(mask,'#eebd75',cell*.075);c.shadowBlur=0;road(mask,'#ffedbd',cell*.025);c.restore();}
  if(i!==0&&!goal){c.fillStyle=light>.5?'#ffdf9e':'#d6b68e';c.beginPath();c.arc(0,0,cell*.035,0,Math.PI*2);c.fill();}
  c.restore();
  if(i===0||goal)lamp(c,cx,cy,cell,light,i===0);
  if(hint?.index===i){
   c.strokeStyle='#f5dfaa';c.lineWidth=cell*.025;rounded(c,cx-cell*.41,cy-cell*.41,cell*.82,cell*.8,r);c.stroke();
   c.save();c.setLineDash?.([cell*.04,cell*.04]);c.strokeStyle='#fff1c9';c.lineWidth=cell*.025;for(const [bit,dx,dy]of [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]])if(hint.mask&bit){c.beginPath();c.moveTo(cx+dx*cell*.22,cy+dy*cell*.22);c.lineTo(cx+dx*cell*.41,cy+dy*cell*.41);c.stroke();}c.restore();
  }
 }
 for(const spark of frame.sparks){if(spark.p<=0||spark.p>=1)continue;const cx=(spark.index%n+.5)*cell,cy=(Math.floor(spark.index/n)+.5)*cell;c.save();c.globalAlpha=1-spark.p;c.fillStyle='#ffe3a4';for(let j=0;j<8;j++){const a=j*Math.PI/4,dist=cell*(.22+spark.p*.35);c.beginPath();c.arc(cx+Math.cos(a)*dist,cy+Math.sin(a)*dist,cell*.015,0,Math.PI*2);c.fill();}c.restore();}
 if(frame.victory>0&&frame.victory<1){c.save();c.globalAlpha=Math.sin(frame.victory*Math.PI)*.65;c.strokeStyle='#eac895';c.lineWidth=cell*.025;rounded(c,4,4,width-8,width-8,cell*.16);c.stroke();c.restore();}
 c.strokeStyle='#d8ad6e';c.lineWidth=2;rounded(c,1,1,width-2,width-2,cell*.17);c.stroke();c.restore();return frame.active;
}

// 八幅旅行画片共用矢量构图。画片数决定可见景物，动画只依赖传入时间。
const palettes=[
 ['#9ccac2','#fff3cf','#557e76','#2c625c','#f6bb69'],
 ['#262950','#b96a58','#583854','#281f3b','#ffd77a'],
 ['#6baf9e','#e8f1c8','#387e68','#104539','#fff3ae'],
 ['#762e47','#f7b28d','#8d4841','#4d202b','#ffde99'],
 ['#84aabc','#ffe4a5','#cb7954','#874638','#f7c354'],
 ['#102446','#6d92b3','#33506a','#162d46','#fff0bb'],
 ['#acbed4','#fff4e8','#889cae','#395466','#f89566'],
 ['#ecac85','#ffe3a4','#827c63','#423d39','#fff2c2']
];
export function drawPanorama(c,x,y,w,h,index,pieces,time=0){
 const [sky,light,ridge,ink,gold]=palettes[index],night=[1,3,5].includes(index),snow=index===6,desert=index===4;
 c.save();c.translate(x,y);c.scale(w/390,h/230);c.beginPath();c.rect(0,0,390,230);c.clip();
 const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h);};
 const oval=(x,y,w,h,f,a=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill();};
 const line=(pts,f,l=0)=>{c.beginPath();for(const [i,[x,y]]of pts.entries())i?c.lineTo(x,y):c.moveTo(x,y);if(l){c.lineWidth=l;c.strokeStyle=f;c.stroke();}else{c.closePath();c.fillStyle=f;c.fill();}};
 const wash=(a,b)=>{const g=c.createLinearGradient(0,0,0,215);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
 rect(0,0,390,230,wash(sky,light));
 const sun=262-index*8,alt=67+Math.sin(time/2300)*3;
 for(const [r,color]of [[50,gold+'21'],[39,gold+'66'],[33,gold]])oval(sun,alt,r,r,color);
 if(night)for(let i=0;i<52;i++)oval(i*83%390,i*i*19%99,1,.9,'#fff2bd9d');
 for(let k=0;k<4;k++)oval(((time/85+156*k)%560)-80,46+k*17,56+5*k,1.6,'#fffcea66');
 if(pieces>=1){
  for(let j=0;j<3;j++){
   const pts=[[0,160]];
   for(let i=0;i<=26;i++){
    const v=Math.sin(i*.74+j*4+index)+.48*Math.cos(i*1.6+j);
    pts.push([15*i,103+j*16+v*(desert?11:21)]);
   }
   c.globalAlpha=.28+j*.25;line([...pts,[390,161]],j===2?ink:ridge);
   if(snow)line(pts.slice(1),'#fff',3);
  }
  c.globalAlpha=1;
 }
 rect(0,151,390,79,wash(light,ink));
 for(let i=0;i<36;i++){
  const yy=154+i*37%74;
  rect(i*79%390+Math.sin(time/1170+i)*6,yy,12+i%13,.9,'#fff9db54');
  if(i<18)oval(sun+Math.sin(time/530+i)*5,152+i*4,4+i*.93,.8,gold+'a8');
 }
 if(pieces>=2){
  line([[0,141],[126,157],[28,171],[0,190]],ink);
  for(let i=0;i<6;i++){
   const a=5+i*11,b=8+i*11;
   line([[a,159],[a+7,b]],ink,2.8);
   for(let j=0;j<7;j++)oval(a+(j%2?15:-3),b+j*12,14,3.3,snow?'#f9fbeb':index===3?'#c35557':ink,j%2?-.56:.67);
  }
 }
 if(pieces>=3){
  const q=120+Math.sin(time/3800)*37;
  line([[q-29,181],[q+25,181],[q+14,188],[q-15,188]],ink);
  line([[q-5,179],[q-5,152],[q+15,177]],'#fff0bd');
  oval(q,192,25,1.2,'#eadcbc75');
 }
 if(pieces>=4){
  const layers=index===1||desert?3:1;
  line([[250,169],[314,145],[390,140],[390,183]],ink);
  for(let j=0;j<layers;j++){
   const base=150-j*21,r=38-j*6;
   rect(324-r*.59,base-27,1.18*r,30,index===3?'#a93131':ink);
   for(let a=-1;a<=1;a++)rect(321+a*10,base-17,6,13,gold);
   const roof=[[324-r,base-27],[324-r*.66,base-24],[324,base-43],[324+r*.66,base-24],[324+r,base-27],[324+r*.77,base-17],[324-r*.77,base-17]];
   line(roof,ink);line(roof.slice(0,5),snow?'white':gold,1.5);
  }
 }
 if(pieces>=5){
  const arch=[];
  for(let i=0;i<=16;i++){const a=i/16;arch.push([175+180*a,183-36*Math.sin(a*Math.PI)]);}
  line(arch,ink,9);line(arch.map(([x,y])=>[x,y-12]),gold,2);
  for(const [x,y]of arch)rect(x,y-14,2,14,ink);
  if(index===7)for(const x of [187,255,337])rect(x,x===255?116:134,20,35,ink);
 }
 if(pieces>=6){
  for(let i=0;i<20;i++){
   const x=(i*71+time/105)%410,y=(i*59+time/(snow?35:91))%222;
   oval(x,y,snow?1.8:3.1,snow?1.8:1.4,snow?'#fff':night?'#ffe9a5':'#ffcfad',i+time/1200);
  }
  if(index===5)for(let i=0;i<6;i++)oval(17+i*25,210-i%2*10,19,5,'#538977');
 }
 if(index===1||index===3){
  for(let i=0;i<Math.min(pieces,5);i++){
   const x=30+i*78,y=26+Math.sin(i*.8)*14;
   rect(x,0,1,y,'#eac994');oval(x,y,10,14,'#cf3f32');oval(x,y,5,11,'#ffb751');rect(x-1,y+12,2,11,gold);
  }
 }
 if(pieces<6){
  for(let i=0;i<6;i++)rect(94+34*i,214,29,5,i<pieces?gold:'#fff7e344');
 }
 c.restore();
}

import {drawOperaPortrait,drawOperaStage} from './opera-art.mjs';
import {drawPortrait} from './profile-art.mjs';
export function drawJourneyArt(c,x,y,w,h,row,time=0){
 if(row.cast){
  c.save();c.translate(x,y);drawOperaStage(c,w,h);
  for(const [slot,i] of [0,3,6,7].entries()){
   const a=slot*.23+.06;
   c.globalAlpha=row.cast[slot]?1:.23;
   drawOperaPortrait(c,i,w*a,h*(.12+Math.sin(time/500+slot)*.016),w*.19,h*.74);
  }
  c.restore();return;
 }
 const p=row.panorama;
 drawPanorama(c,x,y,w,h,p.i,p.pieces,time);
 c.save();c.translate(x+w*.035,y+h*.61+Math.sin(time/790)*2);
 drawPortrait(c,'bamboo','panda',h*.31);c.restore();
}

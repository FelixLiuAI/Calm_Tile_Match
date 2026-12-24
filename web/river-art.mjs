// 夜游画面用 360 × 180 的画幅绘制。传入时间 0 时保留完整静帧，无随机数或后台计时器。
function oval(c,x,y,w,h,ink){
 c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function line(c,x,y,X,Y,color,size=1){
 c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient?.(x,y,0,x,y,r);
 if(!g)return;
 g.addColorStop(0,color);g.addColorStop(1,'#ffc56300');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function gradient(c,y,h,inks){
 const g=c.createLinearGradient(0,y,0,h+y);
 inks.forEach((ink,i)=>g.addColorStop(i/(inks.length-1),ink));
 c.fillStyle=g;c.fillRect(0,y,360,h);
}
export function lantern(c,x,y,k,angle=0){
 c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle);
 line(c,0,4,0,10,'#ffc361',1.5);
 oval(c,0,0,7.5,6.7,'#ad3131');oval(c,0,-.6,6.9,6,'#ff7438');
 oval(c,0,-.4,4.5,6,'#ffac43');oval(c,0,-.5,2.1,5.8,'#fff5a0');
 for(const i of [-1,1])line(c,-3,i*6.2,3,i*6.2,'#ffda70',1.6);
 c.restore();
}
function roof(c,x,y,w){
 c.fillStyle='#163047';c.beginPath();c.moveTo(x-w,y-3);
 c.quadraticCurveTo(x-w*.46,y-1,x,y-12);
 c.quadraticCurveTo(x+w*.46,y-1,x+w,y-3);
 c.lineTo(x+w*.74,y+1);c.lineTo(x-w*.74,y+1);c.fill();
 c.lineWidth=.8;c.strokeStyle='#ecb074';c.beginPath();c.moveTo(x-w,y-3);
 c.quadraticCurveTo(x,y+3,x+w,y-3);c.stroke();
}
function house(c,x,y,w,stories){
 for(let i=0;i<stories;i++){
  const a=w-i*2,b=y-13*i;
  c.fillStyle='#3b3441';c.fillRect(x-a*.65,b-14,a*1.3,15);
  for(let j=-2;j<=2;j++)if((i+j+x)%4){
   c.fillStyle=j%2?'#fcab4b':'#ffe598';c.fillRect(x+j*a*.24-a*.07,b-10,a*.14,7);
  }
  roof(c,x,b-12,a);
 }
}
function fireworks(c,x,y,r,time,phase){
 const p=time?(time/2600+phase)%1:.54,rad=r*(1-(1-p)**3);
 c.save();c.globalAlpha=Math.min(1,p*6,3*(1-p));
 for(let i=0;i<26;i++){
  const a=2*Math.PI*i/26,dx=Math.sin(a)*rad*(i%2?.72:1),dy=Math.cos(a)*rad*.8;
  line(c,x+dx*.63,y+dy*.63+p*p*9,x+dx,y+dy+p*p*16,i%2?'#ffac8b':'#ffe077',1);
  oval(c,x+dx,y+dy+p*p*16,1,1,'#fff5ca');
 }
 c.restore();
}
export function drawRiver(c,x,y,w,h,count,time=0,arrival=1){
 // 高屏只延展天空和水面，月亮、灯笼和亭台维持等比。
 c.save();c.translate(x,y);
 const extra=Math.max(0,h-w/2),dy=extra*.32;
 const deep=180+(extra-dy)*360/w;
 if(extra){
  c.fillStyle='#10233e';c.fillRect(0,0,w,dy+1);
  for(const i of [0,1,6,7])line(c,(18+i*46)*w/360,0,(18+i*46)*w/360,dy+1,'#be8448');
  for(let i=0;i<extra/6;i++)oval(c,(47*i)%w,(13*i)%dy,.65,.65,'#ffe398');
 }
 c.translate(0,dy);c.scale(w/360,Math.min(h/180,w/360));c.beginPath();c.rect(0,0,360,deep);c.clip();
 const t=time/1000;
 gradient(c,0,106,['#10233e','#225071','#51838b','#efad7d']);
 for(let i=0;i<48;i++)oval(c,i*91%360,i*41%75,.45+.25*Math.cos(i+t),.7,'#fff4bc');
 glow(c,245,42,53,'#fff4afbc');oval(c,245,42,20,20,'#ffe29c');oval(c,244,41,18,18,'#fff2bf');
 for(let i=0;i<9;i++)oval(c,224+6*i+8*Math.sin(t*.2),50+(i%3)*1.5,23,1,'#ffeec849');
 for(let j=0;j<3;j++){
  c.beginPath();c.moveTo(-5,105);
  for(let u=-5;u<367;u+=3)c.lineTo(u,71+j*10+11*Math.sin(u*.043+j*3)+Math.cos(u*.113)*3);
  c.lineTo(367,106);c.lineTo(-5,106);c.fillStyle=['#3658738c','#225069','#15374c'][j];c.fill();
 }
 if(count>=10){fireworks(c,167,39,33,time,.2);fireworks(c,307,31,26,time,.75);}
 for(const [a,b,d] of [[0,30,2],[36,23,1],[68,24,4],[96,19,1],[273,17,1],[304,27,2],[341,28,1],[361,16,3]])house(c,a,104,b,d);
 line(c,68,42,68,31,'#ebb479',1.5);oval(c,68,32,1.7,1.7,'#ffd999');
 gradient(c,105,deep-105,['#407987','#1f536a','#0b293f']);
 for(let i=0;i<128;i++){
  const u=(i*107)%360,v=106+(i*37%73)*(deep-107)/73;
  line(c,u,v,u+4+7*Math.sin(i+t),v,'#b4e2ce40',.8);
 }
 for(let i=0;i<60;i++){
  const u=[42,68,95,245,303,332][i%6],v=106+(i%6===3?i:i%31)*(deep-106)/74;
  const r=2+7*(.5+.5*Math.sin(i+t*1.6));
  line(c,u-r+4*Math.cos(i),v,u+r,v,i%6===3?'#ffe397ba':'#ffb25781',1.3);
 }
 // 桥洞留出水面，第三盏才挂起一排灯。
 c.beginPath();c.moveTo(75,106);c.quadraticCurveTo(161,59,246,106);c.lineTo(203,106);
 c.bezierCurveTo(198,81,124,81,119,106);c.fillStyle='#172b3e';c.fill();
 for(let i=0;i<=16;i++){
  const a=i/16,u=75+a*171,v=106-94*a*(1-a);
  line(c,u,v,u,v-6,'#5d4651',2);
  if(i)line(c,u-11,100-94*(a-1/16)*(1-a+1/16),u,v-6,'#d99766',1.4);
  if(count>=3&&i%2){glow(c,u,v,13,'#ffc44c9e');lantern(c,u,v,.57,.14*Math.sin(t+i));}
 }
 if(count>=6){
  const a=175+24*Math.sin(.35*t),b=127+(deep-180)*.23+1.1*Math.sin(1.5*t);
  c.save();c.translate(a,b);
  oval(c,0,3,35,2,'#ffe4826b');c.fillStyle='#291e2a';c.beginPath();c.moveTo(-36,-8);c.quadraticCurveTo(0,0,36,-9);c.lineTo(24,0);c.lineTo(-24,0);c.fill();
  house(c,0,-5,21,1);lantern(c,19,-13,.6);line(c,-27,-11,-42,4,'#402d3e',2);c.restore();
 }
 for(let i=0;i<count;i++){
  const a=[106,264,36,215,136,303,62,177,327,236][i]+4*Math.sin(t*.7+i);
  const b=106+([142,131,119,149,121,150,151,158,121,116][i]-106)*(deep-106)/74+Math.sin(t*1.7+i);
  const k=Math.min(1.36,(b-80)/70);
  c.save();
  if(i===count-1&&arrival<1){
    c.translate((180-a)*(1-arrival)**2,28*(1-arrival)**2-7*Math.sin(arrival*Math.PI));
    c.globalAlpha=Math.min(1,arrival*4);
  }
  glow(c,a,b,24*k,'#ffad4acf');oval(c,a,b+5,13*k,1.1,'#ffc47796');
  for(let j=-2;j<=2;j++){c.save();c.translate(a,b);c.rotate(j*.63);oval(c,0,-5*k,k*3,k*6,j%2?'#ff9471':'#ffbd80');c.restore();}
  oval(c,a,b-6*k,k*3,k*5,'#fffbba');c.restore();
 }
 for(let i=0;i<8;i++){
  const a=18+i*46,b=12+12*Math.sin(i*.8);
  if(i>1&&i<6)continue;
  line(c,a,0,a,b,'#be8448');glow(c,a,b,23,'#fc7b4380');lantern(c,a,b,i%2?.8:1.2,.12*Math.sin(t+i));
 }
 c.restore();
}

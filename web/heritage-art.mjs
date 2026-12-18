import { drawOperaStage } from './opera-art.mjs';
// 轻国风共享画稿：山水、竹影、折枝梅和回纹均为自绘路径。
// 山水底图静态缓存，月亮与枝条单独缓存后仅改变位置；装饰不参与点击或游戏状态。
export function drawLandscape(c,width,height,theme='jade',ornaments=true) {
  if(theme==='opera'){drawOperaStage(c,width,height);return;}
  const colors={night:['#223856','#111d34','#99bada'],maple:['#904d40','#372023','#e9ae67'],jade:['#34594e','#172e2c','#99ad91'],plum:['#655567','#302d40','#ba9fae'],blue:['#426272','#203746','#9ab9bd']}[theme]||['#34594e','#172e2c','#99ad91'];
  c.save();c.scale(width/390,height/780);
  const g=c.createLinearGradient(0,0,240,780);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);c.fillStyle=g;c.fillRect(0,0,390,780);
  const path=(fn,color)=>{c.beginPath();fn();c.closePath();c.fillStyle=color;c.fill();};

  if(theme==='night'||theme==='maple'){
    const night=theme==='night';
    c.globalAlpha=night?.48:.27;
    for(let i=0;i<(night?46:18);i++){
      c.fillStyle=night?'#ffefc8':i%2?'#ffb257':'#ff8052';
      c.beginPath();c.ellipse((i*157)%390,(i*i*29)%385,night?1:10,night?1:4,i*.63,0,Math.PI*2);c.fill();
    }
  }
  // 远山留出中部的字与牌面，用三层半透明山脊表现水墨远近。
  for(let layer=0;layer<3;layer++){
    const base=540+layer*65;c.globalAlpha=.09+layer*.035;
    path(()=>{c.moveTo(-15,base+20);c.bezierCurveTo(25,base-30,47,base-80,84,base-69);c.bezierCurveTo(119,base-55,129,base+2,162,base-18);c.bezierCurveTo(192,base-41,202,base-115,244,base-99);c.bezierCurveTo(280,base-88,285,base-38,314,base-47);c.bezierCurveTo(342,base-64,365,base-4,405,base-19);c.lineTo(405,780);c.lineTo(-15,780);},layer===0?'#d8e0c7':layer===1?colors[2]:'#071e24');
  }
  c.globalAlpha=.12;c.strokeStyle='#dce1cb';c.lineWidth=1;
  for(let i=0;i<10;i++){const y=642+i*9;c.beginPath();c.moveTo(60+i*6,y);c.bezierCurveTo(160,y-4,240,y+5,340-i*9,y);c.stroke();}
  // 纤维纹理固定分布，不使用每帧随机噪点。
  c.globalAlpha=.025;c.strokeStyle='#fff4d8';for(let i=0;i<210;i++){const x=(i*97)%390,y=(i*137)%780;c.beginPath();c.moveTo(x,y);c.lineTo(x+2+(i%4),y+.5);c.stroke();}
  // 下角荷叶与细水线，控制高度，避免遮住道具栏。
  if(theme==='blue'){c.globalAlpha=.16;for(const [x,y,rx]of [[340,738,32],[375,713,40]]){c.save();c.translate(x,y);c.scale(1,.35);c.fillStyle='#c9dcca';c.beginPath();c.arc(0,0,rx,.15,Math.PI*1.9);c.lineTo(0,0);c.fill();c.restore();}}
  c.restore();
  if(ornaments){c.save();c.scale(width/390,width/390);c.translate(222,height/width*390*140/780-72);drawMoon(c);c.restore();c.save();c.scale(width/390,height/780);drawBranch(c,theme);c.restore();}
}
// 独立透明画层：暖金月色和低饱和胭脂红，避免亮黄/正红破坏紫藤底色。
export function drawMoon(c) {
  c.save();
  for(const [r,alpha]of [[65,.025],[59,.035],[53,.055]]){c.globalAlpha=alpha;c.fillStyle='#f2d892';c.beginPath();c.arc(72,72,r,0,Math.PI*2);c.fill();}
  c.globalAlpha=.92;const g=c.createLinearGradient(39,32,110,115);g.addColorStop(0,'#f7e6b0');g.addColorStop(.55,'#e9cd8b');g.addColorStop(1,'#caa66b');c.fillStyle=g;c.beginPath();c.arc(72,72,44,0,Math.PI*2);c.fill();
  c.globalAlpha=.065;c.fillStyle='#9e865d';for(const [x,y,r]of [[56,54,13],[83,84,17],[58,94,7]]){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  c.globalAlpha=.2;c.strokeStyle='#f6e4ac';c.lineWidth=.7;c.beginPath();c.arc(72,72,51,0,Math.PI*2);c.stroke();c.restore();
}
export function drawBranch(c,theme='jade') {
  c.save();
  const path=(fn,color)=>{c.beginPath();fn();c.closePath();c.fillStyle=color;c.fill();};
  const leaf=(x,y,a,len,color)=>{c.save();c.translate(x,y);c.rotate(a);path(()=>{c.moveTo(0,0);c.quadraticCurveTo(-7,-len*.5,0,-len);c.quadraticCurveTo(9,-len*.4,0,0);},color);c.restore();};
  c.globalAlpha=.46;
  if(theme==='plum') {
    c.strokeStyle='#b2948d';c.lineWidth=2.5;c.beginPath();c.moveTo(-10,80);c.bezierCurveTo(40,95,64,44,106,46);c.stroke();
    for(const [x,y]of [[24,83],[48,72],[70,55],[96,47],[54,42]]){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;c.globalAlpha=.88;c.fillStyle=i%2?'#c87279':'#b35e6c';c.beginPath();c.arc(x+Math.cos(a)*4,y+Math.sin(a)*4,3,0,Math.PI*2);c.fill();}c.globalAlpha=.85;c.fillStyle='#e8c998';c.fillRect(x-1,y-1,2,2);}
  } else {
    for(let stalk=0;stalk<3;stalk++){
      const x=12+stalk*22;c.strokeStyle='#afc2a0';c.lineWidth=2.5-stalk*.4;c.beginPath();c.moveTo(x,215-stalk*25);c.quadraticCurveTo(x+6,90,x+27,-12);c.stroke();
      for(let i=0;i<4;i++){const y=40+i*34-stalk*9;c.lineWidth=1;c.beginPath();c.moveTo(x+7,y);c.lineTo(x+15,y+2);c.stroke();leaf(x+13,y,-.9,28,'#b2c5a4');leaf(x+13,y,.8,36,'#b2c5a4');leaf(x+17,y+4,1.4,25,'#b2c5a4');}
    }
  }
  c.restore();
}
export function ambientPose(milliseconds,enabled=true) {
  if(!enabled)return {moonX:0,moonY:0,branchAngle:0};
  return {moonX:Math.sin(milliseconds/17000*Math.PI*2)*1.5,moonY:Math.sin(milliseconds/12000*Math.PI*2)*3.5,branchAngle:Math.sin(milliseconds/9000*Math.PI*2)*.018};
}
export function drawScrollCorners(c,x,y,w,h,color='#c7ae78') {
  c.save();c.strokeStyle=color;c.lineWidth=1;
  for(const [px,py,sx,sy]of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){c.beginPath();c.moveTo(px+sx*20,py);c.lineTo(px,py);c.lineTo(px,py+sy*20);c.moveTo(px+sx*14,py+sy*5);c.lineTo(px+sx*5,py+sy*5);c.lineTo(px+sx*5,py+sy*14);c.stroke();}
  c.restore();
}
export function drawSeal(c,text,x,y,size=40) {
  c.save();c.translate(x+size/2,y+size/2);c.rotate(-.065);c.fillStyle='#a95243';c.fillRect(-size/2,-size/2,size,size);c.strokeStyle='#f5dfbd';c.lineWidth=1;c.strokeRect(-size/2+3,-size/2+3,size-6,size-6);c.fillStyle='#fff0d2';c.textAlign='center';c.textBaseline='middle';c.font=`${size*.36}px serif`;
  const letters=Array.from(text);if(letters.length===2){c.fillText(letters[0],0,-size*.19);c.fillText(letters[1],0,size*.19);}else {c.font=`${size*.25}px serif`;c.fillText(text,0,0);}c.restore();
}
// 叶片与水波取代硬质彩屑；调用者控制时长及减少动态效果设置。
export function drawPetals(c,x,y,p,kind='match') {
  c.save();c.globalAlpha=Math.max(0,1-p);const n=kind==='match'?6:14;
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n,dist=(kind==='match'?40:110)*p;c.save();c.translate(x+Math.cos(a)*dist,y+Math.sin(a)*dist*.5+(kind==='match'?-10:65)*p*p);c.rotate(a+p*2);c.fillStyle=['#dfc793','#b7c7a2','#cfb4c5'][i%3];c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(0,-5,7,0);c.quadraticCurveTo(1,5,-5,0);c.fill();c.restore();}
  c.strokeStyle='#dfc793';c.lineWidth=1.5;c.beginPath();c.arc(x,y,8+p*(kind==='match'?32:65),0,Math.PI*2);c.stroke();c.restore();
}

// 七景画卷：同一矢量画稿供 H5 和微信使用，无外部图片或字体。
export function drawGarden(c,x,y,w,h,days=0){
  c.save();c.translate(x,y);c.scale(w/330,h/174);
  c.fillStyle='#e7e8d8';c.fillRect(0,0,330,174);
  c.fillStyle='#d3dfcf';c.beginPath();c.moveTo(0,115);c.quadraticCurveTo(65,15,137,100);c.quadraticCurveTo(220,4,330,90);c.lineTo(330,174);c.lineTo(0,174);c.fill();
  c.strokeStyle='#f9f2d8';c.lineWidth=12;c.beginPath();c.moveTo(-10,150);c.bezierCurveTo(110,165,200,75,340,100);c.stroke();
  const spots=[[28,112],[73,128],[119,100],[164,99],[210,68],[256,84],[300,57]];
  spots.forEach(([sx,sy],i)=>{const on=i<days;c.globalAlpha=on?1:.27;c.fillStyle=on?'#749575':'#a5afa0';c.beginPath();c.ellipse(sx,sy+20,20,6,0,0,Math.PI*2);c.fill();c.strokeStyle=on?'#6b7860':'#a5afa0';c.lineWidth=3;c.beginPath();c.moveTo(sx,sy+17);c.lineTo(sx,sy-13);c.stroke();
    c.fillStyle=on?['#617e61','#7b9772','#a56970','#739899','#a4815b','#a386a4','#a96b62'][i]:'#98a691';
    for(const [dx,dy,r]of [[-8,-7,11],[8,-9,12],[0,-19,12]]){c.beginPath();c.arc(sx+dx,sy+dy,r,0,Math.PI*2);c.fill();}
    c.fillStyle=on?'#f7e3a0':'#9ba38d';c.beginPath();c.arc(sx,sy-20,3,0,Math.PI*2);c.fill();
    c.globalAlpha=1;c.fillStyle=on?'#54704e':'#939c88';c.font='11px sans-serif';c.textAlign='center';c.fillText(String(i+1),sx,sy+37);
  });c.restore();
}

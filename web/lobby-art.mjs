import {drawRiver} from './river-art.mjs';
import {drawPanorama} from './panorama.mjs';
import {SCENES} from './voyage.mjs';
import { COLLECTIBLES } from './collection.mjs';
import { drawTreasure } from './collection-art.mjs';
import { faceCanvas } from './face-canvas.mjs';
import { portraitCanvas } from './profile-art.mjs';
import { operaArtRevision } from './opera-art.mjs';
import { lobbyTargets } from './lobby.mjs';

const TAU=Math.PI*2;
function path(c,points,col,width=0){
  c.beginPath();c.moveTo(...points[0]);
  for(const p of points.slice(1))p.length===2?c.lineTo(...p):c.quadraticCurveTo(...p);
  if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke();}
  else{c.closePath();c.fillStyle=col;c.fill();}
}
function oval(c,x,y,a,b,fill,angle=0){
  c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fillStyle=fill;c.fill();
}
function box(c,x,y,w,h,r,color){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=color;c.fill();
}
function gradient(c,y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function text(c,t,x,y,size,color,max,font='sans-serif'){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px '+font;
  const width=c.measureText(t).width;
  if(width>max)c.font=(size*max/width)+'px '+font;
  c.fillText(t,x,y);
}
const colors={
 night:['#223856','#14223a','#3b5475'],maple:['#733f35','#422c2b','#945948'],
 jade:['#143f38','#0e352f','#244f44'],blue:['#21475a','#153748','#355b6b'],
 plum:['#503e57','#392e45','#644a63'],opera:['#512a32','#381e26','#733c42']
};
// 光照与活动日期均用北京时间，切到后台再回来时按当前时段重新取色。
export function skyPeriod(now){
  const h=new Date(now+28800000).getUTCHours();
  return h<5||h>=19?'night':h<9?'dawn':h<16?'day':'dusk';
}
const skies={
 dawn:['#aacfc8','#fff1c6','#f6b577','#749b91','#b0cab3','#79aa9e'],
 day:['#b2d7cf','#fff1cd','#f6bd68','#568b80','#abc7b4','#88baaf'],
 dusk:['#e6c0ab','#ffdfae','#ed8654','#706d78','#c09b89','#af8d80'],
 night:['#192f50','#68859b','#ffe3a1','#314862','#597488','#466c7c']
};
const haze=['#a9c6ad','#83bdc2','#e4ada4','#a6c985','#efb65d','#d1e6ee','#5a759b','#cfabdf'];
const backdrop=(c,period,court,base,aspect,progress)=>{
 const [sky,light,sun,ridge,far,water]=skies[period],night=period==='night';
 c.lineJoin='round';c.lineCap='round';
 c.fillStyle=gradient(c,0,204,sky,light);c.fillRect(0,0,390,209);
 c.fillStyle=haze[court];c.globalAlpha=court===0?.04:.28;c.fillRect(0,0,390,205);c.globalAlpha=1;
 if(night)for(let i=0;i<42;i++)oval(c,(i*137)%390,(i*i*31)%135,1,.9,'#fff5d89c');
 // 日月保持正圆。短屏避让画卷入口，长屏的亭子和拱桥以岸线为锚点控制纵向比例。
 const radius=Math.min(42,Math.max(23,94*aspect-54));
 for(const [r,fill] of [[radius*1.5,sun+'18'],[radius*1.14,'#fff4bf66'],[radius,sun]])
  oval(c,aspect<.8?244:275,94,r,r/aspect,fill);
 for(const [x,y,w] of [[215,99,151],[193,89,86],[63,129,100],[110,154,169]])
  path(c,[[x,y],[x+w*.4,y-2],[x+w*.54,y-6,x+w*.73,y-3],[x+w,y],[x+w*.42,y+2]],night?'#cee2ec4a':'#fffeecaa');
 for(const [x,y,s] of [[148,64,1],[181,78,.72],[205,55,.56]])
  path(c,[[x,y],[x+8*s,y,x+11*s,y+6*s],[x+14*s,y-2*s,x+24*s,y-3*s]],night?'#f0e4be':'#435e52',1.65);
 path(c,[[0,139],[55,107],[82,121],[107,82],[113,89],[133,67],[156,101],[168,97],[219,151],[259,137],[295,155],[390,78],[390,202],[0,202]],far);
 path(c,[[0,81],[45,120],[77,117],[123,152],[164,170],[197,134],[210,139],[225,130],[270,163],[337,104],[354,118],[390,87],[390,205],[0,205]],ridge);
 c.fillStyle=gradient(c,131,68,light+'00',light+'c0');c.fillRect(0,131,390,68);
 path(c,[[0,116],[42,123,76,154],[105,180,191,192],[251,194],[287,174,319,151],[342,133,390,127],[390,213],[0,213]],night?'#2a4959':'#548679');
 c.fillStyle=gradient(c,198,148,water,base[2],base[0]);c.fillRect(0,198,390,152);
 for(let i=0;i<14;i++)oval(c,273+Math.sin(i*4)*8,202+i*4,30-i*1.4,.76,'#fff0bd66');
 for(const [x,y] of [[24,176],[130,190],[348,177],[154,193],[272,198],[56,178],[386,166],[363,175]]){
  const size=(207-y)/32;
  for(let i=0;i<3;i++){
   const r=(6+4*i)*size,top=y+i*9*size;
   path(c,[[x,top-12*size],[x-r,top+9*size],[x+r,top+9*size]],base[2]);
  }
 }
 path(c,[[0,171],[52,171,102,198],[137,209],[103,214],[0,217]],base[2]);
 path(c,[[246,219],[297,196,338,198],[390,175],[390,226]],base[2]);
 // 远处的飞檐和石拱桥属于底景，获得的画卷风物独立绘制在近景。
 const anchor=y=>{
  c.save();c.translate(0,y);c.scale(1,Math.min(1,1.12/aspect));c.translate(0,-y);
 };
 if(progress>=4){
 anchor(202);
 const roof=night?'#102e39':'#23594c';
 c.fillStyle=night?'#ffc76b':'#ecd39a';c.fillRect(308,178,37,23);
 for(let x=306;x<=348;x+=14)path(c,[[x,176],[x,202]],'#764531',3);
 path(c,[[327,142],[327,159]],'#794a32',2);
 path(c,[[285,164],[301,174,327,150],[352,173,368,164],[351,179],[303,179]],roof);
 path(c,[[292,171],[310,177,327,160],[344,177,361,171]],'#dca55f',1.5);
 path(c,[[297,202],[355,202]],'#613f32',4);
 for(const x of [301,353]){oval(c,x,183,4,5,'#bd4730');oval(c,x,183,2,4,'#ffa75b');}
 c.restore();}
 if(progress>=3){anchor(227);
 path(c,[[-5,251],[89,154,196,227],[181,227],[92,181,24,251]],'#e6c998');
 path(c,[[-5,232],[87,150,196,225]],'#774933',3);
 for(let i=1;i<8;i++){
  const t=i/8,x=-5+184*t+17*t*t,y=232-164*t+157*t*t;
  path(c,[[x,y-6],[x,y+10]],'#865338',3);
 }
 c.restore();}
 path(c,[[0,264],[63,252,130,296],[220,317],[390,249],[390,350],[0,350]],base[2]);
 path(c,[[0,282],[70,268,183,322],[334,302],[390,277],[390,350],[0,350]],base[0]);
 c.fillStyle=gradient(c,288,62,base[0]+'00',base[0]);c.fillRect(0,288,390,62);
};
function bamboo(c,time){
 c.save();c.translate(6,-4);c.rotate(.038*Math.sin(time/1850));
 for(let j=0;j<3;j++){
  c.save();c.translate(-15+j*16,0);c.rotate(j*.35-.78);
  const ink=['#285948cc','#214e42','#193f39'][j];
  path(c,[[0,-28],[12,52,4,126]],ink,2.3);
  for(let i=0;i<6;i++){
   const x=6,y=12+i*17,side=i%2?1:-1;
   path(c,[[x,y],[x+side*23,y-9,x+side*44,y]],ink,1.3);
   for(let k=0;k<3;k++){
    const bx=x+side*(13+k*9),by=y-4;
    c.save();c.translate(bx,by);c.rotate(-side*(.55+.35*(k%2)+.08*Math.sin(time/1220+i)));
    path(c,[[0,0],[-7,15,0,36],[6,14,0,0]],ink);c.restore();
   }
  }c.restore();
 }c.restore();
}
export function sceneItems(save){
 const {court,placed}=save.collection,owned=new Set(placed);
 return COLLECTIBLES.filter(d=>d.court===court&&owned.has(d.id));
}
function details(c,items,court,time,ratio,progress,age,winter){
 // 画中远景随收集进度显现。新风物从小到大落在岸边，动画只影响绘制。
 if(progress<8){
  c.save();c.globalAlpha=.47*(8-progress)/8;
  const rise=4*Math.sin(time/4200);
  c.fillStyle=gradient(c,127+rise,98,'#fffde700','#fffde7','#fffde700');
  c.fillRect(0,127+rise,390,98);c.restore();
 }
 if(!court&&!progress){
  // 初始只有远景飞鸟。青竹随第一件收藏出现。
  for(const [x,y] of [[43,60],[62,55]])path(c,[[x-6,y-2],[x,y-2,x+1,y+2],[x+3,y-2,x+8,y-2]],'#325747aa',1.35);
 }
 if(court||items.some(t=>t.slot===0)){
   c.save();c.scale(1,Math.min(1.1,1/ratio)*(.12+.88*Math.min(1,age/820)));
   bamboo(c,time);c.restore();
 }
 if(winter||court===3||court===4){
  for(let i=0;i<19;i++){
   const y=(time/66+i*43)%295;
   oval(c,(i*61+33+18*Math.sin(y/27+i))%390,y,winter?1.8:3.7,1.7,winter?'#fffefaac':court===3?'#fcb1a4':'#e9ac4c',i+y/29);
  }
 }
 for(let j=0;j<21;j++){
  const x=(j*97)%389+Math.sin(time/1450+j)*6,y=210+(j*17)%74;
  oval(c,x,y,6+j%5*3,.7,'#fff2cc73');
 }
 const dense=court>=3&&court<=6;
 for(const item of items){
  const i=item.slot,n=Number(item.id.slice(9))-1;
  const fish=n===6||n===13;
  const phase=(time+2400)%12000;
  const jump=fish&&phase<1150?Math.sin(phase/1150*Math.PI):0;
  const col=i%4,row=Math.floor(i/4),size=dense?39:!court?36:49;
  if(n===0)continue;
  const x=fish?192+32*Math.sin(time/2800):!court?[0,53,262,359,36,101,0,324][i]:[28,108,278,355][col]+(row%2?10:0);
  const y=fish?228:!court?[0,185,218,262,271,259,0,275][i]:202+row*(dense?41:59)+Math.sin(col*8)*6;
  const h=size/Math.max(.85,ratio);
  oval(c,x,y+3,size*.42,3.3,'#0c2b2b43');
  c.save();c.translate(x,y-jump*23);c.rotate(fish?-.28*jump:n===0?.04*Math.sin(time/1200):0);
  if(age<1100){
   const t=Math.min(1,age/960),scale=.06+.94*(1-(1-t)**3)+.11*Math.sin(t*Math.PI);
   c.scale(scale,scale);oval(c,0,-h*.45,28,25/ratio,'#fff1ba88');
  }
  if([1,11,22,55,60,66,70].includes(n))oval(c,0,-h*.56,24,23/ratio,'#fff2ac55');
  c.scale(1,h/size);drawTreasure(c,n,-size/2,-size,size);c.restore();
  if(fish)oval(c,x,y+3,14+jump*11,1.1,'#ecf2d98c');
 }
 if(court===2||court===5||items.some(d=>d.id==='treasure-17')){
  for(let i=0;i<10;i++){
   const t=(time/82+i*47)%291,x=(i*61+16*Math.sin(t/25+i))%390;
   oval(c,x,t,3.9,1.9,court===5?'#fff4ed':'#d26a62',t/13+i);
  }
 }
}
function icon(c,i,x,y){
 c.save();c.translate(x,y);c.strokeStyle='#ffdf9b';c.lineWidth=2.1;c.lineJoin='round';c.lineCap='round';
 const stroke=pts=>path(c,pts,'#ffdf9b',2);
 if(i===0){
  stroke([[-14,-9],[-5,-13],[5,-8],[14,-12],[14,9],[5,13],[-5,8],[-14,12],[-14,-9]]);
  stroke([[-5,-13],[-5,8]]);stroke([[5,-8],[5,13]]);
  oval(c,0,0,3,3,'#ed8767');
 }else if(i===1){
  c.strokeRect(-12,-10,24,22);stroke([[-12,-4],[12,-4]]);
  for(const dx of [-6,6])stroke([[dx,-13],[dx,-7]]);
  stroke([[-5,4],[-1,7],[6,0]]);
 }else if(i===2){
  c.strokeRect(-13,-5,26,6);c.strokeRect(-10,1,20,11);stroke([[0,-5],[0,11]]);
  stroke([[0,-5],[-12,-5,-9,-11],[-6,-16,0,-5],[6,-16,9,-11],[12,-5,0,-5]]);
 }else{
  for(const dx of [-11,3])for(const dy of [-11,3])c.strokeRect(dx,dy,8,8);
 }c.restore();
}
function gear(c,x,y){
 const pts=[];
 for(let i=0;i<32;i++){const a=i*TAU/32,r=i%4<2?14:11;pts.push([x+r*Math.cos(a),y+r*Math.sin(a)]);}
 path(c,[...pts,pts[0]],'#ffecc6',1.8);
 c.strokeStyle='#ffecc6';c.lineWidth=2;c.beginPath();c.arc(x,y,4.5,0,TAU);c.stroke();
}
const faces={
 classic:['green','red','dot1'],botanical:['dot1','dot5','bam3'],tea:['dot3','dot1','bam3'],
 opera:['dot1','dot4','bam2'],animals:['dot2','dot1','dot3'],porcelain:['dot2','dot1','dot4'],
 lanterns:['dot5','dot4','dot6'],seal:['dot1','dot2','dot3']
};
export function lobbyFaces(deck){return faces[deck]||faces.classic;}

// 复用一张静态山水画布和当前三张牌，切换画卷、佩戴或时段后才重新绘制底图。
export function createLobbyPainter(create){
 let bg,avatar,tiles,bgKey,avatarKey,tilesKey,placedKey,items,arrivedAt;
 return function paint(c,layout,view,save,now,time,tr,dpr=1){
  const {top,nav,bar,playY,playH,tip,sceneY,sceneH}=layout;
  const s=save.settings,profile=save.localProfile;
  const base=save.voyage?.night?colors.night:colors[s.deck==='opera'&&s.operaStage?'opera':s.theme]||colors.jade;
  const regions=lobbyTargets(layout,view,tr),period=base===colors.night?'night':base===colors.maple?'dusk':skyPeriod(now),court=save.collection.court;
  const ratio=sceneH/350;
  const selection=court+':'+save.collection.placed.join(',');
  if(placedKey!==selection){
    arrivedAt=placedKey&&time?time:-5000;
    items=sceneItems(save);placedKey=selection;
  }
  const progress=items.length,age=time?Math.max(0,time-arrivedAt):5000;
  const nextKey=[base[0],period,court,sceneH,dpr,progress].join('/');
  if(nextKey!==bgKey){
    bg=bg||create();bg.width=Math.ceil(390*dpr);bg.height=Math.ceil(sceneH*dpr);
    const ctx=bg.getContext('2d');ctx.setTransform(bg.width/390,0,0,bg.height/350,0,0);
    backdrop(ctx,period,court,base,ratio,progress);bgKey=nextKey;
  }
  const person=profile.avatar+':'+profile.frame;
  if(avatarKey!==person){avatar=portraitCanvas(profile.avatar,profile.frame,create);avatarKey=person;}
  const key=s.deck+':'+s.face+':'+operaArtRevision();
  if(tilesKey!==key){
    tiles=lobbyFaces(s.deck).map(f=>faceCanvas(f,s.deck==='classic'?s.face:s.deck,create));
    tilesKey=key;
  }
  c.save();c.fillStyle=base[0];c.fillRect(0,0,390,nav+bar);
  const mid=(top+sceneY)/2;
  oval(c,38,mid,22,22,'#f9dca1');c.drawImage(avatar,13,mid-25,50,50);
  if(profile.frame==='opera'){
   const a=time/930;
   for(const offset of [0,Math.PI])oval(c,38+22*Math.cos(a+offset),mid+22*Math.sin(a+offset),3,3,'#ffe8a2');
  }
  gear(c,352,mid);text(c,tr('悠悠闯关乐'),195,mid,25,'#ffedc7',246,'serif');
  const painted=save.voyage?.scene??-1;
  if(painted>=0||save.voyage?.night){
   if(save.voyage.night){
    const height=sceneH*.79;
    drawRiver(c,0,sceneY,390,height,save.voyage.river.length,time);
   }
   else drawPanorama(c,0,sceneY,390,sceneH*.79,painted,6,time);
   c.fillStyle=gradient(c,sceneY+sceneH*.53,sceneH*.26,'#00000000',base[0]);
   c.fillRect(0,sceneY+sceneH*.53,390,sceneH*.47);
   box(c,13,sceneY+14,116,36,18,'#19332fc9');
   text(c,tr(save.voyage.night?'灯河夜游':SCENES[painted][0]),71,sceneY+32,14,'#ffdf92',105);
  }else{
  c.drawImage(bg,0,sceneY,390,sceneH);
  c.save();c.translate(0,sceneY);c.scale(1,ratio);c.beginPath();c.rect(0,0,390,350);c.clip();
  const month=new Date(now+28800000).getUTCMonth();
  details(c,items,court,time,ratio,progress,age,(!court&&[11,0,1].includes(month)));c.restore();
  }
  box(c,266,sceneY+14,109,36,18,'#13382fe8');
  text(c,tr('山水游记')+'  ›',320,sceneY+32,14,'#fff0c6',97);
  // 实际点击范围与牌及下方文字一致，三张牌共用换装操作。
  const scale=(layout.cards-24)/104,cy=tip-25-54*scale;
  const sway=Math.max(0,Math.sin(time/1150))**8;
  if(view.fresh)for(let j=0;j<10;j++)oval(c,195,cy,(93+2*j)*scale,(41+j)*scale,'#ffdf8409');
  box(c,147,tip-27,96,25,12,'#09272490');
  text(c,tr('换牌面')+'  ↻',195,tip-14,s.large?17:14,'#ffdf9e',84);
  if(view.fresh){
   box(c,251,tip-26,34,21,10,'#bc422b');text(c,tr('新'),268,tip-16,12,'#fffad6',30);
  }
  for(const i of [0,2,1]){
    c.save();c.translate(195+(i-1)*52*scale,cy+(i===1?-10:2)*scale-sway*4);
    c.scale(scale,scale);c.rotate((i-1)*(.28+sway*.05));
    for(const [dy,fill] of [[8,'#0e322c70'],[6,'#458568'],[3,'#c9b998'],[0,gradient(c,-37,74,'#fffdf4','#f5e8ca')]])
      box(c,-29,dy-37,58,74,7,fill);
    c.drawImage(tiles[i],-28,-36,56,72);
    if(view.fresh&&time){
      c.beginPath();c.rect(-28,-36,56,72);c.clip();
      const dx=(time%3300)/10-100-i*25;
      path(c,[[dx,-36],[dx+14,-36],[dx-12,36],[dx-26,36]],'#fff7b674');
    }
    c.restore();
  }
  text(c,view.goal.text+(view.goal.action==='play'?'':'  ›'),195,(tip+playY)/2+2,s.large?18:15,'#ffedc7',352);
  box(c,24,playY+4,342,playH,17,'#a26429');
  box(c,24,playY,342,playH,17,'#ffe5a6');
  box(c,26,playY+2,338,playH-4,15,gradient(c,playY,playH,'#ffe6a8','#ecbd6d'));
  text(c,view.play,195,playY+playH/2,24,'#4a2d15',314,'serif');
  c.fillStyle=base[1];c.fillRect(0,nav,390,bar);c.fillStyle='#ffe5b052';c.fillRect(0,nav,390,1);
  for(let i=0;i<4;i++){
   const r=regions[i+6],x=r.x+r.w/2;
   if(i){c.fillStyle='#efdcac38';c.fillRect(r.x,nav+bar/2-15,1,30);}
   icon(c,i,x,nav+bar/2-12);text(c,r.label,x,nav+bar/2+17,s.large?18:15,'#fff0cb',91);
   if(i===2&&view.dot)oval(c,x+14,nav+bar/2-23,4.5,4.5,'#ef674b');
  }
  c.restore();return regions;
 };
}

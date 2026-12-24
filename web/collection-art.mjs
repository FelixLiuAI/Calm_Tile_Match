import { COLLECTIBLES } from './collection.mjs';
import { FACES } from './level-format.mjs';
import {E,P,L,petal,leaf,plant,tea,animal,drawDeckFace} from './deck-art.mjs';
export {DECK_NAMES,deckFaceName,drawDeckFace} from './deck-art.mjs';
// 竹庭之后的四季风物使用同一套六十单位画布。复用牌面中的同类器物，轮廓和配色与名称对应。
function seasonalArt(c,n){
 const wood='#80583c',amber='#e4aa4b',jade='#527761',red='#b74536',cream='#fff3ce',snow='#f5fbff';
 const stamp=(draw,id)=>{c.save();c.translate(0,-6);c.scale(.415,.415);draw(c,id);c.restore();};
 const teaWare={32:14,40:7,45:4,51:15,53:2,58:17,62:11},plants={31:13,39:8,46:17,50:0};
 if(Object.hasOwn(teaWare,n)){stamp(tea,teaWare[n]);return;}
 if(Object.hasOwn(plants,n)){stamp(plant,plants[n]);return;}
 const line=(pts,color=wood,w=3)=>L(c,pts,color,w);
 const post=(x,y,bottom,color=wood,w=3)=>line([[x,y],[x,bottom]],color,w);
 const lantern=()=>{post(30,3,57,amber);E(c,30,28,19,20,n===55?'#a2dbed':red);E(c,30,28,11,20,n===55?snow:amber);for(const y of [9,47])line([[21,y],[39,y]],wood,4);};
 if(n%12===11){
  const color=({35:jade,47:amber,59:'#7d94a3',71:red})[n];
  for(const x of [10,50])post(x,22,54,wood,4);
  line([[5,54],[55,54]],wood,6);
  if(n===71)for(const x of [10,50])P(c,[[x,21],[30,20],[x,50]],red);
  if(n===59)P(c,[[12,24],[48,24],[48,51],[12,51]],amber);
  for(const y of n===47?[36,22]:[22]){
   P(c,[[1,y-3],[12,y-5],[30,y-18],[48,y-5],[59,y-3],[51,y+4],[9,y+4]],color);
   line([[2,y-3],[12,y-5],[30,y-18],[48,y-5],[58,y-3]],n===59?snow:cream,2);
  }
  if(n!==47)drawTreasure(c,22,17,23,25);
 }else if(n===24){
  for(const x of [16,39]){P(c,[[x-12,54],[x,6+x%7*3],[x+12,54]],jade);for(let j=0;j<3;j++)line([[x-4-j*2,26+j*10],[x,30+j*10],[x+4+j*2,26+j*10]],amber,2);}
 }else if(n===25||n===33){
  post(30,27,58,wood,4);
  if(n===33){E(c,30,26,25,25,wood);E(c,30,26,21,21,'#b4cec2');}
  for(let j=0;j<6;j++){c.save();c.translate(30,26);c.rotate(j*Math.PI/3);if(n===33)post(0,-24,0,wood,4);else P(c,[[0,0],[0,-25],[12,-20]],j%2?amber:red);c.restore();}
  E(c,30,26,5,5,wood);
 }else if(n===26){
  line([[26,56],[31,21],[39,8]],wood,5);for(let j=0;j<6;j++){const x=7+j*9;line([[35,12],[x,17],[x-3,39+j%3*6]],jade,2);leaf(c,x-2,39+j%3*6,13,.3);}
 }else if(n===27||n===65){
  const col=n===27?'#4a8191':red;
  P(c,[[30,4],[55,21],[30,43],[5,21]],col);P(c,[[30,4],[55,21],[30,21],[5,21],[30,43]],amber);
  line([[5,21],[55,21],[30,21],[30,43],[21,49],[33,57]],wood,1.5);
 }else if(n===28||n===49)stamp(animal,n===28?10:1);
 else if(n===29){for(let j=0;j<5;j++)line([[5,31+j*5],[53,24+j*5]],j%2?wood:amber,5);line([[15,30],[15,49],[45,45],[45,26]],jade,2);line([[13,7],[48,50]]);}
 else if(n===30)drawTreasure(c,5,0,0,58);
 else if(n===34||n===48){drawTreasure(c,20,0,0,59);if(n===48)for(const y of [7,20,33])line([[29-y*.5-9,y+12],[29,y],[39+y*.5,y+12]],snow,4);}
 else if(n===36||n===38){
  line([[29,56],[29,27],[12,13],[29,27],[46,10]],wood,5);
  for(const [x,y] of [[13,17],[44,13],[31,30],[14,36],[47,34]]){leaf(c,x,y,12,.9);if(n===36){E(c,x,y,12,12,jade);petal(c,x,y,6,4,amber);}else E(c,x,y,9,8,'#d3632d');}
 }else if(n===37||n===54){
  for(let x=6;x<60;x+=10)post(x,20,53,jade,5);
  for(const y of [28,47])line([[3,y],[57,y]],wood,4);
  if(n===37)for(let x=10;x<60;x+=18)petal(c,x,14+x%6,10,10,amber);
 }else if(n===41){line([[4,56],[10,8],[50,8],[56,56]],wood,5);for(const x of [19,41])post(x,9,43,jade,2);line([[15,44],[45,44]],red,5);}
 else if(n===42){post(30,5,56,amber,2);drawTreasure(c,6,0,0,58);E(c,27,30,10,9,red);}
 else if(n===43){for(const y of [45,38,29]){E(c,29,y,26,10,'#6d7880');E(c,29,y-4,26,10,'#cad2cb');}post(29,9,25);line([[29,10],[48,10],[48,5]]);}
 else if(n===44){for(const d of [-1,0,1]){c.save();c.translate(30,55);c.rotate(.42*d);post(0,-48,0,jade,2);for(let i=0;i<5;i++)E(c,i%2?3:-3,-43+i*5,4,6,amber);c.restore();}}
 else if(n===52){line([[15,51],[21,13],[42,19],[43,50]],red,12);for(const y of [35,43])line([[10,y],[19,y+1]],cream,3);}
 else if(n===55||n===70){lantern();if(n===70)petal(c,30,28,10,6,cream);}
 else if(n===56){drawTreasure(c,10,0,0,58);E(c,39,7,5,3,red);E(c,20,34,12,4,'#384444');}
 else if(n===57){E(c,30,41,20,17,snow);E(c,30,16,13,13,snow);for(const x of [25,35])E(c,x,14,2,2,wood);line([[17,26],[43,26],[41,40]],red,5);P(c,[[30,17],[46,19],[30,21]],amber);}
 else if(n===60){post(30,3,56,amber,2);P(c,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,r=i%2?12:26;return [30+r*Math.sin(a),31-r*Math.cos(a)];}),amber);E(c,30,30,7,7,cream);}
 else if(n===61){post(29,7,59);for(let j=0;j<4;j++){E(c,29,11+j*11,7,7,red);E(c,26,9+j*11,2,2,cream);}}
 else if(n===63||n===67){for(const x of [12,48])post(x,28,54);E(c,30,31,26,18,n===63?red:jade);E(c,30,21,25,10,amber);E(c,30,20,22,8,cream);line([[8,4],[23,20],[51,3]],wood,3);if(n===63)petal(c,30,38,7,5,cream);}
 else if(n===64||n===68){post(11,4,58);P(c,[[13,7],[55,10],[44,22],[55,35],[13,32]],n===64?red:jade);petal(c,30,21,9,5,cream);}
 else if(n===66){drawTreasure(c,9,0,0,58);E(c,30,20,5,11,amber);E(c,30,24,3,7,cream);}
 else if(n===69){P(c,[[3,19],[13,25],[35,25],[41,9],[56,17],[57,24],[46,22],[44,40],[12,40]],cream);for(const x of [15,40])post(x,37,54,wood,4);E(c,47,16,2,2,wood);line([[20,25],[21,37],[33,37],[34,25]],red,4);}
}
// 藏品有固定可见位置，可自由摆放/收起；整个画卷与微信共用画稿，不依赖网页图片。
export function drawTreasure(c,index,x,y,size){c.save();c.translate(x,y);c.scale(size/60,size/60);c.lineCap='round';c.lineJoin='round';const green='#668c70',wood='#977c5b',gold='#c4a66c';
 if(index>=24){
  const item=COLLECTIBLES[index],i=item.slot;
  if(item.court===7){L(c,[[30,55],[30,23]],green,3);leaf(c,29,50,20,-.8);petal(c,30,23,17,4+i,['#d89e48','#ffffed','#e6a2ae','#c65864','#e36a46','#b39bca','#c083ba','#dfbd5b'][i]);}
  else seasonalArt(c,index);
 }else if([0,8,9,16,20].includes(index)){if(index===0){for(let j=0;j<3;j++){L(c,[[16+j*14,55],[16+j*14,8]],green,4);leaf(c,16+j*14,25,20,j%2?.8:-.8);}}else if(index===20){L(c,[[30,57],[30,8]],wood,5);for(const [yy,ww]of [[17,19],[29,25],[42,29]])P(c,[[30,yy-13],[30-ww,yy+7],[30+ww,yy+7]],green);}
 else if(index===8||index===9){E(c,30,43,28,10,green);if(index===9)petal(c,30,29,21,6,'#cb8e9d');}else{L(c,[[30,55],[30,12]],wood,5);for(const [xx,yy]of [[16,22],[40,14],[30,34]])petal(c,xx,yy,14,index===16?5:9,index===16?'#b46a76':green);}}
 else if(index===10){E(c,25,34,18,10,'#f5f0df');L(c,[[38,34],[47,23],[40,12]],'#f5f0df',7);E(c,40,12,7,6,'#f5f0df');P(c,[[44,10],[59,14],[44,15]],gold);E(c,42,10,1.5,1.5,'#3e5955');L(c,[[23,42],[21,58],[29,58]],wood,2);L(c,[[31,42],[35,57],[43,57]],wood,2);}
 else if([6,13].includes(index)){E(c,30,31,20,9,index===10?'#e8e3d5':'#c88955');P(c,[[12,30],[0,20],[0,42]],index===10?green:'#b87b52');E(c,43,29,2,2,'#3e5955');if(index===10)L(c,[[40,34],[45,55],[39,55]],wood,2);}
 else if(index===12){L(c,[[5,39],[28,49],[54,37]],wood,5);for(const [xx,yy]of [[6,19],[28,29],[54,17]])L(c,[[xx,yy],[xx,yy+27]],wood,3);P(c,[[0,18],[10,10],[30,23],[51,9],[60,17],[30,34]],green);L(c,[[4,34],[29,44],[56,32]],gold,2);}
 else if(index===4){E(c,30,38,30,17,'#9bb7b1');for(let i=0;i<3;i++)L(c,[[7+i*6,34+i*6],[46+i*2,34+i*6]],'#dbe7d4',1.5);}
 else if(index===5){c.strokeStyle=wood;c.lineWidth=8;c.beginPath();c.arc(30,61,29,Math.PI,Math.PI*2);c.stroke();for(let x=5;x<60;x+=12)L(c,[[x,43],[x,27]],wood,3);L(c,[[4,28],[55,28]],gold,3);}
 else if([7,15,23].includes(index)){if(index===23){c.strokeStyle=wood;c.lineWidth=7;c.beginPath();c.arc(30,31,25,0,Math.PI*2);c.stroke();L(c,[[3,57],[57,57]],wood,5);}else{L(c,[[13,26],[13,56],[49,56],[49,26]],wood,4);P(c,[[0,29],[30,7],[60,29]],green);P(c,[[6,27],[30,16],[54,27]],'#8ca088');}}
 else if([1,11,19,22].includes(index)){L(c,[[30,5],[30,55]],wood,3);P(c,[[12,16],[48,16],[44,41],[16,41]],index===22?'#b56d59':'#d4b77a');L(c,[[15,16],[45,16]],wood,4);if(index===19){L(c,[[30,40],[30,60]],'#d8c49b',2);E(c,30,14,17,9,green);}}
 else if(index===2){for(let i=0;i<5;i++)E(c,15+i*7,10+i*10,12,6,'#a4aa93');}
 else if(index===3||index===17){L(c,[[12,37],[12,57]],wood,4);L(c,[[49,37],[49,57]],wood,4);E(c,30,35,29,8,wood);if(index===17){E(c,24,28,8,6,green);E(c,43,29,5,4,gold);}}
 else if(index===14){P(c,[[0,35],[60,35],[46,53],[14,53]],wood);P(c,[[27,5],[27,33],[48,33]],'#dfc998');L(c,[[26,3],[26,40]],wood,3);}
 else if(index===18){E(c,31,33,19,16,green);E(c,31,17,13,4,wood);P(c,[[15,27],[1,17],[7,36],[18,39]],green);}
 else if(index===21){P(c,[[5,54],[13,25],[27,12],[47,23],[58,54]],'#9ca396');L(c,[[27,17],[24,42],[40,51]],'#c8cbbb',3);}
 c.restore();}
// 共用画卷画稿。让首页与藏阁展示同一组真实风物，未解锁时也有可辨认的山水底景。
export function drawCourt(c,x,y,w,h,court,placed,time=0){
 c.save();c.translate(x,y);c.scale(w/360,h/240);c.beginPath();c.rect(0,0,360,240);c.clip();
 const [sky,ridge,bank]=[['#e9ead6','#8ba693','#b7c99e'],['#dbe9e6','#739a97','#b3cbc1'],['#f6e3d9','#b69091','#d8beae'],['#fbebcf','#719f8d','#b5c88d'],['#f9dfa2','#c88c60','#d4ac63'],['#e1ecf4','#8299af','#e6eff3'],['#385167','#24394d','#415961'],['#eadeee','#9784a4','#cbbcd0']][court];
 const skyWash=c.createLinearGradient(0,0,0,220);skyWash.addColorStop(0,sky);skyWash.addColorStop(1,bank);c.fillStyle=skyWash;c.fillRect(0,0,360,240);
 E(c,275,52,35,35,'#ffeec0');E(c,275,52,29,29,'#ffdf92');
 for(let i=0;i<3;i++){c.globalAlpha=.25+.18*i;c.fillStyle=ridge;c.beginPath();c.moveTo(0,170);
 for(let j=0;j<=360;j+=4)c.lineTo(j,79+i*27+21*Math.sin(j/34+i*4+court)+9*Math.cos(j/20+i));
 c.lineTo(360,240);c.lineTo(0,240);c.fill();}
 c.globalAlpha=1;c.fillStyle=bank;c.fillRect(0,150,360,90);
 E(c,184,216,217,51,court===6?'#315062':'#85b1a6');
 for(let j=0;j<19;j++){const x=(j*81)%337+6+3*Math.sin(time/1400+j),y=184+(j*17)%55;L(c,[[x,y],[x+12+j%5*3,y]],'#fff2c67a',1.4);}
 for(const [x,y,r] of [[45,174,88],[320,157,90],[124,154,50]])E(c,x,y,r,r*.24,bank);
 L(c,[[0,199],[83,166],[156,159],[251,170],[360,145]],'#f7dfac',9);
 if(court||placed.includes('treasure-1'))for(let i=0;i<5;i++){const tx=i*10-6;L(c,[[tx,160],[tx+9,30+i*14]],'#446e57',3);for(let j=0;j<5;j++){
   c.save();c.translate(tx+7,48+i*13+j*15);c.rotate((j%2?1:-1)+.06*Math.sin(time/900+i));
   E(c,0,-13,3.1,14,j%2?'#527b5b':'#628967');c.restore();
  }}
 for(let i=0;i<3;i++){const bx=140+i*28,by=33+(i%2)*11;L(c,[[bx-6,by-3],[bx,by],[bx+7,by-4]],'#597366',1.5);}
 const items=COLLECTIBLES.filter(t=>t.court===court),size=items.length>8?43:56;
 for(const item of items){
  const i=item.slot,col=i%4,row=Math.floor(i/4),sx=31+col*79+row%2*10,sy=(items.length>8?70:88)+row*(size+6)+Math.sin(col*2)*7;
  if(!placed.includes(item.id))continue;
  E(c,sx+size/2,sy+size-3,size*.45,5,'#29493738');
  if([1,11,22,48].includes(COLLECTIBLES.indexOf(item)))E(c,sx+size/2,sy+size*.43,26,26,'#fff0aa77');
  drawTreasure(c,COLLECTIBLES.indexOf(item),sx+([6,13].includes(COLLECTIBLES.indexOf(item))?4*Math.sin(time/900):0),sy,size);
 }
 c.restore();
}
// 长卷内采用同一组逻辑坐标绘制和点击。沿山势折返，每章十站。
export function trailDots(first){
 const points=[[36,202],[116,184],[196,202],[287,180],[251,120],[164,130],[76,118],[39,54],[132,55],[238,49]];
 return points.map(([x,y],i)=>({n:first+i,x,y:y+Math.sin(first+i)*4}));
}
export function drawTrail(c,x,y,w,h,first,save,time=0){
 c.save();c.translate(x,y);c.scale(w/330,h/250);c.beginPath();c.rect(0,0,330,250);c.clip();
 const page=(first-1)/10,season=page%5;
 const [paper,ink,water]=[['#ffedc4','#457769','#9dc7b3'],['#fbe0cf','#946274','#d6adb0'],['#ebf7ee','#416b88','#97c3cc'],['#ffdeac','#9d5136','#d59b63'],['#d9e1f0','#455275','#9babcf']][season];
 c.fillStyle=paper;c.fillRect(0,0,330,250);
 E(c,293,38,22,22,season===4?'#fffbd9':'#ecaf61');
 for(let j=0;j<4;j++){
  const points=[[0,250]];
  for(let i=0;i<=330;i+=3)points.push([i,75+j*36+24*Math.cos(i/39+j+page*.45)+14*Math.sin(i/17+j*5)]);
  points.push([330,250]);c.globalAlpha=.14+j*.06;P(c,points,ink);
 }
 c.globalAlpha=1;
 P(c,[[0,218],[99,203],[213,226],[330,201],[330,250],[0,250]],water);
 for(let i=0;i<17;i++){const x=(i*71)%326,y=222+(i*17)%27;L(c,[[x,y],[x+16,y]],'#fffce893',1);}
 for(const [x,y] of [[15,150],[28,145],[306,125],[321,131],[126,95],[119,97]]){
  L(c,[[x,y-22],[x,y]],ink,2);
  for(let i=0;i<3;i++)P(c,[[x-6-i*2,y-16+5*i],[x,y-32+5*i],[x+6+i*2,y-16+5*i]],ink);
 }
 for(const [x,y]of [[75,22],[102,25],[177,77]])L(c,[[x-7,y-2],[x,y+1],[x+6,y-3]],ink,1.4);
 const dots=trailDots(first);
 c.lineJoin='round';c.lineCap='round';
 L(c,dots.map(d=>[d.x,d.y]),'#fff1cf',10);
 for(let i=1;i<10;i++){
  const a=dots[i-1],b=dots[i];
  if(b.n<=save.unlocked)L(c,[[a.x,a.y],[b.x,b.y]],'#ce8d45',4);
  else for(let j=1;j<10;j++)E(c,a.x+(b.x-a.x)*j/10,a.y+(b.y-a.y)*j/10,1.5,1.5,'#a79c7b');
 }
 for(const dot of dots){
  const {x,y,n}=dot,done=save.completed[n],active=n===save.unlocked&&!done;
  if(n>save.unlocked){E(c,x,y,41,20,'#fffdf483');E(c,x-7,y-12,23,15,'#fffdf47d');}
  if(active){const r=27+2*Math.sin(time/310);E(c,x,y,r,r,'#ffe58399');}
  E(c,x,y+2,21,21,'#55573b73');E(c,x,y,21,21,'#fff0cb');
  E(c,x,y,19,19,active?'#b2482d':done?'#2b6659':'#788b80');
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffaf1';c.font='bold 14px sans-serif';c.fillText(n,x,y+1);
  if(done){E(c,x+14,y-14,8,8,'#b74934');L(c,[[x+10,y-14],[x+13,y-11],[x+18,y-17]],'#ffedbe',2);}
  if(n%5===0){
   const bx=x+34,by=y-4;
   c.fillStyle='#8c4826';c.fillRect(bx-9,by-4,18,14);c.fillStyle='#ffd470';c.fillRect(bx-10,by-6,20,5);c.fillRect(bx-2,by-6,4,16);
   c.fillStyle='#89411b';c.font='bold 18px sans-serif';c.fillText(save.adventure.stars.includes(n)?'★':'☆',bx,by-15);
  }
 }
 c.restore();
}
// 活动插图与进度条共用同一份数据，避免卡片和详情页的统计口径不同。
export function drawTravelCard(c,x,y,w,h,item){
 c.save();c.translate(x,y);c.scale(w/330,h/92);
 const [bg,ink,art]=[['#f6e3c4','#a14a30',6],['#dce9d9','#346650',0],['#d9e7ec','#346284',15],['#f3dbcd','#98412c',16]][item.style];
 c.fillStyle=bg;c.fillRect(0,0,330,92);
 E(c,284,40,29,29,'#fff7d6a6');
 if(item.artDeck){
  c.save();c.translate(256,8);c.scale(.39,.39);c.fillStyle='#fff9e8';c.fillRect(0,0,144,184);drawDeckFace(c,FACES[0],item.artDeck);c.restore();
 }else drawTreasure(c,art,254,11,59);
 c.fillStyle=ink;c.fillRect(0,0,4,92);
 if(item.total){
  c.fillStyle='#233f351b';c.fillRect(15,73,163,5);c.fillStyle=ink;c.fillRect(15,73,Math.min(1,item.value/item.total)*163,5);
 }
 c.textBaseline='middle';c.textAlign='left';
 const line=(s,ty,size,max)=>{c.font='bold '+size+'px sans-serif';const width=c.measureText(s).width;if(width>max)c.font='bold '+size*max/width+'px sans-serif';c.fillText(s,15,ty);};
 c.fillStyle=ink;line(item.title,22,17,210);if(item.ready)E(c,235,20,4,4,'#c43d2b');
 c.fillStyle='#415148';line(item.detail,48,13,230);
 if(item.total){c.font='13px sans-serif';c.fillText(item.value+'/'+item.total,189,76);}
 c.font='bold 20px sans-serif';c.fillText('›',308,76);c.restore();
}

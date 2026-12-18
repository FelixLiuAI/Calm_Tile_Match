import { COLLECTIBLES } from './collection.mjs';
import { drawOperaFace, OPERA_NAMES, OPERA_NAMES_EN } from './opera-art.mjs';
import { FACES } from './level-format.mjs';
export const DECK_NAMES={opera:OPERA_NAMES,
 botanical:['红梅','幽兰','青竹','秋菊','粉莲','荷叶','牡丹','银杏','枫叶','松枝','桃花','桂花','水仙','紫藤','玉兰','山茶','铃兰','芦苇'],
 tea:['茶壶','盖碗','茶杯','竹筅','茶罐','茶盘','莲糕','月饼','汤圆','竹笼','粽子','团扇','茶叶','折扇','花瓶','香炉','卷轴','纸伞'],
 animals:['熊猫','玉兔','小狐','白猫','夜枭','小鹿','水獭','柴犬','海豹','棕熊','山雀','老虎','考拉','刺猬','青蛙','企鹅','松鼠','浣熊']};
const EN={opera:OPERA_NAMES_EN,botanical:['Plum','Orchid','Bamboo','Chrysanthemum','Lotus','Lotus leaf','Peony','Ginkgo','Maple','Pine','Peach','Osmanthus','Narcissus','Wisteria','Magnolia','Camellia','Lily of the valley','Reed'],tea:['Teapot','Gaiwan','Teacup','Whisk','Tea jar','Tea tray','Lotus cake','Mooncake','Rice balls','Steamer','Rice dumpling','Round fan','Tea leaf','Folding fan','Vase','Incense burner','Scroll','Parasol'],animals:['Panda','Rabbit','Fox','Cat','Owl','Deer','Otter','Shiba','Seal','Bear','Bird','Tiger','Koala','Hedgehog','Frog','Penguin','Squirrel','Raccoon']};
const emblems=Array.from('福禄寿喜春夏秋冬风花雪月山水云松竹梅');
const emblemsEN='Luck Fortune Longevity Joy Spring Summer Autumn Winter Wind Flower Snow Moon Mountain Water Cloud Pine Bamboo Plum'.split(' ');
for(const [deck,zh,en] of [['porcelain','青瓷','Porcelain'],['lanterns','花灯','Lantern'],['seal','朱印','Seal']]){
 DECK_NAMES[deck]=emblems.map(v=>zh+'·'+v);EN[deck]=emblemsEN.map(v=>en+' · '+v);
}
// 大字和轮廓共同编码花色，避免小屏仅靠细微色差辨认。
function heirloom(c,i,deck){
 // 形状和大字都能区分图案，避免小屏只能靠辨色。
 const shape=i%3,palette=Math.floor(i/3);
 const ink=['#214f8a','#086d70','#4d518f','#28658d','#367557','#493979'][palette];
 const red=['#b03426','#95305e','#22695e','#ad5620','#594987','#234f80'][palette];
 let baseline=102;
 if(deck==='porcelain'&&shape===1){
   P(c,[[48,26],[96,26],[88,48],[114,68],[111,109],[94,132],[50,132],[33,109],[30,68],[56,48]],ink);
   E(c,72,89,38,35,'#fffdf3');L(c,[[47,25],[97,25]],ink,7);L(c,[[53,36],[91,36]],'#fff4d4',3);
   L(c,[[48,134],[96,134]],ink,6);baseline=105;
 }else if(deck==='porcelain'&&shape===2){
   L(c,[[56,131],[88,131]],ink,10);P(c,[[12,56],[132,56],[112,111],[91,128],[53,128],[32,111]],ink);
   E(c,72,55,60,15,ink);E(c,72,54,53,9,'#fffdf3');E(c,72,54,42,5,'#a1c5c9');
   P(c,[[23,67],[121,67],[103,111],[90,122],[54,122],[41,111]],'#fffdf3');baseline=110;
 }else if(deck==='porcelain'){
  E(c,72,87,53,54,ink);E(c,72,87,50,51,'#fffdf3');
  for(let j=0;j<16;j++){c.save();c.translate(72,87);c.rotate(j*Math.PI/8);E(c,0,-43,3,6,ink);c.restore();}
  E(c,72,87,36,37,ink);E(c,72,87,34,35,'#f1f6f8');
 }else if(deck==='lanterns'){
  L(c,[[72,17],[72,144]],'#bc8b43',4);
  for(const y of [39,126])L(c,[[50,y],[94,y]],'#986539',9);
  if(!shape){E(c,72,82,56,43,red);E(c,72,82,45,43,'#f2a959');E(c,72,82,41,42,red);}
  else{
   const points=shape===1?[[38,35],[106,35],[114,112],[97,123],[47,123],[30,112]]:[[72,23],[132,81],[72,137],[12,81]];
   P(c,points,red);L(c,[...points,points[0]],'#b78642',4);
   if(shape===1)for(const yy of [45,113])L(c,[[40,yy],[104,yy]],'#ffda86',3);
  }
  baseline=99;
  for(let k=-2;k<=2;k++)L(c,[[72+k*3,131],[72+k*5,146]],'#c19549',3);
 }else{
  c.save();c.translate(72,84);c.rotate(-.07);
  for(const [r,color] of [[52,red],[46,'#fff4d4'],[43,red]]){
   if(shape===0){c.fillStyle=color;c.fillRect(-r,-r,r*2,r*2);}
   if(shape===1)E(c,0,0,r,r,color);
   if(shape===2)P(c,[[-r,-r*.6],[-r*.6,-r],[r*.6,-r],[r,-r*.6],[r,r*.6],[r*.6,r],[-r*.6,r],[-r,r*.6]],color);
  }
  c.restore();
 }
 c.fillStyle=deck==='porcelain'?ink:'#fff0c9';c.textAlign='center';c.font='bold '+(deck==='porcelain'&&shape===2?43:51)+'px serif';c.fillText(emblems[i],72,baseline);
}
export function deckFaceName(face,deck,lang='zh'){const i=FACES.indexOf(face);return (lang==='en'?EN:DECK_NAMES)[deck]?.[i]||face;}
const E=(c,x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
const P=(c,points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
const L=(c,points,color='#547258',width=3)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
function petal(c,x,y,r,count,color,long=1){for(let i=0;i<count;i++){c.save();c.translate(x,y);c.rotate(i*Math.PI*2/count);E(c,0,-r*.65,r*.38,r*.68*long,color);c.restore();}E(c,x,y,r*.19,r*.19,'#e2b96c');}
function leaf(c,x,y,size,angle,color='#648768'){c.save();c.translate(x,y);c.rotate(angle);P(c,[[0,0],[-size*.4,-size*.55],[0,-size],[size*.4,-size*.55]],color);L(c,[[0,0],[0,-size*.8]],'#e7edcc',1);c.restore();}
function plant(c,i){
 const colors=['#b65f68','#8d83ac','#578765','#c89849','#c97d93','#5e947c','#ad5d7b','#c8ad54','#b7644a','#49745b','#d58e9b','#c9a750','#e2d6aa','#9e85b2','#d5bdba','#bb6465','#d9dfc2','#aa966d'];
 const color=colors[i];L(c,[[70,131],[74,93],[67,55]],'#5d7d61',4);leaf(c,72,115,27,-.8);leaf(c,72,103,23,.9);
 if(i===2){for(let j=0;j<3;j++){L(c,[[47+j*22,131],[47+j*22,43]],color,7);for(let y=55;y<125;y+=25){L(c,[[42+j*22,y],[52+j*22,y]],'#d5e2b2',2);leaf(c,47+j*22,y+3,25,j%2?.9:-.9);}}}
 else if(i===5){E(c,72,83,44,35,color);for(let a=0;a<7;a++){const t=a*Math.PI/3.5;L(c,[[72,89],[72+40*Math.cos(t),83+31*Math.sin(t)]],'#c0d1a3',2);}}
 else if(i===7){P(c,[[72,118],[29,69],[42,48],[62,41],[73,53],[84,41],[106,49],[117,68]],color);for(let x=37;x<115;x+=12)L(c,[[72,118],[x,58]],'#ebd990',1.5);}
 else if(i===8){P(c,[[70,125],[32,106],[43,88],[27,63],[52,69],[58,40],[74,58],[86,35],[92,70],[118,62],[101,91],[110,107]],color);L(c,[[72,128],[75,59]],'#e7bf85',2);}
 else if(i===9){L(c,[[50,127],[91,48]],'#7d6047',6);for(let y=55;y<127;y+=14)for(let side of [-1,1])L(c,[[84-(y-55)/2,y],[84-(y-55)/2+side*25,y-12]],color,3);}
 else if(i===13){for(let x=48;x<=96;x+=24){L(c,[[x,42],[x,115]],'#71856b',2);for(let y=54;y<120;y+=15){E(c,x-6,y,8,(126-y)/9+3,color);E(c,x+6,y+4,8,(126-y)/9+3,'#b4a1c4');}}}
 else if(i===16){L(c,[[60,130],[73,42],[98,61]],'#64866a',4);for(let y=59;y<115;y+=19){P(c,[[78,y],[99,y],[104,y+14],[75,y+14]],color);E(c,89,y+14,15,4,'#c1cba9');}}
 else if(i===17){for(let x=45;x<110;x+=20){L(c,[[x-8,135],[x,55]],'#8e9568',3);E(c,x,63,7,25,color);}leaf(c,68,130,58,-.4);}
 else if(i===4){for(let side of [-1,0,1]){c.save();c.translate(72,99);c.rotate(side*.65);E(c,0,-20,14,33,color);E(c,0,-21,7,22,'#ead0c4');c.restore();}E(c,72,116,43,10,'#769879');}
 else if(i===1){for(let j=0;j<3;j++)petal(c,52+j*19,70+(j%2)*20,22,3,color,1.4);}
 else if(i===3)petal(c,72,77,37,14,color,1.2);
 else if(i===6){petal(c,72,78,40,9,color);petal(c,72,78,27,7,'#d695a3');petal(c,72,78,15,5,'#eed3c1');}
 else if(i===11){for(let j=0;j<7;j++)petal(c,50+(j%3)*20,57+Math.floor(j/3)*21,10,4,color);}
 else if(i===14){for(let a=0;a<3;a++){c.save();c.translate(72,92);c.rotate((a-1)*.6);E(c,0,-21,15,36,color);c.restore();}}
 else {petal(c,73,73,31,i===12?6:5,color);if(i===0||i===10){petal(c,42,105,17,5,color);petal(c,105,110,14,5,color);}}
}
function tea(c,i){
 const jade='#65918a',dark='#3f6968',cream='#e4c596',red='#b97058';
 if(i===0){E(c,72,94,34,27,jade);P(c,[[43,83],[22,64],[29,99],[50,107]],jade);c.strokeStyle=dark;c.lineWidth=7;c.beginPath();c.arc(108,88,20,-1.8,1.8);c.stroke();E(c,72,65,26,7,dark);E(c,72,56,6,7,cream);}
 else if(i===1||i===2){E(c,72,121,43,8,cream);P(c,[[33,73],[111,73],[96,113],[48,113]],jade);E(c,72,73,39,9,dark);E(c,72,73,31,5,'#af9057');if(i===1){E(c,72,61,35,8,cream);E(c,72,51,6,7,red);}}
 else if(i===3){P(c,[[65,36],[78,36],[83,93],[61,93]],cream);for(let x=42;x<108;x+=7)L(c,[[72,80],[x,126]],'#b19155',3);L(c,[[59,91],[85,91]],dark,6);}
 else if(i===4){P(c,[[43,59],[101,59],[106,124],[38,124]],jade);E(c,72,59,29,9,dark);E(c,72,50,32,6,cream);P(c,[[55,76],[89,76],[89,111],[55,111]],'#f1e3bd');L(c,[[62,88],[81,88],[65,102]],red,3);}
 else if(i===5){E(c,72,101,50,28,dark);E(c,72,94,48,25,cream);for(let x=36;x<112;x+=12)L(c,[[x,80],[x,108]],'#b49862',2);E(c,72,89,22,12,jade);}
 else if(i===6){petal(c,72,91,43,8,'#d7a8b0');petal(c,72,91,26,6,'#f3d8c8');}
 else if(i===7){petal(c,72,92,44,12,'#bc8c48');E(c,72,92,32,32,cream);c.strokeStyle='#a77a43';c.lineWidth=3;c.strokeRect(53,73,38,38);L(c,[[60,84],[84,84],[72,101]],'#a77a43',4);}
 else if(i===8){E(c,72,110,47,22,jade);E(c,72,101,46,24,dark);for(const [x,y]of [[50,94],[77,89],[91,107],[62,111]]){E(c,x,y,15,13,'#f1e5ce');E(c,x-4,y-4,5,3,'#fffbef');}}
 else if(i===9){E(c,72,111,46,25,'#b99665');P(c,[[26,78],[118,78],[118,110],[26,110]],cream);E(c,72,78,46,25,'#d4b886');for(let x=42;x<111;x+=17)E(c,x,78,9,13,'#f2e7ca');L(c,[[27,98],[118,98]],'#a48152',3);}
 else if(i===10){P(c,[[73,43],[29,116],[111,129]],'#69885d');L(c,[[73,43],[75,122],[29,116],[93,76]],cream,3);}
 else if(i===11){L(c,[[72,98],[72,137]],'#916d47',6);E(c,72,77,40,42,cream);leaf(c,67,101,48,.3,jade);}
 else if(i===12){leaf(c,71,132,91,.1,jade);leaf(c,74,130,64,-.6,'#8da476');}
 else if(i===13){P(c,[[72,130],[21,64],[39,43],[65,34],[92,40],[124,62]],jade);for(let x=29;x<121;x+=13)L(c,[[72,130],[x,54]],cream,2);}
 else if(i===14){P(c,[[58,40],[86,40],[82,74],[104,110],[96,129],[48,129],[40,110],[62,74]],jade);E(c,72,41,15,5,dark);petal(c,72,103,15,5,cream);}
 else if(i===15){E(c,72,101,38,25,dark);L(c,[[45,111],[41,130]],cream,7);L(c,[[99,111],[103,130]],cream,7);E(c,72,80,40,8,jade);L(c,[[69,72],[61,57],[77,40]],'#b7b4a0',4);}
 else if(i===16){P(c,[[39,46],[108,46],[108,126],[39,126]],'#e8d6af');L(c,[[36,43],[111,43]],dark,9);L(c,[[36,129],[111,129]],dark,9);L(c,[[56,66],[86,66],[63,91],[92,108]],red,4);}
 else {L(c,[[72,66],[72,134],[83,134]],dark,5);P(c,[[72,37],[22,84],[122,84]],red);for(let x=25;x<=120;x+=19)L(c,[[72,37],[x,84]],cream,2);}
}
function animal(c,i){
 const colors=['#e9e5d8','#e9ded3','#c88954','#e8e4db','#9b8572','#bf9a6f','#a38768','#d2a36d','#bccbd0','#9c7758','#7c9c90','#d9a75c','#a7b2b0','#b39378','#81a477','#556b74','#b48962','#9aa6a2'];
 const col=colors[i],ink='#354947';
 if(i===1){E(c,49,50,12,35,col);E(c,94,50,12,35,col);E(c,49,50,5,24,'#cda8a5');E(c,94,50,5,24,'#cda8a5');}
 else if([2,3,7,11,16].includes(i)){P(c,[[32,77],[28,34],[62,62]],col);P(c,[[82,62],[116,34],[112,77]],col);P(c,[[38,65],[36,46],[52,64]],'#cfaaa0');P(c,[[92,64],[108,46],[106,65]],'#cfaaa0');}
 else if(i===5){for(const sign of [-1,1]){L(c,[[72+sign*25,70],[72+sign*30,35],[72+sign*43,23]],'#8e7050',5);L(c,[[72+sign*31,43],[72+sign*18,28]],'#8e7050',4);}}
 else if(i===14){E(c,45,65,18,19,col);E(c,99,65,18,19,col);}
 else if(![8,10,15].includes(i)){E(c,36,65,i===12?24:16,i===12?23:17,i===0?ink:col);E(c,108,65,i===12?24:16,i===12?23:17,i===0?ink:col);}
 if(i===13)for(let j=0;j<9;j++){const a=Math.PI+j*Math.PI/8;P(c,[[72+40*Math.cos(a-.17),95+36*Math.sin(a-.17)],[72+52*Math.cos(a),95+49*Math.sin(a)],[72+40*Math.cos(a+.17),95+36*Math.sin(a+.17)]],'#78664f');}
 if(i===16){c.strokeStyle='#825e42';c.lineWidth=10;c.beginPath();c.arc(31,111,23,0,Math.PI*1.65);c.stroke();}
 E(c,72,95,43,39,col);
 if([2,7,15].includes(i)){P(c,[[32,85],[72,104],[112,85],[100,122],[72,134],[44,122]],'#efe4cf');}
 if(i===17){P(c,[[30,79],[114,79],[108,101],[36,101]],ink);L(c,[[61,57],[64,70]],'#d9ddd1',5);L(c,[[83,57],[80,70]],'#d9ddd1',5);}
 if(i===0){E(c,51,88,15,18,ink);E(c,93,88,15,18,ink);}
 if(i===7){E(c,52,78,9,4,'#fff2d9');E(c,92,78,9,4,'#fff2d9');E(c,72,116,28,15,'#efe4cf');}
 if(i===4){E(c,51,90,23,24,'#e5d7b4');E(c,93,90,23,24,'#e5d7b4');}
 if(i===11){for(const y of [67,80])P(c,[[48,y],[67,y+4],[50,y+10]],ink);for(const y of [67,80])P(c,[[96,y],[77,y+4],[94,y+10]],ink);}
 if(i===10){E(c,72,114,29,19,'#e3c594');P(c,[[67,94],[77,94],[72,106]],'#bc8955');}
 else if(i===12)E(c,72,101,11,16,ink);
 else if(i===4||i===15)P(c,[[64,101],[80,101],[72,114]],'#c59755');
 else {E(c,72,112,22,13,'#f0e3d1');E(c,72,106,7,5,ink);L(c,[[72,110],[72,116],[66,119]],ink,2);L(c,[[72,116],[78,119]],ink,2);}
 for(const x of [52,92]){E(c,x,i===14?70:91,5,7,i===0||i===17?'#f5e9d3':ink);E(c,x-1,i===14?68:89,1.7,2,'#fff9e7');}
 if([3,6,8].includes(i))for(const sign of [-1,1])for(const y of [108,116])L(c,[[72+sign*22,y],[72+sign*45,y-4]],'#796f64',1.5);
 if(i===5)for(const x of [44,100]){E(c,x,111,4,3,'#f0dfb9');E(c,x-4,102,3,3,'#f0dfb9');}
}
export function drawDeckFace(c,face,deck){
 const index=FACES.indexOf(face);if(index<0||!DECK_NAMES[deck])return false;
 c.save();c.lineCap='round';c.lineJoin='round';E(c,72,89,58,62,'#f0eddf');
 if(deck==='opera')drawOperaFace(c,index);else if(deck==='botanical')plant(c,index);else if(deck==='tea')tea(c,index);else if(deck==='animals')animal(c,index);else heirloom(c,index,deck);
 c.fillStyle='#536357';c.textAlign='center';c.font='15px serif';c.fillText(DECK_NAMES[deck][index],72,159);c.restore();return true;
}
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

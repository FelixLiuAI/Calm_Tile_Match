import { drawOperaFace, OPERA_NAMES, OPERA_NAMES_EN } from './opera-art.mjs';
import { FACES } from './level-format.mjs';
export const DECK_NAMES={opera:OPERA_NAMES,
 botanical:['红梅','幽兰','青竹','秋菊','粉莲','荷叶','牡丹','银杏','枫叶','松枝','桃花','桂花','水仙','紫藤','玉兰','山茶','铃兰','芦苇'],
 tea:['茶壶','盖碗','茶杯','竹筅','茶罐','茶盘','莲糕','月饼','汤圆','竹笼','粽子','团扇','茶叶','折扇','花瓶','香炉','卷轴','纸伞'],
 animals:['熊猫','玉兔','小狐','白猫','夜枭','小鹿','水獭','柴犬','海豹','棕熊','山雀','老虎','考拉','刺猬','青蛙','企鹅','松鼠','浣熊']};
const EN={opera:OPERA_NAMES_EN,botanical:['Plum','Orchid','Bamboo','Chrysanthemum','Lotus','Lotus leaf','Peony','Ginkgo','Maple','Pine','Peach','Osmanthus','Narcissus','Wisteria','Magnolia','Camellia','Lily of the valley','Reed'],tea:['Teapot','Gaiwan','Teacup','Whisk','Tea jar','Tea tray','Lotus cake','Mooncake','Rice balls','Steamer','Rice dumpling','Round fan','Tea leaf','Folding fan','Vase','Incense burner','Scroll','Parasol'],animals:['Panda','Rabbit','Fox','Cat','Owl','Deer','Otter','Shiba','Seal','Bear','Bird','Tiger','Koala','Hedgehog','Frog','Penguin','Squirrel','Raccoon']};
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
 if(deck==='opera')drawOperaFace(c,index);else if(deck==='botanical')plant(c,index);else if(deck==='tea')tea(c,index);else animal(c,index);
 c.fillStyle='#536357';c.textAlign='center';c.font='15px serif';c.fillText(DECK_NAMES[deck][index],72,159);c.restore();return true;
}
// 藏品有固定可见位置，可自由摆放/收起；整个庭院与微信共用画稿，不依赖网页图片。
export function drawTreasure(c,index,x,y,size){c.save();c.translate(x,y);c.scale(size/60,size/60);c.lineCap='round';c.lineJoin='round';const green='#668c70',wood='#977c5b',gold='#c4a66c';
 if([0,8,9,16,20].includes(index)){if(index===0){for(let j=0;j<3;j++){L(c,[[16+j*14,55],[16+j*14,8]],green,4);leaf(c,16+j*14,25,20,j%2?.8:-.8);}}else if(index===20){L(c,[[30,57],[30,8]],wood,5);for(const [yy,ww]of [[17,19],[29,25],[42,29]])P(c,[[30,yy-13],[30-ww,yy+7],[30+ww,yy+7]],green);}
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
export function drawCourt(c,x,y,w,h,court,placed){
 c.save();c.translate(x,y);c.scale(w/360,h/240);c.fillStyle=['#e7eadb','#e2ece7','#ede4dc'][court];c.fillRect(0,0,360,240);
 E(c,293,44,25,25,'#e6d6a8');P(c,[[0,135],[60,68],[124,117],[209,57],[298,118],[360,89],[360,240],[0,240]],['#c9d6c5','#c6d9cf','#d5cccb'][court]);
 c.fillStyle=['#dbe2c8','#cbded5','#dfd7c9'][court];c.fillRect(0,149,360,91);L(c,[[0,220],[102,193],[239,208],[360,176]],'#f5edd5',15);
 const spots=[[22,92],[91,75],[153,116],[239,82],[23,165],[102,166],[215,161],[283,132]];
 for(let i=0;i<8;i++){const id='treasure-'+(court*8+i+1),[sx,sy]=spots[i];if(placed.includes(id))drawTreasure(c,court*8+i,sx,sy,58);else {E(c,sx+29,sy+53,17,5,'#bac6af55');c.fillStyle='#9fae96';c.font='11px sans-serif';c.textAlign='center';c.fillText('·',sx+29,sy+46);}}
 c.restore();}

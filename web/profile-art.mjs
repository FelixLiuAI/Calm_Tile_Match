import {validAvatar, validFrame} from './profile.mjs';

// 原创矢量插画：同一组路径由 H5 和微信离屏 Canvas 光栅化，不使用 Emoji 字形或网络素材。
// 256 单位画布预留饰框边距；各尺寸共用轮廓，列表小图也保持可辨识的眼睛、耳朵和花纹。
export function drawPortrait(c, avatar='bamboo', frame='plain', size=256) {
  if(!validAvatar(avatar))avatar='bamboo';if(!validFrame(frame))frame='plain';
  c.save();c.scale(size/256,size/256);c.lineCap='round';c.lineJoin='round';
  const grad=(a,b,y=30,h=220)=>{const g=c.createLinearGradient(60,y,175,h);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
  const ellipse=(x,y,rx,ry,fill,angle=0)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fillStyle=fill;c.fill();c.restore();};
  const circle=(x,y,r,fill)=>ellipse(x,y,r,r,fill);
  const line=(points,color,width=2)=>{c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  const shape=(draw,fill)=>{c.beginPath();draw();c.closePath();c.fillStyle=fill;c.fill();};
  const leaf=(x,y,angle,color,scale=1)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);shape(()=>{c.moveTo(0,0);c.bezierCurveTo(-14,-8,-10,-22,0,-28);c.bezierCurveTo(12,-17,12,-5,0,0);},color);line([[0,-3],[0,-21]],'#ffffff55',1);c.restore();};
  const flower=(x,y,r,color)=>{for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ellipse(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.6,r*.43,color,a);}circle(x,y,r*.25,'#efd79a');circle(x-1,y-1,r*.1,'#fff7dd');};
  const sparkle=(x,y,r,color)=>shape(()=>{c.moveTo(x,y-r);c.quadraticCurveTo(x+1,y-1,x+r,y);c.quadraticCurveTo(x+1,y+1,x,y+r);c.quadraticCurveTo(x-1,y+1,x-r,y);c.quadraticCurveTo(x-1,y-1,x,y-r);},color);
  const palette={bamboo:['#dcebd0','#6a9b86'],lotus:['#d9e4dd','#76a5ae'],moon:['#dbd3ee','#8b89b4'],cloud:['#d3e8eb','#84b2ba'],plum:['#f0dfdf','#c29aa9'],sun:['#f7ddb8','#d3a46e'],owl:['#c8cbdf','#686f9b'],otter:['#cce4dc','#85b6a7'],shiba:['#f3dfc5','#d3b48c'],seal:['#deedf0','#93bdce'],bird:['#f4dfdf','#d2a9b2'],bear:['#f2e2b8','#c8b680']}[avatar];
  // 圆形底色与枝叶放在裁切区，框外保留真正透明背景。
  c.save();c.beginPath();c.arc(128,128,103,0,Math.PI*2);c.clip();
  circle(128,128,104,grad(...palette));circle(89,72,64,'#ffffff15');
  for(let i=0;i<16;i++){const x=36+(i*47%184),y=35+(i*67%181);circle(x,y,i%3===0?2:1,'#ffffff70');}
  line([[40,198],[49,145],[43,96]],'#ffffff35',2);
  for(let i=0;i<4;i++){leaf(47,115+i*20,-.7,'#ffffff35',.65);leaf(47,125+i*20,.8,'#325d5a22',.65);}
  ellipse(128,221,70,22,'#344f4b24');
  const dark='#343f46', ivory=grad('#fff9e7','#e9ddc9');
  const eyes=(x=105,y=133,gap=46)=>{for(const px of [x,x+gap]){ellipse(px,y,4.8,6.4,dark);circle(px-1.4,y-2.5,1.7,'#fffaf1');}ellipse(x-12,y+16,9,4,'#e2a09b55');ellipse(x+gap+12,y+16,9,4,'#e2a09b55');};
  const smile=(y=154)=>{shape(()=>{c.moveTo(123,y-6);c.quadraticCurveTo(128,y-10,133,y-6);c.quadraticCurveTo(130,y,128,y);c.quadraticCurveTo(126,y,123,y-6);},dark);c.beginPath();c.moveTo(128,y);c.lineTo(128,y+4);c.quadraticCurveTo(122,y+11,117,y+5);c.moveTo(128,y+4);c.quadraticCurveTo(134,y+11,139,y+5);c.strokeStyle=dark;c.lineWidth=1.8;c.stroke();};
  const body=(color)=>ellipse(128,213,51,55,color);
  const roundHead=(color)=>ellipse(128,132,60,55,color);
  const ears=(color,inner='#e4b8a0',rx=17,ry=22)=>{for(const [x,a]of [[83,-.42],[173,.42]]){ellipse(x,85,rx,ry,color,a);ellipse(x,85,rx*.57,ry*.61,inner,a);}};
  const scarf=(color)=>{shape(()=>{c.moveTo(91,179);c.quadraticCurveTo(128,193,165,179);c.lineTo(161,196);c.quadraticCurveTo(128,208,95,196);},color);shape(()=>{c.moveTo(143,193);c.lineTo(163,192);c.lineTo(167,220);c.lineTo(151,215);},color);line([[101,186],[119,191],[137,191]],'#ffffff55',2);};
  if(avatar==='lotus') {
    // 锦鲤用独立侧面轮廓，避免整套头像只有换色的圆脸。
    ellipse(130,205,61,5,'#eef9ed55');ellipse(130,214,76,3,'#eef9ed44');
    shape(()=>{c.moveTo(159,128);c.bezierCurveTo(179,102,211,96,213,99);c.quadraticCurveTo(202,129,215,159);c.quadraticCurveTo(178,163,159,142);},grad('#fff6dc','#e3cdb4'));
    ellipse(123,136,60,39,ivory,-.18);
    ellipse(107,121,20,23,'#d97d61',-.5);ellipse(147,144,16,20,'#e59373',.6);
    shape(()=>{c.moveTo(120,166);c.quadraticCurveTo(133,190,146,174);c.lineTo(137,158);},'#eec5a2');
    circle(78,134,5,dark);circle(77,132,1.7,'#fff');line([[65,146],[60,151]],'#ba725d',2);
    for(let i=0;i<3;i++)circle(58-i*4,114-i*18,3+i,'#ffffff66');
    leaf(163,205,1.5,'#6c9d80',1.3);flower(169,195,15,'#edc6cf');
  } else if(avatar==='owl') {
    body(grad('#a693b8','#6b658b'));
    shape(()=>{c.moveTo(73,112);c.lineTo(72,63);c.lineTo(105,83);c.quadraticCurveTo(128,75,151,83);c.lineTo(185,63);c.lineTo(181,117);},'#8e80a5');
    roundHead(grad('#b9a9cb','#8d7c9c'));
    ellipse(103,131,31,35,ivory,-.14);ellipse(153,131,31,35,ivory,.14);
    for(const x of [104,152]){circle(x,132,12,'#63587c');circle(x,132,7,dark);circle(x-3,129,3,'#fff9e4');}
    shape(()=>{c.moveTo(120,148);c.lineTo(136,148);c.lineTo(128,161);},'#d9ae62');
    for(const x of [112,128,144])line([[x-3,195],[x,199],[x+3,195]],'#ead9dc',2);
    sparkle(192,84,8,'#fff1c5');
  } else if(avatar==='bird') {
    body(grad('#dca7a2','#b67580'));ellipse(128,131,53,53,grad('#f5d7cb','#dfb5b0'));
    shape(()=>{c.moveTo(77,121);c.quadraticCurveTo(80,66,130,75);c.quadraticCurveTo(179,79,180,118);c.quadraticCurveTo(145,104,128,118);c.quadraticCurveTo(99,104,77,121);},'#787b7b');
    ellipse(128,159,36,28,ivory);eyes(108,132,40);
    shape(()=>{c.moveTo(119,148);c.lineTo(137,148);c.lineTo(128,158);},'#bf935a');
    line([[42,211],[205,193]],'#8e7765',5);flower(184,195,13,'#fae1d7');leaf(180,191,.6,'#769b7d',.7);
  } else if(avatar==='seal') {
    body(grad('#edf4ef','#b5cdd2'));roundHead(grad('#fffaf0','#d7e7e6'));
    ellipse(71,202,27,12,'#c8dcdd',-.5);ellipse(185,202,27,12,'#c8dcdd',.5);eyes();smile();
    for(const s of [-1,1])for(let i=0;i<3;i++)line([[128+s*20,154+i*4],[128+s*42,151+i*6]],'#8d9fa4',1.4);
    sparkle(184,77,9,'#fff8d7');
  } else {
    const fur={bamboo:ivory,moon:ivory,cloud:grad('#fffdf2','#dfdfda'),plum:grad('#dcae8a','#b78265'),sun:grad('#edb783','#cf8457'),otter:grad('#c6a58b','#977963'),shiba:grad('#efcb96','#c69763'),bear:grad('#d7b581','#b18a5e')}[avatar];
    body(avatar==='bamboo'?dark:fur);
    if(avatar==='moon'){ellipse(103,69,16,41,ivory,-.16);ellipse(153,68,16,42,ivory,.16);ellipse(103,65,7,27,'#e9bbc2',-.16);ellipse(153,64,7,28,'#e9bbc2',.16);}
    else if(['cloud','sun','shiba'].includes(avatar)) {
      for(const s of [-1,1]){shape(()=>{c.moveTo(128+s*56,119);c.lineTo(128+s*55,57);c.quadraticCurveTo(128+s*27,64,128+s*23,98);},fur);shape(()=>{c.moveTo(128+s*47,95);c.lineTo(128+s*47,70);c.lineTo(128+s*30,94);},'#dfb2a3');}
    } else if(avatar==='plum') {
      for(const s of [-1,1]){line([[128+s*26,92],[128+s*31,62],[128+s*23,46]],'#886e57',6);line([[128+s*30,64],[128+s*44,56],[128+s*46,43]],'#886e57',5);ellipse(128+s*51,93,23,13,fur,s*-.4);ellipse(128+s*53,94,13,6,'#e8c7b2',s*-.4);}
    } else ears(avatar==='bamboo'?dark:fur,avatar==='bamboo'?'#5b6567':'#dfbf9f',avatar==='otter'?12:17,avatar==='otter'?13:20);
    roundHead(fur);
    if(avatar==='bamboo'){ellipse(102,131,17,21,dark,.34);ellipse(154,131,17,21,dark,-.34);for(const x of [103,153]){circle(x,131,4.5,'#1e2e32');circle(x-1,128,2.4,'#fff9e7');}ellipse(89,150,10,5,'#e1afa366');ellipse(167,150,10,5,'#e1afa366');}
    else {
      if(['sun','shiba'].includes(avatar)){shape(()=>{c.moveTo(70,127);c.quadraticCurveTo(90,133,128,159);c.quadraticCurveTo(165,132,186,127);c.quadraticCurveTo(184,184,128,188);c.quadraticCurveTo(76,183,70,127);},ivory);}
      if(['otter','bear','plum'].includes(avatar))ellipse(128,153,27,22,ivory);
      if(avatar==='cloud'){for(const [x,y,r]of [[128,93,9],[117,90,6],[139,90,6]])ellipse(x,y,r,15,'#b7b9b0');}
      eyes();
    }
    smile();
    if(avatar==='bamboo'){leaf(161,215,-.5,'#5e9470',1.1);leaf(160,211,.5,'#7aaa78',.85);line([[160,221],[157,188]],'#5c8060',3);}
    if(avatar==='moon'){scarf('#a5a0c4');circle(184,84,14,'#fff2ce');circle(190,79,12,palette[1]);}
    if(avatar==='cloud'){scarf('#93b5b3');circle(128,197,4,'#e7cd85');}
    if(avatar==='plum'){for(const x of [109,128,147])ellipse(x,106,3,4,'#f9e8ce');flower(170,91,10,'#eec9cf');}
    if(avatar==='sun')scarf('#8e9e82');
    if(avatar==='otter'){ellipse(128,210,17,13,'#e9d6b1');for(const x of [109,147])ellipse(x,210,14,9,fur,x===109?.3:-.3);}
    if(avatar==='shiba'){scarf('#c28578');line([[98,114],[109,111]],'#fff0d4',4);line([[147,111],[158,114]],'#fff0d4',4);}
    if(avatar==='bear'){scarf('#bc9756');flower(174,81,10,'#f3df9c');}
  }
  // 极轻的前景光点使材质更细腻，不遮挡面部识别。
  sparkle(60,79,5,'#fff9deaa');circle(193,180,2,'#fff9deaa');c.restore();
  const rings={plain:['#fff4d7','#c8bba4'],jade:['#d2ead1','#608b78'],gold:['#ffedb8','#b58a45'],lilac:['#e8d8f4','#9a80b7'],ink:['#edf3f0','#a0afb5'],star:['#d9d7ef','#7779a3'],coral:['#f9dce0','#c592a1'],ice:['#e2f4f1','#86b6c5'],panda:['#f9e9a1','#2d7163'],opera:['#ffda7f','#912f30']}[frame];
  c.beginPath();c.arc(128,128,108,0,Math.PI*2);c.strokeStyle=grad(...rings);c.lineWidth=8;c.stroke();
  c.beginPath();c.arc(128,128,113,0,Math.PI*2);c.strokeStyle=rings[1];c.lineWidth=1.3;c.stroke();
  c.beginPath();c.arc(128,128,103,0,Math.PI*2);c.strokeStyle='#fff7e6b0';c.lineWidth=1.3;c.stroke();
  if(frame==='panda'){
    for(const s of [-1,1]){
      circle(128+77*s,39,24,'#173e39');circle(128+77*s,39,15,'#678c7c');
      for(let i=0;i<5;i++)leaf(128+s*(95-i*12),187+i*11,s*.8,'#9bcf87',.62);
    }
    circle(128,233,16,'#d65936');sparkle(128,233,12,'#fff2c6');
  }
  if(frame==='opera'){
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const a=i*.22+.52;leaf(128+s*Math.sin(a)*108,128+Math.cos(a)*108,-s*a,grad('#fee3a0','#bc463b'),.56);
    }
    flower(128,19,15,'#bb3931');for(const x of [103,153])sparkle(x,21,9,'#ffd477');
  }
  if(frame==='plain'){for(let i=0;i<40;i++){const a=i*Math.PI/20;circle(128+Math.cos(a)*108,128+Math.sin(a)*108,1.25,'#fff9ea');}}
  if(frame==='ink'){for(const [a,b]of [[-.7,.7],[2.4,3.8]]){c.beginPath();c.arc(128,128,117,a,b);c.strokeStyle='#c4d1d0';c.lineWidth=1.6;c.stroke();}for(const y of [16,240])sparkle(128,y,5,'#d9e8e5');}
  if(frame==='jade'||frame==='gold'){for(const s of [-1,1])for(let i=0;i<6;i++){const a=(.25+i*.17)*Math.PI;const x=128+s*Math.sin(a)*111,y=128+Math.cos(a)*111;leaf(x,y,s*(-.4-i*.18),frame==='jade'?grad('#b8d7ac','#5c8c70'):grad('#ffe7a0','#bb904a'),.55);}if(frame==='gold'){shape(()=>{c.moveTo(107,22);c.lineTo(109,8);c.lineTo(120,17);c.lineTo(128,3);c.lineTo(137,17);c.lineTo(147,8);c.lineTo(149,22);},grad('#fff0b2','#c39847',0,30));circle(128,20,3,'#fff8dc');}}
  if(frame==='lilac'||frame==='coral'){const color=frame==='lilac'?'#d8bdea':'#efc1cc';for(const [x,y,r]of [[43,62,13],[29,86,9],[59,43,9],[211,194,13],[193,215,9]]){leaf(x,y,.8,'#8ea792',.55);flower(x,y,r,color);}circle(222,172,3,rings[0]);circle(77,27,3,rings[0]);}
  if(frame==='star'){for(const [x,y,r]of [[196,35,8],[217,57,5],[41,197,7],[64,218,4]])sparkle(x,y,r,'#f8e3ae');circle(128,18,14,'#eddaa4');circle(134,12,12,'#7779a3');for(let i=0;i<12;i++){const a=i*Math.PI/6;circle(128+Math.cos(a)*108,128+Math.sin(a)*108,1.6,'#ffedc5');}}
  if(frame==='ice'){for(const [x,y,r]of [[47,49,12],[208,207,14],[219,62,7]]){for(let i=0;i<3;i++){const a=i*Math.PI/3;line([[x-Math.cos(a)*r,y-Math.sin(a)*r],[x+Math.cos(a)*r,y+Math.sin(a)*r]],'#edfdf7',2);}circle(x,y,3,'#a0cbd4');}for(const [x,y]of [[28,91],[228,166],[160,237]])sparkle(x,y,4,'#effff9');}
  c.restore();
}
export function portraitCanvas(avatar,frame,createCanvas,size=256) {
  const canvas=createCanvas();canvas.width=canvas.height=size;drawPortrait(canvas.getContext('2d'),avatar,frame,size);return canvas;
}

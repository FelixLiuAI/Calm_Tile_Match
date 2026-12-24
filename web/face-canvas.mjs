import { drawDeckFace } from './deck-art.mjs';
// 纯 Canvas 牌面绘制：浏览器和微信小游戏共享，不访问 DOM。
const green="#167152", blue="#254674", red="#b53632";
// 内收的四角纹避开牌面中心。大牌模式裁切外圈时仍能看到内侧短线。
function trim(canvas,c,edge){
  if(!edge)return canvas;
  const [ink,light]=[['#166450','#86bd96'],['#a06318','#f5ce65'],['#a33429','#df9862']][edge-1];
  c.save();
  for(const dx of [-1,1])for(const dy of [-1,1]){
    c.save();c.translate(dx>0?0:144,dy>0?0:184);c.scale(dx,dy);
    c.strokeStyle=ink;c.lineWidth=5;c.lineJoin='round';
    c.beginPath();c.moveTo(7,42);c.lineTo(7,7);c.lineTo(39,7);c.stroke();
    c.strokeStyle=light;c.lineWidth=3;
    c.beginPath();c.moveTo(13,29);c.lineTo(13,13);c.lineTo(27,13);c.stroke();
    if(edge>1){c.translate(14,14);c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-5,-5,10,10);c.fillStyle=light;c.fillRect(-2,-2,4,4);}
    if(edge===3){c.fillStyle=ink;c.fillRect(7,7,9,3);c.fillRect(7,7,3,9);}
    c.restore();
  }
  c.restore();return canvas;
}
export function faceCanvas(face, style, createCanvas,edge=0) {
  const canvas = createCanvas();
  canvas.width = 144;
  canvas.height = 184;
  const c = canvas.getContext("2d");
  if(drawDeckFace(c,face,style))return trim(canvas,c,edge);
  c.lineCap = "round";
  c.lineJoin = "round";
  const circle = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const number = Number(face.replace(/\D/g, ""));
  if (face.startsWith("dot")) {
    const positions = {
      1: [[72, 92]],
      2: [
        [72, 52],
        [72, 132],
      ],
      3: [
        [40, 48],
        [72, 92],
        [104, 136],
      ],
      4: [
        [42, 50],
        [102, 50],
        [42, 134],
        [102, 134],
      ],
      5: [
        [42, 45],
        [102, 45],
        [72, 92],
        [42, 139],
        [102, 139],
      ],
      6: [
        [42, 45],
        [102, 45],
        [42, 92],
        [102, 92],
        [42, 139],
        [102, 139],
      ],
    }[number];
    for (const [i, [x, y]] of positions.entries()) {
      circle(x, y, number === 1 ? 43 : 19, i % 2 ? blue : green);
      circle(x, y, number === 1 ? 29 : 10, "#edf1df");
      circle(x, y, number === 1 ? 17 : 4, red);
    }
  } else if (face.startsWith("bam")) {
    drawBamboo(c,face);
  } else if (face.startsWith("flower")) {
    c.strokeStyle = green;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(72, 93);
    c.lineTo(72, 160);
    c.stroke();
    for (const side of [-1, 1]) {
      c.fillStyle = green;
      c.beginPath();
      c.ellipse(72 + side * 17, 141, 22, 7, side * 0.6, 0, 7);
      c.fill();
    }
    const count = number === 1 ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      c.save();
      c.translate(72, 77);
      c.rotate(a);
      c.fillStyle = number === 1 ? "#edb541" : "#646ca5";
      c.beginPath();
      c.ellipse(0, -23, 12, 25, 0, 0, 7);
      c.fill();
      c.restore();
    }
    circle(
      72,
      77,
      number === 1 ? 22 : 13,
      number === 1 ? "#a77720" : "#34456e",
    );
  } else if (face === "white") {
    c.strokeStyle = blue;
    c.lineWidth = 6;
    c.strokeRect(28, 28, 88, 128);
    c.strokeStyle = red;
    c.lineWidth = 3;
    c.strokeRect(36, 36, 72, 112);
  } else {
    const chars = {
      char1: "一",
      char2: "二",
      char3: "三",
      red: "中",
      green: "發",
    };
    c.fillStyle = face === "red" ? red : face === "green" ? green : blue;
    c.font = `bold ${style === "classic" ? "88" : "96"}px "STKaiti","KaiTi","PingFang SC",serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(chars[face] || "?", 72, 93);
    if (style === "classic" && face.startsWith("char")) {
      c.fillStyle = red;
      c.font = "32px serif";
      c.fillText("萬", 72, 149);
    }
  }
  return trim(canvas,c,edge);
}

// 每根竹条按统一的刻纹绘制。短竹适当加宽，保证密排时仍能读出竹节。
const jade=['#004939','#098058','#01654b'],cinnabar=['#94251e','#de4534','#bd3026'],indigo=['#133765','#3067a2','#20487d'];
function bambooStem(c,x,y,length,ink,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);
  c.scale((length*.28+7.5)/24,length/60);
  const paint=c.createLinearGradient(-11,0,11,0);
  paint.addColorStop(0,ink[0]);paint.addColorStop(.4,ink[1]);paint.addColorStop(1,ink[2]);
  // 长直竿身、两端竹口和斜向刻节。留白局限在内部，不把一根竹条切成两个点。
  c.beginPath();c.moveTo(-10,-29);
  for(const d of [1,-1]){
    c.quadraticCurveTo(0,-31*d,10*d,-29*d);
    c.quadraticCurveTo(14*d,-28*d,11*d,-24*d);
    c.quadraticCurveTo(9*d,-23*d,9*d,-19*d);
    c.quadraticCurveTo(8*d,-12*d,9*d,-6*d);
    c.bezierCurveTo(9*d,-2*d,15*d,-4*d,11*d,0);
    c.quadraticCurveTo(9*d,2*d,9*d,5*d);
    c.quadraticCurveTo(8*d,12*d,9*d,19*d);
    c.quadraticCurveTo(9*d,23*d,11*d,24*d);
    c.quadraticCurveTo(14*d,28*d,10*d,29*d);
  }
  c.closePath();c.fillStyle=paint;c.fill();
  c.lineCap='round';c.lineWidth=1.25;c.strokeStyle=ink[0];c.stroke();
  c.beginPath();c.moveTo(-8,-26);c.quadraticCurveTo(0,-28,8,-26);
  c.moveTo(-5,-20);c.lineTo(-5,-7);c.moveTo(-5,9);c.lineTo(-5,20);
  c.strokeStyle='#e6ffe957';c.lineWidth=2.3;c.stroke();
  c.beginPath();c.moveTo(-10,1);c.quadraticCurveTo(0,-3,10,-3);
  c.strokeStyle=ink[0];c.lineWidth=2.8;c.stroke();
  c.beginPath();c.moveTo(-8,4);c.quadraticCurveTo(0,0,8,0);
  c.strokeStyle='#fff6ceb0';c.lineWidth=2.2;c.stroke();
  c.restore();
}

// 二至九条共用 144 × 184 的图案坐标。牌型是否参与发牌由关卡目录独立决定。
export function drawBamboo(c,face){
  const pair=[40,104],trio=[31,72,113];
  const row=(y,xs,len,ink=jade)=>{for(const x of xs)bambooStem(c,x,y,len,ink);};
  switch(face){
    case 'bam2':
      row(54,[72],60);row(130,[72],60);break;
    case 'bam3':
      row(54,[72],60);row(130,pair,60);break;
    case 'bam4':
      row(54,pair,60);row(130,pair,60);break;
    case 'bam5':
      row(47,[34,110],51);row(92,[72],51,cinnabar);row(137,[34,110],51);break;
    case 'bam6':
      row(39,pair,41,cinnabar);row(92,pair,41);row(145,pair,41);break;
    case 'bam7':
      row(39,[72],41,cinnabar);row(92,trio,41);row(145,trio,41);break;
    case 'bam8':
      // 中间两根排成“八”字，避免八根紧挨成列，也能与九条的直列区分。
      row(39,trio,41);
      for(const side of [-1,1])bambooStem(c,72+22*side,92,41,indigo,-side*.31);
      row(145,trio,41);break;
    case 'bam9':
      for(const y of [39,92,145]){
        row(y,[31,113],41);row(y,[72],41,cinnabar);
      }
      break;
  }
}

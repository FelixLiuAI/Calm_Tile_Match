// 原创矢量灯会场景，H5 与微信 Canvas 共享；离线可画，无图片下载失败依赖。
export function drawFestival(c, x, y, width, height, lit = 0, event = '') {
  const summer=event==='lotus-2027', autumn=event==='moon-2027';
  c.save(); c.translate(x, y); c.scale(width / 660, height / 340);
  c.fillStyle = summer?'#153950':autumn?'#413654':'#9d3032'; c.fillRect(0, 0, 660, 340);
  c.fillStyle = '#f6dfac'; c.beginPath(); c.arc(490, 63, autumn?49:29, 0, Math.PI * 2); c.fill();
  c.fillStyle = summer?'#246068':autumn?'#824553':'#b9533f'; c.beginPath(); c.moveTo(0, 180); c.quadraticCurveTo(180, 60, 360, 210); c.quadraticCurveTo(510, 100, 660, 170); c.lineTo(660, 340); c.lineTo(0, 340); c.fill();
  c.fillStyle = summer?'#4d9791':autumn?'#d99666':'#daac75'; c.beginPath(); c.moveTo(230, 340); c.quadraticCurveTo(390, 225, 327, 184); c.lineTo(350, 184); c.quadraticCurveTo(465, 250, 470, 340); c.fill();
  c.strokeStyle = '#d1ac76'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 37); c.quadraticCurveTo(330, 120, 660, 37); c.stroke();
  for (let i = 0; i < 4; i++) {
    const lx = 95 + i * 156, ly = 94 + (i === 1 || i === 2 ? 25 : 0), on = i < lit;
    c.save(); c.translate(lx, ly);
    c.strokeStyle = '#cfaa77'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -12); c.stroke();
    if (on) { c.fillStyle = '#ffcb6a22'; c.beginPath(); c.arc(0, 32, 61, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = on ? (summer?'#ee7993':autumn?'#ee9140':'#db292e') : (summer?'#52697d':'#975948'); c.beginPath(); c.ellipse(0, 33, 37, 43, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = on ? '#f2c77c' : '#c39b77'; c.lineWidth = 2;
    for (const rx of [15, 28]) { c.beginPath(); c.ellipse(0, 33, rx, 43, 0, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = on ? '#f6d193' : '#cfa16c'; c.fillRect(-18, -11, 36, 8); c.fillRect(-18, 70, 36, 8);
    c.beginPath(); c.moveTo(0, 78); c.lineTo(0, 107); c.stroke();
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 3, 97); c.lineTo(k * 4, 115); c.stroke(); }
    c.restore();
  }
  if(summer){
    for(const [x,y] of [[73,273],[136,300],[548,284],[632,257]]){
      c.fillStyle='#469988';c.beginPath();c.ellipse(x,y,52,12,0,0,Math.PI*2);c.fill();
      for(let k=-2;k<=2;k++){
        c.fillStyle=k%2?'#efabb0':'#ffdfce';c.beginPath();c.ellipse(x+k*9,y-14,7,16,k*.52,0,Math.PI*2);c.fill();
      }
    }
  }
  if(autumn){
    for(let i=0;i<18;i++){
      c.fillStyle=i%2?'#ffab60':'#e47850';c.beginPath();c.ellipse((i*133)%660,242+(i*37)%92,15,5,i*.65,0,Math.PI*2);c.fill();
    }
  }
  c.fillStyle = '#cfa16f';
  for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(20 + (i * 83) % 620, 230 + (i * 37) % 90, 1.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

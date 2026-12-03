// 原创矢量灯会场景，H5 与微信 Canvas 共享；离线可画，无图片下载失败依赖。
export function drawFestival(c, x, y, width, height, lit = 0) {
  c.save(); c.translate(x, y); c.scale(width / 660, height / 340);
  c.fillStyle = '#9d3032'; c.fillRect(0, 0, 660, 340);
  c.fillStyle = '#f6dfac'; c.beginPath(); c.arc(530, 65, 29, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#b9533f'; c.beginPath(); c.moveTo(0, 180); c.quadraticCurveTo(180, 60, 360, 210); c.quadraticCurveTo(510, 100, 660, 170); c.lineTo(660, 340); c.lineTo(0, 340); c.fill();
  c.fillStyle = '#daac75'; c.beginPath(); c.moveTo(230, 340); c.quadraticCurveTo(390, 225, 327, 184); c.lineTo(350, 184); c.quadraticCurveTo(465, 250, 470, 340); c.fill();
  c.strokeStyle = '#d1ac76'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 37); c.quadraticCurveTo(330, 120, 660, 37); c.stroke();
  for (let i = 0; i < 4; i++) {
    const lx = 95 + i * 156, ly = 94 + (i === 1 || i === 2 ? 25 : 0), on = i < lit;
    c.save(); c.translate(lx, ly);
    c.strokeStyle = '#cfaa77'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -12); c.stroke();
    if (on) { c.fillStyle = '#ffcb6a22'; c.beginPath(); c.arc(0, 32, 61, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = on ? '#db292e' : '#975948'; c.beginPath(); c.ellipse(0, 33, 37, 43, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = on ? '#f2c77c' : '#c39b77'; c.lineWidth = 2;
    for (const rx of [15, 28]) { c.beginPath(); c.ellipse(0, 33, rx, 43, 0, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = on ? '#f6d193' : '#cfa16c'; c.fillRect(-18, -11, 36, 8); c.fillRect(-18, 70, 36, 8);
    c.beginPath(); c.moveTo(0, 78); c.lineTo(0, 107); c.stroke();
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 3, 97); c.lineTo(k * 4, 115); c.stroke(); }
    c.restore();
  }
  c.fillStyle = '#cfa16f';
  for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(20 + (i * 83) % 620, 230 + (i * 37) % 90, 1.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

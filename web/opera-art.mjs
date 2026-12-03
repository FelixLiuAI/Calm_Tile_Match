// 梨园主题使用同一张离线插画图集，浏览器 / 微信仅在平台层创建 Image。
// 保留 opera 存档 ID 与 18 个 face 映射，替换画稿不会改变配对或已有解锁。
export const OPERA_NAMES=['老生','小生','武生','青衣','花旦','刀马旦','红净','丑角','蓝净','脸谱','凤冠','盔头','折扇','水袖','京胡','鼓板','厚底靴','翎子'];
export const OPERA_NAMES_EN=['Laosheng','Xiaosheng','Wusheng','Qingyi','Huadan','Daomadan','Red Jing','Chou','Blue Jing','Painted face','Phoenix crown','Opera hat','Folding fan','Water sleeves','Jinghu','Drum & clappers','Stage boots','Pheasant plumes'];
export const OPERA_GROUPS=['生','生','生','旦','旦','旦','净','丑','净','脸谱','行头','行头','道具','行头','乐器','乐器','行头','行头'];
export const OPERA_ATLAS_PATH='art/opera-atlas-v2.jpg';
let atlas=null,revision=0,pending=null;
export function operaArtRevision(){return revision;}
export function operaArtReady(){return !!atlas;}
export function prepareOperaArt(loadImage){
 if(atlas)return Promise.resolve(true);if(pending)return pending;if(!loadImage)return Promise.resolve(false);
 // 失败时保留可读的名称牌，允许下一次主动重试，不让资源故障损坏存档。
 pending=Promise.resolve().then(()=>loadImage(OPERA_ATLAS_PATH)).then(image=>{if(!image||!(image.width>0)||!(image.height>0))throw Error('Invalid opera atlas');atlas=image;revision++;return true;}).catch(()=>false).finally(()=>{pending=null;});return pending;
}
export function drawOperaPortrait(c,i,x,y,w,h){
 if(!atlas||i<0||i>=18)return false;
 const cw=atlas.width/6,ch=atlas.height/3,scale=Math.min(w/cw,h/ch),dw=cw*scale,dh=ch*scale;
 c.drawImage(atlas,i%6*cw,Math.floor(i/6)*ch,cw,ch,x+(w-dw)/2,y+(h-dh)/2,dw,dh);return true;
}
export function drawOperaFace(c,i){
 if(!Number.isInteger(i)||i<0||i>=18)return false;
 if(drawOperaPortrait(c,i,2,0,140,150))return true;
 c.save();c.fillStyle='#fff5df';c.fillRect(8,8,128,136);c.fillStyle='#8b4c40';c.textAlign='center';c.font='30px serif';c.fillText(OPERA_NAMES[i],72,83);c.font='13px serif';c.fillText(OPERA_GROUPS[i],72,111);c.restore();return true;
}
// 舞台只装饰边缘，中部留暗且平静，确保牌面和文字的对比。
export function drawOperaStage(c,w,h){
 c.save();c.scale(w/390,h/780);const g=c.createLinearGradient(0,0,0,780);g.addColorStop(0,'#553a3e');g.addColorStop(.48,'#293e3c');g.addColorStop(1,'#182d2c');c.fillStyle=g;c.fillRect(0,0,390,780);
 for(const side of [-1,1]){c.save();c.translate(side===1?0:390,0);c.scale(side,1);const curtain=c.createLinearGradient(0,0,72,0);curtain.addColorStop(0,'#793b42');curtain.addColorStop(.55,'#9b5556');curtain.addColorStop(1,'#58383e');c.fillStyle=curtain;c.beginPath();c.moveTo(0,0);c.lineTo(125,0);c.bezierCurveTo(95,58,49,92,35,205);c.bezierCurveTo(27,309,12,365,0,390);c.closePath();c.fill();c.strokeStyle='#caa779';c.lineWidth=1.4;c.beginPath();c.moveTo(118,0);c.bezierCurveTo(86,62,42,110,30,206);c.stroke();c.globalAlpha=.25;for(let i=0;i<4;i++){c.beginPath();c.moveTo(20+i*19,0);c.quadraticCurveTo(35+i*6,67,14+i*5,170);c.stroke();}c.restore();}
 c.strokeStyle='#b8966655';c.lineWidth=1;c.strokeRect(9,9,372,762);c.strokeRect(15,15,360,750);
 c.globalAlpha=.2;for(let y=638;y<780;y+=19){c.beginPath();c.moveTo(20,y);c.lineTo(370,y);c.stroke();}c.restore();
}
export function drawOperaBanner(c,x,y,w,h){c.save();c.translate(x,y);drawOperaStage(c,w,h);for(const [i,slot]of [[0,0],[3,1],[6,2],[7,3]])drawOperaPortrait(c,i,w*(.06+slot*.23),h*.13,w*.19,h*.74);c.restore();}

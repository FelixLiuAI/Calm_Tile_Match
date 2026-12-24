import {JadeGame} from './jade-ui.mjs';
import {createLocalCatalog} from './catalog.mjs';
const canvas=document.querySelector('canvas');
const query=new URLSearchParams(location.search);
const sample=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&query.get('sample')==='1';
const isolated=new Map();
const platform={
  canvas,now:Date.now,
  oldKey:location.pathname.endsWith('mini-preview.html')?'calm-tile-match.wechat.v1':'calm-tile-match.browser.v1',
  storage:sample?{getItem:k=>isolated.get(k),setItem:(k,v)=>isolated.set(k,v)}:
    {getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},
  reducedMotion:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,
  info:()=>({width:canvas.clientWidth,height:canvas.clientHeight,dpr:Math.min(devicePixelRatio,2),top:24,bottom:10}),
  createCanvas:()=>document.createElement('canvas'),loadImage:path=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=new URL('../'+path,import.meta.url).href;}), requestFrame:fn=>requestAnimationFrame(fn),cancelFrame:id=>cancelAnimationFrame(id),
  onScroll(fn){canvas.addEventListener("wheel",e=>fn(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1)));},
  onTouch(h){const point=e=>{const rect=canvas.getBoundingClientRect();return{pointerId:e.pointerId,clientX:e.clientX-rect.left,clientY:e.clientY-rect.top};};canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);h.start(point(e));});canvas.addEventListener('pointermove',e=>h.move(point(e)));canvas.addEventListener('pointerup',e=>h.end(point(e)));canvas.addEventListener('pointercancel',()=>h.cancel());},
  onHide:fn=>{document.addEventListener('visibilitychange',()=>{if(document.hidden)fn();});window.addEventListener('pagehide',fn);},
  onShow:fn=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn();}),onResize:fn=>window.addEventListener('resize',fn),onError:fn=>window.addEventListener('error',fn),
};
try{
  const manifest=await (await fetch('./levels/manifest.json')).json();
  const packs=new Map();
  // H5 同样使用随包关卡，离线命中已缓存内容。分批加载，避免同时占用所有浏览器连接。
  for(let i=0;i<manifest.packs.length;i+=8){
    await Promise.all(manifest.packs.slice(i,i+8).map(async({file})=>{
      const response=await fetch('./levels/'+file);
      if(!response.ok)throw Error('Missing pack');
      packs.set(file,await response.json());
    }));
  }
  const game=new JadeGame(platform,createLocalCatalog(manifest,name=>packs.get(name)));
  if(sample&&query.get('lang')==='en')game.s.language='en';
  if(!sample&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}catch(e){
  document.querySelector('#error').textContent='无法加载，请联网后刷新重试 / Reload to retry';console.error(e);
}

import { CanvasGame } from './ui.mjs';
import { debugComplete } from '../debug.mjs';
import { copy } from '../core.mjs';
const canvas=document.querySelector('canvas');
const platform={
  canvas,version:'0.5.0-canvas-preview',debug:true,
  storage:{getItem:key=>localStorage.getItem(key),setItem:(key,v)=>localStorage.setItem(key,v)},
  info:()=>({width:canvas.clientWidth,height:canvas.clientHeight,dpr:Math.min(devicePixelRatio,2),top:24,bottom:10}),
  createCanvas:()=>document.createElement('canvas'), requestFrame:fn=>requestAnimationFrame(fn),cancelFrame:id=>cancelAnimationFrame(id),
  completeDebug(session){if(debugComplete(session.game)){session.game.finishedAt=session.time();session.receipt=session.game.lesson?null:session.settle();if(session.game.lesson&&(session.game.lessonStage||0)===2)session.save.lessonDone=true;session.persist();return true;}return false;},
  onTouch(h){const point=e=>{const rect=canvas.getBoundingClientRect();return{pointerId:e.pointerId,clientX:e.clientX-rect.left,clientY:e.clientY-rect.top};};canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);h.start(point(e));});canvas.addEventListener('pointermove',e=>h.move(point(e)));canvas.addEventListener('pointerup',e=>h.end(point(e)));canvas.addEventListener('pointercancel',()=>h.cancel());},
  onHide:fn=>{document.addEventListener('visibilitychange',()=>{if(document.hidden)fn();});window.addEventListener('pagehide',fn);},
  onShow:fn=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn();}),onResize:fn=>window.addEventListener('resize',fn),onError:fn=>window.addEventListener('error',fn),
  updateState:()=> 'current',applyUpdate:()=>location.reload(),
  confirm:async(title,body)=>confirm(title+'\n'+body),rename:async value=>prompt('昵称 / Nickname',value),
  exportFile:async text=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.href=url;a.download='calm-tile-match-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
  importFile:()=>new Promise((resolve,reject)=>{const input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=async()=>{const f=input.files[0];if(!f||f.size>2*1024*1024)reject(Error('Invalid file'));else resolve(await f.text());};input.oncancel=()=>reject(Error('Cancelled'));input.click();}),
  sound(match){const audio=new Audio('../audio/'+(match?'match':'pick')+'.wav');audio.play().catch(()=>{});},stopAudio(){},vibrate:()=>navigator.vibrate?.(15),
};
try {
  const manifest=await (await fetch('../levels/manifest.json')).json(),levels=new Map();
  for(const entry of manifest.packs){const pack=await (await fetch('../levels/'+entry.file)).json();for(const level of pack.levels)levels.set(level.number,level);}
  new CanvasGame(platform,{manifest,get:n=>copy(levels.get(n))});
} catch(error) {document.querySelector('#error').textContent='加载失败，请刷新重试 / Failed to load. Reload to retry.';console.error(error);}

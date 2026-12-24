import {BUTTERFLY_KEY} from '../butterfly.mjs';
import { FACES } from '../level-format.mjs';
import { DECKS,collectEarned } from '../collection.mjs';
import { FESTIVALS } from '../festival-config.mjs';
import { defaults } from '../progress.mjs';
import { CanvasGame } from './ui.mjs';
import { debugComplete, debugAvailable, debugUnlockDeck } from '../debug.mjs';
import { copy } from '../core.mjs';
const canvas=document.querySelector('canvas');
// 仅本机浏览器提供独立节日试玩；此模块不进入微信构建，不修改设备时间或正式存档。
const festivalPreview=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('festival-preview')==='1';
const previewStart=Date.parse(FESTIVALS[0].startsAt)+3600000,previewOpened=Date.now();
const storageKey=key=>festivalPreview?'festival-preview.'+key:key;
if(festivalPreview&&!localStorage.getItem(storageKey('calm-tile-match.wechat.v1'))){
  const save=defaults();save.lessonDone=true;for(let n=1;n<=3;n++)save.completed[n]={score:1,elapsed:1};save.unlocked=4;
  localStorage.setItem(storageKey('calm-tile-match.wechat.v1'),JSON.stringify(save));
}

// 游历关卡评审只用内存，不读写普通预览的存档。刷新即重试，避免测试进度和奖励串档。
const trailParam=Number(new URLSearchParams(location.search).get('trail-preview'));
const trailPreview=debugAvailable(location.hostname)&&!festivalPreview&&Number.isInteger(trailParam)&&trailParam>=1&&trailParam<=24;
const albumParam=new URLSearchParams(location.search).get('album-preview');
const albumPreview=debugAvailable(location.hostname)&&!festivalPreview&&!trailPreview&&(albumParam==='climb'||DECKS.some(d=>d.id===albumParam));
const riverParam=new URLSearchParams(location.search).get('river-preview');
const riverPreview=debugAvailable(location.hostname)&&!festivalPreview&&!trailPreview&&!albumPreview&&['2','5','9','10','night','fresh'].includes(riverParam);
const params=new URLSearchParams(location.search);
const flightPreview=!festivalPreview&&params.get('play')==='butterfly';
const sample=flightPreview&&debugAvailable(location.hostname)&&params.get('sample')==='1';
// 独立入口只存蝶册和蝶舞残局，不读写主线。自动化样本连蝶册也仅放内存。
const isolated=new Map();
const keep=k=>flightPreview&&!sample&&k===BUTTERFLY_KEY;
const platform={
  canvas,version:'0.5.0-canvas-preview',debug:true,
  now:festivalPreview?()=>previewStart+Math.max(0,Date.now()-previewOpened):Date.now,
  reducedMotion:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,
  storage:trailPreview||albumPreview||riverPreview||flightPreview?{
    getItem:key=>keep(key)?localStorage.getItem(key):isolated.get(key)??null,
    setItem:(key,v)=>keep(key)?localStorage.setItem(key,v):isolated.set(key,v)
  }:{getItem:key=>localStorage.getItem(storageKey(key)),setItem:(key,v)=>localStorage.setItem(storageKey(key),v)},
  info:()=>({width:canvas.clientWidth,height:canvas.clientHeight,dpr:Math.min(devicePixelRatio,2),top:24,bottom:10}),
  createCanvas:()=>document.createElement('canvas'),loadImage:path=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=new URL('../'+path,import.meta.url).href;}), requestFrame:fn=>requestAnimationFrame(fn),cancelFrame:id=>cancelAnimationFrame(id),
  completeDebug(session){if(debugComplete(session.game)){session.game.finishedAt=session.time();session.receipt=session.game.lesson?null:session.settle();if(session.game.lesson&&(session.game.lessonStage||0)===2)session.save.lessonDone=true;session.persist();return true;}return false;},
  onTouch(h){const point=e=>{const rect=canvas.getBoundingClientRect();return{pointerId:e.pointerId,clientX:e.clientX-rect.left,clientY:e.clientY-rect.top};};canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);h.start(point(e));});canvas.addEventListener('pointermove',e=>h.move(point(e)));canvas.addEventListener('pointerup',e=>h.end(point(e)));canvas.addEventListener('pointercancel',()=>h.cancel());},
  onHide:fn=>{document.addEventListener('visibilitychange',()=>{if(document.hidden)fn();});window.addEventListener('pagehide',fn);},
  onShow:fn=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn();}),onResize:fn=>window.addEventListener('resize',fn),onError:fn=>window.addEventListener('error',fn),
  updateState:()=> 'current',applyUpdate:()=>location.reload(),
  confirm:async(title,body)=>confirm(title+'\n'+body),rename:async value=>prompt('昵称 / Nickname',value),
  exportFile:async text=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.href=url;a.download='calm-tile-match-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
  importFile:()=>new Promise((resolve,reject)=>{const input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=async()=>{const f=input.files[0];if(!f||f.size>2*1024*1024)reject(Error('Invalid file'));else resolve(await f.text());};input.oncancel=()=>reject(Error('Cancelled'));input.click();}),
  sound(match,combo=1){const audio=new Audio('../audio/'+(match?'match':'pick')+'.wav');audio.preservesPitch=false;audio.playbackRate=match?1+.06*Math.min(8,Math.max(0,combo-1)):1;audio.play().catch(()=>{});},stopAudio(){},vibrate:()=>navigator.vibrate?.(15),
};
try {
  const manifest=await (await fetch('../levels/manifest.json')).json(),levels=new Map();
  for(const entry of flightPreview?[]:manifest.packs){const pack=await (await fetch('../levels/'+entry.file)).json();for(const level of pack.levels)levels.set(level.number,level);}
  const game=new CanvasGame(platform,{manifest,get:n=>copy(levels.get(n))});
  if(flightPreview){
    document.title='蝶舞连消 · 悠悠闯关乐';
    if(params.get('lang')==='en')game.s.save.settings.language='en';
    if(params.get('motion')==='0')game.s.save.settings.motion=false;
    if(params.get('large')==='1')game.s.save.settings.large=true;
    platform.leaveFlight=()=>{location.href=params.get('from')==='h5'?'./index.html':'./mini-preview.html';};
    game.homeAction('butterfly');
  }else if(riverPreview){
    // 独立样本只存在内存。第 2 关体验首灯，第 9 关体验点桥，夜景可看集齐效果。
    platform.exportFile=async()=>{throw Error('Isolated trial');};
    platform.importFile=async()=>null;
    if(riverParam!=='fresh'){
      const s=game.s.save,n=riverParam==='night'?24:Number(riverParam);
      s.lessonDone=true;
      for(let i=1;i<n;i++)s.completed[i]={score:100,elapsed:10};
      s.unlocked=n;collectEarned(s);
      if(n>=9){
        debugUnlockDeck(s,'opera',location.hostname);s.voyage.river=[2,3];
        s.lifecycle.guides.push('shuffle');
      }
      if(riverParam==='night'){
        s.voyage.river=[2,3,6,9,11,13,14,17,21,22];s.voyage.night=true;
        game.open('river');
      }else await game.start(n);
    }
    const label=document.querySelector('#error');
    label.textContent='闯关试玩 · 独立样本 · 刷新重置';
    label.style.cssText='position:fixed;top:1px;left:0;right:0;text-align:center;font-size:11px;color:#fff3d0;pointer-events:none';
  }else if(albumPreview){
    // 隔离试玩样本用于查看第 12 张的牌边和周活动，不允许将样本导出为普通存档。
    platform.exportFile=async()=>{throw Error('Isolated trial');};
    platform.importFile=async()=>null;
    if(albumParam==='climb')game.open('climb');
    else{
      const s=game.s.save;s.lessonDone=true;
      debugUnlockDeck(s,albumParam,location.hostname);
      s.voyage.prints={[albumParam]:FACES.slice(0,12)};
      game.previewDeck=albumParam;game.open('deck-preview');
    }
    const label=document.querySelector('#error');
    label.textContent='牌谱试玩 · 独立样本 · 刷新重置';
    label.style.cssText='position:fixed;top:1px;left:0;right:0;text-align:center;font-size:11px;color:#fff3d0;pointer-events:none';
  }else if(trailPreview){
    const s=game.s.save;s.lessonDone=true;
    for(let i=1;i<=3;i++)s.completed[i]={score:100,elapsed:10};
    s.unlocked=4;
    for(let i=1;i<trailParam;i++)s.collection.quests[i]={score:100,elapsed:10};
    debugUnlockDeck(s,'opera',location.hostname);
    platform.exportFile=async()=>{throw Error('Isolated trial');};
    platform.importFile=async()=>null;
    await game.startQuest(trailParam);
    const label=document.querySelector('#error');
    label.textContent='游历试玩 · 不保存进度';
    label.style.cssText='position:fixed;top:1px;left:0;right:0;text-align:center;font-size:11px;color:#fff3d0;pointer-events:none';
  }else if(new URLSearchParams(location.search).get('play')==='lantern')game.open('lantern');
  if(festivalPreview){game.open(new URLSearchParams(location.search).get('play')==='lantern'?'lantern':'festivals');const label=document.querySelector('#error');label.textContent='活动试玩 · 独立存档 / Event demo · Separate save';label.style.cssText='position:fixed;top:auto;bottom:0;left:0;right:0;padding:4px;background:#382a43;color:#ffe2a5;text-align:center;font-size:12px;pointer-events:none';}
} catch(error) {document.querySelector('#error').textContent='加载失败，请刷新重试 / Failed to load. Reload to retry.';console.error(error);}

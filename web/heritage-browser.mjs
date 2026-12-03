import {drawLandscape,drawMoon,drawBranch} from './heritage-art.mjs';
let observer,visibilityBound=false;
export function paintLandscape(theme='jade') {
  const canvas=document.querySelector('#landscape'),host=document.querySelector('#app');if(!canvas||!host)return;
  const w=host.clientWidth,h=host.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  drawLandscape(canvas.getContext('2d'),canvas.width,canvas.height,theme,false);
  // 只栅格化两张小画层；首页循环动画交给合成层，不逐帧重画整屏山水。
  for(const [id,width,height,draw]of [['ambient-moon',144,144,drawMoon],['ambient-branch',128,230,c=>drawBranch(c,theme)]]) {
    let layer=document.getElementById(id);if(!layer){layer=document.createElement('canvas');layer.id=id;layer.setAttribute('aria-hidden','true');host.insertBefore(layer,canvas.nextSibling);}
    const scale=w/390*dpr;layer.width=Math.round(width*scale);layer.height=Math.round(height*scale);const c=layer.getContext('2d');c.scale(layer.width/width,layer.height/height);if(theme!=='opera')draw(c);
    if(id==='ambient-moon')layer.style.top=(h*140/780-w*72/390)+'px';
  }
  if(!visibilityBound){visibilityBound=true;const visibility=()=>{host.dataset.ambient=document.hidden?'paused':'running';};document.addEventListener('visibilitychange',visibility);visibility();}
  if(!observer&&typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>paintLandscape(host.dataset.theme));observer.observe(host);}
}

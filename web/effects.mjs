import {pairFrame,drawMatch,LAST_MS,MATCH_MS} from './match-motion.mjs';
// 动效是可取消的表现层，不持有游戏状态。规则先结算、先保存，动画中断不会回滚或重复发奖。
const sessions = new Set();
export const motionAllowed = enabled => Boolean(enabled && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches);
export function cancelEffects(scope) {
  for (const session of [...sessions]) if (!scope || session.scope === scope) session.stop();
}
export function configureMotion(enabled) {
  document.documentElement.dataset.motion = enabled ? 'on' : 'off';
  if (!enabled) cancelEffects();
}
async function runMotion(enabled, sequence, scope = 'board') {
  if (!motionAllowed(enabled)) return;
  const animations = [], nodes = [], cleanups = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = false, release;
  const cancelled = new Promise(resolve => { release = resolve; });
  const session = {scope, stop() { stopped = true; animations.forEach(a => a.cancel()); release(); }};
  const visibility = () => { if (document.hidden) session.stop(); };
  const preference = () => { if (reduced.matches) session.stop(); };
  const context = {
    get stopped() { return stopped; },
    cleanup(fn) { cleanups.push(fn); },
    node(className, styles, host = document.body, tag = 'div') {
      const element = document.createElement(tag);
      element.className = className;
      element.setAttribute('aria-hidden', 'true');
      Object.assign(element.style, styles);
      if (!stopped) host.append(element);
      nodes.push(element);
      return element;
    },
    play(element, frames, options = {}) {
      if (stopped || !element?.isConnected || !element.animate) return Promise.resolve();
      const animation = element.animate(frames, {fill: 'both', easing: 'ease-out', ...options});
      animations.push(animation);
      return animation.finished.catch(() => {});
    },
  };
  sessions.add(session);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', session.stop);
  window.addEventListener('resize', session.stop);
  reduced.addEventListener?.('change', preference);
  // 即使浏览器没有触发 finished，也必须恢复交互；不能让表现层永久锁住棋盘。
  const deadline = setTimeout(session.stop, 1800);
  try { await Promise.race([sequence(context), cancelled]); }
  catch { /* 不支持动画或临时绘制失败时，直接保留已经结算好的最终画面。 */ }
  finally {
    clearTimeout(deadline);
    stopped = true;
    animations.forEach(a => a.cancel());
    nodes.forEach(node => node.remove());
    cleanups.forEach(cleanup => cleanup());
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', session.stop);
    window.removeEventListener('resize', session.stop);
    reduced.removeEventListener?.('change', preference);
    sessions.delete(session);
  }
}
const rectStyle = rect => ({left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px'});
const pop = [{transform:'scale(.86)',opacity:.3},{transform:'scale(1.06)',opacity:1,offset:.55},{transform:'scale(1)',opacity:1}];
export function animatePick({button, source, target, mate, mateRect, createFace, enabled, finish=null, accent=''}) {
  return runMotion(enabled, async fx => {
    const partnerImage = mate?.querySelector('img');
    const original = button.style.visibility, partnerOriginal = partnerImage?.style.visibility;
    fx.cleanup(() => { button.style.visibility = original; if (partnerImage) partnerImage.style.visibility = partnerOriginal; });
    button.style.visibility = 'hidden';
    if(!mateRect){
      const flying=fx.node('tile-flight',rectStyle(source));
      flying.append(createFace());
      await fx.play(flying, [
        {transform:'translate(0,0) scale(1)',opacity:1},
        {transform:`translate(${target.left-source.left}px,${target.top-source.top}px) scale(${target.width/source.width},${target.height/source.height})`,opacity:1},
      ], {duration:180,easing:'cubic-bezier(.25,.65,.3,1)'});
      return;
    }
    if(partnerImage)partnerImage.style.visibility='hidden';
    const rect=r=>({x:r.left,y:r.top,w:r.width,h:r.height});
    const duration=finish?LAST_MS:MATCH_MS;
    const sample=elapsed=>pairFrame(rect(source),rect(mateRect),finish,elapsed);
    // 按相同的时间线生成关键帧，浏览器只合成位移与透明度，不在每帧读取布局。
    const work=[mateRect,source].map((r,i)=>{
      const tile=fx.node('tile-pair-pop',rectStyle(r));tile.append(createFace());
      const frames=Array.from({length:41},(_,k)=>{
        const f=sample(duration*k/40).tiles[i];
        const dx=f.x+f.w/2-r.left-r.width/2,dy=f.y+f.h/2-r.top-r.height/2;
        return {transform:`translate(${dx}px,${dy}px) rotate(${f.angle}rad) scale(${f.scale*f.w/r.width},${f.scale*f.h/r.height})`,opacity:f.alpha};
      });
      return fx.play(tile,frames,{duration,easing:'linear'});
    });
    const {x,y}=sample(0),size=finish?224:152;
    const petals=fx.node('match-petals',{left:x-size/2+'px',top:y-size/2+'px',width:size+'px',height:size+'px'},document.body,'canvas');
    petals.width=petals.height=size*2;
    const c=petals.getContext?.('2d');
    if(c){
      c.scale(2,2);
      let raf;
      const start=performance.now();
      const draw=now=>{
        if(fx.stopped)return;
        const frame=sample(now-start);
        c.clearRect(0,0,size,size);
        drawMatch(c,{...frame,x:size/2,y:size/2},!!finish,!!accent);
        if(frame.progress<1)raf=requestAnimationFrame(draw);
      };
      raf=requestAnimationFrame(draw);
      fx.cleanup(()=>cancelAnimationFrame(raf));
    }
    if(accent&&!finish){
      const seal=fx.node('combo-ink',{left:x+'px',top:y+'px'});
      seal.textContent=accent;
      work.push(fx.play(seal,[{opacity:0,transform:'translate(-50%,-40%) scale(.6)'},{opacity:1,offset:.35,transform:'translate(-50%,-65%)'},{opacity:0,transform:'translate(-50%,-100%)'}],{delay:196,duration:duration-196}));
    }
    await Promise.all(work);
  });
}
export function captureTiles(root) {
  return new Map([...root.querySelectorAll('.tile[data-id], .slot[data-id]')].map(tile => [tile.dataset.id,tile.getBoundingClientRect()]));
}
export function animateBoard(board, kind, enabled, title = "") {
  return runMotion(enabled, fx => {
    const tiles=[...board.querySelectorAll('.tile')], area=board.getBoundingClientRect();
    const opening = kind === 'opening';
    const work = [];
    // 开局保留约一秒的完整发牌节奏；关卡再大也不按牌数无限延长等待。
    const spread = Math.min(420, Math.max(0, tiles.length - 1) * 35);
    const originX = area.left + area.width / 2;
    const originY = area.top + area.height - Math.min(80, area.height * .22);
    if (opening && tiles.length) {
      const stack = fx.node('deal-stack', {left: originX - 25 + 'px', top: originY - 34 + 'px'});
      work.push(fx.play(stack, [
        {transform:'translateY(14px) scale(.7)',opacity:0},
        {transform:'translateY(0) scale(1)',opacity:1,offset:.16},
        {transform:'translateY(0) scale(1)',opacity:1,offset:.55},
        {transform:'translateY(-8px) scale(.75)',opacity:0},
      ], {duration:900}));
      const caption = fx.node('deal-caption', {left:area.left+'px',top:area.top+8+'px',width:area.width+'px'});
      caption.textContent = title;
      work.push(fx.play(caption, [
        {transform:'translateY(8px)',opacity:0},
        {transform:'translateY(0)',opacity:1,offset:.18},
        {transform:'translateY(0)',opacity:1,offset:.72},
        {transform:'translateY(-6px)',opacity:0},
      ], {duration:1100}));
    }
    work.push(...tiles.map((tile,index) => {
      const rect=tile.getBoundingClientRect();
      if (opening) {
        const dx=originX-rect.left-rect.width/2, dy=originY-rect.top-rect.height/2;
        // DOM 已按层、行、列排列：先铺底层，再盖上层，不改变真实棋盘坐标或层级。
        return fx.play(tile, [
          {transform:`translate(${dx}px,${dy}px) scale(.45) rotate(${index%2?9:-9}deg)`,opacity:0},
          {transform:`translate(${dx*.8}px,${dy*.8}px) scale(.62) rotate(${index%2?5:-5}deg)`,opacity:1,offset:.18},
          {transform:'translate(0,-7px) scale(1.035) rotate(0deg)',opacity:1,offset:.78},
          {transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},
        ], {duration:580,delay:100+index/Math.max(1,tiles.length-1)*spread,easing:'cubic-bezier(.2,.65,.25,1)'});
      }
      if(kind==='shuffle-out') return fx.play(tile,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${(area.left+area.width/2-rect.left-rect.width/2)*.35}px,${(area.top+area.height/2-rect.top-rect.height/2)*.35}px) scale(.55) rotate(8deg)`,opacity:0}],{duration:170});
      return fx.play(tile,[{transform:`translateY(${kind==='resume'?5:24}px) scale(${kind==='resume'?.98:.78})`,opacity:0},{transform:'translateY(0) scale(1)',opacity:1}],{duration:kind==='resume'?160:240,delay:kind==='resume'?0:Math.min(110,index/Math.max(1,tiles.length-1)*110),easing:'cubic-bezier(.2,.75,.25,1)'});
    }));
    return Promise.all(work);
  });
}
export function animateRestore(root, before, enabled) {
  return runMotion(enabled, fx => Promise.all([...root.querySelectorAll('.tile[data-id], .slot[data-id]')].map(tile => {
    const old=before.get(tile.dataset.id), rect=tile.getBoundingClientRect();
    if(old && Math.abs(old.left-rect.left)<1 && Math.abs(old.top-rect.top)<1) return;
    return fx.play(tile,old ? [{transform:`translate(${old.left-rect.left}px,${old.top-rect.top}px) scale(${old.width/rect.width},${old.height/rect.height})`,opacity:.7},{transform:'translate(0,0) scale(1)',opacity:1}] : pop,{duration:280,easing:'cubic-bezier(.2,.75,.3,1)'});
  })));
}
export function pulse(element, kind, enabled) {
  const frames=kind==='warning' ? [{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(-2px)'},{transform:'translateX(0)'}] : kind==='score' ? [{transform:'scale(1)'},{transform:'scale(1.13)',offset:.35},{transform:'scale(1)'}] : pop;
  return runMotion(enabled,fx=>fx.play(element,frames,{duration:kind==='warning'?220:260}),'feedback');
}
export function enterHome(home, enabled) {
  return runMotion(enabled,fx=>Promise.all(['#home-art'].map((selector,index)=>fx.play(home.querySelector(selector),[{transform:'translateY(12px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:220,delay:index*45}))),'screen');
}
export function enterPanel(modal, fresh, enabled) {
  cancelEffects('panel');
  return runMotion(enabled,fx=>{
    const work=[fx.play(fresh?modal:modal.querySelector('#modal-content'),fresh?[{transform:'translateY(14px) scale(.96)',opacity:0},{transform:'translateY(0) scale(1)',opacity:1}]:[{opacity:.4},{opacity:1}],{duration:fresh?190:110})];
    [...modal.querySelectorAll('.task-card,.journey-art,.travel-card,.album-item,.league-row,.level-grid button,.sign-grid > div')].slice(0,10).forEach((element,index)=>work.push(fx.play(element,[{transform:'translateY(6px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:160,delay:index*12})));
    return Promise.all(work);
  },'panel');
}
export function celebrate(modal, kind, enabled) {
  return runMotion(enabled,async fx=>{
    const layer=fx.node('celebration-layer',{},modal), count=kind==='win'?18:10;
    const work=[];
    const accent=modal.querySelector(kind==='win'?'.victory':'.claim-receipt') || modal.querySelector('#modal-title');
    work.push(fx.play(accent,pop,{duration:360}));
    for(let i=0;i<count;i++) {
      const angle=(i/count)*Math.PI*2;
      const particle=fx.node('celebration-particle',{left:'50%',top:kind==='win'?'26%':'18%',background:['#d5b886','#a8bd99','#cbb2c0','#ecddad'][i%4]},layer);
      work.push(fx.play(particle,[{transform:'translate(0,0) rotate(0) scale(.3)',opacity:0},{opacity:.95,offset:.15},{transform:`translate(${Math.cos(angle)*(70+i%3*20)}px,${Math.sin(angle)*45+75}px) rotate(${i%2?180:-180}deg) scale(.8)`,opacity:0}],{duration:kind==='win'?700:520,delay:i%3*25}));
    }
    await Promise.all(work);
  },'panel');
}

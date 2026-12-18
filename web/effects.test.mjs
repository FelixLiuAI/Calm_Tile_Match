import test from 'node:test';
import assert from 'node:assert/strict';
import { animatePick, animateBoard, cancelEffects, configureMotion } from './effects.mjs';

// 用可控的动画时钟验证中断与清理，避免把真实渲染帧率当成规则正确性的前提。
async function environment(run) {
  const originals = Object.fromEntries(['document','window','matchMedia'].map(key=>[key,globalThis[key]]));
  const animations = [];
  let fail = false;
  class Element extends EventTarget {
    style = {visibility:''}; dataset = {}; children = []; isConnected = true;
    append(child) { child.parent = this; child.isConnected = true; this.children.push(child); }
    remove() { this.isConnected = false; if(this.parent) this.parent.children = this.parent.children.filter(x=>x!==this); }
    setAttribute() {}
    querySelector() { return this.children[0]; }
    querySelectorAll() { return this.children; }
    getBoundingClientRect() { return {left:0,top:0,width:40,height:60}; }
    animate() {
      if(fail) throw new Error('animation unavailable');
      let resolve, reject;
      const animation={finished:new Promise((a,b)=>{resolve=a;reject=b;}),finish:()=>resolve(),cancel:()=>reject(new Error('cancelled'))};
      animations.push(animation); return animation;
    }
  }
  const document = Object.assign(new EventTarget(),{hidden:false,body:new Element(),documentElement:new Element(),createElement:()=>new Element()});
  const window = new EventTarget(), preference = Object.assign(new EventTarget(),{matches:false});
  Object.assign(globalThis,{document,window,matchMedia:()=>preference});
  const button = new Element(), mate = new Element(), partner = new Element(); mate.append(partner);
  const args={button,mate,source:button.getBoundingClientRect(),target:{left:100,top:0,width:30,height:45},mateRect:{left:60,top:0,width:30,height:45},createFace:()=>new Element(),enabled:true};
  try { await run({args,document,window,preference,animations,partner,Element,setFailure:()=>{fail=true;}}); }
  finally { cancelEffects(); for(const [key,value] of Object.entries(originals)) { if(value===undefined) delete globalThis[key]; else globalThis[key]=value; } }
}

test('disabled, hidden and reduced motion never hide real tiles or create effects',async()=>environment(async e=>{
  await animatePick({...e.args,enabled:false});
  e.document.hidden=true; await animatePick(e.args);
  e.document.hidden=false; e.preference.matches=true; await animatePick(e.args);
  assert.equal(e.animations.length,0); assert.equal(e.document.body.children.length,0); assert.equal(e.args.button.style.visibility,'');
}));

test('completed match cleans every overlay and restores original visibility',async()=>environment(async e=>{
  const finished=animatePick(e.args);
  assert.equal(e.args.button.style.visibility,'hidden');
  e.animations[0].finish();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(e.partner.style.visibility,'hidden');
  assert.deepEqual(e.document.body.children.map(n=>n.className),['tile-pair-pop','tile-pair-pop','match-petals']);
  e.animations.forEach(a=>a.finish()); await finished;
  assert.equal(e.document.body.children.length,0); assert.equal(e.args.button.style.visibility,''); assert.equal(e.partner.style.visibility,'');
}));

test('background, resize and motion switch release unfinished animation promises',async()=>{
  for(const trigger of ['background','resize','switch']) await environment(async e=>{
    const finished=animatePick(e.args);
    if(trigger==='background') {e.document.hidden=true;e.document.dispatchEvent(new Event('visibilitychange'));}
    if(trigger==='resize') e.window.dispatchEvent(new Event('resize'));
    if(trigger==='switch') configureMotion(false);
    await finished;
    assert.equal(e.document.body.children.length,0); assert.equal(e.args.button.style.visibility,'');
    if(trigger==='switch') assert.equal(e.document.documentElement.dataset.motion,'off');
  });
});

test('animation API failure restores hidden tiles and removes overlays',async()=>environment(async e=>{
  e.setFailure(); await animatePick(e.args);
  assert.equal(e.document.body.children.length,0); assert.equal(e.args.button.style.visibility,'');
}));

test('board scope cancellation does not leave deal animations pending',async()=>environment(async e=>{
  const board=new e.Element(); board.append(new e.Element()); board.append(new e.Element());
  const finished=animateBoard(board,'deal',true);
  assert.equal(e.animations.length,2); cancelEffects('board'); await finished;
  // 后续动画仍可正常开始，取消不会成为永久全局开关。
  const next=animateBoard(board,'resume',true); assert.equal(e.animations.length,4);
  e.animations.forEach(a=>a.finish()); await next;
}));

test('opening is replayable and cancellation removes its deck and caption',async()=>environment(async e=>{
  const board=new e.Element(); board.append(new e.Element()); board.append(new e.Element());
  for (const interrupted of [true,false]) {
    const finished=animateBoard(board,'opening',true,'Level 7');
    assert.equal(e.document.body.children.length,2);
    assert.equal(e.document.body.children[1].textContent,'Level 7');
    if(interrupted) e.window.dispatchEvent(new Event('resize'));
    else e.animations.forEach(a=>a.finish());
    await finished;
    assert.equal(e.document.body.children.length,0);
    assert.equal(board.children.length,2);
  }
}));

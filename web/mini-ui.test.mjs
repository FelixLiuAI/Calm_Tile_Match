import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CanvasGame} from './mini/ui.mjs';
const manifest=JSON.parse(readFileSync(new URL('./levels/manifest.json',import.meta.url)));
function setup(){const map=new Map(),ctx=new Proxy({},{get:(_,key)=>key==='measureText'?text=>({width:String(text).length*8}):key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});const canvas={getContext:()=>ctx};const p={canvas,storage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},info:()=>({width:360,height:640,dpr:1,top:88,bottom:30}),createCanvas:()=>canvas,requestFrame:()=>1,cancelFrame(){},onTouch(){},onHide(){},onShow(){},onResize(){},updateState:()=> 'current',version:'0.5.0'};return new CanvasGame(p,{manifest});}

test('all Canvas menus render in both languages and keep hit regions within small-screen panel',()=>{
  const ui=setup();ui.guide={title:'每天一局新挑战',text:'每天一局新挑战'};
  for(const lang of ['zh','en'])for(const panel of ['settings','levels','chapters','signin','tasks','event','supplies','achievements','themes','ranks','seasons','daily','months','profile','records','receipts','help','updates','about','campaign','guide']){
    ui.s.save.settings.language=lang;ui.panel=panel;ui.scroll=0;ui.draw(1000);
    assert.ok(ui.panelData().title,`${lang}/${panel}`);
    for(const r of ui.targets){assert.ok(r.x>=0&&r.x+r.w<=390);assert.ok(r.y>=ui.top&&r.y+r.h<=ui.height-ui.bottom,`${lang}/${panel}`);}
    ui.scroll=ui.maxScroll;ui.draw(1100);
    for(const r of ui.targets)assert.ok(r.y+r.h<=ui.height-ui.bottom,`${lang}/${panel} scrolled`);
  }
});

test('scroll and secondary fingers cannot activate a button accidentally',()=>{
  const ui=setup();let clicks=0;ui.targets=[{x:0,y:0,w:390,h:800,action:()=>clicks++}];ui.panel='settings';ui.maxScroll=500;
  ui.touchStart({identifier:1,clientX:100,clientY:400});ui.touchEnd({identifier:2,clientX:100,clientY:400});assert.equal(clicks,0);assert.ok(ui.pointer);
  ui.touchMove({identifier:1,clientX:100,clientY:200});ui.touchEnd({identifier:1,clientX:100,clientY:200});assert.equal(clicks,0);assert.ok(ui.scroll>0);
});

test('chapter index reaches 991–1000 without unlocking and returns to current progress',()=>{
  const ui=setup();ui.s.save.unlocked=101;ui.open('levels');assert.equal(ui.levelPage,10);
  ui.open('chapters');assert.equal(ui.chapterPage,1);
  const press=label=>{const row=ui.panelData().rows.find(r=>r.label===label);assert.ok(row&&!row.disabled,label);row.action();};
  press('最后一组章节');assert.equal(ui.chapterPage,9);
  press('第 100 章 · 991–1000');assert.equal(ui.levelPage,99);
  assert.equal(ui.panelData().rows.filter(r=>/^第 \d+ 关$/.test(r.label)).length,10);
  assert.equal(ui.panelData().rows.find(r=>r.label==='第 1000 关').disabled,true);
  assert.equal(ui.panelData().rows.find(r=>r.label==='下一章').disabled,true);
  press('定位当前进度');assert.equal(ui.levelPage,10);assert.equal(ui.s.save.unlocked,101);
  ui.s.save.unlocked=1000;ui.open('levels');assert.equal(ui.panelData().rows.find(r=>r.label==='第 1000 关').disabled,false);
});

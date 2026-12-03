import {GUIDE_CONFIG} from './liveops-config.mjs';
import { startLantern, lanternView, turnLantern, hintLantern } from './lantern.mjs';
import { recordFestivalWin, festivalViews } from './festivals.mjs';
import { FESTIVALS } from './festival-config.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CanvasGame} from './mini/ui.mjs';
import {translate} from './i18n.mjs';
const manifest=JSON.parse(readFileSync(new URL('./levels/manifest.json',import.meta.url)));
function setup({freshGuides=false}={}){const map=new Map(),ctx=new Proxy({},{get:(_,key)=>key==='measureText'?text=>({width:String(text).length*8}):key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});const canvas={getContext:()=>ctx};const p={canvas,storage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},info:()=>({width:360,height:640,dpr:1,top:88,bottom:30}),createCanvas:()=>canvas,requestFrame:()=>1,cancelFrame(){},onTouch(){},onHide(){},onShow(){},onResize(){},updateState:()=> 'current',version:'0.5.0'};const ui=new CanvasGame(p,{manifest});if(!freshGuides)ui.s.save.lifecycle.guides=Object.keys(GUIDE_CONFIG);return ui;}

test('all Canvas menus render in both languages and keep hit regions within small-screen panel',()=>{
  const ui=setup();ui.guide={title:'每天一局新挑战',text:'每天一局新挑战'};
  for(const lang of ['zh','en'])for(const panel of ['play-garden','lantern','lantern-levels','deck-preview','collection','decks','quests','quest-intro','garden','play-notes','settings','levels','chapters','signin','tasks','event','festivals','supplies','achievements','themes','ranks','seasons','daily','months','profile','records','receipts','help','updates','about','campaign','guide']){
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

test('portrait try-on is a draft; locked frames cannot save and owned cosmetics persist only on save',()=>{
  const ui=setup(),original={...ui.s.save.localProfile};ui.open('profile');
  const choose=(type,id)=>ui.panelData().rows.filter(r=>r.type===type).flatMap(r=>r.gallery).find(r=>r[type]===id).action();
  choose('avatar','sun');choose('frame','star');ui.draw(1000);
  assert.deepEqual(ui.s.save.localProfile,original);let save=ui.panelData().rows.find(r=>r.label==='保存资料');assert.equal(save.disabled,true);save.action();assert.deepEqual(ui.s.save.localProfile,original);
  ui.close();ui.open('profile');assert.deepEqual(ui.profileDraft,original);
  choose('avatar','owl');choose('frame','lilac');save=ui.panelData().rows.find(r=>r.label==='保存资料');assert.equal(save.disabled,false);save.action();
  assert.equal(ui.s.save.localProfile.avatar,'owl');assert.equal(ui.s.save.localProfile.frame,'lilac');assert.equal(ui.s.failedSave,false);
  ui.open('ranks');const self=ui.panelData().rows.find(r=>r.ranking?.id==='self').ranking;assert.equal(self.avatar,'owl');assert.equal(self.frame,'lilac');ui.draw(2000);
});

test('Canvas unlock detail navigates to challenges and claim/equip is gated by earned progress',()=>{
  const ui=setup();ui.open('themes');
  const blue=ui.panelData().rows.findIndex(r=>r.text?.startsWith('湖蓝'));
  ui.panelData().rows[blue+1].action();assert.equal(ui.panel,'unlock');assert.ok(ui.panelData().rows.some(r=>r.text==='挑战天数 0/3'));
  ui.panelData().rows.find(r=>r.label==='去每日挑战').action();assert.equal(ui.panel,'daily');
  for(let i=1;i<=3;i++)ui.s.save.journey.daily[`2026-11-0${i}`]={score:100,elapsed:10};
  ui.open('unlock');ui.panelData().rows.find(r=>r.label==='领取并使用').action();assert.equal(ui.s.save.settings.theme,'blue');assert.equal(ui.panel,'themes');
  for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.open('unlock');ui.draw(1000);ui.scroll=ui.maxScroll;ui.draw(1100);for(const r of ui.targets)assert.ok(r.y+r.h<=ui.height-ui.bottom);}
});

test('Canvas batch claim reports gains once without replacing selected profile or theme',()=>{
  const ui=setup();ui.s.save.completed[1]={score:100,elapsed:10};const old={...ui.s.save.settings};ui.claimAll();assert.match(ui.notice,/已领取 [1-9]/);const balance={...ui.s.save.inventory};ui.claimAll();assert.match(ui.notice,/已领取 0/);assert.deepEqual(ui.s.save.inventory,balance);assert.equal(ui.s.save.settings.theme,old.theme);
});

// 首页使用真实微信安全区尺寸，新增目标卡不能挤掉菜单和底部说明。
test('home primary action, focus card and menu remain inside 360x640 safe area',()=>{
 const ui=setup();for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.screen='home';ui.panel=null;ui.draw(1000);assert.equal(ui.targets.length,11);for(const r of ui.targets)assert.ok(r.y>=ui.top&&r.y+r.h<=ui.height-ui.bottom-48,JSON.stringify(r));}
});

test('Canvas English copy wraps whole words while Chinese and long words still fit',()=>{
 const ui=setup(),lines=[];ui.text=t=>lines.push(t);ui.wrap('A quiet garden',0,0,56,15);assert.deepEqual(lines,['A quiet','garden']);lines.length=0;ui.wrap('宁静游园花开',0,0,24,15);assert.deepEqual(lines,['宁静游','园花开']);lines.length=0;ui.wrap('花开了。',0,0,24,15);assert.deepEqual(lines,['花开','了。']);lines.length=0;ui.wrap('abcdefgh',0,0,24,15);assert.deepEqual(lines,['abc','def','gh']);
});

// 收藏必须实际解锁才允许换装，界面动作应与保存状态一致。
test('Canvas collection claim, placement and deck equip persist without spending tools',()=>{
 const ui=setup();ui.s.save.completed[1]={score:100,elapsed:10};const before={...ui.s.save.inventory};
 ui.open('collection');ui.panelData().rows.find(r=>r.label==='收藏并摆放').action();
 assert.deepEqual(ui.s.save.collection.claimed,['treasure-1']);assert.deepEqual(ui.s.save.collection.placed,['treasure-1']);
 ui.open('decks');const rows=ui.panelData().rows,index=rows.findIndex(r=>r.text==='四时花木');assert.ok(index>=0);rows.slice(index).find(r=>r.label==='使用这套牌面').action();assert.equal(ui.s.save.settings.deck,'botanical');
 ui.previewDeck='botanical';ui.open('deck-preview');assert.equal(ui.panelData().rows.filter(r=>r.faces).flatMap(r=>r.faces).length,18);
 ui.open('collection');ui.panelData().rows.find(r=>r.label==='收起').action();assert.deepEqual(ui.s.save.collection.placed,[]);assert.deepEqual(ui.s.save.inventory,before);assert.equal(ui.s.failedSave,false);
});

// 真实 Canvas 按钮走会话存档与奖励接口，小屏中英切换后不产生屏外点击区。
test('festival Canvas preview, earned mission and light reward buttons use shared persistent state',()=>{
 const ui=setup(),now=Date.parse(FESTIVALS[0].startsAt);ui.s.now=()=>now;
 for(let n=1;n<=3;n++)ui.s.save.completed[n]={score:1,elapsed:1};
 for(let n=1;n<=3;n++)recordFestivalWin(ui.s.save,{status:'won',level:n,finishedAt:now},now);
 ui.open('festivals');assert.ok(ui.panelData().rows.some(r=>r.label==='收取灯笼'&&!r.disabled));
 ui.panelData().rows.find(r=>r.label==='收取灯笼').action();assert.equal(festivalViews(ui.s.save,now)[0].amount,3);
 const balance=ui.s.save.inventory.hint;ui.panelData().rows.find(r=>r.label==='点亮并领奖'&&!r.disabled).action();assert.equal(ui.s.save.inventory.hint,balance+2);assert.equal(ui.s.failedSave,false);
 for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.open('festivals');ui.draw(1000);ui.scroll=ui.maxScroll;ui.draw(1200);for(const r of ui.targets)assert.ok(r.y>=ui.top&&r.y+r.h<=ui.height-ui.bottom);}
});

test('opera theme supports an independent stage toggle, gallery and classic background selection',()=>{
 const ui=setup();ui.s.save.settings.deck='opera';ui.s.save.settings.operaStage=true;
 ui.open('themes');ui.panelData().rows.find(r=>r.label==='戏台氛围 · 开').action();assert.equal(ui.s.save.settings.operaStage,false);
 ui.panelData().rows.find(r=>r.label==='戏台氛围 · 关').action();assert.equal(ui.s.save.settings.operaStage,true);
 ui.panelData().rows.find(r=>r.label==='✓ 青竹').action();assert.equal(ui.s.save.settings.operaStage,false);assert.equal(ui.s.save.settings.deck,'opera');
 for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.open('collection');ui.draw(1000);assert.ok(ui.panelData().rows.some(r=>r.operaBanner));ui.previewDeck='opera';ui.open('deck-preview');ui.draw(1100);assert.equal(ui.panelData().rows.filter(r=>r.faces).flatMap(r=>r.faces).length,18);}
});

// 真实触控命中棋盘，不能把滑动当旋转；选关和语言切换后两种尺寸均守住安全区。
test('Lantern Canvas touches, pause/resume and all board sizes retain independent persistent progress',()=>{
 const ui=setup();ui.open('lantern');ui.draw(1000);
 const cell=ui.targets.find(t=>t.w===82.5);assert.ok(cell);const x=(cell.x+cell.w/2)*ui.scale,y=(cell.y+cell.h/2)*ui.scale;
 ui.touchStart({identifier:1,clientX:x,clientY:y});ui.touchEnd({identifier:1,clientX:x,clientY:y});assert.equal(lanternView(ui.s.save).moves,1);assert.equal(ui.s.failedSave,false);
 ui.close();ui.open('lantern');assert.equal(lanternView(ui.s.save).moves,1);
 for(let n=1;n<=20;n++){startLantern(ui.s.save,n);while(!lanternView(ui.s.save).won){const h=hintLantern(ui.s.save);turnLantern(ui.s.save,h.index,ui.s.time());}
  for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.open('lantern');ui.draw(1000);ui.scroll=ui.maxScroll;ui.draw(1100);for(const t of ui.targets)assert.ok(t.y>=ui.top&&t.y+t.h<=ui.height-ui.bottom,`${n}/${lang}`);}
 }
 assert.equal(ui.s.save.game,null);assert.deepEqual(ui.s.save.inventory,{hint:10,undo:15,shuffle:5});
});

test('Canvas lantern milestones show earned rewards, persist a single claim and guide off-season clears',()=>{
 const ui=setup();ui.s.now=()=>Date.parse('2026-12-01T10:00:00+08:00');
 ui.open('lantern-rewards');assert.ok(ui.panelData().rows.filter(r=>r.label==='未达成').every(r=>r.disabled));
 startLantern(ui.s.save,1);while(!lanternView(ui.s.save).won){const h=hintLantern(ui.s.save);turnLantern(ui.s.save,h.index,ui.s.time());}
 ui.open('lantern');assert.ok(ui.panelData().rows.some(r=>r.text?.startsWith('最佳 ')));assert.ok(!ui.panelData().rows.some(r=>r.label==='查看灯会奖励'));
 ui.panelData().rows.find(r=>r.label==='灯阵奖励待领取').action();assert.equal(ui.panel,'lantern-rewards');
 const balance=ui.s.save.inventory.hint;ui.panelData().rows.find(r=>r.label==='领取奖励').action();assert.equal(ui.s.save.inventory.hint,balance+2);assert.equal(ui.s.failedSave,false);
 assert.ok(ui.panelData().rows.some(r=>r.label==='已领取'&&r.disabled));
 for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.open('lantern-rewards');ui.draw(1000);ui.scroll=ui.maxScroll;ui.draw(1100);for(const t of ui.targets)assert.ok(t.y>=ui.top&&t.y+t.h<=ui.height-ui.bottom);}
});

test('first-entry guides cover direct routes, acknowledge on dismissal, persist and remain rereadable',()=>{
 const ui=setup({freshGuides:true}),original={...ui.s.save.inventory};
 for(const panel of ['lantern','quests','collection','decks','festivals','event','daily','achievements','ranks']){
  ui.open(panel);assert.equal(ui.panel,'guide',panel);const id=ui.guideId;
  assert.ok(!ui.s.save.lifecycle.guides.includes(id),'opening alone must not acknowledge');
  ui.panelData().rows.find(r=>r.label==='跳过说明').action();assert.equal(ui.panel,panel);assert.ok(ui.s.save.lifecycle.guides.includes(id));
  ui.close();ui.open(panel);assert.equal(ui.panel,panel,'repeat visit skips guide');ui.close();
 }
 const restored=new CanvasGame(ui.p,{manifest});restored.open('lantern');assert.equal(restored.panel,'lantern');
 assert.deepEqual(restored.s.save.inventory,original);assert.equal(restored.s.save.game,null);
 restored.open('settings');restored.panelData().rows.find(r=>r.label==='功能说明').action();assert.equal(restored.panel,'guide-list');assert.ok(restored.panelData().rows.some(r=>r.text===GUIDE_CONFIG.lantern.text));
 for(const lang of ['zh','en']){restored.s.save.settings.language=lang;restored.draw(1000);restored.scroll=restored.maxScroll;restored.draw(1200);for(const t of restored.targets)assert.ok(t.y>=restored.top&&t.y+t.h<=restored.height-restored.bottom);}
 for(const guide of Object.values(GUIDE_CONFIG)){assert.notEqual(translate(guide.title,'en'),guide.title);assert.notEqual(translate(guide.text,'en'),guide.text);}
});
test('an interrupted first-entry guide returns on restart and collection goals open the correct courtyard',()=>{
 const ui=setup({freshGuides:true});ui.open('lantern');
 const restored=new CanvasGame(ui.p,{manifest});restored.open('lantern');assert.equal(restored.panel,'guide');restored.close();
 restored.openCollectionTarget({court:2});assert.equal(restored.panel,'guide');restored.close();assert.equal(restored.panel,'collection');assert.equal(restored.s.save.collection.court,2);
});

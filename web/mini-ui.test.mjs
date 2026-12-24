import {lobbyView, lobbyLayout, lobbyTargets, moreLinks} from './lobby.mjs';
import {skyPeriod, sceneItems, lobbyFaces} from './lobby-art.mjs';
import {claimAvailable} from './engagement.mjs';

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
function setup({freshGuides=false}={}){const map=new Map(),ctx=new Proxy({},{get:(_,key)=>key==='measureText'?text=>({width:String(text).length*8}):['createLinearGradient','createRadialGradient'].includes(key)?()=>({addColorStop(){}}):()=>{},set:()=>true});const canvas={getContext:()=>ctx};const p={canvas,now:()=>Date.UTC(2026,11,18,4),storage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},info:()=>({width:360,height:640,dpr:1,top:88,bottom:30}),createCanvas:()=>canvas,requestFrame:()=>1,cancelFrame(){},onTouch(){},onHide(){},onShow(){},onResize(){},updateState:()=> 'current',version:'0.5.0'};const ui=new CanvasGame(p,{manifest});if(!freshGuides)ui.s.save.lifecycle.guides=Object.keys(GUIDE_CONFIG);return ui;}

test('all Canvas menus render in both languages and keep hit regions within small-screen panel',()=>{
  const ui=setup();ui.guide={title:'每天一局新挑战',text:'每天一局新挑战'};
  for(const lang of ['zh','en'])for(const panel of ['river','panorama','climb','hunt','show','fortune','album','more','rewards','play-garden','lantern','lantern-levels','deck-preview','collection','decks','quests','quest-intro','garden','play-notes','settings','levels','chapters','signin','tasks','event','festivals','supplies','achievements','themes','ranks','seasons','daily','months','profile','records','receipts','help','updates','about','campaign','guide']){
    ui.s.save.settings.language=lang;ui.s.save.settings.large=true;ui.panel=panel;ui.scroll=0;ui.draw(1000);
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
 const ui=setup();for(const lang of ['zh','en']){ui.s.save.settings.language=lang;ui.screen='home';ui.panel=null;ui.draw(1000);assert.equal(ui.targets.length,10);assert.deepEqual(ui.targets.slice(-4).map(r=>r.id),['levels','daily','rewards','more']);for(const r of ui.targets)assert.ok(r.y>=ui.top&&r.y+r.h<=ui.height-ui.bottom,JSON.stringify(r));}
});

test('Canvas English copy wraps whole words while Chinese and long words still fit',()=>{
 const ui=setup(),lines=[];ui.text=t=>lines.push(t);ui.wrap('A quiet garden',0,0,56,15);assert.deepEqual(lines,['A quiet','garden']);lines.length=0;ui.wrap('宁静游园花开',0,0,24,15);assert.deepEqual(lines,['宁静游','园花开']);lines.length=0;ui.wrap('花开了。',0,0,24,15);assert.deepEqual(lines,['花开','了。']);lines.length=0;ui.wrap('abcdefgh',0,0,24,15);assert.deepEqual(lines,['abc','def','gh']);
});

// 收藏必须实际解锁才允许换装，界面动作应与保存状态一致。
test('Canvas collection claim, placement and deck equip persist without spending tools',()=>{
 const ui=setup();ui.s.save.completed[1]={score:100,elapsed:10};const before={...ui.s.save.inventory};
 ui.s.importSave(ui.s.save);ui.open('collection');
 assert.deepEqual(ui.s.save.collection.claimed,['treasure-1']);assert.deepEqual(ui.s.save.collection.placed,['treasure-1']);
 ui.open('decks');const card=ui.panelData().rows.find(r=>r.deck==='botanical');assert.ok(card.owned);card.action();ui.panelData().rows.find(r=>r.label==='使用这套牌面').action();assert.equal(ui.s.save.settings.deck,'botanical');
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
 for(const panel of ['lantern','quests','festivals','event','daily','achievements','ranks']){
  ui.open(panel);assert.equal(ui.panel,'guide',panel);const id=ui.guideId;
  assert.ok(!ui.s.save.lifecycle.guides.includes(id),'opening alone must not acknowledge');
  ui.panelData().rows.find(r=>r.label==='跳过说明').action();assert.equal(ui.panel,panel);assert.ok(ui.s.save.lifecycle.guides.includes(id));
  ui.close();ui.open(panel);assert.equal(ui.panel,panel,'repeat visit skips guide');ui.close();
 }
 const restored=new CanvasGame(ui.p,{manifest});restored.open('lantern');assert.equal(restored.panel,'lantern');
 assert.deepEqual(restored.s.save.inventory,original);assert.equal(restored.s.save.game,null);
 restored.open('settings');restored.panelData().rows.find(r=>r.label==='功能说明').action();assert.equal(restored.panel,'guide-list');assert.ok(restored.panelData().rows.some(r=>r.text===GUIDE_CONFIG.lantern.text));
 for(const lang of ['zh','en']){restored.s.save.settings.language=lang;restored.draw(1000);restored.scroll=restored.maxScroll;restored.draw(1200);for(const t of restored.targets)assert.ok(t.y>=restored.top&&t.y+t.h<=restored.height-restored.bottom);}
 for(const guide of Object.values(GUIDE_CONFIG)){assert.notEqual(translate('en',guide.title),guide.title);assert.notEqual(translate('en',guide.text),guide.text);}
});
test('an interrupted first-entry guide returns on restart and collection goals open the correct courtyard',()=>{
 const ui=setup({freshGuides:true});ui.open('lantern');
 const restored=new CanvasGame(ui.p,{manifest});restored.open('lantern');assert.equal(restored.panel,'guide');restored.close();
 restored.openCollectionTarget({court:2});assert.equal(restored.panel,'collection');assert.equal(restored.s.save.collection.court,2);
});

test('win to equip, collection, and ranks always returns to an actionable settlement',async()=>{
 const ui=setup({freshGuides:true});
 const level=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))).levels[0];
 ui.s.catalog.get=()=>structuredClone(level);ui.s.save.settings.motion=false;ui.s.save.settings.autoFinish=false;
 ui.s.save.lessonDone=true;await ui.start(1);
 for(const id of level.solution)ui.take(id);
 assert.equal(ui.panel,'win');
 const press=label=>{const row=ui.panelData().rows.find(r=>r.label===label);assert.ok(row&&!row.disabled,label);row.action();};
 press('立即使用');assert.equal(ui.panel,'win');assert.equal(ui.s.save.settings.deck,'botanical');
 press('查看山水游记');assert.equal(ui.panel,'collection');ui.close();assert.equal(ui.panel,'win');
 press('排行榜');assert.equal(ui.panel,'guide');ui.close();assert.equal(ui.panel,'ranks');ui.close();
 assert.equal(ui.panel,'win');assert.ok(ui.panelData().rows.some(r=>r.label==='第 2 关'));
});
test('daily replacement names the right save and a cancelled replacement keeps the old tray',async()=>{
 const ui=setup();ui.s.save.settings.motion=false;ui.s.now=()=>Date.parse('2026-12-17T15:00:00+08:00');
 await ui.start(null,'2026-12-17');const before=structuredClone(ui.s.game);
 ui.p.confirm=async(title,body)=>{assert.equal(title,'更换挑战？');assert.ok(body.includes('主线牌局不受影响'));return false;};
 await ui.start(null,'2026-12-16');assert.equal(ui.s.game.dailyDate,before.dailyDate);assert.deepEqual(ui.s.game.tiles,before.tiles);
 ui.p.confirm=async()=>true;await ui.start(null,'2026-12-16');assert.equal(ui.s.game.dailyDate,'2026-12-16');
});

test('all campaign boards fit a 360 by 640 safe area with readable tile widths',()=>{
 const ui=setup();
 for(const pack of manifest.packs){
  const levels=JSON.parse(readFileSync(new URL('./levels/'+pack.file,import.meta.url))).levels;
  for(const g of levels){
   ui.s.game=g;
   for(const r of ui.layout().values()){
    assert.ok(r.w*ui.scale>=32,g.number);
    assert.ok(r.y>ui.top+160&&r.y+r.h<ui.height-ui.bottom-51,g.number);
    assert.ok(r.x>=0&&r.x+r.w<=390,g.number);
   }
  }
 }
});
test('a new player finds and tries Opera without touching the campaign, lost panels return to recovery',async()=>{
 const ui=setup({freshGuides:true});ui.s.save.settings.motion=false;
 await ui.start();const prior=structuredClone(ui.s.game);
 ui.open('decks');
 assert.equal(ui.panel,'decks');assert.equal(ui.panelData().rows.find(r=>r.deck).deck,'opera');
 ui.panelData().rows.find(r=>r.label==='免费试玩').action();
 assert.equal(ui.trial.id,'opera');ui.draw(1050);
 ui.panelData().rows.find(r=>r.label==='春风破冰').action();ui.draw(1100);
 assert.equal(ui.trial.kind,2);
 ui.panelData().rows.find(r=>r.label==='去收集').action();
 assert.ok(ui.panelData().rows.some(r=>r.text?.includes('20 关')));
 assert.deepEqual(ui.s.game,prior);assert.equal(ui.s.save.settings.deck,'classic');
 ui.s.game.status='lost';ui.open('supplies');ui.close();assert.equal(ui.panel,'lost');
});

test('home keeps all ten taps disjoint within the safe area on short and tall phones',()=>{
 for(const [h,top,bottom] of [[630,100,34],[693,95,33],[844,106,46],[960,92,30],[980,5,0]]){
  const areas=lobbyTargets(lobbyLayout(h,top,bottom),{goal:{action:'play'}},s=>s);
  for(const [i,a] of areas.entries()){
   assert.ok(a.y>=top&&a.y+a.h<=h-bottom&&a.h>=44&&a.x>=0&&a.x+a.w<=390);
   for(const b of areas.slice(i+1))assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
  }
 }
});
test('more sheet reaches each feature directly, previews the quest requirement and dismisses outside',()=>{
 for(const [i,id] of ['album','lantern','quests','ranks'].entries()){
  const ui=setup();ui.draw(1000);ui.targets.find(t=>t.id==='more').action();ui.draw(1100);
  assert.equal(ui.panel,'more');assert.equal(ui.panelData().rows[2].detail,'主线过 3 关开放');
  ui.targets[0].action();assert.ok(!ui.panel);
  ui.open('more');ui.draw(1200);ui.targets[2+i].action();assert.equal(ui.panel,id);
  assert.equal(ui.s.save.unlocked,1);
 }
});
test('home progress prompts, actual reward dot, deck and placed decorations use the local save',()=>{
 const save=setup({freshGuides:true}).s.save,now=Date.UTC(2026,11,18,3);
 const read=()=>lobbyView(save,1000,now,s=>s);
 assert.equal(read().goal.action,'play');assert.equal(read().dot,false);
 save.completed[1]=true;assert.equal(read().dot,true);
 claimAvailable(save,now);assert.equal(read().dot,false);
 for(let i=2;i<=10;i++){
  save.completed[i]=true;
  if(i===3){assert.equal(read().goal.action,'quests');assert.doesNotMatch(moreLinks(save)[2].detail,/开放/);}
  if(i===5)assert.equal(read().goal.action,'daily');
  if(i===10)assert.equal(read().goal.action,'chapter-one');
 }
 save.completed[11]=true;
 save.collection.claimed=[1,2,3,4,5].map(i=>'treasure-'+i);assert.equal(read().goal.action,'opera');
 save.collection.claimed.push('treasure-6');assert.equal(read().goal.action,'decks');
 save.settings.deck='opera';assert.notEqual(read().goal.action,'decks');
 assert.notDeepEqual(lobbyFaces(save.settings.deck),lobbyFaces('classic'));
 save.collection.placed=['treasure-1'];assert.equal(sceneItems(save)[0].name,'青竹');
 save.collection.placed=[];assert.equal(sceneItems(save).length,0);
 assert.deepEqual([5,9,16,19].map(h=>skyPeriod(Date.UTC(2026,11,18,h-8))),['dawn','day','dusk','night']);
});

test('chapter completion opens the completed chapter and regular map still follows progress',()=>{
 const ui=setup();ui.s.save.unlocked=11;
 for(let i=1;i<=10;i++)ui.s.save.completed[i]=true;
 ui.draw(1000);ui.targets.find(t=>t.id==='chapter-one').action();
 assert.equal(ui.panel,'levels');assert.equal(ui.levelPage,0);
 ui.close();ui.homeAction('levels');assert.equal(ui.levelPage,1);
});

test('all album and rewards tabs are reachable on short screens, including role and seasonal destinations',()=>{
 const ui=setup();
 for(const lang of ['zh','en'])for(const panel of ['album','rewards']){
  ui.s.save.settings.language=lang;ui.open(panel);
  for(let tab=0;tab<4;tab++){
   ui.hubTab=tab;ui.scroll=0;ui.draw(1000);
   const rows=ui.panelData().rows;
   assert.ok(rows.some(row=>panel==='album'?row.entry:row.card));
   ui.scroll=ui.maxScroll;ui.draw(1200);
   for(const target of ui.targets)assert.ok(target.y>=ui.top&&target.y+target.h<=ui.height-ui.bottom);
  }
 }
 ui.open('album');ui.hubTab=2;
 const entries=ui.panelData().rows.map(r=>r.entry).filter(Boolean);
 ui.enterAlbum(entries.find(e=>e.page===3));assert.equal(ui.panel,'levels');assert.equal(ui.levelPage,3);
 ui.enterAlbum(entries.find(e=>e.event===FESTIVALS[1].id));assert.equal(ui.panel,'festivals');
 assert.equal(ui.festivalId,FESTIVALS[1].id);ui.draw(1500);
});

test('first landscape is optional, selectable and persists on restart',()=>{
 const ui=setup(),s=ui.s.save;
 ui.open('panorama');assert.ok(!ui.panelData().rows.some(r=>r.go==='wear-scene'));
 for(let n=1;n<=20;n++)s.completed[n]={elapsed:32,score:300};
 ui.open('panorama');ui.draw(1500);
 ui.panelData().rows.find(r=>r.go==='wear-scene').action();
 assert.equal(ui.panel,null);
 const restored=new CanvasGame(ui.p,{manifest});
 assert.equal(restored.s.save.voyage.scene,0);
 restored.open('panorama');restored.panelData().rows.find(r=>r.go==='wear-scene').action();
 assert.equal(restored.s.save.voyage.scene,-1);
});

test('weekend treasure opens a separate playable memory board only after three different clears',()=>{
 const ui=setup();ui.s.now=()=>Date.parse('2026-12-19T12:00:00+08:00');
 ui.s.save.voyage.week='2026-12-14';ui.open('hunt');
 assert.ok(!ui.panelData().rows.some(r=>r.go==='secret'));
 ui.s.save.voyage.weekend=['m1','m2','m3'];
 ui.panelData().rows.find(r=>r.go==='secret').action();
 assert.equal(ui.panel,'trial');assert.equal(ui.trial.secret,'2026-12-14');ui.draw(1600);
});

test('calendar aligns Mondays, handles leap years, disables future dates and starts selected day',()=>{
 const ui=setup();ui.open('daily');ui.month='2024-02';
 const calendar=()=>ui.panelData().rows.find(r=>r.calendar).calendar;
 assert.equal(calendar().offset,3);assert.equal(calendar().count,29);
 ui.month='2026-12';ui.draw(1000);ui.scroll=ui.maxScroll;ui.draw(1400);
 const cells=ui.targets.filter(t=>t.w===44);
 assert.equal(cells.filter(t=>t.disabled).length,13);
 let chosen;ui.start=(_,date)=>{chosen=date;};
 cells.filter(t=>!t.disabled).at(-1).action();assert.equal(chosen,'2026-12-18');
});

test('trail 13 at 360x640: tapping buds points to dew without spending, taking or losing the old route',async()=>{
 const ui=setup(),s=ui.s.save;
 for(let n=1;n<=3;n++)s.completed[n]={score:100,elapsed:10};
 for(let n=1;n<13;n++)s.collection.quests[n]={score:100,elapsed:10};
 s.settings.motion=false;await ui.startQuest(13);ui.draw(2000);
 const g=ui.s.game,bud=g.tiles.find(t=>t.gate);
 for(const r of ui.layout().values()){
  assert.ok(r.w>=34&&r.x>=0&&r.x+r.w<=390);
  assert.ok(r.y>ui.top+150&&r.y+r.h<ui.height-ui.bottom-70);
 }
 const hints=s.inventory.hint;
 ui.take(bud.id);assert.deepEqual(ui.hints,bud.gate.sources);
 assert.match(ui.clueText,/露珠/);assert.equal(ui.notice,'');
 assert.equal(s.inventory.hint,hints);assert.equal(g.tray.length,0);ui.draw(2100);
});

test('rapid board taps interrupt travel only, never the deal, controls, final match or a hidden session',async()=>{
 const ui=setup(),level=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))).levels[1];
 ui.s.catalog.get=()=>structuredClone(level);
 Object.assign(ui.s.save,{lessonDone:true,unlocked:2});ui.s.save.settings.autoFinish=false;
 const tap=r=>{const p={identifier:1,clientX:(r.x+r.w/2)*ui.scale,clientY:(r.y+r.h/2)*ui.scale};ui.touchStart(p);ui.touchEnd(p);};
 await ui.start(2);
 ui.draw(200);const slot=id=>ui.targets.find(r=>r.tileId===id);
 tap(slot(level.solution[0]));assert.equal(ui.s.game.history.length,0);
 ui.finishFx();ui.draw(1100);
 for(const [i,id] of level.solution.entries()){
   ui.lastFrame=1150+i*76;ui.draw(ui.lastFrame);
   if(i===1){
     tap(ui.targets[0]);assert.equal(ui.screen,'game');
     ui.hidden=true;tap(slot(id));ui.hidden=false;assert.equal(ui.s.game.history.length,1);
   }
   tap(slot(id));assert.equal(ui.s.game.history.length,i+1);
 }
 assert.equal(ui.s.game.status,'won');assert.ok(ui.busy);assert.equal(ui.panel,null);
 tap(ui.targets[0]);assert.equal(ui.screen,'game');ui.draw(ui.lastFrame+700);
 assert.equal(ui.panel,'win');assert.deepEqual(ui.s.save.voyage.river,[2]);
 ui.panelData().rows.find(r=>r.river).action();assert.equal(ui.panel,'river');
 ui.close();assert.equal(ui.panel,'win');
});
test('matched tiles keep their own identities and settle once after the last blossom',async()=>{
 const ui=setup(),level=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))).levels[0];
 ui.s.catalog.get=()=>structuredClone(level);ui.s.save.settings.autoFinish=false;ui.s.save.lessonDone=true;
 await ui.start(1);ui.finishFx();
 let now=1100,normal=0;
 for(const id of level.solution){
   ui.lastFrame=now;
   ui.take(id);
   const fx=ui.fx;
   assert.ok(fx);
   if(fx.matched){
     const last=ui.s.game.status==='won';
     assert.notEqual(fx.tile.id,fx.partner.id);
     assert.equal(fx.tile.face,fx.partner.face);
     assert.equal(fx.duration,last?660:400);
     if(!last)normal++;
     for(const t of [0,106,193,255,320,390])ui.draw(now+t);
     assert.equal(ui.busy,true);
   }
   now+=fx.duration;ui.draw(now);
   assert.equal(ui.busy,false);
 }
 assert.ok(normal);assert.equal(ui.panel,'win');
 const save=structuredClone(ui.s.save);
 ui.finishFx();ui.draw(now+500);
 assert.deepEqual(ui.s.save,save);
});

test('match travel starts at each tile and the final flower stays local with no expanding ring',async()=>{
 const {pairFrame,drawMatch}=await import('./match-motion.mjs');
 const source={x:10,y:380,w:60,h:78},mate={x:91,y:71,w:47,h:60};
 for(const finish of [null,{x:195,y:320}]){
  const first=pairFrame(source,mate,finish,0);
  assert.deepEqual(first.tiles.map(({x,y,w,h})=>({x,y,w,h})),[mate,source]);
  const ctx=new Proxy({},{get:(_,key)=>key==='arc'?()=>assert.fail('unexpected ring'):key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});
  for(let t=0;t<=first.duration;t+=10){
    const frame=pairFrame(source,mate,finish,t);
    assert.ok(frame.tiles.every(tile=>Object.values(tile).every(Number.isFinite)&&tile.alpha>=0&&tile.alpha<=1));
    drawMatch(ctx,frame,!!finish,true);
  }
  const end=pairFrame(source,mate,finish,first.duration);
  assert.equal(end.progress,1);assert.equal(end.slide,1);assert.ok(end.tiles.every(tile=>!tile.alpha));
 }
});

test('changing viewport during a press discards stale menu hit regions',()=>{
 const ui=setup();ui.open('more');ui.draw(1500);
 const album=ui.targets[2];
 const t={identifier:1,clientX:90,clientY:(album.y+album.h/2)*ui.scale};
 ui.touchStart(t);ui.p.info=()=>({width:390,height:844,dpr:1,top:36,bottom:10});ui.resize();
 ui.touchEnd(t);assert.equal(ui.panel,'more');assert.equal(ui.targets.length,0);
 ui.draw(1550);const current={...t,clientY:ui.targets[2].y+18};
 ui.touchStart(current);ui.touchEnd(current);assert.equal(ui.panel,'album');
});
test('sign-in receipt names the tools, closing immediately never consumes the next home tab press',()=>{
 const ui=setup();ui.lastFrame=1000;ui.open('signin');ui.draw(1000);
 const before={...ui.s.save.inventory};
 const claim=ui.panelData().rows.find(r=>r.label==='领取今日奖励');
 claim.action();assert.match(ui.notice,/提示 \+2/);assert.match(ui.notice,/撤销 \+1/);
 assert.equal(ui.s.save.inventory.hint,before.hint+2);
 assert.ok(ui.panelData().rows.find(r=>r.label==='今日已签到').disabled);
 ui.close();ui.draw(1010);assert.equal(ui.notice,'');
 const tab=ui.targets.find(r=>r.id==='rewards');
 const finger={identifier:1,clientX:(tab.x+tab.w/2)*ui.scale,clientY:(tab.y+tab.h/2)*ui.scale};
 ui.touchStart(finger);ui.touchEnd(finger);assert.equal(ui.panel,'rewards');
});
test('a banked level no longer promises duplicate lights, even in reduced motion',async()=>{
 const ui=setup(),level=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))).levels[1];
 ui.s.catalog.get=()=>structuredClone(level);ui.s.save.lessonDone=true;ui.s.save.unlocked=2;
 ui.s.save.voyage.river=[2];ui.s.save.settings.motion=false;ui.s.save.settings.autoFinish=false;
 await ui.start(2);ui.draw(1100);
 assert.equal(ui.river,null);
 for(const id of level.solution)ui.take(id);
 assert.equal(ui.panel,'win');assert.equal(ui.busy,false);
 assert.deepEqual(ui.s.save.voyage.river,[2]);assert.equal(ui.s.game.playAudit.riverAt,undefined);
 assert.ok(ui.panelData().rows.find(r=>r.climb).action);
 ui.panelData().rows.find(r=>r.climb).action();assert.equal(ui.panel,'climb');
 ui.close();assert.equal(ui.panel,'win');
});

test('level five teaches both orders, resolves the exposed pair, follows undo and never modifies old boards',async()=>{
 const {gameFromLevel,tableCue,blockingTiles,pick,undo,isFree}=await import('./core.mjs');
 const l=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))).levels[4];
 for(const [a,b] of [[24,28],[28,24]]){
  const g=gameFromLevel(l);g.tools.undo=1;
  assert.equal(tableCue({...g,levelRevision:3}),null);
  assert.deepEqual(tableCue(g).ids,[24,28]);assert.ok(blockingTiles(g.tiles,g.tiles[0]).includes(24));
  assert.ok(pick(g,a).ok);assert.deepEqual(tableCue(structuredClone(g)).ids,[b]);
  assert.ok(pick(g,b).ok);assert.deepEqual(tableCue(g).ids,[0,12]);
  assert.ok(undo(g));assert.deepEqual(tableCue(g).ids,[b]);
  assert.ok(pick(g,b).ok);
  assert.ok(pick(g,12).matched);assert.deepEqual(tableCue(g).ids,[0]);
  assert.ok(pick(g,0).matched);assert.equal(tableCue(g),null);
  for(const id of l.solution.slice(4))assert.ok(pick(g,id).ok);
  assert.equal(g.status,'won');
 }
 const g=gameFromLevel(l);
 pick(g,g.tiles.find(t=>isFree(g.tiles,t)&&![24,28].includes(t.id)).id);
 assert.equal(tableCue(g),null);
});
test('last tray slot marks free exposed mates only, never revealing the face under mist',async()=>{
 const {tableCue}=await import('./core.mjs');
 const tiles=[0,1,2,3,4].map(id=>({id,x:id*4,y:0,z:0,place:id<3?'tray':'board',face:['red','green','dot1','red','green'][id]}));
 const g={level:16,status:'playing',tray:[0,1,2],tiles};
 assert.deepEqual(tableCue(g).ids,[3]);
 g.revealed=[4];assert.deepEqual(tableCue(g).ids,[3,4]);
 g.revealed=[];tiles[3].face='dot2';assert.deepEqual(tableCue(g).ids,[]);
});
test('deck swatches, wish, Opera sample and return leave the active board intact',async()=>{
 const ui=setup();ui.s.save.settings.motion=false;await ui.start();
 const before=structuredClone(ui.s.game);ui.open('decks');ui.draw(1000);
 const rows=()=>ui.panelData().rows;
 assert.equal(rows().filter(r=>r.swatch).length,8);
 assert.equal(rows().filter(r=>r.label==='免费试玩').length,1);
 rows().find(r=>r.label?.startsWith('设为心愿')).action();
 rows().find(r=>r.label==='免费试玩').action();assert.equal(ui.trial.kind,4);
 ui.draw(1100);ui.open('decks');
 rows().find(r=>r.deck==='tea').action();ui.draw(1200);
 assert.equal(rows().find(r=>r.active).deck,'tea');
 ui.close();ui.open('decks');assert.equal(rows().find(r=>r.active).deck,'opera');
 ui.close();assert.deepEqual(ui.s.game,before);assert.equal(ui.s.save.settings.deck,'classic');
});
test('level nine advertises the chapter challenge and earned rank gains lead to the simulated weekly board',async()=>{
 const ui=setup();const save=ui.s.save;
 const levels=JSON.parse(readFileSync(new URL('./levels/pack-0001.json',import.meta.url))).levels;
 ui.s.catalog.get=n=>structuredClone(levels[n-1]);save.settings.motion=false;save.settings.autoFinish=false;
 for(let i=1;i<9;i++)save.completed[i]={score:120,elapsed:12};
 save.unlocked=9;save.lessonDone=true;await ui.start(9);
 for(const id of levels[8].solution)ui.take(id);
 assert.equal(ui.panel,'win');ui.draw(1200);
 const row=ui.panelData().rows.find(r=>r.chapter);
 assert.equal(row.chapter.done,9);assert.equal(row.challenge,true);assert.equal(row.label,'挑战第 10 关');
 ui.s.receipt.rank=8;ui.s.receipt.climbed=3;
 ui.panelData().rows.find(r=>r.label?.includes('本地模拟周榜')).action();
 assert.equal(ui.panel,'ranks');assert.equal(ui.rankMode,'week');
 ui.close();assert.equal(ui.panel,'win');await row.action();assert.equal(ui.s.game.level,10);
});
test('the final board tap and follow-up taps never dispatch to a newly opened settlement',()=>{
 const ui=setup();
 const t={identifier:4,clientX:43,clientY:123};
 let presses=0;
 ui.targets=[{x:0,y:100,w:100,h:100,action:()=>presses++}];
 ui.lastFrame=900;ui.touchStart(t);ui.open('win');ui.touchEnd(t);
 ui.lastFrame=1040;ui.touchStart(t);ui.touchEnd(t);
 assert.equal(presses,0);
 ui.lastFrame=1230;ui.touchStart(t);ui.touchEnd(t);assert.equal(presses,1);
});

import {choices} from './butterfly.mjs';
test('蝶舞小屏中英双语触控，跨帧和同帧消除、撤销、退出续局、十关结算不改主线',()=>{
  for(const lang of ['zh','en']){
    const ui=setup();ui.s.save.settings.language=lang;ui.s.save.settings.motion=false;
    ui.open('more');ui.draw(500);
    const before=JSON.stringify(ui.s.save);
    ui.targets.at(-1).action();
    assert.equal(ui.screen,'butterfly');
    let t=1000;
    const draw=()=>{
      ui.draw(t+=40);
      for(const r of ui.targets)assert.ok(r.x>=0&&r.x+r.w<=390&&r.y>=ui.top&&r.y+r.h<=ui.height-ui.bottom+.01,String(r.flight));
    };
    const tap=k=>{
      const r=ui.targets.find(t=>t.flight===k);assert.ok(r,String(k));
      const p={pointerId:1,clientX:(r.x+r.w/2)*ui.scale,clientY:(r.y+r.h/2)*ui.scale};
      ui.touchStart(p);ui.touchEnd(p);
    };
    const pair=()=>{for(const i of choices(ui.butterfly.g.tiles).pairs[0])tap(i);};
    draw();pair();pair();pair();draw();
    assert.equal(ui.butterfly.g.points,560);tap('undo');draw();assert.equal(ui.butterfly.g.points,220);
    tap('pause');draw();tap('home');assert.equal(ui.screen,'home');
    ui.homeAction('butterfly');draw();assert.equal(ui.butterfly.g.points,220);
    tap('album');draw();tap('back');draw();
    for(let n=1;n<=10;n++){
      assert.equal(ui.butterfly.g.level,n);
      for(let j=0;j<45&&ui.butterfly.left;j++){pair();draw();}
      assert.equal(ui.butterfly.overlay,'won');assert.equal(ui.butterfly.book.best.filter(Boolean).length,n);
      if(n<10){tap('next');draw();}
    }
    tap('album');draw();tap('level1');draw();tap('confirm');draw();
    assert.equal(ui.butterfly.g.level,1);assert.equal(JSON.stringify(ui.s.save),before);
  }
});
test('蝶舞开局和结算防穿透，存储失败退出需确认，恢复写入后可正常退出',()=>{
  const ui=setup();ui.s.save.settings.motion=true;ui.homeAction('butterfly');ui.draw(1);
  assert.equal(ui.targets.length,0);ui.draw(800);
  const f=ui.butterfly,set=ui.p.storage.setItem;
  ui.p.storage.setItem=()=>{throw Error('quota');};
  while(f.left){
    for(const id of choices(f.g.tiles).pairs[0])f.pick(id);
    if(f.left)ui.draw(f.now+1000);
  }
  ui.draw(f.now+20);assert.equal(ui.targets.length,0);
  ui.draw(f.now+1000);assert.equal(f.overlay,'won');
  f.leave();assert.equal(f.overlay,'leave');assert.equal(ui.screen,'butterfly');
  f.modal('won');ui.p.storage.setItem=set;f.leave();assert.equal(ui.screen,'home');
});

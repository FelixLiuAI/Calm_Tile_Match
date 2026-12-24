import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JadeGame} from './mini/jade-ui.mjs';
import {dailyBoard,openJade,calendarDay,dailyNumber,mainBoard,stageOf,campaignDeal,finishMain,finishDay,JADE_KEY} from './jade.mjs';
import {choices,remaining,selectFlight} from './butterfly.mjs';
import {blockingTiles,isFree,pick,validGame} from './core.mjs';
import {lanternView,hintLantern,rotateLantern,startLantern} from './lantern-board.mjs';
const read=f=>JSON.parse(readFileSync(new URL('./levels/'+f,import.meta.url)));
const manifest=read('manifest.json'),all=manifest.packs.flatMap(p=>read(p.file).levels);
const catalog={manifest,get:n=>all[n-1]};
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};};
const solve=g=>{while(remaining(g))for(const id of choices(g.tiles).pairs[0])selectFlight(g,id);};
test('直消 1000 盘独立验解，每步能同时取两张，不依赖暂存和自动洗牌',()=>{
  const seen=new Set(),forms=new Set();
  for(let n=1;n<=1000;n++){
    const {tiles,path}=campaignDeal(catalog,n);
    assert.ok(tiles.length<=88&&choices(tiles).pairs.length>=2,'level '+n);
    seen.add(JSON.stringify(tiles));forms.add(JSON.stringify(tiles.map(t=>[t.x,t.y,t.z])));
    for(const pair of path){
      const [a,b]=pair.map(id=>tiles[id]);
      assert.ok(isFree(tiles,a)&&isFree(tiles,b));
      assert.ok(a.face===b.face||[a,b].every(t=>t.face.startsWith('flower')));
      a.place=b.place='matched';
    }
    assert.equal(remaining({tiles}),0);
  }
  assert.equal(seen.size,1000);assert.ok(forms.size>200);
});
test('每天一盘，285 天无重复，适配后仍可按四格证书获胜',()=>{
  const ids=new Set();
  for(let i=0;i<285;i++){
    const d=calendarDay(Date.UTC(2026,1,i+1)),g=dailyBoard(catalog,d),level=catalog.get(g.level);
    assert.ok(level.crossing);ids.add(g.level);
    assert.equal(g.stageFaces,undefined);assert.equal(g.riverFaces,undefined);
    assert.deepEqual(g,dailyBoard(catalog,d));
    for(const id of level.solution){assert.ok(pick(g,id,10000).ok);g.history=[];}
    assert.equal(g.status,'won');
  }
  assert.equal(ids.size,285);
});
test('只读继承旧装扮和灯阵，旧四格进度留档，通关和重玩不重复发牌面',()=>{
  const storage=memory(),key='calm-tile-match.wechat.v1',old=JSON.stringify({settings:{deck:'opera'},collection:{claimed:[1,2,3,4,5,6]},completed:{1:{}},game:{level:2}});
  storage.setItem(key,old);
  const store=openJade(storage),s=store.data;
  assert.equal(s.deck,'opera');assert.equal(stageOf(s),1);
  for(let n=1;n<=8;n++){
    const g=s.main=mainBoard(catalog,n);solve(g);assert.equal(finishMain(s,g)?.id,n===8?'animals':undefined);
    assert.equal(finishMain(s,g),null);
  }
  startLantern(s);rotateLantern(s,1);store.write();
  const loaded=openJade(storage).data;assert.deepEqual(loaded.lantern,s.lantern);assert.deepEqual(loaded.best,s.best);
  assert.equal(storage.getItem(key),old);
});
test('跨北京时间零点换题，成绩归开始日，重玩同一天不会加天数',()=>{
  assert.equal(calendarDay(Date.UTC(2026,0,1,15,59)),'2026-01-01');
  assert.equal(calendarDay(Date.UTC(2026,0,1,16)),'2026-01-02');
  const s=openJade(memory()).data;
  for(const [i,d] of ['01','01','02','03','03'].entries()){
    const g=s.daily=dailyBoard(catalog,'2026-01-'+d);
    for(const id of all[g.level-1].solution)pick(g,id,50000);
    assert.equal(finishDay(s,g),i===3);assert.equal(finishDay(s,g),false);
  }
  assert.equal(Object.keys(s.scores).length,3);assert.equal(s.night,false);
});
test('存档异常回退，另一标签页不能覆盖新数据，三种残局互不覆盖',()=>{
  const storage=memory(),store=openJade(storage),s=store.data,old=openJade(storage);
  s.best=[1500,2000,2200,2700];s.main=mainBoard(catalog,5);for(const id of choices(s.main.tiles).pairs[0])selectFlight(s.main,id);
  s.daily=dailyBoard(catalog,'2026-12-24');pick(s.daily,all[s.daily.level-1].solution[0]);
  startLantern(s);rotateLantern(s,1);assert.ok(store.write());assert.ok(!old.write());
  assert.deepEqual(openJade(storage).data,s);
  s.motion=false;store.write();storage.setItem(JADE_KEY,'broken');
  const recovered=openJade(storage);assert.ok(recovered.recovered);assert.equal(recovered.data.main.points,s.main.points);
  assert.equal(recovered.data.daily.tray.length,1);assert.equal(recovered.data.lantern.games[1].moves,1);
});
function setup(translate=()=>{}){
  const storage=memory(),callbacks={},texts=[];
  let now=Date.UTC(2026,11,24,10);
  const ctx=new Proxy({},{get:(_,key)=>key==='translate'?translate:key==='fillText'?t=>texts.push(t):key==='measureText'?text=>({width:String(text).length*8}):['createLinearGradient','createRadialGradient'].includes(key)?()=>({addColorStop(){}}):()=>{},set:()=>true});
  const p={storage,now:()=>now,canvas:{getContext:()=>ctx},info:()=>({width:360,height:640,dpr:1,top:88,bottom:30}),createCanvas:()=>({getContext:()=>ctx}),requestFrame:()=>1,onTouch:f=>callbacks.touch=f,onHide(){},onShow(){},onResize(){}};
  const ui=new JadeGame(p,catalog);ui.s.motion=false;
  const draw=()=>{ui.draw(ui.now+100);for(const t of ui.targets)assert.ok(t.x>=0&&t.y>=ui.top-.01&&t.x+t.w<=390&&t.y+t.h<=ui.bottom+.01,'bounds '+t.flight);};
  const tap=k=>{const r=ui.targets.find(t=>t.flight===k);assert.ok(r,'target '+k);const pt={identifier:1,clientX:(r.x+r.w/2)*ui.scale,clientY:(r.y+r.h/2)*ui.scale};callbacks.touch.start(pt);callbacks.touch.end(pt);draw();};
  draw();return {ui,p,draw,tap,touch:callbacks.touch,texts,tomorrow:()=>now+=86400000};
}
test('小屏触控只保留三种玩法，通关后可换牌，跨日续玩和灯阵分开保存',()=>{
  for(const lang of ['zh','en']){
    const {ui,draw,tap,texts,tomorrow}=setup();ui.s.language=lang;ui.s.large=true;draw();
    assert.equal(texts.some(t=>/任务|签到|排行榜|个人信息|图鉴/.test(t)),false);
    tap('options');tap('decks');tap('opera');tap('back');tap('back');tap('back');tap('play');
    while(ui.s.main){const [a,b]=choices(ui.g.tiles).pairs[0];tap(a);tap(b);}
    assert.ok(!ui.targets.some(t=>t.flight==='wear'));tap('home');tap('options');tap('decks');tap('botanical');assert.equal(ui.s.deck,'botanical');
    tap('daily');const first=all[ui.g.level-1].solution[0];tap(first);assert.equal(ui.g.tray.length,1);
    tap('pause');tap('home');tomorrow();tap('daily');tap('continue');assert.equal(ui.g.tray.length,1);
    tap('pause');tap('home');tap('daily');tap('today');assert.equal(ui.g.tray.length,0);
    tap('pause');tap('home');tap('lamp');
    while(!lanternView(ui.s).won){const x=hintLantern(ui.s);tap('lamp'+x.index);}
    tap('next');tap('stages');tap('stage1');tap('home');tap('map');tap('stage2');
    assert.equal(ui.g.level,2);assert.equal(ui.s.daily.day,'2026-12-25');
  }
});
test('四格满盘不会自动重开，重进后撤销、洗牌、重试保留当天题目',()=>{
  const {ui,p,tap}=setup();tap('daily');
  const original=structuredClone(ui.g.tiles);
  for(let n=0;n<4;n++){
    const t=ui.stack.find(t=>ui.free.has(t.id)&&ui.g.tray.every(id=>ui.g.tiles[id].face!==t.face));
    assert.ok(t);tap(t.id);
  }
  assert.equal(ui.overlay,'lost');
  const restored=openJade(p.storage);
  assert.equal(restored.data.daily.status,'lost');
  tap('home');tap('daily');assert.equal(ui.overlay,'lost');
  tap('undo');assert.equal(ui.g.tray.length,3);tap('shuffle');
  assert.equal(ui.g.tools.shuffle,0);assert.ok(validGame(ui.g));
  tap('pause');tap('restart');tap('confirm');
  assert.deepEqual(ui.g.tiles,original);assert.equal(ui.g.score,0);
  for(const id of all[ui.g.level-1].solution)tap(id);
  assert.equal(ui.overlay,'won');assert.equal(Object.keys(ui.s.scores).length,1);
  tap('next');assert.deepEqual(ui.g.tiles,original);
});
test('主线跨章节切换、换牌与撤销不改另两路进度，未解锁关卡不准跳关',()=>{
  const {ui,draw,tap}=setup();
  ui.enter('main',1000);assert.equal(ui.screen,'home');
  tap('play');
  for(let n=1;n<=12;n++){
    assert.equal(ui.g.level,n);
    if(n===4){
      const [a,b]=choices(ui.g.tiles).pairs[0];tap(a);tap(b);tap('undo');assert.equal(ui.g.points,0);
    }
    while(ui.s.main){const [a,b]=choices(ui.g.tiles).pairs[0];tap(a);tap(b);}
    assert.equal(ui.overlay,'won');tap('next');
  }
  tap('pause');tap('home');tap('map');tap('ranges');tap('range1');tap('stage3');tap('back');
  assert.equal(ui.s.main.level,13);assert.equal(ui.overlay,'map');tap('stage3');tap('confirm');
  assert.equal(ui.g.level,3);assert.equal(ui.s.best.length,12);
  assert.equal(ui.s.daily,null);assert.deepEqual(ui.s.lantern.completed,{});
});
test('首页底栏均分可点，更多位于左上，菜单遮罩拦截下层入口',()=>{
  for(const lang of ['zh','en']){
    const {ui,p,draw,tap}=setup();
    if(lang==='en'){p.info=()=>({width:414,height:896,dpr:2,top:85,bottom:34});ui.resize();}
    ui.s.language=lang;ui.s.large=true;draw();
    const target=k=>ui.targets.find(t=>t.flight===k);
    assert.ok(target('more').x<20&&target('more').y<ui.top+10);
    assert.ok(!target('decks')&&!target('art')&&!target('next-deck'));
    for(const [i,k] of ['map','daily','lamp'].entries()){
      const a=target(k);
      assert.equal(a.x,130*i);assert.equal(a.w,130);assert.ok(a.y>target('play').y+target('play').h);
      assert.ok(Math.abs(a.y+a.h-ui.bottom)<.01);
    }
    tap('more');assert.ok(!target('play'));tap('rules');tap('back');tap('dismiss');
    assert.equal(ui.overlay,null);assert.equal(ui.s.main,null);
    tap('more');assert.ok(!target('decks'));tap('options');tap('decks');tap('back');tap('back');
    tap('map');tap('ranges');tap('group9');tap('range991');tap('locate');tap('stage1');
    assert.equal(ui.g.level,1);
  }
});
test('山路按首通定位，重玩不回退，成绩按关号读取，拖动不触发点选',()=>{
  const {ui,draw,tap,touch,texts}=setup();
  ui.s.best=Array.from({length:100},(_,i)=>500+i);
  ui.s.main=mainBoard(catalog,2);draw();tap('map');
  const origin=ui.journey.offset;
  const node=ui.targets.find(t=>t.flight==='stage101');
  assert.ok(node);assert.ok(texts.includes('已通关 100 / 1000'));assert.ok(texts.includes('最佳 599'));
  assert.ok(!ui.targets.some(t=>t.flight==='stage102'));
  const p={identifier:1,clientX:(node.x+30)*ui.scale,clientY:(node.y+30)*ui.scale};
  touch.start(p);touch.move({...p,clientY:p.clientY+180});draw();touch.end(p);draw();
  assert.ok(ui.journey.offset>origin);assert.equal(ui.overlay,'map');assert.equal(ui.s.main.level,2);
  tap('ranges');tap('group9');tap('range991');assert.equal(ui.targets.some(t=>t.flight.startsWith('stage')),false);
  tap('locate');assert.equal(ui.journey.offset,origin);
  tap('stage101');assert.equal(ui.overlay,'replace');tap('back');assert.equal(ui.s.main.level,2);
  tap('locate');tap('confirm');assert.equal(ui.g.level,101);
});
test('地图末端第 1000 关可进入和重玩，始终保留最高分，无第 1001 关',()=>{
  const {ui,draw,tap,texts}=setup();
  ui.s.best=Array(999).fill(1234);draw();tap('map');tap('stage1000');assert.equal(ui.g.level,1000);
  ui.s.main=null;ui.s.best.push(5432);ui.goHome();draw();tap('map');
  assert.ok(texts.includes('已通关 1000 / 1000'));assert.ok(texts.includes('最佳 5432'));
  assert.ok(!ui.targets.some(t=>t.flight==='stage1001'));tap('locate');assert.equal(ui.g.level,1000);
});
test('左右受阻只震动两侧，提示不动选择和牌局，减少动效及提示道具不震动',()=>{
  const motions=[];
  const {ui,tap,draw}=setup((x,y)=>{if(y===0&&x!==0&&Math.abs(x)<5)motions.push(x);});
  ui.s.best=[1200];tap('play');
  const tiles=ui.g.tiles;
  const middle=tiles.find(t=>t.face==='dot3'&&blockingTiles(tiles,t).length===2&&
    blockingTiles(tiles,t).every(i=>tiles[i].z===t.z));
  assert.ok(middle);
  tap([...ui.free][0]);const state=structuredClone(ui.g);
  const pos=structuredClone(ui.positions);
  ui.s.motion=true;ui.opened=-1000;motions.length=0;tap(middle.id);
  assert.match(ui.cue(),/任意一侧/);assert.deepEqual(ui.mark,blockingTiles(tiles,middle));
  assert.equal(motions.length,2);assert.equal(motions[0],-motions[1]);
  assert.deepEqual(ui.g,state);assert.deepEqual(ui.positions,pos);
  motions.length=0;ui.now+=500;draw();assert.equal(motions.length,0);
  ui.p.reducedMotion=()=>true;tap(middle.id);
  assert.equal(motions.length,0);assert.match(ui.cue(),/左右被挡住/);
  ui.p.reducedMotion=()=>false;tap('hint');assert.equal(motions.length,0);
  assert.match(ui.cue(),/可配/);
});
test('上层遮挡优先，四格和主线误触不扣道具，提示超时清除',()=>{
  for(const mode of ['main','daily']){
    const {ui,tap,draw}=setup();ui.s.language='en';tap(mode==='main'?'play':'daily');
    const tiles=ui.g.tiles,before=structuredClone(ui.g);
    const covered=tiles.find(t=>blockingTiles(tiles,t).some(i=>tiles[i].z>t.z));
    assert.ok(covered);ui.pick(covered.id);draw();
    assert.match(ui.cue(),/Covered/);
    assert.ok(ui.mark.length&&ui.mark.every(i=>tiles[i].z>covered.z));
    assert.deepEqual(ui.g,before);ui.now+=1900;draw();assert.doesNotMatch(ui.cue(),/Covered/);
  }
});
test('局外与局内共用牌面偏好，局内只显示牌桌选项，切换不影响已选牌或四格',()=>{
  const {ui,p,draw,tap}=setup();
  const has=id=>ui.targets.some(t=>t.flight===id);
  ui.s.best=[1000];ui.s.scores={'2026-12-20':100,'2026-12-21':120,'2026-12-22':140};draw();
  tap('options');assert.ok(has('language')&&has('night')&&has('decks'));tap('back');
  for(const mode of ['play','daily']){
    tap(mode);tap([...ui.free][0]);
    assert.ok(!has('decks'));const before=structuredClone(ui.g);
    tap('options');assert.ok(!has('language')&&!has('night')&&!has('restart'));
    assert.ok(has('large')&&has('motion'));tap('decks');tap('opera');tap('back');tap('back');
    assert.equal(ui.overlay,'options');
    const deck=mode==='play'?'botanical':'classic';
    tap('decks');tap(deck);assert.equal(ui.overlay,null);assert.equal(ui.s.deck,deck);
    assert.deepEqual(ui.g,before);assert.equal(openJade(p.storage).data.deck,deck);
    tap('pause');tap('home');
  }
});

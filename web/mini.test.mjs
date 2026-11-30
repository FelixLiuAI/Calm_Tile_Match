import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GameSession} from './mini/session.mjs';
import {createSaveStore} from './storage.mjs';
import {defaults} from './progress.mjs';
import {hint,copy,validGame} from './core.mjs';
import {signIn,claimTask} from './activities.mjs';
import {createWechatPlatform} from './mini/platform.mjs';
import {createLocalCatalog} from './mini/catalog.mjs';
const manifest=JSON.parse(readFileSync(new URL('./levels/manifest.json',import.meta.url)));
const levels=new Map();for(const pack of manifest.packs)for(const l of JSON.parse(readFileSync(new URL('./levels/'+pack.file,import.meta.url))).levels)levels.set(l.number,l);
const catalog={manifest,get:n=>copy(levels.get(n))};
const memory=()=>{const map=new Map();return{getItem:key=>map.get(key)||null,setItem:(key,v)=>map.set(key,v)};};
function finish(s,plan){for(const id of plan){assert.equal(s.select(id).ok,true);}assert.equal(s.game.status,'won');}

test('WeChat session: new player completes three lessons and 1000 campaign levels; rewards survive restart',()=>{
  const storage=memory(),s=new GameSession({storage,catalog});s.start();
  for(let stage=0;stage<3;stage++){
    while(s.game.status==='playing'){for(const id of hint(s.game))s.select(id);}
    assert.equal(s.game.status,'won');if(stage<2)s.nextLesson();
  }
  assert.equal(s.save.lessonDone,true);
  for(let n=1;n<=manifest.total;n++){assert.equal(s.start(n).ok,true);finish(s,levels.get(n).solution);assert.equal(validGame(s.game),true);}
  assert.equal(Object.keys(s.save.completed).length,1000);assert.equal(Object.keys(s.save.chapters).length,100);
  const balance=copy(s.save.inventory),restored=new GameSession({storage,catalog});
  assert.deepEqual(restored.save.inventory,balance);assert.equal(restored.start().complete,true);
  assert.equal(restored.start(1000).ok,true);finish(restored,levels.get(1000).solution);
  assert.deepEqual(restored.save.inventory,balance);assert.equal(restored.start().complete,true);
});

test('WeChat session: foreground pause, hidden input and daily/main progress isolation',()=>{
  let now=Date.parse('2026-11-30T12:00:00+08:00');const storage=memory(),s=new GameSession({storage,catalog,now:()=>now});s.save.lessonDone=true;s.start(1);
  now+=1500;s.tick();assert.equal(s.game.elapsed,1.5);s.pause(true);now+=60000;s.tick();assert.equal(s.game.elapsed,1.5);
  s.pause(false);s.hide();now+=60000;assert.equal(s.select(levels.get(1).solution[0]).ok,false);s.show();assert.equal(s.game.elapsed,1.5);
  const main=copy(s.game);s.start(null,{date:'2026-11-30'});assert.equal(s.game.mode,'daily');s.persist();
  const fresh=new GameSession({storage,catalog,now:()=>now});assert.equal(fresh.save.dailyGame.dailyDate,'2026-11-30');assert.deepEqual(fresh.game.tiles,main.tiles);
  assert.equal(s.start().ok,true);assert.equal(s.game.mode,undefined);assert.deepEqual(s.game.tiles,main.tiles);
});

test('WeChat session: claims persist, invalid import cannot change current progress, replacement requires confirmation',()=>{
  const s=new GameSession({storage:memory(),catalog});s.save.lessonDone=true;s.start(1);finish(s,levels.get(1).solution);s.start(2);
  assert.equal(s.start(1).confirm,true);assert.equal(s.game.level,2);
  const first=s.mutate((save,now)=>signIn(save,now));assert.ok(first);const balance=copy(s.save.inventory);assert.equal(s.mutate((save,now)=>signIn(save,now)),null);assert.deepEqual(s.save.inventory,balance);
  const original=s.exportSave();assert.throws(()=>s.importSave({version:999}));assert.deepEqual(s.exportSave(),original);
});

test('stale browser tab cannot overwrite a newer local save',()=>{
  const storage=memory(),a=createSaveStore(storage,'x'),b=createSaveStore(storage,'x');const sa=a.load().data,sb=b.load().data;
  sa.localProfile.name='newer';assert.equal(a.write(sa),true);sb.localProfile.name='stale';assert.equal(b.write(sb),false);assert.equal(b.hasConflict(),true);
  assert.equal(JSON.parse(storage.getItem('x')).localProfile.name,'newer');
});

test('WeChat adapter: storage, safe area, update-ready and failure branches use wx APIs',()=>{
  const calls=[],events={},map=new Map();const wx={createCanvas:()=>({}),getWindowInfo:()=>({windowWidth:390,windowHeight:844,pixelRatio:3,safeArea:{top:44,bottom:810}}),getMenuButtonBoundingClientRect:()=>({bottom:88}),getStorageSync:k=>map.get(k),setStorageSync:(k,v)=>map.set(k,v),getUpdateManager:()=>({onUpdateReady:fn=>events.ready=fn,onUpdateFailed:fn=>events.fail=fn,applyUpdate:()=>calls.push('update')})};
  const p=createWechatPlatform(wx);assert.equal(p.info().top,96);assert.equal(p.info().bottom,34);assert.equal(p.info().dpr,2);p.storage.setItem('x','saved');assert.equal(p.storage.getItem('x'),'saved');p.applyUpdate();assert.equal(calls.length,0);events.fail();assert.equal(p.updateState(),'failed');events.ready();assert.equal(p.updateState(),'ready');p.applyUpdate();assert.deepEqual(calls,['update']);
});

test('tutorial resumes at the next learned step after leaving or restarting',()=>{
  const storage=memory(),s=new GameSession({storage,catalog});s.start();
  while(s.game.status==='playing')for(const id of hint(s.game))s.select(id);
  s.persist();const restored=new GameSession({storage,catalog});restored.start();assert.equal(restored.game.lessonStage,1);
});

test('WeChat clipboard backup is user-triggered and round trips without file APIs',async()=>{
  let clipboard='',reads=0;const wx={createCanvas:()=>({}),getUpdateManager:()=>null,setClipboardData:({data,success})=>{clipboard=data;success();},getClipboardData:({success})=>{reads++;success({data:clipboard});}};
  const platform=createWechatPlatform(wx);assert.equal(reads,0);const payload=JSON.stringify(defaults());await platform.exportFile(payload);assert.equal(reads,0);assert.equal(await platform.importFile(),payload);assert.equal(reads,1);
});

test('100-level completed save continues at 101 without repeating rewards and survives new pack restart',()=>{
  const oldManifest={...manifest,total:100,packs:manifest.packs.slice(0,5)};
  const save=defaults();save.lessonDone=true;
  for(let n=1;n<=100;n++)save.completed[n]={score:100,elapsed:20};
  for(let n=1;n<=10;n++)save.chapters[n]=true;
  const storage=memory();storage.setItem('calm-tile-match.wechat.v1',JSON.stringify(save));
  const old=new GameSession({storage,catalog:{...catalog,manifest:oldManifest}});assert.equal(old.start().complete,true);
  const current=new GameSession({storage,catalog});const balance=copy(current.save.inventory);
  assert.equal(current.start().ok,true);assert.equal(current.game.level,101);
  assert.deepEqual(current.save.inventory,balance);
  current.select(levels.get(101).solution[0]);current.persist();
  const restored=new GameSession({storage,catalog});assert.equal(restored.game.level,101);assert.deepEqual(restored.game.tiles,current.game.tiles);
  assert.equal(restored.start(1000).invalid,true);
});

test('native thousand-level catalog evicts old packs, isolates copies and retries corrupt reads',()=>{
  const reads=[];let corrupt=true;
  const local=createLocalCatalog(manifest,file=>{reads.push(file);const data=JSON.parse(readFileSync(new URL('./levels/'+file,import.meta.url)));if(file==='pack-0050.json'&&corrupt){data.levels[0].solution=[];corrupt=false;}return data;});
  const first=local.get(1);first.tiles[0].face='bad';assert.notEqual(local.get(1).tiles[0].face,'bad');assert.equal(reads.length,1);
  for(const n of [21,41,61])local.get(n);
  local.get(1);assert.equal(reads.filter(f=>f==='pack-0001.json').length,2);
  assert.throws(()=>local.get(1000));assert.equal(local.get(1000).number,1000);
  assert.throws(()=>local.get(1001));assert.throws(()=>local.get(1.5));
});

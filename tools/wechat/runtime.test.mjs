import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../wechat/dist/',import.meta.url));

test('built WeChat game boots, renders and survives hide/show without DOM, fetch or localStorage',()=>{
  const events={},storage=new Map(),frames=new Map(),drawn=[];let frameId=0;
  const ctx=new Proxy({}, {get:(target,key)=>key==='measureText'?text=>({width:String(text).length*9}):['createLinearGradient','createRadialGradient'].includes(key)?()=>({addColorStop(){}}):key==='fillText'?text=>drawn.push(text):target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  const wx={createCanvas:()=>({getContext:()=>ctx}),getWindowInfo:()=>({windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:44,bottom:810}}),getMenuButtonBoundingClientRect:()=>({bottom:88}),getStorageSync:key=>storage.get(key),setStorageSync:(key,value)=>storage.set(key,value),getUpdateManager:()=>({onUpdateReady(){},onUpdateFailed(){}}),getFileSystemManager:()=>({readFileSync:(file)=>readFileSync(path.join(root,file),'utf8')}),onTouchStart:fn=>events.start=fn,onTouchMove:fn=>events.move=fn,onTouchEnd:fn=>events.end=fn,onTouchCancel:fn=>events.cancel=fn,onHide:fn=>events.hide=fn,onShow:fn=>events.show=fn,onWindowResize:fn=>events.resize=fn,onError:fn=>events.error=fn,onUnhandledRejection:fn=>events.reject=fn};
  const sandbox=vm.createContext({wx,requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),console});
  const cache=new Map();function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);const wrapped=vm.runInContext('(function(require,module,exports){'+readFileSync(file,'utf8')+'\n})',sandbox,{filename:file});wrapped(url=>load(path.resolve(path.dirname(file),url)),module,module.exports);return module.exports;}
  load(path.join(root,'game.js'));
  const frame=(time)=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));};
  frame(100);assert.ok(drawn.includes('悠悠闯关乐'));
  // 按 390 × 844 的安全区验证底栏、地图拖动和定位。拖动时不能误开牌局。
  const tap=(clientX,clientY,time)=>{
    const point={clientX,clientY};events.start({touches:[point]});events.end({changedTouches:[point]});frame(time);
  };
  assert.ok(drawn.includes('更多'));tap(65,760,200);
  assert.ok(drawn.includes('已通关 0 / 1000'));
  events.start({touches:[{clientX:180,clientY:220}]});
  events.move({touches:[{clientX:180,clientY:530}]});events.end({changedTouches:[{clientX:180,clientY:530}]});frame(300);
  assert.ok(drawn.includes('定位第 1 关'));assert.equal(storage.size,0);
  tap(260,765,400);assert.ok(drawn.includes('挑战第 1 关'));
  tap(52,136,500);
  drawn.length=0;tap(335,128,600);
  assert.ok(drawn.includes('游戏设置')&&drawn.some(t=>String(t).includes('语言')));
  tap(195,639,700);
  // 点击新首页主按钮，验证微信包进入直消主线，且不写旧版存档。
  tap(195,664,1500);frame(1600);
  assert.ok(drawn.some(text=>String(text).includes('相同的亮牌')));
  frame(1960);drawn.length=0;tap(335,126,2000);
  assert.ok(drawn.includes('局内设置')&&drawn.some(t=>String(t).includes('换牌面')));
  assert.ok(!drawn.some(t=>String(t).includes('语言')));
  tap(195,606,2100);
  events.hide();assert.equal(frames.size,0);assert.ok(storage.has('calm-tile-match.jade.v1'));assert.ok(!storage.has('calm-tile-match.wechat.v1'));
  events.show();frame(2200);events.resize();frame(2300);
  const saved=JSON.parse(storage.get('calm-tile-match.jade.v1'));assert.equal(saved.main.level,1);assert.equal(saved.main.tiles.length,30);assert.equal(saved.daily,null);
  assert.equal('document' in sandbox,false);assert.equal('localStorage' in sandbox,false);assert.equal('fetch' in sandbox,false);
});

test('release package is offline, has no debug command and stays within internal package budget',()=>{
  const report=JSON.parse(readFileSync(new URL('../../wechat/build-report.json',import.meta.url)));
  assert.equal(report.levels,1000);assert.ok(report.bytes<4*1024*1024);
  const modules=readdirSync(path.join(root,'src'));
  for(const offline of ['rankings','profile','activities','liveops-config','voyage','collection','prints','festivals'])
    assert.ok(!modules.includes(offline+'.js'),offline);
  // 扫描整包而非只看按钮是否显示，覆盖入口、平台开关、跳关、调试翻译与库存函数。
  for(const file of readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.js'))){
    assert.doesNotMatch(file,/debug/i);
    assert.doesNotMatch(readFileSync(path.join(root,file),'utf8'),/debug|一键完成当前局|解锁并使用京剧主题|仅本机调试|data-action/i,file);
  }
  const project=JSON.parse(readFileSync(path.join(root,'project.config.json')));assert.equal(project.compileType,'game');assert.equal(project.setting.urlCheck,true);
});

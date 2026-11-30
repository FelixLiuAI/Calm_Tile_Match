import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../wechat/dist/',import.meta.url));

test('built WeChat game boots, renders and survives hide/show without DOM, fetch or localStorage',()=>{
  const events={},storage=new Map(),frames=new Map(),drawn=[];let frameId=0;
  const ctx=new Proxy({}, {get:(target,key)=>key==='measureText'?text=>({width:String(text).length*9}):key==='createLinearGradient'?()=>({addColorStop(){}}):key==='fillText'?text=>drawn.push(text):target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  const wx={createCanvas:()=>({getContext:()=>ctx}),getWindowInfo:()=>({windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:44,bottom:810}}),getMenuButtonBoundingClientRect:()=>({bottom:88}),getStorageSync:key=>storage.get(key),setStorageSync:(key,value)=>storage.set(key,value),getUpdateManager:()=>({onUpdateReady(){},onUpdateFailed(){}}),getFileSystemManager:()=>({readFileSync:(file)=>readFileSync(path.join(root,file),'utf8')}),onTouchStart:fn=>events.start=fn,onTouchMove:fn=>events.move=fn,onTouchEnd:fn=>events.end=fn,onTouchCancel:fn=>events.cancel=fn,onHide:fn=>events.hide=fn,onShow:fn=>events.show=fn,onWindowResize:fn=>events.resize=fn,onError:fn=>events.error=fn,onUnhandledRejection:fn=>events.reject=fn};
  const sandbox=vm.createContext({wx,requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),console});
  const cache=new Map();function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);const wrapped=vm.runInContext('(function(require,module,exports){'+readFileSync(file,'utf8')+'\n})',sandbox,{filename:file});wrapped(url=>load(path.resolve(path.dirname(file),url)),module,module.exports);return module.exports;}
  load(path.join(root,'game.js'));
  const frame=(time)=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));};
  frame(100);assert.ok(drawn.includes('CALM TILE MATCH'));
  // 点击新用户首页的开始按钮，验证构建产物真正走到教学绘制。
  const point={clientX:195,clientY:322};events.start({touches:[point]});events.end({changedTouches:[point]});frame(1500);frame(1600);
  assert.ok(drawn.some(text=>String(text).includes('配对教学')));
  events.hide();assert.equal(frames.size,0);assert.ok(storage.has('calm-tile-match.wechat.v1'));
  events.show();frame(2200);events.resize();frame(2300);
  const saved=JSON.parse(storage.get('calm-tile-match.wechat.v1'));assert.equal(saved.game.lesson,true);
  assert.equal('document' in sandbox,false);assert.equal('localStorage' in sandbox,false);assert.equal('fetch' in sandbox,false);
});

test('release package is offline, has no debug command and stays within internal package budget',()=>{
  const report=JSON.parse(readFileSync(new URL('../../wechat/build-report.json',import.meta.url)));
  assert.equal(report.levels,1000);assert.ok(report.bytes<4*1024*1024);
  const source=readFileSync(path.join(root,'src/mini/ui.js'),'utf8');assert.equal(source.includes('debugComplete'),false);assert.equal(source.includes('data-action'),false);
  const project=JSON.parse(readFileSync(path.join(root,'project.config.json')));assert.equal(project.compileType,'game');assert.equal(project.setting.urlCheck,true);
});

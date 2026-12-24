import {readFile,writeFile,mkdir,readdir,stat,rm,rename,mkdtemp} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifySolution,isFree} from '../../web/core.mjs';
import {campaignDeal,DAILY_COUNT,TOTAL} from '../../web/jade.mjs';
import {LANTERN_LEVELS, lanternReach, rotateMask} from '../../web/lantern-levels.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),dist=path.join(root,'wechat','dist');
const release=process.argv.includes('--release');
let appid=process.env.WECHAT_APPID||'';
// 日常开发构建沿用本项目本机绑定，不让 npm test 把它重置为游客。
// 正式包仍必须显式提供 AppID，不从任何其他工程读取。
if(!release&&!appid){
  const previous=await readFile(path.join(dist,'project.config.json'),'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;});
  const local=previous&&JSON.parse(previous);
  if(local?.projectname==='Calm_Tile_Match'&&/^wx[a-f0-9]{16}$/.test(local.appid))appid=local.appid;
}
if(appid&&!/^wx[a-f0-9]{16}$/.test(appid))throw Error('WECHAT_APPID must be a valid AppID');
if(release&&!appid)throw Error('Release requires WECHAT_APPID; local engineering build remains available');
// 仅重建明确归属的生成目录，绝不触碰 Unity 或其他项目。
// 开发者工具会把私有调试设置写在输出目录；本机重建时原样保留，不复制到源码。
const privatePath=path.join(dist,'project.private.config.json');
const localConfig=await readFile(privatePath).catch(e=>{if(e.code!=='ENOENT')throw e;});
// 扫描、关卡验证或体积检查失败时，原可运行工程必须保持不变。
const staging=await mkdtemp(path.join(root,'wechat','.build-'));
const out=path.join(staging,'candidate');
await mkdir(out);
try {
const modules=new Set();
async function compile(relative){
  if(modules.has(relative))return;modules.add(relative);
  let source=await readFile(path.join(root,'web',relative),'utf8');const deps=[];
  // 剥离浏览器专用区。微信不接受测试对局输入，清除仅为浏览器跳关设计的计数分支。
  source=source.replace(/\/\* preview-only \*\/[\s\S]*?\/\* end-preview \*\//g,'')
    .replace(/\|\|\s*(?:g|game)\.debugCompleted/g,'').replace(/&&!g\.debugCompleted/g,'');
  if(/debug|completeDebug|一键完成当前局|仅本机调试/i.test(source))throw Error('Preview code in '+relative);
  source=source.replace(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/g,(_,names,url)=>{const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(relative),url));deps.push(resolved);return `const {${names.replace(/\s+as\s+/g,':')}} = require(${JSON.stringify(url.replace(/\.mjs$/,'.js'))});`;});
  if(/\b(?:document|window|localStorage)\s*[.(]/.test(source))throw Error('Browser dependency in WeChat module: '+relative);
  const exports=[];source=source.replace(/export\s+(async\s+)?(function|class|const|let)\s+(\w+)/g,(_,a='',kind,name)=>{exports.push(name);return `${a}${kind} ${name}`;});
  if(/^\s*(?:export|import)\s/m.test(source))throw Error('Unsupported module syntax: '+relative);
  // 数据模型只使用 JSON 值，提供低基础库兼容复制，不引入 DOM shim 或动态 eval。
  source=`const structuredClone = value => JSON.parse(JSON.stringify(value));\n`+source.replace(/Object\.hasOwn\(([^,]+),\s*([^\)]+)\)/g,'Object.prototype.hasOwnProperty.call($1,$2)')+'\n'+exports.map(name=>`exports.${name} = ${name};`).join('\n')+'\n';
  const destination=path.join(out,'src',relative.replace(/\.mjs$/,'.js'));await mkdir(path.dirname(destination),{recursive:true});await writeFile(destination,source);
  for(const dep of deps)await compile(dep);
}
await compile('mini/jade-ui.mjs');await compile('mini/platform.mjs');await compile('mini/catalog.mjs');
const manifest=JSON.parse(await readFile(path.join(root,'web/levels/manifest.json'),'utf8'));let levelCount=0;
await mkdir(path.join(out,'levels'),{recursive:true});await writeFile(path.join(out,'levels/manifest.json'),JSON.stringify(manifest));
// 四格和直消的可解条件不同。逐盘按真实牌序检查，避免沿用旧证书放过只靠暂存才能解的主线。
const unique=new Set();
for(const pack of manifest.packs){
  const data=JSON.parse(await readFile(path.join(root,'web/levels',pack.file),'utf8'));
  for(const level of data.levels){
    if(!verifySolution(level))throw Error('Invalid tray solution '+level.number);
    const {tiles,path:steps}=campaignDeal({get:()=>level},level.number);
    unique.add(JSON.stringify(tiles));
    for(const [i,j] of steps){
      const a=tiles[i],b=tiles[j];
      if(i===j||!isFree(tiles,a)||!isFree(tiles,b)||
         a.face!==b.face&&![a,b].every(t=>t.face.startsWith('flower')))throw Error('Invalid direct pair '+level.number);
      a.place=b.place='matched';
    }
    if(tiles.some(t=>t.place!=='matched'))throw Error('Incomplete board '+level.number);
    levelCount++;
  }
  await writeFile(path.join(out,'levels',pack.file),JSON.stringify(data));
}
if(levelCount!==TOTAL||unique.size!==TOTAL)throw Error('Duplicate or missing campaign boards');
for(const l of LANTERN_LEVELS){const solved=lanternReach(l,l.solution),initial=lanternReach(l,l.solution.map((m,i)=>rotateMask(m,l.turns[i])));if(!l.goals.every(i=>solved.has(i))||l.goals.every(i=>initial.has(i)))throw Error('Invalid lantern puzzle '+l.id);}
await mkdir(path.join(out,'art'),{recursive:true});await writeFile(path.join(out,'art/opera-atlas-v2.jpg'),await readFile(path.join(root,'web/art/opera-atlas-v2.jpg')));
const entry=`const { JadeGame } = require('./src/mini/jade-ui.js');
const { createWechatPlatform } = require('./src/mini/platform.js');
const { createLocalCatalog } = require('./src/mini/catalog.js');
const fs = wx.getFileSystemManager();
const read = name => JSON.parse(fs.readFileSync(name, 'utf8'));
const manifest = read('levels/manifest.json');
const catalog = createLocalCatalog(manifest, file => read('levels/' + file));
new JadeGame(createWechatPlatform(wx, {version:'0.5.0'}), catalog);
`;
await writeFile(path.join(out,'game.js'),entry);
await writeFile(path.join(out,'game.json'),JSON.stringify({deviceOrientation:'portrait',showStatusBar:false},null,2));
await writeFile(path.join(out,'project.config.json'),JSON.stringify({description:'悠悠闯关乐 微信小游戏',compileType:'game',appid:appid||'touristappid',projectname:'Calm_Tile_Match',setting:{es6:true,minified:release,urlCheck:true},packOptions:{ignore:[]}},null,2));
// 原创短音效随包提供，避免运行时音频网络依赖。
await mkdir(path.join(out,'audio'),{recursive:true});await mkdir(path.join(root,'web/audio'),{recursive:true});
for(const [name,freq]of [['pick',440],['match',760]]){
  const rate=22050,n=Math.round(rate*.18),data=Buffer.alloc(44+n*2);data.write('RIFF');data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)data.writeInt16LE(Math.round(Math.sin(i/rate*freq*Math.PI*2)*Math.sin(Math.PI*i/n)*(1-i/n)*5000),44+i*2);
  await writeFile(path.join(out,'audio',name+'.wav'),data);await writeFile(path.join(root,'web/audio',name+'.wav'),data);
}
async function files(dir){let result=[];for(const name of await readdir(dir)){const target=path.join(dir,name),s=await stat(target);result.push(...(s.isDirectory()?await files(target):[{path:path.relative(out,target),bytes:s.size}]));}return result;}
const entries=(await files(out)).filter(f=>f.path!=='project.private.config.json'),bytes=entries.reduce((a,b)=>a+b.bytes,0);
if(bytes>4*1024*1024)throw Error('Internal first-package budget exceeded: '+bytes);
if(localConfig)await writeFile(path.join(out,'project.private.config.json'),localConfig);
const previous=path.join(staging,'previous');
let moved=false;
try{await rename(dist,previous);moved=true;}catch(e){if(e.code!=='ENOENT')throw e;}
try{await rename(out,dist);}catch(e){
  if(moved)await rename(previous,dist);
  throw e;
}
if(moved)await rm(previous,{recursive:true,force:true});
await writeFile(path.join(root,'wechat/build-report.json'),JSON.stringify({version:'0.5.0',release,hasAppId:!!appid,levels:levelCount,dailyBoards:DAILY_COUNT,lanternPuzzles:LANTERN_LEVELS.length,modules:modules.size,bytes,files:entries.length,verified:'static build and level certificates; not WeChat runtime approval'},null,2));
console.log(JSON.stringify({output:dist,release,hasAppId:!!appid,levels:levelCount,dailyBoards:DAILY_COUNT,lanternPuzzles:LANTERN_LEVELS.length,modules:modules.size,bytes}));
 }finally{
  // 恢复失败时保留 previous，避免删除尚未恢复的私有配置。
  if(!(await readdir(staging)).includes('previous'))await rm(staging,{recursive:true,force:true});
}

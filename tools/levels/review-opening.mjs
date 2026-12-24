// 只读评估主线。枚举每次都能凑对的路线，忽略额外奖励目标，不预测真人通关率。
// 用 node tools/levels/review-opening.mjs [关卡目录] 输出前三章 CSV，可直接对比候选目录。
import {gameFromLevel, isFree, verifySolution} from '../../web/core.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||fileURLToPath(new URL('../../web/levels/',import.meta.url));
const load=name=>JSON.parse(readFileSync(resolve(root,name),'utf8'));
const manifest=load('manifest.json');
const levels=manifest.packs.filter(p=>p.first<=30).flatMap(p=>load(p.file).levels).slice(0,30);

function pairs(tiles, allowReveal){
 const free=tiles.filter(t=>isFree(tiles,t));
 const results=[],seen=new Set();
 for(const a of free){
  // 宽松口径允许先拿走一张，再拿刚露出的配对牌。匹配后棋盘状态与先后顺序无关。
  if(allowReveal)a.place='tray';
  for(const b of allowReveal?tiles:free){
   if(a===b||a.face!==b.face||(allowReveal&&!isFree(tiles,b)))continue;
   const tag=[a.id,b.id].sort().join('-');
   if(!seen.has(tag))results.push([a,b]);
   seen.add(tag);
  }
  a.place='board';
 }
 return results;
}

// 每层只尝试能在下一手消掉的同伴。若放宽到先拿上牌再露出同伴仍失败，至少需要同时暂存两种牌。
function solve(tiles, allowReveal){
 const seen=new Set();
 function visit(left){
  if(left===0)return true;
  const key=tiles.map(t=>+(t.place==='board')).join('');
  if(seen.has(key))return false;
  // 达到保护上限即单独报错，不能把超时当作“无解”。
  if(seen.size>=3000000)throw Error('搜索超过上限，尚无结论');
  seen.add(key);
  for(const [a,b] of pairs(tiles,allowReveal)){
   a.place=b.place='matched';
   const ok=visit(left-2);
   a.place=b.place='board';
   if(ok)return true;
  }
  return false;
 }
 return visit(tiles.length);
}
console.log('版本,关卡,节奏,模板,张数,层数,牌面种数,开局可配组合数,可全程点现成对子,必须同时暂存至少两张,配置解可通关');
for(const l of levels){
 const {tiles}=gameFromLevel(l), direct=solve(tiles,false);
 const held=!direct&&!solve(tiles,true);
 console.log([manifest.catalogVersion,l.number,l.pace,l.template,tiles.length,Math.max(...tiles.map(t=>t.z))+1,new Set(tiles.map(t=>t.face)).size,pairs(tiles,false).length,+direct,+held,+verifySolution(l)].join(','));
}

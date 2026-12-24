import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {measure,fingerprint,OPENING_TUNING} from '../levels/generator.mjs';
import {validManifest} from '../../web/level-format.mjs';
import {verifySolution} from '../../web/core.mjs';
const directory=resolve(process.argv[2]||'web/levels'),output=resolve(process.argv[3]||'wechat/level-review.json');
const manifest=JSON.parse(await readFile(join(directory,'manifest.json')));
if(!validManifest(manifest))throw Error('Invalid manifest');
const levels=[];
for(const pack of manifest.packs){
  const data=JSON.parse(await readFile(join(directory,pack.file)));
  if(data.levels.length!==pack.last-pack.first+1||data.levels.some((l,i)=>l.number!==pack.first+i||!verifySolution(l)))throw Error('Invalid pack '+pack.file);
  levels.push(...data.levels);
}
// 新增关卡采用未参与生成筛选的随机种子，避免把筛选样本当独立验收。
const metrics=levels.map(level=>({level:level.number,pace:level.pace,template:level.template,...measure(level,24,(level.number>100||level.generatorVersion==="1.6.0"||OPENING_TUNING[level.number])?0x91e10da5:0)}));
const earlyDifficultyWarnings=metrics.filter(m=>m.level<=10&&m.greedyWinRate<.7);
const laterDifficultyWarnings=metrics.filter(m=>m.level>100&&m.greedyWinRate<({rest:.75,normal:.3,challenge:.1}[m.pace]));
const bands=[];
for(let n=0;n<metrics.length;n+=100){const band=metrics.slice(n,n+100);bands.push({first:n+1,last:n+band.length,templates:new Set(band.map(m=>m.template)).size,minTiles:Math.min(...band.map(m=>m.tileCount)),maxTiles:Math.max(...band.map(m=>m.tileCount)),pace:Object.fromEntries(['rest','normal','challenge'].map(p=>{const rows=band.filter(m=>m.pace===p);return[p,{count:rows.length,meanGreedyWinRate:+(rows.reduce((s,m)=>s+m.greedyWinRate,0)/rows.length).toFixed(3)}];}))});}
const result={catalog:manifest.catalogVersion,method:'24 seeded greedy agents per level; tuned opening levels and levels 101+ use held-out seeds; NOT human win rate or retention',levels:metrics.length,verifiedSolutions:levels.length,duplicateBoards:levels.length-new Set(levels.map(fingerprint)).size,templates:new Set(metrics.map(m=>m.template)).size,distinctGeometry:new Set(levels.map(l=>JSON.stringify(l.tiles.map(t=>[t.x,t.y,t.z])))).size,earlyDifficultyWarnings,laterDifficultyWarnings,bands,all:metrics};
await writeFile(output,JSON.stringify(result,null,2)+'\n');
const {all,...summary}=result;console.log(JSON.stringify(summary,null,2));
if(result.duplicateBoards||earlyDifficultyWarnings.length||laterDifficultyWarnings.length)process.exitCode=1;

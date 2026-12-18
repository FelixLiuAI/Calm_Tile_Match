import {readFile,readdir} from 'node:fs/promises';
const root=new URL('../../',import.meta.url);
const evidence=JSON.parse(await readFile(new URL('wechat/release-evidence.json',root)));
const project=JSON.parse(await readFile(new URL('wechat/dist/project.config.json',root)));
const blockers=[...evidence.pending];
if(!/^wx[a-f0-9]{16}$/.test(project.appid))blockers.unshift('Build with the user-owned WECHAT_APPID');
// 每次验收直接检查本次构建，不能凭旧测试记录放行。
const dist=new URL('wechat/dist/',root);
const scripts=(await readdir(dist,{recursive:true})).filter(f=>/\.m?js$/.test(f));
if(!scripts.includes('game.js'))blockers.push('Missing WeChat entry');
for(const name of scripts){
 const code=await readFile(new URL(name,dist),'utf8');
 if(/debug|一键完成当前局|仅本机调试/i.test(name+' '+code))blockers.push('Preview code in '+name);
}
if(evidence.verified.automatedFailures)blockers.push('Automated test failures remain');
console.log(JSON.stringify({readyForSubmission:blockers.length===0,version:evidence.version,blockers,deferred:evidence.deferred},null,2));
if(blockers.length)process.exitCode=1;

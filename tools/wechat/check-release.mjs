import {readFile} from 'node:fs/promises';
const root=new URL('../../',import.meta.url);
const evidence=JSON.parse(await readFile(new URL('wechat/release-evidence.json',root)));
const project=JSON.parse(await readFile(new URL('wechat/dist/project.config.json',root)));
const blockers=[...evidence.pending];
if(!/^wx[a-f0-9]{16}$/.test(project.appid))blockers.unshift('Build with the user-owned WECHAT_APPID');
if(evidence.verified.automatedFailures)blockers.push('Automated test failures remain');
console.log(JSON.stringify({readyForSubmission:blockers.length===0,version:evidence.version,blockers,deferred:evidence.deferred},null,2));
if(blockers.length)process.exitCode=1;

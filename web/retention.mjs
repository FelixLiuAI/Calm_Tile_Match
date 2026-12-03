import { dayKey } from './activities.mjs';
// 仅记录本机玩法结果，用于发现卡关和自测调优；不发送请求，不生成跨设备身份。
export const emptyRetention=()=>({gardenDays:[],stats:{}});
const keys=['starts','losses','wins','seconds','tools'];
const bounded=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
export function normalizeRetention(raw){
  if(raw===undefined)return emptyRetention();
  if(!raw||!Array.isArray(raw.gardenDays)||raw.gardenDays.length>7||new Set(raw.gardenDays).size!==raw.gardenDays.length||raw.gardenDays.some(d=>typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)||!raw.stats||typeof raw.stats!=='object'||Array.isArray(raw.stats)||Object.keys(raw.stats).length>10025)throw Error('Invalid local play notes');
  for(const [key,s]of Object.entries(raw.stats))if(!/^(daily|quest-([1-9]|1\d|2[0-4])|main-([1-9]\d{0,3}|10000))$/.test(key)||!s||!keys.every(k=>bounded(s[k]))||!['starts','losses','wins','tools'].every(k=>Number.isInteger(s[k]))||s.wins>s.starts)throw Error('Invalid local level stats');
  return structuredClone(raw);
}
export function validPlayAudit(a){return a===undefined||(a&&typeof a.done==='boolean'&&bounded(a.startElapsed)&&Number.isInteger(a.failures)&&a.failures>=0&&a.failures<=1e8);}
const keyOf=g=>g.mode==='daily'?'daily':g.mode==='quest'?'quest-'+g.questId:'main-'+g.level;
function stats(save,g){return save.retention.stats[keyOf(g)] ||= {starts:0,losses:0,wins:0,seconds:0,tools:0};}
export function trackStart(save,g){
  if(!g||g.lesson||g.debugCompleted||g.status==='won'||g.playAudit)return;
  g.playAudit={done:false,startElapsed:g.elapsed,failures:g.failedAttempts||0};stats(save,g).starts++;
}
export function trackOutcome(save,g,now=Date.now()){
  if(!g||g.lesson||g.debugCompleted||!g.playAudit||g.playAudit.done)return;
  const s=stats(save,g),audit=g.playAudit;
  // 兼容外部导入时遗漏统计的残局，避免结算后胜局数超过开局数。
  if(s.starts<=s.wins)s.starts=s.wins+1;
  s.losses+=Math.max(0,(g.failedAttempts||0)-audit.failures);audit.failures=g.failedAttempts||0;
  if(g.status==='won'){
    audit.done=true;s.wins++;s.seconds+=Math.max(0,g.elapsed-audit.startElapsed);
    const day=dayKey(now),days=save.retention.gardenDays;
    if(days.length<7&&!days.includes(day))days.push(day);
  }
}
export function trackTool(save,g){if(g?.playAudit&&!g.playAudit.done&&!g.debugCompleted)stats(save,g).tools++;}
export function playNotes(save){
  const rows=Object.entries(save.retention.stats).map(([id,s])=>({id,...s}));
  return {starts:rows.reduce((n,s)=>n+s.starts,0),wins:rows.reduce((n,s)=>n+s.wins,0),losses:rows.reduce((n,s)=>n+s.losses,0),tools:rows.reduce((n,s)=>n+s.tools,0),seconds:rows.reduce((n,s)=>n+s.seconds,0),hardest:rows.filter(s=>s.losses>0).sort((a,b)=>b.losses-a.losses).slice(0,5)};
}
export function paceLabel(game){return game?.lesson?'配对教学':game?.level<=3?'轻松入门':game?.pace==='rest'?'舒缓一局':game?.pace==='challenge'?'巧思一局':'自在闯关';}

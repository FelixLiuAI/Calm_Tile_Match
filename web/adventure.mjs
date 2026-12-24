import { dayKey } from './activities.mjs';
import { FACES } from './level-format.mjs';
import { DECKS, COLLECTIBLES } from './collection.mjs';

// 试玩不接入 GameSession。只在当前面板里配对，退出后不写入关卡、牌面、奖励或道具。
// 梨园试玩中，四种不同的行头可以按印记互配。主线和牌谱仍按原图案结算。
const COSTUMES=[10,11,13,17].map(i=>FACES[i]);
export const TRIALS=[
 {name:'自由配对',tip:'点两张相同的牌。试玩不影响进度和道具。'},
 {name:'雾中寻对',tip:'点开雾牌看图案。记住位置，找出四对。'},
 {name:'春风破冰',tip:'先消掉两对，冰就会融化。'},
 {name:'金钥开锁',tip:'先配对标有「钥」的牌，打开两张锁牌。'},
 {name:'梨园合彩',deck:'opera',tip:'带「戏」印的行头任意两张可配，其余找相同牌。'}
];
export function trialBoard(id,kind=0){
 if(!DECKS.some(d=>d.id===id)||!Number.isInteger(kind)||!TRIALS[kind]||(TRIALS[kind].deck&&TRIALS[kind].deck!==id))return null;
 const faces=kind===4?[...COSTUMES,FACES[0],FACES[0],FACES[3],FACES[3]]:[0,3,7,10,3,0,10,7].map(n=>FACES[n]);
 // 变化局使用四对完整的牌，机关绑定一整对，避免另一半被锁造成死局。
 if(kind)for(let i=faces.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [faces[i],faces[j]]=[faces[j],faces[i]];
 }
 return {id,kind,faces,matched:[],selected:null,miss:[]};
}
export function trialTile(t,i){
 const face=t.faces[i],key=t.faces[0],closed=t.faces.find(f=>f!==key);
 const ice=t.kind===2&&t.matched.length<4&&(face===key||face===closed);
 const lock=t.kind===3&&face===closed&&!t.matched.includes(0);
 const hidden=t.kind===1&&t.selected!==i&&!t.miss.includes(i);
 return {hidden,blocked:ice||lock,mark:t.kind===4&&COSTUMES.includes(face)?'戏':ice?'冰':lock?'锁':t.kind===3&&face===key?'钥':''};
}
export function trialPick(trial,i){
 if(!trial||!Number.isInteger(i)||!trial.faces[i]||trial.matched.includes(i)||trialTile(trial,i).blocked)return false;
 const a=trial.selected;
 trial.miss=[];
 if(a===i){trial.selected=null;return false;}
 const costumes=trial.kind===4&&a!==null&&COSTUMES.includes(trial.faces[a])&&COSTUMES.includes(trial.faces[i]);
 if(a!==null&&(costumes||trial.faces[a]===trial.faces[i])){trial.matched.push(a,i);trial.selected=null;return true;}
 // 翻错的牌保留到下一次点击，减少动画模式也可以慢慢看。
 if(a!==null&&trial.kind===1){trial.miss=[a,i];trial.selected=null;return false;}
 trial.selected=i;return false;
}
export function gainsSince(save,prior){
 const ids=save.collection.claimed.slice(prior);
 return {items:ids.map(id=>COLLECTIBLES.find(c=>c.id===id)),decks:DECKS.filter(d=>prior<d.need&&d.need<=prior+ids.length)};
}
export const emptyAdventure=()=>({streak:0,lastVisit:'',welcome:false,stars:[]});
export function normalizeAdventure(raw){
 if(raw===undefined)return emptyAdventure();
 if(!raw||!Number.isInteger(raw.streak)||raw.streak<0||raw.streak>10000||typeof raw.welcome!=='boolean'||
    typeof raw.lastVisit!=='string'||(raw.lastVisit&&(!/^\d{4}-\d\d-\d\d$/.test(raw.lastVisit)||!Number.isFinite(Date.parse(raw.lastVisit))))||
    !Array.isArray(raw.stars)||new Set(raw.stars).size!==raw.stars.length||raw.stars.length>2000||
    raw.stars.some(n=>!Number.isInteger(n)||n<5||n>10000||n%5))throw Error('Invalid journey rewards');
 const next={streak:raw.streak,lastVisit:raw.lastVisit,welcome:raw.welcome,stars:[...raw.stars]};
 if(Number.isInteger(raw.dailyPrompt)&&raw.dailyPrompt>=0)next.dailyPrompt=raw.dailyPrompt;
 return next;
}
// 只在启动/回到前台时比较上次访问。回拨不覆盖较新日期，未领礼物不叠加。
export function visit(save,now){
 const a=save.adventure,day=dayKey(now);
 if(day<=a.lastVisit)return;
 if(a.lastVisit&&Date.parse(day)-Date.parse(a.lastVisit)>=3*86400000)a.welcome=true;
 // 只在跨日回访时记下主线进度，过下一关后让出推荐位。
 if(a.lastVisit)a.dailyPrompt=Object.keys(save.completed).length;
 a.lastVisit=day;
}
export function welcomeGift(save){
 if(!save.adventure.welcome)return false;
 save.adventure.welcome=false;save.inventory.hint=Math.min(100000,save.inventory.hint+1);return true;
}
// 每五关轮换一项可选挑战，重玩可补星，不影响通关与主线解锁。
export function starGoal(n){
 return n%5?null:['达成 4 连击','不用撤销','托盘不满'][((n/5)-1)%3];
}
export function checkStar(save,g){
 const n=g.level,goal=starGoal(n);
 if(!goal||save.adventure.stars.length>=2000||save.adventure.stars.includes(n)||g.mode==='daily'||g.mode==='quest'||g.lesson||g.status!=='won'||!g.playAudit?.starEligible)return false;
 if(!(goal==='达成 4 连击'?g.bestCombo>=4:goal==='不用撤销'?!g.usedUndo:!g.failedAttempts))return false;
 save.adventure.stars.push(n);return true;
}
// 仅不同主线关首次胜利增长。满盘当下中断，复活后的这关不计入连胜，重玩不刷箱。
export function finishStreak(save,g){
 if(!g.playAudit?.starEligible||g.failedAttempts)return null;
 const a=save.adventure;a.streak++;
 const at=(a.streak-1)%10+1,kind=({3:'hint',5:'undo',10:'shuffle'})[at];
 if(!kind)return null;
 save.inventory[kind]=Math.min(100000,save.inventory[kind]+1);
 return kind;
}
export function streakText(save,tr){
 const n=save.adventure.streak,pos=n%10;
 return tr('连胜 {n} · 再赢 {left} 关开宝箱',{n,left:[3,5,10].find(x=>x>pos)-pos});
}

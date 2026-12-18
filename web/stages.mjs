export const ROLES=['生','旦','净','丑'];
export function stageKind(n){
 // 前三关不叠加机制。20 关一轮，整十关保留挑战星和章节结算。
 if(!n||n<4)return '';
 if(n%10===0)return 'finale';
 if(n%10===8)return 'opera';
 return ({4:'luck',7:'treasure',12:'ice',16:'mist',19:'bloom'})[n%20]||'';
}
export const stageNames={luck:'福运关',treasure:'寻宝关',ice:'破冰关',mist:'云雾关',opera:'梨园关',bloom:'花开关',finale:'章节终章'};
export function mainStage(g){
 return !g||g.lesson||(g.mode&&g.mode!=='main')?'':stageKind(g.level);
}
export function roleAt(n){return ROLES[Math.floor(n/10)%4];}
export function stageTip(g,tr){
 const k=mainStage(g);
 if(!k)return '';
 // 旧版残局没有目标快照，不能临时指定目标或把已配对的牌判成错过。
 if(!g.stageFaces&&['luck','treasure','bloom'].includes(k))return tr('继续清空牌局');
 if(k==='opera'&&g.customDeck)return tr('梨园关');
 if(k==='opera')return tr('梨园 · {role}，本关体验京剧牌',{role:tr(roleAt(g.level))});
 const pairs=g.tiles.filter(t=>t.place==='matched').length/2;
 if(k==='bloom')return g.stageWon?tr('花开巧解'):pairs>=6?tr('继续清空牌局'):tr('消除花牌，六对内催花')+' '+flowerCount(g)+'/2';
 if(k==='luck')return tr(g.stageWon?'福牌点亮':pairs>=4?'继续清空牌局':'前四对找到福牌');
 if(k==='treasure')return tr(g.stageWon?'宝箱已开启':g.stageMiss?'宝箱错过，仍可通关':g.keyFound?'再消除金印牌':'先消钥匙，再消金印');
 return tr(({luck:'福运 · 首胜额外得一次提示',ice:pairs<2?'消邻牌或点冰，配两对全融':'冰雪消融',mist:g.level>=36?'雾只留一张，再点取牌':'点云雾看牌，再点一次取牌',finale:'章节终章'})[k]);
}
export function isGold(g,t){
 // 以整组原始牌面为寻宝目标。洗牌后标记跟随牌面，撤销后按牌局重算。
 return mainStage(g)==='treasure'&&t.face===(g.stageFaces?.[1]||g.initialTiles?.[0]?.face);
}
export function tileVeil(g,t,revealed){
 if(t.place!=='board'||revealed.has(t.id))return '';
 const k=mainStage(g);
 // 第二章起终章混合两种已学机关，保留原来的拆牌顺序与手动揭牌兜底。
 const finale=k==='finale'&&g.level>=20;
 if((k==='ice'||finale)&&t.id%3===0&&g.tiles.filter(v=>v.place==='matched').length<4&&
    !g.tiles.some(v=>v.place==='matched'&&Math.abs(v.x-t.x)+Math.abs(v.y-t.y)<=2))return '冰';
 if((k==='mist'||finale)&&t.id%3===1)return '雾';
 return '';
}
export function comboWord(n){return n>=8?'神':n>=5?'绝':n>=3?'妙':'';}
export function perfectWin(g){return !!g&&!g.debugCompleted&&!g.lesson&&g.status==='won'&&g.playAudit?.clean===true&&!g.usedUndo&&!g.failedAttempts&&!g.revives&&!g.shuffleCount&&!g.usedHint;}

// 机关只在取牌前揭开，既不占托盘也不扣除道具。退出重进恢复同一批已揭开的牌。
export function revealTile(g,t,assist=false){
 const seen=new Set(Array.isArray(g.revealed)?g.revealed:[]);
 const veil=tileVeil(g,t,seen);
 if(!veil)return false;
 if(!assist&&veil==='雾'&&g.level>=36)for(const id of seen)if(id%3===1&&g.tiles[id].place==='board')seen.delete(id);
 seen.add(t.id);g.revealed=[...seen];return true;
}
export function revealHints(g,ids){
 if(Array.isArray(ids)&&['ice','mist','finale'].includes(mainStage(g))){
  for(const id of ids)if(g.tiles[id])revealTile(g,g.tiles[id],true);
 }
}
export function stageDeck(g,settings){
 if(mainStage(g)==='opera'&&!g.customDeck)return 'opera';
 return g?.lesson||settings.deck==='classic'?settings.face:settings.deck;
}
export function stageBonus(g){
 const kind=mainStage(g);
 return kind==='luck'?'hint':kind==='treasure'?'undo':null;
}

// 额外策略目标只影响收藏与经验。依据原始牌面挑选，不更改验证过的布局和分数。
function specialFaces(g){
 if(g.stageFaces)return g.stageFaces;
 const faces=[...new Set((g.initialTiles||[]).map(t=>t.face))];
 const i=(g.seed>>>0)%Math.max(1,faces.length);
 return [faces[i],faces[(i+1)%faces.length]];
}
export function tileMark(g,t){
 const k=mainStage(g);
 if(!g.stageFaces||!['luck','treasure','bloom'].includes(k))return '';
 const [a,b]=specialFaces(g);
 if(k==='luck')return t.face===a?'福':'';
 if(k==='bloom')return t.face===a||t.face===b?'花':'';
 return isGold(g,t)?'◆':t.face===(isGold(g,{face:a})?b:a)?'钥':'';
}
function flowerCount(g){
 return new Set(g.tiles.filter(t=>t.place==='matched'&&tileMark(g,t)==='花').map(t=>t.face)).size;
}
export function stageMatch(g,t){
 const k=mainStage(g);
 if(!['luck','treasure','bloom'].includes(k))return;
 const n=g.tiles.filter(v=>v.place==='matched').length/2,mark=tileMark(g,t);
 if(k==='luck'&&n<=4&&mark==='福')g.stageWon=true;
 if(k==='treasure'&&!g.stageMiss){
  if(mark==='钥')g.keyFound=true;
  if(mark==='◆'){if(g.keyFound)g.stageWon=true;else g.stageMiss=true;}
 }
 if(k==='bloom'&&n<=6&&flowerCount(g)>=2)g.stageWon=true;
}
export function stageFeat(g){
 return g.status==='won'&&!g.debugCompleted&&!!mainStage(g)&&g.stageWon===true;
}

// 机关只依赖牌的位置状态。撤销恢复牌后，锁和花苞自然恢复，避免另存计数不同步。
export const GARDEN_RULES='tray-four-garden-v1';
export function gateProgress(tiles,tile){const g=tile?.gate;if(!g)return null;const count=g.sources.filter(id=>tiles[id]?.place==='matched').length;return {kind:g.kind,count,need:g.need,open:count>=g.need};}
export function gateBlocked(tiles,tile){const p=gateProgress(tiles,tile);return !!p&&!p.open;}
export function validMechanics(tiles,rules){
 if(!Array.isArray(tiles))return false;
 for(const t of tiles){
  if(!t)return false;
  if(rules!==GARDEN_RULES&&(t.gate!==undefined||t.key!==undefined))return false;
  if(t.key!==undefined&&t.key!==true)return false;
  if(!t.gate)continue;const g=t.gate;
  if(!['lock','bloom'].includes(g.kind)||!Array.isArray(g.sources)||g.sources.length<2||g.sources.length>8||new Set(g.sources).size!==g.sources.length||g.need!==2||g.sources.some(id=>!Number.isInteger(id)||id===t.id||!tiles[id]))return false;
  if(g.kind==='lock'&&(g.sources.length!==2||g.sources.some(id=>!tiles[id].key)||tiles[g.sources[0]].face!==tiles[g.sources[1]].face))return false;
  if(g.kind==='bloom'&&g.sources.some(id=>Math.hypot(tiles[id].x-t.x,tiles[id].y-t.y)>4.3))return false;
 }
 return true;
}
export function mechanicLabel(tiles,tile){const p=gateProgress(tiles,tile);if(p&&!p.open)return p.kind==='lock'?'先配对金色钥匙牌':'先消除花苞附近的牌';return tile?.key?'钥匙牌':p?'机关已解开':'';}

// 同类机关按固定牌位编号，消除后不重排。旧版的来源牌本身可能带锁，沿用原角标。
export function trailBadge(game,t,tr){
 if(game?.mode!=='quest')return null;
 const p=gateProgress(game.tiles,t);
 if(game.levelRevision<2){
   if(!t.key&&!p)return null;
   return {label:p&&!p.open?(p.kind==='lock'?tr('锁'):p.count+'/2'):t.key?tr('钥'):'✓',open:!!p?.open};
 }
 const target=t.gate?t:game.tiles.find(u=>u.gate?.sources.includes(t.id));
 if(!target)return null;
 const kind=target.gate.kind;
 const number=1+game.tiles.filter(u=>u.id<target.id&&u.gate?.kind===kind).length;
 const mark=kind==='lock'?(p?'锁':'钥'):(p?'苞':'露');
 // 半格叠牌会遮住下层右上角。角标固定在未被盖住的一侧，移开上层时不跳动。
 const left=t.place==='board'&&game.tiles.some(u=>u.z>t.z&&u.x===t.x+1&&u.y===t.y-1);
 return {left,label:p?.open?'✓':tr(mark)+number,open:!!p?.open,dew:kind==='bloom',count:p?.count};
}
export function gateClue(game,t,tr){
 const p=gateProgress(game.tiles,t);
 if(!p||p.open||game.levelRevision<2)return null;
 const ids=t.gate.sources.filter(i=>game.tiles[i].place!=='matched');
 const text=p.kind==='lock'?tr('配对标出的两把钥匙开锁'):tr('给标出的露珠牌找同款')+' · '+p.count+'/2';
 return {ids,text};
}
export function trailGoal(g,tr){
 if(g.levelRevision<2)return tr(g.questId<=8?'金钥配对开锁':g.questId<=16?'相邻配对催花':'金钥开锁 · 花露催花');
 const gates=g.tiles.filter(t=>t.gate);
 const opened=gates.filter(t=>!gateBlocked(g.tiles,t)).length;
 if(opened===gates.length)return tr('机关已解开');
 const hint=g.tray.length===3?'只剩一格，先配托盘里的牌':g.questId<=8?'点锁查看钥匙':g.questId<=16?'点花苞查看露珠':'点机关查看关联牌';
 return tr(hint)+'  ·  '+opened+'/'+gates.length;
}

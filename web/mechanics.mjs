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

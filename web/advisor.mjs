import { copy, isFree, hint } from './core.mjs';
// 小残局穷举真实四格规则；超出预算返回 unknown，不能把“暂未找到解”误报成死局。
export function analyzeEndgame(game, { maxTiles = game.mode==='quest'&&game.levelRevision===2?36:18, maxNodes = 4000 } = {}) {
  const live = game.tiles.filter(t => t.place !== 'matched');
  if (game.status !== 'playing' || live.length > maxTiles) return { status: 'unknown', plan: [], nodes: 0 };
  const tiles = copy(game.tiles), tray = [...game.tray], seen = new Set();
  // 新游历的同面牌仅有两张。能消就消只会解除遮挡和机关，不会抢掉另一组的配对。
  // 先消托盘中已有的同伴，再尝试直接配对，最后才搜索需要暂存单牌的分支。
  const unique=game.mode==='quest'&&new Set(game.tiles.map(t=>t.face)).size*2===game.tiles.length;
  let nodes = 0, exhausted = false;
  function search() {
    if (++nodes > maxNodes) { exhausted = true; return null; }
    if (tiles.every(t => t.place === 'matched')) return [];
    // 36 张牌超出 32 位掩码范围，逐位记下棋盘和托盘状态以免不同局面被误判相同。
    const key = live.length>31?live.map(t=>tiles[t.id].place[0]).join(''):live.reduce((mask, t, i) => mask | (tiles[t.id].place === 'board' ? 1 << i : 0), 0) + ':' + tray.map(id => game.mode==='quest'?id:tiles[id].face).sort().join(',');
    if (seen.has(key)) return null;
    seen.add(key);
    const choices = tiles.filter(t => isFree(tiles, t)).sort((a, b) => Number(tray.some(id => tiles[id].face === b.face)) - Number(tray.some(id => tiles[id].face === a.face)));
    // 大牌局按需找出可拆的边牌，优先取能配托盘、其次取已露出的对子。
    if(live.length>18&&!unique){
      const rank=t=>tray.some(id=>tiles[id].face===t.face)?2:choices.some(o=>o.id!==t.id&&o.face===t.face)?1:0;
      choices.sort((a,b)=>rank(b)-rank(a));
    }
    if(unique){
      const forced=choices.find(t=>tray.some(id=>tiles[id].face===t.face))||
        (tray.length<3&&choices.find(t=>choices.some(o=>o!==t&&o.face===t.face)));
      if(forced)choices.splice(0,choices.length,forced);
    }
    for (const tile of choices) {
      const mateIndex = tray.findIndex(id => tiles[id].face === tile.face);
      if (mateIndex < 0 && tray.length >= 3) continue;
      const mate = mateIndex < 0 ? null : tray[mateIndex];
      if (mate === null) { tile.place = 'tray'; tray.push(tile.id); }
      else { tile.place = 'matched'; tiles[mate].place = 'matched'; tray.splice(mateIndex, 1); }
      const result = search();
      tile.place = 'board';
      if (mate === null) tray.pop();
      else { tiles[mate].place = 'tray'; tray.splice(mateIndex, 0, mate); }
      if (result) return [tile.id, ...result];
      if (exhausted) break;
    }
    return null;
  }
  const plan = search();
  return { status: plan ? 'solved' : exhausted ? 'unknown' : 'unsolvable', plan: plan || [], nodes };
}

// 只在点提示且没有现成对子时扩大搜索。达到预算返回 unknown，不能宣称死局或扣费。
export function adviceForHint(g){
 const allowSearch=(!g.mode||g.mode==='main')&&g.initialTiles&&!g.lesson&&
   (g.tray.length===3||!hint(g).length)&&g.tiles.filter(t=>t.place!=='matched').length>18;
 return allowSearch?analyzeEndgame(g,{maxTiles:100,maxNodes:600}):analyzeEndgame(g);
}

import { copy, isFree } from './core.mjs';
// 小残局穷举真实四格规则；超出预算返回 unknown，不能把“暂未找到解”误报成死局。
export function analyzeEndgame(game, { maxTiles = 18, maxNodes = 4000 } = {}) {
  const live = game.tiles.filter(t => t.place !== 'matched');
  if (game.status !== 'playing' || live.length > maxTiles) return { status: 'unknown', plan: [], nodes: 0 };
  const tiles = copy(game.tiles), tray = [...game.tray], seen = new Set();
  let nodes = 0, exhausted = false;
  function search() {
    if (++nodes > maxNodes) { exhausted = true; return null; }
    if (tiles.every(t => t.place === 'matched')) return [];
    const key = live.reduce((mask, t, i) => mask | (tiles[t.id].place === 'board' ? 1 << i : 0), 0) + ':' + tray.map(id => game.mode==='quest'?id:tiles[id].face).sort().join(',');
    if (seen.has(key)) return null;
    seen.add(key);
    const choices = tiles.filter(t => isFree(tiles, t)).sort((a, b) => Number(tray.some(id => tiles[id].face === b.face)) - Number(tray.some(id => tiles[id].face === a.face)));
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

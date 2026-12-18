import { COLLECTIBLES, DECKS, equipDeck } from './collection.mjs';
// Debug 仅在本机预览开放，正式站点不显示入口，动作处理也使用同一门禁。
export const debugAvailable = hostname => ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname);

export function debugUnlockDeck(save, id, hostname) {
  const deck = DECKS.find(item => item.id === id);
  if (!debugAvailable(hostname) || !deck) return false;
  // 只补足试穿所需藏品，不伪造通关记录、不发放道具；重复点击不会重复添加。
  for (const item of COLLECTIBLES) {
    if (save.collection.claimed.length >= deck.need) break;
    if (!save.collection.claimed.includes(item.id)) save.collection.claimed.push(item.id);
  }
  // 调试试穿不标记玩家已浏览新牌面，保留此前的发现提示。
  const seen=save.collection.deckSeen;
  const ok=equipDeck(save,id);
  save.collection.deckSeen=seen;
  return ok;
}

export function debugComplete(game) {
  if (!game || !['playing', 'lost'].includes(game.status)) return false;
  const remainingPairs = game.tiles.filter(tile => tile.place !== 'matched').length / 2;
  // 这是跳过玩法的测试指令，不伪造合法点击录像或额外连击；仍交给正式结算流程发奖。
  for (const tile of game.tiles) tile.place = 'matched';
  game.tray = [];
  game.history = [];
  game.score += remainingPairs * 100;
  game.combo = 0;
  game.status = 'won';
  // 测试跳关仍显示普通结算，但不作为实际完成无撤销挑战或连胜的依据。
  if(game.playAudit)game.playAudit.starEligible=false;
  game.debugCompleted = true;
  return true;
}

export const DEBUG_TOOL_LIMIT = 100000;
// 调试库存与正式库存共用边界；只同步数量，不伪造领奖记录或重置其他对局状态。
export function debugInventory(save, kind, mode, input, activeGame = null) {
  if (!['hint', 'undo', 'shuffle'].includes(kind) || !['add', 'subtract', 'set'].includes(mode)) return { ok: false };
  const text = String(input).trim();
  if (!/^\d+$/.test(text)) return { ok: false };
  const amount = Number(text), previous = save.inventory[kind];
  if (!Number.isSafeInteger(amount) || amount > DEBUG_TOOL_LIMIT || !Number.isInteger(previous) || previous < 0 || previous > DEBUG_TOOL_LIMIT) return { ok: false };
  const value = Math.min(DEBUG_TOOL_LIMIT, Math.max(0, mode === 'set' ? amount : previous + (mode === 'add' ? amount : -amount)));
  save.inventory[kind] = value;
  for (const game of new Set([save.game, save.dailyGame, activeGame])) if (game) game.tools = { ...save.inventory };
  return { ok: true, previous, value };
}

export function clampDebugPosition(x, y, width, height, bounds) {
  return {
    x: Math.max(bounds.left, Math.min(x, Math.max(bounds.left, bounds.right - width))),
    y: Math.max(bounds.top, Math.min(y, Math.max(bounds.top, bounds.bottom - height))),
  };
}

// Pointer Events 同时支持鼠标和触屏；超过阈值才视作拖动，抬手不能误打开面板。
export function attachDebugDrag(button, container) {
  const key = 'calm-tile-match.debug-position.v1';
  let drag = null, suppressClick = false, position = null;
  const bounds = () => {
    const rect = container.getBoundingClientRect();
    return { left: Math.max(8, rect.left + 8), top: Math.max(8, rect.top + 8), right: Math.min(innerWidth - 8, rect.right - 8), bottom: Math.min(innerHeight - 8, rect.bottom - 8) };
  };
  const place = (x, y) => {
    const rect = button.getBoundingClientRect();
    // 隐藏状态不能以 0×0 尺寸校正位置，重新进入牌局后再计算。
    if (!rect.width || !rect.height) return;
    position = clampDebugPosition(x, y, rect.width, rect.height, bounds());
    Object.assign(button.style, { position: 'fixed', left: position.x + 'px', top: position.y + 'px', zIndex: '30' });
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) position = saved;
  } catch {}
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const rect = button.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    button.classList.add('dragging');
    place(drag.left + dx, drag.top + dy);
  });
  const end = event => {
    if (!drag || event.pointerId !== drag.id) return;
    suppressClick = drag.moved;
    drag = null;
    button.classList.remove('dragging');
    if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
    if (position) try { localStorage.setItem(key, JSON.stringify(position)); } catch {}
  };
  button.addEventListener('pointerup', end);
  button.addEventListener('pointercancel', end);
  button.addEventListener('lostpointercapture', end);
  button.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) { event.preventDefault(); event.stopImmediatePropagation(); }
    suppressClick = false;
  }, true);
  const restore = () => { if (position && !drag) place(position.x, position.y); };
  new ResizeObserver(restore).observe(button);
  window.addEventListener('resize', restore);
}

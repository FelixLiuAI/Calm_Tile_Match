import { FESTIVALS } from './festival-config.mjs';

const tools = ['hint', 'undo', 'shuffle'];
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
const int = (x, max = 100000) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const idOK = x => typeof x === 'string' && /^[a-z0-9-]{1,64}$/.test(x);
const textOK = x => typeof x === 'string' && x.length > 0 && x.length <= 100;
const stampOK = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}T00:00:00\+08:00$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(Date.parse(x) + 28800000).toISOString().slice(0, 10) === x.slice(0, 10);
const dayOK = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
const unique = a => Array.isArray(a) && new Set(a).size === a.length;
export const emptyFestivals = () => ({clock: 0, records: {}});

export function validFestivalConfig(c) {
  if (!obj(c) || !idOK(c.id) || !int(c.revision) || c.revision < 1 || typeof c.enabled !== 'boolean' || !['lantern'].includes(c.skin) ||
      ![c.name, c.description, c.currency, c.badge].every(textOK) || !int(c.unlockClears, 10000) ||
      ![c.startsAt, c.endsAt, c.claimUntil].every(stampOK)) return false;
  const start = Date.parse(c.startsAt), end = Date.parse(c.endsAt), close = Date.parse(c.claimUntil);
  if (!(start < end && end <= close && close - start <= 90 * 86400000)) return false;
  if (!Array.isArray(c.missions) || !c.missions.length || c.missions.length > 12 || !unique(c.missions.map(m => m?.id)) ||
      !c.missions.every(m => obj(m) && idOK(m.id) && textOK(m.name) && ['main', 'daily'].includes(m.metric) && int(m.target, 10000) && m.target > 0 && int(m.amount, 1000) && m.amount > 0 && (m.lanternTarget === undefined || (int(m.lanternTarget, 20) && m.lanternTarget > 0)))) return false;
  const total = c.missions.reduce((n, m) => n + m.amount, 0);
  return Array.isArray(c.stages) && c.stages.length > 0 && c.stages.length <= 8 && unique(c.stages.map(s => s?.id)) &&
    c.stages.every((s, i) => obj(s) && idOK(s.id) && textOK(s.name) && int(s.target, total) && s.target > (c.stages[i - 1]?.target || 0) && obj(s.reward) && tools.every(k => int(s.reward[k])));
}
export function validateFestivalCatalog(catalog) {
  if (!Array.isArray(catalog) || catalog.length > 128 || !unique(catalog.map(c => c?.id)) || !catalog.every(validFestivalConfig)) throw Error('Invalid festival catalog');
  return catalog;
}
validateFestivalCatalog(FESTIVALS);

// 两种玩法满足任一路径即可领取同一奖励，不相加重复发放。
const missionCount = (r, m) => Math.max(r[m.metric].length, m.lanternTarget && (r.lantern || []).length >= m.lanternTarget ? m.target : 0);
const amountOf = r => r.config.missions.filter(m => r.missions.includes(m.id)).reduce((n, m) => n + m.amount, 0);
export function normalizeFestivals(raw) {
  if (raw === undefined) return emptyFestivals();
  if (!obj(raw) || !int(raw.clock, 9e12) || !obj(raw.records) || Object.keys(raw.records).length > 128) throw Error('Invalid festivals');
  for (const [id, r] of Object.entries(raw.records)) {
    if (!obj(r) || !validFestivalConfig(r.config) || id !== r.config.id || !r.config.enabled ||
        !unique(r.main) || r.main.length > 10000 || !r.main.every(n => int(n, 10000) && n > 0) ||
        !unique(r.daily) || r.daily.length > 10000 || !r.daily.every(dayOK) ||
        (r.lantern !== undefined && (!unique(r.lantern) || r.lantern.length > 20 || !r.lantern.every(n => int(n, 20) && n > 0))) ||
        !unique(r.missions) || !unique(r.claimed) || typeof r.badge !== 'boolean' || typeof r.closed !== 'boolean') throw Error('Invalid festival progress');
    if (r.missions.some(id => !r.config.missions.some(m => m.id === id && missionCount(r, m) >= m.target)) ||
        r.claimed.some(id => !r.config.stages.some(s => s.id === id && amountOf(r) >= s.target)) ||
        r.badge !== r.claimed.includes(r.config.stages.at(-1).id) ||
        (r.closed && (raw.clock < Date.parse(r.config.claimUntil) || r.config.missions.some(m => missionCount(r, m) >= m.target && !r.missions.includes(m.id)) || r.config.stages.some(s => amountOf(r) >= s.target && !r.claimed.includes(s.id))))) throw Error('Invalid festival claims');
  }
  return structuredClone(raw);
}

function clock(save, now) {
  if (!int(now, 9e12)) throw Error('Invalid festival time');
  save.festivals ||= emptyFestivals();
  // 离线高水位只防止回拨重新开启旧期；不宣称能抵抗改时钟或篡改存档。
  save.festivals.clock = Math.max(save.festivals.clock, now);
  return save.festivals.clock;
}
const phase = (c, now) => now < Date.parse(c.startsAt) ? 'upcoming' : now < Date.parse(c.endsAt) ? 'active' : now < Date.parse(c.claimUntil) ? 'claim' : 'ended';
const fresh = config => ({config: structuredClone(config), main: [], daily: [], lantern: [], missions: [], claimed: [], badge: false, closed: false});
function configurations(save, catalog) {
  // 下架/改期的已参与活动仍按快照结算；不删除历史，避免换表后重复发奖。
  const records = save.festivals.records;
  return [...catalog.filter(c => c.enabled && !records[c.id]), ...Object.values(records).map(r => r.config)].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}
function grantStage(save, r, stage, auto = false) {
  if (r.claimed.includes(stage.id) || amountOf(r) < stage.target) return null;
  r.claimed.push(stage.id);
  if (stage.id === r.config.stages.at(-1).id) r.badge = true;
  for (const k of tools) save.inventory[k] = Math.min(100000, save.inventory[k] + stage.reward[k]);
  const receipt = {date: new Date(save.festivals.clock + 28800000).toISOString().slice(0, 10), name: auto ? '节日奖励自动补发' : r.config.name, reward: {...stage.reward}};
  if (save.lifecycle) save.lifecycle.receipts = [...save.lifecycle.receipts, receipt].slice(-50);
  return {...stage.reward};
}
export function reconcileFestivals(save, now = Date.now()) {
  now = clock(save, now);
  const delivered = [];
  for (const r of Object.values(save.festivals.records)) {
    if (r.closed || now < Date.parse(r.config.endsAt)) continue;
    // 任务达标即获得资格；结束后自动收取漏领灯笼，领奖宽限期结束再补发道具。
    for (const m of r.config.missions) if (missionCount(r, m) >= m.target && !r.missions.includes(m.id)) r.missions.push(m.id);
    if (now < Date.parse(r.config.claimUntil)) continue;
    for (const s of r.config.stages) { const reward = grantStage(save, r, s, true); if (reward) delivered.push({date: new Date(save.festivals.clock + 28800000).toISOString().slice(0, 10), name: '节日奖励自动补发', reward}); }
    r.closed = true;
  }
  return delivered;
}
export function festivalViews(save, now = Date.now(), catalog = FESTIVALS) {
  reconcileFestivals(save, now); now = save.festivals.clock;
  return configurations(save, catalog).map(config => {
    const record = save.festivals.records[config.id] || fresh(config), status = phase(config, now);
    const unlocked = !!save.festivals.records[config.id] || Object.keys(save.completed).length >= config.unlockClears;
    const amount = amountOf(record), claimable = unlocked && ['active', 'claim'].includes(status);
    return {config, status, unlocked, amount, badge: record.badge,
      missions: config.missions.map(m => ({...m, lanternValue: Math.min(m.lanternTarget || 20, (record.lantern || []).length), value: Math.min(m.target, record[m.metric].length), claimed: record.missions.includes(m.id), ready: claimable && !record.missions.includes(m.id) && missionCount(record, m) >= m.target})),
      stages: config.stages.map(s => ({...s, claimed: record.claimed.includes(s.id), ready: claimable && !record.claimed.includes(s.id) && amount >= s.target})),
    };
  });
}
export function recordFestivalWin(save, game, now = Date.now(), catalog = FESTIVALS) {
  reconcileFestivals(save, now); now = save.festivals.clock;
  if (!game || game.status !== 'won' || game.lesson || game.debugCompleted || (game.mode && game.mode !== 'daily')) return;
  const metric = game.mode === 'daily' ? 'daily' : 'main', value = metric === 'main' ? game.level : game.dailyDate;
  if (metric === 'main' ? !int(value, 10000) || value < 1 : !dayOK(value) || value > new Date(now + 28800000).toISOString().slice(0, 10)) return;
  // 重载旧胜局不能带进新一期；自然通关和调用端都应提供实际完成时刻。
  if (!int(game.finishedAt, 9e12) || game.finishedAt > now) return;
  for (const c of configurations(save, catalog)) {
    if (phase(c, now) !== 'active' || phase(c, game.finishedAt) !== 'active' || Object.keys(save.completed).length < c.unlockClears) continue;
    const r = save.festivals.records[c.id] ||= fresh(c);
    if (!r[metric].includes(value)) r[metric].push(value);
  }
}
export function claimFestivalMission(save, id, mission, now = Date.now()) {
  const view = festivalViews(save, now).find(v => v.config.id === id), m = view?.missions.find(m => m.id === mission);
  if (!m?.ready) return null;
  save.festivals.records[id].missions.push(mission);
  return {amount: m.amount, currency: view.config.currency};
}
export function claimFestivalStage(save, id, stage, now = Date.now()) {
  const view = festivalViews(save, now).find(v => v.config.id === id), s = view?.stages.find(s => s.id === stage);
  return s?.ready ? grantStage(save, save.festivals.records[id], s) : null;
}
export function festivalReady(save, now = Date.now()) {
  return festivalViews(save, now).flatMap(v => [
    ...v.missions.filter(m => m.ready).map(m => ({type: 'festival-mission', event: v.config.id, id: m.id})),
    ...v.stages.filter(s => s.ready).map(s => ({type: 'festival-stage', event: v.config.id, id: s.id})),
  ]);
}

// 独立副玩法无需主线门槛。为旧存档补充替代路径时保留原任务门槛、数额与领取记录。
export function recordFestivalLantern(save, level, now = Date.now()) {
  reconcileFestivals(save, now); now = save.festivals.clock;
  if (!Number.isInteger(level) || level < 1 || level > 20) return;
  for (const c of configurations(save, FESTIVALS)) {
    if (phase(c, now) !== 'active') continue;
    const latest = FESTIVALS.find(item => item.id === c.id);
    const r = save.festivals.records[c.id] ||= fresh(c);
    r.lantern ||= [];
    for (const m of r.config.missions) {
      const added = latest?.missions.find(item => item.id === m.id && item.metric === m.metric && item.target === m.target && item.amount === m.amount);
      if (!m.lanternTarget && added?.lanternTarget) m.lanternTarget = added.lanternTarget;
    }
    if (!r.lantern.includes(level)) r.lantern.push(level);
  }
}

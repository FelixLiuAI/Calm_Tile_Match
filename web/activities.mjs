import { LIVEOPS, tasksForDay, eventForWeek } from "./liveops-config.mjs";
// 活动统一使用北京时间自然日，切后台或跨午夜后重新取日期，不依赖页面打开时刻。
export function dayKey(now = Date.now()) {
  return new Date(now + 8 * 3600000).toISOString().slice(0, 10);
}
export function weekKey(day) {
  const date = new Date(day + "T00:00:00Z");
  const weekday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - weekday);
  return date.toISOString().slice(0, 10);
}
const DAY = 86400000;
export const SIGN_REWARDS = [
  { hint: 2, undo: 1, shuffle: 0 },
  { hint: 1, undo: 2, shuffle: 0 },
  { hint: 2, undo: 2, shuffle: 1 },
  { hint: 2, undo: 3, shuffle: 0 },
  { hint: 3, undo: 2, shuffle: 1 },
  { hint: 2, undo: 3, shuffle: 1 },
  { hint: 5, undo: 5, shuffle: 3 },
];
export const TASKS = LIVEOPS.taskSets[0];
export const EVENT_STAGES = LIVEOPS.events[0].stages;
export const tasksOf = daily => daily.tasks || TASKS;
export const eventOf = weekly => weekly.event || LIVEOPS.events[0];
export const eventCount = weekly => eventOf(weekly).metric==='challenges'?(weekly.challenges||[]).length:weekly.clears.length;
export const taskCount = (daily, task) => (task.metric || task.id) === 'clears' ? daily.clears.length : (task.metric==='challenges'?(daily.challenges||[]).length:daily[task.metric || task.id]);
const validReward = r => r && ['hint', 'undo', 'shuffle'].every(k => Number.isInteger(r[k]) && r[k] >= 0 && r[k] <= 100000);
const validTasks = tasks => Array.isArray(tasks) && tasks.length > 0 && tasks.length <= 10 && new Set(tasks.map(t => t?.id)).size === tasks.length && tasks.every(t => t && /^[a-z0-9-]{1,40}$/.test(t.id) && ['pairs','combo','clears','challenges'].includes(t.metric) && typeof t.name === 'string' && t.name.length <= 100 && Number.isInteger(t.target) && t.target > 0 && t.target <= 100000 && validReward(t.reward));
const validEvent = event => event && (event.metric===undefined || ['clears','challenges'].includes(event.metric)) && typeof event.id === 'string' && event.id.length <= 40 && typeof event.name === 'string' && event.name.length <= 100 && Array.isArray(event.stages) && event.stages.length > 0 && event.stages.length <= 10 && new Set(event.stages.map(s => s?.target)).size === event.stages.length && event.stages.every(s => s && Number.isInteger(s.target) && s.target > 0 && s.target <= 10000 && validReward(s.reward));
export const emptyActivities = () => ({
  lastSign: "",
  streak: 0,
  days: {},
  weeks: {},
});
function validDate(day) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    !Number.isNaN(Date.parse(day + "T00:00:00Z")) &&
    new Date(day + "T00:00:00Z").toISOString().slice(0, 10) === day
  );
}
export function validActivities(a) {
  if (
    !a ||
    !(a.lastSign === "" || validDate(a.lastSign)) ||
    !Number.isInteger(a.streak) ||
    a.streak < 0 ||
    a.streak > 100000 ||
    !a.days ||
    !a.weeks ||
    Array.isArray(a.days) ||
    Array.isArray(a.weeks)
  )
    return false;
  const validClears = (clears) =>
    Array.isArray(clears) &&
    clears.length <= 10000 &&
    new Set(clears).size === clears.length &&
    clears.every((n) => Number.isInteger(n) && n >= 1 && n <= 10000);
  if (Object.keys(a.days).length > 35 || Object.keys(a.weeks).length > 6)
    return false;
  return (
    Object.entries(a.days).every(
      ([day, d]) =>
        validDate(day) &&
        d &&
        (d.tasks === undefined || validTasks(d.tasks)) &&
        Number.isInteger(d.pairs) &&
        d.pairs >= 0 &&
        d.pairs <= 100000 &&
        Number.isInteger(d.combo) &&
        d.combo >= 0 &&
        d.combo <= 100 &&
        validClears(d.clears) &&
        (d.challenges===undefined || (Array.isArray(d.challenges)&&d.challenges.length<=10000&&new Set(d.challenges).size===d.challenges.length&&d.challenges.every(validDate))) &&
        Array.isArray(d.claimed) &&
        new Set(d.claimed).size === d.claimed.length &&
        d.claimed.every((id) =>
          tasksOf(d).some(
            (t) =>
              t.id === id &&
              taskCount(d, t) >= t.target,
          ),
        ),
    ) &&
    Object.entries(a.weeks).every(
      ([week, w]) =>
        validDate(week) &&
        weekKey(week) === week &&
        w &&
        (w.event === undefined || validEvent(w.event)) &&
        validClears(w.clears) &&
        (w.challenges===undefined || (Array.isArray(w.challenges)&&w.challenges.length<=10000&&new Set(w.challenges).size===w.challenges.length&&w.challenges.every(validDate))) &&
        Array.isArray(w.claimed) &&
        new Set(w.claimed).size === w.claimed.length &&
        w.claimed.every((n) =>
          eventOf(w).stages.some((s) => s.target === n && eventCount(w) >= n),
        ),
    )
  );
}
export function activityView(save, now = Date.now()) {
  // 取牌恰好跨过午夜时也先结清旧周期，不能等下一秒 UI 定时器再补发。
  const delivered = settlePastActivities(save, now);
  if (save.lifecycle && delivered.length) {
    save.lifecycle.receipts.push(...delivered);
    save.lifecycle.receipts = save.lifecycle.receipts.slice(-50);
  }
  const a = save.activities,
    day = dayKey(now),
    week = weekKey(day);
  a.days[day] ||= { pairs: 0, combo: 0, clears: [], claimed: [], tasks: tasksForDay(day) };
  a.weeks[week] ||= { clears: [], claimed: [], event: eventForWeek(week) };
  a.days[day].tasks ||= structuredClone(TASKS);
  a.weeks[week].event ||= structuredClone(LIVEOPS.events[0]);
  // 保留有限历史供跨日去重；不随一万关持续膨胀存档。
  Object.keys(a.days)
    .sort()
    .slice(0, -35)
    .forEach((key) => delete a.days[key]);
  Object.keys(a.weeks)
    .sort()
    .slice(0, -6)
    .forEach((key) => delete a.weeks[key]);
  const last = a.lastSign ? Date.parse(a.lastSign + "T00:00:00Z") : 0;
  const today = Date.parse(day + "T00:00:00Z");
  const next = today - last === DAY ? a.streak % 7 : 0;
  return {
    day,
    week,
    tasks: tasksOf(a.days[day]),
    event: eventOf(a.weeks[week]),
    daily: a.days[day],
    weekly: a.weeks[week],
    signed: a.lastSign >= day,
    signIndex: a.lastSign === day ? (a.streak - 1) % 7 : next,
  };
}
function grant(save, reward) {
  for (const key of ["hint", "undo", "shuffle"])
    save.inventory[key] = Math.min(100000, save.inventory[key] + reward[key]);
  return reward;
}
export function signIn(save, now = Date.now()) {
  const view = activityView(save, now);
  if (view.signed) return null;
  save.activities.lastSign = view.day;
  save.activities.streak = view.signIndex + 1;
  return grant(save, SIGN_REWARDS[view.signIndex]);
}
export function recordMatch(save, combo, now = Date.now()) {
  const { daily } = activityView(save, now);
  daily.pairs = Math.min(100000, daily.pairs + 1);
  daily.combo = Math.max(daily.combo, combo);
}
export function recordClear(save, level, now = Date.now()) {
  const { daily, weekly } = activityView(save, now);
  if (!daily.clears.includes(level)) daily.clears.push(level);
  if (!weekly.clears.includes(level)) weekly.clears.push(level);
}
export function recordDailyClear(save,date,now=Date.now()) {
  const {daily,weekly}=activityView(save,now);
  for(const period of [daily,weekly]){period.challenges ||= [];if(!period.challenges.includes(date))period.challenges.push(date);}
}
export function claimTask(save, id, now = Date.now()) {
  const { daily } = activityView(save, now),
    task = tasksOf(daily).find((t) => t.id === id);
  if (
    !task ||
    daily.claimed.includes(id) ||
    taskCount(daily, task) < task.target
  )
    return null;
  daily.claimed.push(id);
  return grant(save, task.reward);
}
export function claimEvent(save, target, now = Date.now()) {
  const { weekly } = activityView(save, now),
    stage = eventOf(weekly).stages.find((s) => s.target === target);
  if (
    !stage ||
    weekly.claimed.includes(target) ||
    eventCount(weekly) < target
  )
    return null;
  weekly.claimed.push(target);
  return grant(save, stage.reward);
}

// 在创建新周期及裁剪历史前补发已达标奖励，领取标记和余额在同一份存档中保存。
export function settlePastActivities(save, now = Date.now()) {
  const today = dayKey(now), week = weekKey(today), receipts = [];
  for (const [day, daily] of Object.entries(save.activities.days)) {
    if (day >= today) continue;
    for (const task of tasksOf(daily)) {
      if (daily.claimed.includes(task.id) || taskCount(daily, task) < task.target) continue;
      daily.claimed.push(task.id);
      grant(save, task.reward);
      receipts.push({ date: day, name: task.name, reward: {...task.reward} });
    }
  }
  for (const [date, weekly] of Object.entries(save.activities.weeks)) {
    if (date >= week) continue;
    const event = eventOf(weekly);
    for (const stage of event.stages) {
      if (weekly.claimed.includes(stage.target) || eventCount(weekly) < stage.target) continue;
      weekly.claimed.push(stage.target);
      grant(save, stage.reward);
      receipts.push({ date, name: event.name, reward: {...stage.reward} });
    }
  }
  return receipts;
}

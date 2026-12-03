import { emptyLantern, normalizeLantern } from './lantern.mjs';
import { emptyFestivals, normalizeFestivals } from './festivals.mjs';
import { emptyCollection, normalizeCollection, deckOwned } from './collection.mjs';
import { emptyRetention, normalizeRetention, trackTool } from './retention.mjs';
import { markTool } from './challenge.mjs';
import { emptyLifecycle, normalizeLifecycle, activeClock } from "./lifecycle.mjs";
import { emptyRanking, normalizeRanking } from "./rankings.mjs";
import { emptyJourney, defaultProfile, normalizeJourney, validProfile, validDate } from "./journey.mjs";
import { emptyActivities, validActivities, tasksOf, eventOf } from "./activities.mjs";
import { validGame, copy } from "./core.mjs";
import { MAX_LEVELS, TOOL_KEYS, validReward } from "./level-format.mjs";
export const SAVE_VERSION = 4;
export const INITIAL_TOOLS = { hint: 10, undo: 15, shuffle: 5 };
const MAX_BALANCE = 100000;
const integer = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max;
export const defaults = () => ({
  version: SAVE_VERSION,
  unlocked: 1,
  lessonDone: false,
  completed: {},
  chapters: {},
  inventory: { ...INITIAL_TOOLS },
  settings: {
    language: "zh",
    theme: "jade",
    face: "simple",
    deck:"classic",
    operaStage:true,
    sound: true,
    vibration: false,
    motion: true,
    autoFinish: true,
  },
  game: null,
  questGame:null,
  collection:emptyCollection(),
  dailyGame: null,
  journey: emptyJourney(),
  retention: emptyRetention(),
  ranking: emptyRanking(),
  lifecycle: emptyLifecycle(),
  localProfile: defaultProfile(),
  activities: emptyActivities(),
  festivals: emptyFestivals(),
  lantern: emptyLantern(),
  outbox: [],
});
function validInventory(value) {
  return value && TOOL_KEYS.every((key) => integer(value[key], 0, MAX_BALANCE));
}
// 导入和启动共用校验。损坏的运行局可单独隔离，已通过校验的进度和设置继续保留。
export function normalizeSave(raw) {
  if (!raw || ![1, 2, 3, SAVE_VERSION].includes(raw.version))
    throw Error("Unsupported save version");
  const data = defaults();
  if (
    !raw.completed ||
    typeof raw.completed !== "object" ||
    Array.isArray(raw.completed)
  )
    throw Error("Invalid completion records");
  for (const [key, value] of Object.entries(raw.completed)) {
    if (
      !/^[1-9]\d{0,4}$/.test(key) ||
      +key > MAX_LEVELS ||
      !value ||
      !Number.isFinite(value.score) ||
      value.score < 0 ||
      !Number.isFinite(value.elapsed) ||
      value.elapsed < 0
    )
      throw Error("Invalid completion record");
    data.completed[key] = { score: value.score, elapsed: value.elapsed };
  }
  // 根据连续通关记录计算解锁，避免损坏的 unlocked 字段越过未完成关卡。
  while (data.completed[data.unlocked] && data.unlocked < MAX_LEVELS)
    data.unlocked++;
  data.lessonDone = raw.lessonDone === true;
  for (const key of ["sound", "vibration", "motion", "autoFinish", "operaStage"])
    if (typeof raw.settings?.[key] === "boolean")
      data.settings[key] = raw.settings[key];
  for (const [key, values] of Object.entries({
    language: ["zh", "en"],
    theme: ["jade", "plum", "blue"],
    face: ["simple", "classic"],
    deck:["classic","botanical","tea","animals","opera"],
  }))
    if (values.includes(raw.settings?.[key]))
      data.settings[key] = raw.settings[key];
  if (raw.version >= 2) {
    if (
      !validInventory(raw.inventory) ||
      !raw.chapters ||
      typeof raw.chapters !== "object" ||
      Array.isArray(raw.chapters)
    )
      throw Error("Invalid inventory");
    data.inventory = { ...raw.inventory };
    for (const [key, value] of Object.entries(raw.chapters)) {
      if (
        !/^[1-9]\d{0,3}$/.test(key) ||
        +key > 1000 ||
        value !== true ||
        !Array.from(
          { length: 10 },
          (_, i) => data.completed[(+key - 1) * 10 + i + 1],
        ).every(Boolean)
      )
        throw Error("Invalid chapter receipt");
      data.chapters[key] = true;
    }
  } else {
    // 旧版每局道具改为跨关库存。仅迁移一次，至少保留当前局剩余数量。
    if (validInventory(raw.game?.tools))
      for (const key of TOOL_KEYS)
        data.inventory[key] = Math.max(INITIAL_TOOLS[key], raw.game.tools[key]);
    for (let chapter = 1; chapter <= 1000; chapter++)
      if (
        Array.from(
          { length: 10 },
          (_, i) => data.completed[(chapter - 1) * 10 + i + 1],
        ).every(Boolean)
      )
        data.chapters[chapter] = true;
  }
  data.festivals=normalizeFestivals(raw.festivals);
  data.lantern=normalizeLantern(raw.lantern);
  data.collection=normalizeCollection(raw.collection);
  if(!deckOwned(data,data.settings.deck))data.settings.deck='classic';
  data.retention = normalizeRetention(raw.retention);
  data.ranking = normalizeRanking(raw.ranking);
  data.lifecycle = normalizeLifecycle(raw.lifecycle);
  data.journey = normalizeJourney(raw.journey, data.completed, data.settings.theme);
  if (raw.localProfile !== undefined) {
    if (!validProfile(raw.localProfile)) throw Error("Invalid local profile");
    data.localProfile = copy(raw.localProfile);
  }
  if (!data.journey.themes.includes(data.settings.theme)) data.settings.theme = "jade";
  if (!data.journey.frames.includes(data.localProfile.frame)) data.localProfile.frame = "plain";
  if (raw.activities !== undefined) {
    if (!validActivities(raw.activities)) throw Error("Invalid activities");
    data.activities = copy(raw.activities);
    for (const daily of Object.values(data.activities.days)) daily.tasks ||= copy(tasksOf(daily));
    for (const weekly of Object.values(data.activities.weeks)) weekly.event ||= copy(eventOf(weekly));
  }
  if (Array.isArray(raw.outbox))
    data.outbox = raw.outbox
      .filter(
        (run) =>
          run &&
          typeof run.runId === "string" &&
          Array.isArray(run.events) &&
          run.events.length <= 3000,
      )
      .slice(-100)
      .map(copy);
  const validLog = (game) =>
    game.runId === undefined ||
    (typeof game.runId === "string" &&
      /^[a-zA-Z0-9-]{16,64}$/.test(game.runId) &&
      Array.isArray(game.events) &&
      game.events.length <= 3000 &&
      game.events.every(
        (event) =>
          event &&
          ["pick", "hint", "undo", "shuffle", "revive"].includes(event.type) &&
          Number.isFinite(event.at) &&
          event.at >= 0 &&
          event.at <= game.elapsed &&
          (event.type !== "pick" ||
            (Number.isInteger(event.id) &&
              event.id >= 0 &&
              event.id < game.tiles.length)),
      ));
  let discardedGame = false;
  try {
    if (raw.game != null) {
      if (validGame(raw.game) && validLog(raw.game)) data.game = copy(raw.game);
      else discardedGame = true;
    }
  } catch {
    discardedGame = true;
  }
  if (data.game && !data.game.lesson && data.game.level > data.unlocked) {
    data.game = null;
    discardedGame = true;
  }
  if (["daily","quest"].includes(data.game?.mode)) { data.game = null; discardedGame = true; }
  if (raw.dailyGame != null) {
    try {
      if (validGame(raw.dailyGame) && raw.dailyGame.mode === "daily" && !raw.dailyGame.lesson && validDate(raw.dailyGame.dailyDate)) data.dailyGame = copy(raw.dailyGame);
      else discardedGame = true;
    } catch { discardedGame = true; }
  }
  if(raw.questGame!=null){try{if(validGame(raw.questGame)&&raw.questGame.mode==='quest'&&!raw.questGame.lesson)data.questGame=copy(raw.questGame);else discardedGame=true;}catch{discardedGame=true;}}
  // 老版本已经消除的牌与已结算胜局不再次计入新增的累计统计。
  if (raw.journey === undefined && data.game && !data.game.lesson) {
    data.game.statsPairs = data.game.tiles.filter(t => t.place === "matched").length / 2;
    if (data.game.status === "won" && data.completed[data.game.level]) data.game.statsWon = true;
  }
  for (const game of [data.game, data.dailyGame,data.questGame]) {
    if (!game || game.clockVersion === 1) continue;
    // 旧每日挑战使用墙上时钟，迁移为和主线相同的有效游戏时间，后台停留不打断连击。
    if (game.lastMatch > activeClock(game)) game.lastMatch = activeClock(game);
    for (const step of game.history) if (step.lastMatch > activeClock(game)) step.lastMatch = activeClock(game);
    game.clockVersion = 1;
  }
  return { data, discardedGame, migrated: raw.version !== SAVE_VERSION };
}
function addReward(data, reward) {
  for (const key of TOOL_KEYS)
    data.inventory[key] = Math.min(
      MAX_BALANCE,
      data.inventory[key] + reward[key],
    );
}
export function syncTools(data, game) {
  if (game) game.tools = { ...data.inventory };
}
export function spendTool(data, game, operation) {
  syncTools(data, game);
  const before={...game.tools};
  const result = operation(game);
  for(const kind of TOOL_KEYS)if(game.tools[kind]<before[kind]){markTool(game,kind);trackTool(data,game);}
  // 核心层只在操作成功时扣除；无配对、无历史、锁定洗牌都不能扣库存。
  data.inventory = { ...game.tools };
  return result;
}
export function settleWin(data, game, total, chapterReward) {
  if (
    !game ||
    game.status !== "won" ||
    game.lesson ||
    ["daily","quest"].includes(game.mode) ||
    !integer(game.level, 1, total)
  )
    return null;
  if (!validReward(chapterReward)) throw Error("Invalid chapter reward");
  const old = data.completed[game.level];
  const reward = { hint: 0, undo: 0, shuffle: 0 };
  data.completed[game.level] = {
    score: Math.max(old?.score ?? 0, game.score),
    elapsed: Math.min(old?.elapsed ?? Infinity, game.elapsed),
  };
  if (!old) {
    const firstReward = validReward(game.reward)
      ? game.reward
      : { hint: 2, undo: 3, shuffle: 1 };
    addReward(data, firstReward);
    for (const key of TOOL_KEYS) reward[key] += firstReward[key];
  }
  let chapterUnlocked = 0;
  const chapter = Math.ceil(game.level / 10);
  if (
    chapter * 10 <= total &&
    !data.chapters[chapter] &&
    Array.from(
      { length: 10 },
      (_, i) => data.completed[(chapter - 1) * 10 + i + 1],
    ).every(Boolean)
  ) {
    data.chapters[chapter] = true;
    chapterUnlocked = chapter;
    addReward(data, chapterReward);
    for (const key of TOOL_KEYS) reward[key] += chapterReward[key];
  }
  while (data.completed[data.unlocked] && data.unlocked < total)
    data.unlocked++;
  syncTools(data, game);
  return { firstClear: !old, chapter: chapterUnlocked, reward };
}

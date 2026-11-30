import { debugAvailable, debugComplete, debugInventory, attachDebugDrag } from "./debug.mjs";
import { animatePick, configureMotion, cancelEffects, captureTiles, animateBoard, animateRestore, pulse, enterHome, enterPanel, celebrate } from "./effects.mjs";
import { effectiveNow, reconcilePeriods, claimSeason, monthView, claimMonth, rescueView, claimRescue, campaignView, activeClock, needsSwitchConfirmation } from "./lifecycle.mjs";
import { GUIDE_CONFIG } from "./liveops-config.mjs";
import { rankingView, recordRankingWin } from "./rankings.mjs";
import { analyzeEndgame } from "./advisor.mjs";
import { AVATARS, FRAMES, avatarHTML } from "./profile.mjs";
import { createCatalog } from "./catalog.mjs";
import {
  normalizeSave,
  settleWin,
  syncTools,
  spendTool,
} from "./progress.mjs";
import {
  activityView,
  dayKey,
  signIn,
  recordMatch,
  recordClear,
  claimTask,
  claimEvent,
  taskCount,
  SIGN_REWARDS,
} from "./activities.mjs";
import { createSaveStore } from "./storage.mjs";
import { ACHIEVEMENTS, achievementValue, claimAchievement, dailyGame, validDate, recordJourneyMatch, recordJourneyWin, settleDaily, validProfile } from "./journey.mjs";
import { translate } from "./i18n.mjs";
import {
  copy,
  newGame,
  isFree,
  pick,
  undo,
  revive,
  useHint,
  reshuffle,
  finishPlan,
  gameFromLevel,
  replayLevel,
} from "./core.mjs";
import { faceImage, faceName } from "./faces.mjs";
const $ = (selector) => document.querySelector(selector);
const KEY = "calm-tile-match.browser.v1";
const catalog = createCatalog();
const DEBUG = debugAvailable(location.hostname);
if (DEBUG) attachDebugDrag($("#debug-entry"), $("#app"));
let saveNotice = "";
// 某些隐私模式连 localStorage 的访问都会抛错，统一交给存档适配器处理。
const store = createSaveStore({
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
}, KEY);
function readSave() {
  const result = store.load();
  if (result.recovered) saveNotice = "当前存档读取异常，已恢复上一份本机备份。";
  else if (result.discardedGame) saveNotice = "当前对局已损坏，已保留通关记录和设置。";
  else if (result.failed) saveNotice = "存档读取失败，原始数据已尝试备份。";
  return result.data;
}
let save = readSave(),
  state = save.game,
  screen = "home",
  busy = false,
  autoRunning = false,
  hints = [],
  feedbackTimer,
  audio,
  loading = false,
  levelPage = 0,
  pendingImport = null,
  lastReward = "",
  pendingRewardFx = false,
  activeActivityTab = null,
  activeActivityDay = null,
  profileDraft = null,
  calendarMonth = dayKey(gameNow()).slice(0, 7),
  pendingDailyDate = null,
  rankingMode = "week",
  pendingMainLevel = null,
  pendingGuideAction = null,
  pendingWinReceipt = null,
  supplyKind = "hint",
  periodNeedsRender = false;
let lastTick = performance.now();
const modal = $("#modal");
function tr(key, values) {
  return translate(save.settings.language, key, values);
}
function gameNow() { return effectiveNow(save); }
function persist() {
  if (state?.mode === "daily") save.dailyGame = state;
  else save.game = state;
  $("#save-warning").hidden = store.write(save);
}
function time(seconds) {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
}
function image(face) {
  const img = document.createElement("img");
  img.src = faceImage(face, save.settings.face);
  img.alt = "";
  return img;
}
function sound(match = false) {
  if (!save.settings.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    tone.connect(gain);
    gain.connect(audio.destination);
    tone.type = "sine";
    tone.frequency.setValueAtTime(match ? 760 : 440, audio.currentTime);
    tone.frequency.exponentialRampToValueAtTime(
      match ? 1120 : 320,
      audio.currentTime + 0.13,
    );
    gain.gain.setValueAtTime(0.045, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);
    tone.start();
    tone.stop(audio.currentTime + 0.26);
  } catch {}
}
function feedback(text) {
  clearTimeout(feedbackTimer);
  $("#feedback").textContent = text;
  feedbackTimer = setTimeout(() => ($("#feedback").textContent = ""), 4000);
}
function applyTheme() {
  configureMotion(save.settings.motion);
  $("#app").dataset.theme = save.settings.theme;
  $("#debug-entry").hidden = !DEBUG;
}
function updateHomeText() {
  const main = state?.mode === "daily" ? save.game : state;
  const campaign = campaignView(save, totalLevels());
  $("#continue").textContent =
    ["playing", "lost"].includes(main?.status) && !main.lesson
      ? tr("继续 · 第 {level} 关", { level: main.level })
      : campaign.complete ? tr("主线已全部完成") : tr("开始 · 第 {level} 关", { level: campaign.next });
  $("#progress-note").textContent = tr("已完成 {count} / {total} 关", {
    count: Object.keys(save.completed).filter((n) => +n <= totalLevels())
      .length,
    total: totalLevels(),
  });
  $("#inventory-note").textContent = rewardText(save.inventory, false);
  const view = activityView(save, gameNow());
  const availableTasks = view.tasks.filter(
    (task) =>
      !view.daily.claimed.includes(task.id) &&
      taskCount(view.daily, task) >= task.target,
  ).length;
  const availableEvent = view.event.stages.filter(
    (stage) =>
      !view.weekly.claimed.includes(stage.target) &&
      view.weekly.clears.length >= stage.target,
  ).length;
  const monthlyReady = [...new Set(Object.keys(save.journey.daily).map(d => d.slice(0, 7)))].some(month => {
    const view = monthView(save, month, gameNow());
    return view.stages.some(stage => !stage.claimed && view.count >= stage.target);
  });
  for (const [action, available] of [
    ["signin", !view.signed],
    ["activities", availableTasks],
    ["event", availableEvent],
    ["leaderboard", Object.values(save.lifecycle.seasons).some(s => !s.claimed)],
    ["daily", monthlyReady],
    ["achievements", ACHIEVEMENTS.some(a => !save.journey.claimed.includes(a.id) && achievementValue(save, a) >= a.target)],
  ])
    $("#home [data-action=" + action + "]").classList.toggle(
      "reward-ready",
      Boolean(available),
    );
}
function applyLanguage() {
  document.documentElement.lang =
    save.settings.language === "en" ? "en" : "zh-CN";
  document
    .querySelectorAll("[data-i18n]")
    .forEach((element) => (element.textContent = tr(element.dataset.i18n)));
  document
    .querySelectorAll("[data-i18n-aria]")
    .forEach((element) =>
      element.setAttribute("aria-label", tr(element.dataset.i18nAria)),
    );
  clearTimeout(feedbackTimer);
  $("#feedback").textContent = "";
  updateHomeText();
  if (screen === "game") render();
}
function home() {
  if (busy) return;
  tickClock();
  modal.close();
  cancelEffects("board");
  cancelEffects("screen");
  screen = "home";
  $("#home").hidden = false;
  $("#game").hidden = true;
  persist();
  updateHomeText();
  void enterHome($("#home"), save.settings.motion);
}
function totalLevels() {
  return catalog.manifest?.total ?? 100;
}
function rewardText(reward, plus = true) {
  return ["hint", "undo", "shuffle"]
    .map((key, index) =>
      !plus || reward[key] > 0
        ? `${tr(["提示", "撤销", "洗牌"][index])} ${plus ? "+" : ""}${reward[key]}`
        : "",
    )
    .filter(Boolean)
    .join(" · ");
}
function newRun(game) {
  if (!game.lesson && game.initialTiles) {
    game.runId = crypto.randomUUID();
    game.events = [];
  }
  return game;
}
function logEvent(type, id) {
  if (!state.lesson && state.runId && state.events.length < 3000)
    state.events.push({
      type,
      ...(id === undefined ? {} : { id }),
      at: state.elapsed,
    });
}
async function start(level = null, daily = false, confirmed = false) {
  if (loading) return;
  const main = state?.mode === "daily" ? save.game : state;
  if (!daily && level === null && (!main || main.status === "won") && save.lessonDone && campaignView(save, totalLevels()).complete) return showCampaign();
  if (level !== null && (!Number.isInteger(level) || level < 1 || level > Math.min(save.unlocked, totalLevels()))) return;
  if (!daily && !confirmed && needsSwitchConfirmation(main, level)) {
    pendingMainLevel = level;
    show(tr("替换当前主线牌局？"), `<p>${tr("选关会开始一局新的游戏，当前主线的未完成牌局将被替换。挑战牌局和已获得奖励会保留。")}</p><button class="primary" data-action="confirm-main">${tr("确认换关")}</button><button class="secondary" data-action="close">${tr("继续当前对局")}</button>`);
    return;
  }
  tickClock();
  const previous = state;
  let started = false;
  loading = true;
  modal.close();
  try {
    if (!daily && state?.mode === "daily") { persist(); state = save.game; }
    if (level !== null) {
      if (
        !Number.isInteger(level) ||
        level < 1 ||
        level > Math.min(save.unlocked, totalLevels())
      )
        return;
      state = newRun(gameFromLevel(await catalog.get(level)));
    } else if (!daily && (!state || state.status === "won")) {
      state = !save.lessonDone
        ? newGame(1, 1, true)
        : newRun(
            gameFromLevel(
              await catalog.get(campaignView(save, totalLevels()).next),
            ),
          );
    }
    syncTools(save, state);
    screen = "game";
    $("#home").hidden = true;
    $("#game").hidden = false;
    lastTick = performance.now();
    hints = [];
    clearTimeout(feedbackTimer);
    $("#feedback").textContent = "";
    persist();
    render();
    // 每次进入牌局都完整发牌，包括继续、重开、下一关与每日挑战。
    await animateBoard($("#board"), "opening", save.settings.motion, $("#level-label").textContent);
    started = true;
    if (state.status === "lost") showLost();
  } catch {
    state = previous;
    if (screen === "game") render();
    show(
      tr("关卡加载失败"),
      `<p>${tr("请检查连接后重试，已保存的进度不会丢失。")}</p><button class="primary" data-action="play">${tr("重试")}</button>`,
    );
  } finally {
    loading = false;
    if (started) render();
    if (started && state.status === "playing") {
      if (!state.lesson && state.level >= 6) openGuide('shuffle', () => void finishRemainder());
      else void finishRemainder();
    }
  }
}
function render() {
  if (!state) return;
  $("#level-label").textContent = state.lesson
    ? tr("配对教学 · {step} / 3", { step: (state.lessonStage ?? 0) + 1 })
    : state.mode === "daily" ? tr("每日挑战 · {date}", { date: state.dailyDate }) : tr("第 {level} 关", { level: state.level });
  $("#score").textContent = state.score.toLocaleString(
    save.settings.language === "en" ? "en-US" : "zh-CN",
  );
  $("#clock").textContent = time(state.elapsed);
  $("#remaining").textContent = tr("剩余 {count} 张", {
    count: state.tiles.filter((t) => t.place !== "matched").length,
  });
  $("#lesson-text").hidden = !state.lesson;
  const lessonMessages = [
    "先配对两端的圆纹牌，解锁中间的红中。",
    "上下相邻不影响配对。试试先消除中间的两张红中。",
    "先配对上层的绿发，解锁被覆盖的底牌。",
  ];
  $("#lesson-text").textContent = state.tray.length
    ? tr("再选一张相同的牌，完成配对。")
    : tr(lessonMessages[state.lessonStage ?? 0]);
  const tray = $("#tray");
  tray.replaceChildren();
  tray.classList.toggle("danger", state.tray.length >= 3);
  for (let i = 0; i < 4; i++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    const id = state.tray[i];
    if (id !== undefined) {
      slot.dataset.id = String(id);
      slot.append(image(state.tiles[id].face));
      slot.setAttribute(
        "aria-label",
        faceName(state.tiles[id].face, save.settings.language),
      );
      slot.classList.toggle("hint", hints.includes(id));
    }
    tray.append(slot);
  }
  for (const tool of ["hint", "undo", "shuffle"])
    $("#" + tool + "-count").textContent =
      tool === "shuffle" && state.level < 6
        ? tr("第6关解锁")
        : state.level === 1 && tool !== "shuffle"
          ? tr("免费")
          : state.tools[tool];
  drawBoard();
}
function drawBoard() {
  if (!state || screen !== "game") return;
  const board = $("#board");
  board.replaceChildren();
  const width = board.clientWidth,
    height = board.clientHeight;
  // 采用全关卡范围固定缩放，消除后棋盘不会跳动，半格坐标与规则层一致。
  const maxX = Math.max(...state.tiles.map((t) => t.x)) + 2,
    maxY = Math.max(...state.tiles.map((t) => t.y)) + 2,
    maxZ = Math.max(...state.tiles.map((t) => t.z));
  const unit = Math.max(
    1,
    Math.min(
      (width - 20) / (maxX + maxZ * 0.15),
      (height - 30) / (maxY * 1.28 + maxZ * 0.15),
      42,
    ),
  );
  const tileW = unit * 2 - 2,
    tileH = unit * 2 * 1.28 - 2;
  const left = (width - maxX * unit) / 2,
    top = (height - maxY * unit * 1.28) / 2;
  for (const t of state.tiles
    .filter((t) => t.place === "board")
    .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)) {
    const button = document.createElement("button");
    button.className = "tile";
    button.dataset.id = t.id;
    const free = isFree(state.tiles, t);
    button.classList.toggle("blocked", !free);
    button.classList.toggle("hint", hints.includes(t.id));
    button.setAttribute(
      "aria-label",
      `${faceName(t.face, save.settings.language)}, ${free ? tr("可选") : tr("被遮挡")}`,
    );
    button.setAttribute("aria-disabled", String(!free));
    Object.assign(button.style, {
      width: tileW + "px",
      height: tileH + "px",
      left: left + t.x * unit - t.z * unit * 0.12 + "px",
      top: top + t.y * unit * 1.28 - t.z * unit * 0.16 + "px",
      zIndex: 1 + t.z * 100 + t.y,
    });
    button.append(image(t.face));
    button.onclick = () => select(t.id, button);
    board.append(button);
  }
}
async function select(id, button, automatic = false) {
  if (
    busy ||
    loading ||
    (autoRunning && !automatic) ||
    modal.open ||
    state.status !== "playing"
  )
    return;
  if (!isFree(state.tiles, state.tiles[id])) {
    void pulse(button, "warning", save.settings.motion);
    feedback(tr("先移开上面的牌，或解开左侧 / 右侧。"));
    return;
  }
  tickClock();
  busy = true;
  hints = [];
  const face = state.tiles[id].face,
    source = button.getBoundingClientRect();
  const target =
    $("#tray").children[Math.min(state.tray.length, 3)].getBoundingClientRect();
  const mateIndex = state.tray.findIndex(tileId => state.tiles[tileId].face === face);
  const mate = mateIndex >= 0 ? $("#tray").children[mateIndex] : null;
  const mateRect = mate?.getBoundingClientRect();
  const result = pick(
    state,
    id,
    activeClock(state),
  );
  logEvent("pick", id);
  if (state.status === "won") state.finishedAt = gameNow();
  if (result.matched && !state.lesson) { recordMatch(save, state.combo, gameNow()); recordJourneyMatch(save, state); }
  syncTools(save, state);
  if (state.status === "won" && !state.lesson) pendingWinReceipt = settleCurrent();
  persist();
  sound(result.matched);
  if (save.settings.vibration) navigator.vibrate?.(result.matched ? 35 : 12);
  try {
    await animatePick({button, source, target, mate, mateRect, createFace: () => image(face), enabled: save.settings.motion});
  } finally {
    busy = false;
    render();
  }
  if (result.matched)
    feedback(
      state.combo > 1
        ? tr("{combo} 连击 · +{score}", {
            combo: state.combo,
            score: 100 + Math.min(10, state.combo - 1) * 20,
          })
        : tr("配对成功 · +100"),
    );
  else if (state.tray.length === 3)
    feedback(tr("托盘只剩一个空位，留意相同的牌。"));
  if (result.matched) {
    void pulse($("#score"), "score", save.settings.motion);
    void pulse($("#feedback"), "score", save.settings.motion);
  } else if (state.tray.length >= 3) void pulse($("#tray"), "warning", save.settings.motion);
  if (state.status === "lost") showLost();
  if (state.status === "won") complete();
  else if (!automatic) void finishRemainder();
}
async function finishRemainder() {
  if (
    autoRunning ||
    busy ||
    loading ||
    modal.open ||
    document.hidden ||
    screen !== "game" ||
    !save.settings.autoFinish
  )
    return;
  const plan = finishPlan(state);
  if (!plan.length) return;
  autoRunning = true;
  try {
    feedback(tr("剩余牌已全部解锁，正在自动收尾。"));
    for (const id of plan) {
      if (document.hidden || screen !== "game" || modal.open) break;
      const button = document.querySelector('.tile[data-id="' + id + '"]');
      if (!button) break;
      await select(id, button, true);
    }
  } finally {
    autoRunning = false;
  }
}
function show(title, html) {
  if (busy) return;
  tickClock();
  const fresh = !modal.open;
  $("#modal-title").textContent = title;
  $("#modal-content").innerHTML = html;
  $("#modal-content").scrollTop = 0;
  $("#close-modal").hidden = false;
  if (!modal.open) modal.showModal();
  void enterPanel(modal, fresh, save.settings.motion);
  if (pendingRewardFx) { pendingRewardFx = false; void celebrate(modal, "reward", save.settings.motion); }
}
function showLost() {
  show(
    tr("托盘满了"),
    `<p>${tr("四个位置已被占满。可以撤销上一步，或将托盘里的牌放回棋盘后继续。")}</p><button class="primary" data-action="revive">${tr("放回棋盘 · 免费复活")}</button><button class="secondary" data-action="undo">${tr("撤销上一步")}</button><button class="secondary" data-action="supplies">${tr("道具补给与奖励")}</button><button class="secondary" data-action="restart">${tr("重新开始")}</button>`,
  );
}
function complete() {
  if (state.lesson && (state.lessonStage ?? 0) < 2) {
    show(
      tr("做得好！"),
      `<p>${tr("继续学习下一种解锁方式。")}</p><button class="primary" data-action="next-lesson">${tr("继续教学")}</button>`,
    );
    $("#close-modal").hidden = true;
    void celebrate(modal, "reward", save.settings.motion);
    return;
  }
  if (state.lesson) {
    save.lessonDone = true;
    persist();
    show(
      tr("学会了！"),
      `<p>${tr("上层牌会覆盖下面的牌。左右两侧同时被挡住的牌，也要先解锁。把可选的相同牌放进托盘，就能消除。")}</p><button class="primary" data-action="first-level">${tr("开始第 1 关")}</button>`,
    );
    $("#close-modal").hidden = true;
    void celebrate(modal, "reward", save.settings.motion);
    return;
  }
  const receipt = pendingWinReceipt || settleCurrent();
  pendingWinReceipt = null;
  const reward =
    receipt?.firstClear || receipt?.chapter
      ? `<div class="reward-panel"><b>${tr("首次通关奖励")}${receipt.chapter ? " · " + tr("章节完成") : ""}</b><p>${rewardText(receipt.reward)}</p></div>`
      : `<p>${tr("重玩已完成关卡不会重复获得首次奖励。")}</p>`;
  const ranked = receipt?.rank ? `<div class="rank-result"><b>${tr("周榜第 {rank} 名", { rank: receipt.rank })}</b><span>${receipt.climbed ? tr("上升 {count} 名", { count: receipt.climbed }) : tr("继续挑战，刷新最佳成绩")}</span><button class="secondary" data-action="leaderboard">${tr("查看排行榜")}</button></div>` : "";
  show(
    tr("完成这一局"),
    `<p class="victory">✧</p>${state.debugCompleted ? `<p class="debug-note">${tr("本局由 Debug 快速完成")}</p>` : ""}<p style="text-align:center">${tr("每一对，都让棋盘轻一点。")}</p><div class="results"><div><small>${tr("用时")}</small><strong>${time(state.elapsed)}</strong></div><div><small>${tr("分数")}</small><strong>${state.score}</strong></div><div><small>${tr("最高连击")}</small><strong>${state.bestCombo}</strong></div></div>${reward}${ranked}<button class="primary" data-action="${state.mode === "daily" ? "daily" : state.level === totalLevels() ? "campaign" : "next"}">${state.mode === "daily" ? tr("返回挑战日历") : state.level === totalLevels() ? tr("主线已全部完成") : tr("第 {level} 关", { level: state.level + 1 })}</button><button class="secondary" data-action="home">${tr("返回首页")}</button>`,
  );
  $("#close-modal").hidden = true;
  void celebrate(modal, "win", save.settings.motion);
}
function showDebug() {
  if (!DEBUG) return;
  const available = screen === "game" && state && ["playing", "lost"].includes(state.status);
  const tools = [["hint", "提示"], ["undo", "撤销"], ["shuffle", "洗牌"]].map(([kind, label]) => `<div class="debug-tool-row"><label for="debug-${kind}">${tr(label)} · <span id="debug-${kind}-balance">${save.inventory[kind]}</span></label><input id="debug-${kind}" type="number" inputmode="numeric" min="0" max="100000" step="1" value="1" aria-label="${tr("{tool}调整数量", {tool:tr(label)})}"><div class="debug-tool-actions"><button data-action="debug-inventory" data-kind="${kind}" data-mode="subtract">${tr("减少")}</button><button data-action="debug-inventory" data-kind="${kind}" data-mode="add">${tr("增加")}</button><button data-action="debug-inventory" data-kind="${kind}" data-mode="set">${tr("设为该值")}</button></div></div>`).join("");
  show(tr("Debug 工具"), `<p class="subtle">${tr("拖动 DEBUG 按钮可调整位置。输入整数后可增加、减少或直接设置库存（0–100000）。")}</p>${tools}<p id="debug-result" role="status" aria-live="polite"></p><p>${tr("直接跳过剩余配对，进入正常通关结算。会保存本地进度并发放应得奖励，不消耗道具；不模拟逐张操作或额外连击。")}</p><button class="primary" data-action="debug-complete" ${available ? '' : 'disabled'}>${tr("一键完成当前局")}</button>${available ? '' : `<p class="subtle">${tr("请先进入一局尚未完成的游戏。")}</p>`}`);
}
function adjustDebugInventory(button) {
  if (!DEBUG) return;
  const kind = button.dataset.kind;
  const input = $("#debug-" + kind);
  if (!input) return;
  const result = debugInventory(save, kind, button.dataset.mode, input.value, state);
  if (!result.ok) {
    $("#debug-result").textContent = tr("请输入 0–100000 之间的整数。");
    input.focus();
    return;
  }
  persist();
  updateHomeText();
  if (screen === "game") render();
  $("#debug-" + kind + "-balance").textContent = result.value;
  $("#debug-result").textContent = tr("库存已更新：{before} → {after}", {before:result.previous, after:result.value});
}
function finishDebugGame() {
  if (!DEBUG || screen !== "game" || busy || loading || autoRunning) return;
  tickClock();
  if (!debugComplete(state)) return;
  hints = [];
  state.finishedAt = gameNow();
  if (!state.lesson) pendingWinReceipt = settleCurrent();
  syncTools(save, state);
  persist();
  render();
  complete();
}
function settings() {
  show(
    tr("设置"),
    `<label class="setting"><span>${tr("语言")}</span><select data-setting="language"><option value="zh" ${save.settings.language === "zh" ? "selected" : ""}>中文</option><option value="en" ${save.settings.language === "en" ? "selected" : ""}>English</option></select></label><label class="setting">${tr("音效")}<input type="checkbox" data-setting="sound" ${save.settings.sound ? "checked" : ""}></label><label class="setting">${tr("震动")}<input type="checkbox" data-setting="vibration" ${save.settings.vibration ? "checked" : ""}></label><label class="setting">${tr("游戏动效")}<input type="checkbox" data-setting="motion" ${save.settings.motion ? "checked" : ""}></label><label class="setting">${tr("残局自动收尾")}<input type="checkbox" data-setting="autoFinish" ${save.settings.autoFinish ? "checked" : ""}></label><button class="secondary" data-action="themes">${tr("牌面与背景")}</button><button class="secondary" data-action="help">${tr("玩法说明")}</button>${screen === "game" ? `<button class="secondary" data-action="restart">${tr("重新开始本关")}</button>` : ""}<button class="secondary" data-action="profile">${tr("游戏记录")}</button><button class="secondary" data-action="supplies">${tr("道具补给与奖励")}</button><button class="secondary" data-action="guide-list">${tr("功能说明")}</button>${DEBUG ? `<button class="secondary" data-action="debug">${tr("Debug 工具")}</button>` : ""}`,
  );
}
function themes() {
  show(
    tr("牌面与背景"),
    `<p>${tr("背景")}</p><div class="theme-grid">${[
      ["jade", tr("青竹")],
      ["plum", tr("紫藤")],
      ["blue", tr("湖蓝")],
    ]
      .map(
        ([id, name]) =>
          `<button class="swatch ${save.settings.theme === id ? "active" : ""}" data-action="theme" data-value="${id}" ${save.journey.themes.includes(id) ? "" : "disabled"}>${name}${save.journey.themes.includes(id) ? "" : " · " + tr("成就解锁")}</button>`,
      )
      .join(
        "",
      )}</div><button class="secondary" data-action="achievements">${tr("查看装扮解锁条件")}</button><label class="setting">${tr("传统汉字牌面")}<input type="checkbox" data-setting="face" ${save.settings.face === "classic" ? "checked" : ""}></label><button class="primary" data-action="close">${tr("完成")}</button>`,
  );
}
function help() {
  show(
    tr("怎么玩"),
    `<p><b>${tr("选择相同的两张牌。")}</b><br>${tr("可选牌进入顶部四格托盘，同种牌凑成一对就会消除。")}</p><p><b>${tr("先解锁，再配对。")}</b><br>${tr("牌面上方没有覆盖，且左侧或右侧至少一边空出时可以选。上下相邻不会阻挡。")}</p><p><b>${tr("给托盘留出空位。")}</b><br>${tr("四格装满会结束本次尝试。提示会指出可配的一对，撤销可以退回上一步。")}</p><p>${tr("第 1 关提示与撤销免费。道具跨关保留，首次通关、签到、任务和活动均可补充。第 6 关解锁洗牌。")}</p><button class="primary" data-action="close">${tr("知道了")}</button>`,
  );
}
async function tool(kind) {
  if (!state || busy) return;
  if (
    save.inventory[kind] === 0 &&
    !(state.level === 1 && kind !== "shuffle") &&
    !(state.level < 6 && kind === "shuffle")
  ) {
    supplyKind = kind;
    lastReward = "";
    showSupplies();
    return;
  }
  const before = kind === "undo" ? captureTiles($("#game")) : null;
  let changed = false;
  if (kind === "hint") {
    const advice = analyzeEndgame(state);
    if (advice.status === "unsolvable") {
      show(tr("这条路线走不通"), `<p>${tr("已确认当前残局无法直接清空。可以撤销、洗牌或重开；这次检查不扣提示。")}</p><button class="primary" data-action="undo">${tr("撤销上一步")}</button><button class="secondary" data-action="shuffle">${tr("洗牌")}</button><button class="secondary" data-action="restart">${tr("重新开始")}</button>`);
      return;
    }
    hints = spendTool(save, state, game => {
      if (advice.status !== "solved") return useHint(game);
      const first = advice.plan[0], next = advice.plan[1];
      if (first === undefined || (game.level > 1 && game.tools.hint <= 0)) return [];
      if (game.level > 1) game.tools.hint--;
      return next !== undefined && game.tiles[first].face === game.tiles[next].face && isFree(game.tiles, game.tiles[next]) ? [first, next] : [first];
    });
    if (hints.length) logEvent("hint");
    feedback(
      hints.length
        ? tr(hints.length === 1 ? "先取这张牌，可沿这条路线继续解锁。" : "已标出一对可匹配的牌。")
        : state.tools.hint <= 0
          ? tr("提示库存已用完，可通过签到、任务或通关补充。")
          : tr("当前没有可直接匹配的牌，可先解锁、撤销或洗牌。"),
    );
  }
  if (kind === "undo") {
    if (spendTool(save, state, undo)) {
      logEvent("undo");
      busy = changed = true;
      modal.close();
      hints = [];
    } else feedback(tr("当前没有可撤销的操作，或次数已用完。"));
  }
  if (kind === "shuffle") {
    if (spendTool(save, state, reshuffle)) {
      logEvent("shuffle");
      busy = changed = true;
      modal.close();
      hints = [];
      feedback(tr("剩余牌已重新排列。"));
    } else
      feedback(
        state.level < 6
          ? tr("洗牌将在第 6 关解锁。")
          : tr("洗牌库存已用完，可通过签到、任务或通关补充。"),
      );
  }
  persist();
  // 道具先扣除并保存；动画只展示结果，中断时仍恢复输入。
  try {
    if (changed && kind === "shuffle") await animateBoard($("#board"), "shuffle-out", save.settings.motion);
    render();
    if (changed && kind === "shuffle") await animateBoard($("#board"), "deal", save.settings.motion);
    if (changed && kind === "undo") await animateRestore($("#game"), before, save.settings.motion);
  } finally {
    if (changed) { busy = false; render(); }
  }
  if (changed) void finishRemainder();
}
function settleCurrent() {
  // 结算动画或持久化恰好跨周时，名次提示也归属于通关时刻所在周。
  const rankedAt = state.finishedAt ?? gameNow();
  const before = rankingView(save, "week", rankedAt).me.rank;
  const receipt = state.mode === "daily" ? settleDaily(save, state) : settleWin(save, state, totalLevels(), catalog.manifest.chapterReward);
  if (!state.rewardsRecorded) {
    if (state.mode !== "daily") recordClear(save, state.level, state.finishedAt ?? gameNow());
    state.rewardsRecorded = true;
  }
  recordJourneyWin(save, state);
  recordRankingWin(save, state);
  reconcilePeriods(save, gameNow());
  if (receipt && state.mode !== "daily") {
    const board = rankingView(save, "week", rankedAt);
    receipt.rank = board.ranked ? board.me.rank : null;
    receipt.climbed = Math.max(0, before - board.me.rank);
  }
  syncTools(save, state);
  persist();
  return receipt;
}
function showLevels() {
  const first = levelPage * 10 + 1,
    last = Math.min(first + 9, totalLevels());
  // 千关目录直接定位章节；只切换目录，不解锁关卡或替换当前牌局。
  const chapterPicker = `<label>${tr("章节目录")} <select data-chapter-picker aria-label="${tr("章节目录")}">${Array.from({length:Math.ceil(totalLevels()/10)},(_,i)=>`<option value="${i}" ${i===levelPage?'selected':''}>${tr("第 {chapter} 章",{chapter:i+1})} · ${i*10+1}–${Math.min((i+1)*10,totalLevels())}${save.chapters[i+1]?' ✓':''}</option>`).join('')}</select></label><button data-action="levels">${tr("定位当前进度")}</button>`;
  show(
    tr("选择关卡"),
    `<div class="chapter-nav"><button data-action="chapter-prev" ${levelPage === 0 ? "disabled" : ""}>${tr("上一章")}</button><b>${tr("第 {chapter} 章", { chapter: levelPage + 1 })}</b><button data-action="chapter-next" ${last === totalLevels() ? "disabled" : ""}>${tr("下一章")}</button></div><p>${tr("通关后解锁下一关。选择关卡会开始一局新的游戏。")}</p><div class="level-grid">${Array.from(
      { length: last - first + 1 },
      (_, i) => {
        const n = first + i;
        return `<button data-action="level" data-value="${n}" ${n > save.unlocked ? "disabled" : ""} class="${n === save.unlocked ? "current" : ""}">${save.completed[n] ? "✓ " : ""}${n}</button>`;
      },
    ).join(
      "",
    )}</div>${chapterPicker}<div class="reward-panel"><b>${tr("章节奖励")}</b><p>${rewardText(catalog.manifest.chapterReward)}</p><small>${save.chapters[levelPage + 1] ? tr("已领取") : tr("完成本章全部关卡后自动领取。")}</small></div>`,
  );
}
function showGranted(reward) {
  if (reward) {
    lastReward = rewardText(reward);
    pendingRewardFx = true;
    syncTools(save, state);
    persist();
    updateHomeText();
    if (screen === "game") render();
  }
}
function showActivities(tab) {
  activeActivityTab = tab;
  const view = activityView(save, gameNow());
  activeActivityDay = view.day;
  const tabs = `<div class="activity-tabs">${[
    ["signin", "每日签到"],
    ["activities", "每日任务"],
    ["event", view.event.name],
  ]
    .map(
      ([action, title]) =>
        `<button data-action="${action}" class="${{ signin: "signin", activities: "tasks", event: "event" }[action] === tab ? "active" : ""}">${escapeText(tr(title))}</button>`,
    )
    .join("")}</div>`;
  let content = "";
  if (tab === "signin")
    content = `<p>${tr("连续签到 7 天领取一轮奖励，中断后从第 1 天重新开始。")}</p><div class="sign-grid">${SIGN_REWARDS.map((reward, index) => `<div class="${index === view.signIndex ? "current" : ""}"><b>${tr("第 {day} 天", { day: index + 1 })}</b><small>${rewardText(reward)}</small></div>`).join("")}</div><button class="primary" data-action="claim-sign" ${view.signed ? "disabled" : ""}>${tr(view.signed ? "今日已签到" : "领取今日奖励")}</button>`;
  if (tab === "tasks")
    content = `<p>${tr("每天北京时间 00:00 更新；跨期未领的达标奖励自动补发。")}</p>${view.tasks.map(
      (task) => {
        const count =
            taskCount(view.daily, task),
          claimed = view.daily.claimed.includes(task.id);
        return `<div class="task-card"><b>${escapeText(tr(task.name))}</b><span>${Math.min(count, task.target)} / ${task.target}</span><progress max="${task.target}" value="${count}"></progress><small>${rewardText(task.reward)}</small><button class="secondary" data-action="claim-task" data-value="${task.id}" ${claimed || count < task.target ? "disabled" : ""}>${tr(claimed ? "已领取" : count >= task.target ? "领取奖励" : "进行中")}</button></div>`;
      },
    ).join("")}`;
  if (tab === "event")
    content = `<p>${tr("每周一开启新旅程。本周完成不同关卡，收集竹叶并领取奖励。")}</p><p class="event-count">❧ ${view.weekly.clears.length} ${tr("片竹叶")}</p><small>${tr("本期开始：{date}", { date: view.week })}<br>${tr("本期结束：{date} 00:00（北京时间）", {date: new Date(Date.parse(view.week) + 7 * 86400000).toISOString().slice(0,10)})}</small>${view.event.stages.map(
      (stage) => {
        const claimed = view.weekly.claimed.includes(stage.target);
        return `<div class="task-card"><b>${tr("收集 {count} 片竹叶", { count: stage.target })}</b><small>${rewardText(stage.reward)}</small><button class="secondary" data-action="claim-event" data-value="${stage.target}" ${claimed || view.weekly.clears.length < stage.target ? "disabled" : ""}>${tr(claimed ? "已领取" : view.weekly.clears.length >= stage.target ? "领取奖励" : "进行中")}</button></div>`;
      },
    ).join("")}`;
  show(
    tr("奖励中心"),
    tabs +
      `<button class="secondary compact" data-action="reward-history">${tr("查看补发与领奖记录")}</button>` +
      (lastReward
        ? `<p class="claim-receipt" role="status">✓ ${lastReward}</p>`
        : "") +
      content,
  );
  persist();
}
function escapeText(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
$("#save-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 10000000) throw Error("Large save");
    const result = normalizeSave(JSON.parse(await file.text()));
    if (result.discardedGame) throw Error("Invalid game");
    pendingImport = result.data;
    show(
      tr("替换当前进度？"),
      `<p>${tr("将导入 {count} 个已完成关卡。建议先导出当前存档备份。", { count: Object.keys(pendingImport.completed).length })}</p><button class="primary" data-action="confirm-import">${tr("确认导入")}</button><button class="secondary" data-action="close">${tr("取消")}</button>`,
    );
  } catch {
    pendingImport = null;
    show(
      tr("无法导入"),
      `<p>${tr("存档格式不正确、版本不支持或文件过大。当前进度未改变。")}</p>`,
    );
  }
});
function renderPlayerProfile() {
  if (!profileDraft) return;
  show(
    tr("个人资料"),
    `<div class="profile-hero">${avatarHTML(profileDraft.avatar, profileDraft.frame)}</div><label class="setting">${tr("昵称")}<input id="profile-name" maxlength="16" value="${escapeText(profileDraft.name)}"></label><p>${tr("头像")}</p><div class="avatar-grid">${Object.entries(
      AVATARS,
    )
      .map(
        ([id, label]) =>
          `<button data-action="choose-avatar" data-value="${id}" class="${profileDraft.avatar === id ? "selected" : ""}" aria-label="${tr(label)}">${avatarHTML(id, profileDraft.frame)}</button>`,
      )
      .join(
        "",
      )}</div><p>${tr("头像框")}</p><div class="frame-grid">${Object.entries(
      FRAMES,
    )
      .map(
        ([id, label]) =>
          `<button data-action="choose-frame" data-value="${id}" class="${profileDraft.frame === id ? "selected" : ""}" ${save.journey.frames.includes(id) ? "" : "disabled"}>${tr(label)}${save.journey.frames.includes(id) ? "" : " · " + tr("成就解锁")}</button>`,
      )
      .join(
        "",
      )}</div><button class="primary" data-action="save-profile">${tr("保存资料")}</button><p id="profile-note" class="subtle">${tr("资料随本机存档保存，无需登录。")}</p>`,
  );
}
function showPlayerProfile() {
  profileDraft = copy(save.localProfile);
  renderPlayerProfile();
}
function showAchievements() {
  show(tr("成就与收藏"), `${monthlyBadges()}<p>${tr("慢慢积累，解锁属于你的牌桌。奖励领取后永久保留。")}</p>${ACHIEVEMENTS.map(item => {
    const value = achievementValue(save, item), claimed = save.journey.claimed.includes(item.id);
    const prize = item.reward ? rewardText(item.reward) : item.theme ? tr(item.theme === "plum" ? "紫藤背景" : "湖蓝背景") : tr(item.frame === "jade" ? "青玉头像框" : "暖金头像框");
    return `<div class="task-card"><b>${tr(item.name)}</b><small>${tr("成就目标 · {metric} {count}", { metric: tr({ main: "完成关卡", daily: "挑战天数", pairs: "累计配对", bestCombo: "最高连击", wins: "累计胜局" }[item.metric]), count: item.target })}</small><progress max="${item.target}" value="${Math.min(value, item.target)}"></progress><small>${Math.min(value, item.target)} / ${item.target} · ${prize}</small><button class="secondary" data-action="claim-achievement" data-value="${item.id}" ${claimed || value < item.target ? "disabled" : ""}>${tr(claimed ? "已领取" : value >= item.target ? "领取奖励" : "进行中")}</button></div>`;
  }).join("")}`);
}
function showLeaderboard() {
  const board = rankingView(save, rankingMode, gameNow());
  const number = value => value.toLocaleString(save.settings.language === "en" ? "en-US" : "zh-CN");
  const name = row => escapeText(row.simulated ? row[save.settings.language === "en" ? "en" : "zh"] : row.name);
  const summary = board.ranked ? tr("我的排名 · 第 {rank} 名", { rank: board.me.rank }) : tr("完成一关即可上榜");
  const rows = board.entries.map(row => `<div class="league-row ${row.simulated ? "" : "self"}"><b class="league-place">${row.rank <= 3 ? ["🥇", "🥈", "🥉"][row.rank - 1] : row.rank}</b>${avatarHTML(row.avatar, row.frame)}<span class="league-name">${name(row)}${row.simulated ? "" : `<small>${tr("我")}</small>`}</span><strong>${number(row.score)}</strong></div>`).join("");
  show(tr("排行榜"), `<div class="league-tabs">${[["week", "本周榜"], ["all", "总榜"]].map(([mode, title]) => `<button data-action="rank-tab" data-value="${mode}" class="${rankingMode === mode ? "active" : ""}" aria-pressed="${rankingMode === mode}">${escapeText(tr(title))}</button>`).join("")}</div><p class="league-disclosure">${tr("模拟排行 · 对手为本地虚拟角色，无需联网")}</p><div class="league-summary">${avatarHTML(board.me.avatar, board.me.frame)}<div><b>${summary}</b><small>${tr("积分")} ${number(board.me.score)} · ${board.gap ? tr("再得 {score} 分超越上一名", { score: number(board.gap) }) : tr("你已登顶，继续保持！")}</small></div></div><p class="subtle">${tr(rankingMode === "week" ? "本周每关最高分累计；周一重置，模拟对手每天增加积分。" : "所有主线关卡最高分累计，重复通关只计提升部分。")}${rankingMode === "week" ? `<br>${tr("下次更新：{date} 00:00（北京时间）", { date: board.resets })}` : ""}</p><button class="secondary" data-action="rank-history">${tr("往期结算与领奖")}${Object.values(save.lifecycle.seasons).some(s => !s.claimed) ? " ●" : ""}</button><div class="league-list">${rows}</div><button class="secondary" data-action="records">${tr("查看个人最佳")}</button>`);
}
function showRecords() {
  const records = Object.entries(save.completed).sort((a, b) => b[1].score - a[1].score || +a[0] - +b[0]);
  show(tr("个人最佳"), `<div class="results"><div><small>${tr("累计胜局")}</small><strong>${save.journey.wins}</strong></div><div><small>${tr("累计配对")}</small><strong>${save.journey.pairs}</strong></div><div><small>${tr("最高连击")}</small><strong>${save.journey.bestCombo}</strong></div></div><p>${tr("仅展示本机成绩；配对与胜局从此版本开始累计，旧版保留已通关数。")}</p>${records.length ? records.slice(0, 30).map(([level, r]) => `<div class="task-card"><b>${tr("第 {level} 关", { level })}</b><span>${tr("最高分")} ${r.score} · ${tr("最快用时")} ${time(r.elapsed)}</span></div>`).join("") : `<p>${tr("完成第一关，留下你的第一份记录。")}</p>`}<button class="secondary" data-action="daily">${tr("挑战日历")}</button>`);
}
function showDaily() {
  const today = dayKey(gameNow()), month = calendarMonth;
  const [year, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate(), offset = (new Date(month + '-01T00:00:00Z').getUTCDay() + 6) % 7;
  const days = Array.from({length: count}, (_, i) => month + '-' + String(i + 1).padStart(2, '0'));
  show(tr("每日挑战"), `${lastReward ? `<p class="claim-receipt" role="status">✓ ${lastReward}</p>` : ""}<div class="chapter-nav"><button data-action="month-prev" ${month <= '2020-01' ? "disabled" : ""}>${tr("上个月")}</button><b>${month}</b><button data-action="month-next" ${month >= today.slice(0, 7) ? "disabled" : ""}>${tr("下个月")}</button></div><p>${tr("每天一局固定牌阵，可补玩本月和过去的挑战。每个日期首次完成奖励一次，与主线分别保存。")}</p><div class="calendar-grid">${['一','二','三','四','五','六','日'].map((s,i) => `<small>${save.settings.language === 'en' ? ['M','T','W','T','F','S','S'][i] : s}</small>`).join('')}${'<span></span>'.repeat(offset)}${days.map(date => `<button data-action="daily-date" data-value="${date}" class="${date === today ? "current" : ""}" ${date > today ? "disabled" : ""} aria-label="${date}${save.journey.daily[date] ? ' ✓' : ''}">${+date.slice(-2)}${save.journey.daily[date] ? '<small>✓</small>' : ''}</button>`).join('')}</div><p>${tr("本月完成 {count} 天", { count: days.filter(d => save.journey.daily[d]).length })}</p><button class="primary" data-action="daily-date" data-value="${save.dailyGame && save.dailyGame.status !== 'won' ? save.dailyGame.dailyDate : today}">${tr(save.dailyGame && save.dailyGame.status !== 'won' ? "继续未完挑战" : "开始今日挑战")}</button><p class="subtle">${tr("挑战配对计入每日配对与连击任务；通关任务和竹叶仅统计主线。日期以设备北京时间为准。")}</p>${monthlyPanel(month)}`);
}
async function startDaily(date, confirmed = false) {
  if (!validDate(date) || date > dayKey(gameNow())) return;
  persist();
  if (!confirmed && save.dailyGame && save.dailyGame.status !== 'won' && save.dailyGame.dailyDate !== date) {
    pendingDailyDate = date;
    show(tr("更换挑战？"), `<p>${tr("会替换尚未完成的每日挑战，主线牌局不受影响。")}</p><button class="primary" data-action="confirm-daily">${tr("开始新挑战")}</button><button class="secondary" data-action="close">${tr("取消")}</button>`);
    return;
  }
  state = save.dailyGame?.dailyDate === date && save.dailyGame.status !== 'won' ? save.dailyGame : dailyGame(date, gameNow());
  save.dailyGame = state;
  await start(null, true);
}
function shiftMonth(amount) {
  lastReward = "";
  const date = new Date(calendarMonth + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + amount);
  calendarMonth = date.toISOString().slice(0, 7);
  showDaily();
}
function openGuide(id, next) {
  const guide = GUIDE_CONFIG[id];
  if (!guide || save.lifecycle.guides.includes(id)) return next();
  save.lifecycle.guides.push(id);
  pendingGuideAction = next;
  persist();
  show(tr(guide.title), `<p>${tr(guide.text)}</p><button class="primary" data-action="guide-done">${tr("知道了，继续")}</button><button class="secondary" data-action="guide-done">${tr("跳过说明")}</button>`);
}
function showGuideList() {
  show(tr("功能说明"), Object.values(GUIDE_CONFIG).map(guide => `<div class="task-card"><b>${tr(guide.title)}</b><p>${tr(guide.text)}</p></div>`).join(''));
}
function showCampaign() {
  const campaign = campaignView(save, totalLevels());
  if (!campaign.complete) return start();
  show(tr("主线已全部完成"), `<p class="victory">✧</p><p>${tr("已完成当前全部 {count} 关。新关卡加入后，会从下一关继续。", {count: totalLevels()})}</p><button class="primary" data-action="daily">${tr("继续每日挑战")}</button><button class="secondary" data-action="levels">${tr("重玩关卡，刷新纪录")}</button><button class="secondary" data-action="achievements">${tr("查看成就与收藏")}</button><button class="secondary" data-action="home">${tr("返回首页")}</button>`);
}
function showSupplies() {
  const view = activityView(save, gameNow());
  const tasks = view.tasks.filter(task => !view.daily.claimed.includes(task.id) && taskCount(view.daily, task) >= task.target).length;
  const events = view.event.stages.filter(stage => !view.weekly.claimed.includes(stage.target) && view.weekly.clears.length >= stage.target).length;
  const achievements = ACHIEVEMENTS.filter(a => !save.journey.claimed.includes(a.id) && achievementValue(save, a) >= a.target).length;
  const seasons = Object.values(save.lifecycle.seasons).filter(s => !s.claimed).length;
  const sources = [['signin', '每日签到', !view.signed ? 1 : 0], ['activities', '每日任务', tasks], ['event', '本周活动', events], ['achievements', '成就与收藏', achievements], ['rank-history', '往期结算与领奖', seasons]];
  const tools = ['hint', 'undo', 'shuffle'];
  show(tr("道具补给与奖励"), `${lastReward ? `<p class="claim-receipt" role="status">✓ ${lastReward}</p>` : ''}<p>${tr("道具用完也能继续游戏。先领取已达标奖励，或使用每天的免费应急补给。")}</p>${tools.map((kind, index) => {
    const rescue = rescueView(save, kind, gameNow());
    const locked = kind === 'shuffle' && (state ? state.level < 6 : save.unlocked < 6);
    return `<div class="task-card ${supplyKind === kind ? 'supply-focus' : ''}"><b>${tr(['提示','撤销','洗牌'][index])} · ${save.inventory[kind]}</b><small>${tr("库存为零时可领取，每种每天一次。")}</small><button class="secondary" data-action="claim-rescue" data-value="${kind}" ${!rescue.available || locked ? 'disabled' : ''}>${locked ? tr("第6关解锁") : rescue.available ? tr("免费领取 +{count}", {count: rescue.amount}) : save.inventory[kind] > 0 ? tr("当前库存充足") : tr("今日补给已领取")}</button></div>`;
  }).join('')}<p>${tr("可领取的其他奖励")}</p>${sources.filter(([, , count]) => count > 0).map(([action, title, count]) => `<button class="secondary" data-action="${action}">${tr(title)} · ${tr("{count} 项可领取", {count})}</button>`).join('')}<button class="secondary" data-action="month-history">${tr("月度挑战奖励")}</button><button class="secondary" data-action="activities">${tr("查看任务进度与获取方式")}</button><button class="secondary" data-action="reward-history">${tr("查看补发与领奖记录")}</button>${screen === 'game' ? `<p>${tr("暂时没有奖励可领时，可以免费重开当前关卡；重开不返还已消耗道具。")}</p><button class="primary" data-action="restart">${tr("重新开始本关")}</button><button class="secondary" data-action="close">${tr("继续当前对局")}</button>` : ''}`);
}
function showRewardHistory() {
  show(tr("补发与领奖记录"), `<p>${tr("跨期未领且已达标的任务、活动奖励自动补发。保留最近 50 条记录。")}</p>${save.lifecycle.receipts.length ? [...save.lifecycle.receipts].reverse().map(r => `<div class="task-card"><b>${escapeText(tr(r.name))}</b><small>${r.date} · ${rewardText(r.reward)}</small></div>`).join('') : `<p>${tr("暂时没有补发或新增领奖记录。")}</p>`}`);
}
function showRankHistory() {
  const entries = Object.entries(save.lifecycle.seasons).sort(([a], [b]) => b.localeCompare(a));
  show(tr("往期结算与领奖"), `${lastReward ? `<p class="claim-receipt" role="status">✓ ${lastReward}</p>` : ''}<p>${tr("每周一按上一周最后一天的模拟榜单结算。奖励只领取一次，保留最近 52 期；更早未领奖励自动补发。")}</p>${entries.length ? entries.map(([week, result]) => `<div class="task-card"><b>${tr("{date} 周 · 第 {rank} 名", {date: week, rank: result.rank})}</b><span>${tr("积分")} ${result.score.toLocaleString()}</span><small>${rewardText(result.reward)}</small><button class="secondary" data-action="claim-season" data-value="${week}" ${result.claimed ? 'disabled' : ''}>${tr(result.claimed ? "已领取" : "领取奖励")}</button></div>`).join('') : `<p>${tr("还没有已结束的参赛周。完成主线关卡参加本周榜，下周一可查看结算。")}</p>`}<button class="secondary" data-action="leaderboard">${tr("查看排行榜")}</button>`);
}
function monthlyPanel(month) {
  const view = monthView(save, month, gameNow());
  return `<div class="monthly-targets"><b>${tr("月度挑战目标")}</b>${view.stages.map(stage => `<div class="task-card"><b>${stage.id === 'full' ? tr("完成全月 {count} 天", {count: view.days}) : tr("完成 {count} 天挑战", {count: stage.target})}</b><progress max="${stage.target}" value="${Math.min(view.count, stage.target)}"></progress><small>${Math.min(view.count, stage.target)} / ${stage.target} · ${rewardText(stage.reward)}${stage.id === 'full' ? ' · ' + tr("月度纪念章") : ''}</small><button class="secondary" data-action="claim-month" data-value="${stage.id}" ${stage.claimed || view.count < stage.target ? 'disabled' : ''}>${tr(stage.claimed ? "已领取" : view.count >= stage.target ? "领取奖励" : "进行中")}</button></div>`).join('')}<button class="secondary" data-action="month-history">${tr("其他月份与奖励")}</button></div>`;
}
function monthlyBadges() {
  const months = Object.entries(save.lifecycle.months).filter(([, claims]) => claims.includes('full')).map(([month]) => month).sort().reverse();
  return `<div class="reward-panel"><b>${tr("月度纪念章")} · ${months.length}</b>${months.length ? `<div class="month-badges">${months.map(month => `<button data-action="view-month" data-value="${month}" aria-label="${month}">✧<small>${month}</small></button>`).join('')}</div>` : `<p>${tr("完成一个月的全部挑战并领取奖励，获得该月纪念章。")}</p>`}</div>`;
}
function showMonthHistory() {
  const months = [...new Set([dayKey(gameNow()).slice(0,7), ...Object.keys(save.journey.daily).map(date => date.slice(0,7))])].sort().reverse();
  show(tr("月度挑战奖励"), `<p>${tr("补玩过去日期仍计入对应月份；已达标月度奖励可以之后领取。")}</p>${months.map(month => { const view = monthView(save, month, gameNow()); const ready = view.stages.filter(s => !s.claimed && view.count >= s.target).length; return `<button class="secondary" data-action="view-month" data-value="${month}">${month} · ${view.count} / ${view.days}${ready ? ' · ' + tr("{count} 项可领取", {count: ready}) : ''}</button>`; }).join('')}`);
}

const actions = {
  debug: showDebug,
  "debug-inventory": adjustDebugInventory,
  "debug-complete": finishDebugGame,
  play: () => start(),
  campaign: showCampaign,
  "confirm-main": () => { const level = pendingMainLevel; pendingMainLevel = null; if (level !== null) void start(level, false, true); },
  supplies: () => { lastReward = ""; showSupplies(); },
  "claim-rescue": button => {
    if (button.dataset.value === "shuffle" && (state ? state.level < 6 : save.unlocked < 6)) return;
    showGranted(claimRescue(save, button.dataset.value, gameNow())); showSupplies();
  },
  "reward-history": showRewardHistory,
  "rank-history": () => { lastReward = ""; showRankHistory(); },
  "claim-season": button => { showGranted(claimSeason(save, button.dataset.value, gameNow())); showRankHistory(); },
  "month-history": showMonthHistory,
  "view-month": button => { if (/^\d{4}-\d{2}$/.test(button.dataset.value) && button.dataset.value <= dayKey(gameNow()).slice(0,7)) { calendarMonth = button.dataset.value; showDaily(); } },
  "claim-month": button => { showGranted(claimMonth(save, calendarMonth, button.dataset.value, gameNow())); showDaily(); },
  "guide-list": showGuideList,
  "guide-done": () => modal.close(),
  home,
  settings,
  themes,
  help,
  close: () => modal.close(),
  "first-level": () => start(1),
  "next-lesson": () => {
    state = newGame(1, Date.now() >>> 0, true, (state.lessonStage ?? 0) + 1);
    start();
  },
  next: () => start(Math.min(totalLevels(), state.level + 1)),
  revive: async () => {
    const before = captureTiles($("#game"));
    if (revive(state)) {
      busy = true;
      logEvent("revive");
      modal.close();
      persist();
      render();
      try { await animateRestore($("#game"), before, save.settings.motion); }
      finally { busy = false; render(); }
      void finishRemainder();
    }
  },
  restart: () =>
    show(
      tr("重新开始？"),
      `<p>${tr("将恢复本关初始牌局，已消耗的道具不会返还。通关记录会保留。")}</p><button class="primary" data-action="confirm-restart">${tr("重新开始")}</button><button class="secondary" data-action="close">${tr("继续当前对局")}</button>`,
    ),
  "confirm-restart": () => {
    const isDaily = state.mode === "daily";
    state = isDaily ? dailyGame(state.dailyDate, Math.max(gameNow(), Date.parse(state.dailyDate))) : newRun(replayLevel(state));
    start(null, isDaily);
  },
  theme: (button) => {
    if (!save.journey.themes.includes(button.dataset.value)) return;
    save.settings.theme = button.dataset.value;
    applyTheme();
    persist();
    themes();
  },
  levels: () => {
    levelPage = Math.floor((Math.min(save.unlocked, totalLevels()) - 1) / 10);
    showLevels();
  },
  "chapter-prev": () => {
    levelPage = Math.max(0, levelPage - 1);
    showLevels();
  },
  "chapter-next": () => {
    levelPage = Math.min(Math.ceil(totalLevels() / 10) - 1, levelPage + 1);
    showLevels();
  },
  level: (button) => {
    const level = Number(button.dataset.value);
    if (level <= save.unlocked) start(level);
  },
  profile: () => {
    const entries = Object.values(save.completed);
    show(
      tr("游戏记录"),
      `<div class="results"><div><small>${tr("完成关卡")}</small><strong>${entries.length}</strong></div><div><small>${tr("最高分")}</small><strong>${Math.max(0, ...entries.map((e) => e.score))}</strong></div></div><p>${tr("当前已解锁第 {level} 关。进度保存在这个浏览器中。", { level: Math.min(save.unlocked, totalLevels()) })}</p><button class="primary" data-action="export">${tr("导出存档")}</button><button class="secondary" data-action="player-profile">${tr("个人资料")}</button><button class="secondary" data-action="restore-backup">${tr("恢复上一份本机备份")}</button><button class="secondary" data-action="records">${tr("个人最佳")}</button><button class="secondary" data-action="import">${tr("导入存档")}</button><p class="subtle">${tr("存档包含主线、挑战、装扮和资料。清理浏览器或更换设备前请先导出；本机备份不能跨设备恢复。")}</p>`,
    );
  },
  export: () => {
    persist();
    const blob = new Blob([JSON.stringify(save, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "calm-tile-match-save.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  "restore-backup": () => {
    try {
      pendingImport = store.backup();
      show(tr("替换当前进度？"), `<p>${tr("上一份本机备份包含 {count} 个通关记录。恢复会替换当前进度，建议先导出。", { count: Object.keys(pendingImport.completed).length })}</p><button class="primary" data-action="confirm-import">${tr("确认恢复")}</button><button class="secondary" data-action="close">${tr("取消")}</button>`);
    } catch { show(tr("存档提醒"), `<p>${tr("暂无可恢复的本机备份，可以导入之前导出的存档。")}</p>`); }
  },
  "player-profile": () => showPlayerProfile(),
  "choose-avatar": (button) => {
    profileDraft.name = $("#profile-name").value;
    profileDraft.avatar = button.dataset.value;
    renderPlayerProfile();
  },
  "choose-frame": (button) => {
    if (!save.journey.frames.includes(button.dataset.value)) return;
    profileDraft.name = $("#profile-name").value;
    profileDraft.frame = button.dataset.value;
    renderPlayerProfile();
  },
  "save-profile": () => {
    profileDraft.name = $("#profile-name").value.trim();
    if (!validProfile(profileDraft)) { $("#profile-note").textContent = tr("昵称请输入 1–16 个字符。"); return; }
    save.localProfile = copy(profileDraft);
    persist();
    renderPlayerProfile();
    $("#profile-note").textContent = tr($("#save-warning").hidden ? "资料已保存到本机。" : "浏览器存储不可用，刷新后进度可能丢失。");
  },
  achievements: () => openGuide("achievements", showAchievements),
  "claim-achievement": button => {
    if (claimAchievement(save, button.dataset.value)) { pendingRewardFx = true; syncTools(save, state); persist(); updateHomeText(); }
    showAchievements();
  },
  records: showRecords,
  leaderboard: () => openGuide("leaderboard", () => { rankingMode = "week"; showLeaderboard(); }),
  "rank-tab": button => {
    if (!["week", "all"].includes(button.dataset.value)) return;
    rankingMode = button.dataset.value;
    showLeaderboard();
  },
  daily: () => openGuide("daily", () => { lastReward = ""; calendarMonth = dayKey(gameNow()).slice(0, 7); showDaily(); }),
  "daily-date": button => {
    const date = button.dataset.value, record = save.journey.daily[date];
    if (!record) return startDaily(date);
    show(tr("每日挑战 · {date}", { date }), `<div class="results"><div><small>${tr("最高分")}</small><strong>${record.score}</strong></div><div><small>${tr("最快用时")}</small><strong>${time(record.elapsed)}</strong></div></div><p>${tr("该日期的首次奖励已领取。可以继续挑战个人最佳。")}</p><button class="primary" data-action="replay-daily" data-value="${date}">${tr("再玩一次")}</button><button class="secondary" data-action="daily">${tr("返回挑战日历")}</button>`);
  },
  "replay-daily": button => startDaily(button.dataset.value),
  "confirm-daily": () => { if (pendingDailyDate) void startDaily(pendingDailyDate, true); pendingDailyDate = null; },
  "month-prev": () => shiftMonth(-1),
  "month-next": () => shiftMonth(1),
  "retry-boot": () => boot(),
  activities: () => {
    lastReward = "";
    showActivities("tasks");
  },
  signin: () => {
    lastReward = "";
    showActivities("signin");
  },
  event: () => {
    lastReward = "";
    showActivities("event");
  },
  "claim-sign": () => {
    showGranted(signIn(save, gameNow()));
    showActivities("signin");
  },
  "claim-task": (button) => {
    showGranted(claimTask(save, button.dataset.value, gameNow()));
    showActivities("tasks");
  },
  "claim-event": (button) => {
    showGranted(claimEvent(save, +button.dataset.value, gameNow()));
    showActivities("event");
  },
  import: () => $("#save-file").click(),
  "confirm-import": () => {
    if (!pendingImport) return;
    save = pendingImport;
    pendingImport = null;
    state = save.game;
    if (state?.status === "won" && !state.lesson) settleCurrent();
    if (save.dailyGame?.status === "won") { settleDaily(save, save.dailyGame); recordJourneyWin(save, save.dailyGame); }
    reconcilePeriods(save, gameNow());
    syncTools(save, state);
    applyTheme();
    applyLanguage();
    persist();
    home();
    show(tr("导入完成"), `<p>${tr($("#save-warning").hidden ? "进度和设置已恢复，可以继续游戏。" : "浏览器存储不可用，刷新后进度可能丢失。")}</p>`);
  },
  hint: () => tool("hint"),
  undo: () => tool("undo"),
  shuffle: () => tool("shuffle"),
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button && !busy && !autoRunning && !loading) {
    refreshPeriods(false);
    actions[button.dataset.action]?.(button);
  }
});
document.addEventListener("change", (event) => {
  if(event.target.matches('[data-chapter-picker]')) {
    const page=Number(event.target.value);
    if(!busy&&!loading&&Number.isInteger(page)&&page>=0&&page<Math.ceil(totalLevels()/10)) {levelPage=page;showLevels();}
    return;
  }
  const key = event.target.dataset.setting;
  if (!key) return;
  if (key === "language") {
    if (!["zh", "en"].includes(event.target.value)) return;
    save.settings.language = event.target.value;
    persist();
    applyLanguage();
    settings();
    document.querySelector('[data-setting="language"]').focus();
    return;
  }
  save.settings[key] =
    key === "face"
      ? event.target.checked
        ? "classic"
        : "simple"
      : event.target.checked;
  if (key === "motion") configureMotion(save.settings.motion);
  persist();
  if (screen === "game") render();
});
$("#close-modal").onclick = () => modal.close();
modal.addEventListener("cancel", (event) => {
  if (state?.status === "won" && screen === "game") event.preventDefault();
});
modal.addEventListener("close", () => {
  if (!modal.open) cancelEffects("panel");
  lastTick = performance.now();
  if (pendingGuideAction) { const resume = pendingGuideAction; pendingGuideAction = null; resume(); return; }
  if (state?.status === "lost" && screen === "game")
    feedback(tr("托盘已满，请撤销或重新开始。"));
  void finishRemainder();
});
new ResizeObserver(() => {
  if (!busy && !loading) drawBoard();
}).observe($("#board-area"));
function tickClock() {
  const now = performance.now();
  if (screen === "game" && state?.status === "playing" && !modal.open && !document.hidden && !loading) {
    state.elapsed += Math.max(0, Math.min(2, (now - lastTick) / 1000));
    $("#clock").textContent = time(state.elapsed);
  }
  lastTick = now;
}
function refreshPeriods(redraw = true) {
  if (loading) return;
  const previous = save.lifecycle.lastDay;
  const result = reconcilePeriods(save, gameNow());
  if (result.changed || result.delivered.length) {
    periodNeedsRender = true;
    if (result.delivered.length) lastReward = tr("已自动补发 {count} 项跨期奖励", {count: result.delivered.length});
    syncTools(save, state);
    persist();
    if (previous && previous.slice(0, 7) !== result.day.slice(0, 7) && calendarMonth === previous.slice(0, 7)) calendarMonth = result.day.slice(0, 7);
  }
  if (!redraw || !periodNeedsRender || busy || autoRunning) return;
  periodNeedsRender = false;
  updateHomeText();
  if (screen === "game") render();
  if (!modal.open || pendingGuideAction) return;
  const title = $("#modal-title").textContent;
  if (title === tr("奖励中心")) showActivities(activeActivityTab || 'tasks');
  else if (title === tr("排行榜")) showLeaderboard();
  else if (title === tr("每日挑战")) showDaily();
  else if (title === tr("道具补给与奖励")) showSupplies();
  else if (title === tr("往期结算与领奖")) showRankHistory();
}
setInterval(() => { tickClock(); refreshPeriods(); }, 1000);
setInterval(() => { if (state) persist(); }, 5000);
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => {
  lastTick = performance.now();
  persist();
  if (!document.hidden) {
    refreshPeriods();
    updateHomeText();
    void finishRemainder();
  }
});
async function boot() {
  loading = true;
  $("#continue").disabled = true;
  try {
    await catalog.init();
    if (state?.status === "won" && !state.lesson) settleCurrent();
    if (save.dailyGame?.status === "won") { settleDaily(save, save.dailyGame); recordJourneyWin(save, save.dailyGame); }
    reconcilePeriods(save, gameNow());
    syncTools(save, state);
    applyTheme();
    applyLanguage();
    home();
    if (saveNotice) {
      show(tr("存档提醒"), `<p>${tr(saveNotice)}</p>`);
      saveNotice = "";
    }
  } catch {
    show(
      tr("关卡加载失败"),
      `<p>${tr("请检查连接后重试，已保存的进度不会丢失。")}</p><button class="primary" data-action="retry-boot">${tr("重试")}</button>`,
    );
    $("#close-modal").hidden = true;
  } finally {
    loading = false;
    $("#continue").disabled = false;
  }
}
void boot();

function connectionStatus() {
  $("#connection-status").hidden = false;
}
window.addEventListener("online", connectionStatus);
window.addEventListener("offline", connectionStatus);
connectionStatus();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // 安装失败不影响在线玩法；不将离线能力视为存档能力，避免误报进度丢失。
  });

import {
  copy,
  newGame,
  isFree,
  pick,
  undo,
  revive,
  useHint,
  reshuffle,
  validGame,
} from "./core.mjs";
import { faceImage, faceName } from "./faces.mjs";
const $ = (selector) => document.querySelector(selector);
const KEY = "calm-tile-match.browser.v1";
const defaults = () => ({
  version: 1,
  unlocked: 1,
  lessonDone: false,
  completed: {},
  settings: {
    theme: "jade",
    face: "simple",
    sound: true,
    vibration: false,
    motion: true,
  },
  game: null,
});
function readSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw || raw.version !== 1) return defaults();
    const data = defaults();
    data.unlocked = Math.max(
      1,
      Math.min(30, Math.floor(Number(raw.unlocked) || 1)),
    );
    data.lessonDone = raw.lessonDone === true;
    for (const [key, value] of Object.entries(raw.completed || {}))
      if (
        /^([1-9]|[12]\d|30)$/.test(key) &&
        Number.isFinite(value.score) &&
        Number.isFinite(value.elapsed)
      )
        data.completed[key] = value;
    for (const key of ["sound", "vibration", "motion"])
      if (typeof raw.settings?.[key] === "boolean")
        data.settings[key] = raw.settings[key];
    if (["jade", "plum", "blue"].includes(raw.settings?.theme))
      data.settings.theme = raw.settings.theme;
    if (["simple", "classic"].includes(raw.settings?.face))
      data.settings.face = raw.settings.face;
    if (validGame(raw.game)) data.game = raw.game;
    return data;
  } catch {
    return defaults();
  }
}
let save = readSave(),
  state = save.game,
  screen = "home",
  busy = false,
  hints = [],
  feedbackTimer,
  audio;
let lastTick = performance.now();
const modal = $("#modal");
function persist() {
  save.game = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    $("#save-warning").hidden = false;
  }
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
  $("#app").dataset.theme = save.settings.theme;
}
function home() {
  if (busy) return;
  modal.close();
  screen = "home";
  $("#home").hidden = false;
  $("#game").hidden = true;
  persist();
  $("#continue").textContent =
    state?.status === "playing" && !state.lesson
      ? `继续 · 第 ${state.level} 关`
      : `开始 · 第 ${save.unlocked} 关`;
  $("#progress-note").textContent =
    `已完成 ${Object.keys(save.completed).length} / 30 关`;
}
function start(level = null) {
  modal.close();
  if (level !== null) {
    state = newGame(level);
  } else if (!state || state.status === "won")
    state = newGame(save.unlocked, Date.now() >>> 0, !save.lessonDone);
  screen = "game";
  $("#home").hidden = true;
  $("#game").hidden = false;
  lastTick = performance.now();
  hints = [];
  persist();
  render();
  if (state.status === "lost") showLost();
}
function render() {
  if (!state) return;
  $("#level-label").textContent = state.lesson
    ? "初次见面 · 配对教学"
    : `第 ${state.level} 关`;
  $("#score").textContent = state.score.toLocaleString();
  $("#clock").textContent = time(state.elapsed);
  $("#remaining").textContent =
    `剩余 ${state.tiles.filter((t) => t.place !== "matched").length} 张`;
  $("#lesson-text").hidden = !state.lesson;
  $("#lesson-text").textContent = state.tray.length
    ? "再选一张相同的牌，完成配对。"
    : "先配对两端的圆纹牌，解锁中间的红中。";
  const tray = $("#tray");
  tray.replaceChildren();
  tray.classList.toggle("danger", state.tray.length >= 3);
  for (let i = 0; i < 4; i++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    const id = state.tray[i];
    if (id !== undefined) {
      slot.append(image(state.tiles[id].face));
      slot.setAttribute("aria-label", faceName(state.tiles[id].face));
      slot.classList.toggle("hint", hints.includes(id));
    }
    tray.append(slot);
  }
  for (const tool of ["hint", "undo", "shuffle"])
    $("#" + tool + "-count").textContent =
      tool === "shuffle" && state.level < 6
        ? "第6关解锁"
        : state.level === 1 && tool !== "shuffle"
          ? "免费"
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
      `${faceName(t.face)}，${free ? "可选" : "被遮挡"}`,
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
async function select(id, button) {
  if (busy || modal.open || state.status !== "playing") return;
  if (!isFree(state.tiles, state.tiles[id])) {
    feedback("先移开上面的牌，或解开左侧 / 右侧。");
    return;
  }
  busy = true;
  hints = [];
  const face = state.tiles[id].face,
    source = button.getBoundingClientRect();
  const target =
    $("#tray").children[Math.min(state.tray.length, 3)].getBoundingClientRect();
  const result = pick(state, id);
  persist();
  sound(result.matched);
  if (save.settings.vibration) navigator.vibrate?.(result.matched ? 35 : 12);
  if (
    save.settings.motion &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const ghost = document.createElement("div");
    ghost.className = "flying";
    ghost.append(image(face));
    Object.assign(ghost.style, {
      left: source.left + "px",
      top: source.top + "px",
      width: source.width + "px",
      height: source.height + "px",
    });
    document.body.append(ghost);
    button.style.visibility = "hidden";
    await new Promise((resolve) =>
      requestAnimationFrame(() => {
        ghost.style.transform = `translate(${target.left - source.left}px,${target.top - source.top}px) scale(${target.width / source.width},${target.height / source.height})`;
        setTimeout(resolve, 260);
      }),
    );
    ghost.remove();
  }
  busy = false;
  render();
  if (result.matched)
    feedback(
      state.combo > 1
        ? `${state.combo} 连击 · +${100 + Math.min(10, state.combo - 1) * 20}`
        : "配对成功 · +100",
    );
  else if (state.tray.length === 3)
    feedback("托盘只剩一个空位，留意相同的牌。");
  if (state.status === "lost") showLost();
  if (state.status === "won") complete();
}
function show(title, html) {
  if (busy) return;
  $("#modal-title").textContent = title;
  $("#modal-content").innerHTML = html;
  $("#close-modal").hidden = false;
  if (!modal.open) modal.showModal();
}
function showLost() {
  show(
    "托盘满了",
    `<p>四个位置已被占满。可以撤销上一步，或将托盘里的牌放回棋盘后继续。</p><button class="primary" data-action="revive">放回棋盘 · 免费复活</button><button class="secondary" data-action="undo">撤销上一步</button><button class="secondary" data-action="restart">重新开始</button>`,
  );
}
function complete() {
  if (state.lesson) {
    save.lessonDone = true;
    persist();
    show(
      "学会了！",
      '<p>上层牌会覆盖下面的牌。左右两侧同时被挡住的牌，也要先解锁。把可选的相同牌放进托盘，就能消除。</p><button class="primary" data-action="first-level">开始第 1 关</button>',
    );
    $("#close-modal").hidden = true;
    return;
  }
  const old = save.completed[state.level];
  save.completed[state.level] = {
    score: Math.max(old?.score || 0, state.score),
    elapsed: Math.min(old?.elapsed ?? Infinity, state.elapsed),
  };
  save.unlocked = Math.max(save.unlocked, Math.min(30, state.level + 1));
  persist();
  show(
    "完成这一局",
    `<p class="victory">✧</p><p style="text-align:center">每一对，都让棋盘轻一点。</p><div class="results"><div><small>用时</small><strong>${time(state.elapsed)}</strong></div><div><small>分数</small><strong>${state.score}</strong></div><div><small>最高连击</small><strong>${state.bestCombo}</strong></div></div><button class="primary" data-action="${state.level === 30 ? "home" : "next"}">${state.level === 30 ? "全部完成 · 返回首页" : "第 " + (state.level + 1) + " 关"}</button><button class="secondary" data-action="home">返回首页</button>`,
  );
  $("#close-modal").hidden = true;
}
function settings() {
  show(
    "设置",
    `<label class="setting">音效<input type="checkbox" data-setting="sound" ${save.settings.sound ? "checked" : ""}></label><label class="setting">震动<input type="checkbox" data-setting="vibration" ${save.settings.vibration ? "checked" : ""}></label><label class="setting">取牌动画<input type="checkbox" data-setting="motion" ${save.settings.motion ? "checked" : ""}></label><button class="secondary" data-action="themes">牌面与背景</button><button class="secondary" data-action="help">玩法说明</button>${screen === "game" ? '<button class="secondary" data-action="restart">重新开始本关</button>' : ""}<button class="secondary" data-action="profile">游戏记录</button>`,
  );
}
function themes() {
  show(
    "牌面与背景",
    `<p>背景</p><div class="theme-grid">${[
      ["jade", "青竹"],
      ["plum", "紫藤"],
      ["blue", "湖蓝"],
    ]
      .map(
        ([id, name]) =>
          `<button class="swatch ${save.settings.theme === id ? "active" : ""}" data-action="theme" data-value="${id}">${name}</button>`,
      )
      .join(
        "",
      )}</div><label class="setting">传统汉字牌面<input type="checkbox" data-setting="face" ${save.settings.face === "classic" ? "checked" : ""}></label><button class="primary" data-action="close">完成</button>`,
  );
}
function help() {
  show(
    "怎么玩",
    `<p><b>选择相同的两张牌。</b><br>可选牌进入顶部四格托盘，同种牌凑成一对就会消除。</p><p><b>先解锁，再配对。</b><br>牌面上方没有覆盖，且左侧或右侧至少一边空出时可以选。上下相邻不会阻挡。</p><p><b>给托盘留出空位。</b><br>四格装满会结束本次尝试。提示会指出可配的一对，撤销可以退回上一步。</p><p>第 1 关提示与撤销免费。后续每局提供 5 次提示、10 次撤销，第 6 关起提供 3 次洗牌。</p><button class="primary" data-action="close">知道了</button>`,
  );
}
function tool(kind) {
  if (!state || busy) return;
  if (kind === "hint") {
    hints = useHint(state);
    feedback(
      hints.length
        ? "已标出一对可匹配的牌。"
        : state.tools.hint <= 0
          ? "本局提示已用完。"
          : "当前没有可直接匹配的牌，可先解锁、撤销或洗牌。",
    );
  }
  if (kind === "undo") {
    if (undo(state)) {
      modal.close();
      hints = [];
    } else feedback("当前没有可撤销的操作，或次数已用完。");
  }
  if (kind === "shuffle") {
    if (reshuffle(state)) {
      hints = [];
      feedback("剩余牌已重新排列。");
    } else
      feedback(
        state.level < 6 ? "洗牌将在第 6 关解锁。" : "本局洗牌次数已用完。",
      );
  }
  persist();
  render();
}
const actions = {
  play: () => start(),
  home,
  settings,
  themes,
  help,
  close: () => modal.close(),
  "first-level": () => start(1),
  next: () => start(Math.min(30, state.level + 1)),
  revive: () => {
    if (revive(state)) {
      modal.close();
      persist();
      render();
    }
  },
  restart: () =>
    show(
      "重新开始？",
      '<p>当前这局会重新发牌，已完成的关卡记录会保留。</p><button class="primary" data-action="confirm-restart">重新开始</button><button class="secondary" data-action="close">继续当前对局</button>',
    ),
  "confirm-restart": () => {
    const lesson = state.lesson;
    state = newGame(state.level, Date.now() >>> 0, lesson);
    start();
  },
  theme: (button) => {
    save.settings.theme = button.dataset.value;
    applyTheme();
    persist();
    themes();
  },
  levels: () =>
    show(
      "选择关卡",
      `<p>通关后解锁下一关。选择关卡会开始一局新的游戏。</p><div class="level-grid">${Array.from({ length: 30 }, (_, i) => `<button data-action="level" data-value="${i + 1}" ${i + 1 > save.unlocked ? "disabled" : ""} class="${i + 1 === save.unlocked ? "current" : ""}">${save.completed[i + 1] ? "✓ " : ""}${i + 1}</button>`).join("")}</div>`,
    ),
  level: (button) => {
    const level = Number(button.dataset.value);
    if (level <= save.unlocked) start(level);
  },
  profile: () => {
    const entries = Object.values(save.completed);
    show(
      "游戏记录",
      `<div class="results"><div><small>完成关卡</small><strong>${entries.length}</strong></div><div><small>最高分</small><strong>${Math.max(0, ...entries.map((e) => e.score))}</strong></div></div><p>当前已解锁第 ${save.unlocked} 关。进度保存在这个浏览器中。</p><button class="primary" data-action="export">导出存档</button>`,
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
  hint: () => tool("hint"),
  undo: () => tool("undo"),
  shuffle: () => tool("shuffle"),
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button && !busy) actions[button.dataset.action]?.(button);
});
document.addEventListener("change", (event) => {
  const key = event.target.dataset.setting;
  if (!key) return;
  save.settings[key] =
    key === "face"
      ? event.target.checked
        ? "classic"
        : "simple"
      : event.target.checked;
  persist();
  if (screen === "game") render();
});
$("#close-modal").onclick = () => modal.close();
modal.addEventListener("cancel", (event) => {
  if (state?.status === "won" && screen === "game") event.preventDefault();
});
modal.addEventListener("close", () => {
  lastTick = performance.now();
  if (state?.status === "lost" && screen === "game")
    feedback("托盘已满，请撤销或重新开始。");
});
new ResizeObserver(() => {
  if (!busy) drawBoard();
}).observe($("#board-area"));
setInterval(() => {
  const now = performance.now();
  if (
    screen === "game" &&
    state?.status === "playing" &&
    !modal.open &&
    !document.hidden
  ) {
    state.elapsed += Math.min(2, (now - lastTick) / 1000);
    $("#clock").textContent = time(state.elapsed);
  }
  lastTick = now;
}, 1000);
setInterval(() => {
  if (state) persist();
}, 5000);
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => {
  lastTick = performance.now();
  persist();
});
applyTheme();
home();

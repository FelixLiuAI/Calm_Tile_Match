import {chapterPrize} from './progress.mjs';
import {riverBanked,riverHint,riverGoal,riverReceipt,riverView,wearRiver} from './river.mjs';
import {drawRiver,lantern} from './river-art.mjs';
import {EDGES,albumGoal,chooseEdge,edgeFor,printView,printReceipts} from './prints.mjs';
import {earnedSeals,secretBoard,finishSecret,arrival,journeySteps,traveler,voyagePanel,selectScene,dailyLabel,sceneView} from './voyage.mjs';
import {drawJourneyArt} from './panorama.mjs';
import {hint as rescuePair} from './core.mjs';
import {orderedAchievements,REWARD_TABS,ALBUM_TABS,albumEntries,rewardCards} from './travel.mjs';
import {stageKind,stageNames,mainStage,stageTip,tileVeil,tileMark,comboWord,perfectWin,roleAt,revealTile,revealHints,stageDeck} from './stages.mjs';
import { lobbyView, lobbyLayout, moreLinks, milestone } from './lobby.mjs';
import { createLobbyPainter } from './lobby-art.mjs';
import { TRIALS, trialTile, trialBoard, trialPick, gainsSince, visit, welcomeGift, starGoal, streakText } from './adventure.mjs';
import { LANTERN_LEVELS } from './lantern-levels.mjs';
import { startLantern, restartLantern, turnLantern, undoLantern, hintLantern, lanternView, lanternUnlocked } from './lantern.mjs';
import { drawLanternBoard } from './lantern-art.mjs';
import { createLanternMotion } from './lantern-motion.mjs';
import { OPERA_GROUPS, drawOperaBanner } from './opera-art.mjs';
import { loadOperaArt } from './faces.mjs';
import { festivalViews, festivalReady, recordFestivalWin, claimFestivalMission, claimFestivalStage } from './festivals.mjs';
import { drawFestival } from './festival-art.mjs';
import { FACES } from './level-format.mjs';
import { wishDeck, toggleWish, wishLabel, DECKS, COURTS, COLLECTIBLES, albumMonth, albumCount, deckProgress, deckOrder, routesFor, routeLabel, collectibleProgress, nextCollectible, nextDeck, collectionMetricName, claimCollectible, placeCollectible, deckOwned, equipDeck, collectionReady } from './collection.mjs';
import { drawTravelCard, drawCourt, drawTreasure, deckFaceName, drawTrail, trailDots } from './collection-art.mjs';
import { legacyQuest, QUEST_COUNT, QUEST_TITLES, questGame, questUnlocked, questGuide, questKind, settleQuest } from './expedition.mjs';
import { trailBadge,gateClue,trailGoal } from './mechanics.mjs';
import { trackStart, trackOutcome, playNotes, paceLabel } from './retention.mjs';
import { eventCount } from './activities.mjs';
import { chapterView, unlockView, claimAndEquip, metricName, prizeName, rewardQueue, claimAvailable, growthView } from './engagement.mjs';
import { dailyGoal, goalDescription, goalMissed } from './challenge.mjs';
import { blockedReason, lessonCue, tableCue, blockingTiles } from './core.mjs';
import { debugAvailable, debugComplete, debugInventory, debugUnlockDeck, attachDebugDrag } from "./debug.mjs";
import { animatePick, configureMotion, cancelEffects, captureTiles, animateBoard, animateRestore, pulse, enterHome, enterPanel, celebrate } from "./effects.mjs";
import { effectiveNow, reconcilePeriods, claimSeason, monthView, claimMonth, rescueView, claimRescue, campaignView, activeClock, needsSwitchConfirmation } from "./lifecycle.mjs";
import { GUIDE_CONFIG, acknowledgeGuide } from "./liveops-config.mjs";
import { rankingView, recordRankingWin } from "./rankings.mjs";
import { adviceForHint } from "./advisor.mjs";
import { AVATARS, FRAMES, FRAME_HINTS } from "./profile.mjs";
import { avatarHTML } from "./profile-browser.mjs";
import { drawGarden } from './heritage-art.mjs';
import { paintLandscape } from "./heritage-browser.mjs";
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
  recordDailyClear,
  claimTask,
  claimEvent,
  taskCount,
  SIGN_REWARDS,
} from "./activities.mjs";
import { createSaveStore } from "./storage.mjs";
import { ACHIEVEMENTS, achievementValue, claimAchievement, lanternMilestones, dailyTier,dailyGame, validDate, recordJourneyMatch, recordJourneyWin, settleDaily, validProfile } from "./journey.mjs";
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
  pendingGuideId = null,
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
  if(state?.mode==='quest')save.questGame=state;
  else if (state?.mode === "daily") save.dailyGame = state;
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
  const style=stageDeck(state,save.settings);
  img.src = faceImage(face,style,edgeFor(save,style));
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
    const rate=1+.06*Math.min(8,Math.max(0,(state?.combo||1)-1));
    tone.type = "sine";
    tone.frequency.setValueAtTime(match ? 760*rate : 440, audio.currentTime);
    tone.frequency.exponentialRampToValueAtTime(
      match ? 1120*rate : 320,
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
  document.documentElement.classList.toggle("big-print",save.settings.large);
  const theme=save.settings.deck==='opera'&&save.settings.operaStage?'opera':save.settings.theme;
  $("#app").dataset.theme = theme;
  paintLandscape(theme);
  $("#debug-entry").hidden = !DEBUG;
}
const homeCanvas=$('#home-art'),homeButtons=[...document.querySelectorAll('#home-controls button')];
const paintLobby=createLobbyPainter(()=>document.createElement('canvas'));
const browserAction=id=>({profile:'player-profile',ranks:'leaderboard',tasks:'activities'})[id]||id;
let lobbyFrame=0,homeTime=0,lastPaint=0,homeState,homeGeometry;
function stopHomeMotion(){
  if(lobbyFrame)cancelAnimationFrame(lobbyFrame);
  lobbyFrame=0;lastPaint=0;
}
function paintHome(t,refresh=false){
  lobbyFrame=0;
  if(screen!=='home'||document.hidden||!homeGeometry||(modal.open&&!refresh))return;
  const motion=save.settings.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(refresh||!lastPaint||t-lastPaint>=45){
    if(motion&&lastPaint)homeTime+=Math.min(90,t-lastPaint);
    lastPaint=t;
    const {scale,layout,height}=homeGeometry,ctx=homeCanvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);
    const regions=paintLobby(ctx,layout,homeState,save,gameNow(),motion?homeTime:0,tr,Math.min(2,scale));
    if(refresh)regions.forEach((r,i)=>{
      const b=homeButtons[i];
      b.dataset.action=browserAction(r.action);
      b.textContent=r.label;
      b.setAttribute('aria-label',r.label);
      b.style.cssText=`left:${r.x/390*100}%;top:${r.y/height*100}%;width:${r.w/390*100}%;height:${r.h/height*100}%`;
    });
  }
  if(motion&&!modal.open)lobbyFrame=requestAnimationFrame(paintHome);
}
function updateHomeText(){
  stopHomeMotion();
  if(screen!=='home'||document.hidden||!homeCanvas.clientWidth)return;
  const w=homeCanvas.clientWidth,h=homeCanvas.clientHeight,height=h*390/w;
  const scale=w/390*Math.min(2,devicePixelRatio||1);
  if(homeCanvas.width!==Math.round(390*scale)||homeCanvas.height!==Math.round(height*scale)){
    homeCanvas.width=Math.round(390*scale);homeCanvas.height=Math.round(height*scale);
  }
  homeState=lobbyView(save,totalLevels(),gameNow(),tr);
  homeGeometry={scale,height,layout:lobbyLayout(height,5,0)};
  paintHome(performance.now(),true);
}
new ResizeObserver(updateHomeText).observe(homeCanvas);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',updateHomeText);
function applyLanguage() {
  document.title=tr('悠悠闯关乐');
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
  $("#app").dataset.screen = screen;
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
  trackStart(save,game);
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
  const main = ["daily","quest"].includes(state?.mode) ? save.game : state;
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
    if (!daily && ["daily","quest"].includes(state?.mode)) { persist(); state = save.game; }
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
        ? newGame(1, 1, true, state?.lesson&&state.status==="won"?Math.min(2,(state.lessonStage||0)+1):0)
        : newRun(
            gameFromLevel(
              await catalog.get(campaignView(save, totalLevels()).next),
            ),
          );
    }
    trackStart(save,state);syncTools(save, state);
    screen = "game";
    $("#app").dataset.screen = screen;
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
      if (!state.lesson && state.mode!=='quest' && state.level >= 6) openGuide('shuffle', () => void finishRemainder());
      else void finishRemainder();
    }
  }
}
function render() {
  let goalNode=document.getElementById('daily-goal');
  if(!goalNode){goalNode=document.createElement('p');goalNode.id='daily-goal';goalNode.className='subtle';document.getElementById('game').insertBefore(goalNode,document.getElementById('feedback'));}
  goalNode.hidden=!['daily','quest'].includes(state?.mode);
  goalNode.textContent=state?.mode==='daily'?`${tr(goalDescription(state))} · ${tr(goalMissed(state)?'本次未达成，可重玩':'可选印章目标')}`:state?.mode==='quest'?trailGoal(state,tr):'';
  if (!state) return;
  const river=riverBanked(save,state)?null:riverGoal(state);
  if(river){goalNode.hidden=false;goalNode.textContent=riverHint(river,tr);}
  if(mainStage(state)){goalNode.hidden=false;goalNode.textContent=stageTip(state,tr);}
  if(!state.lesson&&(!state.mode||state.mode==='main')&&starGoal(state.level)){goalNode.hidden=false;goalNode.textContent='☆ '+tr(starGoal(state.level));}
  const coach=tableCue(state);
  if(coach&&(!state.mode||state.mode==='main')){goalNode.hidden=false;goalNode.textContent=tr(coach.key);}
  $("#level-label").textContent = state.lesson
    ? tr("配对教学 · {step} / 3", { step: (state.lessonStage ?? 0) + 1 })
    : state.mode === "quest" ? tr("游历第 {level} 关",{level:state.questId}) : state.mode === "daily" ? tr("每日挑战 · {date}", { date: state.dailyDate }) : tr("第 {level} 关", { level: state.level })+" · "+tr(stageNames[mainStage(state)]||paceLabel(state));
  $("#score").textContent = state.score.toLocaleString(
    save.settings.language === "en" ? "en-US" : "zh-CN",
  );
  $("#clock").textContent = time(state.elapsed);
  $("#remaining").textContent = tr("剩余 {count} 张", {
    count: state.tiles.filter((t) => t.place !== "matched").length,
  });
  $("#lesson-text").hidden = !state.lesson;
  if(state.lesson){
    const cue=lessonCue(state);
    hints=cue.ids;
    $("#lesson-text").textContent=tr(cue.message);
  }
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
        state.lesson||save.settings.deck==='classic'?faceName(state.tiles[id].face, save.settings.language):deckFaceName(state.tiles[id].face,save.settings.deck,save.settings.language),
      );
      slot.classList.toggle("hint", hints.includes(id));
    }
    tray.append(slot);
  }
  for (const tool of ["hint", "undo", "shuffle"])
    $("#" + tool + "-count").textContent =
      tool === 'shuffle' && state.mode==='quest' ? tr('机关关禁用') : tool === "shuffle" && state.level < 6
        ? tr("第6关解锁")
        : state.level === 1 && tool !== "shuffle"
          ? tr("免费")
          : state.tools[tool];
  $('#game [data-action="shuffle"]').disabled=state.mode==='quest';
  drawBoard();
}
function drawBoard() {
  const coach=tableCue(state);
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
  const revealed=new Set(state.revealed||[]),river=riverBanked(save,state)?null:riverGoal(state);
  for (const t of state.tiles
    .filter((t) => t.place === "board")
    .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)) {
    const button = document.createElement("button");
    button.className = "tile";
    button.dataset.id = t.id;
    const tag=trailBadge(state,t,tr);
    if(tag){
      const badge=document.createElement('span');badge.className='mechanic-badge';
      badge.textContent=tag.label;
      badge.classList.toggle('dew',!!tag.dew);
      if(tag.left){badge.style.right='auto';badge.style.left='1px';}
      badge.classList.toggle('opened',!!tag.open);
      if(tag.dew&&!tag.open&&tag.count!=null)badge.dataset.drops=String(tag.count);
      button.append(badge);button.title=tag.label;
      if(t.gate&&!tag.open)button.classList.add('gated');
    }

    const free = isFree(state.tiles, t);
    button.classList.toggle("blocked", !free);
    button.classList.toggle("hint", hints.includes(t.id));
    button.setAttribute(
      "aria-label",
      `${state.lesson||save.settings.deck==='classic'?faceName(t.face, save.settings.language):deckFaceName(t.face,save.settings.deck,save.settings.language)}, ${free ? tr("可选") : tr("被遮挡")}${tag?' · '+tag.label:''}`,
    );
    button.setAttribute("aria-disabled", String(!free));
    Object.assign(button.style, {
      width: tileW + "px",
      height: tileH + "px",
      left: left + t.x * unit - t.z * unit * 0.12 + "px",
      top: top + t.y * unit * 1.28 - t.z * unit * 0.16 + "px",
      zIndex: 1 + t.z * 100 + t.y,
    });
    const veil=tileVeil(state,t,revealed);
    if(veil){
      button.textContent=tr(veil);button.classList.add('veil');button.setAttribute('aria-label',tr(veil));
    }else{
      button.append(image(t.face));
      if(mainStage(state)==='opera'&&!state.customDeck)button.setAttribute('aria-label',deckFaceName(t.face,'opera',save.settings.language)+', '+tr(free?'可选':'被遮挡'));
    }
    if(free&&river&&!river.miss&&river.pending.includes(t.face)){
      const lamp=document.createElement('canvas');lamp.width=44;lamp.height=48;lamp.className='river-badge';
      lantern(lamp.getContext('2d'),22,20,2.2);
      button.append(lamp);button.setAttribute('aria-label',tr('灯牌')+' · '+button.getAttribute('aria-label'));
    }
    if(free&&!veil&&(coach?.ids.includes(t.id)||state.level<=3&&state.tray.some(i=>state.tiles[i].face===t.face)))button.classList.add('tray-mate');
    const mark=tileMark(state,t);
    if(mark){button.classList.add('gold-tile');button.dataset.mark=tr(mark);}
    button.onclick = () => select(t.id, button);
    board.append(button);
  }
}
// DOM 调试端动画期间缓存下一次有效选牌。重新渲染后再取目标，换局和隐藏时丢弃。
let pickWindow=false,bufferedPick=null;
document.addEventListener('visibilitychange',()=>{if(document.hidden)bufferedPick=null;});
async function select(id, button, automatic = false) {
  if(busy&&pickWindow&&!automatic&&!autoRunning&&!bufferedPick&&!modal.open&&state.status==='playing'&&isFree(state.tiles,state.tiles[id])){
    bufferedPick={game:state,id};
  }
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
    const clue=state.mode==='quest'?gateClue(state,state.tiles[id],tr):null;
    if(clue){hints=clue.ids;render();}
    else for(const blocker of blockingTiles(state.tiles,state.tiles[id])){
      const el=document.querySelector('#board [data-id="'+blocker+'"]');
      if(el){el.classList.add('blocking-tile');setTimeout(()=>el.classList.remove('blocking-tile'),1500);}
    }
    feedback(clue?.text||tr(blockedReason(state.tiles,state.tiles[id])));
    return;
  }
  // 自动收尾每张牌只访问一次，揭雾后应在同一步取牌。
  if(revealTile(state,state.tiles[id])&&!automatic){sound(false);persist();render();return;}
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
  trackStart(save,state);
  const covered=save.settings.motion?state.tiles.filter(t=>t.place==='board'&&!isFree(state.tiles,t)):[];
  const wasSpecial=state.stageWon;
  const result = pick(
    state,
    id,
    activeClock(state),
  );
  if(result.ok)trackOutcome(save,state,gameNow());
  logEvent("pick", id);
  if (state.status === "won") state.finishedAt = gameNow();
  if (result.matched && !state.lesson && state.mode!=='quest') { if(recordJourneyMatch(save,state))recordMatch(save,state.combo,gameNow()); }
  syncTools(save, state);
  if (state.status === "won" && !state.lesson) pendingWinReceipt = settleCurrent();
  persist();
  const finalBoard=state.status==='won'?$('#board').getBoundingClientRect():null;
  const finish=finalBoard?{x:finalBoard.left+finalBoard.width/2,y:finalBoard.top+finalBoard.height*.45}:null;
  const accent=!wasSpecial&&state.stageWon?'✦':comboWord(state.combo)||(mainStage(state)==='bloom'?'✿':'');
  sound(result.matched);
  if (save.settings.vibration) navigator.vibrate?.(result.matched ? 35 : 12);
  try {
    pickWindow=true;
    await animatePick({button, source, target, mate, mateRect, finish, accent:accent?tr(accent):'', createFace: () => image(face), enabled: save.settings.motion});
  } finally {
    pickWindow=false;busy = false;
    render();
    for(const t of covered)if(isFree(state.tiles,t))document.querySelector('#board [data-id="'+t.id+'"]')?.classList.add('newly-open');
  }
  const next=bufferedPick;bufferedPick=null;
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
  if(result.unlocked?.length){feedback(tr('机关已解开'));if(save.settings.motion)for(const id of result.unlocked)document.querySelector('.tile[data-id="'+id+'"]')?.classList.add('gate-unlocked');}
  if(state.mode==='quest'&&state.status==='playing'&&!state.tiles.some(t=>isFree(state.tiles,t)))return showBlockedQuest();
  if (state.status === "lost") showLost();
  if (state.status === "won") complete();
  else if(next?.game===state&&!document.hidden&&screen==='game'&&state.status==='playing'&&!modal.open){
    const tile=document.querySelector('.tile[data-id="'+next.id+'"]');
    if(tile)void select(next.id,tile);
  }else if (!automatic) void finishRemainder();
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
  stopHomeMotion();stopLanternPaint();modal.classList.remove("lantern-modal","more-sheet");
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
function showBlockedQuest(){
  show(tr('这条路线走不通'),`<p>${tr('这局无法继续清空，可以撤销或重开。检查不扣提示。')}</p><button class="primary" data-action="undo">${tr('撤销上一步')}</button><button class="secondary" data-action="restart">${tr('重新开始')}</button>`);
}
function showLost() {
  show(
    tr("托盘满了"),
    `<p>${tr((state.failedAttempts||0)>=2?"这局可以慢慢来。先免费放回托盘，或用提示寻找突破口。":"四个位置已被占满。可以撤销上一步，或将托盘里的牌放回棋盘后继续。")}</p><button class="primary" data-action="revive">${tr("放回棋盘 · 免费复活")}</button><button class="secondary" data-action="undo">${tr("撤销上一步")}</button><button class="secondary" data-action="supplies">${tr("道具补给与奖励")}</button><button class="secondary" data-action="restart">${tr("重新开始")}</button>`,
  );
}
function growthHTML(notice='') {
  if(!state||state.lesson)return '';
  const view=growthView(save,state,totalLevels(),gameNow());
  const chapter=state.mode==='daily'?`<p>${tr(goalDescription(state))} · ${tr(save.journey.daily[state.dailyDate]?.stamp?'已获得印章':'可重玩争取印章')}</p>`:`<p>${tr(view.chapter.name)} · ${tr('章节进度')} ${view.chapter.done}/${view.chapter.total}</p>`;
  return `<section id="growth-panel" class="reward-panel"><b>${tr('成长与收获')}</b>${notice?`<p role="status">${escapeText(notice)}</p>`:""}${chapter}${view.tasks.map(t=>`<small>${escapeText(tr(t.name))} · ${t.value}/${t.target}</small>`).join('')}${view.next.map(a=>`<small>${tr(a.name)} · ${a.value}/${a.target} · ${tr(prizeName(a))}</small>`).join('')}<button class="secondary" data-action="claim-all" ${view.ready?'':'disabled'}>${tr('领取全部已达标奖励')} · ${view.ready}</button></section>`;
}
let winReceipt=null,lanternReceipt=null,trial=null,winReadyAt=0;
function complete(revisit=false) {
  if (state.lesson && (state.lessonStage ?? 0) < 2) {
    state = newGame(1,1,true,(state.lessonStage??0)+1);
    void start();
    return;
  }
  if (state.lesson) {
    save.lessonDone = true;
    persist();
    show(
      tr("学会了！"),
      `<p>${tr("先拿一张，露出它的同伴。四格放满不同牌就会失败，可以免费复活。")}</p><button class="primary" data-action="first-level">${tr("开始第 1 关")}</button>`,
    );
    $("#close-modal").hidden = true;
    void celebrate(modal, "reward", save.settings.motion);
    return;
  }
  if(!revisit)winReadyAt=performance.now()+300;
  const receipt = revisit?winReceipt:(pendingWinReceipt || settleCurrent());
  winReceipt=receipt;
  pendingWinReceipt = null;
  const prints=printReceipts(save,state,tr).map(item=>
    `<button class="print-gain" data-action="deck-preview" data-value="${item.id}"><img alt="" src="${faceImage(item.face,item.id==='classic'?save.settings.face:item.id,edgeFor(save,item.id))}"><span>${item.label} ›<br><small>${item.detail}</small></span></button>`
  ).join('');
  const printLine=prints?`<div class="print-gains">${prints}</div>`:'';
  const earned=earnedSeals(save,state,tr);
  const sealLine=earned?`<p class="claim-receipt">${escapeText(earned)}</p>`:'';
  if(state.mode==='quest'){
    show(tr('游历完成'),`<p class="victory">${tr('圆满')}</p><p>${tr(QUEST_TITLES[state.questId-1])}</p><p>${tr(receipt?.firstClear?'首次通关奖励':'重玩已完成关卡不会重复获得首次奖励。')} ${receipt?.firstClear?'+12 XP · '+rewardText(receipt.reward):''}</p>${sealLine}<button class="primary" data-action="${state.questId<QUEST_COUNT?'quest-next':'collection'}">${tr(state.questId<QUEST_COUNT?'下一处风景':'游园藏阁')}</button>${printLine}${collectionGoalHTML('quest',receipt)}<button class="secondary" data-action="quests">${tr('机关游历')}</button>`);void celebrate(modal,'win',save.settings.motion);return;
  }
  const riverLine=(riverGoal(state)&&(!riverBanked(save,state)||state.playAudit?.riverAt))||(state.level===1&&!state.mode&&!save.voyage.river?.length)?riverLink(riverReceipt(state,tr)||(riverGoal(state)?.miss?tr('错过灯牌，可重玩'):tr('灯河夜游'))):'';
  const piece=arrival(save,state,receipt,tr);
  const pieceButton=piece?`<button class="secondary journey-link" data-action="panorama">${piece} ›</button>`:'';
  const reward =
    receipt?.firstClear || receipt?.chapter
      ? `<div class="reward-panel"><b>${state.mode==="daily"?"+15 XP":"+10 XP"}${receipt.feat?" · "+tr("巧解")+" +5 XP":""}${receipt.chapter ? " · " + tr("章节完成") : ""}</b><p>${rewardText(receipt.reward)}</p></div>`
      : `<p>${tr("重玩已完成关卡不会重复获得首次奖励。")}</p>`;
  const tip=receipt?.firstClear&&state.mode!=='daily'&&milestone(save,state.level);
  const tipButton=mainStage(state)==='opera'&&state.level<=38?`<button class="secondary" data-action="album-tab" data-value="2">${tr('查看戏印')}</button>`:tip?`<button class="secondary" data-action="${tip.action}">${tr(tip.key)}  ›</button>`:'';
  const challenge=state.mode!=='daily'&&state.level<totalLevels()&&state.level>=9&&(state.level+1)%5===0;
  const wish=wishLabel(save,tr);
  const ranked = receipt?.rank ? `<div class="rank-result"><b>${tr("本地模拟周榜 · 第 {rank} 名", { rank: receipt.rank })}</b><span>${receipt.climbed ? tr("上升 {count} 名", { count: receipt.climbed }) : tr("继续挑战，刷新最佳成绩")}</span><button class="secondary" data-action="leaderboard">${tr("查看排行榜")}</button></div>` : "";
  show(
    tr("完成这一局"),
    `<p class="victory">${tr(perfectWin(state)?'完美':'圆满')}</p>${mainStage(state)==='opera'&&state.level<=38?`<p>${tr('戏印')} · ${tr(roleAt(state.level))}</p>`:''}${state.debugCompleted ? `<p class="debug-note">${tr("本局由 Debug 快速完成")}</p>` : ""}<p style="text-align:center">${state.mode==="daily"?tr(save.journey.daily[state.dailyDate]?.stamp?"已获得印章":"可重玩争取印章"):""}</p><div class="results"><div><small>${tr("用时")}</small><strong>${time(state.elapsed)}</strong></div><div><small>${tr("分数")}</small><strong>${state.score}</strong></div><div><small>${tr("最高连击")}</small><strong>${state.bestCombo}</strong></div></div>${reward}${sealLine}${!receipt?.firstClear&&receipt?.feat?`<p>✦ ${tr('巧解')} +5 XP</p>`:''}<button class="primary" data-action="${state.mode === "daily" ? "daily" : state.level === totalLevels() ? "campaign" : "next"}">${state.mode === "daily" ? tr("返回挑战日历") : state.level === totalLevels() ? tr("主线已全部完成") : tr(challenge?"挑战第 {level} 关":"第 {level} 关", { level: state.level + 1 })}${challenge?' · ☆ '+tr(starGoal(state.level+1)):''}</button>${receipt?.decks?.length?collectionGoalHTML(state.mode==='daily'?'daily':'main',receipt):''}${wish?`<button class="secondary" data-action="decks">${wish} ›</button>`:''}${receipt?.climbed?ranked:''}${printLine}${riverLine}${pieceButton}${tipButton}${receipt?.decks?.length?'':collectionGoalHTML(state.mode==='daily'?'daily':'main',receipt)}${state.mode==='daily'?'':`<p>${receipt?.star?'★ '+tr('已获得挑战星')+' · ':''}${receipt?.chest?tr('连胜宝箱')+' · '+tr(({hint:'提示',undo:'撤销',shuffle:'洗牌'})[receipt.chest])+' +1 · ':''}${streakText(save,tr)}</p>`}<details class="win-details"><summary>${tr("成长与收获")}</summary>${receipt?.climbed?'':ranked}${growthHTML()}</details><button class="secondary" data-action="home">${tr("返回首页")}</button>`,
  );
  $("#close-modal").hidden = true;
  void celebrate(modal, "win", save.settings.motion);
}
function showDebug() {
  if (!DEBUG) return;
  const available = screen === "game" && state && ["playing", "lost"].includes(state.status);
  const tools = [["hint", "提示"], ["undo", "撤销"], ["shuffle", "洗牌"]].map(([kind, label]) => `<div class="debug-tool-row"><label for="debug-${kind}">${tr(label)} · <span id="debug-${kind}-balance">${save.inventory[kind]}</span></label><input id="debug-${kind}" type="number" inputmode="numeric" min="0" max="100000" step="1" value="1" aria-label="${tr("{tool}调整数量", {tool:tr(label)})}"><div class="debug-tool-actions"><button data-action="debug-inventory" data-kind="${kind}" data-mode="subtract">${tr("减少")}</button><button data-action="debug-inventory" data-kind="${kind}" data-mode="add">${tr("增加")}</button><button data-action="debug-inventory" data-kind="${kind}" data-mode="set">${tr("设为该值")}</button></div></div>`).join("");
  show(tr("Debug 工具"), `<p class="subtle">${tr("拖动 DEBUG 按钮可调整位置。输入整数后可增加、减少或直接设置库存（0–100000）。")}</p>${tools}<button class="secondary" data-action="debug-opera">${tr("解锁并使用京剧主题")}</button><p class="subtle">${tr("仅本机调试：补足 6 件藏品，保留关卡进度与道具。")}</p><p id="debug-result" role="status" aria-live="polite"></p><p>${tr("直接跳过剩余配对，进入正常通关结算。会保存本地进度并发放应得奖励，不消耗道具；不模拟逐张操作或额外连击。")}</p><button class="primary" data-action="debug-complete" ${available ? '' : 'disabled'}>${tr("一键完成当前局")}</button>${available ? '' : `<p class="subtle">${tr("请先进入一局尚未完成的游戏。")}</p>`}`);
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
    `<label class="setting"><span>${tr("语言")}</span><select data-setting="language"><option value="zh" ${save.settings.language === "zh" ? "selected" : ""}>中文</option><option value="en" ${save.settings.language === "en" ? "selected" : ""}>English</option></select></label><label class="setting">${tr("大字与大牌面")}<input type="checkbox" data-setting="large" ${save.settings.large?"checked":""}></label><label class="setting">${tr("音效")}<input type="checkbox" data-setting="sound" ${save.settings.sound ? "checked" : ""}></label><label class="setting">${tr("震动")}<input type="checkbox" data-setting="vibration" ${save.settings.vibration ? "checked" : ""}></label><label class="setting">${tr("游戏动效")}<input type="checkbox" data-setting="motion" ${save.settings.motion ? "checked" : ""}></label><label class="setting">${tr("残局自动收尾")}<input type="checkbox" data-setting="autoFinish" ${save.settings.autoFinish ? "checked" : ""}></label><button class="secondary" data-action="decks">${tr("换牌面")}</button><button class="secondary" data-action="themes">${tr("牌面与背景")}</button><button class="secondary" data-action="help">${tr("玩法说明")}</button>${screen === "game" ? `<button class="secondary" data-action="restart">${tr("重新开始本关")}</button>` : ""}<button class="secondary" data-action="profile">${tr("游戏记录")}</button><button class="secondary" data-action="supplies">${tr("道具补给与奖励")}</button><button class="secondary" data-action="guide-list">${tr("功能说明")}</button>${DEBUG ? `<button class="secondary" data-action="debug">${tr("Debug 工具")}</button>` : ""}`,
  );
}
function themes() {
  show(
    tr("牌面与背景"),
    `<button class="secondary" data-action="decks">${tr("牌面套装")}</button>${save.settings.deck==='opera'?`<label class="setting">${tr("戏台氛围")}<input type="checkbox" data-setting="operaStage" ${save.settings.operaStage?'checked':''}></label>`:''}<p>${tr("背景")}</p><div class="theme-grid">${[
      ["jade", tr("青竹")],
      ["plum", tr("紫藤")],
      ["blue", tr("湖蓝")],
      ["night", tr("星夜")],
      ["maple", tr("枫林")],
    ]
      .map(
        ([id, name]) =>
          (()=>{const v=unlockView(save,'theme',id);return `<button class="swatch ${save.settings.theme===id?'active':''}" data-action="${v.owned?'theme':'unlock-theme'}" data-value="${id}">${name}${v.owned?'':`<small>${tr(metricName(v.item.metric))} ${v.value}/${v.item.target}</small><small>${tr(v.ready?'领取并使用':'查看与前往')}</small>`}</button>`;})(),
      )
      .join(
        "",
      )}</div><button class="secondary" data-action="achievements">${tr("查看装扮解锁条件")}</button><label class="setting">${tr("传统汉字牌面")}<input type="checkbox" data-setting="face" ${save.settings.face === "classic" ? "checked" : ""}></label><button class="primary" data-action="close">${tr("完成")}</button>`,
  );
}
function showUnlock(kind,id) {
  const v=unlockView(save,kind,id);if(!v.item)return;
  const route=['daily','stamps'].includes(v.item.metric)?'daily':v.item.metric==='roles'?'role-stamps':'levels';
  show(tr('装扮解锁'),`<p>${tr(v.item.name)} · ${tr(prizeName(v.item))}</p><p>${tr(metricName(v.item.metric))} ${v.value}/${v.item.target}</p>${route==='daily'?`<p>${tr('挑战按不同日期计数，可补玩，无需连续。')}</p>`:''}${v.ready?`<button class="primary" data-action="equip-reward" data-kind="${kind}" data-value="${id}">${tr('领取并使用')}</button>`:`<button class="primary" data-action="${route}">${tr(route==='daily'?'去每日挑战':route==='role-stamps'?'查看戏印':'去主线闯关')}</button>`}`);
}
function help() {
  show(
    tr("怎么玩"),
    `<p><b>${tr("选择相同的两张牌。")}</b><br>${tr("可选牌进入顶部四格托盘，同种牌凑成一对就会消除。")}</p><p><b>${tr("先解锁，再配对。")}</b><br>${tr("牌面上方没有覆盖，且左侧或右侧至少一边空出时可以选。上下相邻不会阻挡。")}</p><p><b>${tr("给托盘留出空位。")}</b><br>${tr("四格装满会结束本次尝试。提示会指出可配的一对，撤销可以退回上一步。")}</p><p>${tr("第 1 关提示与撤销免费。道具跨关保留，首次通关、签到、任务和活动均可补充。第 6 关解锁洗牌。")}</p><p>${tr("福、钥、花标记对应可选目标，首次达成并通关得 5 XP。点冰或雾揭牌，再点取牌。")}</p><button class="primary" data-action="close">${tr("知道了")}</button>`,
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
    const advice = adviceForHint(state);
    if (advice.status === "unsolvable") {
      if(state.mode==="quest")return showBlockedQuest();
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
    if (hints.length) {revealHints(state,hints);logEvent("hint");}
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
  trackOutcome(save,state,state.finishedAt??gameNow());
  if(state.mode==='quest'){const receipt=settleQuest(save,state);syncTools(save,state);persist();return receipt;}
  // 结算动画或持久化恰好跨周时，名次提示也归属于通关时刻所在周。
  const rankedAt = state.finishedAt ?? gameNow();
  const before = rankingView(save, "week", rankedAt).me.rank;
  const receipt = state.mode === "daily" ? settleDaily(save, state) : settleWin(save, state, totalLevels(), catalog.manifest.chapterReward);
  if (!state.rewardsRecorded) {
    if (state.mode !== "daily") recordClear(save, state.level, state.finishedAt ?? gameNow());
    else recordDailyClear(save, state.dailyDate, state.finishedAt ?? gameNow());
    recordFestivalWin(save, state, gameNow());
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
  const chapterInfo=chapterView(save,levelPage*10+1,totalLevels());
  const first = levelPage * 10 + 1,
    last = Math.min(first + 9, totalLevels());
  // 千关目录直接定位章节；只切换目录，不解锁关卡或替换当前牌局。
  const chapterPicker = `<label>${tr("章节目录")} <select data-chapter-picker aria-label="${tr("章节目录")}">${Array.from({length:Math.ceil(totalLevels()/10)},(_,i)=>`<option value="${i}" ${i===levelPage?'selected':''}>${tr("第 {chapter} 章",{chapter:i+1})} · ${i*10+1}–${Math.min((i+1)*10,totalLevels())}${save.chapters[i+1]?' ✓':''}</option>`).join('')}</select></label><button data-action="levels">${tr("定位当前进度")}</button>`;
  show(
    tr("闯关地图"),
    `<b>${tr(chapterInfo.name)} · ${tr("第 {chapter} 章",{chapter:levelPage+1})}</b><div class="trail-map"><canvas id="trail" width="660" height="500"></canvas>${trailDots(first).map(dot=>`<button class="${dot.n===save.unlocked&&!save.completed[dot.n]&&save.settings.motion?'current':''}" style="left:${dot.x/3.3}%;top:${dot.y/2.5}%" data-action="level" data-value="${dot.n}" aria-label="${tr('第 {level} 关',{level:dot.n})}" ${dot.n>save.unlocked?'disabled':''}></button>`).join('')}</div><small>${trailDots(first).filter(d=>stageKind(d.n)).map(d=>d.n+' '+tr(stageNames[stageKind(d.n)])).join(' · ')}</small><p>${[first+4,first+9].map(n=>(save.adventure.stars.includes(n)?'★ ':'☆ ')+tr('第 {level} 关',{level:n})+' · '+tr(starGoal(n))).join('　')}</p><div class="chapter-nav"><button data-action="chapter-prev" ${levelPage === 0 ? "disabled" : ""}>${tr("上一章")}</button><b>${tr("第 {chapter} 章", { chapter: levelPage + 1 })}</b><button data-action="chapter-next" ${last === totalLevels() ? "disabled" : ""}>${tr("下一章")}</button></div><p>${tr(chapterInfo.name)} · ${tr("章节进度")} ${chapterInfo.done}/${chapterInfo.total}</p><p>${tr("通关后解锁下一关。选择关卡会开始一局新的游戏。")}</p>${chapterPicker}<div class="reward-panel"><b>${tr("章节奖励")}</b><p>${rewardText(chapterPrize(levelPage+1,catalog.manifest.chapterReward))}</p><small>${save.chapters[levelPage + 1] ? tr("已领取") : tr("完成本章全部关卡后自动领取。")}</small></div>`,
  );
  drawTrail($("#trail").getContext("2d"),0,0,660,500,first,save);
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
    ["festivals", "节日活动"],
  ]
    .map(
      ([action, title]) =>
        `<button data-action="${action}" class="${{ signin: "signin", activities: "tasks", event: "event" }[action] === tab ? "active" : ""}">${escapeText(tr(title))}</button>`,
    )
    .join("")}</div>`;
  let content = "";
  if (tab === "signin")
    content = `<p>${tr("连续签到 7 天领取一轮奖励，中断后从第 1 天重新开始。")}</p><div class="sign-grid">${SIGN_REWARDS.map((reward, index) => `<div class="${index === view.signIndex ? "current" : ""}"><b>${index<view.signIndex||index===view.signIndex&&view.signed?'✓ ':''}${tr("第 {day} 天", { day: index + 1 })}</b><small>${rewardText(reward)}</small></div>`).join("")}</div><button class="primary" data-action="claim-sign" ${view.signed ? "disabled" : ""}>${tr(view.signed ? "今日已签到" : "领取今日奖励")}</button>`;
  if (tab === "tasks")
    content = `<p>${tr("每天北京时间 00:00 更新；跨期未领的达标奖励自动补发。")}</p>${view.tasks.map(
      (task) => {
        const count =
            taskCount(view.daily, task),
          claimed = view.daily.claimed.includes(task.id);
        return `<div class="task-card"><b>${escapeText(tr(task.name))}</b><span>${Math.min(count, task.target)} / ${task.target}</span><progress max="${task.target}" value="${count}"></progress><small>${rewardText(task.reward)}</small><button class="secondary" data-action="${!claimed&&count<task.target?(task.metric==="challenges"?"daily":"play"):"claim-task"}" data-value="${task.id}" ${claimed?"disabled":""}>${tr(claimed ? "已领取" : count >= task.target ? "领取奖励" : "去完成")}</button></div>`;
      },
    ).join("")}`;
  if (tab === "event")
    content = `<p>${tr(view.event.metric==="challenges"?"本周完成不同日期挑战，可补玩过去日期，重复日期不累计。":"每周一开启新旅程。本周完成不同关卡，收集竹叶并领取奖励。")}</p><p class="event-count">❧ ${eventCount(view.weekly)} ${tr(view.event.metric==="challenges"?"个日期":"片竹叶")}</p><small>${tr("本期开始：{date}", { date: view.week })}<br>${tr("本期结束：{date} 00:00（北京时间）", {date: new Date(Date.parse(view.week) + 7 * 86400000).toISOString().slice(0,10)})}</small>${view.event.stages.map(
      (stage) => {
        const claimed = view.weekly.claimed.includes(stage.target);
        return `<div class="task-card"><b>${tr(view.event.metric==="challenges"?"完成 {count} 个日期挑战":"收集 {count} 片竹叶", { count: stage.target })}</b><small>${rewardText(stage.reward)}</small><button class="secondary" data-action="${!claimed&&eventCount(view.weekly)<stage.target?(view.event.metric==="challenges"?"daily":"levels"):"claim-event"}" data-value="${stage.target}" ${claimed?"disabled":""}>${tr(claimed ? "已领取" : eventCount(view.weekly) >= stage.target ? "领取奖励" : "去完成")}</button></div>`;
      },
    ).join("")}`;
  show(
    tr("奖励中心"),
    tabs + `<button class="secondary" data-action="claim-all">${tr("领取全部已达标奖励")}</button>` +
      `<button class="secondary compact" data-action="reward-history">${tr("查看补发与领奖记录")}</button>` +
      (lastReward
        ? `<p class="claim-receipt" role="status">✓ ${lastReward}</p>`
        : "") +
      content,
  );
  persist();
}
let activeFestivalId = null;
function showFestivals(id = activeFestivalId,skipGuide=false) {
 if(!skipGuide)return openGuide('festivals',()=>showFestivals(id,true));
  const views = festivalViews(save, gameNow());
  const v = views.find(v => v.config.id === id) || views.find(v => ['active','claim'].includes(v.status)) || views.find(v => v.status === 'upcoming') || views.at(-1);
  if (!v) { show(tr('节日活动'), `<p>${tr('暂无节日活动，敬请期待。')}</p>`); return; }
  activeFestivalId = v.config.id;
  const c = v.config, status = {upcoming:'活动预告',active:'活动进行中',claim:'结束领奖期',ended:'活动已结束'}[v.status];
  const name = escapeText(tr(c.name)), esc = value => escapeText(tr(value));
  const missionCards = v.missions.map(m => `<div class="task-card"><b>${esc(m.name)}</b><span>${m.value}/${m.target}${m.lanternTarget?` · ${tr('或灯阵 {value}/{target}',{value:m.lanternValue,target:m.lanternTarget})}`:''} · ${tr('灯笼 ×{count}',{count:m.amount})}</span><progress max="${m.target}" value="${Math.max(m.value,m.lanternTarget?m.target*m.lanternValue/m.lanternTarget:0)}"></progress><button class="secondary" data-action="festival-mission" data-value="${m.id}" ${!m.ready?'disabled':''}>${esc(m.claimed?'已领取':m.ready?'收取灯笼':'未达成')}</button></div>`).join('');
  const stageCards = v.stages.map((stage,i) => `<div class="task-card ${stage.claimed?'festival-lit':''}"><b>${stage.claimed?'✦':'◇'} ${esc(stage.name)} · ${Math.min(v.amount,stage.target)}/${stage.target}</b><small>${rewardText(stage.reward)}${i===v.stages.length-1?` · ${tr('永久纪念章：{name}',{name:esc(c.badge)})}`:''}</small><button class="secondary" data-action="festival-stage" data-value="${stage.id}" ${!stage.ready?'disabled':''}>${esc(stage.claimed?'已点亮':'点亮并领奖')}</button></div>`).join('');
  show(tr('节日活动'), `<section class="festival-hero"><canvas id="festival-scene" width="660" height="340" role="img" aria-label="${tr('已点亮 {count} 处灯景',{count:v.stages.filter(s=>s.claimed).length})}"></canvas><div><span>${esc(status)}</span><h3>${name}</h3><p>${esc(c.description)}</p><strong>${tr('灯笼 ×{count}',{count:v.amount})}</strong></div></section>
    <p>${tr('活动时间：{start} 至 {end}（北京时间）',{start:c.startsAt.slice(0,10)+' 00:00',end:c.endsAt.slice(0,10)+' 00:00'})}<br>${tr('领奖截止：{date} 00:00（北京时间）',{date:c.claimUntil.slice(0,10)})}</p>
    <p>${esc('本期累计任务；同一主线关卡或挑战日期只计一次，可重玩旧关、补玩旧日期。')}</p>
    <p>${esc('活动结束后不再累计。漏领的达标灯笼自动收取，领奖期后道具与纪念章自动补发。')}</p>
    ${!v.unlocked?`<p class="festival-lock">${tr('麻将路线完成 {count} 关后开启；灯阵可直接参与',{count:c.unlockClears})}</p>`:''}
    ${v.badge?`<p class="claim-receipt">✦ ${tr('已收藏：{name}',{name:esc(c.badge)})}</p>`:''}
    ${lastReward?`<p class="claim-receipt" role="status">${lastReward}</p>`:''}
    <button class="primary" data-action="lantern">${tr('玩灯阵寻路')}</button><p>${tr('麻将或灯阵任选一路达标，同一任务奖励只领一次。')}</p>
    ${v.status==='active'&&v.unlocked?`<div class="festival-routes"><button class="primary" data-action="play">${esc('去主线闯关')}</button><button class="secondary" data-action="daily">${esc('去每日挑战')}</button></div>`:''}
    <h3>${esc('点亮灯景')}</h3>${stageCards}<h3>${esc('收集灯笼')}</h3>${missionCards}
    <p class="subtle">${esc('时间以设备为准，离线活动进度仅保存在本机。')}</p>
    ${views.length>1?views.map(item=>`<button class="secondary" data-action="festival-select" data-value="${item.config.id}">${esc(item.config.name)}</button>`).join(''):''}
    <button class="secondary" data-action="event">${esc('返回周活动')}</button>`);
  const canvas = document.getElementById('festival-scene');
  drawFestival(canvas.getContext('2d'),0,0,660,340,v.stages.filter(s=>s.claimed).length,v.config.id);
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
  const unlocked=save.journey.frames.includes(profileDraft.frame);
  show(
    tr("个人资料"),
    `<button class="secondary" data-action="panorama">${tr(traveler(save).title)} · Lv.${traveler(save).level} · ${traveler(save).xp} XP ›</button><div class="profile-hero">${avatarHTML(profileDraft.avatar, profileDraft.frame)}<strong>${tr(AVATARS[profileDraft.avatar])}</strong><small>${tr(FRAMES[profileDraft.frame])} · ${tr(unlocked ? "可佩戴" : "试戴预览")}</small></div><label class="setting">${tr("昵称")}<input id="profile-name" maxlength="16" value="${escapeText(profileDraft.name)}"></label><p class="collection-heading">${tr("头像")} <small>12 / 12</small></p><div class="avatar-grid">${Object.entries(
      AVATARS,
    )
      .map(
        ([id, label]) =>
          `<button data-action="choose-avatar" data-value="${id}" class="${profileDraft.avatar === id ? "selected" : ""}" aria-pressed="${profileDraft.avatar===id}" aria-label="${tr(label)}">${avatarHTML(id, 'plain')}<span>${tr(label)}</span></button>`,
      )
      .join(
        "",
      )}</div><p class="collection-heading">${tr("头像框")} <small>${save.journey.frames.length} / ${Object.keys(FRAMES).length}</small></p><p class="subtle">${tr("点击试戴，保存后佩戴。未解锁的头像框也可以预览。")}</p><div class="frame-grid">${Object.entries(
      FRAMES,
    )
      .map(
        ([id, label]) =>
          `<button data-action="choose-frame" data-value="${id}" class="${profileDraft.frame === id ? "selected" : ""} ${save.journey.frames.includes(id)?'':'locked'}" aria-pressed="${profileDraft.frame===id}" aria-label="${tr(label)} · ${tr(save.journey.frames.includes(id)?'已拥有':'试戴预览')}">${avatarHTML(profileDraft.avatar,id)}<span>${tr(label)}</span><small>${tr(save.journey.frames.includes(id)?'已拥有':FRAME_HINTS[id])}</small></button>`,
      )
      .join(
        "",
      )}</div>${unlocked?'':`<p class="profile-locked">${tr(FRAME_HINTS[profileDraft.frame])} · ${tr("在成就中领取后可佩戴")}</p><button class="secondary" data-action="unlock-frame" data-value="${profileDraft.frame}">${tr("查看与前往")}</button>`}<button class="primary" data-action="save-profile" ${unlocked?'':'disabled'}>${tr("保存资料")}</button><p id="profile-note" class="subtle">${tr("资料随本机存档保存，无需登录。")}</p>`,
  );
}
function collectionGoalHTML(metric,receipt){
 if(receipt?.items?.length){
  const d=receipt.decks.at(-1),item=receipt.items[0];
  return `<div class="reward-panel"><b>${tr('已收录入画 · {name}',{name:receipt.items.map(i=>tr(i.name)).join(' · ')})}</b>
   ${d?`<p>${tr('已解锁牌面：{name}',{name:tr(d.name)})}</p><button class="primary" data-action="deck-equip" data-value="${d.id}" ${save.settings.deck===d.id?'disabled':''}>${tr(save.settings.deck===d.id?'使用中':'立即使用')}</button>`:deckGoalHTML()}
   <button class="secondary" data-action="collection-target" data-value="${item.id}">${tr('查看山水游记')}</button></div>`;
 }
 const goal=nextCollectible(save,metric);if(!goal)return '';
 return `<div class="reward-panel"><b>${tr(goal.ready?'新藏品待收录':'下一件旅途藏品')} · ${tr(goal.item.name)}</b><p>${tr(collectionMetricName(metric))} ${goal.route.value}/${goal.route.target}</p><button class="secondary" data-action="collection-target" data-value="${goal.item.id}">${tr(goal.ready?'收藏并摆放':'查看获取路线')}</button></div>`;
}
function deckGoalHTML(){
 const next=nextDeck(save),owned=DECKS.filter(d=>d.need>0&&deckOwned(save,d.id)).at(-1);
 return `${owned?`<p class="collection-caption">${tr('已解锁牌面：{name}',{name:tr(owned.name)})}</p>`:''}<p class="collection-caption">${next?tr('再收藏 {count} 件，解锁 {name}',{count:next.need-save.collection.claimed.length,name:tr(next.name)}):tr('全部牌面套装已解锁')}</p><button class="secondary" data-action="decks">${tr('查看与更换牌面')}</button>`;
}
// 独立小游戏只写 lantern 存档，不替换未完成的麻将对局。
let lanternHint = null, lanternFrame = 0, lanternFx = null;
function stopLanternPaint(){if(lanternFrame)cancelAnimationFrame(lanternFrame);lanternFrame=0;}
function lanternReduced(){return !save.settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;}
function paintLantern(v){
 const canvas=$('#lantern-art');if(!canvas)return;const fx=lanternFx,hint=lanternHint;
 const paint=now=>{lanternFrame=0;if(!canvas.isConnected||!modal.open)return;
  const active=drawLanternBoard(canvas.getContext('2d'),0,0,660,v,hint,{motion:fx,now,reduced:lanternReduced()});canvas.dataset.animating=String(active);
  if(active&&!document.hidden)lanternFrame=requestAnimationFrame(paint);
 };
 paint(performance.now());
}
function lanternGoalHTML(){
 const milestones=lanternMilestones(save),next=milestones.find(m=>!m.claimed);
 return `<div class="reward-panel"><b>${tr(next?'下一处灯景奖励':'巡灯人')}</b><p>${next?`${tr(next.name)} · ${next.value}/${next.target}`:tr('灯阵纪念章已收藏，可随时重玩刷新纪录。')}</p><button class="secondary" data-action="lantern-rewards">${tr(milestones.some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑')}</button></div>`;
}
function showLanternRewards(){
 show(tr('灯阵里程碑'),`<p>${tr('全年开放，不限时；按不同灯阵关卡计数，奖励永久保留。')}</p>${lanternMilestones(save).map(m=>`<div class="task-card"><b>${tr(m.name)}</b><span>${m.value}/${m.target} · ${m.reward?rewardText(m.reward):tr('永久纪念章')}</span><button class="secondary" data-action="lantern-claim" data-value="${m.id}" ${!m.ready?'disabled':''}>${tr(m.claimed?'已领取':m.ready?'领取奖励':'未达成')}</button></div>`).join('')}<button class="primary" data-action="lantern">${tr('继续灯阵')}</button>`);
}
function showPlayGarden(){
 show(tr('旅途小玩'),`<p>${tr('换一种方式，慢慢玩。无需门票，不消耗麻将道具。')}</p><button class="primary" data-action="lantern">${tr('灯阵寻路')} · ${Object.keys(save.lantern.completed).length}/20</button><p>${tr('旋转道路，把灯火送到每盏灯笼。')}</p>${lanternGoalHTML()}<button class="secondary" data-action="quests">${tr('机关游历')}</button><button class="secondary" data-action="collection">${tr('山水游记')}</button>`);
}
function showLanternLevels(){
 lanternFx=null;
 show(tr('灯阵寻路'),`<div class="lantern-heading"><span>${tr('新春灯庭')}</span><h3>${tr('二十处灯景')}</h3><p>${tr('已点亮 {count} / 20',{count:Object.keys(save.lantern.completed).length})}</p></div><div class="lantern-level-map">${LANTERN_LEVELS.map(l=>`<button data-action="lantern-level" data-value="${l.id}" class="${save.lantern.completed[l.id]?'lit':''} ${save.lantern.current===l.id?'current':''}" ${lanternUnlocked(save,l.id)?'':'disabled'}><span>${String(l.id).padStart(2,'0')}</span><small>${save.lantern.completed[l.id]?'✦':lanternUnlocked(save,l.id)?'◇':'·'}</small></button>`).join('')}</div><p class="lantern-rule">${tr('20 关 · 不限时 · 提示与撤销免费')}</p><button class="primary" data-action="lantern">${tr('继续灯阵')}</button>`);
 modal.classList.add('lantern-modal');
}
function showLantern(skipGuide=false){
 if(!lanternView(save).won)lanternReceipt=null;
 if(skipGuide!==true)return openGuide('lantern',()=>showLantern(true));
 startLantern(save);const v=lanternView(save),n=v.level.size,lit=v.level.goals.filter(i=>v.lit.has(i)).length;
 const buttons=v.masks.map((mask,i)=>`<button class="lantern-cell" data-action="lantern-turn" data-value="${i}" ${!mask||i===0||v.won?'disabled':''} aria-label="${tr('旋转道路：第 {row} 行，第 {col} 列',{row:Math.floor(i/n)+1,col:i%n+1})}"></button>`).join('');
 show(tr('灯阵寻路'),`<div class="lantern-heading"><span>${tr('新春灯庭')} · ${String(v.level.id).padStart(2,'0')} / 20</span><h3>${tr(v.won?'一庭灯火，皆为你亮':v.level.id<=4?'初灯 · 一线微光':v.level.id<=10?'曲径 · 灯影相逢':'深庭 · 万家灯火')}</h3></div>
 <div class="lantern-meters"><span><i>✦</i> ${tr('灯火')} <b>${lit} / ${v.level.goals.length}</b></span><span>${tr('旋转')} <b>${v.moves}</b></span></div>
 <div class="lantern-board"><canvas id="lantern-art" width="660" height="660" role="img" aria-label="${tr('灯阵寻路')}"></canvas><div class="lantern-cells" style="grid-template-columns:repeat(${n},1fr)">${buttons}</div></div>
 <p class="lantern-status" role="status">${lanternHint&&!v.won?tr('白框道路再顺时针转 {count} 次，对准虚线方向。',{count:lanternHint.rotations}):tr(v.won?'灯火相连，画卷亮了！':'轻点转动石板，让灯火沿路相连。')}</p>
 ${v.won?`<button class="primary lantern-next" data-action="${v.level.id<20?'lantern-next':'lantern-levels'}">${tr(v.level.id<20?'下一处灯景':'二十关圆满 · 巡灯人')} →</button>${festivalViews(save,gameNow()).some(f=>f.status==='active'||f.status==='claim')?`<button class="lantern-event" data-action="festivals">${tr('查看灯会奖励')}</button>`:''}`:`<div class="lantern-tools"><button class="secondary" data-action="lantern-hint"><span aria-hidden="true">☼</span> ${tr('免费提示')}</button><button class="secondary" data-action="lantern-undo" ${v.undo?'':'disabled'}><span aria-hidden="true">↶</span> ${tr('撤销')}</button></div>`}
 ${save.lantern.completed[v.level.id]?`<p class="lantern-foot">${tr('最佳 {moves} 次旋转 · 累计通关 {clears} 次',save.lantern.completed[v.level.id])}</p>`:''}
 ${v.won?lanternGoalHTML():`<button class="lantern-event" data-action="lantern-rewards">${tr('灯阵里程碑')}</button>`}
 ${v.won?collectionGoalHTML('lantern',lanternReceipt):''}
 <nav class="lantern-nav"><button data-action="lantern-levels">${tr('选择灯阵')}</button><button data-action="lantern-restart">${tr('重玩本关')}</button><button data-action="play-garden">${tr('返回小玩')}</button></nav><p class="lantern-foot">${tr('不限时 · 不消耗道具 · 自动保存')}</p>`);
 modal.classList.add('lantern-modal');paintLantern(v);persist();
}
function changeLantern(fn,index=-1,direction=1){
 const now=performance.now();if(lanternFx&&!lanternReduced()&&now-lanternFx.start<220)return;
 const before=lanternView(save),focus=document.activeElement?.classList.contains('lantern-cell')?document.activeElement.dataset.value:null;
 const count=save.collection.claimed.length;if(!fn())return;const after=lanternView(save);lanternReceipt=after.won?gainsSince(save,count):null;lanternFx=createLanternMotion(before,after,now,{index,direction,reduced:lanternReduced()});showLantern();
 if(focus!==null&&!after.won)document.querySelector(`.lantern-cell[data-value="${focus}"]`)?.focus({preventScroll:true});
 sound(after.won||after.lit.size>before.lit.size);if(!before.won&&after.won)updateHomeText();
}
function showCollection(skipGuide=false){

 const court=save.collection.court,items=COLLECTIBLES.filter(c=>c.court===court);
 show(tr('山水游记'),`<button class="primary" data-action="panorama">${tr("山河拼图")} ›</button><button data-action="album" class="secondary">${tr('收藏图鉴')} ›</button><p>${tr('闯关收集风物，自动绘入画卷。收起也算收藏，换牌面不消耗藏品。')}</p>${save.settings.deck==='opera'?`<canvas id="opera-gallery-banner" width="720" height="300" aria-label="${tr('生旦净丑')}"></canvas><p class="opera-caption">${tr('梨园雅集 · 生旦净丑')}</p>`:''}<div class="collection-tabs"><button class="secondary" data-action="decks">${tr('牌面套装')}</button><button class="secondary" data-action="quests">${tr('机关游历')}</button><button class="secondary" data-action="themes">${tr('牌桌背景')}</button></div><div class="court-tabs">${COURTS.map((name,i)=>`<button data-action="court-select" data-value="${i}" class="${i===court?'selected':''}">${tr(name)}</button>`).join('')}</div><canvas id="court-art" width="720" height="480" aria-label="${tr(COURTS[court])}"></canvas><p class="collection-caption">${tr('藏品')+' '+save.collection.claimed.length+'/'+COLLECTIBLES.length}</p>${deckGoalHTML()}<div class="treasure-grid">${items.map(item=>{const {owned,ready,routes}=collectibleProgress(save,item),placed=save.collection.placed.includes(item.id);return `<article class="treasure-card ${owned?'owned':''}"><canvas width="120" height="120" data-treasure-art="${COLLECTIBLES.indexOf(item)}" aria-label="${tr(item.name)}"></canvas><b>${tr(item.name)}</b><small>${routes.map(r=>`${tr(collectionMetricName(r.metric))} ${r.value}/${r.target}`).join(' '+tr('或')+' ')}</small>${owned||ready?`<button class="secondary" data-action="${owned?'treasure-place':'treasure-claim'}" data-value="${item.id}">${tr(owned?(placed?'收起':'摆放'):'收藏并摆放')}</button>`:routes.map(r=>`<button class="secondary" data-action="treasure-go" data-value="${item.id}" data-route="${r.metric}">${tr('前往：{name}',{name:tr(({main:'主线闯关',daily:'每日挑战',album:'每日挑战·同月',quest:'机关游历',lantern:'灯阵寻路'})[r.metric])})}</button>`).join('')}</article>`;}).join('')}</div><p class="subtle">${tr('藏品永久保留，不消耗道具；摆放与收起可随时切换。')}</p>`);
 if($('#opera-gallery-banner'))drawOperaBanner($('#opera-gallery-banner').getContext('2d'),0,0,720,300);
 drawCourt($('#court-art').getContext('2d'),0,0,720,480,court,save.collection.placed);
 document.querySelectorAll('[data-treasure-art]').forEach(c=>drawTreasure(c.getContext('2d'),+c.dataset.treasureArt,0,0,120));
}
function showDecks(skipGuide=false,focus=null){
 if(save.collection.deckSeen!==save.collection.claimed.length){save.collection.deckSeen=save.collection.claimed.length;persist();}

 const order=deckOrder(save,dayKey(gameNow())),featured=order[1];
 focus=focus||wishDeck(save)?.id;
 if(focus)order.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus));
 show(tr('换牌面'),`<p>${tr('点选样张，可换牌或试玩')}</p>${order.map(d=>{
   const owned=deckOwned(save,d.id),selected=save.settings.deck===d.id&&!(screen==='game'&&mainStage(state)==='opera'&&!state.customDeck&&state.status==='playing');
   const active=d===order[0],n=save.collection.claimed.length;
   const status=owned?tr(selected?'使用中':'已解锁'):tr('藏品')+' '+n+'/'+d.need;
   const faces=d.id==='opera'?[0,3,6,10]:[0,4,7,13];
   return `<article class="deck-card">
   <button class="swatch ${active?'current':''}" data-action="focus-deck" data-value="${d.id}" aria-expanded="${active}">
   <span><b>${tr(d.id==='opera'?'京剧 · 梨园雅集':d.name)}</b><small>${selected?'✓ ':''}${status}${d===featured?' · '+tr('今日推荐'):''}</small><progress max="${d.need||1}" value="${owned?d.need||1:n}"></progress></span>
   <span class="deck-samples">${faces.map(i=>`<img src="${faceImage(FACES[i],d.id==='classic'?save.settings.face:d.id,edgeFor(save,d.id))}" alt="">`).join('')}</span></button>
   ${active?`<button class="primary" data-action="${owned?'deck-equip':'routes'}" data-value="${d.id}" ${selected?'disabled':''}>${tr(selected?'使用中':owned?'使用这套牌面':'去收集')}</button>
   ${!owned||save.collection.wish===d.id?`<button class="secondary" data-action="wish" data-value="${d.id}">${tr(save.collection.wish===d.id?'取消心愿':'设为心愿')} · ${tr(d.name)}</button>`:''}
   <button class="secondary" data-action="try-deck" data-kind="${d.id==='opera'?4:0}" data-value="${d.id}">${tr('免费试玩')}</button>
   <button class="secondary" data-action="deck-preview" data-value="${d.id}">${tr('查看牌谱')} · ${printView(save,d.id).count}/18</button>`:''}</article>`;
 }).join('')}`);
}
function showRoutes(id){
 const d=DECKS.find(t=>t.id===id);if(!d)return;
 show(tr(d.id==='opera'?'京剧 · 梨园雅集':d.name),`<b>${deckProgress(save,d,tr)}</b><p>${tr('各条路线可以混着玩。同一风物只算一次，达标自动获得。')}</p>
 ${id==='opera'?`<p>${tr('只玩主线到第 20 关，或只玩灯阵到第 12 关，都能集齐 6 件。')}</p>`:''}${routesFor(save).map((g,i)=>`<button class="${i?'secondary':'primary'}" data-action="treasure-go" data-value="${g.item.id}" data-route="${g.route.metric}">${routeLabel(g,tr)}</button>`).join('')}
 <button class="secondary" data-action="collection">${tr('山水游记')}</button><button class="secondary" data-action="decks">${tr('返回牌面套装')}</button>`);
}
function showTrial(){
 const d=DECKS.find(t=>t.id===trial.id),owned=deckOwned(save,d.id),selected=save.settings.deck===d.id;
 const chips=trial.faces.map((f,i)=>{
   const v=trialTile(trial,i),matched=trial.matched.includes(i);
   const image=v.hidden?`<span aria-label="${tr('雾牌')}">?</span>`:`<img src="${faceImage(f,d.id==='classic'?save.settings.face:d.id)}" alt="${deckFaceName(f,d.id,save.settings.language)}">`;
   return `<button data-action="trial-pick" data-value="${i}" aria-pressed="${trial.selected===i}" class="${matched?'paired':v.hidden?'fog':v.blocked?'frozen':''}" ${matched||v.blocked?'disabled':''}>${image}${v.mark?`<b>${tr(v.mark)}</b>`:''}</button>`;
 }).join('');
 if(trial.secret){
   show(tr('夜市寻灯'),`<p>${tr(TRIALS[1].tip)}</p>${trial.matched.length===8?
    `<p>${tr(save.voyage.stamps.includes('secret-'+trial.secret)?'已收入印章册':'本期已结束')}</p><button class="primary" data-action="rewards">${tr('活动奖励')}</button>`:
    `<div class="tile-trial">${chips}</div>`}`);
   return;
 }
 show(tr('免费试玩')+' · '+tr(d.name),`<p>${trial.kind===4?tr(TRIALS[4].name)+" · ":""}${tr(TRIALS[trial.kind].tip)}</p>
 ${trial.matched.length===8?`<p>${tr('配对完成')}</p><button class="secondary" data-action="try-deck" data-kind="${trial.kind}" data-value="${d.id}">${tr('再玩一次')}</button>`:`<div class="tile-trial">${chips}</div>`}
 <p>${deckProgress(save,d,tr)}</p>${selected?'':`<button class="primary" data-action="${owned?'deck-equip':'routes'}" data-value="${d.id}">${tr(owned?'使用这套牌面':'去收集')}</button>`}
 <p>${tr('试试其他玩法')}</p>${TRIALS.map((m,i)=>trial.kind===i||m.deck&&m.deck!==d.id?'':`<button class="secondary" data-action="try-deck" data-value="${d.id}" data-kind="${i}">${tr(m.name)}</button>`).join('')}
 ${trial.kind?`<p>${tr('试玩不影响进度和道具。')}</p>`:''}<button class="secondary" data-action="decks">${tr('返回牌面套装')}</button>`);
}
function showMore(){
  show(tr('更多'),moreLinks(save).map(row=>`<button class="more-row" data-action="${browserAction(row.action)}">${tr(row.name)}<small>${tr(row.detail)}　›</small></button>`).join(''));
  modal.classList.add('more-sheet');
}
let hubTab=0,albumRows=[];
function hubNav(labels,action){
 return `<div class="hub-tabs">${labels.map((name,i)=>`<button aria-pressed="${hubTab===i}" data-action="${action}" data-value="${i}">${tr(name)}</button>`).join('')}</div>`;
}
function riverLink(title=tr('灯河夜游')){
 const v=riverView(save,tr);
 return `<button class="secondary" data-action="river">${title} · ${v.count}/10<br><small>${v.hint} ›</small></button>`;
}
function showRewards(message='',tab=hubTab){
 hubTab=tab;
 const {count,cards}=rewardCards(save,gameNow(),tab,tr,r=>rewardText(r));
 const claim=`<button class="primary claim-travel" data-action="claim-all" ${count?'':'disabled'}>${count?tr('领取全部已达标奖励')+' · '+count:tr('暂无待领奖励')}</button>`;
 show(tr('活动奖励'),hubNav(REWARD_TABS,'reward-tab')+(message?`<p role="status">${message}</p>`:'')+(tab===0?claim+((save.voyage.river?.length||0)<10?riverLink():''):tab===2?riverLink():'')+cards.map((item,i)=>
  `<button class="travel-card" data-action="${item.month?'view-month':browserAction(item.action)}" data-value="${item.month||''}" aria-label="${escapeText(item.title+' '+item.detail)}"><canvas data-card="${i}" width="660" height="184"></canvas></button>`).join('')+(tab===0?`<p>${streakText(save,tr)}</p><small>${tr('主线首胜连续 3、5、10 关各开一次宝箱。满盘会中断，已获奖励保留。')}</small>`:''));
 document.querySelectorAll('[data-card]').forEach(c=>drawTravelCard(c.getContext('2d'),0,0,660,184,cards[+c.dataset.card]));
}
function showAlbum(tab=0){
 hubTab=tab;albumRows=albumEntries(save,gameNow(),tab,tr);
 const desc=tab===0?tr('选择画卷，查看风物与获取路线'):tab===2?tr('集齐生旦净丑四枚戏印')+' · '+tr('梨园流光'):'';
 show(tr('收藏图鉴'),hubNav(ALBUM_TABS,'album-tab')+(tab===0?riverLink():'')+`<p>${desc}</p>`+albumRows.map((v,i)=>{
  const art=v.theme?`<i style="display:block;background:${v.color};border-radius:9px;width:40px;height:40px"></i>`:v.deck?`<img alt="" src="${faceImage('dot1',v.deck==='classic'?save.settings.face:v.deck)}">`:v.avatar||v.frame?avatarHTML(v.avatar||save.localProfile.avatar,v.frame||'plain'):v.treasure!==undefined?`<canvas width="120" height="120" data-sample="${v.treasure}"></canvas>`:v.owned?'印':'◇';
  return `<button class="album-item" data-action="album-open" data-value="${i}"><span class="${v.owned||v.preview?'':'unseen'}">${art}</span><span>${escapeText(v.title)}<small>${escapeText(v.detail)}</small></span>${v.owned?'✓':''} ›</button>`;
 }).join(''));
 document.querySelectorAll('[data-sample]').forEach(c=>drawTreasure(c.getContext('2d'),+c.dataset.sample,0,0,120));
}
function visitAlbum(i){
 const item=albumRows[i];if(!item)return;
 if(item.court!==undefined){save.collection.court=item.court;persist();showCollection();return;}
 if(item.page!==undefined){levelPage=item.page;showLevels();return;}
 if(item.event)return showFestivals(item.event);
 if(item.deck)return previewDeck(item.deck);
 if(item.avatar||item.frame){
  profileDraft={...save.localProfile,...(item.avatar?{avatar:item.avatar}:{frame:item.frame})};
  renderPlayerProfile();return;
 }
 actions[browserAction(item.action)]?.();
}
function previewDeck(id){
 const d=DECKS.find(d=>d.id===id);if(!d)return;
 const v=printView(save,id),style=id==='classic'?save.settings.face:id;
 const {goal,route}=albumGoal(save,id,tr);
 const edges=EDGES.map((name,i)=>`<button data-action="choose-edge" data-value="${id}" data-edge="${i}" aria-pressed="${v.edge===i}" ${!v.owned||i>v.tier?'disabled':''}><img alt="" src="${faceImage('dot1',style,i)}">${tr(name)}<small>${v.edge===i?'✓':i>v.tier?v.count+'/'+i*6:tr(v.owned?'使用':'待解锁')}</small></button>`).join('');
 const routeHTML=v.owned&&v.next&&v.next<=save.unlocked&&save.settings.deck===id?
   `<button class="primary" data-action="level" data-value="${v.next}">${tr('去第 {n} 关补图',{n:v.next})}</button>`:`<p>${route}</p>`;
 const action=!v.owned?`<button class="primary" data-action="routes" data-value="${id}">${tr('去收集')}</button>`:save.settings.deck!==id?`<button class="primary" data-action="deck-equip" data-value="${id}">${tr('使用这套牌面')}</button>`:'';
 show(tr(d.name)+' · '+tr('牌谱')+' '+v.count+'/18',`<p>${goal}${v.owned&&v.tier?' · '+tr('点牌边切换'):''}</p><div class="print-edges">${edges}</div><p>${tr('通关收录一张本局缺图，重玩也算。登高另赠当期牌图。')}</p>${routeHTML}${action}${id==='opera'?`<p>${tr('生旦净丑，各有风华。人物、行头与乐器，同赏一台好戏。')}</p>`:''}<div class="deck-full">${FACES.map((face,index)=>`<div class="${v.found.includes(face)?'collected':''}">${id==='opera'?`<span class="opera-category">${tr(OPERA_GROUPS[index])}</span>`:''}<img src="${faceImage(face,style,v.edge)}" alt="${id==='classic'?faceName(face,save.settings.language):deckFaceName(face,id,save.settings.language)}"><small>${id==='classic'?faceName(face,save.settings.language):deckFaceName(face,id,save.settings.language)}</small></div>`).join('')}</div><button class="secondary" data-action="decks">${tr('返回牌面套装')}</button>`);
}
function showQuests(skipGuide=false){
 if(skipGuide!==true)return openGuide('quests',()=>showQuests(true));
 const unfinished=save.questGame&&save.questGame.status!=='won'?save.questGame:null;
 show(tr('机关游历'),`<p>${tr('24 处小景：金钥开锁、花露催花，再试组合机关。')}</p><p>${tr('完成 3 个主线关卡后开启；游历进度独立保存。')}</p>${unfinished?`<button class="primary" data-action="quest-select" data-value="${unfinished.questId}">${tr('继续游历第 {level} 关',{level:unfinished.questId})}</button>`:''}<div class="quest-grid">${QUEST_TITLES.map((name,i)=>`<button data-action="quest-select" data-value="${i+1}" ${questUnlocked(save,i+1)?'':'disabled'}><span>${save.collection.quests[i+1]?'✓ ':''}${i+1}</span><b>${tr(name)}</b><small>${tr(questKind(i+1)==='lock'?'金钥':questKind(i+1)==='bloom'?'花苞':'组合')}</small></button>`).join('')}</div><button class="secondary" data-action="play">${tr('去主线闯关')}</button><button class="secondary" data-action="collection">${tr('查看旅途藏品')}</button>`);
}
function questIntro(n){
 const legacy=legacyQuest(save,n);
 if(!questUnlocked(save,n))return;
 show(tr(QUEST_TITLES[n-1]),`<div class="quest-guide-art" aria-hidden="true"><span>${questKind(n)==='bloom'?'◈':'⚿'}</span><i>→</i><span>${questKind(n)==='bloom'?'❀':'◇'}</span></div><p>${tr(questGuide(n,legacy))}</p><p>${tr('解开机关后，仍需清空所有牌。机关关可提示、撤销和免费复活，不使用洗牌。')}</p><button class="primary" data-action="quest-begin" data-value="${n}">${tr(legacy?'继续原局':'进入游历')}</button>${legacy?`<button class="secondary" data-action="quest-upgrade" data-value="${n}">${tr('换新版重新挑战')}</button>`:''}`);
}
async function startQuest(n,confirmed=false,upgrade=false){
 if(upgrade&&!legacyQuest(save,n))return;
 if(!questUnlocked(save,n)||busy||loading)return;
 const old=save.questGame;
 if(old&&old.status!=='won'&&(old.questId!==n||upgrade)&&!confirmed){show(tr('替换未完游历？'),`<p>${tr('当前游历将被替换，主线和每日挑战残局保留。')}</p><button class="primary" data-action="${upgrade?'quest-upgrade-confirm':'quest-confirm'}" data-value="${n}">${tr('确认换关')}</button><button class="secondary" data-action="quests">${tr('返回')}</button>`);return;}
 tickClock();persist();state=!upgrade&&old?.questId===n&&old.status!=='won'?old:questGame(n);save.questGame=state;await start(null,true);feedback(legacyQuest(save,n)?tr('继续原局'):tr(questGuide(n)));
}

function showGarden(){
  const days=save.retention.gardenDays,claimed=save.journey.claimed.includes('garden-7');
  const panda=save.journey.frames.includes('panda');
  show(tr('七日游历'),`<canvas id="garden-art" width="660" height="348" aria-label="${tr('七日足迹')}"></canvas><p class="garden-count">${tr('累计 {count} 天留下足迹',{count:days.length})}</p><p class="garden-copy">${tr('任意一天完成一局主线、游历或每日挑战，点亮一景。无需连续，错过不会清零。')}</p><p>${tr('赢满七天，领取云游熊猫头像框')}</p>${days.length===7?`<button class="primary" data-action="equip-reward" data-kind="frame" data-value="panda">${tr(panda?'使用这枚头像框':'领取并使用')}</button>`:''}<div class="garden-days">${Array.from({length:7},(_,i)=>`<span class="${i<days.length?'grown':''}">${i<days.length?'❧':'○'} ${i+1}</span>`).join('')}</div>${days.length===7?`<button class="primary" data-action="claim-achievement" data-value="garden-7" ${claimed?'disabled':''}>${tr(claimed?'已领取':'领取七日成园纪念章')}</button>`:`<button class="primary" data-action="play">${tr('开始一局，留下一景')}</button>`}<p class="subtle">${tr('每日建议，任选一种牌局赢一局即可')}</p>${journeySteps(save,tr).map(v=>`<p>${v.done?'✓':'◇'} ${v.day} · ${v.title} · ${v.detail}</p>`).join('')}`);
  const canvas=$('#garden-art'),ctx=canvas.getContext('2d');drawGarden(ctx,0,0,660,348,days.length);
}
function showPlayNotes(){
  const v=playNotes(save);
  show(tr('游玩小记'),`<p>${tr('只保存在本机，从本次更新开始记录。')}</p><div class="results"><div><small>${tr('开始局数')}</small><strong>${v.starts}</strong></div><div><small>${tr('完成局数')}</small><strong>${v.wins}</strong></div><div><small>${tr('托盘满次数')}</small><strong>${v.losses}</strong></div></div><p>${tr('道具消耗次数')} ${v.tools} · ${tr('完成局平均用时')} ${time(v.wins?v.seconds/v.wins:0)}</p>${v.usage?`<p>${tr('提示')} ${v.usage.hint} · ${tr('撤销')} ${v.usage.undo} · ${tr('洗牌')} ${v.usage.shuffle}</p>`:''}${v.hardest.map(r=>`<div class="task-card"><b>${r.id==='daily'?tr('每日挑战'):r.id.startsWith('quest-')?tr('游历第 {level} 关',{level:r.id.slice(6)}):tr('第 {level} 关',{level:r.id.slice(5)})}</b><small>${tr('托盘满次数')} ${r.losses} · ${tr('完成局数')} ${r.wins}</small></div>`).join('')}<button class="secondary" data-action="garden">${tr('七日足迹')}</button>`);
}
function showPlayerProfile() {
  profileDraft = copy(save.localProfile);
  renderPlayerProfile();
}
function showAchievements() {
  show(tr("成就与收藏"), `<button class="secondary" data-action="garden">${tr("七日足迹")}</button>${monthlyBadges()}<button class="secondary" data-action="claim-all">${tr("领取全部已达标奖励")}</button><p>${tr("慢慢积累，解锁属于你的牌桌。奖励领取后永久保留。")}</p>${orderedAchievements(save).map(item => {
    const value = achievementValue(save, item), claimed = save.journey.claimed.includes(item.id);
    const prize = item.reward ? rewardText(item.reward) : tr(prizeName(item));
    return `<div class="task-card"><b>${tr(item.name)}</b><small>${tr("成就目标 · {metric} {count}", { metric: tr(metricName(item.metric)), count: item.target })}</small><progress max="${item.target}" value="${Math.min(value, item.target)}"></progress><small>${Math.min(value, item.target)} / ${item.target} · ${prize}</small><button class="secondary" data-action="claim-achievement" data-value="${item.id}" ${claimed || value < item.target ? "disabled" : ""}>${tr(claimed ? "已领取" : value >= item.target ? "领取奖励" : "去完成")}</button></div>`;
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
  const goal=dailyGoal(today),unfinished=save.dailyGame?.status!=='won'&&save.dailyGame?.dailyDate;
  const choice=`<p>${dailyLabel(dailyTier(save,today),tr)} · ${tr('首胜得花笺、提示和撤销')}</p>
    ${unfinished&&unfinished!==today?`<button class="secondary" data-action="daily-date" data-value="${unfinished}">${tr("继续未完挑战")} · ${unfinished}</button>`:''}
    <button class="primary" data-action="daily-date" data-value="${today}">${tr(unfinished===today?"继续未完挑战":save.journey.daily[today]?"重玩今日挑战":"开始今日挑战")}</button>`;
  const [year, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate(), offset = (new Date(month + '-01T00:00:00Z').getUTCDay() + 6) % 7;
  const days = Array.from({length: count}, (_, i) => month + '-' + String(i + 1).padStart(2, '0'));
  show(tr("每日挑战"), `<p>${tr("本月花笺 {n}/16 · 每个日期首胜得一枚，可补玩",{n:Math.min(16,albumCount(save,month))})}</p>${lastReward ? `<p class="claim-receipt" role="status">✓ ${lastReward}</p>` : ""}<div class="chapter-nav"><button data-action="month-prev" ${month <= '2020-01' ? "disabled" : ""}>${tr("上个月")}</button><b>${month}</b><button data-action="month-next" ${month >= today.slice(0, 7) ? "disabled" : ""}>${tr("下个月")}</button></div><p>${tr("每天一局固定牌阵，可补玩本月和过去的挑战。每个日期首次完成奖励一次，与主线分别保存。")}</p><p>${tr("今日印章目标")}：${tr(goal.description)}<br>${tr("额外目标不影响通关奖励；每个日期最多一枚印章。")}</p>${choice}<div class="calendar-grid">${['一','二','三','四','五','六','日'].map((s,i) => `<small>${save.settings.language === 'en' ? ['M','T','W','T','F','S','S'][i] : s}</small>`).join('')}${'<span></span>'.repeat(offset)}${days.map(date => `<button data-action="daily-date" data-value="${date}" class="${date === today ? "current" : ""}" ${date > today ? "disabled" : ""} aria-label="${date}${save.journey.daily[date] ? ' ✓' : ''}">${+date.slice(-2)}${save.journey.daily[date] ? `<small>${save.journey.daily[date].stamp?'✦':'✓'}</small>` : ''}</button>`).join('')}</div><p>${tr("本月完成 {count} 天", { count: days.filter(d => save.journey.daily[d]).length })}</p><p class="subtle">${tr("挑战计入配对、连击和日期挑战任务；主线任务仅计主线。活动按本期目标统计，日期以北京时间为准。")}</p>${monthlyPanel(month)}`);
}
async function startDaily(date, confirmed = false) {
  if (!validDate(date) || date > dayKey(gameNow())) return;
  persist();
  if (!confirmed && save.dailyGame && save.dailyGame.status !== 'won' && save.dailyGame.dailyDate !== date) {
    pendingDailyDate = date;
    show(tr("更换挑战？"), `<p>${tr("会替换尚未完成的每日挑战，主线牌局不受影响。")}</p><button class="primary" data-action="confirm-daily">${tr("开始新挑战")}</button><button class="secondary" data-action="close">${tr("取消")}</button>`);
    return;
  }
  state = save.dailyGame?.dailyDate === date && save.dailyGame.status !== 'won' ? save.dailyGame : dailyGame(date, gameNow(),dailyTier(save,date));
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
  pendingGuideId = id;
  pendingGuideAction = next;
  show(tr(guide.title), `<p>${tr(guide.text)}</p><button class="primary" data-action="guide-done">${tr("知道了，继续")}</button><button class="secondary" data-action="guide-done">${tr("跳过说明")}</button>`);
}
function showGuideList() {
  show(tr("功能说明"), Object.values(GUIDE_CONFIG).map(guide => `<div class="task-card"><b>${tr(guide.title)}</b><p>${tr(guide.text)}</p></div>`).join(''));
}
function showCampaign() {
  const campaign = campaignView(save, totalLevels());
  if (!campaign.complete) return start();
  show(tr("主线已全部完成"), `<p class="victory">${tr("圆满")}</p><p>${tr("已完成当前全部 {count} 关。新关卡加入后，会从下一关继续。", {count: totalLevels()})}</p><button class="primary" data-action="daily">${tr("继续每日挑战")}</button><button class="secondary" data-action="levels">${tr("重玩关卡，刷新纪录")}</button><button class="secondary" data-action="achievements">${tr("查看成就与收藏")}</button><button class="secondary" data-action="home">${tr("返回首页")}</button>`);
}
function showSupplies() {
  const view = activityView(save, gameNow());
  const tasks = view.tasks.filter(task => !view.daily.claimed.includes(task.id) && taskCount(view.daily, task) >= task.target).length;
  const events = view.event.stages.filter(stage => !view.weekly.claimed.includes(stage.target) && eventCount(view.weekly) >= stage.target).length;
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
  return `<div class="monthly-targets"><b>${tr("月度挑战目标")}</b>${view.stages.map(stage => `<div class="task-card"><b>${stage.id === 'full' ? tr("完成全月 {count} 天", {count: view.days}) : tr("完成 {count} 天挑战", {count: stage.target})}</b><progress max="${stage.target}" value="${Math.min(view.count, stage.target)}"></progress><small>${Math.min(view.count, stage.target)} / ${stage.target} · ${rewardText(stage.reward)}${stage.id === 'full' ? ' · ' + tr("月度纪念章") : ''}</small><button class="secondary" data-action="claim-month" data-value="${stage.id}" ${stage.claimed || view.count < stage.target ? 'disabled' : ''}>${tr(stage.claimed ? "已领取" : view.count >= stage.target ? "领取奖励" : "去完成")}</button></div>`).join('')}<button class="secondary" data-action="month-history">${tr("其他月份与奖励")}</button></div>`;
}
function monthlyBadges() {
  const months = Object.entries(save.lifecycle.months).filter(([, claims]) => claims.includes('full')).map(([month]) => month).sort().reverse();
  return `<div class="reward-panel"><b>${tr("月度纪念章")} · ${months.length}</b>${months.length ? `<div class="month-badges">${months.map(month => `<button data-action="view-month" data-value="${month}" aria-label="${month}">✧<small>${month}</small></button>`).join('')}</div>` : `<p>${tr("完成一个月的全部挑战并领取奖励，获得该月纪念章。")}</p>`}</div>`;
}
function showMonthHistory() {
  const months = [...new Set([dayKey(gameNow()).slice(0,7), ...Object.keys(save.journey.daily).map(date => date.slice(0,7))])].sort().reverse();
  show(tr("月度挑战奖励"), `<p>${tr("补玩过去日期仍计入对应月份；已达标月度奖励可以之后领取。")}</p>${months.map(month => { const view = monthView(save, month, gameNow()); const ready = view.stages.filter(s => !s.claimed && view.count >= s.target).length; return `<button class="secondary" data-action="view-month" data-value="${month}">${month} · ${view.count} / ${view.days}${ready ? ' · ' + tr("{count} 项可领取", {count: ready}) : ''}</button>`; }).join('')}`);
}

function showVoyage(id,index){
  const {title,rows}=voyagePanel(save,gameNow(),id,tr,index);
  const markup=rows.map(row=>{
    if(row.text!==undefined)return `<p>${escapeText(row.text)}</p>`;
    if(row.samples)return `<div class="deck-samples">${row.faces.map(face=>`<img src="${faceImage(face,row.samples,edgeFor(save,row.samples))}" alt="${deckFaceName(face,row.samples,save.settings.language)}">`).join('')}</div>`;
    if(row.climb)return `<progress max="10" value="${row.climb.value}"></progress><p>${row.climb.detail}</p><small>${row.climb.stops.map(s=>(s.done?'✓ ':s.n+' ')+s.name).join(' · ')}</small>`;
    if(row.river||row.panorama||row.cast)return `<canvas id="travel-art" width="660" height="380" aria-label="${title}"></canvas>`;
    if(row.card)return `<progress max="${row.card.total}" value="${row.card.value}"></progress><b> ${row.card.value}/${row.card.total}</b>`;
    const equip=row.go==='wear-frame';
    return `<button class="${row.primary?'primary':'secondary'}" data-action="${equip?'equip-reward':row.go}" data-kind="frame" data-value="${row.value??''}" ${row.disabled?'disabled':''}>${escapeText(row.label)}</button>`;
  }).join('');
  show(title,markup);
  const art=document.getElementById('travel-art');
  if(!art)return;
  const row=rows.find(v=>v.river||v.panorama||v.cast);
  const animate=save.settings.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last=-100;
  const paint=now=>{
    if(!art.isConnected||!modal.open)return;
    if(now-last>48){
      if(row.river)drawRiver(art.getContext('2d'),0,0,660,380,row.river.count,now);
      else drawJourneyArt(art.getContext('2d'),0,0,660,380,row,now);last=now;}
    if(animate)requestAnimationFrame(paint);
  };
  paint(0);
}
const actions = {
  secret:()=>{trial=secretBoard(save,gameNow());if(trial)showTrial();else showRewards('',0);},
  panorama:()=>showVoyage('panorama'),
  climb:()=>showVoyage('climb'),
  hunt:()=>showVoyage('hunt'),
  show:()=>showVoyage('show'),
  fortune:()=>showVoyage('fortune'),
  scene:b=>showVoyage('panorama',+b.dataset.value),
  river:()=>showVoyage('river'),
  'river-level':b=>{
    const target=+b.dataset.value,g=save.game,goal=riverGoal(g);
    return start(g?.level===target&&g.status==='playing'&&goal&&!goal.miss?null:target);
  },
  'wear-river':b=>{if(wearRiver(save,!!+b.dataset.value)){persist();home();}},
  'wear-scene':b=>{if(selectScene(save,+b.dataset.value)){persist();home();}},
  debug: showDebug,
  "debug-inventory": adjustDebugInventory,
  "debug-complete": finishDebugGame,
  "debug-opera": () => {
    if (!DEBUG || !debugUnlockDeck(save, 'opera', location.hostname)) return;
    persist(); applyTheme(); updateHomeText();
    if (screen === 'game') render();
    showDecks();
  },
  'play-garden':showPlayGarden,
  lantern:()=>{lanternHint=null;lanternFx=null;showLantern();},
  'lantern-rewards':showLanternRewards,
  'lantern-claim':b=>{if(!lanternMilestones(save).some(m=>m.id===b.dataset.value&&m.ready))return;if(claimAchievement(save,b.dataset.value)){syncTools(save,state);persist();updateHomeText();}showLanternRewards();},
  'lantern-levels':showLanternLevels,
  'lantern-level':b=>{if(startLantern(save,+b.dataset.value)){lanternHint=null;lanternFx=null;showLantern();}},
  'lantern-turn':b=>changeLantern(()=>{lanternHint=null;return turnLantern(save,+b.dataset.value,gameNow());},+b.dataset.value),
  'lantern-hint':()=>{lanternHint=hintLantern(save);lanternFx=null;showLantern();},
  'lantern-undo':()=>changeLantern(()=>{lanternHint=null;return undoLantern(save);},save.lantern.games[save.lantern.current]?.history.at(-1),-1),
  'lantern-next':()=>{if(startLantern(save,save.lantern.current+1)){lanternHint=null;lanternFx=null;showLantern();}},
  'lantern-restart':()=>{show(tr('重玩本关'),`<p>${tr('恢复本关初始路线，通关记录保留。')}</p><button class="primary" data-action="lantern-reset-confirm">${tr('重新开始')}</button><button class="secondary" data-action="lantern">${tr('继续灯阵')}</button>`);},
  'lantern-reset-confirm':()=>{restartLantern(save);lanternHint=null;lanternFx=null;showLantern();},
  collection:showCollection,
  'collection-target':b=>{const item=COLLECTIBLES.find(c=>c.id===b.dataset.value);if(item){save.collection.court=item.court;persist();showCollection();}},
  decks:showDecks,
  butterfly:()=>{
    persist();
    const {language,motion,large}=save.settings;
    const query=new URLSearchParams({play:'butterfly',from:'h5',lang:language,motion:motion?'1':'0',large:large?'1':'0'});
    location.href='./mini-preview.html?'+query;
  },
  more:showMore,
  rewards:()=>showRewards('',0),
  album:()=>showAlbum(),
  'role-stamps':()=>showAlbum(2),
  'album-tab':b=>showAlbum(+b.dataset.value),
  'album-open':b=>visitAlbum(+b.dataset.value),
  'reward-tab':b=>showRewards('',+b.dataset.value),
  opera:()=>showRoutes('opera'),
  welcome:()=>{if(welcomeGift(save)){syncTools(save,state);persist();updateHomeText();show(tr('奖励已领取'),`<p>${tr('提示')} +1</p>`);}},
  routes:b=>showRoutes(b.dataset.value),
  wish:b=>{toggleWish(save,b.dataset.value);persist();updateHomeText();showDecks(true,b.dataset.value);},
  'focus-deck':b=>showDecks(true,b.dataset.value),
  'try-deck':b=>{trial=trialBoard(b.dataset.value,Number(b.dataset.kind||0));if(trial)showTrial();},
  'trial-pick':b=>{if(trialPick(trial,+b.dataset.value))sound(true);if(trial.secret&&finishSecret(save,trial,gameNow())){pendingRewardFx=true;persist();}showTrial();},
  quests:showQuests,
  'court-select':b=>{save.collection.court=+b.dataset.value;persist();showCollection();},
  'treasure-claim':b=>{if(claimCollectible(save,b.dataset.value)){placeCollectible(save,b.dataset.value);persist();updateHomeText();showCollection();void celebrate(modal,'reward',save.settings.motion);}},
  'treasure-place':b=>{placeCollectible(save,b.dataset.value);persist();showCollection();},
  'treasure-go':b=>{const item=COLLECTIBLES.find(c=>c.id===b.dataset.value);if(!item)return;const metric=b.dataset.route||item.metric;if(!collectibleProgress(save,item).routes.some(r=>r.metric===metric))return;if(metric==='lantern'){startLantern(save,Math.min(20,Object.keys(save.lantern.completed).length+1));showLantern();}else if(metric==='quest')showQuests();else if(metric==='daily')actions.daily();else if(metric==='album')openGuide('daily',()=>{lastReward='';calendarMonth=albumMonth(save,dayKey(gameNow()));showDaily();});else start();},
  'deck-preview':b=>previewDeck(b.dataset.value),
  'choose-edge':b=>{
    if(chooseEdge(save,b.dataset.value,+b.dataset.edge)){
      persist();if(screen==='game')render();previewDeck(b.dataset.value);
    }
  },
  'deck-equip':b=>{if(equipDeck(save,b.dataset.value)){if(screen==="game"&&mainStage(state)==="opera")state.customDeck=true;persist();applyTheme();updateHomeText();if(screen==='game')render();modal.close();if(state?.status==='playing'&&screen==='game')feedback(tr('已使用 · {name}',{name:tr(DECKS.find(d=>d.id===save.settings.deck).name)}));}},
  'quest-select':b=>questIntro(+b.dataset.value),
  'quest-begin':b=>startQuest(+b.dataset.value),
  'quest-upgrade':b=>startQuest(+b.dataset.value,false,true),
  'quest-upgrade-confirm':b=>startQuest(+b.dataset.value,true,true),
  'quest-confirm':b=>startQuest(+b.dataset.value,true),
  'quest-next':()=>questIntro(state.questId+1),
  festivals: () => { lastReward = ''; showFestivals(null); },
  'festival-select': b => { lastReward = ''; showFestivals(b.dataset.value); },
  'festival-mission': b => { const result=claimFestivalMission(save,activeFestivalId,b.dataset.value,gameNow());lastReward=result?tr('灯笼 ×{count}',{count:result.amount}):'';persist();updateHomeText();showFestivals(); },
  'festival-stage': b => { lastReward='';showGranted(claimFestivalStage(save,activeFestivalId,b.dataset.value,gameNow()));showFestivals(); },
  play: () => start(),
  campaign: showCampaign,
  garden: showGarden,
  'play-notes': showPlayNotes,
  "unlock-theme": button=>showUnlock('theme',button.dataset.value),
  "unlock-frame": button=>showUnlock('frame',button.dataset.value),
  "equip-reward": button=>{if(claimAndEquip(save,button.dataset.kind,button.dataset.value)){syncTools(save,state);persist();applyTheme();updateHomeText();if(button.dataset.kind==='theme')themes();else showPlayerProfile();}},
  "claim-all": ()=>{const result=claimAvailable(save,gameNow());syncTools(save,state);persist();updateHomeText();lastReward=tr('已领取 {count} 项奖励',{count:result.count})+' · '+rewardText(result.reward);const panel=document.getElementById('growth-panel');if(panel){panel.outerHTML=growthHTML(lastReward);render();}else if($("#modal-title").textContent===tr("活动奖励"))showRewards(lastReward);else showSupplies();},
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
      if(state.failedAttempts>=2){
        hints=rescuePair(state);revealHints(state,hints);
        feedback(tr(hints.length?'先试试高亮的一对，免费':'先从边缘取牌，腾出空间'));
      }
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
    state = isDaily ? dailyGame(state.dailyDate, Math.max(gameNow(), Date.parse(state.dailyDate)),state.tier||0) : newRun(replayLevel(state));
    start(null, isDaily||state.mode==='quest');
  },
  theme: (button) => {
    if (!save.journey.themes.includes(button.dataset.value)) return;
    save.settings.theme = button.dataset.value;
    save.settings.operaStage=false;
    applyTheme();
    persist();
    themes();
  },
  'chapter-one':()=>{levelPage=0;showLevels();},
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
      `<div class="results"><div><small>${tr("完成关卡")}</small><strong>${entries.length}</strong></div><div><small>${tr("最高分")}</small><strong>${Math.max(0, ...entries.map((e) => e.score))}</strong></div></div><p>${tr("当前已解锁第 {level} 关。进度保存在这个浏览器中。", { level: Math.min(save.unlocked, totalLevels()) })}</p><button class="primary" data-action="export">${tr("导出存档")}</button><button class="secondary" data-action="player-profile">${tr("个人资料")}</button><button class="secondary" data-action="restore-backup">${tr("恢复上一份本机备份")}</button><button class="secondary" data-action="records">${tr("个人最佳")}</button><button class="secondary" data-action="play-notes">${tr("游玩小记")}</button><button class="secondary" data-action="import">${tr("导入存档")}</button><p class="subtle">${tr("存档包含主线、挑战、装扮和资料。清理浏览器或更换设备前请先导出；本机备份不能跨设备恢复。")}</p>`,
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
    if (!Object.hasOwn(FRAMES,button.dataset.value)) return;
    profileDraft.name = $("#profile-name").value;
    profileDraft.frame = button.dataset.value;
    renderPlayerProfile();
  },
  "save-profile": () => {
    if(!save.journey.frames.includes(profileDraft.frame))return;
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
    openGuide("event",()=>showActivities("event"));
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
    // 已完成的机关存档在导入/启动时补结算；共享结算函数保证不会重复发奖。
    if (save.questGame?.status === "won") settleQuest(save, save.questGame);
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
  if(button&&event.detail>0&&modal.contains(button)&&performance.now()<winReadyAt)return;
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
  if(key==="operaStage"||key==="large")applyTheme();
  if (key === "motion") configureMotion(save.settings.motion);
  persist();
  if (screen === "game") render();
});
$("#close-modal").onclick = () => modal.close();
modal.addEventListener('click',e=>{
  if(e.target!==modal||!modal.classList.contains('more-sheet'))return;
  const r=modal.getBoundingClientRect();
  if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)modal.close();
});
modal.addEventListener("cancel", (event) => {
  if (state?.status === "won" && screen === "game") event.preventDefault();
});
modal.addEventListener("close", () => {
  stopLanternPaint();lanternFx=null;
  if (!modal.open) {cancelEffects("panel");updateHomeText();}
  lastTick = performance.now();
  if (pendingGuideAction) { const resume = pendingGuideAction; pendingGuideAction = null; if(acknowledgeGuide(save,pendingGuideId))persist();pendingGuideId=null;resume();return; }
  if (!modal.open && !loading && state?.status==="won" && screen==="game" && !busy) { complete(true); return; }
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
  if (title === tr("节日活动")) showFestivals();
  else if (title === tr("活动奖励")) showRewards();
  else if (title === tr("奖励中心")) showActivities(activeActivityTab || 'tasks');
  else if (title === tr("排行榜")) showLeaderboard();
  else if (title === tr("每日挑战")) showDaily();
  else if (title === tr("道具补给与奖励")) showSupplies();
  else if (title === tr("往期结算与领奖")) showRankHistory();
}
setInterval(() => { tickClock(); refreshPeriods(); }, 1000);
setInterval(() => { if (state) persist(); }, 5000);
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => {
  stopHomeMotion();stopLanternPaint();lanternFx=null;if(!document.hidden)visit(save,gameNow());if(!document.hidden&&$("#lantern-art"))paintLantern(lanternView(save));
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
    await Promise.all([catalog.init(),loadOperaArt()]);
    visit(save,gameNow());
    if (state?.status === "won" && !state.lesson) settleCurrent();
    if (save.dailyGame?.status === "won") { settleDaily(save, save.dailyGame); recordJourneyWin(save, save.dailyGame); }
    // 已完成的机关存档在导入/启动时补结算；共享结算函数保证不会重复发奖。
    if (save.questGame?.status === "won") settleQuest(save, save.questGame);
    reconcilePeriods(save, gameNow());
    syncTools(save, state);
    applyTheme();
    applyLanguage();
    home();
    if (new URLSearchParams(location.search).get("play")==="lantern" && !saveNotice) showLantern();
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

if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // 安装失败不影响在线玩法；不将离线能力视为存档能力，避免误报进度丢失。
  });

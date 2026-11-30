import { createSaveStore } from '../storage.mjs';
import { normalizeSave, settleWin, syncTools, spendTool } from '../progress.mjs';
import { newGame, gameFromLevel, replayLevel, copy, pick, undo, revive, reshuffle, useHint, finishPlan } from '../core.mjs';
import { effectiveNow, reconcilePeriods, activeClock, campaignView, needsSwitchConfirmation } from '../lifecycle.mjs';
import { recordMatch, recordClear } from '../activities.mjs';
import { dailyGame, recordJourneyMatch, recordJourneyWin, settleDaily } from '../journey.mjs';
import { recordRankingWin } from '../rankings.mjs';
import { analyzeEndgame } from '../advisor.mjs';

// 平台无关会话：所有写操作和结算走同一入口，Canvas 与微信生命周期共享。
export class GameSession {
  constructor({storage, catalog, now = Date.now, key = 'calm-tile-match.wechat.v1'}) {
    this.catalog=catalog; this.now=now; this.store=createSaveStore(storage,key);
    const loaded=this.store.load(); this.save=loaded.data; this.game=this.save.game;
    this.notice=loaded.recovered?'当前存档读取异常，已恢复上一份本机备份。':loaded.failed?'存档读取失败，原始数据已尝试备份。':'';
    this.failedSave=false; this.hidden=false; this.paused=true; this.lastTime=now(); this.receipt=null;
    this.reconcile();
    for(const game of [this.save.game,this.save.dailyGame]) if(game?.status==='won'&&!game.lesson) this.settle(game);
    this.persist();
  }
  time() { return effectiveNow(this.save,this.now()); }
  reconcile() { return reconcilePeriods(this.save,this.time()); }
  persist() {
    if(this.game?.mode==='daily') this.save.dailyGame=this.game;
    else this.save.game=this.game;
    this.failedSave=!this.store.write(this.save); return !this.failedSave;
  }
  tick() {
    const now=this.now(), delta=Math.max(0,Math.min(2000,now-this.lastTime)); this.lastTime=now;
    if(!this.paused&&!this.hidden&&this.game?.status==='playing') this.game.elapsed+=delta/1000;
  }
  pause(value) { this.tick(); this.paused=value; }
  hide() { this.tick(); this.hidden=true; this.persist(); }
  show() { this.hidden=false; this.lastTime=this.now(); this.reconcile(); this.persist(); }
  start(level=null,{date=null,confirmed=false}={}) {
    this.tick(); this.persist(); this.reconcile();
    const main=this.save.game;
    if(date) {
      if(this.save.dailyGame?.status==='playing'&&this.save.dailyGame.dailyDate!==date&&!confirmed) return {confirm:true};
      this.game=this.save.dailyGame?.dailyDate===date&&this.save.dailyGame.status!=='won'?this.save.dailyGame:dailyGame(date,this.time());
    } else {
      // 先拒绝未解锁/非法关卡，避免无效选关也弹出替换现有牌局的确认。
      if(level!==null&&(!Number.isInteger(level)||level<1||level>Math.min(this.save.unlocked,this.catalog.manifest.total))) return {invalid:true};
      if(!confirmed&&needsSwitchConfirmation(main,level)) return {confirm:true};
      const campaign=campaignView(this.save,this.catalog.manifest.total);
      if(level===null&&(!main||main.status==='won')&&this.save.lessonDone&&campaign.complete) return {complete:true};
      const nextLesson=main?.lesson&&main.status==='won'&&(main.lessonStage||0)<2?newGame(1,1,true,(main.lessonStage||0)+1):null;
      this.game=level===null&&nextLesson?nextLesson:level!==null?gameFromLevel(this.catalog.get(level)):main&&main.status!=='won'?main:!this.save.lessonDone?newGame(1,1,true):gameFromLevel(this.catalog.get(campaign.next));
    }
    syncTools(this.save,this.game); this.receipt=null; this.paused=false; this.lastTime=this.now(); this.persist(); return {ok:true};
  }
  restart() {
    if(!this.game) return;
    this.game=this.game.mode==='daily'?dailyGame(this.game.dailyDate,this.time()):replayLevel(this.game);
    syncTools(this.save,this.game); this.receipt=null; this.persist();
  }
  nextLesson() { this.game=newGame(1,1,true,(this.game.lessonStage||0)+1); syncTools(this.save,this.game); this.persist(); }
  select(id) {
    this.tick(); this.reconcile();
    if(this.hidden||this.paused||!this.game) return {ok:false};
    const result=pick(this.game,id,activeClock(this.game));
    if(!result.ok) return result;
    if(result.matched&&!this.game.lesson) {recordMatch(this.save,this.game.combo,this.time());recordJourneyMatch(this.save,this.game);}
    if(this.game.status==='won') {
      this.game.finishedAt=this.time();
      if(this.game.lesson) { if((this.game.lessonStage||0)===2) this.save.lessonDone=true; }
      else this.receipt=this.settle(this.game);
    }
    this.persist(); return result;
  }
  settle(game=this.game) {
    if(game.status!=='won'||game.lesson) return null;
    const receipt=game.mode==='daily'?settleDaily(this.save,game):settleWin(this.save,game,this.catalog.manifest.total,this.catalog.manifest.chapterReward);
    if(!game.rewardsRecorded) { if(game.mode!=='daily') recordClear(this.save,game.level,game.finishedAt||this.time()); game.rewardsRecorded=true; }
    recordJourneyWin(this.save,game); recordRankingWin(this.save,game); this.reconcile(); syncTools(this.save,game); return receipt;
  }
  tool(kind) {
    this.tick(); this.reconcile();
    if(!this.game||this.hidden) return {ok:false};
    if(kind==='revive') { const ok=revive(this.game); this.persist(); return {ok}; }
    let advice;
    if(kind==='hint') { advice=analyzeEndgame(this.game); if(advice.status==='unsolvable') return {ok:false,blocked:true}; }
    const value=spendTool(this.save,this.game,game=>{
      if(kind==='hint'&&advice.status==='solved') {
        if(game.level>1&&game.tools.hint<=0) return [];
        if(game.level>1) game.tools.hint--;
        return [advice.plan[0]].filter(id=>id!==undefined);
      }
      return ({hint:useHint,undo,shuffle:reshuffle})[kind]?.(game);
    });
    this.persist(); return {ok:Array.isArray(value)?value.length>0:!!value,ids:Array.isArray(value)?value:[]};
  }
  mutate(fn) { this.reconcile(); const result=fn(this.save,this.time()); syncTools(this.save,this.game); this.persist(); return result; }
  restoreBackup() {
    const data=this.store.backup(); this.save=data; this.game=data.game; this.reconcile(); this.receipt=null; this.persist();
  }
  importSave(raw) {
    const result=normalizeSave(raw); if(result.discardedGame) throw Error('Invalid game');
    this.save=result.data; this.game=this.save.game; this.reconcile();
    for(const game of [this.save.game,this.save.dailyGame]) if(game?.status==='won'&&!game.lesson) this.settle(game);
    this.persist();
  }
  exportSave() { this.persist(); return copy(this.save); }
  autoPlan() { return this.save.settings.autoFinish?finishPlan(this.game):[]; }
}

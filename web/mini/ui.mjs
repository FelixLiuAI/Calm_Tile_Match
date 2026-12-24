import {ButterflyGame} from './butterfly-ui.mjs';
import {riverBanked,riverGoal,riverHint,riverView,riverReceipt,wearRiver,riverLevel} from '../river.mjs';
import {drawRiver,lantern} from '../river-art.mjs';
import {pairFrame,drawFlight,drawMatch,MATCH_MS,LAST_MS} from '../match-motion.mjs';
import {EDGES,albumGoal,chooseEdge,edgeFor,printView,printReceipts} from '../prints.mjs';
import {chapterPrize} from '../progress.mjs';
import {climbView,earnedSeals,secretBoard,finishSecret,arrival,journeySteps,traveler,voyagePanel,selectScene,dailyLabel,sceneView,sealName} from '../voyage.mjs';
import {drawJourneyArt} from '../panorama.mjs';
import {dailyTier} from '../journey.mjs';
import {hint} from '../core.mjs';
import {stageKind,stageNames,mainStage,stageTip,tileVeil,tileMark,comboWord,perfectWin,roleAt,revealTile,revealHints,stageDeck} from '../stages.mjs';
import {orderedAchievements,REWARD_TABS,ALBUM_TABS,albumEntries,rewardCards} from '../travel.mjs';
import { lobbyLayout, lobbyView, moreLinks, milestone } from '../lobby.mjs';
import { createLobbyPainter } from '../lobby-art.mjs';
import { TRIALS, trialTile, trialBoard, trialPick, gainsSince, welcomeGift, starGoal, streakText } from '../adventure.mjs';
import { LANTERN_LEVELS } from '../lantern-levels.mjs';
import { startLantern, restartLantern, turnLantern, undoLantern, hintLantern, lanternView, lanternUnlocked } from '../lantern.mjs';
import { drawLanternBoard } from '../lantern-art.mjs';
import { createLanternMotion } from '../lantern-motion.mjs';
import { prepareOperaArt, operaArtRevision, drawOperaPortrait, drawOperaBanner, OPERA_GROUPS } from '../opera-art.mjs';
import { festivalViews, claimFestivalMission, claimFestivalStage } from '../festivals.mjs';
import { drawFestival } from '../festival-art.mjs';
import { FACES } from '../level-format.mjs';
import { wishDeck, toggleWish, wishLabel, DECKS, COURTS, COLLECTIBLES, albumMonth, albumCount, deckProgress, deckOrder, routesFor, routeLabel, collectibleProgress, nextCollectible, nextDeck, collectionMetricName, claimCollectible, placeCollectible, deckOwned, equipDeck, collectionReady } from '../collection.mjs';
import { drawTravelCard, drawCourt, drawTreasure, drawTrail, trailDots } from '../collection-art.mjs';
import { legacyQuest, QUEST_COUNT, QUEST_TITLES, questUnlocked, questGuide, questKind } from '../expedition.mjs';
import { trailBadge,gateClue,trailGoal } from '../mechanics.mjs';
import { playNotes, paceLabel } from '../retention.mjs';
import { eventCount } from '../activities.mjs';
import { chapterView, unlockView, claimAndEquip, metricName, prizeName, rewardQueue, claimAvailable, growthView } from '../engagement.mjs';
import { dailyGoal, goalDescription, goalMissed } from '../challenge.mjs';
import { blockedReason, lessonCue, tableCue, blockingTiles } from '../core.mjs';
import { GameSession } from './session.mjs';
import { faceCanvas } from '../face-canvas.mjs';
import { isFree } from '../core.mjs';
import { translate } from '../i18n.mjs';
import { activityView, SIGN_REWARDS, signIn, claimTask, claimEvent, taskCount, dayKey } from '../activities.mjs';
import { claimRescue, rescueView, claimSeason, monthView, claimMonth } from '../lifecycle.mjs';
import { ACHIEVEMENTS, achievementValue, claimAchievement, lanternMilestones, validProfile } from '../journey.mjs';
import { rankingView } from '../rankings.mjs';
import { AVATARS, FRAMES, FRAME_HINTS } from '../profile.mjs';
import { portraitCanvas } from '../profile-art.mjs';
import { drawGarden, drawLandscape, drawMoon, drawBranch, drawScrollCorners, drawSeal, drawPetals } from '../heritage-art.mjs';
import { GUIDE_CONFIG, guideForPanel, acknowledgeGuide } from '../liveops-config.mjs';

const clock=n=>Math.floor(n/60).toString().padStart(2,'0')+':'+Math.floor(n%60).toString().padStart(2,'0');
const ease=p=>1-(1-p)**3;
// 标题使用系统衬线字体；正文和牌面保持原有清晰字形，不加载外部字体。
function cTitle(c,value,x,y,size,color,align='center'){c.save();c.font=`${size}px serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(value),x,y);c.restore();}
export class CanvasGame {
  constructor(platform,catalog) {
    this.p=platform;this.s=new GameSession({storage:platform.storage,catalog,now:platform.now||Date.now});this.ctx=platform.canvas.getContext('2d');this.faces=new Map();this.portraits=new Map();
    this.screen='home';this.panel=null;this.scroll=0;this.maxScroll=0;this.targets=[];this.notice=this.s.notice;this.fx=null;this.busy=false;this.hidden=false;this.lastFrame=0;this.lastSave=0;this.lastPeriodCheck=0;
    this.month=dayKey(this.s.time()).slice(0,7);this.rankMode='week';this.levelPage=0;this.hints=[];this.celebration=0;this.afterGuide=null;
    this.paintLobby=createLobbyPainter(()=>this.p.createCanvas());
    prepareOperaArt(platform.loadImage).then(ok=>{if(ok)this.faces.clear();});
    this.resize();platform.onResize(()=>{this.finishFx();this.resize();});
    platform.onHide(()=>{this.lanternFx=null;this.pointer=null;this.pops=[];this.hidden=true;this.s.hide();platform.stopAudio?.();this.finishFx();if(this.frameId)platform.cancelFrame(this.frameId);this.frameId=null;});
    platform.onShow(()=>{this.hidden=false;this.s.show();this.loop();});
    platform.onError?.(()=>{this.finishFx();this.s.persist();this.notice='发生异常，进度已尝试保存。请重新进入游戏。';});
    platform.onTouch({start:t=>this.touchStart(t),move:t=>this.touchMove(t),end:t=>this.touchEnd(t),cancel:()=>{this.pointer=null;}});
    this.loop();
  }
  tr(key,values) { return translate(this.s.save.settings.language,key,values); }
  english() { return this.s.save.settings.language==='en'; }
  label(zh,en) { return this.english()?en:zh; }
  resize() {
    // 安全区或窗口改变后，旧坐标不能派发到另一行菜单。等下一帧绘制后再接受触控。
    this.pointer=null;this.targets=[];this.pops=[];
    const i=this.p.info();this.width=390;this.scale=i.width/390;this.height=i.height/this.scale;
    this.top=i.top/this.scale+10;this.bottom=i.bottom/this.scale+12;
    this.p.canvas.width=Math.round(i.width*i.dpr);this.p.canvas.height=Math.round(i.height*i.dpr);this.pixelScale=this.scale*i.dpr;
  }
  loop() {
    if(this.hidden||this.frameId) return;
    this.frameId=this.p.requestFrame(t=>{this.frameId=null;if(this.hidden)return;
      if(t-this.lastFrame>=30){this.lastFrame=t;this.s.tick();if(t-this.lastPeriodCheck>=1000){this.s.reconcile();this.lastPeriodCheck=t;}if(t-this.lastSave>5000){this.s.persist();this.lastSave=t;}this.draw(t);}
      this.loop();
    });
  }
  touchStart(t) { if(!t||this.pointer||!this.targets.length||this.hidden)return;if(this.panel==='win'&&this.lastFrame<this.winReadyAt)return;this.pointer={panel:this.panel,id:t.identifier??t.pointerId,x:t.clientX/this.scale,y:t.clientY/this.scale,startY:t.clientY/this.scale,scroll:this.scroll,moved:false}; }
  touchMove(t) {if(!t||!this.pointer||(t.identifier??t.pointerId)!==this.pointer.id)return;const y=t.clientY/this.scale;if(Math.abs(y-this.pointer.startY)>8)this.pointer.moved=true;if(this.panel&&this.pointer.moved)this.scroll=Math.max(0,Math.min(this.maxScroll,this.pointer.scroll+this.pointer.startY-y));}
  touchEnd(t) {
    const pointer=this.pointer;if(t&&pointer&&(t.identifier??t.pointerId)!==pointer.id)return;this.pointer=null;if(!t||!pointer||pointer.moved||this.hidden||pointer.panel!==this.panel)return;
    const x=t.clientX/this.scale,y=t.clientY/this.scale;
    const target=[...this.targets].reverse().find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h&&!r.disabled);
    // 牌局已在点下时结算，飞行只负责展示。只让新的可选牌提前接棒，绝不穿透开局、结算和道具。
    if(this.busy){
      if(this.fx?.kind!=='pick'||this.s.game?.status!=='playing'||this.panel||
        target?.tileId===undefined||!isFree(this.s.game.tiles,this.s.game.tiles[target.tileId]))return;
      this.finishFx();
      if(this.panel||this.busy)return;
    }
    if(target) Promise.resolve(target.action()).catch(()=>{this.notice=this.label('操作未完成，请重试。','Could not complete. Please retry.');this.busy=false;this.s.persist();});
  }
  box(x,y,w,h,color,r=12) {
    const c=this.ctx;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=color;c.fill();
  }
  text(value,x,y,size=16,color='#f7edcf',align='left') {const c=this.ctx;c.font=`${size>=22?'600 ':''}${size}px sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(value),x,y);}
  button(text,x,y,w,action,{disabled=false,primary=false,h=48}={}) {
    this.box(x,y,w,h,disabled?'#c6bc9c':primary?(this.s.save.settings.deck==='opera'?'#985152':'#486c56'):'#e9e2cf',6);
    if(primary)drawScrollCorners(this.ctx,x+4,y+4,w-8,h-8,'#d2bd89');
    const targetFont=this.s.save.settings.large?18:15;
    this.ctx.font=targetFont+'px sans-serif';
    const font=Math.min(targetFont,targetFont*(w-12)/Math.max(1,this.ctx.measureText(text).width));
    this.text(text,x+w/2,y+h/2,font,disabled?'#8a826e':primary?'#fff0ce':'#315443','center');
    this.targets.push({x,y,w,h,action,disabled});
  }
  wrap(text,x,y,w,size=15,color='#604f39') {
    if(this.s.save.settings.large&&size>=14)size+=3;
    let line='',row=0;this.ctx.font=`${size}px sans-serif`;
    // 英文按词换行；中文句末标点跟前一个字，避免句号独占下一行。
    const tokens=String(text).match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)*|[^\S\n]+|[^\s][，。！？；：、）】》]*|\n/gu)||[];
    const flush=()=>{this.text(line.trimEnd(),x,y+row*23,size,color);row++;line='';};
    for(const token of tokens){
      if(token==='\n'){flush();continue;}
      if(line&&this.ctx.measureText(line+token).width>w)flush();
      if(!line&&!token.trim())continue;
      if(this.ctx.measureText(token).width>w){for(const char of token){if(line&&this.ctx.measureText(line+char).width>w)flush();line+=char;}}
      else line+=token;
    }
    if(line){this.text(line,x,y+row*23,size,color);row++;}return row*23;
  }
  face(face,style=stageDeck(this.s.game,this.s.save.settings),edge=edgeFor(this.s.save,style)) {const key=face+style+edge+(style==='opera'?operaArtRevision():'');if(!this.faces.has(key)){this.faces.set(key,faceCanvas(face,style,()=>this.p.createCanvas(),edge));if(this.faces.size>54)this.faces.delete(this.faces.keys().next().value);}return this.faces.get(key);}
  portrait(avatar,frame,x,y,size) {
    const key=avatar+':'+frame;
    if(!this.portraits.has(key)){this.portraits.set(key,portraitCanvas(avatar,frame,()=>this.p.createCanvas()));if(this.portraits.size>32)this.portraits.delete(this.portraits.keys().next().value);}
    this.ctx.drawImage(this.portraits.get(key),x,y,size,size);
  }
  tile(tile,rect,free=true,alpha=1,scale=1) {
    const c=this.ctx;c.save();c.globalAlpha=alpha;c.translate(rect.x+rect.w/2,rect.y+rect.h/2);if(rect.angle)c.rotate(rect.angle);c.scale(scale,scale);
    this.box(-rect.w/2+2,-rect.h/2+6,rect.w,rect.h,'#041e2485',6);
    this.box(-rect.w/2+1,-rect.h/2+4,rect.w,rect.h,free?'#88ae8b':'#47695f',6);this.box(-rect.w/2,-rect.h/2,rect.w,rect.h,free?'#f7f6e9':'#b8c6ab',6);
    const veil=tileVeil(this.s.game,tile,this.revealed||new Set());
    if(veil){
      this.box(-rect.w/2+2,-rect.h/2+2,rect.w-4,rect.h-4,!free?'#778e87':veil==='冰'?'#b1e2f6':'#d6dee9',5);
      this.text(this.tr(veil),0,0,this.english()?10:16,free?'#274969':'#e0e6db','center');
    }else {
      const img=this.face(tile.face),pad=this.s.save.settings.large?.055:0;
      c.drawImage(img,img.width*pad,img.height*pad,img.width*(1-2*pad),img.height*(1-2*pad),-rect.w/2,-rect.h/2,rect.w,rect.h);
    }
    if(!free)this.box(-rect.w/2,-rect.h/2,rect.w,rect.h,'#0b333c54',6);
    if(free&&tile.place==='board'&&this.river?.pending.includes(tile.face)&&!this.river.miss){
      const x=rect.w/2-9,y=-rect.h/2+9;
      this.box(x-9,y-9,18,20,'#70372a',5);
      lantern(c,x,y,.91);
    }
    if(free&&tile.place==='board'&&!veil&&(this.coach?.ids.includes(tile.id)||
      this.s.game.level<=3&&this.s.game.tray.some(i=>this.s.game.tiles[i].face===tile.face))){
      c.strokeStyle='#e59931';c.lineWidth=2.5;c.strokeRect(-rect.w/2+1.5,-rect.h/2+1.5,rect.w-3,rect.h-3);
    }
    const mark=tileMark(this.s.game,tile);if(mark){this.box(rect.w/2-16,-rect.h/2,16,16,'#c2832c',6);this.text(this.tr(mark),rect.w/2-8,-rect.h/2+8,this.english()?7:10,'#fff6ac','center');}
    const badge=trailBadge(this.s.game,tile,key=>this.tr(key));
    if(badge){
      const x=badge.left?-rect.w/2+1:rect.w/2-26,y=-rect.h/2+2;
      this.box(x,y,24,16,badge.open?'#417459':badge.dew?'#1e6378':'#885320',4);
      this.text(badge.label,x+12,y+7,10,'#fff5dc','center');
      if(badge.dew&&!badge.open&&badge.count!=null){
        for(let i=0;i<2;i++)this.box(x+3+i*10,y+13,8,2,i<badge.count?'#fcda77':'#83acb7',1);
      }
    }
    if(this.hints.includes(tile.id)){c.strokeStyle='#efd18c';c.lineWidth=3;c.strokeRect(-rect.w/2+2,-rect.h/2+2,rect.w-4,rect.h-4);}c.restore();
  }
  layout() {
    const g=this.s.game;if(!g)return new Map();
    // 教学提示独占一行。小屏普通关压缩上下留白，优先保留可点牌宽。
    const offset=g.lesson?211:157,footer=g.mode==='quest'||g.mode==='daily'?87:55;
    const area={x:10,y:this.top+offset,w:370,h:Math.max(100,this.height-this.top-this.bottom-offset-footer)};
    const maxX=Math.max(...g.tiles.map(t=>t.x))+2,maxY=Math.max(...g.tiles.map(t=>t.y))+2,maxZ=Math.max(...g.tiles.map(t=>t.z));
    const unit=Math.max(1,Math.min((area.w-20)/(maxX+maxZ*.15),(area.h-20)/(maxY*1.28+maxZ*.15),41));
    const left=area.x+(area.w-maxX*unit)/2,top=area.y+(area.h-maxY*unit*1.28)/2;
    return new Map(g.tiles.map(t=>[t.id,{x:left+t.x*unit-t.z*unit*.12,y:top+t.y*unit*1.28-t.z*unit*.16,w:unit*2-2,h:unit*2*1.28-2}]));
  }
  trayRect(i) {return{x:91+i*53,y:this.top+71,w:47,h:60};}
  draw(now) {
    const c=this.ctx;c.setTransform(this.pixelScale,0,0,this.pixelScale,0,0);this.targets=[];
    if(this.screen==='butterfly'){this.butterfly.draw(now);return;}
    if(this.screen==='home'){
      const motion=this.s.save.settings.motion&&!this.p.reducedMotion?.();
      if(motion&&!this.panel&&!this.hidden)this.ambientTime=(this.ambientTime||0)+Math.max(0,Math.min(100,now-(this.ambientLast??now)));
      this.ambientLast=now;
      this.drawHome(motion?this.ambientTime||0:0);
    }else{
      this.ambientLast=now;
      const opera=this.s.save.settings.deck==='opera'&&this.s.save.settings.operaStage,theme=opera?'opera':this.s.save.settings.theme;
      const key=theme+':'+this.height;
      if(this.landscape?.key!==key){
        const canvas=this.p.createCanvas();canvas.width=390;canvas.height=Math.ceil(this.height);
        const bg=canvas.getContext('2d');drawLandscape(bg,390,this.height,theme,false);
        if(!opera){
          bg.save();bg.translate(222,this.height*140/780-72);drawMoon(bg);bg.restore();
          bg.save();bg.translate(0,this.height*12/780);bg.scale(1,this.height/780);drawBranch(bg,theme);bg.restore();
        }
        this.landscape={key,canvas};
      }
      c.drawImage(this.landscape.canvas,0,0,390,this.height);
      c.fillStyle='#132d2866';c.fillRect(0,0,390,this.height);
      drawScrollCorners(c,12,this.top-2,366,this.height-this.top-this.bottom,'#c9ba8d44');
      this.drawBoard(now);
    }
    if(this.fx&&now-this.fx.started>=this.fx.duration)this.finishFx();
    if(this.panel){
      // 淡入只作用于画面，按钮热区从第一帧就与最终位置一致。
      c.save();
      if(this.s.save.settings.motion&&!this.p.reducedMotion?.()&&this.panelAt!=null)
        c.globalAlpha=.5+.5*ease(Math.min(1,Math.max(0,(now-this.panelAt)/160)));
      this.drawPanel();c.restore();
    }
    if(this.noticeUntil&&now>this.noticeUntil){this.notice='';this.noticeUntil=0;}
    if(this.notice){this.box(20,this.height-this.bottom-80,350,52,'#1e302ee8');this.wrap(this.notice,32,this.height-this.bottom-62,326,12,'#fff3cc');this.targets.push({x:20,y:this.height-this.bottom-80,w:350,h:52,action:()=>{this.notice='';}});}
    if(this.s.failedSave){this.box(0,this.top-10,390,36,'#893f36');this.text(this.label('保存失败，请导出存档','Save failed. Export your progress.'),195,this.top+8,13,'#fff','center');}
    if(!this.panel&&!this.busy&&this.screen==='game'&&this.s.game?.status==='playing'&&this.s.save.settings.autoFinish){const plan=this.s.autoPlan();if(plan.length)this.take(plan[0]);}
  }
  drawHome(time=0) {
    const save=this.s.save,now=this.s.time(),tr=(key,values)=>this.tr(key,values);
    const key=[Math.floor(now/1000),save.collection.claimed.length,save.unlocked,save.settings.language,save.settings.deck,save.adventure.welcome].join('/');
    if(this.homeReadyAt!==key){
      this.homeState=lobbyView(save,this.s.catalog.manifest.total,now,tr);
      this.homeReadyAt=key;
    }
    const layout=lobbyLayout(this.height,this.top,this.bottom);
    this.ctx.fillStyle='#10372f';this.ctx.fillRect(0,0,390,this.height);
    const regions=this.paintLobby(this.ctx,layout,this.homeState,save,now,time,tr,Math.min(2,this.pixelScale));
    this.targets=regions.map(r=>({...r,id:r.action,action:()=>this.homeAction(r.action)}));
  }
  homeAction(id){
    if(id==='butterfly'){
      this.panel=null;this.s.pause(true);this.targets=[];this.notice='';
      this.butterfly=new ButterflyGame(this);this.screen='butterfly';return;
    }
    if(id==='play')return this.start();
    // 首章提示回看刚完成的十关。常规地图入口仍定位当前进度。
    if(id==='chapter-one'){this.open('levels');this.levelPage=0;return;}
    if(id==='welcome'){
      if(this.s.mutate(welcomeGift)){this.notice=this.tr('提示')+' +1';this.noticeUntil=this.lastFrame+1600;}
      return;
    }
    if(id==='opera'){this.wanted=DECKS.find(d=>d.id==='opera');return this.open('routes');}
    if(id==='daily')this.month=dayKey(this.s.time()).slice(0,7);
    if(id==='lantern')this.lanternHint=null;
    if(id==='festivals')this.festivalId=null;
    if(id==='ranks')this.rankMode='week';
    this.open(id);
  }
  gameButton(label,x,y,w,h,action,disabled=false){
    this.box(x,y+3,w,h,'#092925ae',14);
    this.box(x,y,w,h,disabled?'#61776b':'#dbbf81',14);
    this.box(x+1,y+1,w-2,h-2,disabled?'#294a42':'#22564d',13);
    this.box(x+3,y+2,w-6,(h-4)*.47,'#ffffff0d',12);
    const c=this.ctx;c.font=(w<50?'22px':this.s.save.settings.large?'bold 17px':'bold 15px')+' sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=disabled?'#adbfab':'#fff1cb';c.fillText(label,x+w/2,y+h/2,w-10);
    this.targets.push({x,y,w,h,action,disabled});
  }
  drawBoard(now) {
    const g=this.s.game;if(!g)return;this.revealed=new Set(Array.isArray(g.revealed)?g.revealed:[]);const cue=lessonCue(g);if(g.lesson)this.hints=cue.ids;
    this.coach=tableCue(g);
    this.river=riverGoal(g);
    if(this.river&&riverBanked(this.s.save,g)&&!g.playAudit?.riverAt)this.river=null;
    this.gameButton('‹',14,this.top,42,42,()=>{this.s.pause(true);this.s.persist();this.screen='home';});
    this.gameButton('⚙',334,this.top,42,42,()=>this.open('settings'));
    this.text(g.lesson?this.tr('配对教学 · {step} / 3',{step:(g.lessonStage||0)+1}):g.mode==='quest'?this.tr('游历第 {level} 关',{level:g.questId}):g.mode==='daily'?g.dailyDate:this.tr('第 {level} 关',{level:g.level})+' · '+this.tr(stageNames[mainStage(g)]||paceLabel(g)),195,this.top+12,14,'#d9e5ce','center');
    this.gameButton(this.tr('换牌面'),63,this.top+24,76,34,()=>this.open('decks'));
    this.text(g.score,195,this.top+39,24,'#fff0bf','center');const tint=g.tray.length>=3?'#d36d47':g.combo>=8?'#ffd174':g.combo>=5?'#daa2ed':g.combo>=3?'#79dfce':'#9db89c';
    this.box(82,this.top+64,226,78,'#0f23299c',14);
    this.box(82,this.top+62,226,77,tint,14);
    this.box(84,this.top+64,222,73,g.tray.length>=3?'#703e32':g.combo>=8?'#725032':g.combo>=5?'#53415f':'#153d38',12);
    if(g.combo>=2){
      this.text('×'+g.combo,338,this.top+96,18,'#ffe39b','center');
      this.text(this.label('连击','Combo'),338,this.top+115,11,'#ffedba','center');
    }
    const fx=this.fx,elapsed=fx?Math.max(0,now-fx.started):0;
    const last=g.status==='won',finish=last?{x:195,y:this.top+162+(this.height-this.top-this.bottom-216)*.45}:null;
    const pair=fx?.kind==='pick'&&fx.matched?pairFrame(fx.source,fx.mate,finish,elapsed):null;
    for(let i=0;i<4;i++){
      const r=this.trayRect(i);this.box(r.x,r.y,r.w,r.h,'#021b2759',7);
      this.box(r.x+1,r.y+2,r.w-2,r.h-2,'#ffffff16',6);
      const id=g.tray[i];
      if(id===undefined||fx?.kind==='pick'&&!fx.matched&&fx.tile.id===id)continue;
      // 逻辑已移除配对。右侧保留的牌等碰牌后再填空，避免与正在合拢的牌重叠。
      if(pair&&i>=fx.index)r.x+=(this.trayRect(i+1).x-r.x)*(1-pair.slide);
      this.tile(g.tiles[id],r);
    }
    this.text(this.tr('剩余 {count} 张',{count:g.tiles.filter(t=>t.place!=='matched').length}),18,this.top+156,12,'#c6d5be');this.text(clock(g.elapsed),370,this.top+156,12,'#c6d5be','right');if(g.mode==='daily')this.text(this.tr(goalDescription(g)),195,this.height-this.bottom-70,11,goalMissed(g)?'#eab6a6':'#ead49d','center');
    const rects=this.layout();
    for(const tile of g.tiles.filter(t=>t.place==='board').sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x)){
      const original=rects.get(tile.id);let r={...original},alpha=1,scale=1;
      if(fx?.kind==='deal') {const index=g.tiles.filter(t=>t.place==='board').indexOf(tile),p=Math.max(0,Math.min(1,(elapsed-80-index/Math.max(1,g.tiles.length-1)*350)/550));r.x+=(195-r.x-r.w/2)*(1-ease(p));r.y+=(this.height-this.bottom-125-r.y)*(1-ease(p));alpha=Math.min(1,p*5);scale=.5+.5*ease(p);}
      if(fx?.kind==='restore'&&fx.before?.has(tile.id)){const old=fx.before.get(tile.id),p=ease(Math.min(1,elapsed/300));r.x=old.x+(r.x-old.x)*p;r.y=old.y+(r.y-old.y)*p;}
      this.tile(tile,r,isFree(g.tiles,tile),alpha,scale);
      const block=this.blockCue,light=this.openCue;
      const marked=block?.game===g&&now<block.until&&block.ids.includes(tile.id);
      const age=now-light?.at;
      if(marked||light?.game===g&&age>=0&&age<340&&light.ids.includes(tile.id)){
        const c=this.ctx;
        c.save();
        c.globalAlpha=marked?1:Math.sin(Math.PI*age/340);
        drawScrollCorners(c,r.x+2,r.y+2,r.w-4,r.h-4,marked?'#b94322':'#dfa031');
        if(!marked){
          c.fillStyle='#fff5ab55';
          c.fillRect(r.x+3,r.y+3,r.w-6,r.h-6);
        }
        c.restore();
      }
      this.targets.push({...original,tileId:tile.id,action:()=>this.take(tile.id)});
    }
    if(pair){
      const c=this.ctx,q=pair.progress,word=fx.earned?'✦':comboWord(g.combo);
      drawFlight(c,t=>pairFrame(fx.source,fx.mate,finish,t).tiles[1],elapsed,last?212:140,!!word);
      pair.tiles.forEach((r,i)=>{if(r.alpha>0)this.tile(i?fx.tile:fx.partner,r,true,r.alpha,r.scale);});
      drawMatch(c,pair,last,!!word);
      if(word&&!last&&q>0){
        c.save();c.globalAlpha=Math.sin(q*Math.PI);
        drawSeal(c,word,pair.x-16,pair.y-18-16*q,32);c.restore();
      }
      if(fx.unlocked?.length&&q>0)for(const id of fx.unlocked){
        const target=rects.get(id);
        if(target)drawPetals(c,target.x+target.w/2,target.y+target.h/2,q);
      }
    }else if(fx?.kind==='pick'){
      const flight=t=>{
        const p=ease(Math.min(1,t/180)),arc=Math.sin(Math.PI*p);
        return {x:fx.source.x+(fx.target.x-fx.source.x)*p+arc*(fx.source.x<195?-14:14),y:fx.source.y+(fx.target.y-fx.source.y)*p-arc*9,w:fx.source.w+(fx.target.w-fx.source.w)*p,h:fx.source.h+(fx.target.h-fx.source.h)*p,angle:.09*arc};
      };
      drawFlight(this.ctx,flight,elapsed,180,false);
      this.tile(fx.tile,flight(elapsed));
    }
    if(this.river){
      const goal=this.river,c=this.ctx;
      for(let i=0;i<2;i++){
        const x=35+i*21,y=this.top+100;
        if(i>=goal.lit){c.save();c.globalAlpha=.37;}
        lantern(c,x,y,1.23);
        if(i>=goal.lit)c.restore();
      }
      c.textAlign='center';c.font='bold 12px sans-serif';c.fillStyle=goal.miss?'#ebd3c6':'#ffe09a';
      if(!this.coach)c.fillText(riverHint(goal,(key,args)=>this.tr(key,args)),195,this.top+156,199);
      this.targets.push({x:19,y:this.top+75,w:56,h:53,action:()=>this.open('river')});
      // 牌桌下方有余量才展示实物样张，窄屏不挤压牌或玩法提示。
      const y=this.height-this.bottom-120;
      if(y>Math.max(...[...rects.values()].map(r=>r.y+r.h))+7){
        this.box(65,y,260,56,'#0b292bd9',16);
        const view=riverView(this.s.save,(key,args)=>this.tr(key,args));
        g.riverFaces.forEach((face,i)=>{
          const x=74+39*i;
          c.drawImage(this.face(face),x,y+7,33,42);
          if(!goal.pending.includes(face)&&!goal.miss){
            this.box(x+19,y+31,17,17,'#247967',9);
            this.text('✓',x+27,y+39,12,'#fffbc2','center');
          }
        });
        c.font='bold 14px sans-serif';c.textAlign='left';c.fillStyle='#ffdf93';
        const label=goal.miss?this.tr('错过灯牌，可重玩'):this.tr('灯河夜游')+'  '+view.count+'/10';
        c.fillText(label,159,y+18,150);
        c.font='12px sans-serif';c.fillStyle='#e7e7ce';
        c.fillText(view.hint+'  ›',159,y+38,150);
        this.targets.push({x:65,y,w:260,h:56,action:()=>this.open('river')});
      }
    }
    // 加分从原牌位上浮，连续点下一张时仍可读，最多保留三条。
    this.pops=(this.pops||[]).filter(p=>now-p.at<630&&p.game===g);
    for(const p of this.pops){
      const q=Math.max(0,(now-p.at)/630),c=this.ctx;
      c.save();c.globalAlpha=Math.min(1,q*7,(1-q)*3);
      const x=p.x,y=p.y-35*ease(q);
      if(p.light)lantern(c,x+(45-x)*q,y+(this.top+100-y)*q,1.35,-.2+q*.5);
      this.text('+'+p.value,x+1,y+2,22,'#20433c','center');
      this.text('+'+p.value,x,y,22,'#ffe898','center');c.restore();
    }
    if(this.coach){
      const c=this.ctx;c.fillStyle='#ffe49a';c.font='bold 13px sans-serif';c.textAlign='center';
      c.fillText(this.tr(this.coach.key),195,this.top+155,185);
    }else if(!g.lesson&&(!g.mode||g.mode==='main')&&starGoal(g.level))this.text('☆ '+this.tr(starGoal(g.level)),195,this.top+155,12,'#ffda93','center');
    if(!this.coach&&mainStage(g)&&!starGoal(g.level)){
      const tip=stageTip(g,(key,args)=>this.tr(key,args));
      this.ctx.font='12px sans-serif';this.text(tip,195,this.top+155,Math.min(12,12*179/Math.max(1,this.ctx.measureText(tip).width)),'#ffdc91','center');
    }
    if(mainStage(g)==='bloom'){
      const petals=Math.min(6,g.tiles.filter(t=>t.place==='matched').length/2);
      for(let i=0;i<petals;i++){
        const a=i*Math.PI/3;
        this.box(269+Math.cos(a)*8,this.top+35+Math.sin(a)*8,8,8,'#ffaba2',4);
      }
    }
    if(g.lesson)this.wrap(this.tr(cue.message),25,this.top+177,342,12,'#ffe5a1');
    if(fx?.kind==='deal'&&!g.lesson){const a=Math.min(1,elapsed/160)*Math.min(1,Math.max(0,(1050-elapsed)/250));this.ctx.save();this.ctx.globalAlpha=a;this.box(100,this.top+182,190,42,'#eee4cc',2);drawScrollCorners(this.ctx,103,this.top+185,184,36,'#bca574');cTitle(this.ctx,g.mode==='daily'?g.dailyDate:this.tr('第 {level} 关',{level:g.level}),195,this.top+203,18,'#3d5c49');this.ctx.restore();}
    if(g.mode==='quest')this.text(this.clueText&&this.hints.length?this.clueText:trailGoal(g,k=>this.tr(k)),195,this.height-this.bottom-70,12,'#ebd8a3','center');
    const y=this.height-this.bottom-51;['shuffle','hint','undo'].forEach((kind,i)=>this.gameButton(`${this.tr({shuffle:'洗牌',hint:'提示',undo:'撤销'}[kind])} ${g.level===1&&kind!=='shuffle'?this.tr('免费'):this.s.save.inventory[kind]}`,18+i*124,y,106,46,()=>this.tool(kind),kind==='shuffle'&&(g.level<6||g.mode==='quest')));
  }
  animate(kind,data={},done=()=>{}) {
    if(!this.s.save.settings.motion||this.p.reducedMotion?.()){done();return;}
    this.busy=true;this.s.pause(true);this.fx={kind,...data,started:this.lastFrame,duration:kind==='deal'?1050:kind==='pick'?data.matched?(this.s.game?.status==='won'?LAST_MS:MATCH_MS):180:300,done};
  }
  finishFx(){if(!this.fx)return;const done=this.fx.done;this.fx=null;this.busy=false;this.s.pause(!!this.panel||this.screen!=='game');done();}
  open(panel,skipGuide=false){
    this.homeReadyAt=null;
    if(panel==='panorama')this.sceneIndex=sceneView(this.s.save).i;
    if(panel==='album'||panel==='rewards')this.hubTab=0;
    if(panel==='decks'){
      this.focusDeck=wishDeck(this.s.save)?.id;
      const col=this.s.save.collection;
      if(col.deckSeen!==col.claimed.length){col.deckSeen=col.claimed.length;this.s.persist();}
    }
    const id=guideForPanel(panel);
    // 换装、画卷的说明和操作同屏，首次查看也能直接点京剧试玩。
    if(!skipGuide&&id&&!['decks','collection'].includes(id)&&!this.s.save.lifecycle.guides.includes(id)){
      this.guide=GUIDE_CONFIG[id];this.guideId=id;this.afterGuide=()=>this.open(panel,true);return this.open('guide',true);
    }
    // 自动收尾时手指可能还在点最后几张牌。只保护首次弹出的结算，二级菜单返回可立即点。
    if(panel==='win'&&!this.panel)this.winReadyAt=this.lastFrame+300;
    if(panel!==this.panel)this.panelAt=this.lastFrame;
    this.noticeUntil=0;this.lanternFx=null;this.s.pause(true);if(panel==='lantern'){startLantern(this.s.save);if(!lanternView(this.s.save).won)this.lanternReceipt=null;this.s.persist();}if(panel==='profile')this.profileDraft={...this.s.save.localProfile};if(panel==='levels')this.levelPage=Math.floor((Math.min(this.s.save.unlocked,this.s.catalog.manifest.total)-1)/10);if(panel==='chapters')this.chapterPage=Math.floor(this.levelPage/10);this.panel=panel;this.scroll=0;this.notice='';}
  close(){
    // 离开面板时清理短提示，不能占用首页底栏的下一次点击。
    if(this.noticeUntil){this.notice='';this.noticeUntil=0;}
    this.homeReadyAt=null;
    // 从结算去看奖励、换装或榜单后，回到原结算，不让玩家落在空牌桌。
    if(!this.afterGuide&&this.screen==='game'&&['won','lost'].includes(this.s.game?.status)){
      this.guideId=null;this.open(this.s.game.status==='won'?'win':'lost');return;
    }
    if(this.panel==='guide'&&acknowledgeGuide(this.s.save,this.guideId))this.s.persist();this.guideId=null;this.lanternFx=null;this.panel=null;this.scroll=0;this.s.pause(this.screen!=='game');if(this.afterGuide){const fn=this.afterGuide;this.afterGuide=null;fn();}}
  guided(panel){this.open(panel);}
  async start(level=null,date=null,confirmed=false) {
    const result=this.s.start(level,{date,confirmed});
    if(result.confirm){if(await this.p.confirm(this.tr(date?'更换挑战？':'替换当前主线牌局？'),this.tr(date?'会替换尚未完成的每日挑战，主线牌局不受影响。':'选关会开始一局新的游戏，当前主线的未完成牌局将被替换。挑战牌局和已获得奖励会保留。')))return this.start(level,date,true);return;}
    if(result.complete){this.open('campaign');return;}if(!result.ok)return;
    this.panel=null;this.showGrowth=false;this.screen='game';this.hints=[];this.notice='';
    this.animate('deal',{},()=>{if(this.s.game.status==='lost')this.open('lost');else if(!this.s.game.mode&&this.s.game.level>=6&&!this.s.save.lifecycle.guides.includes('shuffle')){this.guideId='shuffle';this.guide=GUIDE_CONFIG.shuffle;this.open('guide');}});
  }
  async startQuest(n,confirmed=false,upgrade=false){
    const result=this.s.startQuest(n,confirmed,upgrade);
    if(result.confirm){if(await this.p.confirm(this.tr('替换未完游历？'),this.tr('当前游历将被替换，主线和每日挑战残局保留。')))return this.startQuest(n,true,upgrade);return;}
    if(!result.ok)return;this.panel=null;this.showGrowth=false;this.screen='game';this.hints=[];this.notice='';this.animate('deal',{},()=>{if(this.s.game.status==='lost')this.open('lost');});
  }
  take(id) {
    if(this.busy||this.panel||this.hidden)return;
    const g=this.s.game,tile=g.tiles[id];if(!tile||!isFree(g.tiles,tile)){const clue=tile&&g.mode==='quest'?gateClue(g,tile,k=>this.tr(k)):null;
      if(clue){this.hints=clue.ids;this.clueText=clue.text;this.notice='';return;}
      this.blockCue={game:g,ids:blockingTiles(g.tiles,tile),until:this.lastFrame+1500};
      this.notice=this.tr(blockedReason(g.tiles,tile));this.noticeUntil=this.lastFrame+2000;return;}
    this.blockCue=null;
    if(revealTile(g,tile)){
      this.s.persist();this.notice='';if(this.s.save.settings.sound)this.p.sound?.(false);return;
    }
    const source=this.layout().get(id),target=this.trayRect(g.tray.length),index=g.tray.findIndex(i=>g.tiles[i].face===tile.face),mate=index>=0?this.trayRect(index):null;
    const wasSpecial=g.stageWon,prevScore=g.score,goal=riverBanked(this.s.save,g)?null:riverGoal(g);
    const motion=this.s.save.settings.motion&&!this.p.reducedMotion?.();
    const covered=motion?g.tiles.filter(t=>t.place==='board'&&!isFree(g.tiles,t)):[];
    const result=this.s.select(id);if(!result.ok)return;this.clueText='';this.hints=[];this.notice='';
    if(this.s.save.settings.sound)this.p.sound?.(result.matched,g.combo);if(this.s.save.settings.vibration)this.p.vibrate?.();
    // 短暂照亮这一手新打开的位置，不改变点击区域或等待下一手的时长。
    this.openCue=motion?{at:this.lastFrame,game:g,ids:covered.filter(t=>isFree(g.tiles,t)).map(t=>t.id)}:null;
    if(result.matched&&motion){
      const light=goal&&!goal.miss&&goal.pending.includes(tile.face);
      this.pops=[...(this.pops||[]).slice(-2),{at:this.lastFrame,x:source.x+source.w/2,y:source.y+source.h/2,value:g.score-prevScore,game:g,light}];
    }
    this.animate('pick',{source,target,mate,index,partner:g.tiles[result.ids[1]],tile:{...tile},earned:!wasSpecial&&g.stageWon,matched:result.matched,unlocked:result.unlocked},()=>{if(g.status==='won'){if(g.lesson&&(g.lessonStage||0)<2){this.s.nextLesson();this.animate('deal');return;}this.open('win');this.celebration=this.lastFrame;}else if(g.status==='lost')this.open('lost');else if(g.mode==='quest'&&!g.tiles.some(t=>isFree(g.tiles,t)))this.open('blocked');});
  }
  tool(kind) {
    if(this.busy)return;this.pops=[];const before=this.layout();this.s.game?.tray.forEach((id,i)=>before.set(id,this.trayRect(i)));const result=this.s.tool(kind);
    if(!result.ok){if(result.blocked)this.open('blocked');else this.open('supplies');return;}
    this.close();this.clueText='';this.hints=result.ids||[];
    if(kind==='revive'&&this.s.game.failedAttempts>=2){
      this.hints=hint(this.s.game);revealHints(this.s.game,this.hints);this.s.persist();
      this.notice=this.tr(this.hints.length?'先试试高亮的一对，免费':'先从边缘取牌，腾出空间');this.noticeUntil=this.lastFrame+2200;
    }
    if(kind==='hint'){revealHints(this.s.game,this.hints);this.s.persist();}
    if(kind!=='hint')this.animate(kind==='shuffle'?'deal':'restore',{before});
  }
  tryDeck(id,kind=0){this.trial=trialBoard(id,kind);this.open('trial');}
  wear(id){
    if(!equipDeck(this.s.save,id))return;
    if(this.screen==='game'&&mainStage(this.s.game)==='opera')this.s.game.customDeck=true;
    this.s.persist();if(this.panel!=='lantern')this.close();this.notice=this.tr('已使用 · {name}',{name:this.tr(DECKS.find(d=>d.id===id).name)});
    this.noticeUntil=this.lastFrame+1900;
  }
  route(metric){
    if(metric==='main')return this.start();
    if(metric==='lantern'){
      const s=this.s.save,n=Math.min(20,Object.keys(s.lantern.completed).length+1);
      startLantern(s,n);this.lanternHint=null;this.open('lantern');return;
    }
    if(['album','daily'].includes(metric)){const day=dayKey(this.s.time());this.month=metric==='album'?albumMonth(this.s.save,day):day.slice(0,7);}
    this.open(metric==='quest'?'quests':'daily');
  }
  goalText(){
    const s=this.s.save,n=s.collection.claimed.length;
    if(wishDeck(s))return wishLabel(s,(k,args)=>this.tr(k,args));
    const d=n<6?DECKS.find(v=>v.id==='opera'):nextDeck(s);
    return d?this.tr('再收藏 {count} 件，解锁 {name}',{count:d.need-n,name:this.tr(d.id==='opera'?'京剧 · 梨园雅集':d.name)}):this.tr('全部牌面套装已解锁');
  }
  collectionTarget(metric){const goal=nextCollectible(this.s.save,metric);if(!goal)return null;return {goal,label:this.tr(goal.ready?'新藏品待收录':'下一件旅途藏品')+' · '+this.tr(goal.item.name),detail:this.tr(collectionMetricName(metric))+` ${goal.route.value}/${goal.route.target}`};}
  openCollectionTarget(item){this.s.save.collection.court=item.court;this.s.persist();this.open('collection');}
  reward(r,plus=true){return['hint','undo','shuffle'].map((k,i)=>r[k]||!plus?`${this.tr(['提示','撤销','洗牌'][i])} ${plus?'+':''}${r[k]||0}`:'').filter(Boolean).join(' · ');}
  claim(fn,panel){
    const before={...this.s.save.inventory},result=this.s.mutate(fn);
    this.open(panel);
    if(result){
      const got=this.reward(Object.fromEntries(Object.keys(before).map(k=>[k,this.s.save.inventory[k]-before[k]])));
      this.notice=got||this.label('奖励已领取','Reward received');
      this.noticeUntil=this.lastFrame+1800;this.celebration=this.lastFrame;
    }
  }
  async restart(){if(await this.p.confirm(this.tr('重新开始？'),this.tr('将恢复本关初始牌局，已消耗的道具不会返还。通关记录会保留。'))){this.s.restart();this.close();this.animate('deal');}}
  routeVoyage(row){
    const {go,value}=row;
    if(go==='deck-preview'){this.previewDeck=value;this.open('deck-preview');return;}
    if(go==='secret'){
      const t=secretBoard(this.s.save,this.s.time());
      if(t){this.trial=t;this.open('trial');}else this.open('rewards');
      return;
    }
    if(go==='river-level'){
      const current=this.s.save.game;
      const goal=riverGoal(current);
      if(current?.level===value&&current.status==='playing'&&goal&&!goal.miss)return this.start();
      return this.start(value);
    }
    if(go==='wear-river'){
      if(this.s.mutate(s=>wearRiver(s,!!value))){this.screen='home';this.close();this.homeReadyAt=null;}
      return;
    }
    if(go==='scene'){this.sceneIndex=value;this.scroll=0;return;}
    if(go==='wear-scene'){
      if(this.s.mutate(s=>selectScene(s,value))){this.screen='home';this.close();this.homeReadyAt=null;}
      return;
    }
    if(go==='wear-frame'){
      if(this.s.mutate(s=>claimAndEquip(s,'frame',value)))this.open('profile');
      return;
    }
    if(go==='role-stamps'){this.open('album');this.hubTab=2;return;}
    this.homeAction(go);
  }
  panelData() {
    const save=this.s.save,g=this.s.game,now=this.s.time(),tr=(x,v)=>this.tr(x,v),L=(a,b)=>this.label(a,b),rows=[];
    const text=value=>rows.push({text:value});const button=(label,action,disabled=false,primary=false)=>rows.push({label,action,disabled,primary});
    const nav=(label,panel)=>button(tr(label),()=>this.open(panel));let title='';
    const collectionGoal=metric=>{
      const receipt=metric==='lantern'?this.lanternReceipt:this.s.receipt;
      if(receipt?.items?.length){
        const item=receipt.items[0];
        text(tr('已收录入画 · {name}',{name:receipt.items.map(t=>tr(t.name)).join(' · ')}));
        const deck=receipt.decks.at(-1);
        if(deck){
          const selected=save.settings.deck===deck.id;
          rows.push({gift:deck,label:tr(selected?'使用中':'立即使用'),action:()=>this.wear(deck.id),disabled:selected});
        }
        else text(this.goalText());
        button(tr('查看山水游记'),()=>this.openCollectionTarget(item));return;
      }
      const v=this.collectionTarget(metric);if(v){text(v.label+' · '+v.detail);button(tr(v.goal.ready?'收藏并摆放':'查看获取路线'),()=>this.openCollectionTarget(v.goal.item));}};
    switch(this.panel){
      case 'river':case 'panorama':case 'climb':case 'hunt':case 'show':case 'fortune':{
        const view=voyagePanel(save,now,this.panel,tr,this.sceneIndex);
        title=view.title;
        for(const row of view.rows)rows.push(row.go?{...row,action:()=>this.routeVoyage(row)}:row);
        break;
      }
      case 'guide': title=tr(this.guide.title);text(tr(this.guide.text));button(tr('知道了，继续'),()=>this.close());button(tr('跳过说明'),()=>this.close());break;
      case 'guide-list':title=tr('功能说明');for(const guide of Object.values(GUIDE_CONFIG)){text(tr(guide.title));text(tr(guide.text));}break;
      case 'win':
        title=g.lesson?tr('做得好！'):tr('完成这一局');
        if(g.lesson){
          text(tr('先拿一张，露出它的同伴。四格放满不同牌就会失败，可以免费复活。'));
          button(tr('开始第 1 关'),()=>this.start(1,null,true));break;
        }
        const lights=riverView(save,tr),newLight=riverReceipt(g,tr);
        const missed=riverGoal(g)?.miss&&!riverBanked(save,g);
        const upcoming=!g.mode&&riverLevel(g.level+1)&&lights.count<10&&!save.voyage.river?.includes(g.level+1);
        if(newLight||missed||upcoming){
          const line=newLight||tr(missed?'错过灯牌，可重玩':'下一关 · 灯河夜游');
          rows.push({river:lights,line,arrival:!!newLight,action:()=>this.open('river')});
          title=tr(perfectWin(g)?'完美':'圆满')+' · '+tr('第 {level} 关',{level:g.level});
        }else rows.push({seal:tr(perfectWin(g)?'完美':'圆满')});
        if(mainStage(g)==='opera'&&g.level<=38)text(tr('戏印')+' · '+tr(roleAt(g.level))+'  '+tr('已获得'));
        text(`${tr('分数')} ${g.score}   ${tr('用时')} ${clock(g.elapsed)}   ${tr('最高连击')} ${g.bestCombo}`);
        if(this.s.receipt?.firstClear||this.s.receipt?.chapter){
          const paid=this.reward(this.s.receipt.reward);
          text((!g.mode?'+10 XP':g.mode==='daily'?'+15 XP':'+12 XP')+(paid?'  ·  '+paid:''));
        }
        const earned=earnedSeals(save,g,tr);
        if(earned)text(earned);
        const prints=printReceipts(save,g,tr);
        const showPrints=()=>{
          if(prints.length)rows.push({prints});
          if(prints.some(p=>p.source==='week')||earned){
            rows.push({climb:climbView(save,now,tr),action:()=>this.open('climb')});
          }
        };
        // 继续按钮先于可滚动的成长明细，小屏无需翻完奖励列表才能继续。
        if(!g.lesson&&g.mode==='quest'){button(tr(g.questId<QUEST_COUNT?'下一处风景':'查看旅途藏品'),()=>{if(g.questId<QUEST_COUNT){this.questSelected=g.questId+1;this.open('quest-intro');}else this.open('collection');});showPrints();collectionGoal('quest');nav('机关游历','quests');break;}
        const main=!g.mode||g.mode==='main',receipt=this.s.receipt;
        if(g.mode==='daily')nav('每日挑战','daily');
        else{
          const total=this.s.catalog.manifest.total,next=g.level+1,challenge=next<=total&&next>=10&&next%5===0;
          const chapter=chapterView(save,g.level,total);
          const label=next>total?tr('主线已全部完成'):tr(challenge?'挑战第 {level} 关':'第 {level} 关',{level:next});
          rows.push({label,chapter,challenge,action:()=>this.start(next>total?null:next),primary:true});
        }
        // 新解锁的实物先展示，其他进度排在继续按钮之后。
        const unlocked=receipt?.decks?.length&&receipt?.items?.length;
        if(unlocked)collectionGoal(main?'main':'daily');
        const wish=wishLabel(save,tr);
        if(wish&&!receipt?.decks?.some(d=>d.id===save.collection.wish)&&(!receipt?.items?.length||unlocked))
          button(wish+'  ›',()=>this.open('decks'));
        if(main&&receipt?.rank&&receipt.climbed>0)
          button(tr('本地模拟周榜 · 第 {rank} 名',{rank:receipt.rank})+'  ↑'+receipt.climbed+'  ›',()=>{this.rankMode='week';this.open('ranks');});
        showPrints();
        if(!g.mode||g.mode==='main'){
          const tip=this.s.receipt?.firstClear&&milestone(save,g.level);
          const piece=arrival(save,g,this.s.receipt,tr);
          if(piece)button(piece+'  ›',()=>this.open('panorama'));
          if(this.s.receipt?.feat)text('✦ '+tr('巧解')+' +5 XP');
          if(mainStage(g)==='opera'&&g.level<=38)button(tr('查看戏印'),()=>{this.open('album');this.hubTab=2;});
          if(tip)button(tr(tip.key)+'  ›',()=>this.homeAction(tip.action));
          if(this.s.receipt?.star)text('★ '+tr('已获得挑战星'));
          if(this.s.receipt?.chest)text(tr('连胜宝箱')+' · '+tr(({hint:'提示',undo:'撤销',shuffle:'洗牌'})[this.s.receipt.chest])+' +1');
          text(streakText(save,tr));
        }
        if(g.mode==='daily')text(tr(goalDescription(g))+' · '+tr(save.journey.daily[g.dailyDate]?.stamp?'已获得印章':'可重玩争取印章'));
        if(!unlocked)collectionGoal(g.mode==='daily'?'daily':'main');
        if(!g.lesson)button(tr(this.showGrowth?'收起详情':'成长与收获')+(this.showGrowth?'  −':'  +'),()=>{this.showGrowth=!this.showGrowth;});
        if(!g.lesson&&this.showGrowth){const growth=growthView(save,g,this.s.catalog.manifest.total,now);text(tr('成长与收获'));if(g.mode!=='daily'){text(tr(growth.chapter.name)+` · ${growth.chapter.done}/${growth.chapter.total}`);if(this.s.receipt?.rank&&!this.s.receipt.climbed)text(tr('周榜第 {rank} 名',{rank:this.s.receipt.rank})+' · '+tr('上升 {count} 名',{count:this.s.receipt.climbed}));}for(const task of growth.tasks)text(`${tr(task.name)} · ${task.value}/${task.target}`);for(const a of growth.next)text(`${tr(a.name)} · ${a.value}/${a.target}`);button(tr('领取全部已达标奖励')+` · ${growth.ready}`,()=>this.claimAll(),!growth.ready);}

        nav('排行榜','ranks');button(tr('返回首页'),()=>{this.screen='home';this.close();});break;
      case 'blocked':title=tr('这条路线走不通');text(tr(g.mode==='quest'?'这局无法继续清空，可以撤销或重开。检查不扣提示。':'已确认当前残局无法直接清空。可以撤销、洗牌或重开；这次检查不扣提示。'));button(tr('撤销上一步'),()=>this.tool('undo'),!g.history.length||(g.level>1&&save.inventory.undo===0));if(g.mode!=='quest')button(tr('洗牌'),()=>this.tool('shuffle'),g.level<6||save.inventory.shuffle===0);button(tr('重新开始'),()=>this.restart());nav('道具补给与奖励','supplies');break;
      case 'lost':title=tr('托盘满了');text(tr((g.failedAttempts||0)>=2?'这局可以慢慢来。先免费放回托盘，或用提示寻找突破口。':'四个位置已被占满。可以撤销上一步，或将托盘里的牌放回棋盘后继续。'));button(tr('放回棋盘 · 免费复活'),()=>this.tool('revive'));button(tr('撤销上一步'),()=>this.tool('undo'));button(tr('重新开始'),()=>this.restart());nav('道具补给与奖励','supplies');break;
      case 'campaign':title=tr('主线已全部完成');text(L('已完成当前全部关卡，继续挑战每日牌局，或重玩喜欢的关卡。','All current levels cleared. Try daily challenges or replay a favorite.'));nav('每日挑战','daily');nav('选择关卡','levels');nav('成就与收藏','achievements');break;
      case 'more':
        title=tr('更多');
        for(const link of moreLinks(save))rows.push({label:tr(link.name),detail:tr(link.detail),action:()=>this.homeAction(link.action)});
        break;
      case 'play-garden':
        title=tr('旅途小玩');text(tr('换一种方式，慢慢玩。无需门票，不消耗麻将道具。'));button(tr('灯阵寻路')+` · ${Object.keys(save.lantern.completed).length}/20`,()=>{this.lanternHint=null;this.open('lantern');});text(tr('旋转道路，把灯火送到每盏灯笼。'));nav(lanternMilestones(save).some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑','lantern-rewards');nav('机关游历','quests');nav('山水游记','collection');break;
      case 'lantern-rewards':
        title=tr('灯阵里程碑');text(tr('全年开放，不限时；按不同灯阵关卡计数，奖励永久保留。'));
        for(const m of lanternMilestones(save)){text(`${tr(m.name)} · ${m.value}/${m.target} · ${m.reward?this.reward(m.reward):tr('永久纪念章')}`);button(tr(m.claimed?'已领取':m.ready?'领取奖励':'未达成'),()=>this.claim(s=>claimAchievement(s,m.id),'lantern-rewards'),!m.ready);}
        nav('继续灯阵','lantern');break;
      case 'lantern-levels':
        title=tr('选择灯阵');text(tr('20 关 · 不限时 · 提示与撤销免费'));
        for(const l of LANTERN_LEVELS)button(`${save.lantern.completed[l.id]?'✓ ':''}${tr('灯阵 · 第 {level} 关',{level:l.id})}`,()=>{if(startLantern(save,l.id)){this.lanternHint=null;this.open('lantern');}},!lanternUnlocked(save,l.id));nav('继续灯阵','lantern');break;
      case 'lantern': {
        const v=lanternView(save);title=tr('灯阵 · 第 {level} 关',{level:v.level.id});
        text(tr('点击道路顺时针旋转，连接左上角灯源与所有灯笼。'));
        rows.push({lantern:v});text(tr(v.won?'灯火相连，画卷亮了！':'灯笼 {lit}/{total} · 旋转 {moves} 次',{lit:v.level.goals.filter(i=>v.lit.has(i)).length,total:v.level.goals.length,moves:v.moves}));
        if(this.lanternHint&&!v.won)text(tr('白框道路再顺时针转 {count} 次，对准虚线方向。',{count:this.lanternHint.rotations}));
        if(v.won){button(tr(v.level.id<20?'下一处灯景':'二十关圆满 · 巡灯人'),()=>{if(v.level.id<20){startLantern(save,v.level.id+1);this.lanternHint=null;this.open('lantern');}else this.open('lantern-levels');});if(festivalViews(save,now).some(f=>f.status==='active'||f.status==='claim'))nav('查看灯会奖励','festivals');}
        else{button(tr('免费提示'),()=>{this.lanternHint=this.s.mutate(s=>hintLantern(s));});button(tr('撤销'),()=>{this.s.mutate(s=>undoLantern(s));this.lanternHint=null;},!v.undo);}
        if(save.lantern.completed[v.level.id])text(tr('最佳 {moves} 次旋转 · 累计通关 {clears} 次',save.lantern.completed[v.level.id]));
        if(v.won){const next=lanternMilestones(save).find(m=>!m.claimed);text(next?`${tr(next.name)} · ${next.value}/${next.target}`:tr('灯阵纪念章已收藏，可随时重玩刷新纪录。'));}
        nav(lanternMilestones(save).some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑','lantern-rewards');
        nav('选择灯阵','lantern-levels');button(tr('重玩本关'),async()=>{if(await this.p.confirm(tr('重玩本关'),tr('恢复本关初始路线，通关记录保留。'))){this.s.mutate(s=>restartLantern(s));this.lanternHint=null;this.open('lantern');}});
        text(tr('20 关 · 不限时 · 提示与撤销免费'));if(v.won)collectionGoal('lantern');nav('旅途小玩','play-garden');break;
      }
      case 'album':
      case 'rewards': {
        const album=this.panel==='album',tab=this.hubTab||0,labels=album?ALBUM_TABS:REWARD_TABS;
        title=tr(album?'收藏图鉴':'活动奖励');
        rows.push({tabs:labels.map(v=>tr(v)),tab});
        if(tab===0&&album)rows.push({river:riverView(save,tr),line:tr('灯河夜游'),action:()=>this.open('river')});
        if(album){
          if(tab===0)text(tr('选择画卷，查看风物与获取路线'));
          if(tab===2)text(tr('集齐生旦净丑四枚戏印')+' · '+tr('梨园流光'));
          for(const item of albumEntries(save,now,tab,tr))rows.push({entry:item});
        }else{
          const {count,cards}=rewardCards(save,now,tab,tr,r=>this.reward(r));
          if(tab===0)button(count?tr('领取全部已达标奖励')+' · '+count:tr('暂无待领奖励'),()=>this.claimAll(),!count,true);
          if(tab===2||tab===0&&(save.voyage.river?.length||0)<10)rows.push({river:riverView(save,tr),line:tr('灯河夜游'),action:()=>this.open('river')});
          for(const card of cards)rows.push({card});
          if(tab===0){text(streakText(save,tr));text(tr('主线首胜连续 3、5、10 关各开一次宝箱。满盘会中断，已获奖励保留。'));}
        }
        break;
      }
      case 'collection': {
        title=tr('山水游记')+' · '+save.collection.claimed.length+'/'+COLLECTIBLES.length;
        const court=save.collection.court;
        nav('山河拼图','panorama');
        text(tr('闯关收集风物，自动绘入画卷。收起也算收藏，换牌面不消耗藏品。'));
        text(this.goalText());button(tr('换牌面'),()=>this.open('decks'),false,true);
        rows.push({court});rows.push({courtNav:court});
        if(save.settings.deck==='opera')rows.push({operaBanner:true});
        nav('收藏图鉴','album');
        for(const item of COLLECTIBLES.filter(c=>c.court===court)){
          const {owned,routes}=collectibleProgress(save,item),placed=save.collection.placed.includes(item.id);
          rows.push({treasure:COLLECTIBLES.indexOf(item)});
          if(owned)button(tr(placed?'收起':'摆放'),()=>{placeCollectible(save,item.id);this.s.persist();this.scroll=0;});
          else for(const route of routes)button(routeLabel({item,route},tr),()=>this.route(route.metric));
        }break;
      }
      case 'decks': {
        title=tr('换牌面')+' · '+tr('藏品')+' '+save.collection.claimed.length;
        text(tr('点选样张，可换牌或试玩'));
        const order=deckOrder(save,dayKey(now)),featured=order[1];
        if(this.focusDeck)order.sort((a,b)=>Number(b.id===this.focusDeck)-Number(a.id===this.focusDeck));
        for(const d of order){
          const owned=deckOwned(save,d.id),selected=save.settings.deck===d.id&&!(this.screen==='game'&&mainStage(g)==='opera'&&!g.customDeck&&g.status==='playing');
          const active=d===order[0],n=save.collection.claimed.length;
          const name=tr(d.id==='opera'?'京剧 · 梨园雅集':d.name);
          const status=owned?tr(selected?'使用中':'已解锁'):tr('藏品')+' '+n+'/'+d.need;
          rows.push({deck:d.id,swatch:true,active,name,status,owned,selected,ratio:owned?1:n/d.need,
            featured:d===featured,action:()=>{this.focusDeck=d.id;this.scroll=0;}});
          if(!active)continue;
          button(tr(selected?'使用中':owned?'使用这套牌面':'去收集'),()=>{if(owned)this.wear(d.id);else{this.wanted=d;this.open('routes');}},selected,true);
          // 两个次操作共用一行，给下一套牌面留出样张位置。
          button(tr('免费试玩'),()=>this.tryDeck(d.id,d.id==='opera'?4:0));
          rows.at(-1).half='left';
          button(tr('查看牌谱')+' · '+printView(save,d.id).count+'/18',()=>{this.previewDeck=d.id;this.open('deck-preview');});
          rows.at(-1).half='right';
          if(!owned||save.collection.wish===d.id){
            button(tr(save.collection.wish===d.id?'取消心愿':'设为心愿')+' · '+tr(d.name),()=>{
              toggleWish(save,d.id);this.s.persist();this.scroll=0;
            });
          }
        }break;
      }
      case 'routes':{
        title=tr(this.wanted.id==='opera'?'京剧 · 梨园雅集':this.wanted.name);text(deckProgress(save,this.wanted,tr));
        text(tr('各条路线可以混着玩。同一风物只算一次，达标自动获得。'));
        if(this.wanted.id==='opera')text(tr('只玩主线到第 20 关，或只玩灯阵到第 12 关，都能集齐 6 件。'));
        for(const [i,goal] of routesFor(save).entries())button(routeLabel(goal,tr),()=>this.route(goal.route.metric),false,i===0);
        nav('山水游记','collection');nav('返回牌面套装','decks');break;
      }
      case 'trial':{
        const trial=this.trial;title=tr('免费试玩')+' · '+tr(DECKS.find(d=>d.id===trial.id).name);
        const mode=TRIALS[trial.kind],deck=DECKS.find(d=>d.id===trial.id),owned=deckOwned(save,trial.id);
        if(trial.secret){
          title=tr('夜市寻灯');text(tr(mode.tip));
          if(trial.matched.length!==8)rows.push({trial});
          else{text(tr(save.voyage.stamps.includes('secret-'+trial.secret)?'已收入印章册':'本期已结束'));nav('活动奖励','rewards');}
          break;
        }
        text((trial.kind===4?tr(mode.name)+' · ':'')+tr(mode.tip));
        if(trial.matched.length===8){text(tr('配对完成'));button(tr('再玩一次'),()=>this.tryDeck(trial.id,trial.kind));}
        else rows.push({trial});
        text(deckProgress(save,deck,tr));
        if(!owned)button(tr('去收集'),()=>{this.wanted=deck;this.open('routes');},false,true);
        else if(save.settings.deck!==trial.id)button(tr('使用这套牌面'),()=>this.wear(trial.id),false,true);
        text(tr('试试其他玩法'));
        TRIALS.forEach((v,i)=>{if(i!==trial.kind&&(!v.deck||v.deck===trial.id))button(tr(v.name),()=>this.tryDeck(trial.id,i));});
        if(trial.kind)text(tr('试玩不影响进度和道具。'));
        nav('返回牌面套装','decks');break;
      }
      case 'deck-preview': {
        const deck=this.previewDeck||'classic',d=DECKS.find(d=>d.id===deck);
        const v=printView(save,deck),{goal,route}=albumGoal(save,deck,tr);
        title=tr(d.name)+' · '+tr('牌谱')+' '+v.count+'/18';
        text(goal+(v.owned&&v.tier?'　·　'+tr('点牌边切换'):''));
        rows.push({edges:deck,view:v});
        text(tr('通关收录一张本局缺图，重玩也算。登高另赠当期牌图。'));
        if(v.owned&&v.next&&v.next<=save.unlocked&&save.settings.deck===deck)
          button(tr('去第 {n} 关补图',{n:v.next}),()=>this.start(v.next),false,true);
        else text(route);
        if(!v.owned)button(tr('去收集'),()=>{this.wanted=d;this.open('routes');},false,true);
        else if(save.settings.deck!==deck)button(tr('使用这套牌面'),()=>this.wear(deck),false,true);
        if(deck==='opera')text(tr('生旦净丑，各有风华。人物、行头与乐器，同赏一台好戏。'));
        for(let i=0;i<FACES.length;i+=4)rows.push({deck,faces:FACES.slice(i,i+4),found:v.found});
        nav('返回牌面套装','decks');break;}
      case 'quests': {
        title=tr('机关游历');text(tr('24 处小景：金钥开锁、花露催花，再试组合机关。'));text(tr('完成 3 个主线关卡后开启；游历进度独立保存。'));
        const unfinished=save.questGame;if(unfinished&&unfinished.status!=='won')button(tr('继续游历第 {level} 关',{level:unfinished.questId}),()=>{this.questSelected=unfinished.questId;this.open('quest-intro');});
        for(let n=1;n<=QUEST_COUNT;n++)button(`${save.collection.quests[n]?'✓ ':''}${n} · ${tr(QUEST_TITLES[n-1])}`,()=>{this.questSelected=n;this.open('quest-intro');},!questUnlocked(save,n));nav('查看旅途藏品','collection');break;
      }
      case 'quest-intro': {
        const n=this.questSelected||1;title=tr(QUEST_TITLES[n-1]);const legacy=legacyQuest(save,n);text(tr(questGuide(n,legacy)));text(tr('解开机关后，仍需清空所有牌。机关关可提示、撤销和免费复活，不使用洗牌。'));button(tr(legacy?'继续原局':'进入游历'),()=>this.startQuest(n),!questUnlocked(save,n));
        if(legacy)button(tr('换新版重新挑战'),()=>this.startQuest(n,false,true));nav('机关游历','quests');break;
      }

      case 'settings':
        title=tr('设置');button('中文 / English',()=>{save.settings.language=this.english()?'zh':'en';this.s.persist();});
        for(const [key,label] of [['sound','音效'],['vibration','震动'],['large','大字与大牌面'],['motion','游戏动效'],['autoFinish','残局自动收尾']])button(`${tr(label)} · ${save.settings[key]?L('开','On'):L('关','Off')}`,()=>{save.settings[key]=!save.settings[key];this.s.persist();});
        /* preview-only */
        if(this.p.debug&&this.p.completeDebug)button('DEBUG · '+L('完成当前局','Complete game'),()=>{if(this.p.completeDebug(this.s)){this.open('win');this.celebration=this.lastFrame;}},this.screen!=='game'||!g||g.status==='won');
        /* end-preview */
        nav('换牌面','decks');nav('山水游记','collection');nav('机关游历','quests');nav('牌面与背景','themes');nav('玩法说明','help');nav('功能说明','guide-list');nav('游戏记录','records');nav('游玩小记','play-notes');nav('七日足迹','garden');nav('个人资料','profile');nav('道具补给与奖励','supplies');
        if(this.screen==='game')button(tr('重新开始本关'),()=>this.restart());
        button(L('关于与存档说明','About & local data'),()=>this.open('about'));button(L('更新与恢复','Updates & recovery'),()=>this.open('updates'));break;
      case 'levels':
        title=tr('闯关地图');const chapter=chapterView(save,this.levelPage*10+1,this.s.catalog.manifest.total);
        text(tr('第 {chapter} 章',{chapter:chapter.chapter})+' · '+tr(chapter.name)+` · ${chapter.done}/${chapter.total}`);
        rows.push({map:this.levelPage});
        const specials=Array.from({length:10},(_,i)=>chapter.first+i).filter(n=>stageKind(n));
        text(specials.map(n=>n+' '+tr(stageNames[stageKind(n)])).join(' · '));
        text(tr('章节奖励')+' · '+this.reward(chapterPrize(chapter.chapter,this.s.catalog.manifest.chapterReward))+' · '+tr(chapter.claimed?'已领取':'完成本章全部关卡后自动领取。'));text(L(`第 ${this.levelPage+1} / ${Math.ceil(this.s.catalog.manifest.total/10)} 章`,`Chapter ${this.levelPage+1} / ${Math.ceil(this.s.catalog.manifest.total/10)}`));
        for(const n of [this.levelPage*10+5,this.levelPage*10+10])text((save.adventure.stars.includes(n)?'★ ':'☆ ')+tr('第 {level} 关',{level:n})+' · '+tr(starGoal(n)));
        button(L('章节目录 · 快速跳转','Chapters · Jump to'),()=>this.open('chapters'));
        button(L('定位当前进度','Go to current progress'),()=>this.open('levels'));
        for(let level=this.levelPage*10+1;level<=Math.min(this.s.catalog.manifest.total,(this.levelPage+1)*10);level++)button(`${save.completed[level]?'✓ ':''}${tr('第 {level} 关',{level})}`,()=>this.start(level),level>save.unlocked);
        button(tr('上一章'),()=>{this.levelPage--;this.scroll=0;},this.levelPage===0);button(tr('下一章'),()=>{this.levelPage++;this.scroll=0;},(this.levelPage+1)*10>=this.s.catalog.manifest.total);break;
      case 'chapters': {
        const total=Math.ceil(this.s.catalog.manifest.total/10),first=(this.chapterPage||0)*10;
        title=L('章节目录','Chapters');text(L(`共 ${total} 章 · ${this.s.catalog.manifest.total} 关`,` ${total} chapters · ${this.s.catalog.manifest.total} levels`));
        button(L('定位当前进度','Go to current progress'),()=>this.open('levels'));
        for(let chapter=first;chapter<Math.min(first+10,total);chapter++)button(`${save.chapters[chapter+1]?'✓ ':''}${L(`第 ${chapter+1} 章`,`Chapter ${chapter+1}`)} · ${chapter*10+1}–${Math.min((chapter+1)*10,this.s.catalog.manifest.total)}`,()=>{this.levelPage=chapter;this.panel='levels';this.scroll=0;});
        button(L('前 10 章','Previous 10 chapters'),()=>{this.chapterPage--;this.scroll=0;},first===0);
        button(L('后 10 章','Next 10 chapters'),()=>{this.chapterPage++;this.scroll=0;},first+10>=total);
        button(L('最后一组章节','Last chapter group'),()=>{this.chapterPage=Math.floor((total-1)/10);this.scroll=0;},first+10>=total);break;
      }
      case 'signin': {
        title=tr('每日签到');const v=activityView(save,now);
        rows.push({sign:v});
        button(tr(v.signed?'今日已签到':'领取今日奖励'),()=>this.claim((s,n)=>signIn(s,n),'signin'),v.signed,true);
        text(tr('连续签到 7 天领取一轮奖励，中断后从第 1 天重新开始。'));break;
      }
      case 'tasks':case 'event': {
        const v=activityView(save,now),tasks=this.panel==='tasks';title=tasks?tr('每日任务'):tr(v.event.name);
        nav('节日活动','festivals');
        if(!tasks){text(tr(v.event.name));text(tr('本期开始：{date}',{date:v.week}));text(tr('本期结束：{date} 00:00（北京时间）',{date:new Date(Date.parse(v.week)+7*86400000).toISOString().slice(0,10)}));}
        text(tr(tasks?'每天北京时间 00:00 更新；跨期未领的达标奖励自动补发。':v.event.metric==='challenges'?'本周完成不同日期挑战，可补玩过去日期，重复日期不累计。':'每周一开启新旅程。本周完成不同关卡，收集竹叶并领取奖励。'));
        if(tasks)for(const task of v.tasks){const count=taskCount(v.daily,task),claimed=v.daily.claimed.includes(task.id);text(`${tr(task.name)}  ${Math.min(count,task.target)}/${task.target}\n${this.reward(task.reward)}`);if(!claimed&&count<task.target)button(tr('去完成')+' ›',()=>this.homeAction(task.metric==='challenges'?'daily':'play'));
          else button(tr(claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimTask(s,task.id,n),'tasks'),claimed);}
        else for(const stage of v.event.stages){const claimed=v.weekly.claimed.includes(stage.target);text(`${tr(v.event.metric==='challenges'?'挑战天数':'完成关卡')} ${eventCount(v.weekly)}/${stage.target}\n${this.reward(stage.reward)}`);if(!claimed&&eventCount(v.weekly)<stage.target)button(tr('去完成')+' ›',()=>this.homeAction(v.event.metric==='challenges'?'daily':'levels'));
          else button(tr(claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimEvent(s,stage.target,n),'event'),claimed);}
        button(tr('领取全部已达标奖励'),()=>this.claimAll());nav('查看补发与领奖记录','receipts');break;
      }
      case 'festivals': {
        title=tr('节日活动');const views=festivalViews(save,now);
        const v=views.find(v=>v.config.id===this.festivalId)||views.find(v=>['active','claim'].includes(v.status))||views.find(v=>v.status==='upcoming')||views.at(-1);
        if(!v){text(tr('暂无节日活动，敬请期待。'));break;}
        const c=v.config;this.festivalId=c.id;
        rows.push({festival:v.stages.filter(s=>s.claimed).length,event:c.id});
        text(tr(c.name)+' · '+tr({upcoming:'活动预告',active:'活动进行中',claim:'结束领奖期',ended:'活动已结束'}[v.status]));
        text(tr(c.description));text(tr('灯笼 ×{count}',{count:v.amount}));
        text(tr('活动时间：{start} 至 {end}（北京时间）',{start:c.startsAt.slice(0,10)+' 00:00',end:c.endsAt.slice(0,10)+' 00:00'}));
        text(tr('领奖截止：{date} 00:00（北京时间）',{date:c.claimUntil.slice(0,10)}));
        if(!v.unlocked)text(tr('麻将路线完成 {count} 关后开启；灯阵可直接参与',{count:c.unlockClears}));
        if(v.badge){rows.push({seal:'✦'});text(tr('已收藏：{name}',{name:tr(c.badge)}));}
        nav('玩灯阵寻路','lantern');text(tr('麻将或灯阵任选一路达标，同一任务奖励只领一次。'));
        if(v.status==='active'&&v.unlocked){button(tr('去主线闯关'),()=>this.start());nav('去每日挑战','daily');}
        text(tr('点亮灯景'));
        for(const [i,stage]of v.stages.entries()){
          text(`${stage.claimed?'✦':'◇'} ${tr(stage.name)} · ${Math.min(v.amount,stage.target)}/${stage.target}\n${this.reward(stage.reward)}`);
          if(i===v.stages.length-1)text(tr('永久纪念章：{name}',{name:tr(c.badge)}));
          button(tr(stage.claimed?'已点亮':'点亮并领奖'),()=>this.claim((s,n)=>claimFestivalStage(s,c.id,stage.id,n),'festivals'),!stage.ready);
        }
        text(tr('收集灯笼'));text(tr('本期累计任务；同一主线关卡或挑战日期只计一次，可重玩旧关、补玩旧日期。'));
        for(const m of v.missions){text(`${tr(m.name)} · ${m.value}/${m.target}${m.lanternTarget?' · '+tr('或灯阵 {value}/{target}',{value:m.lanternValue,target:m.lanternTarget}):''}\n${tr('灯笼 ×{count}',{count:m.amount})}`);button(tr(m.claimed?'已领取':m.ready?'收取灯笼':'未达成'),()=>{const result=this.s.mutate((s,n)=>claimFestivalMission(s,c.id,m.id,n));this.open('festivals');if(result){this.notice=tr('灯笼 ×{count}',{count:result.amount});this.celebration=this.lastFrame;}},!m.ready);}
        text(tr('活动结束后不再累计。漏领的达标灯笼自动收取，领奖期后道具与纪念章自动补发。'));
        text(tr('时间以设备为准，离线活动进度仅保存在本机。'));
        if(views.length>1)for(const item of views)button(tr(item.config.name),()=>{this.festivalId=item.config.id;this.open('festivals');});
        nav('返回周活动','event');break;
      }
      case 'supplies':
        title=tr('道具补给与奖励');text(this.reward(save.inventory,false));
        for(const [i,kind] of ['hint','undo','shuffle'].entries()){
          const v=rescueView(save,kind,now);button(`${tr(['提示','撤销','洗牌'][i])} · ${L('免费补给','Free refill')}`,()=>this.claim((s,n)=>claimRescue(s,kind,n),'supplies'),!v.available||(kind==='shuffle'&&(g?.level||save.unlocked)<6));
        }
        nav('每日签到','signin');nav('每日任务','tasks');nav('本周活动','event');nav('成就与收藏','achievements');nav('往期结算与领奖','seasons');text(tr('暂时没有奖励可领时，可以免费重开当前关卡；重开不返还已消耗道具。'));break;
      case 'achievements':
        title=tr('成就与收藏');button(tr('领取全部已达标奖励'),()=>this.claimAll());for(const item of orderedAchievements(save)){const claimed=save.journey.claimed.includes(item.id);text(`${tr(item.name)} ${Math.min(item.target,achievementValue(save,item))}/${item.target} · ${tr(metricName(item.metric))} · ${item.reward?this.reward(item.reward):tr(prizeName(item))}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim(s=>claimAchievement(s,item.id),'achievements'),claimed||achievementValue(save,item)<item.target);}
        nav('节日纪念章','festivals');nav('七日足迹','garden');nav('牌面与背景','themes');nav('个人资料','profile');nav('月度挑战奖励','months');break;
      case 'themes':
        title=tr('牌面与背景');nav('牌面套装','decks');if(save.settings.deck==='opera')button(tr('戏台氛围')+' · '+L(save.settings.operaStage?'开':'关',save.settings.operaStage?'On':'Off'),()=>{save.settings.operaStage=!save.settings.operaStage;this.s.persist();});for(const [id,name]of [['jade','青竹'],['plum','紫藤'],['blue','湖蓝'],['night','星夜'],['maple','枫林']]){const v=unlockView(save,'theme',id);text(tr(name)+(v.owned?'':` · ${tr(metricName(v.item.metric))} ${v.value}/${v.item.target}`));button(v.owned?`${save.settings.theme===id?'✓ ':''}${tr(name)}`:tr(v.ready?'领取并使用':'查看与前往'),()=>{if(v.owned||v.ready){this.s.mutate(s=>claimAndEquip(s,'theme',id));}else {this.unlockTarget={kind:'theme',id};this.open('unlock');}});}
        button(L('切换简约／经典牌面','Switch simple / classic tiles'),()=>{save.settings.face=save.settings.face==='simple'?'classic':'simple';this.s.persist();});break;
      case 'unlock': {
        title=tr('装扮解锁');const target=this.unlockTarget,v=unlockView(save,target.kind,target.id);
        if(!v.item)break;text(tr(v.item.name)+' · '+tr(prizeName(v.item)));text(tr(metricName(v.item.metric))+` ${v.value}/${v.item.target}`);
        const daily=['daily','stamps'].includes(v.item.metric);if(daily)text(tr('挑战按不同日期计数，可补玩，无需连续。'));
        if(v.ready)button(tr('领取并使用'),()=>{this.s.mutate(s=>claimAndEquip(s,target.kind,target.id));this.open(target.kind==='theme'?'themes':'profile');});
        else if(v.item.metric==='roles')button(tr('查看戏印'),()=>{this.open('album');this.hubTab=2;});
        else button(tr(daily?'去每日挑战':'去主线闯关'),()=>this.open(daily?'daily':'levels'));break;
      }
      case 'ranks': {
        title=tr('排行榜');text(L('本地模拟排行 · 对手为模拟角色','Local simulated league · Fictional rivals'));
        button(this.rankMode==='week'?L('切换总榜','View all-time'):L('切换周榜','View weekly'),()=>{this.rankMode=this.rankMode==='week'?'all':'week';this.scroll=0;});
        const v=rankingView(save,this.rankMode,now);text(`${L('我的名次','My rank')} #${v.me.rank} · ${v.me.score}`);
        nav('往期结算与领奖','seasons');for(const item of v.entries)rows.push({ranking:item,name:item.id==='self'?save.localProfile.name:this.english()?item.en:item.zh});break;
      }
      case 'seasons':title=tr('往期结算与领奖');for(const [week,r]of Object.entries(save.lifecycle.seasons).sort().reverse()){text(`${week} · #${r.rank} · ${r.score}\n${this.reward(r.reward)}`);button(tr(r.claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimSeason(s,week,n),'seasons'),r.claimed);}if(!Object.keys(save.lifecycle.seasons).length)text(tr('还没有已结束的参赛周。完成主线关卡参加本周榜，下周一可查看结算。'));break;
      case 'daily': {
        title=tr('每日挑战');text(tr('本月花笺 {n}/16 · 每个日期首胜得一枚，可补玩',{n:Math.min(16,albumCount(save,this.month))}));const today=dayKey(now),unfinished=save.dailyGame;
        const tier=dailyTier(save,today);
        text(dailyLabel(tier,tr)+' · '+tr('首胜得花笺、提示和撤销'));
        text(tr('今日印章目标')+' · '+tr(dailyGoal(today).description));text(tr('额外目标不影响通关奖励；每个日期最多一枚印章。'));
        if(unfinished&&unfinished.status!=='won'&&unfinished.dailyDate!==today)
          button(tr('继续未完挑战')+' · '+unfinished.dailyDate,()=>this.start(null,unfinished.dailyDate));
        button(tr(unfinished?.status!=='won'&&unfinished?.dailyDate===today?'继续未完挑战':save.journey.daily[today]?'重玩今日挑战':'开始今日挑战'),()=>this.start(null,today),false,true);
        nav('月度挑战奖励','months');
        text(this.month);button(tr('上个月'),()=>this.shiftMonth(-1),this.month<='2020-01');button(tr('下个月'),()=>this.shiftMonth(1),this.month>=today.slice(0,7));
        const [year,month]=this.month.split('-').map(Number),count=new Date(Date.UTC(year,month,0)).getUTCDate();
        rows.push({calendar:{month:this.month,count,today,offset:(new Date(Date.UTC(year,month-1,1)).getUTCDay()+6)%7}});
        break;
      }
      case 'months': {
        title=tr('月度挑战奖励');const view=monthView(save,this.month,now);text(`${this.month} · ${view.count}/${view.days}`);
        button(tr('上个月'),()=>this.shiftMonth(-1),this.month<='2020-01');button(tr('下个月'),()=>this.shiftMonth(1),this.month>=dayKey(now).slice(0,7));
        for(const stage of view.stages){text(`${stage.target} ${L('天','days')} · ${this.reward(stage.reward)}`);button(tr(stage.claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimMonth(s,this.month,stage.id,n),'months'),stage.claimed||view.count<stage.target);}
        for(const [month,claims]of Object.entries(save.lifecycle.months).sort().reverse())if(claims.includes('full'))text(`✦ ${month} · ${L('全月纪念章','Monthly keepsake')}`);break;
      }
      case 'profile': {
        title=tr('个人资料');const draft=this.profileDraft||={...save.localProfile},owned=save.journey.frames.includes(draft.frame);
        rows.push({portrait:draft});const player=traveler(save);
        text(draft.name+'  ·  '+tr(player.title)+' Lv.'+player.level+'  '+player.xp+' XP');nav('熊猫旅行','panorama');
        button(L('修改本机昵称','Edit local nickname'),async()=>{const name=await this.p.rename(draft.name);if(name===null)return;const next={...draft,name:name.trim()};if(validProfile(next))this.profileDraft=next;else this.notice=tr('昵称请输入 1–16 个字符。');});
        text(tr('头像')+' · 12 / 12');
        const gallery=(entries,type)=>{for(let i=0;i<entries.length;i+=3)rows.push({gallery:entries.slice(i,i+3).map(([id,label])=>({avatar:type==='avatar'?id:draft.avatar,frame:type==='avatar'?'plain':id,label:tr(label),selected:draft[type]===id,hint:type==='frame'?tr(save.journey.frames.includes(id)?'已拥有':FRAME_HINTS[id]):'',action:()=>{draft[type]=id;}})),type});};
        gallery(Object.entries(AVATARS),'avatar');text(tr('头像框')+` · ${save.journey.frames.length} / ${Object.keys(FRAMES).length}`);text(tr('点击试戴，保存后佩戴。未解锁的头像框也可以预览。'));gallery(Object.entries(FRAMES),'frame');
        if(!owned){text(tr(FRAME_HINTS[draft.frame])+' · '+tr('在成就中领取后可佩戴'));button(tr('查看与前往'),()=>{this.unlockTarget={kind:'frame',id:draft.frame};this.open('unlock');});}
        button(tr('保存资料'),()=>{if(validProfile(draft)&&save.journey.frames.includes(draft.frame)){save.localProfile={...draft};this.s.persist();this.notice=tr('资料已保存到本机。');}},!owned);break;
      }
      case 'garden': {
        title=tr('七日游历');const days=save.retention.gardenDays;rows.push({garden:days.length});text(tr('累计 {count} 天留下足迹',{count:days.length}));text(tr('任意一天完成一局主线、游历或每日挑战，点亮一景。无需连续，错过不会清零。'));
        text(tr('赢满七天，领取云游熊猫头像框'));
        if(days.length===7)button(tr(save.journey.frames.includes('panda')?'使用这枚头像框':'领取并使用'),()=>this.routeVoyage({go:'wear-frame',value:'panda'}),false,true);
        if(days.length===7)button(tr(save.journey.claimed.includes('garden-7')?'已领取':'领取七日成园纪念章'),()=>this.claim(s=>claimAchievement(s,'garden-7'),'garden'),save.journey.claimed.includes('garden-7'));
        else button(tr('开始一局，留下一景'),()=>this.start());text(tr('完成教学后，正式通关即可留下足迹。'));
        text(tr('每日建议，任选一种牌局赢一局即可'));
        for(const v of journeySteps(save,tr))text((v.done?'✓ ':'◇ ')+tr('第 {day} 天',{day:v.day})+' · '+v.title+' · '+v.detail);break;
      }
      case 'play-notes': {
        title=tr('游玩小记');const v=playNotes(save);text(tr('只保存在本机，从本次更新开始记录。'));text(`${tr('开始局数')} ${v.starts} · ${tr('完成局数')} ${v.wins}`);text(`${tr('托盘满次数')} ${v.losses} · ${tr('道具消耗次数')} ${v.tools}`);text(`${tr('完成局平均用时')} ${clock(v.wins?v.seconds/v.wins:0)}`);if(v.usage)text(`${tr('提示')} ${v.usage.hint} · ${tr('撤销')} ${v.usage.undo} · ${tr('洗牌')} ${v.usage.shuffle}`);for(const r of v.hardest)text(`${r.id==='daily'?tr('每日挑战'):r.id.startsWith('quest-')?tr('游历第 {level} 关',{level:r.id.slice(6)}):tr('第 {level} 关',{level:r.id.slice(5)})} · ${tr('托盘满次数')} ${r.losses}`);nav('七日足迹','garden');break;
      }
      case 'records':
        title=tr('游戏记录');text(`${tr('累计胜局')} ${save.journey.wins} · ${tr('累计配对')} ${save.journey.pairs} · ${tr('最高连击')} ${save.journey.bestCombo}`);
        text(this.p.backupMode==='clipboard'?L('导出会复制备份文本，请妥善保存；导入前请先复制原备份文本，仅在点击导入时读取剪贴板。','Export copies backup text. Keep it safe. Copy your backup before importing; clipboard is read only when you tap Import.'):L('导出并妥善保存备份文件，导入会替换当前进度。','Keep an exported backup file. Import replaces current progress.'));button(tr('导出存档'),()=>this.exportFile());button(tr('导入存档'),()=>this.importFile());button(tr('恢复上一份本机备份'),()=>this.restore());nav('个人资料','profile');nav('查看补发与领奖记录','receipts');
        for(const [level,r]of Object.entries(save.completed).sort((a,b)=>+b[0]-a[0]))text(`${tr('第 {level} 关',{level})} · ${r.score} · ${clock(r.elapsed)}`);break;
      case 'receipts':title=tr('查看补发与领奖记录');for(const r of [...save.lifecycle.receipts].reverse())text(`${r.date} · ${tr(r.name)}\n${this.reward(r.reward)}`);if(!save.lifecycle.receipts.length)text(L('暂无记录','No records yet'));break;
      case 'help':title=tr('玩法说明');text(tr('可选牌进入顶部四格托盘，同种牌凑成一对就会消除。'));text(tr('牌面上方没有覆盖，且左侧或右侧至少一边空出时可以选。上下相邻不会阻挡。'));text(tr('四格装满会结束本次尝试。提示会指出可配的一对，撤销可以退回上一步。'));text(tr('第 1 关提示与撤销免费。道具跨关保留，首次通关、签到、任务和活动均可补充。第 6 关解锁洗牌。'));text(tr('福、钥、花标记对应可选目标，首次达成并通关得 5 XP。点冰或雾揭牌，再点取牌。'));break;
      case 'updates':
        title=L('更新与恢复','Updates & recovery');text(`${tr('悠悠闯关乐')} ${this.p.version}`);
        if(this.p.updateState()==='ready'){text(L('新版本已准备好，保存后重新启动。','Update ready. Save progress and restart.'));button(L('保存并更新','Save & update'),async()=>{if(!this.s.persist()){this.notice=L('保存失败，请先导出。','Save failed. Export first.');return;}if(await this.p.confirm(L('更新游戏','Update game'),L('当前进度已保存，确认重新启动？','Progress saved. Restart now?')))this.p.applyUpdate();});}
        else text(this.p.updateState()==='failed'?L('更新下载失败，稍后重新进入重试。当前版本仍可游玩。','Download failed. Reopen later to retry; the current version still works.'):L('暂无已下载的新版本。','No downloaded update available.'));
        button(tr('导出存档'),()=>this.exportFile());button(tr('恢复上一份本机备份'),()=>this.restore());break;
      case 'about':title=L('关于与存档说明','About & local data');text(`${tr('悠悠闯关乐')} ${this.p.version}`);text(L('当前为单机版本，不要求登录，不上传昵称、头像或成绩。排行榜对手是本地模拟角色。','Single-player. No login or nickname, avatar, or score uploads. Leaderboard rivals are fictional local characters.'));text(L('进度保存在当前微信设备。删除游戏数据、换机或清理存储可能丢失进度，请提前导出。导出文件包含本机昵称和游戏进度，分享对象由你选择。','Progress stays on this device. Clearing data or changing devices can lose progress. Export first; files contain your local nickname and game progress. You choose the recipient.'));text(L('反馈时请提供版本、机型及复现步骤，可通过微信右上角菜单反馈。','Include version, device, and steps when reporting a problem through the WeChat menu.'));nav('游戏记录','records');break;
    }
    return{title,rows};
  }
  lanternAct(index,undo=false){
    const reduced=!this.s.save.settings.motion||this.p.reducedMotion?.(),now=this.lastFrame;
    if(this.lanternFx&&!reduced&&now-this.lanternFx.start<220)return;
    const prior=this.s.save.collection.claimed.length,before=lanternView(this.s.save),changed=this.s.mutate((s,n)=>undo?undoLantern(s):turnLantern(s,index,n));if(!changed)return;
    const after=lanternView(this.s.save);this.lanternHint=null;this.lanternFx=createLanternMotion(before,after,now,{index,direction:undo?-1:1,reduced});
    if(after.won){this.scroll=0;this.lanternReceipt=gainsSince(this.s.save,prior);}if(this.s.save.settings.sound)this.p.sound?.(after.won||after.lit.size>before.lit.size);
  }
  drawLanternPanel(){
    const c=this.ctx,tr=(k,v)=>this.tr(k,v),save=this.s.save,top=this.top+6,bottom=this.height-this.bottom-10;
    this.targets=[];c.fillStyle='#633c3299';c.fillRect(0,0,390,this.height);
    const bg=c.createLinearGradient(14,top,376,bottom);bg.addColorStop(0,'#fff3d8');bg.addColorStop(1,'#f0ddb8');this.box(14,top,362,bottom-top,bg,18);
    this.box(14,top,362,62,'#ac2d30',18);c.fillStyle='#ac2d30';c.fillRect(14,top+30,362,32);
    c.strokeStyle='#ba854955';c.lineWidth=1;c.strokeRect(27,top+61,336,1);
    cTitle(c,tr('灯阵寻路'),35,top+32,21,'#fff0c9','left');
    this.box(322,top+12,38,36,'#ffddaa22',18);this.text('×',341,top+30,22,'#ffe6b4','center');this.targets.push({x:322,y:top+12,w:38,h:36,action:()=>this.close()});
    const start=top+72,end=bottom-10;c.save();c.beginPath();c.rect(24,start,342,end-start);c.clip();let y=start-this.scroll;
    const target=(x,ty,w,h,action,disabled=false)=>{const lo=Math.max(start,ty),hi=Math.min(end,ty+h);if(hi>lo)this.targets.push({x,y:lo,w,h:hi-lo,action,disabled});};
    const btn=(label,x,ty,w,action,disabled=false,primary=false,h=48)=>{
      this.box(x,ty,w,h,disabled?'#dbc6a5':primary?'#b92f2d':'#b53730',11);c.strokeStyle=disabled?'#baa17d55':primary?'#d99f5e':'#c8925755';c.lineWidth=1;
      this.text(label,x+w/2,ty+h/2,this.english()?13:14,disabled?'#a28a69':primary?'#fff0c6':'#ffedc8','center');target(x,ty,w,h,action,disabled);
    };
    if(this.panel==='lantern-levels'){
      this.text(tr('新春灯庭'),195,y+10,11,'#a57043','center');cTitle(c,tr('二十处灯景'),195,y+40,23,'#a0332e');this.text(tr('已点亮 {count} / 20',{count:Object.keys(save.lantern.completed).length}),195,y+68,13,'#906347','center');y+=95;
      for(const l of LANTERN_LEVELS){const x=32+((l.id-1)%4)*84,ty=y+Math.floor((l.id-1)/4)*78,owned=!!save.lantern.completed[l.id],unlocked=lanternUnlocked(save,l.id);
        this.box(x,ty,74,66,owned?'#b8372e':unlocked?'#f3d6aa':'#e8d4b3',12);this.text(String(l.id).padStart(2,'0'),x+37,ty+25,21,owned?'#ffedb4':unlocked?'#9f5436':'#baa17c','center');this.text(owned?'✦':unlocked?'◇':'·',x+37,ty+49,12,'#b38a4b','center');
        target(x,ty,74,66,()=>{if(startLantern(save,l.id)){this.lanternHint=null;this.open('lantern');}},!unlocked);
      }y+=390;btn(tr('继续灯阵'),30,y,330,()=>this.open('lantern'),false,true);y+=60;
    }else{
      const v=lanternView(save),lit=v.level.goals.filter(i=>v.lit.has(i)).length;
      this.text(`${tr('新春灯庭')} · ${String(v.level.id).padStart(2,'0')} / 20`,195,y+10,11,'#a57043','center');
      cTitle(c,tr(v.won?'一庭灯火，皆为你亮':v.level.id<=4?'初灯 · 一线微光':v.level.id<=10?'曲径 · 灯影相逢':'深庭 · 万家灯火'),195,y+38,this.english()?18:22,'#9e302b');y+=64;
      this.box(30,y,330,38,'#e4c49455',9);this.text(`✦ ${tr('灯火')}  ${lit} / ${v.level.goals.length}`,45,y+19,13,'#965637');this.text(`${tr('旋转')}  ${v.moves}`,344,y+19,13,'#83533a','right');y+=52;
      drawLanternBoard(c,30,y,330,v,this.lanternHint,{motion:this.lanternFx,now:this.lastFrame,reduced:!save.settings.motion||this.p.reducedMotion?.()});
      const cell=330/v.level.size;v.masks.forEach((mask,i)=>{if(mask&&i>0&&!v.won)target(30+i%v.level.size*cell,y+Math.floor(i/v.level.size)*cell,cell,cell,()=>this.lanternAct(i));});y+=345;
      y+=this.wrap(this.lanternHint&&!v.won?tr('白框道路再顺时针转 {count} 次，对准虚线方向。',{count:this.lanternHint.rotations}):tr(v.won?'灯火相连，画卷亮了！':'轻点转动石板，让灯火沿路相连。'),35,y+5,320,13,'#82583c')+17;
      if(v.won&&this.lanternReceipt?.items.length){
        const item=this.lanternReceipt.items[0],d=this.lanternReceipt.decks.at(-1);
        y+=this.wrap(tr('已收录入画 · {name}',{name:tr(item.name)}),35,y+5,320,14,'#934334')+12;
        if(d){btn(tr(save.settings.deck===d.id?'使用中':'立即使用')+' · '+tr(d.name),30,y,330,()=>this.wear(d.id),save.settings.deck===d.id);y+=58;}
        else {btn(tr('查看山水游记'),30,y,330,()=>this.openCollectionTarget(item));y+=58;}
      }
      if(v.won){btn(tr(v.level.id<20?'下一处灯景':'二十关圆满 · 巡灯人')+' →',30,y,330,()=>{if(v.level.id<20){startLantern(save,v.level.id+1);this.lanternHint=null;this.open('lantern');}else this.open('lantern-levels');},false,true);y+=59;if(festivalViews(save,this.s.time()).some(f=>f.status==='active'||f.status==='claim')){btn(tr('查看灯会奖励'),30,y,330,()=>this.open('festivals'));y+=58;}}
      else{btn('☼ '+tr('免费提示'),30,y,160,()=>{this.lanternHint=this.s.mutate(s=>hintLantern(s));this.lanternFx=null;});btn('↶ '+tr('撤销'),200,y,160,()=>this.lanternAct(save.lantern.games[save.lantern.current]?.history.at(-1),true),!v.undo);y+=60;}
      if(save.lantern.completed[v.level.id]){y+=this.wrap(tr('最佳 {moves} 次旋转 · 累计通关 {clears} 次',save.lantern.completed[v.level.id]),35,y+5,320,12,'#9e754e')+12;}
      if(v.won){const next=lanternMilestones(save).find(m=>!m.claimed);y+=this.wrap(next?`${tr(next.name)} · ${next.value}/${next.target}`:tr('灯阵纪念章已收藏，可随时重玩刷新纪录。'),35,y+5,320,13,'#a3482c')+12;}
      btn(tr(lanternMilestones(save).some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑'),30,y,330,()=>this.open('lantern-rewards'));y+=60;
      if(v.won){const target=this.collectionTarget('lantern');if(target){y+=this.wrap(target.label+' · '+target.detail,35,y+5,320,13,'#e1c197')+12;btn(tr(target.goal.ready?'收藏并摆放':'查看获取路线'),30,y,330,()=>this.openCollectionTarget(target.goal.item));y+=60;}}
      btn(tr('选择灯阵'),30,y,106,()=>this.open('lantern-levels'),false,false,44);
      btn(tr('重玩本关'),142,y,106,async()=>{if(await this.p.confirm(tr('重玩本关'),tr('恢复本关初始路线，通关记录保留。'))){this.s.mutate(s=>restartLantern(s));this.lanternHint=null;this.open('lantern');}},false,false,44);
      btn(tr('返回小玩'),254,y,106,()=>this.open('play-garden'),false,false,44);y+=60;
      this.text(tr('不限时 · 不消耗道具 · 自动保存'),195,y+6,10,'#9d7954','center');y+=25;
    }
    c.restore();this.maxScroll=Math.max(0,y+this.scroll-end);this.scroll=Math.min(this.scroll,this.maxScroll);
    if(this.maxScroll>0){const track=end-start,h=Math.max(24,track*track/(track+this.maxScroll));this.box(368,start+(track-h)*this.scroll/this.maxScroll,3,h,'#ba945c',1);}
  }
  drawMore(){
    const c=this.ctx,{title,rows}=this.panelData();
    const end=this.height-this.bottom,h=Math.min(322,end-this.top),y=end-h;
    c.fillStyle='#092d2b90';c.fillRect(0,0,390,this.height);
    this.box(0,y,390,h+this.bottom+24,'#fff6df',24);
    this.targets=[{x:0,y:this.top,w:390,h:y-this.top,action:()=>this.close()}];
    this.maxScroll=0;
    cTitle(c,title,195,y+33,21,'#244f43');
    this.text('×',352,y+32,26,'#456455','center');
    this.targets.push({x:325,y:y+6,w:54,h:52,action:()=>this.close()});
    const rowHeight=(h-72)/rows.length;
    rows.forEach((row,i)=>{
      const top=y+62+i*rowHeight;
      c.fillStyle='#dbcfb4';c.fillRect(22,top,346,1);
      this.text(row.label,25,top+rowHeight/2,16,'#244e42');
      this.text(row.detail+'  ›',364,top+rowHeight/2,13,'#746246','right');
      this.targets.push({x:16,y:top,w:358,h:rowHeight,action:row.action});
    });
  }
  enterAlbum(item){
    if(item.court!==undefined){this.s.save.collection.court=item.court;this.s.persist();}
    if(item.event){this.festivalId=item.event;this.open('festivals');return;}
    this.homeAction(item.action);
    if(item.page!==undefined)this.levelPage=item.page;
    if(item.frame||item.avatar)Object.assign(this.profileDraft,item.frame?{frame:item.frame}:{avatar:item.avatar});
    if(item.deck)this.previewDeck=item.deck;
  }
  drawPanel() {
    if(this.panel==='lantern'||this.panel==='lantern-levels')return this.drawLanternPanel();
    if(this.panel==='more')return this.drawMore();
    const c=this.ctx;this.targets=[];c.fillStyle='#061b20ba';c.fillRect(0,0,390,this.height);
    const top=this.top+6,bottom=this.height-this.bottom-10;this.box(14,top,362,bottom-top,'#f2ebdb',7);drawScrollCorners(c,19,top+5,352,bottom-top-10,'#bcab82');
    const {title,rows}=this.panelData();this.box(30,top+18,5,20,'#a95343',1);cTitle(c,title,45,top+28,19,'#4f583e','left');this.button('×',322,top+9,40,()=>{if(['win','lost'].includes(this.panel)){this.screen='home';}this.close();},{h:36});
    const start=top+62,end=bottom-16;c.save();c.beginPath();c.rect(23,start,344,end-start);c.clip();
    let y=start+8-this.scroll;
    const clipTarget=()=>{const t=this.targets[this.targets.length-1],lo=Math.max(start,t.y),hi=Math.min(end,t.y+t.h);t.y=lo;t.h=Math.max(0,hi-lo);};
    for(const row of rows){
      // 长列表中不可见的画稿不提前创建纹理，保留占位高度和点击位置。
      if(row.chapter){
        const {chapter:v,challenge}=row;
        const earned=this.s.save.completed;
        const ink=challenge?'#ffdf90':'#f8edc9';
        this.box(30,y,330,72,challenge?'#893f36':'#275b50',10);
        drawScrollCorners(c,35,y+5,320,62,'#cdad76');
        c.save();c.fillStyle=ink;c.font='bold 17px sans-serif';c.textAlign='center';
        c.fillText(row.label+'   ›',195,y+23,280);
        c.font='12px sans-serif';
        if(challenge)c.fillText('☆ '+this.tr(starGoal(this.s.game.level+1)),195,y+49,278);
        else{
          c.textAlign='left';
          c.fillText(this.tr('第 {chapter} 章',{chapter:v.chapter})+'   '+v.done+'/'+v.total,52,y+49,105);
          for(let i=0;i<v.total;i++)
            this.box(167+i*17,y+45,13,7,earned[v.first+i]?'#ffda86':'#ffffff38',3);
        }
        c.restore();this.targets.push({x:30,y,w:330,h:72,action:row.action});clipTarget();y+=82;continue;
      }
      if(row.gift){
        const d=row.gift,style=d.id==='classic'?this.s.save.settings.face:d.id;
        this.box(30,y,330,70,'#eadcb9',8);
        for(let i=0;i<2;i++){
          const x=40+i*39;
          this.box(x,y+9,36,50,'#fffae9',5);c.drawImage(this.face(FACES[i*3],style),x,y+9,36,50);
        }
        c.save();c.textAlign='left';c.fillStyle='#8c5636';c.font='12px sans-serif';c.fillText(this.tr('已解锁'),125,y+23,112);
        c.fillStyle='#355343';c.font='bold 16px serif';c.fillText(this.tr(d.name),125,y+45,110);c.restore();
        this.button(row.label,240,y+12,110,row.action,{h:46,primary:true,disabled:row.disabled});clipTarget();y+=79;continue;
      }
      if(row.half){
        const right=row.half==='right';
        if(y+46>=start&&y<=end){
          this.button(row.label,right?199:30,y,161,row.action,{h:46});clipTarget();
        }
        if(right)y+=54;
        continue;
      }
      if(row.swatch){
        const h=row.active?90:75;
        if(y+h>=start&&y<=end){
          const ink=row.active?'#fff2cd':'#304f47',detail=row.active?'#edd69a':'#556955';
          this.box(30,y,330,h,row.active?(row.deck==='opera'?'#773f3b':'#204b46'):row.selected?'#d1e3d4':'#e9dfc8',10);
          if(row.active)drawScrollCorners(c,35,y+5,320,h-10,'#d7aa66');
          c.save();c.textAlign='left';c.fillStyle=ink;c.font='bold 16px serif';
          c.fillText(row.name,45,y+h/2-13,141);
          c.font='12px sans-serif';c.fillStyle=detail;
          c.fillText((row.selected?'✓ ':'')+row.status+(row.featured?' · '+this.tr('今日推荐'):''),45,y+h/2+9,138);
          this.box(45,y+h/2+21,122,4,row.active?'#ffffff35':'#c7bea5',2);
          if(row.ratio)this.box(45,y+h/2+21,122*row.ratio,4,row.active?'#ffd888':'#538069',2);
          const style=row.deck==='classic'?this.s.save.settings.face:row.deck;
          const faces=row.deck==='opera'?[0,3,6,10]:[0,4,7,13];
          for(const [i,num] of faces.entries()){
            const x=190+39*i,ty=y+h/2-24;
            this.box(x,ty+3,36,47,'#19353355',5);
            this.box(x,ty,36,47,'#fff9e9',5);
            c.drawImage(this.face(FACES[num],style),x,ty,36,47);
          }
          c.restore();
          if(!row.active){this.targets.push({x:30,y,w:330,h,action:row.action});clipTarget();}
        }
        y+=h+8;continue;
      }
      if(row.sign){
        const {signIndex,signed}=row.sign;
        SIGN_REWARDS.forEach((gift,i)=>{
          const x=30+i%4*84,cy=y+Math.floor(i/4)*121,w=i===6?162:78;
          const done=i<signIndex||i===signIndex&&signed,active=i===signIndex&&!done;
          this.box(x,cy,w,114,done?'#d6e2d2':active?'#a64236':'#e6d8b9',9);
          drawScrollCorners(c,x+4,cy+4,w-8,106,active?'#ffda8f':'#bba77d');
          const ink=active?'#fff3d0':'#364e46';
          this.text(this.tr('第 {day} 天',{day:i+1}),x+w/2,cy+19,13,ink,'center');
          if(done)drawSeal(c,'✓',x+w/2-16,cy+30,32);
          else lantern(c,x+w/2,cy+45,1.85);
          const list=Object.entries(gift).filter(([,n])=>n).map(([k,n])=>this.tr(({hint:'提示',undo:'撤销',shuffle:'洗牌'})[k])+' +'+n);
          c.fillStyle=ink;c.font='12px sans-serif';c.textAlign='center';
          const lines=i===6?[list.slice(0,2).join('  '),list[2]]:list;
          lines.forEach((str,j)=>c.fillText(str,x+w/2,cy+86+(j-(lines.length-1)/2)*16,w-10));
        });
        y+=246;continue;
      }
      if(row.climb){
        const v=row.climb;
        this.box(30,y,330,84,'#1d4b47',9);
        c.fillStyle='#ffe3a2';c.font='bold 13px sans-serif';c.textAlign='left';
        c.fillText(this.tr('登高挑战')+'  '+v.value+'/10',43,y+17,118);
        c.textAlign='right';c.fillText(v.detail+(row.action?'  ›':''),348,y+17,181);
        this.box(50,y+41,288,3,'#66867b',1);
        if(v.value>1)this.box(50,y+41,32*(v.value-1),3,'#f3d590',1);
        for(let i=1;i<=10;i++){
          const x=50+(i-1)*32;
          const step=v.stops.find(s=>s.n===i);
          if(step){
            this.box(x-11,y+31,22,22,step.done?'#cc5c3f':'#456d5d',6);
            this.text(step.done?'✓':i,x,y+42,13,'#fff4cf','center');
            c.font='11px sans-serif';c.fillStyle='#ecdcbb';c.fillText(step.name,Math.min(324,x),y+66,74);
          }else this.box(x-5,y+37,10,10,i<=v.value?'#ffdc8e':'#91aa94',5);
        }
        if(row.action){this.targets.push({x:30,y,w:330,h:84,action:row.action});clipTarget();}
        y+=94;continue;
      }
      if(row.river){
        const h=row.action?158:188,info=row.river;
        if(y+h>=start&&y<end){
          const time=this.s.save.settings.motion&&!this.p.reducedMotion?.()?this.lastFrame:0;
          c.save();c.beginPath();c.rect(30,y,330,h);c.clip();
          const arrival=row.arrival&&time?Math.max(0,Math.min(1,(time-this.celebration)/940)):1;
          drawRiver(c,30,y-(row.action?12:0),330,165,info.count,time,arrival);
          this.box(30,y+h-34,330,36,'#082536ed',0);
          this.box(38,y+7,149,27,'#102b3cd9',10);
          c.font='bold 14px sans-serif';c.textAlign='left';c.fillStyle='#fff0c6';
          c.fillText(row.line||this.tr('灯河夜游'),49,y+21,130);
          for(let i=0;i<10;i++){
            const x=47+i*12;
            if(i<info.count)lantern(c,x,y+h-18,.69);
            else this.box(x-4,y+h-22,8,9,'#48626a',4);
          }
          c.font='12px sans-serif';c.fillStyle='#ffe499';c.fillText(info.count+'/10',167,y+h-17,37);
          c.textAlign='right';c.fillText(info.hint+(row.action?'  ›':''),349,y+h-17,140);c.restore();
          if(row.action){this.targets.push({x:30,y,w:330,h,action:row.action});clipTarget();}
        }
        y+=h+10;continue;
      }
      if(row.prints){
        if(y+68>=start&&y<end)row.prints.forEach((item,i)=>{
          const w=row.prints.length===1?330:162,x=30+i*168;
          this.box(x,y,w,64,i?'#f3dfb9':'#dce9d9',7);
          c.drawImage(this.face(item.face,item.id==='classic'?this.s.save.settings.face:item.id),x+4,y+5,42,54);
          c.textAlign='left';c.textBaseline='middle';c.fillStyle='#315348';
          c.font='bold 13px sans-serif';c.fillText(item.label+' ›',x+50,y+21,w-55);
          c.font='12px sans-serif';c.fillText(item.detail,x+50,y+43,w-55);
          this.targets.push({x,y,w,h:64,action:()=>{this.previewDeck=item.id;this.open('deck-preview');}});clipTarget();
        });
        y+=74;continue;
      }
      if(row.edges){
        const v=row.view,id=row.edges,style=id==='classic'?this.s.save.settings.face:id;
        if(y+125>=start&&y<end)EDGES.forEach((name,i)=>{
          const x=31+i*83,active=v.edge===i;
          this.box(x,y,78,121,active?'#305c4c':'#e5dbc5',7);
          this.box(x+12,y+6,54,69,'#fff8e9',5);
          c.drawImage(this.face('dot1',style,i),x+12,y+6,54,69);
          this.text(this.tr(name),x+39,y+87,12,active?'#fff8e9':'#344b40','center');
          this.text(active?'✓':v.tier<i?v.count+'/'+i*6:this.tr(v.owned?'使用':'待解锁'),x+39,y+108,12,active?'#ffe8a3':'#785431','center');
          if(!active&&v.owned&&v.tier>=i){
            this.targets.push({x,y,w:78,h:121,action:()=>this.s.mutate(s=>chooseEdge(s,id,i))});clipTarget();
          }
        });
        y+=133;continue;
      }
      if(row.samples)row.deck=row.samples;
      const artHeight=row.deck?(row.deck==='opera'?124:108):row.treasure!==undefined?78:row.court!==undefined?236:0;
      if(artHeight&&(y>end||y+artHeight<start)){y+=artHeight;continue;}
      if(row.panorama||row.cast){
        if(y+192>=start&&y<end)drawJourneyArt(c,30,y,330,190,row,this.s.save.settings.motion&&!this.p.reducedMotion?.()?this.lastFrame:0);
        y+=203;continue;
      }
      if(row.calendar){
        const {month,count,today,offset}=row.calendar;
        const days=this.english()?'MTWTFSS':'一二三四五六日';
        [...days].forEach((d,i)=>this.text(d,54+i*47,y+12,14,'#776649','center'));
        y+=28;
        for(let i=1;i<=count;i++){
          const cell=offset+i-1,x=32+cell%7*47,cy=y+Math.floor(cell/7)*49;
          if(cy>=end||cy+45<=start)continue;
          const date=month+'-'+String(i).padStart(2,'0'),entry=this.s.save.journey.daily[date];
          this.button(String(i),x,cy,44,()=>this.start(null,date),{primary:date===today,disabled:date>today,h:45});
          clipTarget();
          if(entry)this.text(entry.stamp?'✦':'✓',x+33,cy+9,12,date===today?'#ffdf89':'#9d462a','center');
        }
        y+=Math.ceil((offset+count)/7)*49+8;continue;
      }
      if(row.tabs){
        row.tabs.forEach((name,i)=>{
          if(y+45<start||y>end)return;
          this.button(name,30+i*83,y,80,()=>{this.hubTab=i;this.scroll=0;},{primary:row.tab===i,h:45});clipTarget();
        });y+=56;continue;
      }
      if(row.card||row.entry){
        const item=row.card||row.entry,h=row.card?92:66;
        if(y+h>=start&&y<end){
          if(row.card)drawTravelCard(c,30,y,330,h,item);
          else{
            this.box(30,y,330,h,item.owned?'#dee7d4':'#e9e1cf',8);
            if(item.frame||item.avatar)this.portrait(item.avatar||this.s.save.localProfile.avatar,item.frame||'plain',36,y+5,56);
            else if(item.deck)c.drawImage(this.face('dot1',item.deck==='classic'?this.s.save.settings.face:item.deck),44,y+6,42,54);
            else if(item.theme)this.box(38,y+8,50,50,item.color,10);
            else if(item.treasure!==undefined)drawTreasure(c,item.treasure,36,y+5,56);
            else drawSeal(c,item.owned?'印':'?',42,y+10,46);
            if(!item.owned&&!item.preview)this.box(35,y+4,58,58,'#e6ddce9e',9);
            for(const [v,dy,size] of [[item.title,22,16],[item.detail,45,13]]){
              c.font=size+'px sans-serif';this.text(v,103,y+dy,Math.min(size,size*211/Math.max(1,c.measureText(v).width)),dy===22?'#274b40':'#6c5a40');
            }
            this.text(item.owned?'✓  ›':'›',348,y+32,15,'#5d6846','right');
          }
          this.targets.push({x:30,y,w:330,h,action:()=>{if(item.month)this.month=item.month;return row.card?this.homeAction(item.action):this.enterAlbum(item);}});clipTarget();
        }
        y+=h+9;continue;
      }
      if(row.map!==undefined){
        const first=row.map*10+1;
        drawTrail(c,30,y,330,250,first,this.s.save,this.s.save.settings.motion&&!this.p.reducedMotion?.()?this.lastFrame:0);
        for(const dot of trailDots(first)){
          const ty=y+dot.y-21;
          if(ty+42<start||ty>end)continue;
          this.targets.push({x:30+dot.x-21,y:ty,w:42,h:42,disabled:dot.n>this.s.save.unlocked,action:()=>this.start(dot.n)});clipTarget();
        }
        y+=260;continue;
      }
      if(row.courtNav!==undefined){
        const court=row.courtNav;
        for(const dir of [-1,1]){
          const x=dir<0?31:300;
          if(y+45>=start&&y<end){this.button(dir<0?'‹':'›',x,y,60,()=>{this.s.save.collection.court=(court+dir+COURTS.length)%COURTS.length;this.s.persist();},{h:45});clipTarget();}
        }
        this.text(this.tr(COURTS[court])+'  '+(court+1)+'/'+COURTS.length,195,y+23,14,'#395749','center');y+=58;continue;
      }
      if(row.trial){
        const t=row.trial;
        t.faces.forEach((face,i)=>{
          const x=34+i%4*82,ty=y+Math.floor(i/4)*101;
          if(t.matched.includes(i)||ty+94<start||ty>end)return;
          const v=trialTile(t,i);
          this.box(x,ty,74,94,t.selected===i?'#deb868':'#fffaf0',7);
          if(v.hidden){this.box(x+4,ty+4,66,86,'#37665d',5);this.text('?',x+37,ty+47,30,'#f8df9c','center');}
          else c.drawImage(this.face(face,t.id==='classic'?this.s.save.settings.face:t.id),x+3,ty+3,68,88);
          if(v.blocked)this.box(x+3,ty+3,68,88,'#76a5cb99',5);
          if(v.mark){this.box(x+1,ty+1,32,22,v.blocked?'#365d7b':'#9c572d',5);this.text(this.tr(v.mark),x+17,ty+12,12,'#fff9de','center');}
          if(v.blocked)return;
          this.targets.push({x,y:ty,w:74,h:94,action:()=>{if(trialPick(t,i)){
            if(this.s.save.settings.sound)this.p.sound?.(true);
            if(t.secret&&t.matched.length===8&&this.s.mutate((s,n)=>finishSecret(s,t,n)))this.celebration=this.lastFrame;
          }}});clipTarget();
        });y+=212;continue;
      }
      if(row.lantern){
        const v=row.lantern,cell=330/v.level.size;drawLanternBoard(c,30,y,330,v,this.lanternHint);
        v.masks.forEach((mask,i)=>{const ty=y+Math.floor(i/v.level.size)*cell;if(!mask||i===0||v.won||ty+cell<start||ty>end)return;
          this.targets.push({x:30+(i%v.level.size)*cell,y:ty,w:cell,h:cell,action:()=>{this.s.mutate((s,n)=>turnLantern(s,i,n));this.lanternHint=null;if(lanternView(this.s.save).won){this.scroll=0;this.celebration=this.lastFrame;}if(this.s.save.settings.sound)this.p.sound?.(lanternView(this.s.save).won);}});clipTarget();});
        y+=346;continue;
      }
      if(row.festival!==undefined){drawFestival(c,30,y,330,170,row.festival,row.event);y+=186;}
      else if(row.operaBanner){drawOperaBanner(c,30,y,330,138);y+=154;}
      else if(row.court!==undefined){drawCourt(c,30,y,330,220,row.court,this.s.save.collection.placed);y+=236;}
      else if(row.treasure!==undefined){drawTreasure(c,row.treasure,35,y,64);this.text(this.tr(COLLECTIBLES[row.treasure].name),118,y+34,16,'#4c664d');y+=78;}
      else if(row.deck){for(const [i,face]of (row.faces||['dot1','dot5','bam3','red']).entries()){this.box(32+i*82,y,70,91,'#fff9e9',6);c.drawImage(this.face(face,row.deck==='classic'?this.s.save.settings.face:row.deck),32+i*82,y,70,91);if(row.found?.includes(face)){
        this.box(32+i*82,y,19,19,'#267256',7);this.text('✓',42+i*82,y+10,13,'#ffffff','center');
      }
      if(row.deck==='opera')this.text(this.tr(OPERA_GROUPS[FACES.indexOf(face)]),67+i*82,y+102,10,'#915548','center');}y+=row.deck==='opera'?124:108;}
      else if(row.garden!==undefined){drawGarden(c,30,y,330,174,row.garden);y+=190;}
      else if(row.seal){const age=this.lastFrame-this.celebration,scale=this.s.save.settings.motion&&!this.p.reducedMotion?.()&&age>=0&&age<320?.7+.3*ease(age/320):1;c.save();c.translate(195,y+42);c.scale(scale,scale);drawSeal(c,row.seal,-35,-35,70);c.restore();y+=98;}
      else if(row.portrait){this.box(30,y,330,174,'#e7e8da');this.portrait(row.portrait.avatar,row.portrait.frame,133,y+1,124);this.text(this.tr(AVATARS[row.portrait.avatar]),195,y+136,16,'#425c4d','center');this.text(this.tr(FRAMES[row.portrait.frame]),195,y+158,12,'#827569','center');y+=186;}
      else if(row.gallery){const h=row.type==='frame'?149:124;row.gallery.forEach((item,i)=>{if(y+h<start||y>end)return;const x=30+i*112;this.box(x,y,106,h,item.selected?'#d6e3d0':'#f8f2e4');this.portrait(item.avatar,item.frame,x+10,y+5,86);this.wrap(item.label,x+6,y+101,94,11);if(item.hint)this.wrap(item.hint,x+6,y+127,94,9,'#8b7c66');if(item.selected){this.box(x+85,y+5,16,16,'#63836c',8);this.text('✓',x+93,y+13,11,'#fff','center');}this.targets.push({x,y,w:106,h,action:item.action});clipTarget();});y+=h+10;}
      else if(row.ranking){const r=row.ranking;if(y+62>=start&&y<=end){if(!r.simulated)this.box(30,y,330,60,'#dce5d2');this.text(r.rank,43,y+30,12,'#76684e','center');this.portrait(r.avatar,r.frame,57,y+5,50);this.wrap(row.name,114,y+25,157,12,'#465949');this.text(r.score,351,y+30,12,'#76684e','right');}y+=66;}
      else if(row.text!==undefined){y+=this.wrap(row.text,32,y+10,324,14)+16;}
      else{if(y+48>=start&&y<=end){this.button(row.label,30,y,330,row.action,{disabled:row.disabled,primary:!!row.primary||this.panel==='win'&&rows.find(r=>r.label)===row});clipTarget();}y+=59;}
    }
    c.restore();this.maxScroll=Math.max(0,y+this.scroll-end);this.scroll=Math.min(this.scroll,this.maxScroll);
    if(this.maxScroll>0){const track=end-start,h=Math.max(24,track*track/(track+this.maxScroll));this.box(368,start+(track-h)*this.scroll/this.maxScroll,3,h,'#9f9e80',1);}
    const age=this.lastFrame-this.celebration;if(this.celebration&&this.s.save.settings.motion&&!this.p.reducedMotion?.()&&age>=0&&age<700){
      if(this.panel!=='win')drawPetals(c,195,top+130,age/700,'reward');
      else if(!this.s.game.lesson&&this.scroll===0){
        // 结算的奖励放到印章两侧，避免盖住印文与分数；滑动时让出阅读区。
        const f=age/700,items=this.s.receipt?.items||[];
        for(const side of [-1,1]){
          const x=195+side*(64+46*ease(f)),y=top+127-19*Math.sin(f*Math.PI);
          drawPetals(c,x,y,f);
          c.save();c.globalAlpha=Math.sin(f*Math.PI);
          if(side===1&&items.length)drawTreasure(c,COLLECTIBLES.findIndex(item=>item.id===items[0].id),x-18,y-18,36);
          else this.text(side===-1&&this.s.receipt?.firstClear?'+XP':'✦',x,y,16,'#ad652a','center');
          c.restore();
        }
      }
    }
  }
  shiftMonth(delta){const [y,m]=this.month.split('-').map(Number);this.month=new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);this.scroll=0;}
  claimAll(){const result=this.s.mutate((s,n)=>claimAvailable(s,n));this.homeReadyAt=null;this.notice=[this.tr('已领取 {count} 项奖励',{count:result.count}),this.reward(result.reward)].filter(Boolean).join(' · ');this.noticeUntil=this.lastFrame+2200;}
  async restore(){if(await this.p.confirm(this.tr('替换当前进度？'),this.label('恢复会替换当前进度，建议先导出备份。','Restoring replaces current progress. Export first.'))){try{this.s.restoreBackup();this.screen='home';this.close();}catch{this.notice=this.tr('暂无可恢复的本机备份，可以导入之前导出的存档。');}}}
  async exportFile(){try{await this.p.exportFile(JSON.stringify(this.s.exportSave()));this.notice=this.p.backupMode==='clipboard'?this.label('备份文本已复制，请另行保存。','Backup text copied. Keep a separate copy.'):this.label('已导出存档','Progress exported');}catch{this.notice=this.label('未完成导出，请重试或检查微信版本。','Export not completed. Retry or check your WeChat version.');}}
  async importFile(){try{const text=await this.p.importFile();if(text.length>2*1024*1024)throw Error('Too large');const raw=JSON.parse(text);if(await this.p.confirm(this.tr('替换当前进度？'),this.label('导入将替换本机进度，请先导出备份。','Import replaces local progress. Export a backup first.'))){this.s.importSave(raw);this.screen='home';this.close();}}catch{this.notice=this.tr('存档格式不正确、版本不支持或文件过大。当前进度未改变。');}}
}

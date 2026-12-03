import { LANTERN_LEVELS } from '../lantern-levels.mjs';
import { startLantern, restartLantern, turnLantern, undoLantern, hintLantern, lanternView, lanternUnlocked } from '../lantern.mjs';
import { drawLanternBoard } from '../lantern-art.mjs';
import { createLanternMotion } from '../lantern-motion.mjs';
import { prepareOperaArt, operaArtRevision, drawOperaPortrait, drawOperaBanner, OPERA_GROUPS } from '../opera-art.mjs';
import { festivalViews, claimFestivalMission, claimFestivalStage } from '../festivals.mjs';
import { drawFestival } from '../festival-art.mjs';
import { FACES } from '../level-format.mjs';
import { DECKS, COURTS, COLLECTIBLES, collectibleValue, collectibleProgress, nextCollectible, nextDeck, collectionMetricName, claimCollectible, placeCollectible, deckOwned, equipDeck, collectionReady } from '../collection.mjs';
import { drawCourt, drawTreasure } from '../collection-art.mjs';
import { QUEST_COUNT, QUEST_TITLES, questUnlocked, questGuide, questKind } from '../expedition.mjs';
import { gateProgress } from '../mechanics.mjs';
import { playNotes, paceLabel } from '../retention.mjs';
import { eventCount } from '../activities.mjs';
import { homeFocus, chapterView, unlockView, claimAndEquip, metricName, prizeName, rewardQueue, claimAvailable, growthView } from '../engagement.mjs';
import { dailyGoal, goalDescription, goalMissed } from '../challenge.mjs';
import { blockedReason } from '../core.mjs';
import { GameSession } from './session.mjs';
import { faceCanvas } from '../face-canvas.mjs';
import { isFree } from '../core.mjs';
import { translate } from '../i18n.mjs';
import { activityView, SIGN_REWARDS, signIn, claimTask, claimEvent, taskCount, dayKey } from '../activities.mjs';
import { claimRescue, rescueView, claimSeason, monthView, claimMonth, campaignView } from '../lifecycle.mjs';
import { ACHIEVEMENTS, achievementValue, claimAchievement, lanternMilestones, validProfile } from '../journey.mjs';
import { rankingView } from '../rankings.mjs';
import { AVATARS, FRAMES, FRAME_HINTS } from '../profile.mjs';
import { portraitCanvas } from '../profile-art.mjs';
import { drawGarden, drawLandscape, drawMoon, drawBranch, ambientPose, drawScrollCorners, drawSeal, drawPetals } from '../heritage-art.mjs';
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
    prepareOperaArt(platform.loadImage).then(ok=>{if(ok)this.faces.clear();});
    this.resize();platform.onResize(()=>{this.finishFx();this.resize();});
    platform.onHide(()=>{this.lanternFx=null;this.hidden=true;this.s.hide();platform.stopAudio?.();this.finishFx();if(this.frameId)platform.cancelFrame(this.frameId);this.frameId=null;});
    platform.onShow(()=>{this.hidden=false;this.s.show();this.loop();});
    platform.onError?.(()=>{this.finishFx();this.s.persist();this.notice='发生异常，进度已尝试保存。请重新进入游戏。';});
    platform.onTouch({start:t=>this.touchStart(t),move:t=>this.touchMove(t),end:t=>this.touchEnd(t),cancel:()=>{this.pointer=null;}});
    this.loop();
  }
  tr(key,values) { return translate(this.s.save.settings.language,key,values); }
  english() { return this.s.save.settings.language==='en'; }
  label(zh,en) { return this.english()?en:zh; }
  resize() {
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
  touchStart(t) { if(!t||this.pointer)return;this.pointer={id:t.identifier??t.pointerId,x:t.clientX/this.scale,y:t.clientY/this.scale,startY:t.clientY/this.scale,scroll:this.scroll,moved:false}; }
  touchMove(t) {if(!t||!this.pointer||(t.identifier??t.pointerId)!==this.pointer.id)return;const y=t.clientY/this.scale;if(Math.abs(y-this.pointer.startY)>8)this.pointer.moved=true;if(this.panel&&this.pointer.moved)this.scroll=Math.max(0,Math.min(this.maxScroll,this.pointer.scroll+this.pointer.startY-y));}
  touchEnd(t) {
    const pointer=this.pointer;if(t&&pointer&&(t.identifier??t.pointerId)!==pointer.id)return;this.pointer=null;if(!t||!pointer||pointer.moved||this.busy||this.hidden)return;
    const x=t.clientX/this.scale,y=t.clientY/this.scale;
    const target=[...this.targets].reverse().find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h&&!r.disabled);
    if(target) Promise.resolve(target.action()).catch(()=>{this.notice=this.label('操作未完成，请重试。','Could not complete. Please retry.');this.busy=false;this.s.persist();});
  }
  box(x,y,w,h,color,r=12) {
    const c=this.ctx;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=color;c.fill();
  }
  text(value,x,y,size=16,color='#f7edcf',align='left') {const c=this.ctx;c.font=`${size>=22?'600 ':''}${size}px sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(value),x,y);}
  button(text,x,y,w,action,{disabled=false,primary=false,h=48}={}) {
    this.box(x,y,w,h,disabled?'#c6bc9c':primary?(this.s.save.settings.deck==='opera'?'#985152':'#486c56'):'#e9e2cf',6);
    if(primary)drawScrollCorners(this.ctx,x+4,y+4,w-8,h-8,'#d2bd89');
    this.text(text,x+w/2,y+h/2,15,disabled?'#8a826e':primary?'#fff0ce':'#315443','center');
    this.targets.push({x,y,w,h,action,disabled});
  }
  wrap(text,x,y,w,size=15,color='#604f39') {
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
  face(face,style=this.s.game?.lesson||this.s.save.settings.deck==='classic'?this.s.save.settings.face:this.s.save.settings.deck) {const key=face+style+(style==='opera'?operaArtRevision():'');if(!this.faces.has(key))this.faces.set(key,faceCanvas(face,style,()=>this.p.createCanvas()));return this.faces.get(key);}
  portrait(avatar,frame,x,y,size) {
    const key=avatar+':'+frame;
    if(!this.portraits.has(key)){this.portraits.set(key,portraitCanvas(avatar,frame,()=>this.p.createCanvas()));if(this.portraits.size>32)this.portraits.delete(this.portraits.keys().next().value);}
    this.ctx.drawImage(this.portraits.get(key),x,y,size,size);
  }
  tile(tile,rect,free=true,alpha=1,scale=1) {
    const c=this.ctx;c.save();c.globalAlpha=alpha;c.translate(rect.x+rect.w/2,rect.y+rect.h/2);c.scale(scale,scale);
    this.box(-rect.w/2+2,-rect.h/2+4,rect.w,rect.h,'#738d68',6);this.box(-rect.w/2,-rect.h/2,rect.w,rect.h,free?'#f7f6e9':'#b8c6ab',6);
    c.drawImage(this.face(tile.face),-rect.w/2,-rect.h/2,rect.w,rect.h);
    const gate=gateProgress(this.s.game?.tiles||[],tile);if(tile.key||gate){this.box(rect.w/2-26,-rect.h/2+2,24,15,gate?.open?'#698e6c':'#92713f',3);this.text(gate&&!gate.open?(gate.kind==='lock'?this.tr('锁'):`${gate.count}/2`):tile.key?this.tr('钥'):'✓',rect.w/2-14,-rect.h/2+10,9,'#fff0c8','center');}
    if(this.hints.includes(tile.id)){c.strokeStyle='#efd18c';c.lineWidth=3;c.strokeRect(-rect.w/2+2,-rect.h/2+2,rect.w-4,rect.h-4);}c.restore();
  }
  layout() {
    const g=this.s.game;if(!g)return new Map();const area={x:10,y:this.top+158,w:370,h:Math.max(100,this.height-this.top-this.bottom-252)};
    const maxX=Math.max(...g.tiles.map(t=>t.x))+2,maxY=Math.max(...g.tiles.map(t=>t.y))+2,maxZ=Math.max(...g.tiles.map(t=>t.z));
    const unit=Math.max(1,Math.min((area.w-20)/(maxX+maxZ*.15),(area.h-20)/(maxY*1.28+maxZ*.15),34));
    const left=area.x+(area.w-maxX*unit)/2,top=area.y+(area.h-maxY*unit*1.28)/2;
    return new Map(g.tiles.map(t=>[t.id,{x:left+t.x*unit-t.z*unit*.12,y:top+t.y*unit*1.28-t.z*unit*.16,w:unit*2-2,h:unit*2*1.28-2}]));
  }
  trayRect(i) {return{x:91+i*53,y:this.top+71,w:47,h:60};}
  draw(now) {
    const c=this.ctx;c.setTransform(this.pixelScale,0,0,this.pixelScale,0,0);this.targets=[];
    const opera=this.s.save.settings.deck==='opera'&&this.s.save.settings.operaStage,theme=opera?'opera':this.s.save.settings.theme;
    const key=theme+':'+this.height;
    if(this.landscape?.key!==key){const canvas=this.p.createCanvas();canvas.width=390;canvas.height=Math.ceil(this.height);drawLandscape(canvas.getContext('2d'),390,this.height,theme,false);const moon=this.p.createCanvas();moon.width=moon.height=144;drawMoon(moon.getContext('2d'));const branch=this.p.createCanvas();branch.width=128;branch.height=230;drawBranch(branch.getContext('2d'),this.s.save.settings.theme);this.landscape={key,canvas,moon,branch};}
    c.drawImage(this.landscape.canvas,0,0,390,this.height);
    const ambient=this.screen==='home'&&this.s.save.settings.motion&&!this.p.reducedMotion?.();
    if(ambient&&!this.panel&&!this.hidden)this.ambientTime=(this.ambientTime||0)+Math.max(0,Math.min(100,now-(this.ambientLast??now)));
    this.ambientLast=now;const pose=ambientPose(this.ambientTime||0,ambient);
    if(!opera){c.drawImage(this.landscape.moon,222+pose.moonX,this.height*140/780-72+pose.moonY,144,144);
    c.save();c.translate(0,this.height*12/780);c.rotate(pose.branchAngle);c.translate(0,-this.height*12/780);c.drawImage(this.landscape.branch,0,0,128,this.height*230/780);c.restore();}
    if(this.screen==='game'){c.fillStyle='#132d2866';c.fillRect(0,0,390,this.height);}
    // 同一个 Canvas 负责可见像素与触控区域，保留微信右上角胶囊和底部安全区。
    drawScrollCorners(c,12,this.top-2,366,this.height-this.top-this.bottom,'#c9ba8d44');
    if(this.screen==='home')this.drawHome();else this.drawBoard(now);
    if(this.fx&&now-this.fx.started>=this.fx.duration)this.finishFx();
    if(this.panel)this.drawPanel();
    if(this.notice){this.box(20,this.height-this.bottom-80,350,52,'#1e302ee8');this.wrap(this.notice,32,this.height-this.bottom-62,326,12,'#fff3cc');this.targets.push({x:20,y:this.height-this.bottom-80,w:350,h:52,action:()=>{this.notice='';}});}
    if(this.s.failedSave){this.box(0,this.top-10,390,36,'#893f36');this.text(this.label('保存失败，请导出存档','Save failed. Export your progress.'),195,this.top+8,13,'#fff','center');}
    if(!this.panel&&!this.busy&&this.screen==='game'&&this.s.game?.status==='playing'&&this.s.save.settings.autoFinish){const plan=this.s.autoPlan();if(plan.length)this.take(plan[0]);}
  }
  drawHome() {
    const s=this.s.save,view=campaignView(s,this.s.catalog.manifest.total),g=s.game;
    this.button(this.tr('设置'),292,this.top,78,()=>this.open('settings'));
    this.text('CALM TILE MATCH',22,this.top+22,13,'#e4d8b5');
    cTitle(this.ctx,this.label(s.settings.deck==='opera'?'梨园雅集':'片刻宁静',s.settings.deck==='opera'?'Opera Garden':'A little calm'),195,this.top+80,30,'#f3e8cc');
    if(s.settings.deck==='opera'){drawOperaPortrait(this.ctx,0,14,this.top+48,56,74);drawOperaPortrait(this.ctx,3,320,this.top+48,56,74);}else drawSeal(this.ctx,'闲趣',320,this.top+76,25);
    this.text(s.settings.deck==='opera'?this.tr('生旦净丑，各有风华。'):this.label('配对、消除，慢慢来。','Match, clear, take your time.'),195,this.top+113,13,'#cdddc9','center');
    const y=this.top+143;
    this.button(g&&g.status!=='won'?this.tr('继续 · 第 {level} 关',{level:g.level}):view.complete?this.tr('主线已全部完成'):this.tr('开始 · 第 {level} 关',{level:view.next}),40,y,310,()=>this.start(),{primary:true,h:52});
    const focus=homeFocus(s,this.s.catalog.manifest.total,this.s.time()),fy=y+62;
    this.box(24,fy,342,66,'#eee4ca',7);this.text(this.tr(focus.title),36,fy+17,14,'#425c4c');this.text(`${focus.value}/${focus.target}`,353,fy+17,12,'#9c614c','right');this.text(this.tr(focus.detail),36,fy+38,10,'#6a725b');this.box(36,fy+53,318,3,'#cbd0ba',1);if(focus.value)this.box(36,fy+53,318*Math.min(1,focus.value/focus.target),3,'#719474',1);this.targets.push({x:24,y:fy,w:342,h:66,action:()=>focus.action==='play'?this.start():this.guided(focus.action)});
    const menu=[['选择关卡','levels'],['每日签到','signin'],['每日任务','tasks'],['活动','event'],['排行榜','ranks'],['每日挑战','daily'],['成就与收藏','achievements'],['游园小玩','play-garden']];
    const gap=Math.max(47,Math.min(56,(this.height-this.bottom-60-(y+140)-44)/3));
    // 提醒每秒刷新一次，避免在逐帧绘制中反复遍历历史月度奖励。
    const second=Math.floor(this.s.time()/1000);
    if(this.homeReadyAt!==second){this.homeReadyAt=second;const routes={signin:'signin',task:'tasks',event:'event',achievement:'achievements',month:'daily',season:'ranks','festival-mission':'event','festival-stage':'event'};this.homeReady=new Set(rewardQueue(s,this.s.time()).map(r=>routes[r.type]));}
    menu.forEach(([label,panel],i)=>{const x=24+(i%2)*177,top=y+140+Math.floor(i/2)*gap;this.button(this.tr(label),x,top,165,()=>this.guided(panel));if(this.homeReady.has(panel))this.box(x+150,top+6,7,7,'#c37450',4);});
    this.text(`${Object.keys(s.completed).length} / ${this.s.catalog.manifest.total} · ${this.reward(s.inventory,false)}`,195,this.height-this.bottom-32,12,'#cfddc6','center');
    this.text(this.label('单机 · 进度保存在当前微信设备','Offline · Progress saved on this device'),195,this.height-this.bottom-9,11,'#a9c6b8','center');
  }
  drawBoard(now) {
    const g=this.s.game;if(!g)return;this.button('‹',14,this.top,45,()=>{this.s.pause(true);this.s.persist();this.screen='home';});this.button('⚙',331,this.top,45,()=>this.open('settings'));
    this.text(g.lesson?this.tr('配对教学 · {step} / 3',{step:(g.lessonStage||0)+1}):g.mode==='quest'?this.tr('游历第 {level} 关',{level:g.questId}):g.mode==='daily'?g.dailyDate:this.tr('第 {level} 关',{level:g.level})+' · '+this.tr(paceLabel(g)),195,this.top+12,14,'#d9e5ce','center');
    this.text(g.score,195,this.top+39,24,'#fff0bf','center');this.box(83,this.top+65,224,76,g.tray.length>=3?'#8e674b':'#274c3e',6);drawScrollCorners(this.ctx,85,this.top+67,220,72,'#c6b588');
    for(let i=0;i<4;i++){const r=this.trayRect(i);this.box(r.x,r.y,r.w,r.h,'#ffffff12',5);const id=g.tray[i];if(id!==undefined&&!(this.fx?.kind==='pick'&&!this.fx.matched&&this.fx.tile.id===id))this.tile(g.tiles[id],r);}
    this.text(this.tr('剩余 {count} 张',{count:g.tiles.filter(t=>t.place!=='matched').length}),18,this.top+156,12,'#c6d5be');this.text(clock(g.elapsed),370,this.top+156,12,'#c6d5be','right');if(g.mode==='daily')this.text(this.tr(goalDescription(g)),195,this.height-this.bottom-70,11,goalMissed(g)?'#eab6a6':'#ead49d','center');
    const rects=this.layout(),fx=this.fx,elapsed=fx?now-fx.started:0;
    for(const tile of g.tiles.filter(t=>t.place==='board').sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x)){
      const original=rects.get(tile.id);let r={...original},alpha=1,scale=1;
      if(fx?.kind==='deal') {const index=g.tiles.filter(t=>t.place==='board').indexOf(tile),p=Math.max(0,Math.min(1,(elapsed-80-index/Math.max(1,g.tiles.length-1)*350)/550));r.x+=(195-r.x-r.w/2)*(1-ease(p));r.y+=(this.height-this.bottom-125-r.y)*(1-ease(p));alpha=Math.min(1,p*5);scale=.5+.5*ease(p);}
      if(fx?.kind==='restore'&&fx.before?.has(tile.id)){const old=fx.before.get(tile.id),p=ease(Math.min(1,elapsed/300));r.x=old.x+(r.x-old.x)*p;r.y=old.y+(r.y-old.y)*p;}
      this.tile(tile,r,isFree(g.tiles,tile),alpha,scale);this.targets.push({...original,action:()=>this.take(tile.id)});
    }
    if(fx?.kind==='pick'){
      const p=ease(Math.min(1,elapsed/180)),r={x:fx.source.x+(fx.target.x-fx.source.x)*p,y:fx.source.y+(fx.target.y-fx.source.y)*p,w:fx.source.w+(fx.target.w-fx.source.w)*p,h:fx.source.h+(fx.target.h-fx.source.h)*p};
      if(!fx.matched||elapsed<180){this.tile(fx.tile,r);if(fx.matched&&fx.mate)this.tile(fx.tile,fx.mate);}
      if(fx.unlocked?.length&&elapsed>=180){const q=Math.min(1,(elapsed-180)/280);for(const id of fx.unlocked){const target=rects.get(id);if(target)drawPetals(this.ctx,target.x+target.w/2,target.y+target.h/2,q);}}
      if(fx.matched&&elapsed>=180){const q=Math.min(1,(elapsed-180)/280);for(const rect of [fx.target,fx.mate])this.tile(fx.tile,{...rect,x:rect.x+(195-rect.x-rect.w/2)*q,y:rect.y-12*q},true,1-q,1+.1*Math.sin(q*Math.PI)-.8*q);drawPetals(this.ctx,195,this.top+101,q);}
    }
    if(g.lesson)this.text(this.tr(g.tray.length?'再选一张相同的牌，完成配对。':['先配对两端的圆纹牌，解锁中间的红中。','上下相邻不影响配对。试试先消除中间的两张红中。','先配对上层的绿发，解锁被覆盖的底牌。'][g.lessonStage||0]),195,this.top+182,12,'#ffe5a1','center');
    if(fx?.kind==='deal'&&!g.lesson){const a=Math.min(1,elapsed/160)*Math.min(1,Math.max(0,(1050-elapsed)/250));this.ctx.save();this.ctx.globalAlpha=a;this.box(100,this.top+182,190,42,'#eee4cc',2);drawScrollCorners(this.ctx,103,this.top+185,184,36,'#bca574');cTitle(this.ctx,g.mode==='daily'?g.dailyDate:this.tr('第 {level} 关',{level:g.level}),195,this.top+203,18,'#3d5c49');this.ctx.restore();}
    if(g.mode==='quest')this.text(this.tr(questKind(g.questId)==='lock'?'金钥配对开锁':questKind(g.questId)==='bloom'?'相邻配对催花':'金钥开锁 · 花露催花'),195,this.height-this.bottom-70,12,'#ebd8a3','center');
    const y=this.height-this.bottom-51;['shuffle','hint','undo'].forEach((kind,i)=>this.button(`${this.tr({shuffle:'洗牌',hint:'提示',undo:'撤销'}[kind])} ${g.level===1&&kind!=='shuffle'?this.tr('免费'):this.s.save.inventory[kind]}`,18+i*124,y,112,()=>this.tool(kind),{disabled:kind==='shuffle'&&(g.level<6||g.mode==='quest')}));
  }
  animate(kind,data={},done=()=>{}) {
    if(!this.s.save.settings.motion||this.p.reducedMotion?.()){done();return;}
    this.busy=true;this.s.pause(true);this.fx={kind,...data,started:this.lastFrame,duration:kind==='deal'?1050:kind==='pick'?data.matched?460:180:300,done};
  }
  finishFx(){if(!this.fx)return;const done=this.fx.done;this.fx=null;this.busy=false;this.s.pause(!!this.panel||this.screen!=='game');done();}
  open(panel,skipGuide=false){
    const id=guideForPanel(panel);
    if(!skipGuide&&id&&!this.s.save.lifecycle.guides.includes(id)){
      this.guide=GUIDE_CONFIG[id];this.guideId=id;this.afterGuide=()=>this.open(panel,true);return this.open('guide',true);
    }
    this.lanternFx=null;this.s.pause(true);if(panel==='lantern'){startLantern(this.s.save);this.s.persist();}if(panel==='profile')this.profileDraft={...this.s.save.localProfile};if(panel==='levels')this.levelPage=Math.floor((Math.min(this.s.save.unlocked,this.s.catalog.manifest.total)-1)/10);if(panel==='chapters')this.chapterPage=Math.floor(this.levelPage/10);this.panel=panel;this.scroll=0;this.notice='';}
  close(){if(this.panel==='guide'&&acknowledgeGuide(this.s.save,this.guideId))this.s.persist();this.guideId=null;this.lanternFx=null;this.panel=null;this.scroll=0;this.s.pause(this.screen!=='game');if(this.afterGuide){const fn=this.afterGuide;this.afterGuide=null;fn();}}
  guided(panel){this.open(panel);}
  async start(level=null,date=null,confirmed=false) {
    const result=this.s.start(level,{date,confirmed});
    if(result.confirm){if(await this.p.confirm(this.tr('替换当前主线牌局？'),this.tr('选关会开始一局新的游戏，当前主线的未完成牌局将被替换。挑战牌局和已获得奖励会保留。')))return this.start(level,date,true);return;}
    if(result.complete){this.open('campaign');return;}if(!result.ok)return;
    this.panel=null;this.screen='game';this.hints=[];this.notice='';
    this.animate('deal',{},()=>{if(this.s.game.status==='lost')this.open('lost');else if(this.s.game.level>=6&&!this.s.save.lifecycle.guides.includes('shuffle')){this.guideId='shuffle';this.guide=GUIDE_CONFIG.shuffle;this.open('guide');}});
  }
  async startQuest(n,confirmed=false){
    const result=this.s.startQuest(n,confirmed);
    if(result.confirm){if(await this.p.confirm(this.tr('替换未完游历？'),this.tr('当前游历将被替换，主线和每日挑战残局保留。')))return this.startQuest(n,true);return;}
    if(!result.ok)return;this.panel=null;this.screen='game';this.hints=[];this.notice='';this.animate('deal',{},()=>{if(this.s.game.status==='lost')this.open('lost');});
  }
  take(id) {
    if(this.busy||this.panel||this.hidden)return;
    const g=this.s.game,tile=g.tiles[id];if(!tile||!isFree(g.tiles,tile)){this.notice=this.tr(blockedReason(g.tiles,tile));return;}
    const source=this.layout().get(id),target=this.trayRect(g.tray.length),index=g.tray.findIndex(i=>g.tiles[i].face===tile.face),mate=index>=0?this.trayRect(index):null;
    const result=this.s.select(id);if(!result.ok)return;this.hints=[];this.notice='';
    if(this.s.save.settings.sound)this.p.sound?.(result.matched);if(this.s.save.settings.vibration)this.p.vibrate?.();
    this.animate('pick',{source,target,mate,tile:{...tile},matched:result.matched,unlocked:result.unlocked},()=>{if(g.status==='won'){this.open('win');this.celebration=this.lastFrame;}else if(g.status==='lost')this.open('lost');});
  }
  tool(kind) {
    if(this.busy)return;const before=this.layout();this.s.game?.tray.forEach((id,i)=>before.set(id,this.trayRect(i)));const result=this.s.tool(kind);
    if(!result.ok){if(result.blocked)this.open('blocked');else this.open('supplies');return;}
    this.close();this.hints=result.ids||[];
    if(kind!=='hint')this.animate(kind==='shuffle'?'deal':'restore',{before});
  }
  collectionTarget(metric){const goal=nextCollectible(this.s.save,metric);if(!goal)return null;return {goal,label:this.tr(goal.ready?'新藏品等待入园':'下一件庭院藏品')+' · '+this.tr(goal.item.name),detail:this.tr(collectionMetricName(metric))+` ${goal.route.value}/${goal.route.target}`};}
  openCollectionTarget(item){this.s.save.collection.court=item.court;this.s.persist();this.open('collection');}
  reward(r,plus=true){return['hint','undo','shuffle'].map((k,i)=>r[k]||!plus?`${this.tr(['提示','撤销','洗牌'][i])} ${plus?'+':''}${r[k]||0}`:'').filter(Boolean).join(' · ');}
  claim(fn,panel){const result=this.s.mutate(fn);this.open(panel);if(result){this.notice=this.label('奖励已领取','Reward received');this.celebration=this.lastFrame;}}
  async restart(){if(await this.p.confirm(this.tr('重新开始？'),this.tr('将恢复本关初始牌局，已消耗的道具不会返还。通关记录会保留。'))){this.s.restart();this.close();this.animate('deal');}}
  panelData() {
    const save=this.s.save,g=this.s.game,now=this.s.time(),tr=(x,v)=>this.tr(x,v),L=(a,b)=>this.label(a,b),rows=[];
    const text=value=>rows.push({text:value});const button=(label,action,disabled=false)=>rows.push({label,action,disabled});
    const nav=(label,panel)=>button(tr(label),()=>this.open(panel));let title='';
    const collectionGoal=metric=>{const v=this.collectionTarget(metric);if(v){text(v.label+' · '+v.detail);button(tr(v.goal.ready?'收藏并摆放':'查看获取路线'),()=>this.openCollectionTarget(v.goal.item));}};
    switch(this.panel){
      case 'guide': title=tr(this.guide.title);text(tr(this.guide.text));button(tr('知道了，继续'),()=>this.close());button(tr('跳过说明'),()=>this.close());break;
      case 'guide-list':title=tr('功能说明');for(const guide of Object.values(GUIDE_CONFIG)){text(tr(guide.title));text(tr(guide.text));}break;
      case 'win':
        title=g.lesson?tr('做得好！'):tr('完成这一局');
        rows.push({seal:tr('圆满')});
        text(`${tr('分数')} ${g.score}   ${tr('用时')} ${clock(g.elapsed)}   ${tr('最高连击')} ${g.bestCombo}`);
        if(this.s.receipt?.firstClear||this.s.receipt?.chapter)text(tr('首次通关奖励')+' · '+this.reward(this.s.receipt.reward));
        // 继续按钮先于可滚动的成长明细，小屏无需翻完奖励列表才能继续。
        if(!g.lesson&&g.mode==='quest'){button(tr(g.questId<QUEST_COUNT?'下一处风景':'查看庭院藏品'),()=>{if(g.questId<QUEST_COUNT){this.questSelected=g.questId+1;this.open('quest-intro');}else this.open('collection');});collectionGoal('quest');nav('查看新藏品','collection');nav('机关游历','quests');break;}
        if(!g.lesson){if(g.mode==='daily')nav('每日挑战','daily');else button(g.level===this.s.catalog.manifest.total?tr('主线已全部完成'):tr('第 {level} 关',{level:g.level+1}),()=>this.start(g.level===this.s.catalog.manifest.total?null:g.level+1));}
        if(!g.lesson&&collectionReady(save).length)nav('新藏品等待入园','collection');
        if(!g.lesson)collectionGoal(g.mode==='daily'?'daily':'main');
        if(!g.lesson){const growth=growthView(save,g,this.s.catalog.manifest.total,now);text(tr('成长与收获'));if(g.mode==='daily')text(tr(goalDescription(g))+' · '+tr(save.journey.daily[g.dailyDate]?.stamp?'已获得印章':'可重玩争取印章'));else {text(tr(growth.chapter.name)+` · ${growth.chapter.done}/${growth.chapter.total}`);if(this.s.receipt?.rank)text(tr('周榜第 {rank} 名',{rank:this.s.receipt.rank})+' · '+tr('上升 {count} 名',{count:this.s.receipt.climbed}));}for(const task of growth.tasks)text(`${tr(task.name)} · ${task.value}/${task.target}`);for(const a of growth.next)text(`${tr(a.name)} · ${a.value}/${a.target}`);button(tr('领取全部已达标奖励')+` · ${growth.ready}`,()=>this.claimAll(),!growth.ready);}
        if(g.lesson)button(tr((g.lessonStage||0)<2?'继续教学':'开始第 1 关'),()=>{if((g.lessonStage||0)<2){this.s.nextLesson();this.close();this.animate('deal');}else this.start(1,null,true);});
        nav('排行榜','ranks');button(tr('返回首页'),()=>{this.screen='home';this.close();});break;
      case 'blocked':title=tr('这条路线走不通');text(tr('已确认当前残局无法直接清空。可以撤销、洗牌或重开；这次检查不扣提示。'));button(tr('撤销上一步'),()=>this.tool('undo'),!g.history.length||(g.level>1&&save.inventory.undo===0));button(tr('洗牌'),()=>this.tool('shuffle'),g.mode==='quest'||g.level<6||save.inventory.shuffle===0);button(tr('重新开始'),()=>this.restart());nav('道具补给与奖励','supplies');break;
      case 'lost':title=tr('托盘满了');text(tr((g.failedAttempts||0)>=2?'这局可以慢慢来。先免费放回托盘，或用提示寻找突破口。':'四个位置已被占满。可以撤销上一步，或将托盘里的牌放回棋盘后继续。'));button(tr('放回棋盘 · 免费复活'),()=>this.tool('revive'));button(tr('撤销上一步'),()=>this.tool('undo'));button(tr('重新开始'),()=>this.restart());nav('道具补给与奖励','supplies');break;
      case 'campaign':title=tr('主线已全部完成');text(L('已完成当前全部关卡，继续挑战每日牌局，或重玩喜欢的关卡。','All current levels cleared. Try daily challenges or replay a favorite.'));nav('每日挑战','daily');nav('选择关卡','levels');nav('成就与收藏','achievements');break;
      case 'play-garden':
        title=tr('游园小玩');text(tr('换一种方式，慢慢玩。无需门票，不消耗麻将道具。'));button(tr('灯阵寻路')+` · ${Object.keys(save.lantern.completed).length}/20`,()=>{this.lanternHint=null;this.open('lantern');});text(tr('旋转道路，把灯火送到每盏灯笼。'));nav(lanternMilestones(save).some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑','lantern-rewards');nav('机关游历','quests');nav('游园藏阁','collection');break;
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
        rows.push({lantern:v});text(tr(v.won?'灯火相连，庭院亮了！':'灯笼 {lit}/{total} · 旋转 {moves} 次',{lit:v.level.goals.filter(i=>v.lit.has(i)).length,total:v.level.goals.length,moves:v.moves}));
        if(this.lanternHint&&!v.won)text(tr('白框道路再顺时针转 {count} 次，对准虚线方向。',{count:this.lanternHint.rotations}));
        if(v.won){button(tr(v.level.id<20?'下一处灯景':'二十关圆满 · 巡灯人'),()=>{if(v.level.id<20){startLantern(save,v.level.id+1);this.lanternHint=null;this.open('lantern');}else this.open('lantern-levels');});if(festivalViews(save,now).some(f=>f.status==='active'||f.status==='claim'))nav('查看灯会奖励','festivals');}
        else{button(tr('免费提示'),()=>{this.lanternHint=this.s.mutate(s=>hintLantern(s));});button(tr('撤销'),()=>{this.s.mutate(s=>undoLantern(s));this.lanternHint=null;},!v.undo);}
        if(save.lantern.completed[v.level.id])text(tr('最佳 {moves} 次旋转 · 累计通关 {clears} 次',save.lantern.completed[v.level.id]));
        if(v.won){const next=lanternMilestones(save).find(m=>!m.claimed);text(next?`${tr(next.name)} · ${next.value}/${next.target}`:tr('灯阵纪念章已收藏，可随时重玩刷新纪录。'));}
        nav(lanternMilestones(save).some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑','lantern-rewards');
        nav('选择灯阵','lantern-levels');button(tr('重玩本关'),async()=>{if(await this.p.confirm(tr('重玩本关'),tr('恢复本关初始路线，通关记录保留。'))){this.s.mutate(s=>restartLantern(s));this.lanternHint=null;this.open('lantern');}});
        text(tr('20 关 · 不限时 · 提示与撤销免费'));if(v.won)collectionGoal('lantern');nav('游园小玩','play-garden');break;
      }
      case 'collection': {
        title=tr('游园藏阁');const court=save.collection.court;if(save.settings.deck==='opera'){rows.push({operaBanner:true});text(tr('梨园雅集 · 生旦净丑'));}
        nav('灯阵寻路','lantern');nav('牌面套装','decks');nav('机关游历','quests');rows.push({court});
        for(let i=0;i<3;i++)button((i===court?'✓ ':'')+tr(COURTS[i]),()=>{save.collection.court=i;this.s.persist();this.open('collection');});
        text(tr('收藏 {count}/24 · 每件都能摆进庭院',{count:save.collection.claimed.length}));
        const ownedDeck=DECKS.filter(d=>d.need>0&&deckOwned(save,d.id)).at(-1);if(ownedDeck)text(tr('已解锁牌面：{name}',{name:tr(ownedDeck.name)}));const deck=nextDeck(save);text(deck?tr('再收藏 {count} 件，解锁 {name}',{count:deck.need-save.collection.claimed.length,name:tr(deck.name)}):tr('全部牌面套装已解锁'));nav('查看与更换牌面','decks');
        for(const item of COLLECTIBLES.filter(c=>c.court===court)){
          const {owned,ready,routes}=collectibleProgress(save,item),placed=save.collection.placed.includes(item.id);
          rows.push({treasure:COLLECTIBLES.indexOf(item)});text(routes.map(r=>tr(collectionMetricName(r.metric))+` ${r.value}/${r.target}`).join(' '+tr('或')+' '));
          if(owned||ready)button(tr(owned?(placed?'收起':'摆放'):'收藏并摆放'),()=>{if(owned)placeCollectible(save,item.id);else if(claimCollectible(save,item.id)){placeCollectible(save,item.id);this.celebration=this.lastFrame;}this.s.persist();this.open('collection');});
          else for(const route of routes)button(tr('前往：{name}',{name:tr(({main:'主线闯关',daily:'每日挑战',quest:'机关游历',lantern:'灯阵寻路'})[route.metric])}),()=>{if(route.metric==='main')this.start();else this.open(({daily:'daily',quest:'quests',lantern:'lantern'})[route.metric]);});

        }break;
      }
      case 'decks': {
        title=tr('牌面套装');text(tr('整套更换图案，配对规则不变。教学仍使用经典麻将。'));
        for(const d of DECKS){rows.push({deck:d.id});text(tr(d.name));button(tr('查看全部 18 款牌面'),()=>{this.previewDeck=d.id;this.open('deck-preview');});text(tr(d.need?'收藏 {count} 件藏品解锁':'免费使用',{count:d.need}));const owned=deckOwned(save,d.id),selected=save.settings.deck===d.id;button(tr(selected?'使用中':owned?'使用这套牌面':'前往收集'),()=>{if(owned){equipDeck(save,d.id);this.s.persist();this.open('decks');}else this.open('collection');},selected);}break;
      }
      case 'deck-preview': {const deck=this.previewDeck||'classic';title=tr(DECKS.find(d=>d.id===deck).name);if(deck==='opera')text(tr('生旦净丑，各有风华。人物、行头与乐器，同赏一台好戏。'));for(let i=0;i<FACES.length;i+=4)rows.push({deck,faces:FACES.slice(i,i+4)});nav('返回牌面套装','decks');break;}
      case 'quests': {
        title=tr('机关游历');text(tr('24 处小景：金钥开锁、花露催花，再试组合机关。'));text(tr('完成 3 个主线关卡后开启；游历进度独立保存。'));
        const unfinished=save.questGame;if(unfinished&&unfinished.status!=='won')button(tr('继续游历第 {level} 关',{level:unfinished.questId}),()=>{this.questSelected=unfinished.questId;this.open('quest-intro');});
        for(let n=1;n<=QUEST_COUNT;n++)button(`${save.collection.quests[n]?'✓ ':''}${n} · ${tr(QUEST_TITLES[n-1])}`,()=>{this.questSelected=n;this.open('quest-intro');},!questUnlocked(save,n));nav('查看庭院藏品','collection');break;
      }
      case 'quest-intro': {
        const n=this.questSelected||1;title=tr(QUEST_TITLES[n-1]);text(tr(questGuide(n)));text(tr('解开机关后，仍需清空所有牌。机关关可提示、撤销和免费复活，不使用洗牌。'));button(tr('进入游历'),()=>this.startQuest(n),!questUnlocked(save,n));nav('机关游历','quests');break;
      }

      case 'settings':
        title=tr('设置');button('中文 / English',()=>{save.settings.language=this.english()?'zh':'en';this.s.persist();});
        for(const [key,label] of [['sound','音效'],['vibration','震动'],['motion','游戏动效'],['autoFinish','残局自动收尾']])button(`${tr(label)} · ${save.settings[key]?L('开','On'):L('关','Off')}`,()=>{save.settings[key]=!save.settings[key];this.s.persist();});
        if(this.p.debug&&this.p.completeDebug)button('DEBUG · '+L('完成当前局','Complete game'),()=>{if(this.p.completeDebug(this.s)){this.open('win');this.celebration=this.lastFrame;}},this.screen!=='game'||!g||g.status==='won');
        nav('游园藏阁','collection');nav('机关游历','quests');nav('牌面与背景','themes');nav('玩法说明','help');nav('功能说明','guide-list');nav('游戏记录','records');nav('游玩小记','play-notes');nav('七日游园','garden');nav('个人资料','profile');nav('道具补给与奖励','supplies');
        if(this.screen==='game')button(tr('重新开始本关'),()=>this.restart());
        button(L('关于与存档说明','About & local data'),()=>this.open('about'));button(L('更新与恢复','Updates & recovery'),()=>this.open('updates'));break;
      case 'levels':
        title=tr('选择关卡');const chapter=chapterView(save,this.levelPage*10+1,this.s.catalog.manifest.total);text(tr(chapter.name)+` · ${chapter.done}/${chapter.total}`);text(tr('章节奖励')+' · '+this.reward(this.s.catalog.manifest.chapterReward)+' · '+tr(chapter.claimed?'已领取':'完成本章全部关卡后自动领取。'));text(L(`第 ${this.levelPage+1} / ${Math.ceil(this.s.catalog.manifest.total/10)} 章`,`Chapter ${this.levelPage+1} / ${Math.ceil(this.s.catalog.manifest.total/10)}`));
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
        SIGN_REWARDS.forEach((reward,i)=>text(`${i===v.signIndex?'▶ ':''}${tr('第 {day} 天',{day:i+1})} · ${this.reward(reward)}`));
        button(tr(v.signed?'今日已签到':'领取今日奖励'),()=>this.claim((s,n)=>signIn(s,n),'signin'),v.signed);break;
      }
      case 'tasks':case 'event': {
        const v=activityView(save,now),tasks=this.panel==='tasks';title=tasks?tr('每日任务'):tr(v.event.name);
        nav('节日活动','festivals');
        if(!tasks){text(tr(v.event.name));text(tr('本期开始：{date}',{date:v.week}));text(tr('本期结束：{date} 00:00（北京时间）',{date:new Date(Date.parse(v.week)+7*86400000).toISOString().slice(0,10)}));}
        text(tr(tasks?'每天北京时间 00:00 更新；跨期未领的达标奖励自动补发。':v.event.metric==='challenges'?'本周完成不同日期挑战，可补玩过去日期，重复日期不累计。':'每周一开启新旅程。本周完成不同关卡，收集竹叶并领取奖励。'));
        if(tasks)for(const task of v.tasks){const count=taskCount(v.daily,task),claimed=v.daily.claimed.includes(task.id);text(`${tr(task.name)}  ${Math.min(count,task.target)}/${task.target}\n${this.reward(task.reward)}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimTask(s,task.id,n),'tasks'),claimed||count<task.target);}
        else for(const stage of v.event.stages){const claimed=v.weekly.claimed.includes(stage.target);text(`${tr(v.event.metric==='challenges'?'挑战天数':'完成关卡')} ${eventCount(v.weekly)}/${stage.target}\n${this.reward(stage.reward)}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimEvent(s,stage.target,n),'event'),claimed||eventCount(v.weekly)<stage.target);}
        button(tr('领取全部已达标奖励'),()=>this.claimAll());nav('查看补发与领奖记录','receipts');break;
      }
      case 'festivals': {
        title=tr('节日活动');const views=festivalViews(save,now);
        const v=views.find(v=>v.config.id===this.festivalId)||views.find(v=>['active','claim'].includes(v.status))||views.find(v=>v.status==='upcoming')||views.at(-1);
        if(!v){text(tr('暂无节日活动，敬请期待。'));break;}
        const c=v.config;this.festivalId=c.id;
        rows.push({festival:v.stages.filter(s=>s.claimed).length});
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
        title=tr('成就与收藏');button(tr('领取全部已达标奖励'),()=>this.claimAll());for(const item of ACHIEVEMENTS){const claimed=save.journey.claimed.includes(item.id);text(`${tr(item.name)} ${Math.min(item.target,achievementValue(save,item))}/${item.target} · ${tr(metricName(item.metric))} · ${item.reward?this.reward(item.reward):tr(prizeName(item))}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim(s=>claimAchievement(s,item.id),'achievements'),claimed||achievementValue(save,item)<item.target);}
        nav('节日纪念章','festivals');nav('七日游园','garden');nav('牌面与背景','themes');nav('个人资料','profile');nav('月度挑战奖励','months');break;
      case 'themes':
        title=tr('牌面与背景');nav('牌面套装','decks');if(save.settings.deck==='opera')button(tr('戏台氛围')+' · '+L(save.settings.operaStage?'开':'关',save.settings.operaStage?'On':'Off'),()=>{save.settings.operaStage=!save.settings.operaStage;this.s.persist();});for(const [id,name]of [['jade','青竹'],['plum','紫藤'],['blue','湖蓝']]){const v=unlockView(save,'theme',id);text(tr(name)+(v.owned?'':` · ${tr(metricName(v.item.metric))} ${v.value}/${v.item.target}`));button(v.owned?`${save.settings.theme===id?'✓ ':''}${tr(name)}`:tr(v.ready?'领取并使用':'查看与前往'),()=>{if(v.owned||v.ready){this.s.mutate(s=>claimAndEquip(s,'theme',id));}else {this.unlockTarget={kind:'theme',id};this.open('unlock');}});}
        button(L('切换简约／经典牌面','Switch simple / classic tiles'),()=>{save.settings.face=save.settings.face==='simple'?'classic':'simple';this.s.persist();});break;
      case 'unlock': {
        title=tr('装扮解锁');const target=this.unlockTarget,v=unlockView(save,target.kind,target.id);
        if(!v.item)break;text(tr(v.item.name)+' · '+tr(prizeName(v.item)));text(tr(metricName(v.item.metric))+` ${v.value}/${v.item.target}`);
        const daily=['daily','stamps'].includes(v.item.metric);if(daily)text(tr('挑战按不同日期计数，可补玩，无需连续。'));
        if(v.ready)button(tr('领取并使用'),()=>{this.s.mutate(s=>claimAndEquip(s,target.kind,target.id));this.open(target.kind==='theme'?'themes':'profile');});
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
        title=tr('每日挑战');const today=dayKey(now),unfinished=save.dailyGame;
        text(tr('今日印章目标')+' · '+tr(dailyGoal(today).description));text(tr('额外目标不影响通关奖励；每个日期最多一枚印章。'));
        button(tr(unfinished&&unfinished.status!=='won'?'继续未完挑战':'开始今日挑战'),()=>this.start(null,unfinished&&unfinished.status!=='won'?unfinished.dailyDate:today));
        text(this.month);button(tr('上个月'),()=>this.shiftMonth(-1),this.month<='2020-01');button(tr('下个月'),()=>this.shiftMonth(1),this.month>=today.slice(0,7));
        const [year,month]=this.month.split('-').map(Number),count=new Date(Date.UTC(year,month,0)).getUTCDate();
        for(let i=1;i<=count;i++){const date=this.month+'-'+String(i).padStart(2,'0');button(`${save.journey.daily[date]?.stamp?'✦ ':save.journey.daily[date]?'✓ ':''}${date} · ${tr(dailyGoal(date).name)}`,()=>this.start(null,date),date>today);}
        nav('月度挑战奖励','months');break;
      }
      case 'months': {
        title=tr('月度挑战奖励');const view=monthView(save,this.month,now);text(`${this.month} · ${view.count}/${view.days}`);
        button(tr('上个月'),()=>this.shiftMonth(-1),this.month<='2020-01');button(tr('下个月'),()=>this.shiftMonth(1),this.month>=dayKey(now).slice(0,7));
        for(const stage of view.stages){text(`${stage.target} ${L('天','days')} · ${this.reward(stage.reward)}`);button(tr(stage.claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimMonth(s,this.month,stage.id,n),'months'),stage.claimed||view.count<stage.target);}
        for(const [month,claims]of Object.entries(save.lifecycle.months).sort().reverse())if(claims.includes('full'))text(`✦ ${month} · ${L('全月纪念章','Monthly keepsake')}`);break;
      }
      case 'profile': {
        title=tr('个人资料');const draft=this.profileDraft||={...save.localProfile},owned=save.journey.frames.includes(draft.frame);
        rows.push({portrait:draft});text(draft.name);
        button(L('修改本机昵称','Edit local nickname'),async()=>{const name=await this.p.rename(draft.name);if(name===null)return;const next={...draft,name:name.trim()};if(validProfile(next))this.profileDraft=next;else this.notice=tr('昵称请输入 1–16 个字符。');});
        text(tr('头像')+' · 12 / 12');
        const gallery=(entries,type)=>{for(let i=0;i<entries.length;i+=3)rows.push({gallery:entries.slice(i,i+3).map(([id,label])=>({avatar:type==='avatar'?id:draft.avatar,frame:type==='avatar'?'plain':id,label:tr(label),selected:draft[type]===id,hint:type==='frame'?tr(save.journey.frames.includes(id)?'已拥有':FRAME_HINTS[id]):'',action:()=>{draft[type]=id;}})),type});};
        gallery(Object.entries(AVATARS),'avatar');text(tr('头像框')+` · ${save.journey.frames.length} / ${Object.keys(FRAMES).length}`);text(tr('点击试戴，保存后佩戴。未解锁的头像框也可以预览。'));gallery(Object.entries(FRAMES),'frame');
        if(!owned){text(tr(FRAME_HINTS[draft.frame])+' · '+tr('在成就中领取后可佩戴'));button(tr('查看与前往'),()=>{this.unlockTarget={kind:'frame',id:draft.frame};this.open('unlock');});}
        button(tr('保存资料'),()=>{if(validProfile(draft)&&save.journey.frames.includes(draft.frame)){save.localProfile={...draft};this.s.persist();this.notice=tr('资料已保存到本机。');}},!owned);break;
      }
      case 'garden': {
        title=tr('七日游园');const days=save.retention.gardenDays;rows.push({garden:days.length});text(tr('累计 {count} 天留下足迹',{count:days.length}));text(tr('任意一天完成一局主线、游历或每日挑战，点亮一景。无需连续，错过不会清零。'));
        if(days.length===7)button(tr(save.journey.claimed.includes('garden-7')?'已领取':'领取七日成园纪念章'),()=>this.claim(s=>claimAchievement(s,'garden-7'),'garden'),save.journey.claimed.includes('garden-7'));
        else button(tr('开始一局，留下一景'),()=>this.start());text(tr('完成教学后，正式通关即可留下足迹。'));break;
      }
      case 'play-notes': {
        title=tr('游玩小记');const v=playNotes(save);text(tr('只保存在本机，从本次更新开始记录。'));text(`${tr('开始局数')} ${v.starts} · ${tr('完成局数')} ${v.wins}`);text(`${tr('托盘满次数')} ${v.losses} · ${tr('道具消耗次数')} ${v.tools}`);text(`${tr('完成局平均用时')} ${clock(v.wins?v.seconds/v.wins:0)}`);for(const r of v.hardest)text(`${r.id==='daily'?tr('每日挑战'):r.id.startsWith('quest-')?tr('游历第 {level} 关',{level:r.id.slice(6)}):tr('第 {level} 关',{level:r.id.slice(5)})} · ${tr('托盘满次数')} ${r.losses}`);nav('七日游园','garden');break;
      }
      case 'records':
        title=tr('游戏记录');text(`${tr('累计胜局')} ${save.journey.wins} · ${tr('累计配对')} ${save.journey.pairs} · ${tr('最高连击')} ${save.journey.bestCombo}`);
        text(this.p.backupMode==='clipboard'?L('导出会复制备份文本，请妥善保存；导入前请先复制原备份文本，仅在点击导入时读取剪贴板。','Export copies backup text. Keep it safe. Copy your backup before importing; clipboard is read only when you tap Import.'):L('导出并妥善保存备份文件，导入会替换当前进度。','Keep an exported backup file. Import replaces current progress.'));button(tr('导出存档'),()=>this.exportFile());button(tr('导入存档'),()=>this.importFile());button(tr('恢复上一份本机备份'),()=>this.restore());nav('个人资料','profile');nav('查看补发与领奖记录','receipts');
        for(const [level,r]of Object.entries(save.completed).sort((a,b)=>+b[0]-a[0]))text(`${tr('第 {level} 关',{level})} · ${r.score} · ${clock(r.elapsed)}`);break;
      case 'receipts':title=tr('查看补发与领奖记录');for(const r of [...save.lifecycle.receipts].reverse())text(`${r.date} · ${tr(r.name)}\n${this.reward(r.reward)}`);if(!save.lifecycle.receipts.length)text(L('暂无记录','No records yet'));break;
      case 'help':title=tr('玩法说明');text(tr('可选牌进入顶部四格托盘，同种牌凑成一对就会消除。'));text(tr('牌面上方没有覆盖，且左侧或右侧至少一边空出时可以选。上下相邻不会阻挡。'));text(tr('四格装满会结束本次尝试。提示会指出可配的一对，撤销可以退回上一步。'));text(tr('第 1 关提示与撤销免费。道具跨关保留，首次通关、签到、任务和活动均可补充。第 6 关解锁洗牌。'));break;
      case 'updates':
        title=L('更新与恢复','Updates & recovery');text(`Calm Tile Match ${this.p.version}`);
        if(this.p.updateState()==='ready'){text(L('新版本已准备好，保存后重新启动。','Update ready. Save progress and restart.'));button(L('保存并更新','Save & update'),async()=>{if(!this.s.persist()){this.notice=L('保存失败，请先导出。','Save failed. Export first.');return;}if(await this.p.confirm(L('更新游戏','Update game'),L('当前进度已保存，确认重新启动？','Progress saved. Restart now?')))this.p.applyUpdate();});}
        else text(this.p.updateState()==='failed'?L('更新下载失败，稍后重新进入重试。当前版本仍可游玩。','Download failed. Reopen later to retry; the current version still works.'):L('暂无已下载的新版本。','No downloaded update available.'));
        button(tr('导出存档'),()=>this.exportFile());button(tr('恢复上一份本机备份'),()=>this.restore());break;
      case 'about':title=L('关于与存档说明','About & local data');text(`Calm Tile Match ${this.p.version}`);text(L('当前为单机版本，不要求登录，不上传昵称、头像或成绩。排行榜对手是本地模拟角色。','Single-player. No login or nickname, avatar, or score uploads. Leaderboard rivals are fictional local characters.'));text(L('进度保存在当前微信设备。删除游戏数据、换机或清理存储可能丢失进度，请提前导出。导出文件包含本机昵称和游戏进度，分享对象由你选择。','Progress stays on this device. Clearing data or changing devices can lose progress. Export first; files contain your local nickname and game progress. You choose the recipient.'));text(L('反馈时请提供版本、机型及复现步骤，可通过微信右上角菜单反馈。','Include version, device, and steps when reporting a problem through the WeChat menu.'));nav('游戏记录','records');break;
    }
    return{title,rows};
  }
  lanternAct(index,undo=false){
    const reduced=!this.s.save.settings.motion||this.p.reducedMotion?.(),now=this.lastFrame;
    if(this.lanternFx&&!reduced&&now-this.lanternFx.start<220)return;
    const before=lanternView(this.s.save),changed=this.s.mutate((s,n)=>undo?undoLantern(s):turnLantern(s,index,n));if(!changed)return;
    const after=lanternView(this.s.save);this.lanternHint=null;this.lanternFx=createLanternMotion(before,after,now,{index,direction:undo?-1:1,reduced});
    if(after.won)this.scroll=0;if(this.s.save.settings.sound)this.p.sound?.(after.won||after.lit.size>before.lit.size);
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
      y+=this.wrap(this.lanternHint&&!v.won?tr('白框道路再顺时针转 {count} 次，对准虚线方向。',{count:this.lanternHint.rotations}):tr(v.won?'灯火相连，庭院亮了！':'轻点转动石板，让灯火沿路相连。'),35,y+5,320,13,'#82583c')+17;
      if(v.won){btn(tr(v.level.id<20?'下一处灯景':'二十关圆满 · 巡灯人')+' →',30,y,330,()=>{if(v.level.id<20){startLantern(save,v.level.id+1);this.lanternHint=null;this.open('lantern');}else this.open('lantern-levels');},false,true);y+=59;if(festivalViews(save,this.s.time()).some(f=>f.status==='active'||f.status==='claim')){btn(tr('查看灯会奖励'),30,y,330,()=>this.open('festivals'));y+=58;}}
      else{btn('☼ '+tr('免费提示'),30,y,160,()=>{this.lanternHint=this.s.mutate(s=>hintLantern(s));this.lanternFx=null;});btn('↶ '+tr('撤销'),200,y,160,()=>this.lanternAct(save.lantern.games[save.lantern.current]?.history.at(-1),true),!v.undo);y+=60;}
      if(save.lantern.completed[v.level.id]){y+=this.wrap(tr('最佳 {moves} 次旋转 · 累计通关 {clears} 次',save.lantern.completed[v.level.id]),35,y+5,320,12,'#9e754e')+12;}
      if(v.won){const next=lanternMilestones(save).find(m=>!m.claimed);y+=this.wrap(next?`${tr(next.name)} · ${next.value}/${next.target}`:tr('灯阵纪念章已收藏，可随时重玩刷新纪录。'),35,y+5,320,13,'#a3482c')+12;}
      btn(tr(lanternMilestones(save).some(m=>m.ready)?'灯阵奖励待领取':'灯阵里程碑'),30,y,330,()=>this.open('lantern-rewards'));y+=60;
      if(v.won){const target=this.collectionTarget('lantern');if(target){y+=this.wrap(target.label+' · '+target.detail,35,y+5,320,13,'#e1c197')+12;btn(tr(target.goal.ready?'收藏并摆放':'查看获取路线'),30,y,330,()=>this.openCollectionTarget(target.goal.item));y+=60;}}
      btn(tr('选择灯阵'),30,y,106,()=>this.open('lantern-levels'),false,false,44);
      btn(tr('重玩本关'),142,y,106,async()=>{if(await this.p.confirm(tr('重玩本关'),tr('恢复本关初始路线，通关记录保留。'))){this.s.mutate(s=>restartLantern(s));this.lanternHint=null;this.open('lantern');}},false,false,44);
      btn(tr('返回游园'),254,y,106,()=>this.open('play-garden'),false,false,44);y+=60;
      this.text(tr('不限时 · 不消耗道具 · 自动保存'),195,y+6,10,'#9d7954','center');y+=25;
    }
    c.restore();this.maxScroll=Math.max(0,y+this.scroll-end);this.scroll=Math.min(this.scroll,this.maxScroll);
    if(this.maxScroll>0){const track=end-start,h=Math.max(24,track*track/(track+this.maxScroll));this.box(368,start+(track-h)*this.scroll/this.maxScroll,3,h,'#ba945c',1);}
  }
  drawPanel() {
    if(this.panel==='lantern'||this.panel==='lantern-levels')return this.drawLanternPanel();
    const c=this.ctx;this.targets=[];c.fillStyle='#061b20ba';c.fillRect(0,0,390,this.height);
    const top=this.top+6,bottom=this.height-this.bottom-10;this.box(14,top,362,bottom-top,'#f2ebdb',7);drawScrollCorners(c,19,top+5,352,bottom-top-10,'#bcab82');
    const {title,rows}=this.panelData();this.box(30,top+18,5,20,'#a95343',1);cTitle(c,title,45,top+28,19,'#4f583e','left');this.button('×',322,top+9,40,()=>{if(this.panel==='win'){this.screen='home';}this.close();},{h:36});
    const start=top+62,end=bottom-16;c.save();c.beginPath();c.rect(23,start,344,end-start);c.clip();
    let y=start+8-this.scroll;
    const clipTarget=()=>{const t=this.targets[this.targets.length-1],lo=Math.max(start,t.y),hi=Math.min(end,t.y+t.h);t.y=lo;t.h=Math.max(0,hi-lo);};
    for(const row of rows){
      if(row.lantern){
        const v=row.lantern,cell=330/v.level.size;drawLanternBoard(c,30,y,330,v,this.lanternHint);
        v.masks.forEach((mask,i)=>{const ty=y+Math.floor(i/v.level.size)*cell;if(!mask||i===0||v.won||ty+cell<start||ty>end)return;
          this.targets.push({x:30+(i%v.level.size)*cell,y:ty,w:cell,h:cell,action:()=>{this.s.mutate((s,n)=>turnLantern(s,i,n));this.lanternHint=null;if(lanternView(this.s.save).won){this.scroll=0;this.celebration=this.lastFrame;}if(this.s.save.settings.sound)this.p.sound?.(lanternView(this.s.save).won);}});clipTarget();});
        y+=346;continue;
      }
      if(row.festival!==undefined){drawFestival(c,30,y,330,170,row.festival);y+=186;}
      else if(row.operaBanner){drawOperaBanner(c,30,y,330,138);y+=154;}
      else if(row.court!==undefined){drawCourt(c,30,y,330,220,row.court,this.s.save.collection.placed);y+=236;}
      else if(row.treasure!==undefined){drawTreasure(c,row.treasure,35,y,64);this.text(this.tr(COLLECTIBLES[row.treasure].name),118,y+34,16,'#4c664d');y+=78;}
      else if(row.deck){for(const [i,face]of (row.faces||['dot1','dot5','bam3','red']).entries()){this.box(32+i*82,y,70,91,'#fff9e9',6);c.drawImage(this.face(face,row.deck==='classic'?this.s.save.settings.face:row.deck),32+i*82,y,70,91);if(row.deck==='opera')this.text(this.tr(OPERA_GROUPS[FACES.indexOf(face)]),67+i*82,y+102,10,'#915548','center');}y+=row.deck==='opera'?124:108;}
      else if(row.garden!==undefined){drawGarden(c,30,y,330,174,row.garden);y+=190;}
      else if(row.seal){const age=this.lastFrame-this.celebration,scale=this.s.save.settings.motion&&age>=0&&age<320?.7+.3*ease(age/320):1;c.save();c.translate(195,y+42);c.scale(scale,scale);drawSeal(c,row.seal,-35,-35,70);c.restore();y+=98;}
      else if(row.portrait){this.box(30,y,330,174,'#e7e8da');this.portrait(row.portrait.avatar,row.portrait.frame,133,y+1,124);this.text(this.tr(AVATARS[row.portrait.avatar]),195,y+136,16,'#425c4d','center');this.text(this.tr(FRAMES[row.portrait.frame]),195,y+158,12,'#827569','center');y+=186;}
      else if(row.gallery){const h=row.type==='frame'?149:124;row.gallery.forEach((item,i)=>{if(y+h<start||y>end)return;const x=30+i*112;this.box(x,y,106,h,item.selected?'#d6e3d0':'#f8f2e4');this.portrait(item.avatar,item.frame,x+10,y+5,86);this.wrap(item.label,x+6,y+101,94,11);if(item.hint)this.wrap(item.hint,x+6,y+127,94,9,'#8b7c66');if(item.selected){this.box(x+85,y+5,16,16,'#63836c',8);this.text('✓',x+93,y+13,11,'#fff','center');}this.targets.push({x,y,w:106,h,action:item.action});clipTarget();});y+=h+10;}
      else if(row.ranking){const r=row.ranking;if(y+62>=start&&y<=end){if(!r.simulated)this.box(30,y,330,60,'#dce5d2');this.text(r.rank,43,y+30,12,'#76684e','center');this.portrait(r.avatar,r.frame,57,y+5,50);this.wrap(row.name,114,y+25,157,12,'#465949');this.text(r.score,351,y+30,12,'#76684e','right');}y+=66;}
      else if(row.text!==undefined){y+=this.wrap(row.text,32,y+10,324,14)+16;}
      else{if(y+48>=start&&y<=end){this.button(row.label,30,y,330,row.action,{disabled:row.disabled});clipTarget();}y+=59;}
    }
    c.restore();this.maxScroll=Math.max(0,y+this.scroll-end);this.scroll=Math.min(this.scroll,this.maxScroll);
    if(this.maxScroll>0){const track=end-start,h=Math.max(24,track*track/(track+this.maxScroll));this.box(368,start+(track-h)*this.scroll/this.maxScroll,3,h,'#9f9e80',1);}
    const age=this.lastFrame-this.celebration;if(this.celebration&&this.s.save.settings.motion&&age>=0&&age<700)drawPetals(c,195,top+130,age/700,'reward');
  }
  shiftMonth(delta){const [y,m]=this.month.split('-').map(Number);this.month=new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);this.scroll=0;}
  claimAll(){const result=this.s.mutate((s,n)=>claimAvailable(s,n));this.notice=this.tr('已领取 {count} 项奖励',{count:result.count})+' · '+this.reward(result.reward);}
  async restore(){if(await this.p.confirm(this.tr('替换当前进度？'),this.label('恢复会替换当前进度，建议先导出备份。','Restoring replaces current progress. Export first.'))){try{this.s.restoreBackup();this.screen='home';this.close();}catch{this.notice=this.tr('暂无可恢复的本机备份，可以导入之前导出的存档。');}}}
  async exportFile(){try{await this.p.exportFile(JSON.stringify(this.s.exportSave()));this.notice=this.p.backupMode==='clipboard'?this.label('备份文本已复制，请另行保存。','Backup text copied. Keep a separate copy.'):this.label('已导出存档','Progress exported');}catch{this.notice=this.label('未完成导出，请重试或检查微信版本。','Export not completed. Retry or check your WeChat version.');}}
  async importFile(){try{const text=await this.p.importFile();if(text.length>2*1024*1024)throw Error('Too large');const raw=JSON.parse(text);if(await this.p.confirm(this.tr('替换当前进度？'),this.label('导入将替换本机进度，请先导出备份。','Import replaces local progress. Export a backup first.'))){this.s.importSave(raw);this.screen='home';this.close();}}catch{this.notice=this.tr('存档格式不正确、版本不支持或文件过大。当前进度未改变。');}}
}

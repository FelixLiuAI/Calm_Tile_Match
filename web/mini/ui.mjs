import { GameSession } from './session.mjs';
import { faceCanvas } from '../face-canvas.mjs';
import { isFree } from '../core.mjs';
import { translate } from '../i18n.mjs';
import { activityView, SIGN_REWARDS, signIn, claimTask, claimEvent, taskCount, dayKey } from '../activities.mjs';
import { claimRescue, rescueView, claimSeason, monthView, claimMonth, campaignView } from '../lifecycle.mjs';
import { ACHIEVEMENTS, achievementValue, claimAchievement, validProfile } from '../journey.mjs';
import { rankingView } from '../rankings.mjs';
import { AVATARS, FRAMES } from '../profile.mjs';
import { GUIDE_CONFIG } from '../liveops-config.mjs';

const palette={jade:['#236d56','#122d30'],plum:['#624781','#28223e'],blue:['#3b7589','#172e48']};
const clock=n=>Math.floor(n/60).toString().padStart(2,'0')+':'+Math.floor(n%60).toString().padStart(2,'0');
const ease=p=>1-(1-p)**3;
export class CanvasGame {
  constructor(platform,catalog) {
    this.p=platform;this.s=new GameSession({storage:platform.storage,catalog});this.ctx=platform.canvas.getContext('2d');this.faces=new Map();
    this.screen='home';this.panel=null;this.scroll=0;this.maxScroll=0;this.targets=[];this.notice=this.s.notice;this.fx=null;this.busy=false;this.hidden=false;this.lastFrame=0;this.lastSave=0;this.lastPeriodCheck=0;
    this.month=dayKey(this.s.time()).slice(0,7);this.rankMode='week';this.levelPage=0;this.hints=[];this.celebration=0;this.afterGuide=null;
    this.resize();platform.onResize(()=>{this.finishFx();this.resize();});
    platform.onHide(()=>{this.hidden=true;this.s.hide();platform.stopAudio?.();this.finishFx();if(this.frameId)platform.cancelFrame(this.frameId);this.frameId=null;});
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
    this.box(x,y,w,h,disabled?'#c6bc9c':primary?'#edcf87':'#e9dfc6');this.text(text,x+w/2,y+h/2,15,disabled?'#8a826e':'#315443','center');
    this.targets.push({x,y,w,h,action,disabled});
  }
  wrap(text,x,y,w,size=15,color='#604f39') {
    let line='',row=0;this.ctx.font=`${size}px sans-serif`;
    for(const char of String(text)){if(char==='\n'||this.ctx.measureText(line+char).width>w){this.text(line,x,y+row*23,size,color);row++;line=char==='\n'?'':char;}else line+=char;}
    if(line){this.text(line,x,y+row*23,size,color);row++;}return row*23;
  }
  face(face,style=this.s.save.settings.face) {const key=face+style;if(!this.faces.has(key))this.faces.set(key,faceCanvas(face,style,()=>this.p.createCanvas()));return this.faces.get(key);}
  tile(tile,rect,free=true,alpha=1,scale=1) {
    const c=this.ctx;c.save();c.globalAlpha=alpha;c.translate(rect.x+rect.w/2,rect.y+rect.h/2);c.scale(scale,scale);
    this.box(-rect.w/2+2,-rect.h/2+4,rect.w,rect.h,'#738d68',6);this.box(-rect.w/2,-rect.h/2,rect.w,rect.h,free?'#f7f6e9':'#b8c6ab',6);
    c.drawImage(this.face(tile.face),-rect.w/2,-rect.h/2,rect.w,rect.h);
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
    const colors=palette[this.s.save.settings.theme]||palette.jade,gradient=c.createLinearGradient(0,0,390,this.height);gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1]);c.fillStyle=gradient;c.fillRect(0,0,390,this.height);
    // 同一个 Canvas 负责可见像素与触控区域，保留微信右上角胶囊和底部安全区。
    c.strokeStyle='#ffffff09';c.lineWidth=2;for(let r=90;r<180;r+=20){c.beginPath();c.arc(195,this.height*.52,r,0,Math.PI*2);c.stroke();}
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
    this.text(this.label('片刻宁静','A little calm'),195,this.top+106,32,'#fff1cc','center');
    this.text(this.label('配对、消除，慢慢来。','Match, clear, take your time.'),195,this.top+150,16,'#cdddc9','center');
    const y=this.top+190;
    this.button(g&&g.status!=='won'?this.tr('继续 · 第 {level} 关',{level:g.level}):view.complete?this.tr('主线已全部完成'):this.tr('开始 · 第 {level} 关',{level:view.next}),40,y,310,()=>this.start(),{primary:true,h:52});
    const menu=[['选择关卡','levels'],['每日签到','signin'],['每日任务','tasks'],['本周活动','event'],['排行榜','ranks'],['每日挑战','daily'],['成就与收藏','achievements'],['游戏记录','records']];
    const gap=Math.max(47,Math.min(58,(this.height-this.bottom-y-122)/4));
    menu.forEach(([label,panel],i)=>this.button(this.tr(label),24+(i%2)*177,y+72+Math.floor(i/2)*gap,165,()=>this.guided(panel)));
    this.text(`${Object.keys(s.completed).length} / ${this.s.catalog.manifest.total} · ${this.reward(s.inventory,false)}`,195,this.height-this.bottom-32,12,'#cfddc6','center');
    this.text(this.label('单机 · 进度保存在当前微信设备','Offline · Progress saved on this device'),195,this.height-this.bottom-9,11,'#a9c6b8','center');
  }
  drawBoard(now) {
    const g=this.s.game;if(!g)return;this.button('‹',14,this.top,45,()=>{this.s.pause(true);this.s.persist();this.screen='home';});this.button('⚙',331,this.top,45,()=>this.open('settings'));
    this.text(g.lesson?this.tr('配对教学 · {step} / 3',{step:(g.lessonStage||0)+1}):g.mode==='daily'?g.dailyDate:this.tr('第 {level} 关',{level:g.level}),195,this.top+12,14,'#d9e5ce','center');
    this.text(g.score,195,this.top+39,24,'#fff0bf','center');this.box(83,this.top+65,224,76,g.tray.length>=3?'#9e713e':'#3e3127');
    for(let i=0;i<4;i++){const r=this.trayRect(i);this.box(r.x,r.y,r.w,r.h,'#ffffff12',5);const id=g.tray[i];if(id!==undefined&&!(this.fx?.kind==='pick'&&!this.fx.matched&&this.fx.tile.id===id))this.tile(g.tiles[id],r);}
    this.text(this.tr('剩余 {count} 张',{count:g.tiles.filter(t=>t.place!=='matched').length}),18,this.top+156,12,'#c6d5be');this.text(clock(g.elapsed),370,this.top+156,12,'#c6d5be','right');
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
      else {const q=Math.min(1,(elapsed-180)/280);for(const rect of [fx.target,fx.mate])this.tile(fx.tile,{...rect,x:rect.x+(195-rect.x-rect.w/2)*q,y:rect.y-12*q},true,1-q,1+.1*Math.sin(q*Math.PI)-.8*q);}
    }
    if(g.lesson)this.text(this.tr(g.tray.length?'再选一张相同的牌，完成配对。':['先配对两端的圆纹牌，解锁中间的红中。','上下相邻不影响配对。试试先消除中间的两张红中。','先配对上层的绿发，解锁被覆盖的底牌。'][g.lessonStage||0]),195,this.top+182,12,'#ffe5a1','center');
    const y=this.height-this.bottom-51;['shuffle','hint','undo'].forEach((kind,i)=>this.button(`${this.tr({shuffle:'洗牌',hint:'提示',undo:'撤销'}[kind])} ${g.level===1&&kind!=='shuffle'?this.tr('免费'):this.s.save.inventory[kind]}`,18+i*124,y,112,()=>this.tool(kind),{disabled:kind==='shuffle'&&g.level<6}));
  }
  animate(kind,data={},done=()=>{}) {
    if(!this.s.save.settings.motion){done();return;}
    this.busy=true;this.s.pause(true);this.fx={kind,...data,started:this.lastFrame,duration:kind==='deal'?1050:kind==='pick'?data.matched?460:180:300,done};
  }
  finishFx(){if(!this.fx)return;const done=this.fx.done;this.fx=null;this.busy=false;this.s.pause(!!this.panel||this.screen!=='game');done();}
  open(panel){this.s.pause(true);if(panel==='levels')this.levelPage=Math.floor((Math.min(this.s.save.unlocked,this.s.catalog.manifest.total)-1)/10);if(panel==='chapters')this.chapterPage=Math.floor(this.levelPage/10);this.panel=panel;this.scroll=0;this.notice='';}
  close(){this.panel=null;this.scroll=0;this.s.pause(this.screen!=='game');if(this.afterGuide){const fn=this.afterGuide;this.afterGuide=null;fn();}}
  guided(panel){const id={daily:'daily',ranks:'leaderboard',achievements:'achievements'}[panel];if(id&&!this.s.save.lifecycle.guides.includes(id)){this.s.save.lifecycle.guides.push(id);this.s.persist();this.guide=GUIDE_CONFIG[id];this.afterGuide=()=>this.open(panel);this.open('guide');}else this.open(panel);}
  async start(level=null,date=null,confirmed=false) {
    const result=this.s.start(level,{date,confirmed});
    if(result.confirm){if(await this.p.confirm(this.tr('替换当前主线牌局？'),this.tr('选关会开始一局新的游戏，当前主线的未完成牌局将被替换。挑战牌局和已获得奖励会保留。')))return this.start(level,date,true);return;}
    if(result.complete){this.open('campaign');return;}if(!result.ok)return;
    this.panel=null;this.screen='game';this.hints=[];this.notice='';
    this.animate('deal',{},()=>{if(this.s.game.status==='lost')this.open('lost');else if(this.s.game.level>=6&&!this.s.save.lifecycle.guides.includes('shuffle')){this.s.save.lifecycle.guides.push('shuffle');this.s.persist();this.guide=GUIDE_CONFIG.shuffle;this.open('guide');}});
  }
  take(id) {
    if(this.busy||this.panel||this.hidden)return;
    const g=this.s.game,tile=g.tiles[id];if(!tile||!isFree(g.tiles,tile)){this.notice=this.tr('先移开上面的牌，或解开左侧 / 右侧。');return;}
    const source=this.layout().get(id),target=this.trayRect(g.tray.length),index=g.tray.findIndex(i=>g.tiles[i].face===tile.face),mate=index>=0?this.trayRect(index):null;
    const result=this.s.select(id);if(!result.ok)return;this.hints=[];this.notice='';
    if(this.s.save.settings.sound)this.p.sound?.(result.matched);if(this.s.save.settings.vibration)this.p.vibrate?.();
    this.animate('pick',{source,target,mate,tile:{...tile},matched:result.matched},()=>{if(g.status==='won'){this.open('win');this.celebration=this.lastFrame;}else if(g.status==='lost')this.open('lost');});
  }
  tool(kind) {
    if(this.busy)return;const before=this.layout();this.s.game?.tray.forEach((id,i)=>before.set(id,this.trayRect(i)));const result=this.s.tool(kind);
    if(!result.ok){if(result.blocked)this.notice=this.tr('当前没有可直接匹配的牌，可先解锁、撤销或洗牌。');else this.open('supplies');return;}
    this.close();this.hints=result.ids||[];
    if(kind!=='hint')this.animate(kind==='shuffle'?'deal':'restore',{before});
  }
  reward(r,plus=true){return['hint','undo','shuffle'].map((k,i)=>r[k]||!plus?`${this.tr(['提示','撤销','洗牌'][i])} ${plus?'+':''}${r[k]||0}`:'').filter(Boolean).join(' · ');}
  claim(fn,panel){const result=this.s.mutate(fn);this.open(panel);if(result){this.notice=this.label('奖励已领取','Reward received');this.celebration=this.lastFrame;}}
  async restart(){if(await this.p.confirm(this.tr('重新开始？'),this.tr('将恢复本关初始牌局，已消耗的道具不会返还。通关记录会保留。'))){this.s.restart();this.close();this.animate('deal');}}
  panelData() {
    const save=this.s.save,g=this.s.game,now=this.s.time(),tr=(x,v)=>this.tr(x,v),L=(a,b)=>this.label(a,b),rows=[];
    const text=value=>rows.push({text:value});const button=(label,action,disabled=false)=>rows.push({label,action,disabled});
    const nav=(label,panel)=>button(tr(label),()=>this.open(panel));let title='';
    switch(this.panel){
      case 'guide': title=tr(this.guide.title);text(tr(this.guide.text));button(tr('知道了'),()=>this.close());break;
      case 'win':
        title=g.lesson?tr('做得好！'):tr('完成这一局');
        text(`${tr('分数')} ${g.score}   ${tr('用时')} ${clock(g.elapsed)}   ${tr('最高连击')} ${g.bestCombo}`);
        if(this.s.receipt?.firstClear||this.s.receipt?.chapter)text(tr('首次通关奖励')+' · '+this.reward(this.s.receipt.reward));
        if(g.lesson)button(tr((g.lessonStage||0)<2?'继续教学':'开始第 1 关'),()=>{if((g.lessonStage||0)<2){this.s.nextLesson();this.close();this.animate('deal');}else this.start(1,null,true);});
        else if(g.mode==='daily')nav('每日挑战','daily');
        else button(g.level===this.s.catalog.manifest.total?tr('主线已全部完成'):tr('第 {level} 关',{level:g.level+1}),()=>this.start(g.level===this.s.catalog.manifest.total?null:g.level+1));
        nav('排行榜','ranks');button(tr('返回首页'),()=>{this.screen='home';this.close();});break;
      case 'lost':title=tr('托盘满了');text(tr('四个位置已被占满。可以撤销上一步，或将托盘里的牌放回棋盘后继续。'));button(tr('放回棋盘 · 免费复活'),()=>this.tool('revive'));button(tr('撤销上一步'),()=>this.tool('undo'));button(tr('重新开始'),()=>this.restart());nav('道具补给与奖励','supplies');break;
      case 'campaign':title=tr('主线已全部完成');text(L('已完成当前全部关卡，继续挑战每日牌局，或重玩喜欢的关卡。','All current levels cleared. Try daily challenges or replay a favorite.'));nav('每日挑战','daily');nav('选择关卡','levels');nav('成就与收藏','achievements');break;
      case 'settings':
        title=tr('设置');button('中文 / English',()=>{save.settings.language=this.english()?'zh':'en';this.s.persist();});
        for(const [key,label] of [['sound','音效'],['vibration','震动'],['motion','游戏动效'],['autoFinish','残局自动收尾']])button(`${tr(label)} · ${save.settings[key]?L('开','On'):L('关','Off')}`,()=>{save.settings[key]=!save.settings[key];this.s.persist();});
        if(this.p.debug&&this.p.completeDebug)button('DEBUG · '+L('完成当前局','Complete game'),()=>{if(this.p.completeDebug(this.s)){this.open('win');this.celebration=this.lastFrame;}},this.screen!=='game'||!g||g.status==='won');
        nav('牌面与背景','themes');nav('玩法说明','help');nav('游戏记录','records');nav('个人资料','profile');nav('道具补给与奖励','supplies');
        if(this.screen==='game')button(tr('重新开始本关'),()=>this.restart());
        button(L('关于与存档说明','About & local data'),()=>this.open('about'));button(L('更新与恢复','Updates & recovery'),()=>this.open('updates'));break;
      case 'levels':
        title=tr('选择关卡');text(L(`第 ${this.levelPage+1} / ${Math.ceil(this.s.catalog.manifest.total/10)} 章`,`Chapter ${this.levelPage+1} / ${Math.ceil(this.s.catalog.manifest.total/10)}`));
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
        if(tasks)for(const task of v.tasks){const count=taskCount(v.daily,task),claimed=v.daily.claimed.includes(task.id);text(`${tr(task.name)}  ${Math.min(count,task.target)}/${task.target}\n${this.reward(task.reward)}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimTask(s,task.id,n),'tasks'),claimed||count<task.target);}
        else for(const stage of v.event.stages){const claimed=v.weekly.claimed.includes(stage.target);text(`${tr('完成关卡')} ${v.weekly.clears.length}/${stage.target}\n${this.reward(stage.reward)}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimEvent(s,stage.target,n),'event'),claimed||v.weekly.clears.length<stage.target);}
        nav('查看补发与领奖记录','receipts');break;
      }
      case 'supplies':
        title=tr('道具补给与奖励');text(this.reward(save.inventory,false));
        for(const [i,kind] of ['hint','undo','shuffle'].entries()){
          const v=rescueView(save,kind,now);button(`${tr(['提示','撤销','洗牌'][i])} · ${L('免费补给','Free refill')}`,()=>this.claim((s,n)=>claimRescue(s,kind,n),'supplies'),!v.available||(kind==='shuffle'&&(g?.level||save.unlocked)<6));
        }
        nav('每日签到','signin');nav('每日任务','tasks');nav('本周活动','event');nav('成就与收藏','achievements');nav('往期结算与领奖','seasons');text(tr('暂时没有奖励可领时，可以免费重开当前关卡；重开不返还已消耗道具。'));break;
      case 'achievements':
        title=tr('成就与收藏');for(const item of ACHIEVEMENTS){const claimed=save.journey.claimed.includes(item.id);text(`${tr(item.name)} ${Math.min(item.target,achievementValue(save,item))}/${item.target}`);button(tr(claimed?'已领取':'领取奖励'),()=>this.claim(s=>claimAchievement(s,item.id),'achievements'),claimed||achievementValue(save,item)<item.target);}
        nav('牌面与背景','themes');nav('个人资料','profile');nav('月度挑战奖励','months');break;
      case 'themes':
        title=tr('牌面与背景');for(const [id,name]of [['jade','青竹'],['plum','紫藤'],['blue','湖蓝']])button(`${save.settings.theme===id?'✓ ':''}${tr(name)}`,()=>{save.settings.theme=id;this.s.persist();},!save.journey.themes.includes(id));
        button(L('切换简约／经典牌面','Switch simple / classic tiles'),()=>{save.settings.face=save.settings.face==='simple'?'classic':'simple';this.s.persist();});break;
      case 'ranks': {
        title=tr('排行榜');text(L('本地模拟排行 · 对手为模拟角色','Local simulated league · Fictional rivals'));
        button(this.rankMode==='week'?L('切换总榜','View all-time'):L('切换周榜','View weekly'),()=>{this.rankMode=this.rankMode==='week'?'all':'week';this.scroll=0;});
        const v=rankingView(save,this.rankMode,now);text(`${L('我的名次','My rank')} #${v.me.rank} · ${v.me.score}`);
        nav('往期结算与领奖','seasons');for(const item of v.entries)text(`${item.rank}. ${item.id==='self'?save.localProfile.name:this.english()?item.en:item.zh} · ${item.score}`);break;
      }
      case 'seasons':title=tr('往期结算与领奖');for(const [week,r]of Object.entries(save.lifecycle.seasons).sort().reverse()){text(`${week} · #${r.rank} · ${r.score}\n${this.reward(r.reward)}`);button(tr(r.claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimSeason(s,week,n),'seasons'),r.claimed);}if(!Object.keys(save.lifecycle.seasons).length)text(tr('还没有已结束的参赛周。完成主线关卡参加本周榜，下周一可查看结算。'));break;
      case 'daily': {
        title=tr('每日挑战');const today=dayKey(now),unfinished=save.dailyGame;
        button(tr(unfinished&&unfinished.status!=='won'?'继续未完挑战':'开始今日挑战'),()=>this.start(null,unfinished&&unfinished.status!=='won'?unfinished.dailyDate:today));
        text(this.month);button(tr('上个月'),()=>this.shiftMonth(-1),this.month<='2020-01');button(tr('下个月'),()=>this.shiftMonth(1),this.month>=today.slice(0,7));
        const [year,month]=this.month.split('-').map(Number),count=new Date(Date.UTC(year,month,0)).getUTCDate();
        for(let i=1;i<=count;i++){const date=this.month+'-'+String(i).padStart(2,'0');button(`${save.journey.daily[date]?'✓ ':''}${date}`,()=>this.start(null,date),date>today);}
        nav('月度挑战奖励','months');break;
      }
      case 'months': {
        title=tr('月度挑战奖励');const view=monthView(save,this.month,now);text(`${this.month} · ${view.count}/${view.days}`);
        button(tr('上个月'),()=>this.shiftMonth(-1),this.month<='2020-01');button(tr('下个月'),()=>this.shiftMonth(1),this.month>=dayKey(now).slice(0,7));
        for(const stage of view.stages){text(`${stage.target} ${L('天','days')} · ${this.reward(stage.reward)}`);button(tr(stage.claimed?'已领取':'领取奖励'),()=>this.claim((s,n)=>claimMonth(s,this.month,stage.id,n),'months'),stage.claimed||view.count<stage.target);}
        for(const [month,claims]of Object.entries(save.lifecycle.months).sort().reverse())if(claims.includes('full'))text(`✦ ${month} · ${L('全月纪念章','Monthly keepsake')}`);break;
      }
      case 'profile':
        title=tr('个人资料');text(save.localProfile.name);button(L('修改本机昵称','Edit local nickname'),async()=>{const name=await this.p.rename(save.localProfile.name);if(name===null)return;const next={...save.localProfile,name:name.trim()};if(validProfile(next)){save.localProfile=next;this.s.persist();}else this.notice=tr('昵称请输入 1–16 个字符。');});
        for(const [id,avatar]of Object.entries(AVATARS))button(`${save.localProfile.avatar===id?'✓ ':''}${this.english()?id:avatar}`,()=>{save.localProfile.avatar=id;this.s.persist();});
        for(const id of save.journey.frames)button(`${save.localProfile.frame===id?'✓ ':''}${tr(FRAMES[id])}`,()=>{save.localProfile.frame=id;this.s.persist();});break;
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
  drawPanel() {
    const c=this.ctx;this.targets=[];c.fillStyle='#061b20ba';c.fillRect(0,0,390,this.height);
    const top=this.top+6,bottom=this.height-this.bottom-10;this.box(14,top,362,bottom-top,'#f4e8ce',18);
    const {title,rows}=this.panelData();this.text(title,30,top+28,19,'#4f583e');this.button('×',322,top+9,40,()=>{if(this.panel==='win'){this.screen='home';}this.close();},{h:36});
    const start=top+62,end=bottom-16;c.save();c.beginPath();c.rect(23,start,344,end-start);c.clip();
    let y=start+8-this.scroll;
    for(const row of rows){if(row.text!==undefined){y+=this.wrap(row.text,32,y+10,324,14)+16;}else{if(y+48>=start&&y<=end){this.button(row.label,30,y,330,row.action,{disabled:row.disabled});const target=this.targets[this.targets.length-1];const clippedTop=Math.max(start,target.y),clippedBottom=Math.min(end,target.y+target.h);target.y=clippedTop;target.h=Math.max(0,clippedBottom-clippedTop);}y+=59;}}
    c.restore();this.maxScroll=Math.max(0,y+this.scroll-end);this.scroll=Math.min(this.scroll,this.maxScroll);
    if(this.maxScroll>0){const track=end-start,h=Math.max(24,track*track/(track+this.maxScroll));this.box(368,start+(track-h)*this.scroll/this.maxScroll,3,h,'#9f9e80',1);}
    const age=this.lastFrame-this.celebration;if(this.celebration&&this.s.save.settings.motion&&age<700){for(let i=0;i<16;i++){const p=age/700,angle=i*Math.PI/8;c.globalAlpha=1-p;this.box(195+Math.cos(angle)*p*130,top+130+Math.sin(angle)*p*65+p*p*100,5,8,['#c99a43','#7f9e6f','#a281c0'][i%3],1);}c.globalAlpha=1;}
  }
  shiftMonth(delta){const [y,m]=this.month.split('-').map(Number);this.month=new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);this.scroll=0;}
  async restore(){if(await this.p.confirm(this.tr('替换当前进度？'),this.label('恢复会替换当前进度，建议先导出备份。','Restoring replaces current progress. Export first.'))){try{this.s.restoreBackup();this.screen='home';this.close();}catch{this.notice=this.tr('暂无可恢复的本机备份，可以导入之前导出的存档。');}}}
  async exportFile(){try{await this.p.exportFile(JSON.stringify(this.s.exportSave()));this.notice=this.p.backupMode==='clipboard'?this.label('备份文本已复制，请另行保存。','Backup text copied. Keep a separate copy.'):this.label('已导出存档','Progress exported');}catch{this.notice=this.label('未完成导出，请重试或检查微信版本。','Export not completed. Retry or check your WeChat version.');}}
  async importFile(){try{const text=await this.p.importFile();if(text.length>2*1024*1024)throw Error('Too large');const raw=JSON.parse(text);if(await this.p.confirm(this.tr('替换当前进度？'),this.label('导入将替换本机进度，请先导出备份。','Import replaces local progress. Export a backup first.'))){this.s.importSave(raw);this.screen='home';this.close();}}catch{this.notice=this.tr('存档格式不正确、版本不支持或文件过大。当前进度未改变。');}}
}

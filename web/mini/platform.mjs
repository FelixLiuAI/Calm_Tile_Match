// wx 适配器只使用小游戏 API；不读取 DOM、不请求账号、不依赖业务服务器。
export function createWechatPlatform(wx, {version='0.5.0'}={}) {
  const canvas=wx.createCanvas();
  const info=()=>{
    const value=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
    let menu; try { menu=wx.getMenuButtonBoundingClientRect?.(); } catch {}
    return {width:value.windowWidth,height:value.windowHeight,dpr:Math.min(value.pixelRatio||1,2),top:Math.max(value.safeArea?.top||0,(menu?.bottom||0)+8),bottom:Math.max(0,value.windowHeight-(value.safeArea?.bottom||value.windowHeight))};
  };
  const storage={getItem:key=>{const value=wx.getStorageSync(key);return value||null;},setItem:(key,value)=>wx.setStorageSync(key,value)};
  let update, ready=false, updateError=false;
  try { update=wx.getUpdateManager?.(); update?.onUpdateReady(()=>{ready=true;}); update?.onUpdateFailed(()=>{updateError=true;}); } catch {}
  const sounds={};
  return {
    canvas,storage,info,version,now:Date.now,
    createCanvas:()=>wx.createCanvas(),
    loadImage:path=>new Promise((resolve,reject)=>{const image=wx.createImage();image.onload=()=>resolve(image);image.onerror=reject;image.src=path;}),
    requestFrame:fn=>requestAnimationFrame(fn), cancelFrame:id=>cancelAnimationFrame(id),
    onTouch(handlers) { wx.onTouchStart(e=>handlers.start(e.touches[0])); wx.onTouchMove(e=>handlers.move(e.touches[0])); wx.onTouchEnd(e=>handlers.end(e.changedTouches[0])); wx.onTouchCancel(()=>handlers.cancel()); },
    onHide:fn=>wx.onHide(fn), onShow:fn=>wx.onShow(fn), onResize:fn=>wx.onWindowResize?.(fn),
    onError:fn=>{wx.onError?.(()=>fn());wx.onUnhandledRejection?.(()=>fn());},
    updateState:()=>ready?'ready':updateError?'failed':'current',
    applyUpdate:()=>{if(ready) update.applyUpdate();},
    sound(match,combo=1) { try {const key=match?'match':'pick';const audio=sounds[key]||(sounds[key]=wx.createInnerAudioContext());audio.src='audio/'+key+'.wav';audio.playbackRate=match?1+.06*Math.min(8,Math.max(0,combo-1)):1;audio.seek(0);audio.play();}catch{} },
    stopAudio(){Object.values(sounds).forEach(audio=>audio.stop());},
    vibrate:()=>wx.vibrateShort?.({type:'light'}),
    confirm:(title,content)=>new Promise(resolve=>wx.showModal({title,content,success:res=>resolve(!!res.confirm),fail:()=>resolve(false)})),
    rename:value=>new Promise(resolve=>wx.showModal({title:'昵称 / Nickname',editable:true,placeholderText:value,success:res=>resolve(res.confirm?res.content:null),fail:()=>resolve(null)})),
    // 备份由玩家主动点击触发，避免启动时读取剪贴板或触发额外文件权限。
    backupMode:'clipboard',
    exportFile:text=>new Promise((resolve,reject)=>wx.setClipboardData({data:text,success:resolve,fail:reject})),
    importFile:()=>new Promise((resolve,reject)=>wx.getClipboardData({success:r=>resolve(r.data),fail:reject})),
  };
}

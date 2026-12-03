import {validAvatar,validFrame} from './profile.mjs';
import {portraitCanvas} from './profile-art.mjs';
const cache=new Map();
export function avatarHTML(avatar='bamboo',frame='plain') {
  const a=validAvatar(avatar)?avatar:'bamboo',f=validFrame(frame)?frame:'plain',key=a+':'+f;
  if(!cache.has(key)) {
    const data=portraitCanvas(a,f,()=>document.createElement('canvas')).toDataURL();
    cache.set(key,data);if(cache.size>48)cache.delete(cache.keys().next().value);
  }
  return `<span class="avatar" aria-hidden="true"><img src="${cache.get(key)}" alt="" width="256" height="256" draggable="false"></span>`;
}

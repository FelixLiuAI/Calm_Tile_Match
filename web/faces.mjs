import { prepareOperaArt, operaArtRevision } from './opera-art.mjs';
import { faceCanvas } from "./face-canvas.mjs";
import { translate } from "./i18n.mjs";
const cache = new Map();
const green = "#167152",
  blue = "#254674",
  red = "#b53632";
export function faceImage(face, style = "simple",edge=0) {
  const key = face + style + edge + (style === "opera" ? operaArtRevision() : "");
  if (cache.has(key)) return cache.get(key);
  const data = faceCanvas(face, style, () => document.createElement("canvas"),edge).toDataURL();
  cache.set(key, data);
  if(cache.size>108)cache.delete(cache.keys().next().value);
  return data;
}
// 微信直接绘制离屏 Canvas，避免依赖 DOM 和 data URL 图片加载。
export function faceName(face, language = "zh") {
  const names = { dot: "筒", bam: "条", char: "字" };
  for (const prefix of Object.keys(names))
    if (face.startsWith(prefix))
      return (
        face.slice(prefix.length) +
        (language === "en" ? " " : "") +
        translate(language, names[prefix])
      );
  return translate(
    language,
    {
      red: "红中",
      green: "绿发",
      white: "白板",
      flower1: "向日葵",
      flower2: "蓝花",
    }[face] || face,
  );
}

export function loadOperaArt(){return prepareOperaArt(path=>new Promise((resolve,reject)=>{const image=new Image();const timer=setTimeout(()=>reject(Error('Opera art timeout')),6000);image.onload=()=>{clearTimeout(timer);resolve(image);};image.onerror=()=>{clearTimeout(timer);reject(Error('Opera art unavailable'));};image.src=new URL(path,import.meta.url).href;}));}

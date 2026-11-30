import {validManifest} from '../level-format.mjs';
import {copy, verifySolution} from '../core.mjs';

// 微信关卡随包离线读取；最多驻留三包，长时间闯关不会累积全部千关对象。
export function createLocalCatalog(manifest, readPack) {
  if(!validManifest(manifest))throw Error('Invalid local manifest');
  const cache=new Map();
  return {manifest, get(number) {
    if(!Number.isInteger(number))throw Error('Invalid level number');
    const entry=manifest.packs.find(p=>number>=p.first&&number<=p.last);
    if(!entry)throw Error('Unknown level');
    let levels=cache.get(entry.file);
    if(!levels) {
      const pack=readPack(entry.file);
      if(pack?.schemaVersion!==1||!Array.isArray(pack.levels)||pack.levels.length!==entry.last-entry.first+1||pack.levels.some((l,i)=>l.number!==entry.first+i||!verifySolution(l)))throw Error('Invalid local level pack');
      levels=pack.levels;
    }
    cache.delete(entry.file);cache.set(entry.file,levels);
    if(cache.size>3)cache.delete(cache.keys().next().value);
    return copy(levels[number-entry.first]);
  }};
}

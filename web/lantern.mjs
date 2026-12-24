import { collectEarned } from './collection.mjs';
import { recordFestivalLantern } from './festivals.mjs';
import {rotateLantern,lanternView} from './lantern-board.mjs';
export {emptyLantern,lanternUnlocked,lanternView,startLantern,restartLantern,undoLantern,hintLantern,normalizeLantern} from './lantern-board.mjs';
export function turnLantern(save,index,now=Date.now()){
  if(!rotateLantern(save,index))return false;
  if(lanternView(save).won){
    recordFestivalLantern(save,save.lantern.current,now);
    collectEarned(save);
  }
  return true;
}

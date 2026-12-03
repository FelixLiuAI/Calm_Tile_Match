// 日期决定额外目标；规则版本随牌局保存，旧局不会被追溯授予未记录的印章。
export const DAILY_GOALS = [
  {id:'no-shuffle', name:'静心布局', description:'不使用洗牌通关'},
  {id:'no-hint', name:'独具慧眼', description:'不使用提示通关'},
  {id:'combo', name:'行云四连', description:'达到 4 连击并通关'},
];
export function dailyGoal(date) {
  const index=((Math.floor(Date.parse(date)/86400000)%3)+3)%3;
  return {...DAILY_GOALS[index],version:1,used:[]};
}
export function validGoal(goal) {
  return goal===undefined || (goal && goal.version===1 && DAILY_GOALS.some(g=>g.id===goal.id) && Array.isArray(goal.used) && goal.used.length<=3 && new Set(goal.used).size===goal.used.length && goal.used.every(k=>['hint','undo','shuffle'].includes(k)));
}
export function markTool(game,kind) {
  if(game?.dailyGoal && !game.dailyGoal.used.includes(kind))game.dailyGoal.used.push(kind);
}
export function goalWon(game) {
  const goal=game.dailyGoal;
  if(!goal || game.debugCompleted || game.status!=='won')return false;
  return goal.id==='combo'?game.bestCombo>=4:!goal.used.includes(goal.id==='no-hint'?'hint':'shuffle');
}
export function goalDescription(game) {
  return DAILY_GOALS.find(g=>g.id===game?.dailyGoal?.id)?.description || '重玩此日期可挑战印章';
}
export function goalMissed(game) {
  return !!game?.dailyGoal && (game.dailyGoal.id==='no-hint'?game.dailyGoal.used.includes('hint'):game.dailyGoal.id==='no-shuffle'?game.dailyGoal.used.includes('shuffle'):false);
}

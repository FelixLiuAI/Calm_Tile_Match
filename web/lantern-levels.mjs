// 手工编排路线：从单一路径到多分支。数字为行优先格号，路径之间可共享节点。
const designs = [
  [4, [[0,1,5,6]], [6]],
  [4, [[0,4,5,9,10]], [10]],
  [4, [[0,1,2,6,10,9,13]], [13]],
  [4, [[0,4,8,9,5,6,7,11,15]], [15]],
  [4, [[0,1,5,6,10,14],[5,9,8,12]], [14,12]],
  [4, [[0,4,5,6,2,3,7],[6,10,9,13,14,15]], [7,15]],
  [4, [[0,1,2,6,5,9,13],[6,7,11,15,14]], [13,14]],
  [4, [[0,4,8,9,10,6,2,3],[10,14,15],[8,12,13]], [3,15,13]],
  [4, [[0,1,5,4,8,9,13,14,10,11,7,3],[5,6,2]], [3,2]],
  [4, [[0,4,5,9,8,12,13,14,10,6,7,3,2,1],[14,15,11]], [1,11]],
  [5, [[0,1,2,7,6,11,16,17,18,13,14,19,24]], [24]],
  [5, [[0,5,10,11,12,7,8,3,4,9],[12,17,22,23,24]], [9,24]],
  [5, [[0,1,6,11,10,15,20,21,22],[11,12,13,8,9,14,19,24]], [22,24]],
  [5, [[0,5,6,7,2,3,4,9,14],[7,12,17,16,15,20,21],[17,18,23,24]], [14,21,24]],
  [5, [[0,1,2,7,12,11,10,15,20,21,22],[12,13,8,9,14],[13,18,19,24,23]], [22,14,23]],
  [5, [[0,5,10,11,6,7,8,3,4,9,14,19,24],[11,16,15,20,21],[16,17,12,13,18,23,22]], [24,21,22]],
  [5, [[0,1,6,5,10,15,16,11,12,7,2,3,8,9,14,19],[16,21,20],[12,13,18,17,22,23,24]], [19,20,24]],
  [5, [[0,5,6,1,2,3,8,7,12,11,16,15,20,21],[12,13,14,9,4],[13,18,19,24,23,22,17]], [21,4,17]],
  [5, [[0,1,2,7,6,5,10,11,16,17,12,13,8,3,4,9],[17,18,19,14],[16,15,20,21,22,23,24]], [9,14,24]],
  [5, [[0,5,10,11,6,1,2,3,8,7,12,17,16,15,20,21,22],[8,9,4],[17,18,13,14,19,24,23]], [22,4,23]],
];
export function rotateMask(mask, turns = 1) {
  for(let n=0;n<((turns%4)+4)%4;n++)mask=((mask<<1)&15)|(mask>>3);
  return mask;
}
// 只沿两端接口一致的道路传播，越界道路和断口不会导通。
export function lanternReach(level, masks) {
  const seen=new Set([0]),queue=[0],n=level.size;
  for(let p=0;p<queue.length;p++){
    const i=queue[p],x=i%n,y=Math.floor(i/n);
    for(const [bit,back,j,valid]of [[1,4,i-n,y>0],[2,8,i+1,x<n-1],[4,1,i+n,y<n-1],[8,2,i-1,x>0]])
      if(valid&&(masks[i]&bit)&&(masks[j]&back)&&!seen.has(j)){seen.add(j);queue.push(j);}
  }
  return seen;
}
export const LANTERN_LEVELS=designs.map(([size,paths,goals],index)=>{
  const solution=Array(size*size).fill(0);
  for(const path of paths)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b%size-a%size,dy=Math.floor(b/size)-Math.floor(a/size);
    if(Math.abs(dx)+Math.abs(dy)!==1)throw Error('Invalid lantern path');
    const bit=dx===1?2:dx===-1?8:dy===1?4:1;solution[a]|=bit;solution[b]|=rotateMask(bit,2);
  }
  const level={id:index+1,size,solution,goals,turns:solution.map((mask,i)=>i===0||!mask?0:(i*7+index*3)%3+1)};
  const lit=lanternReach(level,solution);
  if(!goals.every(i=>lit.has(i))||goals.some(i=>i===0))throw Error('Unsolvable lantern level');
  // 初始状态必须未完成，避免自动打开下一关或无操作拿奖励。
  if(goals.every(i=>lanternReach(level,solution.map((m,i)=>rotateMask(m,level.turns[i]))).has(i))){
    const goal=goals[0];level.turns[goal]=(level.turns[goal]+1)%4;
  }
  return level;
});

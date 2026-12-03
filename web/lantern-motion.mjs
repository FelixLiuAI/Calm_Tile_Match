// 动效只读取已结算的棋盘；暂停、跳帧或关闭动画不会影响通关与存档。
const clamp=n=>Math.max(0,Math.min(1,n));
export function createLanternMotion(before,after,now,{index=-1,direction=1,reduced=false}={}){
  if(reduced||before.level.id!==after.level.id)return null;
  const n=after.level.size,dist=Array(n*n).fill(-1),queue=[0];dist[0]=0;
  for(let p=0;p<queue.length;p++){
    const i=queue[p],x=i%n,y=Math.floor(i/n);
    for(const [bit,back,j,ok]of [[1,4,i-n,y>0],[2,8,i+1,x<n-1],[4,1,i+n,y<n-1],[8,2,i-1,x>0]])
      if(ok&&(after.masks[i]&bit)&&(after.masks[j]&back)&&dist[j]<0){dist[j]=dist[i]+1;queue.push(j);}
  }
  const delay=dist.map(d=>220+Math.min(480,Math.max(0,d)*35));
  return{level:after.level.id,index,direction,start:now,before:[...before.lit],delay,win:!before.won&&after.won,duration:after.won?1350:950};
}
export function sampleLanternMotion(view,fx,now,reduced=false){
  const age=fx?Math.max(0,now-fx.start):Infinity,active=!!fx&&!reduced&&fx.level===view.level.id&&age<fx.duration;
  const progress=clamp(age/220),ease=1-(1-progress)**3;
  return{active,angle:active?(1-ease)*(-Math.PI/2)*fx.direction:0,index:active?fx.index:-1,
    light:view.masks.map((_,i)=>{
      if(!active)return view.lit.has(i)?1:0;
      const was=fx.before.includes(i),lit=view.lit.has(i);
      return was?(lit?1:1-clamp(age/180)):lit?clamp((age-fx.delay[i])/200):0;
    }),
    sparks:active?view.level.goals.filter(i=>view.lit.has(i)&&!fx.before.includes(i)).map(i=>({index:i,p:clamp((age-fx.delay[i])/550)})):[],
    victory:active&&fx.win?clamp((age-650)/700):0,
  };
}

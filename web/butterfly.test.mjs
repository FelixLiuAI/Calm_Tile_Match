import {test} from 'node:test';
import assert from 'node:assert/strict';
import {random,isFree} from './core.mjs';
import {FLIGHTS,butterflyBoard,newFlight,remaining,choices,flightTool,selectFlight,saveFlight,readFlight,flightBook} from './butterfly.mjs';

function match(g,[a,b]){
  assert.equal(selectFlight(g,a).kind,'select');
  const result=selectFlight(g,b);
  assert.equal(result.kind,'match');return result;
}
function clear(g){
  while(remaining(g))match(g,choices(g.tiles).pairs[0]);
}
test('蝶舞十阵各有合法拆解顺序，重发改变牌面且不改变关卡结构',()=>{
  assert.equal(FLIGHTS.length,10);
  const shapes=new Set();
  for(let n=1;n<=10;n++){
    const {tiles,path}=butterflyBoard(n);
    shapes.add(JSON.stringify(tiles.map(t=>[t.x,t.y,t.z])));
    assert.deepEqual(tiles,newFlight(n).tiles);
    assert.notDeepEqual(tiles,newFlight(n,1).tiles);
    assert.equal(tiles.length,FLIGHTS[n-1].slice(2).flat().reduce((a,b)=>a+b));
    assert.ok(choices(tiles).pairs.length>=2);
    assert.equal(tiles.length,2*path.length);
    for(const [a,b] of path){
      assert.ok(isFree(tiles,tiles[a])&&isFree(tiles,tiles[b]));
      assert.ok(tiles[a].face===tiles[b].face||[a,b].every(id=>tiles[id].face.startsWith('flower')));
      tiles[a].place=tiles[b].place='matched';
    }
    assert.equal(remaining({tiles}),0);
  }
  assert.equal(shapes.size,10);
});
test('点暗牌标阻挡，同牌取消，选错换选且断连，金边两花互配',()=>{
  const g=newFlight(3);
  const {free}=choices(g.tiles),dark=g.tiles.find(t=>!free.includes(t));
  const [a,b]=free.filter(t=>t.face.startsWith('flower'));
  assert.notEqual(a.face,b.face);
  assert.ok(selectFlight(g,dark.id).ids.length);
  selectFlight(g,a.id);assert.equal(selectFlight(g,a.id).kind,'cancel');
  match(g,[a.id,b.id]);assert.equal(g.combo,1);
  const [x,...others]=choices(g.tiles).free,y=others.find(t=>t.face!==x.face);
  selectFlight(g,x.id);assert.equal(selectFlight(g,y.id).kind,'switch');
  assert.equal(g.selected,y.id);assert.equal(g.combo,0);assert.equal(g.charge,1);
});
test('随机走法 200 局都能继续，自动重排和蝶消可随同一手撤销',()=>{
  const rng=random(19);let rescues=0,bonuses=0,both=0;
  for(let run=0;run<200;run++){
    const g=newFlight(run%10+1,Math.floor(run/10));
    while(remaining(g)){
      const {pairs}=choices(g.tiles);assert.ok(pairs.length);
      const pair=pairs[Math.floor(rng()*pairs.length)];
      const before=remaining(g),points=g.points,charge=g.charge,old=g.tiles.map(t=>({...t}));
      const result=match(g,pair),extra=charge===2&&before>1;
      assert.equal(remaining(g),before-(extra?2:1));
      assert.equal(g.points,points+result.points+(extra?200:0));
      if(extra)bonuses++;
      if(result.rescued)rescues++;
      if(extra&&result.rescued)both++;
      if(!result.won&&(result.rescued||extra)){
        flightTool(g,'undo');assert.deepEqual(g.tiles,old);
        assert.equal(g.points,points);assert.equal(g.charge,charge);
        assert.deepEqual(match(g,pair),result);
      }
    }
  }
  assert.ok(rescues&&bonuses&&both);
});
test('提示不扣分，洗牌保图案，残局和撤销随独立存档恢复，损坏局不覆盖蝶册',()=>{
  const g=newFlight(2),book=flightBook();
  book.best[0]=1000;
  const restore=()=>readFlight({getItem:()=>JSON.stringify(book)});
  const pair=flightTool(g,'hint');assert.equal(g.points,0);
  match(g,pair);
  const faces=()=>g.tiles.filter(t=>t.place==='board').map(t=>t.face).sort();
  const before=faces();flightTool(g,'shuffle');assert.deepEqual(faces(),before);
  saveFlight(book,g);const copy=restore().game;assert.deepEqual(copy,g);
  flightTool(copy,'undo');flightTool(copy,'undo');assert.equal(copy.points,0);
  g.history[0].tiles[0].face='unknown';const bad=restore();assert.equal(bad.damaged,true);
  assert.equal(bad.game,null);assert.equal(bad.best[0],1000);
});
test('全程连击且无手动辅助得金蝶，辅助通关仍收彩蝶，重玩不降级',()=>{
  const book=flightBook();
  const g=newFlight(1);flightTool(g,'hint');clear(g);saveFlight(book,g);
  assert.ok(book.best[0]>0&&!book.gold[0]);assert.equal(book.game,null);
  const clean=newFlight(1);clear(clean);saveFlight(book,clean);assert.equal(book.gold[0],true);
  saveFlight(book,g);assert.equal(book.gold[0],true);
  assert.equal(book.best.filter(Boolean).length,1);
});
test('第 4 关有不同开路收益，玩家直接拆出至少两张亮牌才加分，可撤销',()=>{
  const g=newFlight(4);
  const openings=choices(g.tiles).pairs.map(pair=>{
    const trial=structuredClone(g),r=match(trial,pair);
    assert.equal(trial.points,r.opened.length>=2?140:100);
    assert.equal(trial.openings,r.opened.length>=2?1:0);
    flightTool(trial,'undo');
    assert.equal(trial.openings,0);assert.equal(trial.points,0);
    return r.opened.length;
  });
  assert.ok(Math.min(...openings)<2&&Math.max(...openings)>=2);
  for(const n of [5,10])assert.equal(choices(newFlight(n).tiles).pairs.length,2);
});

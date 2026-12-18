import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,normalizeSave} from './progress.mjs';
import {GameSession} from './mini/session.mjs';
import {trackStart,trackOutcome} from './retention.mjs';
import {weeklyDeck,chooseEdge,edgeFor,printView,printReceipts} from './prints.mjs';
import {FACES} from './level-format.mjs';
import {DECKS,COLLECTIBLES} from './collection.mjs';
import {voyagePanel} from './voyage.mjs';

const read=name=>JSON.parse(readFileSync(new URL('./levels/'+name,import.meta.url)));
const manifest=read('manifest.json'),levels=read(manifest.packs[0].file).levels;
const now=Date.parse('2026-12-18T12:00:00+08:00'),day=86400000;
const tr=x=>x;
function setup(){
 const db=new Map();
 return ()=>new GameSession({storage:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)},
  catalog:{manifest,get:n=>structuredClone(levels[n-1])},now:()=>now});
}
function win(s,n){
 assert.ok(s.start(n,{confirmed:true}).ok);
 for(const id of levels[n-1].solution)assert.ok(s.select(id).ok);
 assert.equal(s.game.status,'won');
}
function finish(save,n,at=now,extra={}){
 const g={level:n,elapsed:1,status:'playing',tiles:[{place:'matched',face:'dot1'},{place:'matched',face:'dot1'}],...extra};
 trackStart(save,g);g.status='won';trackOutcome(save,g,at);
 return g;
}
test('a real board adds one matching print and one weekly print, never repeats settlement or spends scenery',()=>{
 const reload=setup(),s=reload();win(s,1);
 const gained=printReceipts(s.save,s.game,tr);
 assert.equal(gained.length,2);
 assert.equal(gained[0].id,'classic');
 assert.ok(levels[0].tiles.some(t=>t.face===gained[0].face));
 assert.equal(gained[1].id,'opera');
 const v=structuredClone(s.save.voyage);
 s.settle();assert.deepEqual(s.save.voyage,v);
 const next=reload();assert.deepEqual(next.save.voyage,v);
 win(next,1);assert.equal(printView(next.save,'classic').count,2);
 assert.equal(printView(next.save,'opera').count,1);
 assert.equal(next.save.collection.claimed.length,1);
});
test('all eight sets have an attainable route to every missing print and three optional trims',()=>{
 for(const deck of DECKS){
  const s=setup()();
  s.save.settings.deck=deck.id;s.save.collection.claimed=COLLECTIBLES.slice(0,deck.need).map(c=>c.id);
  s.save.unlocked=11;for(let i=1;i<=10;i++)s.save.completed[i]={score:1,elapsed:10};
  s.save.voyage.week='2026-12-14';s.save.voyage.wins=Array.from({length:10},(_,i)=>'m'+(i+1));
  for(let i=0;i<18;i++){
   const v=printView(s.save,deck.id);
   assert.equal(v.count,i);
   assert.ok(v.next<=10&&v.next!==8);
   assert.ok(levels[v.next-1].tiles.some(t=>v.missing.includes(t.face)));
   assert.equal(chooseEdge(s.save,deck.id,v.tier+1),false);
   win(s,v.next);
   assert.equal(printView(s.save,deck.id).count,i+1);
   if((i+1)%6===0)assert.ok(chooseEdge(s.save,deck.id,(i+1)/6));
  }
  assert.equal(edgeFor(normalizeSave(s.save).data,deck.id),3);
  assert.equal(printView(s.save,deck.id).next,null);
  assert.ok(chooseEdge(s.save,deck.id,0));
 }
});
test('weekly print ledger deduplicates per mode and caps at ten, respects Beijing Monday and rollback',()=>{
 const s=defaults();
 finish(s,1);finish(s,1);finish(s,1,now,{mode:'quest',questId:1});finish(s,1,now,{mode:'daily',dailyDate:'2026-12-18'});
 assert.equal(printView(s,'opera').count,3);
 for(let i=2;i<15;i++)finish(s,i,now,{customDeck:true});
 assert.equal(printView(s,'opera').count,10);assert.equal(s.voyage.stamps.length,3);
 assert.ok(!chooseEdge(s,'opera',1));
 const monday=Date.parse('2026-12-21T00:00:00+08:00');
 assert.equal(weeklyDeck(monday-1).id,'opera');
 assert.equal(new Set(Array.from({length:7},(_,i)=>weeklyDeck(monday+7*i*day).id)).size,7);
 finish(s,1,monday);finish(s,45,now);
 assert.equal(printView(s,'lanterns').count,1);
 assert.equal(printView(s,'opera').count,10);
 assert.deepEqual(s.voyage.wins,['m1']);
 assert.equal(voyagePanel(s,monday,'climb',tr).rows.find(r=>r.samples).samples,'lanterns');
});
test('temporary opera board credits its actual style without granting the deck, no duplicates at set completion',()=>{
 const s=defaults();s.voyage.prints={opera:FACES.slice(1)};
 const g=finish(s,8);
 assert.equal(printReceipts(s,g,tr).length,1);assert.equal(printView(s,'opera').count,18);
 assert.equal(s.settings.deck,'classic');assert.equal(s.collection.claimed.length,0);
 assert.equal(chooseEdge(s,'opera',1),false);
 assert.equal(printReceipts(s,finish(s,18),tr).length,0);
});
test('legacy saves, forfeits, previews and tutorial never invent prints, invalid edge or duplicate data rejected',()=>{
 const s=normalizeSave(defaults()).data;
 finish(s,1,now,{lesson:true});finish(s,2,now,{debugCompleted:true});
 const g={level:1,elapsed:1,status:'playing',tiles:[]};trackStart(s,g);g.status='lost';trackOutcome(s,g,now);
 assert.equal(s.voyage.prints,undefined);
 for(const fields of [{prints:{classic:['dot1','dot1']}},{prints:{classic:['other']}},{prints:{unknown:[]}},{edges:{classic:1}},{edges:{opera:1},prints:{opera:FACES}}]){
  assert.throws(()=>normalizeSave({...s,voyage:{...s.voyage,...fields}}));
 }
});

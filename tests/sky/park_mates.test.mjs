// A friend in a ride of the park: a real cushion in a real vehicle, on every phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import {gates,byId,stations} from '../../web/sky/places/park.js';
import {seat,rolling} from '../../web/sky/places/park_rides.js';
import {seatFrame} from '../../web/sky/echo/park/seats.js';
import {mates,cushions,progress} from '../../web/sky/echo/park/mates.js';

const rides=gates.filter(rolling);
const car=()=>({position:new T.Vector3(),quaternion:new T.Quaternion()});
const others=g=>g.kind==='spin'?4:g.kind==='lift'?1:0;
const fleet=()=>rides.map(g=>({g,group:car(),other:Array.from({length:others(g)},car)}));
const X=(walk=[])=>({store:{state:{team:{walk}}}});
// He sits where his own phone puts him: five seconds and a bit on the way.
const there=(g,e=5.4)=>{const o=seat(g,e);return {x:o.x,y:o.y+.7,z:o.z};};
const friend=(id,what,o=there(byId[what]))=>({P:{id,track:{when:6000},doing:{what,anim:'sit',since:1000}},o:{x:0,y:0,z:0,anim:'sit',...o},spot:null});

test('every ride has a cushion for a friend beside you, with animals along as well, and never yours',()=>{
  for(const c of fleet())for(const walk of [false,true]){
    const l=cushions(c,true,walk);
    assert.ok(l.length>=1,c.g.id);
    assert.ok(!l.some(([q,s,row])=>q===c.group&&s===-1&&row===cushions(c,false,false)[0][2]),'the left front one is yours: '+c.g.id);
    if(walk)assert.ok(!l.some(([q,s,row])=>q===c.group&&s===1&&row===cushions(c,false,false)[0][2]),'your animals sit there: '+c.g.id);
  }
});
test('the vehicle of his ride keeps his time and he sits in it; two friends have two places; who leaves gives it back',()=>{
  const cars=fleet(),M=mates(X(),cars),V={};
  for(const c of cars){
    const a=friend('a',c.g.id),b=friend('b',c.g.id);let t=40;
    M.mate(a,V,.05,t,null);M.mate(b,V,.05,t,null);
    assert.ok(c.lead,'he takes the vehicle along: '+c.g.id);
    assert.ok(Math.abs(t+c.lead.at-5.4)<.3,'five seconds on the way');
    const o=seat(c.g,t+c.lead.at);c.group.position.set(o.x,o.y,o.z);seatFrame(o,c.group.quaternion);
    M.mate(a,V,.05,t,null);M.mate(b,V,.05,t,null);
    assert.ok(Math.hypot(a.spot.x-o.x,a.spot.y-o.y,a.spot.z-o.z)<1.6,'on the cushion: '+c.g.id);
    assert.ok(Math.hypot(a.spot.x-b.spot.x,a.spot.y-b.spot.y,a.spot.z-b.spot.z)>.7,'not on one lap: '+c.g.id);
    a.o.anim=b.o.anim='';M.mate(a,V,.05,t,null);M.mate(b,V,.05,t,null);
    assert.equal(a.spot,null);assert.equal(c.lead,null);assert.equal(c.mates.length,0);
  }
});
test('you get on as well: he moves off your cushion; the round train knows at which station he got on; a friend who is gone keeps nothing',()=>{
  const cars=fleet(),M=mates(X([1]),cars),V={},c=cars.find(q=>q.g.id==='cinder'),a=friend('a','cinder');
  M.mate(a,V,.05,40,null);assert.equal(M.on.get('a').side,-1);
  M.mate(a,V,.05,40,{g:byId.cinder});const r=M.on.get('a');
  assert.equal(c.lead,null,'your ride keeps your own time');assert.notEqual(r.row,cushions(c,false,false)[0][2],'behind you: your animal sits beside you');
  for(let i=0;i<20;i++)M.update(.05);assert.equal(M.on.size,0);assert.equal(a.spot,null);
  const at=seat(stations[3],5.4),b=friend('b','rail',{x:at.x,y:at.y+.7,z:at.z});M.mate(b,V,.05,40,null);
  assert.equal(cars.find(q=>q.g.id==='rail').lead.g.index,3);
});
test('a slow phone runs its rides slower: his car is where he is, not where the clock says',()=>{
  for(const g of rides)for(const slow of [.5,.8,1]){
    const cars=fleet(),M=mates(X(),cars),V={},a=friend('a',g.id,there(g,1)),c=cars.find(q=>q.g.id===g.id);
    let own=1,t=70,far=0;
    for(let i=0;i<20*(g.seconds-3)/slow;i++){
      t+=.05;own+=.05*slow;Object.assign(a.o,there(g,own));a.P.track.when+=50;
      M.mate(a,V,.05,t,null);
      if(i>10){const e=t+c.lead.at,p=seat(c.lead.g,e);far=Math.max(far,Math.hypot(p.x-a.o.x,p.y+.7-a.o.y,p.z-a.o.z));}
    }
    assert.ok(far<4,g.id+' at '+slow+': '+far.toFixed(2)+' m apart');
  }
});

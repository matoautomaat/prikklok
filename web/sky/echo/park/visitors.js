// The same planted feet, moving eyes, fabric and instancing as the fair.
// Walkers use two lanes with curved ends instead of turning on the spot.
import {byId,districts,TAU} from '../../places/park.js';
import {PI,sin,cos,hypot,sides} from './kit.js';
import {reach,strolls} from '../games/calm.js';
const variants=[4,9,16,3,21,0,13,20,7,5,8,17,12,1,15];
const clamp=v=>Math.max(0,Math.min(1,v));
const moves=['talk','idle','laugh','idle','point','idle'];
const gesture={once:true};

export function visitors(X,F,K){
  const paths=[],cast=[],{me}=X;
  const detail=X.w.tier==='low'?4:X.w.tier==='high'?11:6.5;
  F.group.userData.first=true;
  function actor(kind,variant,size=1,clear=9){
    const a=F.make(kind,{variant,size}).show(false);
    // Keep eyes, hands and embroidery on camera throughout the performance.
    a.reach=Math.max(a.reach,clear/detail);
    return a;
  }
  let n=0;
  function guest(path,at,keeper=false){
    const i=n++,variant=variants[i%variants.length];
    const a=actor(keeper?'keeper':'visitor',keeper?i%3:variant,.975+(i*7%11)*.006);
    paths.push({a,path,at,delay:i*1.73%7,turn:i,turn0:i,offset:0,greeted:false});
    return a;
  }
  // Opposite promenades, with a free centre lane for the player.
  const entrance=199;
  for(const s of sides){
    const p={x:s*1.74,z:entrance-16,r:.72,len:entrance-16-(byId.parade.z+4),speed:s<0?1.26:1.48};
    for(const f of (s<0?[.02,.16,.28,.46,.58,.77,.94]:[.08,.24,.42,.54,.56,.74,.88]))guest(p,(p.len+PI*p.r)*2*f);
  }
  // People pause to talk beyond the walking lanes. Keep the station gates free.
  function pair(x,z,yaw,host){
    for(const s of sides){
      const angle=yaw+(s<0?0:PI),px=x+s*.71*sin(yaw),pz=z+s*.71*cos(yaw);
      guest({x:px,z:pz,yaw:angle},0,host&&s>0).set(px,.035,pz,angle);
    }
  }
  pair(-2.87,entrance+5.33,.79,true);
  pair(3.21,entrance-.31,-.92,false);
  for(const [i,[,,x,z]] of districts.entries()){
    if(i===0)continue;
    pair(x+2.7,z+3.1,1.96,i%2===0);
    const p={x,z,r:7.25,speed:1.05+i*.07};
    for(let j=0;j<3;j++)guest(p,(i*.13+j*.33)*TAU*p.r);
  }
  const feet=K?.feet(paths.length);
  let far=55,lively=false;
  function position(o,t,blend){
    const {path:p,a}=o;
    let {x,z,yaw}=p;
    if(p.speed){
      const l=p.len||0,r=p.r,half=l+PI*r;
      const u=(o.at+t*p.speed)%(2*half),s=u<half?1:-1,q=u%half;
      if(q<l){x+=s*r;z-=s>0?q:l-q;yaw=s>0?PI:0;}
      else{
        const th=(q-l)/r;
        x+=s*r*cos(th);z-=s*r*sin(th)+(s>0?l:0);yaw=(s>0?PI:0)+th;
      }
    }
    const distance=hypot(x-me.x,z-me.z);
    if(distance>far||p.speed&&!strolls(o.turn0,lively)){a.show(false);o.greeted=false;return;}
    // Give way on the side the guest was already approaching from. Ease
    // back to the route only once past, avoiding a left/right oscillation.
    const dx=x-me.x,dz=z-me.z,side=dx*cos(yaw)-dz*sin(yaw);
    if(distance>3||!o.offset)o.sign=side<0?-1:1;
    const give=me.y<1.9?clamp((3-distance)*.66)*clamp(1.1-side*o.sign):0;
    o.offset+=(give*o.sign-o.offset)*blend;
    x+=cos(yaw)*o.offset;z-=sin(yaw)*o.offset;
    if(p.len)x=Math.max(-2.78,Math.min(2.78,x));
    const d=hypot(x-me.x,z-me.z);
    const alpha=Math.min(clamp((far-distance)/8),me.y<1.9?clamp((d-.59)/.34):1);
    a.show(alpha>0).fade(alpha).set(x,.075,z,yaw);
    if(alpha>0)feet?.add(x,z,alpha);
    if(d>6)o.greeted=false;
    const facing=dx*sin(yaw)+dz*cos(yaw)<0;
    if(d<4&&facing&&me.y<2){
      if(!o.greeted&&o.turn%3===0)a.play('wave',gesture);
      o.greeted=true;
      if(!a.eye)a.look(me.x,me.y+1.4,me.z);
      else{a.eye[0]=me.x;a.eye[1]=me.y+1.4;a.eye[2]=me.z;}
    }else if(a.eye)a.look(null);
    if(!p.speed&&t>o.delay&&!a.end){
      o.delay=t+2.6+o.turn%4*.53;
      a.play(moves[o.turn++%moves.length],gesture);
    }
  }
  // A local orchestra under the red gate, and a lantern dance at the cove.
  const paper=byId.paper,cove=byId.cove,g=byId.guardian;
  for(let i=-2;i<=2;i++){
    const a=actor(i===0?'keeper':'visitor',[16,5,0,13,4][i+2],1.05,12);
    a.set(paper.x+i*1.62,.8,paper.z-6.1-.14*Math.abs(i),-i*.09);cast.push(a);
  }
  const solo=actor('princess',0,1.12,12).set(cove.x,.8,cove.z-5.8,0);
  const guard=actor('dragon',1,1.04,13).set(g.x,1.88,g.z-6.45,0).play('sleep');
  const tunes=['wave','talk','clap','call','clap','cheer','clap','talk','clap','cheer','bow'];
  const dance=['wave','touched','throw','call','clap','cheer','bow'];
  function update(dt,t,r,score){
    const id=r?.g.id,blend=1-Math.exp(-dt*9);
    lively=id==='chime';far=lively?55:reach(); // calm: games/calm.js
    feet?.begin();
    for(const o of paths){
      if(id==='parade'&&o.path.len)o.a.show(false);
      else position(o,t,blend);
    }
    feet?.end();
    const music=id==='paper',song=id==='cove',active=music||hypot(me.x-paper.x,me.z-paper.z)<48;
    for(let j=0;j<cast.length;j++){
      const a=cast[j];a.show(active);if(!active)continue;
      const bar=music?Math.floor(Math.max(0,r.elapsed-.09*Math.abs(j-2))/2):0;
      const move=music?j!==2&&bar<10?'talk':tunes[Math.min(bar,10)]:'idle';
      if(a.move!==move)a.play(move,{speed:.9+j*.047});
    }
    const lit=song||hypot(me.x-cove.x,me.z-cove.z)<48;
    solo.show(lit);
    if(lit){
      const u=song?r.elapsed:0;
      const move=song?dance[Math.min(6,Math.floor(u/3.5))]:'idle';
      if(solo.move!==move)solo.play(move);
    }
    guard.show(id==='guardian'||hypot(me.x-g.x,me.z-g.z)<48);
    guard.play(id==='guardian'&&score.solved?'wake':'sleep');
    F.update(dt);
  }
  update.band=cast;
  update.paths=paths; // echo/small/who.js
  return update;
}

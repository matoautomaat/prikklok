// The same live-land contract as the fair. Only the displayed pose boards;
// the simulation runner and any mid-ride save remain on a safe path.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import {byId,visits,nearest,dist,finale,walk,ramps} from '../places/park.js';
import {seat,rolling,linear,landing,clamp,ease} from '../places/park_rides.js';
import {kit} from './park/kit.js';
import {town} from './park/town.js';
import {machines} from './park/machines.js';
import {festival} from './park/festival.js';
import {guide} from './park/guide.js';
import {riderPoint} from './park/seats.js';
import {companions} from './park/companions.js';
import {mates} from './park/mates.js';
import {sitPlayer,bankPlayer,portrait,swing} from './park/occupant.js';
const {sin,cos,hypot,atan2,PI}=Math,wrap=a=>atan2(sin(a),cos(a));
const mix=(a,b,k)=>a+(b-a)*k;
export function createPark(X){
  const {C,me,w,cam,you,ui,save}=X, c=w.camera, K=kit(X);
  // The compact park has a different shoreline and building footprints.
  // Resume an earlier park visit safely at the quay once. Keep all stamps.
  if(!save.told('park.layout2')){
    if(save.at?.place==='park'){
      X.hop({...C.start,quick:true});
      save.stand('park',C.start,save.at.t);
    }
    save.tell('park.layout2');
  }
  const orbit=town(X,K),rides=machines(X,K),party=festival(X,K,rides.cars),pets=companions(X,K),friends=mates(X,rides.cars);
  let current=null,near=null,t=X.W.t,held=false,closed=false,view=0,cool=0,course=null;
  const actions={arrive(){course=near=null;cool=0;},enter,turn,leave,hit,jump,steer,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,pinned:save.told('park.pin')};
  const book=guide(X,actions),{t:word,name}=book;
  const msg=(s,icon='sit')=>ui.say(s,{icon,ms:2400});
  const get=key=>byId[key]||(key==='chime'?finale:null);
  const placeOf=g=>({x:g.x,y:0,z:g.z+1.55,yaw:PI});
  const V=T.Vector3, basis=new T.Matrix4(),old=new V(),qOld=new T.Quaternion(),dir=new V(),up=new V(),eye=new V(),target=new V(),qEye=new T.Quaternion(),forward=new V();
  // Keep the start of a camera change attached to the vehicle. A fixed world
  // position would fall behind a fast train, then cut when it reached 18 m.
  const axis=new V(0,1,0),yawStep=new T.Quaternion(),anchor=new V(),offset=new V(),lookAhead=seat(byId.glow,0),lookBack=seat(byId.glow,0);
  let switching=false,smooth=1,fov=55,yaw=0,pitch=0,zero=0,drag=0,stick=0;
  const transition=(moving=false)=>{
    switching=moving;
    if(moving)offset.copy(c.position).sub(anchor.set(me.x,me.y,me.z));
    old.copy(c.position);qOld.copy(c.quaternion);smooth=0;fov=c.fov;
  };
  function turn(){
    if(!current||!rolling(current.g))return;
    if(actions.calm)return;
    view=(view+1)%3;transition(true);yaw=pitch=0;X.audio?.play('tap');
  }
  function win(id){
    if(book.on()&&!save.told('park.'+id)){
      save.tell('park.'+id);save.tell('park.pin');actions.pinned=true;msg(word('Stamp in your park pass','护照已盖章'),'star');
    }
    X.audio?.play('find');X.pack()?.greet?.();
  }
  function leave(done=false,skip=false){
    if(!current)return;
    const r=current,{g}=r,to=landing(g,done);
    current=null;held=false;stick=0;near=null;cool=.45;book.barFor(null);
    X.root.classList.remove('is-ride');you.root.visible=true;X.X.anim=null;
    if(r.seat){
      pets.release(to);X.pack()?.calm(false);
      X.hop({...to,quick:true});
    }
    if(r.aside)X.pack()?.calm(false);
    transition();cam.pitch=r.before.pitch;cam.yaw=r.before.yaw;
    c.up.set(0,1,0);c.fov=r.before.fov;c.updateProjectionMatrix();
    X.sound?.loop?.('dp.ride',null);
    if(done&&!skip)win(g.id);
  }
  const watched=g=>/^\d/.test(g.kind)||['pan','aim','lens'].includes(g.kind); // you stand still and look at what you must press
  function enter(value,silent=false){
    if(current||closed)return;
    const g=typeof value==='string'?get(value):value;
    if(!g)return;
    if(g.kind==='walk'){
      course={g,i:1};
      msg(word('Follow the light stones in order','按顺序跟随发光的宝石'),'star');return;
    }
    course=null;near=null;
    const r=current={g,start:t,elapsed:0,from:{...me},before:{yaw:cam.yaw,pitch:cam.pitch,fov:c.fov},control:0,want:0,score:{n:0,highlight:0,value:0,solved:false},jump:-10};
    if(rolling(g)||g.kind==='dash'){
      r.seat=seat(g,0);X.pack()?.calm(true);pets.board(r);X.root.classList.add('is-ride');
      if(['cinder','forge','wing'].includes(g.id))X.sound?.loop?.('dp.ride','rush',{vol:.33});
    }
    else if(watched(g)){X.pack()?.calm(true);X.pack()?.aside?.();r.aside=true;} // your animal would stand between the lens and the stones
    if(g===finale)party.wake(t,silent);
    if(!silent)X.sound?.play?.(g.id==='rail'?'whistle':'dock');
    yaw=pitch=drag=0;zero=cam.yaw;cam.pitch=.25;transition();
    book.barFor(g);
  }
  function jump(){
    if(current?.g.kind!=='dash')return;
    const age=current.elapsed-current.jump;
    if(age>=.72)current.jump=current.elapsed;
    else if(age>=.54)current.queued=true;
  }
  function steer(direction){
    if(!current)return;
    current.want=direction===current.want?0:direction;
  }
  function hit(n){
    const r=current;if(!r||r.score.solved)return;
    const {g,score:s}=r;
    // A held or double-tapped button only counts once for this wave or meteor.
    if(g.kind==='pan'||g.kind==='aim'){
      if(!s.highlight||s.highlight!==n||s.caught===s.beat)return;
      s.caught=s.beat;s.n++;s.highlight=0;
    }else if(g.kind==='lens'){s.value=(s.value+n)%12;if(s.value===7)s.n=3;}
    else if(/^\d/.test(g.kind)){s.n=n===Number(g.kind[s.n])?s.n+1:0;}
    else return;
    party.note(n);
    s.pressed=g.kind==='pan'?s.n:n;s.pressTime=t;
    const end=/^\d/.test(g.kind)?g.kind.length:g.kind==='aim'?6:3;
    if(s.n>=end){s.solved=true;r.end=t+1.75;X.fx?.burst('sparkle',g.x,1.4,g.z-2,{n:22});}
  }
  function challenge(r){
    const {g,score:s,elapsed:a}=r;
    if(s.solved)return word('You did it!','成功！');
    if(g.kind==='pan'){
      s.value=sin(a*2.35);
      s.beat=Math.round(a*2.35/PI);
      s.highlight=Math.abs(s.value)<.45&&s.caught!==s.beat?1:0;
      return (s.highlight?word('Now!','现在！'):word('Wait…','等待…'))+' '+s.n+'/3';
    }
    if(g.kind==='lens')return word('Turn to 7','转到 7')+' · '+s.value+'/12';
    if(g.kind==='aim'){
      s.beat=Math.floor(a/1.35);
      s.highlight=s.caught===s.beat?0:1+(s.beat*3)%5;
      return (s.highlight?word('Hit the meteor','击中流星')+' '+s.highlight:'✓')+' · '+s.n+'/6';
    }
    if(/^\d/.test(g.kind)){
      const n=Math.floor(a/.76)%(g.kind.length+2),q=Number(g.kind[n])||0;
      if(q!==s.highlight&&q&&!s.n)party.note(q,.08);
      s.highlight=s.n?Number(g.kind[s.n]):q;
      return word('Play it back','跟着弹')+'  '+g.kind.split('').map((v,i)=>i<s.n?'✓':v).join('  ');
    }
    if(g.kind==='dash')return word('Catch the parcels','收集包裹')+' '+s.n+'/7';
    return Math.max(0,Math.ceil(g.seconds-a))+' s';
  }
  function updateRide(dt,r){
    const {g}=r;
    r.elapsed=Math.max(0,t-r.start);
    const a=r.elapsed;
    if(r.end&&t>=r.end)return leave(true);
    if(g.seconds&&a>=g.seconds)return leave(true);
    if(r.seat){
      // Analytic critical damping keeps velocity continuous across direction reversals.
      const wish=Math.abs(stick)>.15?stick:r.want,rate=g.kind==='dash'?13:7.8;
      const err=r.control-wish,v=r.velocity||0,b=v+rate*err,decay=Math.exp(-rate*dt);
      r.control=wish+(err+b*dt)*decay;r.velocity=(v-b*rate*dt)*decay;
      if(g.kind==='dash'){
        if(r.queued&&a-r.jump>=.72){r.jump=a;r.queued=false;}
        const distance=66*clamp((a-1)/23);
        const flight=clamp((a-r.jump)/.72);
        r.height=6.6*flight*(1-flight);
        Object.assign(r.seat,{x:g.x+r.control*2,y:7.5+r.height,z:g.z-distance,f:[0,0,-1],u:[0,1,0]});
        const j=Math.round(distance/11);
        if(Math.abs(distance-j*11)<1.9&&Math.abs(r.control-(j%3-1))<.5&&r.last!==j){
          r.last=j;r.collected=(r.collected||0)|(1<<j);r.score.n++;party.note(j+1);
          X.fx?.burst('sparkle',g.x+(j%3-1)*2,8.5,g.z-j*11,{n:8});
        }
      }else{
        // Cups change spin speed. Multiplying the entire angle by new input
        // made the camera whirl instantly late in the ride.
        if(g.id==='cups'){
          const phase=ease((a-1.1)/(g.seconds-2.2));
          r.spin=(r.spin||0)+r.control*(phase-(r.phase||0));r.phase=phase;
          seat(g,a,phase?r.spin/phase:0,r.seat);
        }else seat(g,a,r.control,r.seat);
      }
      if(g.id==='glow'){
        if(a>27&&!r.bell){r.bell=true;X.sound?.play?.('whistle');}
        if(a>31&&!r.splash){r.splash=true;X.sound?.play?.('splash');}
        const nest=rides.nest,o=r.seat;
        if(nest&&a>16&&a<21&&!r.nest&&Math.abs(yaw)>.32&&
          Math.abs(wrap(atan2(nest.x-o.x,nest.z-o.z)-atan2(o.f[0],o.f[2])-yaw))<.5){
          r.nest=true;msg(word('A nest of light!','发现萤光巢！'),'friend');X.pack()?.greet();
          if(book.on())save.tell('park.nest');
        }
      }
    }
    book.paint(r,challenge(r),r.score.highlight);
  }
  function pose(at,x){
    const r=current;if(!r?.seat)return;
    sitPlayer(r,at,x);
    pets.pose(r);
  }
  function lens(dt){
    const r=current;
    if(r){
      const {g,seat:o}=r;
      const dx=wrap(cam.yaw-zero),dy=cam.pitch-.25;cam.yaw=zero;cam.pitch=.25;
      yaw=wrap(yaw+dx);pitch=Math.max(-1.1,Math.min(1.1,pitch+dy));
      drag=Math.abs(dx)+Math.abs(dy)>.002?0:drag+dt;
      if(drag>2.5){yaw*=Math.exp(-dt*1.3);pitch*=Math.exp(-dt*1.3);}
      up.set(0,1,0);
      if(o){
        const dash=g.kind==='dash',mode=dash?2:actions.calm?1:view;
        const {id,kind}=g,spin=kind==='spin',tower=kind==='lift',boat=kind==='boat'||kind==='steer';
        const reveal=id==='glow'?ease((r.elapsed-24)/2.8)*ease((33-r.elapsed)/3):0;
        let heading=atan2(o.f[0],o.f[2]),grade=o.f[1];
        if(linear(g)){
          // Blend tangents across a small time window, unwrapping at ±π. Look
          // a little farther into the bend than behind it. Never move the seat.
          const span=boat?.42:id==='bell'?.52:.27;
          const before=seat(g,r.elapsed-span*.72,r.control,lookBack).f;
          const after=seat(g,r.elapsed+span,r.control,lookAhead).f;
          heading+=.26*wrap(atan2(before[0],before[2])-heading)+.36*wrap(atan2(after[0],after[2])-heading);
          grade=.38*grade+.26*before[1]+.36*after[1];
        }else if(spin){
          // The cup still spins in its socket. Track the turntable, not the
          // cup's extra revolutions. In calm mode watch from outside the rim.
          heading=atan2(o.x-g.x,o.z-g.z+9)+PI/2+(id==='cups'?.16*r.control:0);
        }else if(tower){
          const side=id==='lift'?1:-1;
          heading=side*1.52+.13*heading;
        }
        if(switching&&smooth<1&&r.heading!=null){
          // Carry both ends of a view change around bends at the same rate.
          yawStep.setFromAxisAngle(axis,wrap(heading-r.heading));
          qOld.premultiply(yawStep);offset.applyQuaternion(yawStep);
        }
        r.heading=heading;
        const rise=tower?ease((o.y-1)/18):0;
        const climbing=mode===0&&kind==='ride'&&id!=='bell';
        const a=heading+yaw,b=pitch+.055+rise*.34-reveal*.27-(actions.calm?0:Math.asin(Math.max(-1,Math.min(1,grade)))*(climbing?.9:.66));
        forward.set(sin(a)*cos(b),-sin(b),cos(a)*cos(b));
        if(!actions.calm)up.lerp(dir.fromArray(o.u),.34).normalize();
        eye.set(me.x,me.y+1.25,me.z);
        if(boat)eye.y-=sin(r.elapsed*2.7)*.034;
        if(spin)eye.set(o.x,o.y+1.66,o.z);
        if(dash){eye.x=g.x+(c.aspect<.87?.9:.65)*r.control;eye.y-=.86*r.height;}
        if(actions.calm&&spin){
          eye.set(g.x, id==='orbit'?7:3.8,g.z+6);
          target.set(g.x,id==='orbit'?4:2,g.z-9);
        }else if(mode===0){
          // A spinning cup turns the other passengers past the centre.
          // Keep this stable turntable view just ahead of their heads.
          if(id==='cups')eye.y=o.y+1.81;
          if(climbing){
            // A vertical head offset sinks below the nose on a steep climb.
            // Move the eye with the cushion, keeping the horizon damped.
            riderPoint(o,-.42,1.76,.46,eye);
          }else if(tower){
            // Clear the other seat even when the cabin turns side-on.
            riderPoint(o,-.38,1.84,.67,eye);
            eye.addScaledVector(forward,.62);
          }else eye.addScaledVector(forward,id==='cups'?1.04:boat?.82:.4);
          target.copy(eye).addScaledVector(forward,6);
        }else if(mode===2&&!dash){
          portrait(r,eye,target,up,c.aspect,yaw,pitch);
        }else{
          const covered=id==='rail'||id==='bell';
          const back=id==='glow'?3.85:id==='forge'?3.45:id==='wing'?4.5:spin?5.8:tower?5:covered?6.8:boat?6.35:7;
          target.copy(eye).addScaledVector(forward,dash?1.15:1.65);
          eye.addScaledVector(forward,dash?-4.15:-back);
          eye.y+=dash?1.72:id==='wing'?.64:covered?2.45:tower?1.2:1.93;
          if(covered){
            // The carriage loops around the centre of Lantern Quay. Look
            // from the median so shop eaves and trees stay behind the lens.
            const offset=id==='bell'?-3.65:3.65;
            eye.x+=cos(a)*offset;eye.z-=sin(a)*offset;
          }
          if(tower)eye.z+=.52;
          eye.y=Math.max(.68,eye.y);
        }
        you.root.visible=mode!==0||smooth<.55;
        bankPlayer(r,you.root,you.bones);
      }else if(g.kind==='show'){
        const s=r.elapsed/g.seconds,drift=actions.calm?0:sin(PI*s);
        if(g===finale){
          eye.set(5*drift,8+4*drift,g.z+27);target.set(0,14+5*drift,-5);
        }else if(g.id==='sky'){
          eye.set(g.x,1.9,g.z-.6);target.set(g.x,15,g.z-6.4-2*drift);
        }else if(g.id==='parade'){
          // Keep the band in frame on both halves of the procession.
          const z=g.z-5-12*sin(r.elapsed*.23);
          const retreat=c.aspect<1?Math.min(11,10*(1/c.aspect-1)):0;
          eye.set(5.4,4.4+.28*retreat,z+11+retreat);target.set(0,1.95,z);
        }else{
          eye.set(g.x+(g.id==='cove'?-1:1)*drift,2.7,g.z+1.12-.8*drift);
          target.set(g.x,2.42,g.z-6);
        }
      }else{
        const low=['rain','wash'].includes(g.id);
        eye.set(g.x,low?3.5:g.id==='guardian'?3.26:2.86,g.z+.04);
        target.set(g.x,low?.52:g.id==='guardian'?2.15:1.53,g.z-(low?4.8:g.id==='guardian'?4.2:5.8));
      }
      qEye.setFromRotationMatrix(basis.lookAt(eye,target,up));
      c.position.copy(eye);c.quaternion.copy(qEye);c.fov=c.aspect<.87?72:62;
      // Fit all five performers on a portrait screen without moving behind the audience.
      if(g.id==='paper'||g.id==='cove')c.fov=Math.max(c.fov,Math.min(120,2*atan2(.78,c.aspect)*180/PI));
      if(!o&&g.kind!=='show')c.fov=Math.min(122,Math.max(66,2*atan2(.86,c.aspect)*180/PI));
    }
    // Do not fly the camera through intervening scenery on a long skip.
    if(smooth<1&&switching&&r?.seat)old.copy(offset).add(anchor.set(me.x,me.y,me.z));
    if(smooth<1&&!switching&&old.distanceToSquared(c.position)>18*18)smooth=1;
    if(smooth<1){
      const previous=ease(smooth);
      // Give a half turn into or out of the group photo more time than
      // the short pull-back to the chase camera.
      const duration=actions.calm?1.18:!switching?.78:view===1?.84:1.28;
      smooth=clamp(smooth+dt/duration);const k=ease(smooth);
      c.position.lerp(old,1-k);
      if(switching&&r?.seat)swing(r,c.position,view,k);
      // Follow the orientation already shown, even if the next target moves
      // past 180 degrees during the transition.
      qOld.slerp(c.quaternion,previous>=1?1:(k-previous)/(1-previous));
      c.quaternion.copy(qOld);c.fov=mix(fov,c.fov,k);
    }else if(!r)return;
    c.updateProjectionMatrix();c.updateMatrixWorld();
  }
  const off=ui.each(dt=>{
    if(closed)return;
    lens(Math.min(.1,dt));friends.lay();
    const a=current?.seat||me;
    K.refresh(a.x,a.z,c);
  });
  function update(dt,real,now=X.W.t){
    t=now;cool-=dt;
    if(current)updateRide(dt,current);
    else if(course){
      const {g,i}=course,[u,v]=walk[g.id][i];
      if(hypot(me.x-g.x-u,me.z-g.z-v)<1.9&&me.y>=(ramps[g.id]||0)-.7){
        party.note(i);X.fx?.burst('sparkle',g.x+u,me.y+1,g.z+v,{n:8});
        if(++course.i>=walk[g.id].length){course=null;msg((walk[g.id].length-1)+' / '+(walk[g.id].length-1)+' ✓','star');win(g.id);}
        else msg(i+' / '+(walk[g.id].length-1),'star');
      }else if(dist(g,me)>46)course=null;
    }
    near=null;
    if(!current&&!book.open&&cool<=0){
      const g=nearest(me,visits),d=dist(g,me);
      if(d<3.6&&Math.abs(me.y)<1.5&&g!==course?.g)near={id:g.id,d:d*.3,x:g.x,z:g.z,icon:rolling(g)?'sit':'hand',label:rolling(g)?word('Get on','乘坐'):word('Start','开始'),name:name(g),use:()=>enter(g)};
    }
    orbit.rotation.y=t*.13;
    friends.update(dt);rides.update(t,current);party.update(dt,t,current,current?.score,actions.pinned&&!current,course);
  }
  K.refresh(C.start.x,C.start.z);
  return {
    first:()=>party.ready,friends,get locals(){return party.locals;},mate:(F,V,dt)=>friends.mate(F,V,dt,t,current),update,pose,enter,turn,leave,hit,
    where:id=>get(id)?placeOf(get(id)):C.start,
    get menuOpen(){return book.open;},
    get busy(){return current?.g.id||false;},get ride(){return current;},
    get view(){return current?{dist:4,up:1}:null;},
    get near(){return current?{id:'out',icon:'back',label:word('Leave','退出'),use:()=>leave()}:near;},
    seek(seconds){if(current)current.start=t-Math.max(0,seconds);},
    hands(h){stick=h.x||0;if(h.jump&&!held){if(current?.g.kind==='dash')jump();else turn();}held=!!h.jump;},
    stop(){book.close();leave();},
    dispose(){
      closed=true;
      if(current?.seat){pets.release(landing(current.g,false));X.pack()?.calm(false);}
      off();friends.dispose();book.dispose();party.dispose();K.dispose();X.root.classList.remove('is-ride');
    }
  };
}

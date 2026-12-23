import {createFolk} from '../folk.js';
import {byId,districts,dist,TAU,stations,walk,ramps} from '../../places/park.js';
import {ease} from '../../places/park_rides.js';
import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,hypot,sides} from './kit.js';

// Music and effects stay on the game's own mixer. No network samples.
export function festival(X,K){
  const {box,shape,post,model,beam}=K,actors=[],drops=[],targets=[],guests=[],voices=new Set();
  let folk,gone=false,beat=-1,phase=X.sky().phase,started=-100,quiet=false,cycle=0;
  const ready=createFolk({w:X.w,look:X.look,kinds:['visitor']}).then(f=>{
    if(gone){f.dispose();return;}
    folk=f;
    for(let i=0;i<32;i++){
      const a=f.make('visitor',{variant:i%12,size:.92+i%4*.04});
      const [,,x,z]=districts[i%6];
      guests.push({a,x:i<10?(i%2?3:-3):x,z:i<10?296-i*17:z,street:i<10});
    }
  }).catch(()=>{if(!gone)console.warn('Park visitors unavailable');});
  function note(n,vol=.16,song=false){
    const tap=X.audio?.tap;if(!tap||quiet)return;
    const {ctx}=tap,o=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
    o.frequency.value=261.63*2**([0,2,4,7,9,12,14,16][n%8]/12);
    o.type=song?'sine':'triangle';gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(vol,now+.025);
    gain.gain.exponentialRampToValueAtTime(.0001,now+1.15);
    o.connect(gain);gain.connect(song?tap.mus:tap.sfx);voices.add(o);
    o.onended=()=>{voices.delete(o);gain.disconnect();o.disconnect();};
    o.start();o.stop(now+1.2);
  }
  for(const id of ['paper','cove','parade','guardian']){
    const {x,z,d}=byId[id];
    if(id!=='parade'){
      post(wood,x,.35,z-6,5,.7);post(gold,x,.72,z-6,5.1,.12);
      if(id!=='guardian'){
        box(navy,x,3.8,z-9,11,7,.6);
        for(const s of sides)post(districts[d][4],x+4.85*s,3.5,z-8,1,7);
        shape('roof',districts[d][4],x,7.8,z-7,8,2,6);
      }
    }
    for(let i=-2;i<=2;i++){
      if(id==='guardian'&&i)continue;
      const a=model(()=>{
        const c=[teal,red,gold,teal,pink][i+2];
        shape('roof',c,0,.7,0,.73,1.42,.73);
        shape(id==='paper'?'gem':'ball',cream,0,1.66,0,.71,.67,.67);
        for(const s of sides){
          shape('spike',c,.46*s,2.24,0,.26,.88,.25);
          shape('ball',navy,.25*s,1.73,.6,.077);
          shape('gem',gold,.78*s,.81,0,.39,.2,.26);
        }
        shape('gem',glow,0,1.54,.7,.14,.12,.17);
        if(id==='parade'){post(red,0,3.2,0,.99,1.5);shape('ball',glow,0,3.2,0,1.05);post(wood,0,.3,0,1.21,.49);}
      },x+i*1.79,1,z-6);
      actors.push({a,id,i,x,z});
    }
  }
  const ceiling=sides.map(s=>model(()=>box(navy,0,0,0,7.9,.45,14.4),201+s*3.94,6,128));
  const constellation=model(()=>{
    const stars=[[-4,-1],[-2,1.3],[0,-.7],[2,1.5],[4,.3],[1.7,-2.1],[-.7,-2.8]];
    stars.forEach(([u,v],i)=>{
      const [x,z]=stars[(i+1)%stars.length];
      beam(gold,[u,0,v],[x,0,z],.05);
      shape('gem',i%2?glow:0x73fff0,u,0,v,.29,.46,.29);
    });
    shape('hoop',cream,0,0,0,5.1,5.1,5.1,0,PI/2);
    shape('ball',teal,0,.28,0,.85);
    shape('hoop',gold,0,.28,0,1.5,1.5,1.5,0,1.24);
  },201,12.4,129);
  const parcels=[],{x,z}=byId.parcel;
  for(let i=0;i<7;i++){
    box(cream,x,3.6,z-i*11,7,7.2,10.65);box(i%2?teal:red,x,7.3,z-i*11,7.33,.4,11);
    for(const s of sides)box(gold,x+s*3.5,7.76,z-i*11,.28,.46,11);
    parcels.push(model(()=>{
      box(i%2?pink:gold,0,0,0,.9,.82,.86);
      box(cream,0,0,0,.18,.88,.89);box(cream,0,0,0,.93,.87,.18);
      for(const s of sides)shape('hoop',red,.16*s,.52,0,.19,.12,.17,0,0,s*.42);
    },x+((i%3)-1)*2,8.5,z-i*11));
  }
  for(const id of ['wash','rain','guardian','lens','meteor','root','survey','whisper']){
    const g=byId[id],drums=id==='rain'||id==='wash',lens=id==='lens';
    const count=lens||id==='wash'?3:5;
    for(let j=0;j<count;j++){
      const a=model(()=>{
        const color=[red,gold,teal,pink,0x5355a4][j];
        if(lens){
          shape('hoop',color,0,0,0,.86);
          shape('gem',gold,0,.76,0,.14,.24,.14);
          for(let k=0;k<=j;k++)shape('gem',color,(k-j/2)*.34,0,0,.13,.23,.13);
        }else if(drums){
          post(color,0,0,0,.64,.78);post(cream,0,.4,0,.66,.11);
          post(gold,0,-.31,0,.66,.1);
          if(id==='wash')shape('gem',0x73fff0,0,.62,0,.33,.41,.33);
        }else{
          shape('gem',color,0,0,0,.45,.65,.45);
          if(id==='meteor')shape('hoop',gold,0,0,0,.56,.56,.56,.4,.7);
        }
      },g.x+(j-(count-1)/2)*(count===3?2.16:id==='whisper'||id==='guardian'?1.29:1.5),drums?.45:1.55,g.z-(id==='guardian'?4.2:drums?4.8:5.8));
      targets.push({id,j,a});
    }
  }
  // Only the next stone has a floating ring. The same draw follows all three trails.
  const waypoint=model(()=>{
    shape('hoop',glow,0,0,0,1.04,1.04,1.04,0,PI/2);
    for(let i=0;i<8;i++)shape('gem',0x73fff0,sin(i*PI/4)*1.04,0,cos(i*PI/4)*1.04,.09,.19,.09);
  });
  for(let i=0;i<34;i++){
    const a=TAU*i/34,s=sin(a),c=cos(a);
    drops.push(model(()=>shape('gem',i%2?glow:0x73fff0,0,0,0,.57,2.45,.57),s*22,0,c*22-4));
  }
  const bells=stations.map(({x,z})=>model(()=>{
    shape('gem',glow,0,0,0,.92,2.1,.92);
    shape('hoop',gold,0,0,0,1.45,1.45,1.45);
  },x,17,z));
  const flock=Array.from({length:7},(_,i)=>model(()=>{
    shape('ball',i%2?0x73fff0:cream,0,0,0,.5,.5,.59);
    for(const s of sides){
      shape('gem',glow,s*.61,0,0,.54,.11,.21,0,0,.31*s);
      shape('ball',navy,s*.21,.04,.5,.062);
    }
  }));
  const pin=model(()=>{shape('gem',glow,0,0,0,.096,.148,.096);shape('hoop',gold,0,0,0,.13,.13,.13);});
  const wake=(t,silent=false)=>{started=t;quiet=silent;X.travel?.()?.turtle?.look?.(.12,.28,4);};
  function update(dt,t,r,score,pinned,course){
    const id=r?.g.id,now=X.sky().phase;
    waypoint.visible=!!course;
    if(course){
      const {g,i}=course,[u,v]=walk[g.id][i];
      waypoint.position.set(g.x+u,(ramps[g.id]||0)+.76+.32*sin(t*3),g.z+v);
      waypoint.rotation.y=t;
    }
    if(phase!==now&&now==='dusk')wake(t);phase=now;
    const time=id==='chime'?r.elapsed:t-started,show=time<32;
    if(!show)quiet=false;
    const beatNow=Math.floor(t/(show?.32:r?.g.kind==='show'?.48:2.1));
    if(beat!==beatNow){
      beat=beatNow;
      const d=X.C.areaAt(X.me.x,X.me.z).key.slice(-1)*1;
      const tune=['02424542','03130365','04150753','52430542','31562751','02547542'][d];
      note(Number(tune[beat%8]),show?.11:id==='glow'&&r.elapsed>10&&r.elapsed<28?.007:id?.length?.056:.026,true);
      if(show)note((beat+3)%5,.04,true);
    }
    bells.forEach((b,i)=>{
      const pulse=show?Math.max(0,1-Math.abs(time%8-i-.35)*1.5):0;
      b.scale.setScalar(.58+1.93*pulse);b.rotation.y=t*.66;
    });
    flock.forEach((b,i)=>{
      b.visible=show||hypot(X.me.x,X.me.z)<95;
      if(!b.visible)return;
      const a=i*TAU/flock.length+t*(show?.53:.18),r=show?42-25*ease(time/9):38;
      b.position.set(sin(a)*r,show?4+24*ease(time/23)+1.55*sin(t*3+i):8+2*sin(t*.71+i),cos(a)*r-5);
      b.rotation.y=a+PI/2;b.rotation.z=.23*sin(t*5+i);
    });
    drops.forEach((o,i)=>{
      o.visible=show;if(!show)return;
      o.position.y=2+Math.abs(sin(time*1.8+i*.36))*(5+time*.87);
      if(i%5===0&&Math.floor(time*5)!==Math.floor((time-dt)*5)&&!quiet)X.fx?.burst('sparkle',o.position.x,o.position.y,o.position.z,{n:5});
    });
    for(const {a,id:k,i,x,z} of actors){
      const on=k===id,parade=k==='parade',d=hypot(X.me.x-x,X.me.z-z);
      a.visible=d<86&&(!parade||on);if(!a.visible)continue;
      const q=on?r.elapsed:t*.18;
      a.position.y=(parade?0:.86)+Math.abs(sin(q*3+i))*(on?.82:.05);a.rotation.z=.19*sin(q*3+i);
      if(parade){a.position.x=x-5+2.7*sin(q*.41+i);a.position.z=z-5+i*4-12*sin(q*.23);}
      if(k==='guardian'){a.scale.setScalar(2.4);a.rotation.x+=((on&&score.solved?.1:-.87)-a.rotation.x)*(1-Math.exp(-dt*5));}
      if(k==='cove')a.rotation.y=1.2*sin(q*1.3+i);
    }
    constellation.visible=id==='sky';
    if(constellation.visible){
      constellation.rotation.y=r.elapsed*.22;
      constellation.scale.setScalar(.03+ease((r.elapsed-2)/4));
      constellation.position.y=12.4+sin(r.elapsed*.9);
    }
    parcels.forEach((o,j)=>{
      o.visible=id==='parcel'?!(r.collected&(1<<j)):dist(byId.parcel,X.me)<105;
      if(o.visible){o.position.y=8.5+.12*sin(t*3+j);o.rotation.y=t*1.3+j;}
    });
    ceiling.forEach((o,i)=>o.position.x=201+(i?1:-1)*(3.94+(id==='sky'?ease(r.elapsed/6)*8:0)));
    for(const {a,id:k,j} of targets){
      a.visible=dist(byId[k],X.me)<50;
      if(a.visible){
        const active=k===id,s=active?score:null;
        const hot=k==='wash'?s?.highlight&&s.n===j:s?.highlight===j+1;
        const pulse=s?.pressed===j+1?Math.max(0,1-(t-s.pressTime)/.38):0;
        const level=s?.solved?1.12:hot?1.32:1;
        a.rotation.y=k==='lens'?0:t*.8+j;
        if(k==='lens'){
          const angle=-(s?.value||0)*TAU/12-a.rotation.z;
          a.rotation.z+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*10));
        }
        if(k==='wash')a.position.y=.45+(s&&j<s.n?.63:s?.value*.19||0);
        if(k==='rain')a.position.y=.45+.34*pulse;
        if(k==='meteor')a.position.y=1.76+sin(2*t+j)*.78;
        a.scale.setScalar(a.scale.x+(level+pulse*.18-a.scale.x)*(1-Math.exp(-dt*14)));
      }
    }
    for(let i=0;i<guests.length;i++){
      const {x,z,a,street}=guests[i],u=t*.17+i*2.7;
      const px=x+(street?.4:12)*sin(u),pz=z+(street?13:10)*cos(u);
      const near=hypot(px-X.me.x,pz-X.me.z)<58;
      a.show(near);if(!near)continue;
      if(i%5===4){a.set(x,0,z,PI/2);if(cycle%150===0)a.play('wave',{once:true});}
      else a.set(px,0,pz,Math.atan2((street?.4:12)*cos(u),-(street?13:10)*sin(u)));
    }
    cycle++;folk?.update(dt);
    pin.visible=pinned&&X.you.root.visible;
    if(pin.visible){
      const y=X.you.root.position;pin.position.set(y.x,y.y+2.12+.05*sin(3*t),y.z);pin.rotation.y=t;
    }
  }
  return {ready,note,update,wake,get active(){return quiet;},dispose(){gone=true;folk?.dispose();for(const o of voices)o.stop();}};
}

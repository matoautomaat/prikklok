import {passengers} from './passengers.js';
import {visitors} from './visitors.js';
import {flies} from '../games/calm.js';
import {createFolk} from '../folk.js';
import {byId,districts,dist,TAU,stations,walk,ramps,arches} from '../../places/park.js';
import {ease} from '../../places/park_rides.js';
import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,hypot,sides} from './kit.js';

// Music and effects stay on the game's own mixer. No network samples.
export function festival(X,K,cars){
  const {box,shape,post,model,beam}=K,drops=[],targets=[],voices=new Set();
  let folk,riders,gone=false,beat=-1,phase=X.sky().phase,started=-100,quiet=false,cast;
  const ready=createFolk({w:X.w,look:X.look,kinds:['visitor0','visitor1','visitor3','keeper','princess','dragon']}).then(f=>{
    if(gone){f.dispose();return;}
    folk=f;
    cast=visitors(X,f,K);
    riders=passengers(X,f,cars);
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
  // Theatre props share the street kit's per-cell batches. Only moving
  // lanterns, cranes and floats need their own merged meshes.
  const decks=[],birds=[],floats=[],lanterns=[],mallets=[],rim=0xbb732d,ink=0x203052;
  function platform(x,z,w,b,c){
    box(wood,x,.37,z,w,.74,b);
    box(c,x,.56,z,w+.02,.27,b+.02);
    box(gold,x,.69,z,w+.09,.07,b+.09);
    box(0xc87c49,x,.76,z,w+.16,.08,b+.16);
    decks.push(X.C.more({kind:'box',name:'stage',x,z,hx:w*.5+.08,hz:b*.5+.08,y:.8,h:.8,look:'none'}));
  }
  function light(x,y,z,s,c){
    shape('ball',c,x,y,z,.42*s,.52*s,.42*s);
    for(const k of sides){
      post(gold,x,y+.46*k*s,z,.26*s,.08*s);
      post(wood,x,y+.53*k*s,z,.18*s,.06*s);
    }
    post(gold,x,y-.72*s,z,.037*s,.4*s);
    shape('roof',red,x,y-.96*s,z,.11*s,.3*s,.11*s);
  }
  function flower(x,y,z,s,c){
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      shape('ball',c,x+.39*s*sin(a),y+.16*s,z+.39*s*cos(a),.21*s,.14*s,.39*s,a,.42);
    }
    shape('ball',glow,x,y+.27*s,z,.29*s,.26*s,.29*s);
  }
  for(const g of [byId.paper,byId.cove]){
    const {x,z}=g,paper=g===byId.paper,c=paper?0xb73438:teal,back=z-8.91;
    platform(x,z-6.46,11.1,5.1,c);
    // A fan of paving continues the path from the ticket mark to the stage.
    post(0xdcaf7e,x,.012,z-3.72,5.64,.073);
    post(cream,x,.047,z-3.72,5.27,.017);
    post(0xe4c199,x,.058,z-3.72,5.13,.014);
    for(let i=-6;i<=6;i++){
      const a=i*.19;
      shape('gem',i%2?c:rim,x+sin(a)*4.67,.074,z-3.72+cos(a)*4.67,.128,.012,.27,a);
    }
    box(ink,x,3.54,back-.08,11.3,6.56,.21);
    // Inlaid moon and screen, shaped cloud banks and a gilded rising sun.
    const moon=paper?0xef7447:0xffe6aa;
    shape('ball',moon,x,3.44,back+.04,1.74,1.74,.07);
    shape('hoop',gold,x,3.44,back+.07,1.85,1.85,.54);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      shape('gem',i%3?rim:gold,x+2.23*sin(a),3.44+2.23*cos(a),back+.06,.066,i%3?.18:.34,.051,0,0,-a);
    }
    for(const s of sides){
      for(let j=0;j<7;j++){
        const u=.42+.61*j,h=.42+.4*(.5+.5*cos(j*2.7));
        const y=1.36+u*.44+.48*sin(j*1.68+s);
        shape('ball',paper?0x9c4343:0x28738b,x+s*u,y,back+.21,.91,h,.08);
        shape('hoop',gold,x+s*u,y,back+.29,.9,h,.35);
        shape('ball',paper?0x602946:0x10425d,x+s*u,y-.59,back+.39,.95,.94,.06);
      }
      const col=x+s*5.12;
      post(c,col,3.74,z-6.82,.31,6.08);
      decks.push(X.C.more({kind:'cyl',name:'post',x:col,z:z-6.82,y:6.78,h:6,r:.31,look:'none'}));
      for(const h of [1,1.36,5.81,6.16]){
        post(gold,col,h,z-6.82,.38,.09);
        post(wood,col,h-.12,z-6.82,.36,.15);
      }
      for(let i=0;i<3;i++){
        const u=x+s*(4.32-i*.75),h=1.5-i*.43;
        post(gold,u,6.24-h/2,z-6.05,.021,h);
        light(u,5.91-h,z-6.05,.84,i===0?red:glow);
      }
      for(let i=0;i<5;i++){
        const u=x+s*(4.83-i*.31);
        box(c,u,5.24+i*.16,back+.53,.34,2.4-i*.32,.23);
        box(gold,u,4.04+i*.32,back+.54,.35,.07,.29);
      }
      shape('spike',c,x+s*5.51,7.23,z-6.64,.75,2,.75);
      shape('ball',gold,x+s*5.51,8.24,z-6.64,.16);
    }
    for(const h of [6.32,6.77])box(gold,x,h,z-6.5,12,.1,6.48);
    box(c,x,6.54,z-6.5,11.86,.42,6.24);
    for(let j=-9;j<=9;j++){
      const y=7.95-.112*Math.abs(j)+.015*j*j;
      const u=x+j*.68;
      box(c,u,(6.8+y)/2,z-6.5,.69,y-6.8,5.92);
      box(paper?0x1d5266:0x304276,u,y,z-6.5,.73,.32,6.66);
      beam(gold,[u,y-.18,z-3.15],[u,y-.18,z-9.85],.053);
    }
    if(paper){
      for(let i=-2;i<=2;i++){
        const u=x+i*1.62,v=z-5.57-.14*Math.abs(i);
        decks.push(X.C.more({kind:'cyl',name:'drum',x:u,z:v,y:1.75,h:.95,r:.47,look:'none'}));
        for(const s of sides)beam(wood,[u+s*.29,.8,v],[u-s*.27,1.32,v],.056);
        shape('ball',i%2?teal:red,u,1.46,v,.5,.32,.5);
        for(const s of sides)post(rim,u,1.46+s*.186,v,.47,.074);
        post(cream,u,1.71,v,.423,.064);
        for(let l=-3;l<=3;l++){
          const a=l*.49;
          shape('ball',gold,u+.493*sin(a),1.47,v+.493*cos(a),.043);
        }
      }
      for(const i of [0,1,3,4])for(const hand of [0,1]){
        const a=model(()=>{
          beam(wood,[0,0,-.071],[0,0,.427],.021);
          shape('ball',gold,0,0,.413,.062);
        });
        mallets.push({a,i,hand});
      }
      for(let i=0;i<5;i++)birds.push(model(()=>{
        // A folded paper crane. White wings above, a coloured fold below.
        for(const s of sides)shape('gem',cream,s*.32,.17,0,.49,.044,.21,0,0,s*.49);
        shape('gem',gold,0,0,0,.155,.14,.53,0,-.17);
        beam(cream,[0,0,.25],[0,.3,.44],.054);
        shape('gem',red,0,.28,.52,.06,.044,.17);
      }));
    }else{
      box(0x29839a,x,.812,z-4.5,10.95,.016,1);
      for(let i=-4;i<=4;i++)flower(x+i*1.19,.84,z-4.56,i%2?.52:.64,i%2?pink:cream);
      for(const i of [-2,-1,1,2])lanterns.push(model(()=>{
        const c=Math.abs(i)===1?pink:teal;
        light(0,.06,0,.97,glow);
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          shape('hoop',c,0,.06,0,.411,.52,.52,a);
          shape('ball',c,.34*sin(a),-.25,.34*cos(a),.12,.08,.28,a,-.53);
        }
        shape('gem',gold,0,.69,0,.11,.21,.11);
      },x+i*1.52,2,z-6.38));
    }
  }
  {
    const {x,z}=byId.guardian;
    platform(x,z-8.15,8.4,6.1,teal);
    post(wood,x,1.25,z-8.1,2.77,.91);
    post(gold,x,1.68,z-8.1,2.84,.09);
    post(teal,x,1.8,z-8.1,2.93,.16);
    decks.push(X.C.more({kind:'cyl',name:'plinth',x,z:z-8.1,y:1.88,h:1.08,r:2.93,look:'none'}));
    for(const s of sides){
      for(let i=0;i<3;i++){
        const u=x+s*(3.46-.31*i),v=z-7.9-i;
        shape('fruit',i%2?0x396573:0x547584,u,1.06,v,.89,1.74+i*.62,1.1);
        flower(u,1.06,v+1.38,.68,pink);
      }
      post(gold,x+s*3.1,1.32,z-5.9,.096,1.41);
      light(x+s*3.1,2.38,z-5.9,.81,glow);
    }
    shape('hoop',gold,x,3.14,z-10.69,2.82,2.82,1);
    shape('hoop',teal,x,3.14,z-10.71,3.01,3.01,1);
  }
  // An illuminated carp procession with lotus blossoms and gilded rails.
  for(let i=-1;i<=1;i++)floats.push(model(()=>{
    const c=i===0?red:i<0?teal:0xb54b79;
    for(const [h,r,k] of [[.33,.89,wood],[.57,1.02,c],[.77,1.06,gold],[.87,1.08,cream]]){
      shape('post',k,0,h,0,1.18*r,h<.7?.27:.1,r*1.62);
    }
    post(gold,0,1.52,0,.093,1.4);
    for(const s of sides){
      const u=s*.96;
      for(let j=-1;j<=1;j++){
        post(rim,u,1.13,j*.9,.05,.52);
        shape('ball',gold,u,1.42,j*.9,.086);
        flower(u*.72,.91,j*.81,.38,j?pink:glow);
      }
      beam(gold,[u,1.36,-.92],[u,1.36,.92],.06);
      light(u,1.98,-.95,.72,glow);
      shape('ball',c,s*.67,2.39,-.07,.59,.16,.47,0,.21,s*.48);
      shape('ball',c,0,2.7+s*.4,-1.69,.13,.36,.74,0,s*.54);
    }
    flower(0,.96,1.08,.72,pink);
    shape('ball',c,0,2.71,0,.93,.91,1.56);
    shape('ball',cream,0,2.42,.19,.88,.68,1.41);
    for(let j=-2;j<=2;j++){
      const r=.93-.071*j*j;
      shape('hoop',gold,0,2.7,.48*j,r,r,.95);
    }
    for(const s of sides){
      shape('ball',gold,s*.415,2.89,1.26,.196);
      shape('ball',ink,s*.44,2.90,1.31,.155);
      shape('ball',cream,s*.455,2.951,1.446,.046);
    }
    shape('ball',c,0,2.53,1.54,.18,.046,.054);
    for(let j=-2;j<=2;j++)shape('ball',c,0,3.54,.34*j,.068,.41-.037*j*j,.24,0,-.42);
  }));
  // The park kit merges each float to one draw. Keep the lantern paper
  // luminous and let the shared night-light map illuminate faces and drums.
  const silk=X.w.look.toon({kind:'cloth',vertexColors:true,glow:.34});
  for(const a of [...floats,...lanterns,...birds])a.children[0].material=silk;
  const footlights=[];
  for(const {x,z} of [byId.paper,byId.cove,byId.guardian]){
    for(const i of [-1,0,1])footlights.push({x:x+i*3.23,y:3.58,z:z-4.42,power:1.55,r:7.4});
  }
  for(const s of sides)for(let i=-1;i<=1;i++)footlights.push({x:4*s,y:3.1,z:byId.parade.z-5+i*10,power:1.18});
  // The park stays open at night. Use the same light map as the shows so
  // lamps can fall off naturally across the gate, paving and palace doors.
  for(const s of sides){
    for(const z of arches)footlights.push({x:s*5.7,y:4.7,z:z+2.35,power:1.55,r:9});
    for(const [x,z] of [[5,12],[13,10],[19,1],[9,32],[9,46]])
      footlights.push({x:s*x,y:3.85,z,power:1.46,r:10});
  }
  for(const [,,x,z] of districts)for(const s of sides)
    footlights.push({x:x+s*10,y:3.15,z:z+9,power:1.18,r:8});
  X.w.lampsOf(footlights);
  const sky=byId.sky;
  const ceiling=sides.map(s=>model(()=>box(navy,0,0,0,7.9,.45,14.4),sky.x+s*3.94,6,sky.z-7));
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
  },sky.x,12.4,sky.z-6);
  const parcels=[],{x,z}=byId.parcel;
  for(let i=0;i<7;i++){
    if(i)box(cream,x,3.6,z-i*11,7,7.2,10.65);
    else{ // the first is a gate over the road: you start under it, not in it (places/park_solid.js)
      box(cream,x,6.4,z,7,1.6,10.65);box(wood,x,5.55,z,6.9,.16,10.5);
      for(const s of sides)for(const v of sides){box(red,x+s*3.1,2.8,z+v*4.95,.8,5.6,.8);box(cream,x+s*3.1,.3,z+v*4.95,1.1,.6,1.1);box(gold,x+s*3.1,5.3,z+v*4.95,1,.26,1);}
    }
    box(i%2?teal:red,x,7.3,z-i*11,7.33,.4,11);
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
      b.visible=flies(i,show)&&(show||hypot(X.me.x,X.me.z)<95);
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
    const parade=id==='parade';
    for(let j=0;j<floats.length;j++){
      const a=floats[j],i=j-1;
      a.visible=parade;
      if(parade){
        const u=r.elapsed;
        a.position.set(-i*2.75,.13+.09*sin(u*1.9+i),byId.parade.z-5-12*sin(u*.23)+i*3.12);
        a.rotation.set(.052*sin(u*2+i),.47+.16*sin(.7*u+i),.073*sin(u*1.63+i));
      }
    }
    for(let i=0;i<birds.length;i++){
      const a=birds[i],u=id==='paper'?r.elapsed:t*.25;
      a.visible=id==='paper'||dist(byId.paper,X.me)<46;
      if(a.visible){
        a.position.set(byId.paper.x+(i-2)*1.46+.47*sin(u*1.4+i),3.41+.38*sin(u*2+i),byId.paper.z-5.6+.43*cos(u*1.4+i));
        a.rotation.set(.09*sin(u*3+i),.46*cos(u*1.4+i),.21*sin(u*2+i));
      }
    }
    for(let i=0;i<lanterns.length;i++){
      const a=lanterns[i],on=id==='cove',u=on?r.elapsed:t*.37;
      a.visible=on||dist(byId.cove,X.me)<46;
      if(a.visible){
        const s=i<2?-1:1,outer=i===0||i===3,phase=u*1.25+i*1.56;
        a.position.set(byId.cove.x+s*(outer?3.14:1.73)+.25*sin(phase),2.27+(outer?.54:0)+.62*cos(phase),
          byId.cove.z-6.42+.44*cos(phase*.7));
        a.rotation.set(.07*sin(phase),phase*.61,.17*cos(phase));
      }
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
    ceiling.forEach((o,i)=>o.position.x=sky.x+(i?1:-1)*(3.94+(id==='sky'?ease(r.elapsed/6)*8:0)));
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
    riders?.place(t,r);
    cast?.(dt,t,r,score);
    riders?.attach();
    // Keep each stick in the animated palm. The two hands alternate
    // eighth notes, with the last measure left clear for a bow.
    for(const {a,i,hand} of mallets){
      a.visible=!!cast&&id==='paper'&&r.elapsed<20;
      if(!a.visible)continue;
      const guest=cast.band[i],[x,y,z]=guest.hands[hand],scale=guest.size;
      a.position.set(guest.x+scale*(guest.co*x+guest.si*z),guest.y+scale*y,guest.z+scale*(-guest.si*x+guest.co*z));
      const beat=cos(PI*r.elapsed/.48+i*PI*.5+hand*PI);
      const down=Math.asin(Math.max(-.7,Math.min(.7,(a.position.y-1.784)/.413)));
      a.rotation.set(down-.54*(1-beat),guest.yaw+(hand?.16:-.16),0,'YXZ');
    }
    pin.visible=pinned&&X.you.root.visible;
    if(pin.visible){
      const y=X.you.root.position;pin.position.set(y.x,y.y+2.12+.05*sin(3*t),y.z);pin.rotation.y=t;
    }
  }
  return {ready,note,update,wake,get locals(){return (cast?.paths||[]).map((c,i)=>({key:'park.'+i,a:c.a,c,place:'park'}));},get active(){return quiet;},dispose(){gone=true;X.w.lampsOf();folk?.dispose();for(const d of decks)d.away();for(const o of voices)o.stop();}};
}

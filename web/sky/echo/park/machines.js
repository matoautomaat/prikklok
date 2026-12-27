import {seatFrame} from './seats.js';
import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,hypot,sides} from './kit.js';
import {byId,districts,ring,dist,TAU,S} from '../../places/park.js';
import {seat,rides,track,linear,ease} from '../../places/park_rides.js';
import {rail,place} from '../../places/fair_rides.js';
import {workshop} from './workshop.js';

export function machines(X,K){
  const {box,shape,post,beam,band,model,tree}=K;
  const cars=[],eyes=[],curtain=[],specks=[];
  const scratch=place();
  const water=0x37aeb9,brass=0xb47634,iron=0x243450;
  const {carriage,wheel,paint,lantern}=workshop(X,K);
  const nearPath=(x,z)=>X.C.park.routes.some(({pts,w})=>pts.slice(1).some(([u,v],j)=>{
    const [a,b]=pts[j],dx=u-a,dz=v-b;
    const k=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    return hypot(x-a-k*dx,z-b-k*dz)<w/2+.5;
  }));
  function railPoint(a,r,h){
    const [ux,uy,uz]=a.u,[fx,fy,fz]=a.f;
    return [a.x+r*(uy*fz-uz*fy)+h*ux,a.y+r*(uz*fx-ux*fz)+h*uy,a.z+r*(ux*fy-uy*fx)+h*uz];
  }
  const stream=track('skiff').p;
  const nearChannel=(x,z,r)=>stream.some(([a,,b])=>hypot(a-x,b-z)<r);
  const stage=byId.guardian;
  for(const g of rides){
    const {id,x,z,kind,d}=g,c=districts[d][4];
    const boat=kind==='boat'||kind==='steer';
    if(linear(g)){
      const path=track(id),n=Math.ceil(path.L/(boat?2.45:2));
      for(let j=0;j<n;j++){
        const a=rail(path,j/n*path.L,place()),b=rail(path,(j+1)/n*path.L,scratch);
        const yaw=Math.atan2(a.f[0],a.f[2]),sx=cos(yaw),sz=-sin(yaw);
        if(boat){
          const width=id==='skiff'?4.7:3.85;
          shape('ripple',0x86d2dc,a.x,.054+(j%4)*.001,a.z,width*2,.13,path.L/n+1.6,yaw);
          band(82,()=>{
            for(const s of sides){
              const u=a.x+s*width*sx,w=a.z+s*width*sz;
              shape('fruit',s===1?0x4c8970:0x72a959,u,.08,w,1.31,.53,1.6,yaw);
              if(j%3===0)box(0x9fe0d8,a.x+sx*s*2.35,.14,a.z+sz*s*2.35,.12,.028,1.4,yaw);
              if(id==='glow'&&j%2===0&&hypot(u-x,w-z)>14){
                for(let l=-1;l<=1;l++)beam(0x599551,[u+l*.31,0,w],[u+l*.45,1.5+cos(j+l)*.6,w-.2],.067);
                if(j%4===0){
                  for(let k=0;k<3;k++)shape('fruit',k===0?0x4ea575:0x78ae56,u-s*sx*(.58+k*.44),.17,w-s*sz*(.58+k*.44)+.26*k,.48,.05,.41);
                  shape('gem',j%8?pink:glow,u-s*sx*1.12,.34,w-s*sz*1.12,.21,.23,.21);
                }
                if(j%6===0&&!(w< -140*S&&w> -203*S&&u> -213*S))tree(u+s*sx*2,w+s*sz*2,1.2+.49*sin(j),0x357b69);
              }
            }
          });
        }else if(id==='bell'){
          for(const s of sides)beam(0xa37046,[a.x+s*sx, .068,a.z+s*sz],[b.x+s*b.f[2],.068,b.z-s*b.f[0]],.045);
        }else{
          // Use both seat axes. Ties and running rails follow the bank through
          // a turn and the suspended carriage hangs from the underside.
          const flying=id==='wing',forge=id==='forge',h=flying?3.25:-.3;
          for(const s of sides)beam(forge?0x72c9da:gold,railPoint(a,s*.61,h),railPoint(b,s*.61,h),.089);
          const web=h+(flying?.21:-.21);
          beam(flying?teal:forge?navy:0x9d3828,railPoint(a,0,web),railPoint(b,0,web),.31,.27);
          beam(forge?0x537494:wood,railPoint(a,-.88,web),railPoint(a,.88,web),.16,.19);
          if(j%5===0){
            const top=railPoint(a,0,web);
            if(flying){
              const side=nearPath(a.x+sx*4.4,a.z+sz*4.4)?-1:1;
              const u=a.x+side*sx*4.4,w=a.z+side*sz*4.4;
              if(!nearPath(u,w)){
                post(wood,u,(a.y+4)/2,w,.26,a.y+4);
                post(gold,u,.57,w,.37,1.14);
                beam(teal,[u,a.y+4,w],top,.27,.25);
                beam(brass,[u,a.y+2.55,w],[(u+top[0])/2,a.y+3.68,(w+top[2])/2],.1);
                if(j%10===0){
                  // The support can swap sides to clear a footpath. Carry
                  // its flowering tree outboard with it, away from the car.
                  const tx=u+side*sx*2.5,tz=w+side*sz*2.5;
                  if(hypot(tx-stage.x,tz-stage.z+7)<=8||nearPath(tx,tz))continue;
                  if(rides.some(g=>g.kind==='spin'&&hypot(tx-g.x,tz-g.z+9)<12))continue;
                  if(path.p.every(([x,y,z])=>y>9||hypot(tx-x,tz-z)>6))tree(tx,tz,1.18,pink);
                }
              }
            }else if(top[1]>.8){
              // Cinder crosses Reed Skiff. Carry the track on cantilevers
              // from the outer bank to leave the full steering lane clear.
              if(!forge&&nearChannel(a.x,a.z,7)){
                for(let r=3;r<=13;r+=.5){
                  const u=a.x-r*sx,w=a.z-r*sz;
                  if(nearPath(u,w)||nearChannel(u,w,7))continue;
                  const y=top[1]-.23;
                  post(wood,u,(y+2.6)/2,w,.34,y+2.6);
                  post(brass,u,.55,w,.48,1.1);
                  post(gold,u,y+2.57,w,.42,.18);
                  beam(wood,[u,y,w],[top[0],y,top[2]],.34,.42);
                  beam(0x99432e,[u,y+2.4,w],[top[0]-sx*2.35,y,top[2]-sz*2.35],.15,.18);
                  break;
                }
                continue;
              }
              const radius=1.2+top[1]*.059;
              for(const s of sides){
                const u=a.x+s*sx*radius,w=a.z+s*sz*radius;
                if(nearPath(u,w))continue;
                const end=railPoint(a,s*.66,web-.08);
                beam(forge?0x384766:wood,[u,0,w],end,.26,.25);
                post(0x92614d,u,.31,w,.34,.62);
                if(top[1]>4)beam(forge?teal:0x99432e,[u,1,w],railPoint(a,-s*.61,web-1),.115,.11);
              }
            }
          }
        }
      }
    }
    if((kind==='ride'&&id!=='bell')||kind==='lift'||kind==='spin')band(58,()=>{
      // Follow the last stretch of the real approach. Leave both the loading
      // platform behind the gate and any intersecting footpath open.
      const way=X.C.park.routes.find(({pts})=>pts.at(-1)[0]===x&&pts.at(-1)[1]===z);
      if(!way)return;
      const [a,b]=way.pts.at(-2),L=hypot(a-x,b-z);
      if(L<8)return;
      const ux=(a-x)/L,uz=(b-z)/L;
      for(const s of sides){
        let last;
        for(let i=0;i<4;i++){
          const t=2.1+i*1.72,k=s*(way.w*.5+.65);
          const u=x+t*ux+k*uz,v=z+t*uz-k*ux;
          if(v<z-.65||nearPath(u,v)||hypot(u-x-3.4,v-z)<1.9){last=null;continue;}
          post(wood,u,.52,v,.091,1.04);post(brass,u,.13,v,.196,.26);
          post(gold,u,.98,v,.137,.074);shape('ball',gold,u,1.12,v,.118);
          const point=[u,.9,v];
          if(last){
            const low=[u-.86*ux,.69,v-.86*uz];
            beam(c,last,low,.049);beam(c,low,point,.049);
          }
          last=point;
        }
      }
    });
    const group=carriage(g),other=[];
    const platform=['cinder','forge'].includes(id);
    if(platform){
      // A low timber boarding curb along the station, parallel to the car.
      // Keep the central approach and its interaction marker clear.
      const start=seat(g,0),u=start.x,v=start.z+1.7;
      const face=id==='forge'?navy:0x9c4631,edge=id==='forge'?0x7ae2ef:gold;
      box(wood,u,.53,v,4.02,1.05,.88);
      box(face,u,.59,v+.45,4,.78,.06);
      for(const y of [.15,.98])box(brass,u,y,v+.48,4.04,.082,.075);
      for(let j=-2;j<=2;j++){
        const a=u+j*.78;
        box(wood,a,.56,v+.5,.714,.603,.048);
        box(face,a,.56,v+.53,.647,.526,.036);
        shape('gem',edge,a,.56,v+.558,.152,.206,.047);
      }
      for(let j=-5;j<=5;j++)box(j%2?0xa05d40:0xb76f45,u+j*.36,1.15,v,.35,.21,.89);
      for(const s of sides){
        box(gold,u,1.25,v+s*.4,3.98,.04,.063);
        for(let j=0;j<3;j++){
          const a=u+s*(2.15+.31*j),h=.31*(3-j);
          box(wood,a,h*.5,v,.31,h,.88);
          box(0xb76f45,a,h+.027,v,.318,.054,.91);
        }
      }
    }
    let linkage,reverse;
    if(kind==='spin'){
      const centre=z-9,orbit=id==='orbit',bloom=id==='bloom';
      post(c,x,.16,centre,6.6,.38);post(cream,x,.37,centre,6.17,.12);
      post(orbit?navy:wood,x,orbit?6.6:3.8,centre,.65,orbit?13.2:7.6);
      for(const y of [.48,.75,2.1,4.7,5.1])post(gold,x,y,centre,.82,.16);
      if(!orbit){
        // A striped pavilion with a curved valance and turned crown.
        const h=bloom?6.38:5.86;
        model(o=>{
          const {rings,finish}=paint(o);
          rings([[0,.01,.01],[0,7.61,7.61,0xf4b783],[.19,7.79,7.79,gold],
            [.58,7.88,7.88,bloom?0xae3453:teal],[.69,7.93,7.93,gold],
            [1.32,5.24,5.24,[cream,c]],[2.5,2.3,2.3,[cream,c]],[3.6,.62,.62,[cream,c]],[3.73,.01,.01,gold]],32,1,
            (a,u,v)=>.17*cos(16*a)*Math.max(0,hypot(u,v)-6.5));
          for(let i=0;i<32;i++){
            const a=i/32*TAU;
            shape('ball',i%2?gold:cream,sin(a)*7.91,.37,cos(a)*7.91,.127);
            if(i%2===0)beam(gold,[0,-.05,0],[7.74*sin(a),.12,7.74*cos(a)],.073);
          }
          post(gold,0,3.8,0,.62,.29);
          shape('spike',teal,0,4.84,0,1.05,2.03,1.05);
          shape('gem',gold,0,5.92,0,.38,.56,.38);
          finish();
        },x,h,centre);
      }else{
        linkage=model(()=>{
          post(gold,0,.44,0,.95,1.3);
          for(const y of [-.12,.99])post(teal,0,y,0,1.04,.18);
        },x,0,centre);
        shape('ball',teal,x,14,centre,2.65);
        shape('hoop',gold,x,14,centre,4,4,4,.2,1.3);
        shape('hoop',cream,x,14,centre,3.8,3.8,3.8,-.4,.7);
      }
      for(let j=1;j<5;j++){
        const car=group.clone();
        K.root.add(car);other.push(car);
      }
    }
    if(kind==='lift'){
      const h=id==='lift'?35:46,centre=z-8;
      post(navy,x,h/2,centre,.52,h);
      for(const s of sides)for(const d of sides){
        post(gold,x+.75*s,h/2,centre+.75*d,.096,h);
        for(let j=0;j<h-3;j+=3){
          const q=(-1)**(j/3);
          beam(c,[x+s*.76,j,centre+d*.76],[x+q*s*.76,j+3,centre-q*d*.76],.082);
        }
      }
      for(let j=0;j<h;j+=3)post(c,x,j,centre,1.21,.17);
      shape('roof',c,x,h,centre,2.47,2.15,2.47);
      shape('gem',glow,x,h+2.1,centre,.95,2.45,.95);
      linkage=model(()=>{
        box(wood,0,0,0,1.38,.26,2.22);
        for(const s of sides){
          beam(brass,[s*.6,-.12,.98],[s*.6,-1.2,-1],.094);
          box(iron,s*.62,0,-1,.27,1.22,.42);
        }
      },x,0,z-5.97);
    }
    if(kind==='lift'){
      // On the far side of the mast the second cabin carries park visitors.
      const twin=group.clone();
      other.push(twin);reverse=linkage.clone();reverse.rotation.y=PI;
      K.root.add(twin,reverse);
    }
    group.name='car.'+id;
    other.forEach((car,i)=>car.name=group.name+'.'+(i+1));
    cars.push({g,group,other,linkage,reverse,platform,time:0,offset:cars.length*7.31});
  }
  // Upper passage across the river: the track itself is the Shellring.
  const engine=model(()=>{
    const drum=(c,z,r,d)=>shape('post',c,0,1.64,z,r,d,r,0,PI/2);
    box(red,0,.74,0,2.74,.34,5.58);
    box(gold,0,.88,0,2.81,.092,5.64);
    drum(teal,.84,.891,3.59);
    for(let i=0;i<5;i++)drum(gold,-.83+i*.69,.942,.078);
    drum(iron,2.33,.92,.78);drum(brass,2.74,.81,.082);drum(navy,2.81,.72,.082);
    drum(gold,2.88,.27,.12);drum(glow,2.96,.21,.08);
    post(navy,0,2.93,2.05,.34,1.19);post(gold,0,3.45,2.05,.49,.21);
    shape('roof',iron,0,3.16,2.05,.46,.54,.46,0,PI);
    post(brass,0,2.53,.39,.39,.41);
    shape('ball',gold,0,2.79,.39,.37,.31,.37);
    box(wood,0,1.36,-1.79,2.62,1.21,2.1);
    box(teal,0,2.53,-1.79,2.39,1.26,1.99);
    for(const s of sides){
      for(const d of sides){
        box(glow,s*1.21,2.54,-1.79+d*.46,.094,.86,.69);
        post(brass,s*1.28,2.51,-1.79+d*.96,.072,1.41);
      }
      for(let j=0;j<3;j++)wheel(s, .58, -2.02+1.37*j,.535,s);
      wheel(s,.42,2.04,.368,s);
      box(cream,1.19*s,.41,-.65,.105,.094,2.91);
      lantern(s*1.09,1.17,2.6,.96);
      beam(gold,[0,.06,3.23],[s*1.36,.74,2.78],.065);
      for(let j=1;j<=4;j++)beam(red,[s*.29*j,.15,3.16],[s*.31*j,.68,2.78],.079);
    }
    box(gold,0,3.19,-1.79,3.07,.15,2.64);
    box(navy,0,3.32,-1.79,2.88,.16,2.51);
    box(navy,0,3.47,-1.79,2.39,.17,2.49);
  });
  const coaches=Array.from({length:3},(_,i)=>model(()=>{
    const livery=i%2?teal:red;
    box(livery,0,1.03,0,2.61,1.19,5.78);
    box(cream,0,2.17,0,2.54,1.22,5.54);
    for(const y of [1.52,2.76])box(gold,0,y,0,2.75,.13,5.71);
    box(navy,0,2.94,0,2.96,.25,6.04);
    box(navy,0,3.12,0,2.52,.19,5.87);
    for(const s of sides){
      for(let j=-2;j<=2;j++){
        box(wood,s*1.29,2.16,j*1.04,.07,.92,.894);
        box(glow,s*1.33,2.16,j*1.04,.07,.81,.774);
        shape('gem',gold,s*1.312,1.06,j*1.04,.035,.23,.33);
      }
      for(const d of sides)wheel(s,.37,1.98*d,.351,s);
    }
  }));
  const steam=Array.from({length:5},()=>model(()=>shape('fruit',cream,0,0,0,1)));
  const river=track('glow');
  for(let i=0;i<24;i++){
    const a=rail(river,(50+i*3.1)*S,place()),yaw=Math.atan2(a.f[0],a.f[2]);
    for(const s of sides){
      const x=a.x+s*5.6*cos(yaw),z=a.z-s*5.6*sin(yaw);
      shape('fruit',i%3?0x26415c:0x294e54,x,4,z,2.5,7+2*sin(i),3.7,yaw);
      if(i%3===1){
        const u=x-s*2.73*cos(yaw),v=z+s*2.73*sin(yaw);
        eyes.push(model(()=>{
          shape('ball',0x73fff0,0,0,0,.58,.47,.51);
          for(const b of sides){shape('spike',0x73fff0,b*.25,.5,0,.19,.54,.17);shape('ball',navy,b*.21,.03,.43,.09);}
        },u,1.4+sin(i)*.45,v));
      }
    }
    shape('fruit',0x273253,a.x,8,a.z,7.2,2.81,4.1,yaw);
    for(let j=0;j<4;j++)shape('gem',j%3?0x73fff0:glow,a.x+sin(i*4+j)*3.1,4.89+.44*cos(i+j),a.z+cos(i*4+j)*2,.1,.24,.1);
  }
  // A nest outside the centre of the frame. Looking towards it is optional.
  const ledge=seat(byId.glow,19),nest={x:ledge.x+ledge.f[2]*2.72,z:ledge.z-ledge.f[0]*2.72};
  shape('fruit',wood,nest.x,1.31,nest.z,.92,.28,.8);
  for(let i=-1;i<=1;i++)shape('gem',i?glow:0x73fff0,nest.x+i*.37,1.67,nest.z,.22,.38,.26);
  // Two banks feed the opening falls. Leave the boat's sightline unobstructed.
  for(const s of sides){
    const x=-195*S+s*8.15,z=-183*S-s*4.4;
    for(let i=0;i<5;i++){
      const u=x+s*(i-2)*1.78,v=z-(i-2)*s*.76,h=8.5+2*cos(i*1.41);
      shape('roof',0x316975,u,h*.5,v,2.54,h,2.6);
      shape('fruit',0x478953,u,h,v,1.84,1.47,2);
    }
  }
  beam(0x316975,[-195*S-6,9.3,-183*S+3],[-195*S+6,9.3,-183*S-3],.64);
  for(const s of sides)curtain.push(model(()=>{
    for(let j=0;j<9;j++)box(j%3?water:0x85e3ea,s*(j+.45)*.57,4.5,0,.63,9.1,.35);
  },-195*S,0,-183*S));
  for(let j=0;j<12;j++)specks.push(model(()=>shape('gem',0x73fff0,0,0,0,.18,.41,.18)));
  const dock=byId.glow;
  for(const s of sides){
    post(wood,dock.x+s*3,2.1,dock.z-1.6,.21,4.2);
    post(gold,dock.x+s*3,3.65,dock.z-1.6,.28,.16);
    shape('ball',glow,dock.x+s*3,4.26,dock.z-1.6,.38,.49,.38);
  }
  beam(teal,[dock.x-3.38,4,dock.z-1.6],[dock.x+3.38,4,dock.z-1.6],.21);
  for(let i=0;i<22;i++)box(i%2?wood:0x8c5141,dock.x-2.88+i*.53,.18,dock.z-.42,.51,.31,2.14);
  for(const id of ['valley','skiff','finch']){
    const {x,z}=byId[id];
    post(0x78ae56,x,.37,z+14,7,.88);
    if(id==='valley')for(let j=0;j<7;j++)K.tower(x+sin(j)*5,z+14+cos(j)*5,.37,j%2?red:teal);
    if(id==='skiff'){
      for(let j=0;j<6;j++)tree(x+sin(j)*4.8,z+14+cos(j)*4.8,1.28);
      for(let j=0;j<28;j++){
        const a=j*TAU/28,u=x+sin(a)*11.5,v=z+14+cos(a)*6;
        for(let k=-1;k<=1;k++){
          beam(0x578943,[u+k*.32,.2,v],[u+k*.48,1.5+.45*cos(j+k),v-.2],.064);
          shape('fruit',wood,u+k*.48,1.55+.45*cos(j+k),v-.2,.09,.26,.09);
        }
      }
    }
    if(id==='finch')for(let j=0;j<5;j++)shape('cliff',0xce7451,x+sin(j)*4,0,z+14+cos(j)*4,4,10+sin(j)*4,4,j);
  }
  for(let i=0;i<13;i++){
    const z=(5+51*sin(i*.49))*S,h=10+12*(1+sin(i*17));
    // Keep the outside of the train visible as it passes the western mesa.
    const [rim]=ring(Math.acos(z/ring(0)[1])/TAU);
    const x0=(-256+54*cos(i*.49))*S;
    const x=Math.abs(x0-rim)<15?rim-19+2*sin(i):x0;
    const gap=Math.min(...track('cinder').p.map(([a,,b])=>hypot(a-x,b-z)));
    if(gap<8||hypot(x+199*S,z-34*S)<13||nearPath(x,z))continue;
    const r=Math.min(gap-3,10);
    shape('cliff',0xd27d57,x,-.16,z,r,h,r,i);
    shape('cliff',0xd68657,x+.55*r*cos(i),-.11,z+.55*r*sin(i),.48*r,h*.71,.5*r,i*.5);
    shape('shade',0xffffff,x,.075,z,r*3.1,1,r*2.74);
  }
  const stacks=Array.from({length:6},()=>model(()=>shape('fruit',cream,0,0,0,1)));
  // Dark launch hall. Leave the boarding side open to the station.
  // The east wall sits inside the bend of Shellring. Leave room for
  // both the overhang of the coaches and the columns beneath the rails.
  const hall=247.5*S,mid=41*S;
  box(navy,hall,.094,mid,84*S,.12,56*S);box(navy,hall,22,mid,84*S,.9,56*S);box(navy,hall,11,13*S,84*S,22,1);
  for(const x of [206,289])box(navy,x*S,11,mid,.9,22,56*S);
  for(const x of [211,262.5])box(navy,x*S,11,69*S,(x===211?10:53)*S,22,.95);
  // Each elevation has a masonry plinth, pilasters, glazed bays and a
  // projecting cornice. The street arcade conceals the launch rings where
  // the track comes close to the south wall. Keep its western bay open.
  const indigo=0x304975,clay=0xbc724e,biscuit=0xe6b37b,slate=0x325369,jade=0x287a7a;
  function arcade(x,z,a,width,n,front=false){
    const step=width/n;
    const p=(u,y,v)=>[x+cos(a)*u+sin(a)*v,y,z+cos(a)*v-sin(a)*u];
    const trim=(c,u,y,v,w,h,d)=>box(c,...p(u,y,v),w,h,d,a);
    for(const [y,h,v,c] of [[6.92,.47,.86,biscuit],[7.34,.25,.73,gold],[18.88,.41,.83,teal],[21.5,.57,.99,wood],[21.93,.31,1.21,gold]])
      trim(c,0,y,.51,width,h,v);
    for(let i=0;i<n;i++){
      const u=(i+.5)*step-width*.5;
      const v=front&&i<3?2.19:.64;
      shape('plaster',biscuit,...p(u,3.38,v*.5),step,6.83,v,a);
      trim(0x87523b,u,.44,v,step,.91,.34);
      trim(cream,u,1.01,v,step,.19,.34);
      trim(jade,u,6.66,v,step,.48,.54);
      trim(gold,u,6.82,v+.23,step,.12,.17);
      shape('plaster',indigo,...p(u,13,.35),step-.44,11.38,.47,a);
      for(const sign of sides)shape('window',0xffffff,...p(u+sign*step*.199,3.77,v+.028),step*.31,4.82,1,a);
      if(front){
        shape('hoop',gold,...p(u,13,.73),2.71,2.71,2.71,a);
        shape('hoop',teal,...p(u,13,.74),2.39,2.39,2.39,a);
        for(let j=0;j<8;j++){
          const t=j*PI/4;
          shape('gem',j%2?teal:gold,...p(u+sin(t)*1.36,13+cos(t)*1.36,.79),.45,1.04,.21,a,0,-t);
        }
        shape('ball',0x73fff0,...p(u,13,.77),.58,.58,.32);
      }else{
        shape('window',0xfff0cc,...p(u,12.77,.62),step*.52,8.52,1,a);
        trim(biscuit,u,8.48,.71,step*.63,.43,.48);
      }
      trim(wood,u,19.94,.55,step*.76,.91,.16);
      trim(brass,u,19.94,.64,step*.63,.18,.12);
      shape('gem',gold,...p(u,19.94,.72),.58,.55,.13,a);
    }
    for(let i=0;i<=n;i++){
      const u=i*step-width*.5;
      const v=front&&i<=3?2.21:.71;
      trim(clay,u,3.38,v,.82,6.83,.47);
      trim(biscuit,u,.61,v,1.07,1.22,.71);
      trim(slate,u,14.18,.79,1.06,14.58,.61);
      for(const y of [7.6,18.64,21.26])trim(gold,u,y,.82,1.32,.27,.68);
      for(const s of sides){
        if(i===0&&s<0||i===n&&s>0)continue;
        beam(jade,p(u,16.17,.92),p(u+s*.28*step,18.71,.92),.4,.34);
      }
      shape('gem',0x73fff0,...p(u,13,1.14),.41,1.16,.19,a);
    }
  }
  arcade(206*S,mid,-PI/2,56*S,4);
  // Stop the raised details before the outer carriage roof swings past
  // the southeast corner. The underlying wall meets the platform flush.
  arcade(289*S,mid-1.86,PI/2,56*S-3.72,4);
  arcade(hall,13*S,PI,84*S,6);
  arcade(211*S,69*S,0,10*S,1);
  arcade(262.5*S-.88,69*S,0,53*S-1.76,4,true);
  const gate=226*S,face=69*S;
  // Flush brick and brass wraps behind the rails without a projecting pier.
  const east=289*S;
  for(const [color,y,h] of [[clay,.5,1],[cream,1.08,.16],[biscuit,3.98,5.64],[gold,6.94,.28],[indigo,13.07,11.98],[teal,19.18,.24],[wood,20.54,2.48],[gold,21.9,.26]]){
    shape('plaster',color,east-.72,y,face+.52,1.77,h,.12);
    shape('plaster',color,east+.49,y,face-1.68,.09,h,3.48);
  }
  shape('window',0xfff0cc,east+.56,12.76,face-1.54,2.14,8.52,1,PI/2);
  shape('plaster',indigo,gate,15.2,face,20*S,13.6,1.17);
  for(const s of sides){
    const x=gate+s*10*S;
    beam(brass,[x,6.01,face+.76],[x-s*2.8,8.56,face+.76],.57,.55);
    beam(jade,[x,16.2,face+.77],[x-s*2.9,19,face+.77],.51,.45);
    shape('window',0xffffff,gate+s*4.16,13.62,face+.61,2.55,7.23,1);
  }
  for(const y of [8.52,18.91,21.92])box(gold,gate,y,face+.57,20*S,.27,.89);
  shape('hoop',gold,gate,13.62,face+.86,2.59,2.59,2.59);
  shape('ball',jade,gate,13.62,face+.81,1.61,1.61,1.61);
  shape('hoop',cream,gate,13.62,face+.85,2.19,2.19,2.19,-.45,1.18);
  // A low copper roof steps up to a sixteen-sided lantern. Only the upper
  // hemisphere is built, so the riders below have the full height of the hall.
  shape('shade',0xffffff,hall,.084,mid,77,1,55);
  shape('tiles',slate,hall,22.26,mid,30.08,4.63,20.87);
  shape('turret',indigo,hall,22.38,mid,13.1,7.1,13.1);
  for(let i=0;i<16;i++){
    const a=TAU*(i+.5)/16;
    shape('window',0xfff4cd,hall+11.69*sin(a),27.22,mid+11.69*cos(a),2.22,3.31,1,a);
  }
  model(group=>{
    const {rings,finish}=paint(group);
    const dome=[];
    for(let i=0;i<=8;i++){
      const a=i*PI/16,r=12.92*cos(a);
      dome.push([10.22*sin(a),r,r,i%2?jade:0x266b77]);
      if(!i)continue;
      for(let j=0;j<16;j++){
        const angle=TAU*j/16;
        const meridian=t=>[12.98*cos(t)*sin(angle),10.29*sin(t),12.98*cos(t)*cos(angle)];
        beam(brass,meridian(a-PI/16),meridian(a),.106);
      }
    }
    rings(dome,32);
    rings([[-.87,12.79,12.79],[-.55,13.36,13.36,gold],[.12,13.36,13.36,wood],[.31,12.94,12.94,gold]],32);
    finish();
  },hall,29.24,mid);
  post(gold,hall,39.58,mid,1.67,.82);
  shape('bell',navy,hall,39.93,mid,1.81,3.24,1.81);
  shape('gem',gold,hall,43.72,mid,.86,1.49,.86);
  for(const s of sides)for(const d of sides){
    const x=hall+s*24.74,z=mid+d*15.3;
    shape('turret',biscuit,x,22,z,2.76,3.95,2.76);
    post(gold,x,25.93,z,2.98,.38);
    shape('bell',jade,x,26.06,z,3.25,6.65,3.25);
    shape('ball',gold,x,32.73,z,.42);
  }
  for(let i=0;i<126;i++)shape('gem',i%3?glow:0x73fff0,hall+41*S*sin(21*i),20+cos(i),mid+26*S*sin(i*7),.21);
  for(let i=0;i<83;i++){
    const u=sin(21*i)*40*S,v=cos(17*i)*26*S,y=2+17*(.5+.5*sin(i*7)),c=i%3?glow:0x73fff0;
    shape('gem',c,hall+u,y,13*S+.64,.18,.36,.18);
    shape('gem',c,(i%2?206:289)*S+(i%2?.65:-.65),y,mid+v,.2,.4,.2);
  }
  for(let i=0;i<8;i++)shape('hoop',i%2?glow:0x73fff0,(236+i*4.5)*S,3.25,65*S,4.5,4.5,4.5,PI/2);
  for(let j=0;j<5;j++){
    // The planets are shallow reliefs. Preserve the face seen from inside
    // without their backs showing through the north windows.
    const r=1.78+j%3,front=15*S+r,depth=(front-13*S-.16)*.5;
    shape('ball',j%2?pink:teal,(220+j*15)*S,14,front-depth,r,r,depth);
  }
  const trolley=cars.find(c=>c.g.kind==='train'),saloon=trolley.group;
  function update(t,active){
    let riverTime;
    for(const c of cars){
      const {g,group,other,linkage,reverse,platform}=c;
      const riding=active?.g.id===g.id,lead=riding?null:c.lead; // lead: a friend rides it, mates.js
      // Each service circulates on its own timetable while watched from
      // the path. On return let the station finish the current cycle.
      const dwell=platform?3.5:0,river=g.id==='glow',period=g.seconds+2*dwell+(river?3:0);
      if(riding){
        c.time=active.elapsed;c.offset=active.elapsed+dwell-t;
      }else if(lead){
        c.time=Math.min(g.seconds,t+lead.at);c.offset=c.time+dwell-t;
      }else c.time=((t+c.offset)%period+period)%period-dwell;
      const a=riding?active.seat:seat(lead?.g||g,Math.max(0,Math.min(g.seconds,c.time)),0,scratch);
      if(river){
        riverTime=c.time;
        // The two docks are six metres apart. Bring the boat back
        // along the water instead of snapping it to the departure dock.
        if(!riding&&c.time>g.seconds){
          const path=track(g.id),u=ease((c.time-g.seconds)/3);
          rail(path,path.L-6+6*u,a);
          a.y+=.043*sin(c.time*2.7)*(1-u);
        }
      }
      group.visible=riding||g.kind==='train'||dist(a,X.me)<95;
      if(linkage)linkage.visible=group.visible;
      if(reverse)reverse.visible=group.visible;
      for(const car of other)car.visible=group.visible;
      if(!group.visible)continue;
      group.position.set(a.x,a.y,a.z);
      seatFrame(a,group.quaternion);
      if(linkage)linkage.position.y=a.y;
      if(reverse){
        reverse.position.set(g.x,a.y,g.z-10.03);
        other[0].position.set(g.x,a.y,g.z-11);
        other[0].rotation.y=PI+Math.atan2(a.f[0],a.f[2]);
      }else if(other.length){
        const angle=Math.atan2(a.x-g.x,a.z-g.z+9);
        for(let j=0;j<other.length;j++){
          const q=angle+(j+1)*TAU/5,car=other[j],r=g.id==='orbit'?7:5;
          car.position.set(g.x+r*sin(q),g.id==='bloom'?.6+.45*(1-cos(q*2)):a.y,g.z-9+r*cos(q));
          car.rotation.y=q+PI/2+(g.id==='cups'?angle:0);
        }
      }
      if(group.userData.paddle)group.userData.paddle.rotation.x=-(riding?active.elapsed:c.time)*2.1;
    }
    const island=byId.finch;
    const steaming=dist(island,X.me)<80;
    stacks.forEach((smoke,i)=>{
      smoke.visible=steaming;
      if(!smoke.visible)return;
      const k=(t*.24+i/stacks.length)%1;
      smoke.position.set(island.x+1.6+3*k,8.5+k*8,island.z+15+.6*sin(5*k));
      smoke.scale.setScalar(.3+1.48*sin(k*PI));
    });
    const crossing=active?.g.id==='glow';
    const u=crossing?.405+(riverTime-27.5)*.006:(t/146+.18)%1;
    const [x,z]=ring(u),[nx,nz]=ring(u+.001);
    engine.position.set(x,10.06,z);engine.rotation.y=Math.atan2(nx-x,nz-z);
    engine.visible=active?.g.id!=='rail'&&(crossing||hypot(X.me.x-x,X.me.z-z)<190);
    // Each bogie follows the curve instead of sliding out across the parapet.
    const spacing=.00632/hypot(nx-x,nz-z);
    coaches.forEach((car,i)=>{
      car.visible=engine.visible;if(!car.visible)return;
      const v=u-spacing*(i+1),[a,b]=ring(v),[p,q]=ring(v+.001);
      car.position.set(a,10.06,b);car.rotation.y=Math.atan2(p-a,q-b);
    });
    // Use the open passenger carriage as the middle coach of the passing
    // train. Once aboard, the player's carriage follows the chosen station.
    if(active?.g.id!=='rail'&&!trolley.lead){
      const coach=coaches[1];
      saloon.visible=coach.visible;coach.visible=false;
      saloon.position.copy(coach.position);saloon.rotation.copy(coach.rotation);
      saloon.position.y=10.4;
    }
    for(let i=0;i<steam.length;i++){
      const o=steam[i],k=(t*.73+i/5)%1;o.visible=engine.visible;if(!o.visible)continue;
      o.position.set(x+(2.05-8*k)*sin(engine.rotation.y),13.58+k*6,z+(2.05-8*k)*cos(engine.rotation.y));o.scale.setScalar(.32+k*.83);
    }
    const open=ease((riverTime-27)/3)*ease((37-riverTime)/3);
    const nearby=crossing||dist(X.me,byId.glow)<136;
    curtain.forEach((g,i)=>{g.visible=nearby;if(!nearby)return;g.position.x=-195*S+(i?1:-1)*open*4.14;g.position.z=-183*S-(i?1:-1)*open*2.18;g.rotation.y=.49;g.position.y=.12*sin(t*9);});
    specks.forEach((g,i)=>{g.visible=nearby;if(!nearby)return;g.position.set(-195*S+(i%2?1:-1)*(open*5+i%6*.72),.4+((i*3.2-t*6)%8+8)%8,-183*S+1);});
    eyes.forEach((e,i)=>{e.visible=nearby;if(!nearby)return;e.lookAt(X.me.x,1.4,X.me.z);e.scale.setScalar(.18+ease((riverTime-i*.83-9)/1.6)*.82);e.position.y=1.36+.3*sin(t*2+i);});
  }
  return {update,nest,cars};
}

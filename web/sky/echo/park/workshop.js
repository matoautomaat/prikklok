// The moving stock. Shells are rings of varying sections so a train has square
// shoulders, a skiff a sharp keel and a cup a hollow, rolled lip. The kit folds
// all the colours and fittings of one moving body into one draw.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,sides} from './kit.js';
const brass=0xd98b30, honey=0xffd675, iron=0x253049, oxblood=0x852d32, oak=0xae6037, silk=0xfff0d7;
const tau=2*PI;
export function workshop(X,K){
  const {shape,model,box,beam,post}=K;
  function paint(group){
    const panels=new Map();
    function patch(c,a,b,d,e){
      if(!panels.has(c))panels.set(c,{p:[],i:[]});
      const {p,i}=panels.get(c),j=p.length/3;
      p.push(...a,...b,...d,...e);i.push(j,j+1,j+2,j,j+2,j+3);
    }
    function finish(){
      for(const [color,{p,i}] of panels){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));
        g.setIndex(i);g.computeVertexNormals();
        group.add(new T.Mesh(g,X.w.look.toon({kind:'stone',color})));
      }
    }
    function rings(profile,count=20,power=1,warp=null){
      const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),power);
      let previous;
      for(const [y,x,z,c] of profile){
        const row=Array.from({length:count},(_,i)=>{
          const a=tau*i/count,u=x*curve(sin(a)),v=z*curve(cos(a));
          return [u,y+(warp?warp(a,u,v):0),v];
        });
        if(previous)for(let i=0;i<count;i++){
          const j=(i+1)%count;
          patch(Array.isArray(c)?c[i%c.length]:c,previous[i],previous[j],row[j],row[i]);
        }
        previous=row;
      }
    }
    return {patch,rings,finish};
  }
  function wheel(x,y,z,r,side){
    const disk=(color,dx,size,w)=>shape('post',color,x+dx*side,y,z,size,w,size,0,0,PI/2);
    disk(iron,0,r,.12);disk(brass,.065,r*.82,.064);disk(wood,.103,r*.68,.03);
    for(let i=0;i<4;i++)box(honey,x+.13*side,y,z,.045,1.42*r,.043,0,i*PI/4);
    disk(gold,.15,r*.26,.08);
  }
  function lantern(x,y,z,s=1){
    shape('ball',glow,x,y,z,.13*s,.18*s,.13*s);
    for(const n of sides)post(brass,x,y+.16*n*s,z,.094*s,.045*s);
  }
  function bench(paint,w=2){
    box(wood,0,.52,-.22,w,.15,.78);
    box(oxblood,0,.638,-.2,w,.13,.69);
    box(paint,0,.76,-.62,w,.47,.13,0,-.12);
    box(honey,0,1,-.66,w+.045,.055,.16);
    // The rear view shows the leather piping and a stamped brass sunburst.
    box(oxblood,0,.78,-.692,w-.21,.286,.025,0,-.12);
    for(const n of sides){
      box(brass,n*w*.293,.779,-.715,w*.269,.041,.045);
      shape('gem',gold,n*w*.425,.78,-.723,.071,.089,.056);
    }
    shape('gem',gold,0,.78,-.741,.249,.185,.054);
    shape('gem',honey,0,.78,-.785,.123,.123,.045);
    for(const side of sides){
      const x=side*(w*.5-.09);
      beam(brass,[x,.45,.18],[x,.84,.18],.043);
      beam(honey,[x,.84,.18],[x,.84,-.63],.047);
    }
  }
  function carriage(g){
    const id=g.id,train=g.kind==='train',tram=id==='bell',fly=id==='wing'||id==='orbit';
    const boat=g.kind==='boat'||g.kind==='steer';
    const coat={rail:0x9a2932,bell:0x0d8279,glow:0x137885,valley:0xac345c,skiff:0x4c9468,finch:0xa44129,cinder:0xb54327,forge:0x425599,wing:0x207884,orbit:0x554295,astro:0x334983,lift:0xa43d28,bloom:0xe2627c,cups:0xcd446e}[id]||teal;
    const body=model(group=>{
      const {rings,patch,finish}=paint(group);
      if(boat){
        // A continuous hull reaches below the waterline. The planked well
        // and turned-in gunwale are visible from the passenger's seat.
        const ends=(a,u,v)=>.29*(Math.abs(v)/2.37)**4;
        rings([[-.62,.08,.56],[-.44,.78,1.8,wood],[-.2,1.09,2.1,iron],[-.14,1.16,2.15,brass],
          [.18,1.24,2.26,coat],[.24,1.25,2.29,honey],[.47,1.3,2.33,coat],[.53,1.33,2.37,gold],
          [.55,1.2,2.21,honey],[.22,1.09,2,oak],[.19,.01,.01,wood]],24,.93,ends);
        for(let i=-4;i<=4;i++)box(i%2?oak:0xbc7446,i*.215,.23,0,.205,.048,3.54-.09*i*i);
        for(const s of sides){
          for(let i=0;i<9;i++){
            const a=(i-4)*.264;
            shape('gem',i%2?cream:gold,s*1.306*cos(a),.36+ends(0,0,2.32*sin(a)),2.32*sin(a),.045,.106,.145,-s*a);
          }
          lantern(s*.89,.72,-1.47);
          if(id==='skiff')for(let j=0;j<3;j++)beam(j===1?honey:oak,[s*(1.12+.071*j),.28+j*.086,-1.46],[s*(1.12+.071*j),.28+j*.086,1.46],.073);
        }
        if(id==='valley')for(const s of sides){
          const x=s*1.06;
          beam(brass,[x,.41,-.49],[x,1.46,-.59],.044);
          shape('roof',gold,x,1.37,-.59,.18,.22,.18);shape('ball',wood,x,1.24,-.59,.055);
        }
        for(const s of sides)beam(brass,[s*.74,.6,1.94],[0,.8,2.3],.05);
        shape('gem',id==='glow'?0x73fff0:glow,0,.86,2.24,.17,.22,.15);
      }else if(id==='cups'){
        const round=rows=>rings(rows.map(([h,r,c])=>[h,r,r,c]),32);
        round([[.02,.08],[.09,.92,cream],[.16,1.09,gold],[.24,.89,coat],[.38,1.21,pink],[.7,1.41,silk],[.76,1.42,coat],[.83,1.44,gold],[.86,1.38,honey],[.82,1.33,silk],[.39,1.15,0xf5c29b],[.28,.92,cream],[.28,.01,cream]]);
        shape('hoop',gold,1.52,.53,0,.54,.51,2.3);
        shape('hoop',coat,1.5,.51,0,.52,.45,1.4);
        for(let i=0;i<12;i++){
          const a=i*PI/6;
          shape('gem',i%2?pink:coat,1.34*sin(a),.56,1.34*cos(a),.17,.155,.05,a,.46);
        }
      }else if(id==='bloom'){
        // A carved cloud deer, with a split saddle and a second seat.
        for(const s of sides){
          const x=s*.48;
          shape('ball',silk,x,.34,0,.37,.31,.89);
          shape('ball',pink,x,.45,-.09,.4,.24,.53);
          shape('fruit',oak,x,.43,-.83,.135,.26,.23,0,.38);
          shape('gem',gold,x,.58,-.8,.084,.085,.06);
          shape('ball',silk,x,.69,.76,.26,.56,.27,0,.38);
          shape('ball',cream,x,1,.96,.25,.23,.34);
          shape('ball',0xbd7059,x,.95,1.26,.165,.135,.125);
          for(const j of sides){
            const u=x+j*.18;
            shape('ball',iron,u,1.075,1.1,.042);
            shape('gem',pink,u,1.21,.86,.077,.16,.093,0,-.33,-j*.4);
            beam(gold,[u,1.18,.92],[u+j*.08,1.45,.88],.031);
            beam(gold,[u,1.29,.9],[u+j*.13,1.35,.96],.026);
            for(const d of sides){
              beam(cream,[u,.39,d*.48],[u,.124,d*.69],.094);
              shape('ball',brass,u,.103,d*.72,.094,.084,.144);
            }
          }
        }
        post(gold,1.03,2.24,0,.057,7.36);
        for(let i=0;i<6;i++)post(coat,1.03,1+i*.58,0,.087,.11);
      }else{
        const long=train?2.45:tram?1.98:fly?1.46:1.55;
        const w=train||tram?1.27:1.15;
        rings([[.03,.01,.01],[.05,w*.78,long*.84,iron],[.16,w,long*.96,wood],[.23,w+.045,long+.04,gold],
          [.28,w,long,honey],[.49,w,long,coat],[.55,w+.025,long+.016,brass],[.55,w*.025,.02,oak]],24,.45);
        for(const s of sides){
          for(let j=-2;j<=2;j++)shape('gem',honey,s*(w+.014),.375,.305*j*long,.035,.092,.13);
          if(!fly&&g.kind!=='lift')for(const j of sides)wheel(s*(train?.98:tram?1.09:.65),train?-.13:tram?-.17:0,j*long*.59,tram?.41:.29,s);
          if(train||tram){
            const uz=long-.37;
            for(const n of sides){
              const x=s*(w-.12),z=uz*n;
              post(wood,x,1.54,z,.064,2.06);
              for(const y of [.68,1.06,2.18,2.47])post(brass,x,y,z,.091,.11);
              beam(gold,[x,2.17,z],[x-s*.31,2.55,z],.044);
            }
            box(coat,s*(w-.115),.75,0,.09,.43,uz*2);
            box(cream,s*(w-.115),.995,0,.108,.073,uz*2);
          }
        }
        if(train||tram){
          const lid=train?0x165864:oxblood;
          rings([[2.51,.01,.01],[2.51,1.48,long+.09,wood],[2.6,1.51,long+.11,gold],[2.69,1.48,long+.08,lid],[2.95,1.06,long-.22,lid],[3.07,.03,long-.35,lid]],24,.36);
          for(const s of sides){
            box(coat,0,.71,s*(long-.16),2.01,.34,.15);
            for(let i=-3;i<=3;i++)shape('ball',glow,s*1.425,2.49,i*long*.23,.064);
            lantern(s*.97,2.16,-long+.14);
          }
          box(brass,0,.84,-long+.2,2.17,.07,.29);
          if(tram){post(gold,0,3.16,0,.11,.34);shape('roof',brass,0,3.47,0,.29,.29,.29);}
        }else if(fly){
          // Broad, arched flight feathers. A second face closes each underside.
          for(const s of sides){
            for(let j=0;j<5;j++){
              const z=1.22-j*.404,k=1-j*.1;
              const a=[s*.82,.43,z],b=[s*1.95,.49,z-.36],c=[s*(1.92+1.06*k),.92-.08*j,z-.87],d=[s*1.78,.44,z-.82],e=[s*.82,.36,z-.48];
              patch(j%2?cream:silk,a,b,d,e);patch(coat,e,d,b,a);
              patch(j%2?honey:gold,b,c,d,b);patch(coat,d,c,b,d);
            }
            if(id==='wing'){
              beam(navy,[s*1.06,.53,-.42],[s*.57,3.12,0],.068);
              beam(gold,[s*1.06,.53,.74],[s*.57,3.12,0],.048);
            }
          }
          if(id==='wing')box(iron,0,3.05,0,1.42,.22,.68);
          else{
            // The local right of each orbit car faces the sliding collar.
            beam(navy,[.62,.08,0],[6.91,.08,0],.18,.24);
            beam(gold,[1.34,.08,0],[6.5,.85,0],.071);
            shape('ball',brass,5.75,.11,0,.24);
          }
        }else{
          for(const s of sides){
            box(coat,1.04*s,.74,.03,.17,.4,1.98);
            box(honey,1.04*s,.966,.03,.19,.06,2.02);
            beam(brass,[s*.9,.84,.6],[s*.77,1.05,.44],.05);
          }
          beam(iron,[-.78,1.05,.44],[.78,1.05,.44],.064);
          if(id==='cinder'||id==='forge'){
            for(const s of sides){
              beam(brass,[s*.95,.37,-1.544],[s*.38,.37,-1.576],.038);
              lantern(s*.88,.608,-1.42,.62);
            }
            shape('gem',gold,0,.39,-1.59,.31,.16,.063);
            shape('gem',id==='forge'?0x73fff0:cream,0,.39,-1.648,.15,.1,.041);
            box(wood,0,.72,1.32,1.87,.34,.16);
            for(let i=-2;i<=2;i++)box(id==='cinder'?oak:coat,i*.371,.724,1.42,.34,.27,.11);
            for(const s of sides)lantern(s*.82,.91,1.38,.67);
          }
        }
      }
      if(id!=='bloom')bench(coat,id==='cups'?1.66:1.94);
      finish();
    });
    if(id==='finch'){
      const paddle=model(()=>{
        for(const s of sides){
          const x=1.53*s;
          shape('hoop',oxblood,x,0,0,.68,.68,2.5,PI/2);
          shape('post',brass,x,0,0,.18,.5,.18,0,0,PI/2);
          for(let i=0;i<10;i++){
            const a=i*PI/5;
            beam(oak,[x,0,0],[x,.68*sin(a),.68*cos(a)],.04);
            box(red,x,.72*sin(a),.72*cos(a),.48,.145,.12,0,-a);
          }
        }
      });
      paddle.position.y=.36;body.add(paddle);body.userData.paddle=paddle;
    }
    return body;
  }
  return {carriage,wheel,paint,lantern};
}

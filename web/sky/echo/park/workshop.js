// The moving stock. Shells are rings of varying sections so a train has square
// shoulders, a skiff a sharp keel and a cup a hollow, rolled lip. The kit folds
// all the colours and fittings of one moving body into one draw.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,sides} from './kit.js';
import {rows} from './seats.js';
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
    function rings(profile,count=20,power=1,warp=null,x0=0,z0=0){
      const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),power);
      let previous;
      for(const [y,x,z,c] of profile){
        const row=Array.from({length:count},(_,i)=>{
          const a=tau*i/count,u=x*curve(sin(a)),v=z*curve(cos(a));
          return [x0+u,y+(warp?warp(a,u,v):0),z0+v];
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
  // Shallow superellipses leave a flat top for the passenger contacts, with
  // a narrow contrast welt wrapping around the curved edges of the leather.
  function cushion(rings,x,y,z,w,d,c){
    rings([[y-.14,w*.91,d*.92],[y-.095,w,d,oxblood],[y-.07,w,d,honey],
      [y-.026,w*.96,d*.94,c],[y,w*.83,d*.82,c],[y,.001,.001,c]],12,.43,null,x,z);
  }
  function bench(rings,coat,x,y,z,rear,small,door){
    const w=small?1.65:rear?1.72:1.9;
    // Leave open toe room beneath both seats. The rear seat is slightly
    // raised, so the knees clear the edge of the footwell.
    box(wood,0,y-.18,z,w,.082,.62);
    for(const s of sides){
      box(wood,s*.61,(y+.026)*.5,z-.025,.092,y-.444,.47);
      cushion(rings,s*x,y,z,x-.014,.341,rear?0xac4241:0xc34841);
      if(!rear&&door===s)continue;
      const u=s*(w/2-.032);
      beam(brass,[u,.41,z+.31],[u,y+.18,z+.31],.034);
      box(wood,u,y+.178,z-.025,.064,.05,.694);
      box(honey,u,y+.21,z-.025,.073,.02,.71);
    }
    const back=z-.355;
    box(coat,0,y+.112,back,w,.562,.104,0,-.105);
    box(oxblood,0,y+.202,back+.048,w-.15,.311,.049,0,-.105);
    box(honey,0,y+.389,back-.032,w+.047,.054,.137);
    // Stamped brass sunburst, bookended by a pair of angular fillets.
    box(oxblood,0,y+.124,back-.063,w-.13,.33,.019,0,-.105);
    for(const s of sides){
      box(brass,s*w*.285,y+.125,back-.09,w*.255,.037,.023);
      shape('gem',gold,s*w*.418,y+.125,back-.101,.072,.089,.043);
    }
    shape('gem',gold,0,y+.12,back-.115,.238,.174,.043);
    shape('gem',honey,0,y+.12,back-.143,.125,.118,.043);
  }
  function bell(x,y,z,s){
    post(brass,x,y+.177*s,z,.045*s,s*.24);
    shape('roof',gold,x,y,z,.157*s,.236*s,.157*s);
    post(honey,x,y-.107*s,z,.176*s,.047*s);
    shape('ball',wood,x,y-.155*s,z,.054*s);
  }
  // An eight-petal inlay can sit flat on any upright panel.
  function blossom(x,y,z,r,c,yaw=0){
    for(let i=0;i<8;i++){
      const a=i*PI/4,t=sin(a)*r*.58;
      shape('gem',i%2?c:honey,x+t*cos(yaw),y+cos(a)*r*.58,z-t*sin(yaw),r*.17,r*.42,.026,yaw,0,-a);
    }
    shape('ball',gold,x,y,z,r*.23,r*.23,r*.23);
  }
  // Rings of nested feathers. Each feather has a curved ridge on the upper
  // surface and a darker return below, including when a glider banks.
  function plumage(patch,s,coat,orbit){
    const white=orbit?0x90d1ea:silk,edge=orbit?0x438bbc:0xdd9956;
    for(let i=0;i<6;i++){
      const len=2.07-.203*i,h=.94-i*.076,z=1.38-.345*i;
      let prev;
      for(const [u,v,w,dy] of [[0,0,.24,.0],[.44,-.16,.313,.13],[.78,-.51,.218,.44],[.89,-.77,.144,.67],[1,-1.06,0,1]]){
        const x=s*(.984+u*len),y=.374+h*dy+.013*i,t=z+v;
        const row=[[x,y,t+w],[x,y+w*.46,t],[x,y,t-w],[x,y-w*.26,t]];
        if(prev)for(let k=0;k<4;k++){
          const n=(k+1)%4;
          const c=k<2?(u===1?honey:u>.78?edge:k?white:cream):k===2?coat:edge;
          if(s>0)patch(c,prev[k],row[k],row[n],prev[n]);
          else patch(c,prev[k],prev[n],row[n],row[k]);
        }
        prev=row;
      }
    }
  }
  function prow(id,coat){
    // A flat bow would be visible at the bottom of the first-person view.
    // Keep these little figureheads low and well ahead of the passengers.
    const tip=id==='glow'?0x73fff0:id==='valley'?pink:gold;
    for(const s of sides){
      beam(brass,[s*.77,.62,1.92],[0,.8,2.3],.054);
      if(id==='skiff'){
        // Bundled reeds bound with waxed cord.
        for(let j=0;j<3;j++){
          const x=s*(1.15+.071*j),y=.21+j*.095;
          beam(j===1?honey:oak,[x,y,-1.46],[x,y,1.46],.076);
          beam(j===1?honey:oak,[x,y,1.46],[s*.75,y+.22,1.88],.073);
        }
        for(const z of [-1.17,-.43,.43,1.17])beam(wood,[s*1.14,.11,z],[s*1.34,.49,z],.081);
        shape('gem',0x719b52,s*.26,.85,2.09,.135,.438,.064,.54*s,-.26,-s*.76);
      }else if(id==='valley'){
        const x=s*1.074;
        beam(brass,[x,.42,-.49],[x,1.49,-.59],.046);
        beam(honey,[x,1.49,-.59],[x,1.49,-.268],.049);
        shape('ball',pink,x,1.53,-.59,.094);
        bell(x,1.21,-.307,.946);
      }else if(id==='glow'){
        for(let j=-1;j<2;j++){
          const x=s*(.103+.094*(1-Math.abs(j)));
          shape('gem',j?0x55cea9:0x9debd7,x,.87,2.15+.141*j,.137,.288,.101,0,j*.63,-s*.98);
        }
        for(let i=0;i<3;i++){
          const a=.43*(i-1);
          shape('gem',0x73fff0,s*1.34*cos(a),.542,2.31*sin(a),.078,.158,.099,-s*a);
        }
      }else{
        // Finch's brass wings and charcoal eye.
        for(let i=0;i<3;i++)shape('gem',i===1?cream:gold,s*(.291+.115*i),.742,2.09-.13*i,.292,.11,.08,.54*s,0,.32*s);
        shape('ball',iron,s*.179,.999,2.315,.046);
      }
    }
    if(id==='finch'){
      shape('ball',honey,0,.956,2.222,.226,.226,.235);
      shape('gem',brass,0,.927,2.48,.095,.086,.165);
    }else{
      shape('gem',tip,0,.947,2.169,.149,.246,.149);
      if(id==='valley')blossom(0,.923,2.305,.225,coat);
    }
    for(const s of sides){
      // A brass rail follows the curvature at the stern.
      beam(brass,[s*.915,.60,-1.68],[s*.524,.769,-2.14],.053);
      beam(honey,[s*.524,.769,-2.14],[0,.815,-2.301],.047);
    }
    blossom(0,.835,-2.293,.19,tip);
  }
  function cab(rings,coat,train,long){
    const top=train?0x185d65:oxblood;
    const rise=(a,u,v)=>.17*Math.pow(Math.abs(v)/(long+.1),6);
    rings([[2.46,.01,.01],[2.46,1.4,long+.094,wood],[2.53,1.48,long+.123,gold],
      [2.615,1.516,long+.153,top],[2.663,1.51,long+.139,honey],[2.72,1.462,long+.118,top],
      [2.88,.986,long-.15,top],[3.036,.01,long-.177,top]],24,.36,rise);
    box(gold,0,3.027,0,.116,.113,long*1.78);
    for(const s of sides){
      const zp=s*(long-.105);
      box(coat,0,.695,zp,2,.408,.126);
      box(honey,0,.914,zp,2.087,.048,.161);
      for(let i=-3;i<=3;i++)shape('ball',glow,s*1.412,2.465+rise(0,0,i*long*.227),i*long*.227,.064);
      lantern(s*1.021,2.176,-long+.14);
      // The entrance panels leave the coach open at shoulder level.
      for(let i=-2;i<=2;i++){
        const z=long*i*.304;
        box(wood,s*1.207,.741,z,.046,.333,long*.264);
        box(coat,s*1.236,.742,z,.04,.254,long*.232);
        shape('gem',honey,s*1.269,.741,z,.029,.081,.099);
      }
      for(const n of sides){
        const x=s*1.153,z=n*(long-.37);
        beam(wood,[x,1.995,z],[x,2.516,z-n*.57],.063);
        beam(honey,[x,2.108,z],[x,2.483,z-n*.375],.036);
        post(brass,x,.899,z,.086,.37);
      }
      const z=s*(long+.055);
      box(wood,0,2.553,z-.087*s,2.44,.192,.299);
      for(const q of sides)beam(wood,[q*1.153,2.24,s*(long-.37)],[q*.88,2.56,z-.08*s],.074);
      for(const t of sides){
        box(wood,.601*t,.702,z-.082*s,.708,.239,.052);
        box(brass,.601*t,.691,z-.05*s,.582,.058,.027);
        shape('gem',cream,.601*t,.691,z-.03*s,.138,.093,.027);
      }
      blossom(0,.723,z-.013*s,.17,train?cream:honey);
      if(train){
        box(wood,0,2.836,z,1.323,.488,.258);
        box(brass,0,2.836,z+.127*s,1.206,.389,.072);
        box(navy,0,2.836,z+.165*s,1.066,.294,.057);
        for(let i=-1;i<=1;i++)shape('gem',honey,.311*i,2.836,z+.212*s,.131,.086,.039);
      }else{
        for(let i=-3;i<=3;i++){
          const c=i%2?silk:top;
          box(c,i*.28,2.407,z,.281,.209,.081);
          shape('ball',c,i*.28,2.294,z,.14,.109,.039);
        }
      }
    }
    if(train){
      for(const s of sides){
        box(wood,0,3.083,s*.686,.83,.116,.618);
        for(let i=-2;i<=2;i++)box(brass,.142*i,3.156,s*.686,.051,.056,.494);
      }
    }else{
      post(wood,0,3.166,0,.117,.344);
      bell(0,3.41,0,1.76);
      shape('ball',honey,0,3.846,0,.102);
    }
  }
  function carriageEnds(id,coat,long,door){
    const forge=id==='forge',astro=id==='astro',night=forge||astro;
    const trim=night?0x8cdfeb:honey,inner=night?navy:wood;
    for(const s of sides){
      // Leave a step in the side facing the platform. Keep the lap bar in
      // front of the passengers, clear of the route into the front row.
      const open=door===s,span=open?.59:1.98,z=open?.725:.03;
      box(coat,1.04*s,.74,z,.17,.4,span);
      box(honey,1.04*s,.966,z,.19,.06,span+.036);
      beam(brass,[s*.916,.84,.586],[s*.779,1.056,.407],.05);
      for(let j=-2;j<=2;j++){
        if(open&&j!==2)continue;
        box(inner,1.13*s,.754,j*.358,.025,.291,.294);
        if(night)shape('gem',trim,1.159*s,.763,j*.358,.033,.1,.116);
        else box(oak,1.153*s,.762,j*.358,.024,.214,.241);
      }
      if(door){
        box(coat,1.026*s,.735,-1.136,.146,.41,1.021);
        box(brass,1.026*s,.954,-1.136,.164,.062,1.018);
        if(open)box(honey,s*1.101,.568,-.092,.235,.05,1.074);
        lantern(s*.938,.751,-1.632,.693);
      }else{
        // Protective cage for the lift's guide shoes, below the seat backs.
        box(iron,.66*s,.584,-1.214,.358,.593,.398);
        for(const y of [.5,.686])box(brass,.66*s,y,-1.239,.39,.066,.421);
      }
    }
    beam(iron,[-.78,1.056,.407],[.78,1.056,.407],.064);
    for(const s of sides)beam(oxblood,[s*.116,1.056,.407],[s*.718,1.056,.407],.079);
    for(const s of sides){
      const z=s*(long-.06);
      box(inner,0,.538,z,1.699,.532,.212);
      box(coat,0,.578,z+s*.104,1.536,.327,.088);
      box(honey,0,.81,z,1.686,.057,.222);
      if(night){
        for(const t of sides){
          const x=.94*t;
          beam(trim,[x,.52,z-.361*s],[.74*t,.851,z],.067);
          shape('gem',0x9ce5ff,t*.466,.579,z+s*.172,.172,.074,.042);
        }
        blossom(0,.551,z+s*.169,.256,trim);
      }else{
        for(let i=-3;i<=3;i++)box(oak,i*.207,.562,z+s*.159,.177,.316,.049);
        for(const t of sides)beam(brass,[0,.418,z+s*.201],[.746*t,.702,z+s*.201],.051);
        shape('gem',gold,0,.561,z+s*.21,.208,.207,.045);
      }
      for(const t of sides)lantern(t*.794,.892,z,.756);
    }
    if(forge){
      for(const s of sides){
        shape('gem',0x5c88cb,s*.969,.71,-1.417,.102,.626,.36,0,-.572,.036*s);
        shape('gem',trim,s*.969,1.146,-1.662,.074,.304,.13,0,-.572);
      }
    }else if(astro){
      for(const s of sides)shape('gem',trim,s*.925,.769,-1.178,.121,.504,.198,0,-.29,.194*s);
    }else if(id==='cinder'){
      // Copper cowcatcher.
      for(let i=-3;i<=3;i++)beam(iron,[i*.228,.135,long+.256-.052*Math.abs(i)],[i*.216,.442,long+.15],.043);
    }else{
      for(const s of sides)beam(wood,[s*1.088,.42,-1.151],[s*.856,1.098,-.341],.077);
    }
  }
  function carriage(g){
    const id=g.id,train=g.kind==='train',tram=id==='bell',fly=id==='wing'||id==='orbit';
    const boat=g.kind==='boat'||g.kind==='steer';
    const coat={rail:0x9a2932,bell:0x0d8279,glow:0x137885,valley:0xac345c,skiff:0x4c9468,finch:0xa44129,cinder:0xb54327,forge:0x425599,wing:0x207884,orbit:0x554295,astro:0x334983,lift:0xa43d28,bloom:0xe2627c,cups:0xcd446e}[id]||teal;
    const seats=rows(g),rear=seats.length>1,door=id==='forge'?-1:id==='cinder'?1:0;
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
            shape('gem',i%2?cream:gold,s*1.306*cos(a),.36+ends(0,0,2.32*sin(a)),2.32*sin(a),.071,.106,.145,-s*a);
          }
          lantern(s*.89,.72,-1.47);
        }
        prow(id,coat);
      }else if(id==='cups'){
        const round=profile=>rings(profile.map(([h,r,c])=>[h,r,r,c]),32);
        round([[.02,.08],[.09,.92,cream],[.16,1.09,gold],[.24,.89,coat],[.38,1.21,pink],[.7,1.41,silk],[.76,1.42,coat],[.83,1.44,gold],[.86,1.38,honey],[.82,1.33,silk],[.39,1.15,0xf5c29b],[.28,.92,cream],[.28,.01,cream]]);
        shape('hoop',gold,1.629,.558,0,.419,.377,2.36);
        shape('hoop',coat,1.648,.555,0,.435,.399,1.69);
        for(let i=0;i<12;i++){
          const a=i*PI/6;
          if(i%2===0)blossom(1.37*sin(a),.55,1.37*cos(a),.166,coat,a);
          else for(const s of sides){
            const t=a+.076*s;
            shape('gem',s<0?teal:0x6da568,1.33*sin(t),.559,1.33*cos(t),.061,.157,.028,t,.46,-s*.738);
          }
        }
        for(const s of sides)shape('gem',teal,1.82,.899,s*.067,.206,.098,.088,0,.186,.33);
      }else if(id==='bloom'){
        // A carved cloud deer, with a split saddle and a second seat.
        for(const s of sides){
          const x=s*seats[0].x;
          shape('ball',silk,x,.34,0,.37,.31,.89);
          shape('ball',coat,x,.397,-.09,.421,.217,.527);
          cushion(rings,x,seats[0].y,seats[0].z,.362,.383,oxblood);
          shape('ball',honey,x,.716,-.458,.34,.086,.077);
          box(wood,x,.213,.431,.657,.086,.381);
          for(const t of sides){
            shape('gem',honey,x+t*.364,.362,-.103,.064,.145,.191);
            beam(brass,[x+t*.318,.51,.099],[x+t*.318,.216,.429],.029);
          }
          shape('fruit',oak,x,.43,-.83,.135,.26,.23,0,.38);
          shape('gem',gold,x,.58,-.8,.084,.085,.06);
          shape('ball',silk,x,.69,.76,.26,.56,.27,0,.38);
          shape('ball',cream,x,1,.96,.25,.23,.34);
          for(let j=0;j<4;j++)shape('gem',j%2?gold:coat,x,.658+.125*j,.456+j*.064,.161,.182,.118,0,.21);
          shape('gem',gold,x,1.19,1.029,.064,.081,.112);
          shape('ball',oxblood,x,.726,.757,.286,.062,.277,0,.306);
          shape('gem',gold,x,.643,1.036,.068,.107,.049);
          for(const sign of sides)beam(wood,[x+sign*.285,.767,.318],[x+sign*.277,.771,.762],.024);
          shape('ball',0xf3c580,x,.952,1.223,.166,.128,.145);
          shape('ball',0x805047,x,.993,1.356,.092,.057,.062);
          for(const j of sides){
            const u=x+j*.18;
            shape('ball',iron,u,1.075,1.1,.05);
            shape('gem',silk,u+j*.018,1.087,1.14,.017,.017,.016);
            shape('ball',pink,x+j*.214,.986,1.068,.022,.038,.071);
            shape('gem',pink,u,1.21,.86,.077,.16,.093,0,-.33,-j*.4);
            beam(gold,[u,1.18,.92],[u+j*.08,1.45,.88],.031);
            beam(gold,[u,1.29,.9],[u+j*.13,1.35,.96],.026);
            for(const d of sides){
              const knee=[u,.213,d*.617+j*.063];
              beam(cream,[u,.39,d*.48],knee,.099);
              beam(silk,knee,[u,.096,d*.645+j*.097],.074);
              shape('ball',brass,u,.091,d*.624+j*.097,.094,.074,.124);
            }
          }
        }
        beam(brass,[-.624,.264,0],[1.03,.264,0],.07);
        post(gold,1.03,2.24,0,.057,7.36);
        for(let i=0;i<6;i++)post(coat,1.03,1+i*.58,0,.087,.11);
      }else{
        const long=train?2.45:tram?2.06:rear?1.91:fly?1.46:1.55;
        const w=train||tram?1.27:1.15;
        rings([[.03,.01,.01],[.05,w*.78,long*.84,iron],[.16,w,long*.96,wood],[.23,w+.045,long+.04,gold],
          [.28,w,long,honey],[.49,w,long,coat],[.55,w+.025,long+.016,brass],[.56,w-.082,long-.09,honey],
          [.265,w-.118,long-.142,wood],[.265,.001,.001,oak]],24,.45);
        for(let j=-4;j<=4;j++)box(j%2?0xa35c33:0xc47843,j*.21,.264,.04,.203,.016,2*long-.65-Math.abs(j)*.093);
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
          cab(rings,coat,train,long);
        }else if(fly){
          for(const s of sides){
            plumage(patch,s,coat,id==='orbit');
            beam(brass,[s*.95,.567,.856],[s*.716,.886,.432],.05);
            if(id==='wing'){
              beam(navy,[s*1.06,.53,-.42],[s*.57,3.12,0],.068);
              beam(gold,[s*1.06,.53,.74],[s*.57,3.12,0],.048);
            }
          }
          beam(brass,[-.72,.887,.43],[.72,.887,.43],.052);
          for(const s of sides){
            beam(coat,[s*.068,.889,.43],[s*.65,.889,.43],.07);
            beam(brass,[s*.733,.611,-long+.181],[0,.294,-long-.027],.054);
          }
          if(id==='wing')box(iron,0,3.05,0,1.42,.22,.68);
          else{
            // The local right of each orbit car faces the sliding collar.
            beam(navy,[.62,.08,0],[6.91,.08,0],.18,.24);
            beam(gold,[1.34,.08,0],[6.5,.85,0],.071);
            shape('ball',brass,5.75,.11,0,.24);
          }
        }else carriageEnds(id,coat,long,door);
      }
      if(id!=='bloom')seats.forEach(({x,y,z},i)=>bench(rings,coat,x,y,z,i>0,id==='cups',door));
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

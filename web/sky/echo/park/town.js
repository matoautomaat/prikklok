import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,hypot,sides} from './kit.js';
import {street,districts,visits,stations,ring,byId,walk,ramps,dist,TAU} from '../../places/park.js';
export function town(X,K){
  const {box,post,shape,band,beam,lamp,tree,tower,sign}=K,{C}=X, zh=X.lang==='zh',word=g=>zh?g.zh:g.nl;
  const shopPaint=[0xe68c5c,0x68b6a2,0xe7b864,0xda6870,0x6daebf], tile=[teal,red,navy,0x36659a];
  const plots=C.park;
  for(const {pts,w} of plots.routes){
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z,L=hypot(dx,dz),a=Math.atan2(dx,dz);
      if(!L)continue;
      if(w!==14)box(0xe6bf8c,(x+u)/2,-.051,(z+v)/2,w,.12,L+.9,a);
      band(116,()=>{for(let j=0;j<L;j+=9){
        const len=Math.min(9,L-j),xx=x+dx*(j+len/2)/L,zz=z+dz*(j+len/2)/L;
        for(const s of sides){
          box(cream,xx+s*cos(a)*(w/2-.14),.036,zz-s*sin(a)*(w/2-.14),.25,.06,len-.02,a);
          if(L>65&&w<10&&visits.every(g=>hypot(g.x-xx,g.z-zz)>8)&&j%27===0&&s===1)lamp(xx+cos(a)*(w/2+.5),zz-sin(a)*(w/2+.5),2.6);
        }
      }});
    }
  }
  // The far shore stays legible when the smaller attractions are culled.
  // Three low-poly features per grove. Keep the centre of every path clear.
  const clearance=(x,z)=>plots.routes.every(({pts,w})=>pts.slice(1).every(([u,v],i)=>{
    const [a,b]=pts[i],dx=u-a,dz=v-b;
    const k=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    return hypot(x-a-k*dx,z-b-k*dz)>w/2+7;
  }));
  band(0,()=>{
    for(let i=0;i<64;i++){
      const a=i*TAU/64,x=355*sin(a),z=266*cos(a);
      if(Math.abs(x)<44)continue;
      const h=12+7*sin(17*a),c=x<0?(z>0?0xc37850:0x336a77):(z>0?0x656c9a:0xb26e86);
      // The western bend of Glowriver runs under the railway. Keep the
      // shoreline rocks behind the cave, including the camera's outside arc.
      const shore=x< -160&&x> -260&&z< -150?z-28:z;
      shape('fruit',c,x,1,shore,17,h,14,a);
      shape('fruit',c,x+8,1,shore+6,11,h*.72,9);
    }
    for(let i=0;i<85;i++){
      const x=269*sin(i*1.83),z=205*cos(i*2.7);
      if(hypot(x,z)<52||Math.abs(x)<42&&z>65||!clearance(x,z))continue;
      if(x< -126||x>83&&z< -92||x>130&&z>0)continue;
      const h=4+2.6*cos(i*.7),col=z<0?(x>0?0xf08e9b:0x498c82):0x78a252;
      shape('fruit',0x648f55,x,.12,z,6,.86,5);
      post(wood,x,h*.49,z,.31,h);
      shape('fruit',col,x,h,z,3.8,h*.74,3.84);
      shape('fruit',col,x-2,h-.8,z+1,2.61,2.16,2.73);
    }
  });
  for(const [,,x,z,c] of districts){
    post(0xebc99e,x,-.06,z,18,.16);post(0xe0a772,x,.019,z,10,.025);post(cream,x,.032,z,9.4,.02);
    for(let i=0;i<12;i++){
      const a=i*PI/6;box(c,x+sin(a)*5,.048,z+cos(a)*5,.63,.016,5.8,a);
      if(i%3!==0)lamp(x+sin(a)*15,z+cos(a)*15);
    }
    for(const s of sides){
      const u=x+s*11;
      box(wood,u,.53,z+9,3,.18,.72);box(wood,u,.92,z+9.32,3,.77,.13);
      for(const b of sides)box(navy,u+b,.23,z+9,.2,.46,.6);
    }
  }
  for(const {x,z,c,food} of plots.stands){
    band(0,()=>{
      box(cream,x,1.6,z,5,3.2,4);shape('roof',c,x,3.82,z,4.1,1.8,3.4);
    });
    box(wood,x,1.57,z+2,4,1.9,.12);box(gold,x,.99,z+2.2,4.6,.18,.6);
    sign(food?(zh?'点心':'Bonbons'):'WC',x,2.63,z+2.21,3.3);
  }
  for(const [x,z,i,s] of street){
    const paint=shopPaint[(i+(s>0?2:0))%5],roof=tile[(i+1+(s>0?1:0))%4],h=6.9+i%3*.65;
    box(paint,x,h/2,z,9,h,10);
    box(roof,x,h+.87,z,9.8,1.78,10.6);box(gold,x,h+1.79,z,9.3,.16,10.3);
    if(i%3===0)tower(x-2*s,z+2,.98,roof);
    band(115,()=>{
      const front=x-s*4.6;
      for(const y of [.39,3.8,h])box(cream,x,y,z,9.65,.43,10.45);
      for(const q of [-4.6,-1.55,1.55,4.6])box(cream,front,1.95,z+q,.46,3.9,.32);
      for(const d of [-3.1,0,3.1]){
        for(const y of [1.71,5.47]){
          box(wood,front,y,z+d,.23,2.48,2.51);
          box(y<3?0xffbe6d:navy,front-.14*s,y,z+d,.15,2.11,2.16);
          for(const j of [-.97,0,.97])box(cream,front-.25*s,y,z+d+j,.13,2.15,.095);
          box(cream,front-.26*s,y+.39,z+d,.14,.12,2.1);
        }
        box(roof,front-.21*s,4.35,z+d,.66,.29,2.63);
        for(let j=-2;j<=2;j++)shape('fruit',j%2?pink:0x559857,front-.45*s,4.64,z+d+j*.48,.29,.26,.34);
      }
      for(let j=-7;j<=7;j++){
        const c=j%2?cream:roof;
        box(c,front-s*.86,3.28,z+j*.64,2.1,.16,.65,0,0,s*.3);
        shape('ball',c,front-1.82*s,2.95,z+j*.64,.12,.27,.325);
      }
      if(i%2===0)sign(['Praline','Brioche','Bonbon','Miel','Cacao'][i%5],front-.6*s,3.93,z,3.4,-s*PI/2);

      for(let m=0;m<3;m++)box(0xb67558,s*(6.5+.58*m),.046,z,.08,.05,10.94);
    });
  }
  // The crossing forms a deep arch without an overhead collision across the camera.
  for(const z of [304,246,94]){
    for(const s of sides){
      if(z===246){
        // The railway crosses the arch at 10 m. Its piers end below the deck.
        post(cream,s*7.9,4.4,z,2.2,8.8);
        for(const y of [.4,6.1,8.6])post(gold,s*7.9,y,z,2.36,.32);
        post(red,s*7.9,7.36,z,2.22,2.2);
      }else tower(s*7.9,z,1.1,teal);
      for(let j=0;j<6;j++){
        const a=j*PI/12,b=a+PI/12;
        beam(j%2?gold:cream,[s*7*cos(a),4.4+4.4*sin(a),z],[s*7*cos(b),4.4+4.4*sin(b),z],.47);
      }
      for(const dx of [11,16,21])tree(dx*s,z+3,1.45,dx===16?0xed8956:0x4fa579);
    }
    sign(z===304?word({nl:'Disney Park',zh:'迪士尼乐园'}):z===246?word(byId.rail):word({nl:'Skybell Plaza',zh:'天铃广场'}),0,7.23,z+.62,8.4);
    for(let i=-5;i<=5;i++){const y=4.8+.047*i*i;shape('ball',i%2?red:glow,i*1.12,y,z+.03,.25,.35,.25);if(i<5)beam(wood,[i*1.12,y,z],[(i+1)*1.12,4.8+.047*(i+1)**2,z],.04);}
  }
  band(140,()=>{for(let i=0;i<72;i++){
    const a=TAU*i/72;const [x,z]=ring(i/72,-32);
    if(i&&i!==36)tree(x,z,1.7+.83*sin(i*8),[0x4f9767,0x84b755,0xf29454][i%3]);
    const q=j=>[426*sin(j),1.2,304*cos(j)];
    // Only the ferry lane is open. The rails reach the same gap
    // as the two end segments in the physical fence.
    beam(gold,q(i?a:TAU/360),q(i===71?TAU-TAU/360:a+TAU/72),.16);
    if(i)post(wood,426*sin(a),.8,304*cos(a),.21,1.6);
  }
  });
  for(const s of sides)post(wood,426*sin(s*TAU/360),.8,304*cos(TAU/360),.21,1.6);
  for(let i=0;i<144;i++){
    const q=i/144,[x,z]=ring(q),[u,v]=ring(q+1/144),a=Math.atan2(u-x,v-z);
    box(wood,(x+u)/2,9.42,(z+v)/2,2.84,.85,hypot(u-x,v-z)+.2,a);
    for(const s of sides)beam(gold,[x+cos(a)*s,9.95,z-sin(a)*s],[u+cos(a)*s,9.95,v-sin(a)*s],.12);
    if(i%2===1&&hypot(x+225,z+166)>8&&dist({x,z},{x:-195,z:-187})>13)for(const s of sides)beam(teal,[x+cos(a)*s*2,0,z-sin(a)*s*2],[x+cos(a)*s*.71,9.3,z-sin(a)*s*.71],.38);
  }
  for(const g of visits){
    const {x,z,d,seconds}=g,c=districts[d][4];
    if(g.kind==='train'){
      const [u,v]=ring(g.index/8);box(cream,u,9.3,v,14,1.2,8);
      for(const s of sides)post(red,u+s*5.7,5,v+2,.54,10);
      shape('roof',teal,u,14,v,9,2,6);
    }
    const sub=seconds?seconds+' s   /   '+(['forge','cinder','astro'].includes(g.id)?(zh?'刺激':'Snel'):(zh?'舒缓':'Rustig')):'';
    const signX=x+(g.kind==='show'||!seconds?6.75:3.4);
    sign(word(g),signX,2.32,z+.22,4.4,0,sub,c);
    post(wood,signX,.93,z,.13,1.86);post(gold,signX,.3,z,.29,.6);
    post(c,x,.055,z,1.54,.06);post(cream,x,.09,z,1.34,.04);
    shape('gem',c,x,.125,z,.8,.02,1.13);
    if(d>0&&d<5&&g.id!=='rail'){
      const offset=g.id==='wind'?-10:g.kind==='boat'||g.kind==='steer'?12:4;
      tree(x+7.8,z+offset,1.3,d===3?pink:d===1?0xcc7740:0x4b9267);
    }
  }
  for(const {x,z,h,w,b,style} of plots.walls){
    if(style==='stand'||style==='shop')continue;
    box(style==='hedge'?0x397459:style==='root'?0x355d68:cream,x,h/2,z,w,h,b);
    box(style==='hedge'?0x7ab854:gold,x,h,z,w+.14,.26,b+.14);
  }
  for(const id of ['root','survey','lens','meteor','whisper','sky']){
    const {x,z,d}=byId[id],w=id==='whisper'?8:15;
    if(id!=='sky')shape('roof',districts[d][4],x,7.2,z-7,w*.83,3.2,11.4);
    for(const s of sides)for(let j=0;j<3;j++){
      const u=x+s*(w/2-.46),v=z-3-4*j;
      box(navy,u,2.7,v,.4,3.79,2.38);shape('gem',j%2?glow:0x73fff0,u-s*.32,2.8,v,.44,1,.62);
    }
  }
  for(const {x,z,hx,hz,h,slope} of plots.decks){
    const len=slope?hypot(hz*2,h):2*hz;
    box(wood,x,(slope?h/2:h)-.12,z,2*hx,.24,len,0,slope?Math.atan2(h,hz*2):0);
    if(slope||Math.max(hx,hz)>2)for(const s of sides)post(gold,x+(hx<hz?s*hx:0),(slope?h/2:h)+.42,z+(hx<hz?0:s*hz),.09,.92);
  }
  for(const [id,path] of Object.entries(walk)){
    const g=byId[id];
    path.slice(1).forEach(([a,b],i)=>{const x=g.x+a,z=g.z+b,y=ramps[id]||0;
      shape('gem',i%2?glow:0x73fff0,x,y+1,z,.35,.58,.35);post(teal,x,y+.05,z,.9,.09);
    });
  }
  // The observatory is a cluster of revolving brass orbits, fluted walls and
  // tiled cupolas. All five approaches end under the same blue planet.
  const drum=(r,y,h,c)=>post(c,0,y,-5,r,h);
  drum(14,1,2,0xd18c60);drum(13,7,11,cream);drum(14,12.5,.9,gold);drum(12,13.4,1,teal);
  drum(9,18,10,navy);drum(10,23,1.5,gold);
  for(let i=0;i<20;i++){
    const a=i*PI/10,s=sin(a),c=cos(a);
    post(cream,s*9,18,-5+c*9,.52,9.8);
    box(teal,s*12.98,7,-5+c*12.98,3.48,9,.36,a);
    box(i%2?glow:navy,s*13.23,7,-5+c*13.23,2.54,7,.34,a);
    shape('ball',gold,s*13.42,12.96,-5+c*13.42,.34);
    beam(gold,[s*9.8,24,-5+c*9.8],[s*5.4,30,-5+c*5.4],.17);
  }
  for(let i=0;i<36;i++){
    const a=TAU*i/36;
    shape('gem',glow,10*sin(a),23.48,-5+10*cos(a),.28,.6,.28);
    if(i%3===0)shape('gem',glow,9.1*sin(a),18,-5+9.1*cos(a),.54,2.73,.54);
  }
  shape('ball',teal,0,23.3,-5,9.8,9,9.8);drum(3.2,32,1,gold);drum(2.1,33.6,3,cream);
  shape('spike',navy,0,37,-5,3.6,5.9,3.6);drum(.23,41,6,gold);shape('gem',glow,0,44,-5,.8,1.3,.8);
  for(const s of sides){tower(17*s,-4,1.67,navy);tower(11*s,7,1.14,red);tower(24*s,-6,.94,teal);}
  for(let i=0;i<22;i++){
    const a=i*TAU/22;if(Math.abs(sin(a))<.16)continue;
    tree(34*sin(a),33*cos(a),1.37+.49*cos(5*i),i%3===0?pink:0x559b63);
  }
  for(const s of sides)for(let j=0;j<10;j++){lamp(s*6.55,43+j*5.2);}
  return K.model(()=>{
    for(const n of [-1,1])shape('hoop',gold,0,0,0,14,14,14,.36,n*.67,n*.23);
    for(const n of [-1,1])shape('ball',glow,n*14,0,0,.85);
  },0,26,-5);
}

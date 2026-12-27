import {cream,navy,gold,wood,teal,glow,PI,sin,cos,hypot,sides} from './kit.js';
import {S,districts,visits,finale,ring,byId,walk,ramps,TAU} from '../../places/park.js';
import {facades,roof,brass,jade,cinnabar} from './facades.js';
import {palace} from './palace.js';

function railway(K){
  const {box,beam,post,shape,band}=K;
  band(140,()=>{
    const q=a=>[426*S*sin(a),1.2,304*S*cos(a)];
    for(let i=0;i<72;i++){
      const a=i*TAU/72;
      beam(wood,q(i?a:TAU/360),q(i===71?TAU-TAU/360:a+TAU/72),.16);
      if(i)post(wood,426*S*sin(a),.8,304*S*cos(a),.21,1.6);
    }
    for(const s of sides)post(wood,426*S*sin(s*TAU/360),.8,304*S*cos(TAU/360),.21,1.6);
  });
  for(let i=0;i<144;i++){
    const q=i/144,[x,z]=ring(q),[u,v]=ring(q+1/144),a=Math.atan2(u-x,v-z);
    box(wood,(x+u)/2,9.42,(z+v)/2,2.84,.85,hypot(u-x,v-z)+.2,a);
    for(const s of sides)beam(brass,[x+cos(a)*s,9.95,z-sin(a)*s],[u+cos(a)*s,9.95,v-sin(a)*s],.12);
    if(i%2&&hypot(x+225*S,z+166*S)>10&&hypot(x+195*S,z+187*S)>14)for(const s of sides){
      const p=[x+cos(a)*s*1.52,0,z-sin(a)*s*1.52];
      beam(0x375355,p,[x+cos(a)*s*.71,9.3,z-sin(a)*s*.71],.29);
      post(0xb78a69,p[0],.57,p[2],.54,1.14);
    }
  }
  for(const g of visits)if(g.kind==='train'){
    const [x,z]=ring(g.index/8),[u,v]=ring(g.index/8+.0001),a=Math.atan2(z-v,u-x);
    const pos=(i,y,j)=>[x+cos(a)*i+sin(a)*j,y,z+cos(a)*j-sin(a)*i];
    shape('plaster',cream,x,9.2,z,15.2,1.29,8.48,a);
    for(const s of sides)for(const b of sides){
      post(cinnabar,...pos(s*6.41,12.76,b*3.48),.23,6.42);
      post(brass,...pos(s*6.41,10.43,b*3.48),.34,1.21);
      if(g.index){
        post(wood,...pos(s*6.41,4.35,b*3.48),.46,8.7);
        beam(wood,pos(s*6.41,5.46,b*3.48),pos(s*3.34,8.87,b*3.48),.25);
      }
    }
    roof(K,x,16.18,z,9.17,3.8,5.48,jade,a);
  }
}
function plazas(K,plots){
  const {box,post,shape,band,lamp}=K;
  // Split each strip into stone panels of approximately equal unit size.
  // Offset intersections slightly to avoid shimmer at low viewing angles.
  plots.routes.forEach(({pts,w},index)=>{
    if(w===14)return;
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z,L=hypot(dx,dz),a=Math.atan2(dx,dz);
      if(!L)continue;
      const n=Math.ceil(L/8.4);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,xx=x+dx*t,zz=z+dz*t;
        shape('pave',0xfff8ec,xx,-.046+index*.00051,zz,w,.12,L/n+.013,a);
      }
    }
  });
  for(const [,,x,z,c] of districts){
    shape('mosaic',0xffffff,x,.078,z,12,1,12);
    band(78,()=>{for(let i=0;i<24;i++){
      const a=i*PI/12,r=i%2?7.2:4.7;
      shape('gem',i%2?brass:c,x+sin(a)*r,.101,z+cos(a)*r,.5,.015,i%2?.63:1.55,a);
    }});
    for(const s of sides){
      const u=x+s*11;
      lamp(u+s*2.15,z+9);
      box(wood,u,.53,z+9,3,.18,.72);box(wood,u,.92,z+9.32,3,.77,.13);
      for(const b of sides)box(navy,u+b,.23,z+9,.2,.46,.6);
    }
  }
}
export function town(X,K){
  const {box,post,shape,sign}=K,plots=X.C.park,zh=X.lang==='zh',word=g=>zh?g.zh:g.nl;
  plazas(K,plots);facades(X,K);railway(K);
  for(const g of visits){
    const {x,z,d,seconds}=g,c=districts[d][4];
    const sub=seconds?seconds+' s   /   '+(['forge','cinder','astro'].includes(g.id)?(zh?'刺激':'Fast'):(zh?'舒缓':'Gentle')):'';
    const u=x+(g===finale?-6.75:g.kind==='show'||!seconds?6.75:3.64); // the finale's board stands left: the party stage is on the right
    sign(word(g),u,2.24,z+.25,4,0,sub,c);
    post(wood,u,1.31,z,.115,2.62);post(brass,u,.28,z,.23,.56);
    shape('gem',gold,u,2.92,z,.132,.24,.132);
    post(c,x,.131,z,1.54,.06);post(cream,x,.169,z,1.34,.04);
    shape('gem',c,x,.202,z,.8,.02,1.13);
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
  return palace(K,zh);
}

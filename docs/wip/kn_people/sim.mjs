// the whole village without a browser: a stub for the look, the real course, real bodies; and a small painter that draws the posed bodies
import { readFileSync, writeFileSync } from 'fs'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const S='/tmp/claude-0/s/315604982439/scratchpad/kn_people/', K='/home/user/prikklok-kin/web/sky/';
globalThis.fetch=async u=>{const b=readFileSync(fileURLToPath(String(u).startsWith('file:')?u:'file://'+u));return new Response(b);}; globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
globalThis.Image=class{constructor(){this.width=this.height=1024;}set src(v){if(v)setTimeout(()=>this.onload?.(),0);}async decode(){}};
export const THREE=await import(K+'../vendor/three-0.188.0/three-wok.min.js'); const { makeCourse }=await import(K+'places/isles.js'); const { createVillage }=await import(K+'echo/village.js'); const { createNav }=await import(K+'echo/nav.js');
export const C=makeCourse({level:2});
export async function world({hour=.4,weather='clear',at=[1,2.2,13],yaw=Math.PI,tier='medium'}={}){
  const phase=h=>h<.29?'morning':h<.54?'noon':h<.75?'dusk':'night', sky={hour,weather,phase:phase(hour)};
  const mat=()=>new THREE.MeshBasicMaterial(); const look={tier,toon:mat,shades:new Set(),outline:null,isWaiting:false,glsl:{uniforms:{},pars:'',end:''},U:{rain:{value:0},wind:{value:{x:.55,y:.8}},night:{value:0}}};
  const cam=new THREE.PerspectiveCamera(50,390/844,.1,400), me={x:at[0],y:at[1],z:at[2],yaw,vx:0,vz:0}, scene=new THREE.Scene(), X={}, p={x:at[0],y:at[1],z:at[2],vx:0,vz:0};
  const w={look,camera:cam,scene,fx:{burst(){}}}; const eye=(x,y,z,a,b,c)=>{cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.updateMatrixWorld();};
  eye(at[0]-Math.sin(yaw)*6,at[1]+2.6,at[2]-Math.cos(yaw)*6,at[0],at[1]+1.2,at[2]); const V=await createVillage({w,C,look,me,p,X,sky:()=>sky,resto:()=>null}); let night=hour>.78?1:0;
  const run=(sec,f,dt=1/60)=>{for(let t=0;t<sec;t+=dt){f?.(t,dt);V.update(dt,cam,night);}};
  return {V,cam,me,X,p,sky,eye,run,look,setNight:n=>night=n,nav:createNav(C)};
}
const tex=readFileSync(S+'tex.raw');
// paint(V, view) -> pixels; view: {eye, to, w, h, fov, only}
export function paint(V,{eye,to,w=300,h=400,fov=30,only=null,ground=true,scenery=true}){
  const B=V.B, geo=B.mesh.geometry, pos=geo.attributes.position, uv=geo.attributes.uv, col=geo.attributes.color, sk=geo.attributes.skinIndex, wt=geo.attributes.skinWeight, M=B.mesh.skeleton.boneMatrices, idx=B.idx;
  const img=new Uint8Array(w*h*3), zb=new Float32Array(w*h).fill(1e9), sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);}, crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const f=nrm(sub(to,eye)), r=nrm(crs(f,[0,1,0])), u=crs(r,f), k=h/2/Math.tan(fov*Math.PI/360); const L=nrm([.5,.8,.35]);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*w+i)*3;const dx=(i-w/2)/k,dy=(h/2-j)/k,d=[0,1,2].map(q=>f[q]+r[q]*dx+u[q]*dy);const sk_=d[1]>0;let c=sk_?[190,215,228]:[142,176,110];if(!sk_&&ground!=null){const t=(to[1]-(typeof ground==='number'?0:0)-eye[1]);}img[o]=c[0];img[o+1]=c[1];img[o+2]=c[2];}
  const proj=p=>{const d=sub(p,eye),z=dot(d,f);return [w/2+dot(d,r)/z*k,h/2-dot(d,u)/z*k,z];};
  const lin=c=>Math.pow(c,1/2.2)*255;
  const tri=(A,B_,C_,ca,cb,cc,n,tx)=>{const a=proj(A),b=proj(B_),c=proj(C_);if(a[2]<.05||b[2]<.05||c[2]<.05)return;const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));const D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(D>=0&&!tx?.both)return;if(Math.abs(D)<1e-9)return;const lit=.62+.38*Math.max(0,dot(n,L))+.12*n[1];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5-a[0],py=y+.5-a[1],s=(px*(c[1]-a[1])-py*(c[0]-a[0]))/D,t=((b[0]-a[0])*py-(b[1]-a[1])*px)/D;if(s<-.001||t<-.001||s+t>1.001)continue;const z=a[2]+(b[2]-a[2])*s+(c[2]-a[2])*t,o=y*w+x;if(z>=zb[o])continue;zb[o]=z;let R=[0,1,2].map(q=>ca[q]+(cb[q]-ca[q])*s+(cc[q]-ca[q])*t);if(tx&&tx.a){const U=tx.a[0]+(tx.b[0]-tx.a[0])*s+(tx.c[0]-tx.a[0])*t,W=tx.a[1]+(tx.b[1]-tx.a[1])*s+(tx.c[1]-tx.a[1])*t,q=(Math.min(1023,Math.max(0,W*1024|0))*1024+Math.min(1023,Math.max(0,U*1024|0)))*3;R=R.map((v,i)=>v*Math.pow(tex[q+i]/255,2.2));}for(let q=0;q<3;q++)img[o*3+q]=Math.min(255,lin(Math.max(0,R[q]))*lit);}};
  const vert=i=>{const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),o=[0,0,0];let W=0;for(let j=0;j<4;j++){const g=wt.getComponent(i,j);if(!g)continue;W+=g;const m=sk.getComponent(i,j)*16;o[0]+=g*(M[m]*x+M[m+4]*y+M[m+8]*z+M[m+12]);o[1]+=g*(M[m+1]*x+M[m+5]*y+M[m+9]*z+M[m+13]);o[2]+=g*(M[m+2]*x+M[m+6]*y+M[m+10]*z+M[m+14]);}return o.map(v=>v/(W||1));};
  const flatground=(y,x0,z0)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=(i+.5-w/2)/k,dy=(h/2-j-.5)/k,d=[0,1,2].map(q=>f[q]+r[q]*dx+u[q]*dy);if(d[1]>=-.001)continue;const t=(y-eye[1])/d[1];if(t<=0)continue;const z=t,o=j*w+i;if(z<zb[o]){zb[o]=z;const gx=eye[0]+d[0]*t,gz=eye[2]+d[2]*t,ch=(Math.floor(gx*2)+Math.floor(gz*2))&1;img[o*3]=138+ch*8;img[o*3+1]=172+ch*8;img[o*3+2]=108+ch*8;}}};
  if(typeof ground==='number')flatground(ground);
  const done=new Map(); let nt=0;
  for(const P of B.all){if(!P.on||(only&&!only.includes(P.r.id)))continue; const rng=[P.full,...P.own.filter(e=>e.at).map(e=>e.full)]; for(const [a,n] of rng)for(let i=a;i<a+n;i+=3){nt++;const t=[idx[i],idx[i+1],idx[i+2]],v=t.map(q=>{let e=done.get(q);if(!e)done.set(q,e=vert(q));return e;}),n_=crs(sub(v[1],v[0]),sub(v[2],v[0]));if(Math.hypot(...n_)<1e-12)continue;const c=t.map(q=>[col.getX(q),col.getY(q),col.getZ(q)]),e=t.map(q=>[uv.getX(q),uv.getY(q)]);tri(...v,...c,nrm(n_),{a:e[0],b:e[1],c:e[2]});}}
  if(scenery){const s=B.group.children.find(o=>o.name==='village things'),g=s.geometry,P=g.attributes.position.array,Cc=g.attributes.color.array,I=g.index.array;for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]],v=t.map(q=>[P[q*3],P[q*3+1],P[q*3+2]]);if(Math.hypot(v[0][0]-to[0],v[0][2]-to[2])>12)continue;const n_=crs(sub(v[1],v[0]),sub(v[2],v[0]));if(Math.hypot(...n_)<1e-12)continue;tri(...v,...t.map(q=>[Cc[q*3],Cc[q*3+1],Cc[q*3+2]]),nrm(n_),null);}}
  return {w,h,img};
}
export function sheet(list,cols,out){const w=Math.max(...list.map(l=>l.w)),h=Math.max(...list.map(l=>l.h)),rows=Math.ceil(list.length/cols),W=w*cols,Hh=h*rows,b=Buffer.alloc(W*Hh*3,255);list.forEach((l,i)=>{const X=(i%cols)*w,Y=Math.floor(i/cols)*h;for(let y=0;y<l.h;y++)Buffer.from(l.img.buffer,y*l.w*3,l.w*3).copy(b,((Y+y)*W+X)*3);});writeFileSync(out+'.ppm',`P6 ${W} ${Hh} 255\n`);writeFileSync(out+'.ppm',b,{flag:'a'});execFileSync(S+'../blend/bin/python',['-c',`from PIL import Image; Image.open('${out}.ppm').save('${out}',quality=88)`]);execFileSync('rm',[out+'.ppm']);}
// somebody, seen from his own side: angle 0 = from the front
export const shot=(V,id,o={})=>{const P=V.by[id].P,a=P.yaw+(o.a??.6),d=o.d??4.2,H=(o.high??1.0),c=[P.x+(o.dx||0),P.y+(o.mid??.75),P.z+(o.dz||0)];return paint(V,{eye:[c[0]+Math.sin(a)*d,c[1]+H,c[2]+Math.cos(a)*d],to:c,w:o.w??220,h:o.h??260,fov:o.fov??28,only:o.only,ground:P.y});};

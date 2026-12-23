import { makeCourse } from '/home/user/prikklok-kin/web/sky/places/isles.js';
import { createNav } from '/home/user/prikklok-kin/web/sky/echo/nav.js';
import { writeFileSync } from 'fs';
const [x0,x1,z0,z1,k,out]=process.argv.slice(2).map((v,i)=>i<5?+v:v); const C=makeCourse({level:2}),N=createNav(C);
const W=Math.round((x1-x0)*k),H=Math.round((z1-z0)*k),b=Buffer.alloc(W*H*3);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+(i+.5)/k,z=z0+(j+.5)/k;let y=N.floor(x,z,12);const o=(j*W+i)*3;let c=[30,40,70];if(y>-1e8){const f=N.free(x,y,z,.3);const h=Math.max(0,Math.min(1,(y+4)/14));c=f?[60+h*160,140+h*90,70+h*90]:[150,70,60];if(Math.abs(Math.round(x/10)*10-x)<.06||Math.abs(Math.round(z/10)*10-z)<.06)c=c.map(v=>v*.7);}
 b[o]=c[0];b[o+1]=c[1];b[o+2]=c[2];}
const dot=(x,z,r,c)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const u=Math.round((x-x0)*k)+i,v=Math.round((z-z0)*k)+j;if(u<0||v<0||u>=W||v>=H)continue;const o=(v*W+u)*3;b[o]=c[0];b[o+1]=c[1];b[o+2]=c[2];}};
for(const t of C.trails)for(let i=1;i<t.pts.length;i++){const[a,,p]=t.pts[i-1],[q,,r]=t.pts[i];const n=Math.ceil(Math.hypot(q-a,r-p)*k/2);for(let s=0;s<=n;s++)dot(a+(q-a)*s/n,p+(r-p)*s/n,0,[255,240,120]);}
for(const h of C.homes)dot(h.x,h.z,2,[250,60,220]);for(const h of C.stones)dot(h.x,h.z,2,[60,60,255]);for(const h of C.wonders)dot(h.x,h.z,2,[60,230,255]);for(const h of C.finds)dot(h.x,h.z,1,[255,255,255]);for(const h of C.perches)dot(h.x,h.z,1,[0,0,0]);
writeFileSync('m.ppm',`P6 ${W} ${H} 255\n`);writeFileSync('m.ppm',b,{flag:'a'});

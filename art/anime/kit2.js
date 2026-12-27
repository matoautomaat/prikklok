// own drawing kit for the close-up: guide-curve hair, tapered strokes, fur, crystals. All shapes from numbers, no pictures.
const TAU=Math.PI*2,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),rgb=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const mix=(a,b,t)=>{a=typeof a=='string'?hex(a):a;b=typeof b=='string'?hex(b):b;return[0,1,2].map(i=>lp(a[i],b[i],t))};
const ramp=(cs,t)=>{t=cl(t)*(cs.length-1);const i=Math.min(cs.length-2,Math.floor(t));return mix(cs[i],cs[i+1],t-i)};
const P=s=>Array.isArray(s)?s:s.trim().split(/\s+/).map(q=>q.split(',').map(Number));
// Catmull-Rom sampled to n+1 points
const cur=(s,n=40,closed)=>{const p=P(s),m=p.length,o=[],N=closed?m:m-1,G=i=>closed?p[(i+m)%m]:p[cl(i,0,m-1)];
 for(let k=0;k<=n;k++){const f=k/n*N,i=Math.min(N-1,Math.floor(f)),t=f-i,a=G(i-1),b=G(i),c=G(i+1),d=G(i+2);
  o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}return o};
const path=(g,q)=>{g.beginPath();for(let i=0;i<q.length;i++)i?g.lineTo(q[i][0],q[i][1]):g.moveTo(q[i][0],q[i][1])};
const fill=(g,s,c,n=60)=>{const q=typeof s=='string'?cur(s,n,true):s;path(g,q);g.closePath();g.fillStyle=c;g.fill();return q};
const poly=(g,s,c)=>{path(g,P(s));g.closePath();g.fillStyle=c;g.fill()};
const clip=(g,q,f)=>{g.save();path(g,q);g.closePath();g.clip();f();g.restore()};
// tapered stroke, prof(u)->0..1
const st=(g,s,w,c,a=.15,b=.35,n=26,e0=0,e1=0)=>{const q=typeof s=='string'?cur(s,n):s,m=q.length,L=[],R=[];
 for(let i=0;i<m;i++){const A=q[Math.max(0,i-1)],B=q[Math.min(m-1,i+1)],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,u=i/(m-1);
  const k=w/2*Math.min(1,a?e0+(1-e0)*u/a:1,b?e1+(1-e1)*(1-u)/b:1);L.push([q[i][0]-dy/l*k,q[i][1]+dx/l*k]);R.push([q[i][0]+dy/l*k,q[i][1]-dx/l*k])}
 path(g,L.concat(R.reverse()));g.closePath();g.fillStyle=c;g.fill()};
const lin=(g,x0,y0,x1,y1,...s)=>{const a=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([t,c])=>a.addColorStop(t,c));return a};
const rad=(g,x,y,r,...s)=>{const a=g.createRadialGradient(x,y,0,x,y,r);s.forEach(([t,c])=>a.addColorStop(t,c));return a};
const blob=(g,x,y,rx,ry,c,a,rot=0)=>{g.save();g.translate(x,y);g.rotate(rot);g.scale(rx,ry);g.fillStyle=rad(g,0,0,1,[0,rgb(c,a)],[.5,rgb(c,a*.55)],[1,rgb(c,0)]);g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore()};
// guides -> curve at v (0..1 across the mass)
const mass=(Gs,n=34)=>{const C=Gs.map(s=>typeof s=="string"?cur(s,n):s),m=C.length-1;return v=>{const f=cl(v)*m,i=Math.min(m-1,Math.floor(f)),t=f-i;return C[i].map((p,k)=>[lp(p[0],C[i+1][k][0],t),lp(p[1],C[i+1][k][1],t)])}};
// travelling wave root->tip, perpendicular to the lock. T in frames
const wave=(q,T,o)=>{const m=q.length;if(!o.amp)return q;return q.map((p,i)=>{const u=i/(m-1),a=q[Math.max(0,i-1)],b=q[Math.min(m-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
 const s=cl((u-(o.u0||0))/(1-(o.u0||0))),d=o.amp*Math.pow(s,o.pw||1.4)*(Math.sin(TAU*(T/(o.P||24)-(o.k||.55)*s)+(o.ph||0))+.35*Math.sin(TAU*(T/((o.P||24)*.61)-(o.k||.55)*1.9*s)+(o.ph||0)*1.7));return[p[0]-dy/l*d,p[1]+dx/l*d]})};
const sub=(q,a,b)=>{const m=q.length-1,o=[],n=Math.max(6,Math.round((b-a)*m));for(let k=0;k<=n;k++){const f=cl(lp(a,b,k/n))*m,i=Math.min(m-1,Math.floor(f)),t=f-i;o.push([lp(q[i][0],q[i+1][0],t),lp(q[i][1],q[i+1][1],t)])}return o};
const noise1=seed=>{const r=rng(seed),a=Array.from({length:64},r);return x=>{x=(x%64+64)%64;const i=Math.floor(x),t=x-i;return lp(a[i],a[(i+1)%64],t*t*(3-2*t))}};
// one head of hair. pal(t, x, y)->rgb ; o: seed, wide, mid, thin, w, amp, P, tone(u,v), shine:[u,len,strength]
const hair=(g,Gs,T,pal,o)=>{const M=mass(Gs,o.n||34),r=rng(o.seed),nz=noise1(o.seed+7),W=v=>({amp:o.amp||0,P:o.P||24,k:o.k,pw:o.pw,u0:o.u0,ph:(o.ph||0)+v*(o.dv??2.2)}),at=(v,j=0,dp=0)=>{const w=W(v);w.ph+=dp;w.amp*=1+j;return wave(M(v),T,w)};
 const cAt=(q,u)=>q[Math.min(q.length-1,Math.round(u*(q.length-1)))];
 const col=(t,q,u=.4)=>{const p=cAt(q,u);return rgb(pal(t,p[0],p[1]))};
 if(o.base!==false){const a=at(0),b=at(1),N=10,e=[];for(let i=1;i<N;i++){const q=at(i/N);e.push(cAt(q,o.fillTo||1))}const cut=o.fillTo||1,A=sub(a,0,cut),B=sub(b,0,cut);const rt=[];for(let i=N-1;i>0;i--)rt.push(at(i/N)[0]);
  path(g,A.concat(e,B.reverse(),rt));g.closePath();const p0=cAt(a,.1),p1=cAt(a,.9),c0=pal(o.b0??.3,p0[0],p0[1]),c1=pal(o.b1??.3,p1[0],p1[1]);g.fillStyle=lin(g,p0[0],p0[1],p1[0],p1[1],[0,rgb(c0)],[1,rgb(c1)]);g.fill()}
 const tone=o.tone||(()=>0);
 const go=(n,w,lo,hi,al,tp)=>{const L=[];for(let i=0;i<n;i++){const v=(i+.15+.7*r())/n;L.push([v,r(),r(),r(),r(),r()])}
  if(tp)L.sort((a,b)=>a[1]-b[1]);
  for(const[v,a,b,c,d,e]of L){const q=at(v,(a-.5)*.25,(b-.5)*.5),u0=(o.st??.0)+c*(o.sj??.12),u1=1-d*d*(o.ej??.35);const z=sub(q,u0,Math.max(u0+.15,u1));
   const t=lp(lo,hi,nz(v*(o.clump||7))*.74+e*.26)+tone(v);st(g,z,w*(.55+.9*a),al<1?col(t,q).replace(/,1\)$/,`,${al})`):col(t,q),o.ta??.18,o.tb??.7)}};
 const w=o.w||26;go(o.wide||18,w*1.7,.22,.72,1,1);go(o.mid||26,w*.85,.3,.86,1,1);go((o.mid2||22)*.6|0,w*.4,.12,.95,1,1);
 // shine: torn band of teeth across the locks
 for(const S of o.shine||[]){const n=S[3]||50;for(let i=0;i<n;i++){const v=(i+r())/n,q=at(v),ln=S[1]*(.35+r()*.9)*(.35+nz(v*21+S[0]*9)*1.1),c=S[0]+(nz(v*5+3)-.5)*.2;const z=sub(q,cl(c-ln*.45),cl(c+ln*.55));st(g,z,w*(.2+.42*r()),col(S[2],q,c),.4,.5)}}
 go((o.thin||26)*.5|0,o.tw||2.8,.02,.2,.7,1);go(o.lite||14,2.4,.9,1.1,.9,1)};
// fur clump edge / field
const fur=(g,pts,dir,len,w,col,r)=>{for(const[x,y,k]of pts){const a=dir(x,y)+(r()-.5)*.9,l=len*(.6+.8*r()),b=(r()-.5)*.9;st(g,cur([[x,y],[x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5],[x+Math.cos(a+b)*l,y+Math.sin(a+b)*l]],8),w*(.6+.8*r()),col(x,y,r),.0,.95,8)}};
// ice crystal from base centre to tip
const ice=(g,x,y,a,len,w,sun=.5,r=rng(1))=>{g.save();g.translate(x,y);g.rotate(a);const s=[[-w*.32,0],[-w*.5,-len*.28],[0,-len],[w*.5,-len*.3],[w*.3,0]];
 path(g,s);g.closePath();g.fillStyle=lin(g,-w*.5,0,w*.5,-len*.6,[0,'#7d93cf'],[.5,'#a9bce8'],[1,'#dcd6ec']);g.fill();
 poly(g,[[-w*.32,0],[-w*.5,-len*.28],[0,-len],[-w*.08,-len*.24],[-w*.06,0]],'#7f97d6');poly(g,[[w*.08,-len*.2],[0,-len],[w*.5,-len*.3],[w*.3,0]],rgb(mix('#c9d6f6','#ffe9d6',sun)));
 poly(g,[[-w*.08,-len*.24],[0,-len],[w*.08,-len*.2]],'#eef3ff');poly(g,[[-w*.4,-len*.3],[-w*.12,-len*.5],[-w*.2,-len*.2]],'#a8c1f0');
 path(g,s);g.closePath();g.strokeStyle='#5d6aa8';g.lineWidth=2;g.lineJoin='round';g.stroke();st(g,[[w*.42,-len*.32],[w*.2,-len*.66],[0,-len*.98]],3,'#fffaf0',.1,.2);g.restore()};
const gem=(g,x,y,w,h,ph=0)=>{const t=[x,y-h*.38],b=[x,y+h*.62],l=[x-w/2,y],r=[x+w/2,y],c=[x-w*.06,y+h*.03];
 poly(g,[t,l,c],'#a9c3f4');poly(g,[t,r,c],'#f4f7ff');poly(g,[l,b,c],'#6f8ad2');poly(g,[r,b,c],'#cfd8f8');poly(g,[c,[x+w*.18,y+h*.1],[x,y+h*.4]],'#ffe6d8');
 path(g,[t,r,b,l]);g.closePath();g.strokeStyle='#59639f';g.lineWidth=2.2;g.lineJoin='round';g.stroke();st(g,[t,[lp(t[0],r[0],.5),lp(t[1],r[1],.5)],r],2.6,'#fff',.1,.1)};

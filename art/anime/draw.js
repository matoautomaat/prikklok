// Cel drawing kit: every form is a closed curve filled flat, shaded with hard-edged clipped shapes, lined with tapered strokes.
// Works on any CanvasRenderingContext2D. Coordinates are pixels of the 1920x1080 frame.
const K={lw:1};
// "x,y x,y! x,y" : smooth curve through the points; ! = sharp corner
K.pts=s=>Array.isArray(s)?s:s.trim().split(/\s+/).map(q=>{const c=q.endsWith('!');const[a,b]=q.replace('!','').split(',').map(Number);return{x:a,y:b,c}});
K.curve=(s,closed)=>{const p=K.pts(s),n=p.length,out=[];const g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
 for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
  const t1=b.c?{x:0,y:0}:{x:(c.x-a.x)/6,y:(c.y-a.y)/6},t2=c.c?{x:0,y:0}:{x:(d.x-b.x)/6,y:(d.y-b.y)/6};
  const L=Math.hypot(c.x-b.x,c.y-b.y),m=Math.max(2,Math.ceil(L/5));
  for(let k=0;k<m;k++){const t=k/m,u=1-t,x1=b.x+t1.x,y1=b.y+t1.y,x2=c.x-t2.x,y2=c.y-t2.y;
   out.push([u*u*u*b.x+3*u*u*t*x1+3*u*t*t*x2+t*t*t*c.x,u*u*u*b.y+3*u*u*t*y1+3*u*t*t*y2+t*t*t*c.y])}}
 if(!closed)out.push([p[n-1].x,p[n-1].y]);return out};
K.path=(g,q)=>{g.beginPath();q.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.closePath()};
// tapered line: w = full width in px, taper: [start,end] 0..1 thickness at the ends
K.line=(g,s,w,col,taper=[.25,.2])=>{const q=Array.isArray(s)&&Array.isArray(s[0])?s:K.curve(s,false),n=q.length;if(n<2)return;const l=[],r=[];
 for(let i=0;i<n;i++){const a=q[Math.max(0,i-1)],b=q[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,t=i/(n-1);
  const e=Math.min(1,taper[0]+(1-taper[0])*t/.18,taper[1]+(1-taper[1])*(1-t)/.28),h=w*K.lw*e/2;l.push([q[i][0]-dy/L*h,q[i][1]+dx/L*h]);r.push([q[i][0]+dy/L*h,q[i][1]-dx/L*h])}
 g.fillStyle=col;K.path(g,l.concat(r.reverse()));g.fill()};
// closed form: fill, inside() draws clipped to it, then outline
K.form=(g,s,o)=>{const q=Array.isArray(s)&&Array.isArray(s[0])?s:K.curve(s,true);g.fillStyle=o.fill;K.path(g,q);g.fill();
 if(o.inside){g.save();K.path(g,q);g.clip();o.inside(g,q);g.restore()}
 if(o.line){g.strokeStyle=o.line;g.lineWidth=(o.w||2.6)*K.lw;g.lineJoin='round';K.path(g,q);g.stroke()}return q};
K.fill=(g,s,c)=>{g.fillStyle=c;K.path(g,Array.isArray(s)&&Array.isArray(s[0])?s:K.curve(s,true));g.fill()};
K.lin=(g,x0,y0,x1,y1,...st)=>{const a=g.createLinearGradient(x0,y0,x1,y1);st.forEach(([t,c])=>a.addColorStop(t,c));return a};
// wind lock: spine points, max width, frame clock f (drawings, not video frames), wave
K.lock=(g,s,w,o)=>{let q=K.curve(s,false);const n=q.length,A=o.amp||0,ph=o.ph||0,T=o.period||8,wl=o.waves||1.1;
 q=q.map((p,i)=>{const u=i/(n-1),a=q[Math.max(0,i-1)],b=q[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,d=A*Math.pow(u,1.4)*Math.sin(2*Math.PI*(u*wl-(o.f||0)/T)+ph);return[p[0]-dy/L*d,p[1]+dx/L*d]});
 const side=(k,f0=1)=>q.map((p,i)=>{const u=i/(n-1),a=q[Math.max(0,i-1)],b=q[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,
   r=o.root??.55, wd=w/2*((r+(1-r)*Math.min(1,u/.35))*(u<.35?1:Math.pow(1-(u-.35)/.65,o.tip??1.2)))*k*f0;return[p[0]-dy/L*wd,p[1]+dx/L*wd]});
 const l=side(1),r=side(-1),form=l.concat([...r].reverse());K.fill(g,form,o.fill);
 // shade: lower edge band with a hard edge, wider toward the tip
 const m=q.map((p,i)=>{const u=i/(n-1),e=(o.shade??.35)-(.9*u*u);return[p[0]+(l[i][0]-p[0])*e,p[1]+(l[i][1]-p[1])*e]});
 if(o.shadow){K.fill(g,(o.flip?r:l).concat([...(o.flip?q.map((p,i)=>[2*p[0]-m[i][0],2*p[1]-m[i][1]]):m)].reverse()),o.shadow)}
 if(o.line){K.line(g,l,o.w||2.6,o.line,[.6,.4]);K.line(g,r,o.w||2.6,o.line,[.6,.4])}
 if(o.inner)for(const k of o.inner){const z=q.map((p,i)=>[p[0]+(l[i][0]-p[0])*k,p[1]+(l[i][1]-p[1])*k]);K.line(g,z.slice(Math.floor(n*.12),Math.floor(n*(.62+.2*Math.abs(k)))),(o.w||2.6)*.75,o.line,[0,0])}
 return{q,l,r}};
if(typeof module!=='undefined')module.exports=K;

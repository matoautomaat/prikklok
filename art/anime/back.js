// painted background, all from numbers. Sun low, right of her face; castle right of the sun.
const SUN=[1360,640];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const BW=2200,BH=1240,OX=140,OY=80; // margin round the frame
const layer=(fn,blur)=>{const c=mk(BW,BH),g=c.getContext('2d');g.translate(OX,OY);fn(g);if(!blur)return c;const d=mk(BW,BH),h=d.getContext('2d');h.filter=`blur(${blur}px)`;h.drawImage(c,0,0);return d};
function cloud(g,x,y,w,h,seed,C,al=1){const r=rng(seed),nz=noise1(seed+1),D=[],n=Math.round(150*Math.sqrt(w/900));
 for(let i=0;i<n;i++){const u=r()*2-1,top=h*Math.pow(1-u*u,.7)*(.35+.75*nz(u*3.1+9)),k=Math.pow(r(),.6),rr=h*(.05+.12*r())*(1-.4*Math.abs(u))*(1.25-.5*k);D.push([x+u*w/2,y-k*top,rr])}
 D.sort((a,b)=>a[1]-b[1]);const c=mk(BW,BH),q=c.getContext('2d');q.translate(OX,OY);
 for(const[a,b,R]of D){const dx=SUN[0]-a,dy=SUN[1]-b-160,l=Math.hypot(dx,dy)||1,ux=dx/l*.8,uy=-.75+dy/l*.25,hi=(y-b)/h,near=ss(900,100,Math.hypot(dx,dy));
  const t=cl(.35+.55*hi+.3*near),A=ramp(C,cl(t+.22)),B=ramp(C,cl(t-.12)),E=ramp(C,cl(t-.42));
  q.fillStyle=lin(q,a+ux*R,b+uy*R,a-ux*R,b-uy*R,[0,rgb(A)],[.22,rgb(mix(A,B,.6))],[.55,rgb(B)],[1,rgb(E,.0)]);q.beginPath();for(let k=0;k<=24;k++){const f=k/24*TAU,j=1+.05*Math.sin(f*5+a);q.lineTo(a+Math.cos(f)*R*1.35*j,b+Math.sin(f)*R*j)}q.fill()}
 q.globalCompositeOperation='destination-over';const e=cur([[x-w*.52,y+h*.1]].concat(Array.from({length:13},(_,i)=>{const u=(i-6)/6.6;return[x+u*w/2,y-h*Math.pow(1-u*u,.7)*(.35+.75*nz(u*3.1+9))*.8]}),[[x+w*.52,y+h*.1]]),80,true);path(q,e);q.closePath();q.fillStyle=lin(q,0,y-h,0,y,[0,C[2]],[1,C[0]]);q.fill();
 q.globalCompositeOperation='destination-out';q.fillStyle=lin(q,0,y-h*.3,0,y+h*.12,[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,1)']);q.fillRect(-OX,y-h*.3,BW,h*2);g.globalAlpha=al;g.drawImage(c,-OX,-OY);g.globalAlpha=1}
const WARM=['#a48bb6','#c79dba','#e7b1b4','#fccbb0','#ffe7c0'],COOL=['#8f83bd','#a893c4','#c9a5c6','#e6bac4','#f8d2c8'];
function skyA(g){g.fillStyle=lin(g,0,-80,0,860,[0,'#7f86cc'],[.2,'#9a93cf'],[.42,'#c6a4cb'],[.62,'#eab3c0'],[.8,'#fbc4b0'],[1,'#fedaa8']);g.fillRect(-OX,-OY,BW,BH);
 g.fillStyle=rad(g,...SUN,950,[0,'rgba(255,236,186,.95)'],[.12,'rgba(255,222,170,.75)'],[.35,'rgba(255,200,170,.4)'],[1,'rgba(250,190,190,0)']);g.fillRect(-OX,-OY,BW,BH);
 // high streaks
 const r=rng(3);for(let i=0;i<46;i++){const y=-40+r()*430,x=-150+r()*2200,l=250+r()*650,w=8+r()*26;st(g,cur([[x-l/2,y+l*.05],[x,y-6+r()*10],[x+l/2,y-l*.09]],16),w,rgb(mix(['#8d86c4','#dcaec6','#ffd3bd'][i%3],'#ffd9b8',ss(900,0,Math.hypot(x-SUN[0],y-SUN[1]))*.6),.34),.5,.5)}
 g.fillStyle='#fffdf3';g.beginPath();g.arc(...SUN,52,0,TAU);g.fill()}
function cloudsA(g){cloud(g,300,520,900,300,5,COOL);cloud(g,1880,560,760,330,8,WARM);cloud(g,-60,700,900,260,9,COOL);cloud(g,820,740,900,150,12,WARM);cloud(g,1500,760,700,120,14,WARM)}
function sea(g){g.fillStyle=lin(g,0,770,0,1160,[0,'#f7c7b4'],[.08,'#c9a8c8'],[.3,'#8f92cc'],[1,'#5c69ae']);g.fillRect(-OX,772,BW,500);const r=rng(6);
 for(let i=0;i<260;i++){const d=r(),y=776+d*d*380,x=-140+r()*2200,l=(20+120*r())*(.4+d);st(g,[[x-l,y],[x,y-1],[x+l,y]],1.5+5*d,rgb(r()<.5?[120,122,190]:[240,190,190],.4),.5,.5)}
 for(let i=0;i<170;i++){const d=r(),y=774+d*380,s=26+d*150,x=SUN[0]+(r()+r()-1)*s,l=(8+34*r())*(.5+d);st(g,[[x-l,y],[x+l,y]],2+5*d,rgb([255,238,196],.8),.5,.5)}}
// ----- castle of ice, our own towers with lifted roofs
function roof(g,x,y,w,h,o=1){const q=[[-w*.5,-h*.02],[-w*.42,h*.2],[-w*.3,h*.28],[0,h*.34],[w*.3,h*.28],[w*.42,h*.2],[w*.5,-h*.02],[w*.36,h*.06],[w*.2,-h*.18],[w*.12,-h*.62],[0,-h*.66],[-w*.12,-h*.62],[-w*.2,-h*.18],[-w*.36,h*.06]].map(p=>[p[0]+x,p[1]+y]);
 const c=cur(q,70,true);path(g,c);g.closePath();g.fillStyle=lin(g,x-w/2,0,x+w/2,0,[0,'#ffe9d6'],[.22,'#d6d2ee'],[.6,'#8fa2de'],[1,'#6c80c6']);g.fill();
 clip(g,c,()=>{for(let i=-6;i<=6;i++)st(g,cur([[x+i*w*.018,y-h*.6],[x+i*w*.03,y-h*.1],[x+i*w*.075,y+h*.3]],8),2.4,'rgba(84,100,180,.45)',.1,.1);st(g,cur([[x-w*.45,y+h*.2],[x,y+h*.33],[x+w*.45,y+h*.2]],14),h*.13,'#5f72bd',.2,.2)});
 st(g,cur([[x-w*.5,y-h*.04],[x-w*.36,y+h*.05],[x-w*.2,y-h*.18],[x-w*.12,y-h*.62]],14),4,'#fff6e2',.2,.1)}
function body(g,x,y,w,h){g.fillStyle=lin(g,x-w/2,0,x+w/2,0,[0,'#ffe4cf'],[.14,'#cdcdf0'],[.5,'#94abe4'],[1,'#7389cf']);path(g,[[x-w*.5,y],[x-w*.44,y-h],[x+w*.44,y-h],[x+w*.5,y]]);g.closePath();g.fill();
 poly(g,[[x-w*.3,y],[x-w*.1,y-h*.8],[x+w*.05,y]],'rgba(214,226,255,.5)');poly(g,[[x+w*.2,y],[x+w*.34,y-h],[x+w*.42,y]],'rgba(96,116,196,.5)')}
const win=(g,x,y,w,h)=>{const q=cur([[x-w/2,y+h/2],[x-w/2,y-h*.2],[x,y-h/2],[x+w/2,y-h*.2],[x+w/2,y+h/2]],20);path(g,q);g.closePath();g.fillStyle=lin(g,0,y-h/2,0,y+h/2,[0,'#f0a45a'],[1,'#ffe79a']);g.fill();g.strokeStyle='#e8e6fb';g.lineWidth=2.4;g.stroke()};
function tower(g,x,y,w,n,th,sp){let Y=y;for(let i=0;i<n;i++){const k=1-i*.13,ww=w*k,h=th*k;body(g,x,Y,ww,h);for(const d of ww>50?[-.26,0,.26]:[0])win(g,x+d*ww,Y-h*.52,ww*.15+4,h*.42);roof(g,x,Y-h-th*.02,ww*1.95,th*.52*k);Y-=h+th*.18*k}
 st(g,[[x,Y+th*.2],[x,Y-sp]],w*.11,'#e6e4fa',.0,.9);g.fillStyle='#fff6df';g.beginPath();g.arc(x,Y-sp*.35,w*.055,0,TAU);g.fill()}
function castle(g){const X=1640,B=840;
 // ice crags
 const r=rng(21);for(let i=0;i<16;i++){const x=X-250+i*34,h=60+130*r()*(1-Math.abs(i-8)/12);ice(g,x,B+30,(r()-.5)*.35,h+60,54+30*r(),.8*(1-i/15),r)}
 tower(g,X-168,B-20,62,4,70,46);tower(g,X+176,B-20,66,4,76,46);tower(g,X-84,B-150,44,3,58,40);tower(g,X+96,B-160,46,3,62,40);
 body(g,X,B,300,150);for(const d of[-104,-62,62,104])win(g,X+d,B-86,24,58);roof(g,X,B-152,430,86);body(g,X,B-196,190,74);for(const d of[-56,-20,20,56])win(g,X+d,B-232,18,38);roof(g,X,B-270,300,74);
 tower(g,X,B-306,92,4,86,80);
 // gate
 g.fillStyle=rad(g,X,B-40,56,[0,'#fff3b8'],[1,'#f6ac5e']);g.beginPath();g.arc(X,B-52,38,0,TAU);g.fill();g.strokeStyle='#eef0ff';g.lineWidth=9;g.stroke();
 for(let i=0;i<5;i++)st(g,[[X-52-i*8,B+4+i*9],[X+52+i*8,B+4+i*9]],8,i%2?'#aebcea':'#e9e2f4',.02,.02);
}
function cloudsB(g){cloud(g,1560,930,900,170,31,WARM);cloud(g,1980,900,700,220,33,WARM);cloud(g,1180,960,700,130,35,WARM);cloud(g,200,1010,1000,190,37,COOL)}
let LB;const layers=()=>LB||(LB={sky:layer(skyA,3),ca:layer(cloudsA,7),sea:layer(sea,5),castle:layer(castle,3.2),cb:layer(cloudsB,8)});
function feather(g,L,seed,bend=.18,tone=0){const r=rng(seed),C=(t)=>rgb(ramp(['#a99bc6','#d9c9de','#fbe9e2','#fffaf0'],t));
 const sp=u=>[(u-.5)*L,-bend*L*Math.sin(Math.PI*u)*.6],W=u=>L*.15*Math.pow(Math.sin(Math.PI*Math.pow(cl((u-.12)/.9),.72)),.75);
 for(const d of[1,-1]){const e=[];for(let i=0;i<=26;i++){const u=.14+.84*i/26,p=sp(u),w=W(u)*(d>0?1:.68)*(.92+.12*r());e.push([p[0]+w*.35,p[1]+d*w])}const q=[sp(.12)].concat(e,[sp(1)]);for(let i=12;i>0;i--)q.push(sp(.12+.88*i/13));path(g,q);g.closePath();g.fillStyle=C(d>0?.45:.85);g.fill();
  for(let i=0;i<34;i++){const u=.16+.8*i/34,p=sp(u),w=W(u)*(d>0?1:.68);st(g,cur([p,[p[0]+w*.3,p[1]+d*w*.5],[p[0]+w*.62,p[1]+d*w*.98]],6),L*.009,C(d>0?(i%3?.38:.6):(i%3?.95:.75)),.1,.6,6)}}
 for(let i=0;i<14;i++){const u=.06+.12*r(),p=sp(u),a=(r()-.5)*3.4;st(g,cur([p,[p[0]+Math.cos(a)*L*.03,p[1]+Math.sin(a)*L*.05],[p[0]+Math.cos(a)*L*.09,p[1]+Math.sin(a)*L*.09]],6),L*.012,C(.8),0,1,6)}
 st(g,Array.from({length:20},(_,i)=>sp(i/19)),L*.016,'#fffdf4',.1,.5)}

// The altar: a narrow tower of five curved black roofs that stands in the water, a giant stone fox face in its middle, a stair that goes down into the water.
// tower(g, {eye: 0..1, lit: 0..1 candles from below to above, bell: swing}) : middle x = 960, water at y = 800
const BK='#0e0914',GD=['#5a3210','#a3691f','#e0a83e','#ffe7a0'];
function roof(g,y,w,h,o){const x=960,W=w/2,t=W*.50,lift=h*.62; // eave line at y, corners swing up
 const L=cur([[x-t,y-h],[x-t*1.12,y-h*.62],[x-W*.80,y-h*.10],[x-W*1.0,y-lift*.55],[x-W*1.10,y-lift*1.35]],30),mir=q=>q.map(p=>[2*x-p[0],p[1]]);
 const e=cur([[x-W*1.10,y-lift*1.35],[x-W*.98,y-lift*.30],[x-W*.72,y+h*.10],[x,y+h*.20],[x+W*.72,y+h*.10],[x+W*.98,y-lift*.30],[x+W*1.10,y-lift*1.35]],70);
 // under side, seen from below
 const u=cur([[x-W*.98,y-lift*.30],[x-W*.72,y+h*.10],[x,y+h*.20],[x+W*.72,y+h*.10],[x+W*.98,y-lift*.30]],50),un=u.concat([[x+o.b/2+8,y+h*.62],[x-o.b/2-8,y+h*.62]]);
 path(g,un);g.closePath();g.fillStyle=lin(g,0,y-h*.2,0,y+h*.62,[0,'#1c0d18'],[1,'#2c1230']);g.fill();
 clip(g,un,()=>{for(let i=-16;i<=16;i++){const a=i/16;st(g,[[x+a*o.b*.5,y+h*.66],[x+a*W*1.0,y-lift*.1+h*.05]],3.2,i%2?'#4a1a2a':'#5d2236',0,0)}if(o.lit>0)blob(g,x,y+h*.75,W*.8,h*.8,[150,80,255],.5*o.lit)});
 const body=L.concat(e,mir(L).reverse());path(g,body);g.closePath();g.fillStyle=lin(g,x-W,0,x+W,0,[0,'#3a1220'],[.22,'#1a0e1c'],[.6,'#0d0913'],[1,'#2b0f1c']);g.fill();
 clip(g,body,()=>{const N=Math.round(w/9);for(let i=-N;i<=N;i++){const a=i/N,q=cur([[x+a*t,y-h],[x+a*(t+(W-t)*.34),y-h*.42],[x+a*W*1.02,y+h*.2-lift*1.2*Math.pow(Math.abs(a),3)]],10);st(g,q,1.9,Math.abs(a)>.62?'#5e2432':'#33203a',.1,.05)}for(let k=1;k<5;k++){const u=k/5,yy=y-h*(1-u)-h*.1*u;st(g,cur([[x-lp(t,W*.86,u*u*.9+.05),yy],[x,yy+h*.16*u],[x+lp(t,W*.86,u*u*.9+.05),yy]],24),1.5,'rgba(120,60,90,.4)',.1,.1)}
  fill(g,[[x-t,y-h],[x+t,y-h],[x+W*.9,y-h*.35],[x-W*.9,y-h*.35]],'rgba(6,3,10,.42)')});
 st(g,e.map(p=>[p[0],p[1]-2]),9,GD[0],.03,.03);st(g,e.map(p=>[p[0],p[1]-4]),4.6,GD[2],.03,.03);st(g,e.map(p=>[p[0],p[1]-7]),1.8,GD[3],.2,.2);
 st(g,L,4,'#8c2a34',.1,.05);st(g,mir(L),4,'#8c2a34',.1,.05);st(g,[[x-t-6,y-h],[x+t+6,y-h]],8,GD[1],0,0);st(g,[[x-t-6,y-h-2],[x+t+6,y-h-2]],3,GD[3],.1,.1);
 for(const s of[-1,1]){const cx=x+s*W*1.10,cy=y-lift*1.35;const c=cur([[cx,cy],[cx+s*9,cy-9],[cx+s*6,cy-20],[cx-s*4,cy-17]],10);st(g,c,6,GD[2],0,.8);
  for(const[a,k]of[[1.0,1],[.985,.7]])if(k==1){const z=.42+w/2600,bx=x+s*W*1.07,by=y-lift*1.10;tinyBell(g,bx,by,z,(o.bell||0)*Math.sin(w*.7+s))}}}
function tinyBell(g,x,y,s,a){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);st(g,[[0,0],[0,20]],3,GD[2],0,0);g.translate(0,20);const q=fill(g,'0,0 13,5 16,24 24,42 0,47 -24,42 -16,24 -13,5',lin(g,-24,0,24,0,[0,'#4a3420'],[.4,'#9a7434'],[.65,'#e9c87c'],[1,'#5f4426']));path(g,q);g.closePath();g.strokeStyle='#26140c';g.lineWidth=3;g.stroke();g.fillStyle='#8a6428';g.beginPath();g.arc(0,52,6,0,TAU);g.fill();g.restore()}
function candle(g,x,y,s,on,f=0){g.fillStyle='#d8c4d4';g.fillRect(x-2.6*s,y-13*s,5.2*s,13*s);g.fillStyle='#8d6f96';g.fillRect(x-2.6*s,y-13*s,1.8*s,13*s);if(on>0){const h=15*s*on*(1+.12*Math.sin(f*1.7+x));fill(g,[[x,y-13*s-h*1.2],[x+3.6*s,y-15*s-h*.25],[x,y-12.5*s],[x-3.6*s,y-15*s-h*.25]],'#c58bff',16);fill(g,[[x,y-13*s-h*.7],[x+1.8*s,y-14*s-h*.1],[x,y-13*s],[x-1.8*s,y-14*s-h*.1]],'#fff0ff',12)}}
// the fox: calm stone, long muzzle, ears up. e = eyes open
function fox(g,x,y,z,e){g.save();g.translate(x,y);g.scale(z,z);const LN='#120a18',M=s=>P(s).map(p=>[-p[0],p[1]]);
 for(const f of[a=>P(a),M]){const q=fill(g,f('-26,-96 -58,-190 -112,-250 -150,-196 -150,-110 -128,-50'),'#574c68');clip(g,q,()=>fill(g,f('-58,-90 -76,-160 -110,-214 -130,-170 -128,-90'),'#2a1c36'));path(g,cur(f('-26,-96 -58,-190 -112,-250 -150,-196 -150,-110 -128,-50'),40));g.strokeStyle=LN;g.lineWidth=4;g.stroke()}
 const F='0,-128 52,-122 104,-96 140,-40 150,30 118,58 80,84 52,130 26,172 0,184 -26,172 -52,130 -80,84 -118,58 -150,30 -140,-40 -104,-96 -52,-122',q=fill(g,F,lin(g,-150,0,150,0,[0,'#8f7f98'],[.5,'#7a6c8c'],[1,'#5f5374']),120);
 clip(g,q,()=>{for(const f of[a=>cur(f0(a),40,true),a=>cur(M(a),40,true)]){fill(g,f('-150,40 -104,34 -62,60 -36,110 -24,180 -60,190 -170,120'),'#4a3d5c');fill(g,f('-30,-30 -16,40 -20,110 -4,150 -4,-60'),'#94859f');fill(g,f('-122,-40 -84,-62 -40,-40 -30,-6 -60,14 -106,4'),'#5a4d6c')}
  fill(g,'-24,132 0,124 24,132 14,154 0,162 -14,154','#1f1428');blob(g,0,-130,120,70,[190,60,70],.35);
  // old gold in the lines of the brow
  for(const f of[a=>f0(a),M]){st(g,cur(f('-6,-66 -34,-88 -74,-92 -112,-70'),20),7,GD[1],.2,.3);st(g,cur(f('-6,-68 -34,-90 -74,-94 -112,-72'),20),2.6,GD[3],.2,.3);st(g,cur(f('-118,52 -96,40 -72,50'),14),4,GD[1],.2,.4)}
  fill(g,'0,-104 12,-84 0,-58 -12,-84',GD[2]);
  // cracks
  st(g,'62,-120 54,-96 66,-78 58,-60',2.4,'#2a1c36',.2,.6);st(g,'-128,10 -108,20 -112,40',2.4,'#2a1c36',.2,.6)});
 path(g,q);g.closePath();g.strokeStyle=LN;g.lineWidth=5;g.stroke();
 for(const f of[a=>f0(a),M]){const up=lp(0,1,e),U=cur(f(`-112,-26 -80,${-14-26*up} -46,${-4-16*up} -26,14`),24),Lo=cur(f(`-112,-26 -84,${-8+0*up} -52,12 -26,14`),24);
  if(e>.02){const o=U.concat([...Lo].reverse());path(g,o);g.closePath();g.fillStyle='#d9a2ff';g.fill();clip(g,o,()=>{blob(g,f('-66,-8')[0][0],-8,40,20,[255,240,255],.9);g.fillStyle='#2a0c50';g.beginPath();g.ellipse(f('-66,0')[0][0],-6,5,18,0,0,TAU);g.fill()})}
  st(g,U,8,LN,.25,.3);st(g,Lo,e>.02?5:7,LN,.25,.3);st(g,Lo.map(p=>[p[0],p[1]+7]),2.4,'#a898b4',.3,.3)}
 st(g,'0,160 0,172',4,LN,0,.3);st(g,'-40,150 -20,170 0,172 20,170 40,150',4,LN,.4,.4);
 if(e>.02){g.globalCompositeOperation='screen';for(const s of[-1,1])blob(g,s*68,-8,120,60,[170,90,255],.7*e);g.globalCompositeOperation='source-over'}g.restore()}
const f0=a=>P(a);
function tower(g,o){const x=960,lit=o.lit??1,on=y=>cl((lit*760-(800-y))/60+(lit>=1?1:0));
 // storeys: [top of body, foot, body width, roof width, roof height]
 const T=[[618,706,500,860,84],[372,560,420,700,78],[262,330,300,520,62],[172,226,220,400,52],[98,140,150,290,42]];
 // spire
 st(g,[[x,64],[x,-34]],10,GD[1],0,.9);for(const[a,b]of[[44,15],[20,12],[0,9]]){g.fillStyle=GD[2];g.beginPath();g.ellipse(x,a,b,5.5,0,0,TAU);g.fill();g.fillStyle=GD[3];g.beginPath();g.ellipse(x-b*.3,a-1.5,b*.4,1.8,0,0,TAU);g.fill()}
 for(let k=4;k>=0;k--){const[a,b,w]=T[k];g.fillStyle=lin(g,x-w/2,0,x+w/2,0,[0,'#3b1424'],[.2,'#190d1b'],[.75,'#100a16'],[1,'#2e1020']);g.fillRect(x-w/2,a-20,w,b-a+30);
  const n=[9,7,5,5,3][k],pw=w/n;for(let i=0;i<n;i++){const px=x-w/2+pw*(i+.5);if(k==1&&Math.abs(px-x)<150)continue;const l=on((a+b)/2),wh=(b-a)*.62,wy=b-wh-6;g.fillStyle=lin(g,0,wy,0,b,[0,rgb(mix('#1d0f26','#7a45c4',l))],[1,rgb(mix('#24102c','#d8a8ff',l))]);g.fillRect(px-pw*.3,wy,pw*.6,wh);g.strokeStyle='#0a0610';g.lineWidth=2.4;for(let j=1;j<4;j++){const q=px-pw*.3+pw*.6*j/4;g.beginPath();g.moveTo(q,wy);g.lineTo(q,b);g.stroke()}for(let j=1;j<3;j++){g.beginPath();g.moveTo(px-pw*.3,wy+wh*j/3);g.lineTo(px+pw*.3,wy+wh*j/3);g.stroke()}g.strokeStyle=GD[0];g.lineWidth=3;g.strokeRect(px-pw*.3,wy,pw*.6,wh)}
  for(let i=0;i<=n;i++){const px=x-w/2+pw*i;g.fillStyle=lin(g,px-6,0,px+6,0,[0,'#6a1a28'],[.5,'#3a0d1a'],[1,'#1a0810']);g.fillRect(px-6,a-20,12,b-a+30);g.fillStyle=GD[1];g.fillRect(px-7,b-10,14,5)}
  // gallery with candles
  const gw=w+(k?46:90);g.fillStyle='#190c18';g.fillRect(x-gw/2,b+2,gw,13);st(g,[[x-gw/2,b+3],[x+gw/2,b+3]],3.6,GD[2],.02,.02);
  const m=Math.round(gw/34);for(let i=0;i<=m;i++){const px=x-gw/2+8+(gw-16)*i/m;if(k==1&&Math.abs(px-x)<120)continue;candle(g,px,b+2,k?1:1.25,on(b),o.f||0)}}
 for(let k=4;k>=0;k--){const[a,,w,rw,rh]=T[k];roof(g,a,rw,rh,{b:w,lit:on(a),bell:o.bell||0})}
 // platform and the stair into the water
 for(const[y,w,h]of[[720,690,30],[750,780,60]]){g.fillStyle=lin(g,x-w/2,0,x+w/2,0,[0,'#40162a'],[.25,'#1c0f20'],[1,'#120a18']);g.fillRect(x-w/2,y,w,h);st(g,[[x-w/2,y+2],[x+w/2,y+2]],5,GD[1],.01,.01);st(g,[[x-w/2,y],[x+w/2,y]],2,GD[3],.1,.1)}
 for(let i=0;i<9;i++){const y=716+i*10,w=210+i*17;g.fillStyle=i%2?'#2a1830':'#34203c';g.fillRect(x-w/2,y,w,11);g.fillStyle='#6d4a78';g.fillRect(x-w/2,y,w,2.4)}
 for(const s of[-1,1]){st(g,[[x+s*112,708],[x+s*188,800]],13,'#1a0c18',0,0);st(g,[[x+s*112,703],[x+s*188,795]],4,GD[2],0,0);for(let i=0;i<5;i++)candle(g,x+s*(116+i*17),706+i*21,1.5,on(706+i*21),o.f||0)}
 // the face stands before the second storey
 fox(g,x,498,.86,o.eye||0)}
// light layer: only what glows, for screen blending
function towerGlow(g,o){const lit=o.lit??1,x=960,on=y=>cl((lit*760-(800-y))/60+(lit>=1?1:0));for(const[y,w]of[[708,590],[562,466],[332,346],[228,266],[142,196]]){const l=on(y);if(!l)continue;const m=Math.round(w/34);for(let i=0;i<=m;i++){const px=x-w/2+w*i/m;if(y==562&&Math.abs(px-x)<120)continue;blob(g,px,y-22,34,40,[165,90,255],.42*l)}blob(g,x,y-30,w*.8,70,[130,60,230],.4*l)}
 for(const s of[-1,1])for(let i=0;i<5;i++)blob(g,x+s*(116+i*17),680+i*21,48,54,[175,95,255],.5*on(706+i*21))}
function redSky(g,f=0){g.fillStyle=lin(g,0,0,0,820,[0,'#1c0410'],[.35,'#5a0a1a'],[.72,'#a81c26'],[.93,'#d8452e'],[1,'#e8683c']);g.fillRect(-200,-300,2320,1130);
 blob(g,960,430,560,520,[255,96,60],.55);{g.fillStyle=lin(g,0,130,0,730,[0,'#ffd0a0'],[.5,'#ff9a68'],[1,'#f0583c']);g.beginPath();g.arc(960,430,330,0,TAU);g.fill()}
 const r=rng(12);for(let k=0;k<16;k++){const y=60+k*46+20*r(),z=.4+k/22,cx=r()*2200-140+f*.12*z,w=460+620*r(),h=16+34*r()*(1.2-k/22);const up=[],dn=[],n=16,nz=noise1(k*7+2);for(let i=0;i<=n;i++){const u=i/n,e=Math.sin(Math.PI*u);up.push([cx-w/2+w*u,y-h*e*(.35+1.1*nz(u*6))]);dn.push([cx-w/2+w*u,y+h*.45*e*(.3+nz(u*5+20))])}
  const q=cur(up,60).concat(cur(dn,60).reverse());path(g,q);g.closePath();g.fillStyle=rgb(mix('#24060f','#6e1420',k/16),.92);g.fill();st(g,cur(dn,60),3,rgb(mix('#8a1c26','#ff9660',k/16),.75),.3,.3)}}

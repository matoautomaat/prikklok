// The princess, drawn from numbers. Figure space, face centre about (860,430). Sun stands right.
const SH=['#57508a','#7d73a8','#a79dc6','#cfc4dd','#f3e0e2'],SU=['#96748f','#c6a2b2','#ecd0cc','#fdeadc','#fffcf0'];
const LN='#6a3a4a',LH='#5b4a75'; // skin line, hair/cloth line
const hp=(bias=0)=>(t,x,y)=>{const s=cl(ss(560,1060,x)*.95+bias);return mix(ramp(SH,cl(t)),ramp(SU,cl(t)),s)};
const cp=bias=>(t,x,y)=>{const s=cl(ss(420,1150,x)+bias);return mix(ramp(['#7467a0','#9a8cba','#c2b2cd','#dfcdd6','#f6e4de'],t),ramp(['#a58aa8','#d3b3ba','#f2d6cb','#fcebdc','#fffbf0'],t),s)};
function act(f){ // f = held frame
 const b=f<24?0:f<26?.45:f<28?.86:f<36?1:f<38?.8:f<40?.42:f<42?.16:f<44?.05:0;
 const op=lp(.74,.86,ss(36,52,f));const smile=ss(48,74,f);
 return{lid:cl(1-(1-b)*op),smile,gx:lp(-1,3.5,ss(38,50,f))-2*ss(84,104,f),gy:lp(5,-3,ss(38,50,f)),yaw:lp(-4,7,ss(30,60,f)),nod:lp(7,-3,ss(28,56,f))+1.2*Math.sin(f/19),tilt:lp(.017,-.012,ss(28,60,f)),br:Math.sin(TAU*f/84)}}
function eye(g,E,A){ // E: up, lo, (left->right), iris [x,y,rx,ry], out=-1|1
 const n=30,U0=cur(E.up,n),Lo=cur(E.lo,n),k=A.lid;
 const lowMid=Lo.map(p=>[p[0],p[1]-3]);
 const U=U0.map((p,i)=>{const q=Math.pow(k,1+.7*Math.sin(Math.PI*i/n));return[lp(p[0],lowMid[i][0],k),lp(p[1],lowMid[i][1]+(E.dip||4)*Math.sin(Math.PI*i/n)*k,q)]});
 const open=U.concat([...Lo].reverse()),[ix,iy,rx,ry]=E.iris,x=ix+A.gx,y=iy+A.gy;
 if(k<.93)clip(g,open,()=>{
  g.fillStyle=lin(g,0,iy-ry,0,iy+ry,[0,'#b79db4'],[.35,'#dfc5cb'],[1,'#f3ddd6']);g.fillRect(ix-90,iy-90,180,180);
  g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.clip();
  g.fillStyle=lin(g,0,y-ry,0,y+ry,[0,'#38406e'],[.3,'#4c5a90'],[.49,'#6078b2'],[.5,'#86a3d2'],[.75,'#b4c8ea'],[1,'#e9e4f4']);g.fillRect(x-rx,y-ry,rx*2,ry*2);
  for(let i=0;i<26;i++){const a=.25+2.65*i/25,r1=rx*(.45+.1*(i%3)),r2=rx*(.85+.1*(i%2));st(g,[[x+Math.cos(a)*r1*.8,y+Math.sin(a)*r1*1.1],[x+Math.cos(a)*r2,y+Math.sin(a)*r2*1.15]],1.6,i%2?'rgba(255,250,255,.45)':'rgba(70,90,160,.35)',.1,.5)}
  blob(g,x,y+ry*.72,rx*.75,ry*.42,[255,240,222],.95);
  g.fillStyle='#2b2d55';g.beginPath();g.ellipse(x,y-2,rx*.3,ry*.36,0,0,TAU);g.fill();g.fillStyle='#4a5590';g.beginPath();g.ellipse(x,y+2,rx*.12,ry*.17,0,0,TAU);g.fill();
  g.strokeStyle='#2d2c52';g.lineWidth=5;g.beginPath();g.ellipse(x,y,rx-1,ry-1,0,Math.PI*.82,Math.PI*2.18);g.stroke();
  g.restore();
  // lid shadow over ball and iris
  g.beginPath();U.forEach((p,i)=>i?g.lineTo(p[0],p[1]+ry*.42):g.moveTo(p[0],p[1]+ry*.42));[...U].reverse().forEach(p=>g.lineTo(p[0],p[1]-20));g.closePath();g.fillStyle='rgba(74,52,104,.38)';g.fill();
  // lights
  g.fillStyle='#fff';g.beginPath();g.ellipse(x+rx*.38,y-ry*.40,rx*.24,ry*.2,-.3,0,TAU);g.fill();g.fillStyle='#fff3dc';g.beginPath();g.ellipse(x-rx*.42,y+ry*.38,rx*.12,ry*.1,0,0,TAU);g.fill();
  g.fillStyle='rgba(255,255,255,.8)';g.fillRect(x+rx*.55,y+ry*.18,rx*.4,3);
 });
 // lower lid
 st(g,sub(Lo,.12,.9),2.6,'#a8605f',.5,.4);const o=E.out;
 for(let i=0;i<6;i++){const u=o<0?.1+i*.075:.9-i*.075,p=Lo[Math.round(u*n)],d=o*(6-i*.6);st(g,[p,[p[0]+d*.6,p[1]+5],[p[0]+d*1.3,p[1]+(9-i*.6)]],2,'#6d3b48',0,.9)}
 // upper lash: one dark mass
 const th=E.th,Up=U.map((p,i)=>{const u=i/n,e=o<0?1-u:u;return[p[0]+o*th*.25*e,p[1]-th*(.28+.85*Math.pow(e,.7))*Math.min(1,Math.min(u,1-u)*9+.12)*(1-k*(.3+.55*e))+k*4*Math.pow(e,3)]});
 const lash=Up.concat([...U].reverse());path(g,lash);g.closePath();g.fillStyle=lin(g,U[0][0],0,U[n][0],0,[0,o<0?'#2a1d36':'#6b3f4c'],[.5,'#35233f'],[1,o<0?'#6b3f4c':'#2a1d36']);g.fill();
 const outP=o<0?U[0]:U[n],base=o<0?[...Up]:[...Up].reverse();
 const fl=E.fl||1;[[0,34,-6,9],[1,32,-14,8],[3,27,-18,7],[6,22,-18,6]].forEach(([i,L,h,w])=>{if(k>.9&&i>2)return;const p=base[i],kk=k*k,hh=h*(1-kk)+kk*(9+i*1.1),LL=L*(1-.4*kk);st(g,cur([[p[0]-o*6,p[1]+4],[p[0]+o*LL*.5*fl,p[1]+hh*.28+2],[p[0]+o*LL*fl,p[1]+hh]],10),w,'#2a1d36',0,1,10)});
 if(k<.8)for(let i=11;i<17;i+=3){const p=base[i];st(g,[[p[0],p[1]+3],[p[0]+o*8*fl,p[1]-3+k*8],[p[0]+o*17*fl,p[1]-7+k*18]],4,'#33213e',0,1)}
 st(g,sub(Up.map((p,i)=>[p[0],p[1]+th*.35]),.35,.65),2,'rgba(150,130,190,.55)',.4,.4);
 // crease
 const cr=sub(Up.map((p,i)=>[p[0]+(o<0?-2:2),p[1]-9-3*Math.sin(Math.PI*i/n)+k*5]),o<0?.06:.12,o<0?.88:.94);st(g,cr,2.8,'#a05c60',.4,.4)}
function vine(g,s,n,sz,c,r){const q=cur(s,60);st(g,q,3.4,c,.1,.6);for(let i=1;i<=n;i++){const u=i/(n+.3),k=Math.round(u*59),p=q[k],a=Math.atan2(q[k+1][1]-p[1],q[k+1][0]-p[0]);for(const d of[-1,1]){const l=1.15*sz*(1.05-.55*u),b=a+d*(.75+.15*r());g.save();g.translate(p[0],p[1]);g.rotate(b);const m=l*.5;st(g,cur([[0,0],[l*.4,-l*.12*d],[l*.8,-l*.05*d],[l*1.15,l*.12*d]],12),l*.36,c,.45,.55,12);g.restore()}}}
function figure(g,T,A){
 const r=rng(5),yaw=A.yaw,nod=A.nod;
 const head=(z,fn)=>{g.save();g.translate(800,700);g.rotate(A.tilt);g.translate(-800+z*yaw,-700+(.4+z*.6)*nod);fn();g.restore()};
 const br=A.br*3;
 // ---------- cloak behind, blown left; navy lining shows below
 const W=(s,amp,ph,P=30)=>wave(cur(s,40),T,{amp,ph,P,k:.8,pw:1.2});
 {const a=W('640,800 430,850 210,850 -20,900 -330,870',46,0),b=W('520,1010 330,1090 120,1110 -80,1190 -340,1180',60,.5),c=W('520,1400 330,1420 120,1380 -80,1420 -340,1440',60,1);
  const body=a.concat([...c].reverse());path(g,body);g.closePath();g.fillStyle=lin(g,600,0,-300,0,[0,'#26295a'],[.5,'#343972'],[1,'#454a87']);g.fill();
  clip(g,body,()=>{const M=mass([a,b,c].map(q=>q),40),rr=rng(9);const nv=noise1(3);
   for(let i=0;i<9;i++){const v=.36+i*.07;st(g,mass2([a,b,c],v),30+20*rr(),i%2?'rgba(24,26,66,.55)':'rgba(92,98,160,.5)',.1,.5)}
   // white outside: top fold turning over
   const e=mass2([a,b,c],.42),top=a.concat([...e].reverse());path(g,top);g.closePath();g.fillStyle=lin(g,600,0,-300,0,[0,'#9384b2'],[.4,'#c3b2cd'],[1,'#e6d2d8']);g.fill();
   for(let i=0;i<7;i++){const v=.03+i*.055,q=mass2([a,b,c],v+.02*rr());st(g,sub(q,.05+.1*rr(),.7+.3*rr()),16+16*rr(),i%2?'rgba(118,104,158,.55)':'rgba(250,232,226,.6)',.25,.5)}
   st(g,e,6,'#8b9bd8',.05,.05);st(g,e.map(p=>[p[0],p[1]-5]),3,'#fff6ea',.05,.05)});
  st(g,a,2.6,'#a898c6',.1,.1);st(g,a.map(p=>[p[0],p[1]+4]),5,'#fff4e4',.1,.1)}
 // ---------- far-side hair behind the neck
 head(-.3,()=>hair(g,['990,300 1012,420 1014,560 975,690 930,800','960,330 960,470 940,600 860,720 760,820','640,400 640,520 620,640 560,740 470,840'],T,hp(-.18),{seed:31,b0:.2,b1:.1,wide:20,mid:26,mid2:10,thin:18,lite:4,w:30,amp:10,tone:v=>-.28+.12*v}));
 // ---------- big hair streaming left, back layer
 head(-.5,()=>{hair(g,['640,330 470,300 250,360 20,300 -330,330','600,430 420,440 220,520 -20,520 -330,560','620,560 480,650 280,740 40,800 -300,820'],T,hp(.05),{seed:11,b0:.18,b1:.45,wide:20,mid:30,mid2:26,thin:34,lite:12,w:44,amp:52,P:26,k:.75,tone:v=>-.16+.18*(1-v),ej:.4,fillTo:.62,shine:[[.42,.16,.92,40]]})});
 // ---------- neck
 const neck='768,560 765,650 740,740 700,810 1010,800 965,735 938,650 940,560';
 {const q=fill(g,'772,540 768,640 752,720 700,800 850,860 1000,790 948,715 936,640 940,560','#f1b9a8');
  clip(g,q,()=>{fill(g,'740,560 860,690 905,700 925,660 915,740 870,880 690,860 730,700','#c5828b');fill(g,'740,540 850,672 900,682 930,650 950,560','#b26f7f');blob(g,935,720,40,90,[255,236,200],.8)});
  st(g,'770,600 767,660 750,722 715,780',3,LN,.2,.3);st(g,'937,640 945,700 985,770',3,'#9a4f4d',.2,.3);st(g,'880,770 868,800 862,840',2.4,'#a25c66',.4,.4)}
 // navy stand collar
 g.save();g.translate(0,-30);fill(g,'735,712 700,760 720,850 850,930 868,880 800,820 752,770','#232757');fill(g,'954,706 1000,750 985,830 862,935 868,880 920,820 948,760','#343a78');st(g,'735,712 752,770 800,820 868,884',4,'#8f9ad0',.1,.1);st(g,'954,706 948,760 920,820 868,884',4,'#fbe3cf',.1,.1);g.restore();
 // ---------- body: sleeves, navy bodice
 g.save();g.translate(0,-br-30);
 fill(g,'470,1000 400,1100 350,1250 340,1420 560,1420 600,1100',rgb(cp(-.1)(.42,480,0)));fill(g,'470,1000 400,1100 350,1250 340,1420 440,1420 470,1200',rgb(cp(-.1)(.2,480,0)));st(g,'470,1000 400,1100 350,1250 340,1420',3.4,LH);
 fill(g,'1130,980 1215,1090 1260,1240 1270,1420 1080,1420 1080,1100',rgb(cp(0)(.62,1150,0)));fill(g,'1090,1050 1110,1200 1105,1420 1060,1420 1050,1100','#a68bb0');st(g,'1130,980 1215,1090 1260,1240 1270,1420',3.4,'#8c5a63');st(g,'1126,1000 1206,1092 1250,1240 1260,1420',7,'#fffbe8',.1,.1);
 {const q=fill(g,'570,1020 590,1200 620,1420 1070,1420 1085,1200 1090,1020 860,960',lin(g,580,0,1090,0,[0,'#1c1f4a'],[.55,'#2a2f66'],[1,'#474d92']));clip(g,q,()=>{fill(g,'560,1000 640,1000 690,1200 720,1420 560,1420','#171a40');fill(g,'1030,1000 1100,1000 1100,1420 1010,1420 1040,1200','#6169ae');
   const c='#a9aede';vine(g,'868,1420 868,1330 866,1240 868,1170',5,46,c,r);vine(g,'850,1400 790,1330 760,1250 700,1190',5,40,c,r);vine(g,'888,1400 950,1330 990,1250 1040,1180',5,40,'#cfc9ea',r);st(g,'760,1130 745,1280 750,1420',2.6,'#5d65a8');st(g,'985,1130 1005,1280 1000,1420',2.6,'#8b92cf')});}
 // ---------- capelet
 const hem=wave(cur('330,1130 440,1150 560,1118 680,1140 780,1190 868,1250 960,1190 1050,1130 1140,1120 1225,1080',60),T,{amp:0});
 const hemW=hem.map((p,i)=>{const u=i/60,l=1-ss(.0,.5,u);return[p[0]-l*14*Math.sin(TAU*T/30-u*7),p[1]+l*(17*Math.sin(TAU*T/30-u*8))+5*Math.sin(TAU*T/30-u*9)]});
 // fringe behind hem
 const rf=rng(77);for(let i=1;i<60;i+=2){const p=hemW[i],q=hemW[Math.min(60,i+1)],a=Math.atan2(q[1]-p[1],q[0]-p[0]);ice(g,p[0],p[1]-6,a+Math.PI+(rf()-.5)*.3+.12*Math.sin(TAU*T/30-i*.13),50+rf()*42,30+rf()*12,i/60,rf)}
 const cape=cur('690,770 600,815 500,860 420,950 365,1040',20).concat(hemW,cur('1225,1080 1190,970 1120,880 1050,830 990,775 870,900',30));
 path(g,cape);g.closePath();g.fillStyle=lin(g,360,1000,1200,900,[0,rgb(cp(0)(.45,420,0))],[.5,rgb(cp(0)(.62,760,0))],[1,rgb(cp(0)(.8,1150,0))]);g.fill();
 clip(g,cape,()=>{const C=(s,t,x,a=1)=>fill(g,s,rgb(cp(0)(t,x),a),70);
  C('690,770 760,850 868,980 868,1260 780,1200 690,1140 700,1000 660,880',.25,560);C('600,800 700,900 560,1000 520,1140 330,1180 360,1000 470,860',.33,480);
  C('470,870 520,900 440,1010 430,1170 330,1160 380,980',.12,430);C('640,840 610,960 640,1060 650,1150 590,1130 560,1000',.55,640,.8);
  C('990,775 1040,860 960,980 868,1100 868,960',.5,700);C('1100,870 1070,980 1075,1130 1030,1140 1030,980',.42,760);
  C('1120,860 1230,980 1240,1100 1130,1130 1150,1000',1,1200);C('880,1000 960,960 1000,1040 960,1180 880,1240',.86,1000,.7);
  const v='#a08dba',v2='#c9a0a8';vine(g,'862,1190 800,1090 710,1010 620,965',7,46,'#8573aa',r);vine(g,'840,1160 740,1110 640,1090 540,1090',6,40,'#8573aa',r);vine(g,'600,1000 520,1000 450,1050',4,34,'#74649f',r);
  vine(g,'878,1190 940,1090 1010,1010 1070,950',7,44,v2,r);vine(g,'898,1160 980,1110 1060,1080 1140,1060',6,38,v2,r);
  st(g,hemW.map(p=>[p[0],p[1]-20]),3,'#9384b0',.02,.02);st(g,hemW.map(p=>[p[0],p[1]-3]),6,'#fdeee4',.02,.02)});
 st(g,'690,770 600,815 500,860 420,950 365,1040 330,1130',3.4,LH,.1,.1);st(g,hemW,3,LH,.02,.02);st(g,'990,775 1050,830 1120,880 1190,970 1225,1080',3.4,'#955f62',.1,.1);st(g,'1000,790 1050,837 1116,887 1183,973 1216,1080',9,'#fffbe6',.1,.1);
 // front fold line under the collar
 st(g,'868,900 868,1010 868,1130 868,1245',2.6,'#8c78a6',.2,.1);
 // ---------- collar of ice, then fur
 const ri=rng(8);for(let i=0;i<13;i++){const u=i/12,x=lp(610,1085,u),y=790+150*Math.sin(Math.PI*u)**.9,a=lp(1.95,-1.95,u)+Math.PI;ice(g,x,y,a,78+ri()*30,40,u,ri)}
 const furb=(s,bi,seed,dir)=>{const q=fill(g,s,rgb(cp(bi)(.6,q0(s),0)),90),rr=rng(seed),pp=cp(bi);const cx=q.reduce((a,p)=>a+p[0],0)/q.length,cy=q.reduce((a,p)=>a+p[1],0)/q.length;
  const D=(x,y)=>Math.atan2(y-cy,x-cx)*.45+dir*.55;
  // volume: shade low left, light upper right; rows of tufts
  const pts=[];for(let i=0;i<900;i++){const x=cx+(rr()-.5)*420,y=cy+(rr()-.5)*380;pts.push([x,y])}
  pts.sort((a,b)=>b[1]-a[1]);const nn=noise1(seed+1),nm=noise1(seed+2);g.save();path(g,q);g.closePath();g.clip();fur(g,pts,D,34,13,(x,y,z)=>{const t=.66-(y-cy)/360+(x-cx)/420+(nn(x/26)+nm(y/22)-1)*.32+(z()-.5)*.1;return rgb(pp(cl(t,.06,1),x,y))},rr);g.restore();
  const ed=[];for(let i=0;i<q.length*2;i++){const p=q[i%q.length],w=q[(i+1)%q.length],t=rr();ed.push([lp(p[0],w[0],t),lp(p[1],w[1],t)])}
  fur(g,ed.map(([x,y])=>[lp(x,cx,.05),lp(y,cy,.05)]),(x,y)=>Math.atan2(y-cy,x-cx)+.35,27,10,(x,y,z)=>rgb(pp(cl(.7-(y-cy)/300+(x-cx)/400+(z()-.5)*.14,.1,1),x,y)),rr);return q};
 const q0=s=>P(s)[0][0];
 furb('700,650 640,680 585,740 580,810 630,880 720,930 800,960 862,985 868,900 800,850 745,780 725,700',-.12,21,2.2);
 furb('972,655 1030,690 1085,745 1090,815 1040,880 950,935 868,990 866,900 925,850 965,780 975,700',.12,22,1.0);
 // brooch
 gem(g,868,985,40,64);gem(g,868,1058,56,112);for(const d of[-1,1]){gem(g,868+d*34,1000,22,40)}
 g.restore();
 // ---------- near-side stream of hair, over shoulder
 head(-.2,()=>hair(g,['600,430 500,520 330,560 120,640 -330,620','640,470 540,640 400,760 180,860 -300,930','690,500 650,680 560,830 380,960 60,1080'],T,hp(.12),{seed:12,b0:.42,b1:.5,wide:20,mid:28,mid2:30,thin:34,lite:16,w:40,amp:44,P:23,k:.7,ph:1.2,ej:.5,fillTo:.5,tone:v=>.1-.2*v,shine:[[.3,.17,.98,60]]}));
 // ---------- ear
 head(-.1,()=>{const q=fill(g,'690,392 668,372 645,392 648,440 668,492 694,512 712,480 712,420','#d68e8e');clip(g,q,()=>{fill(g,'690,402 668,392 660,420 672,470 690,490 700,440','#b06c78')});st(g,'690,392 668,372 645,392 648,440 668,492 694,512',3,LN,.2,.2);
  const sw=5*Math.sin(TAU*T/28);gem(g,690+sw*.4,540,16,30);const cx=686+sw,cy=580;for(let i=0;i<8;i++){const a=i*TAU/8+sw*.02;g.save();g.translate(cx,cy);g.rotate(a);gem(g,0,-17,9,24);g.restore()}gem(g,cx+sw*.4,632,24,56)});
 // ---------- face
 head(0,()=>{
  const F='700,250 790,180 905,180 980,250 1003,340 996,400 1004,452 1001,506 982,560 950,606 919,634 888,645 854,634 784,592 722,536 684,460 676,360';
  const q=fill(g,F,'#f9cdb9',160);
  clip(g,q,()=>{
   g.fillStyle=lin(g,680,0,1000,0,[0,'#f0b3a6'],[.35,'#f8c8b6'],[.8,'#fdd8bf'],[1,'#ffe6c8']);g.fillRect(600,100,500,600);
   // side plane in shade, hard edge with warm band
   const band='676,200 760,200 752,330 742,400 760,470 742,520 792,582 852,624 886,652 780,660 640,560 640,300';
   g.save();g.translate(9,-3);fill(g,band,'#f0a698',80);g.restore();fill(g,band,'#d9929a',80);
   blob(g,715,470,60,130,[186,116,142],.45);
   // blush
   blob(g,802,508,92,42,[238,122,120],.36);blob(g,962,502,46,36,[242,126,112],.34);blob(g,925,515,40,34,[240,130,115],.3);
   for(let i=0;i<9;i++)st(g,[[772+i*8,490+(i%3)*3],[765+i*8,520+(i%2)*4]],1.6,'rgba(206,104,108,.4)',.3,.5);for(let i=0;i<5;i++)st(g,[[953+i*7,484+(i%2)*3],[948+i*7,508+(i%2)*4]],1.6,'rgba(214,112,104,.4)',.3,.5);
   // eye sockets
   blob(g,790,396,74,26,[206,120,120],.24);blob(g,950,392,46,24,[222,136,118],.2);
   // rim of sun along the far cheek
   st(g,'1000,320 992,400 1000,452 997,506 978,558 946,602 915,630 888,641',22,'rgba(255,247,214,.55)',.1,.35);st(g,'1002,320 995,400 1003,452 1000,506 981,560 949,605 918,633',11,'#fff9dc',.1,.3);
   // hair shadow on the forehead
   fill(g,'660,190 905,150 1010,230 1010,330 985,290 950,248 915,222 862,262 800,320 756,400 740,470 660,470','#dd9b98');fill(g,'660,190 905,150 1000,240 960,235 915,212 850,250 780,320 740,400 728,460 660,460','#cb858d')});
  st(g,'1001,330 996,400 1004,452 1001,506 982,560 950,606 919,634 888,645 854,634 784,592 722,536 690,470',3.6,LN,.05,.1,60)});
 // nose + mouth
 head(1.1,()=>{fill(g,'936,516 944,526 930,534 914,528 920,518','rgba(214,124,122,.6)');blob(g,916,508,16,24,[226,128,120],.28);fill(g,'938,484 946,504 948,514 942,520 936,510 935,496','#fff6d8');st(g,'945,503 950,515 946,523 940,525',2.6,'#a4555a',.6,.5);st(g,'928,531 920,528 913,531',3,'#9a4c58',.4,.6)});
 head(.9,()=>{const s=.35+A.smile*1.25,c=581-5*s;const m=`${873-5*s},${c} 890,${581+2*s} 909,${583+s} 925,${581+1.5*s} ${943+s},${c-1}`;
  fill(g,`${874-4*s},${c} 893,576 909,578.5 921,575 ${941},${c} 925,${583+1.5*s} 909,${585+s} 891,${583+1.5*s}`,'#e08079');
  fill(g,`885,${583+s} 909,${586+s} 934,${582+s} 924,${594+s} 909,${597+s} 894,${594+s}`,'#f5a192');blob(g,917,590+s,11,3.6,[255,240,226],.95);
  st(g,m,2.8,'#93404f',.35,.35);blob(g,908,612+s,18,5,[208,118,116],.55)});
 // eyes
 head(.75,()=>{eye(g,{up:'733,440 752,417 786,405 822,411 849,446',lo:'733,440 750,461 782,472 817,468 849,446',iris:[797,433,33,40],out:-1,th:13},A);eye(g,{up:'911,445 927,417 953,405 976,412 988,435',lo:'911,445 926,465 949,471 971,464 988,435',iris:[951,432,26,39],out:1,th:11,fl:.45},{...A,gx:A.gx*.8});
  const bl=-4*A.smile+3*A.lid;
  for(const[a,s]of[['730,372 768,350 812,344 850,354',8],['916,352 944,341 972,344 992,358',6.5]]){g.save();g.translate(0,bl);st(g,a,s,'#8d7a9c',.35,.3);st(g,a,s*.55,'#b7a3bd',.4,.4);g.restore()}});
 // ---------- cap of hair behind the braid, crown
 head(.1,()=>{hair(g,['1042,300 1030,200 985,120 890,66 770,70','1000,260 970,190 900,130 800,120 720,140','700,150 620,210 575,300 565,400 610,470'].slice(0,2),T,hp(.05),{seed:41,b0:.5,b1:.4,wide:12,mid:12,mid2:12,thin:14,lite:4,w:30});
  hair(g,['960,110 860,62 720,72 615,160 566,290 575,440','1000,240 950,160 860,140 740,170 650,280 612,440'],T,hp(.05),{seed:42,_:0,b0:.55,b1:.3,wide:14,mid:14,mid2:12,thin:18,lite:6,w:30,tone:()=>-.05,shine:[[.35,.12,.95,24]]})});
 head(.25,()=>{const rc=rng(3);[[690,150,-.62,120,46],[752,112,-.4,150,54],[985,130,.5,128,46],[1030,190,.75,92,40],[820,92,-.2,120,44],[935,96,.27,150,50],[878,84,.03,250,78]].forEach(([x,y,a,l,w],i)=>ice(g,x,y,a,l,w,cl((x-650)/380),rc));for(let i=0;i<9;i++){const u=i/8,a=lp(-.75,.8,u);ice(g,lp(670,1035,u),118+92*(2*u-1)**2,a,60,30,u,rc)}});
 fill(g,'880,120 960,130 950,196 912,204 870,196',rgb(hp(.1)(.4,900,0)));
 // ---------- front sweeps from the parting
 head(.45,()=>{
  hair(g,['690,320 700,420 672,540 560,650 380,720','690,320 672,440 630,570 500,680 300,740'],T,hp(.2),{seed:61,base:false,ta:.3,b0:.6,b1:.6,wide:7,mid:9,mid2:8,thin:6,lite:6,w:22,amp:30,P:22,k:.6,fillTo:.5,ej:.4,ph:.4});
  hair(g,['1006,300 1022,400 1016,500 975,600 880,690','1012,300 1046,410 1040,520 1000,620 930,720'],T,hp(.25),{seed:62,base:false,ta:.3,b0:.8,b1:.7,wide:3,mid:5,mid2:4,thin:4,lite:5,w:17,amp:16,P:22,k:.6,fillTo:.5,ej:.4,ph:2});
  hair(g,['912,196 966,222 1000,290 1010,372 1002,450 975,540','918,176 990,196 1030,262 1040,360 1026,450 990,560'],T,hp(.12),{seed:52,b0:.75,b1:.62,wide:7,mid:9,mid2:9,thin:10,lite:6,w:24,fillTo:.7,shine:[[.4,.2,1,18]],ej:.3,amp:12,u0:.55,ph:1});
  hair(g,['914,196 846,226 780,300 730,385 704,450 640,550 480,640','908,172 810,170 712,240 652,340 628,440 540,530 380,580','900,158 780,138 670,210 604,330 584,430 480,490 300,500'],T,hp(.12),{seed:51,n:46,b0:.68,b1:.5,wide:17,mid:24,mid2:20,thin:26,lite:10,w:30,ej:.3,fillTo:.62,amp:46,u0:.55,P:24,k:.6,tone:v=>.2-.3*v,shine:[[.27,.13,1,56]]});
  st(g,'914,196 846,226 780,300 730,385 706,445',3,LH,.2,.3);st(g,'912,196 966,222 1000,290 1010,372 1003,440',2.8,'#8c5f70',.2,.3)});
 // forehead jewel on a chain
 head(.8,()=>{const ch=(s,n)=>{cur(s,n).forEach((p,i)=>{g.fillStyle=i%2?'#e9ecff':'#93a3da';g.beginPath();g.arc(p[0],p[1],3.4,0,TAU);g.fill()})};ch('606,330 690,292 780,268 860,246 908,226',52);ch('1040,300 1000,272 950,244 912,226',22);gem(g,911,232,22,34);gem(g,911,268,24,58);gem(g,892,242,10,18);gem(g,930,242,10,18)});
 // ---------- braid as a band
 head(.3,()=>{const c=cur('1046,330 1032,236 985,160 905,122 815,122 725,168 655,250 612,350 598,450',400),n=17,rr=rng(4);
  const len=c.length-1;for(const side of[0,1])for(let i=0;i<n;i++){const k=Math.round((i+.5*side)/n*len),p=c[k],q=c[Math.min(len,k+6)],a=Math.atan2(q[1]-p[1],q[0]-p[0]),d=side?-1:1;
   g.save();g.translate(p[0],p[1]);g.rotate(a);const L=41,H=30;const leaf=cur([[-L*.62,d*-H*.12],[-L*.1,d*H*.62],[L*.55,d*H*.62],[L*.72,d*H*.12],[L*.2,d*-H*.18]],30,true);
   const pal=hp(.12),t=.5+(side?.18:-.04);path(g,leaf);g.closePath();g.fillStyle=rgb(pal(t,p[0],p[1]));g.fill();
   clip(g,leaf,()=>{for(let j=0;j<8;j++){const w=j/7;st(g,cur([[-L*.6,d*-H*.1],[-L*.05,d*H*lp(-.1,.6,w)],[L*.5,d*H*lp(.0,.62,w)],[L*.75,d*H*.2]],10),j%2?5:3,rgb(pal(cl(t+(rr()-.5)*.75),p[0],p[1])),.2,.4,10)}
    st(g,cur([[-L*.62,0],[-L*.3,d*H*.3],[0,d*H*.5]],8),9,rgb(pal(.08,p[0],p[1]),.8),.2,.9,8);st(g,cur([[L*.05,d*H*.38],[L*.3,d*H*.42],[L*.5,d*H*.36]],8),6,rgb(pal(1,p[0],p[1])),.4,.4,8)});
   path(g,leaf);g.closePath();g.strokeStyle=rgb(mix(LH,'#9a6a72',ss(700,1050,p[0])));g.lineWidth=2.6;g.stroke();g.restore()}});
 // ---------- loose locks in front
 head(.6,()=>{
  const L=(s,w,c,amp,ph)=>st(g,wave(cur(s,40),T,{amp,P:22,k:.6,ph}),w,c,.15,.7);
  L('880,205 806,280 748,390 722,520 620,640',4.4,'#fff4e6',16,0);L('872,205 790,292 738,410 700,560 560,680',2.6,'#c7a9bd',20,.6);L('940,205 990,290 1008,390 1000,500 950,610',3.4,'#fff8e4',9,1.4);
  for(let i=0;i<9;i++){const y=250+i*26;L(`${620-i*3},${y} ${470-i*8},${y-60+i*16} ${250},${y-90+i*30} ${20},${y-40+i*34} ${-300},${y-120+i*52}`,2.8,i%3?'#f6dfd8':'#fff6e6',58,i*1.3)}
  L('930,120 860,40 700,20 560,70 380,40',2.4,'#fbe6d8',26,.4);L('800,110 690,70 560,110 440,90 300,130',2.4,'#fff4e2',26,1.8)});
}
const mass2=(C,v)=>{const m=C.length-1,f=cl(v)*m,i=Math.min(m-1,Math.floor(f)),t=f-i;return C[i].map((p,k)=>[lp(p[0],C[i+1][k][0],t),lp(p[1],C[i+1][k][1],t)])};

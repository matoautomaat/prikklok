// The giant, after our own Vhorrak (art/sky/beasts/wick_vhorrak.py): broken charcoal, fire behind an iron grate in the chest, torn wings.
// giant(g,T,{heat,eye,breath}): whole, 1920x1080, middle x 960, feet y 1010. giantFace(g,T,{pupil,shake,heat}): very close, same space.
const CH={d:'#0d0912',b:'#1c1520',m:'#2e222e',l:'#4a3540',rim:'#ff7a4a'};
const flip=q=>P(q).map(p=>[1920-p[0],p[1]]);
const both=(g,fn)=>{for(const s of[1,-1]){g.save();if(s<0){g.translate(1920,0);g.scale(-1,1)}fn(s);g.restore()}};
// hot cracks: broken lines that glow
function cracks(g,L,heat,w=5){for(const s of L){st(g,s,w*2.4,`rgba(200,40,20,${.35*heat})`,.3,.6);st(g,s,w,'#e2481c',.3,.6);st(g,s,w*.42,`rgba(255,226,150,${heat})`,.3,.6)}}
// plates of charcoal inside a shape: hard facets, light from behind and above
function plates(g,q,seed,n,s,box){const r=rng(seed);clip(g,q,()=>{for(let i=0;i<n;i++){const x=lp(box[0],box[2],r()),y=lp(box[1],box[3],r()),k=s*(.5+r()),a=r()*.8-.4,p=[];for(let j=0;j<5;j++){const t=a+j*TAU/5;p.push([x+Math.cos(t)*k*(.7+.5*r()),y+Math.sin(t)*k*(.5+.4*r())])}path(g,p);g.closePath();g.fillStyle=r()<.55?CH.m:CH.d;g.globalAlpha=.75;g.fill();g.globalAlpha=1;st(g,[p[3],p[4],p[0]],2.4,CH.l,.2,.4)}})}
function giant(g,T,o={}){const h=o.heat??.7,e=o.eye??1,b=(o.breath||0)*8,F=(q,c,n=90)=>fill(g,q,c,n);
 // tail
 st(g,'1000,760 1120,860 1290,900 1430,850 1500,760',52,CH.b,.02,.6);st(g,'1010,752 1130,848 1290,884 1424,836 1496,756',10,CH.l,.1,.6);poly(g,'1486,790 1470,730 1506,752 1530,690 1540,752 1580,740 1540,790 1510,812',CH.b);blob(g,1518,768,40,34,[255,110,40],.8*h);
 // wings: arm, fingers, torn skin
 both(g,()=>{const top=cur('830,400 700,300 560,190 470,120',30),m='470,120 380,150 270,230 190,340 150,470 196,430 226,520 262,470 300,590 340,500 392,612 430,520 486,600 540,500 610,560 660,480 760,520 830,440';
  const q=P(m);poly(g,m,'#3c0f14');clip(g,q,()=>{g.fillStyle=lin(g,480,120,420,620,[0,'#25090f'],[.55,'#6a1c18'],[1,'#a83a20']);g.fillRect(120,80,740,560);for(const s of['470,120 330,300 262,470','470,120 420,320 392,612','470,120 520,320 540,500','470,120 620,330 660,480'])st(g,P(s).map(p=>[p[0]+16,p[1]+8]),30,'rgba(30,6,14,.55)',.1,.3);
   cracks(g,['430,230 380,330 350,430','500,240 480,380 460,480','560,260 590,360 580,460','330,260 270,350 230,420'],.6*h,3)});
  for(const s of['470,120 330,160 220,290 150,470','470,120 330,300 262,470','470,120 420,320 392,612','470,120 520,320 540,500','470,120 620,330 660,480'])st(g,s,15,CH.b,.15,.75);
  st(g,top,40,CH.b,.1,.2);st(g,top.map(p=>[p[0]-4,p[1]-14]),7,CH.l,.2,.3);poly(g,'452,136 440,60 486,104 512,70 508,140',CH.b)});
 // legs
 both(g,()=>{const q=F('850,700 770,760 740,850 776,910 742,960 720,1010 850,1012 862,960 850,900 900,830 940,760 930,700',CH.b);plates(g,q,3,26,34,[730,700,940,1010]);st(g,q.slice(6,60),4,CH.d,.2,.3);poly(g,'720,1010 700,1016 742,980 760,1018 790,984 812,1018 838,986 856,1016 720,1018',CH.d)});
 // body: broad, narrow hips
 {const q=F(`960,${330-b} 800,${340-b} 700,${400-b} 720,520 800,620 830,720 960,770 1090,720 1120,620 1200,520 1220,${400-b} 1120,${340-b}`,CH.b,160);plates(g,q,7,70,44,[700,330,1220,770]);clip(g,q,()=>{for(const s of['820,650 890,690 940,680','826,600 880,640 930,634'])both(g,()=>st(g,s,9,CH.d,.3,.5))})}
 // grate: fire behind iron bars
 {const G=cur(`960,${404-b} 900,${410-b} 860,${440-b} 850,520 866,590 910,632 960,642 1010,632 1054,590 1070,520 1060,${440-b} 1020,${410-b}`,90,true);blob(g,960,510,300,230,[255,90,30],.55*h);path(g,G);g.closePath();g.fillStyle=lin(g,0,420,0,610,[0,'#ffcf6a'],[.45,'#fff3c8'],[1,'#ff7a2a']);g.globalAlpha=.25+.75*h;g.fill();g.globalAlpha=1;
  clip(g,G,()=>{for(const x of[-72,-24,24,72])st(g,[[960+x,390],[960+x,520],[960+x,660]],11,CH.d,.02,.02);for(const y of[446,488,530,572,614])st(g,[[830,y],[960,y+3],[1090,y]],11,CH.d,.02,.02);for(let i=0;i<5;i++)blob(g,900+i*30,618-8*(i%2),26,16,[255,250,210],.8*h)});path(g,G);g.closePath();g.strokeStyle='#140c14';g.lineWidth=17;g.stroke();g.strokeStyle=CH.l;g.lineWidth=3;g.stroke();for(let i=0;i<10;i++){const p=G[i*9+4];g.fillStyle=CH.l;g.beginPath();g.arc(p[0],p[1],4.6,0,TAU);g.fill()}}
 cracks(g,['850,640 880,680 870,720','1070,640 1030,690 1046,730','770,470 800,540 790,590','1150,460 1124,530 1136,580'],h);
 // arms with claws
 both(g,()=>{const q=F(`780,${350-b} 690,${350-b} 620,440 600,540 556,640 560,740 600,770 660,740 690,640 730,560 770,470`,CH.b);plates(g,q,11,34,36,[550,340,780,770]);cracks(g,['640,470 660,540 640,600','600,640 620,690 610,730'],h,4);
  for(const s of['570,740 540,800 552,870','596,756 580,826 602,892','626,754 628,824 652,880','656,730 684,780 690,830'])st(g,s,27,CH.d,.05,.85);poly(g,'600,470 550,440 610,420 580,370 650,390 640,330 710,372',CH.b)});
 // head, low between the shoulders, two short horns forward
 {both(g,()=>{const q=F(`900,${262-b} 850,${230-b} 812,${180-b} 822,${120-b} 852,${170-b} 900,${200-b} 930,${222-b}`,'#382a30');st(g,`880,${236-b} 836,${196-b} 822,${130-b}`,5,'#8a6a60',.2,.7)});const q=F(`960,${206-b} 890,${222-b} 866,${280-b} 880,${340-b} 920,${390-b} 960,${404-b} 1000,${390-b} 1040,${340-b} 1054,${280-b} 1030,${222-b}`,CH.b,120);plates(g,q,17,26,24,[866,206,1054,400]);
  both(g,()=>{poly(g,`884,${276-b} 948,${304-b} 940,${318-b} 890,${298-b}`,CH.d);poly(g,`892,${296-b} 938,${316-b} 922,${322-b} 900,${314-b}`,'#ffd070');blob(g,914,309-b,56,34,[255,120,40],.85*e);cracks(g,[`930,${350-b} 910,${366-b} 900,${356-b}`],h,3)});st(g,`910,${364-b} 960,${372-b} 1010,${364-b}`,6,'#ff8a3a',.4,.4)}
}
// very close: brow, eyes, nose, closed mouth like a furnace door. pupil 1 = wide, .2 = a pin
function giantFace(g,T,o={}){const p=o.pupil??1,h=o.heat??.7,k=o.shake||0;g.save();g.translate(k*7*((T%2)*2-1),k*4*((T%3)-1));
 both(g,()=>{const q=fill(g,'640,210 470,120 330,-60 250,-300 420,-160 560,-20 720,120','#33262c',90);plates(g,q,31,18,60,[250,-200,720,210]);st(g,'600,170 450,60 330,-160',9,'#8a6a60',.2,.7)});
 const q=fill(g,'960,60 760,70 600,170 540,380 560,640 640,860 760,1040 860,1200 1060,1200 1160,1040 1280,860 1360,640 1380,380 1320,170 1160,70',CH.b,200);plates(g,q,37,85,80,[540,60,1380,1100]);
 clip(g,q,()=>{g.fillStyle='rgba(8,4,12,.5)';g.fillRect(500,700,960,500);both(g,()=>{fill(g,'540,300 700,380 860,560 850,640 700,620 560,560',CH.d,60);poly(g,'560,640 640,700 700,860 660,1000 560,900',CH.d);poly(g,'612,650 730,690 790,770 720,790 640,730',CH.m);st(g,'612,650 730,690 790,770',5,CH.l,.2,.5)});
  // nose ridge
  poly(g,'960,430 920,560 900,690 930,740 960,752 990,740 1020,690 1000,560',CH.m);poly(g,'960,430 960,752 990,740 1020,690 1000,560',CH.d);both(g,()=>st(g,'900,700 920,728 944,732',9,'#060309',.3,.4));st(g,'958,440 930,560 910,690',5,CH.l,.3,.4)});
 both(g,()=>{// eye: long, slanting, glowing amber, slit pupil
  const E='610,430 690,440 790,490 868,560 780,570 690,540',Q=cur(E,70,true);blob(g,740,505,230,150,[255,100,30],.5);path(g,Q);g.closePath();g.fillStyle=lin(g,0,430,0,575,[0,'#b8401a'],[.4,'#ff9a3a'],[1,'#ffe9a0']);g.fill();
  clip(g,Q,()=>{blob(g,745,512,64,60,[255,244,190],.9);g.strokeStyle='#8a2410';g.lineWidth=6;g.beginPath();g.ellipse(745,508,54,62,0,0,TAU);g.stroke();g.fillStyle='#14040a';g.beginPath();g.ellipse(745,508,4+22*p,14+44*p,0,0,TAU);g.fill();g.fillStyle='rgba(30,6,10,.5)';g.beginPath();g.moveTo(590,400);g.lineTo(700,420);g.lineTo(880,540);g.lineTo(880,570);g.lineTo(780,520);g.lineTo(690,470);g.lineTo(600,450);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(768,486,9,7,0,0,TAU);g.fill()});
  poly(g,'560,350 660,340 800,420 900,540 884,574 790,492 690,444 590,430',CH.d);st(g,'566,352 660,342 800,420 896,536',7,CH.l,.1,.4);st(g,'612,432 690,442 790,492 866,560',9,'#080309',.1,.2);st(g,'690,542 780,572 866,562',6,'#080309',.4,.2);
  poly(g,'560,350 520,280 600,310 610,220 680,320 720,260 750,376 660,340',CH.b)});
 // mouth: closed door, light in the gaps
 {const M='720,900 840,874 960,890 1080,874 1200,900 1120,960 960,980 800,960';const Q=cur(M,90,true);path(g,Q);g.closePath();g.fillStyle='#ff8a34';g.globalAlpha=.35+.65*h;g.fill();g.globalAlpha=1;clip(g,Q,()=>{for(let i=-5;i<6;i++)st(g,[[960+i*44,860],[960+i*46,930],[960+i*42,1000]],25,CH.d,.05,.05)});path(g,Q);g.closePath();g.strokeStyle='#0a050c';g.lineWidth=13;g.stroke();blob(g,960,930,280,70,[255,90,30],.28*h)}
 cracks(g,['960,90 940,180 975,260 955,350','600,700 640,790 620,860','1310,690 1270,780 1296,850','1180,1000 1140,1050 1150,1090','760,1000 800,1060 790,1100'],h,8);
 // red light of the sky along both edges
 st(g,q.slice(12,72),8,'#e8503c',.3,.4);st(g,q.slice(130,190),8,'#e8503c',.3,.4);g.restore()}

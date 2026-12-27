// The hero, second drawing: a grown man. Long face, clear jaw corner, narrow almond eyes under heavy lids, hair of big locks that lie over each other.
// man(g, T, look): look = {...VAR.a, lid, smile, gx, gy, bell, wind}. Figure space: eye line y = 500, chin (1010,868). Needs hero.js (bell, cloudM, GO).
const SK={lit:'#eccdbf',sh:'#b38793',dp:'#8a6079',ln:'#3d1c30'},HR={d:'#0c0a1a',b:'#17142c',m:'#25204a',l:'#3d3878',s:'#8f9be6',ln:'#06050e'};
const VAR={
 a:{lid:.05,smile:1,gx:-5,gy:-2,brow:0,tilt:.055,age:0,mask:'long',hair:'part',bell:0,wind:1},
 b:{lid:.16,smile:.55,gx:-6,gy:-2,brow:4,tilt:.03,age:1,mask:'half',hair:'back',bell:0,wind:1},
 c:{lid:.06,smile:1.35,gx:-6,gy:-1,brow:-3,tilt:.10,age:-.5,mask:'eye',hair:'wild',bell:0,wind:1}};
// ---- one lock: a ribbon that swells and runs out to a point
function ribbon(g,q,w,o={}){const m=q.length-1,L=[],R=[],pr=u=>Math.min(1,(o.r??.45)+(1-(o.r??.45))*Math.min(1,u/.3))*(u<(o.belly??.45)?1:Math.pow(1-(u-(o.belly??.45))/(1-(o.belly??.45)),o.tip??.85));
 for(let i=0;i<=m;i++){const a=q[Math.max(0,i-1)],b=q[Math.min(m,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,k=w/2*pr(i/m);L.push([q[i][0]-dy/l*k,q[i][1]+dx/l*k]);R.push([q[i][0]+dy/l*k,q[i][1]-dx/l*k])}
 const at=v=>q.map((p,i)=>[lp(L[i][0],R[i][0],v),lp(L[i][1],R[i][1],v)]),C=o.c||HR,f=L.concat([...R].reverse());
 path(g,f);g.closePath();g.fillStyle=o.fill||C.b;g.fill();const r=rng(o.seed||1);
 if(w>7){clip(g,f,()=>{const S=o.flip?1-.27:.27;st(g,at(S),w*.42,C.m,.1,.5);if(w>16){st(g,at(o.flip?.84:.16),w*.16,C.l,.2,.6);for(let k=0;k<Math.min(6,w/9);k++)st(g,sub(at(.12+.76*r()),r()*.25,.6+.4*r()),1.4+1.8*r(),r()<.6?C.d:C.l,.3,.6)}
  for(const[u,len,al]of o.shine||[]){const n=Math.max(3,Math.round(w/4.2));for(let k=0;k<n;k++){const v=(k+.2+.6*r())/n,ed=.35+.65*Math.sin(Math.PI*v),c=u+(r()-.5)*.05,h=len*(.3+.8*r())*ed;st(g,sub(at(v),cl(c-h*.5),cl(c+h*.5)),w/n*(.7+.6*r()),rgb(hex(C.s),al*(.65+.35*r())),.5,.5)}}})}
 const lw=o.lw??Math.min(3.4,1.1+w*.06);st(g,L,lw,C.ln,.4,.5);st(g,R,lw,C.ln,.4,.5);return at}
// many locks between guide lines, wide ones first; each has its own small wave so that they cross
function locks(g,G,T,o){const M=mass(G,40),r=rng(o.seed),D=[];const put=(n,w0,w1,z)=>{for(let i=0;i<n;i++)D.push({v:(i+.2+.6*r())/n,w:lp(w0,w1,r()),z:z+r(),a:(r()-.5)*2,p:r()*TAU,k:.7+.7*r(),e:.72+.28*r(),s:1+(r()*1e5|0)})};
 put(o.n[0],o.w*.8,o.w*1.25,0);put(o.n[1],o.w*.35,o.w*.65,o.mixz??.55);put(o.n[2],2.2,5.5,1);D.sort((a,b)=>a.z-b.z);
 for(const d of D){let q=M(d.v);const m=q.length-1,A=(o.curl??14)*d.a;q=q.map((p,i)=>{const u=i/m,a=q[Math.max(0,i-1)],b=q[Math.min(m,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,h=A*Math.pow(u,1.1)*Math.sin(TAU*d.k*u+d.p)*(d.w<6?1.9:1);return[p[0]-dy/l*h,p[1]+dx/l*h]});
  q=wave(sub(q,0,d.e),T,{amp:(o.amp||0)*(d.w<6?1.5:1),P:o.P||54,k:.55,ph:d.p*.4+d.v*2,u0:o.u0||0});
  if(d.w<6)st(g,q,d.w,r()<(o.hi??.3)?HR.l:HR.b,.2,.75);else ribbon(g,q,d.w,{seed:d.s,r:o.r,tip:o.tip,belly:o.belly,flip:o.flip,shine:o.shine&&o.shine.map(([u,l,a])=>[u/d.e+(r()-.5)*.03,l,a*(d.w>o.w*.6?1:.7)])})}}
function almond(g,E,A){const n=44,U0=cur(E.up,n),Lo=cur(E.lo,n),k=cl(A.lid),o=E.out,U=U0.map((p,i)=>[lp(p[0],Lo[i][0],k),lp(p[1],Lo[i][1]+2.5*Math.sin(Math.PI*i/n),k)]),op=U.concat([...Lo].reverse()),[ix,iy,rx,ry]=E.iris,x=ix+A.gx*(E.gz||1),y=iy+A.gy;
 if(k<.94)clip(g,op,()=>{g.fillStyle=lin(g,0,iy-ry,0,iy+ry,[0,'#7f7096'],[.42,'#b9aabf'],[1,'#dccdd6']);g.fillRect(ix-120,iy-90,240,180);
  g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.clip();g.fillStyle=lin(g,0,y-ry,0,y+ry,[0,'#190b38'],[.38,'#3c1b80'],[.56,'#6a35c4'],[.57,'#8d56e6'],[.82,'#bf90ff'],[1,'#efd6ff']);g.fillRect(x-rx,y-ry,rx*2,ry*2);
  for(let i=0;i<26;i++){const a=.1+2.95*i/25,r1=rx*(.45+.1*(i%3)),r2=rx*(.85+.1*(i%2));st(g,[[x+Math.cos(a)*r1,y+Math.sin(a)*r1*1.1],[x+Math.cos(a)*r2,y+Math.sin(a)*r2*1.15]],1.4,i%2?'rgba(246,220,255,.5)':'rgba(56,16,120,.5)',.1,.5)}
  blob(g,x,y+ry*.62,rx*.62,ry*.34,[255,206,252],.85);g.fillStyle='#12071f';g.beginPath();g.ellipse(x,y+1,rx*.27,ry*.34,0,0,TAU);g.fill();if(A.glow){g.globalCompositeOperation='screen';blob(g,x,y,rx*1.4,ry*1.4,[190,110,255],.8*A.glow);g.globalCompositeOperation='source-over'}
  g.strokeStyle='#14082a';g.lineWidth=4.4;g.beginPath();g.ellipse(x,y,rx-1.4,ry-1.4,0,0,TAU);g.stroke();g.restore();
  // shadow of the heavy lid
  path(g,U.map(p=>[p[0],p[1]+ry*.42]).concat([...U].reverse().map(p=>[p[0],p[1]-16])));g.closePath();g.fillStyle='rgba(22,8,46,.55)';g.fill();
  g.fillStyle='#fff';g.beginPath();g.ellipse(x+rx*.34,y-ry*.20,rx*.20,ry*.13,-.4,0,TAU);g.fill();g.fillStyle='rgba(255,226,255,.95)';g.beginPath();g.ellipse(x-rx*.40,y+ry*.42,rx*.10,ry*.07,0,0,TAU);g.fill()});
 // lower lid: a thin line, heavier outside, few short lashes
 st(g,sub(Lo,.1,.92),2.2,E.gold?'#5a2a14':'#7c4356',.5,.5);st(g,sub(Lo,o<0?0:.5,o<0?.5:1),4.2,'#1c0c1e',o<0?.02:.95,o<0?.95:.02);
 for(let i=0;i<4;i++){const u=o<0?.10+i*.085:.90-i*.085,p=Lo[Math.round(u*n)];st(g,[p,[p[0]+o*4,p[1]+5],[p[0]+o*9,p[1]+8-i]],1.8,'#1c0c1e',0,.9)}
 // upper lash line: one heavy shape, thick outside, with a wing that goes up
 const th=E.th,Up=U.map((p,i)=>{const u=i/n,e=o<0?1-u:u;return[p[0]+o*th*.25*e,p[1]-th*(.30+.95*Math.pow(e,1.1))*Math.min(1,Math.min(u,1-u)*9+.12)*(1-k*.35)]});path(g,Up.concat([...U].reverse()));g.closePath();g.fillStyle='#0f0716';g.fill();
 const B=o<0?Up:[...Up].reverse(),z=E.fl||1;[[0,26,-9,11],[2,22,-14,9],...(E.gold?[]:[[5,15,-12,7]])].forEach(([i,L,h,w])=>{const p=B[i],hh=h*(1-k)+k*7;st(g,cur([[p[0]-o*8,p[1]+6],[p[0]+o*L*.5*z,p[1]+hh*.25+2],[p[0]+o*L*z,p[1]+hh]],10),w,'#0f0716',0,1,10)});
 st(g,sub(Up.map((p,i)=>[p[0]-o*5,p[1]-9-4*Math.sin(Math.PI*i/n)+k*7]),o<0?.04:.18,o<0?.82:.96),2.6,E.gold?'#7a3f14':'#8a5064',.45,.6)}
const MASK={ // edge of the gold and what is engraved in it
 long:'1112,250 1064,318 1044,392 1058,440 1078,474 1086,520 1102,566 1122,606 1130,654 1118,706 1130,752 1156,706 1176,640 1192,575 1182,505 1198,440 1196,340 1176,262',
 half:'1100,240 1040,300 1012,372 1022,430 1056,468 1070,520 1096,576 1118,612 1114,660 1096,704 1104,762 1092,812 1128,786 1158,716 1178,640 1194,575 1184,505 1200,440 1198,340 1176,256',
 eye:'1128,330 1082,372 1050,430 1064,470 1080,502 1088,540 1104,574 1128,598 1150,640 1168,672 1180,630 1193,572 1184,505 1200,446 1202,392 1174,345'};
function goldMask(g,A){const v=A.mask,m=cur(MASK[v],150,true),hole=cur('1078,512 1096,491 1122,481 1148,482 1170,494 1156,513 1130,522 1100,522',50,true);
 st(g,sub(m,.03,.58).map(p=>[p[0]-8,p[1]+5]),13,SK.sh,.1,.2);g.beginPath();for(const q of[m,hole]){q.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()}g.save();g.clip('evenodd');
 g.fillStyle=lin(g,1030,0,1204,0,[0,'#6d3510'],[.3,'#a96a1c'],[.58,'#d99e36'],[.84,'#f7cf6a'],[1,'#fff2bd']);g.fillRect(980,200,260,640);
 // two hard planes: dark near the nose, bright along the cheek
 st(g,sub(m,.0,.55).map(p=>[p[0]+5,p[1]]),34,'#7f4414',.1,.3);fill(g,'1150,300 1190,340 1186,440 1166,470 1140,440 1150,380','#ffe39a');fill(g,'1128,548 1180,536 1186,580 1158,680 1136,716 1146,640','#ffe39a');
 const e=(s,w=4)=>{st(g,cur(s,30).map(p=>[p[0]+1.6,p[1]+2.6]),w,'#fff0b4',.2,.45);st(g,s,w,'#6d3510',.2,.45)};
 e('1066,428 1092,446 1128,444 1168,424',5);if(v!='eye')e('1080,396 1108,414 1146,402 1156,368 1132,350 1114,368 1128,382');e('1104,560 1136,570 1170,554',3.4);e('1126,592 1156,598 1164,628 1146,644 1134,626 1146,614',3.4);if(v!='eye')e('1140,668 1146,694 1134,728',3);if(v=='half')e('1112,700 1122,740 1108,784',3);
 // hair cracks in the lacquer
 st(g,'1186,452 1168,462 1160,456 1146,466',1.8,'#5a2a14',.1,.6);st(g,'1184,600 1170,606 1166,620',1.8,'#5a2a14',.1,.6);g.restore();
 for(let k=0;k<3;k++)st(g,sub(m,k/3,(k+1)/3+.01),4.4,'#32140a',.35,.35);st(g,sub(m,.03,.52).map(p=>[p[0]+5,p[1]]),2.6,'#ffe9a8',.2,.4);path(g,hole);g.closePath();g.strokeStyle='#2a0f0a';g.lineWidth=4;g.stroke();clip(g,hole,()=>{g.fillStyle='#1c0b22';g.fillRect(1050,460,140,90);if(A.lid>.4){g.fillStyle=SK.dp;g.globalAlpha=cl((A.lid-.4)*3);g.fillRect(1050,460,140,90);g.globalAlpha=1}})}
function man(g,T,a={}){const A={...VAR.a,...a},w=A.wind,ag=A.age,wild=A.hair=='wild',back=A.hair=='back';
 const head=fn=>{g.save();g.translate(880,840);g.rotate(A.tilt);g.translate(-880,-840);fn();g.restore()};
 const sh=[[.30,.10,.95]];
 // ---- hair behind the neck
 head(()=>{locks(g,['760,120 620,260 570,470 520,700 430,900 330,1120','840,160 690,420 660,680 640,900 580,1080 520,1300','930,300 800,560 790,780 760,940 720,1100 690,1300'],T,{seed:31,n:[13,14,9],w:58,curl:26,amp:16*w,shine:[[.22,.10,.5]]});
  locks(g,['1130,300 1200,520 1190,700 1230,860 1200,1040 1230,1240','1060,500 1120,700 1110,860 1090,1000 1100,1160 1070,1280'],T,{seed:32,n:[6,8,9],w:44,curl:20,amp:12*w})});
 // ---- neck: long and strong
 {const q=fill(g,'788,600 782,760 772,900 700,1000 640,1060 1220,1060 1150,985 1092,930 1078,790 1010,700',SK.lit,90);
  clip(g,q,()=>{fill(g,'760,560 1110,700 1090,830 1096,930 1040,905 960,930 900,1010 870,1100 600,1100 700,900',SK.sh,90);fill(g,'760,560 860,690 850,850 800,980 640,1060 700,860',SK.dp,60);
   st(g,'1046,900 1010,980 972,1060',11,SK.sh,.5,.6)});
  st(g,'788,650 784,770 772,900 706,992',4.6,SK.ln,.2,.45);st(g,'1080,830 1090,926 1150,988',4.6,SK.ln,.45,.4);st(g,'1052,884 1016,968 984,1040',3,SK.ln,.7,.6);st(g,'1090,908 1102,930 1094,952',3,SK.ln,.6,.6)}
 // ---- robe: broad shoulders, collar left over right
 {fill(g,'60,1240 150,1090 380,1010 620,960 760,925 860,1010 940,1120 940,1240','#0d0a1a');fill(g,'1900,1240 1800,1100 1560,1010 1330,960 1160,925 1080,1010 980,1120 980,1240','#13102a');
  poly(g,'742,935 800,892 930,1060 990,1150 960,1240 840,1240','#7a1424');poly(g,'742,935 768,916 900,1090 940,1240 840,1240','#3a0812');st(g,'800,892 930,1060 994,1156',7,'#a3691f',.05,.05);st(g,'800,890 930,1058 994,1154',3.4,'#f0c65a',.05,.05);
  poly(g,'1138,895 1212,940 1100,1090 1010,1240 850,1240 980,1090','#7a1424');poly(g,'1180,921 1212,940 1100,1090 1010,1240 940,1240 1066,1072','#4c0a18');st(g,'1138,895 1052,990 966,1100 850,1240',8,'#a3691f',.05,.05);st(g,'1138,893 1052,987 966,1097 850,1236',4,'#f0c65a',.05,.05);st(g,'1212,940 1100,1090 1010,1240',4,'#a3691f',.05,.05);
  st(g,'60,1240 150,1090 380,1010 620,960 742,935',5,'#4fa2c8',.1,.3);for(const s of['560,985 610,1080 616,1240','660,962 730,1080 760,1240','420,1010 440,1120 430,1240','1330,970 1280,1080 1260,1240','1500,1010 1500,1110 1520,1240'])st(g,s,9,'#241f42',.25,.6);cloudM(g,470,1075,1.1,-.25);cloudM(g,1420,1060,1.1,.2)}
 head(()=>{
 // ---- ear
 {const q=fill(g,'790,498 772,470 742,468 724,494 726,548 744,604 766,650 786,650 800,600',SK.lit,70);clip(g,q,()=>{fill(g,'800,500 778,480 752,484 742,520 752,572 772,612 800,600',SK.sh);st(g,'782,500 758,496 750,530 762,574 776,592',5,SK.dp,.5,.5);fill(g,'760,520 778,530 780,566 766,560',SK.dp)});st(g,'794,498 772,469 742,468 723,494 726,548 744,604 766,652 788,648',4.4,SK.ln,.25,.3);st(g,'786,498 762,492 752,520',2.6,SK.ln,.5,.6)}
 // ---- face: ear, jaw corner, long straight jaw, clear chin
 const jx=6*ag,F=`800,300 850,170 1010,130 1150,190 1194,320 1198,430 1184,500 1192,572 1180,640 ${1152+jx},${736} ${1112+jx},${812+4*ag} ${1078+jx},${858+8*ag} ${1036},${876+8*ag} ${984-jx},${868+8*ag} ${900-jx*2},${812+4*ag} ${812-jx},${738} 786,650 782,540`;
 const q=fill(g,F,SK.lit,220);
 clip(g,q,()=>{g.fillStyle=lin(g,0,300,0,880,[0,'#dfb9b0'],[.4,SK.lit],[.8,'#f3d9ca'],[1,'#ecccbd']);g.fillRect(700,100,540,800);
  // one hard shadow along the side of the face and the jaw
  fill(g,'700,250 838,300 826,420 822,520 836,610 846,700 906,776 990,846 1040,884 960,920 700,840',SK.sh,110);fill(g,'700,300 800,330 796,520 812,640 830,730 900,800 700,860',SK.dp,90);
  // shadow of the hair on the brow
  fill(g,wild?'760,120 1080,120 1220,260 1190,360 1150,300 1118,372 1070,280 1030,330 1004,436 968,350 930,390 900,330 866,420 838,520 760,520':back?'760,120 1060,120 1220,240 1190,330 1140,262 1060,226 960,250 880,320 846,410 830,520 760,520':'760,120 1080,120 1220,250 1190,350 1130,280 1078,250 1024,300 990,400 962,330 910,350 868,420 838,520 760,520',SK.sh,120);
  blob(g,922,470,80,20,[150,100,126],.35)});
 // outline, swelling at the jaw corner and at the chin
 const O=cur(F,220,true),seg=(a,b,wd,x=.4,y=.4)=>st(g,O.slice(Math.round(a*220),Math.round(b*220)+1),wd,SK.ln,x,y);seg(.235,.40,4,.2,.3);seg(.385,.60,6.2,.45,.35);seg(.55,.74,5.4,.5,.4);seg(.70,.90,6,.4,.5);
 st(g,`${806-jx},${726} ${830-jx},${766} ${884-jx},${806}`,3.4,SK.ln,.6,.7);
 // ---- nose: one small shadow, a short line at the tip
 fill(g,'1060,622 1078,634 1098,650 1084,662 1060,660 1048,650',SK.sh,40);st(g,'1080,560 1090,600 1104,630 1102,645 1090,652',4.4,SK.ln,.75,.45);st(g,'1076,661 1066,656 1054,660',4,SK.ln,.4,.6);
 // ---- mouth: one sure line, one corner up
 {const s=A.smile,cx=992-8*s,cy=718-13*s;fill(g,`${cx+18},${cy+9} 1034,714 1060,709 1074,713 1088,710 1106,718 1080,722 1050,724 1016,724`,'rgba(150,84,98,.38)',40);
  st(g,`${cx},${cy} ${cx+9},${cy+7} 1020,726 1050,725 1068,728 1086,724 1112,${720-2*s}`,5,SK.ln,.30,.5);
  if(s>1.2){clip(g,cur(`${cx+20},${cy+15} 1028,726 1054,725 1072,727 1056,733 1030,735 1010,730`,30,true),()=>{g.fillStyle='#f6ecec';g.fillRect(960,690,160,60)});st(g,`${cx+20},${cy+16} 1012,732 1034,737 1062,733`,2.4,SK.ln,.5,.6)}
  fill(g,'1034,752 1056,748 1076,751 1066,760 1046,761','rgba(179,135,147,.85)',30);st(g,'1034,748 1056,745 1076,748',2.4,'rgba(255,240,230,.8)',.5,.5)}
 // ---- eyes
 almond(g,{up:'850,484 872,473 906,470 946,482 984,512',lo:'850,484 872,500 908,511 950,516 984,512',iris:[919,489,26,31],out:-1,th:14},A);
 goldMask(g,A);
 almond(g,{up:'1080,511 1100,494 1124,486 1148,487 1168,494',lo:'1080,511 1102,519 1128,518 1152,510 1168,494',iris:[1123,494,20,29],out:1,th:10,fl:.22,gold:1,gz:.8},A);
 // ---- brow: low, straight, strong, thick inside
 {const y=A.brow,f=`1000,${462+y} 992,${446+y} 956,${436+y} 892,${426+y} 846,${429+y} 818,${442+y} 852,${438+y} 896,${440+y} 950,${453+y}`;fill(g,f,'#100b1e',60);for(let i=0;i<9;i++){const u=i/8,x=lp(985,850,u),z=lp(458,436,Math.pow(u,.6))+y;st(g,[[x,z+3],[x-9,z-9],[x-22,z-15+u*5]],3,'#100b1e',.2,.9)}st(g,`960,${442+y} 900,${431+y} 860,${432+y}`,2,'#40386e',.5,.5)}
 if(ag>0){st(g,'858,522 890,536 930,538',2.2,'rgba(138,96,121,.7)',.6,.7)}
 });
 head(()=>{
 // ---- knot, pin, hair that is combed up to it
 const kx=back?700:690,ky=back?60:76;
 locks(g,[`${kx-20},${ky+30} 590,190 540,400 470,600 340,800`,`${kx+40},${ky+50} 660,260 620,470 580,680 470,900`],T,{seed:41,n:[7,8,5],w:52,curl:22,amp:22*w,shine:[[.24,.1,.8]]});
 {const K=[`${kx-62},${ky+34} ${kx-66},${ky-20} ${kx-10},${ky-64} ${kx+56},${ky-34}`,`${kx-50},${ky+56} ${kx-20},${ky-10} ${kx+30},${ky-30} ${kx+74},${ky+4}`,`${kx-30},${ky+66} ${kx+10},${ky+24} ${kx+50},${ky+14} ${kx+78},${ky+34}`];for(const[i,s]of K.entries())ribbon(g,cur(s,30),48-i*4,{seed:i+3,r:.6,belly:.5,tip:.5,shine:[[.5,.22,.9]]});ribbon(g,cur(`${kx-46},${ky+62} ${kx+6},${ky+72} ${kx+70},${ky+48}`,20),17,{seed:9,r:.8,belly:.6})}
 // big locks from the parting up and over: volume at the crown
 locks(g,['1052,168 1010,60 900,8 780,20 700,80 640,200','1050,170 980,90 870,60 770,90 690,170 640,330','1040,180 960,130 870,130 790,190 720,300 676,440','1020,196 940,180 868,220 806,310 756,430 700,560'],T,{seed:12,n:[13,15,10],w:62,curl:13,r:.35,belly:.5,tip:.7,shine:[[.33,.13,1]],hi:.5});
 locks(g,['1056,166 1090,70 1160,110 1206,230 1226,380 1222,520','1058,172 1110,120 1160,190 1190,300 1200,420 1206,540'],T,{seed:13,n:[6,8,7],w:44,curl:12,r:.4,shine:[[.34,.12,.85]]});
 // the pin
 g.save();g.translate(kx-690,ky-76);st(g,'560,132 700,82 884,10',13,'#6d3510',.05,.75);st(g,'560,130 700,80 884,8',8.5,'#e0a63c',.05,.75);st(g,'590,117 700,77 800,38',2.8,'#fffbe0',.3,.5);g.translate(552,132);{const c=cur('34,-20 6,-46 -34,-44 -58,-14 -54,22 -24,46 12,40 34,18 8,24 -16,14 -26,-6 -14,-24 8,-28',70,true);path(g,c);g.closePath();g.fillStyle=lin(g,-60,-40,30,40,[0,'#fff3c0'],[.35,'#f0c65a'],[.7,'#c98a2c'],[1,'#7a3f14']);g.fill();g.strokeStyle='#32140a';g.lineWidth=3.4;g.stroke();g.fillStyle='#8450d8';g.beginPath();g.arc(2,-2,9,0,TAU);g.fill();g.stroke();g.translate(-30,44);g.rotate(.1*Math.sin(TAU*T/46));st(g,'0,0 0,46',2.4,'#e8b850',0,0);g.translate(0,46);gem(g,0,12,14,34)}g.restore();
 // ---- side: from the temple over the top of the ear, then down before and behind it
 locks(g,['930,110 830,180 780,320 740,460 706,600 690,780','930,150 850,240 806,380 770,490 724,640 730,840'],T,{seed:14,n:[5,7,8],w:38,curl:16,amp:10*w,u0:.5,shine:[[.26,.1,.9]]});
 bell(g,766,650,1.05,.05*Math.sin(TAU*T/40)+A.bell);
 // ---- front locks: large, crossing, over brow and cheek
 const R=(s,wd,o={})=>ribbon(g,wave(cur(s,46),T,{amp:(o.a??12)*w,P:54,k:.55,ph:o.ph||0,u0:.35}),wd,{seed:o.sd||wd*7|0,r:.3,belly:.4,tip:.9,shine:[[.26,.12,1]],...o});
 const L=(s,wd,c,am,ph)=>st(g,wave(cur(s,50),T,{amp:am*w,P:54,k:.6,ph,u0:.25}),wd,c,.12,.75);
 // a clump: one broad lock and two narrow ones that leave it near the point
 const F=(s,wd,o={})=>{const p=P(s),n=p.length,sh=(k,d)=>p.map((q,i)=>{const u=i/(n-1);return[q[0]+d[0]*u*u*k,q[1]+d[1]*u*u*k]}),t=[p[n-1][0]-p[n-2][0],p[n-1][1]-p[n-2][1]],l=Math.hypot(...t),N=[-t[1]/l*wd,t[0]/l*wd];R(sh(.85,[N[0],N[1]-26]),wd*.36,{...o,shine:0});R(p,wd,o);R(sh(-.75,[N[0],N[1]+40]),wd*.30,{...o,shine:0})};
 if(back){F('1034,172 920,110 826,230 806,400 800,560 756,740',50,{ph:.3,a:9});F('1040,170 950,140 868,250 838,400 832,540 856,650',34,{ph:1,flip:1,a:9});F('1062,166 1150,140 1212,260 1226,430 1214,600 1240,760',46,{ph:1.7,flip:1,a:9});F('1050,168 1014,226 990,310 996,400 1020,470',19,{ph:.9,a:6});L('1046,170 980,240 962,340 972,440 960,520',4.4,HR.b,7,.6)}
 else if(wild){F('1034,172 900,110 806,240 786,420 796,580 744,740',54,{ph:.2,a:10});F('1038,170 936,150 860,270 838,410 850,540 890,650',48,{ph:.7,a:9});F('1046,168 972,200 916,310 904,420 926,530',44,{ph:1.3,flip:1,a:8});F('1050,166 1014,230 984,330 984,440 1012,520',34,{ph:2,a:7});F('1056,166 1082,230 1090,320 1072,410 1042,470',30,{ph:.5,flip:1,a:7});F('1062,166 1130,190 1170,290 1168,390 1140,470',38,{ph:1.1,a:7});F('1064,164 1164,140 1222,270 1234,430 1216,590 1186,700',48,{ph:1.7,flip:1,a:9});L('1040,170 890,240 842,420 862,600 806,740',4.4,HR.b,12,.7);L('1052,168 1036,270 1024,380 1040,480 1026,570',4,HR.l,8,1.5)}
 else{F('1034,172 906,110 812,240 790,420 798,590 750,760',54,{ph:.2,a:10});F('1040,170 940,150 866,270 846,410 854,550 884,660',46,{ph:.8,flip:1,a:9});F('1048,168 988,206 938,310 932,420 960,530',38,{ph:1.4,a:8});F('1054,166 1050,240 1030,330 1034,410 1056,470',20,{ph:2,flip:1,a:6});F('1060,166 1130,190 1174,290 1176,390 1152,470',34,{ph:.6,flip:1,a:7});F('1064,164 1164,142 1220,270 1230,430 1214,600 1186,720',46,{ph:1.7,a:9});L('1040,170 900,230 852,410 876,600 820,760',4.4,HR.b,12,.7)}
 L('1036,172 880,200 790,380 806,560 740,760 760,920',4,HR.b,20,.2);L('1060,164 1190,210 1246,400 1236,620 1290,800',4,HR.b,16,1);L('760,60 600,180 520,400 450,580 330,700 230,740',3.4,HR.m,26,.6);L('700,120 560,300 500,560 380,760 250,900',3.4,HR.l,28,1.6);L('980,40 860,-30 720,0 600,90 520,240',3.2,HR.b,10,.4);L('1100,80 1200,90 1262,230 1280,400',3.2,HR.b,12,1.9);L('880,20 760,-20 640,50',3,HR.b,6,1.1);
 });}

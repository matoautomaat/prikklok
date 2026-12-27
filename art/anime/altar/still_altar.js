// picture 3: the altar in the black mirror water. Everything above the water is drawn once and laid under it again, upside down and broken by small waves.
const WY=700;
function water(g,up,f,o={}){const k=o.k||1;g.fillStyle='#07040c';g.fillRect(0,WY,1920,1080-WY);
 for(let y=0;y<1080-WY;y+=1){const u=y/(1080-WY),a=(1.2+13*u*u)*k,dx=a*Math.sin(y*.5/(1+u*5)+f*.16)+a*.5*Math.sin(y*.23/(1+u*3)-f*.11+2),dy=1.6*u*Math.sin(y*.33+f*.2);g.globalAlpha=.80-.34*u;g.drawImage(up,0,cl(WY-1-y*1.04+dy,0,WY-1),1920,1,dx-24,WY+y,1968,1.6)}g.globalAlpha=1;
 g.fillStyle=lin(g,0,WY,0,1080,[0,'rgba(8,2,14,.30)'],[.4,'rgba(5,2,12,.52)'],[1,'rgba(3,2,10,.80)']);g.fillRect(0,WY,1920,1080-WY);
 {g.globalCompositeOperation='screen';g.fillStyle=lin(g,0,WY,0,WY+150,[0,'rgba(255,110,80,.30)'],[.35,'rgba(200,60,70,.12)'],[1,'rgba(120,30,80,0)']);g.fillRect(0,WY,1920,150);blob(g,960,1080,1000,150,[90,40,190],.30);g.globalCompositeOperation='source-over'}
 g.globalCompositeOperation='screen';for(const[x,y,rx,al]of o.rings||[]){for(const[q,w,b]of[[1,3.4,1],[.93,1.8,.5],[.72,2.2,.45]]){g.strokeStyle=`rgba(255,196,190,${al*b})`;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx*q,rx*q*.17,0,0,TAU);g.save();g.beginPath();g.rect(0,WY,1920,400);g.clip();g.beginPath();g.ellipse(x,y,rx*q,rx*q*.17,0,0,TAU);g.stroke();g.restore()}}g.globalCompositeOperation='source-over'}
// he stands small on the water, seen from behind
function smallHero(g,x,y,z,f){g.save();g.translate(x,y);g.scale(z,z);const D='#0b0813';
 fill(g,'-16,-262 -30,-250 -60,-236 -76,-160 -88,-62 -58,-66 -50,-20 -58,0 58,0 50,-20 58,-66 88,-62 76,-160 60,-236 30,-250 16,-262',D,80);
 fill(g,'-88,-62 -58,-66 -54,-86 -82,-96','#4c0a18',20);fill(g,'88,-62 58,-66 54,-86 82,-96','#4c0a18',20);st(g,'-88,-62 -73,-58 -58,-66',4,GD[2],.1,.1);st(g,'88,-62 73,-58 58,-66',4,GD[2],.1,.1);
 st(g,'-48,-140 0,-134 48,-140',12,'#5a0e1c',.1,.1);st(g,'-66,-1 0,3 66,-1',4,GD[1],.1,.1);
 fill(g,'-22,-282 -26,-306 0,-328 26,-306 22,-282 0,-262',D,40);
 hair(g,['-22,-312 -26,-270 -34,-210 -40,-150 -50,-96','0,-312 -4,-250 0,-190 -6,-130 -14,-70','22,-312 26,-270 34,-210 36,-150 30,-90'],f,()=>[0,0,0].map((q,i)=>[22,16,38][i]),{seed:9,b0:0,b1:0,wide:10,mid:10,mid2:6,thin:0,lite:0,w:12,amp:7,P:54,fillTo:.6});
 fill(g,'-10,-322 -15,-344 0,-356 15,-344 10,-322','#14101f',30);st(g,'-36,-350 0,-341 36,-332',4,GD[2],0,.5);
 st(g,'-30,-250 -60,-236 -76,-160 -88,-64',5,'#e0503c',.1,.1);st(g,'30,-250 60,-236 76,-160 88,-64',5,'#e0503c',.1,.1);st(g,'-20,-278 -27,-306 0,-329 27,-306 20,-278',4,'#e0503c',.2,.2);g.restore()}
function altarUp(f,o){const c=mk(1920,WY),g=c.getContext('2d');redSky(g,f);g.fillStyle=lin(g,0,520,0,WY,[0,'rgba(200,60,50,0)'],[1,'rgba(255,130,90,.35)']);g.fillRect(0,500,1920,WY);
 g.save();g.translate(960*.13,WY-800*.87);g.scale(.87,.87);tower(g,{...o,f});g.restore();
 g.globalCompositeOperation='screen';g.save();g.translate(960*.13,WY-800*.87);g.scale(.87,.87);towerGlow(g,o);g.restore();blob(g,960,WY,900,60,[255,120,90],.35);g.globalCompositeOperation='source-over';return c}
function frame(f,m){const c=mk(1920,1080),g=c.getContext('2d'),up=altarUp(f,{eye:0,lit:1,bell:.06}),mir=altarUp(f,{eye:1,lit:1,bell:.06});
 g.drawImage(up,0,0);water(g,mir,f,{rings:[[960,842,190,.6],[960,842,560,.36],[960,842,1180,.22]]});
 g.globalCompositeOperation='screen';for(const s of[-1,1]){blob(g,960+s*52,955,80,34,[185,90,255],.95);blob(g,960+s*52,955,30,10,[255,225,255],.9)}g.globalCompositeOperation='source-over';
 const F=mk(1920,1080),h=F.getContext('2d');smallHero(h,960,842,.36,f);g.save();g.globalAlpha=.5;g.translate(0,1684);g.scale(1,-1);g.drawImage(F,0,0);g.restore();g.drawImage(F,0,0);
 const rd=rng(4);g.globalCompositeOperation='screen';for(let i=0;i<70;i++){const x=rd()*1920,y=rd()*1000,s=1+2.6*rd();blob(g,x,y,s*3.4,s*3.4,i%3?[180,110,255]:[255,140,110],.6*rd())}g.globalCompositeOperation='source-over';
 const s=mk(480,270),q=s.getContext('2d');q.filter='blur(6px)';q.drawImage(c,0,0,480,270);g.globalCompositeOperation='screen';g.globalAlpha=.2;g.drawImage(s,0,0,1920,1080);g.globalAlpha=1;return c.toDataURL('image/png')}

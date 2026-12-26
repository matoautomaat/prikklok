const CV=mk;const FS=1.9,FX=340,FY=150,FW=3480,FH=3000;let fc,ff=-1;
function figCanvas(T){if(ff===T)return fc;fc=fc||CV(FW,FH);const g=fc.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,FW,FH);g.scale(FS,FS);g.translate(FX,FY);figure(g,T,act(T));ff=T;return fc}
function put(g,c,z,cx,cy,dx=0,dy=0){g.save();g.translate(960+cx,540+cy);g.scale(z,z);g.translate(-960-cx+dx,-540-cy+dy);g.drawImage(c,-OX,-OY);g.restore()}
const FE=[[62,190,38,1,'m'],[24,104,46,2,'s'],[80,84,60,3,'s'],[4,92,58,4,'s'],[100,250,26,5,'b']]; // mid frame, length, half time, seed, kind
function fea(g,f,want){
 for(const[mid,len,ht,sd,k]of FE){const u=(f-mid)/ht;if(k!=want||Math.abs(u)>1.25)continue;const r=rng(sd*13),y0=k=='m'?690:k=='b'?985:200+500*r(),x=960-u*(1080+len),y=y0+60*Math.sin(u*3.1+sd)+u*70*(r()-.3);
  g.save();g.translate(x,y);g.rotate(-.35+.9*Math.sin(u*2.6+sd*2)+(k=='b'?.8:0));g.scale(1,.8+.25*Math.cos(u*3.4+sd));if(k!='m')g.filter=`blur(${k=='b'?8:2.5}px)`;if(k=='b')g.globalAlpha=.7;feather(g,len,sd,.2+.06*Math.sin(u*5));g.restore()}}
function frame(f,m){const c=CV(1920,1080),g=c.getContext('2d');g.imageSmoothingQuality='high';const T=Math.floor(f/2)*2,t=f/119,b=1.25*(1-t),L=layers();
 // background, slow push, far things least
 put(g,L.sky,1+.02*b,300,0);put(g,L.ca,1+.026*b,300,0,-14*t,0);put(g,L.sea,1+.03*b,300,0);put(g,L.castle,1+.045*b,300,100);
 // haze over castle foot + sun glow
 g.globalCompositeOperation='screen';g.fillStyle=rad(g,SUN[0],SUN[1],520,[0,'rgba(255,226,170,.75)'],[.2,'rgba(255,196,140,.38)'],[1,'rgba(200,120,120,0)']);g.fillRect(0,0,1920,1080);g.globalCompositeOperation='source-over';
 put(g,L.cb,1+.06*b,300,100,-34*t,0);
 fea(g,f,'s');
 // figure
 const z=lp(.94,.765,t),px=lp(850,800,t)-860*z,py=lp(436,446,t)-430*z;const F=figCanvas(T);
 if(m=='face'){const k=1.9;g.drawImage(F,(300+FX)*FS-0,(130+FY)*FS,1920/k*FS,1080/k*FS,0,0,1920,1080);return c.toDataURL('image/jpeg',.93)}
 // light wrap: soft warm edge from the sky onto the figure
 const w=CV(1920,1080),h=w.getContext('2d');h.imageSmoothingQuality='high';const dr=q=>q.drawImage(F,px-FX*z,py-FY*z,FW/FS*z,FH/FS*z);dr(h);
 h.globalCompositeOperation='source-atop';h.fillStyle=lin(h,500,0,1250,0,[0,'rgba(255,190,150,0)'],[1,'rgba(255,206,150,.16)']);h.fillRect(0,0,1920,1080);h.fillStyle=lin(h,0,0,700,0,[0,'rgba(120,110,190,.20)'],[1,'rgba(120,110,190,0)']);h.fillRect(0,0,1920,1080);
 g.drawImage(w,0,0);
 // sun rim: what is left of her shape after taking away the same shape moved to the left
 const R=CV(1920,1080),k=R.getContext('2d');k.imageSmoothingQuality='high';dr(k);k.globalCompositeOperation='destination-out';k.translate(-5,1.5);dr(k);k.setTransform(1,0,0,1,0,0);k.globalCompositeOperation='source-in';k.fillStyle=lin(k,560,0,1080,0,[0,'rgba(255,240,205,0)'],[1,'rgba(255,246,214,.95)']);k.fillRect(0,0,1920,1080);g.drawImage(R,0,0);g.globalCompositeOperation='screen';g.filter='blur(7px)';g.globalAlpha=.8;g.drawImage(R,0,0);g.filter='none';g.globalAlpha=1;g.globalCompositeOperation='source-over';
 // sun bloom over her edge
 g.globalCompositeOperation='screen';g.fillStyle=rad(g,SUN[0]-20,SUN[1],620,[0,'rgba(255,214,150,.42)'],[.3,'rgba(255,180,130,.18)'],[1,'rgba(255,150,120,0)']);g.fillRect(0,0,1920,1080);g.globalCompositeOperation='source-over';
 fea(g,f,'m');fea(g,f,'b');
 // light dust, drifts every frame
 const rd=rng(99);g.globalCompositeOperation='screen';for(let i=0;i<46;i++){const d=.4+rd()*1.5,x=((rd()*2100-f*(2.2*d+1))%2100+2100)%2100-90,y=rd()*1080+14*Math.sin(f/17+i),s=(1.6+3.6*rd())*d,a=(.35+.5*rd())*(.7+.3*Math.sin(f/7+i*2));blob(g,x,y,s*3.2,s*3.2,[255,214,160],a*.45);g.fillStyle=`rgba(255,248,226,${a})`;g.beginPath();g.arc(x,y,s*.6,0,TAU);g.fill()}
 // film softness: a little of the blurred picture laid over itself
 const s=CV(480,270),q=s.getContext('2d');q.filter='blur(5px)';q.drawImage(c,0,0,480,270);g.globalAlpha=.10;g.drawImage(s,0,0,1920,1080);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 const o=CV(1920,1080),O=o.getContext('2d');O.filter='saturate(1.32) contrast(1.06)';O.drawImage(c,0,0);return o.toDataURL('image/jpeg',.96)}

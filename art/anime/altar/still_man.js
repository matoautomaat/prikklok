// his face, three ways: mode a, b or c
function shot(v,f=0,o={}){const c=mk(1920,1080),g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle=lin(g,0,0,1920,1080,[0,'#0a2430'],[.5,'#0d1b28'],[1,'#110d20']);g.fillRect(0,0,1920,1080);
 {const d=mk(1920,1080),h=d.getContext('2d');h.filter='blur(18px)';for(const[x,w,k]of[[120,130,'#163d48'],[430,80,'#113040'],[1440,120,'#142a3a'],[1720,170,'#0f1c2c']]){h.fillStyle=k;h.fillRect(x,-50,w,1200)}g.drawImage(d,0,0)}
 g.globalCompositeOperation='screen';blob(g,380,320,720,640,[50,150,170],.5);blob(g,1650,850,700,520,[96,40,130],.35);g.globalCompositeOperation='source-over';
 const z=o.z||1.06,F=mk(1920,1080),h=F.getContext('2d');h.translate(960,560);h.scale(z,z);h.translate(-(o.x??985),-(o.y??540));man(h,f,VAR[v]);
 g.drawImage(F,0,0);const R=mk(1920,1080),k=R.getContext('2d');k.drawImage(F,0,0);k.globalCompositeOperation='destination-out';k.drawImage(F,6,2.5);k.globalCompositeOperation='source-in';k.fillStyle=lin(k,250,0,1060,0,[0,'rgba(120,214,255,.95)'],[1,'rgba(110,190,240,0)']);k.fillRect(0,0,1920,1080);g.drawImage(R,0,0);g.globalCompositeOperation='screen';g.filter='blur(8px)';g.drawImage(R,0,0);g.filter='none';
 const rd=rng(5);for(let i=0;i<34;i++){const x=rd()*1920,y=rd()*1080,s=1.5+3*rd();blob(g,x,y,s*3,s*3,[150,220,240],.35*rd())}return c}
function frame(f,m){return shot(m||'a',f).toDataURL('image/png')}
// mode "sheet": the three next to each other
const frame1=frame;frame=function(f,m){if(m!='sheet')return frame1(f,m);const c=mk(2760,1080),g=c.getContext('2d');['a','b','c'].forEach((v,i)=>{g.drawImage(shot(v,f),440,0,910,1080,i*925,0,910,1080);g.font='bold 60px sans-serif';g.fillStyle='rgba(8,8,20,.6)';g.beginPath();g.arc(i*925+66,1010,42,0,TAU);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText('ABC'[i],i*925+66,1031)});return c.toDataURL('image/jpeg',.93)};

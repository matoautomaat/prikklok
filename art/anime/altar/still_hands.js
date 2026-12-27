// picture 2: the sign, seen from his own eyes; the giant waits behind it
function sleeve(g,s,dx=0,dy=0){g.save();g.translate(960+dx,dy);g.scale(s,1);
 fill(g,'300,800 230,840 150,1000 120,1160 1100,1200 1100,640 760,600 520,690',lin(g,200,700,900,1100,[0,'#1a1530'],[.5,'#0e0b1c'],[1,'#07060f']),90);
 fill(g,'300,800 226,844 150,1000 128,1160 300,1160 340,1010 420,890 540,770 470,720','#3f0a1a',90);fill(g,'330,850 262,930 214,1060 200,1170 300,1170 340,1010 420,890 480,810','#1d0510',90);
 st(g,'548,694 420,740 300,800 228,842 150,1000 120,1160',13,'#7a4a18',.1,.1);st(g,'546,690 418,735 298,795 224,840 146,1000 116,1160',6,'#f0c65a',.1,.1);
 for(const q of['560,720 520,860 520,1160','660,680 640,860 660,1160','780,640 800,860 840,1160'])st(g,q,10,'#262040',.3,.3);
 cloudM(g,610,860,1.1,-.25,'#8a5f28',4.6);cloudM(g,770,960,1.2,.15,'#8a5f28',4.6);cloudM(g,520,1010,1,-.1,'#8a5f28',4.6);
 g.restore()}
function gloom(g){g.fillStyle=lin(g,0,0,0,1080,[0,'#0b1f29'],[.55,'#123440'],[1,'#07121a']);g.fillRect(0,0,1920,1080);const d=mk(1920,1080),h=d.getContext('2d');h.filter='blur(12px)';
 blob(h,960,420,900,520,[70,170,165],.55);for(const[x,w,k]of[[60,150,'#0a1a24'],[330,90,'#0f2a35'],[1540,110,'#0f2a35'],[1800,170,'#08161f']]){h.fillStyle=k;h.fillRect(x-w/2,-40,w,1200)}
 h.save();h.translate(960,-150);h.scale(1.15,1.15);h.translate(-960,0);
 // the giant: shoulders, heavy head, two horns of stone, two small lights
 fill(h,'300,1100 330,640 480,430 700,350 800,330 790,220 700,150 640,40 760,110 860,150 960,130 1060,150 1160,110 1280,40 1220,150 1130,220 1120,330 1220,350 1440,430 1590,640 1620,1100','#081018',140);
 h.filter='blur(3px)';for(const s of[-1,1]){fill(h,`${960+s*40},262 ${960+s*62},240 ${960+s*96},236 ${960+s*84},258 ${960+s*60},268`,'#ff7a4a');blob(h,960+s*68,252,90,50,[255,90,50],.55)}h.restore();g.drawImage(d,0,0)}
const HANDLOOK={lit:'#efccc2',shade:'#a5788e',deep:'#63446f',line:'#34182f',light:[-.12,.86,.36],nail:'#f2cfc8',rim:{dir:[0,.75,-.7],col:'#a5efe2',a:.8},glow:{p:[0,12.5,0],r:26,col:'#d9a2ff'}};
function frame(f,m){const c=mk(1920,1080),g=c.getContext('2d');gloom(g);
 g.globalCompositeOperation='screen';blob(g,960,500,560,460,[130,60,220],.55);blob(g,960,480,210,200,[205,150,255],.6);g.globalCompositeOperation='source-over';
 const h=handPic(sign(0),{at:[0,21,42],to:[0,10.1,0],fov:35},HANDLOOK);g.drawImage(h,0,0);sleeve(g,1,70,120);sleeve(g,-1,-70,120);
 return c.toDataURL('image/png')}

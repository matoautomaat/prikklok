// picture 1: his face, large
function frame(f,m){const c=mk(1920,1080),g=c.getContext('2d');g.imageSmoothingQuality='high';
 g.fillStyle=lin(g,0,0,1920,1080,[0,'#0c2a34'],[.5,'#10222f'],[1,'#120f22']);g.fillRect(0,0,1920,1080);
 {const d=mk(1920,1080),h=d.getContext('2d');h.filter='blur(16px)';for(const[x,w,k]of[[120,120,'#173f48'],[420,70,'#13343f'],[1420,110,'#152c3a'],[1700,160,'#101e2e']]){h.fillStyle=k;h.fillRect(x,-50,w,1200)}g.drawImage(d,0,0)}
 g.globalCompositeOperation='screen';blob(g,360,300,700,620,[60,170,170],.5);blob(g,1700,900,700,500,[90,40,120],.3);g.globalCompositeOperation='source-over';
 const F=mk(1920,1080),h=F.getContext('2d');hero(h,f,{});
 g.drawImage(F,0,0);
 // cold rim: his shape minus the same shape moved right
 const R=mk(1920,1080),k=R.getContext('2d');k.drawImage(F,0,0);k.globalCompositeOperation='destination-out';k.drawImage(F,7,3);k.globalCompositeOperation='source-in';k.fillStyle=lin(k,250,0,1000,0,[0,'rgba(150,255,236,.95)'],[1,'rgba(120,220,220,0)']);k.fillRect(0,0,1920,1080);
 g.drawImage(R,0,0);g.globalCompositeOperation='screen';g.filter='blur(9px)';g.drawImage(R,0,0);g.filter='none';
 const rd=rng(5);for(let i=0;i<40;i++){const x=rd()*1920,y=rd()*1080,s=1.5+3*rd();blob(g,x,y,s*3,s*3,[150,240,230],.35*rd())}
 g.globalCompositeOperation='source-over';return c.toDataURL('image/png')}

[['',`window.site=(x,z)=>[-4.5+x,90+z]; window.ff=(s,stop)=>{let t=0;const n=g.w.look.U.night.value;while(t<s&&!(stop&&stop())){V.update(1/30,g.w.camera,n);t+=1/30;}return t.toFixed(1);}; window.sx=id=>V.by[id].b.x+4.5; window.who=()=>JSON.stringify(V.folk.filter(q=>q.P.seen&&q.P.d<70||q.in).map(q=>[q.id,q.in?'in':'',q.gone?'gone':'',q.box?'box':'',q.P.glow.toFixed(1),(q.P.x+4.5).toFixed(1),(q.P.z-90).toFixed(1),q.P.d.toFixed(0)].join(' ')));
 window.look=async(id,a,d,off=.32)=>{const P=V.by[id].P,b=P.yaw+a;g.set(P.x+Math.sin(b)*d,P.y+.3,P.z+Math.cos(b)*d,b+Math.PI+off);await new Promise(r=>setTimeout(r,1300));};
 hour(.45); {const [x,z]=site(12,-10); g.set(x,.6,z,2.4);} await nap(3500); return 'ok'`],
['k1.png',`V.now('v07',['eat','wall','0'],[...site(13.5,-16),0]); V.now('v08',['with','v07'],[...site(14,-17),0]); const t=ff(30,()=>V.by.v07.b.v<.05&&V.by.v07.b.z>90-15); ff(1.4); return t+who()`],
['k2.png',`{const [x,z]=site(6.5,2.4); g.set(x,.6,z,-1.57);} V.now('v19',['eat','bench3','0'],[...site(8,-6),-1]); V.by.v19.has.add('box'); await nap(1500); const t=ff(200,()=>V.by.v19.came&&!V.by.v19.in); V.by.v19.box=true; ff(.7); return t+who()`],
['k3.png',`ff(3.5); await look('v19',.35,3.4,.42); return who()`],
['k4.png',`hour(.86); await nap(6000); {const [x,z]=site(12.5,-6); g.set(x,.6,z,2.9);} let i=0; for(const [id,l] of [['v17',['eat','seat2','0']],['v18',['with','v17']],['v19',['eat','bench3','0']],['v22',['eat','view','4']],['v21',['eat','view','11']]]) V.now(id,l,[...site(13+(i%2)*.7,-15-i*2.4),0]),i++; await nap(1500); const t=ff(5); return t+who()+g.w.renderer.info.render.calls+' '+g.w.renderer.info.render.triangles`],
['k5.png',`V.by.v19.box=true; V.now('v19',['sit','bench3','0']); g.set(58,1,24,.9); ff(3); await look('v19',.45,3.4,.42); return who()`],
['k6.png',`await nap(500); g.set(3,2.3,25,-.05); await nap(3000); return who()`],
['k7.png',`g.set(5,2.3,-1.5,3.0); await nap(3000); const I=g.w.renderer.info.render; return I.calls+' '+I.triangles+who()`]]

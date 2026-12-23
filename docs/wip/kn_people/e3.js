[['',`window.site=(x,z)=>[-4.5+x,90+z]; window.ff=(s,stop)=>{let t=0;const n=g.w.look.U.night.value;while(t<s&&!(stop&&stop())){V.update(1/30,g.w.camera,n);t+=1/30;}return t.toFixed(1);}; window.go=(id,x,z,yaw)=>{const Q=V.by[id],[a,b]=site(x,z);Object.assign(Q.b,{x:a,y:.5,z:b,yaw,base:.4});Q.P.x=a;Q.P.z=b;}; window.who=()=>JSON.stringify(V.folk.filter(q=>(q.P.seen||q.gone)&&q.P.d<60||q.in).map(q=>[q.id,q.key,q.in?'in':'',q.gone?'gone':'',(q.P.x+4.5).toFixed(1),(q.P.z-90).toFixed(1)].join(' ')));
 window.look=async(id,a,d,off=.32)=>{const P=V.by[id].P,b=P.yaw+a;g.set(P.x+Math.sin(b)*d,P.y+.3,P.z+Math.cos(b)*d,b+Math.PI+off);await nap(1200);};window.nap=ms=>new Promise(r=>setTimeout(r,ms));
 hour(.66); {const [x,z]=site(7.6,3.6); g.set(x,.6,z,-2.0);} await nap(3500); for(let i=0;i<60&&!g.parts.resto?.crowd;i++)await nap(300); return ''+Object.keys(g.parts.resto?.P||{});`],
['i1.png',`for(const [i,id] of ['v07','v08','v23','v24','v19'].entries()){const q=V.by[id]; q.box=false;} go('v07',13,-11.5,0);go('v08',13.6,-12,0); const t=ff(60,()=>V.by.v07.in&&V.by.v07.b.x<site(2.2,0)[0]); return t+who()`],
['i2.png',`const t=ff(20,()=>V.by.v07.b.x<site(-1.6,0)[0]); return t+who()+g.w.renderer.info.render.calls+' '+g.w.renderer.info.render.triangles`],
['i3.png',`const a=ff(40,()=>V.by.v07.gone),b=ff(30,()=>V.by.v08.gone); return a+' '+b+who()`],
['i4.png',`const t=ff(140,()=>V.by.v07.came&&!V.by.v07.gone&&V.by.v07.b.x>site(.8,0)[0]); return t+who()+V.by.v07.box`],
['i5.png',`const t=ff(12,()=>!V.by.v07.in); ff(.8); await look('v07',.3,3); return t+who()+V.by.v07.box`],
['i6.png',`ff(8); await look('v07',.5,3.2); return V.by.v07.leg+who()`],
['i7.png',`hour(.86); await nap(6000); await look('v19',.5,3.4); return V.by.v19.key+who()+V.by.v19.P.glow`],
['i8.png',`const Q=V.by.v19; Q.box=true; const t=ff(400,()=>Q.plan[0]==='sit'&&Q.seat&&Q.P.things.box?.at); ff(3); await look('v19',.55,3.2,.4); return t+Q.box`],
['i9.png',`g.set(5,2.3,-1.5,3.0); await nap(2500); const n=60,t0=performance.now(); for(let i=0;i<n;i++)V.update(1/60,g.w.camera,1); return JSON.stringify({ms:((performance.now()-t0)/n).toFixed(2),calls:g.w.renderer.info.render.calls,tri:g.w.renderer.info.render.triangles,vt:V.B.tris})`]]

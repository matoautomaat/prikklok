[['',`window.site=(x,z)=>[-4.5+x,90+z]; window.ff=(s,stop)=>{let t=0;const n=g.w.look.U.night.value;while(t<s&&!(stop&&stop())){V.update(1/30,g.w.camera,n);t+=1/30;}return t.toFixed(1);}; window.go=(id,x,z,yaw)=>{const Q=V.by[id],[a,b]=site(x,z);Object.assign(Q.b,{x:a,y:.5,z:b,yaw,base:.4});Q.P.x=a;Q.P.z=b;}; window.who=()=>JSON.stringify(V.folk.filter(q=>q.P.seen||q.gone).map(q=>[q.id,q.key,q.in?'in':'',q.gone?'gone':'',(q.P.x+4.5).toFixed(1),(q.P.z-90).toFixed(1)].join(' ')));
 hour(.4); {const [x,z]=site(12.5,-10.5); g.set(x,.6,z,2.4);} await nap(2500); return ''+Object.keys(g.parts.resto?.P||{});`],
['h1.png',`ff(30,()=>false); go('v07',14.6,-14.5,0);go('v08',15.4,-14.8,0);go('v19',12,-9,-1); const t=ff(12,()=>V.by.v07.b.v<.05&&Math.abs(V.by.v07.P.x+4.5-15)<1.2); ff(1.2); return t+who()`],
['h2.png',`{const [x,z]=site(7.4,4.4); g.set(x,.5,z,-2.2);} await nap(2500); go('v19',6,1,-1.57); const t=ff(40,()=>V.by.v07.b.x<site(4.2,0)[0]); ff(.4); return t+who()`],
['h3.png',`const t=ff(20,()=>V.by.v07.b.x<site(-.2,0)[0]); return t+who()+g.w.renderer.info.render.calls+' '+g.w.renderer.info.render.triangles`],
['h4.png',`const t=ff(12,()=>V.by.v08.gone); return t+who()`],
['h5.png',`const t=ff(140,()=>V.by.v07.came&&!V.by.v07.gone&&V.by.v07.b.x>site(1.2,0)[0]); return t+who()`],
['h6.png',`const t=ff(12,()=>!V.by.v07.in); ff(1); const P=V.by.v07.P,a=P.yaw+.35; g.set(P.x+Math.sin(a)*2.6,.5,P.z+Math.cos(a)*2.6,a+Math.PI); await nap(1500); return t+who()+V.by.v07.box`],
['h7.png',`hour(.72); await nap(5000); {const [x,z]=site(9,-2); g.set(x,.5,z,-1.2);} await nap(2500); go('v17',15,-15,0);go('v18',15.6,-15.3,0); go('v23',11,-7,-.8);go('v24',10.4,-7.6,-.8); const t=ff(30,()=>V.by.v17.b.z>site(0,-3)[1]);  return t+who()`],
['h8.png',`hour(.86); await nap(6000); g.set(3.2,1.8,24,.2); await nap(3000); ff(20); return who()`],
['h9.png',`const Q=V.by.v19; const t=ff(300,()=>Q.plan[0]==='sit'&&Q.seat); ff(3); const s=await see('v19',.3,2.8); return t+Q.box+s`]]

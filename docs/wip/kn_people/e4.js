[['',`window.site=(x,z)=>[-4.5+x,90+z]; window.ff=(s,stop)=>{let t=0;const n=g.w.look.U.night.value;while(t<s&&!(stop&&stop())){V.update(1/30,g.w.camera,n);t+=1/30;}return t.toFixed(1);}; window.who=()=>JSON.stringify(V.folk.filter(q=>(q.P.seen||q.gone)&&q.P.d<60||q.in).map(q=>[q.id,q.in?'in':'',q.gone?'gone':'',q.box?'box':'',(q.P.x+4.5).toFixed(1),(q.P.z-90).toFixed(1)].join(' '))); window.sx=id=>V.by[id].b.x+4.5;
 window.look=async(id,a,d,off=.32)=>{const P=V.by[id].P,b=P.yaw+a;g.set(P.x+Math.sin(b)*d,P.y+.3,P.z+Math.cos(b)*d,b+Math.PI+off);await new Promise(r=>setTimeout(r,1300));};
 hour(.45); {const [x,z]=site(8.5,2.6); g.set(x,.6,z,-1.75);} await nap(3500); for(let i=0;i<60&&!g.parts.resto?.crowd;i++)await nap(300); return ''+Object.keys(g.parts.resto?.P||{});`],
['j1.png',`V.now('v07',['eat','wall','0'],[...site(13.5,-12),0]); V.now('v08',['with','v07'],[...site(14,-12.6),0]); V.now('v23',['eat','view','7'],[...site(14,-16),0]); V.now('v24',['with','v23'],[...site(14.8,-16),0]); const t=ff(60,()=>V.by.v07.in&&sx('v07')<2); return t+who()`],
['j2.png',`const t=ff(20,()=>V.by.v08.in||sx('v08')<1.8); return t+who()`],
['j3.png',`const t=ff(60,()=>V.by.v23.in&&sx('v23')<3); return t+who()`],
['j4.png',`const t=ff(200,()=>V.by.v07.came&&!V.by.v07.gone&&sx('v07')>1.5); return t+who()`],
['j5.png',`const t=ff(12,()=>!V.by.v07.in); ff(1.2); {const P=V.by.v07.P; g.set(P.x+3.4,.5,P.z+.6,-1.9);} await nap(1300); return t+who()`],
['j6.png',`V.by.v07.box=true; ff(9); await look('v07',.5,4.2,.4); return who()`],
['j7.png',`hour(.86); await nap(6000); {const [x,z]=site(11,-10); g.set(x,.6,z,-.75);} V.now('v17',['eat','seat2','0'],[...site(13.5,-14),0]); V.now('v18',['with','v17'],[...site(14,-14.6),0]); V.now('v19',['eat','bench3','0'],[...site(12.4,-15),0]); await nap(2500); const t=ff(60,()=>V.by.v17.b.z>90-6); return t+who()`],
['j8.png',`ff(200,()=>V.by.v19.came&&!V.by.v19.in); V.by.v19.box=true; ff(400,()=>V.by.v19.seat); ff(4); await look('v19',.55,3.2,.4); const f=['village','night','finds','dragons','alive','beasts'],R=g.w.renderer; return V.by.v19.box+who()+R.info.render.calls`],
['j9.png',`hour(.86); g.set(5,2.3,-1.5,3.0); await nap(3000); const I=g.w.renderer.info.render,a=[I.calls,I.triangles]; V.B.group.visible=false; await nap(1500); const b=[I.calls,I.triangles]; V.B.group.visible=true; await nap(800); return JSON.stringify({with_:a,without:b})`]]

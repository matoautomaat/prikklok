[['', `if(!V) return 'no village: '+Object.keys(g.parts); return JSON.stringify({n:V.folk.length,bad:V.folk.filter(q=>q.bad).map(q=>q.id)})`],
['a1.png', `g.set(5.6,2.2,12.6,1.2); await nap(2500); return JSON.stringify({near:V.near?.id,seen:V.folk.filter(q=>q.P.seen).map(q=>q.id+' '+q.key+' '+q.P.d.toFixed(0)).join(', '),tris:V.B.tris,calls:g.w.renderer?.info.render.calls,tri:g.w.renderer?.info.render.triangles})`],
['a2.png', `g.set(7.6,2.2,12.9,1.6); await nap(1200); const o=V.near?.id; V.near?.use(); await nap(2500); return JSON.stringify({o,busy:V.busy,p:[g.at.x,g.at.y,g.at.z,g.at.yaw]})`],
['a3.png', `V.near?.use(); await nap(1500); g.set(4.6,0,-22.6,1.5); await nap(2500); return JSON.stringify({near:V.near?.id,busy:V.busy})`],
['a4.png', `g.set(2,0.5,-19,-2.2); await nap(2500); return JSON.stringify({near:V.near?.id,tag:V.TAG.it?.id})`],
['a5.png', `g.set(1.5,1,24,-0.55+0); await nap(2500); const K=V.by.v04.P; return JSON.stringify({near:V.near?.id,kite:K.things.kite?.at,ch:[K.x,K.y,K.z]})`],
['a6.png', `const q=V.by.v21.P; g.set(q.x+3,q.y,q.z+3,Math.atan2(-3,-3)); await nap(2500); return JSON.stringify({near:V.near?.id,key:V.by.v21.key})`],
['d4.png',`return see('v11',.9,3)`],['d5.png',`return see('v12',2.6,2.6)`],['d6.png',`return see('v13',.7,2.8)`],['d7.png',`return see('v14',.9,2.6)`],['d8.png',`return see('v15',1.1,3)`],['d9.png',`return see('v20',.8,3)`]]
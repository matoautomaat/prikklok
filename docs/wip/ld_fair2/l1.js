await ev(()=>{window.LN=on=>{let n=0;__sky.w.scene.getObjectByName('turtle').traverse(o=>{if(o.name==='line'){o.visible=on;n++;}});return n;}}); const T0=await ev(()=>LN(true)); log(T0);
for (const [n,x,z,yaw] of [['a',0,42.4,Math.PI+1.05],['b',-55,14,Math.PI*1.5]]) for (const on of [true,false]) { await ev(async([x,z,yaw,on])=>{const y=__sky.C.solids[0].top(x,z);LN(on);__sky.set(x,y,z,yaw);await VT.run(.6);__sky.cam.yaw=yaw;await VT.pics(2);},[x,z,yaw,on]); await shot('l_'+n+(on?1:0)); }
await ev(()=>LN(true));

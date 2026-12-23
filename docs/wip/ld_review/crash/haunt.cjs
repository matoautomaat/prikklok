require('./lib.cjs')('place=haunt&at=table&film=0&fresh=1&me=c2',async p=>{
 await p.touchscreen.tap(200,300);await p.waitForTimeout(5000);
 console.log('music',await p.evaluate(()=>JSON.stringify([__mus,__aud.M.on,__aud.M.ready,__aud.n,__aud.ctx?.state])));
 const st=()=>p.evaluate(()=>{const c=__sky.w.people.list.get('me');return JSON.stringify({busy:__sky.resto?.busy,near:__sky.resto?.near?.id,root:c.root.position.toArray().map(v=>+v.toFixed(2)),rootYaw:c.root.rotation.y.toFixed(2),atYaw:__sky.at.yaw.toFixed(2),kind:c.motion.kind,vis:c.root.visible});});
 console.log(await st());await p.evaluate(()=>{const L=__sky.resto;L.soft=true;L.stop();L.state.lit=['vault','library','music','child','attic'];});await p.waitForTimeout(1500);console.log('lit',await st());
 await p.waitForTimeout(9000);console.log(await st());if((await st()).includes('"sit"')||1)await p.evaluate(()=>{const n=__sky.resto.near;console.log('near',n?.id);if(n?.id==='sit')n.use();});await p.waitForTimeout(2500);console.log('sat',await st());await p.screenshot({path:'seat.png'});
});

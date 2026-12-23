require('./lib.cjs')('place=fair&at=buns&film=0&fresh=1&me=c1',async p=>{
 await p.touchscreen.tap(200,300);await p.waitForTimeout(6000);
 console.log('music calls',await p.evaluate(()=>JSON.stringify(__mus)),'on',await p.evaluate(()=>JSON.stringify({on:__aud.M.on,ready:__aud.M.ready,mode:__aud.WISH.mode,notes:__aud.n,ctx:__aud.ctx?.state})));
 await p.waitForTimeout(6000);console.log('later',await p.evaluate(()=>JSON.stringify({on:__aud.M.on,ready:__aud.M.ready,notes:__aud.n,ctx:__aud.ctx?.state})));
 const st=()=>p.evaluate(()=>JSON.stringify({busy:__sky.resto?.busy,near:__sky.resto?.near?.id,state:__sky.state,at:[__sky.p.x.toFixed(2),__sky.p.z.toFixed(2)],v:Math.hypot(__sky.p.vx,__sky.p.vz).toFixed(2),kind:__sky.w.people.list.get('me').motion.kind}));
 console.log('before',await st());await p.evaluate(()=>__sky.resto.near.use());await p.waitForTimeout(2500);console.log('in',await st());await p.evaluate(()=>__sky.resto.near.use());await p.waitForTimeout(1500);console.log('out',await st());
 await p.keyboard.down('w');for(let i=0;i<4;i++){await p.waitForTimeout(500);console.log('walk',await st());}await p.screenshot({path:'walk.png'});await p.keyboard.up('w');
});

require('./lib.cjs')('place=haunt&at=table&film=0&me=c2',async p=>{
 await p.waitForTimeout(4000);
 const st=()=>p.evaluate(()=>{const c=__sky.w.people.list.get('me');return JSON.stringify({busy:__sky.resto?.busy,near:__sky.resto?.near?.id,root:c.root.position.toArray().map(v=>+v.toFixed(2)),rootYaw:c.root.rotation.y.toFixed(2),atYaw:__sky.at.yaw.toFixed(2),kind:c.motion.kind,vis:c.root.visible});});
 console.log(await st());await p.evaluate(()=>{__sky.set(-6.3,__sky.p.y,-12.7,3.14);});await p.waitForTimeout(800);console.log(await st());await p.evaluate(()=>__sky.act());await p.waitForTimeout(3000);console.log('sat',await st());await p.evaluate(()=>__sky.ui.on.stay());await p.waitForTimeout(1500);await p.screenshot({path:'seat.png'});
},{init:()=>{localStorage.setItem('wolkentuin.haunt.1',JSON.stringify({soft:true,lit:['vault','library','music','child','attic'],done:1,sat:0,seed:3}));}});

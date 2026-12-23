require('./lib.cjs')('place=fair&at=buns&film=0&fresh=1&me=c1',async p=>{
 await p.touchscreen.tap(200,300);await p.waitForTimeout(3000);
 const st=()=>p.evaluate(()=>JSON.stringify({busy:__sky.resto?.busy,at:[__sky.p.x.toFixed(2),__sky.p.z.toFixed(2)],v:Math.hypot(__sky.p.vx,__sky.p.vz).toFixed(2),kind:__sky.w.people.list.get('me').motion.kind}));
 const back=await p.evaluate(()=>({x:__sky.p.x,y:__sky.p.y,z:__sky.p.z,yaw:__sky.p.yaw}));
 const walk=async(n,k)=>{await p.keyboard.down(k);for(let i=0;i<5;i++){await p.waitForTimeout(500);console.log(n,await st());}if(n==='after')await p.screenshot({path:'walk.png'});await p.keyboard.up(k);await p.waitForTimeout(600);};
 await walk('first','s');await p.evaluate(b=>__sky.set(b.x,b.y,b.z,b.yaw),back);await p.waitForTimeout(800);
 await p.evaluate(()=>__sky.resto.near.use());await p.waitForTimeout(2500);await p.evaluate(()=>__sky.resto.near.use());await p.waitForTimeout(1500);console.log('out',await st());
 await walk('after','s');await p.evaluate(()=>{__sky.parts.resto;});await p.keyboard.press('Space');await p.waitForTimeout(250);console.log('jump',await st());await p.waitForTimeout(20000);console.log('20 s later',await st());await walk('again','d');
});

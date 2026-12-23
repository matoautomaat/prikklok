require('./lib.cjs')('place=fair&at=buns&film=0&me=c3&fresh=1',async p=>{
 await p.waitForTimeout(3000);await p.evaluate(()=>{window.__old=__sky.w;__sky.parts.travel.fly('castle');});
 await p.waitForFunction(()=>window.__sky&&__sky.w!==__old&&__sky.state==='play'&&!__sky.scene&&!__sky.parts.travel?.busy,null,{timeout:90000});await p.waitForTimeout(4000);
 const st=()=>p.evaluate(()=>JSON.stringify({key:__sky.C.plan?'castle':'?',p:[__sky.p.x,__sky.p.y,__sky.p.z].map(v=>+v.toFixed(1)),busy:!!__sky.parts.travel?.busy,scene:!!__sky.scene,saved:__sky.save.at,state:__sky.state}));
 console.log('landed',await st());await p.evaluate(()=>{const q=__sky.resto.where('library');__sky.set(q.x,q.y,q.z,q.yaw);});await p.waitForTimeout(1500);await p.evaluate(()=>{dispatchEvent(new Event('pagehide'));});console.log('upstairs in the castle',await st());
 await p.evaluate(()=>{window.__old=__sky.w;__sky.w.renderer.forceContextLoss();});
 await p.waitForFunction(()=>window.__sky&&__sky.w!==__old&&__sky.state==='play',null,{timeout:90000});await p.waitForTimeout(1200);console.log('after the card was lost',await st());await p.waitForTimeout(12000);console.log('later',await st());
},{max:230000});

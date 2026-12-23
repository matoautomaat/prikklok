await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.4'); await shot('start');
const F = await ev(() => { window.F2 = {
 info(){ const g=__sky,r=g.resto; return {busy:r?.busy||'',at:BOT.at(),btn:g.offer?.label,state:g.state,sc:!!g.scene,calls:g.w.renderer.info.render.calls,tri:Math.round(g.w.renderer.info.render.triangles/1000)+'k',hero:!!g.w.people.list.get('me')?.root.visible,errs:VT.errs.splice(0)}; },
 btn(){ return [...document.querySelectorAll('.sky button')].filter(b=>b.offsetParent&&+getComputedStyle(b).opacity>.3&&!b.closest('[inert]')).map(b=>{const r=b.getBoundingClientRect();return (b.className.split(' ').pop()+':'+b.innerText.trim().slice(0,24)).replace(/\n/g,' ')+'@'+[r.x,r.y,r.width,r.height].map(Math.round)}); },
 async free(){ const g=__sky,p0=[g.p.x,g.p.z],y0=g.cam.yaw; await VT.run(1.2); BOT.reset(); BOT.stick(0.15,1); await VT.run(1.2); BOT.stick(0.2,-1); await VT.run(1.2); BOT.stick(0,0); const c=g.w.camera.position,d=Math.hypot(g.p.x-p0[0],g.p.z-p0[1]); return {walked:+d.toFixed(1),dist:+Math.hypot(c.x-g.at.x,c.y-g.at.y-1.3,c.z-g.at.z).toFixed(1),fov:Math.round(g.w.camera.fov),yawFree:null,busy:g.resto.busy||'',playing:g.w.playing}; } }; return 1; });
log(await ev(async()=>{ const g=__sky,R=g.resto.rides.swing; return [R.at, await BOT.go({x:R.at[0]+4.2,y:0.5,z:R.at[2]+2.0},{near:1})]; }));
log(await ev(()=>[F2.info(),F2.btn()])); await shot('sw0');
log(await ev(()=>H.press())); await ev(()=>VT.run(4)); log(await ev(()=>[F2.info(),F2.btn()])); await shot('sw1');
await ev(()=>VT.run(6)); await shot('sw2'); await ev(async()=>{BOT.jump(true);await VT.run(.1);BOT.jump(false);await VT.run(1.5);}); await shot('sw3');
log(await ev(async()=>[await H.press(),await VT.run(2.5),F2.info(),await F2.free(),F2.info()])); await shot('sw4');

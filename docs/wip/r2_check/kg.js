window.__skip=true; const snap=async n=>{ window.__skip=false; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); LG.push('IMG '+n+' '+(()=>{ w.render(1/60); return cv.toDataURL('image/jpeg',.85); })().split(',')[1]); say([n,w.renderer.info.render.calls,w.renderer.info.render.triangles]); window.__skip=true; };
const ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:77,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));
const frame=()=>new Promise(r=>requestAnimationFrame(r));
await spot(-21.25,-1.5,1.57,900); say(['near',R.near?.id,R.near?.label]); R.near?.use(); await nap(900); await snap('kg0');
let t0=performance.now(); ev('pointerdown',100,400); let x=100, s=1, shot=0; while(K.busy && K.state.n<5 && performance.now()-t0<14000){ x+=s*30; if(x>300||x<90) s=-s; ev('pointermove',x,400); await frame(); if(K.state?.n>=2&&!shot){ shot=1; await snap('kg1'); } } ev('pointerup',x,400); say(['fold n',K.state?.n,K.busy,(performance.now()-t0)|0]); await nap(900); await snap('kg2'); for(let i=0;i<60&&K.busy;i++) await nap(100); say(['after',K.busy]); await nap(300); await snap('kg3');
window.__skip=false;

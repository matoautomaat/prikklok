await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.4');
log(await ev(async()=>{const g=__sky,J=g.C.jetty,sx=Math.sin(J.yaw),sz=Math.cos(J.yaw); try{await __sky.parts.audio?.unlock?.()}catch{} g.set(J.x+sx*3.6,J.y,J.z+sz*3.6,J.yaw);await VT.run(1);return [g.offer?.label,!!g.parts.travel.sound];}));
await press('.'); await run(1.2); await shot('f0'); log(await ev(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim()+'|'+b.className).filter(s=>s.length>2).slice(0,20)));

const h=g.resto.where('bar'), m=()=>g.w.renderer.info.memory, out=[]; const say=t=>out.push(t+' inn '+!!g.resto.P.inn+' tex '+m().textures+' geo '+m().geometries);
say('start'); for (let k=0;k<2;k++) { g.set(h.x,h.y,h.z-180,0); await nap(3000); say('away'); g.set(h.x,h.y,h.z,0); for(let i=0;i<80&&!g.resto.P.inn;i++) await nap(100); await nap(1500); say('back'); } return out.join(' | ');

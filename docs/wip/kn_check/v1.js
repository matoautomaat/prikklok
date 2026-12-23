// lamp before the lens at night; show pictures; people near the lens
await run('await __day(.87)');
await run(`const L = g.C.lanterns.slice().sort((a, b) => Math.hypot(a.x + 3, a.z + 22) - Math.hypot(b.x + 3, b.z + 22))[0]; const d = 1.4; await __put(L.x + d, L.y + .3, L.z, Math.PI / 2); await go(2)`); await shot('v_lamp');
await at('camp'); await go(2); await shot('v_camp'); await run('g.cam.yaw += Math.PI; await go(1.5)'); await shot('v_camp2');
await at('falls'); await go(3); await shot('v_falls'); await at('far'); await go(3); await shot('v_far'); await run('g.cam.yaw += Math.PI; g.cam.pitch = .05; await go(2)'); await shot('v_far2'); 
await at('hall'); await go(1); await shot('v_hall'); await at('road'); await run('await go(3); g.cam.yaw += Math.PI*.9; await go(1)'); await shot('v_road'); await at('ember'); await go(2); await shot('v_ember');

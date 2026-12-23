await at('bar'); await run('await go(2)'); await shot('d2');
log(await run(`const c = g.w.camera.position; const o = []; g.w.scene.traverseVisible(m => { if (m.isMesh || m.isInstancedMesh) { const e = m.matrixWorld.elements; const d = Math.hypot(e[12]-c.x, e[13]-c.y, e[14]-c.z); if (d < 6) o.push([m.name || m.parent?.name, d.toFixed(1), m.material.name, m.parent?.name].join(' ')); } }); return JSON.stringify([c.x,c.y,c.z]) + o.join('\\n')`));
log(await run(`const n = Object.keys(P.resto||{}); return n + ' | ' + Object.keys(P.resto.crowd||{}) `));

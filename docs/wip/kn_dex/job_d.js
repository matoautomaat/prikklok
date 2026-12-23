{"query":"hour=0.4","save":"full","w":844,"h":390}
//=d1_full.png
await until(() => g.parts.nametag, 60000); await g.openBook('twelve'); await until(() => $('.dx-grid')); await nap(7000); return $$('.dx-tabs button').map(b => b.innerText.replace(/\s+/g, ' '));
@@
//=d2_full_up.png
//~390,844
$('.sky-roll').scrollTop = 999; await nap(4000); const i = g.w.renderer.info; return { calls: i.render.calls, tri: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures };
@@
const m = () => { const i = g.w.renderer.info.memory; return [i.geometries, i.textures]; }, a = m(); for (let r = 0; r < 25; r++) { g.closeBook(); await nap(60); await g.openBook('twelve'); $$('.dx-c')[r % 12].click(); await nap(200); } return { before: a, after: m(), nodes: document.querySelectorAll('*').length };

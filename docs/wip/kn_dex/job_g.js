{"query":"hour=0.4","save":"full"}
//=g1_full.png
await until(() => g.parts.nametag, 60000); await g.openBook('twelve'); await until(() => $('.dx-grid')); const t = Date.now(), ok = await until(() => $$('.dx-c canvas[data-face]').length && !$$('.dx-c canvas[data-face][hidden]').length, 60000); return { painted: ok, ms: Date.now() - t, left: $$('.dx-c canvas[hidden]').length };
@@
const m = () => { const i = g.w.renderer.info.memory; return [i.geometries, i.textures]; }, out = []; for (let r = 0; r < 24; r++) { g.closeBook(); await nap(60); await g.openBook('twelve'); $$('.dx-c')[r % 12].click(); await nap(250); if (r % 8 === 7) out.push(m()); } return { memory: out, nodes: document.querySelectorAll('*').length };

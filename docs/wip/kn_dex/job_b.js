{"query":"hour=0.92&lang=zh","save":"some","w":360,"h":740}
//=b1_tag_new_night.png
await until(() => g.parts.nametag, 60000); const r = await near(q => !g.store.state.book[q.species] && !g.store.state.pages[q.species]); const n = g.parts.nametag.now, v = n && g.w.camera.position.clone().set(n.o.b.x, n.o.b.y + 0.4, n.o.b.z).project(g.w.camera); return r + ' [on screen x ' + (v ? v.x.toFixed(2) + ' y ' + v.y.toFixed(2) + ' side ' + n.side.toFixed(2) : '-') + '] ' + $('.sky-near').className + ' ' + $('.sky-near').innerText.replace(/\s+/g, ' ') + ' ' + JSON.stringify($('.sky-near').getBoundingClientRect());
@@
//=b2_gone.png
const f = g.parts.nametag.now; g.set(g.C.start.x, g.C.start.y + 1, g.C.start.z + 4, 0); await nap(6000); return { before: !!f, after: g.parts.nametag.now ? g.parts.nametag.now.wild.species : null };
@@
//=b3_grid.png
await g.openBook('twelve'); await until(() => $('.dx-grid')); await nap(5500); return $$('.dx-tabs button').map(b => b.innerText.replace(/\s+/g, ' '));
@@
//=b4_page.png
$('.dx-c.s2').click(); await nap(2500);
@@
//=b5_finds.png
$('[data-dex=back]').click(); await nap(300); $('[data-dex=part][data-v=finds]').click(); await nap(2500);

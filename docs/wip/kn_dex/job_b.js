{"query":"hour=0.92&lang=zh","save":"old","w":360,"h":740}
//=b1_tag_new_night.png
await until(() => g.parts.nametag, 60000); const r = await near(q => !g.store.state.book[q.species]); return r + ' ' + $('.sky-near').className + ' ' + $('.sky-near').innerText + ' ' + JSON.stringify($('.sky-near').getBoundingClientRect());
@@
//=b2_gone.png
const f = g.parts.nametag.now; g.set(g.C.start.x, g.C.start.y + 1, g.C.start.z + 40, 0); await nap(400); const a = $('.sky-near').classList.contains('is-on'); await nap(3200); return { before: !!f, stillAfter400ms: a, after: $('.sky-near').classList.contains('is-on'), wish: getComputedStyle($('.sky-wish')).opacity };
@@
//=b3_grid.png
await g.openBook('twelve'); await until(() => $('.dx-grid')); await nap(5500); return $$('.dx-tabs button').map(b => b.innerText.replace(/\s+/g, ' '));
@@
//=b4_page.png
$('.dx-c.s2').click(); await nap(2500);
@@
//=b5_side.png
//~740,360
await nap(1200);

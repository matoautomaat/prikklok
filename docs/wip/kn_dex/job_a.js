{"query":"hour=0.4","save":"some"}
//=a1_grid.png
await until(() => g.parts.nametag, 60000); await g.openBook('twelve'); await until(() => $('.dx-grid')); const t = Date.now(); await until(() => $$('.dx-c canvas[data-face]').length && !$$('.dx-c canvas[data-face][hidden]').length, 60000); await nap(1000); return { ms: Date.now() - t, cells: $$('.dx-c').length, later: $$('.dx-c canvas[data-later]').length };
@@
//=a2_caught.png
$('.dx-c.s2').click(); await nap(2500);
@@
//=a3_unmet.png
$('[data-dex=back]').click(); await nap(500); $('.dx-c.s0').click(); await nap(4000);
@@
//=a4_met.png
$('[data-dex=back]').click(); await nap(500); $('.dx-c.s1').click(); await nap(3500);
@@
//=a5_tag_new.png
g.closeBook(); await nap(600); const r = await near(q => !g.store.state.pages[q.species] && !g.store.state.book[q.species]); return r + ' ' + $('.sky-near').className + ' ' + $('.sky-near').getBoundingClientRect().height + ' ' + Object.keys(g.store.state.pages);
@@
//=a6_tag_have.png
const r = await near(q => g.store.state.book[q.species], 3); return r + ' ' + $('.sky-near').getBoundingClientRect().height + ' ' + g.ui.acting;
@@
//=a7_tag_side.png
//~844,390
await nap(1500); return $('.sky-near').getBoundingClientRect().height + ' ' + g.ui.acting;
@@
//=a8_grid_side.png
await g.openBook('twelve'); await nap(3500);

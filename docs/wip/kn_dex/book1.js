await g.openBook('twelve'); await until(() => $('.dx-grid')); const t = Date.now(); await until(() => $$('.dx-c canvas[data-face]').length && !$$('.dx-c canvas[data-face][hidden]').length, 30000); await nap(800); return { ms: Date.now() - t, cells: $$('.dx-c').length, later: $$('.dx-c canvas[data-later]').length, head: $('.dx-head,.dx-two')?.innerText, tabs: $$('.dx-tabs button').map(b => b.innerText.replace(/\n/g, ' ')) };
@@
$('.dx-c.s2').click(); await nap(2500);
@@
$('[data-dex=back]').click(); await nap(500); $('.dx-c.s0').click(); await nap(3500);
@@
$('[data-dex=back]').click(); await nap(500); $('.dx-c.s1').click(); await nap(3000);

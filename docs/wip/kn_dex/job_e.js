{"query":"hour=0.02&lang=nl&weather=rain","save":"some","w":360,"h":740}
//=e1_night.png
await until(() => g.parts.nametag, 60000); const r = await near(q => !g.store.state.book[q.species], 6); return r + ' ' + $('.sky-near').className + ' wish ' + getComputedStyle($('.sky-wish')).opacity + ' ' + $('.sky-near').innerText.replace(/\s+/g, ' ');
@@
const N = g.parts.nametag, t = performance.now(); for (let i = 0; i < 2000; i++) N.update(0.016, true); return { msPer1000: ((performance.now() - t) / 2).toFixed(1) };
@@
const on = () => $('.sky-near').classList.contains('is-on'); const a = on(); await g.openBook('twelve'); await nap(600); const b = on(); g.closeBook(); await nap(1500); return { walking: a, book: b, back: on() };
@@
//=e2_fight.png
const r = await near(q => !g.store.state.book[q.species], 2.5), on = () => $('.sky-near').classList.contains('is-on'), a = on(); g.act(); await nap(6000); return { r, walking: a, scene: !!g.scene, fight: on() };

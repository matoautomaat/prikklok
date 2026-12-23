const nap2 = 'const cam = () => ({calls: g.w.renderer.info.render.calls, tri: g.w.renderer.info.render.triangles});';
module.exports = [{ q: 'hour=0.66', shots: [
  ['g1_see.png', nap2 + 'const o = g.C.tea; g.set(o.x + Math.sin(o.yaw||0) * 6, o.y, o.z + Math.cos(o.yaw||0) * 6, (o.yaw||0) + Math.PI); await nap(2600); return cam();'],
  ['g1_near.png', nap2 + 'const o = g.C.tea; g.set(o.x + Math.sin(o.yaw||0) * 2.2, o.y, o.z + Math.cos(o.yaw||0) * 2.2, (o.yaw||0) + Math.PI); await nap(2600); return { ...cam(), offer: g.offer?.key, name: g.offer?.name, label: g.offer?.label };'],
  ['g1_no.png', 'g.offer?.do(); await nap(700); return g.store.state.owned;'],
  ['g1_book.png', 'await g.openBook("me"); await nap(900); document.querySelector("[data-shut=asami]")?.click(); await nap(400); return [...document.querySelectorAll(".sky-two button")].map(b => b.textContent || b.dataset.shut);'],
  ['g1_film.png', 'g.closeBook(); await nap(400); const c = g.store.state.creatures[0]; try { c.level = 16; } catch (e) { return "frozen"; } await nap(4500); const o = g.C.tea; const off = g.offer; off?.do(); await nap(1700); return { offer: off?.key, lvl: g.store.state.creatures[0].level, own: g.store.state.owned };', 0],
  ['g1_film2.png', 'await nap(900);', 0],
  ['g1_after.png', 'await nap(3000); return g.store.state.owned;', 0],
  ['g1_book2.png', 'await g.openBook("me"); await nap(700); document.querySelector("[data-look=who][data-v=asami]")?.click(); await nap(2500); return g.save.look;'],
  ['g1_me.png', 'g.closeBook(); await nap(2500); return g.save.look;'],
] }];

const free = (x, y, z, tx, ty, tz) => `g.G.lens = c => { c.position.set(${x}, ${y}, ${z}); c.lookAt(${tx}, ${ty}, ${tz}); c.updateMatrixWorld(); };`;
module.exports = [{ q: 'hour=0.72', shots: [
  ['e_tea.png', 'const o = g.C.tea; g.set(o.x + 0.8, o.y, o.z + 2.4, Math.PI + 0.3); await nap(9000); const A = g.w.scene.getObjectByName("asami"); return { near: g.offer?.key, label: g.offer?.label };'],
  ['e_tea2.png', 'const o = g.C.tea; const y = o.y; g.G.lens = c => { c.position.set(o.x + 1.6, y + 1.5, o.z + 2.6); c.lookAt(o.x - 0.6, y + 0.8, o.z); c.updateMatrixWorld(); }; await nap(1500);'],
  ['e_no.png', 'g.G.lens = null; await nap(500); g.offer?.do(); await nap(1500); return document.querySelector(".sky-say")?.textContent;', 0],
  ['e_wide.png', 'const o = g.C.tea; g.G.lens = c => { c.position.set(o.x + 7, o.y + 4, o.z + 9); c.lookAt(o.x - 1.5, o.y + 0.8, o.z); c.updateMatrixWorld(); }; await nap(1500);'],
  ['e_join.png', 'g.G.lens = null; const real = g.store.state.creatures[0]; if (real) real.level = 16; await nap(3500); const k = g.offer?.key; g.offer?.do(); await nap(2600); return { k, o: g.store.state.owned, lv: real?.level };', 0],
  ['e_join2.png', 'await nap(6500); return F.shown?.id;', 0],
] }, { q: 'hour=0.9', shots: [
  ['e_night.png', `{ const o = F.cats[4]; g.set(o.x + 1.2, o.y, o.z + 2, Math.PI); g.G.lens = c => { c.position.set(o.x + 0.2, o.y + 0.8, o.z + 2.3); c.lookAt(o.x, o.y + 0.35, o.z); c.updateMatrixWorld(); }; } await nap(2500);`],
  ['e_chestn.png', `{ const o = F.chests[1], a = o.yaw || 0; g.G.lens = null; g.set(o.x + Math.sin(a) * 4.5, o.y, o.z + Math.cos(a) * 4.5, a + Math.PI); } await nap(3000);`],
  ['e_roof.png', `{ const o = F.chests.find(c => c.area === 'resto'), a = o.yaw || 0; g.set(o.x + Math.sin(a) * 2, o.y, o.z + Math.cos(a) * 2, a + Math.PI); } await nap(3000); return g.offer?.key;`],
] }];

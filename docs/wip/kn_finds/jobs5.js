const cap = 'const till = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) await nap(100); };';
module.exports = [{ q: 'hour=0.72', level: 16, shots: [
  ['', 'const st = g.store.state; const o = g.C.tea; g.set(o.x + 0.8, o.y, o.z + 2.4, Math.PI + 0.3); return st.creatures.map(c => c.level);', 0],
  ['h_meet.png', cap + 'const pc = () => { let r = null; g.w.scene.traverse(o => { if (o.userData?.who === "asami") r = o; }); return r; }; await till(() => g.offer?.key === "finds.asami", 400); await nap(2500); return g.offer?.key;', 0],
  ['h_join.png', 'g.offer?.do(); await nap(3500); return { o: g.store.state.owned, say: document.querySelector(".sky-say")?.textContent };', 0],
  ['h_gift.png', cap + 'await till(() => F.shown?.T > 1.6); return F.shown?.id;', 0],
  ['h_me.png', 'await g.openBook("me"); await nap(2500); return true;'],
] }, { q: 'hour=0.9', shots: [
  ['h_night.png', '{ const o = F.cats[4], a = o.yaw || 0; g.set(o.x + Math.sin(a + 0.6) * 2.2, o.y, o.z + Math.cos(a + 0.6) * 2.2, a + 0.6 + Math.PI); g.G.lens = c => { c.position.set(o.x + Math.sin(a) * 1.9, o.y + 0.8, o.z + Math.cos(a) * 1.9); c.lookAt(o.x, o.y + 0.33, o.z); c.updateMatrixWorld(true); }; } await nap(3000);'],
  ['h_chestn.png', '{ const o = F.chests[1], a = o.yaw || 0; g.G.lens = null; g.set(o.x + Math.sin(a) * 2.6, o.y, o.z + Math.cos(a) * 2.6, a + Math.PI); } await nap(3000); return g.offer?.key;'],
  ['h_roof.png', '{ const o = F.chests.find(c => c.area === "resto"), a = o.yaw || 0; g.set(o.x + Math.sin(a) * 2, o.y, o.z + Math.cos(a) * 2, a + Math.PI); } await nap(3000); return g.offer?.key;'],
] }];

const cap = 'const till = async (f, n = 250) => { for (let i = 0; i < n && !f(); i++) await nap(100); };';
module.exports = [{ q: 'hour=0.9', shots: [
  ['n_night.png', cap + '{ const o = F.cats[4], a = o.yaw || 0; g.set(o.x + Math.sin(a + 0.6) * 2.2, o.y, o.z + Math.cos(a + 0.6) * 2.2, a + 0.6 + Math.PI); g.G.lens = c => { c.position.set(o.x + Math.sin(a) * 1.9, o.y + 0.8, o.z + Math.cos(a) * 1.9); c.lookAt(o.x, o.y + 0.33, o.z); c.updateMatrixWorld(true); }; await nap(1500); await till(() => o.vis >= 1); }'],
  ['n_chest.png', '{ const o = F.chests[1], a = o.yaw || 0; g.G.lens = null; g.set(o.x + Math.sin(a) * 2.6, o.y, o.z + Math.cos(a) * 2.6, a + Math.PI); } await nap(3500); return g.offer?.key;'],
  ['n_roof.png', '{ const o = F.chests.find(c => c.area === "resto"), a = o.yaw || 0; g.set(o.x + Math.sin(a) * 2, o.y, o.z + Math.cos(a) * 2, a + Math.PI); } await nap(3500); return g.offer?.key;'],
] }];

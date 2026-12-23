const cap = 'const till = async (f, n = 250) => { for (let i = 0; i < n && !f(); i++) await nap(100); };';
const by = (o, d, side = 0) => `{ const o = ${o}, a = (o.yaw || 0) + ${side}; g.set(o.x + Math.sin(a) * ${d}, o.y, o.z + Math.cos(a) * ${d}, a + Math.PI); }`;
module.exports = [{ q: 'hour=0.88', shots: [
  ['', by('F.chests[0]', 2.4, 0.25) + ' await nap(1200); g.offer?.do(); return g.offer?.key', 0],
  ['p_thing.png', cap + 'await till(() => F.shown?.T > 1.6); return { offer: g.offer?.key, T: F.shown?.T };', 0],
  ['p_wear.png', cap + 'g.offer?.do(); await nap(2500); await g.store.do("chest", { id: F.chests[4].id }); const o = F.cats.find(c => c.area === "meadow"); g.set(o.x, o.y, o.z + 3, Math.PI); return g.store.state.owned;', 0],
  ['p_crane.png', cap + '{ const o = F.chests.find(c => c.gives === "u_crane") || F.chests[5], a = (o.yaw || 0) + 0.25; g.set(o.x + Math.sin(a) * 2.4, o.y, o.z + Math.cos(a) * 2.4, a + Math.PI); } await till(() => g.offer?.key?.startsWith("finds.t_")); g.offer?.do(); await till(() => F.shown?.T > 2); return { id: F.shown?.id, y: g.p.y };', 0],
  ['p_cat.png', cap + '{ const o = F.cats[4], a = o.yaw || 0; g.set(o.x + Math.sin(a + 0.9) * 2.2, o.y, o.z + Math.cos(a + 0.9) * 2.2, a + 0.9 + Math.PI); await nap(4000); g.G.lens = c => { const b = o.a || 0; c.position.set(o.x + Math.sin(b) * 1.9, o.y + 0.8, o.z + Math.cos(b) * 1.9); c.lookAt(o.x, o.y + 0.33, o.z); c.updateMatrixWorld(true); }; await nap(2500); }'],
] }];

const cap = 'const till = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) await nap(100); };';
const by = (o, d, side = 0) => `{ const o = ${o}, a = (o.yaw || 0) + ${side}; g.set(o.x + Math.sin(a) * ${d}, o.y, o.z + Math.cos(a) * ${d}, a + Math.PI); }`;
module.exports = [{ q: 'hour=0.35', shots: [
  ['', by('F.cats[4]', 2.2, 0.5) + ' const f = g.w.scene.getObjectByName("finds"), out = []; for (const v of [1, 0, 1, 0]) { f.visible = !!v; await nap(1200); out.push([v, g.w.renderer.info.render.calls, g.w.renderer.info.render.triangles]); } f.visible = true; const c = F.cats[4], v = g.w.camera.position.clone().set(c.x, c.y + 0.3, c.z).project(g.w.camera); return { out, c: [c.id, c.vis, c.took, c.x, c.y, c.z], scr: [v.x, v.y, v.z], me: [g.p.x, g.p.y, g.p.z], parts: f.children.filter(q => q.visible).map(q => q.name + ":" + (q.material?.name || "") + ":" + (q.count ?? "") + ":" + (q.geometry?.index?.count || 0) / 3) };', 0],
  ['f_cat.png', '{ const o = F.cats[4], a = o.a || 0; g.G.lens = c => { c.position.set(o.x + Math.sin(a) * 1.7, o.y + 0.75, o.z + Math.cos(a) * 1.7); c.up.set(0, 1, 0); c.lookAt(o.x, o.y + 0.33, o.z); c.updateMatrixWorld(true); }; } await nap(1500);'],
  ['', 'g.G.lens = null; ' + by('F.chests[0]', 2.3, 0.2) + ' await nap(1200); g.offer?.do(); return g.offer?.key', 0],
  ['f_thing.png', cap + 'await till(() => F.shown?.T > 1.6); return { offer: g.offer?.key, d: F.shown?.T, all: [g.w.renderer.info.render.calls, g.w.renderer.info.render.triangles] };', 0],
  ['f_wear.png', cap + 'await till(() => g.offer?.key === "finds.wear", 40); g.offer?.do(); await nap(2500); return g.store.state.owned;', 0],
  ['', 'for (const c of F.cats.filter(c => c.area !== "meadow").slice(0, 9)) await g.store.do("cat", { id: c.id }).catch(e => e); const c = F.cats.find(c => c.area === "meadow"); g.set(c.x, c.y, c.z + 0.5, 0); return g.store.state.cats.length;', 0],
  ['f_gift.png', cap + 'await till(() => F.shown?.T > 1.6); return { cats: g.store.state.cats.length, o: g.store.state.owned.wear, shown: F.shown?.id };', 0],
  ['f_pad.png', 'const q = F.pads[1]; const a = Math.atan2(q.to[0] - q.x, q.to[2] - q.z); g.set(q.x - Math.sin(a) * 4, q.y, q.z - Math.cos(a) * 4, a); await nap(3000); return q.look + q.id;'],
  ['f_moonpad.png', 'const q = F.pads.find(q => q.area === "moon"); const a = Math.atan2(q.to[0] - q.x, q.to[2] - q.z); g.set(q.x - Math.sin(a) * 1, q.y + 0.4, q.z - Math.cos(a) * 1, a); await nap(3000); return q.look + q.id;'],
] }];

// cam(o, d, side, up): a free look at a place
const cam = (o, d, side, up, h) => `const o = ${o}; const a = (o.yaw || 0) + ${side}; const lens = c => { c.position.set(o.x + Math.sin(a) * ${d}, o.y + ${up}, o.z + Math.cos(a) * ${d}); c.lookAt(o.x, o.y + ${h}, o.z); c.updateMatrixWorld(); }; g.G.lens = lens;`;
const by = (o, d, side = 0) => `{ const o = ${o}, a = (o.yaw || 0) + ${side}; g.set(o.x + Math.sin(a) * ${d}, o.y, o.z + Math.cos(a) * ${d}, a + Math.PI); }`;
module.exports = [{ q: 'hour=0.35', shots: [
  ['d_cat.png', by('F.cats[4]', 2.4, 0.5) + cam('F.cats[4]', 2.2, 0, 0.8, 0.35) + ' await nap(2500); const i = g.w.renderer.info.render; const q = [i.calls, i.triangles]; const f = g.w.scene.getObjectByName("finds"); return { id: F.cats[4].id, all: q };'],
  ['', 'const out = []; const f = g.w.scene.getObjectByName("finds"); for (const v of [1, 0, 1, 0]) { f.visible = !!v; await nap(900); out.push([v, g.w.renderer.info.render.calls, g.w.renderer.info.render.triangles]); } f.visible = true; g.G.lens = null; return out;', 0],
  ['', by('F.chests[0]', 2.3, 0.2) + ' await nap(900); g.offer?.do(); return g.offer?.key', 0],
  ['d_thing.png', 'await nap(4800); return { offer: g.offer?.key, d: !!F.shown };', 0],
  ['d_wear.png', 'if (g.offer?.key === "finds.wear") g.offer.do(); await nap(2500); return g.store.state.owned;', 0],
  ['', 'for (const c of F.cats.slice(1, 9)) await g.store.do("cat", { id: c.id }); const c = F.cats[9]; g.set(c.x + 3, c.y, c.z, -Math.PI / 2); await nap(800); g.set(c.x + 0.8, c.y, c.z, -Math.PI / 2); return g.store.state.cats.length;', 0],
  ['d_gift.png', 'await nap(5500); return { cats: g.store.state.cats.length, o: g.store.state.owned.wear, shown: F.shown?.id, at: [g.G.p?.x] };', 0],
  ['d_pad.png', 'const q = F.pads[1]; const a = Math.atan2(q.to[0] - q.x, q.to[2] - q.z); g.set(q.x - Math.sin(a) * 4, q.y, q.z - Math.cos(a) * 4, a); await nap(3000); return q.look + q.id;'],
  ['d_book.png', 'await g.openBook("twelve"); await nap(1500); document.querySelector("[data-dex=part][data-v=finds]")?.click(); await nap(500); document.querySelector("[data-fd=\\"a.meadow\\"]")?.click(); await nap(300);'],
  ['d_book2.png', 'const r = document.querySelector(".sky-roll"); r.scrollTop = 330; await nap(200); document.querySelector("[data-fd=\\"w.fox\\"]")?.click(); await nap(300); return document.querySelector(".sky-roll").scrollTop;'],
  ['d_book3.png', 'const r = document.querySelector(".sky-roll"); r.scrollTop = 3000; await nap(200); document.querySelector("[data-fd=\\"p.asami\\"]")?.click(); await nap(300);'],
] }];
module.exports.push(...require('./jobs3.js'));

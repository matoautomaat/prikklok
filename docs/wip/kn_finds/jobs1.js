const by = (o, d, side = 0) => `const o = ${o}, a = (o.yaw || 0) + ${side}; g.set(o.x + Math.sin(a) * ${d}, o.y, o.z + Math.cos(a) * ${d}, a + Math.PI);`;
module.exports = [{ svg: 'sil.svg', w: 880, h: 440 }, { q: 'hour=0.35', shots: [
  ['c_cat.png', by('F.cats[1]', 2.6) + ' await nap(600); return { calls: g.w.renderer.info.render.calls, tri: g.w.renderer.info.render.triangles, started: g.store.state.started, near: F.near?.id };'],
  ['c_take.png', 'const o = F.cats[1]; g.set(o.x + 0.8, o.y, o.z, 0); await nap(1500); return { cats: g.store.state.cats };', 0],
  ['c_chest.png', by('F.chests[0]', 2.3, 0.2) + ' await nap(700); return { offer: g.offer?.key, label: g.offer?.label };'],
  ['c_open.png', 'g.offer?.do(); await nap(1200);', 0], ['c_thing.png', 'await nap(2600); return { offer: g.offer?.key, wear: !!g.w.people.wear, t: g.store.state.treasures, o: g.store.state.owned };', 0],
  ['c_pad.png', 'const q = F.pads.find(q => q.look === "lily" && q.area === "meadow") || F.pads[0]; const a = Math.atan2(q.to[0] - q.x, q.to[2] - q.z); g.set(q.x - Math.sin(a) * 4, q.y, q.z - Math.cos(a) * 4, a); await nap(1500); return q.id;'],
  ['c_awning.png', 'const q = F.pads.find(q => q.look === "awning"); const a = Math.atan2(q.to[0] - q.x, q.to[2] - q.z); g.set(q.x - Math.sin(a) * 5, q.y - 0.7, q.z - Math.cos(a) * 5, a); await nap(2500);'],
  ['c_book.png', 'await g.openBook("twelve"); await nap(1500); document.querySelector("[data-dex=part][data-v=finds]")?.click(); await nap(500); return !!document.querySelector(".fd");'],
  ['c_book2.png', 'document.querySelector("[data-fd=\\"a.meadow\\"]")?.click(); await nap(300); const r = document.querySelector(".sky-roll"); r.scrollTop = 260; await nap(200); document.querySelector("[data-fd=\\"w.fox\\"]")?.click(); await nap(300);'],
] }, { q: 'hour=0.72', shots: [
  ['c_tea.png', 'const o = g.C.tea; g.set(o.x - 1, o.y, o.z + 5, Math.PI); await nap(2500); return { who: Object.keys((await import("./people.js")).PEOPLE), near: g.offer?.key };'],
  ['c_night.png', by('F.cats[3]', 2.6) + ' await nap(900);'],
] }];

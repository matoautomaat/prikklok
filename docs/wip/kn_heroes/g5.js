// the player as Asami (day, dusk, night), then Asami on her terrace: meeting, no, yes with the film, the book
const own = 'g.store.state.owned ||= { wear: [], people: [] }; g.store.state.owned.people = ["asami"]; g.save.setLook({ who: "asami", palette: 0 }); g.w.people.dress(g.w.people.list.get("me"), g.save.look); ';
const wait = id => `{ const t0 = performance.now(), n0 = g.w.look.waiting, f = () => g.w.people.list.get("${id}"); await nap(1500); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root)); i++) await nap(100); globalThis.took = [Math.round(performance.now() - t0), n0, g.w.look.waiting]; }`;
const front = 'const face = (d, a, y = 1.2, k = .85, p = g.at) => { g.G.lens = c => { c.position.set(p.x + Math.sin(p.yaw + a) * d, p.y + y, p.z + Math.cos(p.yaw + a) * d); c.lookAt(p.x, p.y + y * k, p.z); c.updateMatrixWorld(); }; };';
const info = 'return { took, calls: g.w.renderer.info.render.calls, tri: g.w.renderer.info.render.triangles };';
module.exports = [
 { q: 'hour=0.4', shots: [['g5_back.png', own + wait('me') + info], ['g5_front.png', front + 'face(2.7, .35, 1.1, .75); await nap(1500);'], ['g5_face.png', front + 'face(1.25, -.3, 1.42, .95); await nap(1200);'], ['g5_face2.png', front + 'face(1.25, .45, 1.42, .95); await nap(1200);'],
   ['g5_run.png', 'g.G.lens = null; const y = g.at.yaw; g.G.walk?.(0, 1); await nap(600); return Object.keys(g.G).join();']] },
 { q: 'hour=0.66', shots: [['g5_see.png', 'const o = g.C.tea; g.set(o.x + Math.sin(o.yaw||0) * 5, o.y, o.z + Math.cos(o.yaw||0) * 5, (o.yaw||0) + Math.PI);' + wait('asami') + info],
   ['g5_near.png', front + 'const f = g.w.people.list.get("asami").root; face(1.9, .4, 1.3, .9, { x: f.position.x, y: f.position.y, z: f.position.z, yaw: f.rotation.y }); await nap(1500);'],
   ['g5_no.png', 'g.G.lens = null; const o = g.C.tea; g.set(o.x + Math.sin(o.yaw||0) * 2.2, o.y, o.z + Math.cos(o.yaw||0) * 2.2, (o.yaw||0) + Math.PI); await nap(2500); const k = g.offer?.key; g.offer?.do(); await nap(900); return [k, g.store.state.owned];'],
   ['g5_film.png', 'for (const c of g.store.state.creatures) { try { c.level = 16; c.lvl = 16; } catch {} } await nap(4500); const k = g.offer?.key; g.offer?.do(); await nap(1900); return [k, g.store.state.creatures[0], g.store.state.owned];', 0],
   ['g5_film2.png', 'await nap(900);', 0], ['g5_after.png', 'await nap(3500); return g.store.state.owned;', 0],
   ['g5_book.png', 'await g.openBook("me"); await nap(1500);'], ['g5_book2.png', 'document.querySelector("[data-look=who][data-v=asami]")?.click(); await nap(700);' + wait('me') + 'await nap(1500); return [g.save.look, took];'], ['g5_me.png', 'g.closeBook(); await nap(2500);' + info]] }];

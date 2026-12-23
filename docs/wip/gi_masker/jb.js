const own = 'g.store.state.owned = { wear: [], people: ["asami", "masker"] }; g.store.state.giants = { nian: { n: 1 }, krakel: { n: 1 }, holle: { n: 1 }, diepbek: { n: 1 }, donderwiek: { n: 1 } };';
const wait = id => `{ const t0 = performance.now(), f = () => g.w.people.list.get("${id}"); await nap(300); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root) || f().before); i++) await nap(100); globalThis.took = Math.round(performance.now() - t0); }`;
module.exports=[{q:'hour=0.45',shots:[
['c1.png', 'g.closeBook(); ' + own + 'g.look?.call; g.save.setLook({ who: "masker" }); g.w.people.dress(g.w.people.list.get("me"), g.save.look);' + wait('me') + 'globalThis.view = (a, d, h, l) => { g.G.lens = c => { const p = g.at; c.position.set(p.x + Math.sin(p.yaw + a) * d, p.y + h, p.z + Math.cos(p.yaw + a) * d); c.lookAt(p.x, p.y + l, p.z); c.updateMatrixWorld(); }; }; view(.35, 2.7, 1.1, .85); await nap(1500);'],
['c2.png', 'view(3.5, 2.9, 1.2, .85); await nap(500);'], ['c3.png', 'view(1.57, 2.7, 1.1, .85); await nap(500);'],
['c4.png', 'g.w.look.time?.(0.02, true); view(.5, 2.4, 1.15, .95); await nap(1200);'], ['c5.png', 'view(.2, 1.0, 1.35, 1.3); await nap(500); g.G.lens = null; return { calls: g.w.renderer.info.render.calls, tri: g.w.renderer.info.render.triangles };']
]}];

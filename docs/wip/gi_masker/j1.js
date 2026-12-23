const own = 'g.store.state.owned = { wear: [], people: ["asami", "masker"] }; g.store.state.giants = { nian: { n: 1 }, krakel: { n: 1 }, holle: { n: 1 }, diepbek: { n: 1 }, donderwiek: { n: 1 } };';
const wait = id => `{ const t0 = performance.now(), f = () => g.w.people.list.get("${id}"); await nap(300); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root) || f().before); i++) await nap(100); globalThis.took = Math.round(performance.now() - t0); }`;
module.exports = [{ q: 'hour=0.45', shots: [
  ['b0.png', 'await g.openBook("me"); await nap(1200); return [...document.querySelectorAll("[data-look=who]")].map(e => e.dataset.v + (e.textContent.includes("?") ? "?" : ""));'],
  ['', 'g.closeBook(); g.store.state.giants = { nian: { n: 1 } }; await g.openBook("me"); await nap(900); return [...document.querySelectorAll("[data-look=who]")].map(e => e.dataset.v + (e.textContent.includes("?") ? "?" : ""));', 0],
  ['b1.png', 'document.querySelector("[data-look=who][data-v=masker]")?.click(); await nap(700); return g.save.look.who;'],
  ['b2.png', 'g.closeBook();' + own + 'await g.openBook("me"); await nap(700); document.querySelector("[data-look=who][data-v=masker]")?.click();' + wait('me') + 'await nap(900); return [g.save.look, took];'],
  ['c1.png', 'g.closeBook(); const p = g.at; globalThis.view = (a, d, h, l) => { g.G.lens = c => { const p = g.at; c.position.set(p.x + Math.sin(p.yaw + a) * d, p.y + h, p.z + Math.cos(p.yaw + a) * d); c.lookAt(p.x, p.y + l, p.z); c.updateMatrixWorld(); }; }; view(.35, 2.7, 1.1, .85); await nap(1500);'],
  ['c2.png', 'view(3.5, 2.9, 1.2, .85); await nap(500);'], ['c3.png', 'view(1.57, 2.7, 1.1, .85); await nap(500);'],
  ['c4.png', 'g.w.look.time?.(0.02, true); view(.5, 2.4, 1.15, .95); await nap(1200);'], ['c5.png', 'view(.2, 1.0, 1.35, 1.3); await nap(500); g.G.lens = null; return { calls: g.w.renderer.info.render.calls, tri: g.w.renderer.info.render.triangles };'] ] }];

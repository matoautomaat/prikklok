const own = 'g.store.state.owned = { wear: [], people: ["asami", "masker"] }; g.store.state.giants = { nian: { n: 1 }, krakel: { n: 1 }, holle: { n: 1 }, diepbek: { n: 1 }, donderwiek: { n: 1 } };';
const wait = id => `{ const t0 = performance.now(), f = () => g.w.people.list.get("${id}"); await nap(300); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root) || f().before); i++) await nap(100); globalThis.took = Math.round(performance.now() - t0); }`;
module.exports = [{ q: 'hour=0.8', shots: [
['s0.png', own + 'const m = await import("/sky/echo/king.js"), lens = g.cam.take ? g.cam : { take(f) { g.G.lens = f; }, release() { g.G.lens = null; } }; globalThis.kp = m.kingJoins({ w: g.w, C: g.C, me: g.at, fx: g.w.fx, audio: null, ui: g.ui, t: g.t, lens, from: globalThis.from_ || null }).then(r => { globalThis.res = r; }); for (let i = 0; i < 200 && !g.w.people.list.get("masker")?.model?.visible; i++) await nap(50); await nap(900); return [Math.round(g.at.x), Math.round(g.at.z), !!g.cam.take];', 0],
['s1.png', 'await nap(1300);', 0],
['s2.png', 'await nap(1300);', 0],
['s3.png', 'await nap(1300);', 0],
['s4.png', 'await nap(1300);', 0],
['s5.png', 'await kp; await nap(400); return [res, !!g.w.people.list.get("masker"), !!g.G.lens];', 0]] }];

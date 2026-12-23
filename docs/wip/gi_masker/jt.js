const own = 'g.store.state.owned = { wear: [], people: ["asami", "masker"] }; g.store.state.giants = { nian: { n: 1 }, krakel: { n: 1 }, holle: { n: 1 }, diepbek: { n: 1 }, donderwiek: { n: 1 } };';
const wait = id => `{ const t0 = performance.now(), f = () => g.w.people.list.get("${id}"); await nap(300); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root) || f().before); i++) await nap(100); globalThis.took = Math.round(performance.now() - t0); }`;
module.exports = [{ q: 'hour=0.45', shots: [
['t0.png', own + 'g.save.setLook({ who: "masker" }); g.w.people.dress(g.w.people.list.get("me"), g.save.look);' + wait('me') + 'const c = g.store.state.creatures[0]; let B = null; for (let i = 0; i < 150 && !(B = g.parts.pack?.at?.(c.id))?.body; i++) await nap(100); g.pet(c, B, "pack"); await nap(5200); return [!!B?.body, !!g.parts.touch, g.scene];', 0],
['t1.png', 'await nap(1500); return g.w.people.list.get("me").motion.name;', 0]] }];

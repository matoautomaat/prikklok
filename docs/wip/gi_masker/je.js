const own = 'g.store.state.owned = { wear: [], people: ["asami", "masker"] }; g.store.state.giants = { nian: { n: 1 }, krakel: { n: 1 }, holle: { n: 1 }, diepbek: { n: 1 }, donderwiek: { n: 1 } };';
const wait = id => `{ const t0 = performance.now(), f = () => g.w.people.list.get("${id}"); await nap(300); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root) || f().before); i++) await nap(100); globalThis.took = Math.round(performance.now() - t0); }`;
module.exports = [{ q: 'hour=0.5', shots: [
['e0.png', own + 'g.save.setLook({ who: "masker" }); g.w.people.dress(g.w.people.list.get("me"), g.save.look);' + wait('me') + 'g.giant("nian", { x: g.at.x, y: g.at.y, z: g.at.z }).catch(() => 0); for (let i = 0; i < 150 && g.parts.duel?.phase !== "ask"; i++) await nap(100); await nap(900); return g.parts.duel?.phase;'],
['e1.png', 'g.parts.duel.pick(g.parts.duel.field.advice()); await nap(2200);']] }];

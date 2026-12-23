const own = 'g.store.state.owned = { wear: [], people: ["asami", "masker"] }; g.store.state.giants = { nian: { n: 1 }, krakel: { n: 1 }, holle: { n: 1 }, diepbek: { n: 1 }, donderwiek: { n: 1 } };';
const wait = id => `{ const t0 = performance.now(), f = () => g.w.people.list.get("${id}"); await nap(300); for (let i = 0; i < 400 && (!f() || !f().model?.visible || g.w.look.isWaiting(f().root) || f().before); i++) await nap(100); globalThis.took = Math.round(performance.now() - t0); }`;
module.exports=[{q:'hour=0.45',shots:[
['b0.png', 'await g.openBook("me"); await nap(1200); return [...document.querySelectorAll("[data-look=who]")].map(e => e.dataset.v + (e.textContent.includes("?") ? "?" : ""));'],
['', 'g.closeBook(); g.store.state.giants = { nian: { n: 1 } }; await g.openBook("me"); await nap(900); return [...document.querySelectorAll("[data-look=who]")].map(e => e.dataset.v + (e.textContent.includes("?") ? "?" : ""));', 0],
['b1.png', 'document.querySelector("[data-look=who][data-v=masker]")?.click(); await nap(700); return g.save.look.who;'],
['b2.png', 'g.closeBook();' + own + 'await g.openBook("me"); await nap(700); document.querySelector("[data-look=who][data-v=masker]")?.click();' + wait('me') + 'await nap(900); return [g.save.look, took];']
]}];

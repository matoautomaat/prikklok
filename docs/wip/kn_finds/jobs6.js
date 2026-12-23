const cap = 'const till = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) await nap(100); };';
module.exports = [{ q: 'hour=0.72', level: 16, shots: [
  ['', 'const st = g.store.state; const o = g.C.tea; g.set(o.x + 0.8, o.y, o.z + 2.4, Math.PI + 0.3); return st.creatures.map(c => c.level);', 0],
  ['m_meet.png', cap + 'const pc = () => { let r = null; g.w.scene.traverse(o => { if (o.userData?.who === "asami") r = o; }); return r; }; await till(() => g.offer?.key === "finds.asami", 400); await nap(2500); return g.offer?.key;', 0],
  ['m_join.png', 'g.offer?.do(); await nap(3500); return { o: g.store.state.owned, say: document.querySelector(".sky-say")?.textContent };', 0],
  ['m_gift.png', cap + 'await till(() => F.shown?.T > 1.6); return F.shown?.id;', 0],
  ['m_me.png', 'await g.openBook("me"); await nap(2500); return true;'],
] }];

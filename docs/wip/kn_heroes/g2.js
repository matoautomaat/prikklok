const own = 'g.store.state.owned ||= { wear: [], people: [] }; g.save.setLook({ who: "asami", palette: 0 }); g.w.people.dress(g.w.people.list?.get("me"), g.save.look); ';
const front = 'const face = (d, a, y = 1.2) => { const p = g.at; g.G.lens = c => { c.position.set(p.x + Math.sin(p.yaw + a) * d, p.y + y, p.z + Math.cos(p.yaw + a) * d); c.lookAt(p.x, p.y + y * .8, p.z); c.updateMatrixWorld(); }; };';
const J = (h, n) => ({ q: 'hour=' + h, shots: [
  [n + '_back.png', own + 'await nap(3500); return { calls: g.w.renderer.info.render.calls, tri: g.w.renderer.info.render.triangles, look: g.save.look };'],
  [n + '_front.png', front + 'face(2.6, .35); await nap(1200);'], [n + '_face.png', front + 'face(1.3, -.3, 1.45); await nap(900);'],
] });
module.exports = [J(0.35, 'g2_day'), J(0.7, 'g2_dusk'), J(0.02, 'g2_night')];

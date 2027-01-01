// Bellwater: the people who live here. By day they walk between the well and the fields, talk at the well, fish from a deck, mind the woolly ones; when it gets dark they go in and the windows burn.
//   const P = createPeople({ C, F, me, t, ui, w })      P.update(dt)   P.near: who you can talk to   P.close: is anybody near enough to be drawn
// ways: [x, z] by [x, z], walked there and back. Grown-ups only (variant % 4 is never 2, that body is small)
const { sin, cos, hypot, atan2, max, min, PI } = Math;
export const PEOPLE = [
  { key: 'bw.v1', variant: 1, way: [[-152.5, -172.5], [-153, -161], [-171, -163]] }, { key: 'bw.v2', variant: 7, way: [[-143, -172], [-151, -167], [-151, -178.6]] },
  { key: 'bw.v3', variant: 4, way: [[-158.2, -174.4]], face: [-156.6, -172.9] }, { key: 'bw.v4', variant: 9, way: [[-156.6, -172.9]], face: [-158.2, -174.4] },
  { key: 'bw.v5', variant: 12, way: [[-88.2, 9.6]], face: [-96, 8], up: 1.3 }, { key: 'bw.v6', variant: 5, way: [[-22, -12], [-10, -14], [-14, -3]] },
];
export function createPeople({ C, F, me, t, ui, w }) {
  const all = PEOPLE.map((q, i) => { const [x, z] = q.way[0], a = F.make('visitor', { variant: q.variant }); return { ...q, a, x, z, yaw: q.face ? atan2(q.face[0] - x, q.face[1] - z) : i, to: 1, step: 1, wait: i * 1.3, home: 0, met: false, said: 0, talk: 4 + i * 2.5 }; }), y = q => q.up ?? C.ground(q.x, q.z);
  const o = { near: null, close: false, all, update(dt) {
    o.near = null; o.close = false; const night = w.look.U.night.value;
    for (const q of all) {
      const d = hypot(me.x - q.x, me.z - q.z), level = Math.abs(me.y - y(q)) < 2; q.home = max(0, min(1, q.home + (night > .6 ? dt : -dt) * .5)); const on = q.home < 1 && d < 60; q.a.show(on); if (!on) continue; o.close = true; q.a.fade(1 - q.home);
      const greet = d < 5 && level; let go = 0;
      if (greet) { const e = atan2(me.x - q.x, me.z - q.z) - q.yaw; q.yaw += max(-3 * dt, min(3 * dt, atan2(sin(e), cos(e)))); q.a.look(me.x, me.y + 1.5, me.z); if (!q.met) { q.met = true; q.a.play('wave', { once: true }); } if (d < 2.6 && q.home < .3 && (!o.near || d < o.near.d)) o.near = { id: 'villager', d, x: q.x, z: q.z, icon: 'person', label: t('bw.talk'), name: t('bw.villager'), use() { q.a.play('talk', { once: true }); ui.say(t(q.key + (q.said++ % 2 ? 'b' : '')), { icon: 'person', ms: 3800 }); } }; }
      else { q.a.look(null); if (d > 14) q.met = false;
        if (q.way.length > 1) { if (q.wait > 0) q.wait -= dt; else { const [u, v] = q.way[q.to], l = hypot(u - q.x, v - q.z), e = atan2(u - q.x, v - q.z) - q.yaw, r = atan2(sin(e), cos(e)); if (l < .25) { q.wait = 2 + (q.variant * 7 % 5); if (q.to + q.step < 0 || q.to + q.step >= q.way.length) q.step = -q.step; q.to += q.step; } else { q.yaw += max(-3.4 * dt, min(3.4 * dt, r)); go = 1.25 * max(0, cos(r)); q.x += (u - q.x) / l * min(l, go * dt); q.z += (v - q.z) / l * min(l, go * dt); } } }
        else { const e = atan2(q.face[0] - q.x, q.face[1] - q.z) - q.yaw; q.yaw += max(-2 * dt, min(2 * dt, atan2(sin(e), cos(e)))); if ((q.talk -= dt) < 0) { q.talk = 7 + q.variant % 4; q.a.play(q.variant % 3 ? 'talk' : 'laugh', { once: true }); } } }
      q.a.set(q.x, y(q), q.z, q.yaw);
    }
  } };
  return o;
}

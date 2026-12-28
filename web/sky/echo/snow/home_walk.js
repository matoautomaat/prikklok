// WOLKENTUIN, the snow quest: after her song she walks home, over the bridge of feathers and up the stairs to her door. On the nav of every animal, so she steps aside for you.
//   const W = createHomeWalk(K, figure, to, line)     line: places before it (local, WAY)     to { x, y, z, yaw }: her place at the door     W.update(dt, wait) -> true when she stands there     W.b   W.dispose()
// In sight she never fades and never jumps. Only when she cannot go on, and nobody sees her or you are FAR away, she is there at once.
// Who runs ahead over the long bridge does not wait at the door: while the lens does not see her she comes on behind you, BEHIND metres away, and walks the rest.
import { createNav, wrap } from '../nav.js';
import { Z0, Z1, midOf, highOf } from './bridge_plan.js';
export const PACE = 1.45, FAST = 3.4, BEHIND = 7, FAR = 62 /* past the highest point of the bridge: there you do not see her from the shore */, WAY = [[2, 21], [1.9, 15.4], [2, 7.9]]; // local: before the bridge, the foot of the stairs, their top
const { hypot, min, max, abs, sin, cos, tan, PI } = Math;
export const OVER = Array.from({ length: 13 }, (_, i) => { const z = Z0 - .8 - (Z0 - Z1 - 2) * i / 12; return [midOf(z) + 1.2, z]; }); // the long bridge, a little beside its middle
export function createHomeWalk(K, figure, to, line = WAY) {
  const { C, me, w } = K, H = K.places.H, nav = createNav(C), p = figure.root.position, way = [...(line.length ? OVER : [] /* to her place by the sea: there is no bridge */), ...line.map(([x, z]) => [x + H.x, z + H.z]), [to.x, to.z]];
  const b = nav.join({ r: .3, h: figure.h || 1.6, walk: PACE, run: FAST, tag: 'guest', x: p.x, y: p.y, z: p.z, yaw: figure.root.rotation.y }); nav.put(b, p.x, p.y, p.z); let i = 0, there = false, held = 0, y = b.y;
  const away = q => hypot(q.x - me.x, q.z - me.z);
  function seen(q) { const c = w.camera, e = c?.matrixWorld?.elements; if (!e) return false; const x = q.x - e[12], y = q.y + .8 - e[13], z = q.z - e[14], f = -(x * e[8] + y * e[9] + z * e[10]), k = tan((c.fov || 50) * PI / 360) * f * 1.1; return f > -1.2 && abs(x * e[0] + y * e[1] + z * e[2]) < k * (c.aspect || 1) + 1.2 && abs(x * e[4] + y * e[5] + z * e[6]) < k + 1.2; }
  const hidden = q => away(q) > FAR || !seen(q);
  function pace() { // with you, when you go there too: a little faster when you are ahead, never a run
    const v = hypot(me.vx || 0, me.vz || 0), d = away(b); if (v < .5 || d > 12 || (me.vx * (to.x - me.x) + me.vz * (to.z - me.z)) <= 0) return PACE; return min(FAST, max(PACE, v + (hypot(b.x - to.x, b.z - to.z) - away(to) - 1) * .5)); }
  function round(q, d) { // you stand straight before her: past you, on the side of the middle, where there is room
    const ux = (q[0] - b.x) / d, uz = (q[1] - b.z) / d, x = me.x - b.x, z = me.z - b.z, on = x * ux + z * uz; if (abs(me.y - b.y) > 1.5 || on < 0 || on > 2.2 || abs(x * uz - z * ux) > .85) return q; return i < way.length - 1 ? [me.x + (me.x > H.x ? -1.2 : 1.2), me.z - 1.2] : [me.x + (me.x > to.x ? -1.2 : 1.2), to.z];
  }
  function catchUp() { // both where she is and where she comes are out of the picture, and you are nearer to the door than she
    if (!w.camera || !line.length) return; const mine = away(to); let j = i; while (j + 1 < OVER.length && hypot(way[j + 1][0] - to.x, way[j + 1][1] - to.z) > mine + BEHIND && away({ x: way[j + 1][0], z: way[j + 1][1] }) > BEHIND) j++; if (j <= i || away(b) < BEHIND + 4 || seen(b) || hypot(way[j][0] - to.x, way[j][1] - to.z) > hypot(b.x - to.x, b.z - to.z) /* set down past it: never back */) return;
    const q = { x: way[j][0], y: highOf(way[j][1]), z: way[j][1] }; if (seen(q)) return; i = j; nav.put(b, q.x, q.y, q.z, b.yaw); y = b.y; held = 0;
  }
  return {
    b, get step() { return i; },
    update(dt, wait = false) {
      dt = min(dt, .1); if (!(dt > 0)) return false;
      if (there) { nav.turn(b, b.x + sin(to.yaw || 0) * 4, b.z + cos(to.yaw || 0) * 4); } else if (wait) { nav.stop(b); nav.turn(b, me.x, me.z); }
      else { catchUp(); const q = way[i], d = hypot(q[0] - b.x, q[1] - b.z); if (i < way.length - 1 ? d < .7 || b.z < q[1] + .2 : d < .2 || d < 1.3 && away(to) < 1) { /* past it is there too, and beside it when you stand on her place */ if (++i >= way.length) { there = true; i--; nav.stop(b); } } else { const g = round(q, d); nav.go(b, g[0], g[1], pace()); } held = b.stuck > .8 ? held + dt : 0; if (held > 2 && hidden(b) && hidden(to)) { nav.put(b, to.x, to.y, to.z, to.yaw || 0); y = b.y; there = true; } }
      nav.move(b, dt, me); const up = max(1.1, b.v * .75) * dt; y += max(-up, min(up, b.y - y)); /* the edge of the bridge: a step, not a jolt */ figure.place(b.x, y, b.z, b.yaw); return there && abs(wrap(b.yaw - (to.yaw || 0))) < .06;
    },
    dispose() { nav.leave(b); },
  };
}

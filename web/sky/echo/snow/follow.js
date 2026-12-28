// WOLKENTUIN, the snow palace quest: she and the snowman walk with you. One follower per figure, on the same nav as every animal of the isles.
//   const F = createFollow(K, figure, { r: 1.7, side: -1 | 1, who })      side -1: behind you on your left, 1: on your right
//   F.start()            they come along (from where the figure stands; F.start({ x, y, z, yaw }) from another place)
//   F.hold(at | null, pace)    pace: how fast (guide.js, the hug); at.look { x, z }: who it turns to, else you. "Wait a moment": it goes to `at` (or stays here) and waits, at most three minutes of play; then it comes by itself
//   F.point({ x, y, z }, sec) -> true   you stand still and so does it: it turns to that place, looks there and shows it with its arm; you walk on and it is over
//   F.leave(to) -> Promise   it looks toward home, says it is tired, goes 6 m that way and is gone in snow. true at the end: nobody sees it any more
//   F.away(on)           ten metres back and out of sight. A fight that K.fight?.() tells of is seen by itself: then they step aside, stay in sight and look on
//   K.up?.()             you glide or ride: who has an umbrella (figure.float, figure.P) floats beside you, and so she does where there is no ground for her
//   F.update(dt)         BEFORE figure.update: it only says where the figure stands, looks and how much of it is there
//   F.on  F.state '' follow hold leave   F.shown 0..1   F.b its body in the nav   F.stop() at once, without a word   F.dispose()
// It never pushes, never stands within .6 m of you and never in a doorway. Nothing here needs a picture, so it runs in the tests as it is.
import { createNav, clamp } from '../nav.js';
import { FAR, drift, wide, ahead } from '../tales/beside.js';
import { beside } from './hands.js';
export { FAR };
export const HAND = 2.2; // metres: when you stand still she is nearer than this, so that "Carry" is there (carry.js, REACH)
export const NEAR = .6, LOST = 1.2, WAIT = 180, STAND = 3, RUN = 3.5;
const { sin, cos, hypot, atan2, max, min, abs, PI } = Math;
// is that place in the picture?
const eye = w => (x, y, z, r = 1.2) => {
  const c = w?.camera, e = c?.matrixWorld?.elements; if (!e) return false; const dx = x - e[12], dy = y - e[13], dz = z - e[14], f = -(dx * e[8] + dy * e[9] + dz * e[10]); if (f < -r) return false;
  const k = Math.tan((c.fov || 50) * PI / 360), s = abs(dx * e[0] + dy * e[1] + dz * e[2]), u = abs(dx * e[4] + dy * e[5] + dz * e[6]); return s < f * k * (c.aspect || 1) * 1.1 + r && u < f * k * 1.1 + r;
};
export function createFollow(K, figure, { r = 1.7, side = -1, who = side < 0 ? 'eira' : 'pal' } = {}) {
  const { C, me, w } = K, nav = createNav(C), seen = eye(w), size = clamp(figure.r || .3, .22, .4), crumbs = [];
  let b = null, state = '', shown = 0, want = 1, hidden = false, still = 0, lost = 0, held = 0, after = 0, t = 0, think = 0, look = 0, goal = null, end = null, slot = null, stay = null, hurry = 0, last = 0, back = 0, waits = 0, dead = false, drawn = -1, fought = false, quiet = false, air = false, sat = false, gap = 0, show = null, arms = false, cut = 0;
  const speed = () => hypot(me.vx || 0, me.vz || 0), at = (a, d) => [me.x + sin(a) * d, me.z + cos(a) * d];
  const snow = n => { if (b && shown > .2 && seen(b.x, b.y + .8, b.z)) w?.fx?.burst?.('puff', b.x, b.y + .5, b.z, { n, scale: .8 }); };
  // a place to stand: room all round it (so no doorway), as high as you, not on your way
  const roomy = (x, z) => nav.free(x, me.y + .3, z, size + .3, b) && abs(nav.F - me.y) < 1 && hypot(x - me.x, z - me.z) > NEAR + size + .25;
  // between the lens and you, so that you would not see yourself? By so many metres beside the line
  const covers = (x, z, by) => { const c = w?.camera?.matrixWorld?.elements; if (!c) return false; const dx = c[12] - me.x, dz = c[14] - me.z, l = hypot(dx, dz), u = l > .5 ? ((x - me.x) * dx + (z - me.z) * dz) / l : 0; return u > .2 && u < l && abs((x - me.x) * dz - (z - me.z) * dx) / l < by * (1 - .5 * u / l); };
  const own = () => me.yaw + PI + side * .72; // behind you, on its own side
  function behind() { // out of the picture, three metres behind you if that can be
    for (const d of [3, 3.8, 5, 7, 9]) for (const o of [0, -.45, .45, -.9, .9, -1.4, 1.4]) { const [x, z] = at(me.yaw + PI + o * side * -1, d); if (nav.free(x, me.y + .3, z, size, b) && abs(nav.F - me.y) < 2.2 && !crowd(x, z)) { const y = nav.F; if (!seen(x, y + .8, z)) return { x, y, z }; } } return null;
  }
  const crowd = (x, z) => nav.bodies.some(o => o !== b && !o.off && hypot(o.x - x, o.z - z) < o.r + size + .15);
  function near() { for (const d of [3, 2.4, 4, 5, 6.5, 8]) for (let i = 0; i < 16; i++) { const [x, z] = at(me.yaw + PI + (i % 2 ? 1 : -1) * (i + 1 >> 1) * PI / 8, d); if (nav.free(x, me.y + .3, z, size, b) && abs(nav.F - me.y) < 2.2 && !crowd(x, z)) return { x, y: nav.F, z }; } return null; }
  function put(p, yaw) { nav.put(b, p.x, p.y, p.z, yaw); if (figure.P) figure.P.fresh = true; lost = 0; goal = null; crumbs.length = 0; }
  function drop() { // where you walked: the way round a corner it cannot see
    if (me.ground === false) return; const l = crumbs[crumbs.length - 1]; if (l && hypot(l.x - me.x, l.z - me.z) < .6) return; crumbs.push({ x: me.x, y: me.y, z: me.z }); if (crumbs.length > 60) crumbs.shift();
  }
  function ring(from) { // you stand still and her own places are taken: any place round you within reach. from: only what she can walk to
    for (const d of [1.5, 1.75, 1.3]) for (let i = 0; i < 16; i++) { const [x, z] = at(own() + (i % 2 ? 1 : -1) * (i + 1 >> 1) * PI / 8, d); if (nav.free(x, me.y + .3, z, size + .1, b) && abs(nav.F - me.y) < 1 && !covers(x, z, .8) && !crowd(x, z)) { const y = nav.F; if (!from || nav.straight(b, x, z, 11)) return { x, y, z, own: true }; } } return null;
  }
  function aim(v, clear = v > .6) { // where it wants to be now; while you stand still first a place where it does not hide you (clear: that did not matter, or there was none)
    const a = own(), run = v > .6; for (const [o, d] of run ? [[0, r], [-side * .5, r], [-side * .72, r + .6]] : [[0, r], [side * .5, r], [-side * .5, r], [side * 1.1, r], [PI - side, r], null, [0, r + 1.1], [-side * .72, r + 1.4], [side * 1.8, r + .5]].map(q => q || [NaN])) {
      if (o !== o) { const p = ring(true); if (p) return p; continue; }
      const [x, z] = at(a + o, d); if (!clear && covers(x, z, 1)) continue; if (roomy(x, z) && !crowd(x, z) && nav.straight(b, x, z, 11)) {
        if (v > 1) for (const l of [v / 6.8, v / 14]) { const X = x + me.vx * l, Z = z + me.vz * l; if (nav.straight(b, X, Z, 16)) return { x: X, z: Z, sx: x, sz: z, own: true }; } // it brakes for its goal, so its goal is as far ahead as it needs to brake
        return { x, z, own: true, clear };
      }
    }
    if (!clear) return aim(v, true);
    for (let i = crumbs.length - 1; i >= 0; i--) { const c = crumbs[i]; if (hypot(c.x - me.x, c.z - me.z) < NEAR + size + .3) continue; if (abs(c.y - b.y) < 2.2 && hypot(c.x - b.x, c.z - b.z) < 9 && nav.straight(b, c.x, c.z, 9)) { if (i) crumbs.splice(0, i); if (hypot(c.x - b.x, c.z - b.z) < .3) break; return { x: c.x, z: c.z }; } }
    return { x: me.x, z: me.z, blind: true };
  }
  function apart() { // you walk into it: it lets you through, and if there is no room at all it is not there for a moment
    if (b.off || abs(b.y - me.y) > 1.5) return; const dx = b.x - me.x, dz = b.z - me.z, d = hypot(dx, dz), m = NEAR + .03; if (d >= m) return; const a = d > .01 ? atan2(dx, dz) : own();
    for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI]) { const [x, z] = at(a + o, m); if (nav.free(x, b.y + .2, z, b.r, b) && abs(nav.F - b.y) < .6) { b.x = x; b.z = z; return; } }
    hide();
  }
  function safe() { // in a fight: out of the way, but there. The fight says itself where that is (nav.song)
    const a = atan2(b.x - me.x, b.z - me.z), good = nav.song?.good; let best = null; for (const d of [7, 8.5, 6, 10, 5]) for (let i = 0; i < 12; i++) { const [x, z] = at(a + (i % 2 ? 1 : -1) * (i + 1 >> 1) * PI / 6 + side * .25, d); if (!nav.free(x, me.y + .3, z, size, b) || abs(nav.F - me.y) > 1.2 || crowd(x, z)) continue; const p = { x, y: nav.F, z }; if (!good || good(x, z)) return p; best ||= p; } return best;
  }
  function fly(dt) { // beside you under her umbrella
    if (!air) { air = true; hidden = false; b.off = true; want = 1; gap = 0; b.t = 0; nav.stop(b); figure.float(true); if (hypot(b.x - me.x, b.z - me.z) > 5) shown = 0; } want = 1;
    const down = !K.up?.() && !gap, was = drift(b, me, dt, { down, side: -side, wide: wide(w, K.riding?.()), ahead: ahead(w), high: K.riding?.() ? .5 : .12, nav, fx: w?.fx }); if (gap && (gap -= dt) <= .1) { gap = 0; if (me.ground === false || !near()) gap = .6; }
    if (was || down && fought) { air = false; figure.float(false); b.off = false; const y = nav.floor(b.x, b.z, b.y + .4); nav.put(b, b.x, y > -1e8 ? y : b.y, b.z, b.yaw); goal = null; lost = 0; crumbs.length = 0; if (!was) hide(); }
  }
  function seated() { // on your animal with you (ride_along.js); afterwards on its own feet, or under her umbrella
    if (K.seat?.(figure, b)) { sat = true; air = hidden = false; b.off = true; want = shown = 1; return true; } if (!sat) return false; sat = false; b.off = false; const y = nav.floor(b.x, b.z, b.y + .4); nav.put(b, b.x, y > -1e8 ? y : b.y, b.z, b.yaw); goal = null; lost = 0; crumbs.length = 0; return false;
  }
  function hide() { hidden = true; b.off = true; shown = 0; back = 0; }
  function sight(dt) { // where it looks
    if ((look -= dt) > 0) return; look = .15; if (show) return void figure.lookAt?.(show.x, show.y + 1.4, show.z); const y = me.y + 1.4;
    if (state === 'follow' && still > STAND) { const c = w?.camera?.matrixWorld?.elements, l = c ? [-c[8], -c[10]] : [sin(me.yaw), cos(me.yaw)], n = hypot(...l) || 1; figure.lookAt?.(me.x + l[0] / n * 9, y - .2, me.z + l[1] / n * 9); }
    else if (hypot(b.x - me.x, b.z - me.z) < 6 && still > .5) figure.lookAt?.(me.x, y, me.z); else figure.lookAt?.(null);
  }
  function finish() { const f = end; state = ''; F.on = false; hide(); nav.leave(b); b = null; draw(); figure.lookAt?.(null); f?.(true); end = null; }
  function follow(dt, v) {
    const d = hypot(b.x - me.x, b.z - me.z), dy = abs(b.y - me.y);
    if (hidden) { if (me.ground === false || quiet || fought) return; if ((back += dt) < .25) return; const p = cut === 1 && ring() || behind() || (back > 1.2 ? near() : null); if (!p && back > 1.6 && figure.P && figure.float) { gap = .6; b.x = me.x; b.z = me.z; b.y = me.y + .2; return fly(dt); } if (p) { hidden = false; b.off = false; put(p, me.yaw); want = 1; if (cut) cut = 2; } return; }
    if (v > .6) cut = 0; if (d > FAR || dy > 6) lost = LOST; else if (still > .5 && d < 8 && dy < 3) { if (still > 2 && d > HAND && !b.going && !cut && !show && goal?.blind) lost += dt; else lost = 0; if (lost >= LOST) cut = 1; } // no way to you from where she stands: she comes in again beside you, once else if (goal && !goal.own && (b.stuck > .6 || goal.blind)) lost += dt; else if (b.stuck > .6) lost += dt; else lost = max(0, lost - dt * 2);
    if (lost >= LOST) { want = 0; if (shown < .02 || !seen(b.x, b.y + .8, b.z)) hide(); return; } want = 1;
    if (show) { if ((show.t -= dt) > 0 && v < .6 && d < 8) { nav.stop(b); const a = atan2(show.x - b.x, show.z - b.z) + .5; nav.turn(b, b.x + sin(a) * 4, b.z + cos(a) * 4); return; } show = null; }
    if ((think -= dt) <= 0) {
      think = .12 + (side > 0 ? .02 : 0); const g = aim(v), gx = g ? g.x - b.x : 0, gz = g ? g.z - b.z : 0, off = hypot(gx, gz);
      if (!g || off < .22 || (g.blind && still > .5 && d < 8) || (still > .4 && g.own && !(goal && b.going) && off < .9 && d < HAND && d > NEAR + size + .2 && roomy(b.x, b.z) && (!covers(b.x, b.z, .7) || g.clear))) { nav.stop(b); goal = g && { ...g, own: true }; }
      else { goal = g; const o2 = g.sx === undefined ? off : (g.sx - b.x) * sin(me.yaw) + (g.sz - b.z) * cos(me.yaw), pace = clamp(v + (o2 - .1) * (v > RUN ? 1.5 : 1.1), .8, 9); nav.go(b, g.x, g.z, v < RUN && o2 < 3.2 ? min(pace, RUN - .3) : pace); }
      if (!b.going && still > STAND) { const l = me.yaw; nav.turn(b, b.x + sin(l) * 4, b.z + cos(l) * 4); } else if (!b.going && still > .8 && still < STAND) nav.turn(b, me.x + sin(me.yaw) * 2, me.z + cos(me.yaw) * 2);
    }
  }
  function draw() {
    if (b && !sat && (!b.off || air)) figure.place(b.x, b.y, b.z, b.yaw); const s = shown < .01 ? 0 : shown > .99 ? 1 : shown, k = s && b && !sat ? s * beside(w?.camera?.matrixWorld?.elements, b.x, b.y, b.z, figure.h || 1.6) /* right before the lens: thin */ : s; if (k !== drawn) { drawn = k; figure.fade?.(k * k * (3 - 2 * k)); }
  }
  const F = {
    on: false, who, get state() { return state; }, get shown() { return shown; }, get b() { return b; }, get hidden() { return hidden; }, calls: 0, tris: 0,
    start(from = null) {
      if (dead) return F; if (state === 'leave' && end) { const f = end; end = null; f(false); } const p = from || figure.root?.position || me; state = 'follow'; F.on = true; held = still = lost = after = 0; stay = null; want = 1; goal = null;
      if (!b) { b = nav.join({ r: size, h: figure.h || 1.6, walk: 1.5, run: 8, tag: 'guest', x: p.x, y: p.y, z: p.z, yaw: from?.yaw ?? figure.yaw ?? figure.root?.rotation?.y ?? 0 }); nav.put(b, p.x, p.y, p.z); shown = 1; drawn = -1; hidden = false; if (!nav.free(b.x, b.y + .2, b.z, b.r, b)) hide(); }
      return F;
    },
    hold(a = null, pace = 0) { if (!b) F.start(); if (state === 'leave') return F; state = 'hold'; held = 0; hurry = pace; stay = a ? { x: a.x, y: a.y ?? me.y, z: a.z, look: a.look } : { x: b.x, y: b.y, z: b.z }; waits = 0; return F; },
    point(p, sec = 3) { if (!b || state !== 'follow' || arms || hidden || quiet || fought || b.going || still < .5) return false; show = { x: p.x, y: p.y ?? b.y, z: p.z, t: sec }; look = 0; figure.P?.play?.('show', { once: true }); return true; },
    get can() { return !!b && !arms && !hidden && !air && !sat && !quiet && !fought && shown > .9 && (state === 'follow' || state === 'hold'); },
    lift(on) { // in your arms (arms.js): who leads her is not here now. Set down she walks on with you
      if (on) { if (!F.can) return false; arms = true; state = 'follow'; stay = show = null; nav.stop(b); b.off = true; figure.lookAt?.(null); return true; } if (!arms) return false; arms = false; if (!b) return true;
      const o = figure.root.position; b.off = false; nav.put(b, o.x, o.y, o.z, figure.yaw ?? b.yaw); goal = null; lost = think = 0; want = shown = 1; crumbs.length = 0; return true;
    },
    away(on) { quiet = !!on; return F; },
    leave(to = null) {
      if (!b) { figure.fade?.(0); drawn = 0; shown = 0; return Promise.resolve(true); } if (state === 'leave') return new Promise(ok => { const f = end; end = v => { f?.(v); ok(v); }; });
      state = 'leave'; t = after = 0; const h = to || K.places?.skerry?.eira || { x: b.x, z: b.z + 9 }, [hx, hz] = Array.isArray(h) ? [h[0], h.length > 2 ? h[2] : h[1]] : [h.x, h.z], a = atan2(hx - b.x, hz - b.z); slot = null; nav.stop(b);
      if (!hidden) { for (const o of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) { const x = b.x + sin(a + o) * 6, z = b.z + cos(a + o) * 6; if (nav.straight(b, x, z, 7) && hypot(x - me.x, z - me.z) > 1.2) { slot = { x, z }; break; } } nav.turn(b, slot ? slot.x : hx, slot ? slot.z : hz); figure.lookAt?.(hx, b.y + 1.6, hz); K.say?.(who, who === 'pal' ? 'tired_b' : 'tired_e', 4); if (who === 'pal') figure.voice?.('tired'); }
      return new Promise(ok => { end = ok; });
    },
    update(dt) {
      if (!b || dead || !(dt > 0)) return; dt = min(dt, .1); const v = speed(); still = v < .3 ? still + dt : 0; drop(); let f = false; try { f = !!K.fight?.(); } catch { /* nobody knows of a fight */ } fought = f; if (arms) { const o = figure.P; b.x = o.x; b.y = o.y; b.z = o.z; b.yaw = o.yaw; return; }
      if (state === 'leave') {
        t += dt; if (hidden) return finish();
        if (t > 1.6 && slot && !after) { after = 1; nav.go(b, slot.x, slot.z, who === 'pal' ? 4.2 : 1.45); }
        const gone = after ? !b.going || b.stuck > .8 || t > 9 : t > 2.6; if (gone && want) { want = 0; snow(9); } if (!want && shown < .01) { after = 0; return finish(); }
      } else if (state === 'follow' && (sat || !fought && !quiet) && seated()) { // it sits
      } else if (fought && !quiet) { // it is no part of a fight: a few steps aside, in sight, and it looks on
        if (air) fly(dt); else if (hidden) { if ((back += dt) > .3 && me.ground !== false) { back = 0; const p = safe(); if (p) { hidden = false; b.off = false; put(p, atan2(me.x - p.x, me.z - p.z)); want = 1; } } }
        else { want = 1; const d = hypot(b.x - me.x, b.z - me.z); lost = d > FAR || abs(b.y - me.y) > 6 || b.stuck > 1 ? lost + dt : 0; if (lost > .5) { want = 0; if (shown < .02) hide(); } else if ((think -= dt) <= 0) { think = .3; if (d < 4.5 || nav.song?.good && !b.going && !nav.song.good(b.x, b.z)) { const p = safe(); if (p) nav.go(b, p.x, p.z, 6); } else if (!b.going) nav.turn(b, me.x, me.z); } }
      } else if (quiet) { // out of sight
        if (!hidden) { if ((think -= dt) <= 0) { think = .3; const a = atan2(b.x - me.x, b.z - me.z); for (const o of [0, .5, -.5, 1, -1]) { const x = me.x + sin(a + o) * 10, z = me.z + cos(a + o) * 10; if (nav.straight(b, x, z, 11)) { nav.go(b, x, z, 6); break; } } } if (hypot(b.x - me.x, b.z - me.z) > 6 || (waits += dt) > 1.2) want = 0; if (!want && shown < .01) { hide(); waits = 0; } }
      } else if (state === 'hold') {
        held += dt; if (held > WAIT) { F.start(); } else {
          if (hidden) { if (nav.free(stay.x, stay.y + .3, stay.z, b.r, b) && hypot(stay.x - me.x, stay.z - me.z) > NEAR + .3) { hidden = false; b.off = false; put({ x: stay.x, y: nav.F, z: stay.z }, b.yaw); want = 1; } } else {
            want = 1; const d = hypot(stay.x - b.x, stay.z - b.z); if (d > .7 && (think -= dt) <= 0) { think = .2; nav.go(b, stay.x, stay.z, hurry ? min(hurry, max(1.6, d * 3)) : d > 6 ? 4 : 1.6); if (b.stuck > 1 && (waits += .2) > 1.4) { waits = 0; hide(); } }
            const q = stay.look || me; if (!b.going && hypot(q.x - b.x, q.z - b.z) < 7) nav.turn(b, q.x, q.z);
          }
        }
      } else if (air || figure.P && figure.float && !hidden && K.up?.()) fly(dt); else follow(dt, v);
      if (!hidden) { const w0 = shown; shown = clamp(shown + (want ? dt * 2.4 : -dt * (state === 'leave' ? 1.1 : 3.2))); if (w0 < .02 && shown > w0) last = 1; if (last && shown > .3) { last = 0; snow(4); } if (!air && !sat) { nav.move(b, dt, me); apart(); } if (state !== 'leave') sight(dt); }
      draw();
    },
    stop() { if (!b) return F; show = null; arms = false; if (sat) { sat = false; K.unseat?.(figure); } if (air) { air = false; figure.float(false); } end?.(false); end = null; nav.leave(b); b = null; state = ''; F.on = false; shown = after = 0; hidden = false; figure.lookAt?.(null); return F; },
    dispose() { F.stop(); dead = true; crumbs.length = 0; },
  }; return F;
}

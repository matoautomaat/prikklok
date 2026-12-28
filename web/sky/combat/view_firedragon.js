// 66 Dance of the Fire Dragon in a fight, the short film of 3.6 seconds (the long one, for the last blow: finale_66.js). The blade catches fire and a small sun lights up on the brow; ten suns stand behind the head,
// three cuts go round you like strokes of a great brush, and then the dragon breaks out of the sword, goes round once through everybody and is gone in embers.
// All of it on the beats of the rules (rt_does_firedragon.js). The fire and the dragon are those of the long film (finale_66_fire.js, finale_66_dragon.js), fetched only for who has this spell or sees it; not there yet: the rest goes on without.
// The lens: spell_scene.js · the sound: sound_more_firedragon.js · marks: spell_kit.js · friends see it too: echo/mates_vast.js.
import { clamp, smooth, mix } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { Matrix4 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, min, max, PI, floor, pow, atan2 } = Math, K = 1 / 60, W = SPELLS[66], CUT = i => W.first + W.every * i, GONE = W.strike + 46, RED = 0xd8142c, ORANGE = 0xff6a1a, GOLD = 0xffc860;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a)), soft = x => smooth(clamp(x));
//            blade       right arm      chest          weight         left arm
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], CALM = [-.62, .86, -.30, -.42, .74, -.12, .02, 0, 0, .03, 0, .45, -.55, .6], WIND = [-2.35, .52, -1.55, -.12, .82, -.62, .04, .02, -.04, .20, -.06, -1.05, -.22, .86];
const DONE = [.95, -.12, .62, -.12, 1, .42, .34, .03, .05, .30, .10, -1.2, -.1, .8], HIGH = [-.5, 1.45, -.45, .62, .95, -.25, -.12, 0, 0, .05, .06, .9, .3, .8], DEEP = [.5, -.75, .35, -.55, .98, .30, .40, 0, 0, .30, .06, -1, -.3, .8], HOLD = [.10, .62, .16, .10, .92, 0, -.10, 0, 0, .22, 0, -.16, .08, .92];
POSE[66] = (row, a, t) => {
  const n = t / K; set(row, CALM, span(n, 0, 14)); set(row, WIND, span(n, W.mark + 12, W.mark + 34)); set(row, DONE, span(n, CUT(0) - 4, CUT(0) + 1)); // the first goes flat round, the second comes up from below, the third falls from above
  set(row, DEEP, span(n, CUT(1) - 11, CUT(1) - 5)); set(row, HIGH, span(n, CUT(1) - 4, CUT(1) + 2)); set(row, DEEP, span(n, CUT(2) - 4, CUT(2) + 1)); set(row, HOLD, span(n, W.loose - 9, W.loose - 1)); if (n > W.loose && n < W.strike) row[7] += .02 * sin(t * 47);
  set(row, DONE, span(n, W.strike - 7, W.strike)); set(row, HOME, span(n, W.busy - 20, W.busy));
};

export default { ids: [66], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), s = V(), p = V(), eye = V(), at = V(), m4 = new Matrix4(); let on = null, after = null, M = null, asked = false, gone = false; // on: { n, reach, x, y, z, yaw, hit, blow }
  function fetchStage() { asked = true; Promise.all([import('./finale_66_fire.js'), import('./finale_66_dragon.js')]).then(async ([f, g]) => { await g.shapes(); if (gone) return;
    const low = kit.low, blade = f.band(20, 'both', { wide: .55, lean: 1.5, fast: 6, ink: .05, order: 5 }), arcs = [0, 1, 2].map(i => f.band(40, 'stroke', { ink: .10, seed: i * 1.7, order: 5 })), round = f.band(low ? 48 : 72, 'flame', { wide: .6, lean: .9, fast: 1.6, ink: .035, order: 4 }), sparks = f.dashes(low ? 60 : 130, { life: 1.1, thick: .012, length_: .16 }), D = g.dragon({ low: true, lite: true, order: 3 }), suns = g.suns();
    M = { blade, arcs, round, sparks, D, suns, list: [blade.mesh, ...arcs.map(q => q.mesh), round.mesh, sparks.mesh, D.root, suns] }; for (const o of M.list) { o.visible = false; o.userData.first = true; kit.scene.add(o); } }).catch(() => {}); }
  const hide = () => { if (M) for (const o of M.list) o.visible = false; };
  // a strip along f(0..1), its flat side to the lens
  const strip = (g, f, wide) => { const n = g.n; for (let i = 0; i < n; i++) { const x = i / (n - 1); f(x, p); f(min(1, x + .02), a); if (x > .97) { f(x - .02, a); d.copy(p).sub(a); } else d.copy(a).sub(p); s.copy(eye).sub(p).cross(d).normalize(); g.put(i, p, s, max(.002, wide(x)), 1, x); } g.done(); };
  const hilt = () => { if (!kit.blade(b, c)) { kit.palm(b, 'r'); c.copy(b); c.y += .75; c.x += sin(on.yaw) * .4; c.z += cos(on.yaw) * .4; } };

  function sword(n) { const k = span(n, W.wind, W.wind + 26) * (1 - span(n, W.strike + 4, W.strike + 26)); M.blade.mesh.visible = k > .02; if (k <= .02) return; hilt(); at.copy(c); const long = b.distanceTo(c); d.copy(c).sub(b).normalize(); if (long < .5) c.copy(b).addScaledVector(d, .72); /* a short thing in the hand: the fire makes a blade of it */
    const B = V().copy(b), C = V().copy(c), tall = .13 + .05 * span(n, W.mark, W.first); strip(M.blade, (x, o) => o.lerpVectors(B, C, x * 1.05 * k), x => tall * (.62 + .5 * sin(x * PI)) * (x > .9 ? 1 - (x - .9) * 7 : 1) * k); M.blade.U.t.value = kit.age; kit.light(ORANGE, .9 * k, C, .25 * k); }
  function brow(n) { // the small sun on the brow and the suns behind the head
    const k = span(n, W.mark - 6, W.mark + 8) * (1 - span(n, W.strike + 6, W.strike + 30)); M.suns.visible = k > .02; if (k <= .02) return; kit.bone(a, 'head'); const K_ = kit.you?.skeleton, h = kit.you?.bones?.head, i = K_ && h ? K_.bones.indexOf(h) : -1; d.set(sin(on.yaw), 0, cos(on.yaw)); c.copy(a).addScaledVector(d, .17); c.y += .155;
    if (i >= 0) { m4.multiplyMatrices(h.matrixWorld, K_.boneInverses[i]); d.set(0, 0, 1).transformDirection(m4); s.set(0, 1, 0).transformDirection(m4); c.copy(a).addScaledVector(d, .165).addScaledVector(s, .165); } /* where the head really looks */ const seen = clamp(s.copy(eye).sub(c).normalize().dot(d) * 2.5); if (seen > .02) { const beat = 1 + .1 * sin(kit.age * 23); kit.style(RED, GOLD, k * seen, .75).board('star', c, .17 * k * beat, undefined, PI / 6); kit.style(ORANGE, 0xffffff, k * seen, .8).board('dot', c, .055 * k); kit.style(RED, ORANGE, .55 * k * seen, .9).board('glow', c, .34 * k); }
    s.copy(eye).sub(a).normalize(); M.suns.position.copy(a).addScaledVector(s, -.4); M.suns.position.y += .08; M.suns.quaternion.copy(kit.camera.quaternion); const far = 1 - span(n, CUT(0) + 6, CUT(0) + 26); if (far < .02) M.suns.visible = false; M.suns.scale.setScalar(.95 * (.7 + .3 * k)); const U = M.suns.material.uniforms; U.t.value = kit.age; U.come.value = k * far; }
  // three strokes of a great brush round him, each in a plane of its own
  const TURN = [[.10, -2.7, 3.9, 1], [.78, 2.4, -3.2, -1], [-.92, -2.2, 3.4, 1]];
  function cuts(n) { M.arcs.forEach((g, i) => { const u = (n - CUT(i) + 5) / 7, off = span(n, CUT(i) + 6, CUT(i) + 22); g.mesh.visible = u > 0 && off < 1; if (!g.mesh.visible) return; const [tilt, from, long] = TURN[i], R = min(on.reach * .62, 4.6), k = soft(u), up = on.y + 1.15; strip(g, (x, o) => { const w = on.yaw + from + long * x * k; return o.set(on.x + sin(w) * R, up + sin(from + long * x * k) * tilt * R * .62, on.z + cos(w) * R); }, x => .62 * pow(max(0, sin(PI * mix(.05, .93, x))), .8)); g.U.t.value = kit.age; g.U.cool.value = off * 1.15; }); }
  // the way of the dragon: out of the sword, once round through everybody, and up
  const FROM = 2.1; function path(x, o) { const R = min(on.reach * .60, 5.2), w = on.yaw + FROM - 1.1 + x / R, out = soft(x / 3.2); if (x < 0) return o.copy(at).setY(at.y + x * .15); const r = R * (.94 + .1 * sin(x * .55)); o.set(on.x + sin(w) * r, on.y + 1.35 + .75 * sin(x * .62 + .6) + max(0, x / R - 6.1) ** 2 * 1.4, on.z + cos(w) * r); return o.lerp(at, 1 - out); }
  function dragon(n) { const D = M.D, u = (n - W.loose) / 60; D.root.visible = u > 0 && n < W.strike + 40; if (!D.root.visible) return; if (n < W.loose + 10) { hilt(); at.copy(c); } const R = min(on.reach * .60, 5.2), far = R * 2 * PI * 1.02 * soft(u / .72) * .97 + max(0, u - .5) * 6, k = 1 - span(n, W.strike + 16, W.strike + 40); D.set(path, max(.4, far), max(1.2, min(9.5, far + .4)), .80 * soft(.3 + u * 4) * (.35 + .65 * k), kit.age, eye, { fire: 1.2 * k }); D.open(.5 + .45 * sin(u * 9)); D.head.getWorldPosition?.(a); kit.light(ORANGE, .8 * k, a, .3 * k); }
  function burns(burn) { const k = soft(burn / .10) * (1 - soft((burn - .28) / .42)); M.round.mesh.visible = k > .02; if (k <= .02) return; const g = M.round, n = g.n, R = on.reach * .86; for (let i = 0; i < n; i++) { const w = i / (n - 1) * 2 * PI; p.set(on.x + sin(w) * R, 0, on.z + cos(w) * R); p.y = kit.ground(p.x, p.z, on.y) + .02; s.set(0, 1, 0); g.put(i, p, s, (1.0 + .35 * sin(w * 5)) * k, 1, w); } g.done(); g.U.t.value = kit.age; kit.style(RED, ORANGE, .30 * k, .6).flat('glow', on.x, on.y, on.z, on.reach, 0, .05); }
  function draw(n) { const burn = on.blow ? max(0, (n - W.strike) * K) : 0; eye.copy(kit.camera.position); kit.as(66); if (!M) return plain(n, burn);
    sword(n); brow(n); cuts(n); dragon(n); if (on.blow) burns(burn); else M.round.mesh.visible = false; const U = M.sparks.U, k = span(n, W.wind + 6, W.mark) * (1 - span(n, W.strike + 14, W.strike + 44)); M.sparks.mesh.visible = k > .02; const wide = mix(.9, on.reach * .7, span(n, W.first - 8, W.first)); U.t.value = kit.age; U.k.value = 1; U.few.value = k; U.at.value.set(on.x, on.y + .9, on.z); U.size.value.set(wide * 2, 1.4, wide * 2); U.way.value.set(0, 1.2, 0); U.wild.value = .6; }
  function plain(n, burn) { // the shapes are not here yet, or did not come: the same story with the common marks
    const k = span(n, W.wind, W.wind + 20) * (1 - span(n, W.strike, W.strike + 20)), R = min(on.reach * .62, 4.6); if (k > .02) { hilt(); kit.style(RED, GOLD, k, .7).beam('line', b, c, .2); kit.style(ORANGE, 0xffffff, k, .8).beam('line', b, c, .08); kit.light(ORANGE, .8 * k, c, .25 * k); for (let i = 0; i < 10; i++) { const w = (i - 4.5) * .4; kit.bone(a, 'head'); a.addScaledVector(kit.right, sin(w) * .7).addScaledVector(kit.up, .1 + cos(w) * .7); kit.style(RED, GOLD, k * span(n, W.mark, W.mark + 10) * (1 - span(n, CUT(0), CUT(0) + 20)), .8).board('dot', a, .22); } }
    for (let i = 0; i < W.beats; i++) { const u = (n - CUT(i)) / 16; if (u > 0 && u < 1) kit.style(RED, GOLD, (1 - u) ** 1.4, .7).hoop('line', on.x, on.y + .7 + .5 * i, on.z, R * .92, R, { times: 6, h0: .1, h1: .5 }); }
    const f = burn > 0 ? soft(burn / .1) * (1 - soft((burn - .28) / .42)) : 0, go = (n - W.loose) / (W.strike - W.loose); if (go > 0 && f < 1 && burn < .1) for (let i = 0; i < 12; i++) { const w = on.yaw - 1 + (go * 6.3 - i * .12) * 1; a.set(on.x + sin(w) * R, on.y + 1.3 + .4 * sin(w * 2), on.z + cos(w) * R); kit.style(RED, GOLD, 1 - i / 13, .7).board('dot', a, .7 * (1 - i / 14)); }
    if (f > .02) { kit.style(RED, GOLD, f, .6).hoop('wave', on.x, on.y, on.z, on.reach * .8, on.reach, { times: 7, h1: .8, from: kit.age * .3 }); kit.style(RED, ORANGE, .4 * f, .6).flat('glow', on.x, on.y, on.z, on.reach, 0, .05); }
  }
  return {
    event(ev, F) {
      if (ev.skill !== 66) return; const z = ev.stage, q = F.player; if (z === 'break') { on = null; hide(); return; }
      if (z === 'start') { on = { n: W.wind, reach: ev.reach || 9, x: q.x, y: kit.ground(q.x, q.z, q.y), z: q.z, yaw: q.yaw || 0, hit: [], blow: false }; after = null; at.set(q.x, q.y + 1.5, q.z); if (!asked) fetchStage(); }
      if (!on) return; if (z === 'pulse' || z === 'peak') { on.hit = ev.targets; kit.as(66); if (z === 'pulse' && ev.n === 0) return; const big = z === 'peak'; if (big) on.blow = true; if (!kit.reduced) kit.cam?.kick?.(13 + (big ? 8 : 2.5)); for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); kit.fly({ cell: 'star', at: a, life: big ? .3 : .16, size: big ? 1.6 : .9, to: big ? 3 : 1.6, edge: RED, core: GOLD, add: .7 }); for (let i = 0; i < (kit.low ? 4 : 8); i++) { const w = i * 2.399 + ev.n; kit.fly({ cell: 'dot', at: a, v: b.set(sin(w) * 3, 2.4 + (i * 7 % 5), cos(w) * 3), life: .7, size: .14, to: .02, edge: ORANGE, core: GOLD, add: .8, g: 5, drag: 1.2, long: .07 }); } } }
    },
    step(F, dt, H) { if (F.finale) { on = after = null; hide(); return; } // a long film has begun
      if (!asked && F.stats?.skills?.includes(66)) fetchStage(); if (after) { after = null; hide(); } if (!on) return;
      const act = H.action?.skill === 66 ? H.action : null; on.n = act ? act.t / K : on.n + dt / K; if (on.n > GONE) { on = null; hide(); return; } if (act && F.player) on.yaw = F.player.yaw ?? on.yaw;
      const k = span(on.n, W.wind, W.mark) * (1 - span(on.n, W.strike + 4, W.strike + 40)); kit.look?.eclipse?.(.5 * k, .10 * k); for (const id of on.hit) { const e = kit.byId(id); if (e?.hp > 0) kit.tint(e, ORANGE, .35 * k); } draw(on.n); },
    get on() { return on; }, get busy() { return !!after; }, // the last of them fell: the dragon goes out by itself, it is not cut off
    after(dt) { on = after; on.n += dt / K; if (on.n > GONE) { on = after = null; hide(); return; } draw(on.n); on = null; },
    clear() { if (on?.blow) { after = on; after.hit = []; } else if (!after) hide(); on = null; },
    dispose() { gone = true; if (!M) return; for (const o of M.list) o.removeFromParent(); for (const g of [M.blade, ...M.arcs, M.round, M.sparks, M.D]) g.dispose(); M.suns.geometry.dispose(); M.suns.material.dispose(); M = null; },
  };
} };

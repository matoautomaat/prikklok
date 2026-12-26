// The picture of 59 Iron Courier: the van that races in, the change, its fight beside you, and how it drives off. Where it is and what it does: rt_does_courier.js
// (F.hero.courier); the machine itself: courier_body.js; the lens: spell_scene.js; the sound: sound_more_courier.js. The marks are those of spell_kit.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { along } from './rt_does_courier.js';
import { createCourier, CLICKS } from './courier_body.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, exp, min, max, PI, hypot, atan2, abs } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[59], turn = a => atan2(sin(a), cos(a));
const DUST = 0xb39d78, PALE = 0xe9dcc0, FIRE = 0xff5a14, HOT = 0xffe9a0, SMOKE = 0x4b4744, ASH = 0x8d857c, BRASS = 0xffb347;
export const FOLD = 1, AWAY = 1.7; // seconds: it folds, it drives off
const set = (row, l, k) => { for (let i = 0; i < 14; i++) if (l[i] !== null) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a));
//             blade       right arm       chest          weight         left arm
const WHISTLE = [null, null, -.5, -.3, .4, -.12, -.1, 0, 0, .02, 0, -.55, .42, .12], CALL = [null, null, -.6, -.4, .5, .2, -.16, 0, 0, .02, 0, .25, 1.35, 1], STAND = [null, null, -.35, -.35, .6, -.15, .02, 0, 0, .05, .02, .5, .1, .6];
POSE[59] = (row, a, t) => { const n = t / K; set(row, WHISTLE, span(n, 0, 7)); set(row, CALL, span(n, 14, 24)); set(row, STAND, span(n, 66, 84)); if (n > R.roar + 6 && n < R.free) { row[7] += .02 * sin(t * 70); row[8] -= .1; } set(row, [null, null, 0, -.2, .4, 0, .04, 0, 0, .03, 0, .1, -.4, .4], span(n, R.free, R.busy)); };

export default { ids: [59], make(kit) {
  const { V, style } = kit, a = V(), b = V(), c = V(), d = V(), from = V(), pos = V(), now = {}; let B = null, S = null, skid = [], shells = [], boom = [], clock = 0, clicked = 0;
  const puff = (at, v, size, to, life, o = {}) => kit.fly({ cell: 'puff', at, v, life, size, to, edge: DUST, core: PALE, add: 0, alpha: .5, cut: .75, drag: 2, ...o }), few = n => kit.low ? Math.ceil(n * .5) : n;
  const spark = (at, n, wide = 3, size = .09) => { for (let i = 0; i < n; i++) { const w = noise(i * 3.1 + clock * 7) * TAU, q = .4 + noise(i + clock); kit.fly({ cell: 'dot', at, v: d.set(sin(w) * wide * q, 1 + 3 * noise(i * 1.7 + clock), cos(w) * wide * q), life: .28 + .25 * q, size, to: .02, edge: FIRE, core: HOT, add: .9, g: 9, long: .05 }); } };
  function ringOfDust(x, y, z, r, n, fast = 4) { for (let i = 0; i < few(n); i++) { const w = i / few(n) * TAU + noise(i) * .4; puff(a.set(x + sin(w) * r, y + .15, z + cos(w) * r), b.set(sin(w) * fast, .5, cos(w) * fast), .5, 1.7, .75, { drag: 3 }); } }
  function hide() { B?.hide(); S = null; }
  const go = () => { S.leave = S.form < 1 ? (1 - S.form) * FOLD : 0; }; // it goes: from the van or from halfway the change as well
  function begin(m, F) { S = { m, road: m.road, t: K * R.wind, x: m.p.x, y: m.p.y, z: m.p.z, yaw: m.p.yaw, wheel: 0, speed: 0, walk: 0, go: 0, kick: 0, aim: 0, up: .35, raise: 0, stomp: 0, roar: 0, form: 0, hop: 9, tall: 0, F, land: 0, heat: 0, k: 0, fire: 0, leave: -1, out: 0, trail: 0, step: 0, size: F.enemies.some(e => e.boss && e.hp > 0) ? 1.3 : 1, look: 0 }; clicked = 0; skid = []; shells = []; }

  // ---- rubber on the road: two lines that stay a while
  function marks(dt) { for (let i = skid.length - 1; i >= 0; i--) { const q = skid[i]; if ((q.left -= dt) <= 0) { skid.splice(i, 1); continue; } style(0x1d1a18, 0x1d1a18, .62 * min(1, q.left / 2) * q.k, 0); kit.quad('line', a.set(q.x0 - q.sx, q.y0, q.z0 - q.sz), b.set(q.x0 + q.sx, q.y0, q.z0 + q.sz), c.set(q.x1 + q.sx, q.y1, q.z1 + q.sz), d.set(q.x1 - q.sx, q.y1, q.z1 - q.sz), 0, 1); } }
  const rubber = {};
  function drag(k) { for (const n of ['wheel_bl', 'wheel_br', 'wheel_fl']) { B.at(n, a); const y = kit.ground(a.x, a.z, S.y) + .06, l = rubber[n], o = { x: a.x, y, z: a.z }; if (l && l.s === S && hypot(l.x - o.x, l.z - o.z) < 3) { if (hypot(l.x - o.x, l.z - o.z) < .3) continue; const x = o.x - l.x, z = o.z - l.z, h = hypot(x, z), w = .15; skid.push({ x0: l.x, y0: l.y, z0: l.z, x1: o.x, y1: o.y, z1: o.z, sx: z / h * w, sz: -x / h * w, left: 7, k }); if (skid.length > 90) skid.shift(); } rubber[n] = { ...o, s: S }; } }

  // ---- what flies out of the cannon, and what becomes of it
  function fly(dt) {
    for (const q of shells) {
      q.t += dt; const u = clamp(q.t / q.time), e = q.id && kit.byId(q.id); if (e && e.hp > 0) { q.x = e.x + q.off; q.y = e.y; q.z = e.z; }
      const high = 1.1 + q.far * .2, on = (k, o) => o.set(mix(q.from.x, q.x, k), mix(q.from.y, q.y + .3, k) + 4 * high * k * (1 - k), mix(q.from.z, q.z, k)); on(u, a); on(max(0, u - .07), b); if (u >= 1) continue;
      style(FIRE, HOT, 1, .8).beam('streak', a, b, .5, .18); style(0x2b2622, 0x5a5048, 1, 0).board('b_rock', a, .42, .42, q.t * 9); style(FIRE, HOT, .5, .9).board('glow', a, .8);
      if (dt && (q.smoke -= dt) <= 0) { q.smoke = kit.low ? .05 : .026; puff(b, c.set(noise(q.t * 50) - .5, .5, noise(q.t * 31) - .5), .26, .85, .7, { edge: SMOKE, core: ASH, alpha: .5 }); }
    }
    shells = shells.filter(q => q.t < q.time + .1);
    for (const q of boom) { // the ball of fire, eaten away from its edge; a ring over the ground; a burnt spot
      q.t += dt; const u = q.t / .5, s = q.size, r = q.r; if (u < 1) {
        const w = 1 - (1 - u) * (1 - u); a.set(q.x, q.y + .55 * s + .7 * u, q.z); if (u < .16) { style(HOT, 0xffffff, 1, .95).board('star', a, 2.9 * s, undefined, q.n); style(FIRE, HOT, .6, .9).board('glow', a, 3.6 * s); }
        for (let i = 0; i < (kit.low ? 4 : 7); i++) { const v = i * 2.4 + q.n, k = .25 + .5 * noise(i + q.n); b.copy(a); b.x += sin(v) * k * w * 1.6 * s; b.z += cos(v) * k * w * 1.6 * s; b.y += (noise(i * 3 + q.n) - .25) * 1.5 * w * s; style(i % 3 ? FIRE : 0xd8320a, HOT, 1 - u * u, .55 - .3 * u, u * .75).board(i % 2 ? 'puff' : 'flame', b, (1 + 1.1 * w) * s, (1 + 1.2 * w) * s, i % 2 ? v : 0); }
        style(PALE, 0xffffff, .75 * (1 - u), .3).hoop('wave', q.x, q.y, q.z, r * w * .72, r * w + .1, { h1: .3 * (1 - u) + .08, times: 5 }); style(FIRE, HOT, .6 * (1 - u), .8).flat('glow', q.x, q.y, q.z, r * 1.1);
      }
      if (q.t < 3.4) style(0x17120e, 0x17120e, .55 * min(1, (3.4 - q.t) / 1.5) * min(1, q.t * 9), 0).flat('puff', q.x, q.y, q.z, r * .62, q.n, .04);
    }
    boom = boom.filter(q => q.t < 3.4);
  }
  function burst(x, y, z, r, n, big = 1) {
    boom.push({ x, y, z, r, n: n * 1.7 + 3, t: 0, size: big }); if (boom.length > 6) boom.shift(); a.set(x, y + .4, z); spark(a, few(10), 6, .13);
    for (let i = 0; i < few(9); i++) { const w = i * 2.399 + n, q = .5 + noise(i + n); kit.fly({ cell: 'b_rock', at: a, v: b.set(sin(w) * 4 * q, 4 + 4 * noise(i * 3 + n), cos(w) * 4 * q), life: .9, size: .3 * q, to: .12, edge: 0x4a3c30, core: 0x9c8668, add: 0, g: 15, spin: 8, floor: y + .05 }); }
    for (let i = 0; i < few(7); i++) { const w = i * TAU / few(7); puff(c.set(x + sin(w) * .4, y + .5, z + cos(w) * .4), b.set(sin(w) * 1.6, 1.8 + noise(i) * 1.6, cos(w) * 1.6), .7, 2.1, 1.15, { edge: SMOKE, core: ASH, alpha: .45, wait: .2 }); }
  }

  // ---- does it stand between the lens and what you must see? Then you look through it
  function clearly(F, dt) {
    const e = kit.camera.position, foe = F.target || F.primary; let hidden = 0; const r = 1.45 * S.size;
    for (const q of [F.player, foe]) { if (!q) continue; const x = q.x - e.x, z = q.z - e.z, l = x * x + z * z || 1, u = ((S.x - e.x) * x + (S.z - e.z) * z) / l; if (u < .02 || u > .97) continue; const off = hypot(e.x + x * u - S.x, e.z + z * u - S.z), h = mix(e.y, q.y + 1, u) - S.y; if (h < 4.7 * S.size) hidden = max(hidden, clamp((r + .5 - off) / .7)); }
    hidden = max(hidden, clamp((3.1 - hypot(e.x - S.x, e.z - S.z)) / 1.2)); S.hidden = mix(S.hidden || 0, hidden, 1 - exp(-7 * dt)); const near = clamp((3.4 - hypot(e.x - S.x, e.z - S.z)) / 1.4); return max(.07, 1 - .72 * S.hidden - .24 * near);
  }

  const glass = () => clamp((4.2 - hypot(kit.camera.position.x - S.x, kit.camera.position.z - S.z)) / 1.6); // 1: right before the lens

  function drive(dt) { // as a van: S.x .. S.yaw are set; what a van does when it goes fast and brakes
    B.at('pelvis', c); const n = S.speed > 3 ? few(2) : 0; if (dt && clock * 30 % 1 < dt * 30) for (let i = 0; i < n; i++) { B.at(i ? 'wheel_br' : 'wheel_bl', a); a.y = S.y + .2; puff(a, b.set((noise(clock * 9 + i) - .5) * 2, .8, (noise(clock * 7 + i) - .5) * 2), .45, 1.9, .9); }
    for (const s of [.6, -.6]) { B.at('pelvis', a, s, .03, .5); B.at('pelvis', b, s * 1.5, -.5, 6.5); style(0xffe2a0, 0xfff6dc, .5 * S.k, .9).beam('streak', a, b, .35, 1.5, 0, 1); style(0xffd98a, 0xffffff, S.k, .9).board('star', a, 1.1 + .2 * sin(clock * 30)); }
  }
  function show(dt, form, k) {
    S.form = form;    Object.assign(now, S, { form, k, time: clock, wheel: S.wheel, bob: form < 1 ? .02 * sin(clock * 38) + (S.dip || 0) : 0, lamp: 1, fire: S.fire }); const seen = B.show(now);
    if (seen) style(0x0b1016, 0x0b1016, .5 * k, 0).flat('glow', S.x, S.y, S.z, (form < .5 ? 2.5 : 2) * S.size); return seen;
  }

  function scene(F, dt, m) { // the first 3.4 seconds
    const n = S.t / K; if (n < R.post) {
      const k = clamp((n - R.in) / (R.post - R.in)), q = along(S.road, k), ox = S.x, oz = S.z; S.x = q.x; S.z = q.z; S.hop += dt; const air = clamp(S.hop / .34); S.y = kit.ground(q.x, q.z, S.y - (S.over || 0)); S.over = S.tall * 4 * air * (1 - air); S.y += S.over; S.speed = dt ? hypot(S.x - ox, S.z - oz) / dt : S.speed; S.yaw = q.yaw; S.wheel += S.speed * dt / .44 * (k > .7 ? .3 : 1); S.lean = .1 * smooth((k - .55) / .3) * (1 - smooth((k - .9) / .1)) - .04 * (1 - k) - .22 * (S.tall ? sin(TAU * air) * (1 - air) : 0); S.dip = -.1 * smooth((k - .6) / .3); S.tilt = turn(q.yaw - q.way) * -.12 * (1 - smooth((k - .85) / .15)); S.steer = turn(q.way - q.yaw) * .5; S.k = clamp((n - R.wind) / 10) * mix(1, .1, glass());
      if (show(dt, 0, S.k)) { drive(dt); if (k > .35 && dt) drag(clamp((k - .35) * 2.5)); } return;
    }
    const u = clamp((n - R.post) / (R.up - R.post)), q = S.road; S.k = 1; if (u <= 0 || u < .06) { S.x = q.post.x; S.z = q.post.z; S.yaw = q.face; } S.y = kit.ground(S.x, S.z, S.y); S.lean = S.dip = S.tilt = S.steer = 0; S.speed = 0;
    const see = kit.cam?.stage; if (see != null) { const off = turn(q.face - see), to = see + clamp(off, -.4, .4); S.yaw += turn(to - S.yaw) * (1 - exp(-5 * dt)); } // only in the picture: its face to the lens; for the fight it turns to its enemy again
    S.land = n < R.up ? 0 : exp(-(n - R.up) * K * 7) * 1.1; const r = (n - R.roar) / (R.free - R.roar); S.roar = smooth(r / .2) * (1 - smooth((r - .82) / .18)); S.heat = clamp(r / .15) * (1 - .55 * smooth((r - .9) / .1)); S.fire = S.roar; S.up = -.5; S.raise = 0; S.aim = 0; show(dt, u, 1);
    while (clicked < CLICKS.length && u >= CLICKS[clicked]) { const names = ['screen', 'foot_l', 'cab', 'sill_r', 'roof', 'shin_r', 'side_l', 'thigh_l', 'wheel_br', 'core', 'hood_l', 'lantern', 'wheel_fr', 'arm_l', 'breech', 'fist_l', 'back_r', 'barrel', 'door_l', 'head']; B.at(names[clicked % names.length], a); spark(a, few(6), 2.6); if (clicked % 3 === 0) puff(a, b.set(0, 1.6, 0), .25, 1.1, .7, { edge: 0xc9d4da, core: 0xffffff, alpha: .45 }); clicked++; if (!kit.reduced && clicked % 4 === 0) kit.cam?.kick?.(13.7); }
    if (u > 0 && u < 1 && dt && clock * 14 % 1 < dt * 14) { const s = clock % .2 < .1 ? 1 : -1; B.at('core', a, s * .7, .9, -.5); puff(a, b.set(s * 1.4, 2.2, -.4), .3, 1.4, .9, { edge: 0xc9d4da, core: 0xffffff, alpha: .5 }); }
    if (S.roar > .05) { // a wave of air out of its mouth, and the dust it takes along
      B.at('jaw', a, 0, .1, .5); const w = (r * 3.2) % 1; for (let i = 0; i < 3; i++) { const v = (w + i / 3) % 1; b.set(sin(S.yaw), 0, cos(S.yaw)).multiplyScalar(v * 1.6).add(a); style(PALE, 0xffffff, .8 * S.roar * (1 - v), .35).board('ring', b, .5 + 3.6 * v); }
      style(FIRE, BRASS, .5 * S.roar, .9).board('glow', a, 1.3); for (const s of [1, -1]) { B.at('head', c, s * .23, .5, .56); style(0xff1c08, 0xffb0a0, S.heat, .9).board('glow', c, .7); }
    }
  }

  function fight(F, dt, m) {
    const p = m.p, k = 1 - exp(-14 * dt), ox = S.x, oz = S.z; S.x = mix(S.x, p.x, k); S.z = mix(S.z, p.z, k); S.y = mix(S.y, kit.ground(p.x, p.z, p.y), k); const t = turn(p.yaw - S.yaw); S.yaw += t * (1 - exp(-10 * dt));
    const went = hypot(S.x - ox, S.z - oz), go = p.go || abs(t) > .12 ? 1 : 0; S.go = mix(S.go, go, 1 - exp(-7 * dt)); const was = S.walk; S.walk += went / (2.1 * S.size) + (go && !p.go ? dt * .5 : 0); if (!go && S.go < .1) S.walk = Math.round(S.walk * 2) / 2 + (S.walk - Math.round(S.walk * 2) / 2) * .8;
    if (Math.floor(was * 2 + .5) !== Math.floor(S.walk * 2 + .5) && S.go > .4) { B.at(Math.floor(S.walk * 2 + .5) % 2 ? 'foot_r' : 'foot_l', a); ringOfDust(a.x, S.y, a.z, .4, 5, 1.6); if (!kit.reduced) kit.cam?.kick?.(13.5); }
    const e = m.foe, aim = e ? turn(atan2(e.x - S.x, e.z - S.z) - S.yaw) : 0; S.aim = mix(S.aim, clamp(aim, -1.1, 1.1), 1 - exp(-6 * dt)); S.up = mix(S.up, e ? .22 + min(.45, hypot(e.x - S.x, e.z - S.z) * .035) : -.4, 1 - exp(-5 * dt)); S.raise = mix(S.raise, 1, 1 - exp(-5 * dt)); S.kick *= exp(-6.5 * dt); S.land *= exp(-6 * dt); S.fire = S.kick; S.heat = .35 + .65 * S.kick; S.roar = max(0, S.roar - dt * 3); S.stomp = m.stomp ? min(1, S.stomp + dt / (R.stamp * K)) : max(0, S.stomp > .5 ? S.stomp + dt * 4 : 0); if (S.stomp > 1) S.stomp = 0;
    show(dt, 1, clearly(F, dt));
  }

  function leave(F, dt) {
    S.leave += dt; const t = S.leave, u = clamp(t / FOLD); S.kick *= exp(-7 * dt); S.land = 0; S.roar = S.stomp = 0; S.go *= exp(-6 * dt); S.raise = max(0, S.raise - dt * 4); S.heat = 0;
    if (!S.way) { // out by the way with the most room, never through you
      let best = S.yaw, most = -1; for (const o of [.5, -.5, 1.2, -1.2, 2, -2, PI, 0]) { const w = S.yaw + o; let r = 0; const q = { x: S.x, y: S.y, z: S.z }; for (; r < 15; r += 1) { q.x = S.x + sin(w) * (r + 1); q.z = S.z + cos(w) * (r + 1); const y = F.floor(q.x, q.z, q.y); if (!Number.isFinite(y) || abs(y - q.y) > .9 || !F.visible({ x: S.x, y: S.y, z: S.z }, q)) break; q.y = y; if (hypot(q.x - F.player.x, q.z - F.player.z) < 2) { r -= 6; break; } } if (r > most + 1) { most = r; best = w; } } S.way = { yaw: best, room: max(3, most) };
    }
    if (u < 1) { if (floorOf(t * 9) !== floorOf((t - dt) * 9)) { B.at(['door_l', 'side_r', 'roof', 'hood_l', 'wheel_fl', 'back_r', 'cab', 'screen'][floorOf(t * 9) % 8], a); spark(a, few(4), 2); } S.yaw += turn(S.way.yaw - S.yaw) * (1 - exp(-4 * dt)); show(dt, 1 - u, clearly(F, dt)); if (u > .85) ringOfDust(S.x, S.y, S.z, 1, 2, 2); return; }
    const w = t - FOLD, v = min(15, w * 13); S.yaw += turn(S.way.yaw - S.yaw) * (1 - exp(-9 * dt)); S.speed = v; S.out += v * dt; S.x += sin(S.yaw) * v * dt; S.z += cos(S.yaw) * v * dt; S.y = kit.ground(S.x, S.z, S.y); S.wheel += v * dt / .44; S.lean = -.05 * exp(-w * 3); S.k = 1 - smooth((max(w / AWAY, S.out / S.way.room) - .62) / .36); if (S.k <= .02) return hide(); if (show(dt, 0, S.k * clearly(F, dt))) { drive(dt); if (w < .5) drag(.8 - w); }
  }
  const floorOf = Math.floor;

  return {
    event(ev, F) {
      if (ev.skill !== 59) return; const s = ev.stage, m = F.hero.courier, y = kit.ground(ev.at.x, ev.at.z, ev.at.y); if (s === 'start' && m) { begin(m, F); return; } if (s === 'land') { shells = shells.filter(q => q.n !== ev.n); burst(ev.at.x, y, ev.at.z, 2.5, abs(ev.n), ev.n < 0 ? 1.15 : 1); if (!kit.reduced) kit.cam?.kick?.(14.6); for (const id of ev.targets) { const e = kit.byId(id); if (e) kit.tint(e, BRASS, .45); } return; }
      if (!S || !B?.ready) return;
      if (s === 'pulse' && ev.n) { // muzzle: fire, smoke, and the whole body goes back
        S.kick = 1; B.at('barrel', from, 0, -.75, 0); B.at('barrel', b, 0, -2.2, 0); const e = kit.byId(ev.targets[0]); shells.push({ n: ev.n, t: 0, time: ev.flies, id: ev.targets[0], off: ev.off || 0, x: e?.x ?? S.x, y: e?.y ?? S.y, z: e?.z ?? S.z, from: from.clone(), far: e ? hypot(e.x - S.x, e.z - S.z) : 4, smoke: 0 });
        c.copy(b).sub(from).normalize(); kit.fly({ cell: 'star', at: a.copy(from).addScaledVector(c, .3), life: .12, size: 2.2, to: 3, edge: FIRE, core: 0xffffff, add: .95 }); kit.fly({ cell: 'glow', at: a, life: .2, size: 3.4, to: 1, edge: FIRE, core: HOT, add: .95 }); for (let i = 0; i < few(8); i++) puff(from, b.copy(c).multiplyScalar(5 - i * .4).add(d.set(noise(i) - .5, noise(i + 4) * .8, noise(i + 8) - .5).multiplyScalar(2.4)), .35, 1.5, .8, { edge: SMOKE, core: ASH, drag: 4 }); spark(from, few(7), 4); ringOfDust(S.x, S.y, S.z, .9, 7, 2.4); if (!kit.reduced) kit.cam?.kick?.(14);
      }
      if (s === 'peak' && ev.what === 'bump') { // it drives over someone: its nose goes up, iron on a body, dust and sparks
        const e = kit.byId(ev.targets[0]), huge = e?.boss, h = huge ? 1.3 : .7; S.hop = 0; S.tall = huge ? .6 : .34; a.set(ev.at.x, y + h, ev.at.z); a.x += (S.x - a.x) * .35; a.z += (S.z - a.z) * .35;
        kit.fly({ cell: 'star', at: a, life: .16, size: huge ? 3.4 : 2.3, to: huge ? 4.6 : 3.2, edge: BRASS, core: 0xffffff, add: .95 }); kit.fly({ cell: 'ring', at: a, life: .24, size: .6, to: huge ? 4.4 : 3, edge: PALE, core: 0xffffff, add: .5 }); spark(a, few(12), 7, .12); ringOfDust(ev.at.x, y, ev.at.z, .5, huge ? 14 : 9, huge ? 6 : 4.5);
        for (let i = 0; i < few(6); i++) puff(a, b.set(sin(ev.yaw + (i % 2 ? 1 : -1) * .7) * (4 + i), 1.6 + noise(i), cos(ev.yaw + (i % 2 ? 1 : -1) * .7) * (4 + i)), .4, 1.7, .7, { drag: 3 }); if (e) kit.tint(e, 0xffffff, .3); if (!kit.reduced) kit.cam?.kick?.(huge ? 16.5 : 15); return;
      }
      if (s === 'peak') { const big = ev.what === 'roar'; if (ev.what === 'step') { S.land = 1; S.t = max(S.t, K * R.up); } ringOfDust(S.x, S.y, S.z, .8, big ? 16 : 14, big ? 8 : 5); if (!kit.reduced) kit.cam?.kick?.(big ? 16 : ev.what === 'stomp' ? 16 : 20); S.wave = { t: 0, r: big ? 7 : 3.2 }; }
      if (s === 'end' && S.leave < 0) go();
    },
    step(F, dt, H) {
      clock += dt; const mine = F.stats.skills?.includes(59); if (!B && (mine || H.courier)) { B = createCourier(kit.w || { scene: kit.scene, look: kit.look }, { low: kit.low }); B.warm(); }
      const m = H.courier; if (m && !S && !m.gone && B?.ready) begin(m, F); // the pack came in later than the spell
      if (S && B?.ready) {
        if (S.leave < 0 && (F.result || !m || S.m !== m)) go(); if (S.leave >= 0) leave(F, dt);
        else { const n = m ? m.n : 0; S.t = max(K * (n - 1), min(K * (n + 1.5), S.t + dt)); if (n < R.free) scene(F, dt, m); else fight(F, dt, m); }
        if (S?.wave) { const q = S.wave, u = (q.t += dt) / .55; if (u >= 1) S.wave = null; else { const w = 1 - (1 - u) * (1 - u); style(PALE, 0xffffff, .8 * (1 - u), .35).hoop('wave', S.x, S.y, S.z, q.r * w * .75, q.r * w + .15, { h1: .5 * (1 - u) + .08, times: 6 }); } }
      }
      marks(dt); fly(dt);
    },
    clear() { if (S && S.leave < 0) go(); skid = []; shells = []; boom = []; },
    get busy() { return !!S && !!B?.ready; }, after(dt) { clock += dt; leave(S.F, dt); marks(dt); }, // the fight is over, it still has to go get courier() { return B; }, get now() { return S; },
    dispose() { B?.dispose(); B = null; S = null; },
  };
} };

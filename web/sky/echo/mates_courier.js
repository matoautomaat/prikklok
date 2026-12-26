// WOLKENTUIN, playing together: the Iron Courier (59) of a friend, as the others see it. His page tells only where it stops, where it fires from, where a shell bursts, when it
// stamps and when it goes (mates_say.js, the spell events of 59); here the same machine (combat/courier_body.js) drives in, stands up, walks from one place to the next, fires
// and drives off again. Two at once at most: the ones who came first. Only a picture: nothing here touches a fight.
//   const M = createCouriers(w, ink)     M.event(F, e, foe)     M.draw(dt, shown, low): between ink.start and ink.finish     M.drop(F)   M.hide()   M.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { createCourier } from '../combat/courier_body.js';
import { SPELLS } from './rules/spells.js';
const { sin, cos, atan2, exp, min, max, hypot, PI } = Math, TAU = PI * 2, R = SPELLS[59], K = 1 / 60, DUST = 0xcbb68e, FIRE = 0xff7a1e, HOT = 0xffe9a0, WHITE = 0xfff6dc, a = new Vector3(), b = new Vector3();
const clamp = v => max(0, min(1, v)), smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); }, turn = v => atan2(sin(v), cos(v));
const COME = (R.post - R.in) * K, STAND = (R.post - R.wind) * K, UP = (R.up - R.wind) * K, ROAR = (R.roar - R.wind) * K, FREE = (R.free - R.wind) * K;
export const LONGEST = 23, MOST = 2, FOLD = 1, AWAY = 1.5; // seconds: so long after its beginning it is gone, also when nobody told us; machines of friends at once; it folds; it drives off
export function createCouriers(w, ink, make = createCourier) {
  const all = new Map();
  function drop(F) { const q = all.get(F); if (!q) return; q.B.dispose(); all.delete(F); }
  function event(F, e, foe) {
    let q = all.get(F); const s = e.stage;
    if (s === 'start') { // over the one he fights, straight at the place where it stops
      if (!q) { if (all.size >= MOST) return; const B = make(w, { low: true }); B.warm(); all.set(F, q = { B }); }
      Object.assign(q, { t: 0, x: e.x, y: e.y, z: e.z, yaw: e.yaw, face: e.yaw, to: null, walk: 0, go: 0, kick: 0, aim: 0, up: .3, stomp: 0, land: 0, foe: null, shells: [], fires: [], over: foe && Number.isFinite(foe.x) && hypot(foe.x - e.x, foe.z - e.z) < 12 ? atan2(e.x - foe.x, e.z - foe.z) : e.yaw, far: max(11, (foe ? min(12, hypot(foe.x - e.x, foe.z - e.z)) : 0) + 6), hop: 9, gone: -1, k: 0, wheel: 0 }); return;
    }
    if (!q) return; if (foe && Number.isFinite(foe.x)) q.foe = foe;
    if (s === 'pulse') { q.to = { x: e.x, y: e.y, z: e.z }; if (e.targets) { q.kick = 1; if (q.foe) q.shells.push({ t: 0, x: q.foe.x, y: q.foe.y, z: q.foe.z, from: null }); } else q.stomp = .01; }
    if (s === 'land') { q.shells.shift(); q.fires.push({ t: 0, x: e.x, y: e.y, z: e.z }); if (q.fires.length > 4) q.fires.shift(); }
    if (s === 'peak' && q.t < STAND) { q.hop = 0; q.fires.push({ t: 0, x: e.x, y: e.y, z: e.z, dust: 1 }); return; } // it drives over someone
    if (s === 'peak') { q.land = 1; if (q.t > FREE) q.to = { x: e.x, y: e.y, z: e.z }; }
    if (s === 'end') q.gone = 0;
  }
  function draw(dt, shown, low) {
    for (const [F, q] of all) {
      q.t += dt; if (q.gone < 0 && (q.t > LONGEST || !F.fight || F.fight.over)) q.gone = 0; if (q.gone >= 0 && (q.gone += dt) > FOLD + AWAY) { drop(F); continue; }
      if (!shown(F)) { q.B.hide(); continue; }
      q.hop += dt; const air = clamp(q.hop / .34), high = 1.4 * air * (1 - air); let x = q.x, z = q.z, form = 1, roar = 0, k = 1, lamp = 1; q.kick *= exp(-6.5 * dt); q.land *= exp(-6 * dt); if (q.stomp) { q.stomp += dt / (R.stamp * K); if (q.stomp > 1) q.stomp = 0; }
      if (q.gone >= 0) { form = 1 - clamp(q.gone / FOLD); if (q.t < UP) form = min(form, clamp((q.t - STAND) / (UP - STAND))); const v = max(0, q.gone - FOLD), way = 7 * v * v; x += sin(q.yaw) * way; z += cos(q.yaw) * way; k = 1 - smooth((v / AWAY - .5) / .5); q.wheel += 14 * v * dt / .44; }
      else if (q.t < STAND) { const u = 1 - clamp((q.t - STAND + COME) / COME), far = q.far * u * u; x -= sin(q.over) * far; z -= cos(q.over) * far; q.yaw = q.face + turn(q.over - q.face) * smooth(u * 1.6); form = 0; k = clamp((q.t - STAND + COME) / .16); q.wheel += 22 * u * dt / .44; }
      else if (q.t < FREE) { q.yaw = q.face; form = clamp((q.t - STAND) / (UP - STAND)); const r = (q.t - ROAR) / (FREE - ROAR); roar = smooth(r / .2) * (1 - smooth((r - .82) / .18)); }
      else { // from place to place, its cannon at whom he fights
        const o = q.to, d = o ? hypot(o.x - q.x, o.z - q.z) : 0, s = min(d, 3 * dt * min(1, d + .2)); if (d > .05) { q.x += (o.x - q.x) / d * s; q.z += (o.z - q.z) / d * s; q.y += (o.y - q.y) * min(1, s / d); } q.go += ((d > .2 ? 1 : 0) - q.go) * (1 - exp(-7 * dt)); q.walk += s / 2.1; x = q.x; z = q.z;
        if (q.foe) { const w0 = turn(atan2(q.foe.x - q.x, q.foe.z - q.z) - q.yaw); q.yaw += w0 * (1 - exp(-3 * dt)); q.aim = max(-1.1, min(1.1, w0)); q.up = .22 + min(.45, hypot(q.foe.x - q.x, q.foe.z - q.z) * .035); }
      }
      const eye = w.camera.position; k *= 1 - .85 * clamp((4.5 - hypot(eye.x - x, eye.z - z)) / 1.8); // never before your lens
      q.B.show({ x, y: q.y + high, z, yaw: q.yaw, form, size: 1, k, wheel: q.wheel, walk: q.walk, go: form < 1 ? 0 : q.go, aim: q.aim, up: q.up, raise: q.t > FREE && form === 1 ? 1 : 0, kick: q.kick, stomp: q.stomp, roar, heat: max(roar, .35 + q.kick * .6), land: q.land, lamp, fire: max(roar, q.kick), time: q.t });
      if (q.land > .15) ink.loop({ x, y: q.y, z }, .08, 3.2 * (1 - q.land) + .5, .16, DUST, q.land * .8);
      if (roar > .1) { q.B.at('jaw', a, 0, .1, .5); ink.loop({ x, y: q.y, z }, .1, 1 + (q.t * 3 % 1) * 3, .12, WHITE, roar * .6); }
      for (const s of q.shells) { s.t += dt; if (!s.from) { s.from = q.B.at('barrel', new Vector3(), 0, -.75, 0) || new Vector3(x, q.y + 2.5, z); } const T = .75, u = clamp(s.t / T), at = (v, o) => o.set(s.from.x + (s.x - s.from.x) * v, s.from.y + (s.y + .3 - s.from.y) * v + 7 * v * (1 - v), s.from.z + (s.z - s.from.z) * v); if (u < 1) { at(u, a); at(max(0, u - .12), b); ink.stroke(b, a, .26, FIRE, .8, 1); ink.stroke(b, a, .1, HOT, 1, 1); } }
      q.shells = q.shells.filter(s => s.t < 1.2);
      for (const s of q.fires) { s.t += dt; const u = s.t / .5; if (u < 1) { ink.loop(s, .1, 2.5 * (1 - (1 - u) * (1 - u)), .24 * (1 - u) + .04, s.dust ? DUST : HOT, 1 - u); const n = low ? 6 : 10; for (let i = 0; i < n; i++) { const g = i / n * TAU + 1, r = .3 + 1.5 * u; a.set(s.x + sin(g) * r * .4, s.y + .3, s.z + cos(g) * r * .4); b.set(s.x + sin(g) * r, s.y + .4 + (.7 + i % 3 * .4) * u * 1.7, s.z + cos(g) * r); ink.stroke(a, b, .34 * (1 - u), s.dust ? i % 3 ? DUST : HOT : i % 2 ? FIRE : HOT, 1 - u, 1); } } }
      q.fires = q.fires.filter(s => s.t < .5);
    }
  }
  return { event, draw, drop, all, hide() { for (const q of all.values()) q.B.hide(); }, dispose() { for (const F of [...all.keys()]) drop(F); } };
}

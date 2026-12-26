// WOLKENTUIN, playing together: the three reflections of a friend (55 Mirror Self), as the others see them. Each has its own number (in the place of the rank). His page tells where one stands when it strikes, casts, jumps and is
// gone (mates_say.js, the spell events of 55); here a body for each, exactly like his (the same person, clothes, weapon and shield), walks from one place to the
// next and strikes and casts with the hands of view_pose.js. Under it lies a thin ring of light: that one is not your friend. The mirror and the light of what it
// casts go in the ink that all friends share. Only a picture: nothing here touches a fight.
//   const M = createMirrors(w, ink, F => stats of what he wears)     M.event(F, e, foe)     M.draw(dt, shown, low): between ink.start and ink.finish     M.drop(F)   M.hide()   M.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { armory } from '../combat/view_carry.js';
import { createPose } from '../combat/view_pose.js';
import { regalia } from '../combat/view_regalia.js';
import { wornOn } from '../combat/view_worn.js';
const { sin, cos, atan2, exp, min, max, hypot, PI } = Math, TAU = PI * 2, EDGE = 0x8fc4ee, WHITE = 0xf6fbff, a = new Vector3(), b = new Vector3(), x = new Vector3();
export const LONGEST = 29; // seconds: so long after its beginning it is gone, also when nobody told us
const GROUND = { look: 'grass' }, CUT = [0, .32, .34, .48]; let count = 0;
export function createMirrors(w, ink, worn = () => null) {
  const all = new Map(), people = w.people;
  const undress = q => { q.gear?.dispose(); q.suit?.dispose(); q.armour?.dispose(); q.gear = q.suit = q.armour = null; };
  const off = q => { undress(q); if (q.c) people.remove(q.c.id); }, drop = F => { for (const q of all.get(F) || []) if (q) off(q); all.delete(F); }; // all: his three, by number
  function event(F, e, foe) {
    const n = min(2, max(0, (e.rank || 1) - 1)), s = e.stage; let q = all.get(F)?.[n]; if (!q) { if (s !== 'wind' && s !== 'start' && s !== 'pulse' && s !== 'peak') return;
      const hero = { action: null, dodge: 0, direction: 0, hover: 0, flight: '', hidden: 0, rage: 0, ward: 0, cloud: 0, still: 0, hp: 1, max: 1 }, body = { x: e.x, y: e.y, z: e.z, yaw: e.yaw, vx: 0, vy: 0, vz: 0, ground: GROUND, dead: 0 };
      if (!all.has(F)) all.set(F, [null, null, null]); all.get(F)[n] = q = { c: null, look: '', gear: null, suit: null, pose: createPose(), body, X: {}, f: { hero, player: body, target: null, primary: null, result: null, enemies: [], fields: [], companions: [], events: [] }, x: e.x, y: e.y, z: e.z, yaw: e.yaw, to: { x: e.x, y: e.y, z: e.z, yaw: e.yaw }, t: 0, open: 9, act: 9, chain: 0, cast: false, left: 0, gone: false, foe: null, on: false, age: 0 }; }
    if (s === 'wind') { q.t = 0; return; } q.to = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }; q.on = true;
    if (s === 'start') { Object.assign(q, q.to, { t: 0, open: 0, gone: false }); q.f.hero.action = null; } else if (s === 'land') Object.assign(q, q.to, { open: .5 }); else if (s === 'end') { q.gone = true; q.left = .5; }
    else if (s === 'pulse' || s === 'peak') { q.act = 0; q.cast = s === 'peak'; q.foe = foe && Number.isFinite(foe.x) ? foe : null; const c = q.cast ? 0 : q.chain = q.chain % 3 + 1; q.f.hero.action = { kind: c ? 'swing' : 'cast', combo: c, skill: 0, rank: 1, yaw: e.yaw, t: .06, contact: .1, duration: c ? CUT[c] : .5, pulses: 0, charge: 0 }; }
  }
  function figure(F, q, dt) { // his second body, where it is now
    const L = F.c.look, now = JSON.stringify([F.c.who, L]); if (!q.c) q.c = people.make('mirror-' + ++count, L); else if (q.look !== now) people.dress(q.c, L); q.look = now;
    const c = q.c, h = q.f.hero, s = worn(F), b = q.body, A = h.action; c.lightAt = F.c.lightAt; c.busy = true; if (A && (A.t += dt) >= A.duration) h.action = null; q.f.target = q.f.primary = q.foe;
    const vx = dt > 0 ? (q.x - b.x) / dt : 0, vz = dt > 0 ? (q.z - b.z) / dt : 0; b.vx += ((A ? 0 : vx) - b.vx) * .3; b.vz += ((A ? 0 : vz) - b.vz) * .3; b.x = q.x; b.y = q.y; b.z = q.z; b.yaw = q.yaw;
    const X = Object.assign(q.X, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, still: true }); q.pose.pose(q.f, X, dt, { stats: s || {}, alpha: 1, reduced: false }); people.pose(c, b, q.x, q.y, q.z, q.yaw, dt, q.age += dt, X);
    c.root.visible = q.on && !(q.gone && q.left < .3) && c.model?.visible !== false && hypot(w.camera.position.x - q.x, w.camera.position.y - q.y - 1, w.camera.position.z - q.z) > .9;
    if (!s) return undress(q); if (s.gear) (q.armour ||= wornOn(c)).show(s, false); /* WORN */ if (s.form) (q.suit ||= regalia(w, c, () => null)).show(null, q.age, s); else if (q.suit) { q.suit.dispose(); q.suit = null; } if (s.armed) (q.gear ||= armory(c)).update(q.f, { stats: s }, q.age); else { q.gear?.dispose(); q.gear = null; }
  }
  function draw(dt, shown, low) {
    for (const [F, three] of all) for (const [n, q] of three.entries()) {
      if (!q) continue;
      q.t += dt; q.open += dt; q.act += dt; if (q.gone && (q.left -= dt) <= 0 || q.t > LONGEST || !F.fight || F.fight.over && !q.gone) { off(q); three[n] = null; if (!three.some(Boolean)) all.delete(F); continue; }
      if (!shown(F) || !F.c?.bones?.hand_r) { if (q.c) q.c.root.visible = false; continue; }
      const k = 1 - exp(-7 * dt), o = q.to; q.x += (o.x - q.x) * k; q.y += (o.y - q.y) * k; q.z += (o.z - q.z) * k; q.yaw += atan2(sin(o.yaw - q.yaw), cos(o.yaw - q.yaw)) * k;
      figure(F, q, dt); if (!q.on) continue; const at = { x: q.x, y: q.y, z: q.z }; if (!q.gone) ink.loop(at, .05, .48, .03, 0xffe9b0, .75);
      if (q.open < .7) { x.setFromMatrixColumn(w.camera.matrixWorld, 0).setY(0).normalize(); const u = q.open / .7, k = low ? 12 : 20, on = (i, g, v) => v.set(q.x, q.y + 1.15 + sin(i / k * TAU) * 1.1 * g - 1.4 * u * u, q.z).addScaledVector(x, cos(i / k * TAU) * .65 * g); for (let i = 0; i < k; i++) { on(i, 1 + u * .5, a); on(i + .75 - u * .4, 1 + u * .5, b); ink.stroke(a, b, .09 * (1 - u) + .015, i % 3 ? EDGE : WHITE, 1 - u, 1); } } // the oval, that comes apart
      if (q.gone) for (let i = 0; i < (low ? 6 : 10); i++) { const u = 1 - q.left / .5, h = i * 2.4; a.set(q.x + sin(h) * (.2 + u), q.y + .3 + i % 5 * .35 - u * .5, q.z + cos(h) * (.2 + u)); b.copy(a); b.y += .16; ink.stroke(a, b, .1 * (1 - u), i % 2 ? EDGE : WHITE, 1 - u, .3); }
      if (q.act < .34 && q.foe) { const u = q.act / .34, f = q.foe; b.set(f.x, f.y + .6 + (f.lift || 0), f.z); a.set(q.x, q.y + 1.1, q.z); if (q.cast) { x.lerpVectors(a, b, min(1, u * 1.3)); a.lerpVectors(a, b, max(0, u * 1.3 - .35)); ink.stroke(a, x, .2, EDGE, .85, 1); ink.stroke(a, x, .07, WHITE, 1, 1); if (u < .5) ink.loop(at, .07, .4 + u, .1, WHITE, 1 - u * 2); } else { const g = q.yaw - .9 + 1.8 * u; for (let i = 0; i < 4; i++) { const v = g - i * .22; a.set(q.x + sin(v) * 1.05, q.y + 1.15 - i * .05, q.z + cos(v) * 1.05); b.set(q.x + sin(v + .22) * 1.05, q.y + 1.15, q.z + cos(v + .22) * 1.05); ink.stroke(a, b, .13 * (1 - i / 4), i ? EDGE : WHITE, .9 * (1 - u), 1); } } }
    }
  }
  return { event, draw, drop, all, hide() { for (const three of all.values()) for (const q of three) if (q?.c) q.c.root.visible = false; }, dispose() { for (const F of [...all.keys()]) drop(F); } };
}

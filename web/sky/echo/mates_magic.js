// WOLKENTUIN, playing together: the spells and blows of a friend, in a light form. One batch of ribbons for all friends (combat/view_ink.js), so it is one
// stroke for the graphics card however many they are. It knows no spell by heart: the element gives the colour, the FORM below the shape, and a skill that is
// not in the list (a new one, or one that changes) still gets a circle, a throw and a burst. Only a picture: nothing here touches a fight.
//   const M = createMagic(ink)
//   M.event(S, e, now, from)     a cast, spell, hit ... of mates_say.js; S.spells is the list it fills (at most MOST), from: the breast of the friend {x,y,z}
//   M.draw(S, now, o)            o: { x, y, z, yaw, hero, hand: Vector3 | null, foe, skill, thin 0..1, low }
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from '../combat/view_ink.js';
import { SKILLS } from '../combat/rt_skills.js';

export const MOST = 5, LIFE = { throw: 260, burst: 520, ring: 620, fall: 420, gust: 380, wyrm: 2850, bolt: 900 }; // spells of one friend at once; ms each shape stays
const FORM = { 58: 'wyrm', 1: 'beam', 43: 'beam', 8: 'fall', 9: 'fall', 45: 'fall', 37: 'fall', 38: 'throw', 41: 'throw', 42: 'throw', 21: 'gust', 29: 'ring', 25: 'ring', 39: 'ring', 44: 'ring', 46: 'ring', 23: 'ring', 40: 'ring' }; // everything else: a throw when it goes somewhere, a ring when it stays with him
const TINT = { ...INK, light: 0xffefad }, WHITE = 0xf6fffb, { sin, cos, max, min, PI, hypot } = Math, a = new Vector3(), b = new Vector3(), c = new Vector3(), up = new Vector3();
export const tintOf = e => TINT[e] || TINT.physical, elementOf = id => SKILLS[id]?.element || 'physical', formOf = (id, far) => FORM[id] || (far > 1.6 ? 'throw' : 'ring');

export function createMagic(ink) {
  const put = (S, form, now, col, size, from, to, yaw = 0) => { if (S.spells.length >= MOST) S.spells.shift(); S.spells.push({ form, at: now, col, size, ax: from.x, ay: from.y, az: from.z, x: to.x, y: to.y, z: to.z, yaw }); };
  function event(S, e, now, from) {
    if (e.type === 'spell') {
      const col = tintOf(elementOf(e.skill)), size = 0.75 + 0.2 * e.rank, far = hypot(e.x - from.x, e.z - from.z); if (far > 45) return; const form = formOf(e.skill, far); if (form === 'wyrm') { if (e.stage === 'start') put(S, form, now, col, 1, from, e, e.yaw); if (e.stage === 'peak') { S.spells = S.spells.filter(q => q.form !== 'wyrm'); put(S, 'bolt', now, col, 1, from, e, e.yaw); } return; } // never a stroke right across the island, whatever came in
      if (e.stage === 'start' && form !== 'beam') put(S, form, now, col, size, from, e, e.yaw); else if (e.stage === 'peak' || e.stage === 'land') { if (form !== 'beam') put(S, form === 'ring' ? 'ring' : 'burst', now, col, size * 1.25, from, e, e.yaw); }
      else if (e.stage === 'pulse' && form !== 'beam') put(S, 'ring', now, col, size * 0.8, from, e, e.yaw); else if (e.stage === 'break') put(S, 'burst', now, WHITE, size * 0.7, from, e, e.yaw);
    } else if (e.type === 'hit' && e.foe) put(S, 'burst', now, tintOf(e.element), e.tier === 'light' ? 0.5 : e.crit ? 1 : 0.75, from, { x: e.foe.x, y: e.foe.y + 0.6 + (e.foe.lift || 0), z: e.foe.z });
    else if (e.type === 'hurt') put(S, 'burst', now, tintOf(e.element), 0.55, from, from); else if (e.type === 'perfect') put(S, 'ring', now, WHITE, 0.7, from, { x: from.x, y: from.y - 1, z: from.z }); else if (e.type === 'heal') put(S, 'ring', now, 0x9df5b8, 0.6, from, { x: from.x, y: from.y - 1, z: from.z }); else if (e.type === 'block') put(S, 'gust', now, WHITE, 0.6, from, from, S.yaw || 0);
  }
  // THUNDER (58): a friend's storm dragon, small and light: one long line that winds over him in the air with two red eyes, and the stroke down with a ring over the field
  function storm(q, u, k, low) {
    if (q.form === 'bolt') { a.set(q.x, q.y + 15, q.z); b.set(q.x, q.y + 0.1, q.z); const f = (1 - u) ** 2; ink.stroke(a, b, 1.1 * f, q.col, 0.7 * f * k, 0.6); ink.bolt(a, b, q.at * 0.001 + u * 3, q.col, f * k, 2.2); ink.stroke(a, b, 0.35 * f, WHITE, f * k, 0.6); ink.loop(b, 0.05, 1 + 10 * u ** 0.6, 0.5 * (1 - u) + 0.05, q.col, 0.8 * (1 - u) * k); return; }
    const t = u * LIFE.wyrm / 1000, come = max(0, min(1, (t - 1.3) / 0.4)), n = low ? 12 : 20; if (t > 1) { b.set(q.x, q.y + 1.9, q.z); a.set(q.x, q.y + 6.5, q.z); if (t < 1.5) ink.stroke(b, a, 0.08, q.col, 0.8 * k, 0.5); } if (!come) return;
    const at = (i, o) => { const h = q.yaw + t * 2.6 - i * 0.2, r = 3.4 + 0.5 * sin(i * 0.9 - t * 5); return o.set(q.x + sin(h) * r, q.y + 5.6 + 0.6 * sin(i * 0.7 - t * 4) + i * 0.07, q.z + cos(h) * r); };
    for (let i = 0; i < n; i++) { const w = i ? 1 - i / n : 0.8; at(i, a); at(i + 1, c); ink.stroke(a, c, 0.62 * w + 0.06, q.col, 0.55 * come * k, 1); ink.stroke(a, c, 0.13 * w + 0.03, WHITE, (i + Math.floor(t * 9)) % 3 ? 0.55 * come * k : come * k, 1); }
    at(0, a); at(-1, c); up.subVectors(c, a).normalize(); for (const m of [-1, 1]) { b.set(a.x + up.z * 0.2 * m, a.y + 0.2, a.z - up.x * 0.2 * m); c.copy(b).addScaledVector(up, 0.24); ink.stroke(b, c, 0.14, 0xff2a18, come * k, 1); c.copy(b).addScaledVector(up, -1.1); c.y += 0.75; ink.stroke(b, c, 0.09, WHITE, 0.8 * come * k, 0.3); }
  }
  function one(q, u, k, low) { // u: 0 at its beginning, 1 when it is over; k: how strong
    a.set(q.ax, q.ay, q.az); b.set(q.x, q.y, q.z); const f = 1 - u; if (q.form === 'wyrm' || q.form === 'bolt') { storm(q, u, k, low); return; }
    if (q.form === 'throw') { const v = min(1, u * 1.15); b.y += 0.5; c.lerpVectors(a, b, v); up.lerpVectors(a, b, max(0, v - 0.28)); ink.stroke(up, c, 0.2 * q.size, q.col, 0.75 * k, 1); ink.stroke(up, c, 0.07 * q.size, WHITE, 0.9 * k, 1); }
    else if (q.form === 'fall') { const v = min(1, u * 1.1); c.set(b.x + 1.2 * (1 - v), b.y + 7 * (1 - v), b.z); up.set(b.x + 1.2 * min(1, 1.35 - v), b.y + 7 * min(1, 1.35 - v), b.z); ink.stroke(c, up, 0.5 * q.size, q.col, 0.7 * k, 0.1); ink.stroke(c, up, 0.17 * q.size, WHITE, 0.85 * k, 0.1); ink.loop(b, 0.06, q.size * (0.5 + 0.7 * v), 0.12, q.col, 0.6 * k * v); }
    else if (q.form === 'ring') { const R = q.size * (0.5 + 1.9 * u ** 0.6); ink.loop(b, 0.08, R, 0.28 * f + 0.04, q.col, 0.85 * f * k); if (!low) ink.loop(b, 0.12, R * 0.82, 0.07, WHITE, 0.7 * f * k, u * 2, 4.4); }
    else if (q.form === 'gust') { for (let i = 0; i < (low ? 1 : 3); i++) { const s = q.yaw - 0.7 + i * 0.35; a.set(b.x + sin(s) * 0.5, b.y - 0.2 + i * 0.16, b.z + cos(s) * 0.5); c.set(b.x + sin(s + 0.7) * (0.65 + u), a.y, b.z + cos(s + 0.7) * (0.65 + u)); ink.stroke(a, c, 0.08 * f, q.col, 0.8 * f * k, 0.3); } }
    else { const n = low ? 4 : 7, R = q.size * (0.25 + 0.95 * u ** 0.5); for (let i = 0; i < n; i++) { const t = i * 2.4 + q.at * 0.01, h = sin(i * 1.7) * 0.7; c.set(sin(t) * cos(h), sin(h), cos(t) * cos(h)); a.copy(b).addScaledVector(c, R * 0.45); up.copy(b).addScaledVector(c, R); ink.stroke(a, up, 0.13 * f * q.size, i % 3 ? q.col : WHITE, f * k, 0.05); } if (!low && q.size > 0.7) ink.loop(b, 0, R, 0.09 * f, q.col, 0.6 * f * k); } // no grains that fly on by themselves: a burst is a shape of its age, so it is the same however slow the phone
  }
  function draw(S, now, o) {
    const k = o.thin, h = o.hero, t = now / 1000, col = tintOf(elementOf(o.skill)), at = { x: o.x, y: o.y, z: o.z };
    for (let i = S.spells.length - 1; i >= 0; i--) { const q = S.spells[i], u = (now - q.at) / (LIFE[q.form] || 500); if (u >= 1 || u < -0.05) { S.spells.splice(i, 1); continue; } one(q, max(0, u), k, o.low); }
    if (o.skill && o.load > 0) { ink.loop(at, 0.07, 0.45 + 0.4 * o.load, 0.1, col, 0.75 * k * o.load, t * 3, 5); if (o.hand && !o.low) { c.set(0, 0.16 * o.load, 0).add(o.hand); up.copy(o.hand); up.y -= 0.16 * o.load; ink.stroke(up, c, 0.2 * o.load, col, 0.7 * k, 1); } } // he gathers it
    if (h.channel && o.foe && FORM[o.skill || 1] === 'beam') { a.copy(o.hand || c.set(o.x, o.y + 1.2, o.z)); b.set(o.foe.x, o.foe.y + 0.6 + (o.foe.lift || 0), o.foe.z); if (a.distanceTo(b) < 30) { if (elementOf(o.skill || 1) === 'lightning') ink.bolt(a, b, t, INK.lightning, 0.85 * k, 0.8); else { up.subVectors(b, a); for (let i = 0; i < 6; i++) { c.copy(a).addScaledVector(up, i / 6); c.y += sin(t * 7 + i) * 0.1; b.copy(a).addScaledVector(up, (i + 1) / 6); b.y += sin(t * 7 + i + 1) * 0.1; ink.stroke(c, b, 0.12, col, 0.8 * k, 1); } } } }
    if (h.dodge || h.hover) { ink.loop(at, 0.16, 0.68, 0.18, INK.wind, 0.6 * k, t * 6, 4.77, 0.05); if (!o.low) ink.loop(at, 0.29, 0.72, 0.07, 0xe7fff9, 0.7 * k, -t * 4, 3.72, 0.17); }
    if (h.cloud) for (let i = 0; i < (o.low ? 2 : 4); i++) ink.loop(at, 0.1 + i * 0.07, 0.62 - i * 0.12, 0.3, i ? WHITE : 0xb9d3ea, 0.6 * k, t * (i % 2 ? 1.5 : -1.2), 5.9); // the cloud he rides
    if (h.ward) ink.loop(at, 0.95, 0.72, 0.09, TINT.light, 0.7 * k, t * 1.4, 5.2); if (h.still) ink.loop(at, 0.05, 2.2, 0.12, INK.ice, 0.5 * k, -t * 0.5, 5.6); if (h.rage) ink.loop(at, 0.1, 0.6 + 0.05 * sin(t * PI * 2), 0.14, INK.fire, 0.6 * k, t * 2, 5);
  }
  // A bow has no string of its own in a fight (view_carry.js): it is drawn here, back to the fingers with a stroke. A staff and a book gather light instead, and what they send runs to the animal.
  function ranged(m, family, A, hand, foe, k, low) {
    m.updateWorldMatrix(true, false); const shoot = A?.kind === 'swing', near = shoot ? min(1, A.t / A.contact) : 0, gone = shoot ? A.t - A.contact : 9;
    if (family === 'bow') { c.set(0, 0, -0.19).applyMatrix4(m.matrixWorld); if (shoot && hand) c.lerp(hand, min(1, near * 1.5) * max(0, 1 - max(0, gone) / 0.037)); for (const s of [-1, 1]) { a.set(0, 0.71 * s, -0.19).applyMatrix4(m.matrixWorld); ink.stroke(a, c, 0.014, 0xffecb5, 1); } b.set(0, 0, 0).applyMatrix4(m.matrixWorld); if (shoot && gone < 0) { up.copy(b).lerp(c, -0.4); ink.stroke(c, up, 0.033, 0xfff5ac, 1, 0.3); } }
    else { b.set(0, family === 'staff' ? 1.02 : 0, 0).applyMatrix4(m.matrixWorld); if (shoot && gone < 0.1) { const t = A.t * 10; ink.loop(b, 0.02, 0.12 + 0.13 * near, 0.09, family === 'staff' ? INK.ice : INK.shadow, k, t, 4.85, 0.09); if (!low) ink.loop(b, 0.02, 0.3, 0.05, WHITE, 0.7 * k, -t, 3.61, -0.08); } }
    if (shoot && foe && gone >= 0 && gone < 0.16) { const u = gone / 0.16; c.set(foe.x, foe.y + 0.6 + (foe.lift || 0), foe.z); if (b.distanceTo(c) < 20) { a.lerpVectors(b, c, max(0, u - 0.3)); up.lerpVectors(b, c, min(1, u + 0.15)); ink.stroke(a, up, 0.09, family === 'bow' ? 0xffd9a0 : family === 'staff' ? INK.lightning : INK.shadow, k, 0.4); ink.stroke(a, up, 0.03, WHITE, k, 0.4); } }
  }
  return { event, draw, ranged };
}

// WOLKENTUIN: what the one you play feels. A small face at the right moment, eyes and a head that go to what is near, and now and then a
// soft sound from the throat (echo/voices.js says how, audio.js makes it). It only fills in: a part that sets X.face or X.look itself wins.
//   const F = createFeel({ audio: () => audio, sights: l => l.push({ x, y, z, k: 'a name', like, wow }) })
//   F.on(event, p)           an event of the rules (sim.js)
//   F.react('happy', 1.2)    a moment that deserves a face; a list [['wow', 0.5], ['happy', 1.2]] one after the other. A second word: the sound with it
//   F.update(dt, s, X)       every picture, before people.pose: s = { p, who, still, idle, night, lens }; fills X.feel = { now, mood, at }
// sights: what may be looked at. like: a friend, you smile at it; wow: something rare, the first time your eyes go wide
// people.js reads X.feel: now goes before the face that belongs to a movement, mood after it, at is where you look.
import { createThroat } from './voices.js';

// what is worth a look, from the parts of the game: animals (yours and wild ones), people, a lucky cat, the giants. me: who looks; what is far away is left out
//   nearby(parts, me, l, more)   more: things with { x, y, z, k } of your own (a part may offer `sights(l)` itself)
export function nearby(P, me, l, more = []) {
  const put = (k, x, y, z, like = false, wow = false) => { if (Math.abs(x - me.x) < SEE && Math.abs(z - me.z) < SEE) l.push({ k, x, y, z, like, wow, d: 0 }); }, beast = (k, o, like, wow) => { const b = o?.b; if (b && o.B && !o.taken) put(k, b.x, b.y + (b.h || 0.6) * 0.75, b.z, like, wow); };
  for (const o of P.pack?.list || []) beast('p' + o.id, o, true); for (const o of P.home?.list || []) beast('h' + o.id, o, true);
  for (const [id, o] of P.wild?.list || []) if (!o.bye) beast('w' + id, o, !!o.glad, !!o.wild?.elder || o.wild?.stage > 1);
  for (const q of P.village?.folk || []) if (q.P?.on && !q.out) put('v' + q.i, q.P.x, q.P.y + 1.36 * (q.P.size || 1), q.P.z, true);
  const R = P.resto, at = R?.at; if (at) (R.crowd?.folk?.() || []).forEach((o, i) => { if (!o.off) put('r' + i, at.x + o.x, at.y + o.y + (o.h || 1.6) * 0.86, at.z + o.z, true); });
  for (const c of P.finds?.cats || []) if (c.vis > 0 && !c.took) put('c' + c.id, c.x, c.y + 0.3, c.z, false, true);
  for (const k of ['trials', 'temples', 'friends', 'turtles']) P[k]?.sights?.(l); for (const q of more) put(q.k, q.x, q.y, q.z, q.like, q.wow); return l;
}

const HARD = 14.5, SEE = 7, { hypot, atan2, abs, min, PI } = Math, wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
const GLAD = { lantern: 1.4, gem: 1.6, check: 1.2, find: 1 };
export const DROWSY = { day: 32, night: 15, yawn: 11, again: 48 }; // seconds without doing anything: heavy eyes, then a yawn, and the next one

export function createFeel({ audio = () => null, sights = null, R = Math.random } = {}) {
  const throat = createThroat(R), row = [], feel = { now: '', mood: '', at: null }, eye = { x: 0, y: 0, z: 0 }, seen = new Set(), list = [];
  let t = 0, left = 0, lookT = 0.5, near = null, rest = 0, sleepy = false, yawnAt = 0, pushT = 0, climbing = false;
  const grunt = (kind, as = kind, more = 1) => { const v = throat.ask(kind, t); return v > 0 && !!audio()?.grunt?.(as, { vol: v * more }); };
  function react(what, sec = 1, sound = '') { row.length = 0; for (const [f, s] of Array.isArray(what) ? what : [[what, sec]]) row.push(f, s); feel.now = row.shift(); left = row.shift(); if (sound) grunt(sound); }
  const quiet = () => { row.length = 0; feel.now = ''; left = 0; };
  const F = {
    feel, react, get sleepy() { return sleepy; }, get near() { return near; },
    on(e, p) {
      const k = e.type, v = -(e.v ?? 0);
      if (k === 'jump') { const far = e.k === 'long' || e.k === 'spring'; if (grunt(far ? 'leap' : 'jump')) react('hup', 0.17); }
      else if (k === 'jump2') { if (grunt('leap')) react('hup', 0.17); }
      else if (k === 'wall') { if (grunt('leap')) react([['effort', 0.12], ['hup', 0.16]]); }
      else if (k === 'land') { if (v > HARD) { grunt('land'); react([['squeeze', 0.34], ['puff', 0.42]]); } else if (v > 6 && feel.now === 'hup') quiet(); }
      else if (k === 'mantle') { grunt('climb'); react('effort', 0.4); }
      else if (k === 'smash') { grunt('push', 'jump'); react([['effort', 0.3], ['happy', 0.7]]); }
      else if (k === 'bounce' || k === 'pop' || k === 'lift') { react([['wow', 0.4], ['happy', 0.9]]); grunt('oh'); }
      else if (k === 'swept' || k === 'splash') { react('wow', 0.8); grunt('oh'); }
      else if (k === 'hit') quiet();
      else if (k === 'respawn') react([['shut', 0.25], ['puff', 0.7]]);
      else if (GLAD[k]) { react('happy', GLAD[k]); grunt('glad'); }
    },
    update(dt, s, X) {
      const { p } = s, sp = hypot(p.vx || 0, p.vz || 0), push = X.push || 0; t += dt; audio()?.voice?.(s.who); audio()?.speak?.who(s.who);
      if (left > 0 && (left -= dt) <= 0) { if (row.length) { feel.now = row.shift(); left = row.shift(); } else feel.now = ''; }
      // leaning on something heavy: teeth together, and every now and then a breath
      if (push > 0.05) { pushT += dt; if (left <= 0.1 || feel.now === 'effort') { row.length = 0; feel.now = pushT % 2.6 > 2.1 ? 'puff' : 'effort'; left = 0.15; } if (pushT > 0.12) grunt('push'); } else pushT = 0;
      if (p.climb > 0 && p.vine && !climbing) grunt('climb'); climbing = !!p.vine;
      // nothing to do for a long time: heavy eyes, at night sooner. The first step and you are awake
      const idle = p.ground && !X.anim && sp < 0.4 && !push && !s.busy ? min(s.still ?? 0, s.idle ?? 0) : 0, tired = idle > (s.night > 0.5 ? DROWSY.night : DROWSY.day);
      if (tired && !sleepy) { sleepy = true; yawnAt = t + DROWSY.yawn * (0.7 + R() * 0.6); } else if (!tired && sleepy) { sleepy = false; if (feel.now === 'yawn') quiet(); if (!feel.now && !X.anim) react([['shut', 0.1], ['open', 0.16], ['shut', 0.08]]); }
      if (sleepy && t > yawnAt) { yawnAt = t + DROWSY.again * (0.8 + R() * 0.7); react([['yawn', 1.7], ['shut', 0.35]]); grunt('yawn'); }
      look(dt, s, X, sp);
      feel.mood = sleepy ? 'sleepy' : near?.like && near.d < 3.6 && sp < 2.5 ? 'smile' : ''; X.feel = feel;
    },
  };
  // the eyes: a few seconds at what is near and before you, then ahead again. Who runs only gives it a short look
  function look(dt, s, X, sp) {
    const { p } = s, yaw = X.yaw ?? p.yaw ?? 0;
    if (s.lens) { near = null; feel.at = put(s.lens, 0); return; } // a picture is being made: into the lens
    if ((lookT -= dt) < 0) {
      lookT = 0.3; rest -= 0.3; let best = null, top = 0; list.length = 0; if (sights && !X.look && !s.busy) sights(list);
      for (const q of list) {
        const dx = q.x - p.x, dz = q.z - p.z, d = hypot(dx, dz), side = abs(wrap(atan2(dx, dz) - yaw)); if (!(d > 0.35 && d < SEE && abs(q.y - p.y) < 4) || side > 1.75) continue; q.d = d;
        const same = near && near.k === q.k, w = (1.4 - side * 0.45) / (0.7 + d * 0.32) * (q.like ? 1.15 : 1) * (same ? (rest > 0 ? 1.5 : 0.25) : 1); if (w > top) { top = w; best = q; }
      }
      if (best && best.wow && !seen.has(best.k)) { if (seen.size > 200) seen.clear(); seen.add(best.k); near = best; rest = 2.6; if (!feel.now) react([['wow', 0.7]], 0, 'oh'); }
      else if (best && near && best.k === near.k) { if (rest > 0) near = best; else { near = null; rest = 1 + R() * 2.5; } } // seen enough of it
      else if (near) { if (!best || rest <= 0) { near = null; rest = 0.6 + R() * (sp > 2 ? 3 : 1.2); } else if (!list.some(q => q.k === near.k && q.d)) near = null; }
      else if (best && rest <= 0) { near = best; rest = sp > 2 ? 0.9 + R() * 0.8 : 1.8 + R() * 2.8; }
    }
    feel.at = near ? put(near, dt) : sleepy ? (eye.x = p.x + Math.sin(yaw) * 1.6, eye.y = p.y + 0.6, eye.z = p.z + Math.cos(yaw) * 1.6, eye) : null;
  }
  const put = q => { eye.x = q.x; eye.y = q.y; eye.z = q.z; return eye; };
  return F;
}

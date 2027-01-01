// ONLY TO FIGHT: what you see of the blows of the animals that nobody can befriend (FOE_KINDS in echo/rules/giants.js). Their bodies and their clips: echo/beasts/<id>.js.
// Joined in by view_own.js (OWN, REACT, REST), view_moves.js (STANCE) and view_strike.js (HANDS). Same shape as there: clip, beats, see; nothing here is read back by the rules.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import brinehound from '../echo/beasts/brinehound.js';
import wreckclaw from '../echo/beasts/wreckclaw.js';
import reedwraith from '../echo/beasts/reedwraith.js';
import leafreaper from '../echo/beasts/leafreaper.js';

const { sin, cos, PI, max, min } = Math, V = () => new T.Vector3(), a = V(), b = V(), c = V();
const SAND = 0xe3cfa2, SALT = 0xf2f7f4, BRINE = 0xbfe9e0, MUD = 0x8a7a55, MAPLE = 0xe2742c, GOLD = 0xf2b23a, LANTERN = 0xffc46b, PALE = 0xe2f08a;
const before = (e, r, out, yaw = e.yaw) => out.set(e.x + sin(yaw) * r, (e.y || 0) + .1, e.z + cos(yaw) * r);
const acts = beast => { const made = {}; return id => () => made[id] ||= compile({ ...beast.grown.do['blow_' + id] }); };
const hound = acts(brinehound), wreck = acts(wreckclaw), reed = acts(reedwraith), reaper = acts(leafreaper);
const ring = (r, n, col, force, up) => ({ e, k, n: m }) => { for (let i = 0; i < n; i++) { const w = e.yaw + i * 2 * PI / n; k.kick(k.ground(before(e, r, a, w)), w, 3 * m, force, col, up); } };
const line = (r, col) => ({ e, k, n }) => { k.ground(before(e, r, a)); for (const s of [1.25, -1.25]) k.kick(a, e.yaw + s, 9 * n, 2.6, col, 1.2); };
// one small light that lives as long as the picture: eyes, a lamp
const glint = (ink, B, k, bone, other, col, size) => { k.bone(a, B, bone, other); ink.speck(a, b.set(0, .15, 0), col, .2, size, 0); };

export const OWN = {
  // Brinehound: flat on its forelegs, shaking, both eyes lit. Then it is in the air. It lands where you stood.
  saltleap: {
    clip: hound('saltleap'),
    beats: o => [[.1, 'snarl', null, 0], [o.lock, 'snarl', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 6 * n, 1.5, SALT, .6), 1], [1, 'land', ring(.7, 6, SALT, 2, .8)]],
    see({ B, q, t, n, ink, k }) { if (t < .2 || t >= 1 || Math.random() > .35 * n) return; glint(ink, B, k, 'head', 'neck', t > q.lock ? SALT : BRINE, t > q.lock ? .09 : .05); },
  },
  // Its chest fills and its head goes far back: what comes out lies low before it. Walk round it, or wait until it coughs.
  brinebreath: {
    clip: hound('brinebreath'),
    beats: o => [[.12, 'gulp', null, 0], [max(o.lock, .55), 'gulp', null, 1], [1, 'steam', ({ e, k, n }) => { for (const s of [-.35, 0, .35]) k.kick(k.ground(before(e, 1.6, a, e.yaw + s)), e.yaw + s, 5 * n, 3, BRINE, .7); }]],
    see({ B, t, n, ink, k }) { if (t >= 1 || t < .3 || Math.random() > .5 * n) return; k.bone(a, B, 'jaw', 'head'); ink.speck(a, b.set(Math.random() - .5, -.4, Math.random() - .5), BRINE, .35, .06, 3); },
  },
  // Wreckclaw: the great claw hangs over the mast, the lamp burns up; it falls in one line and is stuck. That is your moment.
  anchorfall: {
    clip: wreck('anchorfall'),
    beats: () => [[.1, 'creak', null, 0], [.5, 'creak', null, 1], [1, 'chop', line(3, SAND)], [1.62, 'tug', line(2.6, SAND), 0], [1.96, 'tug', line(2.6, SAND), 1]],
    see({ B, q, t, n, ink, k }) { if (t < q.lock || t >= 1 || Math.random() > .6 * n) return; glint(ink, B, k, 'x_lamp', 'hips', LANTERN, .1); },
  },
  // Everything rises on its legs and hangs there. Then it drops its keel: out from under it.
  hulldrop: {
    clip: wreck('hulldrop'),
    beats: () => [[.06, 'creak', null, 1], [.6, 'creak', null, 0], [.8, 'creak', null, 1], [1, 'thud', ring(1.5, 8, SAND, 2.8, 1)]],
    see({ e, t, n, ink }) { if (t < .4 || t >= 1 || Math.random() > .5 * n) return; const w = Math.random() * 2 * PI; before(e, .9, a, w); a.y += .5; ink.speck(a, b.set(0, -.5, 0), SAND, .35, .05, 5); }, // sand runs out of it
  },
  // Reedwraith: the neck folds like a spring, the crest stands up, nothing moves. Then the bill, and it sticks in the mud.
  reedspear: {
    clip: reed('reedspear'),
    beats: o => [[.1, 'rattle', null, 0], [o.lock, 'drawn', ({ B, k, ink, n }) => { k.bone(a, B, 'head', 'neck'); ink.burst(a, PALE, 5 * n, .35, 2); }], [1, 'spear'], [1.6, 'stuck', line(2.4, MUD), 0], [1.86, 'stuck', null, 1]],
    see({ B, e, q, t, ink, k }) { const s = (t - q.lock) * q.duration; if (s < 0 || t >= 1) return; k.bone(a, B, 'head', 'neck'); b.set(a.x + sin(q.yaw) * 5, e.y + .32, a.z + cos(q.yaw) * 5); c.copy(a).lerp(b, min(1, s / .18)); ink.stroke(a, c, .045, PALE, .8 * min(1, (1 - t) * 6), .5); },
  },
  // It stamps, left and right, its coat wide. The reeds come up where you stand, three times: keep walking.
  reedrise: {
    clip: reed('reedrise'),
    beats: () => [[.2, 'rattle', null, 1], [.62, 'hoof', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + 1.3, 5 * n, 1.4, MUD), 0], [1, 'hoof', ({ e, k, n }) => k.kick(k.foot(e), e.yaw - 1.3, 6 * n, 1.6, MUD), 2]],
    see({ B, t, n, ink, k }) { if (t < .3 || t >= 1 || Math.random() > .3 * n) return; glint(ink, B, k, 'x_crest', 'head', PALE, .06); },
  },
  // Leafreaper: both sickles wide open behind two standing leaves. They shut in front of it, from side to side.
  reaping: {
    clip: reaper('reaping'),
    beats: o => [[.08, 'whirr', null, 0], [o.lock, 'whirr', null, 1], [1, 'scythe', ({ e, k, n }) => { for (let i = -2; i <= 2; i++) k.kick(k.ground(before(e, 2.6, a, e.yaw + i * .6)), e.yaw + i * .6 + 1.2, 3 * n, 2, i % 2 ? MAPLE : GOLD, .8); }]],
    see({ B, q, t, n, ink, k }) { if (t >= 1 || t < .15) return; const s = (t - q.lock) * q.duration; if (Math.random() < .5 * n) { k.bone(a, B, Math.random() < .5 ? 'wl1' : 'pl3', 'chest'); ink.speck(a, b.set(Math.random() - .5, -.3, Math.random() - .5), MAPLE, .5, .06, 1.2); } if (s < 0 || s > .2) return; for (const p of ['pl3', 'pr3']) { k.bone(a, B, p, 'chest'); ink.speck(a, b.set(0, .2, 0), 0xffffff, .16, .1, 0); } }, // the edges catch the light once
  },
  // It sinks between its knees, the leaves tremble; it comes down with both points.
  leafdive: {
    clip: reaper('leafdive'),
    beats: o => [[.14, 'whirr', null, 1], [o.lock, 'heft', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 5 * n, 1.5, MAPLE, 1), 1], [.74, 'wings'], [1, 'chop', ring(.8, 6, MAPLE, 2, 1.2)]],
    see({ B, t, n, ink, k }) { if (t < .3 || t >= 1 || Math.random() > .4 * n) return; k.bone(a, B, 'wl1', 'spine'); ink.speck(a, b.set(Math.random() - .5, -.2, Math.random() - .5), MAPLE, .5, .07, 1.2); },
  },
};
// How each answers a cut, and how it lies when it is over (see view_own.js).
export const REACT = {
  brinehound: { light: { hr: 15, np: -7 }, big: { np: -26, hr: 20, pitch: -8, lean: 10 } }, wreckclaw: { light: { lean: 5, y: -.02 }, big: { lean: 13, pitch: -9, alp: 46, als: 20, y: .03 } },
  reedwraith: { light: { hr: 14, w: 16 }, big: { np: -30, w: 56, pitch: -9, hr: 18 } }, leafreaper: { light: { hr: 14, bend: -6, w: 12 }, big: { bend: -19, w: 50, as: 34, twist: 12 } },
};
export const REST = { brinehound: { np: 16, hp: 12, tail: -24 }, wreckclaw: { as: 20, ap: -12, sq: -.04 }, reedwraith: { np: 20, hp: 16, w: -18 }, leafreaper: { bend: 14, ap: 10, ae: 20, w: -16 } };
// How each stands while it looks for its moment (view_moves.js KIND).
export const STANCE = {
  brinehound: { k: 1.05, w: .45, guard: { y: -.08, np: 18, hp: -14, tail: -8 }, sway: [1.6, { hr: 4, lean: 3, y: .015 }], bow: 1.05 },
  wreckclaw: { k: .9, w: 1, guard: { ap: 30, as: 20, ae: 30, y: .02 }, sway: [.7, { alp: 8, arp: -10, lean: 2 }], bow: .7 },
  reedwraith: { k: 1, w: .25, guard: { np: -12, hp: 12, w: 14 }, sway: [.7, { hy: 8, np: 6, hr: 5 }] },
  leafreaper: { k: 1.05, w: .35, guard: { ap: 46, as: 20, ae: -10, bend: -3, w: 10 }, sway: [.9, { lean: 5, x: .02, hr: 5 }] },
};
// The normal blows that need their own arms (view_strike.js KIND).
const still = { fry: 0, frz: 0, frx: 0, frp: 0 };
export const HANDS = {
  wreckclaw: { claw: { c: { arp: 16, ars: 24, are: 20, alp: 42, als: 52, ale: 20, pitch: -8, twist: 0 }, m: { alp: 30, als: 34 }, h: { arp: 4, ars: 6, alp: 14, als: -14, ale: -6, pitch: 7, fwd: .08, twist: 0 }, f: { alp: 10, als: -8, ale: 6 } } }, // the large one, from the side
  leafreaper: { claw: { c: { ...still, arp: 112, ars: 46, are: -20, bend: -10, pitch: -6, w: 24 }, m: { ...still, arp: 100, ars: 20 }, h: { ...still, arp: 44, ars: -16, are: -44, bend: 20, pitch: 8, w: 6 }, f: { ...still, arp: 40, ars: -20, are: -20, bend: 12 } } },
  reedwraith: { peck: { c: { np: -36, hp: 30, w: 16 }, h: { np: 38, hp: -8, pitch: 15, y: -.04, open: 0 }, f: { np: -4, w: 0 } } },
  brinehound: { bite: { c: { np: -16, hp: -8, y: -.07, open: .8 }, h: { np: 10, hp: -6, open: .3, z: .06 }, f: { hr: 12 } } },
};
// The reeds of `reedrise` instead of falling stones (view_magic.js). u: 0 the sign, 1 they are there; k: after that 1 .. 0
export function reeds(ink, s, u, k = 0) {
  const n = 7, up = k ? k : max(0, u - .72) * .9; for (let i = 0; i < n; i++) { const w = i * 2.4 + s.x, r = s.range * (.18 + .1 * (i % 7)), h = (1.5 + .5 * sin(i * 5)) * up; a.set(s.x + r * sin(w), (s.y || 0) + .05, s.z + r * cos(w)); b.set(a.x + .22 * sin(w) * up, a.y + h, a.z + .22 * cos(w) * up); ink.stroke(a, b, .13, i % 2 ? 0x6f7a3a : 0x9aa055, k ? min(1, k * 1.6) : .8, .15); if (k && h > .3) { c.copy(b); c.y += .26 * up; ink.stroke(b, c, .11, 0x9c4a22, min(1, k * 1.6), 1); } }
}

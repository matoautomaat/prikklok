// ONLY TO FIGHT: what you see of the blows of the animals that nobody can befriend (FOE_KINDS in echo/rules/giants.js). Their bodies and their clips: echo/beasts/<id>.js.
// Joined in by view_own.js (OWN, REACT, REST), view_moves.js (STANCE) and view_strike.js (HANDS). Same shape as there: clip, beats, see; nothing here is read back by the rules.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import brinehound from '../echo/beasts/brinehound.js';
import wreckclaw from '../echo/beasts/wreckclaw.js';
import reedwraith from '../echo/beasts/reedwraith.js';
import leafreaper from '../echo/beasts/leafreaper.js';
import thornboar from '../echo/beasts/thornboar.js';
import eavesfang from '../echo/beasts/eavesfang.js';
import shroudwing from '../echo/beasts/shroudwing.js';
import weirfang from '../echo/beasts/weirfang.js';
import shearlynx from '../echo/beasts/shearlynx.js';
import hollowmount from '../echo/beasts/hollowmount.js';

const { sin, cos, PI, max, min } = Math, V = () => new T.Vector3(), a = V(), b = V(), c = V();
const SAND = 0xe3cfa2, SALT = 0xf2f7f4, BRINE = 0xbfe9e0, MUD = 0x8a7a55, MAPLE = 0xe2742c, GOLD = 0xf2b23a, LANTERN = 0xffc46b, PALE = 0xe2f08a, EARTH = 0x7a5a3c, MOSS = 0x8fa64a, STONE = 0xa7abb5, CRACK = 0xffb347, CLOTH = 0xcfc6bd, MOON = 0xe6dfc8, WATER = 0x9fd6e8, LAMP = 0x8ff0d8, BOX = 0x9ab45a, BLADE = 0xdfe8ee, GLOW = 0xff7a4a;
const before = (e, r, out, yaw = e.yaw) => out.set(e.x + sin(yaw) * r, (e.y || 0) + .1, e.z + cos(yaw) * r);
const acts = beast => { const made = {}; return id => () => made[id] ||= compile({ ...beast.grown.do['blow_' + id] }); };
const hound = acts(brinehound), wreck = acts(wreckclaw), reed = acts(reedwraith), reaper = acts(leafreaper), boar = acts(thornboar), eaves = acts(eavesfang), shroud = acts(shroudwing), eel = acts(weirfang), shear = acts(shearlynx), mount = acts(hollowmount);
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
  // Thornboar: head down, one hoof scrapes twice and throws earth behind it. Then it runs where it looked.
  bramblerun: {
    clip: boar('bramblerun'),
    beats: () => [[.38, 'scrape', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 5 * n, 1.8, EARTH, .8), 0], [.64, 'scrape', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 7 * n, 2.2, EARTH, 1), 1], [1, 'hoof', line(1.4, EARTH), 1]],
    see({ B, q, t, n, ink, k }) { if (t < .5 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, 'head', 'neck'); ink.speck(a, b.set(0, .1, 0), 0xf3e9d8, .4, .07, .6); }, // its breath
  },
  // It curls up and every cane shakes. Then the thorns stand out on all sides: be further away than they are long.
  thornburst: {
    clip: boar('thornburst'),
    beats: () => [[.3, 'creak', null, 0], [.62, 'rattle', null, 1], [1, 'chop', ring(1.7, 9, MOSS, 3, 1)]],
    see({ B, e, t, n, ink, k }) { if (t < .35) return; k.bone(c, B, 'chest', 'hips'); if (t < 1) { if (Math.random() < .4 * n) ink.speck(c, b.set(Math.random() - .5, .3, Math.random() - .5), MOSS, .45, .06, 1.6); return; } const u = 1 - min(1, (t - 1) * 5); if (u <= 0) return; for (let i = 0; i < 9; i++) { const w = e.yaw + i * 2 * PI / 9; before(e, .7, a, w); a.y = c.y; before(e, 2.7, b, w); b.y = c.y - .25; ink.stroke(a, b, .07 * u, 0xe2d3a6, u, .9); } },
  },
  // Eavesfang: two stone wings go up, slowly, and dust runs off them. It lands where you stood.
  stonefall: {
    clip: eaves('stonefall'),
    beats: o => [[.1, 'grind', null, 0], [o.lock, 'grind', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 6 * n, 1.4, STONE, .8), 1], [.76, 'wings'], [1, 'thud', ring(1, 8, STONE, 2.6, 1)]],
    see({ B, t, n, ink, k }) { if (t < .25 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, Math.random() < .5 ? 'wl2' : 'wr2', 'chest'); ink.speck(a, b.set(0, -.5, 0), STONE, .4, .05, 4); },
  },
  // The neck goes back and it gurgles like a gutter in the rain. The water comes in one straight line.
  gutterjet: {
    clip: eaves('gutterjet'),
    beats: o => [[.16, 'gurgle', null, 0], [max(o.lock, .55), 'gurgle', null, 1], [1, 'steam', line(3.4, WATER)]],
    see({ B, t, n, ink, k }) { if (t < .3 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, 'jaw', 'head'); ink.speck(a, b.set((Math.random() - .5) * .4, -.3, (Math.random() - .5) * .4), WATER, .35, .05, 4); }, // it drips
  },
  // Shroudwing: both wings far back, the pale eyes on them open. They shut in front of it, from side to side.
  shroudsweep: {
    clip: shroud('shroudsweep'),
    beats: o => [[.1, 'shroud', null, 0], [o.lock, 'shroud', ({ B, k, ink, n }) => { for (const p of ['wl3', 'wr3']) { k.bone(a, B, p, 'chest'); ink.burst(a, MOON, 3 * n, .3, 1.2); } }, 1], [1, 'wings', ({ e, k, n }) => { for (let i = -2; i <= 2; i++) k.kick(k.ground(before(e, 2.5, a, e.yaw + i * .55)), e.yaw + i * .55, 2 * n, 2, CLOTH, .6); }]],
    see({ B, q, t, n, ink, k }) { if (t >= 1 || t < .2) return; if (Math.random() < .35 * n) { k.bone(a, B, Math.random() < .5 ? 'wl2' : 'wr2', 'chest'); ink.speck(a, b.set(0, -.25, 0), CLOTH, .6, .05, .8); } },
  },
  // It rises and trembles, faster and faster; then the dust rolls out low in front of it. Behind it there is none.
  duskdust: {
    clip: shroud('duskdust'),
    beats: o => [[.2, 'shroud', null, 0], [max(o.lock, .55), 'whirr', null, 0], [1, 'steam', ({ e, k, n }) => { for (const s of [-.45, 0, .45]) k.kick(k.ground(before(e, 1.7, a, e.yaw + s)), e.yaw + s, 5 * n, 3, CLOTH, .7); }]],
    see({ B, t, n, ink, k }) { if (t >= 1 || t < .25 || Math.random() > .7 * n) return; k.bone(a, B, ['wl2', 'wr2', 'wl3', 'wr3'][Math.random() * 4 | 0], 'chest'); ink.speck(a, b.set((Math.random() - .5) * .5, -.35, (Math.random() - .5) * .5), MOON, .6, .055, 1); },
  },
  // Weirfang: the neck bends back like a spring and its glass teeth stand open. It bites where it looked.
  weirlunge: {
    clip: eel('weirlunge'),
    beats: o => [[.12, 'gurgle', null, 0], [o.lock, 'drawn', ({ B, k, ink, n }) => { k.bone(a, B, 'jaw', 'head'); ink.burst(a, LAMP, 4 * n, .3, 1.4); }], [1, 'chop', line(3, WATER)]],
    see({ B, t, n, ink, k }) { if (t < .3 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, 'jaw', 'head'); ink.speck(a, b.set((Math.random() - .5) * .3, -.4, (Math.random() - .5) * .3), WATER, .35, .05, 4); },
  },
  // Its lamps burn one after another, from its tail to its neck. When all of them burn it bursts.
  lampshock: {
    clip: eel('lampshock'),
    beats: () => [[.25, 'crackle', null, 0], [.6, 'crackle', null, 1], [1, 'zap', ring(1.8, 9, LAMP, 3, .8)]],
    see({ B, e, t, n, ink, k }) { if (t < .15) return; if (t < 1) { k.bone(a, B, ['b5', 'b4', 'b3', 'b2', 'b1', 'chest'][min(5, t * 6.4 | 0)], 'hips'); if (Math.random() < .7 * n) ink.speck(a, b.set((Math.random() - .5) * 1.2, .7, (Math.random() - .5) * 1.2), LAMP, .35, .06, 0); return; }
      const u = 1 - min(1, (t - 1) * 5); if (u <= 0) return; for (let i = 0; i < 6; i++) { const w = e.yaw + i * PI / 3 + Math.random() * .5; before(e, .8, a, w); a.y += .25; before(e, 2 + Math.random() * 1.3, b, w + (Math.random() - .5) * .5); b.y += .1; ink.stroke(a, b, .05 * u, LAMP, u, .8); } },
  },
  // Shearlynx: up on its hind legs, both pairs of blades open. Snip, snip. Then they cross in front of it.
  shearcross: {
    clip: shear('shearcross'),
    beats: () => [[.60, 'snip', null, 0], [.78, 'snip', null, 1], [1, 'chop', ({ e, k, n }) => { for (const s of [-.5, 0, .5]) k.kick(k.ground(before(e, 2.2, a, e.yaw + s)), e.yaw + s, 3 * n, 2, BOX, .6); }]],
    see({ B, q, t, n, ink, k }) { if (t < .3 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, Math.random() < .5 ? 'fl3' : 'fr3', 'chest'); ink.speck(a, b.set((Math.random() - .5) * .4, .2, (Math.random() - .5) * .4), BLADE, .3, .07, 0); },
  },
  // It lies down and is a low hedge; only its back moves from side to side. It lands where you stood.
  hedgepounce: {
    clip: shear('hedgepounce'),
    beats: o => [[.14, 'petal', null, 0], [o.lock, 'rattle', null, 0], [.84, 'tackle'], [1, 'thud', ring(1, 8, BOX, 2.4, .8)]],
    see({ B, t, n, ink, k }) { if (t < .25 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, 'hips', 'spine'); a.y += .2; ink.speck(a, b.set(Math.random() - .5, .2, Math.random() - .5), BOX, .6, .07, 1.4); },
  },
  // Hollowmount: up and down on its place, as on its pole, each time faster. Then it runs, in one line.
  carousel: {
    clip: mount('carousel'),
    beats: () => [[.1, 'musicbox', null, 0], [.40, 'musicbox', null, 1], [.66, 'musicbox', null, 2], [1, 'hoof', line(1.5, EARTH), 1]],
    see({ B, t, n, ink, k }) { if (t < .2 || t >= 1 || Math.random() > .5 * n) return; k.bone(a, B, 'spine', 'chest'); ink.speck(a, b.set((Math.random() - .5) * .8, .5, (Math.random() - .5) * .8), GLOW, .5, .055, .4); },
  },
  // The jaw falls open, much too far, and it is red in there. Then the heat comes out, in front of it only.
  lampbreath: {
    clip: mount('lampbreath'),
    beats: o => [[.15, 'creak', null, 0], [max(o.lock, .55), 'creak', null, 1], [1, 'steam', ({ e, k, n }) => { for (const s of [-.4, 0, .4]) k.kick(k.ground(before(e, 2, a, e.yaw + s)), e.yaw + s, 5 * n, 3, GLOW, .6); }]],
    see({ B, t, n, ink, k }) { if (t < .25 || t > 1.4 || Math.random() > .7 * n) return; k.bone(a, B, 'jaw', 'head'); ink.speck(a, b.set((Math.random() - .5) * .6, .7, (Math.random() - .5) * .6), GLOW, .45, .07, -.5); },
  },
};
// How each answers a cut, and how it lies when it is over (see view_own.js).
export const REACT = {
  brinehound: { light: { hr: 15, np: -7 }, big: { np: -26, hr: 20, pitch: -8, lean: 10 } }, wreckclaw: { light: { lean: 5, y: -.02 }, big: { lean: 13, pitch: -9, alp: 46, als: 20, y: .03 } },
  reedwraith: { light: { hr: 14, w: 16 }, big: { np: -30, w: 56, pitch: -9, hr: 18 } }, leafreaper: { light: { hr: 14, bend: -6, w: 12 }, big: { bend: -19, w: 50, as: 34, twist: 12 } },
  thornboar: { light: { hr: 12, np: -6 }, big: { np: -22, hr: 16, pitch: -8, lean: 9 } }, eavesfang: { light: { hr: 10, w: 10 }, big: { np: -18, w: 44, pitch: -7, lean: 8 } }, shroudwing: { light: { roll: 9, w: 18 }, big: { pitch: -24, roll: 16, w: 52, up: .08 } },
  weirfang: { light: { np: -10, hr: 10 }, big: { np: -28, hp: 18, hr: 20, w: 40, fwd: -.08 } }, shearlynx: { light: { hr: 12, ear: -26 }, big: { np: -18, hr: 18, pitch: -10, lean: 10, ear: -40 } }, hollowmount: { light: { hr: 10, lean: 4 }, big: { pitch: -14, np: -14, lean: 9, open: .8 } },
};
export const REST = { brinehound: { np: 16, hp: 12, tail: -24 }, wreckclaw: { as: 20, ap: -12, sq: -.04 }, reedwraith: { np: 20, hp: 16, w: -18 }, leafreaper: { bend: 14, ap: 10, ae: 20, w: -16 }, thornboar: { np: 18, hp: 12 }, eavesfang: { np: 18, hp: 10, w: -12 }, shroudwing: { np: 14, w: -14, pitch: 8 }, weirfang: { np: 26, hp: -8, w: -16 }, shearlynx: { y: -.06, np: 16, ear: -18 }, hollowmount: { np: 22, hp: 10, lean: 3 } };
// How each stands while it looks for its moment (view_moves.js KIND).
export const STANCE = {
  brinehound: { k: 1.05, w: .45, guard: { y: -.08, np: 18, hp: -14, tail: -8 }, sway: [1.6, { hr: 4, lean: 3, y: .015 }], bow: 1.05 },
  wreckclaw: { k: .9, w: 1, guard: { ap: 30, as: 20, ae: 30, y: .02 }, sway: [.7, { alp: 8, arp: -10, lean: 2 }], bow: .7 },
  reedwraith: { k: 1, w: .25, guard: { np: -12, hp: 12, w: 14 }, sway: [.7, { hy: 8, np: 6, hr: 5 }] },
  leafreaper: { k: 1.05, w: .35, guard: { ap: 46, as: 20, ae: -10, bend: -3, w: 10 }, sway: [.9, { lean: 5, x: .02, hr: 5 }] },
  thornboar: { k: 1, w: .55, guard: { y: -.05, np: 16, hp: 8, tail: 12 }, sway: [1.3, { hr: 5, lean: 2, y: .012 }], bow: 1 },
  eavesfang: { k: .95, w: .8, guard: { y: -.05, np: 10, hp: -8, w: 12 }, sway: [.8, { hr: 4, w: 7 }], bow: .8 },
  shroudwing: { k: 1.05, w: .2, guard: { up: .04, pitch: -8, w: 8 }, sway: [1.1, { x: .03, roll: 5, up: .04 }] },
  weirfang: { k: 1, w: .4, guard: { np: -10, hp: 10, w: 16 }, sway: [.9, { yaw: 7, np: 4, hr: 4 }] },
  shearlynx: { k: 1.05, w: .3, guard: { y: -.08, pitch: 4, np: 12, hp: -12, ear: -16 }, sway: [1.2, { taily: 16, lean: 2, hr: 3 }], bow: 1 },
  hollowmount: { k: 1, w: .6, guard: { np: 12, hp: -4 }, sway: [1, { y: .03, pitch: -3 }], bow: 1 },
};
// The normal blows that need their own arms (view_strike.js KIND).
const still = { fry: 0, frz: 0, frx: 0, frp: 0 };
export const HANDS = {
  wreckclaw: { claw: { c: { arp: 16, ars: 24, are: 20, alp: 42, als: 52, ale: 20, pitch: -8, twist: 0 }, m: { alp: 30, als: 34 }, h: { arp: 4, ars: 6, alp: 14, als: -14, ale: -6, pitch: 7, fwd: .08, twist: 0 }, f: { alp: 10, als: -8, ale: 6 } } }, // the large one, from the side
  leafreaper: { claw: { c: { ...still, arp: 112, ars: 46, are: -20, bend: -10, pitch: -6, w: 24 }, m: { ...still, arp: 100, ars: 20 }, h: { ...still, arp: 44, ars: -16, are: -44, bend: 20, pitch: 8, w: 6 }, f: { ...still, arp: 40, ars: -20, are: -20, bend: 12 } } },
  reedwraith: { peck: { c: { np: -36, hp: 30, w: 16 }, h: { np: 38, hp: -8, pitch: 15, y: -.04, open: 0 }, f: { np: -4, w: 0 } } },
  thornboar: { butt: { c: { np: 26, hp: 18, y: -.08, z: -.07, pitch: 8, open: 0 }, h: { np: -16, hp: -20, pitch: -7, z: .05, y: .01, open: .5 }, f: { np: -8, hr: 10 } } }, // from below, tusks up
  shroudwing: { claw: { c: { up: .10, pitch: -18, w: 44, wt: -18, z: -.08 }, m: { w: 40 }, h: { up: -.05, pitch: 20, w: -34, wt: 22, z: .12 }, f: { pitch: 10, w: -16 } } },
  brinehound: { bite: { c: { np: -16, hp: -8, y: -.07, open: .8 }, h: { np: 10, hp: -6, open: .3, z: .06 }, f: { hr: 12 } } },
};
// The reeds of `reedrise` instead of falling stones (view_magic.js). u: 0 the sign, 1 they are there; k: after that 1 .. 0
export function reeds(ink, s, u, k = 0) {
  const n = 7, up = k ? k : max(0, u - .72) * .9; for (let i = 0; i < n; i++) { const w = i * 2.4 + s.x, r = s.range * (.18 + .1 * (i % 7)), h = (1.5 + .5 * sin(i * 5)) * up; a.set(s.x + r * sin(w), (s.y || 0) + .05, s.z + r * cos(w)); b.set(a.x + .22 * sin(w) * up, a.y + h, a.z + .22 * cos(w) * up); ink.stroke(a, b, .13, i % 2 ? 0x6f7a3a : 0x9aa055, k ? min(1, k * 1.6) : .8, .15); if (k && h > .3) { c.copy(b); c.y += .26 * up; ink.stroke(b, c, .11, 0x9c4a22, min(1, k * 1.6), 1); } }
}

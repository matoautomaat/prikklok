// THE HUNDRED WICKS: what you see of the crowd besides the bodies: round shadows, eyes in the dark, the flame on a skull, the floor that
// melts where they will stand up, wax that pops, pools. Everything goes into the two batches of the hall (echo/wicks/light.js), so forty
// demons cost two strokes. It only reads the fight.
//   const V = createWicks({ hall, beast, floor, camera, sound })   V.cue(event, F)   V.draw(F, dt, { low, reduced })   V.busy(e): its body is still going
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { FLAT, SPRITE } from '../echo/wicks/light.js';
import { INK } from './view_ink.js';
import { createDrops, qualityOf } from '../echo/wicks/drops.js';
import { createGifts } from '../echo/wicks/gifts.js';
import { createWicksSound } from './sound_wicks.js';
import { createEntry } from './view_entry.js'; // CASTLE: who climbs, falls or runs in, and the statues
import { BY_ID } from '../echo/rules/species.js';

const demon = e => !!BY_ID[e?.species]?.demon;
const { sin, cos, PI, min, max, random, hypot } = Math, TAU = PI * 2, mix = (a, b, u) => a + (b - a) * u;
// where it glows, at rest, in the measures of its pack: [bone, x, y, z]; both eyes are mirrored. wax: what is left of it.
export const FACES = {
  wickimp: { bone: 'head', eye: [.04, .79, .22], size: .034, tilt: .42, color: '#ff5a14', flame: [0, .86, .165, .085], wax: '#4a3a40', shadow: .42 },
  knell: { bone: 'head', eye: [.155, 3.8, .35], size: .1, tilt: .35, color: '#ff4a10', wax: '#3a2a28', shadow: 1.7 },
  wicktoller: { bone: 'head', eye: [.107, 2.39, .21], size: .085, tilt: .35, color: '#ff4a10', wax: '#3a2a28', shadow: 1 },
  wickblister: { bone: 'head', eye: [.053, 1.05, .29], size: .04, tilt: .42, color: '#ffb020', flame: [0, 1.14, .22, .13], wax: '#6a2a20', shadow: .62 },
  wickpurse: { bone: 'head', eye: [.046, .9, .25], size: .045, tilt: -.3, color: '#ffe27a', flame: [0, .98, .19, .07], wax: '#a8842c', shadow: .45 },
  wickcantor: { bone: 'head', eye: [.045, 1.3, .22], size: .05, tilt: .3, color: '#c88aff', wax: '#4a3a58', shadow: .5 }, // violet as the balls it throws; the light of the Gravelamp is green
  wicklamp: { bone: 'head', eye: [.06, 1.75, .3], size: .066, tilt: .3, color: '#8dff6a', wax: '#4a3a58', shadow: .62 },
  // crown: his five candles, the middle one first; as many burn as there are blows still to come (e.reign.left)
  ozmarel: { bone: 'head', eye: [.13, 4.36, .4], size: .1, tilt: .4, color: '#ff4a10', wax: '#7a1c1c', shadow: 1.5, crown: [['head', 0, 5.12, .2, .17], ['head', .32, 4.92, .18, .15], ['head', -.32, 4.92, .18, .15], ['chest', .8, 4.72, -.18, .15], ['chest', -.8, 4.72, -.18, .15]] },
  vhorrak: { bone: 'head', eye: [.22, 4.84, .69], size: .16, tilt: .4, color: '#ffa030', wax: '#2a2426', shadow: 2 },
  wickslag: { bone: 'head', eye: [.07, 1.55, .22], size: .05, tilt: .4, color: '#ffa030', wax: '#2a2426', shadow: .8 },
  wickkite: { bone: 'head', eye: [.054, 1.197, .335], size: .05, tilt: .42, color: '#ff5a14', flame: [0, 1.29, .26, .11], wax: '#3a3234', shadow: .7 },
  wickwarden: { bone: 'head', eye: [.078, 1.613, .245], size: .062, tilt: .3, color: '#ff7a20', wax: '#3a2a28', shadow: .85 },
  // two heads: each its own eyes and its own flame (more: [bone, x, y, z, side or size])
  wicktwin: { bone: 'head', size: .055, tilt: .42, color: '#ff6a18', eyes: [['head', .57, 1.232, .231, 1], ['head', .457, 1.27, .281, -1], ['x_head', -.57, 1.232, .231, -1], ['x_head', -.457, 1.27, .281, 1]], flames: [['head', .508, 1.36, .161, .14], ['x_head', -.508, 1.36, .161, .14]], wax: '#d8c4a0', shadow: .8 },
  vesper: { bone: 'head', eye: [.107, 2.967, .49], size: .1, tilt: .34, color: '#8dff6a', flames: [['head', .644, 4.44, .116, .13], ['head', -.644, 4.44, .116, .13], ['head', 1.763, 3.93, .252, .13], ['head', -1.763, 3.93, .252, .13], ['head', 1.254, 3.25, .218, .13], ['head', -1.254, 3.25, .218, .13]], wax: '#4a3a58', shadow: 1.3 },
  // CASTLE: the three that live only there
  halberdier: { bone: 'head', eye: [.09, 2.83, .24], size: .075, tilt: .38, color: '#ff8a20', wax: '#2a2628', shadow: 1 },
  wickcrawl: { bone: 'head', eye: [.065, .632, .72], size: .042, tilt: .42, color: '#ffb020', flames: [['chest', 0, .98, .41, .07], ['spine', -.05, 1.19, .24, .1], ['spine', .04, 1.09, .07, .085], ['hips', -.03, 1.18, -.085, .1], ['hips', .03, .96, -.23, .075]], wax: '#cfc3a8', shadow: .85 },
  wickstilt: { bone: 'head', eye: [.085, 2.93, .5], size: .06, tilt: -.3, color: '#ffa030', flame: [0, 2.96, .2, .24], wax: '#2a1c20', shadow: .8 },
};
for (const f of Object.values(FACES)) { f.eyes ||= [-1, 1].map(q => [f.bone, f.eye[0] * q, f.eye[1], f.eye[2], q]); f.flames ||= f.flame ? [[f.bone, ...f.flame]] : []; }
const NONE = { shadow: .5, wax: '#4a3a40' };
export const faceOf = id => FACES[id] || NONE;
const HALO = { '#8dff6a': '#7fe070', '#c88aff': '#9a68dc', '#ffe27a': '#ffd870' }; // the light of its own fire on the floor: amber, never the red of a warning
const DROPS = 110, STAINS = 14, GOING = .62;
// How each of them ends: go = seconds until the body is gone (its fall is `faint` in echo/beasts/<id>.js), then what comes out of it:
// [colour, how many, size, speed, how high, how it falls (11 as a stone, below 0 it rises), seconds, glows]
export const ENDS = {
  wickimp: { go: .6 },
  wickblister: { go: .5, out: [['#ff7a1e', 7, .1, 3.4, 2.6, 9, .5, 1], ['#6a2a20', 5, .13, 3, 3, 11, .7]] }, // it bursts
  wickcantor: { go: .75, out: [['#9a68dc', 7, .26, .5, 1.4, -1.6, .95, 1]] }, // the robe is empty: what sang in it goes up
  wicklamp: { go: .85, out: [['#8dff6a', 9, .1, 1.1, 3.4, 4, .8, 1]], star: '#8dff6a' }, // its light goes out
  wickslag: { go: .85, out: [['#1e1a1e', 8, .17, 2.6, 2.6, 13, .8], ['#ff7a1e', 4, .08, 2, 3, 10, .5, 1]] }, // it breaks like a stone
  wicktoller: { go: .9, out: [['#8a6438', 6, .12, 2.4, 3, 13, .8]], star: '#ffd28a' }, // its last stroke
  wickwarden: { go: .85, out: [['#8a6438', 7, .13, 2.2, 3.2, 13, .8]], star: '#ffd28a' },
  wickkite: { go: .75, out: [['#3a3234', 9, .1, 1.5, 1.6, 1.4, 1, 0], ['#ff7a1e', 5, .06, 1.2, 1.8, 1, .8, 1]] }, // ash that comes down slowly
  wickpurse: { go: .65, out: [['#ffd24a', 9, .07, 2.6, 4, 11, .8]] }, // his gold
  wicktwin: { go: .55, out: [['#e8d4b0', 8, .11, 2.8, 2.4, 11, .6]] },
  knell: { out: [['#8a6438', 14, .2, 4, 5, 12, 1.4]], star: '#ffd28a' }, vesper: { out: [['#9a68dc', 12, .4, 1.4, 2.4, -1.4, 1.9, 1], ['#cfc8b8', 7, .16, 3, 4, 11, 1.2]], star: '#8dff6a' },
  ozmarel: { out: [['#7a1c1c', 14, .2, 3.4, 4.6, 11, 1.4], ['#ffb050', 6, .1, 2, 5, 9, .8, 1]] }, vhorrak: { out: [['#1e1a1e', 14, .28, 4, 5, 13, 1.5], ['#ff7a1e', 10, .14, 3, 6, 10, .9, 1]] },
  halberdier: { go: 1.7, out: [['#2a2628', 12, .2, 2.2, 3, 13, 1], ['#ff7a1e', 8, .09, 1.8, 3.6, 8, .7, 1]] }, wickcrawl: { go: .9, out: [['#ffb050', 7, .08, 1.6, 2.6, 6, .6, 1], ['#cfc3a8', 6, .13, 2, 2.2, 11, .8]] },
  wickstilt: { go: 1, out: [['#ff7a1e', 10, .1, 2.4, 3.4, 7, .8, 1], ['#2f2a2c', 5, .14, 2, 2.4, 13, .9]] }, // the cage breaks open, the fire runs out
};

export function createWicks({ hall, beast, floor = () => 0, camera, cam = null, audio = null, ink = null }) {
  const { sprites, flats } = hall, v = new T.Vector3(), m = new T.Matrix4(), drops = Array.from({ length: DROPS }, () => ({ left: 0 })), stains = [], births = [], rings = [], gone = new Map(); let rim = 0, age = 0, next = 0, prev = null, few = false, calm = false, white = null; const chimes = [], shine = new Map();
  const magic = createGifts({ hall, floor, beast }), things = createDrops({ hall, beast, floor }), voice = audio ? createWicksSound(audio) : null;
  const ground = p => { const y = floor(p.x, p.z, p.y || 0); return Number.isFinite(y) ? y : p.y || 0; };
  // a place of the resting body, where it is now
  function spot(B, bone, x, y, z) { const b = B.body, i = b.form.rig.by[bone]; if (i === undefined) return null; m.fromArray(b.frame.boneMatrices, i * 16); return b.mesh.localToWorld(v.set(x, y, z).applyMatrix4(m)); }
  function drop(x, y, z, vx, vy, vz, size, color, life) { const d = drops[next++ % DROPS]; Object.assign(d, { x, y, z, vx, vy, vz, size, color, left: life, life, base: y - 9, g: 11, hot: false }); return d; }
  function pop(e, from, power = 1) { // soft wax: it bursts away from the blow, and stays where it lands
    const f = faceOf(e.species), h = (beast(e)?.h || 1) * .55, y0 = ground(e), way = from ? Math.atan2(e.x - from.x, e.z - from.z) : random() * TAU, n = few ? 4 : 8;
    for (let i = 0; i < n; i++) { const a = way + (random() - .5) * 2.4, s = (1.2 + random() * 2.6) * power, d = drop(e.x, y0 + h * (.6 + random() * .8), e.z, sin(a) * s, 1.6 + random() * 2.6, cos(a) * s, .05 + random() * .07, f.wax, .8 + random() * .5); d.base = y0; }
    for (let i = 0; i < (few ? 2 : 5); i++) { const a = random() * TAU, d = drop(e.x, y0 + h, e.z, sin(a) * 1.4, 2 + random() * 2, cos(a) * 1.4, .035, '#ffb050', .5); d.hot = true; d.base = y0; }
    const E = ENDS[e.species]; for (const [color, many, size, speed, high, g, life, hot] of E?.out || []) for (let i = 0; i < (few ? Math.ceil(many * .6) : many); i++) { const a = random() * TAU, q = speed * (.4 + .6 * random()), d = drop(e.x + sin(a) * .2, y0 + h * (.7 + random() * .7), e.z + cos(a) * .2, sin(a) * q, high * (.5 + .5 * random()), cos(a) * q, size * (.7 + .6 * random()), color, life * (.7 + .3 * random())); d.hot = !!hot; d.g = g; d.base = y0; }
    if (E?.star) chimes.push({ x: e.x, y: y0 + h, z: e.z, t: 0, r: e.boss ? 5 : 1.8, color: E.star });
    stains.push({ x: e.x, z: e.z, y: y0, r: .5 + .25 * random() + (f.shadow || .4) * .5, t: 0, color: f.wax }); if (stains.length > STAINS) stains.shift();
  }
  // -> true: this event is ours, the general picture need not show it
  function cue(e) {
    if (magic.cue(e)) { voice?.gift?.(e); return true; } if (entry.cue(e)) return true;
    switch (e.type) {
      case 'arrive': for (const q of e.list) births.push({ x: q.x, z: q.z, y: ground(q), t: 0, time: e.time || .8, r: q.id === 'wickimp' ? .75 : 1.15 }); voice?.arrive(e); return true;
      case 'death': if (!demon(e.to)) return false; if (!gone.has(e.to)) { gone.set(e.to, 0); pop(e.to, e.from || prev?.player, e.to.boss ? 2.4 : 1); beast(e.to)?.do('faint'); e.to.boss ? voice?.fallen(e) : voice?.pop(e); } return true;
      case 'burst': rings.push({ x: e.x, z: e.z, y: ground(e), t: 0, range: e.range, color: INK[e.element] || '#ff7a1e', life: .32, full: true }); voice?.burst(e); return true;
      case 'bell': { const B = e.from && beast(e.to), b = B?.body?.form.rig.by.x_bell; if (b !== undefined && B?.body) { const p = B.body.mesh.localToWorld(v.fromArray(B.body.move.gp, b * 3)); chimes.push({ x: p.x, y: p.y, z: p.z, t: 0, r: e.loud ? 5 : 2.4 }); } voice?.bell(e); if (e.loud) shake(.32); return true; }
      case 'phase': { const B = beast(e.to); white = { B, t: 0 }; shake(.45); for (let i = 0; i < 26; i++) { const a = random() * TAU, q = 2 + random() * 5, d = drop(e.x, ground(e) + 1 + random() * 2.5, e.z, sin(a) * q, 2 + random() * 5, cos(a) * q, .06 + random() * .1, i % 3 ? '#3a2a28' : '#ffb050', 1.2); d.hot = !(i % 3); d.base = ground(e); } B?.do('call'); voice?.phase(e); return true; }
      case 'breath': shake(.35); if (e.shape) { const s = e.shape; for (let i = 0; i < 14; i++) { const d = 1.5 + i * 1.3, x = drop(s.x + sin(s.yaw) * d, ground(s) + .4, s.z + cos(s.yaw) * d, random() - .5, 3 + random() * 4, random() - .5, .2 + random() * .2, i % 2 ? '#ff6a1a' : '#ffd890', .5); x.hot = true; x.base = ground(s); } } voice?.breath(e); return true;
      case 'arena': hall.fell?.(e.change); if (e.change === 'pillar') for (let i = 0; i < 22; i++) { const a = random() * TAU, q = 1 + random() * 4, d = drop(e.x, ground(e) + random() * 4, e.z, sin(a) * q, random() * 4, cos(a) * q, .08 + random() * .16, '#2c2838', 1.6); d.base = ground(e); } voice?.arena(e); return true;
      case 'rise': for (let i = 0; i < (few ? 14 : 26); i++) { const a = random() * TAU, q = 2 + random() * 5, d = drop(e.x + sin(a), ground(e) + .3, e.z + cos(a), sin(a) * q, 4 + random() * 6, cos(a) * q, .09 + random() * .13, i % 3 ? faceOf(e.to?.species).wax : HALO[faceOf(e.to?.species).color] || '#ffb050', 1.3); d.hot = !(i % 3); d.base = ground(e); } shake(.35); voice?.burst(e); return true;
      case 'stripes': voice?.stripes(e); return true;
      case 'clang': { const B = beast(e.to), a = e.to.yaw, y = ground(e) + (B?.h || 1.9) * .5; B?.do('block'); chimes.push({ x: e.x + sin(a) * .8, y, z: e.z + cos(a) * .8, t: 0, r: 1.3 }); for (let i = 0; i < (few ? 4 : 8); i++) { const b = a + (random() - .5) * 2, q = 2 + random() * 3, d = drop(e.x + sin(a) * .8, y, e.z + cos(a) * .8, sin(b) * q, 1 + random() * 3, cos(b) * q, .04, '#ffd890', .4); d.hot = true; d.base = ground(e); } voice?.clang(e); return true; } // the front does not give way
      case 'cry': voice?.cry(e); return true;
      case 'split': case 'seared': { const y = ground(e), hot = e.type === 'seared'; rings.push({ x: e.x, z: e.z, y, t: 0, range: hot ? 1.2 : 1.7, color: hot ? '#ff7a1e' : '#e8d4b0', life: .35 }); for (const q of e.list || []) for (let i = 0; i < (few ? 4 : 8); i++) { const a = random() * TAU, d = drop(q.x, y + .5, q.z, sin(a) * 1.8, 2 + random() * 2, cos(a) * 1.8, .07 + random() * .06, '#d8c4a0', .7); d.base = y; } voice?.burst(e); return true; }
      case 'dark': rings.push({ x: e.x, z: e.z, y: ground(e), t: 0, range: 11, color: '#7a4ac8', life: .55, soft: true }); /* soft: a breath of dark light, not a pool that hurts */ shake(.3); voice?.phase(e); return true;
      case 'roar': beast(e.to)?.do('call'); shake(.3); voice?.roar(e); return true;
      case 'open': shine.set(e.to, e.seconds); voice?.open(e); return true;
      case 'dome': if (!e.up) { for (let i = 0; i < 16; i++) { const a = random() * TAU, q = 1.5 + random() * 3, d = drop(e.x + sin(a) * .8, ground(e) + .4 + random() * 1.6, e.z + cos(a) * .8, sin(a) * q, 1 + random() * 4, cos(a) * q, .06 + random() * .1, i % 3 ? '#4c5038' : '#ffc86a', 1.3); d.base = ground(e); } shake(.18); voice?.arena(e); } else voice?.bell(e); return true;
      case 'drop': voice?.drop(e); return true;
      case 'take': rings.push({ x: e.x, z: e.z, y: ground(e), t: 0, range: 1.3, color: qualityOf(e.item?.q).color, life: .4 }); voice?.take(e); return true;
      case 'chest': voice?.open(e); return true;
      case 'ring': rings.push({ x: e.x, z: e.z, y: ground(e), t: 0, range: e.range, color: INK[e.element] || '#ff9a3c', life: .45 }); return true;
    }
    return false;
  }
  const STAY = 1.1, chain = [.2, .36, .5, .62, .74, .86];
  const long = e => e.boss ? 2.6 : ENDS[e.species]?.go || GOING, busy = e => gone.has(e) && gone.get(e) < long(e), shake = k => { if (cam?.shake && !calm) cam.dipV -= k * 3; }; // the camera's own spring (camera.js: kick); cam.shake is the player's setting, not a function
  // Pale Vesper: her circles of light in the dark, and the two shapes of smoke beside her.
  function night(F, e, y, low) {
    const l = F.horde.lights, q = e.blow, u = q?.move === 'dark' ? min(1, q.t / q.duration) : 0; dusk = max(e.reign?.phase === 2 && !(e.reign.change > 1.4) ? .45 : 0, l ? .35 + .65 * u : 0);
    for (const c of l || []) { const k = c.k, weak = c.ends < 90 && c.ends - (q?.t ?? 9) < .9 ? .6 + .4 * sin(age * 34) : 1, gy = ground(c); if (k <= 0) continue; // it flickers before it goes out
flats.put(FLAT.light, c.x, gy, c.z, c.range * 1.7, '#ffd890', .55 * k * weak); flats.put(FLAT.light2, c.x, gy, c.z, c.range, '#ffdf98', k * weak); sprites.put(SPRITE.flame, c.x, gy + 1.5, c.z, .16, '#ffe0a0', k * weak); sprites.put(SPRITE.soft, c.x, gy + 1.7, c.z, .9, '#ffd890', .5 * k * weak); }
    for (const g of F.horde.ghosts || []) { if (!g.on) continue; const gy = ground(g), f = FACES.vesper, k = 1 - g.k * .4, c = cos(g.yaw), s = sin(g.yaw), lean = g.k * .8; // as tall as she is, the mask and the eyes, but her antlers are dark
      sprites.put(SPRITE.shade, g.x, gy + 2.35, g.z, 2.45, '#5a3f96', .95 * k, lean * .5);
      for (const z of [-1, 1]) sprites.put(SPRITE.eye, g.x + s * .3 + c * .15 * z, gy + 3.4, g.z + c * .3 - s * .15 * z, .15, f.color, k, z * f.tilt); }
  }
  // Her fog: thick green breath that crawls over the floor. The circle under it is exactly as wide as it hurts.
  function mist(p, low) { const k = p.lit ? 1 : .35, y = ground(p); flats.put(FLAT.pool, p.x, y, p.z, p.range, '#58b83a', .38 * k); flats.put(FLAT.light, p.x, y, p.z, p.range * 1.2, '#7fe060', .5 * k); for (let i = 0; i < (low ? 5 : 8); i++) { const a = i * 2.4 + age * .3, r = p.range * (.3 + .4 * ((i * .618) % 1)); sprites.put(SPRITE.soft, p.x + sin(a) * r, y + .4 + .22 * sin(age * .9 + i * 2), p.z + cos(a) * r, 1.15, '#6fc850', .34 * k); } }
  let dusk = 0; const entry = createEntry({ flats, sprites, FLAT, SPRITE, drop, shake, ground, beast, get voice() { return voice; }, births, rings, hall });
  function draw(F, dt, { low = false, reduced = false } = {}) {
    dusk = 0;
    calm = reduced; voice?.update(F, dt);
    age += dt; few = low; if (F !== prev) { prev = F; births.length = stains.length = rings.length = chimes.length = 0; white = null; shine.clear(); gone.clear(); things.clear(); magic.clear(); for (const d of drops) d.left = 0; } if (!F) return;
    things.draw(F, dt, reduced); magic.draw(F, dt, { low, reduced }); entry.frame(F, dt, low);
    for (let i = births.length - 1; i >= 0; i--) { const b = births[i]; b.t += dt; const u = b.t / b.time; if (u > 1.7) { births.splice(i, 1); continue; } const k = u < 1 ? 1 - (1 - u) ** 3 : max(0, 1 - (u - 1) / .7); flats.put(FLAT.birth, b.x, b.y, b.z, b.r * 1.35, '#ff6a1e', min(1, k * 1.1), min(1, .25 + .75 * k)); if (u < 1 && !low) sprites.put(SPRITE.soft, b.x, b.y + .15, b.z, .8 * k, '#ff6a1e', .3 * k); }
    for (let i = stains.length - 1; i >= 0; i--) { const s = stains[i]; s.t += dt; if (s.t > STAY) { stains.splice(i, 1); continue; } flats.put(FLAT.stain, s.x, s.y, s.z, s.r, s.color, min(1, (STAY - s.t) * 3), min(1, .35 + s.t * 5) * min(1, .25 + (STAY - s.t) * 1.5)); } // the wax draws together again: the floor is clean when the next one comes
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const u = r.t / r.life; if (u > 1) { rings.splice(i, 1); continue; } flats.put(r.soft ? FLAT.light : FLAT.pool, r.x, r.y, r.z, r.range * (1 - (1 - u) ** 3), r.color, (1 - u) * .8); if (r.full) sprites.put(SPRITE.soft, r.x, r.y + .6, r.z, r.range * .8 * (1 - u), r.color, 1 - u); }
    for (const s of F.warnings) if (s.gaps) { const y = ground(s), wait = F.warnings.filter(o => o.gaps && !o.started && o.at < s.at).length; if (!s.started && wait > 1) continue; // the bell's rings: the floor shows the free slices of the next one from the first moment; the one after it waits, paler; a third is not shown yet
      if (!s.started) flats.put(FLAT.knell, s.x, y, s.z, s.far, '#ff3a14', wait ? .22 : 1, -max(.05, s.progress), s.gaps[0]); else flats.put(FLAT.knell, s.x, y, s.z, s.range, '#ff5a1e', 1, s.inner / s.range, s.gaps[0]); }
    const G = F.horde?.stripes, mid = F.horde?.at; if (G && mid && (G.on || G.k > 0)) flats.put(FLAT.stripes, mid.x, ground(mid), mid.z, F.horde.half * 1.4143, G.on ? '#ff6a1a' : '#ff3a14', 1, G.on ? 1.5 : min(.99, G.k), G.side);
    for (const e of F.enemies) if (e.boss && e.hp > 0) {
      const q = e.blow, y = ground(e); if (e.species === 'ozmarel' && e.reign?.phase > 1 && !(e.reign.change > 1.2) && mid) flats.put(FLAT.verdict, mid.x, ground(mid), mid.z, F.horde.half * 1.5, '#a87a30', .55, 0, 0); // his court is cracked where the slices of the Verdict lie: it helps you
      if (e.species === 'vesper') night(F, e, y, low);
      if ((q?.id === 'sink' || e.reign?.under) && (e.lift || 0) < -2) flats.put(FLAT.birth, e.x, y, e.z, e.species === 'vesper' ? 2.1 : 2.7, e.species === 'vesper' ? '#8dff6a' : '#ff6a1e', 1, .75 + .2 * sin(age * 5)); // under the floor: it melts where he is
      if (q?.bell && q.act) { const a = q.angle, X = q.bell.x, Z = q.bell.z, r = q.bell.range; for (let i = 0; i < (low ? 5 : 9); i++) { const b = a - .16 * (i + 1), k = 1 - (i + 1) / (low ? 6 : 10); sprites.put(SPRITE.soft, e.x + sin(b) * 5, y + 1.3, e.z + cos(b) * 5, 1.5 * (.5 + .5 * k), '#ff7a28', .55 * k); }
        for (const u of chain) sprites.put(SPRITE.wax, mix(e.x, X, u), y + 2.5 - 1.1 * u, mix(e.z, Z, u), .15, '#8a6438', 1); hall.flail?.(X, y + 1.5, Z, a); sprites.put(SPRITE.soft, X, y + 1.2, Z, r * .8, '#ff9a40', .4); }
    }
    hall.dim?.(dusk); let court = false, turned = false, five = false; for (const s of F.warnings) {
      if (s.ball) { const y = ground(s) + 1; sprites.put(SPRITE.soft, s.x, y, s.z, .95, '#ff4a2a', .55); sprites.put(SPRITE.wax, s.x, y, s.z, .3, '#4a2a7a', 1); sprites.put(SPRITE.soft, s.x, y, s.z, .42, '#e8b0ff', .9); flats.put(FLAT.light, s.x, ground(s), s.z, .8, '#ff3a14', .8); if (!low) for (let i = 1; i < 4; i++) sprites.put(SPRITE.soft, s.x - sin(s.yaw) * .28 * i, y, s.z - cos(s.yaw) * .28 * i, .5 - .1 * i, '#8a4ad0', .5); } // a ghost ball: red round it, as everything that hurts
      if (s.slices && !court && !s.started) { court = true; let n = 0; for (const i of s.slices) n += 1 << i; flats.put(FLAT.verdict, s.x, ground(s), s.z, s.range, '#ff2a10', 1, s.progress, n); }
      if (s.cross && !turned) { turned = true; const e = s.source; flats.put(FLAT.cross, e.x, ground(e), e.z, F.horde.half * 1.5, '#ff5a1e', 1, s.started ? 1.5 : min(.99, s.progress), s.turned ?? s.yaw); }
      if (s.star && !five) { five = true; const e = s.source; flats.put(FLAT.star, e.x, ground(e), e.z, F.horde.half * 1.5, s.started ? '#ff6a1a' : '#ff3a14', 1, s.started ? 1.5 : min(.99, s.progress), s.turned); }
      if (s.round) flats.put(FLAT.round, s.x, ground(s), s.z, 14, '#ff3a14', s.started ? .8 : .45 + .55 * s.progress, (s.source.blow?.side || 1) * max(.02, s.progress), s.yaw);
      if (s.beam) for (let i = 0; i < (low ? 20 : 32); i++) { const u = (i / (low ? 20 : 32) + age * 2.2) % 1, d = 1.6 + u * (s.range - 1.6), side = sin(i * 2.4 + age * 9) * s.width * .36 * (.4 + u); sprites.put(SPRITE.soft, s.x + sin(s.yaw) * d + cos(s.yaw) * side, ground(s) + 2.3 * (1 - u) * (1 - u) + .45, s.z + cos(s.yaw) * d - sin(s.yaw) * side, .9 + .7 * u, i % 3 ? '#ff6a1a' : '#ffe0a0', .8 * (1 - u * .5)); }
    }
    const E = F.horde?.edge, at = F.horde?.at; if (E && at) { rim = min(1, rim + dt * .7); flats.put(FLAT.edge, at.x, ground(at), at.z, F.horde.half * 1.4143, E.element === 'poison' ? '#6fd048' : '#ff6a1e', E.on ? 1 : .55, E.half + (1 - rim) * (F.horde.half - E.half), F.horde.half); } else rim = 0;
    for (const p of F.horde?.pools || []) if (p.fog) mist(p, low); else flats.put(FLAT.pool, p.x, ground(p), p.z, p.range, INK[p.element] || '#ff7a1e', min(1, (p.left ?? 1) * 2));
    for (const [e, t] of gone) { if (t > long(e) + 1) { gone.delete(e); continue; } gone.set(e, t + dt); const B = beast(e); if (B) B.fade(1 - max(0, (t - long(e) * .7) / (long(e) * .3))); }
    for (const e of F.enemies) {
      const B = beast(e); if (!B?.body || !B.root.visible) continue; const f = faceOf(e.species), dead = !(e.hp > 0), k = dead ? max(0, 1 - (gone.get(e) ?? 1) / .4) : 1, p = B.root.position, up = e.lift || 0, big = B.size / 1.1;
      if (!(e.born > 0)) flats.put(FLAT.shadow, p.x, ground(p), p.z, (f.shadow || .5) * big * 1.5 * (1 - min(.5, up * .2)), '#000', .5 * k);
      if (!dead && entry.stone(e, B)) continue; // CASTLE: a statue
      if (!e.boss) { // dark wax on a dark floor: its own fire lights the ground round it and a little of its skin, so that you can count them from nine metres away
        flats.put(FLAT.light, p.x, ground(p), p.z, 1.1 + (f.shadow || .5) * 1.6, HALO[f.color] || '#ffa648', .3 * k); if (!dead && !(e.born > 0)) sprites.put(SPRITE.soft, p.x, ground(p) + B.h * .5, p.z, B.h * .62, HALO[f.color] || '#ffa648', .07);
        const u = B.body.mat.eb.ebFlash.value; if (B.flash > .05 || dead) { u.x = u.y = u.z = 1; B.white = 0; } else if (e.half) { u.x = .95; u.y = .82; u.z = .62; B.white = .42; } /* half a Twincast: as pale as it was */ else { u.x = .66; u.y = .4; u.z = .36; B.white = .06 * min(1, 1.4 / B.h); }
      }
      if (!f.eyes || k <= 0) continue; const hot = 1 + (e.blow && !(e.stun > 0) ? .5 : 0), shut = e.stun > 0 ? .25 : 1; // eyes first: they are seen where the body is still dark
      const far = camera ? min(2.1, max(1, camera.position.distanceTo(p) / 9)) : 1;
      for (const s of f.eyes) { const q = s[4], at = spot(B, s[0], s[1], s[2], s[3]); if (at) sprites.put(SPRITE.eye, at.x, at.y, at.z, f.size * big * hot * far, f.color, k * shut, q * f.tilt * (B.facing ?? 1)); }
      if (f.crown && !dead) for (let i = 0; i < min(5, e.reign?.left || 0); i++) { const c = f.crown[i], q = spot(B, c[0], c[1], c[2], c[3]), z = c[4] * min(1.5, far); if (q) { sprites.put(SPRITE.flame, q.x, q.y, q.z, z, '#ffb050', 1); sprites.put(SPRITE.soft, q.x, q.y + .1, q.z, z * 2.4, '#ff8a30', .4); } }
      if (!dead) for (const s of f.flames) { const at = spot(B, s[0], s[1], s[2], s[3]); if (at) sprites.put(SPRITE.flame, at.x, at.y, at.z, s[4] * big * (1 + (hot - 1) * .8), f.color, .95 * shut); }
    }
    for (let i = chimes.length - 1; i >= 0; i--) { const q = chimes[i]; q.t += dt; const u = q.t / .5; if (u > 1) { chimes.splice(i, 1); continue; } sprites.put(SPRITE.star, q.x, q.y, q.z, q.r * (.3 + .7 * u), q.color || '#ffd28a', (1 - u) * 1.3); sprites.put(SPRITE.soft, q.x, q.y, q.z, q.r * .5, q.color || '#ffb050', (1 - u) * .8); }
    for (const [e, left] of shine) { if (left <= 0 || !(e.hp > 0)) { shine.delete(e); continue; } shine.set(e, left - dt); const B = beast(e), b = B?.body?.form.rig.by, i = b?.x_bell ?? b?.chest; if (i === undefined) continue; const p = B.body.mesh.localToWorld(v.fromArray(B.body.move.gp, i * 3)); sprites.put(SPRITE.star, p.x, p.y - .2, p.z, 1.1 + .22 * sin(age * 6), '#fff0b0', .9); sprites.put(SPRITE.soft, p.x, p.y - .2, p.z, 1.3, '#ffd070', .45); } // open: strike now
    if (white?.B?.body) { white.t += dt; const k = white.t < 2.2 ? (reduced ? .25 : .5 + .3 * cos(white.t * 9)) * min(1, (2.2 - white.t) * 3) : 0; white.B.body.mat.eb.ebFlash.value.set(1, .93, .82, k); white.B.white = k; if (!k) white = null; } // it changes: nothing hurts it now
    for (const d of drops) { if (!(d.left > 0)) continue; d.left -= dt; d.vy -= d.g * dt; if (d.g < 0) { d.vx *= 1 - dt * 1.5; d.vz *= 1 - dt * 1.5; } d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.base + d.size * .4) { d.y = d.base + d.size * .4; d.vx = d.vz = d.vy = 0; } sprites.put(d.hot ? SPRITE.soft : SPRITE.wax, d.x, d.y, d.z, d.size * (d.hot ? 2 : 1) * min(1, d.left * 4), d.color, 1); }
  }
  return { cue, draw, busy, spot, mine: e => gone.has(e), dispose() { gone.clear(); things.dispose(); voice?.stop(); } };
}

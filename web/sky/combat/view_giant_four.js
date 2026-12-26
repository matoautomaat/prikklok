// The other four of the dark mountain: a burnt lion, a centipede of roof tiles, a mouth behind a lantern, a cloak with nobody in it.
// Their great moves were made long ago for the slow fight (echo/beasts/<id>.js: sign_*, great_*, attack, special, open, roar, faint). Here those are
// put on the clock of the rules: 0 .. .74 is the sign, 1 is the blow, after that the weight comes to rest. What is drawn round them is their own.
import { crack, heart, ringTo, bow as arc } from './view_giant_wing.js';
import { staged } from './view_giant_pose.js'; // what each blow shows before it lands
import * as M from './view_mountain.js'; // MOUNTAIN: the blows of the three acts
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2;
const copy = a => a.keys.map(([t, p, e]) => [t, { ...p }, e]), all = keys => { const s = new Set(); for (const [, p] of keys) for (const k in p) s.add(k); return s; };
// a sign and the blow that belongs to it, as one movement
function join(sign, blow, rest = 1.3) {
  const top = sign.loop?.[0] ?? sign.dur ?? sign.keys.at(-1)[0], a = copy(sign).filter(k => k[0] <= top + .01).map(([t, p, e]) => [t / top * .7, p, e]), hold = {}; for (const [, p] of a) Object.assign(hold, p);
  const at = blow.at, own = all(blow.keys), b = copy(blow).map(([t, p, e]) => [t <= at ? .76 + t / at * .24 : 1 + (t - at) * rest, p, e]), gone = {}; for (const k in hold) if (!own.has(k)) gone[k] = 0;
  const hit = b.find(k => k[0] >= .999); Object.assign(hit[1], { ...gone, ...hit[1] }); return { dur: b.at(-1)[0], at: 1, blend: .16, mood: 'keen', keys: [...a, [.76, hold], ...b] };
}
const one = (blow, rest = 1.2) => ({ dur: 1 + (blow.dur - blow.at) * rest, at: 1, blend: .14, mood: 'keen', keys: copy(blow).map(([t, p, e]) => [t <= blow.at ? t / blow.at : 1 + (t - blow.at) * rest, p, e]) });
const FLIP = new Set(['yaw', 'lean', 'hy', 'hr', 'ny', 'nr', 'twist', 'taily', 'x', 'side']), swap = { fl: 'fr', fr: 'fl', hl: 'hr', hr: 'hl', al: 'ar', ar: 'al' };
const mirror = c => ({ ...c, tracks: undefined, keys: c.keys.map(([t, p, e]) => [t, Object.fromEntries(Object.entries(p).map(([k, v]) => { if (FLIP.has(k)) return [k, -v]; const s = /^(fl|fr|hl|hr|al|ar)[xyzpse]$/.test(k) && swap[k.slice(0, 2)]; return s ? [s + k[2], k[2] === 'x' ? -v : v] : [k, v]; })), e]) });
// up into the air, and down on you
const leap = (blow, high) => { const c = one(blow, 1.4); c.keys = [[.18, { y: -.1, sq: -.05 }, 'io'], [.5, { up: high * .85 }, 'out'], [.66, { up: high }, 'io'], ...c.keys.map(([t, p, e]) => { const { up, ...q } = p; return [t < 1 ? .2 + t * .8 : t, t >= .999 && t < 1.001 ? { ...q, up: 0 } : q, e]; })].sort((a, b) => a[0] - b[0]); return c; };
// the last great breath out of it, and then the bow it makes for whoever was stronger
const fallen = (roar, faint, wait = 1.35) => { const a = copy(roar).filter(k => k[0] <= 1.26), hold = {}; for (const [, p] of a) for (const k in p) hold[k] = 0; const b = copy(faint).map(([t, p, e]) => [t + wait, p, e]); b[Math.min(1, b.length - 1)][1] = { ...hold, ...b[Math.min(1, b.length - 1)][1] }; return { dur: faint.dur + wait, blend: .14, hold: true, mood: 'worried', keys: [...a, ...b] }; };

const FIRE = [0xff6a1f, 0xffd36a, 0x4a2a20], LEAF = [0x2fd6a0, 0xd9ffe6, 0x51655c], WATER = [0x2f9fe0, 0xe2fbff, 0x9fc4d6], NIGHT = [0x7a4dff, 0xe9dcff, 0x4a4468];
const kinds = {
  nian: { room: 5, h: 5.9, tall: 7.3, tint: FIRE, heart: ['chest', 0, -.045, .42], size: 1.5, low: .8, steps: true, voice: .78, down: 2.0,
    map: A => { const claw = one(A.attack), wide = join(A.sign_wide, A.great_wide), slam = join(A.sign_heavy, A.great_heavy), bite = join(A.sign_aim, A.great_aim), ram = one(A.special, 1.1);
      return { claw, back: mirror(claw), nip: one(A.great_aim), dash: ram, shove: ram, rush: ram, horns: join(A.sign_aim, A.special, 1), pounce: leap(A.great_heavy, .5), puff: one(A.great_wide), sweep: big(claw, 1.35), scythe: big(claw, 1.35), quake: slam, thump: one(A.great_heavy), lob: one(A.call, 1), over: leap(A.great_heavy, .75), leap: leap(A.great_heavy, .6), embers: slam, /* PERIL */ flare: wide, furnace: wide, flames: wide, plunge: leap(A.great_heavy, .8), bite }; } },
  krakel: { room: 4.4, h: 6.6, tall: 7.6, tint: LEAF, heart: ['pl1', 0, -.05, .05], size: 1.5, voice: .9, down: 2.3,
    map: A => { const hook = one(A.attack), swing = join(A.sign_wide, A.special, 1.1), slam = join(A.sign_heavy, A.great_heavy), aim = one(A.great_aim), wide = join(A.sign_wide, A.great_wide);
      return { claw: hook, back: mirror(hook), nip: aim, dash: aim, sweep: swing, scythe: mirror(swing), rush: join(A.sign_aim, A.great_aim), ripple: one(A.great_heavy), thump: one(A.great_heavy), tremor: slam, quake: slam, crush: slam, lob: one(A.great_wide), spit: one(A.great_wide), hail: wide, poison: wide }; } },
  diepbek: { room: 6.6, h: 6.6, tall: 8, tint: WATER, heart: ['x_lamp', 0, -.1, 0], size: 1.25, voice: .62, down: 2.6,
    map: A => { const bite = one(A.attack), fin = one(A.special, 1), wide = join(A.sign_wide, A.great_wide), slam = join(A.sign_heavy, A.great_heavy), aim = join(A.sign_aim, A.great_aim);
      return { nip: bite, claw: fin, back: fin, puff: one(A.great_wide), spit: one(A.great_wide), dart: wide, lashes: big(fin, 1.2), scythe: big(mirror(fin), 1.25), tide: slam, flood: slam, ripple: one(A.great_heavy), thump: one(A.great_heavy), crush: slam, dash: one(A.great_aim), rush: aim, pounce: leap(A.great_heavy, .2), plunge: leap(A.great_heavy, .34) }; } },
  holle: { room: 6.6, h: 9.9, tall: 11, tint: NIGHT, heart: ['chest', 0, -.02, .16], size: 1.5, voice: .7, down: 2.4,
    map: A => { const hand = one(A.attack, .9), wide = join(A.sign_wide, A.great_wide, .9), slam = join(A.sign_heavy, A.great_heavy, .9), aim = join(A.sign_aim, A.great_aim, .9);
      return { claw: hand, back: mirror(hand), shove: one(A.great_aim, .8), dash: one(A.great_aim, .8), scythe: aim, ray: wide, line: one(A.great_wide, .8), spit: one(A.special, .9), lance: wide, quake: slam, crush: slam, void: wide, lob: one(A.special, .9), orbit: slam, thump: one(A.great_heavy, .8) }; } },
};
function big(c, k) { return { ...c, tracks: undefined, dur: c.dur + .2, keys: c.keys.map(([t, p, e]) => [t, Object.fromEntries(Object.entries(p).map(([n, v]) => [n, ['fwd', 'up', 'y', 'sq', 'open'].includes(n) ? v : v * k])), e]) }; }
const FALLS = new Set(['meteor']), LINES = new Set(['beam', 'bolt']);
// The sort of blow, by its shape in the rules.
export function giant(id, D = kinds[id]) {
  const [deep, light, dust] = D.tint, H = D.h; const at = [D.heart[0], ...D.heart.slice(1).map(x => x * H)];
  return {
    tall: D.tall, room: D.room, heart: at, endTime: D.down + 1.9, steps: !!D.steps, clips: {},
    build(A) { this.clips = staged(id, D.map(A)); Object.assign(this.clips, M.CLIPS[id]); /* MOUNTAIN */ for (const k in this.clips) for (const [, p] of this.clips[k].keys) if (p.fwd > 0) p.fwd *= .4; // it stands close: its head may come down on you, not past you
      this.bare = { ...A.open, tracks: A.open.tracks }; this.daze = join2(A.broken, A.open); this.shut = A.shut; this.roar = A.roar; this.end = fallen(A.roar, A.faint); },
    see(K, B, e, s, dt, wind) {
      const { ink, p, q, r } = K, c = e.cue, t = K.age, o = s.open, busy = c && wind < 1 ? wind : 0, wild = e.phase === 3 ? 1 : e.phase === 2 ? .45 : 0; M.see(K, B, e, s, dt, wind); /* MOUNTAIN */ K.bone(p, B, ...at);
      if (o > .05) { heart(K, p, o, t, o > .4, s.jolt, deep, light); if (o > .4) { const w = (t * 1.5) % 1; ringTo(K, p, D.size * (1.9 - 1.1 * w), .14 * w, 0xfff0a0, w * o); } }
      if (c?.move === 'dive' && c.marks[0] && !c.marks[0].started) { const m = c.marks[0], u = c.t / c.duration, n = 14, R = m.range * (.6 + .5 * u), pts = []; for (let i = 0; i < n; i++) pts.push([sin(i * TAU / n) * R, cos(i * TAU / n) * R]); K.flat(m, 0, pts, 0x0b1020, .3 + .36 * u, .2 + .3 * u); }
      if (busy && c.move !== 'tail') { K.bone(q, B, 'head', 0, -.03 * H, .1 * H); const z = K.smooth(wind), n = K.low ? 5 : 9; if (LINES.has(c.move) || c.move === 'breath') { K.orb(q, 1.1 * z, deep, .5 * z); K.orb(q, .5 * z, light, .9 * z, .4 * z); }
        else if (c.move === 'slam' || c.move === 'wave' || c.move === 'blast') q.set(e.x, e.y + .5, e.z);
        for (let i = 0; i < n; i++) { const a = i * 2.4 + t * 5, l = (1 - (t * 1.6 + i / n) % 1) * (c.light ? 2 : 3.4); r.set(q.x + sin(a) * l, q.y + cos(a * 1.7) * l * .5 + .3, q.z + cos(a) * l); ink.stroke(r, q, .1 * z, i % 3 ? deep : light, .7 * z * min(1, l), .1); } }
      if (c && FALLS.has(c.move)) for (const m of c.marks) { const a = (c.t - (m.at - .5)) / .5; if (a > 0 && a < 1.02) drop(K, m, 15 * (1 - a), deep, light, dust); }
      // what burns, drips or drifts off it: more as it loses patience
      if ((s.bit = (s.bit ?? .5) - dt * (.6 + wild * 3 + o * 3)) < 0) { s.bit = .35; K.bone(q, B, random() < .5 ? 'chest' : 'head', (random() - .5) * .3 * H, 0, 0); K.feather(q, 2, random() < .5 ? deep : light, 1.6, .16, 1.4); }
      if (wild > 0) { const n = (K.low ? 5 : 10) * wild; for (let i = 0; i < n; i++) { const a = i * 2.4 + t * .7, R = H * .45 + i % 3, y = (t * .9 + i * .37) % 1; q.set(e.x + sin(a) * R, e.y + .2 + y * H * .8, e.z + cos(a) * R); if (q.distanceTo(K.eye) > 5) K.orb(q, .13 * (1 - y) + .04, i % 2 ? deep : light, sin(y * PI) * .8 * wild, 0, 6); } }
      if (c && s.said !== c) { s.said = c; K.sound.play(c.light ? 'call' : 'cry', c.light ? .38 : .62, 0, D.voice * (c.light ? .9 : .82)); if (!c.light) K.sound.play('charge', .4, 0, .8); }
      if (o > .4 && (s.hum = (s.hum || 0) - dt) < 0) { s.hum = .55; K.sound.play('crackle', .26 * o, 0, D.voice); }
    },
    lands(K, B, e, s, k) {
      if (M.lands(K, B, e, s, k)) return; // MOUNTAIN
      const m = k.shape, w = m.move, light_ = e.cue?.light; k.move = w; k.lite = light_;
      if (w === 'tail') { K.dust(m, 5, 1, 2.4, dust); K.quake(light_ ? .22 : .45); K.sound.play('land', light_ ? .4 : .7, 0, 1.2); k.life = light_ ? .34 : .5; }
      else if (['slam', 'blast', 'dive'].includes(w)) { K.dust(m, light_ ? 10 : 15, m.range * .7, light_ ? 3 : 5, dust); K.quake(light_ ? .4 : .85); K.sound.play('land', light_ ? .6 : 1, 0, .9); k.life = light_ ? .55 : .85; }
      else if (w === 'wave') { k.life = max(.8, m.range / 8); K.dust(m, 12, 2, 5, dust); K.quake(light_ ? .35 : .75); K.sound.play('land', light_ ? .55 : .95, 0, .85); }
      else if (w === 'breath') { k.life = .8; K.quake(.2); K.sound.play('wing', .9, 0, .8); K.sound.play('crackle', .5, 0, .7); }
      else if (w === 'charge') { k.life = .4; K.dust(m, 5, .9, 2, dust); if ((s.ran = (s.ran ?? 0) + 1) % 5 === 1) { K.quake(.25); K.sound.play('step', .5); } }
      else if (w === 'meteor') { k.life = .6; K.dust(m, 6, m.range * .5, 2.5, dust); K.quake(light_ ? .2 : .35); K.sound.play('land', .5, 0, 1.3); }
      else if (w === 'pool') { k.life = 2; K.sound.play('wing', .5, 0, .7); }
      else { k.life = .4; K.quake(.12); K.sound.play('crack', light_ ? .3 : .6, 0, .8); }
    },
    strike(K, B, e, s, k, u) {
      if (M.strike(K, k, u)) return; // MOUNTAIN
      const { ink, p, q, r } = K, m = k.shape, a = 1 - u, w = k.move || m.move, gy = K.ground(m.x, m.z, m.y) + .1;
      if (w === 'tail') { arc(K, m, u, a, deep, light, k.id === 'back' ? -1 : 1, k.lite ? 3 : 4); return; }
      if (w === 'charge') { K.bone(p, B, 'chest'); q.set(p.x - sin(m.yaw) * 5, p.y, p.z - cos(m.yaw) * 5); ink.stroke(p, q, 1.6 * a, deep, .35 * a, .1); return; }
      if (w === 'meteor' || w === 'dive' || w === 'slam' || w === 'blast') { const R = m.range; q.set(m.x, gy + .2, m.z); K.orb(q, R * (.6 + u * .7), light, .6 * a * a); ink.loop(m, .15, R * (.35 + .75 * u), .6 * a + .05, light, a); ink.loop(m, .3, R * (.25 + .65 * u), .9 * a, deep, .6 * a); if (w !== 'meteor' || !k.lite) crack(K, m, R * min(1, .5 + u * 3), a, k.seed, deep);
        for (let i = 0; i < 7; i++) { const y = i * .9 + k.seed, d = R * (.5 + u * .7), up = (2 + i % 3) * sin(min(1, u * 1.3) * PI) * .8; r.set(m.x + sin(y) * d, gy + up, m.z + cos(y) * d); p.set(m.x + sin(y) * d * .8, gy + up * .6, m.z + cos(y) * d * .8); ink.stroke(p, r, .3 * a, i % 2 ? deep : light, a, .1); } return; }
      if (w === 'wave') { const R = min(m.range0 ||= 12, 1 + 8.5 * k.t), n = K.low ? 20 : 32; if (k.id === 'phase' || R < (LENGTH[k.id] || 5)) for (let i = 0; i < n; i++) { const y = i * TAU / n, y2 = y + TAU / n, f = sin(i * 2.7 + k.t * 9) * .1; q.set(m.x + sin(y) * R, gy + .55 + f, m.z + cos(y) * R); r.set(m.x + sin(y2) * R, gy + .55 - f, m.z + cos(y2) * R); ink.stroke(q, r, .7, deep, .4 * min(1, a * 3), 1); ink.stroke(q, r, .2, light, .9 * min(1, a * 3), 1); } return; }
      if (w === 'breath') { const n = K.low ? 20 : 36; K.bone(p, B, 'head', 0, -.05 * H, .1 * H); for (let i = 0; i < 6; i++) { const y = m.yaw + m.angle * (i / 5 - .5) * .8, f = min(1, .25 + u * 1.6); q.set(m.x + sin(y) * m.range * f, gy + .5 + (i % 3) * .4, m.z + cos(y) * m.range * f); ink.stroke(p, q, 1.2 * a, i % 2 ? deep : light, .5 * a, .3); } for (let i = 0; i < n; i++) { const f = ((i * .618) % 1) * 1.1 - .2 + u * .9, y = m.yaw + m.angle * (((i * .37) % 1) - .5) * .95; if (f < 0 || f > 1) continue; q.set(m.x + sin(y) * m.range * f, gy + .4 + (i % 4) * .5, m.z + cos(y) * m.range * f); q.y += (p.y - q.y) * max(0, .5 - f); K.orb(q, (.35 + f * .85) * (.6 + a * .5), i % 3 ? deep : light, .55 * a, 0, 8); } return; }
      if (w === 'pool') { const n = 12, R = m.range, b = min(1, a * 4); for (let i = 0; i < n; i++) { const y = i * 2.4, f = (k.t * .8 + i * .21) % 1; q.set(m.x + sin(y) * R * ((i * .37) % 1), gy + f * .9, m.z + cos(y) * R * ((i * .37) % 1)); K.orb(q, .22 * (1 - f), i % 2 ? deep : light, b * .8, 0, 6); } ink.loop(m, .1, R, .3, light, b); return; }
      K.bone(p, B, 'head', 0, -.03 * H, .1 * H); r.set(m.x + sin(m.yaw) * m.range, gy + .5, m.z + cos(m.yaw) * m.range); // a beam, or one thing through the air
      if (w === 'beam') { const g = (m.width || 1) * a; q.set(m.x + sin(m.yaw) * 2, gy + .7, m.z + cos(m.yaw) * 2); for (const [x, y] of [[p, q], [q, r]]) { ink.stroke(x, y, g * 1.5, deep, .5 * a, 1); ink.stroke(x, y, g * .5, light, a, 1); } K.orb(r, g, deep, a); }
      else { const f = min(1, u * 2.2); q.lerpVectors(p, r, f); K.orb(q, k.lite ? .7 : 1.15, deep, .75 * a); K.orb(q, k.lite ? .35 : .55, light, a, .5 * a); r.lerpVectors(p, q, .55); ink.stroke(q, r, k.lite ? .5 : .9, deep, .7 * a, .05); }
    },
    cue(K, B, e, s, ev) {
      const { p } = K; if (ev.type === 'phase') { K.sound.play('roar', 1, 0, D.voice); K.quake(.7); K.dust(e, 14, 2.4, 6, dust); s.strikes.push({ id: 'phase', move: 'wave', t: 0, life: .95, seed: 3, shape: { x: e.x, y: e.y, z: e.z, move: 'wave' } }); K.bone(p, B, 'chest'); for (let i = 0; i < 14; i++) K.feather(p, 8, i % 2 ? deep : dust, 2.6, .34); }
      if (ev.type === 'weak') { K.sound.play('open', .7, 0, D.voice); }
      if (ev.type === 'stuck' || ev.type === 'bonk') { K.sound.play('land', 1); K.quake(.9); K.bone(p, B, 'head'); K.dust(p, 9, 1, 4, dust); }
      if (ev.type === 'clasp') { K.bone(p, B, ...at); K.ink.burst(p, 0xffe9b0, 18, 2, 6); K.sound.play('crack', .9, 0, .8); }
      if (ev.type === 'weakhit') { K.bone(p, B, ...at); K.ink.burst(p, 0xfff0a0, ev.first ? 16 : 8, 1.7, 5); for (let i = 0; i < (ev.first ? 8 : 4); i++) K.feather(p, 5, i % 2 ? deep : light, 2, .26); K.sound.play('crack', ev.first ? .8 : .5); if (ev.first) K.quake(.3); }
      if (ev.type === 'shut') K.sound.play('land', .35, 0, 1.3);
    },
    // what it held comes free and goes up; then it lies down for you, slowly, and the ground feels it once more
    last(K, B, e, s, dt) {
      const { ink, p, q, r } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); }; K.bone(p, B, ...at);
      on(.02, () => { K.sound.play('roar', 1, 0, D.voice * .9); K.quake(.6); for (let i = 0; i < 14; i++) K.feather(p, 8, i % 2 ? deep : dust, 3, .34); }); on(.45, () => { K.sound.play('thunder', .7, 0, .8); K.quake(.9); });
      on(D.down, () => { K.sound.play('land', 1, 0, .75); K.quake(1); K.dust(e, 20, 3, 6, dust, .9); }); on(D.down + .6, () => K.sound.play('home', .5)); s.beat = t;
      const pull = K.smooth(t / .4) * (1 - K.smooth((t - 1.35) / .4));
      if (pull > .01) { heart(K, p, 1.2 * pull, K.age * 1.5, true, 1, deep, light); q.set(p.x, p.y + 24, p.z); const w = pull * 1.3; ink.stroke(p, q, w * 2.2, deep, .3 * pull, 1.8); ink.stroke(p, q, w, light, .5 * pull, 1.4); ink.stroke(p, q, w * .4, 0xffffff, .9 * pull, 1.1);
        for (let i = 0; i < (K.low ? 14 : 24); i++) { const f = (t * .9 + i / 24) % 1, R = (1 - f) * 4.5 * pull + .4, a = i * 2.4 + t * 6; q.set(p.x + sin(a) * R, p.y - 2.5 + f * 17, p.z + cos(a) * R); K.orb(q, .2 * (1.2 - f), i % 3 ? deep : light, .9 * pull, 0, 6); } }
      const sky = K.clamp((t - 1.2) / 1.5); if (sky > 0 && sky < 1) { q.set(e.x, e.y + 20, e.z); ink.loop(q, 0, 2 + 24 * sky, 3 * (1 - sky) + .2, light, .6 * (1 - sky)); }
      if (t > D.down && t < D.down + .8) { const u = (t - D.down) / .8; ink.loop(e, .15, 2 + 8 * u, 1.1 * (1 - u) + .05, light, .7 * (1 - u)); }
      if (t > D.down + .2) { const a = min(1, (t - D.down - .2) * 2) * min(1, max(0, D.down + 2.4 - t)); for (let i = 0; i < (K.low ? 8 : 16); i++) { const f = (t * .35 + i * .137) % 1, w = i * 2.4; q.set(e.x + sin(w) * (2 + i * .28), e.y + .3 + f * 5, e.z + cos(w) * (2 + i * .28)); K.orb(q, .13 * (1 - f) + .03, i % 2 ? 0xfff0a0 : deep, a * sin(f * PI), 0, 6); } }
    },
  };
}
const LENGTH = { tide: 8, tremor: 7, ripple: 4.6, flood: 5 };
const join2 = (hit, open) => { const cut = hit.dur * .8, a = copy(hit).filter(k => k[0] <= cut), off = {}; for (const [, p] of a) for (const k in p) off[k] = 0; const b = copy(open).map(([t, p, e]) => [t + cut * .9, p, e]); b[0][1] = { ...off, ...b[0][1] }; return { dur: b.at(-1)[0], blend: .12, hold: true, mood: 'worried', keys: [...a, ...b] }; };
// something heavy out of the sky, with its tail behind it
function drop(K, m, h, deep, light, stone) { const { ink, p, q, r, u, v } = K, c = K.view, g = K.ground(m.x, m.z, m.y) + .5, R = min(.95, m.range * .32), t = K.age * 7 + m.x; p.set(m.x, g + h, m.z); q.set(m.x, g + h + 4, m.z); ink.stroke(p, q, R * .7, deep, .35, .04); K.orb(p, R * 1.7, deep, .6, 0, 12); const put = (o, a, l) => o.copy(p).addScaledVector(c[0], cos(a) * l).addScaledVector(c[1], sin(a) * l); put(q, t, R); put(r, t + PI, R * .9); put(u, t + 1.4, R * .62); put(v, t + 4.6, R * .7); ink.quad(q, u, v, r, stone, 1, 1); ink.stroke(q, u, .07, light, 1, 1); ink.stroke(u, r, .07, light, 1, 1); ink.stroke(q, v, .07, deep, 1, 1); }
export default Object.fromEntries(Object.keys(kinds).map(id => [id, giant(id)]));

// CLOUD GARDEN: how everybody moves. The movements are made in art/sky/moves.py
// (assets/moves.pack); here the right one is chosen for what the runner in the
// simulation does, and they flow into each other. No graphics, no three.js:
// only numbers into bones, so it runs in a test too. Nothing is made per frame.
//
// loadMoves(loadPack) -> clips { name: { T, loop, n, q, h, v, st } }
// readOwn(bytes) -> the same kind of clips out of assets/people/<who>_own.pack (art/sky/ways.py): how one person jumps, slides, lands and glides
// createMotion(bones, clips, { who, own }) -> m      own: those clips. m.learn(own): when they come later; what somebody has not of their own goes the general way
//   bones: the 25 bones of rig.py by name (an object, a Map, an array or a Skeleton)
//   m.update(p, dt, t, extra)  p: a runner. extra, all of it optional: anim (this clip and nothing else), face, still (no feet on slopes: far away),
//      gx gz (speed of what you stand on), x y z yaw (where p is drawn), look [x, y, z] (a point to look at), umbrella 0..1 (hold it up whatever you do), fade (s, how long the change to a new clip takes)
//      feel.at { x, y, z } (what you look at by yourself, echo/feel.js; look goes before it)
//   m.name the clip, m.face null | happy | wow | angry | firm | squeeze | dizzy | sad, m.step 1 (left) or 2 (right) in the frame a foot comes down, m.t, m.kind
// SHAFT: how the stick of the umbrella runs through the right fist, in the axes of hand_r. While gliding it stands upright.
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', ...['l', 'r'].flatMap(s => ['shoulder', 'upperarm', 'forearm', 'hand', 'fingers', 'thumb', 'thigh', 'shin', 'foot', 'toe'].map(n => `${n}_${s}`))];
export const SHAFT = { bone: 'hand_r', at: [-0.045, -0.052, 0.012], dir: [-0.463, -0.551, 0.694] };
const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // SPEED: the one of Math is slow on every phone
const N = BONES.length, N4 = N * 4, N3 = N * 3, IX = Object.fromEntries(BONES.map((b, i) => [b, i]));
const OTHER = Int8Array.from(BONES, b => IX[b.endsWith('_l') ? b.slice(0, -1) + 'r' : b.endsWith('_r') ? b.slice(0, -1) + 'l' : b]);
const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, LEG = [IX.thigh_l, IX.thigh_r], ARM = [IX.shoulder_l, IX.shoulder_r];
const { sin, cos, sqrt, min, max, abs, PI, atan2, exp, floor, acos } = Math, TAU = PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- the clips
export async function loadMoves(loadPack) {
  const g = await loadPack(new URL('./assets/moves.pack', import.meta.url).href), out = {};
  for (const a of g.animations) {
    const c = out[a.name] = { name: a.name, T: a.duration, loop: !!a.userData?.loop, v: a.userData?.v || 0, st: a.userData?.st || 0, n: 0, q: null, h: null };
    for (const k of a.tracks) {
      const [b, what] = k.name.split('.'), i = IX[b]; if (i == null) continue;
      if (!c.n) { c.n = k.times.length; c.q = new Float32Array(c.n * N4); c.h = new Float32Array(c.n * 3); for (let f = 0; f < c.n * N; f++) c.q[f * 4 + 3] = 1; }
      if (what === 'quaternion') for (let f = 0; f < c.n; f++) for (let e = 0; e < 4; e++) c.q[f * N4 + i * 4 + e] = k.values[f * 4 + e];
      else if (what === 'position') c.h.set(k.values);
    }
  }
  return out;
}

// --- OWN MOVES (claude/own-moves): the small file of one person, unpacked. u32 how long the list is, the list as JSON { at: how fine a turn is kept, hat: a place, clips: [[name, T, loop, n]] },
// then for every clip, every bone and every number of its turn: the first value and what is added from pose to pose, twice over, in signed pieces of seven bits; the hips the same way
export function readOwn(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), len = v.getUint32(0, true), J = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + len))), out = {}; let o = 4 + len;
  const next = () => { let x = 0, s = 1, b; do { b = u8[o++]; if (b === undefined) throw new Error('own moves: too short'); x += (b & 127) * s; s *= 128; } while (b > 127); return x % 2 ? -(x + 1) / 2 : x / 2; };
  const line = (n, put, k) => { let x = 0, d = 0; for (let f = 0; f < n; f++) { const e = next(); if (f < 2) { x += e; d = f ? e : 0; } else { d += e; x += d; } put(f, x / k); } };
  for (const [name, T, loop, n] of J.clips) {
    const c = out[name] = { name, T, loop: !!loop, v: 0, st: 0, n, q: new Float32Array(n * N4), h: new Float32Array(n * 3) };
    for (let j = 0; j < N4; j++) line(n, (f, x) => { c.q[f * N4 + j] = x; }, J.at); for (let j = 0; j < 3; j++) line(n, (f, x) => { c.h[f * 3 + j] = x; }, J.hat);
  }
  return out;
}

// ---------------------------------------------------------------- sums on poses. A pose: N quaternions, then the place of the hips
const pose = () => { const p = new Float32Array(N4 + 3); for (let i = 0; i < N; i++) p[i * 4 + 3] = 1; return p; };
const PA = pose(), PB = pose(), PC = pose(); // scratch: poses are made one after the other
export function sample(c, t, out, mirror = false) {
  const u = c.loop ? (((t / c.T) % 1) + 1) % 1 : clamp(t / c.T, 0, 1), f = u * (c.n - 1), i = min(floor(f), c.n - 1), k = f - i, q = c.q, a = i * N4, b = i < c.n - 1 ? a + N4 : a;
  for (let j = 0; j < N; j++) {
    const s = (mirror ? OTHER[j] : j) * 4, o = j * 4, x = q[a + s] + (q[b + s] - q[a + s]) * k, y = q[a + s + 1] + (q[b + s + 1] - q[a + s + 1]) * k, z = q[a + s + 2] + (q[b + s + 2] - q[a + s + 2]) * k, w = q[a + s + 3] + (q[b + s + 3] - q[a + s + 3]) * k, l = 1 / sqrt(x * x + y * y + z * z + w * w);
    out[o] = x * l; out[o + 1] = (mirror ? -y : y) * l; out[o + 2] = (mirror ? -z : z) * l; out[o + 3] = w * l;
  }
  const h = c.h, d = i * 3, e = i < c.n - 1 ? d + 3 : d; for (let j = 0; j < 3; j++) out[N4 + j] = h[d + j] + (h[e + j] - h[d + j]) * k;
  if (mirror) out[N4] = -out[N4];
}
function blend(out, o, w, from = 0, to = N) { // out goes w of the way to o
  for (let j = from * 4; j < to * 4; j += 4) {
    const s = out[j] * o[j] + out[j + 1] * o[j + 1] + out[j + 2] * o[j + 2] + out[j + 3] * o[j + 3] < 0 ? -w : w, v = 1 - w;
    const x = out[j] * v + o[j] * s, y = out[j + 1] * v + o[j + 1] * s, z = out[j + 2] * v + o[j + 2] * s, q = out[j + 3] * v + o[j + 3] * s, l = 1 / sqrt(x * x + y * y + z * z + q * q);
    out[j] = x * l; out[j + 1] = y * l; out[j + 2] = z * l; out[j + 3] = q * l;
  }
  if (from === 0) for (let j = N4; j < N4 + 3; j++) out[j] += (o[j] - out[j]) * w;
}
const Q = new Float64Array(4), V = new Float64Array(3);
const mul = (P, i, x, y, z, w) => { const o = i * 4, a = P[o], b = P[o + 1], c = P[o + 2], d = P[o + 3]; P[o] = d * x + a * w + b * z - c * y; P[o + 1] = d * y - a * z + b * w + c * x; P[o + 2] = d * z + a * y - b * x + c * w; P[o + 3] = d * w - a * x - b * y - c * z; }; // P[i] * q
const pre = (P, i, x, y, z, w) => { const o = i * 4, a = P[o], b = P[o + 1], c = P[o + 2], d = P[o + 3]; P[o] = w * a + x * d + y * c - z * b; P[o + 1] = w * b - x * c + y * d + z * a; P[o + 2] = w * c + x * b - y * a + z * d; P[o + 3] = w * d - x * a - y * b - z * c; }; // q * P[i]
const euler = (x, y, z) => { const a = sin(x / 2), b = cos(x / 2), c = sin(y / 2), d = cos(y / 2), e = sin(z / 2), f = cos(z / 2); Q[0] = a * d * f + b * c * e; Q[1] = b * c * f - a * d * e; Q[2] = b * d * e - a * c * f; Q[3] = b * d * f + a * c * e; return Q; }; // y, then x, then z
const turn = (x, y, z, w, vx, vy, vz) => { const a = 2 * (y * vz - z * vy), b = 2 * (z * vx - x * vz), c = 2 * (x * vy - y * vx); V[0] = vx + w * a + y * c - z * b; V[1] = vy + w * b + z * a - x * c; V[2] = vz + w * c + x * b - y * a; return V; };
// the turn from pose b to pose a of bone i, as axis times angle
function gap(a, b, i, out, o) {
  const j = i * 4, x = -b[j], y = -b[j + 1], z = -b[j + 2], w = b[j + 3], A = a[j], B = a[j + 1], C = a[j + 2], D = a[j + 3];
  let rx = D * x + A * w + B * z - C * y, ry = D * y - A * z + B * w + C * x, rz = D * z + A * y - B * x + C * w, rw = D * w - A * x - B * y - C * z; if (rw < 0) { rx = -rx; ry = -ry; rz = -rz; rw = -rw; }
  const s = sqrt(rx * rx + ry * ry + rz * rz), k = s > 1e-6 ? 2 * atan2(s, rw) / s : 2; out[o] = rx * k; out[o + 1] = ry * k; out[o + 2] = rz * k;
}

// ---------------------------------------------------------------- one person
// how long it takes to flow into a movement, s
const FADE = { idle: 0.2, idle_look: 0.25, skid: 0.1, loco: 0.15, jump_l: 0.07, jump_r: 0.07, air: 0.17, flip: 0.07, dive: 0.09, belly: 0.07, spring: 0.05, long: 0.09, slide: 0.12, roll: 0.09, land_soft: 0.06, land_hard: 0.05, wall_slide: 0.1, wall_kick: 0.06, mantle: 0.09, climb: 0.1, glide_open: 0.08, glide: 0.15, rail: 0.13, hang: 0.11, hit: 0.04, tumble: 0.08, getup: 0.13 };
const GAITS = ['walk', 'jog', 'run', 'sprint'], EMOTE = { dance: 'dance1' };
// little differences: Bo stands broader and swings wider, Lan is narrower and lighter. Turns in radians on top of every pose: [bone, x, y, z]
const STYLE = {
  bo: [['upperarm_l', 0, 0, 0.09], ['upperarm_r', 0, 0, -0.09], ['forearm_l', -0.05, 0, 0], ['forearm_r', -0.05, 0, 0], ['thigh_l', 0, 0.03, 0.03], ['thigh_r', 0, -0.03, -0.03], ['fingers_l', 0, 0, -0.12], ['fingers_r', 0, 0, 0.12]],
  lan: [['upperarm_l', 0, 0, -0.03], ['upperarm_r', 0, 0, 0.03], ['thigh_l', 0, 0, -0.018], ['thigh_r', 0, 0, 0.018]],
};
// --- OWN MOVES: what belongs to a person and is no clip. lean: into a bend, brake: how much the body answers to starting and stopping, dip: how deep a landing goes through the knees while running,
// nose: how far forward a dive tips at most (radians); k c: how stiff and how slow the knees come back, fade: how fast somebody flows into a movement (else FADE), dust and pitch: how much a foot stirs up and how high it sounds (fx.js and audio.js ask wayOf)
const PLAIN = { nose: 0.5, lean: 1, brake: 1, dip: 1, k: 340, c: 27, fade: {}, dust: 1, pitch: 1, loud: 1 };
export const WAYS = {
  lan: { ...PLAIN, lean: 1.1, brake: 0.85, dip: 0.7, k: 430, c: 27, fade: { slide: 0.17, roll: 0.11 }, dust: 0.7, pitch: 1.14, loud: 0.85 }, // light: hardly down and up again
  bo: { ...PLAIN, fade: { loco: 0.2, skid: 0.15 }, lean: 0.9, brake: 1.7, dip: 1.4, k: 260, c: 25, dust: 1.45, pitch: 0.86, loud: 1.12 }, // heavy: deep, and slowly up
  xin: PLAIN, // the general way, as it always was: the owner wants no other jump or slide for him (25-12)
  asami: { ...PLAIN, nose: 0.06, lean: 1.25, brake: 0.8, dip: 0.85, k: 300, c: 31, fade: { slide: 0.17, long: 0.11, land_soft: 0.08, roll: 0.11 }, dust: 0.75, pitch: 1.07, loud: 0.85 }, // she goes over in a bend like a dancer
  masker: { ...PLAIN, fade: { loco: 0.22, skid: 0.14 }, lean: 0.8, brake: 1.0, dip: 1.15, k: 250, c: 30, dust: 1.2, pitch: 0.9, loud: 1.05 }, // the weight of a cloak
};
export const hasOwn = who => WAYS[who] !== PLAIN; // is there a file people/<who>_own.pack
export const wayOf = who => WAYS[who] || PLAIN;
const TREAD = new Set(['jump', 'jump2', 'land', 'slide', 'dive']), SILENT = {};
export const treadOf = (e, who) => { const w = TREAD.has(e?.type) && WAYS[who]; return w ? { pitch: w.pitch, vol: w.loud } : SILENT; }; // how the feet of this person sound (main.js gives it to audio.on)
export function createMotion(bones, clips, { who = 'lan', own = null } = {}) {
  const src = bones?.bones || bones, node = BONES.map(n => (src?.get ? src.get(n) : Array.isArray(src) ? src.find(b => b?.name === n) : src?.[n]) || null);
  const off = new Float32Array(N3); node.forEach((b, i) => { if (b) { off[i * 3] = b.position.x; off[i * 3 + 1] = b.position.y; off[i * 3 + 2] = b.position.z; } });
  const style = STYLE[who] || [], tune = style.map(([b, x, y, z]) => { euler(x, y, z); return [IX[b], Q[0], Q[1], Q[2], Q[3]]; });
  const now = pose(), was = pose(), last = pose(), gx = new Float32Array(N3 + 3), gv = new Float32Array(N3 + 3); // now: what is shown; was, last: the two frames before (without the extras on top); gx gv: what is left of the last change, and how fast it goes
  const m = { name: 'idle', kind: 'idle', face: null, step: 0, t: 0, who, phase: 0, mirror: false };
  let first = true, look = 7 + (who === 'bo' ? 2 : 0), ground = false, g0 = null, kind0 = '';
  const S = { lean: 0, pitch: 0, hy: 0, hp: 0, drop: 0, dropV: 0, step: 0, slope: 0, side: 0, down: 0, on: 0, flat: 0, turn: 0,
    sp: 0.5, foot: 0.5, x0: NaN, y0: NaN, z0: NaN, yaw0: NaN, v0: 0.5, vy0: 0.5, airT: 0.5, air0: 0.5, dt1: 1 / 60, rest: 0.5, kick0: 0.5, climb0: 0.5, belly0: 0.5, hitAt: 9.5, fade: 0.2, reach: 0.5, hold: 0.5, upL: 0.5, upR: 0.5 }; // in here, and not as loose names: a number in an object is changed in place, so nothing is left over for the cleaner
  for (const k of ['sp', 'foot', 'v0', 'vy0', 'airT', 'air0', 'rest', 'kick0', 'climb0', 'belly0', 'reach', 'hold', 'upL', 'upR']) S[k] = 0;
  const has = k => !!clips?.[k], mine = {}; for (const k in clips || {}) if (k.endsWith('_' + who)) mine[k.slice(0, -who.length - 1)] = clips[k]; // idle_bo is how Bo does idle
  for (const k in clips || {}) if (k.endsWith('_lan') && !mine[k.slice(0, -4)] && !has(k.slice(0, -4))) mine[k.slice(0, -4)] = clips[k]; // and who has nothing of their own does it like Lan
  // --- OWN MOVES: what this person has goes first. Only one take-off is kept; off the other foot it is the same in the mirror
  const way = wayOf(who), clip = k => mine[k] || clips[k]; let other = false, taught = false;
  const learn = l => { for (const k in l || {}) mine[k] = l[k]; if (l?.jump_l && !l.jump_r) { mine.jump_r = l.jump_l; other = true; } }; learn(own);
  m.learn = l => { if (l) { learn(l); taught = !first; } }; // in the middle of a movement: it flows over like any other change

  // ---------- which movement: sets m.kind, and m.t to its beginning when it is a new one
  function start(kind, o = 0) { if (m.kind !== kind || o === 2) { m.kind = kind; m.t = 0; return true; } return false; }
  function choose(p, dt, extra, g, v1) {
    const v = p.vy || 0, landed = g && !ground, off_ = !g && ground, T = clip(m.kind)?.T || 0;
    const fin = m.t >= T;
    if (extra.anim) { let k = EMOTE[extra.anim] || extra.anim; return start(has(k) || mine[k] ? k : 'idle'); }
    const full = extra.body?.arms, over = () => { if (!full) return start('flip', 2); m.mirror = !m.mirror; return start(m.mirror ? 'jump_r' : 'jump_l', 2); }; // somebody in his arms (echo/carry_pose.js): never head over heels, not on his belly, no roll
    if (p.stun > 0) {
      if (S.hitAt > 5) { S.hitAt = 0; return start('hit', 2); } S.hitAt += dt;
      if (!g) return m.kind === 'hit' && !fin ? false : start('tumble');
      const T2 = clip('getup').T; const s = start('getup'); m.t = max(0, T2 - p.stun - dt); return s; // up again just in time
    }
    S.hitAt = 9; if (g) kind0 = m.kind;
    if (p.vine) return start('hang');
    if (p.mantle > 0 && S.climb0 <= 0) return start('mantle', 2);
    if (m.kind === 'mantle' && !fin && !p.flip && !(g && m.t > 0.2)) return false;
    if (p.climb > 0) return start('climb');
    if (g) {
      if (p.rail) return start('rail');
      if (p.belly > 0) return start(full ? 'slide' : 'belly');
      if (p.slide > 0) return start(!full && p.belly === undefined && (m.kind === 'dive' || m.kind === 'belly') ? 'belly' : 'slide');
      if (p.roll > 0 && !full) return start('roll');
      if (m.kind === 'roll' && !fin && S.sp > 1) return false;
      if (landed && (S.air0 > 0.2 || S.vy0 < -5)) { S.dropV -= clamp(-S.vy0, 0, 24) * 0.3 * way.dip; if (S.sp < 1.6) return start(S.vy0 < -16.5 ? 'land_hard' : 'land_soft', 2); m.phase = m.mirror ? 0.97 : 0.47; }
      if ((m.kind === 'land_soft' || m.kind === 'land_hard') && !fin && S.sp < 1.6) return false;
      if (p.emoteT > 0 && p.emote) { const k = EMOTE[p.emote] || p.emote; if (has(k)) return start(k); }
      if (m.kind === 'loco' && S.foot > 5.2 && v1 < 4.6 && S.v0 - v1 > 30 * dt) { m.mirror = m.phase > 0.2 && m.phase < 0.7; return start('skid', 2); } // braking hard out of a run, on the S.foot that comes down next
      if (m.kind === 'skid' && !fin && (v1 < 1.5 || v1 < S.v0 - 20 * dt)) return false;
      if (S.sp > (m.kind === 'loco' ? 0.45 : 0.7)) { if (m.kind === 'idle' || m.kind === 'idle_look') m.phase = 0.86; return start('loco'); }
      S.rest += dt; if (S.rest > look && m.kind === 'idle') { S.rest = 0; look = 8 + (m.t * 7) % 6; return start('idle_look', 2); }
      if (m.kind === 'idle_look' && !fin) return false;
      return start('idle');
    }
    S.rest = 0;
    if (p.glide) { if (m.kind === 'glide_open') return fin ? start('glide') : false; return m.kind === 'glide' ? false : start('glide_open', 2); }
    if (p.dive) return start(full ? 'air' : 'dive');
    if (p.sinking) return start('wall_slide');
    if (p.kick > S.kick0 + 0.2) return start('wall_kick', 2);
    if (p.flip > 0 && v > -8) { if (p.flip > 0.45 && m.t > 0.1 || m.kind !== 'flip' && !(full && /^jump/.test(m.kind))) return over(); return false; }
    if (m.kind === 'wall_kick' && !fin) return false;
    if (off_ && v > 4.5) {
      if (p.long || p.long === undefined && (kind0 === 'belly' || kind0 === 'slide')) return start(S.belly0 > 0 || kind0 === 'belly' ? 'spring' : 'long', 2);
      m.mirror = (m.phase + 0.15) % 1 >= 0.5; return start(m.mirror ? 'jump_r' : 'jump_l', 2);
    }
    if (v > S.vy0 + 4.5 && v > 4.5 && !ground) { // up out of nothing: thrown by a drum. A ghost says less, there it can be any jump
      if (p.jumps !== undefined) { start('spring', 2); m.t = 0.1; return true; }
      if (S.airT < 0.16 && m.kind !== 'jump_l' && m.kind !== 'jump_r') return start(kind0 === 'slide' ? 'long' : kind0 === 'belly' ? 'spring' : (m.mirror = (m.phase + 0.15) % 1 >= 0.5) ? 'jump_r' : 'jump_l', 2);
      if (S.airT >= 0.16) return m.kind === 'wall_slide' ? start('wall_kick', 2) : m.kind === 'hang' ? start('spring', 2) : over();
    }
    if (m.kind === 'flip' && !fin && p.flip === undefined) return false;
    if (m.kind === 'spring' && !fin) return false;
    if (p.long && m.kind === 'long' && v > -13) return false;
    if ((m.kind === 'jump_l' || m.kind === 'jump_r') && !fin && v > 3) return false;
    if ((m.kind === 'loco' || m.kind === 'idle' || m.kind === 'skid') && p.air < 0.09 && v < 1) return false; // only a small step down
    if (m.kind === 'loco') m.mirror = (m.phase + 0.15) % 1 >= 0.5;
    return start('air');
  }

  // ---------- the pose of that movement at this moment
  function gaits(dt, move) {
    const s = max(S.sp, 0.5), W = clip('walk'), J = clip('jog'), R = clip('run'), X = clip('sprint'); let a, b, w;
    if (s < J.v) { a = W; b = J; w = sm(W.v, J.v, s); } else if (s < R.v) { a = J; b = R; w = (s - J.v) / (R.v - J.v); } else { a = R; b = X; w = sm(7.3, 9.4, s); }
    const stride = a.v * a.T + (b.v * b.T - a.v * a.T) * w, before = m.phase;
    if (move) { m.phase = (m.phase + s * dt / stride) % 1; m.step = m.phase < before ? 1 : before < 0.5 && m.phase >= 0.5 ? 2 : 0; }
    m.name = w > 0.5 ? b.name : a.name;
    if (w < 0.999) { sample(a, m.phase * a.T, PA); if (w > 0.001) { sample(b, m.phase * b.T, PB); blend(PA, PB, w); } } else sample(b, m.phase * b.T, PA);
  }
  function air(p) { // by how fast you go up or down, so it always fits the height of the jump
    const v = p.lift ? -7 : p.vy || 0, t = m.t; let a, b, w;
    if (v > 0.5) { a = 'apex'; b = 'rise'; w = sm(0.5, 6, v); } else if (v > -8) { a = 'apex'; b = 'fall'; w = sm(0.5, -7, v); } else { a = 'fall'; b = 'fall_fast'; w = sm(-13, -21, v); }
    m.name = w > 0.5 ? b : a; sample(clip(a), t, PA, m.mirror); if (w > 0.001) { sample(clip(b), t, PB, m.mirror); blend(PA, PB, w); }
  }
  function make(p, dt, move) {
    const k = m.kind; m.step = 0;
    if (k === 'loco') gaits(dt, move); else if (k === 'air') air(p); else { const c = clip(k) || clip('idle'); m.name = k; sample(c, m.t, PA, k === 'skid' && m.mirror || other && k === 'jump_r'); }
  }

  // ---------- a leg: move its S.foot by (0, dy, 0) and turn it with the slope
  function leg(P, s, dy, px, pz) {
    const i = LEG[s], h = N4; let o = i * 3;
    const hx = P[0], hy = P[1], hz = P[2], hw = P[3]; turn(hx, hy, hz, hw, off[o], off[o + 1], off[o + 2]); const jx = V[0], jy = V[1], jz = V[2]; // hip, from the hips
    // thigh and shin in the axes of the body
    let a = i * 4, x = P[a], y = P[a + 1], z = P[a + 2], w = P[a + 3]; const tx = hw * x + hx * w + hy * z - hz * y, ty = hw * y - hx * z + hy * w + hz * x, tz = hw * z + hx * y - hy * x + hz * w, tw = hw * w - hx * x - hy * y - hz * z;
    a += 4; x = P[a]; y = P[a + 1]; z = P[a + 2]; w = P[a + 3]; const sx = tw * x + tx * w + ty * z - tz * y, sy = tw * y - tx * z + ty * w + tz * x, sz = tw * z + tx * y - ty * x + tz * w, sw = tw * w - tx * x - ty * y - tz * z;
    turn(tx, ty, tz, tw, off[o + 3], off[o + 4], off[o + 5]); const kx = V[0], ky = V[1], kz = V[2]; turn(sx, sy, sz, sw, off[o + 6], off[o + 7], off[o + 8]); const ax = V[0], ay = V[1], az = V[2];
    const ex = kx + ax, ey = ky + ay, ez = kz + az, fy = ey + dy, L1 = sqrt(kx * kx + ky * ky + kz * kz), L2 = sqrt(ax * ax + ay * ay + az * az), L0 = sqrt(ex * ex + ey * ey + ez * ez), L = clamp(sqrt(ex * ex + fy * fy + ez * ez), 0.2, (L1 + L2) * 0.998);
    // the knee: bend it more or less, about its own hinge (x of the shin)
    const b0 = acos(clamp((L1 * L1 + L2 * L2 - L0 * L0) / (2 * L1 * L2), -1, 1)), b1 = acos(clamp((L1 * L1 + L2 * L2 - L * L) / (2 * L1 * L2), -1, 1)), c0 = acos(clamp((L1 * L1 + L0 * L0 - L2 * L2) / (2 * L1 * L0), -1, 1)), c1 = acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1));
    const kd = b0 - b1, td = c1 - c0; mul(P, i + 1, sin(kd / 2), 0, 0, cos(kd / 2)); mul(P, i, -sin(td / 2), 0, 0, cos(td / 2));
    // then the whole leg to the new direction, in the axes of the hips
    let ux = ey * ez - ez * fy, uz = ex * fy - ey * ex, uw = ex * ex + ey * fy + ez * ez; let uy = ez * ex - ex * ez; const ul = L0 * sqrt(ex * ex + fy * fy + ez * ez); uw += ul; let n = sqrt(ux * ux + uy * uy + uz * uz + uw * uw); if (n < 1e-6) return; ux /= n; uy /= n; uz /= n; uw /= n;
    // body axes -> hips axes: conj(h) * u * h
    let qx = -hx * uw + hw * ux - hy * uz + hz * uy, qy = -hy * uw + hw * uy - hz * ux + hx * uz, qz = -hz * uw + hw * uz - hx * uy + hy * ux, qw = hw * uw + hx * ux + hy * uy + hz * uz;
    pre(P, i, qw * hx + qx * hw + qy * hz - qz * hy, qw * hy - qx * hz + qy * hw + qz * hx, qw * hz + qx * hy - qy * hx + qz * hw, qw * hw - qx * hx - qy * hy - qz * hz);
    // the S.foot keeps the direction it had, and lies on the slope
    a = i * 4; const A = P[a], B = P[a + 1], C = P[a + 2], D = P[a + 3]; const Tx = hw * A + hx * D + hy * C - hz * B, Ty = hw * B - hx * C + hy * D + hz * A, Tz = hw * C + hx * B - hy * A + hz * D, Tw = hw * D - hx * A - hy * B - hz * C;
    a += 4; const E = P[a], F = P[a + 1], G = P[a + 2], H = P[a + 3], Sx = Tw * E + Tx * H + Ty * G - Tz * F, Sy = Tw * F - Tx * G + Ty * H + Tz * E, Sz = Tw * G + Tx * F - Ty * E + Tz * H, Sw = Tw * H - Tx * E - Ty * F - Tz * G;
    a += 4; const f0 = P[a], f1 = P[a + 1], f2 = P[a + 2], f3 = P[a + 3]; const wx = sw * f0 + sx * f3 + sy * f2 - sz * f1, wy = sw * f1 - sx * f2 + sy * f3 + sz * f0, wz = sw * f2 + sx * f1 - sy * f0 + sz * f3, ww = sw * f3 - sx * f0 - sy * f1 - sz * f2; // where the S.foot looked
    const e = 0.5 * px, f = 0.5 * pz, k = 1 / sqrt(1 + e * e + f * f), lx = e * k, lz = f * k, lw = k; // a small turn: forward by px, over by pz
    const Wx = lw * wx + lx * ww - lz * wy, Wy = lw * wy - lx * wz + lz * wx, Wz = lw * wz + lx * wy + lz * ww, Ww = lw * ww - lx * wx - lz * wz;
    P[a] = Sw * Wx - Sx * Ww - Sy * Wz + Sz * Wy; P[a + 1] = Sw * Wy + Sx * Wz - Sy * Ww - Sz * Wx; P[a + 2] = Sw * Wz - Sx * Wy + Sy * Wx - Sz * Ww; P[a + 3] = Sw * Ww + Sx * Wx + Sy * Wy + Sz * Wz;
  }
  const spot = new Float64Array(3);
  function ankle(P, s) { // where the ball of the S.foot is, in the axes of the body
    const i = LEG[s]; let x = P[0], y = P[1], z = P[2], w = P[3], X = P[N4], Y = P[N4 + 1], Z = P[N4 + 2];
    for (let j = i; j < i + 4; j++) { const o = j * 3; turn(x, y, z, w, off[o], off[o + 1], off[o + 2]); X += V[0]; Y += V[1]; Z += V[2]; const a = P[j * 4], b = P[j * 4 + 1], c = P[j * 4 + 2], d = P[j * 4 + 3], q = w * a + x * d + y * c - z * b, r = w * b - x * c + y * d + z * a, u = w * c + x * b - y * a + z * d; w = w * d - x * a - y * b - z * c; x = q; y = r; z = u; }
    spot[0] = X; spot[1] = Y; spot[2] = Z;
  }
  const topOf = (g, x, z) => (g.kind === 'land' ? g.top(x, z) : g.kind === 'ramp' ? g.y0 + (g.y1 - g.y0) * clamp(((x - g.cx) * g.ux + (z - g.cz) * g.uz) / (2 * g.lhz) + 0.5, 0, 1) : g.cy);

  m.update = (p, dt, t, extra = NONE) => {
    if (!has('idle')) return;
    dt = clamp(dt, 0, 0.1); const move = dt > 0;
    const X = extra.x ?? p.x ?? 0, y = extra.y ?? p.y ?? 0, Z = extra.z ?? p.z ?? 0; if (S.y0 === S.y0 && abs(X - S.x0) + abs(y - S.y0) + abs(Z - S.z0) > 3) { first = true; S.step = S.drop = S.dropV = 0; ground = !!p.ground; } // somewhere else at once: no flowing from there
    const g = p.ground || null, vx = (p.vx || 0) - (extra.gx || 0), vz = (p.vz || 0) - (extra.gz || 0), yaw = extra.yaw ?? p.yaw ?? 0;
    const v = hypot(vx, vz); S.foot = max(v, S.foot - dt * 26); S.sp += (v - S.sp) * (first ? 1 : 1 - exp(-dt * 26));
    const cut = first; S.air0 = S.airT; S.airT = g ? 0 : S.airT + dt; // how long the flight was
    const kind = m.kind, chosen = choose(p, dt, extra, !!g, v), fresh = chosen || taught;
    if (!chosen && move) m.t += dt;
    make(p, dt, move);
    // the change: remember how far the old pose was from the new one, and how fast it was going; that fades away
    if (first) { gx.fill(0); gv.fill(0); S.upL = S.upR = 0; }
    else if (fresh && (m.kind !== kind || m.kind !== 'loco' || taught)) {
      taught = false; S.fade = extra.fade ?? way.fade[m.kind] ?? FADE[m.kind] ?? 0.18; if (kind === 'flip' || kind === 'tumble') S.fade = max(S.fade, 0.12);
      if (S.reach > 0.01 && (m.kind === 'dive' || m.kind === 'wall_kick') && has('reach')) { sample(clips.reach, t, PC); for (const a of ARM) { blend(was, PC, S.reach, a, a + 6); blend(last, PC, S.reach, a, a + 6); } S.reach = 0; } // OWN MOVES: hands that were at a wall flow along with the change; two pulls at one arm made it snap over
      const r = 1 / max(S.dt1, 1 / 120); for (let i = 0; i < N; i++) { gap(was, PA, i, gx, i * 3); gap(was, last, i, gv, i * 3); let s = 0; for (let e = i * 3; e < i * 3 + 3; e++) { gv[e] *= r; s += gv[e] * gv[e]; } if (s > 100) { s = 10 / sqrt(s); for (let e = i * 3; e < i * 3 + 3; e++) gv[e] *= s; } }
      for (let e = 0; e < 3; e++) { gx[N3 + e] = was[N4 + e] - PA[N4 + e]; gv[N3 + e] = clamp((was[N4 + e] - last[N4 + e]) * r, -2, 2); }
    }
    if (move) { const y = 4.6 / S.fade, e = exp(-y * dt); for (let i = 0; i < N3 + 3; i++) { const j = gv[i] + gx[i] * y; gx[i] = e * (gx[i] + j * dt); gv[i] = e * (gv[i] - j * y * dt); } }
    for (let i = 0; i < N; i++) { const o = i * 3, x = gx[o], y = gx[o + 1], z = gx[o + 2], a = sqrt(x * x + y * y + z * z); if (a > 1e-4) { const s = sin(a / 2) / a; pre(PA, i, x * s, y * s, z * s, cos(a / 2)); } }
    for (let e = 0; e < 3; e++) PA[N4 + e] += gx[N3 + e];
    if (move) { last.set(was); was.set(PA); S.dt1 = dt; first = false; }

    // ---------- on top: things that depend on where you are and where you go
    const P = now; P.set(PA); const forced = !!extra.anim, running = !forced && m.kind === 'loco', e8 = 1 - exp(-dt * 9), e14 = 1 - exp(-dt * 14);
    let om = 0, jump = 0; if (move) { jump = S.yaw0 !== S.yaw0 || cut ? 0 : wrap(yaw - S.yaw0); om = clamp(jump / dt, -9, 9); S.yaw0 = yaw; }
    // a wall jump or a dive turns the runner in one step: the body needs a moment for it. And on a wall the back is to the wall, whatever the stick says
    if (move) { if (abs(jump) > max(0.35, dt * 48)) { S.turn = wrap(S.turn - jump); om = 0; } const to = m.kind === 'wall_slide' && !forced && (p.wnx || p.wnz) ? wrap(atan2(p.wnx, p.wnz) - yaw) : 0; S.turn = wrap(S.turn + wrap(to - S.turn) * (1 - exp(-dt * 17))); }
    if (abs(S.turn) > 0.004) { const a = sin(S.turn / 2), b = cos(S.turn / 2); turn(0, a, 0, b, P[N4], P[N4 + 1], P[N4 + 2]); P[N4] = V[0]; P[N4 + 2] = V[2]; pre(P, HIPS, 0, a, 0, b); }
    const acc = move ? clamp((v - S.v0) / dt, -60, 60) : 0; S.v0 = v;
    // arms that reach for a wall while you still go up along it
    if (move) { S.reach += ((!forced && !g && p.wallT > 0 && !p.dive && !p.sinking && m.kind !== 'wall_kick' && p.vy > -1 ? 1 : 0) - S.reach) * e14; S.hold += ((forced ? 0 : extra.umbrella || 0) - S.hold) * e14; }
    if (S.reach > 0.01 && has('reach')) { sample(clips.reach, t, PC); for (const a of ARM) blend(P, PC, S.reach, a, a + 6); }
    if (S.hold > 0.01 && m.kind !== 'glide' && m.kind !== 'glide_open') { sample(clip('glide'), t, PC); blend(P, PC, S.hold, ARM[1], ARM[1] + 6); }
    // lean into the bend and into the speed
    if (move) {
      S.lean += ((running ? clamp(-om * v * 0.0065 * way.lean, -0.36, 0.36) : m.kind === 'glide' ? clamp(-om * 0.10, -0.4, 0.4) : 0) - S.lean) * e8;
      S.pitch += ((running ? clamp(acc * 0.006 * way.brake, -0.2, 0.24) : 0) - S.pitch) * e8;
    }
    let up = S.pitch, over = S.lean;
    if (m.kind === 'dive') up += clamp(-(p.vy || 0) * 0.045, -0.42, way.nose) * sm(0.05, 0.25, m.t); // the body follows its path through the air
    if (up || over) {
      euler(up, 0, over); const c = m.kind === 'dive' ? 0.46 : m.kind === 'glide' ? 1.7 : 0; turn(Q[0], Q[1], Q[2], Q[3], P[N4], P[N4 + 1] - c, P[N4 + 2]); P[N4] = V[0]; P[N4 + 1] = V[1] + c; P[N4 + 2] = V[2]; pre(P, HIPS, Q[0], Q[1], Q[2], Q[3]);
      if (m.kind !== 'dive') { euler(-up * 0.5, 0, -over * 0.6); mul(P, NECK, Q[0], Q[1], Q[2], Q[3]); }
    }
    if (m.kind === 'hang' && p.vine) { // the body hangs in line with the rope: it turns about the hands, over the x axis of the world
      const a = p.sway || 0, co = cos(yaw), si = sin(yaw), s = sin(a / 2); Q[0] = co * s; Q[1] = 0; Q[2] = si * s; Q[3] = cos(a / 2); turn(Q[0], 0, Q[2], Q[3], P[N4], P[N4 + 1] - 1, P[N4 + 2]); P[N4] = V[0]; P[N4 + 1] = V[1] + 1; P[N4 + 2] = V[2]; pre(P, HIPS, Q[0], 0, Q[2], Q[3]);
    }
    // the head: where you go, a little before the body; or a point
    let hy = 0, hp = 0;
    if (extra.look) { const dx = extra.look[0] - X, dz = extra.look[2] - Z, d = hypot(dx, dz); hy = clamp(wrap(atan2(dx, dz) - yaw), -1.1, 1.1); hp = clamp(-atan2(extra.look[1] - y - 1.4, d), -0.5, 0.5); }
    else if (extra.feel?.at && !forced && (m.kind === 'idle' || m.kind === 'loco' || m.kind === 'land_soft')) { const q = extra.feel.at, dx = q.x - X, dz = q.z - Z, w = v > 4 ? 0.55 : 0.72; hy = clamp(wrap(atan2(dx, dz) - yaw) * w, -0.95, 0.95); hp = clamp(-atan2(q.y - y - 1.4, hypot(dx, dz)) * w, -0.45, 0.4); } // the eyes do the rest
    else if (!forced && m.kind !== 'idle_look' && v > 1) hy = clamp(wrap(atan2(vx, vz) - yaw) * 0.6 + om * 0.07, -0.75, 0.75) * (m.kind === 'loco' || m.kind === 'air' || m.kind === 'glide' || m.kind === 'slide' ? 1 : 0);
    if (move) { S.hy += (hy - S.hy) * e8; S.hp += (hp - S.hp) * e8; }
    if (abs(S.hy) + abs(S.hp) > 1e-3) for (let i = 0; i < 3; i++) { const k = i === 0 ? 0.2 : 0.4; euler(S.hp * k, S.hy * k, 0); pre(P, i === 0 ? CHEST : i === 1 ? NECK : HEAD, Q[0], Q[1], Q[2], Q[3]); }
    // ---------- feet: a landing goes through the knees, a step is not a jerk, and a slope is under both soles
    const k_ = m.kind, legs = g && !forced && (running || k_ === 'idle' || k_ === 'idle_look' || k_ === 'skid' || k_ === 'land_soft' || k_ === 'land_hard' || k_ === 'rail'), flat = g && !forced && (k_ === 'slide' || k_ === 'belly' || k_ === 'roll' || k_ === 'getup');
    if (move) {
      const hard = g && (g.kind === 'box' || g.kind === 'cyl' || g !== g0) && ground && S.y0 === S.y0, d = hard ? y - S.y0 - ((g.cy || 0) - (g.py || 0)) : 0;
      if (abs(d) > 0.05 && abs(d) < 0.7) S.step = clamp(S.step - d, -0.34, 0.34); S.step *= exp(-dt * (g ? 11 : 30));
      const k = way.k, c = way.c; for (let i = 0, h = dt / 2; i < 2; i++) { S.dropV += (-k * S.drop - c * S.dropV) * h; S.drop += S.dropV * h; } S.drop = clamp(S.drop, -0.3, 0.05); S.x0 = X; S.y0 = y; S.z0 = Z; g0 = g; // a spring that swings back a little
      S.on += ((legs ? 1 : 0) - S.on) * (1 - exp(-dt * 18)); S.flat += ((flat ? 1 : 0) - S.flat) * (1 - exp(-dt * 16));
    }
    let dl = 0, dr = 0, low = 0, sx = 0, sz = 0;
    if ((legs || flat) && !extra.still && (g.kind === 'land' && g.top || g.kind === 'ramp') && abs(topOf(g, X, Z) - y) < 0.4) {
      const co = cos(yaw), si = sin(yaw), f = topOf(g, X + si * 0.3, Z + co * 0.3), b = topOf(g, X - si * 0.3, Z - co * 0.3), q = topOf(g, X + co * 0.2, Z - si * 0.2), r = topOf(g, X - co * 0.2, Z + si * 0.2); sx = clamp(-(f - b) / 0.6, -0.8, 0.8); sz = clamp((q - r) / 0.4, -0.6, 0.6);
      if (legs) { ankle(P, 0); const lx = spot[0], lz = spot[2]; ankle(P, 1); const rx = spot[0], rz = spot[2]; dl = clamp(topOf(g, X + lx * co + lz * si, Z - lx * si + lz * co) - y, -0.32, 0.32); dr = clamp(topOf(g, X + rx * co + rz * si, Z - rx * si + rz * co) - y, -0.32, 0.32); low = min(dl, dr, 0) * 0.85; }
    } else if (legs && !extra.still) { ankle(P, 0); dl = max(0, -0.004 - spot[1]); ankle(P, 1); dr = max(0, -0.004 - spot[1]); } // halfway between two movements a foot can come under the floor: not here
    if (move) { const k = 1 - exp(-dt * 16); S.down += (low - S.down) * k; S.slope += (sx - S.slope) * k; S.side += (sz - S.side) * k; }
    if (S.flat > 0.02) { // lying down: the whole body follows the slope, and nothing goes through the floor on the way there
      let a = 1; for (let s = 0; s < 2; s++) { ankle(P, s); a = min(a, spot[1]); } const y0 = m.kind === 'slide' ? 0.045 : 0.02; if (flat && a < y0) P[N4 + 1] += y0 - a;
      if (abs(S.slope) + abs(S.side) > 0.01) { euler(atan2(S.slope, 1) * S.flat, 0, atan2(S.side, 1) * S.flat); turn(Q[0], Q[1], Q[2], Q[3], P[N4], P[N4 + 1], P[N4 + 2]); P[N4] = V[0]; P[N4 + 1] = V[1]; P[N4 + 2] = V[2]; pre(P, HIPS, Q[0], Q[1], Q[2], Q[3]); }
    }
    // OWN MOVES: getting up out of a slide the knee bends, a little more every picture, so that the foot stays out of the floor; and it stretches again just as slowly, also when you jump halfway
    if (S.flat > 0.02 && running || S.upL + S.upR > 0) for (let s = 0; s < 2; s++) { ankle(P, s); const u = S.flat > 0.02 && running ? clamp(0.05 - spot[1], 0, 0.3) : 0, was = s ? S.upR : S.upL, k = move ? clamp(u, max(0, was - 2.4 * dt), was + 1.5 * dt) : was; if (s) S.upR = k; else S.upL = k; if (k > 0.002) leg(P, s, k, 0, 0); }
    const sink = (S.drop + S.step + S.down) * (forced ? 0 : 1);
    if (!forced && S.on > 0.02 && (abs(sink) > 5e-4 || dl || dr)) {
      const h = clamp(sink, -0.36, 0.12); P[N4 + 1] += h * S.on; leg(P, 0, (dl - h) * S.on, S.slope * S.on, S.side * S.on); leg(P, 1, (dr - h) * S.on, S.slope * S.on, S.side * S.on);
      euler(max(0, -S.drop) * 1.1 - S.slope * 0.22 * S.on, 0, 0); mul(P, SPINE, Q[0], Q[1], Q[2], Q[3]);
    }
    for (let i = 0; i < tune.length; i++) { const q = tune[i]; mul(P, q[0], q[1], q[2], q[3], q[4]); }
    for (let i = 0; i < N; i++) { const b = node[i]; if (b) b.quaternion.set(P[i * 4], P[i * 4 + 1], P[i * 4 + 2], P[i * 4 + 3]); }
    if (node[0]) node[0].position.set(P[N4], P[N4 + 1], P[N4 + 2]);
    // ---------- the face
    const k = m.name; m.face = extra.face !== undefined ? extra.face : p.stun > 0 ? 'dizzy' : k === 'sad' ? 'sad' : k === 'fall_fast' || k === 'hit' ? 'wow' : k === 'sprint' ? 'firm' : k === 'land_hard' ? 'squeeze' : k === 'wall_kick' || k === 'mantle' || k === 'gong' || k === 'dive' ? 'angry' : k.startsWith('dance') || k === 'cheer' || k === 'laugh' || k === 'wave' || k === 'flip' || k === 'spring' || k.startsWith('glide') || k === 'rail' || k === 'hang' || k.startsWith('victory') ? 'happy' : null;
    ground = !!g; S.vy0 = p.vy || 0; S.kick0 = p.kick || 0; S.climb0 = p.mantle || 0; S.belly0 = p.belly || 0;
  };
  return m;
}
const NONE = {};

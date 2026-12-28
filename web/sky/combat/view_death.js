// How a beaten one goes, by what beat it: cut, struck by lightning, burnt, frozen, blown away, pressed down, taken by the shade
// or carried off by water. First a moment of standing still, then the movement (small ones .6 to .9 s, a leader or a big one
// longer), then the body dissolves in the way of that element (three numbers in the paint of the body: echo/beasts/_skin.js).
// It has its own clock and its own place, so it goes on while you fight the others, also when the next fight begins.
// The rules only say: death, by what, which way, how hard. Nothing here is ever read back. Never blood.
//   start(event, { B, shown, F, small, h })   settle(dt) places them   draw(dt)   over(e)   keep(B, done) -> it is still going, done() comes later
// Below: tossed(), the same family of movements for one that is thrown, lies on its side and gets up again.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { CH } from '../echo/beasts/_move.js';
import { trace } from './rt_space.js';
import { thinFor } from './view_inside.js';

const { sin, cos, PI, min, max, abs, exp, random, sign, atan2, floor: whole } = Math, TAU = PI * 2;
const C = Object.fromEntries(CH.map((k, i) => [k, i])), V = () => new T.Vector3();
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, part = (x, a, b) => clamp((x - a) / (b - a)), out = x => 1 - (1 - clamp(x)) ** 3;
const SIDED = new Set(['taily', 'hr', 'hy', 'lean', 'roll', 'twist', 'spin'].map(k => C[k]));
const bounce = (t, at, size = 1) => t > at ? size * exp(-(t - at) * 12) * abs(sin((t - at) * 17)) : 0;

// far: metres it is carried · drop: when (part of the movement) its legs give way · gone: when the dissolving begins (part of the movement, over 1 = it lies there first)
// melt: seconds that takes · grain, share, rim, way: how it dissolves · edge: colour of the rim · mote: colour of the small lights that rise from it
export const DEATHS = {
  blade:     { far: .85, drop: .22, gone: 1.14, melt: .4,  grain: 9,  share: .42, rim: .1,  way: 'cut',  edge: 0xfff0b8, mote: 0xffe2a0 },
  lightning: { far: .16, drop: .5,  gone: 1.16, melt: .34, grain: 13, share: .8,  rim: .12, way: 'any',  edge: 0x8fe0ff, mote: 0x7fd4ff },
  fire:      { far: .2,  drop: .34, gone: .74,  melt: .62, grain: 10, share: .5,  rim: .17, way: 'down', edge: 0xff8a2a, mote: 0xffa640 },
  ice:       { far: 0,   drop: 9,   gone: 1,    melt: .15, grain: -5, share: .95, rim: .1,  way: 'any',  edge: 0xf2feff, mote: 0xc9f4ff },
  wind:      { far: 2.3, drop: .55, gone: .8,   melt: .5,  grain: 6,  share: .4,  rim: .13, way: 'blow', edge: 0xc9fff0, mote: 0x9dffe4 },
  gravity:   { far: 0,   drop: 9,   gone: .96,  melt: .3,  grain: 11, share: .3,  rim: .2,  way: 'down', edge: 0xff9df6, mote: 0xe58cff },
  shadow:    { far: 0,   drop: .12, gone: .6,   melt: .62, grain: 7,  share: .45, rim: .18, way: 'up',   edge: 0xb68bff, mote: 0x9a6bf0 },
  water:     { far: 1.25, drop: .55, gone: 1.06, melt: .46, grain: 6, share: .4,  rim: .15, way: 'down', edge: 0xc6f8ff, mote: 0x9beaff },
};
const BY = { physical: 'blade', poison: 'shadow' };
export const styleOf = e => DEATHS[e.element] ? e.element : BY[e.element] || 'blade';
// How long the movement is. h: height in the world in metres.
export const moveOf = (h, e = {}) => e.boss ? 1.9 : clamp(.6 + (h - .5) * .5, .6, .9) * (e.leads ? 1.45 : 1);
export function planOf(style, h, e = {}) {
  const d = moveOf(h, e), S = DEATHS[style], long = e.boss ? 1.7 : e.leads ? 1.35 : 1, gone = d * S.gone;
  return { d, gone, melt: S.melt * long, end: gone + S.melt * long };
}

// It lies over on its side: its middle comes down with it, or it would lie on air.
function over(A, form, deg) { A[C.roll] += deg; A[C.up] -= max(0, .42 - .82 * (form.r || .3) / (form.size || 1)) * abs(sin(deg * PI / 180)); }
// When it comes to the ground, for every element: part of the movement, from and to. Who flies or hangs in the air falls the whole way.
const LAND = { blade: [.4, .66], lightning: [.52, .72], fire: [.4, .85], ice: [.74, 1], wind: [.5, .76], gravity: [.08, .5], water: [.5, .84] };
const legs = (A, v) => { A[C.fly] += v; A[C.fry] += v; A[C.hly] += v; A[C.hry] += v; };

export function createDeaths({ ink, floor, camera, kit }) {
  const list = [], ax = V(), ay = V(), az = V(), a = V(), b = V(), c = V(), d = V(), v = V(), tint = new T.Color();
  let age = 0, low = false, reduced = false;
  const ground = (x, y, z) => { const g = floor(x, z, y); return Number.isFinite(g) && abs(g - y) < 1.2 ? g : y; };

  function start(e, { B, shown, F, h, small, rest = null }) {
    const E = e.to, form = B.body?.form; if (!form) return null;
    const style = styleOf(e), S = DEATHS[style], plan = planOf(style, h, E.boss ? { boss: true } : e), force = clamp(e.force ?? .6), yaw = Number.isFinite(e.yaw) ? e.yaw : E.yaw + PI;
    const hard = e.heavy || e.combo === 3, far = S.far * (.45 + .55 * small) * (style === 'blade' ? .5 + .5 * force + (hard ? .3 : 0) : 1) * (E.boss ? .3 : 1);
    const here = { x: E.x, y: E.y, z: E.z }, to = far > .05 && F ? trace(F, here, yaw, far) : here, look = B.root.rotation.y, lx = sin(yaw - look), lz = cos(yaw - look);
    const side = e.combo === 1 ? 1 : e.combo === 2 ? -1 : abs(lx) > .25 ? -sign(lx) : random() < .5 ? -1 : 1;
    const r = { e, E, B, form, style, S, ...plan, h, small, force, hard, side, lx, lz, look, yaw, from: shown.clone(), to: V().set(to.x, to.y, to.z), t: 0, still: e.last ? .11 : .07, hush: e.last ? .26 : 0, was: B.touch, did: new Set(), beat: 0, n: 0, gap: 0, sunk: 0,
      rest, paint: B.body.mat.eb, unit: max(.2, form.size * B.size), veil: E.id === 'echo' ? .74 : 1, done: null, seed: random() * 50, bones: form.rig.n, cut: random() * .5 + .25 };
    const U = B.body.mat.eb, tall = 1 / max(.1, form.h), n = c;
    switch (S.way) { // which way the dissolving runs through the shape at rest; 0 goes first
      case 'cut': n.set(-r.side * .75, e.combo === 3 ? .15 : .8, .2).normalize().multiplyScalar(tall * 1.25); U.ebEndA.value.set(n.x, n.y, n.z, -n.y * form.h * .5); break;
      case 'down': U.ebEndA.value.set(0, -tall, 0, 1); break;
      case 'up': U.ebEndA.value.set(0, tall, 0, 0); break;
      case 'blow': U.ebEndA.value.set(-lx * tall * .7, .1 * tall, -lz * tall * .7, .45); break;
      default: U.ebEndA.value.set(0, 0, 0, 0);
    }
    U.ebEnd.value.set(0, S.grain / max(.35, form.h), S.share, S.rim); tint.setHex(S.edge); U.ebEndC.value.set(tint.r * 1.25, tint.g * 1.25, tint.b * 1.25, S.way === 'cut' ? -1 : 1);
    // The clock of this one body.
    delete B.tick; const tick = B.tick; B.tick = (dt, near, simple) => tick.call(B, dt * r.rate, near, simple); r.rate = .03;
    B.touch = (M, dt, mood) => pose(r, M, mood);
    B.lookAt(null).walk(0).glow(0);
    list.push(r); first(r); return r;
  }
  // The body is let go: everything as it was, for whoever gets it next.
  function free(r) {
    const { B } = r, U = B.body?.mat.eb; if (U) U.ebEnd.value.x = 0;
    B.white = 0; B.flash = 0; B.ink?.(); B.fade(0); delete B.tick; if (r.was) B.touch = r.was; else delete B.touch;
    const d = r.done; r.done = null; d?.();
  }

  // ------------------------------------------------ the body, laid over the way it lies down of its own kind
  function pose(r, M, mood) {
    const A = M.act, { small, side, lx, lz, form, t } = r, u = t / r.d, k = reduced ? .35 : 1, m = 1 / r.unit, q = age;
    const push = (x, w) => { A[C.pitch] += lz * x * w; A[C.lean] -= lx * x * w; A[C.hp] -= abs(lz) * x * .5 * w; A[C.hr] += lx * x * .6 * w; }; // gives way along the blow
    if (r.still > 0) { // the blow has just landed: bent by it, and shaking
      const j = (r.n++ % 2 ? 1 : -1) * .02 * m * k; A[C.side] += lz * j; A[C.fwd] += lx * j; push(16, 1); A[C.sq] -= .1; A[C.wide] += 1; A[C.lid] = 0; A[C.open] += .7;
      return 'worried';
    }
    const shut = part(u, .45, .75);
    switch (r.style) {
      case 'blade': {
        const air = sin(PI * part(u, 0, .52)), lie = part(u, .3, .6) ** 2, slam = bounce(u, .6, 1);
        if (r.hard) { // straight into it: over backwards, small ones all the way round
          const way = abs(lz) > .5 ? sign(lz) : 0, round = small > .72 && r.force > .5 && way;
          A[C.tip] += (round ? 360 * way * smooth(part(u, 0, .58)) : 44 * lz * air) * (reduced && round ? 0 : 1);
        } else A[C.spin] -= side * (small > .72 ? 360 : small > .5 ? 200 : 100) * out(u / .62) * (reduced ? .2 : 1); // it turns along with the cut
        A[C.up] += (.34 * small * (.5 + .5 * r.force) * air + .1 * small * slam) * m * k; legs(A, .1 * air);
        push(20, exp(-u * 5)); over(A, form, side * (62 + 24 * small) * lie); A[C.sq] -= .14 * bounce(u, .6); A[C.tail] += 40 * air; A[C.ear] -= 40 * air; A[C.as] += 50 * air; A[C.w] += 40 * air - 16 * lie;
        break;
      }
      case 'lightning': {
        const on = u < .52 ? 1 : 0, lie = part(u, .52, .72) ** 2, j = on * k, w = exp(-abs(u - .92) * 26) + .7 * exp(-abs(u - 1.08) * 30); // and twitches twice when it lies there
        A[C.up] += .13 * m * j * small * smooth(u / .1); A[C.sq] += .13 * on; A[C.pitch] -= 9 * on; A[C.np] -= 20 * on; A[C.w] += 46 * on; A[C.as] += 62 * on; A[C.ap] += 24 * on; A[C.tail] += 40 * on; A[C.tailc] -= 14 * on; A[C.ear] += 44 * on; A[C.earo] += 18 * on; A[C.open] += .8 * on; legs(A, .05 * on);
        A[C.twist] += (11 * sin(q * 83) * j) + 9 * w * k; A[C.lean] += 7 * sin(q * 97 + 1) * j; A[C.hy] += 13 * sin(q * 71) * j; A[C.hr] += 11 * sin(q * 89) * j + 12 * w * k; A[C.x] += .035 * sin(q * 101) * j; A[C.up] += .03 * w * m * k;
        if (on) A[C.wide] += 1; over(A, form, side * 80 * lie); A[C.sq] -= .16 * bounce(u, .72);
        break;
      }
      case 'fire': {
        const hop = abs(sin(PI * part(u, 0, .4) * 2)) * (1 - part(u, .3, .42)), sink = smooth(part(u, .36, 1));
        A[C.up] += .2 * small * hop * m * k; A[C.hy] += 26 * sin(q * 24) * (1 - sink) * k; A[C.tail] += 46 * (1 - sink); A[C.taily] += 40 * sin(q * 21) * (1 - sink) * k; A[C.as] += 40 * (1 - sink); A[C.ear] -= 30 * (1 - sink); A[C.wide] += .8 * (1 - part(u, .3, .45));
        A[C.pitch] += 13 * sink; A[C.lean] += side * 9 * sink; A[C.sq] -= .3 * sink; A[C.y] -= .07 * sink; A[C.hp] += 16 * sink; A[C.w] -= 24 * sink; A[C.tail] -= 26 * sink;
        break;
      }
      case 'ice': { // it stands as it stood; only a shiver, a small tilt, and two cracks run through it
        const f = smooth(part(u, 0, .14)), cr = exp(-abs(u - .58) * 40) + exp(-abs(u - .8) * 40);
        push(9, 1 - f * .4); A[C.lean] += side * 7 * smooth(part(u, .5, 1)) + 1.6 * sin(q * 90) * (1 - f) * k + 2 * cr * k; A[C.sq] += .04 * f; A[C.x] += .02 * cr * k; A[C.open] += .4; A[C.lid] = 0; A[C.wide] += .7;
        return 'worried';
      }
      case 'wind': {
        const fly = part(u, 0, .72), air = sin(PI * fly), lie = part(u, .5, .74) ** 2, land = bounce(u, .74, 1);
        A[C.up] += (.95 * small + .25) * m * air * k * (r.E.boss ? .4 : 1) + .12 * land * m * small * k; A[C.spin] += side * (small > .6 ? 720 : 360) * out(u / .8) * (reduced ? .1 : 1); A[C.tip] += (abs(lz) > .5 ? sign(lz) : 1) * (small > .6 ? 360 : 0) * smooth(fly) * (reduced ? 0 : 1);
        legs(A, .12 * air); A[C.as] += 70 * air; A[C.w] += 60 * air; A[C.ear] -= 60 * air; A[C.tail] += 30 * air; A[C.taily] += 40 * sin(q * 18) * air * k; A[C.open] += .6 * air; if (u < .5) A[C.wide] += .8;
        over(A, form, side * 82 * lie); A[C.sq] -= .14 * land;
        break;
      }
      case 'gravity': {
        const press = part(u, .06, .5) ** 2, flat = part(u, .62, .96) ** 3, j = sin(q * 70) * (1 - flat) * k;
        A[C.sq] -= .46 * press + .34 * flat; A[C.hp] += 26 * press; A[C.np] += 16 * press; A[C.ear] -= 46 * press; A[C.w] -= 40 * press; A[C.as] += 34 * press; A[C.tail] -= 26 * press; A[C.fly] += 0; A[C.lean] += 3.4 * j; A[C.x] += .012 * j; A[C.wide] += .9 * (1 - part(u, .4, .7)); A[C.hr] += side * 14 * press;
        if (u < .5) A[C.lid] = 0; else A[C.lid] = max(A[C.lid], part(u, .5, .7));
        return 'worried';
      }
      case 'shadow': {
        const hold = smooth(u / .2), down = part(u, .24, 1.45) ** 1.5;
        A[C.up] -= 1.02 * (form.h / form.size) * down; A[C.twist] += side * 26 * down * k; A[C.lean] += 5 * sin(q * 13) * hold * (1 - down) * k; A[C.ap] += 66 * hold * (1 - down * .5); A[C.np] -= 22 * hold; A[C.hp] -= 14 * hold; A[C.w] += 40 * hold * (1 - down); A[C.ear] -= 30 * hold; A[C.open] += .5 * hold * (1 - down); A[C.sq] += .06 * down;
        if (u < .4) A[C.wide] += .8;
        break;
      }
      case 'water': {
        const ride = part(u, .02, .7), air = sin(PI * ride), lie = part(u, .56, .84), soft = bounce(u, .84, .5);
        A[C.up] += (.26 * small + .06) * m * air * k; A[C.lean] += 15 * sin(q * 11) * air * k; A[C.pitch] += lz * 20 * air; A[C.spin] += side * 70 * smooth(ride) * k; A[C.as] += 60 * air; A[C.w] += 26 * air; A[C.tail] += 24 * air; A[C.taily] += 34 * sin(q * 12) * air * k; A[C.hr] += 16 * sin(q * 11 + 1) * air * k; legs(A, .06 * air);
        over(A, form, side * 76 * smooth(lie)); A[C.sq] -= .1 * soft + .16 * part(t, r.gone, r.end); if (u < .4) A[C.wide] += .6;
        break;
      }
    }
    if (r.rest && r.S.far > .1) { const w = smooth(part(u, .62, 1)); for (const [i, v] of r.rest) A[i] += v * w * (SIDED.has(i) ? side : 1); } // and lies in its own way
    A[C.lid] = max(A[C.lid], shut); if (shut > .5) A[C.wide] = 0; A[C.open] = clamp(A[C.open], 0, 1.1) * (1 - .8 * shut);
    return shut > .3 ? 'closed' : 'worried';
  }

  // ------------------------------------------------ its colour while it goes. -> [colour, how much]
  const FROST = 0xbfeeff, CHAR = 0x2b1512, GLOW = 0xff7a24, DEEP = 0x1d0f3d, SOAK = 0x2f9fd8, HEAVY = 0x7a2f9a, SPARK = 0xe9fbff, NIGHT = 0x10213f, shade = [0xffffff, 0];
  function colour(r) {
    const u = r.t / r.d, s = shade; s[0] = 0xffffff; s[1] = 0;
    if (r.still > 0) { s[1] = reduced ? .2 : .55; if (r.style !== 'blade') s[0] = r.S.edge; return s; }
    switch (r.style) {
      case 'blade': s[1] = .5 * exp(-r.t * 22); break;
      case 'lightning': if (u < .52) { const on = !reduced && (u < .07 || u > .27 && u < .33); s[0] = on ? SPARK : NIGHT; s[1] = reduced ? .4 : on ? .74 : .66; } // two flashes, never a flicker
         else { s[0] = NIGHT; s[1] = .42 * exp(-(u - .52) * 2.4); } break;
      case 'fire': if (u < .4) { s[0] = GLOW; s[1] = .5 * smooth(u / .16) + (reduced ? 0 : .1 * sin(age * 40)); } else { s[0] = CHAR; s[1] = .62 + .28 * smooth((u - .4) / .3); } break;
      case 'ice': s[0] = FROST; s[1] = .66 * out(u / .22); break;
      case 'wind': s[0] = 0xd7fff4; s[1] = .16 * smooth(u); break;
      case 'gravity': s[0] = HEAVY; s[1] = .52 * smooth(u / .7); break;
      case 'shadow': s[0] = DEEP; s[1] = .8 * smooth(u / .5); break;
      case 'water': s[0] = SOAK; s[1] = .3 * smooth(u / .2) + .2 * part(r.t, r.gone, r.end); break;
    }
    return s;
  }

  // ------------------------------------------------ what happens around it
  const joint = (r, i, o) => r.B.body.mesh.localToWorld(o.fromArray(r.B.body.move.gp, i * 3));
  const any = (r, o) => joint(r, whole(random() * r.bones), o).addScaledVector(v.set(random() - .5, random() - .5, random() - .5), r.h * .4);
  const once = (r, name, when) => { if (!when || r.did.has(name)) return false; r.did.add(name); return true; };
  function every(r, dt, gap) { r.beat -= dt; if (r.beat > 0) return false; r.beat = gap * (low || reduced ? 2.2 : 1); return true; }
  const base = (r, o, y = .05) => { const p = r.B.root.position; return o.set(p.x, ground(p.x, r.to.y, p.z) + y, p.z); };
  function dot(at, rad, col, o, far = .1) { for (let i = 0; i < 8; i++) { const g = i * TAU / 8, h = g + TAU / 8; a.copy(at).addScaledVector(ax, cos(g) * rad).addScaledVector(ay, sin(g) * rad); b.copy(at).addScaledVector(ax, cos(h) * rad).addScaledVector(ay, sin(h) * rad); ink.quad(at, at, b, a, col, o, o * far); } }
  function burst(r, kind, n, col, edge, size, speed, up, g, life) { for (let i = 0, N = Math.ceil(n * (reduced ? .4 : low ? .6 : 1)); i < N; i++) { any(r, a); const h = random() * TAU, s = speed * (.5 + random() * .8); kit.bit(kind, a, b.set(sin(h) * s, up * (.4 + random() * .9), cos(h) * s), i % 3 ? col : edge, i % 3 ? edge : col, size * (.6 + random() * .8), life * (.7 + random() * .6), g); } }

  function first(r) {
    base(r, d);
    if (r.style === 'ice') { for (let i = 0; i < (reduced ? 2 : 5); i++) { const h = i * TAU / 5; kit.puff(a.set(d.x + sin(h) * r.h * .3, d.y + .1, d.z + cos(h) * r.h * .3), b.set(sin(h) * .8, .3, cos(h) * .8), 0xe6fbff, .22 * r.h + .1, .5); } }
    if (r.style === 'fire') burst(r, 'plant', 12, 0xff6a1c, 0xffd65a, .15, .9, 1, -5, .5);
    if (r.style === 'water') burst(r, 'water', 14, 0x49c8ff, 0xe6fcff, .1, 2.2, 2, 10, .6);
  }
  function around(r, dt) {
    const { h, S } = r, t = r.t, u = t / r.d, k = reduced ? .5 : 1; base(r, d);
    switch (r.style) {
      case 'blade':
        if (once(r, 'land', u > .6)) thud(r, 0xe9d6b4, 1);
        break;
      case 'lightning': {
        if (u < .56) { // over its whole outline, from joint to joint, and now and then into the ground
          for (let i = 0, n = low || reduced ? 3 : 7; i < n; i++) { const s = whole(age * 14) * 7 + i * 13 + r.seed; joint(r, whole(abs(sin(s * 1.7)) * r.bones) % r.bones, a); joint(r, whole(abs(sin(s * 2.9 + 1)) * r.bones) % r.bones, b); b.addScaledVector(v.copy(camera.position).sub(b).normalize(), .1); a.addScaledVector(v, .1); if (i === 2) b.set(d.x + sin(s) * h * .8, d.y, d.z + cos(s) * h * .8); if (a.distanceToSquared(b) > .003) ink.bolt(a.clone(), b.clone(), age + i, 0x3aa8ff, k, .5); }
          if (every(r, dt, .05)) burst(r, 'fork', 1, 0x5cc4ff, 0xffffff, .13, 1.7, .6, 1, .16);
        } else if (u < 1.3 && every(r, dt, .09)) { any(r, a); kit.puff(a, b.set(0, .55, 0), 0xaebccb, .09 + .06 * h, .5); }
        if (once(r, 'land', u > .72)) thud(r, 0x9fd8ff, .8);
        break;
      }
      case 'fire':
        if (t < r.end - .1 && every(r, dt, .035)) { any(r, a); const y = u > .8; kit.bit('plant', a, b.set((random() - .5) * .7, .7 + random() * .7, (random() - .5) * .7), y ? 0x4a2a22 : 0xff6a1c, y ? 0xff7a24 : 0xffd65a, .07 + .09 * random() * h, .4 + random() * .35, -3.5); }
        if (once(r, 'ash', t > r.gone + .1)) for (let i = 0; i < 3; i++) { any(r, a); kit.puff(a, b.set((random() - .5) * .5, .5, (random() - .5) * .5), 0x6b5a56, .16 + .1 * h, .6); }
        ink.loop(d, .02, h * .62, h * .3, 0xff7a24, .5 * k * smooth(u / .2) * (1 - part(t, r.gone, r.end)), age, TAU);
        break;
      case 'ice':
        if (!r.floats) spikes(r, u);
        for (const at of [.56, .78]) if (once(r, 'c' + at, u > at)) burst(r, 'shell', 4, 0xdffaff, 0xffffff, .07, 1.2, 1, 9, .35);
        if (u > .55 && u < 1.02) cracks(r, part(u, .55, .95));
        if (once(r, 'break', u >= 1)) { // and there it goes
          burst(r, 'shell', 22, 0xa9e6fb, 0xffffff, .17 * (.6 + .5 * h), 2.6, 2.5, 10, .75); burst(r, 'stone', 8, 0xc4f2ff, 0xffffff, .11, 2, 2, 11, .7); kit.ring(d, 0xdffaff, .2, h * 1.7, .35, .05);
          for (let i = 0; i < (reduced ? 1 : 4); i++) { any(r, a); kit.puff(a, b.set((random() - .5) * 1.6, .3, (random() - .5) * 1.6), 0xeafcff, .24 * h + .1, .5); }
        }
        break;
      case 'wind': {
        const on = (1 - part(u, .7, 1.1)) * k; a.copy(r.B.root.position); a.y += h * .5 + (r.E.boss ? 0 : (.95 * r.small + .25) * sin(PI * part(u, 0, .72)) * k);
        if (on > 0) for (let i = 0; i < (low ? 2 : 3); i++) ink.loop(a, (i - 1) * h * .34, h * (.62 + .16 * i), .13 * h, i === 1 ? 0xffffff : 0x8af5dc, .75 * on, r.side * age * (15 - i * 2) + i * 2, 3.6, .1 * h);
        if (u < .8 && every(r, dt, .05)) { any(r, b); c.copy(b).addScaledVector(v.set(sin(r.yaw), .1, cos(r.yaw)), -.9 * h - .4); ink.speck(b, v.multiplyScalar(-1.2), 0xd7fff4, .3, .05, 0); ink.stroke(c, b, .07, 0xc9fff0, .8 * k, .1); }
        if (once(r, 'land', u > .74)) thud(r, 0xdff5ea, 1);
        break;
      }
      case 'gravity': {
        const on = smooth(u / .15) * (1 - part(t, r.gone, r.end)); for (let i = 0; i < 3; i++) { const g = (u * 1.9 + i / 3) % 1; ink.loop(d, .03, h * (1.55 - 1.2 * g) + .1, .1 + .1 * g, i ? 0xb84fc0 : 0xffb8f4, .85 * on * sin(PI * g) * k); }
        if (u < .9) for (let i = 0; i < (low ? 4 : 8); i++) { const g = i * 2.4 + r.seed, q = (age * 3.1 + i * .37) % 1, w = h * (.25 + .5 * ((i * .618) % 1)); a.set(d.x + sin(g) * w, d.y + h * 2 * (1 - q) + .5, d.z + cos(g) * w); b.copy(a); b.y -= .5 * h; ink.stroke(a, b, .045, 0xe79cff, .8 * on * q * k, .1); }
        if (once(r, 'press', u > .5)) { kit.ring(d, 0xf0a8ff, h * .4, h * 1.9, .34, .05); thud(r, 0xcbb2d8, 1.1); }
        if (once(r, 'gone', t > r.gone + r.melt * .5)) { burst(r, 'stone', 9, 0xb84fc0, 0xffd0fb, .07, 1.5, 2.6, 14, .5); kit.ring(d, 0xffb8f4, .1, h * 1.3, .3, .06); }
        if (t > r.gone) { const g = part(t, r.gone, r.end); c.copy(d); c.y += .12 * h; dot(c, h * .5 * sin(PI * g), 0xf6b8ff, .9 * k); }
        break;
      }
      case 'shadow': {
        const on = smooth(u / .22) * (1 - part(t, r.end - .22, r.end + .1)), R = h * .95 * smooth(u / .4); // a pool that opens, arms that reach up out of it
        for (let i = 0; i < 18; i++) { const g = i * TAU / 18, g2 = g + TAU / 18, w = q => R * (1 + .1 * sin(q * 3 + age * 3) + .06 * sin(q * 5 - age * 4)); a.set(d.x + sin(g) * w(g), d.y, d.z + cos(g) * w(g)); b.set(d.x + sin(g2) * w(g2), d.y, d.z + cos(g2) * w(g2)); ink.quad(d, d, b, a, 0x120829, .92 * on, .55 * on, 0x2a1456); }
        ink.loop(d, .015, R * 1.06, .1, 0x9a6bf0, .8 * on, age * 2, TAU);
        const n = low || reduced ? 3 : 6; for (let i = 0; i < n; i++) { const g = i * TAU / n + .6, up = h * (.95 + .2 * sin(i * 5)) * smooth(part(u, .05, .35)) * (1 - part(u, .55, 1.3)); let px = d.x + sin(g) * R * .85, py = d.y, pz = d.z + cos(g) * R * .85; for (let j = 1, J = low ? 6 : 10; j <= J; j++) { const s = j / J, w = R * .85 * (1 - .75 * s * s), g2 = g + r.side * s * 1.5 + .2 * sin(age * 5 + i + j); a.set(px, py, pz); b.set(d.x + sin(g2) * w, d.y + up * s, d.z + cos(g2) * w); ink.stroke(a, b, .15 * h * (1.1 - s), s > .65 ? 0x7a4bd0 : 0x2a1456, .9 * on, .8); px = b.x; py = b.y; pz = b.z; } }
        break;
      }
      case 'water': {
        const ride = part(u, .02, .7), on = smooth(u / .1) * (1 - part(u, .62, .95)) * k; // a wave runs under it and carries it
        if (on > 0) for (let i = 0; i < 3; i++) { c.copy(d).addScaledVector(v.set(sin(r.yaw), 0, cos(r.yaw)), h * (.25 - i * .3)); ink.loop(c, .06 + .3 * h * sin(PI * ride) * (1 - i * .28), h * (1.05 - i * .13), .42 * h, i ? 0x35b4f2 : 0xeafdff, (1 - i * .12) * on, r.yaw - 1.35, 2.7, .12 * h); }
        if (u < .7 && every(r, dt, .05)) burst(r, 'water', 1, 0x49c8ff, 0xe6fcff, .09, 1.2, 1.7, 10, .45);
        if (once(r, 'land', u > .82)) { kit.ring(d, 0xbff3ff, .2, h * 1.6, .45, .04); burst(r, 'water', 9, 0x67d6f5, 0xffffff, .08, 1.7, 1.9, 10, .5); }
        if (t > r.gone - .1 && t < r.end && every(r, dt, .05)) { any(r, a); kit.bit('water', a, b.set((random() - .5) * .4, .6 + random() * .5, (random() - .5) * .4), 0xaeeff6, 0xffffff, .05 + random() * .05, .5, -1.2); }
        break;
      }
    }
    // While it dissolves small lights go up out of it.
    if (t > r.gone && t < r.end && r.style !== 'fire' && every(r, dt, .028)) { any(r, a); ink.speck(a, b.set((random() - .5) * .7, .7 + random() * .8, (random() - .5) * .7), random() < .3 ? 0xffffff : S.mote, .4 + random() * .3, .035 + random() * .03, -.5); }
  }
  function thud(r, col, size) { base(r, a, 0); if (!reduced) for (let i = 0; i < (low ? 3 : 5); i++) { const h = i * TAU / 5 + r.seed; kit.puff(b.set(a.x + sin(h) * .15, a.y + .07, a.z + cos(h) * .15), c.set(sin(h) * 1.3, .4, cos(h) * 1.3), col, (.13 + .11 * r.h) * size, .4); } kit.ring(a, col, .2, .5 + r.h * .8 * size, .3, .04); }
  function spikes(r, u) { // crystals grow round its feet and hold it
    const up = out(u / .24) * (1 - part(u, 1, 1.12)); if (up <= 0) return; const n = low ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const g = i * TAU / n + r.seed, w = r.h * (.42 + .1 * sin(i * 7)), l = r.h * (.3 + .2 * abs(sin(i * 3 + 1))) * up, x = sin(g), z = cos(g), s = r.h * .085; // four corners: foot left, top, foot right, and a middle that catches the light
      a.set(d.x + x * w - z * s, d.y - .05, d.z + z * w + x * s); b.set(d.x + x * (w + l * .55), d.y + l, d.z + z * (w + l * .55)); c.set(d.x + x * w + z * s, d.y - .05, d.z + z * w - x * s); v.set(d.x + x * (w + s), d.y - .05, d.z + z * (w + s));
      ink.quad(a, b, b, v, 0x9fe2f8, .9, .9, 0xffffff); ink.quad(v, b, b, c, 0x63bfe6, .9, .9, 0xe6fbff);
    }
  }
  const crack = V();
  function cracks(r, k) { // bright lines that run over it, a hand towards the lens
    for (let i = 0; i < 4; i++) { joint(r, (i * 5 + whole(r.seed)) % r.bones, crack); for (let j = 0; j < 5; j++) { if (j / 5 > k) break; a.copy(crack).addScaledVector(az, r.h * .3); v.copy(d); v.y += r.h * .5; v.sub(crack); const g = atan2(v.dot(ay), v.dot(ax)) + sin(j * 9 + i * 4) * 1.2, l = r.h * .085; crack.addScaledVector(ax, cos(g) * l).addScaledVector(ay, sin(g) * l); b.copy(crack).addScaledVector(az, r.h * .3); ink.stroke(a, b, .03, 0xffffff, .95, .6); } }
  }

  // ------------------------------------------------ once a picture
  function settle(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const r = list[i], { B } = r; if (!B.body) { list.splice(i, 1); r.paint.ebEnd.value.x = 0; const d = r.done; r.done = null; d?.(); continue; }
      if (r.still > 0) { r.still -= dt; r.rate = .03; } else {
        const slow = r.hush > 0 ? .5 : 1; r.hush -= dt; r.t += dt * slow; const u = r.t / r.d;
        if (once(r, 'drop', u >= r.S.drop)) { const f = r.form.acts.faint || r.form.acts.sit; if (f) { B.stop(); B.start(f, 'catch-breath'); r.speed = max(1, f.dur / (r.d * max(.2, 1 - r.S.drop))); } }
        r.rate = (r.style === 'ice' ? .02 : r.did.has('drop') ? r.speed || 1 : 1) * slow;
      }
      const u = r.t / r.d, way = r.style === 'wind' ? .74 : r.style === 'water' ? .84 : .7, k = 1 - (1 - clamp(u / way)) ** 2, p = B.root.position;
      p.lerpVectors(r.from, r.to, k); p.y = r.from.y + (r.to.y - r.from.y) * clamp(u / .4) ** 2; B.root.rotation.set(0, r.look, 0);
      const land = LAND[r.style]; r.sunk = land ? r.gap * part(u, ...land) ** 2 : 0; p.y -= r.sunk;
      const [col, w] = colour(r), f = B.body.mat.eb.ebFlash.value; tint.setHex(col); f.set(tint.r, tint.g, tint.b, w); B.white = w; B.flash = 0; B.gl = r.style === 'lightning' && u < .52 ? .8 : r.style === 'fire' && u < .5 ? .7 : 0;
      const g = part(r.t, r.gone, r.end), E = B.body.mat.eb.ebEnd.value; // the share of the grain comes in with it, so a cut starts as one clean line
      if (r.style === 'blade' && r.t > .02 && !g) { E.x = 1e-6; E.z = 0; E.w = .035 + .03 * exp(-r.t * 9); } else { E.x = g ? .001 + g * 1.2 : 0; E.z = r.style === 'blade' ? r.S.share * smooth(g * 3) : r.S.share; E.w = r.S.rim; }
      B.fade(r.t >= r.end ? 0 : r.veil * thinFor(p, B, camera.position));
      if (r.t >= r.end + .12) { list.splice(i, 1); free(r); }
    }
  }
  // How far its lowest joint hangs over the ground (without what it has already come down).
  function low_(r) { let y = Infinity; for (let i = 0; i < r.bones; i++) y = min(y, joint(r, i, v).y); const q = r.B.root.position; r.gap = max(0, y + r.sunk - ground(q.x, r.to.y, q.z) - .07 * r.h); if (r.floats == null) r.floats = r.gap > .25 * r.h; }
  function draw(dt, o = {}) {
    low = !!o.low; reduced = !!o.reduced; if (!list.length) return; age += dt;
    ax.setFromMatrixColumn(camera.matrixWorld, 0); ay.setFromMatrixColumn(camera.matrixWorld, 1); az.setFromMatrixColumn(camera.matrixWorld, 2);
    for (const r of list) if (r.still <= 0 && r.B.body) { r.B.root.updateMatrixWorld(true); low_(r); around(r, dt); }
  }
  const of = e => list.find(r => r.E === e);
  return { start, settle, draw, get active() { return list.length > 0; }, get left() { let n = 0; for (const r of list) n = max(n, r.still + r.end + .12 - r.t + max(0, r.hush) * .5); return n; }, of,
    leaving(e) { const r = of(e); return !!r && r.t >= r.gone; }, // it dissolves now
    keep(B, done) { const r = list.find(q => q.B === B); if (!r) return false; r.done = done; return true; },
    clear(all) { for (let i = list.length - 1; i >= 0; i--) if (all || !list[i].done) { const [r] = list.splice(i, 1); free(r); } } };
}

// ---- thrown by a spell, lying on its side, and up again. Living animals: e.fly and e.down come from the rules (rt_spells.js).
// s: what view_impact.js keeps of one body (here: s.toss) · m: one metre in the measure of this body. -> its mood, or null.
export const RISE = .42; // the last seconds on the ground: it gets up
export function tossed(s, A, form, m, dt, age, reduced) {
  const e = s.e, f = e.fly, k = reduced ? .3 : 1; let o = s.toss;
  if (!f && !(e.down > 0) && !(o?.lie > 0)) return null;
  o ||= s.toss = { lie: 0, x: 0, z: -1, side: 1, high: false };
  if (f) {
    const yaw = s.B.root.rotation.y; if (o.of !== f) { o.of = f; o.x = sin(f.yaw - yaw); o.z = cos(f.yaw - yaw); o.side = abs(o.x) > .25 ? -sign(o.x) : s.swing || 1; }
    const u = clamp(1 - f.time / f.most), air = sin(PI * u);
    if (f.high) { // off the ground: small ones go right round, big ones only tip over
      const way = abs(o.z) > .5 ? sign(o.z) : 0; if (way && s.small > .72) A[C.tip] += 360 * way * smooth(u) * (reduced ? 0 : 1); else { A[C.tip] += 34 * o.z * air * k; A[C.spin] += o.side * (s.small > .72 ? 360 : 0) * smooth(u) * (reduced ? 0 : 1); }
      legs(A, .12 * air); A[C.as] += 60 * air; A[C.w] += 46 * air; A[C.ear] -= 40 * air; A[C.tail] += 34 * air; A[C.open] += .6 * air; A[C.wide] += .9; A[C.lid] = 0; o.lie = max(o.lie, smooth((u - .4) / .55));
    } else { // pushed over the ground: it leans into it and its feet scrape
      const w = smooth(u * 6) * smooth((1 - u) * 5); A[C.pitch] += o.z * 17 * w; A[C.lean] -= o.x * 19 * w; A[C.y] -= .06 * w; A[C.sq] -= .08 * w; A[C.ear] -= 34 * w; A[C.tail] += 26 * w; A[C.as] += 30 * w; A[C.wide] += .7 * w; A[C.hy] += 9 * sin(age * 31) * w * k;
    }
  } else if (e.down > 0) o.lie = e.down > RISE ? min(1, o.lie + dt * 7) : min(o.lie, smooth(e.down / RISE)); else o.lie = max(0, o.lie - dt * 8);
  const w = o.lie; if (w <= 0) return 'worried';
  over(A, form, o.side * (60 + 20 * s.small) * w);
  if (!f) {
    const up = e.down <= RISE ? sin(PI * w) : 0; A[C.sq] -= .05 * w; A[C.hr] -= o.side * 14 * w; A[C.lid] = max(A[C.lid], .55 * w * (1 - up)); A[C.ear] -= 22 * w; A[C.tail] -= 14 * w; A[C.hp] += 8 * w * sin(age * 5);
    legs(A, .07 * w * (1 + sin(age * 9) * .5)); A[C.hy] += 24 * sin(age * 40) * up * k; A[C.lean] += 7 * sin(age * 34) * up * k; A[C.up] += .06 * m * up * k; // it scrambles, shakes itself and stands
  }
  return 'worried';
}
// ---- held up in the air by Skyhold (rt_aloft.js): it turns slowly with loose legs, and every blow turns it over once more.
export function adrift(s, A, form, m, dt, age, reduced) {
  const q = s.e.aloft; let o = s.drift; if (!q || q.brief) { s.drift = null; return false; }
  if (!o) o = s.drift = { turn: 0, over: 0, to: 0, bump: 0, side: s.swing || 1 };
  const end = q.up + q.stay + q.longer - q.t, k = smooth(q.t / q.up) * smooth(end / .2 + 1), n = reduced ? .3 : 1;
  if (q.bump > o.bump + .05 && !reduced) o.to += q.bump - o.bump > .3 ? 360 : 180; o.bump = q.bump; // turned over: half round for a small blow, all the way for a great one
  if (end < .25) o.to = Math.round(o.to / 360) * 360; // feet down again before the ground
  o.over += (o.to - o.over) * (1 - exp(-dt * 7)); o.turn += dt * 42 * n;
  A[C.tip] -= o.over; A[C.spin] += o.side * o.turn * k; A[C.roll] += 13 * sin(age * 1.3) * k * n; A[C.lean] += 6 * sin(age * 1.7 + 1) * k * n;
  legs(A, .09 * k * (1 + .4 * sin(age * 3.1))); A[C.as] += (42 + 9 * sin(age * 2.3)) * k; A[C.w] += 30 * k; A[C.hp] += (14 + 5 * sin(age * 2)) * k; A[C.hr] += 9 * sin(age * 1.6) * k; A[C.ear] -= 24 * k; A[C.tail] -= 20 * k; A[C.wide] += .6 * k;
  return true;
}

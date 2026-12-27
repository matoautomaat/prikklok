// WOLKENTUIN, Bellwater Reach: the Bell Spire. One slender rock that rises from the clouds beside its bay in the south-east, with one road that winds round it six
// times to a round terrace on top. This file is the plan (numbers and what you stand on); echo/bellwater/spire_build.js draws it from the same numbers
// and echo/bellwater/spire.js brings it to life (the bells, the way back after a fall, the cannon, the thief).
//   theta   degrees along the road, 0 at the foot, 2160 at the top.   Y(theta) its height, RO(theta) its outer edge, W(theta) its width
//   spire(K, C)     what you stand on, before K.seal      raise(C)     the road and the rock, once the picture is there (kind land: C.late)
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server

const { sin, cos, abs, max, min, hypot, atan2, floor, PI, sqrt } = Math, D = PI / 180;
import { go } from './bellwater_land.js';
const [MX, MZ] = go('spire', 30, 92); export const DX = MX - 30, DZ = MZ - 92; // how far the whole rock was moved since it stood beside the harbour
export const MID = { x: MX, z: MZ }, END = 2160, TOPY = 45, TOPR = 8, A0 = -165;
// from, to, kind, how wide, how high it is at the end. gap: no road there, something else carries you
export const PARTS = [
  [0, 55, 'sand', 7, 4], [55, 125, 'road', 4.3, 6.4], [125, 160, 'gap', 4.3, 6.4, 'log'], [160, 235, 'sand', 6.6, 7], [235, 330, 'road', 4.3, 10], [330, 365, 'sand', 5.6, 10],
  [365, 475, 'gap', 4.6, 11.5, 'caps'], [475, 520, 'sand', 5.6, 11.5], [520, 620, 'road', 4.3, 14], [620, 720, 'grey', 3.1, 16.5], [720, 760, 'sand', 5.2, 16.5],
  [760, 930, 'road', 5, 20.5, 'stones'], [930, 1000, 'sand', 5.8, 20.5], [1000, 1080, 'sand', 4.5, 25.5], [1080, 1135, 'gap', 4, 25.5, 'beam'], [1135, 1165, 'sand', 4.3, 25.5],
  [1165, 1290, 'grey', 3.5, 30.5, 'veil'], [1290, 1320, 'sand', 4.8, 30.5], [1320, 1358, 'gap', 4.3, 30.5, 'vine'], [1358, 1500, 'road', 4, 34], [1500, 1545, 'sand', 5, 34],
  [1545, 1700, 'gap', 4, 37, 'drift'], [1700, 1760, 'sand', 4.6, 37], [1760, 2000, 'grey', 3.5, 41.5], [2000, 2160, 'road', 3.4, 45],
];
export const WALL = { t: 1000, y0: 20.5, y1: 25 }; // the wall of roots: here the road goes straight up
const at = t => { let i = 0; while (i < PARTS.length - 1 && t >= PARTS[i][1]) i++; return i; };
export function Y(t) { const i = at(t), q = PARTS[i], a = i === 13 ? WALL.y1 : i ? PARTS[i - 1][4] : q[4]; return a + (q[4] - a) * max(0, min(1, (t - q[0]) / (q[1] - q[0]))); }
export const RO = t => 21 - 1.75 * t / 360;
export function W(t) { const i = at(t), q = PARTS[i], w = q[3], E = 6; let v = w; if (i && t - q[0] < E) v = w + (PARTS[i - 1][3] - w) * (.5 - (t - q[0]) / (2 * E)); else if (i < PARTS.length - 1 && q[1] - t < E) v = w + (PARTS[i + 1][3] - w) * (.5 - (q[1] - t) / (2 * E)); return v; }
export const A = t => (A0 + t) * D; // the direction from the middle: x = sin, z = cos
export const spot = (t, r) => ({ x: MID.x + sin(A(t)) * r, z: MID.z + cos(A(t)) * r });
export const lane = (t, k = .5) => { const q = spot(t, RO(t) - W(t) * k); return { x: q.x, y: Y(t), z: q.z, t }; }; // k: 0 the outer edge, 1 the rock
// the turn that belongs to a place: the highest road at or under this height there. -> theta, or below 0: under the road
export function turnAt(x, z, y, up = .35) { let a = atan2(x - MID.x, z - MID.z) / D - A0; a -= 360 * floor(a / 360); let t = a - 360; for (let q = a; q <= END; q += 360) if (Y(q) <= y + up) t = q; return t; }
// what the rock is at any height: how far (x, z) is outside it. It stands on nothing: under the road it goes on down into the clouds, a little thinner
export const TUNNEL = { x: MID.x, hx: 1.7, high: 4.3, z0: MID.z + 13.5, z1: MID.z - 14.4, y0: 28.9, y1: 16.1 }, tunnelY = z => TUNNEL.y0 + (TUNNEL.y1 - TUNNEL.y0) * (TUNNEL.z0 - z) / (TUNNEL.z0 - TUNNEL.z1);
export function rockR(x, z, y) { const t = turnAt(x, z, y, .1); if (t < 0) { const q = t + 360, low = min(RO(q) - .6, 20.4) - max(0, Y(q) - 1.4 - y) * .16; return max(7, y > Y(q) - 1.4 ? RO(q) - 1 : low); } return RO(t) - W(t); }
export function rockAt(x, z, y) { const r = hypot(x - MID.x, z - MID.z); let d = r - rockR(x, z, y); if (d > 1.5) return d; if (abs(x - TUNNEL.x) < TUNNEL.hx + 1.5 && y > 12 && y < 36) { const f = tunnelY(z), k = max(abs(x - TUNNEL.x) - TUNNEL.hx, f - .4 - y, y - f - TUNNEL.high, z - TUNNEL.z0 - 2, TUNNEL.z1 - 2 - z); d = max(d, -k); } return d; }

// ---- the ideas, one for every turn
const chord = (t0, t1, k) => { const a = lane(t0, k), b = lane(t1, k); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, l: hypot(a.x - b.x, a.z - b.z), yaw: atan2(-(b.z - a.z), b.x - a.x), y: (a.y + b.y) / 2 }; };
export const LOG = { ...chord(123.5, 161.5, .5), w: .85 }, BEAM = { ...chord(1078, 1137, .45), w: .6 };
export const CAPS = [[383, .2, 11, 1.7], [401, .02, 12.1, 1.6], [419, .17, 11, 1.7], [438, -.02, 12.2, 1.6], [457, .18, 11.4, 1.7]].map(([t, k, y, r]) => ({ ...spot(t, RO(t) - 4.6 * k), y, r, t })); // tall shelves of mushroom, from the wall
export const DRIFT = [[1564, 34.4], [1590, 34.9], [1622, 35.5], [1652, 36.1], [1680, 36.6]].map(([t, y], i) => ({ ...spot(t, RO(t) - 2), y, r: 1.5, t, ph: i * 1.7, dx: cos(A(t)), dz: -sin(A(t)) }));
export const VINE = { ...spot(1340, RO(1340) - 2.1), y: 36.2, L: 5 };
export const STEPS = [[994.6, .1, 21.9], [997.6, .28, 23.3]].map(([t, k, y]) => ({ ...lane(t, k), y }));
export const NEEDLE = { x: MID.x, z: 67.4 + DZ, y: 14.8, r: 3.2, step: { x: MID.x + 3.6, z: 71.7 + DZ, y: 15.6, r: 1.2 } }; // beside the rock: where the slide through the rock lets you out
export const LONELY = { ...spot(60 - A0, 26.4), y: 46.2, r: 2.3, stones: [[11.4, 45.3], [16.2, 45.7], [21, 46.1]].map(([r, y]) => ({ ...spot(60 - A0, r), y, r: 1.15 })) };
export const LOOK = { ...spot(438, RO(438) + 4.2), y: 14.4, r: 1.6 }; // one hop outside the mushrooms
export const CHUTE = { x: MID.x, hx: 1.5, pts: [[81.6, TOPY - .15], [61, 21], [49, 8.4], [43.6, 6]].map(([z, y]) => [z + DZ, y]) }; // the way down from the top: onto the grass beside the harbour
export const PIER = { x: 21.5 + DX, w: 1.5, pts: [[43.4, .05], [54, 5.6], [65, 5.6], [73.4, 4]].map(([z, y]) => [z + DZ, y]) };
export const BELLSAT = [[24, .55], [347, .5], [498, .5], [740, .5], [957, .5], [1040, .5], [1302, .5], [1522, .5], [1730, .5]]; // where a bell hangs: you ring it as you pass, and it is where you come back
export const CANNON = { ...lane(46, .3), to: { ...lane(1522, .35) }, bell: 7 }; // it knows the way as soon as the eighth bell has rung (counted from 0)
export const PAVILION = { ...spot(180 - A0 + 180, 4), y: TOPY }, PRINCESS = { x: MID.x, y: TOPY, z: MID.z - 1.2, yaw: PI, r: 4.5 };
export const THIEF = [[1732, .3], [1800, .5], [1872, .5], [1950, .5], [2040, .5]].map(q => lane(...q));
export const SIGN = { x: 15.4 + DX, z: 44.8 + DZ };
// stones that roll down the fifth stretch, one after the other, now on the side of the rock and then on the outside
const ROLL = { t0: 926, t1: 764, v: 3.3, every: 6.5, n: 3, r: .82 }; { let l = 0; for (let t = ROLL.t1; t < ROLL.t0; t += 2) l += RO(t) * 2 * D * .86; ROLL.l = l; }
export const rolls = Array.from({ length: ROLL.n }, (_, i) => (time, o) => {
  const P = ROLL.n * ROLL.every, u = (((time + i * ROLL.every) % P) + P) % P, k = min(1, u * ROLL.v / ROLL.l), t = ROLL.t0 + (ROLL.t1 - ROLL.t0) * k, out = max(0, u - ROLL.l / ROLL.v), side = i % 2 ? .28 : .74;
  const q = spot(t, RO(t) - W(t) * side + out * 5), a = A(t); o.x = q.x; o.z = q.z; o.y = Y(t) + ROLL.r - (out ? out * out * 13 - out * 2 : 0); o.on = out < .9; o.falls = out > 0; o.vx = -cos(a) * ROLL.v; o.vz = sin(a) * ROLL.v; o.v = ROLL.v; o.roll = u * ROLL.v / ROLL.r; return o; });
export { ROLL };
const TAU = PI * 2;

// a sector of the road as a piece of land
function sector(C, t0, t1, o = {}) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const put = q => { x0 = min(x0, q.x); x1 = max(x1, q.x); z0 = min(z0, q.z); z1 = max(z1, q.z); }; for (let t = t0; t < t1 + 3; t += 3) { const q = min(t, t1); put(spot(q, RO(q))); put(spot(q, RO(q) - W(q) - .6)); }
  const m = (t0 + t1) / 2, th = (x, z) => { let a = atan2(x - MID.x, z - MID.z) / D - A0; return a - 360 * Math.round((a - m) / 360); };
  return C.more({ kind: 'land', look: 'none', x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: max(Y(t0), Y(t1 - 1e-6)), h: 1.1, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, x0, x1, z0, z1, name: 'spire',
    sd: (x, z) => { const t = th(x, z), q = max(t0, min(t1 - 1e-6, t)), r = hypot(x - MID.x, z - MID.z), ro = RO(q); return max(r - ro, ro - W(q) - .6 - r, (abs(t - m) - (t1 - t0) / 2) * D * r); }, top: (x, z) => Y(max(t0, min(t1 - 1e-6, th(x, z)))), ...o });
}
export function spire(K, C) {
  const none = { look: 'none' }, turned = (q, hx, hz, o) => K.box(q.x, q.y, q.z, hx, hz, { ...none, h: .6, yaw: q.yaw, turns: true, ...o });
  // the pier from the grass over the edge of the shell, and the way down from the top
  const line = (x, hx, pts, o) => pts.slice(1).map(([z1, y1], i) => { const [z0, y0] = pts[i]; return K.ramp(x, (z0 + z1) / 2, hx, abs(z1 - z0) / 2, z1 < z0 ? y0 : y1, z1 < z0 ? y1 : y0, { ...none, h: .5, walkway: true, ...o }); });
  line(PIER.x, PIER.w, PIER.pts, { name: 'pier' }); for (const s of [-1, 1]) line(PIER.x + s * (PIER.w + .1), .1, PIER.pts.slice(0, 4).map(([z, y], i) => [i === 3 ? z - .8 : i ? z : z + .8, y + .85]), { h: .9, name: 'rail' });
  line(CHUTE.x, CHUTE.hx, CHUTE.pts, { surf: 'slide', name: 'chute' }); for (const s of [-1, 1]) line(CHUTE.x + s * (CHUTE.hx + .12), .14, CHUTE.pts.map(([z, y]) => [z, y + .8]), { h: 1.2, name: 'rail' });
  K.ramp(TUNNEL.x, (TUNNEL.z0 + TUNNEL.z1) / 2, TUNNEL.hx + .2, (TUNNEL.z0 - TUNNEL.z1) / 2, TUNNEL.y0, TUNNEL.y1, { ...none, surf: 'slide', walkway: true, h: .5, name: 'tunnel' });
  // the ideas
  { const a = LOG.yaw; turned(LOG, LOG.l / 2, LOG.w, { h: 1.5, conv: [sin(a) * .8, cos(a) * .8], name: 'log' }); } turned(BEAM, BEAM.l / 2, BEAM.w, { name: 'beam' });
  CAPS.forEach((q, i) => K.cyl(q.x, q.y, q.z, q.r, { ...none, h: .7, name: 'cap', ...(i === 3 && { bounce: 12.6 }) }));
  for (const q of DRIFT) K.cyl(q.x, q.y, q.z, q.r, { ...none, h: 1.2, name: 'drift', move: (t, o) => { const s = sin(t * .55 + q.ph) * .8; o.x += q.dx * s; o.z += q.dz * s; o.y += .22 * sin(t * .8 + q.ph); } });
  { const v = K.vine(VINE.x, VINE.y, VINE.z, VINE.L, { amp: .62, w: 1.25 }); v.grab = 1.7; const b = lane(1361, .4); v.face = { x: b.x, z: b.z }; }
  { const q = lane(WALL.t + 2.6, .5), a = A(WALL.t + 2.6); turned({ x: q.x, y: WALL.y1, z: q.z, yaw: a }, .75, 2.2, { h: 5, climb: true, wall: true, name: 'roots' }); for (const s of STEPS) K.cyl(s.x, s.y, s.z, .75, { ...none, h: .5, name: 'step' }); }
  for (const q of [NEEDLE, NEEDLE.step, LONELY, LOOK, ...LONELY.stones]) K.cyl(q.x, q.y, q.z, q.r, { ...none, h: q === NEEDLE ? 60 : 1.4, name: 'rock' });
  // the stones: a ball is only looked for between z0 and z1
  { let z0 = -1e9, z1 = 1e9; for (let t = ROLL.t1; t <= ROLL.t0; t += 4) { const q = spot(t, RO(t)); z0 = max(z0, q.z); z1 = min(z1, q.z); } for (const pos of rolls) K.haz({ kind: 'ball', look: 'none', r: ROLL.r, force: 5, z0, z1, v: ROLL.v, pos }); }
  // the terrace, the pavilion on it, the bells
  K.cyl(MID.x, TOPY, MID.z, TOPR + .1, { ...none, h: 2.2, name: 'terrace' });
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + PI / 6; K.cyl(PAVILION.x + sin(a) * 2.7, TOPY + 3.6, PAVILION.z + cos(a) * 2.7, .2, { ...none, h: 3.8, name: 'post' }); }
  { const a = A(46), q = CANNON; K.cyl(q.x, q.y + 1, q.z, .8, { ...none, h: 1.2, name: 'cannon' }); void a; }
  K.falls(...(() => { const q = spot(1228, RO(1228) + .1); return [q.x, 37.4, q.z, 7, 34, A(1228)]; })());
  C.spire = { mid: MID, top: TOPY, bells: BELLSAT.map(([t, k], i) => ({ i, ...lane(t, k), yaw: A(t) + PI / 2, post: lane(t, .98) })), princess: PRINCESS, pavilion: PAVILION, cannon: CANNON };
  // who lives there: on the broad ledges only
  const home = (n, area, t, k, r, slots) => { const q = lane(t, k); C.homes.push({ id: 'bw_spire_' + n, area, x: q.x, y: q.y, z: q.z, r, slots, kind: 'ledge' }); };
  home('sand', 'meadow', 198, .5, 2, 2); home('ledge', 'grove', 972, .5, 1.6, 1);
  const find = (kind, q, y = q.y) => C.finds.push({ id: 'bw_f' + (C.finds.length + 1), area: 'camp', kind, x: +q.x.toFixed(2), y: y + .05, z: +q.z.toFixed(2) });
  find('chest', spot(180 - A0 + 60, 5.6), TOPY); find('chest', LONELY); find('chest', NEEDLE); find('', LOOK); find('', lane(1228, .55)) /* a number that is used no more */; find('crystal', { x: TUNNEL.x, z: 90 + DZ }, tunnelY(90 + DZ)); find('crystal', lane(660, .5));
}
export function raise(C) {
  for (const [a, b, k] of PARTS) { if (k === 'gap') continue; const n = Math.ceil((b - a) / 90); for (let i = 0; i < n; i++) { const t0 = a + (b - a) * i / n, t1 = a + (b - a) * (i + 1) / n, m = A((t0 + t1) / 2); sector(C, t0, t1, k === 'grey' && a < 800 ? { conv: [sin(m) * .75, cos(m) * .75] } : {}); } } // on the grey path you slide a little to the outside
  C.more({ kind: 'land', look: 'none', face: true, wall: true, x: MID.x, z: MID.z, y: TOPY - 1, h: 130, hx: 23, hz: 23, x0: MID.x - 23, x1: MID.x + 23, z0: MID.z - 23, z1: MID.z + 23, name: 'spire rock', sd: (x, z, y = 0) => rockAt(x, z, y), top: () => TOPY - 1 });
}
// the wind round the rock: who falls past the edge is blown back a little, so you land one or two turns lower and not in the clouds. p: a runner; called every step
export function wind(p, dt, still = false) {
  if (still || p.ground || p.dead > 0 || p.glide || p.vine || p.vy > -9 || p.y > TOPY + 4 || p.y < -30) return false; const dx = p.x - MID.x, dz = p.z - MID.z, r = hypot(dx, dz); if (r > 34 || r < 6) return false;
  const t = turnAt(p.x, p.z, p.y - 1), want = t < 0 ? RO(0) - 2.5 : RO(t) - 1.4; if (r < want) return false; const ux = dx / r, uz = dz / r, v = p.vx * ux + p.vz * uz, to = -min(11, (r - want) * 4.5), a = max(-90 * dt, min(0, to - v)); p.vx += ux * a; p.vz += uz * a; return true;
}
// the bow of the cannon, from its mouth to the eighth bell. guide: one step of it for a runner; true: down
const FLY = { T: 2.5, x: CANNON.x, y: CANNON.y + 2.7, z: CANNON.z }; FLY.up = (CANNON.to.y - FLY.y + 13.5 * FLY.T * FLY.T) / FLY.T;
export const flight = t => { const k = min(1, t / FLY.T), e = k * k * (3 - 2 * k), b = sin(k * PI) * 5, a = atan2(CANNON.x - MID.x, CANNON.z - MID.z); return { x: FLY.x + (CANNON.to.x - FLY.x) * e + sin(a) * b, y: FLY.y + FLY.up * t - 13.5 * t * t, z: FLY.z + (CANNON.to.z - FLY.z) * e + cos(a) * b }; };
export function guide(p, t, dt) { const q = flight(t); p.vx = (q.x - p.x) / dt; p.vz = (q.z - p.z) / dt; p.vy = (q.y - p.y) / dt + 27 * dt; p.slip = .05; p.jumps = 2; if (hypot(p.vx, p.vz) > 1) p.yaw = atan2(p.vx, p.vz); if (t < FLY.T && !(p.ground && t > .5)) return false; p.vx = p.vz = 0; return true; }
export const TEXTS = {
  'area.bw_spire': ['Bell Spire', '钟石峰'], 'sp.sign': ['Bell Spire: one road, nine bells', '钟石峰：一条路，九口钟'], 'sp.read': ['Read', '看看'], 'sp.signname': ['Signpost', '路牌'],
  'sp.first': ['Every bell you pass is yours. Fall, and you can go back to the last one.', '经过的钟都会记住你。掉下来，可以回到最后一口钟。'], 'sp.back': ['Back to the bell', '回到钟旁'], 'sp.bell': ['Bell {n} of 9', '第 {n} 口钟，共 9 口'],
  'sp.cannon': ['Up you go', '发射'], 'sp.cannonname': ['Old cannon', '老炮'], 'sp.cold': ['It only knows the way to the eighth bell. Ring that one first.', '它只认得第八口钟的路，先去敲响那口钟吧。'],
  'sp.thief': ['Something small took the clapper of the last bell!', '有个小家伙偷走了最后一口钟的钟舌！'], 'sp.caught': ['Got it back. Listen!', '拿回来了，听！'], 'sp.top': ['The top. You can see every land from here.', '到顶了，从这里能看见所有的岛。'], 'sp.slide': ['The long slide goes down to the bay', '长滑道直通海湾'], 'sp.hidden': ['A cool draught. There is an opening behind the water.', '一阵凉风，水帘后面有个洞口。'],
};

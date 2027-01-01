// WOLKENTUIN, playing together: the small and medium spells of a friend while you only look on. The light form (mates_magic.js) is thin rings on the ground, made so that it is never in your way in
// your own fight; from ten metres away nobody sees it. So while you do not fight yourself this comes on top: light that stands UP (a column, a wall that runs out, a thick streak), about twice as long.
// It goes into the one batch of ribbons that all friends share: no drawing of its own. It comes and goes softly and is never white from one picture to the next.
// In daylight (o.dark = w.look.U.dark, 0..1) pale light on sunny grass is not seen: then every point has a darker edge of its own colour and is fuller. From further off it is a little larger.
// It is never red, whatever his own colour is: red on the ground means danger here. Only a picture: nothing here touches a fight.
//   B.comes(S, id, now): what he gathered for is there
//   const B = createBright(ink, camera)     B.event(S, e, now, from)     B.draw(S, now, o)     S.glow is the list it fills (at most MOST)     o: { x, y, z, hero, skill, load, k: how strong, low, dt, dark }
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { SPELLS } from './rules/spells.js';
import { inkOf } from '../combat/own_colour.js';
import { formOf, tintOf, elementOf } from './mates_magic.js';

export const MOST = 6, LIFE = { here: 1150, blow: 1050, streak: 560 }, SOFT = 110, GOLD = 0xffc85a, PINK = 0xf473ef, VIOLET = 0xb08cff; // ms; SOFT: so long it takes to come
const OTHER = new Set([1, 9, 15, 39, 43, 55, 57, 58, 59, 60, 61]); // these have a picture that is seen from afar already, or a beam that lasts
const STAND = { 51: s => s.busy, 56: s => s.lasts.map(n => n + 36) }; /* with the way up and down */ // what stays on its place: ticks
const COMES = new Set([40, 55, 59]), LONG = 20000; // the bear, the reflections, the courier: they come when the film is over (combat/rt_full.js). Until then an onlooker saw nothing at all: he gathers for it. ms: never longer than this
const { sin, cos, min, max, PI, sqrt } = Math, TAU = PI * 2, a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), m = new Vector3(), right = new Vector3(), up = new Vector3();
const of = (v, rank) => (Array.isArray(v) ? v[max(0, min(v.length, rank || 1) - 1)] : v), smooth = v => { v = max(0, min(1, v)); return v * v * (3 - 2 * v); };
export const ground = col => { const r = col >> 16 & 255, g = col >> 8 & 255, l = col & 255; return r > 150 && g < r * .72 && l < r * .72 ? GOLD : col; };
const colour = (S, id) => { const c = inkOf(S.who, id) ?? tintOf(elementOf(id)); return ground(c === PINK ? VIOLET : c); };
const pale = c => (c >> 1 & 0x7f7f7f) + 0x7d7b74; // half way to a warm white, never white itself
export const deep = c => { const v = [c >> 16 & 255, c >> 8 & 255, c & 255], t = max(...v); return v.reduce((n, x) => n << 8 | max(0, x - (t - x) * .6) * .82, 0); }; // the edge by day: the same colour, fuller and a little darker (half as light it looked like straw)
const NEAR = 9, FAR = 25, LARGER = 1; // metres from the lens; so much larger at FAR

export function createBright(ink, camera) {
  let day = 0, G = 1; const full = (v, k = 1) => min(.95, v * (1 + .3 * day)) * k, size = (x, y, z) => { G = 1 + LARGER * smooth((camera.position.distanceTo(m.set(x, y, z)) - NEAR) / (FAR - NEAR)); };
  const loop = (p, y, R, w, col, k, ...more) => { if (day > .05) ink.loop(p, y - .01, R + .07 * G, w * 1.15, deep(col), k * .7 * day, ...more); ink.loop(p, y, R, w, col, k, ...more); }; // on the ground
  const line = (A, B, w, col, k) => { if (day > .05) ink.stroke(A, B, w * 1.5, deep(col), k * .6 * day, .25); ink.stroke(A, B, w, col, k, .1); };
  function put(S, q) { const L = S.glow ||= []; if (L.length >= MOST) L.shift(); L.push(q); }
  function event(S, e, now, from) {
    const id = e.skill, s = SPELLS[id]; if ((e.type === 'epic' || e.type === 'finale') && COMES.has(id)) return put(S, { at: now, col: colour(S, id), x: from.x, y: from.y - 1.05, z: from.z, form: 'gather', id, size: 1.05, life: LONG });
    if (e.type !== 'spell' || !s || OTHER.has(id)) return; const far = Math.hypot(e.x - from.x, e.z - from.z); if (far > 45) return;
    const col = colour(S, id), at = { at: now, col, x: e.x, y: e.y, z: e.z }, stay = STAND[id];
    if (s.how === 'move') { // 20, 28, 33: he only says that it begins and that it is over; where he comes out it stands as well
      if (e.stage === 'wind') { S.left = { id, x: e.x, z: e.z }; put(S, { ...at, form: 'here', size: .95, life: LIFE.here }); } else if (e.stage === 'end' && S.left?.id === id && Math.hypot(e.x - S.left.x, e.z - S.left.z) > 2.5) { S.left = null; put(S, { ...at, form: 'here', size: .95, life: LIFE.here }); } return;
    }
    if (e.stage === 'start') {
      if (stay) put(S, { ...at, form: 'stand', id, size: id === 56 ? 2.6 : of(s.reach, e.rank), life: of(stay(s), e.rank) * 1000 / 60 });
      else if (formOf(id, far) === 'throw' && far > 1.6) put(S, { ...at, form: 'streak', ax: from.x, ay: from.y, az: from.z, life: LIFE.streak }); else put(S, { ...at, form: 'here', size: .95, life: LIFE.here });
    } else if (e.stage === 'peak' || e.stage === 'land') put(S, { ...at, form: 'blow', size: max(1.3, min(3.6, of(s.blast, e.rank) || 1.6)), life: LIFE.blow });
    else if (e.stage === 'end' || e.stage === 'break') { for (const q of S.glow || []) if (q.id === id) q.life = min(q.life, now - q.at + 300); }
  }
  // light that stands in a circle: points of different heights with air between them, so that he stays to be seen in it; strong at the foot, gone at the tip. t: they rise and sink a little
  function wall(x, y, z, R, h, col, k, n, lean = 0, t = 0) {
    const W = R + lean, half = PI / n * .72; h *= G; for (let i = 0; i < n; i++) {
      const v = (i + .5) / n * TAU, l = h * (.62 + .38 * sin(i * 2.4 + t * 5)), S = sin(v), C = cos(v); a.set(x + sin(v - half) * R, y, z + cos(v - half) * R); b.set(x + sin(v + half) * R, y, z + cos(v + half) * R); c.set(x + S * W, y + l, z + C * W); d.copy(c); ink.quad(a, b, c, d, col, k, 0);
      a.set(x + S * R, y + .05, z + C * R); c.set(x + S * W, y + l * .85, z + C * W); if (day > .05) ink.stroke(a, c, .24 * G, deep(col), k * .75 * day, .2); ink.stroke(a, c, .09 * G * (1 + .5 * day), pale(col), k * (.8 + .15 * day), .1);
    }
  }
  function one(q, u, f, k, low) {
    const n = low ? 12 : 18, floor = q.col, t = q.at / 1000 + u; size(q.x, q.y, q.z);
    if (q.form === 'streak') { const v = min(1, u * 1.5), w = max(0, v - .42); a.set(q.ax, q.ay, q.az); b.set(q.x, q.y + .5, q.z); c.lerpVectors(a, b, w); d.lerpVectors(a, b, v); ink.stroke(d, c, .62 * G, q.col, .34 * f * k, .1); line(d, c, .26 * G, q.col, .85 * f * k); return; }
    if (q.form === 'here') { const g = smooth(u * 5), R = q.size * (.7 + .3 * g) * (.6 + .4 * G); wall(q.x, q.y + .04, q.z, R, 2.3 * g, q.col, full(.75, f * k), n, .12, t); loop(m, .07, R + .1, .5, floor, full(.7, f * k)); return; }
    if (q.form === 'blow') { const g = sqrt(min(1, u * 1.8)), R = q.size * (.3 + .7 * g); wall(q.x, q.y + .04, q.z, R, 1.5 * (1 - .5 * u), q.col, full(.75, f * k), n, .35, t); loop(m, .07, R, .7, floor, full(.7, f * k)); for (let i = 0; i < 6; i++) { const g6 = i / 6 * TAU + q.at * .01; a.set(q.x + sin(g6) * R * .35, q.y + .2, q.z + cos(g6) * R * .35); b.set(q.x + sin(g6) * R * .8, q.y + .5 + 1.7 * g, q.z + cos(g6) * R * .8); line(a, b, .2 * G * (1 - .6 * u), q.col, .8 * f * k); } return; }
    const T = u * q.life / 1000, R = q.size; if (q.form === 'gather') { const g = smooth(T / 2.5), h = (.9 + 1.5 * g) * (1 + .1 * sin(T * 3)); wall(q.x, q.y + .04, q.z, R, h, q.col, full(.75, f * k), n, .1, T); loop(m, .07, R + .1, .4, floor, full(.7, f * k)); for (let i = 0; i < 2; i++) { const v = (T * .45 + i / 2) % 1; loop(m, .2 + 2 * v * g, R * (1.15 - .5 * v), .2, q.col, .8 * sin(v * PI) * f * k, T * 3 + i * PI, 3.6); } return; }
    // it stands: a low wall, a rim, and three bands that go round
    wall(q.x, q.y + .04, q.z, R, .9, q.col, full(.55, f * k), n, .1, T); loop(m, .07, R, .45, floor, full(.7, f * k)); for (let i = 0; i < 3; i++) loop(m, .35 + i * .4, R * (.92 - i * .1), .34, q.col, .75 * f * k, T * (5 - i) + i * 2.1, 2.1);
  }
  // a ball of cloud that looks at you, soft at its edge
  function puff(x, y, z, w, h, col, k) {
    const n = 9; m.set(x, y, z); for (let i = 0; i < n; i++) { const t = i / n * TAU, v = (i + 1) / n * TAU; for (const [r0, r1, k0, k1] of [[0, .62, k, k], [.62, 1, k, 0]]) { const p = (o, g, r) => o.copy(m).addScaledVector(right, sin(g) * w * r).addScaledVector(up, cos(g) * h * r); if (!r0) { a.copy(m); p(b, t, r1); p(c, v, r1); d.copy(a); } else { p(a, t, r0); p(b, v, r0); p(c, v, r1); p(d, t, r1); } ink.quad(a, b, c, d, col, k0, k1); } }
  }
  function draw(S, now, o) {
    day = 1 - max(0, min(1, (o.dark ?? 1) * 1.6)); size(o.x, o.y, o.z);
    const L = S.glow || []; for (let i = L.length - 1; i >= 0; i--) { const q = L[i], u = (now - q.at) / q.life; if (u >= 1 || u < -.1) { L.splice(i, 1); continue; } const age = now - q.at, over = q.form === 'stand' || q.form === 'gather' ? (age - q.life + 300) / 300 : (u - .5) / .5; one(q, max(0, u), smooth(age / SOFT) * (1 - smooth(over)), o.k, o.low); }
    if (o.skill && !OTHER.has(o.skill) && o.load > 0) { const col = colour(S, o.skill); wall(o.x, o.y + .04, o.z, .62, 1.7 * o.load, col, .5 * o.load * o.k, 10, .1, now / 1000); } // he gathers it
    S.puff = max(0, min(1, (S.puff || 0) + o.dt * (o.hero.cloud ? 5 : -3))); if (S.puff > 0) { // 19: the cloud he rides
      right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); const T = now / 1000, k = S.puff * o.k; puff(o.x, o.y + .06, o.z, 1.02 * S.puff, .3, 0x7f9cc4, .75 * k);
      for (let i = 0; i < 4; i++) { const s = .5 + .05 * sin(T * 2.3 + i * 2), v = (i - 1.5) * .42; puff(o.x + right.x * v, o.y + .2 + .05 * sin(T * 1.7 + i) + (i % 3 ? .08 : 0), o.z + right.z * v, s * S.puff, s * .62 * S.puff, 0xe4effa, .85 * k); }
    }
  }
  return { event, draw, comes(S, id, now) { for (const q of S.glow || []) if (q.form === 'gather' && q.id === id) q.life = min(q.life, now - q.at + 300); }, clear(S) { if (S.glow) S.glow.length = 0; S.puff = 0; } };
}

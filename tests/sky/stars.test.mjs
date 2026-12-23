// WOLKENTUIN: day and night. The light of every moment, the stars, the moon, the lamps that go on: worked out without a picture.
//   node --test tests/sky/stars.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { lightOf, lightLike } from '../../web/sky/look.js';
import { catalogue, createStars, FIGURES, moonAge, moonLit, moonSun } from '../../web/sky/stars.js';
import { createNight, turnOf } from '../../web/sky/echo/night.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { texts } from '../../web/sky/texts.js';

const L = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, AREAS = ['morning', 'clear', 'dusk', 'mist', 'golden', 'windy', 'moon'], day = lightLike();
const at = (hour, area = 'clear', wet = {}) => lightOf(lightLike(), day, hour, { [area]: 1 }, wet), sunny = m => L(m.sun) * m.pow;
// what the eye gets of a flat piece of ground, as look.js paints it: in the light of the sky (lit 1) or in the shade (lit 0); lamp: warm light on it
const seen = (alb, m, lit = 1, lamp = 0) => {
  const lum = L({ r: alb[0], g: alb[1], b: alb[2] }), c = ['r', 'g', 'b'].map((q, i) => { const deep = alb[i] * (1 + (alb[i] / lum - 1) * 0.16), shade = m.shade[q] * (1 + (m.up[q] * 1.55 - 1) * 0.55); return deep * shade * (1 - lit) + alb[i] * m.sun[q] * m.pow * 1.03 * lit; });
  const l = c[0] * 0.24 + c[1] * 0.58 + c[2] * 0.18, cold = [0.74, 0.94, 1.36]; for (let i = 0; i < 3; i++) c[i] += (l * cold[i] - c[i]) * m.dark * 0.58; [1, 0.6, 0.27].forEach((w, i) => { c[i] += alb[i] * w * lamp; }); return { r: c[0], g: c[1], b: c[2] };
};
const star = Y => (Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y); // how light it looks, 0 black .. 100 white
const GRASS = [0.16, 0.34, 0.07], PATH = [0.62, 0.50, 0.33];

test('it is light at noon and really dark at night, on every isle', () => {
  for (const a of AREAS) { const noon = at(0.41, a), night = at(0.87, a); if (a === 'moon') { assert.ok(night.dark === 1 && noon.dark > 0.9, 'the isle of the moon is always dark'); continue; }
    if (a !== 'dusk') assert.ok(sunny(noon) > 0.8, `${a}: noon ${sunny(noon)}`); assert.ok(sunny(night) < sunny(noon) * 0.2, `${a}: ${sunny(night)} of ${sunny(noon)}`); assert.ok(L(night.top) < 0.004 && L(night.mid) < 0.02, `${a}: the sky ${L(night.top)}`); assert.ok(L(night.shade) < 0.04); }
  assert.ok(at(0.41).dark === 0 && at(0.15).dark === 0 && at(0.55).dark === 0); assert.ok(at(0.41).sun.r * at(0.41).pow < 1.45, 'nothing burnt out');
});
test('dusk goes slowly: gold, red, blue, dark', () => {
  const s = [0.60, 0.665, 0.712, 0.755, 0.81].map(h => at(h)); for (let i = 1; i < s.length; i++) { assert.ok(s[i].dark > s[i - 1].dark); assert.ok(L(s[i].top) < L(s[i - 1].top)); }
  assert.ok(s[2].low.r > s[2].low.b * 1.5 && s[4].low.b > s[4].low.r, 'warm at the edge, then blue');
});
test('no jump between two moments of the day', () => { // a day is 1440 seconds: one step here is one second
  for (const a of ['clear', 'golden', 'moon']) { let was = at(0, a), worst = 0, name = ''; for (let i = 1; i <= 1440; i++) { const m = at((i / 1440) % 1, a); for (const q in m) { const d = m[q].isColor ? Math.max(Math.abs(m[q].r - was[q].r), Math.abs(m[q].g - was[q].g), Math.abs(m[q].b - was[q].b)) : /near|far|az|el|li/.test(q) ? 0 : Math.abs(m[q] - was[q]); if (d > worst) { worst = d; name = q + ' ' + i; } } was = m; } assert.ok(worst < 0.035, `${a}: ${worst} at ${name}`); }
});
test('stars: only in the dark and only when the sky is clear', () => {
  for (const h of [0, 0.05, 0.2, 0.41, 0.6, 0.66]) assert.equal(at(h).stars, 0, 'by day ' + h); assert.equal(at(0.87).stars, 1); assert.ok(at(0.712).stars > 0.1 && at(0.712).stars < 0.3);
  for (const w of ['rain', 'storm', 'mist']) { const m = at(0.87, 'clear', { [w]: 1 }); assert.ok(m.stars < 0.01, w); assert.ok(m.moon < 0.55, w); assert.ok(L(m.top) < 0.012 && L(m.fog) < 0.03, w + ' is dark too'); }
  assert.ok(at(0.41, 'moon').stars > 0.9, 'above the isle of the moon there are always stars');
  const c = catalogue(), up = s => { let n = 0; for (let i = 0; i < c.a.length; i += 4) if (c.a[i + 1] * 0.84 + 0.07 < s) n++; return n; }, l = [0.66, 0.70, 0.712, 0.735, 0.755, 0.78, 0.81].map(h => up(at(h).stars)); for (let i = 1; i < l.length; i++) assert.ok(l[i] >= l[i - 1]);
  assert.ok(l[0] === 0 && l[2] > 0 && l[2] < 80 && l[4] < 1800 && l[6] > 3000, 'first a few, then more and more: ' + l);
});
test('in the dark you still see where you walk', t => {
  const m = at(0.87), way = star(L(seen(PATH, m))), grass = star(L(seen(GRASS, m))), shade = star(L(seen(PATH, m, 0))), sky = star(L(m.low)), lamp = star(L(seen(PATH, m, 0, 0.5))), noon = star(L(seen(GRASS, at(0.41))));
  t.diagnostic(`lightness of 100: path ${way.toFixed(1)}, grass ${grass.toFixed(1)}, path in the shade ${shade.toFixed(1)}, sky at the edge ${sky.toFixed(1)}, path by your lantern ${lamp.toFixed(1)}; grass at noon ${noon.toFixed(1)}`);
  assert.ok(way - grass > 8, 'path and grass'); assert.ok(Math.abs(way - sky) > 6, 'the edge of the isle against the sky'); assert.ok(lamp > way + 12, 'light is precious'); assert.ok(noon > grass + 30, 'day is day');
});
test('the moon is the real one', () => {
  assert.ok(moonAge(Date.UTC(2000, 0, 6, 18, 14)) < 1e-9); for (const [d, k] of [[Date.UTC(2024, 3, 8, 18, 21), 0], [Date.UTC(2025, 2, 14, 6, 55), 1], [Date.UTC(2026, 7, 12, 17, 37), 0]]) assert.ok(Math.abs(moonLit(moonAge(d)) - k) < 0.03, new Date(d).toISOString());
  const s = moonSun(Date.UTC(2024, 3, 8, 18, 21)); assert.ok(s[1] > 0.02, 'a new moon stays a thin sickle'); assert.ok(moonSun(Date.UTC(2024, 3, 15, 19, 13))[0] > 0.95, 'first quarter: the light is on the right');
});
test('three figures that you find by looking', () => {
  const v = x => ({ value: x }), S = createStars({ stars: v(1), time: v(0), moon: v(1), moonAt: v(new THREE.Vector3(0.6, 0.36, -0.7)), moonSun: v(new THREE.Vector3(0, 1, 1)) }), cam = new THREE.PerspectiveCamera(64, 0.46, 0.1, 900), got = []; S.on = (k, first) => got.push(k + first);
  for (const f of FIGURES) { const m = S.figures.find(q => q.key === f.key).mid; assert.ok(m.y > 0.35 && m.y < 0.75, f.key + ' can be seen'); assert.ok(m.dot(new THREE.Vector3(0.6, 0.36, -0.7).normalize()) < 0.9, 'not behind the moon'); cam.lookAt(m.x * 9, m.y * 9, m.z * 9); cam.updateMatrixWorld(); for (let i = 0; i < 150; i++) S.update(1 / 30, cam, 1688); assert.ok(S.lines.visible); for (const [a, b] of f.l) assert.ok(f.p[a] && f.p[b]); }
  assert.deepEqual(got, ['turtletrue', 'woktrue', 'dragontrue']); for (const f of FIGURES) for (const l of ['nl', 'zh']) assert.ok(texts(l).has('star.' + f.key)); cam.lookAt(0, -1, -9); cam.updateMatrixWorld(); for (let i = 0; i < 300; i++) S.update(1 / 30, cam, 1688); assert.equal(S.lines.visible, false); S.dispose();
});
test('lamps go on one after another, and out in the morning; your own lantern in the dark only, and not indoors', () => {
  const C = makeCourse({}), sound = { inside: 0 }, look = { dusk: 0, U: { time: { value: 0 }, dark: { value: 0 }, fogNear: { value: 20 }, fogFar: { value: 400 } }, glows(l) { this.soft = l; }, torch(x, y, z, k) { this.mine = k; }, toon: () => new THREE.MeshBasicMaterial() }, w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), renderer: { domElement: { height: 844 } } }, root = new THREE.Group(), N = createNight({ w, C, look, you: { root, bones: { hand_l: new THREE.Object3D() } }, resto: () => sound, t: k => k });
  const hour = h => { look.dusk = look.U.dark.value = at(h).dark; for (let i = 0; i < 12; i++) N.update(0.13); return C.lanterns.filter(l => l.eve).length; }, moon = hour(0.41), n = C.lanterns.length; assert.ok(moon < n / 2); assert.equal(look.mine, 0); C.lanterns[0].lit = true;
  const l = [0.67, 0.69, 0.70, 0.712, 0.725, 0.74, 0.80].map(hour); for (let i = 1; i < l.length; i++) assert.ok(l[i] >= l[i - 1]); assert.ok(l[2] > moon && l[2] < n && l[3] > l[2], 'one after another: ' + l); assert.equal(l[6], n); assert.ok(look.mine > 0.8); assert.ok(look.soft.every(q => q.lit));
  sound.inside = 1; hour(0.87); assert.equal(look.mine, 0, 'indoors it is put away'); sound.inside = 0; hour(0.87); assert.ok(look.mine > 0.8); hour(0.97); assert.equal(hour(0.05), moon); assert.equal(C.lanterns[0].lit, false); assert.ok(look.soft.every(q => !q.lit)); assert.equal(look.mine, 0); N.dispose();
  const T = Array.from({ length: 48 }, (_, i) => turnOf(i, 48)); assert.equal(new Set(T.map(v => v.toFixed(4))).size, 48);
});
test('many lamps together stay a warm round, never a white hole', () => { // the same sum as in look.js: `glim`
  const src = readFileSync(new URL('../../web/sky/look.js', import.meta.url), 'utf8'), m = src.match(/col \+= alb \* glim \* mix\( 1\.0, ([\d.]+) \* \( 1\.0 - exp\( - q \* ([\d.]+) \) \) \/ max\( q, 0\.001 \), skNight \)/); assert.ok(m, 'look.js presses the lamps together');
  const f = q => +m[1] * (1 - Math.exp(-q * +m[2])); assert.ok(f(0.3) > 0.24, 'one lantern keeps its light'); assert.ok(f(6) < 0.95); for (let q = 0; q < 6; q += 0.1) assert.ok(f(q + 0.1) > f(q));
});
test('in a fight at night your light hangs above the field, afterwards it comes back to you', () => {
  const look = { dusk: 1, U: { time: { value: 0 }, dark: { value: 1 }, fogNear: { value: 20 }, fogFar: { value: 400 } }, glows() {}, torch(...a) { this.mine = a; }, toon: () => new THREE.MeshBasicMaterial() }, w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), renderer: { domElement: { height: 844 } } }, D = { on: true, site: { x: 9, y: 1, z: -4 } }, root = new THREE.Group();
  const N = createNight({ w, C: makeCourse({}), look, you: { root, bones: { hand_l: new THREE.Object3D() } }, duel: () => D, t: k => k }), go = () => { for (let i = 0; i < 60; i++) N.update(0.05); };
  go(); assert.ok(Math.abs(look.mine[0] - 9) < 0.01 && Math.abs(look.mine[2] + 4) < 0.01 && look.mine[3] > 1.8); root.visible = false; go(); assert.ok(look.mine[3] > 1.8, 'also when you are not in the picture'); root.visible = true; D.on = false; D.site = null; go(); assert.ok(Math.abs(look.mine[0]) < 0.5 && look.mine[3] < 1.7); N.dispose();
});

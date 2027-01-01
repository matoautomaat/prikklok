// WOLKENTUIN: the colours of a day (web/sky/look.js), the owner's wish 19.   node --test tests/sky/day_colours.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCENT, CURVE, EASE, WASH, lightOf, lightLike, plainHour } from '../../web/sky/look.js';

const day = lightLike(), at = (clock, area = 'clear', wet = {}) => lightOf(lightLike(), day, plainHour(clock), { [area]: 1 }, wet), L = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
const MOMENTS = { dawn: .962, sunrise: .03, morning: .14, midday: .4, golden: .572, sunset: .64, dusk: .72, night: .85 };
const far = (a, b) => ['top', 'mid', 'low', 'cl', 'fog', 'sun'].reduce((n, q) => { const f = c => [c.r, c.g, c.b].map(v => Math.cbrt(Math.max(0, v))); const x = f(a[q]), y = f(b[q]); return n + Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }, 0);

test('the clock of the light only goes forward, and once round', () => {
  for (let i = 1; i < CURVE.length; i++) assert.ok(CURVE[i][0] > CURVE[i - 1][0] && CURVE[i][1] > CURVE[i - 1][1]); assert.ok(Math.abs(CURVE.at(-1)[1] - 1 - CURVE[0][1]) < 1e-9, 'no jump at midnight of the clock');
});
test('eight moments, each with its own colours', () => {
  const l = Object.entries(MOMENTS); for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const d = far(at(l[i][1]), at(l[j][1])), near = l[i][0] === 'midday' && l[j][0] === 'morning'; assert.ok(d > (near ? .12 : .4), `${l[j][0]} and ${l[i][0]}: ${d.toFixed(2)}`); }
  const m = Object.fromEntries(l.map(([k, h]) => [k, at(h)])); assert.ok(m.dawn.low.r > m.dawn.low.g * 1.5 && m.dawn.top.b > m.dawn.top.r * 2, 'rose under blue'); assert.ok(m.sunset.low.r > m.sunset.low.b * 2 && m.sunset.mid.b > m.sunset.mid.g * 1.5, 'orange under violet'); assert.ok(m.dusk.mid.b > m.dusk.mid.r * 3 && m.dusk.dark > .4 && m.dusk.stars > .1, 'deep blue with the first stars');
});
test('the bright day and the dark night stay as long as they are loved', () => {
  let bright = 0, dark = 0; for (let i = 0; i < 1440; i++) { const m = at(i / 1440); if (m.dark === 0 && m.turn < .3) bright++; if (m.dark > .98) dark++; } assert.ok(bright > 560, 'bright ' + bright); assert.ok(dark > 200, 'dark ' + dark);
});
test('nowhere a jump, in the time of the clock, in any land', () => { // one step is one second
  for (const a of [...Object.keys(ACCENT), 'moon', 'hollow', 'demon']) { let was = at(0, a), worst = 0, name = ''; for (let i = 1; i <= 1440; i++) { const m = at(i / 1440 % 1, a); for (const q in m) { if (/near|far|az|el|li/.test(q)) continue; const d = m[q].isColor ? Math.max(...['r', 'g', 'b'].map(k => Math.abs(m[q][k] - was[q][k]))) : Math.abs(m[q] - was[q]); if (d > worst) { worst = d; name = q + ' ' + i; } } was = m; } assert.ok(worst < .03, `${a}: ${worst} at ${name}`); }
});
test('every land brings its own accent when the sky turns, and only then', () => {
  for (const k of ['dawn', 'sunset']) { const hue = a => { const c = at(MOMENTS[k], a).cl, s = L(c); return [c.r / s, c.g / s, c.b / s]; }, l = ['high', 'haunted', 'evening', 'salt', 'storm'].map(hue); for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(...l[i].map((v, n) => v - l[j][n])) > .05, k + ' ' + i + ' ' + j); }
  const v = at(MOMENTS.sunset, 'haunted').cl; assert.ok(v.b > v.g, 'violet over the haunted garden'); for (const a in ACCENT) assert.ok(at(.3, a).turn === 0 || at(.3, a).turn < 1e-6); for (const q in WASH) assert.ok(day[q].isColor); for (const a in EASE) assert.ok(EASE[a] >= 0 && EASE[a] < 1);
});
test('you can see a fight at every hour: the ground never gets darker than the night was', () => {
  for (const a of Object.keys(ACCENT)) { const n = at(.85, a), base = L(n.shade) + L(n.sun) * n.pow; for (let i = 0; i < 48; i++) { const m = at(i / 48, a); assert.ok(L(m.shade) + L(m.sun) * m.pow >= base * .98, `${a} ${i}`); assert.ok(m.near >= Math.min(n.near, at(.3, a).near) * .74 && m.far >= Math.min(n.far, at(.3, a).far) * .9, `${a} ${i}: as far as by day`); } }
});

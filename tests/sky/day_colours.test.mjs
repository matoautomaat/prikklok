// WOLKENTUIN: the colours of a day (stars.js, at the end): every hour its own, six days that differ, soft all the way, bright days, dark nights, the same for everybody. Worked out without a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lightOf, lightLike } from '../../web/sky/look.js';
import { DAYS, lightHour, lit, OWNSKY, paletteOf, ROWS, TURN } from '../../web/sky/stars.js';
import { skyAt, DAY } from '../../web/sky/echo/rules/clock.js';
const L = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, day = lightLike(), HUES = Object.keys(lightLike()).filter(k => lightLike()[k].isColor), SKY = ['top', 'mid', 'low', 'fog', 'cl', 'cm'];
const at = (clock, row, area = 'clear') => lightOf(lightLike(), day, lightHour(clock), { [area]: 1 }, {}, null, 0, row), apart = (a, b, l = SKY) => l.reduce((n, q) => n + Math.hypot(Math.cbrt(a[q].r) - Math.cbrt(b[q].r), Math.cbrt(a[q].g) - Math.cbrt(b[q].g), Math.cbrt(a[q].b) - Math.cbrt(b[q].b)), 0) / l.length;
const row = d => paletteOf(d), all = [...Array(ROWS).keys()];
// clock: dawn .975, sunrise .005, golden morning .06, morning .2, noon .45, golden afternoon .575, sunset .645, dusk .70, blue hour .75, night .87
const HOURS = { dawn: .975, sunrise: .005, golden: .06, morning: .2, noon: .45, afternoon: .575, sunset: .645, dusk: .70, blue: .75, night: .87 };

test('ten hours, and each looks unlike the one before', () => { for (const r of all) { const l = Object.values(HOURS).map(h => at(h, r)); l.forEach((m, i) => { const was = l[(i + 9) % 10]; assert.ok(apart(m, was) > 0.03, `${Object.keys(HOURS)[i]} of day ${r}: ${apart(m, was).toFixed(3)}`); }); } });
test('every hour lasts: none of them is over in a moment', () => { for (const [a, b] of [[.945, .99], [0, .03], [.03, .11], [.55, .61], [.625, .67], [.68, .725], [.735, .79]]) assert.ok((b - a) * 24 * 60 >= 40); let was = lightHour(0); for (let i = 1; i < 1440; i++) { const h = lightHour(i / 1440); assert.ok(h >= was && h - was < 0.0016, 'the light goes on, never by leaps: ' + i); was = h; } assert.ok(lightHour(1) === 0 && lightHour(-0.1) === lightHour(0.9)); });
test('six days, no two alike in the morning or the evening, and never twice the same after another', () => {
  for (const h of ['sunrise', 'sunset', 'dusk']) for (const a of all) for (const b of all) if (a < b) assert.ok(apart(at(HOURS[h], a), at(HOURS[h], b)) > 0.02, `${h}: ${a} and ${b}`);
  assert.deepEqual(new Set([0, 1, 2, 3, 4, 5].map(row)).size, 6); for (let d = 0; d < 40; d++) assert.notEqual(row(d), row(d + 1)); assert.ok(row(-1) >= 0 && row(1e6) < ROWS); assert.equal(DAYS.length, ROWS);
});
test('soft from one into the other, all day long, and the next day begins unseen', () => { // one step is one second of six whole days
  for (const area of ['clear', 'golden', 'mist', 'moon']) { let was = null, worst = 0, name = ''; for (let i = 0; i <= 1440 * 6; i++) { const c = i / 1440, h = c - Math.floor(c), m = at(h, row(Math.floor(c) + (h >= TURN))); if (was) for (const q of HUES) { const d = Math.max(Math.abs(m[q].r - was[q].r), Math.abs(m[q].g - was[q].g), Math.abs(m[q].b - was[q].b)); if (d > worst) { worst = d; name = q + ' ' + i; } } was = m; } assert.ok(worst < 0.03, `${area}: ${worst.toFixed(3)} at ${name}`); }
});
test('days stay bright and nothing burns out, nights stay really dark with stars, whatever the day', () => {
  for (const r of all) { for (const h of [.2, .3, .45]) { const m = at(h, r); assert.ok(L(m.sun) * m.pow > 0.8 && m.dark === 0 && m.stars === 0); } for (let i = 0; i < 100; i++) { const m = at(i / 100, r); assert.ok(m.sun.r * m.pow < 1.45, `${r} ${i}`); assert.ok(L(m.top) <= L(m.low) + 0.02, 'lighter at the edge ' + r + ' ' + i); }
    for (const h of [.81, .87, .93]) for (const a of ['clear', 'golden', 'mist']) { const m = at(h, r, a); assert.ok(m.stars === 1 && L(m.top) < 0.004 && L(m.mid) < 0.02 && L(m.shade) < 0.04, `${r} ${h} ${a}`); } }
  let n = 0; for (let i = 0; i < 1440; i++) n += at(i / 1440, 0).dark > 0.9; assert.ok(n > 180 && n < 420, 'minutes of real night: ' + n / 60);
});
test('the sky belongs to everybody in the evening, a garden keeps its own light at noon; a haunted house always', () => { assert.ok(lit(.665) > .6 && lit(.41) === 0 && lit(.85) === 0); const gap = (h, r) => apart(at(h, r, 'golden'), at(h, r, 'windy')); assert.ok(gap(.645, 1) < gap(.45, 1)); for (const a of ['haunted', 'demon', 'cave']) assert.ok(apart(at(.645, 1, a), at(.645, 4, a)) < 0.045, a); });
test('everybody sees the same day: it comes from the clock of the server', () => { const t = Date.UTC(2027, 0, 1); assert.equal(skyAt(t).day, Math.floor(t / DAY)); assert.equal(skyAt(t + DAY).day, skyAt(t).day + 1); });
test('the three lands with a light of their own get a morning and an evening in their own colour, the other lands the sky of the day', () => {
  const hue = c => { const s = L(c); return [c.r / s, c.g / s, c.b / s]; }; assert.deepEqual(Object.keys(OWNSKY), ['haunted', 'evening', 'storm']);
  for (const r of all) { for (const h of ['sunrise', 'sunset']) { const l = Object.keys(OWNSKY).map(a => hue(at(HOURS[h], r, a).cl)); for (let i = 0; i < 3; i++) assert.ok(Math.hypot(...l[i].map((v, n) => v - l[(i + 1) % 3][n])) > .1, `${h} ${r} ${i}`); }
    for (const a in OWNSKY) { assert.ok(apart(at(HOURS.noon, r, a), at(HOURS.sunset, r, a)) > .03, `${a}: an evening`); assert.ok(apart(at(HOURS.noon, r, a), at(.4, r, a)) < .004); } const v = at(HOURS.sunset, r, 'haunted').cl; assert.ok(v.b > v.g * 1.2 && v.b > v.r, 'violet over the haunted garden'); const e = at(HOURS.sunset, r, 'storm').cl; assert.ok(e.r > e.b * 1.3, 'embers over the mountain'); }
  for (const a in OWNSKY) { const n = at(HOURS.night, 0, a), base = L(n.shade) + L(n.sun) * n.pow; let was = null, worst = 0; for (let i = 0; i <= 1440; i++) { const m = at(i / 1440 % 1, 4, a); assert.ok(L(m.shade) + L(m.sun) * m.pow >= base * .98, 'never darker than its night'); if (was) for (const q of HUES) worst = Math.max(worst, Math.abs(m[q].r - was[q].r), Math.abs(m[q].g - was[q].g), Math.abs(m[q].b - was[q].b)); was = m; } assert.ok(worst < .03, a + ' softly ' + worst); }
});

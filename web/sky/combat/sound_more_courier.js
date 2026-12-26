// The sounds of 59 Iron Courier: a whistle and a horn, an engine that howls in and brakes, the clicking of the change, heavy steps, a mortar, its shell, and a metal ROAR.
// Everything from formulas, no recordings; tools: sound_spells.js. The clicks come at the moments the parts arrive (CLICKS of courier_body.js).
import { wave, air, grain, fall } from './sound_wave.js';
import { CLICKS } from './courier_when.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, exp, min, max, PI, abs, tanh } = Math, TAU = PI * 2, R = SPELLS[59], HZ = 32000, CHANGE = (R.up - R.post) / 60, DRIVE = (R.post - R.wind) / 60;
const clank = (f, t, k) => t > 0 ? min(1, t / .0012) * exp(-t * k) * (.5 * sin(TAU * f * t) + .34 * sin(TAU * f * 1.51 * t + 1) + .26 * sin(TAU * f * 2.83 * t) * exp(-t * k) + .2 * sin(TAU * f * 4.17 * t) * exp(-t * k * 2)) : 0; // iron on iron: tones that do not fit each other
const trod = new WeakMap(); // how far each has walked since its last step
const saw = p => 2 * (p % 1) - 1;
// a mouth: two narrow bands of the voice let through (state variable filters)
const band = (s, n, x, f, q) => { const l = s[n + 'l'] || 0, b = s[n + 'b'] || 0, g = 2 * sin(PI * min(.24, f / HZ)), h = x - l - q * b, y = b + g * h; s[n + 'b'] = y; s[n + 'l'] = l + g * y; return y; };
const motor = (s, f, rough) => { s.p = (s.p || 0) + f / HZ; const v = saw(s.p) * .6 + saw(s.p * .5) * .5 + saw(s.p * 1.502) * .25; s.m = (s.m || 0) + (tanh(v * rough) - (s.m || 0)) * .16; return s.m; };

function voice() { // the roar, one second: a low growl that opens, iron that scrapes along with it, a tone that falls, a little too loud for its own throat
  const r = grain(599), q = grain(598); return wave(1.25, (t, s) => {
    const e = min(1, t / .07) * (t < .78 ? 1 : exp(-(t - .78) * 6.5)), u = min(1, t / 1.05), f = 74 + 34 * sin(PI * min(1, u * 1.25)) - 26 * u + 3 * sin(TAU * 6.1 * t); s.p = (s.p || 0) + f / HZ; s.j = (s.j || 0) + ((r() > .2 ? 1 : .55) - (s.j || 0)) * .004;
    const flutter = .62 + .38 * sin(TAU * 31 * t + 2 * sin(TAU * 4 * t)), throat = (saw(s.p) + .8 * saw(s.p * .5) + .35 * r()) * flutter, open = sin(PI * min(1, .15 + u * .95));
    const mouth = band(s, 'a', throat, 260 + 420 * open, .22) * .8 + band(s, 'c', throat, 900 + 700 * open, .16) * .5 + band(s, 'd', throat, 120, .5) * .9;
    const scrape = band(s, 'e', q() * (.5 + .5 * sin(TAU * 43 * t)), 2350 - 900 * u, .06) * .5 + .12 * sin(TAU * 613 * t + 5 * sin(TAU * 87 * t)) * flutter;
    return e * tanh(1.7 * (mouth + .5 * scrape * min(1, t / .2) + .45 * fall(210, 52, 3.4, t)));
  }, .97, .12);
}
export default {
  ids: [59],
  make: { 59: {
    whistle: () => { const r = grain(591); return wave(.34, (t, s) => { const u = t / .34, f = t < .13 ? 1500 + 5200 * t : 1500 + 700 * sin(PI * (t - .13) / .21); s.p = (s.p || 0) + f / HZ; return min(1, t / .02) * (t > .115 && t < .145 ? .25 : 1) * (sin(TAU * s.p) + .12 * air(s, r, .7, .4)) * (1 - u * u * .4); }, .5, .05); },
    horn: () => wave(.5, (t, s) => { const on = t < .16 ? 1 : t < .22 ? 0 : 1; s.g = (s.g || 0) + (on - (s.g || 0)) * .006; const v = tanh(1.6 * (saw(t * 311) + saw(t * 392) + .4 * saw(t * 622))); s.l = (s.l || 0) + (v - (s.l || 0)) * .3; return s.g * s.l; }, .55, .06), // two tones, twice
    drive: () => { const r = grain(592), z = {}, D = DRIVE; return wave(D + .55, (t, s) => { // from far to right beside you, then the tyres
      const u = min(1, t / D), near = .12 + .88 * u * u, stop = max(0, t - D), f = u < .62 ? 88 + 150 * u : 181 - 130 * (u - .62) / .38; const eng = motor(s, f * (1 + .012 * sin(TAU * 13 * t)), 2.4) * exp(-stop * 5);
      const skid = t > D * .5 && t < D + .12 ? min(1, (t - D * .5) / .08) * min(1, (D + .12 - t) / .1) : 0, cry = .4 * sin(TAU * (1010 - 240 * (t - D * .5)) * t + 2.6 * sin(TAU * 71 * t)) + .8 * air(z, r, .75, .3); return near * (1.15 * eng + .55 * skid * cry) + .4 * fall(120, 45, 12, stop) * (stop > 0 ? exp(-stop * 7) : 0); }, .85, .14); },
    change: () => { const r = grain(593), at = CLICKS.map((c, i) => [c * CHANGE, 330 + 150 * (i % 4) + 34 * i, i % 3 === 0 ? 1 : .6]); return wave(CHANGE + .25, (t, s) => { // clicks and clanks where the parts arrive, small motors in between, steam
      let v = 0; for (const [a, f, k] of at) if (t > a && t < a + .22) v += k * (clank(f, t - a, 26) + (t - a < .012 ? .8 * r() : 0) + (k === 1 ? .8 * fall(150, 60, 40, t - a) * exp(-(t - a) * 24) : 0));
      const u = min(1, t / CHANGE), beat = t * 7 % 1; s.q = (s.q || 0) + (240 + 520 * u + 260 * beat) / HZ; const servo = saw(s.q) * .16 * sin(PI * beat) * (u < 1 ? 1 : 0); s.v = (s.v || 0) + (servo - (s.v || 0)) * .35; return v + s.v + .3 * air(s, r, .8, .5) * max(0, sin(TAU * 1.4 * t)) ** 6 * (u < 1 ? 1 : 0); }, .8, .1); },
    bump: () => { const r = grain(589); return wave(.5, (t, s) => tanh(1.5 * (1.3 * fall(168, 42, 20, t) * exp(-t * 9) + .8 * air(s, r, .5 * exp(-t * 20) + .06, .05) * exp(-t * 14) + (t < .006 ? .8 * r() : 0))) + .4 * clank(238, t - .012, 13) + .22 * clank(421, t - .07, 18), .94, .06); }, // a body under a bumper: a dull blow, sheet iron that rattles after it
    step: () => { const r = grain(594); return wave(.6, (t, s) => 1.2 * fall(112, 34, 15, t) * exp(-t * 7) + .3 * clank(196, t, 14) + .7 * air(s, r, .25, .04) * exp(-t * 13), .9, .06); },
    roar: voice,
    fire: () => { const r = grain(595); return wave(.55, (t, s) => 1.3 * fall(230, 44, 24, t) * exp(-t * 9) + .9 * air(s, r, .6 * exp(-t * 18) + .06, .05) * exp(-t * 11) + .35 * clank(262, t - .015, 11), .92, .06); }, // a mortar: a thump out of a pipe
    boom: () => { const r = grain(596); return wave(1.25, (t, s) => { const z = air(s, r, .5 * exp(-t * 6) + .035, .02); return tanh(1.6 * (1.1 * fall(150, 30, 11, t) * exp(-t * 4.2) + 1.6 * z * exp(-t * 3.4) + (t < .008 ? r() : 0))) + .25 * air(s.y ||= {}, r, .4, .2) * exp(-t * 5) * (abs(r()) > .93 ? 3 : .3); }, .95, .2); },
    lift: () => wave(.42, (t, s) => { s.p = (s.p || 0) + (170 + 420 * t) / HZ; s.v = (s.v || 0) + (saw(s.p) * sin(PI * t / .42) - (s.v || 0)) * .25; return s.v; }, .4, .04),
    fold: () => { const r = grain(597), at = [.08, .2, .3, .42, .52, .62, .7, .78, .86, .95]; return wave(1.15, (t, s) => { let v = 0; at.forEach((a, i) => { if (t > a && t < a + .2) v += (i === 9 ? 1.3 : .7) * (clank(760 - 48 * i, t - a, 24) + (t - a < .01 ? .6 * r() : 0)); }); s.q = (s.q || 0) + (720 - 460 * min(1, t)) / HZ; s.v = (s.v || 0) + (saw(s.q) * .14 * (t < .95 ? 1 : 0) - (s.v || 0)) * .3; return v + s.v; }, .7, .08); },
    leave: () => wave(1.7, (t, s) => { const u = t / 1.7; return min(1, t / .08) * (1 - u) ** 1.4 * motor(s, 70 + 130 * min(1, t * 1.6) - 26 * u, 2.2); }, .7, .2),
  } },
  cue(ev, F, S) {
    if (ev.skill !== 59) return; const s = ev.stage;
    if (s === 'wind') S.play(59, 'whistle', .4);
    if (s === 'start') { S.play(59, 'drive', .62); S.play(59, 'horn', .3, { lag: .2 }); S.play(59, 'change', .5, { lag: DRIVE }); }
    if (s === 'pulse') { if (ev.n) S.play(59, 'fire', ev.n < 0 ? .5 : .55, { rate: .94 + .04 * abs(ev.n % 4), lag: ev.n < -1 ? (-ev.n - 1) * .08 : 0 }); else S.play(59, 'lift', .3); }
    if (s === 'land') S.play(59, 'boom', ev.n < 0 ? .52 : .6, { rate: .92 + .05 * abs(ev.n % 4) });
    if (s === 'peak') { if (ev.what === 'roar') S.play(59, 'roar', .72); else if (ev.what === 'bump') { const n = F.hero.courier?.met.size || 1; S.play(59, 'bump', n > 1 ? .36 : .78, { rate: 1.12 - .06 * min(n, 4) }); } else S.play(59, 'step', ev.what === 'step' ? .68 : .75); }
    if (s === 'end') { S.play(59, 'fold', .45); S.play(59, 'horn', .22, { lag: 1.02, rate: 1.04 }); S.play(59, 'leave', .42, { lag: 1 }); }
  },
  step(F, dt, S) { // its feet, as often as the picture sets one down
    const m = F.hero.courier; if (!m || m.gone || m.n < R.free) return; const p = m.p, l = trod.get(m) || { x: p.x, z: p.z, way: 0 }; trod.set(m, l); l.way += Math.hypot(p.x - l.x, p.z - l.z); l.x = p.x; l.z = p.z; if (l.way > 1.05) { l.way -= 1.05; S.play(59, 'step', .24, { rate: 1.12 }); }
  },
};

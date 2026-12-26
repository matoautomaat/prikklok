// The sounds of 9 Phoenix Dive, 20 Skyflight, 28 Magnet Float and 33 Short Leap. From formulas, no recordings; tools: sound_spells.js.
// Each one begins with something no other spell has: the cry of a bird, three beats of a wing with a flute, a hum that wobbles, a zip and a pop.
import { wave, air, grain, fall, ring } from './sound_spells.js';
const { sin, exp, min, max, PI, abs, hypot } = Math, TAU = PI * 2, on = (t, s = .004) => t > 0 ? min(1, t / s) : 0;
const bell = (f, t, k) => t > 0 ? on(t, .002) * exp(-t * k) * (.6 * sin(TAU * f * t) + .3 * sin(TAU * f * 2.4 * t) * exp(-t * k)) : 0;
let hum = null, wind = null, flight = null, slam = false, leap = null, x = 0, z = 0;
const quiet = () => { hum?.stop(.12); wind?.stop(.08); hum = wind = null; };
export default {
  ids: [9, 20, 28, 33],
  make: {
    9: {
      cry: () => wave(.5, (t, s) => { const u = t / .42, f = u < .22 ? 1150 + 4600 * u : 2160 - 900 * (u - .22) + 90 * sin(TAU * 21 * t); s.p = (s.p || 0) + f / 32000; return u > 1 ? 0 : on(t, .012) * (1 - u) ** .7 * (.6 * sin(TAU * s.p) + .3 * sin(TAU * s.p * 2) + .12 * sin(TAU * s.p * 3)); }, .5, .03),
      land: () => { const r = grain(92); return wave(1.1, (t, s) => { s.k = r() > .9975 ? 1 : (s.k || 0) * .985; return 1.1 * fall(150, 44, 14, t) * exp(-t * 6) + .9 * air(s, r, .22 * exp(-t * 3) + .05, .03) * on(t, .01) * exp(-t * 4) + .5 * s.k * r() * exp(-t * 2.5); }, .85, .08); },
      wing: () => { const r = grain(94); return wave(.42, (t, s) => { const e = on(t, .05) * exp(-t * 9); return e * (1.5 * air(s, r, .1 + .22 * exp(-t * 7), .05) + .7 * sin(TAU * (70 - 45 * t) * t)); }, .7, .04); }, // one great beat of burning wings
      echo: () => wave(.6, (t, s) => { const f = 1500 + 500 * sin(PI * min(1, t / .5)) + 60 * sin(TAU * 17 * t); s.p = (s.p || 0) + f / 32000; return sin(PI * min(1, t / .58)) ** 1.5 * (.5 * sin(TAU * s.p) + .2 * sin(TAU * s.p * 2)); }, .3, .03),
    },
    20: {
      beat: () => { const r = grain(201); return wave(.62, (t, s) => { let e = 0; for (const [i, l] of [1, .8, .65].entries()) { const q = t - i * .19; if (q > 0) e += l * min(1, q / .03) * exp(-q * 22); } return e * (1.2 * air(s, r, .12, .03) + .5 * sin(TAU * 92 * t)); }, .6, .03); },
      flute: () => wave(1.25, t => [[587.3, 0, .5], [880, .22, .95]].reduce((o, [f, at, l]) => { const q = t - at; return q < 0 || q > l ? o : o + on(q, .05) * min(1, (l - q) / .2) * (.6 * sin(TAU * f * t + .35 * sin(TAU * 5 * t)) + .12 * sin(TAU * f * 2 * t)); }, 0), .4, .05),
      wind: () => { const r = grain(203); return ring(1.6, (t, s) => air(s, r, .1 + .04 * sin(TAU * t / 1.6), .04), .4); },
      drop: () => wave(.36, (t, s) => { s.p = (s.p || 0) + (1500 - 3300 * t) / 32000; return on(t, .02) * min(1, (.36 - t) / .05) * (.6 * sin(TAU * s.p) + .15 * sin(TAU * s.p * 2)); }, .35, .02),
      land: () => { const r = grain(205); return wave(.55, (t, s) => .9 * fall(120, 60, 12, t) * exp(-t * 12) + 1.4 * air(s, r, .5 * exp(-t * 9) + .1, .1) * on(t, .008) * exp(-t * 8), .75, .04); },
    },
    28: {
      hum: () => ring(1.5, t => { const w = .5 + .5 * sin(TAU * 6 * t); return .3 * sin(TAU * 148 * t) + .4 * sin(TAU * 740 * t) * w * w + .3 * sin(TAU * 1112 * t) * (1 - w) ** 2 + .12 * sin(TAU * 1852 * t) * w; }, .5),
      up: () => wave(.7, (t, s) => { s.p = (s.p || 0) + (60 + 190 * min(1, t / .5) ** 2) / 32000; const q = 2 * abs(2 * (s.p % 1) - 1) - 1; return on(t, .03) * min(1, (.7 - t) / .25) * q * (.5 + .5 * sin(TAU * (9 + 14 * t) * t)) + .35 * bell(1860, t - .42, 14); }, .55, .03),
      down: () => wave(.6, (t, s) => { s.p = (s.p || 0) + 230 * exp(-t * 3.4) / 32000; const q = 2 * abs(2 * (s.p % 1) - 1) - 1; return on(t, .01) * exp(-t * 4) * q * (.6 + .4 * sin(TAU * 11 * t)); }, .4, .04),
    },
    33: {
      zip: () => wave(.1, (t, s) => { s.p = (s.p || 0) + (420 + 32000 * t * t * 8 + 9000 * t) / 32000; return sin(PI * t / .1) * (.7 * sin(TAU * s.p) + .2 * sin(TAU * 2 * s.p)); }, .4, .004),
      pop: () => wave(.22, t => on(t, .001) * (sin(TAU * (520 * t + 2600 * t * t)) * exp(-t * 34) + .35 * sin(TAU * 1950 * t) * exp(-t * 95)) + .3 * bell(2350, t - .05, 26), .7, .01),
    },
  },
  cue(ev, F, S) {
    if (ev.stage !== 'wind') return;
    if (ev.skill === 9) S.play(9, 'cry', .5);
    if (ev.skill === 20) { S.play(20, 'beat', .55); S.play(20, 'flute', .4, { lag: .16 }); }
    if (ev.skill === 28) S.play(28, 'up', .5);
    if (ev.skill === 33) { leap = F; x = F.player.x; z = F.player.z; }
  },
  step(F, dt, S) {
    const H = F.hero, p = F.player, now = H.flight || null;
    if (leap === F) { if (hypot(p.x - x, p.z - z) > .5) { S.play(33, 'zip', .45); S.play(33, 'pop', .6, { lag: .09 }); leap = null; } else if (H.action?.skill !== 33) leap = null; x = p.x; z = p.z; }
    if (now === 'glide' && H.slam && !slam) { slam = true; S.play(20, 'drop', .42); }
    if (now === flight) return;
    if (flight === 'dive') { S.play(9, 'land', .66); S.play(9, 'echo', .3, { lag: .12 }); } if (flight === 'glide' && slam) S.play(20, 'land', .65); if (flight === 'hover' && hum) S.play(28, 'down', .4);
    quiet(); slam = false; flight = now; if (now === 'hover') hum = S.loop(28, 'hum', .16); if (now === 'dive') S.play(9, 'wing', .55, { lag: .06 }); if (now === 'glide') wind = S.loop(20, 'wind', .14);
  },
};

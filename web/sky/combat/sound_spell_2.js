// The sounds of 8 Meteorenregen, 16 Dubbelgangers, 40 Tijgermoed, 41 Bladendans, 25 Heilbron and 42 Zwaluwpijlen. All from formulas; tools: sound_spells.js.
import { wave, air, grain, fall, ring } from './sound_wave.js';
import { LANDS } from './spell_records.js';
const { sin, exp, min, max, PI, abs, random } = Math, TAU = PI * 2;
const bell = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .004) * (.6 * sin(TAU * f * t) + .22 * sin(TAU * f * 2.01 * t) + .14 * sin(TAU * f * 3.9 * t) * exp(-t * k * 2)) : 0;
const glass = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .002) * (.55 * sin(TAU * f * t) + .35 * sin(TAU * f * 2.76 * t) * exp(-t * k) + .18 * sin(TAU * f * 5.4 * t) * exp(-t * k * 2)) : 0; // a thin bar of metal
const warm = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .03) * (.7 * sin(TAU * f * t) + .2 * sin(TAU * f * 2 * t) + .1 * sin(TAU * f * 3 * t) * exp(-t * 6)) : 0;
let rumble = null, breath = 0, rung = -9, now = 0;
const quiet = s => { rumble?.stop(s); rumble = null; };
export default {
  ids: [8, 16, 40, 41, 25, 42],
  make: {
    8: {
      fist: () => { const r = grain(81); return wave(.4, (t, s) => .9 * fall(150, 48, 22, t) * exp(-t * 11) + .5 * air(s, r, .2, .04) * exp(-t * 20), .7); },
      rumble: () => { const r = grain(82); return ring(1.3, (t, s) => { s.w = (s.w || 0) + (r() - (s.w || 0)) * .004; return air(s, r, .05, .008) * (1 + 9 * s.w) + .3 * sin(TAU * 46 * t + 2 * sin(TAU * 3.1 * t)) + (r() > .9985 ? .5 : 0) * r(); }, .7); },
      burst: () => { const r = grain(83); return wave(1.05, (t, s) => 1.1 * fall(130, 36, 13, t) * exp(-t * 4.6) + .6 * fall(420, 110, 24, t) * exp(-t * 13) + 1.2 * air(s, r, .34 * exp(-t * 5) + .04, .03) * exp(-t * 5.5), .95, .06); },
      stones: () => { const r = grain(84), at = Array.from({ length: 17 }, (_, i) => .02 + i * .052 + .03 * abs(r())), f = at.map(() => 420 + 900 * abs(r())), v = at.map((_, i) => (.35 + .65 * abs(r())) * (1 - i / 24)); return wave(1.05, t => { let o = 0; for (let i = 0; i < at.length; i++) { const q = t - at[i]; if (q > 0 && q < .08) o += v[i] * exp(-q * 85) * (sin(TAU * f[i] * q) + .5 * sin(TAU * f[i] * 2.3 * q)); } return o; }, .5); },
    },
    16: { // one thin note along the edge; then the cut again, and again, each softer
      glint: () => { const r = grain(161); return wave(.62, (t, s) => .8 * glass(2093 + 260 * min(1, t / .1), t, 7) + .25 * air(s, r, .8, .5) * sin(PI * min(1, t / .13)) * (t < .13 ? 1 : 0), .4); },
      again: () => { const r = grain(162); return wave(.2, (t, s) => 1.3 * air(s, r, .75, .3) * min(1, t / .008) * exp(-t * 30) + .5 * glass(1480, t, 26) + .5 * fall(330, 130, 40, t) * exp(-t * 30), .7); },
    },
    40: {
      growl: () => { const r = grain(401); return wave(.95, (t, s) => { const e = min(1, t / .07) * (t < .5 ? 1 : exp(-(t - .5) * 6)), f = 74 + 26 * sin(PI * min(1, t / .8)); s.p = (s.p || 0) + f / 32000; const saw = 2 * (s.p % 1) - 1; s.l = (s.l || 0) + (saw * (1 + .5 * sin(TAU * 23 * t)) - (s.l || 0)) * .09; return e * (1.3 * s.l + .7 * air(s, r, .12, .03) * (.6 + .4 * sin(TAU * 23 * t))); }, .8, .05); },
      breath: () => { const r = grain(402); return wave(1.1, (t, s) => air(s, r, .1 + .06 * sin(PI * t / 1.1), .03) * (sin(PI * min(1, t / .42)) ** 1.5 * .55 + (t > .5 ? sin(PI * min(1, (t - .5) / .58)) ** 1.3 : 0)), .35, .05); },
      more: () => wave(.3, t => .8 * fall(120, 66, 14, t) * min(1, t / .01) * exp(-t * 10), .5),
    },
    41: {
      rise: () => wave(1.1, t => [659.3, 987.8, 1318.5].reduce((o, f, i) => o + .5 * glass(f, t - i * .083, 3.6), 0), .45, .08),
      ting: () => wave(.32, t => glass(1865, t, 13) + .4 * glass(2637, t, 18), .4),
      block: () => { const r = grain(413); return wave(.4, (t, s) => glass(880, t, 10) + .5 * glass(1245, t, 13) + .5 * air(s, r, .8, .4) * exp(-t * 80), .65); },
      gone: () => wave(.8, t => .9 * bell(392, t, 5) + .35 * glass(784, t - .04, 9) + .25 * glass(1046, t - .1, 12), .5, .08),
    },
    25: { // a climb. The high end only when somebody was really healed.
      low: () => wave(1.2, t => { let v = 0; for (const [i, f] of [392, 493.9, 587.3, 784].entries()) { const q = t - i * .13; if (q > 0) v += (.7 - .08 * i) * warm(f, q, 7.5); } return v; }, .5, .06), // a small harp that climbs
      high: () => wave(1.5, t => { let v = 0; for (const [i, f] of [987.8, 1174.7, 1568].entries()) { const q = t - i * .13; if (q > 0) v += (.7 - .12 * i) * warm(f, q, 4.6); } return v; }, .5, .08),
      leaves: () => { const r = grain(253); return wave(.8, (t, s) => air(s, r, .7, .35) * (.45 + .55 * abs(sin(t * 47 + 4 * sin(t * 13)))) * sin(PI * t / .8) ** 1.2, .22, .05); },
    },
    42: {
      call: () => wave(.3, t => { const c = (q, f) => q > 0 && q < .09 ? sin(PI * q / .09) * sin(TAU * (f * q + 5200 * q * q)) : 0; return .7 * c(t, 2300) + .6 * c(t - .11, 2700); }, .3),
      snap: () => { const r = grain(422); return wave(.34, (t, s) => .9 * sin(TAU * 196 * t + 3 * exp(-t * 60)) * exp(-t * 16) + .5 * sin(TAU * 591 * t) * exp(-t * 30) + .7 * air(s, r, .8, .4) * exp(-t * 120), .65); },
      wings: () => { const r = grain(423); return wave(.55, (t, s) => air(s, r, .35, .12) * max(0, sin(TAU * 19 * t)) ** 1.5 * exp(-t * 4.5) * min(1, t / .02), .35, .05); },
      tick: () => { const r = grain(424); return wave(.09, (t, s) => .8 * sin(TAU * 1300 * t) * exp(-t * 90) + .7 * air(s, r, .8, .4) * exp(-t * 120), .45); },
    },
  },
  cue(ev, F, S) {
    const s = ev.stage, r = ev.rank;
    switch (ev.skill) {
      case 8:
        if (s === 'wind') { quiet(.05); S.play(8, 'fist', .55, { lag: .28 }); rumble = S.loop(8, 'rumble', .05); }
        if (s === 'start') LANDS(r).forEach((at, i) => { const o = { lag: at - .6, rate: 1.16 - .05 * (i % 3), pan: i % 2 ? .35 : -.35 }; S.play(8, 'small', .5 + .03 * i, o) || S.play(8, 'burst', .3, { ...o, rate: 1.7 }); }); // the small rocks, one by one
        if (s === 'break') quiet(.1);
        if (s === 'peak') { quiet(.08); S.play(8, 'big', 1.05, { rate: 1.04 - .03 * r }) || S.play(8, 'burst', .9, { rate: 1.08 - .05 * r }); S.play(8, 'stones', .4 + .06 * r, { lag: .5, rate: 1.05 - .04 * r }); } break;
      case 16:
        if (s === 'start') S.play(16, 'glint', .45);
        if (s === 'pulse') S.play(16, 'again', .62 * .708 ** (ev.n - 1), { rate: 1 + .09 * ev.n }); break; // 3 dB softer every time
      case 40:
        if (s === 'start') { S.play(40, 'bear', 1, { rate: 1.04 - .03 * r }) || S.play(40, 'growl', .7, { rate: 1.06 - .05 * r }); breath = 1.5; }
        if (s === 'pulse') S.play(40, 'more', .5); break;
      case 41:
        if (s === 'start') S.play(41, 'rise', .75);
        if (s === 'pulse' && now - rung > .33) { rung = now; S.play(41, 'ting', .26, { rate: .97 + random() * .09 }); }
        if (s === 'land') S.play(41, 'block', .5);
        if (s === 'end') S.play(41, 'gone', .32); break;
      case 25:
        if (s === 'wind') S.play(25, 'low', .4);
        if (s === 'peak') { S.play(25, 'leaves', .4); if (ev.amount > 0 || ev.targets.length) S.play(25, 'high', .55); } break;
      case 42:
        if (s === 'start') S.play(42, 'call', .35);
        if (s === 'pulse') { S.play(42, 'snap', .55); S.play(42, 'wings', .4, { lag: .03 }); }
        if (s === 'land') S.play(42, 'tick', ev.wall ? .15 : .3, { rate: .95 + random() * .12 }); break;
    }
  },
  step(F, dt, S) {
    now += dt;
    if (rumble) { const a = F.hero.action, crack = F.fields.some(q => q.kind2 === 'crack'); if (a?.skill !== 8 && !crack) quiet(.12); else { const k = a?.skill === 8 && a.t < a.contact ? a.t / a.contact : 1; rumble.vol(crack && a?.skill !== 8 ? .34 : .1 + .4 * k); rumble.rate(crack ? .8 : .95 + .2 * k); } }
    if (F.hero.rage) { if ((breath -= dt) <= 0) { breath = 1.5; S.play(40, 'breath', .4); } }
  },
};

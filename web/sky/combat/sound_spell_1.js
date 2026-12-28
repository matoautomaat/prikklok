// The sounds of 15, 21, 38, 39 and 37 (1 has the four recordings of view_arc.js). All from formulas; tools: sound_spells.js.
import { wave, air, grain, fall, ring } from './sound_wave.js';
const { sin, exp, min, max, PI, abs, random } = Math, TAU = PI * 2;
const bell = (f, t, k) => t > 0 ? exp(-t * k) * min(1, t / .004) * (.6 * sin(TAU * f * t) + .22 * sin(TAU * f * 2.01 * t) + .14 * sin(TAU * f * 3.9 * t) * exp(-t * k * 2)) : 0;
let hiss = null; // the ball that swells
export default {
  ids: [15, 21, 38, 39, 37],
  make: {
    15: { // a whisper that runs backwards and stops dead; a hollow knock on wood where you stand again
      flap: () => { const r = grain(151); return wave(.17, (t, s) => { const u = t / .16; if (u > 1) return 0; s.p = (s.p || 0) + (880 - 560 * u) / 32000; return u ** 2.4 * (.7 * sin(TAU * s.p) + .35 * sin(TAU * s.p * 1.503) + .5 * air(s, r, .85, .5)); }, .5, .003); },
      clap: () => { const r = grain(152), knock = (t, f) => t > 0 ? sin(TAU * f * t) * exp(-t * 34) + .5 * sin(TAU * f * 2.72 * t) * exp(-t * 60) : 0; return wave(.34, (t, s) => knock(t, 370) + .75 * knock(t - .085, 277) + .4 * air(s, r, .8, .4) * exp(-t * 170), .7); },
    },
    21: {
      rush: () => { const r = grain(211); return wave(.42, (t, s) => { const e = sin(PI * min(1, t / .42)), f = 700 + 900 * sin(PI * min(1, t / .4)); s.p = (s.p || 0) + f / 32000; s.q = (s.q || 0) + (r() - (s.q || 0)) * .02; return e * (.8 * air(s, r, .1 + .3 * e, .05) + .55 * sin(TAU * s.p + 9 * s.q) + .2 * sin(TAU * s.p * 1.5 + 9 * s.q)); }, .55); }, // the wind whistles through your sleeves
      thump: () => { const r = grain(212); return wave(.3, (t, s) => .9 * fall(210, 62, 24, t) * exp(-t * 13) + .7 * fall(560, 210, 32, t) * exp(-t * 24) + .5 * air(s, r, .4, .08) * exp(-t * 36), .85); },
      brake: () => { const r = grain(213); return wave(.3, (t, s) => air(s, r, .55, .2) * (.4 + .6 * abs(sin(t * 260 + 5 * sin(t * 71)))) * min(1, t / .02) * exp(-t * 12), .4); },
      wall: () => wave(.24, t => .9 * fall(260, 90, 30, t) * exp(-t * 17) + .4 * sin(TAU * 470 * t) * exp(-t * 40), .8),
    },
    38: {
      hiss: () => { const r = grain(381); return ring(1.1, (t, s) => { s.w = (s.w || 0) + (r() - (s.w || 0)) * .0016; return air(s, r, .3, .1) * (.75 + 5 * s.w) + .16 * sin(TAU * 110 * t) * (1 + .3 * sin(TAU * 13 * t)); }, .5); },
      full: () => wave(.34, t => bell(1318, t, 12) + .5 * bell(1976, t - .03, 14), .4),
      fup: () => { const r = grain(383); return wave(.2, (t, s) => 1.4 * air(s, r, .28, .05) * min(1, t / .006) * exp(-t * 26) + .6 * fall(420, 130, 26, t) * exp(-t * 22), .7); },
      burst: () => { const r = grain(384); return wave(.62, (t, s) => .95 * fall(190, 52, 17, t) * exp(-t * 8) + .6 * fall(480, 170, 22, t) * exp(-t * 15) + 1.1 * air(s, r, .3 * exp(-t * 6) + .05, .04) * exp(-t * 9) + (r() > .9972 ? .5 * exp(-t * 4) : 0), .92); },
    },
    39: { // the roar falls away the moment the edge breaks (tick 8), after that only ticking
      gong: () => { const r = grain(392); return wave(1.7, (t, s) => { let v = 0; for (const [f, l, k] of [[185, .5, 2.6], [277, .6, 2.4], [415, .6, 2.6], [563, .5, 3], [811, .4, 3.6], [1240, .25, 5]]) v += l * sin(TAU * f * t + .8 * sin(TAU * 3.1 * t) * exp(-t * 2)) * exp(-t * k) * min(1, t / (.004 + 6 / f)); return v + .5 * air(s, r, .7, .3) * exp(-t * 60); }, .75, .15); }, // the sun is a gong: it blooms and stays
      roar: () => { const r = grain(391); return wave(.95, (t, s) => { const on = min(1, t / .02) * (t < .15 ? 1 : exp(-(t - .15) * 15)); s.k = r() > .9988 ? 1 : (s.k || 0) * .984; return on * 1.5 * air(s, r, .1 + .28 * min(1, t / .13), .03) + (t > .15 ? .5 * s.k * r() * exp(-(t - .15) * 3.4) : 0); }, .6); },
    },
    37: { // a chord in three steps, silence, one struck note
      rise: () => wave(1.3, t => { const e = t > 1.05 ? max(0, 1 - (t - 1.05) / .06) : 1; let s = 0; for (const [i, l] of [[293.7, 440], [392, 587.3], [493.9, 740, 880]].entries()) { const q = t - i * .33; if (q > 0) for (const f of l) s += min(1, q / .11) * (.22 * sin(TAU * f * t) + .1 * sin(TAU * f * 1.004 * t) + .05 * sin(TAU * f * 2 * t)); } return s * e * (.45 + .55 * t); }, .5),
      struck: () => { const r = grain(372); return wave(1.5, (t, s) => bell(587.3, t, 2.6) + .7 * bell(880, t, 3) + .5 * bell(1174.7, t, 3.8) + .3 * bell(1760, t, 6) + .9 * fall(230, 70, 20, t) * exp(-t * 10) + .8 * air(s, r, .7, .2) * exp(-t * 38), .92, .1); },
      heart: () => wave(1.1, t => Math.tanh(1.5 * (fall(196, 73.4, 15, t) * exp(-t * 3.6) + .55 * sin(TAU * 146.8 * t) * exp(-t * 3) + .35 * sin(TAU * 220 * t) * exp(-t * 4.5))) * min(1, t / .003), .9, .25), // the body under the struck note
      break: () => wave(.4, t => bell(440, t, 9) * .8 + bell(349, t - .07, 9) * .8, .35),
    },
  },
  cue(ev, F, S) {
    const s = ev.stage, r = ev.rank;
    switch (ev.skill) {
      case 15: if (s === 'start') S.play(15, 'flap', .5); if (s === 'land') S.play(15, 'clap', .5, { rate: 1 + .02 * r }); break;
      case 21: if (s === 'start') { S.play(21, 'rush', .5, { rate: .82 - .04 * r }); }
        if (s === 'pulse' && ev.back) S.play(21, 'rush', .34, { rate: 1 }); else if (s === 'pulse') { const n = count(F); S.play(21, 'thump', [.8, .55, .4][min(2, n)] * (ev.middle ? 1 : .6), { rate: 1 + n * .07 }); }
        if (s === 'land') S.play(21, ev.bump ? 'wall' : 'brake', ev.bump ? .6 : .4); break;
      case 38: if (s === 'wind') { hiss?.stop(.04); hiss = S.loop(38, 'hiss', .02); } if (s === 'pulse') S.play(38, 'full', .4);
        if (s === 'start' || s === 'break' || s === 'end') { hiss?.stop(.04); hiss = null; } if (s === 'start') S.play(38, 'fup', .6, { rate: 1.15 - .2 * (ev.charge || 0) });
        if (s === 'peak') S.play(38, 'burst', .5 + .35 * (ev.charge || 0), { rate: 1.1 - .05 * r }); break;
      case 39: if (s === 'start') { S.play(39, 'gong', .62, { rate: 1.06 - .04 * r }); S.play(39, 'roar', .55, { rate: 1.06 - .04 * r }); } break;
      case 37: if (s === 'wind') { rise?.stop?.(); rise = S.loop(37, 'swell', .8) || S.loop(37, 'rise', .5); } if (s === 'pulse') { rise?.stop(.1); rise = null; } /* a breath of silence */ if (s === 'break') { rise?.stop(.03); rise = null; S.play(37, 'break', .4); }
        if (s === 'peak') { rise?.stop(.02); rise = null; S.play(37, 'heart', .55); S.play(37, 'fell', 1.15, { rate: 1.03 - .02 * r }) || S.play(37, 'struck', .85, { rate: 1.03 - .02 * r }); } break;
    }
  },
  step(F) { const a = F.hero.action; if (hiss) { if (a?.skill !== 38) { hiss.stop(.04); hiss = null; } else { const k = a.charge || 0; hiss.vol(.1 + .4 * k); hiss.rate(.75 + .75 * k); } } },
};
let rise = null; const met = new WeakMap(); function count(F) { const a = F.hero.action, n = met.get(a || F) || 0; met.set(a || F, n + 1); return n; }

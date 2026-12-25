// The sounds of 23, 43, 29, 44, 45 and 46. All from formulas; tools: sound_spells.js.
import { wave, air, grain, fall } from './sound_spells.js';
const { sin, exp, min, max, PI, abs } = Math, TAU = PI * 2;
const on = (t, s = .004) => t > 0 ? min(1, t / s) : 0;
// glass: partials that do not fit together, the high ones gone first
const glass = (f, t, k) => t > 0 ? on(t, .002) * (.6 * sin(TAU * f * t) * exp(-t * k) + .3 * sin(TAU * f * 2.756 * t) * exp(-t * k * 1.7) + .17 * sin(TAU * f * 5.404 * t) * exp(-t * k * 3)) : 0;
// a voice on a string of the heart: round, a little breath of vibrato
const hum = (f, t, long) => t > 0 && t < long ? on(t, .05) * min(1, (long - t) / .12) * (.6 * sin(TAU * f * t + .5 * sin(TAU * 5.2 * t)) + .2 * sin(TAU * f * 2 * t) + .08 * sin(TAU * f * 3 * t)) : 0;
// one yap of a fox: up fast, down slower, hoarse at the edge
const yap = (t, f, s, r) => { if (t < 0 || t > .16) return 0; const u = t / .16, p = f * (.72 + .55 * sin(PI * min(1, u * 1.35)) ** .8); s.p = (s.p || 0) + p / 32000; const v = sin(TAU * s.p); return on(t, .008) * (1 - u) ** .8 * (.55 * v + .3 * sin(TAU * s.p * 2 + 1) + .2 * sin(TAU * s.p * 3) + .22 * air(s, r, .7, .3) * abs(v)); };

let song = null;
export default {
  ids: [23, 43, 29, 44, 45, 46],
  make: {
    23: {
      draw: () => wave(.42, t =>  .4 * sin(TAU * (620 * t + 300 * t * t * t / .09)) * on(t, .03) * max(0, 1 - t / .36) + glass(1568, t - .24, 11) * .6, .34),
      ping: () => { const r = grain(231); return wave(.55, (t, s) => glass(1245, t, 9) + .5 * glass(1865, t - .006, 12) + .5 * air(s, r, .85, .5) * exp(-t * 130), .6); },
      off: () => wave(.3, t => .5 * glass(1175, t, 14) + .4 * glass(784, t - .07, 14), .26),
      shatter: () => { const r = grain(234); return wave(1, (t, s) => glass(1397, t, 9) + .9 * glass(1046, t - .11, 8) + .9 * glass(698, t - .24, 6) + (r() > .996 ? .5 * exp(-t * 5) : 0) + .8 * air(s, r, .9, .5) * exp(-t * 22), .8); },
    },
    43: { // a pull that goes up; the drop that falls in your palm
      pull: () => { const r = grain(431); return wave(.3, (t, s) => { const e = sin(PI * min(1, t / .29)) ** 1.4; return e * (.6 * sin(TAU * (170 * t + 330 * t * t)) + .2 * sin(TAU * (340 * t + 660 * t * t)) + .4 * air(s, r, .12 + .2 * t, .05)); }, .5); },
      drop: () => wave(.26, t => on(t, .003) * exp(-t * 19) * (.8 * sin(TAU * (360 * t + 520 * t * t + 6 * (1 - exp(-t * 60)))) + .3 * sin(TAU * 1240 * t) * exp(-t * 30)), .55),
      snap: () => { const r = grain(433); return wave(.24, (t, s) => .8 * fall(420, 150, 22, t) * exp(-t * 19) + .5 * air(s, r, .5, .2) * exp(-t * 40), .45); },
    },
    29: {
      push: () => { const r = grain(291); return wave(.62, (t, s) => { const e = on(t, .012) * exp(-t * 7); return 1.5 * air(s, r, .06 + .34 * exp(-t * 8), .02) * e + .85 * fall(130, 44, 14, t) * exp(-t * 9); }, .92); },
      gather: () => { const r = grain(292); return wave(.14, (t, s) => air(s, r, .3, .1) * (t / .14) ** 2, .3, .004); },
      thud: () => { const r = grain(293); return wave(.34, (t, s) => .9 * fall(170, 52, 22, t) * exp(-t * 14) + .5 * air(s, r, .3, .06) * exp(-t * 26), .8); },
      wall: () => { const r = grain(294); return wave(.42, (t, s) => .9 * fall(240, 74, 26, t) * exp(-t * 13) + .5 * sin(TAU * 390 * t) * exp(-t * 36) + (r() > .995 ? .35 * exp(-t * 8) : 0) + .5 * air(s, r, .5, .1) * exp(-t * 30), .9); },
    },
    44: { // a bell under water, a slow breath of it for as long as it lasts, a drop at the end
      bell: () => wave(2.4, t => on(t, .012) * (.6 * sin(TAU * 196 * t + .7 * sin(TAU * .9 * t)) * exp(-t * 1.5) + .34 * sin(TAU * 294.6 * t) * exp(-t * 2.2) + .2 * sin(TAU * 523 * t) * exp(-t * 4.5) + .3 * sin(TAU * 98 * t) * exp(-t * 1.8)), .8, .2),
      tock: () => wave(.2, t => on(t, .003) * (.7 * sin(TAU * 392 * t) * exp(-t * 30) + .25 * sin(TAU * 1046 * t) * exp(-t * 60)), .3),
      drop: () => wave(.7, t => on(t, .003) * (.8 * sin(TAU * (520 * t + 900 * t * t * exp(-t * 9))) * exp(-t * 11)) + .4 * on(t - .16) * sin(TAU * 740 * t) * exp(-max(0, t - .16) * 14), .6),
    },
    45: {
      rings: () => { const r = grain(451); return wave(.6, (t, s) => { let v = 0; for (let i = 0; i < 3; i++) { const q = t - .1 - i * .09; v += glass([523, 659, 880][i], q, 8) * .5; } return v + .35 * air(s, r, .25 + .4 * t, .1) * sin(PI * min(1, t / .55)); }, .45); },
      bark: () => { const r = grain(452), a = {}, b = {}; return wave(.5, t => yap(t, 880, a, r) + .9 * yap(t - .19, 985, b, r), .62); },
      nip: () => { const r = grain(453); return wave(.2, (t, s) => 1.2 * air(s, r, .6, .2) * sin(PI * min(1, t / .1)) * exp(-t * 14) + .6 * fall(520, 190, 30, t - .04 > 0 ? t - .04 : 0) * (t > .04 ? exp(-(t - .04) * 26) : 0), .55); },
      far: () => { const r = grain(454), a = {}, b = {}; let y = 0; return wave(.9, t => { const x = yap(t, 760, a, r) + .8 * yap(t - .2, 830, b, r); y += (x - y) * .16; return y; }, .3); },
    },
    46: { // two notes; the double note; the turn; a knock when it will not
      low: () => wave(.5, t => hum(392, t, .48) + .25 * hum(196, t, .48), .42),
      high: () => wave(.5, t => hum(523.3, t, .48) + .25 * hum(261.6, t, .48), .42),
      turn: () => wave(1.3, t => hum(523.3, t, 1.1) + .9 * hum(659.3, t - .07, 1.1) + .8 * hum(784, t - .14, 1.1) + .5 * glass(1568, t - .2, 5), .62, .1),
      knock: () => wave(.36, t => .9 * fall(190, 88, 26, t) * exp(-t * 17) + .4 * sin(TAU * 233 * t) * exp(-t * 26) * on(t), .7),
      twice: () => wave(.6, t => hum(659.3, t, .16) + hum(523.3, t - .2, .34), .4),
      loose: () => wave(.34, t => on(t, .01) * exp(-t * 9) * sin(TAU * (392 * t - 260 * t * t)), .3),
    },
  },
  cue(ev, F, S) {
    const s = ev.stage, r = ev.rank || 1;
    switch (ev.skill) {
      case 23: if (s === 'start') S.play(23, 'draw', .8); if (s === 'end') S.play(23, 'off', .5); if (s === 'break') S.play(23, 'shatter', .7);
        if (s === 'pulse') S.play(23, 'ping', .35 + min(.3, (ev.amount || 0) / 60), { rate: .96 + .1 * Math.random() }); break;
      case 43: if (s === 'pulse') { const up = 2 ** (min(9, ev.n - 1) / 12); S.play(43, 'pull', .42, { rate: up }); S.play(43, 'drop', .5, { lag: .26, rate: up }); } if (s === 'break') S.play(43, 'snap', .5); break;
      case 29: if (s === 'wind') S.play(29, 'gather', .5); if (s === 'start') S.play(29, 'push', .48, { rate: 1.12 - .06 * r }); if (s === 'land') S.play(29, ev.wall ? 'wall' : 'thud', .38, { rate: .94 + .14 * Math.random() }); break;
      case 44: if (s === 'start') S.play(44, 'bell', .75, { rate: 1.06 - .04 * r }); if (s === 'pulse' && ev.left > 0 && ev.left < 4) S.play(44, 'tock', .5); if (s === 'end') S.play(44, 'drop', .6); break;
      case 45: { const size = 1.22 - .11 * r; if (s === 'wind') S.play(45, 'rings', .55, { rate: .9 + size * .15 }); if (s === 'start') S.play(45, 'bark', .6, { rate: size }); if (s === 'pulse') S.play(45, 'nip', .5, { rate: size }); if (s === 'land') S.play(45, 'bark', .3, { rate: size * 1.15 }); if (s === 'peak') S.play(45, 'rings', .5, { rate: 1.2 }); if (s === 'end') S.play(45, 'far', .55, { rate: size }); break; }
      case 46: if (s === 'wind') song = { next: 0, n: 0 }; if (s === 'break') { song = null; S.play(46, 'loose', .4); } if (s === 'land') S.play(46, 'high', .18, { rate: 1.5 }); if (s === 'end') { song = null; if (!ev.calm) S.play(46, 'twice', .45, { rate: .84 }); }
        if (s === 'peak') { song = null; S.play(46, ev.no ? 'knock' : ev.calm ? 'low' : 'turn', ev.no ? .6 : .6); } break;
    }
  },
  step(F, dt, S) {
    if (song) { const a = F.hero.action; if (a?.skill !== 46) song = null; else if ((song.next -= dt) <= 0) { S.play(46, song.n++ % 2 ? 'high' : 'low', .34 + .14 * (a.charge || 0)); song.next = .62 - .42 * (a.charge || 0); } }
    for (const e of F.enemies) if (e.side === 'friend') { const left = e.sideUntil - F.t; if (left < 1 && left > 0 && warned !== e.sideUntil) { warned = e.sideUntil; S.play(46, 'twice', .5); } }
  },
};
let warned = 0;

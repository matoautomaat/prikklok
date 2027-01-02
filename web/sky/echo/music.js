// WOLKENTUIN: what is played, sung and called. Only data and rules, no WebAudio: audio.js makes it sound, a test can read along.
//
//   createBand(R) -> { want({ mode, area, phase, weather, full }), arrive(area), rest(), tick(say) -> seconds, key, area, mode, part }
//       a small band that makes its own music: strings that are plucked, soft bells, a flute, a low pad and a wooden drum.
//       tick writes one eighth and says how long it takes; say(what, midi, loud, seconds, { at, up, off, to }) is one note.
//       mode: 'walk' (follows the place and the hour) | 'battle' | 'win' | 'lose' | '' (silent)
//   TUNES[name](say, key, o)   the small ones that must fit the music: arriving, the song of befriending, a crystal that turns
//   sounds(L)                  voices of the creatures, signs of the battle, small life; L = the layers of audio.js
//
// Everything stands on five notes (0 = the first of the scale, 5 = the same one higher). The places lie in keys that share four
// of those five, so one can flow into the next without a cut. Between the phrases there is always rest: silence is part of it.
const FIVE = [0, 2, 4, 7, 9];
export const penta = i => FIVE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
// chords made of the same five notes: [bass, three notes of the pad]
const CHORD = { I: [0, [-2, 0, 2]], v: [-1, [-1, 0, 2]], V: [-2, [-2, 1, 4]], i: [1, [-1, 1, 3]] };

// each place: key, beats a minute, who sings (first = its own voice), four phrases of two bars (16 eighths: a step, - holds, . rests),
// chords (two bars each), what the strings walk (0 bass, 1-3 pad, 4-6 the same higher), the drum, how many bells, how full
export const AREAS = {
  camp: { key: 62, bpm: 64, lead: ['gz', 'fl'], a: '5---6-7-5-------', b: '7---8-7-6-5-6---', c: '8---7-6-7---5---', d: '6---5-3-5-------', chords: 'IvVI', walk: ['0...2...', '0.2.3.2.'], drum: { d_fr: '5.......' }, bells: 0.3, dens: 0.9 },
  meadow: { key: 55, bpm: 72, lead: ['gz', 'fl'], a: 'a-9-a---c---a---', b: 'c-a-9---7-8-9---', c: '9-a-c-a-8---7---', d: '7---8-9-a-------', chords: 'IVvV', walk: ['0...3.2.', '0.2.4.3.'], drum: { d_fr: '6.....3.', d_wd: '....3...' }, bells: 0.3, dens: 1 },
  grove: { key: 62, bpm: 58, lead: ['fl', 'bl'], a: '4-------6---7---', b: '7---6---4-------', c: '....4-6-7-9-----', d: '7-6-4---3---4---', chords: 'vIiv', walk: ['0.....3.', '0...2.3.'], drum: { d_wd: '3.....2.' }, bells: 0.45, dens: 0.7 },
  falls: { key: 57, bpm: 68, lead: ['fl', 'gz'], a: '7---8---a-------', b: '9-a-9-8-7---8---', c: 'a---c---b-a-9---', d: '8---7-8-7-------', chords: 'IiVv', walk: ['0.2.4.2.', '01234321'], drum: { d_fr: '4.......' }, bells: 0.4, dens: 0.9 },
  ember: { key: 55, bpm: 74, lead: ['pp', 'gz'], a: '9---9-8-7---9---', b: 'a-9-8-7-6---4---', c: '4-6-7---8-7-6---', d: '7-6-5-6-4-------', chords: 'vVvI', walk: ['0..2..3.', '0.12.13.'], drum: { d_fr: '7..4..5.', d_wd: '....4..2' }, bells: 0.15, dens: 0.95 },
  crags: { key: 57, bpm: 56, lead: ['bl', 'fl'], a: '9-------b-------', b: 'c---b---9-------', c: '........9-b-c---', d: 'b---9-8-9-------', chords: 'viVv', walk: ['0.......', '0...3...'], drum: {}, bells: 0.5, dens: 0.65 },
  moon: { key: 55, bpm: 52, lead: ['fl', 'gz'], a: '6-------8---9---', b: 'b-----9-8-------', c: '....8-9-8---6---', d: '7---6-----------', chords: 'iViv', walk: ['0.......', '0.....3.'], drum: {}, bells: 0.45, dens: 0.55 },
};
// the hour: how fast, how many notes, how much drum, how many bells, who likes to sing
const DAY = { morning: { bpm: 1, dens: 1, drum: 0.8, bells: 1, voice: 'fl' }, noon: { bpm: 1, dens: 1, drum: 1, bells: 0.8 }, dusk: { bpm: 0.94, dens: 0.85, drum: 0.7, bells: 1 }, night: { bpm: 0.86, dens: 0.55, drum: 0, bells: 1.5, voice: 'bl' } };
const SKY = { rain: { dens: 0.75, bells: 1.5, drum: 0.5 }, storm: { dens: 0.7, bells: 0.6, drum: 0.6 }, mist: { dens: 0.65, bells: 1.4, drum: 0.3 } };
// a friendly fight: a little faster, the strings keep going, the drums come in
const BATTLE = { key: 62, bpm: 98, lead: ['gz', 'pp'], a: '9---7-8-9-------', b: 'b-9-8-7-6---4---', c: '4-6-7-8-9---8---', d: '7---6-7-4-------', chords: 'vIVv', walk: ['0.3.2.3.', '0.3.2.3.'], drum: { d_ta: '7.......', d_fr: '..4.6.4.', d_tap: '....4..3' }, bells: 0.1, dens: 1 };
const WIN = { key: 62, bpm: 88, lead: ['fl', 'gz'], a: '5-6-7---8---9---', b: 'a---------------', c: '7---8-7-6-5-6---', d: '5---------------', chords: 'IVII', walk: ['0.2.4.5.', '0.2.4.5.'], drum: { d_fr: '6...4...' }, bells: 0.6, dens: 1 };
const LOSE = { key: 62, bpm: 66, lead: ['fl', 'gz'], a: '7---6---5-------', b: '6---5---3-------', c: '5---6---7-------', d: '6---5-----------', chords: 'vVII', walk: ['0...2...', '0...2...'], drum: {}, bells: 0.2, dens: 1 };
const FORMS = ['abcd', 'abad', 'ab', 'cd', 'acbd', 'cdab'];
const LOWEST = { fl: 69, bl: 74, pp: 62, gz: 50 }, LOUD = { gz: 0.46, fl: 0.27, bl: 0.24, pp: 0.32 }; // lowest note, loudness as a singer
const NONE = {};

export function createBand(R = Math.random) {
  const Q = { mode: '', area: 'camp', phase: 'noon', weather: 'clear', full: 0.4 }; // what is wished; heard from the next bar on
  let A = AREAS.camp, D = DAY.noon, W = NONE, area = 'camp', mode = '', plan = [], P = null, left = 0, bar = 0, st = 0, n = 0, own = true, last = '';
  const pick = l => l[(R() * l.length) | 0], soft = v => v * (0.9 + R() * 0.16);
  const dens = () => A.dens * D.dens * (W.dens ?? 1);
  // no phrase twice the same: weak notes fall away when it is quiet, a long note sometimes turns round itself
  function vary(row, plain) {
    const l = [...row], d = dens(); if (plain) return l;
    for (let i = 2; i < 16; i++) if (i % 4 && l[i] !== '-' && l[i] !== '.' && R() > 0.45 + 0.55 * d) l[i] = '-';
    for (let i = 0; i < 9; i += 4) if (/[0-9a-c]/.test(l[i]) && l.slice(i + 1, i + 8).every(q => q === '-') && R() < 0.3 * d) { const s = parseInt(l[i], 36); l[i + 4] = (s + (R() < 0.7 ? 1 : -1)).toString(36); l[i + 6] = l[i]; }
    return l;
  }
  const song = (form, who, plain) => ({ kind: 'song', bars: form.length * 2, rows: [...form].map(c => vary(A[c], plain)), who });
  function compose() { // the next minute or so
    const v = D.voice, l = A.lead;
    if (mode === 'battle') return [{ kind: 'walk', bars: own ? 2 : 4 }, song('abcd', pick(l), own)];
    if (mode === 'win' || mode === 'lose') return own ? [song('ab', 'fl', true), { kind: 'walk', bars: 2 }] : [song('cd', 'gz'), { kind: 'walk', bars: 4 }];
    if (own) return [{ kind: 'walk', bars: 1 }, song('ab', l[0], true), { kind: 'walk', bars: 1 }, song('cd', l[0]), { kind: 'rest', bars: 3 }]; // the tune of the place, as it is
    const one = v && R() < 0.4 ? v : pick(l), f = pick(FORMS.filter(q => q !== last)); last = f;
    const out = [{ kind: 'walk', bars: 1 + (R() * 2 | 0) }, song(f, one), { kind: 'walk', bars: 2 }];
    if (R() < 0.55 * dens() + 0.15) out.push(song(pick(['ab', 'cd', 'ad']), one === l[0] ? l[1] : l[0]), { kind: 'walk', bars: 1 });
    out.push({ kind: 'rest', bars: Math.max(2, Math.round((9 + R() * 10 + (dens() < 0.6 ? 3 : 0)) * A.bpm * D.bpm / 240)) }); return out; // ten to twenty seconds of nothing but the garden
  }
  function begin(fresh) { // from here on: the place, the hour and the weather that are wished
    mode = Q.mode; area = Q.area; A = mode === 'battle' ? BATTLE : mode === 'win' ? WIN : mode === 'lose' ? LOSE : AREAS[area]; const walk = mode === 'walk'; D = walk ? DAY[Q.phase] || DAY.noon : DAY.noon; W = walk && SKY[Q.weather] || NONE;
    if (fresh) { own = true; plan = []; P = null; left = 0; n = 0; st = 0; }
  }
  const changed = () => Q.mode !== mode || (mode === 'walk' && Q.area !== area);
  function newBar() {
    if (changed()) { begin(true); if (mode === 'walk') plan = [{ kind: 'walk', bars: 1 }]; } // the old notes ring out over the new pad
    if (left <= 0) { if (!plan.length) { begin(false); const c = compose(); plan = c; own = false; } P = plan.shift(); left = P.bars; bar = 0; } else bar++;
    left--; n++;
  }
  function tick(say) {
    if (!st) newBar(); if (!mode) { st = (st + 1) % 8; return 0.25; }
    const e = 30 / (A.bpm * D.bpm), key = A.key, [low, pad] = CHORD[A.chords[((n - 1) >> 1) % A.chords.length]], f = Q.full, fight = mode === 'battle', deep = key > 58 ? 24 : 12;
    if (P.kind === 'rest') { // almost nothing: one string, or a bell far away
      if (st === 2 && R() < 0.16) say('gz', key + penta(low + 5) - (key > 58 ? 12 : 0), soft(0.16), 3, { off: 0.5, to: 'zither' }); else if (st === 5 && R() < 0.14 * D.bells) say('bl', key + penta(pick([7, 8, 10]) + (key > 58 ? 0 : 3)), soft(0.07), 0, { to: 'bell' });
    } else {
      if (!st && (n & 1 || !bar)) { const len = e * 8 * (n & 1 ? 2 : 1); pad.forEach((s, i) => say('st', key + penta(s), (fight ? 0.1 : 0.15) * (i ? 0.85 : 1), len, { up: Math.min(1.8, len * 0.35), off: 0.8, to: 'pad' })); if (f > 0.25 || fight) say('bs', key + penta(low + (low < 0 ? 5 : 0)) - deep, soft(fight ? 0.34 : 0.26), e * 6, { off: 0.3, to: 'bass' }); }
      const w = A.walk[fight || f > 0.4 && dens() > 0.6 ? 1 : 0][st];
      if (w !== '.' && (st % 4 === 0 || R() < 0.35 + 0.65 * dens())) { const i = +w, s = i === 0 ? low + (low < 0 ? 5 : 0) : pad[(i - 1) % 3] + (i > 3 ? 5 : 0); say(fight && st % 4 ? 'pp' : 'gz', key + penta(s) - (i ? 0 : 12), soft(P.kind === 'song' ? 0.19 : 0.25) * (st ? 0.85 : 1) * (fight ? 0.8 : 1), 2.2, { at: R() * 0.012, off: 0.3, to: 'zither' }); }
      const dr = fight ? 1 : (f - 0.3) * 1.7 * D.drum * (W.drum ?? 1); if (dr > 0.08) for (const d in A.drum) { const c = +A.drum[d][st]; if (c) say(d, 0, soft((c / 9) ** 1.3 * 0.5 * Math.min(1, dr)), 0, { at: R() * 0.008, to: 'drum' }); }
      if (P.kind === 'song') {
        const row = P.rows[bar >> 1], i = (bar & 1) * 8 + st, c = row[i];
        if (c !== '-' && c !== '.') {
          let k = 1; while (row[i + k] === '-') k++; const s = parseInt(c, 36), who = P.who, half = P.bars > 4 ? bar / P.bars : 0.4; let m = key + penta(s); while (m < LOWEST[who]) m += 12; if (who === 'pp' && m > 86) m -= 12;
          const v = soft(LOUD[who] * (0.82 + 0.18 * Math.sin(Math.PI * half)) * (i % 4 ? 0.86 : 1) * (fight ? 0.85 : 1)), len = e * k;
          if (who === 'fl') { const g = k >= 6 && R() < 0.3; if (g) say('fl', m + penta(s + 1) - penta(s), v * 0.6, 0.08, { off: 0.03, to: 'lead' }); say('fl', m, v, Math.min(2.5, len * 0.95), { at: g ? 0.08 : 0, up: 0.03, off: 0.1, bend: k > 3 && R() < 0.4 ? 0.965 : 0, to: 'lead' }); }
          else { say(who, m, v, who === 'bl' ? 0 : Math.min(2.4, len + 1), { at: R() * 0.01, off: 0.35, bend: who === 'gz' && k >= 4 && R() < 0.25 ? 0.891 : 0, to: 'lead' }); if (who === 'gz' && k >= 8 && R() < 0.4) for (let q = 0; q < 4; q++) say('gz', m + 12, v * (0.1 + 0.03 * q), 0.4, { at: e * (2 + q / 2), off: 0.12, to: 'lead' }); }
        }
      }
      if (st === 3 && bar % 2 && R() < A.bells * D.bells * (W.bells ?? 1)) for (let i = 0, s = pad[(R() * 3) | 0] + 5 + (key > 58 ? 0 : 5), m = 1 + (R() * 3 | 0); i < m; i++) say('bl', key + penta(s + [0, 2, 1][i]), soft(0.09 - i * 0.015), 0, { at: i * e, to: 'bell' });
    }
    st = (st + 1) % 8; return e;
  }
  return {
    want(o) { for (const k in Q) if (o[k] !== undefined && (k !== 'area' || AREAS[o[k]])) Q[k] = o[k]; },
    arrive(k) { if (AREAS[k]) Q.area = k; begin(true); }, // the place has just struck its chord: its own tune comes after it
    rest() { st = 0; left = 0; plan = [{ kind: 'walk', bars: 1 }]; own = false; }, // something else was more important; begin again softly
    tick, get key() { return A.key; }, get area() { return area; }, get mode() { return mode; }, get part() { return P?.kind || ''; }, get bpm() { return A.bpm * D.bpm; },
  };
}

/* ---------- small tunes, in the key of the moment ---------- */
const up = k => (k < 60 ? k + 12 : k), F = { to: 'hand' }, h = (o, at, off = 0.3) => ({ to: 'hand', at, off, ...o });
const semi = p => Math.round(12 * Math.log2(p || 1));
export const TUNES = {
  // arriving. arrive_in: a breath that grows until the moment { time }. arrive: the deep, wide chord with the drum under it
  arrive_in(say, key, { time = 1.2 } = NONE) {
    for (const [s, v] of [[-2, 0.1], [0, 0.1], [3, 0.08]]) say('st', key + penta(s), v, time, h({ up: time * 0.95 }, 0, 0.25));
    const n = Math.max(3, Math.min(9, Math.round(time / 0.13))); for (let i = 0; i < n; i++) say('gz', key + penta(i + 1), 0.05 + 0.13 * (i / n) ** 1.5, 0.7, h(null, time * (0.25 + 0.72 * Math.sqrt(i / n)), 0.2));
    say('swell', 0, 0.3, 0, h(null, Math.max(0, time - 1.3)));
  },
  arrive(say, key, { first = true } = NONE) {
    const k = first ? 0.72 : 0.46; say('boom', 0, 0.9 * k, 0, F); for (const [s, v] of [[-5, 0.3], [-2, 0.26], [0, 0.26], [2, 0.2]]) say('st', key + penta(s), v * k, first ? 2.4 : 1.1, h({ up: 0.03 }, 0, first ? 1 : 0.6));
    for (const [i, s] of [-5, -2, 0, 3, 5].entries()) say('gz', key + penta(s), 0.45 * k, 2.6, h(null, i * 0.016, 0.7)); say('bs', key - (key > 58 ? 24 : 12), 0.55 * k, 2.2, h(null, 0, 0.5));
    if (first) for (const [i, s] of [5, 7, 10].entries()) say('bl', up(key) + penta(s), 0.13 - i * 0.015, 0, h(null, 0.42 + i * 0.27)); else say('bl', up(key) + penta(7), 0.09, 0, h(null, 0.4));
  },
  // befriending: a heart beats once a second, and at the third, fourth and fifth beat you answer (befriend.js, BEAT)
  song_start(say, key) { for (let i = 0; i < 5; i++) { say('d_fr', 0, i < 2 ? 0.2 : 0.3, 0, h(null, 0.3 + i)); say('d_fr', 0, 0.1, 0, h(null, 0.52 + i)); } for (const s of [-2, 0, 2]) say('st', key + penta(s), 0.1, 4.6, h({ up: 1.4 }, 0, 0.9)); say('bl', up(key) + 12, 0.09, 0, h(null, 0.3)); say('bl', up(key) + 12, 0.09, 0, h(null, 1.3)); },
  song_ring(say, key, { pitch } = NONE) { say('st', up(key) + semi(pitch), 0.1, 1.64, h({ up: 1.6 }, 0, 0.08)); },
  song_note(say, key, { pitch, q = 2 } = NONE) { const k = up(key), i = [0, 0, 1, 2, 2, 3, 3, 3][Math.max(0, Math.min(7, semi(pitch)))], m = k + penta(i); say('gz', m, 0.5, 1.8, h(null, 0, 0.5)); say('bl', m + 12, 0.15 + 0.06 * q, 0, F); if (q > 1) say('bl', k + penta(i + 7), 0.08, 0, h(null, 0.09)); if (q > 2) { say('fl', m + 12, 0.16, 0.7, h({ up: 0.05 }, 0, 0.2)); say('bl', k + penta(i + 10), 0.07, 0, h(null, 0.18)); } },
  song_miss(say, key, { pitch } = NONE) { say('d_wd', 0, 0.16, 0, F); say('gz', up(key) + semi(pitch) - 12, 0.16, 0.25, h(null, 0, 0.08)); },
  crystal_fly(say, key) { say('swell', 0, 0.16, 0, F); for (let i = 0; i < 7; i++) say('gz', key + penta(4 + i), 0.1 + i * 0.012, 0.6, h(null, i * 0.09, 0.2)); },
  crystal_in(say, key) { say('bl', up(key) + penta(8), 0.2, 0, F); say('bl', up(key) + penta(5), 0.18, 0, h(null, 0.12)); say('d_fr', 0, 0.35, 0, F); },
  crystal_turn(say, key, { n = 0 } = NONE) { say('d_wd', 0, 0.3, 0, F); say('d_fr', 0, 0.22, 0, h(null, 0.02)); say('gz', key + penta(3 + Math.min(n, 5)), 0.3, 0.8, h(null, 0, 0.25)); },
  crystal_yes(say, key) { say('boom', 0, 0.3, 0, F); [0, 2, 3, 5, 7, 8, 10].forEach((s, i) => say('gz', key + penta(s), 0.24 + i * 0.015, 1.6, h(null, i * 0.045, 0.5))); [5, 7, 8, 10].forEach((s, i) => say('bl', up(key) + penta(s), 0.17, 0, h(null, 0.32 + i * 0.09))); for (const s of [-2, 0, 2, 3]) say('st', key + penta(s), 0.13, 1.8, h({ up: 0.25 }, 0.1, 0.8)); },
  crystal_no(say, key) { say('fl', up(key) + penta(4), 0.2, 0.32, h({ up: 0.03 }, 0, 0.1)); say('fl', up(key) + penta(3), 0.2, 0.7, h({ up: 0.03, bend: 1.03 }, 0.36, 0.2)); say('gz', key + penta(0), 0.2, 1.4, h(null, 0.4, 0.4)); },
  friend(say, key) { [[5, 0], [7, 0.2], [8, 0.4], [7, 0.6], [10, 0.8]].forEach(([s, at], i) => { say('fl', up(key) + penta(s), 0.24, i > 3 ? 1.1 : 0.19, h({ up: 0.02 }, at, 0.12)); say('gz', key + penta(s), 0.24, 1.2, h(null, at, 0.4)); }); [0, 2, 3].forEach(s => say('gz', key + penta(s), 0.28, 2.2, h(null, 0.8, 0.6))); say('bl', up(key) + penta(12), 0.12, 0, h(null, 1.05)); },
  // one note of the five, for things that play a tune: { n: 0.., on: 'bl' | 'gz' | 'fl' | 'pp', vol }
  note(say, key, { n = 0, on = 'bl', vol = 1, off = 0 } = NONE) { let m = up(key) + penta(n) + off; /* off: so many half tones beside the tune */ const w = LOWEST[on] ? on : 'bl'; while (m < LOWEST[w]) m += 12; say(w, m, 0.4 * vol, w === 'bl' ? 0 : 1.2, h({ up: w === 'fl' ? 0.03 : 0 }, 0, 0.4)); },
};

/* ---------- voices, signs and small life: [loudness, seconds, layers(), variants, stereo, how much hall] ---------- */
export const KINDS = ['call', 'happy', 'notice', 'yawn', 'eat', 'hop', 'splash'];
export const sounds = ({ T, N, M, V, many, rnd, chime, bell, string, thud, air, tick, HOLLOW, CLAY, GLASS }) => {
  const S = {}, j = () => rnd(0.95, 1.05), v = (t, d, f, w = 'a', g = 1, br = 0.15) => { const p = j(); return V({ t, d, f: f.map(q => q * p), v: w, g, br, a: Math.min(0.03, d * 0.2), c: 0.9 }); }, w = (t, d, f, f2, g = 0.6, o) => { const p = j(); return T({ t, d, f: f * p, f2: f2 * p, g, a: Math.min(0.03, d * 0.25), c: 1.1, h: [1, 0.16, 0.05], ...o }); };
  // [call, glad, what is that?, a yawn: its low tone], each a curve of pitch in a voice of its own
  const SAY = {
    vonkel: [() => [v(0, 0.13, [600, 880, 780], 'ia'), v(0.17, 0.25, [720, 1080, 800], 'ia'), tick(5, 0.05, 0.4, 1800, 4200, 0.12)], () => many(4, i => v(i * 0.1, 0.09, [700 + i * 70, 960 + i * 70], 'i', 0.9)), () => [v(0, 0.17, [560, 640, 980], 'ei')], 420],
    theepo: [() => [w(0, 0.22, 980, 1560), w(0.24, 0.3, 1500, 1240, 0.6, { vib: 0.02, vr: 17 }), N({ t: 0.05, d: 0.45, f: 4200, q: 0.7, g: 0.12, a: 0.08 })], () => many(3, i => w(i * 0.13, 0.12, 1250 + i * 160, 1650 + i * 160)), () => [w(0, 0.2, 1100, 1700, 0.6, { p: 2 })], 700],
    porsela: [() => [many(4, i => M({ t: i * 0.085, f: [1180, 1480, 1320, 1760][i] * j(), r: CLAY, k: 0.09, g: 0.5 })), w(0.36, 0.1, 420, 900, 0.35), w(0.47, 0.09, 520, 1100, 0.3)], () => many(6, i => M({ t: i * 0.07, f: (1200 + (i % 3) * 260) * j(), r: CLAY, k: 0.07, g: 0.45 })), () => [M({ f: 1500, r: CLAY, k: 0.1, g: 0.5 }), w(0.08, 0.12, 460, 820, 0.4)], 360],
    kwaki: [() => [0, 0.34].map(a => many(8, i => T({ t: a + i * 0.032, d: 0.034, f: (250 + a * 90) * (1 + i * 0.02), f2: (330 + a * 90) * (1 + i * 0.02), g: 0.7 * Math.sin(Math.PI * (i + 1) / 9), a: 0.006, h: [1, 0.6, 0.35, 0.15] }))), () => many(3, k => many(5, i => T({ t: k * 0.2 + i * 0.028, d: 0.032, f: (290 + k * 45) * (1 + i * 0.03), f2: (400 + k * 45) * (1 + i * 0.03), g: 0.65 * Math.sin(Math.PI * (i + 1) / 6), a: 0.006, h: [1, 0.6, 0.3] }))), () => [v(0, 0.2, [230, 260, 390], 'uo', 0.9, 0.2)], 200],
    zegella: [() => [v(0, 0.34, [330, 300, 420, 380], 'uo', 0.75, 0.2), M({ t: 0.06, f: 1180 * j(), r: CLAY, k: 0.12, g: 0.4 }), chime(0.3, 84, 1, 0.2), chime(0.42, 88, 0.9, 0.16)], () => [many(3, i => v(i * 0.17, 0.14, [340 + i * 50, 450 + i * 50, 400 + i * 50], 'ou', 0.75, 0.2)), [84, 88, 91, 96].map((m, i) => chime(0.08 + i * 0.11, m, 0.7, 0.16))], () => [v(0, 0.3, [300, 310, 470], 'uo', 0.75, 0.2), chime(0.12, 91, 0.6, 0.14)], 240],
    oeli: [() => [w(0, 0.2, 470, 520, 0.7, { a: 0.05, h: [1, 0.3, 0.1] }), w(0.36, 0.55, 540, 430, 0.7, { a: 0.08, vib: 0.014, vr: 6, h: [1, 0.3, 0.1] }), N({ t: 0.3, d: 0.22, f: 3200, f2: 5200, q: 0.6, g: 0.07, a: 0.05, w: 30 })], () => [many(3, i => w(i * 0.17, 0.13, 500 + i * 60, 570 + i * 60, 0.65, { a: 0.03, h: [1, 0.3, 0.1] })), many(3, i => N({ t: 0.05 + i * 0.17, d: 0.12, f: 2600, f2: 4800, q: 0.7, g: 0.09, a: 0.04 })), chime(0.5, 93, 0.8, 0.1)], () => [w(0, 0.24, 460, 640, 0.6, { p: 1.8, a: 0.05, h: [1, 0.3, 0.1] })], 330],
    // ONLY TO FIGHT: a howl that does not end well · wood and a lamp · a bill that rattles · dry leaves and a blade
    brinehound: [() => [v(0, 1.3, [190, 300, 410, 420, 390, 300, 190], 'uo', 0.9, 0.35), N({ t: 0.2, d: 0.9, f: 900, q: 0.8, g: 0.08, a: 0.2 })], () => [v(0, 0.4, [170, 210, 160], 'uo', 0.9, 0.4)], () => [v(0, 0.45, [104, 122, 96], 'a', 0.95, 0.5), N({ t: 0, d: 0.4, f: 700, q: 0.8, g: 0.12, a: 0.05 })], 130],
    wreckclaw: [() => [v(0, 0.5, [88, 120, 84], 'u', 0.6, 0.45), many(4, i => M({ t: 0.1 + i * 0.13, f: [420, 510, 380, 560][i] * j(), r: HOLLOW, k: 0.14, g: 0.5 }))], () => [many(3, i => M({ t: i * 0.1, f: 460 + i * 60, r: HOLLOW, k: 0.12, g: 0.45 }))], () => [v(0, 0.35, [150, 230, 170], 'u', 0.4, 0.3), M({ t: 0.16, f: 350 * j(), r: HOLLOW, k: 0.2, g: 0.6 })], 86],
    reedwraith: [() => [many(8, i => M({ t: i * 0.07, f: (i % 2 ? 690 : 800) * j(), r: HOLLOW, k: 0.06, g: 0.45 })), w(0.5, 0.5, 620, 470, 0.35, { vib: 0.04, vr: 14 })], () => [many(4, i => M({ t: i * 0.07, f: 760 * j(), r: HOLLOW, k: 0.06, g: 0.4 }))], () => [w(0, 0.35, 480, 760, 0.35, { vib: 0.05, vr: 17 }), many(3, i => M({ t: 0.3 + i * 0.06, f: 720 * j(), r: HOLLOW, k: 0.06, g: 0.4 }))], 210],
    leafreaper: [() => [N({ t: 0, d: 0.55, f: 3000, f2: 5600, q: 0.7, g: 0.2, a: 0.1 }), many(5, i => M({ t: 0.12 + i * 0.05, f: (1900 + i % 2 * 300) * j(), r: CLAY, k: 0.05, g: 0.3 }))], () => [N({ t: 0, d: 0.3, f: 3600, q: 0.7, g: 0.15, a: 0.05 })], () => [many(3, i => M({ t: i * 0.06, f: 2100 * j(), r: CLAY, k: 0.05, g: 0.35 })), N({ t: 0.1, d: 0.3, f: 2600, f2: 4800, q: 0.7, g: 0.16, a: 0.06 })], 300],
    // a grunt with wood in it · stone over stone and water in a pipe · only air
    thornboar: [() => [v(0, 0.55, [96, 150, 84], 'a', 0.95, 0.5), N({ t: 0.05, d: 0.45, f: 600, q: 0.8, g: 0.14, a: 0.04 }), many(3, i => M({ t: 0.3 + i * 0.08, f: 380 * j(), r: HOLLOW, k: 0.1, g: 0.4 }))], () => [v(0, 0.22, [110, 90], 'u', 0.9, 0.4), v(0.26, 0.22, [104, 84], 'u', 0.9, 0.36)], () => [v(0, 0.4, [180, 260, 140], 'a', 0.95, 0.45)], 104],
    eavesfang: [() => [v(0, 0.8, [70, 98, 62], 'a', 0.98, 0.5), N({ t: 0, d: 0.7, f: 420, f2: 260, q: 0.9, g: 0.18, a: 0.08 }), many(3, i => M({ t: 0.2 + i * 0.14, f: 300 * j(), r: CLAY, k: 0.12, g: 0.4 }))], () => [N({ t: 0, d: 0.4, f: 380, f2: 240, q: 0.9, g: 0.16, a: 0.05 })], () => [v(0, 0.35, [120, 84], 'a', 0.98, 0.42), M({ t: 0.04, f: 420 * j(), r: CLAY, k: 0.16, g: 0.5 })], 74],
    shroudwing: [() => [N({ t: 0, d: 0.7, f: 700, f2: 1900, q: 0.7, g: 0.2, a: 0.25 }), w(0.1, 0.6, 1180, 820, 0.2, { vib: 0.03, vr: 9 })], () => [N({ t: 0, d: 0.3, f: 1200, f2: 600, q: 0.7, g: 0.14, a: 0.08 })], () => [N({ t: 0, d: 0.35, f: 2200, f2: 800, q: 0.7, g: 0.2, a: 0.03 }), w(0, 0.3, 1500, 900, 0.25, { vib: 0.05, vr: 15 })], 600],
    // water in a throat · a cat with leaves in it · a whinny of wood, with two notes of a music box
    weirfang: [() => [v(0, 0.6, [150, 230, 110], 'u', 0.95, 0.45), N({ t: 0.05, d: 0.6, f: 900, f2: 380, q: 0.8, g: 0.18, a: 0.05 })], () => [N({ t: 0, d: 0.35, f: 1400, f2: 500, q: 0.8, g: 0.16, a: 0.04 })], () => [v(0, 0.35, [320, 180], 'u', 0.95, 0.4), N({ t: 0, d: 0.3, f: 1600, f2: 500, q: 0.8, g: 0.16, a: 0.02 })], 150],
    shearlynx: [() => [v(0, 0.6, [300, 420, 240], 'a', 0.95, 0.42), N({ t: 0, d: 0.6, f: 2600, f2: 1400, q: 0.7, g: 0.16, a: 0.05 })], () => [v(0, 0.3, [260, 210], 'a', 0.9, 0.34)], () => [v(0, 0.35, [520, 300], 'a', 0.95, 0.42), N({ t: 0, d: 0.3, f: 3000, q: 0.7, g: 0.12, a: 0.02 })], 320],
    hollowmount: [() => [v(0, 0.8, [420, 560, 260], 'a', 0.97, 0.42), many(2, i => M({ t: 0.3 + i * 0.16, f: [988, 740][i], r: CLAY, k: 0.3, g: 0.3 }))], () => [M({ t: 0, f: 260 * j(), r: HOLLOW, k: 0.14, g: 0.5 }), v(0.05, 0.3, [240, 180], 'u', 0.95, 0.34)], () => [v(0, 0.4, [500, 300], 'a', 0.97, 0.42), M({ t: 0.03, f: 300 * j(), r: HOLLOW, k: 0.12, g: 0.5 })], 260],
    mooguard: [() => [v(0, 0.85, [92, 118, 124, 96, 78], 'uo', 0.95, 0.25), M({ t: 0.5, f: 540 * j(), r: CLAY, k: 0.16, g: 0.4 })], () => [v(0, 0.5, [110, 140, 100], 'uo', 0.9, 0.25)], () => [v(0, 0.32, [84, 96, 104], 'u', 0.9, 0.3), M({ t: 0.2, f: 520 * j(), r: CLAY, k: 0.14, g: 0.35 })], 84],
    hornlance: [() => [v(0, 0.85, [110, 142, 149, 115, 94], 'uo', 0.95, 0.25), M({ t: 0.5, f: 648 * j(), r: CLAY, k: 0.16, g: 0.4 })], () => [v(0, 0.5, [132, 168, 120], 'uo', 0.9, 0.25)], () => [v(0, 0.32, [101, 115, 125], 'u', 0.9, 0.3), M({ t: 0.2, f: 624 * j(), r: CLAY, k: 0.14, g: 0.35 })], 84],
    ironyoke: [() => [v(0, 0.85, [74, 94, 99, 77, 62], 'uo', 0.95, 0.25), M({ t: 0.5, f: 432 * j(), r: CLAY, k: 0.16, g: 0.4 })], () => [v(0, 0.5, [88, 112, 80], 'uo', 0.9, 0.25)], () => [v(0, 0.32, [67, 77, 83], 'u', 0.9, 0.3), M({ t: 0.2, f: 416 * j(), r: CLAY, k: 0.14, g: 0.35 })], 84],
    horncaptain: [() => [v(0, 0.85, [85, 109, 114, 88, 72], 'uo', 0.95, 0.25), M({ t: 0.5, f: 497 * j(), r: CLAY, k: 0.16, g: 0.4 })], () => [v(0, 0.5, [101, 129, 92], 'uo', 0.9, 0.25)], () => [v(0, 0.32, [77, 88, 96], 'u', 0.9, 0.3), M({ t: 0.2, f: 478 * j(), r: CLAY, k: 0.14, g: 0.35 })], 84],
    sleet: [() => [w(0, 0.17, 620, 980, 0.6, { p: 1.6, h: [1, 0.55, 0.35, 0.15] }), w(0.19, 0.36, 1000, 760, 0.6, { vib: 0.035, vr: 15, h: [1, 0.55, 0.35, 0.15] }), chime(0.44, 93, 0.8, 0.08)], () => [many(3, i => w(i * 0.15, 0.12, 700 + i * 120, 980 + i * 130, 0.55, { vib: 0.02, vr: 14, h: [1, 0.5, 0.3] })), many(3, i => chime(0.45 + i * 0.07, 91 + i * 3, 0.6, 0.08))], () => [w(0, 0.28, 600, 780, 0.5, { vib: 0.025, vr: 12, h: [1, 0.5, 0.3] })], 480],
    zijdra: [() => [w(0, 0.75, 520, 780, 0.6, { vib: 0.02, vr: 5, a: 0.12, p: 0.6 }), w(0.1, 0.65, 780, 1170, 0.2, { vib: 0.02, vr: 5.4, a: 0.16 }), N({ d: 0.7, f: 5200, q: 0.6, g: 0.06, a: 0.2, w: 7 })], () => [w(0, 0.3, 600, 900, 0.6, { a: 0.06 }), w(0.26, 0.42, 900, 760, 0.6, { a: 0.06, vib: 0.025, vr: 6 })], () => [w(0, 0.35, 640, 860, 0.6, { a: 0.07, p: 2 })], 480],
    bambas: [() => [many(2, i => M({ t: i * 0.09, f: [520, 700][i] * j(), r: HOLLOW, k: 0.07, g: 0.6 })), v(0.17, 0.16, [900, 1250, 1050], 'i', 0.7)], () => [many(3, i => v(i * 0.12, 0.09, [950 + i * 90, 1250 + i * 90], 'i', 0.7)), many(4, i => M({ t: 0.03 + i * 0.12, f: (560 + i * 70) * j(), r: HOLLOW, k: 0.05, g: 0.4 }))], () => [M({ f: 620, r: HOLLOW, k: 0.06, g: 0.5 }), v(0.05, 0.14, [820, 1240], 'i', 0.7)], 520],
    lotil: [() => [v(0, 0.3, [250, 300, 235], 'uo', 0.9, 0.2), v(0.34, 0.36, [280, 350, 260], 'oua', 0.8, 0.2), w(0.2, 0.07, 620, 1350, 0.4), w(0.74, 0.08, 760, 1600, 0.32)], () => [many(3, i => v(i * 0.18, 0.15, [270 + i * 35, 345 + i * 35, 300 + i * 35], 'uo', 0.9, 0.2)), many(4, i => w(0.1 + i * 0.13, 0.06, 640 + i * 130, 1300 + i * 170, 0.3))], () => [v(0, 0.34, [240, 255, 370], 'uo', 0.9, 0.2), w(0.16, 0.07, 700, 1450, 0.3)], 230],
    lampio: [() => [w(0, 0.12, 420, 760, 0.6), w(0.16, 0.14, 520, 940, 0.55), chime(0.3, 79, 1.0, 0.09), N({ t: 0.05, d: 0.35, f: 2400, f2: 3600, q: 0.7, g: 0.05, a: 0.08, w: 14 })], () => [many(4, i => w(i * 0.11, 0.09, 460 + i * 90, 800 + i * 120, 0.5)), chime(0.42, 84, 0.9, 0.09)], () => [w(0, 0.22, 400, 620, 0.5, { a: 0.05 }), chime(0.12, 76, 0.8, 0.06)], 420],
    mosso: [() => [v(0, 0.24, [170, 215, 190], 'uo', 1, 0.2), v(0.28, 0.42, [200, 250, 165], 'oau', 1, 0.2)], () => many(3, i => v(i * 0.17, 0.15, [190 + i * 22, 250 + i * 22, 210 + i * 22], 'uo', 1, 0.2)), () => [v(0, 0.36, [165, 180, 270], 'uo', 1, 0.2)], 170],
    vliero: [() => [w(0, 0.07, 2300, 3000), w(0.09, 0.07, 2500, 3200), w(0.19, 0.24, 3100, 2100, 0.6, { p: 0.7 })], () => many(5, i => w(i * 0.075, 0.06, 2300 + i * 130, 3000 + i * 110, 0.55)), () => [w(0, 0.13, 2200, 3300, 0.6, { p: 1.6 })], 1250],
    tingel: [() => [v(0, 0.36, [430, 520, 470, 440], 'ea', 0.8, 0.2), [81, 86, 90].map((m, i) => chime(0.08 + i * 0.1, m, 0.7, 0.2))], () => [v(0, 0.13, [480, 600], 'e', 0.7), v(0.16, 0.18, [560, 700, 600], 'ea', 0.7), [86, 90, 93, 98].map((m, i) => chime(i * 0.08, m, 0.6, 0.17))], () => [v(0, 0.2, [440, 600], 'e', 0.8), chime(0.06, 90, 0.6, 0.2)], 330],
    dakko: [() => [v(0, 0.3, [230, 280, 220], 'ou', 0.8, 0.25), many(3, i => M({ t: 0.1 + i * 0.07, f: [900, 1080, 1240][i] * j(), r: CLAY, k: 0.07, g: 0.35 }))], () => [many(2, i => v(i * 0.18, 0.15, [250 + i * 40, 330 + i * 40], 'o', 0.8, 0.2)), many(6, i => M({ t: i * 0.055, f: (850 + i * 90) * j(), r: CLAY, k: 0.06, g: 0.3 }))], () => [v(0, 0.22, [220, 330], 'uo', 0.8, 0.2), M({ t: 0.05, f: 1100, r: CLAY, k: 0.06, g: 0.35 })], 210],
    geodor: [() => [many(5, i => v(i * 0.075, 0.09, [390 - i * 8, 420 - i * 9], 'e', 0.85, 0.2)), chime(0.1, 93, 0.9, 0.16)], () => [v(0, 0.14, [400, 520], 'e', 0.85), many(3, i => v(0.18 + i * 0.07, 0.08, [480, 510], 'e', 0.8)), [93, 98].map((m, i) => chime(0.1 + i * 0.12, m, 0.8, 0.14))], () => [v(0, 0.2, [380, 390, 540], 'e', 0.85), chime(0.05, 98, 0.6, 0.12)], 300],
    lumi: [() => [w(0, 0.09, 1250, 1500), w(0.13, 0.3, 1650, 1300, 0.6, { vib: 0.02, vr: 8 }), chime(0.12, 86, 1, 0.2)], () => [many(3, i => w(i * 0.11, 0.09, 1300 + i * 170, 1600 + i * 170)), [86, 93].map((m, i) => chime(0.1 + i * 0.14, m, 0.8, 0.17))], () => [w(0, 0.16, 1200, 1800, 0.6, { p: 1.8 })], 760],
    inkra: [() => [w(0, 0.85, 392, 294, 0.6, { vib: 0.02, vr: 4.6, a: 0.12, h: [1, 0.35, 0.18, 0.07] }), N({ d: 0.8, f: 900, f2: 500, q: 2.5, g: 0.35, a: 0.15, w: 3 }), chime(0.3, 81, 1.2, 0.07)], () => [w(0, 0.3, 294, 440, 0.6, { a: 0.06, h: [1, 0.35, 0.18] }), w(0.28, 0.45, 440, 392, 0.6, { a: 0.05, vib: 0.02, vr: 5, h: [1, 0.35, 0.18] }), N({ d: 0.6, f: 1100, q: 2.5, g: 0.2, a: 0.1 })], () => [w(0, 0.4, 294, 392, 0.6, { a: 0.09, p: 2, h: [1, 0.35, 0.18] }), N({ d: 0.4, f: 900, q: 2, g: 0.25, a: 0.1 })], 200],
    snippo: [() => [v(0, 0.4, [300, 430, 390, 250], 'ao', 0.95, 0.3), tick(9, 0.02, 0.45, 1400, 3600, 0.16), chime(0.3, 90, 0.5, 0.1)], () => [many(3, i => v(i * 0.13, 0.11, [380 + i * 45, 520 + i * 45], 'a', 0.85, 0.25)), tick(8, 0, 0.42, 1600, 3800, 0.18), chime(0.34, 93, 0.5, 0.1)], () => [v(0, 0.2, [300, 340, 500], 'oa', 0.85, 0.25), tick(4, 0.04, 0.2, 1800, 3600, 0.14)], 230],
    trommo: [() => [[0, 0.2, 0.42, 0.52, 0.62].map((t, i) => thud(i % 2 ? 150 : 118, 0.8, 0.14, t)), v(0.04, 0.3, [210, 270, 230], 'uo', 0.75, 0.25)], () => [many(6, i => thud(i % 2 ? 165 : 130, 0.55, 0.09, i * 0.085)), v(0.1, 0.22, [260, 360, 330], 'oa', 0.75, 0.2)], () => [thud(125, 0.7, 0.12), v(0.06, 0.2, [220, 250, 370], 'uo', 0.85, 0.2)], 190],
  };
  for (const id in SAY) { const [c, g, q, low] = SAY[id], soft = id === 'vliero' || id === 'theepo' || id === 'lumi' ? 0.2 : 0.27; S[`v_${id}_call`] = [soft, 1, c, 2, false, 0.16]; S[`v_${id}_happy`] = [soft, 0.9, g, 2, false, 0.14]; S[`v_${id}_notice`] = [soft, 0.6, q, 1, false, 0.14]; S[`v_${id}_yawn`] = [soft * 0.7, 1.1, () => [v(0, 0.95, [low, low * 1.3, low * 1.25, low * 0.75], 'uaou', 0.7, 0.45)], 1, false, 0.12]; }
  Object.assign(S, {
    eat: [0.17, 0.62, () => many(3, i => [N({ t: i * 0.18 + rnd(0.02), d: 0.07, f: rnd(900, 1500), f2: 500, q: 1.1, g: 0.8, a: 0.008, c: 2 }), tick(3, i * 0.18, i * 0.18 + 0.07, 1600, 3600, 0.3), thud(170, 0.25, 0.05, i * 0.18)]), 3],
    hop: [0.13, 0.22, () => [N({ d: 0.05, f: 620, f2: 300, q: 0.8, g: 0.8, c: 2.4 }), thud(150, 0.6, 0.08), air({ d: 0.18, f: 2600, f2: 1700, g: 0.3 })], 2],
    splash_s: [0.24, 0.6, () => [N({ d: 0.3, f: 1900, f2: 800, q: 0.7, g: 0.8, a: 0.01, c: 2.2 }), many(5, i => T({ t: 0.08 + i * 0.07 + rnd(0.03), d: 0.05, f: rnd(480, 800), f2: rnd(1000, 1700), g: 0.25, a: 0.006 }))], 2, false, 0.1],
    // the world around you
    bird: [0.1, 1, () => { const f = rnd(2000, 3100), k = rnd(4) | 0; return k === 0 ? many(4, i => w(i * 0.13, 0.09, f * (1 + i * 0.04), f * 1.28, 0.5, { p: 0.6 })) : k === 1 ? [w(0, 0.24, f * 1.15, f * 0.9, 0.5, { vib: 0.025, vr: 24 }), w(0.32, 0.26, f, f * 0.8, 0.5)] : k === 2 ? [w(0, 0.32, f * 0.8, f, 0.5, { p: 2 }), w(0.38, 0.14, f * 1.3, f * 1.05, 0.45), w(0.56, 0.2, f, f * 1.12, 0.4)] : many(7, i => w(i * 0.075, 0.05, f * 1.1, f * (0.95 + 0.02 * i), 0.45)); }, 8, false, 0.5],
    owl: [0.1, 1.5, () => [w(0, 0.22, 392, 380, 0.7, { a: 0.05 }), w(0.42, 0.7, 400, 370, 0.7, { a: 0.09, vib: 0.012, vr: 6 })], 1, false, 0.6],
    frog: [0.08, 0.6, () => { const f = rnd(300, 430); return many(9, i => T({ t: i * 0.04, d: 0.035, f: f * (1 + i * 0.015), f2: f * 1.2, g: 0.5 * Math.sin(Math.PI * (i + 1) / 10), a: 0.006, h: [1, 0.6, 0.3] })); }, 3, false, 0.25],
    thunder: [0.3, 4.4, () => [N({ d: 4.2, f: 240, f2: 90, q: 0.6, g: 1, a: 0.5, c: 1.6, m: 'l', w: 1.7, wd: 0.6 }), N({ t: 0.3, d: 2.6, f: 420, f2: 150, q: 0.7, g: 0.35, a: 0.2, c: 1.8, w: 5, wd: 0.7 })], 2, false, 0.3],
    boom: [0.72, 3.6, () => [T({ d: 2.2, f: 92, f2: 55, p: 0.18, g: 1, a: 0.004, c: 3, h: [1, 0.55, 0.25, 0.1] }), M({ f: 73.4, r: [1, 1.5, 2, 3, 4.02], k: 3, g: 0.35, tilt: 0.72, damp: 0.7 }), N({ d: 0.09, f: 360, f2: 160, q: 0.7, g: 0.5, a: 0.003, c: 2.4 }), N({ t: 0.02, d: 1.8, f: 900, f2: 260, q: 0.6, g: 0.12, a: 0.06, c: 2 })], 1, false, 0.4], // a big drum in a wide valley
    swell: [0.3, 1.5, () => [N({ d: 1.32, f: 700, f2: 4200, p: 2, q: 0.7, g: 1, a: 1.15, c: 0.25 }), N({ d: 1.32, f: 5600, q: 0.5, g: 0.3, a: 1.2, c: 0.25, w: 9, wd: 0.3 })], 1, false, 0.3],
    // things of the garden
    find: [0.3, 1.5, () => [[74, 81, 86].map((m, i) => chime(i * 0.075, m, 0.8, 0.3)), string(0, 62, 0.3, 0.9), string(0.08, 69, 0.3, 0.9), tick(8, 0.05, 0.5, 4200, 7000, 0.05)], 1, false, 0.3],
    chest: [0.44, 2.4, () => [many(7, i => M({ t: i * 0.045, f: 240 + 26 * i, r: HOLLOW, k: 0.05, g: 0.3 })), thud(130, 0.6, 0.12, 0.36), [62, 66, 69, 74, 78, 81].map((m, i) => string(0.42 + i * 0.05, m, 0.4, 1.7)), [86, 90, 93].map((m, i) => chime(0.72 + i * 0.1, m, 1, 0.13))], 1, false, 0.3],
    photo: [0.3, 0.7, () => [M({ f: 1250, r: HOLLOW, k: 0.03, g: 0.7 }), N({ d: 0.02, f: 3200, g: 0.5, c: 3 }), M({ t: 0.09, f: 900, r: HOLLOW, k: 0.04, g: 0.7 }), chime(0.13, 93, 0.5, 0.12)], 1, false, 0.15],
    pet: [0.24, 0.9, () => [air({ d: 0.3, f: 1500, f2: 2300, g: 0.5, a: 0.1 }), air({ t: 0.24, d: 0.3, f: 1600, f2: 2400, g: 0.4, a: 0.1 }), chime(0.12, 81, 0.6, 0.2), chime(0.3, 86, 0.6, 0.2)], 1, false, 0.2],
    // the battle: small touches
    steam: [0.3, 0.9, () => [N({ d: 0.8, f: 2600, f2: 4600, q: 0.6, g: 0.9, a: 0.08, c: 1.5, w: 11, wd: 0.25 }), T({ d: 0.5, f: 880, f2: 1320, g: 0.12, a: 0.1 })], 2, false, 0.15],
    silk: [0.26, 0.9, () => [N({ d: 0.75, f: 3200, f2: 5600, q: 0.7, g: 0.8, a: 0.15, c: 1.3, w: 8, wd: 0.5 }), many(4, i => chime(0.08 + i * 0.08, [93, 90, 86, 81][i], 0.6, 0.1))], 2, false, 0.25],
    chime: [0.3, 1.4, () => [chime(0, 81, 1.1, 0.5), chime(0.01, 93, 0.8, 0.12)], 1, false, 0.35],
    stamp: [0.46, 0.6, () => [thud(110, 1.1, 0.22), N({ d: 0.09, f: 460, f2: 220, q: 0.7, g: 0.8, c: 2.4 }), tick(8, 0.03, 0.3, 900, 2600, 0.25)], 2, false, 0.1],
    brush: [0.3, 0.7, () => [N({ d: 0.5, f: 900, f2: 2400, p: 0.6, q: 1.1, g: 1, a: 0.05, c: 1.2, w: 19, wd: 0.35 }), T({ d: 0.45, f: 220, f2: 330, g: 0.12, a: 0.08, h: [1, 0.4] })], 2, false, 0.2],
    // battle: one short sound for each element, and for a shield and for healing (duel_fx.js turns the pitch: small moves higher, great ones lower)
    fx_ember: [0.36, 0.7, () => [N({ d: 0.5, f: 420, f2: 1900, p: 0.7, q: 0.7, g: 0.9, a: 0.06, c: 1.7 }), tick(8, 0.06, 0.4, 1200, 3600, 0.22), T({ d: 0.35, f: 180, f2: 320, g: 0.2, a: 0.04, h: [1, 0.4] })], 2, false, 0.15],
    fx_tide: [0.34, 0.8, () => [N({ d: 0.6, f: 700, f2: 2100, p: 0.8, q: 0.8, g: 0.7, a: 0.12, c: 1.4, w: 9, wd: 0.4 }), many(6, i => T({ t: 0.04 + i * 0.07, d: 0.07, f: rnd(380, 620), f2: rnd(800, 1300), g: 0.26, a: 0.006 }))], 2, false, 0.22],
    fx_bloom: [0.32, 0.8, () => [N({ d: 0.45, f: 2200, f2: 3800, q: 0.8, g: 0.45, a: 0.08, c: 1.4, w: 14, wd: 0.5 }), [74, 78, 81].map((m, i) => M({ t: i * 0.07, f: 440 * 2 ** ((m - 69) / 12), r: HOLLOW, k: 0.16, g: 0.45 }))], 2, false, 0.25],
    fx_storm: [0.34, 0.7, () => [N({ d: 0.5, f: 900, f2: 3400, p: 1.3, q: 1.2, g: 0.8, a: 0.05, c: 1.2 }), T({ d: 0.4, f: 1300, f2: 620, p: 1.4, g: 0.12, a: 0.03 }), tick(5, 0.02, 0.18, 2400, 5200, 0.2)], 2, false, 0.2],
    fx_stone: [0.44, 0.6, () => [thud(115, 1, 0.2), many(4, i => M({ t: 0.03 + i * 0.05, f: rnd(300, 520), r: CLAY, k: 0.07, g: 0.35 })), N({ d: 0.3, f: 380, f2: 200, q: 0.7, g: 0.5, c: 2, m: 'l' })], 2, false, 0.12],
    fx_dusk: [0.32, 1, () => [T({ d: 0.7, f: 247, f2: 185, p: 0.7, g: 0.35, a: 0.12, vib: 0.02, vr: 5, h: [1, 0.3, 0.12] }), N({ d: 0.7, f: 800, f2: 360, q: 1.1, g: 0.45, a: 0.15, c: 1.3 }), M({ t: 0.12, f: 554, r: GLASS, k: 0.7, g: 0.2 })], 2, false, 0.35],
    fx_guard: [0.34, 0.8, () => [M({ f: 392, r: CLAY, k: 0.3, g: 0.5 }), M({ t: 0.05, f: 587, r: GLASS, k: 0.7, g: 0.28 }), thud(130, 0.4, 0.1)], 1, false, 0.25],
    fx_heal: [0.3, 1.1, () => [[74, 78, 81, 86].map((m, i) => chime(i * 0.09, m, 0.8, 0.26)), T({ d: 0.7, f: 294, f2: 392, g: 0.14, a: 0.2 })], 1, false, 0.35],
    // the sign of each special move: who hears it knows what comes
    sign_wickdash: [0.42, 1.3, () => [N({ d: 1, f: 500, f2: 2300, p: 0.7, q: 0.8, g: 0.9, a: 0.12, c: 1.5, w: 21, wd: 0.5 }), tick(14, 0.1, 0.9, 1400, 4200, 0.25), [69, 74, 78].map((m, i) => string(0.05 + i * 0.09, m, 0.5, 0.9))], 1, false, 0.25],
    sign_steambath: [0.38, 1.5, () => [T({ d: 0.9, f: 740, f2: 1480, p: 0.8, g: 0.3, a: 0.15, vib: 0.012, vr: 14, h: [1, 0.2] }), N({ t: 0.3, d: 1.1, f: 2400, f2: 4400, q: 0.6, g: 0.6, a: 0.15, c: 1.5 }), many(7, i => T({ t: i * 0.09, d: 0.06, f: rnd(300, 500), f2: rnd(600, 900), g: 0.25, a: 0.008 }))], 1, false, 0.25],
    sign_porcelain: [0.4, 1.5, () => [[86, 90, 93, 98].map((m, i) => M({ t: i * 0.1, f: 440 * 2 ** ((m - 69) / 12), r: CLAY, k: 0.5, g: 0.4, tilt: 0.45 })), M({ t: 0.42, f: 587, r: GLASS, k: 1.2, g: 0.4 }), thud(140, 0.5, 0.12, 0.42)], 1, false, 0.3],
    sign_silkrain: [0.36, 1.7, () => [N({ d: 1.3, f: 2600, f2: 5200, q: 0.7, g: 0.5, a: 0.3, c: 1.2, w: 6, wd: 0.5 }), [98, 93, 90, 86, 83, 81].map((m, i) => chime(0.1 + i * 0.12, m, 0.9, 0.2)), T({ d: 1.1, f: 392, f2: 587, g: 0.18, a: 0.25, vib: 0.015, vr: 5 })], 1, false, 0.4],
    sign_bamboostorm: [0.42, 1.2, () => [many(9, i => M({ t: i * 0.075, f: [330, 392, 440, 494, 587, 494, 587, 659, 784][i], r: HOLLOW, k: 0.12, g: 0.55 })), air({ d: 1, f: 900, f2: 3000, g: 0.4, a: 0.2 })], 1, false, 0.2],
    sign_gardenwall: [0.5, 1.6, () => [thud(100, 1, 0.3), N({ d: 1.1, f: 260, f2: 480, q: 0.7, g: 0.7, a: 0.2, c: 1.5, m: 'l', w: 9, wd: 0.4 }), [50, 57, 62].map((m, i) => string(0.1 + i * 0.08, m, 0.6, 1.4)), tick(12, 0.2, 1, 2200, 4400, 0.12)], 1, false, 0.2],
    sign_kitedive: [0.36, 1.1, () => [T({ d: 0.75, f: 2100, f2: 700, p: 1.5, g: 0.3, a: 0.05, h: [1, 0.15] }), N({ d: 0.9, f: 1200, f2: 4200, q: 1.1, g: 0.7, a: 0.3, c: 0.9 }), [81, 86].map((m, i) => chime(i * 0.08, m, 0.5, 0.18))], 1, false, 0.25],
    sign_chimesong: [0.36, 2.2, () => [[74, 81, 78, 86].map((m, i) => bell(i * 0.17, m, 1.6, 0.26)), chime(0.7, 93, 1.2, 0.14)], 1, false, 0.45],
    sign_rooftile: [0.42, 1.2, () => [many(8, i => M({ t: i * 0.065, f: 620 * 1.09 ** i, r: CLAY, k: 0.09, g: 0.5 })), thud(120, 0.8, 0.16, 0.52), M({ t: 0.52, f: 440, r: CLAY, k: 0.4, g: 0.4 })], 1, false, 0.2],
    sign_geoderam: [0.44, 1.5, () => [N({ d: 0.05, f: 2600, g: 0.7, c: 2.6 }), [86, 93, 98, 102].map((m, i) => M({ t: i * 0.05, f: 440 * 2 ** ((m - 69) / 12), r: GLASS, k: 0.9, g: 0.25, tilt: 0.3 })), thud(110, 0.9, 0.2, 0.18), string(0.18, 50, 0.6, 1.1)], 1, false, 0.3],
    sign_lanternhop: [0.38, 1.4, () => [N({ d: 0.4, f: 300, f2: 900, q: 0.7, g: 0.7, a: 0.07, c: 1.7 }), [81, 86, 90].map((m, i) => [chime(0.12 + i * 0.13, m, 0.8, 0.35), string(0.12 + i * 0.13, m - 12, 0.3, 0.7)])], 1, false, 0.35],
    sign_skydrum: [0.5, 1.7, () => [many(11, i => thud(100 + 6 * i, 0.4 + 0.045 * i, 0.12, 1.02 - 1.0 * (1 - i / 11) ** 1.5)), thud(82, 1.2, 0.34, 1.05), N({ t: 1.05, d: 0.5, f: 420, f2: 160, q: 0.7, g: 0.5, a: 0.004, c: 2 })], 1, false, 0.35],
    sign_inkstroke: [0.42, 1.7, () => [N({ d: 0.9, f: 600, f2: 2200, p: 0.6, q: 1.2, g: 0.8, a: 0.1, c: 1.2, w: 13, wd: 0.4 }), T({ t: 0.05, d: 1.3, f: 196, f2: 294, p: 0.6, g: 0.35, a: 0.2, vib: 0.014, vr: 5, h: [1, 0.4, 0.2, 0.08] }), bell(0.5, 62, 1.8, 0.2)], 1, false, 0.4],
  });
  return S;
};

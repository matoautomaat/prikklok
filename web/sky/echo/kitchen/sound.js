// WOK TOGETHER: how the kitchen sounds. Every sound is made here in code, nothing is loaded. It goes through the volume switches of the game (audio.tap): sound and music each follow their own.
//   const s = createSound(audio)   event(ev, S)   update(S, dt)   music(on)   stop()   me: the cook you steer, the others sound softer
//   one(audio, name, n)            one sound for the sheets: 'gong' 'tick' (n 0..1) 'star' (n 1..3) 'tap'
// The tune is our own: plucked strings, five tones, 104 in the minute. In the last 30 seconds it goes to 126 and two half tones up.
import { T, FOODS, HZ } from './plan.js';
import { isReady, isBurnt } from './rules.js';

const { min, max, abs, floor, random, sin, PI } = Math, SR = 22050, hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + random() * (b - a);
const BASE = [43, 55, 67, 79], MOST = 16;
const A = [[74, 0, 76, 74, 71, 0, 74, 0], [76, 79, 76, 74, 71, 0, 69, 0], [67, 0, 69, 71, 74, 0, 76, 74], [69, 0, 71, 69, 62, 0, 0, 0], [74, 0, 76, 74, 71, 74, 76, 79], [81, 0, 79, 76, 74, 0, 76, 0], [71, 74, 71, 69, 67, 69, 71, 74], [67, 0, 0, 67, 79, 0, 0, 0]];
const B = [[83, 0, 81, 79, 76, 0, 79, 0], [81, 79, 76, 74, 76, 0, 0, 0], [79, 0, 76, 74, 71, 0, 74, 0], [69, 71, 74, 76, 74, 0, 0, 0], [83, 0, 81, 79, 81, 83, 86, 0], [81, 79, 76, 79, 74, 0, 71, 0], [69, 0, 71, 74, 76, 74, 71, 69], [67, 0, 71, 0, 67, 0, 0, 0]];
const UNDER = [[43, 40, 48, 50, 43, 52, 50, 43], [52, 45, 43, 50, 52, 45, 50, 43]], FORM = [A, B, A, null]; // null: eight bars with only the bass and the wood, the ear rests

// ---------------------------------------------------------------- what is made once: the plucked string and the noises that go on
const DAMP = m => 0.48 - (m - 43) * 0.0075; // a high string is rounded off less, or it is gone at once
function pluck(m, sec = 1.5) { // a string of noise that rounds itself off
  const f = hz(m), n = max(2, Math.round(SR / f)), len = floor(SR * sec), out = new Float32Array(len), l = new Float32Array(n); let q = 7919 + m, y = 0; for (let i = 0; i < n; i++) { q = (q * 16807) % 2147483647; const r = q / 1073741823.5 - 1; y += (r - y) * 0.55; l[i] = y; } const mid = l.reduce((a, v) => a + v, 0) / n; for (let i = 0; i < n; i++) l[i] -= mid;
  const d = DAMP(m), w = 2 * PI * f / SR, keep = min(1, 10 ** (-3 / (2.9 - m * 0.02) / f) / (((1 - d) + d * Math.cos(w)) ** 2 + (d * sin(w)) ** 2) ** 0.5); for (let i = 0, p = 0; i < len; i++) { const a = l[p], b = l[(p + 1) % n]; out[i] = a; l[p] = (a * (1 - d) + b * d) * keep; p = (p + 1) % n; } // how long it rings does not hang on how high it is
  let top = 1e-6; for (const v of out) top = max(top, abs(v)); for (let i = 0; i < len; i++) out[i] *= 0.9 / top * min(1, i / 20) * min(1, (len - i) / 1500); return out;
}
const LOOPS = {
  sizzle: (i, s) => s.n * 0.3 + (random() < 0.004 ? rnd(-1, 1) : 0) * 0.9, water: (i, s) => (s.a += (s.n - s.a) * 0.35) * 1.1 * (0.8 + 0.2 * sin(i / SR * 2 * PI * 3)),
  steam: (i, s) => s.n * 0.5, spray: (i, s) => s.n * 0.6, fire: (i, s) => { s.a += (s.n - s.a) * 0.06; if (random() < 0.0009) s.c = rnd(0.4, 1); s.c *= 0.985; return s.a * 1.5 + s.n * s.c * 0.8; },
  bubble: (i, s) => { if (random() < 0.0011) { s.f = rnd(240, 560); s.e = 1; s.p = 0; } s.e *= 0.9978; s.f *= 1.00012; s.p += s.f / SR; return sin(s.p * 2 * PI) * s.e * 0.7 + (s.a += (s.n - s.a) * 0.03) * 0.5; },
};
const PASS = { sizzle: ['highpass', 2600], water: ['lowpass', 2400], steam: ['bandpass', 5200], spray: ['bandpass', 2600], fire: ['lowpass', 1500], bubble: ['lowpass', 1100] }, LEVEL = { sizzle: 0.085, water: 0.12, steam: 0.03, spray: 0.16, fire: 0.2, bubble: 0.11 };
function noise(k) { const n = SR * 2, fade = 2000, a = new Float32Array(n + fade), s = { n: 0, a: 0, c: 0, e: 0, f: 300, p: 0 }; for (let i = 0; i < a.length; i++) { s.n = random() * 2 - 1; a[i] = clamp(LOOPS[k](i, s), -1, 1); } const out = a.slice(0, n); for (let i = 0; i < fade; i++) out[i] = a[i] * (i / fade) + a[n + i] * (1 - i / fade); return out; }

const kits = new WeakMap(); // per audio context: the buffers and how many sounds there are now
function kit(c) { let k = kits.get(c); if (!k) { k = { bufs: new Map(), many: 0 }; kits.set(c, k); } return k; }
function buf(c, name) { const k = kit(c); let b = k.bufs.get(name); if (!b) { const d = name[0] === '#' ? pluck(+name.slice(1)) : name === 'hiss' ? Float32Array.from({ length: SR }, () => random() * 2 - 1) : noise(name); b = c.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); k.bufs.set(name, b); } return b; }
const real = m => SR / (Math.round(SR / hz(m)) - DAMP(m)); // the tone the string really has: a whole number of samples, less the bit that the rounding off takes

// ---------------------------------------------------------------- one sound: tones and puffs of noise, each with its own short life
function voice(G, pan = 0, loud = 1, wet = 0.25) { // where the parts of one sound go
  const c = G.ctx, k = kit(c); if (k.many >= MOST || loud < 0.01) return null; k.many++; const g = c.createGain(); g.gain.value = loud; let o = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); g.connect(p); o = p; } o.connect(G.sfx); if (wet) { const w = c.createGain(); w.gain.value = wet; o.connect(w); w.connect(G.wet); }
  const v = { t: c.currentTime + 0.004, end: 0, last: null,
    tone(f, d, v0, { to = 0, at = 0, type = 'sine', up = 0.004 } = {}) { const s = c.createOscillator(), e = c.createGain(), t = v.t + at; s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v0, t + up); e.gain.exponentialRampToValueAtTime(0.0006, t + max(d, up + 0.01)); s.connect(e); e.connect(g); s.start(t); s.stop(t + d + 0.03); v.keep(s, at + d); return v; },
    puff(f, d, v0, { to = 0, at = 0, type = 'bandpass', q = 1, up = 0.003 } = {}) { const s = c.createBufferSource(), e = c.createGain(), b = c.createBiquadFilter(), t = v.t + at; s.buffer = buf(c, 'hiss'); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v0, t + up); e.gain.exponentialRampToValueAtTime(0.0006, t + max(d, up + 0.01)); s.connect(b); b.connect(e); e.connect(g); s.start(t, random() * 0.8); s.stop(t + d + 0.03); v.keep(s, at + d); return v; },
    keep(s, e) { if (e >= v.end) { v.end = e; if (v.last) v.last.onended = null; v.last = s; s.onended = () => { k.many--; o.disconnect(); g.disconnect(); }; } },
  }; return v;
}
const bell = (v, m, l, at = 0, d = 0.9) => v.tone(hz(m), d, l, { at }).tone(hz(m) * 2.76, d * 0.5, l * 0.35, { at }).tone(hz(m) * 5.4, d * 0.2, l * 0.16, { at });
const wood = (v, f, l, at = 0) => v.tone(f, 0.07, l, { at, to: f * 0.92 }).tone(f * 2.7, 0.03, l * 0.35, { at });
const S1 = { // name: (v: the voice, n: how far or which one)
  take: v => v.tone(rnd(430, 480), 0.07, 0.2, { to: 720 }), put: v => v.tone(rnd(175, 195), 0.09, 0.32, { to: 110 }).puff(1500, 0.03, 0.12), plated: v => v.tone(1900, 0.1, 0.1).tone(2930, 0.07, 0.06).tone(240, 0.06, 0.18, { to: 170 }),
  no: v => v.tone(210, 0.07, 0.17, { to: 180, type: 'triangle' }), wrong: v => v.tone(233, 0.13, 0.17, { type: 'triangle' }).tone(196, 0.2, 0.17, { at: 0.12, type: 'triangle' }), bin: v => v.tone(130, 0.14, 0.3, { to: 80 }).puff(900, 0.12, 0.13, { to: 300 }),
  cut: v => v.tone(rnd(225, 260), 0.05, 0.34, { to: 130 }).puff(rnd(3000, 3800), 0.028, 0.24, { q: 0.8 }), cutDone: v => v.tone(hz(79), 0.12, 0.13).tone(hz(83), 0.16, 0.13, { at: 0.07 }),
  hiss: v => v.puff(5200, 0.55, 0.22, { type: 'highpass', q: 0.4, up: 0.02 }).tone(150, 0.06, 0.18, { to: 100 }), plop: v => v.tone(300, 0.12, 0.3, { to: 640 }).tone(210, 0.16, 0.2, { to: 480, at: 0.07 }), lid: v => wood(v, 520, 0.2).puff(4800, 0.35, 0.1, { q: 0.6, up: 0.04 }),
  ready: v => bell(bell(v, 84, 0.15, 0, 0.5), 88, 0.16, 0.11, 0.8), warn: v => v.tone(1180, 0.07, 0.11, { type: 'triangle' }).tone(1180, 0.07, 0.11, { at: 0.12, type: 'triangle' }), burnt: v => v.puff(1800, 0.6, 0.2, { to: 500, up: 0.03 }).tone(180, 0.3, 0.15, { to: 95, type: 'triangle' }),
  whoosh: v => v.puff(380, 0.75, 0.55, { to: 1500, up: 0.1, q: 0.7 }).tone(90, 0.5, 0.25, { to: 55 }), out: v => v.puff(2600, 0.5, 0.18, { to: 700, up: 0.02 }).tone(hz(72), 0.2, 0.1, { at: 0.12 }).tone(hz(79), 0.3, 0.1, { at: 0.22 }),
  splash: v => v.puff(1400, 0.16, 0.18, { to: 2600, up: 0.03 }), clean: v => bell(v.tone(1400, 0.12, 0.08, { to: 2400 }), 91, 0.1, 0.08, 0.5), dishes: v => v.tone(1750, 0.09, 0.1).tone(2310, 0.09, 0.09, { at: 0.07 }).tone(1980, 0.12, 0.08, { at: 0.13 }),
  throw: v => v.puff(700, 0.24, 0.26, { to: 1900, up: 0.05, q: 1.4 }), caught: v => v.tone(260, 0.07, 0.3, { to: 190 }).tone(hz(86), 0.12, 0.1, { at: 0.04 }), land: v => v.tone(160, 0.09, 0.26, { to: 95 }),
  dash: v => v.puff(500, 0.2, 0.2, { to: 1500, up: 0.03, q: 0.9 }), bump: v => v.tone(140, 0.09, 0.26, { to: 90 }), swap: v => v.tone(hz(74), 0.07, 0.12).tone(hz(81), 0.1, 0.12, { at: 0.06 }),
  card: v => v.puff(2400, 0.1, 0.12, { to: 4200, up: 0.03 }).tone(hz(83), 0.14, 0.09, { at: 0.07 }), late: v => wood(wood(v, 880, 0.13), 880, 0.13, 0.13), missed: v => v.tone(hz(67), 0.2, 0.14, { type: 'triangle' }).tone(hz(62), 0.35, 0.14, { at: 0.16, type: 'triangle' }),
  serve(v, n) { bell(v, 91, 0.2, 0, 0.9); const l = [79, 83, 86, 91, 95, 98]; for (let i = 0; i < 2 + min(4, n); i++) bell(v, l[i], 0.1, 0.1 + i * 0.07, 0.35); },
  soon: v => bell(bell(v, 76, 0.18, 0, 0.7), 76, 0.18, 0.28, 0.7), roll: v => v.puff(180, 2.6, 0.5, { to: 230, up: 0.3, q: 1.2 }), last: v => bell(bell(bell(v, 83, 0.17, 0, 0.4), 83, 0.17, 0.16, 0.4), 88, 0.2, 0.32, 0.9),
  count: v => wood(v, 660, 0.26), go: v => { wood(v, 990, 0.32); bell(v, 79, 0.16, 0.02, 0.8); bell(v, 86, 0.16, 0.08, 1); },
  gong: v => v.tone(98, 2.6, 0.19, { to: 92, up: 0.02 }).tone(147, 2, 0.1, { up: 0.03 }).tone(233, 1.5, 0.075, { to: 226, up: 0.05 }).tone(371, 1.1, 0.045, { up: 0.07 }).puff(900, 0.5, 0.05, { up: 0.02 }),
  tick: (v, n) => v.tone(900 + 700 * n, 0.04, 0.09), star: (v, n) => { const m = [79, 83, 88][clamp(n - 1, 0, 2)]; bell(v, m, 0.24, 0, 1.2); bell(v, m + 12, 0.1, 0.05, 0.9); if (n === 3) [91, 95, 98, 103].forEach((q, i) => bell(v, q, 0.08, 0.16 + i * 0.08, 0.6)); }, tap: v => v.tone(620, 0.05, 0.14, { to: 760 }),
};
const WET = { gong: 0.6, star: 0.5, serve: 0.4, ready: 0.35, go: 0.4, last: 0.4 };
export { pluck, real };
export function one(audio, name, n = 0, pan = 0, loud = 1) { const G = audio?.tap; if (!G?.ctx || G.loud === 0 || !S1[name]) return false; const v = voice(G, pan, loud, WET[name] ?? 0.18); if (!v) return false; S1[name](v, n); return true; }

// ---------------------------------------------------------------- the whole kitchen
export function createSound(audio) {
  const loops = {}; let me = 0, playing = false, out = null, bar = 0, next = 0, fast = 0, last = false, dead = false, slow = 0; const ago = {};
  const tap = () => (dead ? null : audio?.tap || null), panOf = (S, e) => { const q = e.s >= 0 ? S?.pl?.[e.s] : e.x !== undefined ? e : S?.cooks?.[e.c]; return q ? clamp((q.x + 20) / 7, -0.6, 0.6) : 0; };
  const WHAT = { take: 'take', put: 'put', plated: 'plated', bin: 'bin', no: 'no', wrong: 'wrong', cut: 'cut', cutDone: 'cutDone', ready: 'ready', warn: 'warn', burnt: 'burnt', fire: 'whoosh', spread: 'whoosh', out: 'out', washDone: 'clean', back: 'dishes', throw: 'throw', caught: 'caught', landed: 'land', card: 'card', late: 'late', missed: 'missed', serve: 'serve', dash: 'dash', bump: 'bump', swap: 'swap', rollSoon: 'soon', roll: 'roll', last: 'last', go: 'go' };
  function event(ev, S) {
    if (Array.isArray(ev)) { for (const e of ev) event(e, S); return; } if (dead || !ev) return; const c = ev.c, own = c === undefined || c === me || S?.cooks?.[c]?.by === S?.cooks?.[me]?.by, loud = own ? 1 : 0.5; if (!own && (ev.e === 'no' || ev.e === 'dash' || ev.e === 'wrong')) return;
    if (ev.e === 'count') { if (ev.n > 0) one(audio, 'count'); return; } if (ev.e === 'over') { music(false); return void one(audio, 'gong'); }
    const name = ev.e === 'cook' ? { wok: 'hiss', pot: 'plop' }[FOODS[ev.f]?.steps.at(-1)] || 'lid' : WHAT[ev.e]; if (!name) return; const t = tap()?.ctx.currentTime; if (t === undefined) return; if (t - (ago[name] ?? -9) < 0.045) return; ago[name] = t; // two at once are one
    one(audio, name, ev.combo || 0, panOf(S, ev), loud * rnd(0.88, 1));
  }

  // what goes on as long as it is there: it follows the state, not the events, so it can never hang
  function loop(G, k, v) {
    const c = G.ctx; let q = loops[k]; if (q && q.c !== c) { delete loops[k]; q = null; } if (!q) { if (v <= 0) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf(c, k); s.loop = true; f.type = PASS[k][0]; f.frequency.value = PASS[k][1]; f.Q.value = 0.6; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(G.sfx); s.start(0, random()); q = loops[k] = { c, s, g, v: 0, end: 0 }; }
    if (v > 0) q.end = 0; if (q.v !== v) { q.v = v; q.g.gain.cancelScheduledValues(c.currentTime); q.g.gain.setTargetAtTime(v * LEVEL[k], c.currentTime, v ? 0.12 : 0.18); if (!v) q.end = c.currentTime + 1.4; } if (q.end && c.currentTime > q.end) { q.s.stop(); q.g.disconnect(); delete loops[k]; }
  }
  function update(S, dt = 0.016) {
    const G = tap(); if (!G || !S) return; if ((slow -= dt) <= 0) { slow = 0.1; const n = { sizzle: 0, bubble: 0, steam: 0, water: 0, fire: 0, spray: 0 };
      if (S.ph === 'play') { S.pl.forEach((p, i) => { const o = S.st[i]; if (o.f > 0) n.fire++; else if (o.it?.k === 'food' && !isBurnt(o.it)) { if (p.kind === 'wok') n.sizzle++; else if (p.kind === 'pot') n.bubble++; else if (p.kind === 'steamer' && !isReady(o.it)) n.steam++; } }); for (const C of S.cooks) if (C.busy) { const k = S.pl[C.s]?.kind; if (C.hold?.k === 'spray') n.spray++; else if (k === 'sink') n.water++; } }
      for (const k in n) loop(G, k, n[k] ? min(1.4, 0.8 + 0.2 * n[k]) : 0); }
    last = S.ph === 'play' && S.left <= T.last * HZ; if (playing) play_(G);
  }

  // the tune: one bar at a time, a little ahead of the clock
  function string(G, m, t, v, len = 0) { const c = G.ctx, b = BASE.reduce((x, y) => (abs(y - m) < abs(x - m) ? y : x)), s = c.createBufferSource(), g = c.createGain(); s.buffer = buf(c, '#' + b); s.playbackRate.value = hz(m) / real(b); g.gain.setValueAtTime(v, t); if (len) g.gain.setTargetAtTime(0, t + len, 0.05); s.connect(g); g.connect(out.g); s.start(t); if (len) s.stop(t + len + 0.4); s.onended = () => g.disconnect(); }
  function block(G, t, f, v) { const c = G.ctx, s = c.createOscillator(), g = c.createGain(); s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06); s.connect(g); g.connect(out.g); s.start(t); s.stop(t + 0.08); s.onended = () => g.disconnect(); }
  function open(G) { if (out?.c === G.ctx) return; const c = G.ctx, g = c.createGain(), w = c.createGain(); g.gain.value = 0; w.gain.value = 0.3; g.connect(G.mus); g.connect(w); w.connect(G.musWet); out = { c, g, w }; g.gain.setTargetAtTime(1, c.currentTime, 0.3); next = c.currentTime + 0.12; bar = 0; fast = 0; for (const m of BASE) buf(c, '#' + m); }
  function play_(G) {
    open(G); const c = G.ctx, now = c.currentTime; if (next < now - 0.3) next = now + 0.05; if (next > now + 0.35) return; if (last && !fast) { fast = 1; bar = 0; } // it starts again at the beginning, faster and higher
    const e = 60 / (fast ? 126 : 104) / 2, up = fast ? 2 : 0, part = fast ? floor(bar / 8) % 2 : floor(bar / 8) % 4, i = bar % 8, tune = fast ? [A, B][part] : FORM[part], root = UNDER[(fast ? part : part === 1 ? 1 : 0)][i] + up, t = next; bar++; next += 8 * e; if (G.music === 0) return; // it counts on, silently
    const h = () => rnd(0, 0.009); string(G, root, t, 0.36, e * 3); string(G, root + 7, t + 4 * e, 0.24, e * 2); if (fast) string(G, root + 12, t + 6 * e, 0.2, e); if (tune) tune[i].forEach((m, k) => { if (m) string(G, m + up, t + k * e + h(), (k % 4 ? 0.26 : 0.33) * rnd(0.92, 1)); }); else [12, 16, 19, 16].forEach((d, k) => { if (![40, 45, 52].includes(root - up) || d !== 16) string(G, root + d + 12, t + (k * 2 + 1) * e + h(), 0.13); });
    for (let k = 0; k < 8; k++) if (k % 2) block(G, t + k * e, k === 7 ? 1040 : 820, fast ? 0.05 : 0.032); else if (fast) block(G, t + k * e, 620, 0.03);
  }
  function music(on) { playing = !!on && !dead; if (playing) { const G = tap(); if (G) play_(G); return; } if (out) { const { c, g, w } = out; out = null; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.12); setTimeout(() => { g.disconnect(); w.disconnect(); }, 900); } }
  function stop() { music(false); for (const k in loops) { const q = loops[k]; q.g.gain.cancelScheduledValues(q.c.currentTime); q.g.gain.setTargetAtTime(0, q.c.currentTime, 0.08); try { q.s.stop(q.c.currentTime + 0.5); } catch { /* over */ } delete loops[k]; } }
  return { event, update, music, stop, get me() { return me; }, set me(c) { me = c | 0; }, get playing() { return playing; }, dispose() { stop(); dead = true; } };
}

// THE HUNDRED WICKS: what you hear in the dark halls. All by formula, no recordings; made one a picture before they are needed.
// A small one that falls is a soft pop of wax in five pitches, at most MOST a picture and AT_ONCE in all: a crowd that falls stays a pleasure
// and never becomes noise. Every deep sound has something above 200 Hz in it, so that a phone can carry it.
//   const V = createWicksSound(audio)   V.update(F, dt)   V.pop(n) arrive(e) burst(e) bell(e) clang(e) cry(e) roar(e) phase(e) arena(e) open(e)   V.stop()
// Under it three layers that run on: the heart (always), the choir (somebody of rank is there), low bronze (a boss from his second phase on).
import { desk } from './sound_level.js';
import { LOOKS } from '../echo/wicks/gifts.js';
export const RATE = 24000, MOST = 4, AT_ONCE = 10, PITCH = [1, 1.122, .891, 1.26, .794]; // steps of a scale: they sound together
const { sin, exp, min, max, abs, ceil, tanh, PI, random } = Math, TAU = PI * 2;
const grain = s => () => { s = s * 1664525 + 1013904223 | 0; return s / 2147483648; };
const air = (seed, cut) => { const r = grain(seed); let a = 0, b = 0; return k => { const c = min(1, cut * k); a += (r() - a) * c; b += (a - b) * c; return b; }; };
const fall = (a, b, k, t) => sin(TAU * (b * t + (a - b) / k * (1 - exp(-k * t))));
export const SLOW = { knell: 12000, choir: 8000, bronze: 8000 }; // low and long: fewer steps a second, so that a phone makes them within one picture
function make(d, f, peak, loop = false, rate = RATE) { const n = ceil(d * rate), o = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) { o[i] = tanh(f(i / rate, i)); m = max(m, abs(o[i])); } const e = rate * .02; for (let i = 0; i < n; i++) o[i] *= peak / (m || 1) * (loop ? 1 : min(1, i / 40, (n - i) / e)); return o; }
// a bell that is cracked: every part has a second one beside it that beats against it, and it rattles at the start
const bell = (f, d, seed, long, rate = RATE) => { const r = air(seed, .8), l = [[.5, .55, .8], [1, .8, 1.1], [1.19, .5, 1.5], [1.5, .3, 2], [2.01, .5, 2.2], [2.74, .3, 3.2], [3.76, .22, 4.6], [5.1, .14, 7]]; return make(d, t => { let s = 0; for (const [q, g, k] of l) s += (sin(TAU * f * q * t) + .55 * sin(TAU * f * q * 1.013 * t)) * g * exp(-k * t / long); return (s * .5 + 1.5 * r(1) * exp(-t * 40) + .18 * sin(TAU * f * 4.4 * t) * (sin(TAU * 47 * t) > .2 ? 1 : 0) * exp(-t * 6)) * min(1, t * 500); }, .85, false, rate); };
const throat = (f0, shape, d, rough, seed) => { let ph = 0; const n = air(seed, .5); return t => { const u = t / d, f = f0 * shape(u) * (1 + .025 * sin(TAU * 6 * t)); ph += f / RATE; const g = 1 - rough * (.5 + .5 * sin(TAU * 31 * t)), w = min(1, t / .06) * max(0, 1 - u); let s = 0; for (let h = 1; h < 11; h++) { const z = (f * h - 640) / 430; s += sin(TAU * ph * h) / h * (.5 + 2.4 * exp(-z * z)); } return (s * g * .8 + n(1) * 1.4) * w; }; };
const LOOP = { heart: 1.6, choir: 3, bronze: 4 }; // whole numbers of turns fit in them: no click where they come round
export const RECIPES = {
  pop: () => { const a = air(3, .3); return make(.17, t => .95 * fall(520, 190, 34, t) * exp(-t * 26) * min(1, t * 700) + 1.5 * a(1) * exp(-t * 60) + .3 * fall(1250, 620, 40, t) * exp(-t * 44), .6); },
  come: () => { const a = air(4, .32), r = grain(5); let g = 0; return make(.9, t => { if (r() > .9972) g = 1; g *= .99; return (1.7 * a(.4 + t) * t * t + .8 * a(1) * g) * min(1, (.9 - t) * 9) + .3 * sin(TAU * (70 * t + 60 * t * t)) * t; }, .5); },
  burst: () => { const a = air(6, .2), b = air(7, .6); return make(.8, t => 1.2 * fall(230, 55, 13, t) * exp(-t * 7) + 4 * a(1) * exp(-t * 6) + 1.3 * b(1) * exp(-t * 20), .9); },
  bell: () => bell(196, 1.5, 8, .7), knell: () => bell(98, 3.6, 9, 1.8, SLOW.knell),
  breath: () => { const a = air(5, .12), b = air(9, .5), c = throat(52, u => 1 + .1 * sin(u * 20), 2.5, .8, 12); return make(2.5, t => (3 * a(1) + .9 * b(1) + .5 * c(t)) * min(1, t * 9) * min(1, (2.5 - t) * 2.5), .85); },
  roar: () => { const a = throat(74, u => 1 + .5 * sin(PI * min(1, u * 1.15)) - .15 * u, 2.2, .8, 10), b = throat(187, u => .95 + .4 * sin(PI * u), 2.2, .65, 11), c = air(12, .1); return make(2.2, t => a(t) + b(t) * .55 + 2.4 * c(1) * sin(PI * min(1, t / 2.2)), .95); },
  crash: () => { const a = air(13, .13), b = air(14, .7), c = grain(15); let g = 1; return make(1.9, (t, i) => { if (i % 1100 === 0) g = .35 + .65 * abs(c()); return 1.3 * fall(150, 42, 9, t) * exp(-t * 4) + 4.6 * a(1) * g * exp(-t * 2.8) + 1.9 * b(1) * exp(-t * 14); }, .95); },
  clang: () => bell(330, .7, 17, 1.6), cry: () => { const a = throat(620, u => 1.25 - .55 * u + .12 * sin(u * 40), .7, .45, 18), b = air(19, .7); return make(.7, t => a(t) + 1.1 * b(1) * exp(-t * 5), .6); },
  open: () => make(1.1, t => { let s = 0; [440, 659.3, 880, 1318.5].forEach((f, i) => { const q = t - i * .06; if (q > 0) s += sin(TAU * f * q) * exp(-q * 4) * .34; }); return s; }, .42),
  note: () => make(.8, t => (sin(TAU * 587.3 * t) + .45 * sin(TAU * 1180 * t) * exp(-t * 4) + .25 * sin(TAU * 1621 * t) * exp(-t * 9)) * exp(-t * 6) * min(1, t * 500), .5),
  // your gifts, one short sound a family
  fire: () => { const a = air(21, .22), b = air(22, .7); return make(.42, t => (3 * a(.5 + t) + .7 * b(1)) * min(1, t * 40) * exp(-t * 8), .6); },
  frost: () => make(.5, t => { let s = 0; [2093, 2637, 3322].forEach((f, i) => { const q = t - i * .035; if (q > 0) s += sin(TAU * f * q) * exp(-q * (13 + i * 3)) * .4; }); return s; }, .34),
  thunder: () => { const r = grain(23), a = air(24, .5); return make(.34, t => (.8 * r() * exp(-t * 60) + 1.8 * a(1) * exp(-t * 15) + .5 * fall(900, 130, 30, t) * exp(-t * 18)), .6); },
  rot: () => make(.4, t => { let s = 0; for (const [q, f] of [[0, 240], [.11, 330], [.2, 280]]) { const u = t - q; if (u > 0) s += fall(f * .6, f * 1.7, 14, u) * exp(-u * 22) * .7; } return s; }, .45),
  bone: () => { const r = grain(25); return make(.3, t => { let s = 0; for (const q of [0, .05, .09, .16]) { const u = t - q; if (u > 0) s += (.5 * sin(TAU * (820 + q * 2600) * u) + .3 * r()) * exp(-u * 70); } return s; }, .5); },
  union: () => make(1.5, t => { let s = 0; [293.7, 440, 587.3, 880, 1174.7].forEach((f, i) => { const q = t - i * .08; if (q > 0) s += (sin(TAU * f * q) + .3 * sin(TAU * 2.01 * f * q)) * exp(-q * 3) * .3; }); return s; }, .55),
  heart: () => { const a = air(16, .1); return make(LOOP.heart, t => { let s = 0; for (const [q, g] of [[.04, 1], [.34, .62]]) { const u = t - q; if (u > 0) s += g * (1.1 * fall(118, 46, 24, u) * exp(-u * 13) + .95 * fall(430, 215, 26, u) * exp(-u * 24) + 1.4 * a(1) * exp(-u * 22)) * min(1, u * 260); } return s; }, .8, true); },
  choir: () => make(LOOP.choir, t => { let s = 0; for (const [f, g] of [[110, .5], [130.833, .42], [164.833, .36], [155.5, .22], [220, .22]]) { const v = f * LOOP.choir | 0; for (let h = 1; h < 5; h++) { const z = (f * h - 520) / 260; s += g * (.12 + exp(-z * z)) * sin(TAU * v * h * t / LOOP.choir + 1.6 * sin(TAU * (h + 1) * t / LOOP.choir) * .6) / h; } } return s * (.72 + .28 * sin(TAU * t / LOOP.choir)); }, .5, true, SLOW.choir),
  bronze: () => make(LOOP.bronze, t => { let s = 0; for (const [f, g] of [[49, .9], [49.5, .7], [98, .55], [147.25, .35], [233, .4], [234, .4], [294, .25]]) s += g * sin(TAU * f * t); return s * (.6 + .4 * sin(TAU * t / LOOP.bronze)); }, .6, true, SLOW.bronze),
};
export const level = F => { // how loud each layer has to be. Half a second before a signature begins to be drawn everything is silent
  const l = F?.enemies?.filter(e => e.hp > 0) || [], boss = l.find(e => e.boss), hush = boss?.blow?.signature && boss.blow.t < .9; if (!l.length || hush || !(F.hero?.hp > 0)) return { heart: 0, choir: 0, bronze: 0, rate: 1 };
  const near = l.filter(e => !(e.near > 6)).length, low = F.hero.max ? 1 - F.hero.hp / F.hero.max : 0;
  return { heart: .2 + .26 * min(1, near / 8) + .16 * low, choir: boss || l.some(e => e.rank === 'elite' || e.props?.length) ? .2 : 0, bronze: (boss?.reign?.phase || 0) > 0 ? .3 : 0, rate: 1 + .18 * min(1, near / 10) + (boss ? .08 : 0) + .16 * low };
};
const REST = 4; // seconds of silence before a layer is put away
export function createWicksSound(audio) {
  const heard = {}, store = new Map(), queue = Object.keys(RECIPES), pops = []; let home = null, bus = null, under = null, layers = {}, now = 0, last = -1;
  function open() {
    const t = audio?.tap; if (!t?.ctx || !t.loud) return null;
    if (home !== t.ctx) { home = t.ctx; store.clear(); queue.length = 0; queue.push(...Object.keys(RECIPES)); layers = {}; bus = home.createGain(); bus.gain.value = .85; bus.connect(desk(t).hit); under = home.createGain(); under.gain.value = .8; under.connect(desk(t).small); }
    return t;
  }
  function hold(k) { if (store.has(k)) return store.get(k); let b = null; try { const d = RECIPES[k](); b = home.createBuffer(1, d.length, SLOW[k] || RATE); b.getChannelData(0).set(d); } catch { b = null; } store.set(k, b); return b; }
  function play(k, vol = 1, rate = 1, kind = 'hit', lag = 0) {
    const t = open(), b = t && store.get(k); if (!b) return null; const at = home.currentTime + lag, end = at + b.duration / rate, s = home.createBufferSource(), g = home.createGain(); s.buffer = b; if (s.playbackRate) s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(bus); if (!desk(t).claim(kind, vol * .5, s, g, at, end)) return null; s.start(at); return end;
  }
  const quiet = () => { for (const k in layers) { try { layers[k].s.stop(); } catch { /* over already */ } } layers = {}; };
  return {
    // what is needed first is made first; once a picture one sound, then the layers follow the fight
    update(F, dt) {
      now += dt; if (!open()) return; if (!dt) { for (const k in layers) layers[k].g.gain.value = layers[k].v = 0; return; } /* paused */ if (queue.length) hold(queue.shift()); const want = level(F);
      for (const k in LOOP) {
        let q = layers[k]; const b = store.get(k); if (!b || !q && !want[k]) continue;
        if (!q) { const s = home.createBufferSource(), g = home.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(under); s.start(); q = layers[k] = { s, g, v: 0 }; }
        const step = dt * (want[k] < q.v ? 3 : .7); q.v += max(-step, min(step, want[k] - q.v)); q.g.gain.value = q.v; q.idle = q.v || want[k] ? 0 : (q.idle || 0) + dt; if (q.idle > REST) { try { q.s.stop(); } catch { /* over already */ } q.g.disconnect?.(); delete layers[k]; continue; } /* HEAT: what nobody hears is not worked out either */ if (k === 'heart' && q.s.playbackRate) q.s.playbackRate.value = want.rate;
      }
    },
    pop() { // one small one that falls
      while (pops.length && pops[0].end <= now) pops.shift(); if (pops.length >= AT_ONCE || pops.filter(q => q.at === now).length >= MOST) return false;
      let i = random() * PITCH.length | 0; if (i === last) i = (i + 1) % PITCH.length; last = i; const same = pops.filter(q => q.at === now).length; play('pop', .62 - same * .1, PITCH[i] * (.98 + random() * .04), 'hit', same * .028); pops.push({ at: now, end: now + .17 }); return true;
    },
    arrive() { play('come', .4, .92 + random() * .16, 'small'); }, burst() { play('burst', .7, .95 + random() * .1); },
    bell(e) { if (e?.loud) play('knell', 1, 1, 'warn'); else play('bell', .42, .97 + random() * .06, 'warn'); }, roar() { play('roar', .85); }, open() { play('open', .32); },
    breath(e) { if (e?.seconds < 1) play('burst', .8, .7, e); else play('breath', .9, 1, e); },
    // a gift works: at most one a family in a tenth of a second, softly, for it happens all the time
    gift(e) { if (e.type === 'union') return void play('union', .5, 1, 'you'); const k = LOOKS[e.type === 'burst' ? 'cinder' : e.id]?.of, n = k === 'free' ? 'fire' : k; if (!n || e.id === 'ring' || now - (heard[n] ?? -1) < .1) return; heard[n] = now; play(n, e.type === 'burst' ? .34 : .26, .94 + random() * .12, 'small'); },
    // how good it is, as one to four notes that climb
    clang() { play('clang', .34, .95 + random() * .1, 'hit'); }, cry() { play('cry', .42, .94 + random() * .14, 'warn'); },
    drop(e) { const n = max(1, min(4, e?.item?.q | 0 || 1)); for (let i = 0; i < n; i++) play('note', .3, [1, 1.2, 1.5, 2][i], 'you', i * .1); }, take(e) { play('note', .34, 1.5, 'you'); play('note', .3, e?.item?.q > 2 ? 2 : 1.8, 'you', .07); },
    phase() { play('crash', .55, 1.25); play('roar', .9, .9, 'hit', .15); }, arena(e) { play('crash', .9, 1, 'hit', e?.change === 'bell' ? .5 : 0); if (e?.change === 'bell') play('knell', .7, 1.2, 'hit', .52); if (e?.change === 'last') { play('knell', .6, .72, 'hit', .1); play('knell', .4, .77, 'hit', .1); } }, /* the last act: a bell that is out of tune with itself */ stripes() { play('burst', .34, .6, 'small'); },
    fallen() { play('knell', .6, .8); play('crash', .6, .8, 'hit', .9); }, quiet, stop() { quiet(); pops.length = 0; try { bus?.disconnect(); under?.disconnect(); } catch { /* gone already */ } home = null; },
  };
}

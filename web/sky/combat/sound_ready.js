// What you hear before an animal strikes, also behind you. Its own throat and what it is made of give the colour; the kind of blow gives
// the shape: a bite is a breath in, a run scrapes, a shot rises, a tail swishes back, a slam creaks up, what falls whistles down,
// what stays on the ground hisses, a ring knocks. Every one of them ends exactly when the line stands still, and there is always the same
// small tick there: from that moment you know where it comes. Nothing may exist only as sound: the body shows the same.
// Follows enemy.cue, so it stops at once when you break the blow off.
import { MATTER } from './view_impact.js';
import { VOICE } from './sound_hits.js';
import { KITS } from './rt_kits.js';
import { desk, fade } from './sound_level.js';

export const RATE = 16000, SHORT = .22, LONG = .5;
const { sin, PI, min, max, exp, abs, floor, random } = Math, TAU = PI * 2;
export const WAYS = ['bite', 'run', 'shot', 'sweep', 'slam', 'sky', 'ground', 'ring'];
const LIGHTLY = { nip: 'bite', claw: 'sweep', rake: 'sweep', thrust: 'sweep', stab: 'bite', back: 'sweep', shove: 'run', dash: 'run', pounce: 'slam', spit: 'shot', puff: 'bite', line: 'shot', thump: 'ring', lob: 'sky', ripple: 'ring' };
const HEAVY = { charge: 'run', dive: 'sky', meteor: 'sky', breath: 'bite', beam: 'shot', bolt: 'shot', tail: 'sweep', slam: 'slam', blast: 'ring', wave: 'ring', pool: 'ground' };
export const wayOf = q => q.light && LIGHTLY[q.id] || HEAVY[q.move] || 'shot';
// The long ones each kind really uses (counted in eight fights a kind, young and grown): only these are made at the start of a fight, any other at the
// moment it is first needed, one picture later. So a kind takes 100 to 180 kB.
const LONGS = { vonkel: 'run bite', theepo: 'ring shot', porsela: 'ring', zijdra: 'shot', bambas: 'sky slam', mosso: 'slam ring', vliero: 'run', tingel: 'shot sky', dakko: 'run slam', geodor: 'run ring slam', lumi: 'shot', inkra: 'sweep shot', kwaki: 'ground',
  zegella: 'ring shot', lotil: 'ring sweep', snippo: 'bite sky', trommo: 'ring', oeli: 'shot', lampio: 'sweep ring', sleet: 'run sky bite', mooguard: 'shot sweep run', brinehound: 'sky bite slam', wreckclaw: 'shot slam', reedwraith: 'shot sky', leafreaper: 'sweep sky run', thornboar: 'run slam ring', eavesfang: 'sky shot slam', shroudwing: 'sweep sky ring', weirfang: 'shot slam ring', shearlynx: 'sweep sky run', hollowmount: 'run slam shot', hornlance: 'shot run', ironyoke: 'slam sweep', horncaptain: 'sweep shot run' };
const grain = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((seed ^ seed >>> 13) >>> 0) / 2147483648 - 1; };
// The small grains of a body: [notes of one grain, how fast it dies, how many a second at first, at the end]
const GRAIN = { shell: [[1510, 2380], 70, 9, 34], stone: [[655, 1040], 60, 8, 24], plant: [[540, 890], 46, 7, 22], water: [[430, 640], 30, 7, 20] };
// voice: course of its note · air: [from, to] how open the breath is · swell: how it grows · body: how much of its material
const SHAPE = {
  bite: { voice: u => .95 + .45 * u, tone: .55, air: [.16, .62], breath: 1, swell: u => u ** .8, body: .5 },
  run: { voice: u => .62 + .16 * u, tone: .8, air: [.34, .2], breath: 1.1, swell: (u, n) => .25 + .75 * abs(sin(PI * n * u)) ** .7 * (.5 + .5 * u), body: .9 },
  shot: { voice: u => .9 + 1.1 * u * u, tone: 1, air: [.2, .5], breath: .35, swell: u => .25 + .75 * u, body: .45 },
  sweep: { voice: u => 1.05 - .3 * u, tone: .35, air: [.7, .16], breath: 1.3, swell: u => sin(PI * min(1, u * .86 + .06)), body: .55 },
  slam: { voice: u => .6 + .5 * u, tone: .8, air: [.12, .3], breath: .5, swell: u => .3 + .7 * u, body: 1 },
  sky: { voice: u => 2.7 - 1.3 * u, tone: 1, air: [.4, .24], breath: .5, swell: u => .35 + .65 * u, body: .15, pure: true },
  ground: { voice: u => .8 + .1 * sin(u * 9), tone: .3, air: [.42, .5], breath: 1.2, swell: u => .4 + .6 * u, body: .7 },
  ring: { voice: u => .62, tone: .55, air: [.2, .2], breath: .3, swell: (u, n) => { const q = u * n % 1; return exp(-q * 5) * (.6 + .4 * u); }, body: .8 },
};
export function prepare(species, way, long = false, stage = 0) {
  const v = VOICE[species] || VOICE.vonkel, m = MATTER[species]?.[0] || 'fur', S = SHAPE[way], D = long ? LONG : SHORT, N = Math.ceil(D * RATE), o = new Float32Array(N);
  const seed = [...species + way].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, long ? 5 : 3), r = grain(seed), g = GRAIN[m], n = long ? 3 : 2, f0 = min(620, max(210, v.f * .62)) * (stage ? .74 : 1);
  const [m1, m2] = v.mouth || [f0 * 2.2, f0 * 4.4], soft = S.pure || v.way === 'whistle' || v.way === 'click', H = soft ? [1, .24, .08] : Array.from({ length: 7 }, (_, i) => { const x = f0 * (i + 1); return (1 / (i + 1)) * (.4 + 1.3 * exp(-(((x - m1) / 420) ** 2)) + .6 * exp(-(((x - m2) / 600) ** 2))); });
  let ph = 0, a = 0, b = 0, next = 0; const bits = [];
  for (let i = 0; i < N; i++) {
    const t = i / RATE, u = i / N, f = f0 * S.voice(u) * (1 + .012 * sin(TAU * 17 * t)); ph += f / RATE;
    let tone = 0; for (let h = 0; h < H.length; h++) tone += H[h] * sin(TAU * ph * (h + 1));
    if (v.way === 'croak') tone *= .3 + exp(-(t * 42 % 1) * 5); else if (v.way === 'bubble') tone *= .6 + .4 * sin(TAU * 23 * t); else tone *= 1 - v.grit * (.5 + .5 * sin(TAU * 46 * t));
    const cut = S.air[0] + (S.air[1] - S.air[0]) * u; a += (r() - a) * cut; b += (a - b) * cut * .35; let breath = (a - b) * 1.7 * S.breath;
    if (m === 'feather') breath *= .55 + .75 * sin(TAU * 27 * t) ** 2; else if (g) breath *= .7;
    let grit = 0; if (g) { // it creaks, clicks or bubbles, faster and faster towards the moment itself
      next -= (g[2] + (g[3] - g[2]) * u * u) / RATE; if (next <= 0) { next += 1; bits.push([i, .7 + .3 * r(), 1 + .12 * r()]); if (bits.length > 4) bits.shift(); }
      for (const [at, vol, tune] of bits) { const q = (i - at) / RATE, up = m === 'water' ? 1 + q * 9 : 1; grit += vol * exp(-q * g[1]) * min(1, q / .0015) * (sin(TAU * g[0][0] * tune * up * q) + .5 * sin(TAU * g[0][1] * tune * up * q)); }
    }
    o[i] = (S.tone * tone * .55 + breath + S.body * grit * .5) * S.swell(u, n) * min(1, i / (RATE * .012), (N - i) / (RATE * .008));
  }
  // Equal on a small speaker: judged by what is above 300 Hz.
  let e = 0, p = 0, l = 0; const k = 1 - exp(-TAU * 300 / RATE); for (const x of o) { l += (x - l) * k; e += (x - l) ** 2; p = max(p, abs(x)); } const gain = min(.8 / (p || 1), .17 / (Math.sqrt(e / N) || 1)); for (let i = 0; i < N; i++) o[i] *= gain; return o;
}
// Now the line stands still. One short knock with a clear top, the same for every animal.
export function tick() { const o = new Float32Array(floor(RATE * .075)); for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = min(1, i / 14, (o.length - i) / 90) * (.62 * sin(TAU * 1180 * t) * exp(-t * 62) + .34 * sin(TAU * 1770 * t) * exp(-t * 80) + .5 * sin(TAU * 420 * t) * exp(-t * 55)); } return o; }

export const VOL = { light: .085, heavy: .11, tick: .15, tack: .07, back: 1.3 };
// where(animal) -> { x, back }
export function createReady(audio, where) {
  const store = new Map(), queue = [], live = new Map(); let home = null, fight = null;
  const open = () => { const t = audio?.tap; if (!t?.ctx || !t.loud || !t.ctx.createBuffer) return null; if (home !== t.ctx) { home = t.ctx; store.clear(); live.clear(); fight = null; } return t; };
  function hold(key, make) { let b = store.get(key); if (b !== undefined) return b; b = null; try { const d = make(); b = home.createBuffer(1, d.length, RATE); const to = b.getChannelData(0); if (to.length === d.length) to.set(d); else b = null; } catch { b = null; } store.set(key, b); return b; }
  const name = (E, way, long) => E.species + (E.stage ? 1 : 0) + way + (long ? 1 : 0);
  function begin(F) { // one a picture, the quick ones first
    fight = F; queue.length = 0; if (!F?.enemies) return; queue.push(['tick', tick]);
    const kinds = new Map(F.enemies.filter(e => e.species && !e.dummy).map(e => [e.species + (e.stage ? 1 : 0), e])), add = (e, way, long) => queue.push([name(e, way, long), () => prepare(e.species, way, long, e.stage)]);
    for (const e of kinds.values()) if (!e.boss) for (const way of new Set((KITS[e.species]?.strings || []).flatMap(s => s.steps).filter(q => !q.heavy).map(q => LIGHTLY[q.id]))) add(e, way, false);
    for (const e of kinds.values()) if (!e.boss) for (const way of LONGS[e.species]?.split(' ') || []) add(e, way, true);
  }
  function play(b, vol, rate, from, pan, len) {
    const t = open(), d = desk(t), c = t.ctx, s = c.createBufferSource(), g = c.createGain(), now = c.currentTime; s.buffer = b; if (s.playbackRate) s.playbackRate.value = rate; g.gain.value = vol; s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(d.warn); } else g.connect(d.warn);
    if (!d.claim('warn', vol * 3, s, g, now, now + len)) return null; s.start(now, from); return { s, g };
  }
  const side = E => { const at = where?.(E); return at ? [at.x * (at.back ? .9 : .6), at.back] : [0, false]; };
  function drop(E) { const h = live.get(E); if (!h) return; live.delete(E); if (h.now && !h.done) fade(home, h.now.s, h.now.g); }
  // true: this animal's coming blow is being heard here
  const speaks = E => { const n = live.get(E); return !!n && n.q === E?.cue && (!!n.now || !n.mute && !n.done); };
  function update(F, still) {
    if (!open()) return; if (F !== fight) { for (const E of [...live.keys()]) drop(E); begin(F); } if (!F?.enemies) return;
    if (still) { for (const E of [...live.keys()]) if (!live.get(E).done) drop(E); return; }
    if (queue.length) hold(...queue.shift());
    for (const E of F.enemies) {
      const q = E.hp > 0 && !E.cue?.plain /* sound_strike.js */ && E.cue || null, h = live.get(E); if (h && h.q !== q) drop(E); if (!q) continue;
      const lock = q.duration * (q.lock ?? .4);
      if (!live.has(E)) {
        live.set(E, { q, done: q.t >= lock, now: null, mute: !!E.boss || !(lock > .03) }); // a giant has its own voice (sound_giant.js); only the tick is the same
      }
      const n = live.get(E);
      if (!n.now && !n.done && !n.mute && lock - q.t > .06) {
        const long = lock > .3, way = wayOf(q), key = name(E, way, long), b = store.get(key);
        if (b === null) { n.mute = true; continue; } if (!b) { if (queue[0]?.[0] !== key) queue.unshift([key, () => prepare(E.species, way, long, E.stage)]); continue; } // made now, heard one picture later
        const L = long ? LONG : SHORT, left = lock - q.t, rate = min(1.3, max(.72, L / left)), [pan, back] = side(E); // it ends when the line stands still
        n.now = play(b, (q.light ? VOL.light : VOL.heavy) * (back ? VOL.back : 1) * (.94 + random() * .12), rate, max(0, L - left * rate), pan, left);
      } else if (!n.done && q.t >= lock) { n.done = true; const b = hold('tick', tick), [pan, back] = side(E); if (b) play(b, (q.light ? VOL.tack : VOL.tick) * (back ? VOL.back : 1), q.light ? 1.12 : 1, 0, pan, .08); }
    }
    for (const E of live.keys()) if (!F.enemies.includes(E)) live.delete(E);
  }
  return { update, speaks, get waiting() { return queue.length; }, get made() { return store.size; } };
}
// What it does between two blows (event habit, rt_habits.js): short notes, played by view_sound.js.
const w = 'wind', t = 'triangle', s = 'sine', dash = [[420, 1500, .2, .13, w]], knock = f => [[f, f * .55, .09, .12, t], [1700, 600, .05, .08, w]];
const PART = {
  dip: () => [[700, 380, .12, .1, w]], run: () => dash, rush: () => dash, off: () => dash, over: () => dash, shift: () => dash, dash: () => dash, wheel: () => [[600, 1300, .34, .11, w]], rise: () => [[380, 900, .18, .1, w]],
  plant: () => knock(300), stop: () => knock(280), block: () => knock(300), brace: () => knock(240), hop: e => knock(300 + 50 * (e.n || 1)), tap: e => knock([392, 392, 523][(e.n || 1) - 1] || 392), scrape: () => [[900, 380, .16, .2, w], [240, 180, .12, .08, t]], back: () => [[500, 300, .2, .1, w]],
  whistle: () => [[880, 1660, .5, .055, s], [1500, 2300, .5, .07, w]], click: () => knock(980), shut: () => [[980, 620, .08, .13, t], [2300, 900, .05, .1, w]], curl: () => knock(620), ball: () => [[420, 210, .12, .13, t], [900, 320, .12, .12, w]],
  yawn: () => [[330, 520, .22, .08, t], [520, 230, .34, .08, t, .2]], sleep: () => [[260, 210, .4, .06, t]], wake: () => [[260, 560, .14, .13, t]], ring: e => [[[784, 988, 1175][(e.n || 1) - 1] || 784, 780, .3, .1, s]],
  dark: () => [[880, 440, .16, .07, s]], light: () => [[440, 880, .16, .07, s]], sham: () => [[1500, 500, .22, .12, w]], sip: () => [[420, 700, .1, .09, s], [420, 760, .1, .09, s, .22]], leaf: () => [[620, 930, .12, .09, t]], fan: () => [[500, 1500, .22, .12, w]], lift: () => [[1568, 1976, .2, .05, s], [700, 1100, .16, .08, w]],
  bristle: () => [[92, 128, .3, .1, 'sawtooth'], [420, 900, .26, .08, w]], stalk: () => [[300, 420, .3, .07, w]], wreck: () => [[190, 130, .26, .09, t], [700, 300, .12, .1, w]], peer: () => [[440, 880, .2, .06, s]], wade: () => [[700, 300, .14, .09, w], [700, 320, .14, .08, w, .3]], reed: () => [[760, 560, .035, .1, t], [890, 600, .035, .1, t, .06], [760, 560, .035, .1, t, .12]], paw: e => [[620 + (e.n || 1) * 60, 240, .18, .12, w]], hoofset: () => [[100, 70, .2, .1, 'sawtooth']], gargoyle: () => [[150, 90, .3, .1, 'sawtooth']], oneeye: () => [[520, 880, .16, .05, s]], flit: () => [[500, 1300, .24, .08, w]], hang: () => [[1400, 700, .2, .07, w]], encircle: () => [[420, 180, .3, .08, w]], rear: () => [[300, 760, .2, .1, w]], slink: () => [[900, 500, .22, .05, w]], snip: () => [[4200, 2400, .05, .1, w]], bob: () => [[784, 772, .18, .06, 'triangle'], [988, 972, .18, .05, 'triangle', .12]], rock: e => [[900 + (e.n || 1) * 160, 1500, .18, .08, w]], // ONLY TO FIGHT
  toll: e => [[540 - (e.n || 1) % 2 * 35, 530, .2, .12, t], [800, 790, .13, .07, t], [2300, 900, .03, .06, w]],
  rap: e => [[1240 - (e.n || 1) % 2 * 120, 1180, .09, .1, t], [420, 300, .07, .12, t], [3100, 1400, .03, .06, w]], pound: () => [[120, 62, .2, .2, s], [700, 260, .07, .12, w]], hoist: e => [[196 + (e.n || 1) % 2 * 49, 204, .34, .1, s], [392, 400, .3, .05, s]],
  broken: () => [[392, 784, .12, .12, t], [784, 1175, .22, .09, s, .08]], // you broke it: a rising pair, now it stands open
};
export const habit = e => PART[e.k]?.(e) || [];

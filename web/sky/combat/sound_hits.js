// What you hear when a blow lands. Everything is worked out by the formulas below, no recordings: the body by what it is made
// of, the ring of the blade, a low knock for a heavy one, a little of the element, and the small cry of that one kind.
// The samples are made while the two of you stand ready, one a picture, so nothing has to be worked out during a blow.
//   cue(event, fight) -> true when it took care of the sound   ready(fight)   update(fight, still) every picture   stop()
import { fullOf } from './rt_chain.js'; // CHAIN
import { great, OWN } from './sound_above.js';
import { KINDS, KIND_OF } from './view_strike.js'; // STRIKES
import { MATTER, kindOf } from './view_impact.js';
import { DEEP, TOGETHER, greatOf } from './view_force.js';
import { styleOf } from './view_death.js';
import { EVEN } from './sound_strike.js'; // STRIKES
import { FALLS } from './sound_death.js'; // DEATHS
import { ELEMENTS, RATE, SAMPLES, VOICE } from './sound_hit_made.js';
import { away } from './sound_away.js';
import { kindOf as moveOf } from './view_moves.js';
import { desk, fade } from './sound_level.js';

export * from './sound_hit_made.js'; // the formulas themselves
export const CALLS = { hit: 4, hurt: 3, wow: 1, dizzy: 1, bye: 1 }; // how many of each; never the same one twice in a row
export const AT_ONCE = 12;
const { min, max, floor, random } = Math;

// ---- how loud every layer is in the whole. Measured together: see tests/sky/realtime-hit-sound.test.mjs.
export const MIX = {
  tick: { cry: 0, body: .16 }, braced: { tock: .95, body: .3 }, light: { body: .6, ring: .27, cry: .3 }, spell: { body: .54, element: .5, cry: .5 },
  third: { body: .64, ring: .34, low: .42, cry: .4 }, heavy: { body: .74, ring: .38, low: .72, cry: .5 }, interrupt: { body: .5, low: .6, snap: .6, cry: .66 },
  answer: { body: .76, ring: .3, low: .8, reply: .95, cry: .6 },
};
// Which calls belong to a blow: a small one, or the longer one when it really hurts.
export const callOf = (e, kind) => kind === 'interrupt' ? 'wow' : kind === 'heavy' || kind === 'answer' || e.crit || e.to && e.to.hp < e.to.max * .25 ? 'hurt' : 'hit';

export function hits(audio) {
  const store = new Map(), queue = [], live = [], said = new Map(), last = new Map();
  let bus = null, home0 = null, fight = null, board = null, deep = -9;
  const open = () => { const tap = audio?.tap; return tap?.ctx && tap.loud ? tap : null; };
  function buffer(key, make) { // the samples go into the sound card once
    let b = store.get(key); if (b) return b;
    const c = home0; if (!c) return null; const data = make(); let buf = null;
    try { buf = c.createBuffer(1, data.length, RATE); const to = buf.getChannelData(0); if (to.length !== data.length) return null; to.set(data); } catch { return null; }
    store.set(key, buf); return buf;
  }
  function line(tap) {
    if (bus && home0 === tap.ctx) return bus;
    home0 = tap.ctx; store.clear(); live.length = 0; board = desk(tap); return bus = board.hit; // the limiter is behind the desk (sound_level.js)
  }
  const recipes = Object.fromEntries(Object.entries(SAMPLES).map(([k, f]) => [k, (...a) => [...f(...a), [k, ...a]]])), out = new Set(); // out: on their way from the other thread
  // Everything this fight can need, before it begins: the simplest first.
  function ready(F) {
    if (F?.enemies.every(e => e.dummy)) { fight = F; return; } // OPEN: a swing in the air needs nothing new
    const air = fight?.enemies.every(e => e.dummy); fight = F; if (!F) { if (!air) stop(); return; } if (!F.near) queue.length = 0;
    const list = []; for (let i = 1; i < 4; i++) list.push(recipes.ring(i)); list.push(recipes.low(), recipes.tock());
    const kinds = new Map(F.enemies.map(e => [e.species + (e.stage ? 1 : 0), e]));
    for (const e of kinds.values()) { const m = (MATTER[e.species] || ['fur'])[0]; for (let n = 0; n < 4; n++) { list.push(recipes.body(m, false, n)); if (n < 2) list.push(recipes.body(m, true, n)); } }
    for (const k of new Set(F.enemies.flatMap(e => KIND_OF[e.species] === 'shot' ? ['shot', 'fly'] : [KIND_OF[e.species] || 'bite']))) for (let n = 0; n < 2; n++) list.push(recipes.strike(k, n)); // STRIKES
    list.push(recipes.reply(), recipes.boom());
    for (const e of kinds.values()) for (const call in CALLS) for (let n = 0; n < CALLS[call]; n++) list.push(recipes.cry(e.species, e.stage ? 1 : 0, call, n));
    for (const e of kinds.values()) list.push(recipes.close(e.species));
    list.push(recipes.ping(), recipes.snap(), recipes.stars(), recipes.home()); for (const k in ELEMENTS) list.push(recipes.element(k)); for (const k in FALLS) list.push(recipes.falls(k)); list.push(recipes.triumph());
    queue.push(...list);
  }
  const warm = species => { const was = fight; ready({ near: true, enemies: [{ species, stage: 0 }] }); fight = was; }; // OPEN: an animal is near, so its sounds are made now
  let whole = false; // CHAIN: what you gather is full: one small clear tick
  function update(F, still) {
    const full = !!F?.hero?.gather && F.hero.gather >= fullOf(F); if (full && !whole && open()) sound(recipes.ping(), .2); whole = full;
    if (!queue.length) return; const tap = open(); if (!tap) return; line(tap);
    if (away.feed('hit', queue, out, { key: q => q[0], how: q => q[2], has: k => store.has(k), put: (q, d) => home0 && buffer(q[0], () => d) })) return;
    const t = performance.now(); do { const [k, f] = queue.shift(); buffer(k, f); } while (queue.length && performance.now() - t < 3); // never more than one over three thousandths of a second
  }
  let part = 1, struck = -9; // ABOVE: the blows of your own great spell fall softer, or they would lie over its sound (sound_above.js)
  function sound([key, make], vol, lag = 0, rate = 1) {
    vol *= part;
    if (key[0] === 'v' && !store.has(key) && (out.has(key) || away.on && queue.some(q => q[0] === key))) return false; // its cry is still being made: one silent blow, no hiccup
    const buf = buffer(key, make); if (!buf || !(vol > 0)) return false;
    const c = home0, now = c.currentTime; for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1);
    if (live.length >= AT_ONCE) { // the softest gives way
      let k = 0; for (let i = 1; i < live.length; i++) if (live[i].vol < live[k].vol) k = i; if (live[k].vol >= vol) return true;
      fade(c, live[k].s, live[k].g); board.drop(live[k].s); live.splice(k, 1);
    }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; if (s.playbackRate) s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(bus); if (!board.claim('hit', vol, s, g, now + lag, now + lag + buf.duration / rate)) return true; s.start(now + lag);
    live.push({ s, g, vol, end: now + lag + buf.duration / rate }); return true;
  }
  const pick = (key, n) => { let k = floor(random() * n); if (n > 1 && k === last.get(key)) k = (k + 1 + floor(random() * (n - 1))) % n; last.set(key, k); return k; };
  function speak(e, call, vol, lag, wait, tune = 1) {
    const E = e.to, now = home0.currentTime; if (!E?.species || !VOICE[E.species] || !(vol > 0) || (said.get(E.id) || 0) > now) return;
    said.set(E.id, now + wait); const n = pick(E.id + call, CALLS[call]); sound(recipes.cry(E.species, E.stage ? 1 : 0, call, n), vol, lag, tune * (.97 + random() * .06));
  }
  // Half way (rt_beat.js MOOD): one call, once. wild: up and loud · tired: it sinks away · sly: short, high and soft.
  const TURN = { wild: ['wow', .95, 1.06], tired: ['dizzy', .8, .9], sly: ['wow', .6, 1.3] };
  // STRIKES: a plain blow on you, or a shot that leaves: short, dull, softer than any ability
  function plain(e) {
    const tap = open(); if (!tap) return; line(tap); const kind = e.type === 'shot' ? 'fly' : KINDS.includes(e.kind) ? e.kind : KIND_OF[e.from?.species] || 'bite';
    sound(recipes.strike(kind, pick('k' + kind, 2)), (kind === 'fly' ? .3 : .55) * EVEN[kind] * (e.far || 1), 0, .95 + random() * .1);
  }
  function cue(e, F) { const now = home0?.currentTime ?? 0, own = e.type === 'hit' && e.skill && great(e.skill); if (own) struck = now; part = own || (e.type === 'stagger' || e.type === 'interrupt') && now - struck < .1 ? OWN : 1; /* he goes down by it */ const done = tell(e, F); part = 1; return done; }
  function tell(e, F) {
    if (e.type === 'struck' || e.type === 'shot' && e.fly > 0) { plain(e); return true; } if (e.type === 'strike' || e.type === 'hurt' && e.normal) return true; // STRIKES
    if (!['hit', 'hurt', 'interrupt', 'stagger', 'death', 'mood'].includes(e.type)) return false;
    const tap = open(); if (!tap) return false; line(tap); if (!store.has('low')) return false;
    const wild = e.to && e.to !== (F || fight)?.player;
    if (e.type === 'hurt') { if (e.amount > 0) { sound(recipes.body('fur', true, 0), .85); sound(recipes.low(), .5); sound(recipes.tock(), .4); } return false; }
    if (!wild) return false;
    if (e.type === 'mood') { const c = TURN[e.mood]; if (c) { said.delete(e.to.id); speak(e, c[0], c[1], .04, .5, c[2]); } return true; }
    const m = (MATTER[e.to.species] || ['fur'])[0];
    if (e.type === 'interrupt') { sound(recipes.snap(), .62); said.delete(e.to.id); speak(e, 'wow', .7, .05, .4); return true; }
    if (e.type === 'stagger') { sound(recipes.snap(), .4); sound(recipes.low(), .75); sound(recipes.stars(), .42); said.delete(e.to.id); speak(e, 'dizzy', .72, .09, .8); return true; }
    if (e.type === 'death') { // DEATHS: the blow, then what this element does to it, its sigh, and the small thing its kind leaves. The last of all gets the warm chord.
      const how = styleOf(e), blade = how === 'blade', land = { blade: .42, lightning: .5, wind: .62, water: .72 }[how] * (e.leads ? 1.4 : 1);
      sound(recipes.body(m, true, 0), blade ? .62 : .45); sound(recipes.low(), e.last ? .7 : .6); if (e.last) sound(recipes.boom(), 1.5); if (e.combo) sound(recipes.ring(3), .4);
      sound(recipes.falls(how), blade ? .5 : .8, .03, e.leads ? .84 : 1); said.delete(e.to.id); speak(e, 'bye', .55, .1, 2);
      if (land) { sound(recipes.body(m, true, 0), .42, land); sound(recipes.low(), .32, land); } sound(recipes.close(e.to.species), .7, .75);
      if (e.last) { sound(recipes.triumph(), .5, .16); sound(recipes.home(), .3, .62); } return true;
    }
    const kind = kindOf(e), w = MIX[kind], arc = e.element === 'lightning' && e.skill === 1;
    // The held lightning has the owner's own four sounds: here only the animal answers.
    if (arc) return false;
    if (e.to.hp <= 0) return true; // the last blow has its own sound, right behind this
    const hard = kind !== 'light' && kind !== 'braced' && kind !== 'tick' && kind !== 'spell';
    sound(recipes.body(m, hard, pick(m + hard, hard ? 2 : 4)), w.body, 0, (.92 + random() * .16) * (moveOf({ id: e.to.species }).w >= .8 || e.to.boss ? .88 : 1)); // heavy ones sound lower
    if (w.reply) sound(recipes.reply(), w.reply);
    if (e.combo && w.ring) sound(recipes.ring(e.combo), w.ring, 0, .97 + random() * .06);
    if (w.low) sound(recipes.low(), w.low); if (w.tock) sound(recipes.tock(), w.tock); if (w.snap && kind !== 'interrupt') sound(recipes.snap(), w.snap);
    if (ELEMENTS[e.element] && kind !== 'tick') sound(recipes.element(e.element), w.element || .36, .008);
    const deeps = DEEP[greatOf(e)]; if (deeps && !(home0.currentTime - deep < TOGETHER)) { deep = home0.currentTime; sound(recipes.low(), deeps[0][0], 0, deeps[0][1]); if (deeps[1]) sound(recipes.boom(), deeps[1][0], .01, deeps[1][1]); }
    if (e.crit) sound(recipes.ping(), .4, .012);
    // An animal no longer cries out with every blow (it hurt the ears): only when you break its move, when it falls down, and at its end.
    return true;
  }
  function stop() { queue.length = 0; out.clear(); said.clear(); }
  return { cue, ready, warm, update, stop, get waiting() { return queue.length + out.size; }, get voices() { return live.length; }, get made() { return store.size; } };
}

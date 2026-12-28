// WOLKENTUIN, The Hundred-Year Night, steps 3 and 6: the birthday table that waited a hundred years, and the chair that was one too many.
// It borrows the haunted house and its ghosts (L.host in ../haunt.js), so nothing is there twice. It only shows: what is done is told through `done`.
//   const S = createRoseHouse(X, { step: () => 3 | 6 | 'day' | 0, lit: () => bits, light: async i => {}, done: async step => {}, her })
//     X: what the land gets (w, C, me, p, ui, t, parts, X, audio)   lit / light: the five candles, kept by whoever leads the story; without them they are kept here until you leave
//     her: the Uninvited after her fight, { x, y, z, yaw, at(n), sit(q), calm() }; without her a small old lady of our own
//   S.update(dt) once a picture: it comes in and goes out by itself.   S.dispose()
import { bench } from '../habitat/shapes_a.js';
import { createVoice } from './voice.js';
import { SEATS } from '../../places/haunt.js';
import { floorAt } from '../../sim.js';
import { createChair, cake } from './chair.js';
import { createThread } from './thread.js';
import { createHats } from './hats.js';
import { MOVES, G } from '../folk_moves.js';
import { maker as paper, box, O } from '../tales/shapes.js';
import { ALL, BUTLER, CAKE, CANDLES, CHAIR, GIVE, HER, NO, NOT, REACH, THIRTEEN, WORDS, burns, count, thin } from './house_plan.js';
const { sin, cos, min, max, hypot, atan2, PI, exp } = Math, ease = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); }, nap = s => new Promise(r => setTimeout(r, s * 1000)), wrap = a => a - PI * 2 * Math.round(a / (PI * 2));

MOVES.any.rose_no = (P, g, t) => { g[G.sit] = 1; const k = t < 1 ? min(1, t * 5) : 0; g[G.hy] = .42 * sin(t * 10) * k; g[G.hp] = t < 1 ? .05 : -.42 * max(0, 1 - (t - 1) / 1.1); g[G.up] = t < 1 ? 0 : .02 * max(0, 1 - (t - 1) / 1.1); P.quick = 2.4; P.face = 'happy'; }; // no, no; and then something pulls her head up again
const mute = a => ({ get on() { return a.on; }, at: n => a.at(n) }); // the words come, the smile does not move
export function thirteen(m) { const red = '#c4162c', bar = (z, tilt) => box(m, O, red, [0, 0, z], [.012, .13, .016], { rx: tilt }); bar(.105, .62); bar(.105, -.62); for (const z of [.015, -.04, -.095]) bar(z, 0); return m; } // it looks to +x; its first letter is on the left

export function createRoseHouse(X, { step = () => 0, lit = null, light = null, done = async () => {}, her = null } = {}) {
  const { w, C, me, p, ui, t, parts = {} } = X, talk = createVoice({ ui, t, w, me }), word = k => t.of(WORDS[k]); let H = null, B = null, old = null /* she is made once */, now = 0, own = 0, T = 0, gone = false, near = null, doing = false, shown = -1, last = 0;
  const bits = () => (lit ? lit() : own), house = () => parts.resto, fig = X.X ?? X.figure, play = (n, o) => H?.play(n, o), dist = q => hypot(me.x - q.x, me.z - q.z), level = q => Math.abs(me.y - q.y) < 1.7;
  const note = (k, ms = 4600) => ui.say(word(k), { icon: 'lantern', ms });
  // ------------------------------------------------------------ the ghosts: from where they woke, straight through the walls, to their own chair
  const walks = []; function seat(i, a) { const s = SEATS[i + 1]; a.set(s.x, s.y + (a.kind === 'lady' ? 0 : .42), s.z, s.yaw); a.play('sit'); a.mood('happy'); a.look(null); a.fade(1); a.show(true); }
  function wake(i) { const c = CANDLES[i]; c.who.forEach((g, n) => { const a = H.guests[g], d = atan2(me.x - c.x, me.z - c.z) + (n ? -.8 : .8), x = c.x + sin(d) * 1.25, z = c.z + cos(d) * 1.25; /* on your side of the candle, one at each hand: never in the wall behind it */ a.born = true; a.set(x, c.y - .4, z, 0); a.fade(0); a.show(true); a.mood('happy'); a.play('float'); walks.push({ g, a, c, t: -n * .5, said: n > 0, x, z }); }); }
  function travel(dt) {
    for (let i = walks.length - 1; i >= 0; i--) { const q = walks[i], a = q.a, s = SEATS[q.g + 1]; q.t += dt; if (q.t < 0) continue; const UP = 1.1, STAY = q.c ? 4.2 : 0, k = ease(q.t / UP);
      if (q.t < UP + STAY) { a.fade(k); a.set(q.x, q.c.y + .5 * (k - 1) + .14 + .05 * sin(T * 2), q.z, atan2(me.x - q.x, me.z - q.z)); a.look(me.x, me.y + 1.4, me.z); if (!q.said && q.t > .7) { q.said = true; a.play('wave', { once: true }); talk.say(mute(a), WORDS[q.c.say]); } continue; }
      const d = hypot(s.x - q.x, s.z - q.z), u = (q.t - UP - STAY) / max(1.6, d / 4.6); a.look(null); if (u >= 1) { seat(q.g, a); H.house.puff(s.x, s.y + 1, s.z, 2); play('chair', { at: [s.x, s.y + .5, s.z], vol: .3 }); walks.splice(i, 1); continue; } const e = ease(u), yaw = u > .85 ? s.yaw : atan2(s.x - q.x, s.z - q.z); a.set(q.x + (s.x - q.x) * e, s.y + .14 + .5 * sin(PI * e), q.z + (s.z - q.z) * e, a.yaw + wrap(yaw - a.yaw) * (1 - exp(-7 * dt))); a.fade(1 - .35 * sin(PI * e));
    }
  }
  // ------------------------------------------------------------ in and out
  function enter(n) {
    const L = house(); if (!L?.host || !L.house || !L.folk || L.busy || parts.combat?.on) return; const h = L.host(Q); if (!h) return; H = h; now = n; shown = -1;
    B = { chair: createChair({ w, play }), K: bench({ row: { id: 'rose table' }, look: w.look, ground: () => 0 }), flames: [], thread: null, she: null, end: 0, came: false }; B.chair.stand(CHAIR); w.scene.add(B.K.G); B.cake = B.K.mesh(cake(paper()), { name: 'the birthday cake', shadow: false }); B.cake.position.set(CAKE.x, CAKE.y, CAKE.z);
    B.hats = createHats({ w }); B.pull = 0; B.xiii = B.K.mesh(thirteen(paper()), { name: 'thirteen', shadow: false }); B.xiii.position.set(THIRTEEN.x, THIRTEEN.y, THIRTEEN.z);
    B.tall = CANDLES.map(c => { const o = H.house.put('candle', c.id, { fixed: .1 }), f = H.house.put('flame', c.id, { fixed: 1 }); o.position.set(c.x, c.y, c.z); f.position.set(c.x, c.y + .35, c.z); o.userData.on = true; f.userData.on = false; return { o, f }; });
    CANDLES.forEach((c, i) => { if (n === 6 || burns(bits(), i)) c.who.forEach(g => seat(g, H.guests[g])); }); if (n === 6 || bits() === ALL) butler(); if (n === 6) she();
  }
  function hats(dt, S) { const u = T - (B.no ?? -9), pull = u < .9 ? 0 : max(0, 1 - max(0, u - 1.6) / 1.2), all = [...H.guests, H.butler]; all.forEach((a, i) => B.hats.wear(i, a, { pull: i === NO ? pull : 0 })); B.hats.update(dt, w.camera.position); B.xiii.visible = S.has('hall'); }
  function butler() { const b = H.butler; b.set(BUTLER.x, BUTLER.y, BUTLER.z, BUTLER.yaw); b.fade(1); b.show(true); b.mood('happy'); b.play('idle'); }
  function leave() { if (!H) return; talk.stop(); if (B.chair.on) B.chair.put(CHAIR); B.chair.dispose(); B.thread?.dispose(); B.hats.dispose(); if (B.she?.own) B.she.own.show(false); for (const q of B.tall) for (const o of [q.o, q.f]) o.userData.on = o.visible = false; w.scene.remove(B.K.G); B.K.dispose(); walks.length = 0; near = null; const L = house(); if (L?.hosted === Q) L.host(null); H = B = null; now = 0; }
  // ------------------------------------------------------------ step 3
  async function lit_(i) { if (burns(bits(), i)) return; try { await light?.(i); } catch { return ui.say(t('say.later'), { icon: 'offline' }); } if (gone || !H) return; if (!lit) own |= 1 << i; const c = CANDLES[i]; play('light', { at: [c.x, c.y, c.z] }); H.house.puff(c.x, c.y + .6, c.z, 4, [1, .86, .6], .25, .5); X.input?.tick?.(12); wake(i); }
  async function chair3() { const b = H.butler; b.look(me.x, me.y + 1.4, me.z); b.play('bow', { once: true }); await talk.say(null_(), WORDS.c_1); if (!H) return; await talk.say(mute(b), WORDS.c_2); if (!H) return;
    const a = H.guests[NO]; a.look(me.x, me.y + 1.5, me.z); await nap(.7); if (!H) return; a.look(null); B.no = T; a.play('rose_no', { once: true }); play('creak', { at: [a.x, a.y + 1.4, a.z], vol: .22 }); await nap(NOT); if (!H) return; // she wants to say no
    await talk.say(mute(b), WORDS.c_3); if (!H) return; B.told = true; await done(3); }
  const null_ = () => ({ on: false, x: B.chair.x, y: B.chair.y + 1.2, z: B.chair.z });
  // ------------------------------------------------------------ step 6
  function she() {
    if (her) { B.she = her; return threads(her); } const y = floorAt(C, HER.x, HER.z, 2), a = (old ||= H.folk.make('lady', { variant: 1, size: .72 })); a.set(HER.x, y, HER.z, HER.yaw); a.mood('shy'); a.fade(1); a.show(true); a.play('weep');
    B.she = { own: a, x: HER.x, y, z: HER.z, yaw: HER.yaw, at: n => a.at(n), look: () => a.look(me.x, me.y + 1.3, me.z), up(yaw) { a.play('float'); a.set(this.x + sin(yaw + .9) * .75, y, this.z + cos(yaw + .9) * .75, yaw); }, sit(q) { a.play('sit'); a.set(q.x, q.y + .02, q.z, q.yaw); a.mood('happy'); }, calm() { a.play('laugh', { once: true }); } }; threads(B.she);
  }
  function threads(q) { let n = 0; B.thread = createThread({ w, from: { x: q.x, y: q.y, z: q.z }, n: w.look.tier === 'low' ? 14 : 20, ground: (x, z) => floorAt(C, x, z, q.y + 2), onSnap: s => play('note', { at: [s.x, s.y, s.z], pitch: 2 ** ([0, 3, 7, 10, 12, 15, 19][n++ % 7] / 12), vol: .4 }) }); }
  const floor = (x, z) => { const y = floorAt(C, x, z, me.y + .6); return Number.isFinite(y) && Math.abs(y - me.y) < .9 ? y : me.y; };
  function down() { const r = .62, x = me.x + sin(me.yaw) * r, z = me.z + cos(me.yaw) * r; B.chair.put({ x, y: floor(x, z), z, yaw: me.yaw }); }
  async function give() {
    const s = B.she, a = atan2(me.x - s.x, me.z - s.z), q = { x: s.x, y: floorAt(C, s.x, s.z, s.y + 1), z: s.z, yaw: a }; if (!Number.isFinite(q.y)) q.y = s.y; /* the chair comes to her, in the middle of the thread; she steps aside for it, so you never stand before her */ s.look?.(); s.up?.(a); B.end = 1; B.chair.put(q);
    await talk.say(s, WORDS.u_1); if (!H) return; await talk.say(s, WORDS.u_2); if (!H) return; s.sit(q); s.look?.(); play('fold'); await nap(1.4); if (!H) return; await talk.say(s, WORDS.u_3); if (!H) return; await talk.say(s, WORDS.u_4); if (!H) return; await done(6); if (B) B.end = 2; // no thread lets go here, and nothing is good yet: the film begins
  }
  // ------------------------------------------------------------ the one quiet button
  const first = () => { if (near && near.d > -1) near.d -= 1.5; }; // before your own animal, which always stands close by: else its button hides ours
  const N = {}, put = (id, q, r, icon, label, name, use) => { const d = dist(q); if (d < r && level(q) && (!near || d < near.d)) near = Object.assign(N, { id, d, x: q.x, y: q.y, z: q.z, icon, label: word(label), name: word(name), use: () => { if (doing) return; doing = true; Promise.resolve(use()).catch(e => console.warn('sky: rose', e?.message)).finally(() => { doing = false; }); } }); };
  function offers() {
    near = null; if (!H || doing) return; if (now === 3) { const l = bits(); CANDLES.forEach((c, i) => { if (!burns(l, i) && H.house.zone !== 'out' /* not through the wall */) put('rose.' + c.id, c, REACH, 'lantern', 'light', 'candle', () => lit_(i)); }); if (l === ALL && !walks.length && !H.butler.on) { butler(); note('n'); } /* all guests sit: he brings the word about the chair, also when you were away just then */ if (l === ALL && !walks.length && !B.told) put('rose.chair', B.chair, REACH, 'person', 'look', 'chair', chair3); }
    else if (now === 6 && !B.end) { if (B.chair.on) { near = Object.assign(N, { id: 'rose.down', d: -5, x: me.x, y: me.y, z: me.z, icon: 'hand', label: word('down'), name: '', use: down }); if (hypot(B.she.x - me.x, B.she.z - me.z) < GIVE && Math.abs(me.y - B.she.y) < 1.5) { near = null; put('rose.give', B.she, GIVE, 'heart', 'give', 'her', give); if (near) near.d = -5; } } else put('rose.take', B.chair, REACH, 'hand', 'take', 'chair', () => { if (p.ground && fig) B.chair.lift(fig); }); }
    first(); }
  const Q = {
    get near() { return near; }, get busy() { return false; }, get holds() { return !!B?.chair.on; }, get state() { return { step: now, lit: bits(), n: count(bits()), end: B?.end, walks: walks.length, chair: B && { x: B.chair.x, y: B.chair.y, z: B.chair.z, on: B.chair.on }, left: B?.thread?.left }; },
    get wish() { return null; }, // whoever leads the story says what comes next
    warm(z) { return now === 3 ? (z === 'out' ? null : z === 'dining' ? .35 + .65 * count(bits()) / CANDLES.length : CANDLES.some((c, i) => c.id === z && burns(bits(), i)) ? 1 : null) : now === 6 && z !== 'out' ? 1 : null; },
    glow(h, wc) { if (!B) return; const l = now === 6 ? ALL : bits(), S = H.house.sees; CANDLES.forEach((c, i) => { const q = B.tall[i], on = burns(l, i); q.f.userData.on = on; if (!S.has(c.id)) return; if (on) { q.f.scale.setScalar(q.f.userData.k); q.f.scale.y *= 1 + .12 * sin(T * 6 + c.x); h.add(c.x, c.y + .42, c.z, .95, wc, .6 + .05 * sin(T * 3)); } else h.add(c.x, c.y + .4, c.z, .7, [.45, .62, 1], .26 + .1 * sin(T * 2)); }); if (S.has('dining')) { if (l === ALL && now === 3 && !doing) h.add(CHAIR.x, CHAIR.y + .8, CHAIR.z, 1.1, wc, .22 + .1 * sin(T * 2)); if (count(l)) for (let i = 0; i < 5; i++) if (burns(l, i)) h.add(CAKE.x + sin(i * 1.257) * .07, CAKE.y + .28, CAKE.z + cos(i * 1.257) * .07, .12, wc, .8); } },
    pose(at, x) { if (B?.chair.on) B.chair.pose(at, x, last); return false; }, stop() { if (B?.chair.on) down(); }, dispose() { leave(); },
    update(dt) { last = dt; if (!H) return; T += dt; H.guests.forEach((a, g) => { if (a.on && !walks.some(q => q.g === g)) a.fade(thin(a, w.camera.position)); }); travel(dt); const S = H.house.sees; B.cake.visible = S.has('dining'); if (!B.chair.on) B.chair.show(S.has('dining') || S.has('out')); B.thread?.update(dt, w.camera.position); hats(dt, S); if (now === 6 && !B.end && !B.asked && !talk.on && dist(B.she) < 9 && Math.abs(me.y - B.she.y) < 2) { B.asked = true; talk.say(B.she, WORDS.u_0); } if (B.chair.on && (parts.combat?.on || p.sinking || p.glide || p.dead > 0 || parts.ride?.on)) down(); if (now === 3 && shown !== 1) { shown = 1; if (bits() !== ALL) note('goal', 5200); } if (now === 6 && shown !== 2) { shown = 2; note('bring', 5200); } offers(); },
  };
  return Object.assign({ host: Q, get on() { return !!H; }, get state() { return Q.state; }, get holds() { return Q.holds; }, get talk() { return talk; }, update(dt) { if (gone) return; const s = step(); if (H && s !== now && !doing && !(B.end === 2 && s !== 'day' && s !== 3 && dist(B.she) < 45)) leave(); /* she stays in her chair until you walk away */ if (!H && (s === 3 || s === 6)) enter(s); talk.update(dt); }, dispose() { gone = true; leave(); talk.dispose(); } });
}

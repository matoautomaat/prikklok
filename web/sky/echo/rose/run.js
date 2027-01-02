// WOLKENTUIN, the Hundred-Year Night: the conductor. The picture always follows the state that the service keeps (rules/rose.js); nothing here decides a reward.
// It fetches the parts when they are needed, gives them their tools (K), and says what comes next. Fetched by ../rose.js.
//   createRun(X, { busy, state }) -> { near, view, run, asks, scene, show('film1' | 'film2' | 'both'), K, parts, stop(), update(dt), late(dt), dispose() }
// One part = one file with create(K); what it has to give back stands at the top of that file. A part that does not come is left out, and the story goes on.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { DAY, STEP, awakeAt, isAwake } from '../rules/rose.js';
import { isDone, stepOf as taleAt } from '../rules/tales.js';
import { createTalk } from '../tales/talk.js';
import { createNight } from './night.js';
import { CHAIR } from './house_plan.js';
import { PLACES } from './places.js';
import { createTips, nextOf } from './tips.js';
import { WORDS } from './texts.js';
const { hypot, abs, min, max } = Math, nap = s => new Promise(r => setTimeout(r, s * 1000)), ANSWER = 6, READY = 12, LONG = 320, WITH = 90_000;
// One switch for each film, in the order they come: false leaves it out, and the others follow each other as before. Film 3, The Last Guest, is a line of text until its picture is there: then true
export const SHOWN = { film3: true, film1: true, film2: true }, reel = () => Object.keys(SHOWN).filter(k => SHOWN[k]);
// A painted film in the place of the page's own: its file in assets ('film/….mp4'), or '' while there is none. painted.js plays it, and gives it back to the page's film when it cannot
export const PAINTED = { film2: 'film/forest.mp4' };
export const FILES = ['forest', 'film3', 'film1', 'film2', 'dream', 'boss', 'figure', 'sound'];
const her_ = async w => (await import('../tales/figure.js')).createFigure({ w, look: w.look, id: 'thorn' });
export function createRun(X, { busy, state, elowen = her_, load = k => import(`./${PAINTED[k] ? 'painted' : k}.js`) }) { // the last two: another figure and other parts, for a test
  const { C, w, me, p, ui, store, parts = {} } = X, look = X.look ?? w.look, talk = createTalk({ ui, t: X.t, w, me }), now = () => store.now(), at = () => [+me.x.toFixed(2), +me.z.toFixed(2)], away = q => hypot(me.x - q.x, me.z - q.z);
  const P = {}, coming = {}, wait = {}, bodies = new Map(); let gone = false, T = 0, ids = 0, near = null, doing = false, film = null, scene = false, act = null, B = null, making = false, retry = 0;
  const ground = (x, z) => { let y = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y > -50 ? y : 0; }; // the bare lawn: what stands on it does not count
  const word = k => X.t.of(WORDS[k] ?? [k, k]), voice = q => q ?? me;
  const K = {
    X, C, w, THREE, look, me, get audio() { return X.audio; }, get tier() { return look.tier; }, get low() { return look.tier === 'low'; }, still: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, places: PLACES, now, state, nap, t: word,
    ground, hop: q => X.hop?.({ yaw: p.yaw, quick: true, ...q }), her: () => B, part: k => part(k, true), // part: another part, or null while it is not here yet
    say: (who, k, sec, reach) => talk.say(voice(who), WORDS[k], sec, reach), ask: (who, k, l, tap) => talk.ask(voice(who), WORDS[k], l.map(q => WORDS[q]), tap), note: (k, icon = 'heart', ms = 4200) => ui.say(word(k), { icon, ms }), tell_: k => ui.say(`(${k})`, { icon: 'note', ms: 2500 }), sorry: () => sorry({ why: 'slow' }), // tell_: only a stand-in uses it
    async call(what, more = {}, sec = ANSWER) { // never throws: { ok, rose, gave, first, again, why }
      let clock; const late = new Promise(r => { clock = setTimeout(() => r({ ok: false, why: 'slow' }), sec * 1000); }), ask = store.do('rose', { do: what, ...more }).then(a => ({ ok: true, rose: a.rose, gave: a.got, first: a.first, again: a.again }), e => ({ ok: false, why: e?.code || 'refused' })); try { return await Promise.race([ask, late]); } finally { clearTimeout(clock); }
    },
    fight: () => !!parts.combat?.on, offer: (...a) => offerOf(...a), send: (what, more) => ask(what, more), dream: () => dream(), wake: () => wake(), show: which => show(which), // offer: a thing for the button, or null when you are too far (id, place, metres, icon, word, name of who, use)     send: to the service, and says so when there is no line     dream, wake: the story goes on     show: a film again
    solids: { add(l) { const id = ++ids; bodies.set(id, l.map(o => C.more({ look: 'none', ...o }))); return id; }, drop(id) { for (const s of bodies.get(id) || []) s.away(); bodies.delete(id); }, of: id => bodies.get(id) || [] },
  };
  // ------------------------------------------------------------ the parts
  function part(k, on) {
    if (P[k]) { if (!on) { P[k].dispose(); P[k] = null; } return P[k] ?? null; } if (!on || gone || coming[k] || wait[k] > T) return null; coming[k] = true;
    load(k).then(m => { if (!gone) P[k] = m.create(K, PAINTED[k]); }).catch(e => { console.warn('sky: rose ' + k, e?.message); wait[k] = T + 15; }).finally(() => { coming[k] = false; }); return null;
  }
  async function come(k) { for (let i = 0; i < READY * 10 && !gone && !part(k, true) && !(wait[k] > T); i++) await nap(.1); const o = P[k]; if (o?.ready?.then) await Promise.race([o.ready.catch(() => {}), nap(READY)]); return gone ? null : o ?? null; }
  // ------------------------------------------------------------ the button, and the service behind it
  const offers = (...a) => { const o = offerOf(...a); if (o && !(near && near.d <= o.d)) near = o; };
  function offerOf(id, q, r, icon, k, name, use, up = 2.4) { const d = away(q), y = q.y || ground(q.x, q.z); if (d > r || abs(y - me.y) > up) return null; return { id, d, x: q.x, y, z: q.z, icon, label: word(k), name: name ? word(name) : '', use() { if (doing || busy()) return; doing = true; Promise.resolve(use()).catch(e => console.warn('sky: rose', e?.message)).finally(() => { doing = false; }); } }; }
  const sorry = r => ui.say(X.t(['slow', 'network'].includes(r.why) ? 'say.offline' : 'say.later'), { icon: 'offline' });
  async function ask(what, more) { const r = await K.call(what, { at: at(), ...more }); if (!gone && !r.ok) sorry(r); return !gone && r.ok ? r : null; }
  const land = (q, yaw = Math.PI, dz = 0) => K.hop({ x: q.x, y: (q.y || ground(q.x, q.z)) + .05, z: q.z + dz, yaw });
  // ------------------------------------------------------------ Elowen
  function body() { if (B || making || retry > T || !isDone(store.state.tales, 'thorn')) return; /* first you find her, in her small tale */ making = true; elowen(w).then(b => { if (gone) return b.end(); B = b; B.fade(0); }).catch(e => { console.warn('sky: rose figure', e?.message); retry = T + 15; }).finally(() => { making = false; }); }
  function stands(q, yaw = 0) { if (B) { const y = q.y || ground(q.x, q.z); if (B.at !== q) { B.at = q; B.place(q.x, y, q.z, yaw).fade(1); } if (!scene && away(q) < 14) B.lookAt(me.x, me.y + 1.4, me.z); } }
  const night = createNight(K, { her: () => B, state, ask: (...a) => ask(...a), offers: (...a) => offers(...a), busy: () => busy() || scene });
  // ------------------------------------------------------------ the house: the candles, the chair and the people of the awake day are in story.js; it borrows the haunted house
  let house = null, calls = false, looked = false, sat = false;
  const stepOf = () => { const s = state(); if (gone || scene || due) return 0; if (isAwake(s, now())) return 'day'; if (s.s >= STEP.candles && s.s <= STEP.boss) return 3; return s.s === STEP.chair ? 6 : k > .02 && s.s === STEP.sleep ? 'day' : 0; };
  function rooms() {
    if (house || calls || !parts.resto?.story || !stepOf()) return; calls = true; const S = () => part('sound', true);
    Promise.resolve(parts.resto.story({
      step: stepOf, lit: () => state().c, async light(i) { const r = await K.call('light', { at: at(), i }); if (!r.ok) throw new Error(r.why); },
      async done(n) { if (n === 3) looked = true; if (n !== 6 || state().s !== STEP.chair) return; for (let i = 0; i < 4 && !gone; i++) { const r = await K.call('wake', { at: at() }); if (r.ok) return void show('all'); await nap(2); } sat = true; sorry({ why: 'slow' }); }, // no line: a button lets you try again
      films: { wings: () => show('film1'), forest: () => show('film2'), truth: () => show('film3') }, waltz(on) { const o = S(); if (!o || o.stub) return false; o.waltz(on, { at: PLACES.meadow }); return true; },
    })).then(o => { house = o; }).catch(e => { console.warn('sky: rose house', e?.message); }).finally(() => { calls = false; if (!house) wait.house = T + 15; });
  }
  // ------------------------------------------------------------ the steps
  // a friend climbs in the dream: what carries them has to be there for you too, before you go to them (online.js)
  const high = o => o && o.y > PLACES.foot.y - 6 && hypot(o.x - PLACES.arena.x, o.z - PLACES.arena.z) < 80; let with_ = false;
  const friendUp = () => { for (const [, f] of parts.friends?.figs || []) if (high(f.o)) return true; return false; };
  function visit() { with_ = !act && !scene && !due && (friendUp() || with_ && high(me)); if (with_) part('dream', true)?.guest?.(() => with_); else if (P.dream?.guest_) { P.dream.stop(); if (state().s !== STEP.dream && state().s !== STEP.boss) part('dream', false); } }
  // a friend woke her while you were still climbing, or in your own fight up there: a fight goes on to its end, then you wake up beside her bed, and only then it all goes. -> true: not yet
  function down() { if (with_ || !act && !high(me)) return false; if (high(me) && (K.fight() || P.boss?.stays)) return true; if (act) { act.o.stop?.(); act = null; } if (high(me)) land(PLACES.bed, Math.PI, 2.4); return false; }
  const into = () => offers('dream', PLACES.bed, 3, 'hand', 'b_dream', 'name', () => (state().s === STEP.boss ? land(PLACES.arena, Math.PI, 12) : dream()));
  const ahead = () => { for (const q of reel()) if (PAINTED[q]) part(q, true); }; // a painted film is a file of some size: it comes while you walk home with her
  const TODO = {
    [STEP.sleep]() { part('sound', away(PLACES.sleep) < 40); night.sleep(); },
    [STEP.carry](s) { night.carry(s); ahead(); },
    [STEP.candles]() { ahead(); night.bed(); },
    [STEP.dream]() { ahead(); night.bed(); part('dream', with_ || away(PLACES.bed) < 12 || act?.k === 'dream'); if (!act && (looked || !parts.resto?.story)) into(); }, // first the chair with no name on it
    [STEP.boss]() { ahead(); part('dream', true); part('sound', true); part('boss', true); night.bed(); if (act || P.boss?.taken) return; if (away(PLACES.arena) < PLACES.arena.r + 4 && me.y > PLACES.arena.y - 6) { if (parts.combat?.mustWatch?.('uninvited') || parts.friends?.pack?.of?.('uninvited')?.some(q => !q.done)) return; /* fell twice beside friends: you watch until it is over. A friend fights her: `Join in` is the one way */ offers('boss', PLACES.arena, PLACES.arena.r + 2, 'hand', 'b_boss', 'uninvited', boss, 6); if (near?.id === 'boss') near.d = 0; /* she goes before a pet that stands beside you */ } else into(); },
    [STEP.chair]() { for (const q of ['forest', ...reel(), 'sound']) part(q, true); night.bed(); if (act) return; if (me.y > 20 && (P.boss?.stays || with_)) return; if (me.y > 20) return void land(PLACES.bed, Math.PI, 2.4); /* you wake up beside her */ if (!with_) part('dream', false); part('boss', false); if (sat) offers('wake', PLACES.kneel, 4, 'heart', 'b_wake', 'name', wake); },
  };
  async function dream() { const D = await come('dream'); if (!D) return sorry({ why: 'slow' }); act = { k: 'dream', o: D }; D.start(async () => { for (let i = 0; i < 8 && !gone; i++) { const r = await K.call('climbed', { at: at() }); if (r.ok) break; if (i === 7) sorry(r); else await nap(2); } /* no line for a moment: you are up there, so it asks again */ const up = !gone && state().s >= STEP.boss; if (up) setTimeout(() => { if (act?.o === D) act = null; }, 2600); return up; }, () => { if (act?.o === D) act = null; }); }
  async function boss() { const O = await come('boss'); if (!O) return sorry({ why: 'slow' }); act = { k: 'boss', o: O }; O.start(async () => { for (let i = 0; i < 40 && !gone && state().s === STEP.boss; i++) await nap(.1); await nap(1); if (act?.o === O) act = null; if (!gone && O.stub && state().s === STEP.boss) R.jump?.('chair'); /* only the page without a server has a jump: ./try.js */ }, () => { if (act?.o === O) act = null; }); }
  async function wake() { if (!await ask('wake')) return false; sat = false; await show('all'); return true; }
  // ------------------------------------------------------------ the films: first film 1, then film 2 in the same picture, and you stand in the land as it is now
  let due = false; // the films are coming: the land waits for them
  async function show(which, guest = false) { if (due || scene || gone) return; due = true; try { await films(which, guest); } finally { due = false; } }
  async function films(which, guest) {
    const list = which === 'all' ? reel() /* the truth, she changes, the forest changes */ : [which], l = []; for (const k of list) { const o = await come(k); if (o) l.push([k, o]); } if (list.includes('film2')) await come('forest'); await come('sound'); if (gone || scene) return;
    const painted = l.find(q => q[0] === 'film2')?.[1]; let began = false, there = PLACES.you; const film_ = async () => {
      began = true; const s_ = state(), crew = parts.crew; if (which === 'all') { seen.add(s_.until); if (guest) seen.add(friend()); } /* seen now, also when you skip them: the figure of who woke her with you does not begin them again */ const from = which === 'all' ? crew?.start(isAwake(s_, now()) ? s_.base : friend() - DAY /* their step is not here yet, but you see them */, PLACES.you) : 0; if (from) await nap(Math.max(0, Math.min(8, (from - now()) / 1000))); if (gone) return; /* with a friend of your party here both begin at the same moment, and whoever is later comes in later */ let first = true; const into = () => { const n = first && from ? Math.max(0, Math.min(18, (now() - from) / 1000)) : 0; first = false; return n; }; scene = true; talk.stop(); parts.ride?.stop?.(); parts.pack?.aside?.(); parts.carry?.drop?.(true); night.awake(); stands(PLACES.meadow, 0); X.audio?.hush?.(true, 'rose');
      try { for (const [k, o] of l) { if (gone || !scene) break; film = o; if (k !== 'film2') P.forest?.setAwake(0); await new Promise(done => { try { o.play(done, { first: which === 'all' && !guest && state().n < 2, guest, from: into() }); } catch (e) { console.warn('sky: rose ' + k, e?.message); done('end'); } }); film = null; } if (which === 'all') crew?.saw('rose'); } finally { if (painted?.video && !painted.page) there = PLACES.first; /* its last picture: over the pond, the low sun at the left */ over(); }
    };
    for (let i = 0; i < 200 && !began && !gone; i++) { land(PLACES.you); /* before it: during a scene nobody can be put elsewhere */ await X.show(film_, LONG); if (!began) await nap(.2); } // you were just petting somebody: the films wait for that, they are not lost
    if (!gone) { land(there, there.yaw); K.note('awake', 'heart', 5200); }
  }
  function over() { if (!scene) return; const f = film; film = null; f?.stop?.(); scene = false; k = awakeAt(max(state().until, friend()), now()); P.forest?.setAwake(k); /* also after a skip: the land as it is now, at once */ X.audio?.hush?.(false, 'rose'); P.sound?.stop(!!f); /* told to its end: the last tone rings on */ for (const q of ['film3', 'film1', 'film2']) part(q, false); }
  // ------------------------------------------------------------ the day: how awake the land is, for you or for a friend who is here with you
  let k = 0, dusk = false;
  function day(s, dt) {
    const to = awakeAt(max(s.until, friend()), now()), f = part('forest', to > 0 || k > 0 || scene || s.s === STEP.chair); if (k > 0 || to > 0) part('sound', true); P.sound?.forest?.(scene ? 0 : k); if (!f || scene || due) return;
    if (to > 0 && to < 1 && !dusk) { dusk = true; K.note('dusk', 'heart', 5200); } else if (to === 1) dusk = false;
    if (k === 0 && to === 1 && T < 20) k = 1; else k += max(-dt / 8, min(dt / 8, to - k)); /* the day goes along with the clock; anything else (a friend comes or goes) takes eight seconds, never a jump */ if (f.k !== k) f.setAwake(k); if (!to && !k && s.s !== STEP.chair) part('forest', false);
  }
  // her own wings, all day: on the figure that stands on the lawn (day.js)
  let worn = null, dressing = false; function wings(dt) {
    const E = !scene && k > .5 && parts.resto?.told?.day?.her || null; if (worn && worn.E !== E) { worn.W.dispose(); worn = null; } if (!E) return; if (worn) return void worn.W.update(dt); if (dressing || retry > T) return; dressing = true;
    load('film1').then(m => { if (!gone && m.dress && parts.resto?.told?.day?.her === E) worn = { E, W: m.dress(K, E) }; }).catch(e => { console.warn('sky: rose wings', e?.message); retry = T + 15; }).finally(() => { dressing = false; });
  }
  function friend() { let u = 0; for (const [, f] of parts.friends?.figs || []) u = max(u, f.P?.rose || 0); return u; }
  // a friend beside you wakes the forest: you see the films with him, when your hands are free
  const seen = new Set(); function beside() {
    const t = now(); for (const [, f] of parts.friends?.figs || []) { const u = f.P?.rose || 0; if (u <= t || seen.has(u)) continue; if (T < 3 || t - (u - DAY) > WITH || isAwake(state(), t) && state().until !== u /* your own day, of another moment: you have seen it all. The same moment: you woke her together */) { seen.add(u); continue; } if (hypot(f.o?.x - me.x, f.o?.z - me.z) < 30 && !act && !night.arms && !night.striking && !busy() && !talk.asks) { seen.add(u); return void show('all', true); } }
  }
  function spot(step) { // where the marker points now, or null: the place in quest_place.js
    const s = state(), T = parts.resto?.told?.state, inside = X.cam?.indoors > .5;
    if (step === 'find') { const o = parts.tales?.all?.find(q => q.id === 'thorn'), a = o?.art && nextOf(o.step, o.play); return a ? { x: a[0], y: ground(a[0], a[1]) + a[2], z: a[1] } : null; } // the next root, clock or rosebud
    const D = P.dream?.climb, up = act?.k === 'dream' && D?.on; if (up && (step === 'chair' || step === 'boss' && me.y <= PLACES.arena.y - 6) /* a friend was up there first */) return D.door ?? null;
    if (step === 'chair') return T?.chair && !T.chair.on ? T.chair : PLACES.kneel;
    if (step === 'candles' && inside) return PLACES.candles.filter((c, i) => !(s.c & 1 << i)).sort((a, b) => away(a) - away(b))[0] ?? null;
    if (step === 'boss' && me.y > PLACES.arena.y - 6) return PLACES.arena; if (step === 'dream' && up) return D.door ?? null;
    if (step === 'dream') { return inside && !looked && parts.resto?.story ? { x: CHAIR.x, y: PLACES.bed.y, z: CHAIR.z } : null; }
    return night.spot(step);
  }
  // what to do and how, in one short line, for who has just come to a part and for who stands still in it
  const tips = createTips({ X, word: l => X.t.of(l), stage() {
    const s = state(), inside = X.cam?.indoors > .5, h = parts.resto?.told?.state; if (isAwake(s, now()) || act || with_ && high(me)) return null;
    if (!isDone(store.state.tales, 'thorn')) { const o = parts.tales?.all?.find(q => q.id === 'thorn'), n = taleAt(store.state.tales, 'thorn'); return o?.art && !o.ending && o.i === n ? { k: ['roots', 'clocks', 'song'][n], did: n ? o.play?.state.join() : '', at: n ? { x: o.row.at[0], z: o.row.at[1] } : { x: o.row.steps[0].points[0][0], z: o.row.steps[0].points[0][1] }, r: n ? 8 : 12 } : null; }
    switch (s.s) {
      case STEP.sleep: return night.striking ? null : night.arms ? null : { k: night.asleep ? 'lift' : 'stay', at: PLACES.sleep, r: 12 };
      case STEP.carry: return { k: night.arms ? s.m ? 'lay' : 'moss' : s.m ? 'again' : night.on === 'moss' ? 'beast' : 'lift' };
      case STEP.candles: return { k: inside ? 'candles' : 'door', did: s.c, bits: s.c };
      case STEP.dream: return looked || !parts.resto?.story ? { k: 'dream' } : h?.walks ? null : { k: inside ? 'look' : 'door' };
      case STEP.boss: return { k: me.y > PLACES.arena.y - 6 ? 'boss' : inside ? 'up' : 'door' };
      case STEP.chair: return sat || h?.end || me.y > 20 ? null : { k: h?.chair?.on ? 'give' : 'take' };
    } return null;
  } });
  const R = {
    get near() { return near; }, get tips() { return tips; }, get free() { return night.free; }, get her() { return !!B; }, spot, night, get asks() { return talk.asks; }, get calm() { if (state().s !== STEP.chair || scene || me.y > 20) return false; const q = parts.resto?.told?.state; return !!(q?.chair?.on || q?.end) || away(PLACES.kneel) < 16; }, /* the chair, her thanks: only her, nothing else asks for you */ get run() { return scene || due || night.striking || act?.k === 'dream'; }, /* no other fight now; hers may begin */ get hands() { return scene || !!act; }, get scene() { return scene || due; }, get view() { return act?.o.view ?? null; }, get film() { return film; }, get awake() { return k; }, get act() { return act?.k ?? null; }, show, K, parts: P, places: PLACES, jump: null,
    stop() { talk.stop(); night.stop(); over(); act?.o.stop(); act = null; },
    update(dt) {
      if (gone) return; T += dt; near = null; const s = state(), quiet = !scene && busy(); talk.update(dt); body(); day(s, dt);
      if (!scene && !due) beside(); visit();
      if (!scene) { if (!due && !quiet && parts.crew?.unseen('rose') && stepOf() === 'day') offers('film', PLACES.kneel, 6, 'play', parts.crew.film, 'name', () => show('all', true)); if (stepOf() === 'day') { looked = sat = false; night.hide(); /* she is with the others on the lawn: day.js */ if (!down()) for (const q of with_ ? ['boss', 'figure'] : ['dream', 'boss', 'figure']) part(q, false); } else if (isDone(store.state.tales, 'thorn')) TODO[s.s]?.(s); if (!(wait.house > T)) rooms(); }
      tips.update(dt, quiet || scene || !!due || doing || talk.on || talk.asks || !!parts.tales?.talks || !!parts.combat?.on); night.update(dt); B?.update(dt); wings(dt); for (const q in P) P[q]?.update?.(dt); for (const q in P) { const o = P[q]?.near; if (o && !(near && near.d <= o.d)) near = o; } if (doing || talk.asks || scene || quiet) near = null;
    },
    late(dt) { if (!gone) for (const q in P) P[q]?.late?.(dt); }, // after the camera has moved
    dispose() { if (gone) return; over(); gone = true; act = null; worn?.W.dispose(); worn = null; night.dispose(); talk.dispose(); if (house) parts.resto?.story?.(null); B?.end(); B = null; for (const q in P) { P[q]?.dispose(); P[q] = null; } for (const id of [...bodies.keys()]) K.solids.drop(id); },
  };
  return R;
}

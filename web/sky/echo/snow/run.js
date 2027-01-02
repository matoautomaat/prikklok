// WOLKENTUIN, the snow quest: the conductor. The picture always follows the state that the service keeps (rules/snow.js); nothing here decides a reward.
// It fetches the parts when you come near, gives them their tools (K), says the words at the right moment and starts the film. Fetched by ../snow.js.
//   createRun(X, { land, busy, state }) -> { near, view, run, her, level, fell(r), stop(), update(dt), dispose() }
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { KEEP, TICK, isStanding } from '../rules/snow.js';
import { plain } from '../rules/quests.js';
import { createHands } from './hands.js';
import { GROW as ICE, iceComes } from './castle_ice.js';
import { createNav } from '../nav.js';
import { createTalk } from '../tales/talk.js';
import { PLACES, inFoot, onShore, H } from './places.js';
import { onBridge, nearIt, backTo, solids as bridgeOf } from './bridge_plan.js'; // the long bridge from the shore to the palace
import { END } from './cues.js';
import { createCurtain, FADE } from './curtain.js';
import { createHomeWalk, FAR } from './home_walk.js';
import { createWood } from './wood.js';
import { createLead } from '../crew/lead.js';
import { createArms } from './arms.js';
import { WORDS } from './texts.js';
import { POINTS } from '../quest_place.js';
import { HERD } from '../../places/turtle.js';
import { BAY, LEVEL, LAND, shore, wet } from '../../places/skerry_bay.js';
const { hypot, min, max, abs, round } = Math, clamp = k => max(0, min(1, k)), nap = s => new Promise(r => setTimeout(r, s * 1000)), FARTHER = 24, MELT = 20, WAIT = 8, ANSWER = 6;
const FILES = { cage: ['./cage.js', 'createCage'], trail: ['./trail.js', 'createTrail'], stones: ['./stones.js', 'createStones'], land: ['./land.js', 'createLand'], castle: ['./castle_lens.js', 'createPalace'], far: ['./far.js', 'createFar'], song: ['./song.js', 'createSong'], screen: ['./screen.js', 'createScreen'], bridge: ['./bridge.js', 'createBridge'] };

const her = async w => (await import('../tales/figure.js')).createFigure({ w, look: w.look, id: 'ice' });
const kino_ = async X => (await import('./cinema.js')).createCinema(X);
const film_ = () => import('./film.js');
export function createRun(X, { land, busy, state, eira = her, filmOf = film_, kinoOf = kino_ }) { // the last two: another figure and another film, for a test
  const { C, w, me, p, ui, store, save, cam, fx, parts = {} } = X, look = X.look ?? w.look, talk = createTalk({ ui, t: X.t, w, me, top: () => (parts.combat?.on ? 92 : 56) /* under the life of the giant */ }), now = () => store.now(), at = () => [+me.x.toFixed(2), +me.z.toFixed(2)], away = q => hypot(me.x - q.x, me.z - q.z);
  const P = {}, coming = {}, wait = {}, bodies = new Map(); let gone = false, T = 0, ids = 0, near = null, doing = false, film = null, scene = false, view = null, indoors = 0, fought = false;
  const told = k => save.told('sn.' + k), tell = k => { if (!told(k)) save.tell('sn.' + k); }, word = (k, o) => X.t.of(WORDS[k] ?? WORDS['b_' + k]).replace('{name}', o?.name ?? ''), note = (k, icon = 'heart', ms = 4200, o) => ui.say(word(k, o), { icon, ms });
  const K = {
    X, C, w, THREE, look, me, get audio() { return X.audio; }, get tier() { return look.tier; }, get low() { return look.tier === 'low'; }, still: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, places: PLACES, now, state, t: word,
    say: (who, k, sec, reach) => talk.say(voice(who), WORDS[k], sec, reach), ask: (who, k, l, tap) => talk.ask(voice(who), WORDS[k], l.map(q => WORDS[q]), tap),
    async call(what, more = {}, sec = ANSWER) { // never throws: { ok, snow, gave, why }
      let clock; const late = new Promise(r => { clock = setTimeout(() => r({ ok: false, why: 'slow' }), sec * 1000); }), ask = store.do('snow', { do: what, ...more }).then(a => ({ ok: true, snow: a.snow, gave: a.got, first: a.first, again: a.again, page: a.page }), e => ({ ok: false, why: e?.code || 'refused' })); try { return await Promise.race([ask, late]); } finally { clearTimeout(clock); }
    },
    fight: () => !!parts.combat?.on, up: () => !!(me.glide || parts.ride?.on), riding: () => !!parts.ride?.on, seat: (B, q) => !!parts.ride?.two?.want(B, q), unseat: B => parts.ride?.two?.let(B), // the followers step back by themselves; and she floats beside you while you glide or ride
    solids: { add(l) { const id = ++ids; bodies.set(id, l.map(o => C.more({ look: 'none', ...o }))); return id; }, drop(id) { for (const s of bodies.get(id) || []) s.away(); bodies.delete(id); }, of: id => bodies.get(id) || [] },
    night(k) { look.veil?.(k > 0 ? 'moon' : null, k); }, hush(on, who = 'snow') { X.audio?.hush?.(on, who); },
  };
  const voice = q => { const B = q === 'pal' ? F.b.B : q === 'eira' ? F.e.B : q === 'me' ? null : q; return !B ? me : B.P ?? { on: true, get x() { return B.root.position.x; }, get y() { return B.root.position.y; }, get z() { return B.root.position.z; }, at() { const q = B.root.position; return { x: q.x, y: q.y + (B.h ?? 1.4), z: q.z }; } }; };
  // ------------------------------------------------------------ the parts: there while you are near, gone when you are not
  function part(k, on) {
    if (P[k]) { if (!on) { P[k].dispose(); P[k] = null; } return P[k]; } if (!on || coming[k] || wait[k] > T) return null; coming[k] = true;
    import(FILES[k][0]).then(m => { if (!gone) P[k] = m[FILES[k][1]](K); }).catch(e => { console.warn('sky: snow ' + k, e?.message); wait[k] = T + 15; }).finally(() => { coming[k] = false; }); return null;
  }
  const hold = (d, r, k) => d < r + (P[k] ? FARTHER : 0);
  // ------------------------------------------------------------ the two of them. mode: '' | 'cage' | 'follow' | 'home' | 'film'
  const F = Object.fromEntries(['e', 'b'].map(k => [k, { k, B: null, cover: null, follow: null, mode: '', coming: false, wait: 0, spent: 0, every: TICK, sent: false, held: false, bye: false }]));
  function body(f, on) {
    if (f.B) { if (!on) drop(f); return f.B; } if (!on || f.coming || f.wait > T) return null; f.coming = true;
    (async () => {
      const B = f.k === 'e' ? await eira(w) : (await import('./pal.js')).createPal(Object.assign(Object.create(K), { land })), m = await import('./follow.js'), c = f.k === 'e' ? await import('./people.js') : null; if (gone) return B.end();
      const cover = c?.createCover(K, B); if (cover?.ready && B.root) { B.root.visible = false; await Promise.race([cover.ready, nap(5)]); B.root.visible = true; if (gone) { cover.dispose(); return B.end(); } } // nobody sees her white dress before the rags are there
      f.B = B; if (c) w.herSnow = true; f.mode = ''; f.follow = m.createFollow((f.L ??= createLead(K)).K, B, { r: 1.7, side: f.k === 'e' ? -1 : 1 }); if (c) { f.cover = cover; rags(f, true); }
    })().catch(e => { console.warn('sky: snow figure', e?.message); f.wait = T + 15; }).finally(() => { f.coming = false; }); return null;
  }
  const arms = createArms(K, F.e, { talks: () => talk.on, home: () => (F.e.mode === 'palace' ? P.castle?.point('eira') ?? PLACES.eira : PLACES.eira), lift() { halt(); Q.by = 0; Q.in = 1; }, ready: () => !F.e.L?.F && !scene && !doing && !talk.asks && !(F.e.mode === 'palace' && (Q.by && Q.by < 1 || Q.in < 1 || !Q.body)) && !(F.e.mode === 'home' && state().b === 2) /* she is about to sing */ }), let_ = f => { if (f.arms) parts.carry?.let?.(); f.arms = false; };
  let hood = 1; function bare(dt) { const f = F.e, to = f.arms ? 0 : 1; if (!f.cover || scene || !['follow', 'home'].includes(f.mode)) { hood = 1; return; } if (abs(hood - to) < .001) return; hood += max(-dt * 1.8, min(dt * 1.8, to - hood)); f.cover.hood(hood * hood * (3 - 2 * hood)); } // in your arms her hood slides back, or you would not see her face
  function rags(f, on) { f.cover?.shown(on ? 1 : 0); f.cover?.hood(on ? 1 : 0); f.cover?.fray(on ? 0 : 1); }
  function drop(f) { let_(f); if (f.k === 'e') { arms.stop(); w.herSnow = false; if (Q.go) { halt(); Q.by = 0; } } f.follow?.dispose?.(); f.cover?.dispose(); f.B?.end(); f.B = f.cover = f.follow = null; f.mode = ''; }
  function put(f, mode, q, move) { if (f.mode === mode) return; f.follow?.stop(); f.mode = mode; if (q) f.B.place(q.x, q.y, q.z, q.yaw ?? 0).fade(1); if (f.B.P) move ? f.B.P.play(move) : f.B.P.play('idle'); }
  const spot = f => { const q = f.follow?.b ?? f.B.root.position; return { x: q.x, y: q.y, z: q.z }; };
  function count(f) { // seconds you really walked together, told now and then; the service never takes more than has passed
    if (f.spent < 1 || f.sent) return; const s = round(f.spent); f.sent = true; f.spent -= s; f.out = s; K.call('spent', { who: f.k, s }).then(r => { if (!r.ok && r.why !== 'bad') f.spent += s; }).finally(() => { f.sent = false; f.out = 0; });
  }
  async function sendHome(f) { // only because you asked for it: nobody gets tired (the owner, 27-12). They say so, walk off, and wait at home by the sea
    if (f.bye) return; f.bye = true; if (!await f.follow?.leave?.(f.k === 'e' ? PLACES.eira : PLACES.pal) || gone) { f.bye = false; return; } const r = await K.call('back', { who: f.k }); if (gone) return; if (!r.ok) { f.bye = false; f.mode = ''; sorry(r); } }
  // THE PARTY (../crew.js): she walks with the friend who opened the cage, and on your phone you see her there. Your own frozen one, and your own girl in the cage, go before that
  const crew = () => parts.crew ?? null, led = (f, s) => { const own = s[f.k] === 1, F_ = !own && (land === 'skerry' ? s[f.k] : s[f.k] === 0 && land === (f.k === 'e' ? 'peak' : 'isles') || f.k === 'e' && parts.guest?.out === 'ice') ? null : crew()?.lead(f.k) ?? null; return F_; };
  async function watch(f) { // a friend opens the cage and you stand by: the same snow falls for you, and nothing is asked of you
    const cage = P.cage; G.shows = G.open = G.calm = G.saw = true; f.from = { ...cage.at }; await Promise.race([cage.unlock(), nap(WAIT)]); if (gone) return; f.from = { x: PLACES.yard.x + 1.5, y: 0, z: PLACES.yard.z + 1 }; P.cage?.set({ held: false, key: 0, open: true }); G.shows = false;
  }
  function follows(f, s, dt, still) {
    const lead = led(f, s); if (G.shows && f.k === 'e') return; if (f.k === 'e' && f.mode === 'cage' && s.e === 1 && !G.saw && !doing && P.cage && !still && away(PLACES.yard) < 45 && crew()?.fresh('snow', 'cage')) return void watch(f);
    if (lead && f.k === 'e' && f.L?.has(lead, 'ice')) { f.lent = true; if (f.B && f.mode === 'follow') { f.follow.stop(); f.B.fade(0); } f.mode = ''; w.herSnow = false; return; } if (f.lent) { f.lent = false; if (f.B) { w.herSnow = true; f.B.fade(1); } if (lead) f.from = { x: lead.x + 1, y: lead.y, z: lead.z }; } // in the arms of your friend: mates_guest.js draws her there
    const on = s[f.k] === 1 || !!lead, B = on && body(f, true); if (B && f.L.to(lead)) { f.held = false; if (f.arms) let_(f); if (f.mode === 'follow') f.follow.start(); } f.L?.update(dt); if (lead) { f.spent = 0; if (f.held) f.held = false; } if (!on) { if (f.mode === 'follow') { let_(f); f.mode = ''; f.follow.stop(); } f.bye = false; return; } if (!still && !lead && s[f.k + 'l'] > KEEP) { f.spent += dt; if ((f.every -= dt) <= 0) { f.every = TICK; count(f); } } // only for what she remembers after a while
    if (!B || f.bye || doing && (f.mode === 'cage' || f.mode === 'hide')) return; if (f.mode !== 'follow') { const from = f.from; put(f, 'follow', from); f.follow.start(from); f.from = null; if (f.held) f.follow.hold(f.held); }
  }
  // ------------------------------------------------------------ one button at a time
  const N = {}; function offer(id, q, r, icon, label, name, use, up = 1.7) { const d = away(q); if (d > r || abs((q.y ?? me.y) - me.y) > up || near && near.d <= d) return; near = Object.assign(N, { id, d, soft: id.startsWith('talk_'), x: q.x, y: q.y ?? me.y, z: q.z, icon, label, name, use: () => { if (doing || busy()) return; doing = true; Promise.resolve(use()).catch(e => console.warn('sky: snow', e?.message)).finally(() => { doing = false; }); } }); }
  const who = () => word(isStanding(state(), now()) ? 'name' : state().e ? 'girl_name' : 'cage_name'), sorry = r => ui.say(X.t(['slow', 'network'].includes(r.why) ? 'say.offline' : 'say.later'), { icon: 'offline' });
  const lines = async (B, l) => { for (const k of l) { for (let i = 0; i < 40 && title && !gone; i++) await nap(.1); if (gone) return; await K.say(B, k); } };
  async function along(f) { f.held = false; const yes = await K.ask(f.B, f.k === 'e' ? 'free_3' : 'pal_feather', ['b_follow', 'b_wait']); if (yes === false) { f.held = spot(f); f.follow.hold(f.held); } }
  const hands = createHands(() => parts.resto), chat = { t: -1, i: 0 }; // what she remembers of her home, while you walk: at 0, 20 and 45 s; the place itself after 90 s
  function memories(f, s, dt, still) {
    if (s.e !== 1 || !f.B || f.L?.F || f.mode !== 'follow' || still || f.bye || title || talk.on || talk.asks) return; if (chat.t < 0) chat.t = 0; chat.t += dt; const STEP = [[2, 'home_1'], [20, 'home_2'], [45, 'home_3']];
    if (land === 'skerry') { if (!chat.right && chat.t > 3) { chat.right = true; K.say(f.B, 'right'); } return; } if (!chat.wrong && !chat.here && chat.t > 6 && land !== 'peak') { chat.wrong = true; K.say(f.B, 'wrong'); return; }
    if (told(s.n + '.m') && !chat.here) return; const q = STEP[chat.i]; if (q && chat.t > q[0]) { chat.i++; K.say(f.B, q[1]); } if (chat.t > 90 && !chat.goal && plain(s) /* five minutes together: the quest on the screen says it plainly at the same moment */) { chat.goal = true; goal(s); }
  }
  const AGAIN = 42, wayTo = { t: AGAIN - 7, hush: 0 }; // she shows you where to go: a turn, her arm and one short line. Seven seconds after she comes with you, then never more than once in 40 s
  function pointing(f, s, dt, still) {
    if (talk.on || talk.asks || title) wayTo.hush = 2.5; else wayTo.hush -= dt; const q = parts.questmark?.on ? parts.questmark.spot : null; if (s.e !== 1 || !f.B || f.L?.F || f.mode !== 'follow') return; wayTo.t += dt;
    if (!q || still || doing || f.bye || f.held || f.arms || parts.carry?.on || f.B.floats || wayTo.hush > 0 || wayTo.t < AGAIN || parts.questmark.metres < 12 || quiet < .8 || away(f.follow.b ?? me) > 6) return;
    if (!f.follow.point(q, 3.2)) return; wayTo.t = 0; const l = q.away ? POINTS.ship : POINTS[q.step] ?? POINTS.any; talk.say(voice(f.B), l.map((o, i) => o.replace('{land}', HERD[q.land]?.name[i] ?? '')));
  }
  const goal = s => { tell(s.n + '.m'); tell('home'); note('goal_2', 'home'); };
  let quiet = 0, zone = null, title = 3.4; // the name of the area stands in the picture for a moment: nobody speaks through it
  function named(dt) { const a = C.areaAt?.(me.x, me.z); if (a && a !== zone && p.ground !== false) { zone = a; title = 3.4; } else title = max(0, title - dt); }
  function company(f, s) { // a word with who walks along: only when you stand still, and behind everything else (main.js: soft), or you could never sail with her
    if (quiet < 1 || near && !near.soft || s[f.k] !== 1 || f.mode !== 'follow' || !f.B || f.bye || f.arms || f.L?.F) return;
    if (!W?.on) offer('talk_' + f.k, f.held || spot(f), 2.3, 'person', X.t('tl.talk'), f.k === 'e' ? who() : '', async () => { const which = await K.ask(f.B, f.k === 'e' ? 'home_' + (chat.i % 3 + 1) : 'pal_pop', [f.held ? 'b_follow' : 'b_wait', 'b_again', 'b_back']); if (which === 2) { f.held = false; sendHome(f); } else if (which === 0) { f.held = f.held ? false : spot(f); f.follow.hold(f.held || null); } else if (which === 1) { await lines(f.B, f.k === 'e' ? ['home_1', 'home_2', 'home_3'] : ['pal_feather']); if (f.k === 'e') goal(s); } });
  }
  // ------------------------------------------------------------ the mountain: the cage above the yard
  const G = { calm: false, far: false, cry: false, up: false, key: null, open: false };
  function mountain(s, dt, still) {
    if (G.calm && !doing && away(PLACES.yard) > 40) G.calm = false; const d = away(PLACES.yard), away_ = parts.guest?.out === 'ice' /* the palace has just melted and she still says goodbye to you: she is not here yet */, cage = part('cage', (s.e === 0 || doing || G.open) && !isStanding(s, now()) && hold(d, 60, 'cage')), f = F.e; if (!cage) { if (f.mode === 'cage') drop(f); return; }
    if (s.key && !still && G.key === 0) { cage.fall?.(); note('key_drop', 'crystal'); setTimeout(() => { if (!gone && state().key) note('key_up', 'jump'); }, 4600); G.up = true; } if (!still || !s.key) G.key = s.key; if (!G.open) cage.set({ held: s.e === 0, key: s.key && !still ? 1 : 0, open: false }); cage.update(dt); carry(f); if (G.open && !chat.here && !still && !carried && !G.shows && !f.L?.F) see(dt, cage.at.x, cage.at.z, G, .2, .62); /* the cage opens: she beside you, not behind your back */ if (s.e) return;
    if (!still && !talk.on && d < 55 && f.mode === 'cage') part('song', true)?.far?.(d); // her hum, on the wind
    if (away_) { if (f.mode === 'cage') drop(f); return; } if (body(f, true) && !f.follow.on) put(f, 'cage', { yaw: -1.57, ...cage.at }, d > 25 ? 'sit' : 'idle'); if (f.mode === 'cage' && d < 45) f.B.lookAt(me.x, me.y + 1.5, me.z);
    if (d < 34 && me.y > -3) { tell('hint'); if (s.n) tell(s.n + '.hint'); } if (still) { if (!G.cry && parts.combat?.on && d < 20 && f.mode === 'cage') { G.cry = true; K.say(f.B, 'cage_fight', undefined, 40); } return; } G.cry = false;
    if (s.key) { if (!G.up && d < 26) { G.up = true; note('key_up', 'jump'); } } else if (!G.far && d < 35 && me.y < 6 && f.mode === 'cage' && !title) { G.far = true; K.say(f.B, 'cage_far', undefined, 45); }
    if (cage.near) offer('open', cage.near.at, 4, 'hand', word('b_open'), word('cage_name'), () => free(cage, f), 2.4);
  }
  let carried = false; function carry(f) { // the snow brings both of you down: you hang where the cage says, she beside you
    const q = carried && P.cage?.down; if (!q) return; p.x = p.px = q.x; p.y = p.py = q.y; p.z = p.pz = q.z; p.vx = p.vy = p.vz = 0; f.B?.place(q.x + 1.5 * q.k, q.y, q.z + .5 + .5 * q.k, -1.57);
  }
  async function free(cage, f) {
    const r = await K.call('open', { at: at() }); if (gone) return; if (!r.ok) return sorry(r); G.open = G.calm = true; f.from = { ...cage.at }; parts.guest?.goodbye?.(); K.hush(false); await Promise.race([cage.unlock(), nap(WAIT)]); if (gone || !f.B) return; await lines(f.B, ['free_1', 'free_2']); if (gone) return;
    if (land === 'peak' && me.y > 3 && !busy()) { if (cage.carry) { carried = true; await Promise.race([cage.carry(me), nap(3)]); carried = false; } if (gone) return; if (me.y > 1 || !cage.carry) await X.hop({ x: PLACES.yard.x, y: .05, z: PLACES.yard.z, yaw: p.yaw, quick: true }); f.from = { x: PLACES.yard.x + 1.5, y: 0, z: PLACES.yard.z + 1 }; } if (gone || !f.B) return; cage.set({ held: false, key: 0, open: true });
    put(f, 'follow', f.from); f.follow.start(f.from); f.from = null; chat.here = true; await along(f);
  }
  // ------------------------------------------------------------ the wood: his frost flowers, the singing stones, and the way to her (wood.js)
  const W = land === 'isles' ? createWood(K, { F, part, hold, body: f => body(f, true), drop, put, away, told, tell, sorry, stands: s => isStanding(s, now()), doing: on => { doing = on; }, fast() { X.feel?.tick?.(20); },
    offer(id, q, r, icon, label, use, d) { offer(id, q, r, icon, label, '', use, 2.4); if (near?.id === id) near.d = min(near.d, d); } }) : null;
  // ------------------------------------------------------------ the coast: home, the film, the palace of one day
  const Q = { built: false, making: false, body: 0, walls: null, melt: -1, stood: 0, said: 0, after: -1, words: 0, friend: null, own: false };
  function solid(on) { if (on === !!Q.body) return; if (on) { Q.body = K.solids.add([...P.castle.solids(), ...bridgeOf()]); Q.walls = K.solids.of(Q.body).filter(s => s.wall); Q.free = P.castle.eaves?.(cam, () => Q.own && !scene); /* castle_lens.js: the lens stays under its eaves */ if (within()) outside(); /* the palace came round you: you opened the game here, or a fight is over */ } else { K.solids.drop(Q.body); Q.free?.(); Q.body = 0; Q.walls = Q.free = null; } }
  // a friend stands in a palace of ice: it carries you too, whether it is yours or not and however far away you are when you go there (online.js sets `goes`). Nothing is counted. It stays while you are in it, so nobody ever falls out of it
  const high = o => o?.x != null && (onBridge(o.x, o.z) && o.y > -1 || inFoot(o.x, o.z) && o.y > 1), visits = n => { for (const [, f] of parts.friends?.figs || []) if (f.P?.castle?.[0] > now() && high(f.o) && (n < 70 || performance.now() - (f.goes ?? -1e9) < 3e4)) return true; return false; };
  function see(dt, X_ = H.x, Z_ = H.z, m = Q, calm = .6, side = 0) { // what happens there turns softly into the picture; whoever turns the lens himself keeps it. side: it stops so far beside it, for something close by would stand behind you; always the same side, on the other one the bars of the open cage hang before her
    if (m.turned === false || quiet < calm || cam.yaw === undefined) return; if (m.turned != null && abs(m.turned - cam.yaw) > .02) { m.turned = false; return; } let a = Math.atan2(X_ - me.x, Z_ - me.z) - cam.yaw; a -= Math.PI * 2 * round(a / (Math.PI * 2)); a -= side; cam.yaw += a * min(1, dt * 1.8); m.turned = cam.yaw;
  }
  function outside() { const q = PLACES.player; X.hop?.({ x: q.x, y: .05, z: q.z, yaw: Math.PI, quick: true }); }
  const within = () => Q.body && onBridge(me.x, me.z) && me.y > -1 || Q.body && inFoot(me.x, me.z) && (me.y > 1 || K.solids.of(Q.body).some(s => s.kind === 'box' && abs(me.x - s.x) < s.hx && abs(me.z - s.z) < s.hz && me.y < s.y - .5 && me.y + 1 > s.y - s.h));
  function noCastle() { solid(false); P.castle?.dispose(); P.castle = null; Q.built = Q.making = false; }
  async function unseen(c) { // the whole of it drawn far under the sea, so that the phone knows it before the first tower grows
    if (!c.root) return; const y = c.root.position.y; c.root.position.y = y - 400; c.time(END); c.view('film'); for (let i = 0; i < 40 && !gone && P.castle === c; i++) { await nap(.1); if (i > 3 && !look.isWaiting?.(c.root)) break; } if (gone || P.castle !== c) return; c.time(-1); c.root.position.y = y;
  }
  function palace(on) { // near you the whole of it, built in steps
    const c = P.castle ?? (on ? part('castle', true) : null); if (!c) return null; if (!on) { noCastle(); return null; }
    if (!Q.making) { Q.making = true; c.time(-1); Promise.resolve(c.build()).then(() => (isStanding(state(), now()) ? 0 : unseen(c))).then(() => { if (!gone && P.castle === c) Q.built = true; }).catch(e => { console.warn('sky: snow castle', e?.message); if (P.castle === c) { noCastle(); wait.castle = T + 15; } }); } return Q.built ? c : null;
  }
  // what of the palace is drawn goes by the lens, not by your feet (castle.js)
  const seenAs = (c, i) => (Q.body ? c.seenBy(w.camera.position, me, i) : 'out');
  function together(L, far, up) { // you arrive and it stands already: the bay and the palace are there in the same picture (until then far under the sea, so that the phone knows them)
    if (Q.shown || !L) return; const l = [L.group, far?.root].filter(Boolean); Q.n = far ? (Q.n || 0) + 1 : 0; Q.since ??= T; Q.shown = !up || T - Q.since > 8 || Q.n > 5 && !l.some(o => look.isWaiting?.(o)); for (const o of l) { o.userData.y ??= o.position.y; o.position.y = o.userData.y - (Q.shown ? 0 : 400); }
  }
  // the cinema: the painted film, after the story and at the ice screen. Its file is here long before the tap, for the film has to begin in the tap itself
  let cinema = null, cinemaT = 0; const cinema_ = async () => { if (!cinema) { const c = await kinoOf(X); if (gone || cinema) c?.dispose(); else cinema = c; } return cinema; };
  function iceScreen(s, d, still) {
    const on = s.n > 0 && !scene, S = part('screen', s.n > 0 && hold(d, 60, 'screen')); if (S && on !== !!Q.screen) { if (on) Q.screen = K.solids.add(S.solids); else { K.solids.drop(Q.screen); Q.screen = 0; } S.shown(on); } else if (!S && Q.screen) { K.solids.drop(Q.screen); Q.screen = 0; }
    if (!cinema && (S || s.e === 2 && s.b === 2) && T > cinemaT) { cinemaT = T + 15; cinema_().catch(() => {}); } if (S && on && !still && cinema && !doing) offer('cinema', { ...S.at, y: undefined }, 2, 'play', word('b_film'), word('screen'), () => cinema.open());
  }
  async function painted() { // the second film, by itself, out of the dark after the first. It came in quietly meanwhile; if it cannot come, the story goes on
    const c = await cinema_().catch(() => null); if (gone || !c) return; try { await c.open({ auto: true }); } catch (e) { console.warn('sky: painted film', e?.message); } if (!gone) tell('painted');
  }
  const dark = createCurtain({ root: X.root, audio: () => X.audio });
  function coast(s, dt, still) {
    { const c = crew(); if (c && !scene && !still && !doing && !talk.asks && !Q.hold && isStanding(s, now()) && c.fresh('snow') && c.unseen('snow') && away(PLACES.open) < 60 && free_() && c.free()) joined(s, c); }
    const up = isStanding(s, now()) && (!Q.hold || scene), d = away(H), dS = away(PLACES.shore) /* the bay and the snow */, n_ = min(d, dS) /* on the bridge you are near both ends */, o = away(PLACES.open), two = s.e === 2 && s.b === 2, L = part('land', true); part('far', true); if (up) Q.stood = s.until; const go_ = !scene && !Q.hold && Q.melt < 0 && visits(n_); Q.visit = !up && !scene && !Q.hold && Q.melt < 0 && (Q.visit ? go_ || within() : go_ && !inFoot(me.x, me.z)); const real = up || Q.visit;
    if (Q.stood && !up && Q.melt < 0) { Q.stood = 0; if (P.castle || P.far) { Q.melt = 0; if (within()) outside(); solid(false); note('melt', 'home', 5200); } }
    if (Q.melt >= 0 && Q.melt < .55 && !still && !scene && n_ < 70) see(dt); else Q.turned = null;
    const c = palace((real || two || Q.melt >= 0) && (hold(n_, 70, 'castle') || scene || go_)), far = P.far, br = part('bridge', (real || two || Q.melt >= 0) && (hold(n_, 150, 'bridge') || scene || go_)); if (br && !scene) { if (Q.melt >= 0) br.melt(clamp(Q.melt)); else br.time(real ? END + 1 : -1); br.update(dt, me); } else br?.whole();
    if (Q.melt >= 0) { Q.melt += dt / MELT; c?.melt(clamp(Q.melt)); far?.melt(clamp(Q.melt)); if (Q.melt >= 1) { Q.melt = -1; far?.show(0); far?.melt(0); noCastle(); } }
    if (c && !scene) { if (real) { c.time(END); c.lit(1); } else if (Q.melt < 0) c.time(-1); solid(real && !(still && (parts.combat?.on || parts.duel?.on))); /* only a fight takes the stairs away: whoever strokes a friend on them stays standing */ const i = real && Q.body ? c.inside(me.x, me.y, me.z) : 0; c.view(seenAs(c, i)); if (i > .5 && !still && !talk.on && !tea?.busy) part('song', true)?.far?.(hypot(me.x - H.x, me.z - H.z), 'box'); /* a music box in the hall */ }
    if (far && !scene && Q.melt < 0) { const g = up ? null : friend(); far.time(END); far.lit(1); far.vista?.(d); Q.real = c && !(Q.real > 4) ? (look.isWaiting?.(c.root) ? 0 : (Q.real || 0) + 1) : c ? Q.real : 0; far.show(real ? (Q.shown && Q.real > 4 ? 0 : 1) /* until the near one is really drawn */ : g ? max(.12, clamp((d - 30) / 14)) : 0); heard(g, dS); } far?.update?.(dt);
    L?.set({ stage: Q.melt >= 0 ? 'melt' : real ? 'castle' : 'bare', k: Q.melt >= 0 ? clamp(Q.melt) : 1 }); L?.grown?.(real || Q.melt >= 0 ? c ? c.grown() : P.far?.calls ? 61 : 0 : 0); L?.glow(two && !up ? .8 : .16); L?.update(dt); iceScreen(s, dS, still); P.screen?.update(dt); if (L?.prints) for (const f of [F.e, F.b]) if (f.B && f.mode && dS < 60) { const q = f.B.root.position; L.prints(f.k === 'e' ? 'eira' : 'pal', q.x, q.z, f.B.root.rotation.y, dt); } together(L, far, up); teaRoom(up && !!c && !!Q.body && !scene && d < 24 + (tea ? 10 : 0), dt); if (scene) return;
    for (const f of [F.e, F.b]) if (s[f.k] === 2) { if (f.k === 'e') { if (up) homeward(f, dt, still); else { halt(); Q.by = 0; } } lives(f, s, up, c, min(o, d)); } else if (f.B && (f.mode === 'palace' || f.mode === 'home') && !(f.k === 'e' && arms.fades(dt))) drop(f); /* gone with the ice */ if (still) return;
    if (dS < 40 && s.e && !told('home')) tell('home'); const at_ = q => ({ ...q, y: undefined }), n = P.land?.figures?.tove, tv = PLACES.tove; if (!up && s.e < 2 && away(tv) < 3) offer('tove', at_(tv), 3, 'person', X.t('tl.talk'), '', async () => { tell('hint'); await talk.say(n?.P ?? voiceAt(tv), WORDS.hint_tove); });
    for (const f of [F.e, F.b]) if (s[f.k] === 1 && o < 12 && f.B && !f.L?.F && !f.home && !doing && !title && !talk.asks) if (f.arms) parts.carry?.drop?.(); /* home: on her own feet */ else arrive(f);
    if (up) { tea?.offer(offer); { const c = crew(), due = !!c?.unseen('snow'); if (due && !Q.told && n_ < 70) { Q.told = true; ui.say(c.waits, { icon: 'play', ms: 5200 }); } offer('replay', at_(due ? PLACES.open : PLACES.lantern), due ? 8 : 2.6, due ? 'play' : 'note', due ? c.film : word('b_replay'), '', async () => { await again(due); if (due) c.saw('snow'); }); } if (Q.after >= 0) after(dt); }
    else if (two && !talk.asks && Q.built) { if (o < 8 && Q.said < 1 && !talk.on) { Q.said = 1; lines(F.e.B, told(s.n + '.both') ? ['both_2'] : ['both_1', 'both_2']); tell(s.n + '.both'); } if (o < 12 && (Q.load = (Q.load ?? 0) - dt) <= 0) { Q.load = 20; part('song', true) ? P.song.load?.() : Q.load = .5; } if (!Q.hold) { offer('rise', at_(PLACES.open), 8, 'note', word('b_rise'), who(), rise); if (near?.id === 'rise') near.d = Math.min(near.d, 1); /* a friend close beside you is not nearer than her song */ } }
    for (const f of [F.e, F.b]) if (s[f.k] === 2 && f.mode === 'home' && f.B && !(f.k === 'e' && (f.arms || arms.going)) && !(two && !up)) offer('home_' + f.k, f.B.root.position, 2.4, 'person', X.t('tl.talk'), f.k === 'e' ? who() : '', () => atHome(f, up));
  }
  // ------------------------------------------------------------ the tea table in the hall (tea.js): there while the palace stands and you are near
  let tea = null, teaT = 0, teaC = false;
  const takes = k => { // she, or he, comes to the table: from her place at the door, or from beside you when she walks along
    const g = parts.guest; if (k === 'e' && g?.out === 'ice') return g.ready && g.hold(true) ? { B: g.figure, guest: true, there: () => parts.guest?.out === 'ice' && g.figure?.id === 'ice', give: () => g.hold(false) } : null;
    const f = F[k], B = f.B; if (!B || f.mode !== 'palace' || k === 'e' && (Q.by || Q.in < 1 || f.arms)) return null; if (k === 'e') arms.stop(); f.mode = 'tea'; return { B, there: () => f.B === B && f.mode === 'tea', give: () => { if (f.mode === 'tea') f.mode = ''; } };
  };
  function teaRoom(on, dt) {
    if (!on) { if (tea) { tea.dispose(); tea = null; } return; } if (!tea) { if (!teaC && T > teaT) { teaC = true; import('./tea.js').then(m => { if (!gone && Q.body && !scene) tea = m.createTea(K, { point: n => P.castle?.point(n), take: takes, song: () => part('song', true) }); }).catch(e => { console.warn('sky: snow tea', e?.message); teaT = T + 15; }).finally(() => { teaC = false; }); } return; }
    tea.update(dt);
  }
  const voiceAt = q => ({ on: true, x: q.x, y: q.y, z: q.z, at: () => ({ x: q.x, y: q.y + 1.6, z: q.z }) });
  function lives(f, s, up, c, o) { // who waits, or is at home in the palace
    if (f.mode === 'tea' && f.B && up) return; /* at the tea table: tea.js leads */
    if (up && f.k === 'e' && parts.guest?.out === 'ice') { if (f.B) drop(f); return; } if (f.k === 'e' && f.arms || up && !c && o < 60) return; if (!body(f, o < 60 + (f.B ? FARTHER : 0) || f.k === 'e' && arms.on)) return; const mode = up ? 'palace' : 'home', q = up ? f.k === 'e' && Q.by ? BESIDE : c?.point(f.k === 'e' ? 'eira' : 'pal') : f.k === 'e' ? PLACES.eira : PLACES.pal; if (!q) return;
    if (f.mode !== mode) { const came = f.k === 'e' && f.mode === 'follow' && away(spot(f)) < 9; put(f, mode, came ? null : q, null); f.mode = mode; if (came) arms.stay(); /* she has just come home with you: she walks to her place herself */ rags(f, !up); f.B.sad?.(0); if (f.k === 'e' && Q.in === 0) f.B.fade(0); } if (f.k === 'e' && arms.going) return; if (Q.in < 1 && f.k === 'e' && !Q.by) f.B.fade(Q.in = min(1, Q.in + .04)); if (f.k === 'e' && Q.go && away(Q.go.b) > 3.5) f.B.lookAt(null); /* she looks where she goes */ else if (o < 24) f.B.lookAt(me.x, me.y + 1.4, me.z); if (up && !(f.k === 'e' && Q.go)) /* on her way home there is no button: the lens would turn after her (reach.js) */ offer('in_' + f.k, f.k === 'e' && arms.on ? f.B.root.position : q, 2.4, 'person', X.t('tl.talk'), f.k === 'e' ? word('name') : '', () => f.k === 'b' ? films(f.B) : K.say(f.B, ['after_1', 'after_tea', 'after_2'][Q.words++ % 3]));
  }
  async function arrive(f) { // the salt, the snow: she is home
    f.home = true; const r = await K.call('home', { who: f.k, at: at() }); if (gone) return; if (!r.ok) { setTimeout(() => { f.home = false; }, 4000); return; } f.home = false; f.spent = 0; if (f.k === 'e' && f.B) { await K.say(f.B, 'at_home_1'); if (!gone && f.B) await atHome(f, false); }
  }
  async function atHome(f, up) {
    const s = state(); if (up) return K.say(f.B, 'after_1'); if (f.k === 'b') { const yes = await K.ask(f.B, 'pal_pop', ['b_walk', 'b_again']); if (yes) await walk(f); return; } if (s.b === 2) return K.say(f.B, 'at_home_b'); await lines(f.B, ['at_home_2', 'at_home_3']); if (gone) return; tell('pal'); note('pal_goal', 'paw', 5200); if (!f.B || away(PLACES.eira) > 6) return; if (Q.asked) { if (await K.ask(f.B, 'at_home_2', ['b_walk', 'b_again'])) await walk(f); } Q.asked = true;
  }
  async function walk(f) { const from = f.B?.root.position; f.from = from && { x: from.x, y: from.y, z: from.z }; const r = await K.call('walk', { who: f.k }); if (!r.ok) return sorry(r); f.home = true; f.held = false; const t = setInterval(() => { if (gone || away(PLACES.open) > 20) { f.home = false; clearInterval(t); } }, 1000); } // so that home is not at once under your feet again
  // ------------------------------------------------------------ the song: first everything ready, then the service, then the film
  const free_ = () => !busy() && !scene && !gone && !parts.touch?.on && !parts.arena?.on && !(p.dead > 0);
  async function rise() { // the tap; the dark; the service; the film in the game, the painted film, the flight
    cinema?.touch?.(); /* in the tap itself */ const night = dark.close(); let r;
    try {
      const song = await ready(); await night; if (Q.hold || !free_() || !Q.built) return; Q.hold = true; /* her palace waits for her song */
      r = await K.call('rise', { at: at() }); if (gone) return; if (!r.ok) return note('try_again', 'note'); if (r.again && crew()?.unseen('snow')) { Q.hold = false; return; } /* your friend was a moment earlier: coast() begins it */ if (free_() && await show(true, song, crew()?.start(r.snow?.base, PLACES.open)) === 'end') save.tell('qu.snow.end'); /* the film said it already: no card after it */
    } finally { Q.hold = false; lights(); } if (gone) return; if (r.gave) ui.say(Object.entries(r.gave).filter(([, n]) => n > 0).map(([k, n]) => (k === 'crystals' ? '+' + n : '')).join('') || '+', { icon: 'crystal', ms: 3400 }); if (r.page) { await nap(3.6); if (!gone) ui.say(X.t('tl.page'), { icon: 'book', ms: 4200 }); }
  }
  const lights = () => { cinema?.lift?.(); dark.open(); }; // whatever happened: the dark never stays
  async function again(both) { // seen before: nothing is asked of the service, nothing is given
    const night = dark.close(); try { const song = await ready(); await night; if (free_()) await show(both, song); } finally { lights(); }
  }
  async function joined(s, c) { // a friend of your party let it rise and you are here: the same film at the same moment. In a fight or another game it waits (coast: See the film)
    Q.hold = true; cinema?.touch?.(); const night = dark.close(); try { const song = await ready(); await night; if (!free_() || !Q.built) return; const how = await show(true, song, c.start(s.base, PLACES.open)); if (how) c.saw('snow'); if (how === 'end') save.tell('qu.snow.end'); } catch (e) { console.warn('sky: snow together', e?.message); } finally { Q.hold = false; lights(); }
  }
  async function films(B) { // your wish to Tuantuan, while the palace stands
    if (await K.ask(B, 'after_slide', ['b_films', 'b_later']) !== true || gone) return; let seen = null; const n = await K.ask(B, 'pal_films', ['b_rises', 'b_painted', 'b_both'], i => { if (i === 1) seen = cinema?.open(); else if (i === 2) cinema?.touch?.(); }); /* in the tap */ if (gone || n === null) return; if (n === 1) return seen; return again(n === 2);
  }
  async function ready() { const f = part('song', true); for (let i = 0; i < 80 && !gone && !(Q.built && P.song && F.e.B && F.b.B); i++) { part('song', true); await nap(.1); } await Promise.race([Promise.resolve(P.song?.load()).catch(() => false), nap(WAIT)]); return P.song ?? f; }
  async function show(both, song, at = 0) { // in the dark: the film in the game, with both the painted one after it, and then once round the palace
    if (!free_() || !Q.built || !song || !F.e.B || !F.b.B) return; const { createFilm, LAST } = await filmOf(); if (!free_()) return; talk.stop(); let_(F.e); arms.stop();
    const how = await X.show(async () => {
      scene = true; parts.ride?.stop?.(); parts.pack?.aside?.(); /* nobody else in the lens */ halt(); solid(false); outside(); for (const f of [F.e, F.b]) { f.mode = 'film'; f.follow.stop(); f.B.fade(1); } rags(F.e, true); K.hush(true); X.feel?.tick?.(20); if (both) cinema_().then(c => c?.fetch?.()).catch(() => {});
      film = createFilm(K, { castle: P.castle, far: P.far?.rough ? null : P.far, land: P.land, eira: F.e.B, pal: F.b.B, cover: F.e.cover, song, bridge: P.bridge });
      try {
        const r = await film.play({ at, until: LAST, begin: () => dark.open(FADE.in), close: s => dark.close(s) }) || 'end'; if (!scene || gone) return r; await dark.close(.1); film?.dispose(); film = null; K.night(0); if (both) { await nap(FADE.dark); await painted(); } if (scene && !gone) await fly(song); return r;
      } finally { done(); }
    }, END + 60); if (!gone && !scene) { outside(); if (how) beside(); } /* the last picture of the film: you before her palace, and so it goes on (during a film nobody can be put elsewhere) */ return how;
  }
  // after it she stands beside you, says her word, and walks home to her door: when you walk on, or after a while by herself. She only fades where you are too far to see it
  const BESIDE = { x: PLACES.player.x + 1.25, y: PLACES.player.y, z: PLACES.player.z - .5, yaw: -1.2 };
  async function beside() { Q.by = 1; Q.stay = 0; await nap(1.1); if (!gone && !scene && !talk.on && Q.by && F.e.mode === 'palace' && F.e.B && away(BESIDE) < 4) { Q.words = 1; K.say(F.e.B, 'after_1'); } }
  function halt() { Q.go?.dispose(); Q.go = null; }
  function homeward(f, dt, still) {
    if (!Q.by || !f.B || f.mode !== 'palace') return; if (Q.by === 1) { const d = away(Q.go?.b ?? BESIDE); if (d > FAR) Q.by = .99; else if (still || !Q.body) return; /* a fight: the stairs are not there now */ else if (Q.go) { if (Q.go.update(dt, talk.on && d < 3)) { halt(); Q.by = 0; Q.in = 1; } return; } else { Q.stay += dt; if (!talk.on && (d > 3 || Q.stay > 9)) Q.go = createHomeWalk(K, f.B, P.castle.point('eira')); return; } }
    Q.by = max(0, Q.by - dt * 2.5); f.B.fade(Q.by); if (!Q.by) { halt(); f.mode = ''; Q.in = 0; }
  }
  async function fly(song) { // the film is over or skipped: once round the finished palace (flight.js)
    rags(F.e, false); let m; try { m = await import('./flight.js'); } catch { return; } if (!scene || gone || !P.castle?.root) return; film = m.createFlight(K, { castle: P.castle, far: P.far, song }); const over = film.play(); /* it is dark itself until all of it stands there */ lights(); await over;
  }
  function done() { if (!scene) return; const f = film; film = null; f?.dispose(); P.song?.free?.(); K.night(0); K.hush(false); scene = false; if (gone) return; for (const f of [F.e, F.b]) f.mode = ''; rags(F.e, false); Q.after = 0; }
  function after(dt) { if (cinema?.on) return; Q.after += dt; if (Q.after > 5 && !talk.on) { Q.after = -1; note('after_2', 'home', 5200); } }
  // ------------------------------------------------------------ a friend has one: from far, and his song on the wind
  function friend() { let b = null; const t = now(); for (const [, f] of parts.friends?.figs || []) { const z = f.P?.castle; if (z && z[0] > t && (!b || z[0] > b.z[0])) b = { z, name: f.P.name }; } if (b && Q.friend !== b.name) { Q.friend = b.name; note('friend', 'home', 4200, b); } return b; }
  function heard(g, d) { const t = g ? (now() - g.z[1]) / 1000 : END, on = t >= 0 && t < END - 1; if (on && d < 90) part('song', true)?.far?.(d, 'friend', t); }

  function dip(dt) {
    // you fell into the bay: a splash, a moment in the cold water, and you stand on the shore again; from the long bridge: on the bridge, where you fell. No cloud, nothing lost
    const far_ = nearIt(p.x, p.z) && (Q.body || !wet(p.x, p.z)); if (scene || !(p.y < LEVEL + .3) || !(far_ || Q.dip > 0 || wet(p.x, p.z))) { Q.dip = 0; return; } if (!Q.dip) { Q.dip = .55; w.fx?.burst?.('splash', p.x, LEVEL - .2, p.z); X.audio?.play?.('splash'); X.feel?.tick?.(20); parts.ride?.stop?.(); }
    p.y = p.py = LEVEL - .75 + .1 * Math.sin(Q.dip * 9); p.vx = p.vy = p.vz = 0; if ((Q.dip -= dt) > 0) return; Q.dip = 0; if (far_) { if (!Q.body) return outside(); const q = backTo(p.x, p.z); return X.hop?.({ ...q, y: q.y + .05, quick: true }); }
    const a = max(LAND.from + .28, min(LAND.to - .1, Math.atan2(p.x - BAY.x, p.z - BAY.z))), r = shore(a) + 1.6, x = BAY.x + Math.sin(a) * r, z = BAY.z + Math.cos(a) * r; X.hop?.({ x, y: C.ground(x, z) + .05, z, yaw: p.yaw, quick: true });
  }
  function lens(dt) { // between the walls of ice
    if (Q.iced !== Q.body) { Q.iced = Q.body; ICE.k = 0; } if (Q.body && ICE.k < 1.4) iceComes(dt, H, createNav(C).bodies); // the ice comes to where it stands: whoever is in it is put aside softly
    const on = land === 'skerry' && Q.body && !scene, i = on ? P.castle.inside(me.x, me.y, me.z) : 0, by = on && hypot(me.x - H.x, me.z - H.z) < (Q.own ? 33 : 30); /* the lens knows the walls as soon as you are near and until you are far away: to let go of them at the door made it leap metres in one picture */ if (by || Q.own || indoors > .01) { indoors += (i - indoors) * min(1, dt * 4); if (indoors < .02 && !i) indoors = 0; if (!indoors && !by) { cam.indoors = 0; if (cam.walls === Q.held) cam.walls = null; Q.own = false; } else { cam.indoors = indoors; cam.walls = Q.held = Q.walls; Q.own = true; } }
    view = tea?.view ? tea.view : i > .5 ? { dist: 3, up: 1.5 } : Q.melt >= 0 && Q.melt < .55 && Q.turned ? { dist: 13, up: 2.4, look: 6 * clamp((.55 - Q.melt) * 5) } : /* step back and look up: it melts from the top down */ land === 'peak' && !busy() && P.cage?.view || (land === 'peak' && state().key && !busy() && me.y > 1 && away(PLACES.yard) < 17 ? { dist: 7, up: 2.2 } : null);
  }
  function sky() { const k = land === 'peak' && P.cage && !scene && !busy() ? P.cage.sky || 0 : 0; if (k || Q.sky) { cam.sky = k; Q.sky = k > 0; } } // from the road the lens looks up at her
  return {
    get stands() { return !!(Q.shown && P.far?.calls || Q.body); }, /* the palace is in the picture */ get near() { return near; }, get asks() { return talk.asks || !!cinema?.on; }, get cinema() { return cinema; }, get tea() { return tea; }, get view() { return W?.view || view; }, get run() { return scene || !!W?.on || land === 'skerry' && (onShore(me.x, me.z) || inFoot(me.x, me.z) || Q.body && onBridge(me.x, me.z, 1)) || land === 'peak' && state().key === 1 && away(PLACES.yard) < 18; }, get hands() { return !!scene || !!W?.on || !!tea?.busy || land === 'peak' && state().key === 1 && away(PLACES.yard) < 18; }, /* no hands free for somebody in your arms */ get free() { return arms.free; }, get arms() { return arms; }, get her() { return !!F.e.B && F.e.mode !== 'cage'; }, get level() { return Q.body ? me.y : 0; }, get film() { return film; }, step: k => (k === 'cage' ? P.cage?.goal ?? null : null), /* the next thing to jump to */ get scene() { return scene; }, get calm() { return G.calm; }, get parts() { return P; }, get wood() { return W; }, get figures() { return F; }, get solids() { return [...bodies.values()].flat(); }, K, places: PLACES,
    fell() { G.key ??= 0; P.cage?.swing?.(1); }, stop() { talk.stop(); W?.stop(); film?.skip(); done(); lights(); },
    update(dt) {
      if (gone) return; T += dt; near = null; quiet = hypot(me.vx, me.vz) > .5 ? 0 : quiet + dt; const s = state(), still = !scene && busy(); named(dt); talk.update(dt); if (fought && !still && within()) outside(); fought = still && !!parts.combat?.on;
      if (land !== 'skerry' || s.e === 1 || !s.e && led(F.e, s)) follows(F.e, s, dt, still || scene); if (land !== 'skerry' || s.b === 1 || !s.b && led(F.b, s)) follows(F.b, s, dt, still || scene); if (land === 'peak') mountain(s, dt, still); else if (W) W.update(s, dt, still); else if (land === 'skerry') coast(s, dt, still);
      if (!scene) arms.update(dt, still); if (!scene) for (const f of [F.e, F.b]) { if (f.B && f.mode === 'follow') f.follow.update(dt); if (f.k === 'b' && f.B) f.B.quiet = !!(talk.on || talk.asks || doing || W?.on); if (f.B && !f.mode && !doing && !f.coming && !f.lent && !G.shows && !(land === 'isles' && s.b === 0)) drop(f); }
      bare(dt); for (const f of [F.e, F.b]) { f.B?.update(dt); f.cover?.update(dt); } { const full = hands.full(dt); if (hands.begins && talk.on && !talk.asks) talk.hush(); memories(F.e, s, dt, still || scene || full || !!W?.on); pointing(F.e, s, dt, still || scene || full || !!W?.on); } if (!still && !scene && !doing && !talk.asks) { company(F.e, s); company(F.b, s); } if (doing || talk.asks || scene || still) near = null; film?.update?.(dt); lens(dt); sky(); if (land === 'skerry' && !still) dip(dt);
    },
    late(dt) { if (gone) return; film?.late?.(dt); P.castle?.update(dt); }, // after the camera has moved: what looks away from it is not drawn
    dispose() { if (gone) return; tea?.dispose(); dark.dispose(); cinema?.dispose(); if (Q.sky) cam.sky = 0; for (const f of [F.e, F.b]) if (state()[f.k] === 1) count(f); film?.dispose(); if (scene) { K.night(0); K.hush(false); scene = false; } gone = true; W?.dispose(); talk.dispose(); for (const f of [F.e, F.b]) drop(f); for (const k in P) { P[k]?.dispose(); P[k] = null; } for (const id of [...bodies.keys()]) K.solids.drop(id); tea = null; if (Q.own) { cam.indoors = 0; cam.walls = null; } Q.free?.(); },
  };
}

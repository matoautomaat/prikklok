// WOLKENTUIN, the lands: what lives on Ebbstone Coast. Net menders at the wharf, gulls, footprints, and on the flat shore a row of rocks that breathes:
// Skerrok, asleep. The fight itself is combat/ (lair.js, integration.js); it borrows the body from here through `lair`, the same way as at Bellwater Reach.
// Kept in save.told: sk.prints, sk.breath (heard and seen once).
import { AGAIN } from '../combat/lair.js'; // seconds until a beaten one is there again
import { restOf } from '../combat/giant_rest.js';
import { DEN, PRINTS } from '../places/skerry.js';
import { build } from './skerry/build.js';
import { press } from './skerry/rim.js';
import { createNorthSea } from './skerry/northsea.js'; // the open water behind the palace of ice
import { createTide } from './skerry/tide.js'; // the sea that opens and shuts the ways to the Ebb Rocks
import { createHear } from './skerry/sound.js'; // what each region sounds like
import { repose } from '../combat/entrance_lands.js'; // ENTRANCE: how it sleeps
import { createFolk } from './folk.js';
import { TALES_ON } from './habitat/ground.js';
import { snowClue } from './rules/snow.js';
import { WORDS } from './snow/texts.js';
import { clueOf } from './rules/tales.js'; // the second time you ask, they let something slip
import { afar, carrier, restful } from './cells.js';
import { createBeach } from './beach.js'; // Coral Beach
import { createDuelHome } from './skerry/duel.js'; // DUEL: the Mirror Court and who practises there
const { sin, cos, hypot, atan2, min, max } = Math, ID = 'skerrok', CREW = [[160.8, 28.6, 1.3], [179.9, 37, -2.6]];
const BODY = [[2.9, 1.7], [0, 2.7], [-3, 2.7], [-5.8, 1.9], [-8.4, 1.3]]; // metres along it from its middle, and how broad it is there: nobody walks through a sleeping one
export function createSkerry(X) {
  const { C, w, p, ui, t, save, store } = X, me = X.me, g = C.guards[0], told = k => !!save.told('sk.' + k), tell = k => save.tell('sk.' + k), crowd = () => X.crowd?.() || X.beasts || null, clock = () => performance.now() / 1000;
  const turtle = carrier(w, 'turtle', { slow: true }), north = createNorthSea({ C, w }), tide = createTide(X); // the turtle lighter on a weak phone
  const L = build({ C, w }), sands = createBeach(X), play = (n, o) => (X.sound?.has?.(n) ? X.sound.play(n, o) : X.audio?.play?.('check', o)), at = (vol, reach = 40) => ({ vol, at: [DEN.x, 1.5, DEN.z], reach });
  const hear = createHear(X, () => state === 'sleep' && !fighting && away <= T); let pier = true, rim = null; // the rim of the great turtle, pressed down as soon as it is there
  let gone = false, near = null, T = 0, S = null, fighting = false, lent = false, away = restOf(ID, store?.now?.() ?? Date.now()), state = 'sleep', next = 0, F = null, crew = [], call = null, breath = 2;
  const lay = () => S.place(DEN.x, DEN.y, DEN.z, g.yaw);
  let plain = null;
  function beast(dt) {
    const d = hypot(me.x - DEN.x, me.z - DEN.z), K = crowd();
    if (!S && K && d < 78 && (away <= T || lent)) { S = K.make(ID, 1, {}); lay(); w.scene.add(S.root); state = 'sleep'; next = 0; S.fade(0); S.in = 0; }
    if (!S || fighting) return;
    if (d > 96 && !lent) { plain?.(); plain = null; S.root.removeFromParent(); K.free(S); S = null; return; }
    S.root.visible = !lent && away <= T; if (away > T) return;
    if (S.body && !plain) plain = afar(S, () => (fighting || lent || state !== 'sleep' ? 0 : restful(hypot(me.x - DEN.x, me.z - DEN.z) - 5))); // it is long: 5 m more
    if (S.in < 1 && S.body) { S.in = min(1, S.in + dt * 1.6); S.fade(S.in); }
    if (state === 'sleep') { if (S.body && T > next && S.what !== 'repose' && S.what !== 'enter') { next = T + 1; repose(S, ID); } S.lookAt(null).mood('closed'); if ((breath -= dt) < 0) { breath = 6.4; if (d < 34) play('shorebreath', at(.55)); if (d < 27 && !told('breath')) { tell('breath'); ui.say(t('sk.breath'), { icon: 'breeze', ms: 3000 }); } } }
    else { S.lookAt(me.x, me.y + 1.4, me.z); const a = atan2(me.x - DEN.x, me.z - DEN.z), y = S.root.rotation.y, q = atan2(sin(a - y), cos(a - y)); S.place(DEN.x, DEN.y, DEN.z, y + max(-.6 * dt, min(.6 * dt, q))); S.walk(0, Math.abs(q) > .12 ? .3 : 0); }
    if (!p.rail && d < 14 && me.y < 3 && !X.parts?.combat?.on /* not in a fight with another: the service knows no push */) { const y = S.root.rotation.y; for (const [k, r] of BODY) { const x = me.x - DEN.x - sin(y) * k, z = me.z - DEN.z - cos(y) * k, e = hypot(x, z); if (e < r && e > .01) { const u = min(r - e, 6 * dt); p.x += x / e * u; p.z += z / e * u; } } }
  }
  const calm = () => { state = 'sleep'; next = 0; if (S) { S.stop(); S.glow(0).walk(0); lay(); } };
  const LAIR = {
    realtime: null, bowed: () => false, lend(id, on) { lent = !!on; }, lent: () => (S?.body && lent && !fighting && !gone && (away > T || S.in >= 1) ? S : null), /* TOGETHER: to join in with */ body: () => (S?.body && !lent && away <= T && !gone && S.in >= 1 ? S : null), awake: () => !fighting && !!S?.body && away <= T, fresh: () => false,
    heard(id) { call ||= { at: -1e9, ok: false, on: false }; const n = clock(); if (call.ok && n - call.at < 1500 || call.on || n - call.at < 4) return call.ok; call.at = n; call.on = true; Promise.resolve(store?.do?.('lair', { id })).then(() => { call.ok = true; }, () => { call.ok = false; }).finally(() => { call.on = false; }); return call.ok; },
    notice() { if (!S) return; state = 'alert'; S.do('alert'); S.mood('keen').glow(.4); play('roar', { ...at(.6), pitch: .6 }); play('quake', at(.5)); X.fx?.burst?.('dust', DEN.x, .4, DEN.z); }, calm() { calm(); },
    take() { fighting = true; lent = false; near = null; S.in = 1; S.fade(1); S.root.visible = true; S.stop(); return S; }, back() { fighting = false; if (!gone) { S?.fade(1); calm(); } },
    won(id, r) { fighting = false; away = T + (r ? AGAIN : 60); if (gone) return; calm(); if (S) { S.fade(0); S.in = 0; } if (!r) return ui.say(t('sk.later'), { icon: 'offline', ms: 3600 }); ui.say(t('sk.won', { n: r.core || 0 }), { icon: 'crystal', ms: 4200 }); },
  };
  const sivarre = createDuelHome(X), of = id => (id === 'sivarre' ? sivarre.lair : LAIR), BOTH = { realtime: null, free: id => of(id).free?.(id) }; for (const k of ['bowed', 'lend', 'lent', 'guest', 'body', 'awake', 'fresh', 'heard', 'notice', 'calm', 'take', 'back', 'won']) BOTH[k] = (id, ...q) => of(id)[k](id, ...q); // DUEL: two live on this coast
  const ready = createFolk({ w, look: w.look, kinds: ['visitor'] }).then(f => { if (gone) return f.dispose(); F = f; crew = CREW.map(([x, z, yaw], i) => { const a = f.make('visitor', { variant: 7 + i * 4 }); a.set(x, C.ground(x, z), z, yaw); return { a, x, z, yaw }; }); }, () => {});
  function folk(dt) { if (!F || hypot(me.x - C.start.x, me.z - C.start.z) > 45) return; for (const c of crew) { if (hypot(me.x - c.x, me.z - c.z) < 5) c.a.look(me.x, me.y + 1.5, me.z); else c.a.look(c.x + sin(c.yaw) * 3, C.ground(c.x, c.z) + 1, c.z + cos(c.yaw) * 3); } F.update(dt); }
  let asked = 0; const tea = () => X.parts?.snow?.tea ?? null; /* the table in the palace of ice (snow/tea.js): you sit there as at any table */
  function offers() {
    if (!told('prints') && hypot(me.x - PRINTS[2][0], me.z - PRINTS[2][1]) < 4.5) { tell('prints'); ui.say(t('sk.prints'), { icon: 'paw', ms: 3400 }); }
    near = null; if (fighting || !p.ground) return;
    for (const c of crew) { const e = hypot(me.x - c.x, me.z - c.z); if (e < 2.6 && (!near || e < near.d)) near = { id: 'crew', d: e, x: c.x, z: c.z, icon: 'person', label: t('sk.talk'), name: t('sk.crewname'), use() { c.a.play?.('wave', { once: true }); const l = TALES_ON ? [...(snowClue(store?.state.tales?.snow, store?.now() ?? 0) === 'cage' ? [WORDS.hint_nets] : []), ...clueOf('skerry', store?.state.tales)] : [], n = asked++; if (l[0] === WORDS.hint_nets) store && X.save?.tell('sn.hint'); ui.say(l.length && n % 2 ? t.of(l[(n >> 1) % l.length]) : t(c === crew[0] ? 'sk.crew' : 'sk.crew2'), { icon: 'person', ms: 3800 }); } }; }
  }
  return {
    later: () => { L.see(me); return [north.o, ...L.root.children].filter(o => !o.visible); }, /* world.js: warm */ lair: BOTH, /* DUEL */ duel: sivarre, L, tide, get stag() { return S; }, get locals() { return crew.map((c, i) => ({ key: 'crew.' + i, a: c.a, c, own: true, tags: 'busy', place: 'crew' })); } /* echo/small/who.js */, get near() { return tea()?.near || near || sands.near; }, get busy() { return sands.busy || !!tea()?.busy; }, get view() { return sivarre.view /* DUEL */ || sands.view; }, get word() { return tea()?.word || sands.word; }, get doing() { return tea()?.word || ''; } /* what a friend hears while you sit: main.js asks this first */, get pace() { return sands.pace; }, get games() { return sands.games; }, sands, mate: (F, V, dt) => { tide.mate(F); sands.mate?.(F, V, dt); tea()?.mate(F, V, dt); }, first: () => ready, where: k => (k === 'shore' ? { ...g.stand } : C.start),
    update(dt) { T += dt; { const c = w.camera.position, v = !(c.z < -150 && c.y < 14); if (v !== pier) { pier = v; for (const o of w.scene.children) if (o.name === 'lt_jetty') o.visible = v; } } /* from the north the cliff hides the wharf */ rim ||= press(w.scene, C.turtle, C.solids[0]); if (rim) turtle.update(); north.update(dt, me); tide.update(dt); L.air.asleep = state === 'sleep' && !fighting && away <= T; L.update(dt, me); hear.update(dt); sands.update(dt, fighting); sivarre.update(dt); /* DUEL */ folk(dt); beast(dt); offers(); },
    pose(at, X) { sands.pose(at, X); tea()?.pose(at, X); }, hands(r) { sands.hands(r); tea()?.hands(r); }, stop() { sands.stop(); tea()?.stop(); }, dispose() { gone = true; sivarre.dispose(); /* DUEL */ turtle.dispose(); north.dispose(); tide.dispose(); rim?.(); hear.dispose(); sands.dispose(); F?.dispose?.(); if (S) { plain?.(); S.root.removeFromParent(); crowd()?.free?.(S); S = null; } L.dispose(); },
  };
}

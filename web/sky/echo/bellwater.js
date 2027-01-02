// WOLKENTUIN, the lands: what lives in Bellwater Reach. The crew hoists the sail, a bell rings behind the cliffs, the reeds part, birds leave the grove,
// the chime opens the lift, and at the top Bellhart drinks with one ear on you. The fight itself is combat/ (lair.js, integration.js); it borrows the body
// from here through `lair`, the same way as on the dark mountain (echo/peak.js). main.js calls this as echo/resto.js.
// Kept in save.told: bw.lift (the chime has rung), bw.bell, bw.tracks (heard and seen once), bw.won (the ways home were told).
import { AGAIN } from '../combat/lair.js'; // seconds until a beaten one is there again
import { restOf } from '../combat/giant_rest.js';
import { BELLS, GROVE, LIFT, POOL, STAG, TRACKS } from '../places/bellwater.js';
import { build } from './bellwater/build.js';
import { createBells } from './beasts/bellhart_bells.js';
import { createThroat } from './beasts/croaker_throat.js';
import { createBristles } from './beasts/plough_bristles.js';
import { afar, carrier, restful } from './cells.js';
import { createWild } from './bellwater/wilds.js';
import { createSpire } from './bellwater/spire.js';
import { createFolk } from './folk.js';
import { createBoat } from './bellwater/boat.js'; // the reed boat on the river
import { createHotpot } from './hotpot.js'; // HOTPOT: The Dancing Ladle on the east bank
import { createPeople } from './bellwater/people.js'; // who lives in the village, at the lakes and with the flock
import { repose } from '../combat/entrance_lands.js'; // ENTRANCE: how it sleeps
import { TALES_ON } from './habitat/ground.js';
import { clueOf } from './rules/tales.js'; // the second time you ask, they let something slip
import { withSkyrace } from './skyrace/live.js'; // the ring race over this valley
const { PI, sin, cos, hypot, atan2, min, max, abs, random } = Math, ID = 'bellhart', CREW = [[-4.6, 47.2, -2.2], [-8.6, 47.4, 2.2]];
export function createBellwater(X) {
  const { C, w, p, ui, t, save, store } = X, me = X.me, g = C.guards[0], told = k => !!save.told('bw.' + k), tell = k => save.tell('bw.' + k), crowd = () => X.crowd?.() || X.beasts || null, clock = () => performance.now() / 1000;
  const L = build({ C, w, lang: t.lang }), play = (n, o) => (X.sound?.has?.(n) ? X.sound.play(n, o) : X.audio?.play?.('check', o)), at = (vol, reach = 60) => ({ vol, at: [STAG.x, BELLS + 6, STAG.z], reach });
  let gone = false, near = null, T = 0, S = null, fighting = false, lent = false, away = restOf(ID, store?.now?.() ?? Date.now()), state = 'wait', look = 0, F = null, crew = [], people = null, heard = false, call = null, birds = 0, ringing = 6;
  C.risen = told('lift'); C.late?.(); // SPIRE: its road, now that the picture is there
  // ------------------------------------------------------------ the stag: only there when you are not far, so its pack is fetched on the way up
  let plain = null; const turtle = carrier(w, 'turtle', { slow: true }), boat = createBoat({ C, w, me, p, play });
  function stag(dt) {
    const d = hypot(me.x - STAG.x, me.z - STAG.z), K = crowd();
    if (!S && K && d < 74 && (away <= T || lent)) { S = K.make(ID, 1, {}); S.place(STAG.x, STAG.y, STAG.z, PI); S.bells = createBells(S, w.look); w.scene.add(S.root); state = 'drink'; S.fade(0); S.in = 0; }
    if (!S) return; S.bells.update(dt); if (fighting) return;
    if (d > 92 && !lent) { plain?.(); plain = null; S.bells.dispose(); S.root.removeFromParent(); K.free(S); S = null; return; }
    S.root.visible = !lent && away <= T; if (away > T) return;
    if (S.body && !plain) plain = afar(S, () => (fighting || lent || state !== 'drink' ? 0 : restful(hypot(me.x - STAG.x, me.z - STAG.z), w.tier === 'low')));
    if (S.in < 1 && S.body) { S.in = min(1, S.in + dt * 1.6); S.fade(S.in); }
    if (state === 'drink') { // asleep beside its water
      if (S.body && S.what !== 'repose' && S.what !== 'enter' && T > look) { look = T + 1.6; repose(S, ID); } S.lookAt(null).mood('calm');
    } else if (state === 'alert') { S.lookAt(me.x, me.y + 1.4, me.z); const a = atan2(me.x - STAG.x, me.z - STAG.z), y = S.root.rotation.y, q = atan2(sin(a - y), cos(a - y)); S.place(STAG.x, STAG.y, STAG.z, y + max(-1.1 * dt, min(1.1 * dt, q))); S.walk(0, abs(q) > .1 ? .5 : 0); }
    if (d < 2.7 && d > .01 && !p.rail && !X.parts?.combat?.on /* not in a fight with another: the service knows no push */ && abs(me.y - STAG.y) < 4 /* and only on its own floor */) { const k = min(2.7 - d, 6 * dt); p.x += (me.x - STAG.x) / d * k; p.z += (me.z - STAG.z) / d * k; } // nobody walks through it
  }
  const calm = () => { state = 'drink'; look = 0; if (S) { S.stop(); S.glow(0).walk(0); S.place(STAG.x, STAG.y, STAG.z, PI); S.bells.reset(); } };
  const HART = {
    realtime: null, bowed: () => false, lend(id, on) { lent = !!on; }, lent: () => (S?.body && lent && !fighting && !gone && (away > T || S.in >= 1) ? S : null), /* TOGETHER: to join in with */ body: () => (S?.body && !lent && away <= T && !gone && S.in >= 1 ? S : null), awake: () => !fighting && !!S?.body && away <= T, fresh: () => false,
    heard(id) { call ||= { at: -1e9, ok: false, on: false }; const n = clock(); if (call.ok && n - call.at < 1500 || call.on || n - call.at < 4) return call.ok; call.at = n; call.on = true; Promise.resolve(store?.do?.('lair', { id })).then(() => { call.ok = true; }, () => { call.ok = false; }).finally(() => { call.on = false; }); return call.ok; },
    notice() { if (!S) return; state = 'alert'; S.do('alert'); S.mood('keen').glow(.3); S.bells.ring('l'); S.bells.ring('r', .7); play('bigbell', { ...at(.45, 40), pitch: 1.25 }); }, calm() { calm(); },
    take() { fighting = true; lent = false; near = null; S.in = 1; S.fade(1); S.root.visible = true; S.stop(); return S; }, back() { fighting = C.still = false; if (!gone) { S?.fade(1); calm(); } },
    won(id, r) { fighting = C.still = false; away = T + (r ? AGAIN : 60); if (gone) return; calm(); if (S) { S.fade(0); S.in = 0; } if (!r) return ui.say(t('bw.later'), { icon: 'offline', ms: 3600 }); ui.say(t('bw.won', { n: r.core || 0 }), { icon: 'crystal', ms: 4200 }); if (r.trophy) setTimeout(() => { if (!gone) X.finds?.()?.reveal({ x: me.x + sin(me.yaw) * 1.6, y: me.y + .7, z: me.z + cos(me.yaw) * 1.6, id: r.trophy }); }, 7000); /* TROPHY: after the card with your equipment the wings, with a button to put them on */ if (!told('won')) { tell('won'); setTimeout(() => { if (!gone) ui.say(t('bw.home'), { icon: 'breeze', ms: 5200 }); }, 4600); } },
  };
  // ------------------------------------------------------------ Pearl Croaker in its pool, and one door for whoever fights (combat/lair.js asks by name)
  const toad = createWild(X, { id: 'croaker', g: C.guards.find(q => q.id === 'croaker'), key: 'throat', make: B => createThroat(B, w.look), notice() { toad.body?.throat.set(.8); play('bigbell', { vol: .3, pitch: .5, at: [me.x, me.y, me.z], reach: 30 }); },
    won(r) { ui.say(r ? t('bw.wonfrog', { n: r.core || 0 }) : t('bw.later'), { icon: r ? 'crystal' : 'offline', ms: 4200 }); } });
  // Maple Plough in its grove: the same promises (bellwater/wilds.js)
  const boar = createWild(X, { id: 'plough', g: C.guards.find(q => q.id === 'plough'), key: 'bristles', make: B => createBristles(B, w.look), notice() { boar.body?.bristles.rise(1); play('rustle', { vol: .6, pitch: .6, at: [me.x, me.y, me.z], reach: 30 }); },
    won(r) { ui.say(r ? t('bw.wonboar', { n: r.core || 0 }) : t('bw.later'), { icon: r ? 'crystal' : 'offline', ms: 4200 }); } }), WILD = { croaker: toad, plough: boar };
  const busy = () => fighting || Object.values(WILD).some(q => q.fighting), LAIR = { realtime: null, bowed: () => false, fresh: () => false };
  for (const f of ['lend', 'lent', 'body', 'awake', 'heard', 'notice', 'calm', 'take', 'back', 'won']) LAIR[f] = (id, ...a) => {
    if (f === 'heard') { for (const k in WILD) if (k !== id) WILD[k].lair.forget(); if (WILD[id] && call) call.at = -1e9, call.ok = false; } // the service remembers one lair at a time
    if (f === 'take') near = null; if (f === 'back' || f === 'won') C.still = false;
    return WILD[id] ? WILD[id].lair[f](...a) : HART[f](id, ...a);
  };
  const spire = createSpire(X, { L, busy: () => busy(), play }), hot = createHotpot(X); // SPIRE, HOTPOT
  // ------------------------------------------------------------ the crew at the mast
  const ready = createFolk({ w, look: w.look, kinds: ['visitor'] }).then(f => { if (gone) return f.dispose(); F = f; crew = CREW.map(([x, z, yaw], i) => { const a = f.make('visitor', { variant: 3 + i * 5 }); a.set(x, C.ground(x, z), z, yaw); return { a, x, z, yaw }; }); people = createPeople({ C, F, me, t, ui, w }); }, () => {});
  function wharf(dt) { const u = (T % 26) / 26, k = u < .55 ? u / .55 : u < .85 ? 1 : 1 - (u - .85) / .15, pull = u < .55 ? .5 + .5 * sin(T * 3.4) : 0; L.hoist = .16 + .84 * min(1, max(0, k + pull * .015)); const here = hypot(me.x + 6.6, me.z - 47) < 46; people?.update(dt); if (F) { F.group.visible = here || people.close; crew.forEach(c => c.a.show(here)); } /* two people that far away are a few dots */ if (F && here) { crew.forEach((c, i) => { c.a.set(c.x, C.ground(c.x, c.z), c.z + .1 * pull * (i ? 1 : -1), c.yaw); const d = hypot(me.x - c.x, me.z - c.z); d < 5 ? c.a.look(me.x, me.y + 1.5, me.z) : c.a.look(-6.6, 4 + 3 * k, 48.5); }); } if (F?.group.visible) F.update(dt); }
  // ------------------------------------------------------------ what you see and hear on the way
  function road(dt) {
    if ((ringing -= dt) < 0) { ringing = 24 + random() * 16; if (!fighting && away <= T && hypot(me.x - STAG.x, me.z - STAG.z) > 22) play('bigbell', at(.5, 330)); }
    if (!heard && me.z < 34) { heard = true; ringing = 30; play('bigbell', { vol: .55 }); if (!told('bell')) { tell('bell'); ui.say(t('bw.bell'), { icon: 'bell', ms: 3200 }); } }
    if (!told('tracks') && hypot(me.x - TRACKS[2][0], me.z - TRACKS[2][1]) < 4) { tell('tracks'); ui.say(t('bw.tracks'), { icon: 'paw', ms: 3200 }); }
    if (!told('pool') && hypot(me.x - POOL.x, me.z - POOL.z) < 15 && !busy()) { tell('pool'); ui.say(t('bw.pool'), { icon: 'paw', ms: 3400 }); }
    const d = hypot(me.x - GROVE.x, me.z - GROVE.z); if (d < 15 && birds < T) { birds = T + 90; L.fly(); play('wings', { vol: .3 }); }
    if (d > 15 && d < 30 && me.x < GROVE.x - 13 && me.x > GROVE.x - 33 && !told('grove')) { tell('grove'); ui.say(t('bw.grove'), { icon: 'paw', ms: 3000 }); }
  }
  let asked = 0;
  function offers() {
    near = null; if (busy() || !p.ground) return; const [cx, cz] = LIFT.chime, d = hypot(me.x - cx, me.z - cz);
    if (d < 2.6 && abs(me.y - BELLS) < 1.5) { near = { id: 'chime', d, x: cx, z: cz, icon: 'bell', label: t('bw.ring'), name: t('bw.chime'), use() { play('bigbell', { vol: .4, pitch: 2 }); X.fx?.burst?.('sparkle', cx, BELLS + 2, cz); if (!C.risen) { C.risen = true; tell('lift'); X.fx?.burst?.('glow', LIFT.x, LIFT.y + 1, LIFT.z); ui.say(t('bw.lift'), { icon: 'breeze', ms: 4200 }); } } }; return; }
    for (const c of crew) { const e = hypot(me.x - c.x, me.z - c.z); if (e < 2.6 && (!near || e < near.d)) near = { id: 'crew', d: e, x: c.x, z: c.z, icon: 'person', label: t('bw.talk'), name: t('bw.crewname'), use() { c.a.play?.('wave', { once: true }); const l = TALES_ON ? clueOf('bellwater', store?.state.tales) : [], n = asked++; ui.say(l.length && n % 2 ? t.of(l[(n >> 1) % l.length]) : t(c === crew[0] ? 'bw.crew' : 'bw.crew2'), { icon: 'person', ms: 3600 }); } }; }
    if (people?.near && (!near || people.near.d < near.d)) near = people.near;
  }
  return withSkyrace({
    later: () => { L.see(me); return L.root.children.filter(o => !o.visible); }, /* world.js: warm */ lair: LAIR, L, boat, get stag() { return S; }, get locals() { return [...crew.map((c, i) => ({ key: 'crew.' + i, a: c.a, c, own: true, show: true, tags: 'busy', place: 'crew' })), ...(people?.all || []).map((c, i) => ({ key: 'folk.' + i, a: c.a, c, own: true, tags: c.key === 'bw.v5' ? 'fisher' : '', place: 'village' }))]; } /* echo/small/who.js */, get toad() { return toad.body; }, get boar() { return boar.body; }, spire, get near() { return hot.busy ? hot.near : [near, spire.near, hot.near].reduce((a, b) => (b && (!a || b.d < a.d) ? b : a), null); }, get busy() { return spire.busy || hot.busy; }, get view() { return spire.view || hot.view; }, hot, get word() { return hot.word; }, get inside() { return hot.inside; }, mate(F, V, dt) { hot.mate(F, V, dt); }, first: () => ready, where: k => (k === 'bells' ? { ...g.stand } : C.start),
    update(dt, real, now) { T += dt; turtle.update(); spire.update(dt, now); L.update(dt, me); boat.update(dt); wharf(dt); stag(dt); toad.update(dt); boar.update(dt); road(dt); offers(); hot.update(dt, w.look.U.night.value); },
    pose(at, x) { spire.pose(x); hot.pose(at, x); }, hands(r) { spire.hands(); hot.hands(r); }, stop() {}, dispose() { gone = true; turtle.dispose(); boat.dispose(); spire.dispose(); hot.dispose(); toad.dispose(); boar.dispose(); F?.dispose?.(); if (S) { plain?.(); S.bells.dispose(); S.root.removeFromParent(); crowd()?.free?.(S); S = null; } L.dispose(); },
  }, X);
}

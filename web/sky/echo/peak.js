// WOLKENTUIN, the mountain of the giants: what lives in it. Your lantern, the caves you walk into, the great door that waits for four lights, the rope
// lifts, the giants in their rounds, and what you notice of them long before you see them. main.js calls this as echo/resto.js.
//   const L = createPeak(X)   near, busy, view, update(dt, real), hands(r), pose(at, X), stop(), first(at), where(name), light(x, y, z), dispose()
// Kept in save.told: pk.l.<id> (you were at this lair: its lift goes), pk.b.<id> (it bowed, when the store has nothing better), pk.open (the door),
// pk.f.<id> (you have seen it for the first time: giants.js plays that once).
// The signs (SIGNS): each is quiet, slow, once in a while, and goes away when you come nearer. Never a fast light, never a loud bang.
import { createEast } from './peak_east.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { ROOM, TERRACE, YARD } from '../places/peak.js';
import { FORE, overGulf } from '../places/peak_road.js';
import { outAt } from '../places/peak_turn.js';
import { PIT } from '../places/peak_east.js';
const GATEWAY = outAt(FORE); // where the long road begins, in the world
import { createRock } from './peak_rock.js';
import { createGiants, freeEye } from './giants.js';
import { AGAIN, inItsPlace } from '../combat/lair.js';
import { restOf } from '../combat/giant_rest.js';
import { createBack } from './peak_back.js';
import { createShown } from './peak_story.js'; // STORY FORM

const { sin, cos, abs, min, max, PI, hypot, atan2, exp, random } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, calm = (a, b, dt, k) => a + (b - a) * (1 - exp(-k * dt));
const NARROW = { crack: 0.85, gap: 0.3, hall_a: 0.25, hall_b: 0.3, heart: 0, down_a: 0.7, descent: 0.7, stairs: 0.45, holle: 0, maze: 0.8, den: 0.7, krakel: 0, slide_a: 0.45, bowl: 0.4, slide_b: 0.45, lake: 0 }; // how close the lens is behind you
const STOREY = { crack: ['A', 'A2'], gap: ['A', 'pit'], hall_a: ['A', 'A2'], hall_b: ['A'], heart: ['A', 'AB', 'B', 'door'], down_a: ['A'], descent: ['A', 'AB', 'B'], stairs: ['A', 'AB', 'B', 'door'], holle: ['AB', 'B'], maze: ['AB', 'B', 'maze'], den: ['AB', 'B'], krakel: ['AB', 'B'], slide_a: ['AB', 'B', 'C'], bowl: ['C'], slide_b: ['C'], lake: ['C'] };
const FOUR = ['nian', 'krakel', 'diepbek', 'donderwiek'], BEFORE = { nian: 'nian', krakel: 'tempel', diepbek: 'oever', donderwiek: 'under', holle: 'hart' }, TURN = {}; // where you stand again when it was too strong; how far a fight turns in its lair, so that no dead tree stands before the lens

export function createPeak(X) {
  const { C, w, cam, p, t, save, ui, store } = X, Q = C.plan, me = X.me, look = X.look || w.look, camera = w.camera, V = new THREE.Vector3(), crowd = () => X.crowd?.() || X.beasts || null, told = k => !!save.told('pk.' + k), lent = new Set(), tell = k => save.tell('pk.' + k), root = ui.layer('pk-layer'), dist = (x, y, z) => hypot(me.x - x, me.y - y, me.z - z); C.late(); const east = createEast(X, { told, tell, ride: q => ride(q), lift: k => lift(k), play: (n, o) => play(n, o) });
  const play = (n, o) => { if (X.sound?.has?.(n)) X.sound.play(n, o); else if (!X.sound) X.audio?.play?.({ quake: 'land_stone', growl: 'glide', tilefall: 'land_stone' }[n] || 'glide', o); }, loop = (id, n, o) => X.sound?.loop?.(id, n, o);
  let R = null, gone = false, near = null, busy = '', view = null, T = 0, real = 0, room = '', kIn = 0, shake = 0, film = null, still = 0, sheet = null, bird = null, hidden = null, quiet = 0; const lan = { x: 0, y: -99, z: 0, power: 0, lit: true, up: 0.1 }, naps = [], nap = s => new Promise(r => naps.push([s, r]));
  const css = document.createElement('style'); css.textContent = `.pk-ask{position:absolute;left:50%;bottom:calc(var(--b,20px) + 18px);transform:translateX(-50%);width:min(88vw,330px);max-height:calc(100% - var(--b,20px) - 48px);overflow-y:auto;overscroll-behavior:contain;padding:13px 14px 12px;border-radius:20px;background:rgba(20,24,40,.90);color:#eef2f8;pointer-events:auto;text-align:center;box-shadow:0 10px 40px rgba(6,8,26,.5)}.pk-ask h2{margin:0 0 9px;font:600 17px/1.3 var(--serif,serif);color:#ffdca6}.pk-ask div{display:grid;gap:7px}.pk-ask button{appearance:none;border:1px solid rgba(255,226,174,.28);border-radius:13px;padding:9px 8px;min-height:42px;background:rgba(255,255,255,.06);color:inherit;font:500 16px/1.2 var(--serif,serif);cursor:pointer}`; document.head.append(css);

  // ------------------------------------------------------------ who has bowed; the server knows it, and else this phone
  const state = () => store?.state?.giants || {}, bowed = id => (state()[id]?.n > 0) || told('b.' + id), lit = () => FOUR.filter(bowed).length;
  // the giants themselves (giants.js): a figure only near its lair, so its pack is fetched only then. seen: the first sight has been played
  const seen = id => bowed(id) || told('f.' + id), rests = id => !!LAIR.enters?.(id) && !!LAIR.realtime?.(id) /* ENTRANCE: no film of its own for the first time */, GI = createGiants({ C, w, me, rests: id => rests(id), get sound() { return X.sound; }, crowd, bowed, met: seen, film: (sec, e, l) => shot(sec, freeEye(C, [me.x, me.y + 1.3, me.z], e), l), shake: k => { shake = max(shake, k); }, from: g => (hypot(me.x - g.x, me.z - g.z) > 9 ? { x: me.x, y: me.y, z: me.z } : null) }), LAIR_OF = { krakel: 'krakel', diepbek: 'lake', holle: 'holle' }, HALL = { krakel: 'den', holle: 'stairs' };
  const FIVE = C.guards.filter(g => !g.wild); // THE EMPRESS is out here too, but she is none of the five: echo/peak_terrace.js
  const figure = {}, when = {}, out = {}; /* out: beaten once more, gone for a while (AGAIN) */ for (const g of FIVE) if (state()[g.id]?.n > 1 /* the first time it bows and stays */) out[g.id] = restOf(g.id, store?.now?.() ?? Date.now()); let playing = null, calling = null, alone = null, heard = null, peace = 0; // playing: the giant that has the picture now
  function giants(dt) {
    for (const g of FIVE) {
      const d = dist(g.x, g.y, g.z), own = LAIR_OF[g.id], on = own ? room === own || room === HALL[g.id] && (g.id !== 'holle' || Q.opened) : !room && d < 52, f = figure[g.id] ||= { off: 0 };
      if (on) { f.off = 0; f.o = GI.show(g.id); f.on = f.o?.B?.body ? 0 : (f.on || 0) + dt; } else if (f.o?.B && playing !== g.id && ((f.off += dt) > 6 || d > 90)) { GI.show(g.id, false); f.o = null; }
      if (f.o?.B) f.o.B.root.visible = (on || playing === g.id) && f.o !== alone && !(out[g.id] > T) && (!lent.has(g.id) || !!film /* the friend's is not drawn then */); // never two of them in one lair
    }
    for (const g of FIVE) { // nobody walks through a giant; when it has bowed its head lies further out
      if (playing || busy || !figure[g.id]?.o?.B?.root.visible || abs(p.y - max(g.y, -44)) > 4) continue; const dx = p.x - g.x, dz = p.z - g.z, d = hypot(dx, dz) || 1, r = bowed(g.id) ? 8.6 : 5.2; if (d >= r) continue; const v = (p.vx * dx + p.vz * dz) / d, k = min(r - d, 6 * dt); p.x += dx / d * k; p.z += dz / d * k; if (v < 0) { p.vx -= dx / d * v; p.vz -= dz / d * v; }
    }
    GI.update(dt, T);
  }
  const scene = (id, f, sec = 30) => { if (playing) return null; playing = id; const tap = () => GI.skip(), from = performance.now(), down = () => { if (performance.now() - from > 500) tap(); }; X.root?.addEventListener('pointerdown', down, true); // a tap and it is over
    return Promise.resolve(X.show(async () => { const g = C.guards.find(q => q.id === id), p0 = atan2(g.x - me.x, g.z - me.z); p.yaw = p0; if (X.X) X.X.face = 'wow'; X.audio?.music?.('off'); await f(g); return true; }, sec)).finally(() => { X.root?.removeEventListener('pointerdown', down, true); film = null; playing = null; if (X.X) delete X.X.face; const g = C.guards.find(q => q.id === id); if (!gone && cam) cam.yaw = atan2(g.x - me.x, g.z - me.z); /* and then you look at it: upright on a phone it stood next to the picture */ }); };
  const sight = g => { const id = g.id; if (seen(id) || rests(id)) { when[id] = T; return null; } /* the film is for the first time only */ return scene(id, async () => { if (await GI.first(id)) { tell('f.' + id); when[id] = T; } else when[id] = T; }); };
  async function meet(g) {
    const id = g.id, at = GI.at(id); if (calling || playing) return; if (store?.state?.creatures && !store.state.creatures.length) return ui.say(t('wish.choose'), { icon: 'paw' });
    calling = id; GI.call(id); try { if (heard?.id !== id || Date.now() - heard.at > 18e5) await store?.do?.('lair', { id }); /* else it knows already that you are here: no second question before the fight */ } catch (e) { calling = null; GI.settle(id); return ui.say(t(e?.code === 'network' ? 'say.offline' : e?.code === 'not_started' ? 'wish.choose' : 'say.later'), { icon: e?.code === 'network' ? 'offline' : 'paw' }); }
    calling = null; if (gone || playing) return; playing = id; const B = at?.B?.body ? at.B : null; if (at) at.state = 'away'; if (!B) alone = at; let r = null; try { r = X.giant ? await X.giant(id, { x: g.x, y: g.y, z: g.z, yaw: g.yaw + (TURN[id] || 0), stands: true, B }) : null; } finally { playing = alone = null; peace = T + 8; /* after a fight turn by turn it does not come for you at once */ if (!r) heard = null; if (at) { at.state = 'idle'; GI.settle(id, !!r?.won); } }
    return after(g, r);
  }
  async function after(g, r) { // GIANT: what came of a fight, turn by turn or in real time
    const id = g.id;
    if (gone || !r) return;
    if (r.won) { tell('b.' + id); tell('l.' + id); tell('f.' + id); await X.hop?.({ ...g.stand }); /* a few steps back: it lays its head where you stood */ if (gone) return; GI.settle(id); await nap(0.12); /* it lies in its place and the lens comes along first: the film used to start from where you fought, between you and the giant */ if (gone) return; await scene(id, () => GI.bow(id), 12); if (gone) return; X.audio?.music?.('walk'); ui.say(t('pk.yours', { n: t.of(g.name) }), { icon: 'heart', ms: 4200 }); if (r.people) later(4.6, () => { ui.say(t('pk.five'), { icon: 'crown', ms: 4200 }); later(2.6, () => import('./king.js').then(m => gone || m.kingJoins({ w, C, me, fx: X.fx, audio: X.audio, ui, t, lens: X.lens, from: g, hold: () => !!(playing || busy), stopped: () => gone })).catch(e => console.warn('sky: the last secret without its scene', e))); }); else if (r.first && FOUR.includes(id)) later(4.6, lights); }
    else if (r.how !== 'left') { const c = Q.rests.find(q => q.key === BEFORE[id]); if (c) await ride({ x: c.x, y: c.y, z: c.z, yaw: c.yaw }); if (!gone && r.hint) ui.say(t.of(r.hint), { icon: 'lantern', ms: 6500 }); }
  }
  // GIANT: the fight in real time (combat/lair.js, combat/integration.js) borrows the body that stands here. realtime: filled in by it, says for which giant.
  const calls = {}, LAIR = {
    lend(id, on) { if (on) lent.add(id); else lent.delete(id); }, // a friend fights this one: you see his (mates_foes.js), yours waits out of the picture
    lent: id => (lent.has(id) && GI.at(id)?.B?.body && !GI.at(id).busy && !film && !busy && !calling && !playing ? GI.at(id).B : null), // TOGETHER: the one that a friend fights: yours, to join in with
    realtime: null, bowed,
    body: id => { const o = GI.at(id); return o?.B?.body && !(out[id] > T) && !lent.has(id) && !o.busy && !film && !busy && !calling && (!playing || playing === id) ? o.B : null; },
    awake: id => (seen(id) || rests(id)) && !playing && !calling && T > peace && !busy && !film && !GI.at(id)?.busy && !!GI.at(id)?.B?.body && drawn(id), // never one that you cannot see yet
    fresh: id => T - (when[id] ?? -9) < 2, // you have just seen it come: it goes on at once
    heard(id) { // the service knows that you are here; told again after half an hour
      const q = calls[id] ||= { at: -1e9, ok: false }; if (q.ok && real - q.at < 1500 || q.on || real - q.at < 4) return q.ok; q.at = real; q.on = true;
      Promise.resolve(store?.do?.('lair', { id })).then(() => { q.ok = true; }, () => { q.ok = false; }).finally(() => { q.on = false; }); return q.ok;
    },
    notice(id) { const o = GI.at(id), B = o?.B; if (!B) return; B.lookAt(me.x, me.y + 1.3, me.z); B.do('roar'); B.glow(0.5); play('growl', { vol: 0.9, at: [o.x, o.y + 3, o.z], reach: 20 }); shake = max(shake, 0.35); },
    calm(id) { if (playing !== id) GI.settle(id); }, free: () => false,
    take(id) { const o = GI.at(id); tell('f.' + id); lent.delete(id); delete out[id]; playing = id; near = null; o.state = 'away'; return o.B; },
    back(id) { if (playing === id) playing = null; const o = GI.at(id); if (o && !gone) { o.state = 'idle'; GI.settle(id); } },
    async won(id, r) {
      const g = C.guards.find(q => q.id === id), o = GI.at(id); if (gone) return; if (!r) { if (inItsPlace(g, me)) await X.hop?.({ ...g.stand, quick: true }); /* or it stood up again right on top of you */ if (!gone) LAIR.back(id); return; } // not counted yet: it stands there again until the service has said so
      if (r.first) { playing = null; o.state = 'idle'; return after(g, r); }
      tell('b.' + id); for (let k = 1; k > 0 && !gone; k -= 0.12) { o.B?.fade(max(0, k)); await nap(0.04); } if (!gone && inItsPlace(g, me)) await X.hop?.({ ...g.stand, quick: true }); /* else it came back on top of you, and you saw only the inside of it */ out[id] = T + AGAIN; LAIR.back(id); if (!gone) ui.say(t('pk.yours', { n: t.of(g.name) }), { icon: 'heart', ms: 3600 });
    },
  };
  // THE EMPRESS: her terrace comes with its own file when you walk round the mountain; what the fight asks for by her name goes to her
  let way = null; import('./peak_way.js').then(m => { if (!gone) way = m.createWay(X, { tell, told }); }).catch(() => {}); // the road there, with signs
  let terrace = null, fetching = null; const atTerrace = q => q.y < 12 && hypot(q.x - TERRACE.x, q.z - TERRACE.z) < 62, fetchTerrace = () => (fetching ||= import('./peak_terrace.js').then(m => { if (!gone) terrace = m.createTerrace(X, { tell, told, play }); }).catch(() => { later(8, () => { fetching = null; }); })), behind = dt => { way?.update(dt, room, !!terrace?.fighting); if (!fetching && !room && atTerrace(me)) fetchTerrace(); terrace?.update(dt, room); west(dt); };
  // WARLORD ASHYOKE: his yard behind the Horned Kingdom comes the same way (echo/peak_yard.js)
  let yard = null, asking = null; const atYard = q => q.y < 12 && hypot(q.x - YARD.x, q.z - YARD.z) < 80, fetchYard = () => (asking ||= import('./peak_yard.js').then(m => { if (!gone) yard = m.createYard(X, { tell, told, play }); }).catch(() => { later(8, () => { asking = null; }); })), west = dt => { if (!asking && !room && atYard(me)) fetchYard(); yard?.update(dt, room); road_(dt); king(dt); R?.away.update(me.x, dt); };
  let road2 = null, asked = null; const atRoad = q => q.y < 12 && (overGulf(q.x, q.z) || hypot(q.x - GATEWAY.x, q.z - GATEWAY.z) < 62), fetchRoad = () => (asked ||= import('./peak_road.js').then(m => { if (!gone) road2 = m.createRoad(X, { tell, told, play, ride: q => ride(q), yard: () => yard }); }).catch(() => { later(8, () => { asked = null; }); })), road_ = dt => { if (!asked && !room && atRoad(me)) fetchRoad(); road2?.update(dt, room); }; // THE LONG ROAD, and the Horned Gate at its beginning
  let town = null, wanted = null; const fetchKing = () => (wanted ||= import('./bull/town.js').then(m => { if (!gone) town = m.createKingdom(X); }).catch(() => { later(8, () => { wanted = null; }); })), begin = at => Promise.all([ready, ...(at ? [at.x > 262 && at.x < 430 && fetchKing().then(() => town?.first(!begun)), atTerrace(at) && fetchTerrace(), atYard(at) && fetchYard(), atRoad(at) && fetchRoad()] : [])]); /* who begins out there has the ground of that place under the feet before the curtain opens */ const king = dt => { if (!wanted && !room && me.x > 150) fetchKing(); town?.update(dt, room); if (!room && p.ground) { if (me.x > 280 && !told('l.king') && dist(Q.lifts.king.x, Q.lifts.king.y, Q.lifts.king.z) < 14) { tell('l.king'); lift('king'); ui.say(t('pk.roped'), { icon: 'rope', ms: 3200 }); } if (me.x > 540 && !told('l.yoke') && (yard?.fighting || bowed('ashyoke'))) { tell('l.yoke'); lift('yoke'); } } /* the ropes back: the market once you have walked there, his yard once you have fought him */ }; // THE HORNED KINGDOM, east of the Daughter's Back (places/bull_land.js)
  const OUT = { empress: () => terrace, ashyoke: () => yard }; // who lives out here; the service remembers one lair at a time: asking for one forgets the others
  for (const f of ['lend', 'lent', 'body', 'awake', 'fresh', 'heard', 'notice', 'calm', 'take', 'back', 'won', 'free']) { const own = LAIR[f]; LAIR[f] = (id, ...a) => { if (f === 'heard') { for (const k in OUT) if (k !== id) OUT[k]()?.lair.forget(); if (OUT[id]) for (const k in calls) calls[k].at = -1e9, calls[k].ok = false; } return OUT[id] ? OUT[id]()?.lair[f]?.(...a) ?? null : own.call(LAIR, id, ...a); }; }
  const later = (s, f) => nap(s).then(() => { if (!gone) f(); });
  const ROOM_AT = Object.fromEntries(FIVE.map(g => [g.id, g.id === 'diepbek' ? [Q.isle.x, Q.isle.z] : [(g.x + g.stand.x) / 2, (g.z + g.stand.z) / 2]]));

  // ------------------------------------------------------------ the great door
  Q.opened = told('open'); if (Q.opened) C.door.s.gone = true; let shown = lit();
  const back = createBack(); let again = null; // the last place where you rested, for who fell off the path
  const ride = q => Promise.resolve(X.hop(q)).then(() => { if (gone) return; back.stop(); C.tend(p); C.settle(p); cp = p.cp; }); // a hop, and from now on you come back here when you fall
  const lights = () => { const n = lit(); ui.say(n < 4 ? t('pk.door2', { n: 4 - n }) : t('pk.open'), { icon: 'lantern', ms: 3600 }); };
  const opening = () => X.show(async () => { const D = Q.door; shot(3.4, [D.x + 5, D.y + 2.2, D.z + 19], [D.x, D.y + 5, D.z]); play('hum4'); await nap(1.6); play('stonedoor'); Q.opened = true; tell('open'); shake = 0.7; for (let i = 0; i < 4; i++) { R?.puff(D.x + (i - 1.5) * 2, D.y + 0.8, D.z + 1.2, 2, [0.24, 0.26, 0.32], 0.4, 1.8); await nap(0.7); } shot(3, [D.x, D.y + 1.8, D.z + 13], [D.x, D.y + 4, D.z - 12]); await nap(3); C.door.s.gone = true; }, 20).finally(() => { film = null; Q.opened = true; C.door.s.gone = true; ui.say(t('pk.open'), { icon: 'lantern', ms: 3600 }); });
  function shot(sec, e, l) {
    film = { t: 0, sec, e, l, e0: camera.position.toArray(), q0: camera.quaternion.clone(), f0: camera.fov };
  }

  // ------------------------------------------------------------ the rope lifts: where you were at a lair, you come back in a moment
  const LIFT = Object.entries(Q.lifts).map(([id, q]) => ({ id, ...q })), open = id => id === 'camp' || told('l.' + id) || id === 'diepbek' && told('r.oever'); // the black lake: from the shore on, for the slides that bring you there go one way
  // who falls off the mountain lands at its foot: from the camp the rope brings you back up to the highest place where you rested
  const high = () => { let b = null; for (const q of Q.rests) if (q.road === 'up' && q.y > 10 && told('r.' + q.key) && (!b || q.y > b.y)) b = q; return b && b.key !== 'nest' ? { ...b, id: 'high' } : null; };
  function choose(from) {
    if (sheet) return;
    const l = LIFT.filter(q => q.id !== from && open(q.id)), quietly = C.guards.find(g => g.id === from && LAIR.realtime?.(g.id)), up = from === 'camp' ? high() : null; if (up) l.unshift(up); // quietly, GIANT: here, out of the way, the fight turn by turn
    if (!l.length && !quietly) return ui.say(t('pk.none'), { icon: 'rope', ms: 2400 });
    busy = 'lift'; if (l.some(q => q.id === 'king')) fetchKing(); if (l.some(q => q.id === 'yoke')) fetchYard(); // on their way while you choose
    const e = document.createElement('div'), previous = document.activeElement;
    e.className = 'pk-ask';
    e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', t('pk.where'));
    e.innerHTML = `<h2>${t('pk.where')}</h2><div>${l.map(q => `<button type="button" data-k="${q.id}">${t('pk.to.' + q.id)}</button>`).join('')}${quietly ? `<button type="button" data-turns="1" style="opacity:.72;font-size:14px;min-height:36px">${t.lang === 'zh' ? '回合制对战：' : 'Turn by turn against '}${t.of(quietly.name)}</button>` : ''}<button type="button">${t('back')}</button></div>`;
    X.input?.surface?.('modal'); root.append(e);
    const buttons = e.querySelectorAll('button'), first = buttons[0], last = buttons[buttons.length - 1];
    const away = q => { if (!e.contains(q.target)) shut(); };
    const shut = () => {
      if (sheet !== shut) return;
      sheet = null; busy = ''; e.remove(); X.input?.surface?.();
      removeEventListener('pointerdown', away, true);
      if (!gone) previous?.focus?.({ preventScroll: true });
    };
    sheet = shut;
    addEventListener('pointerdown', away, true);
    e.addEventListener('keydown', q => {
      if (q.key === 'Escape') { q.preventDefault(); q.stopPropagation(); shut(); }
      else if (q.key === 'Tab' && q.target === (q.shiftKey ? first : last)) {
        q.preventDefault(); (q.shiftKey ? last : first).focus();
      }
    });
    e.addEventListener('click', q => {
      const button = q.target.closest('button');
      if (!button || sheet !== shut) return;
      q.stopPropagation(); shut(); X.audio?.play?.('ui_tap');
      if (button.dataset.turns) { Promise.resolve(X.hop({ ...quietly.stand, quick: true })).then(() => { if (!gone) meet(quietly); }); return; } // GIANT
      const to = l.find(o => o.id === button.dataset.k);
      const k = to?.id === 'high' ? 0 : 1.3; /* a resting place is small: right on it */ if (to) ride({ x: to.x + sin(to.yaw) * k, y: to.y, z: to.z + cos(to.yaw) * k, yaw: to.yaw });
    });
    first.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ signs. at: where it begins; r: how near; every: seconds before it may come again; run(dt, t, s) until it says true
  const eyes = (list) => { for (const q of list) if (q.v > 0.01 && R) for (const s of [-1, 1]) { const a = q.yaw + PI / 2; R.halos.add(q.x + sin(a) * s * q.w, q.y, q.z + cos(a) * s * q.w, q.r, q.c, q.v); } }, EYES = []; // two lights in the dark: they look, blink slowly, and are gone when you come near
  const lookers = [['hall_a', 12, -2.2, -13.5, 0.55, 0.42], ['hall_b', -28, -4.6, -11, 0.45, 0.36], ['heart', -11, -3, -45, 1.1, 0.7], ['descent', -30.5, -14.8, -44, 0.5, 0.4], ['maze', -72.5, -15.6, -68, 0.7, 0.5], ['maze', -34, -15.4, -32, 0.6, 0.45], ['bowl', -45.5, -28.6, 12, 0.5, 0.4], ['lake', 44, -40, 28, 1.3, 0.8], ['holle', 0, -14, -110, 1.3, 0.8]].map(([k, x, y, z, wd, r]) => ({ k, x, y, z, w: wd, r, v: 0, yaw: 0, c: k === 'holle' ? [0.4, 1.0, 0.62] : k === 'lake' ? [0.5, 0.9, 1.0] : [1.0, 0.56, 0.18], wake: 0, ph: random() * 9 }));
  function look2(dt) { EYES.length = 0; for (const q of lookers) { if (q.k !== room) { q.v = 0; q.wake = 0; continue; } const d = dist(q.x, q.y, q.z); q.wake += dt; const on = d > 9.5 && d < 30 && q.wake > 1.5 && !q.shy; if (d < 9.5) q.shy = true; if (d > 26) q.shy = false; q.v = calm(q.v, on ? (sin(T * 0.45 + q.ph) > -0.93 ? 0.85 : 0) : 0, dt, on ? 1.3 : 3.2); q.yaw = atan2(me.x - q.x, me.z - q.z); EYES.push(q); } }
  const crawl = { v: 0, u: 0, on: false }, SEG = 22; let chain = null; // the long one on the ceiling
  const SIGNS = [
    { key: 'growl', at: () => !room && me.y > 24 && me.y < 32 && me.z < -34, every: 70, run: (dt, u, s) => { if (!s.go) { s.go = 1; play('growl', { vol: 0.8, at: [-28, 44, 16], reach: 34 }); shake = 0.5; } return u > 3; } },
    { key: 'smoke', at: () => !room && dist(PIT.x, PIT.y, PIT.z) < 60 && !bowed('nian'), every: 7, run: (dt, u, s) => { if (!s.go) { s.go = 1; for (let i = 0; i < 2; i++) R?.puff(PIT.x + (random() - 0.5) * 8, PIT.y + 11 + random() * 4, PIT.z + (random() - 0.5) * 8, 2, [0.16, 0.13, 0.14], 0.5, 3.2); if (random() < 0.35) play('breath', { vol: 0.8, at: [PIT.x, PIT.y + 4, PIT.z], reach: 16 }); } return u > 1; } },
    { key: 'wings', at: () => !room && me.y > 38 && me.y < 122 && !bowed('donderwiek'), every: 44, run: (dt, u, s) => { const b = birdOf(); if (!s.go) { s.go = 1; s.a = atan2(me.x, me.z + 12) - 1.5; s.d = 1; play('wings', { vol: 0.9 }); } const a = s.a + u * 0.52, r = 40 + 5 * sin(u * 0.7); b.visible = u < 6; b.position.set(r * sin(a), me.y + 9 + 3 * sin(u * 0.9), -12 + r * cos(a)); b.rotation.set(0, a + PI / 2, -0.28, 'YXZ'); b.flap = sin(u * 3.0) * 0.5 + 0.15; b.children.forEach((q, i) => { q.rotation.z = (i ? -1 : 1) * b.flap; }); if (u > 2.4 && !s.b) { s.b = 1; shake = 0.35; w.fx.burst?.('dust', me.x, me.y + 0.3, me.z); } return u > 6 && (b.visible = false, true); } },
    { key: 'quake', at: () => room === 'heart' || room === 'hall_b' || room === 'maze', every: 52, run: (dt, u, s) => { if (!s.go) { s.go = 1; play('quake', { vol: 0.9 }); shake = 0.8; for (let i = 0; i < 4; i++) R?.puff(me.x + (random() - 0.5) * 9, me.y + 6, me.z + (random() - 0.5) * 9, 1, [0.12, 0.13, 0.16], 0.5, 1.5); } return u > 3; } },
    { key: 'crawl', at: () => (room === 'maze' || room === 'den') && !bowed('krakel'), every: 34, run: (dt, u, s) => { if (!s.go) { s.go = 1; s.z = me.z + (random() < 0.5 ? -4 : 4); s.d = random() < 0.5 ? 1 : -1; play('legs', { vol: 1, pan: -0.5 * s.d }); } crawl.on = true; crawl.u = u; crawl.z = clamp(s.z, -69, -31); crawl.d = s.d; if (u > 2.6 && !s.b) { s.b = 1; play('legs', { vol: 0.7, pan: 0.5 * s.d }); } if (u > 7) crawl.on = false; return u > 7; } },
    { key: 'lure', at: () => room === 'lake' && !bowed('diepbek') && dist(ROOM.lake.x, -44, ROOM.lake.z) < 40, every: 24, run: (dt, u, s) => { if (!s.go) { s.go = 1; play('deep', { vol: 0.9, at: [me.x + 12, -46, me.z + 8], reach: 20 }); s.x = min(me.x + 9, 30); s.z = me.z + (random() < 0.5 ? -11 : 11); } const k = sin(PI * clamp(u / 9)); const x = s.x + 7 * sin(u * 0.33), z = s.z + 4 * cos(u * 0.41); R?.halos.add(x, -44.3, z, 2.6 * k + 0.2, [0.34, 1.0, 0.86], 0.75 * k); R?.halos.add(x, -44.3, z, 0.7, [0.9, 1.0, 0.8], 0.7 * k); R?.ring(x, z, (u * 2.2) % 9, k * (1 - ((u * 2.2) % 9) / 9)); return u > 9; } },
    { key: 'drip', at: () => !!room, every: 5, run: (dt, u, s) => { if (!s.go) { s.go = 1; play('drip', { vol: 0.35 + random() * 0.5, pan: random() * 1.4 - 0.7, pitch: 0.7 + random() * 0.5 }); } return u > 0.5; } },
  ].map(s => ({ ...s, wait: 3 + random() * 6, t: -1 }));
  function signs(dt) { for (const s of SIGNS) { if (s.t >= 0) { s.t += dt; if (s.run(dt, s.t, s)) { s.t = -1; s.go = s.b = 0; s.wait = s.every * (0.7 + random() * 0.7); } continue; } if (film || X.quietNow || quiet) continue; /* in a lair nothing else is heard */ if (s.at()) { if ((s.wait -= dt) < 0) s.t = 0; } else s.wait = max(s.wait, 2.5); } }
  function birdOf() { if (bird) return bird; bird = new THREE.Group(); const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...look.glsl.uniforms }, vertexShader: 'varying vec3 vW; void main() { vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: look.glsl.pars + ' varying vec3 vW; void main() { gl_FragColor = vec4(skFog(vec3(0.018, 0.022, 0.045), vW), 1.0);\n#include <colorspace_fragment>\n}' }); for (const s of [1, -1]) { const g = new THREE.BufferGeometry(), v = [0, 0, 4, 0, 0, -3.4, 5, 0.5, 3, 5, 0.4, -2.2, 9, 0.6, 1.2, 9.4, 0.3, -3, 12.4, 0.1, -2.6, 11, 0, -4.6, 0, 0, -7.5, 1.4, 0, -6.6, 0, 0.3, 6]; for (let i = 0; i < v.length; i += 3) v[i] *= s; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6, 6, 5, 7, 1, 8, 9, 10, 0, 2]); bird.add(new THREE.Mesh(g, m)); } bird.visible = false; w.scene.add(bird); return bird; }
  function crawler() { if (!R) return; if (!chain) { chain = new THREE.InstancedMesh(R.geo.tile, R.IN, SEG); chain.frustumCulled = false; w.scene.add(chain); } chain.visible = crawl.on && (room === 'maze' || room === 'den'); if (!chain.visible) return; const k = R.info.place.tile[3], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(); for (let i = 0; i < SEG; i++) { const s = crawl.u * 7.4 - i * 1.15, x = me.x + crawl.d * (s - 16), z = crawl.z + 1.7 * sin(s * 0.42), y = -19 + 8.7 + 0.35 * sin(s * 0.9), sz = 1.25 * (1 - i / SEG * 0.62); q.setFromEuler(e.set(0.2 * sin(s * 3), atan2(cos(s * 0.42) * 0.7, 1) + PI / 2, 0.3 * sin(s * 2.2))); chain.setMatrixAt(i, M.compose(P.set(x, y, z), q, S.setScalar(k * sz))); } chain.instanceMatrix.needsUpdate = true; }
  let bolt = 9, roll = -1; const storm = dt => { if (roll > 0 && (roll -= dt) <= 0) play('thunder', { vol: 0.5 + random() * 0.4, pan: random() - 0.5, pitch: 0.85 + random() * 0.25 }); if (room || me.y < 12 || (bolt -= dt) > 0) return; bolt = 13 + random() * 20; R?.flash(1); roll = 1.4 + random() * 2.2; };

  // ------------------------------------------------------------ in or out
  function inOut(dt) {
    const r = C.inside(me.x, me.y + 0.3, me.z) || ''; if (r !== room) { const was = room; room = r; X.quietNow = 0; if (!!r !== !!was) { C.under = r ? 1 : 0; hide(!!r); if (r && !told('down')) { tell('down'); ui.say(t('pk.down'), { icon: 'lantern', ms: 3200 }); } } }
    const inn = !!room; kIn = clamp(kIn + (inn ? 1 : -1) * dt / 0.6); w.veil = kIn > 0.5 ? 1 : 0; w.hush = inn ? 1 : 0; cam.indoors = calm(cam.indoors, inn ? NARROW[room] ?? 0.5 : 0, dt, 2.2); if (cam.indoors < 0.003) cam.indoors = 0;
    const N = look.U?.fogN?.value; if (N) { N.z = inn ? -200 : -9; N.w = inn ? -300 : -33; }
    walls(); view = inn ? { dist: { heart: 7.4, holle: 7.4, krakel: 7, lake: 8, hall_a: 5.2, hall_b: 5.2 }[room] ?? (cam.indoors > 0.6 ? 3.6 : 4.6), up: 1.4 } : null;
    const far = me.y > 8 ? 0.5 : 0.35; lan.power = calm(lan.power, film ? 0.5 : inn ? 1 : far, dt, 1.6); const a = (cam.now?.yaw ?? me.yaw), tx = me.x + sin(a - 0.9) * 0.55 + sin(me.yaw) * 0.25, tz = me.z + cos(a - 0.9) * 0.55 + cos(me.yaw) * 0.25; const k = dist(lan.x, lan.y, lan.z) < 6 ? 1 - exp(-12 * dt) : 1; lan.x = mix(lan.x, tx, k); lan.z = mix(lan.z, tz, k); lan.y = mix(lan.y, me.y + 1.02 + 0.03 * sin(T * 3.1), k); lan.power *= 1;
  }
  // A lift can cross several storeys in a single frame. Rebuild the nearby
  // wall list on arrival, including on slow phones, before the next view.
  const W_ = [];
  let lastRoom, wx, wy, wz, doorGone;
  function walls() {
    const B = C.walls;
    if (cam.walls === W_ && room === lastRoom && doorGone === B.door.gone && abs(wx - me.x) < 1 && abs(wz - me.z) < 1 && abs(wy - me.y) < 0.5) return;
    lastRoom = room; wx = me.x; wy = me.y; wz = me.z; doorGone = B.door.gone;
    W_.length = 0;
    if (room) {
      for (const k of STOREY[room] || []) {
        if (k === 'door') { if (!B.door.gone) W_.push(B.door); }
        else if (k === 'maze') { for (const s of B.maze) if (abs(s.cx - wx) < 14 && abs(s.cz - wz) < 14) W_.push(s); }
        else if (k === 'pit') W_.push(...B.pit);
        else W_.push(B[k]);
      }
    } else if (overGulf(me.x, me.z)) { for (const s of C.cow.lens) if (abs(s.x - wx) < 15 + (s.hx || s.r) && abs(s.z - wz) < 15 + (s.hz || s.r)) W_.push(s); // the long road: its walls, gates, rocks and presses
    } else {
      for (const s of B.rock) if (s.cy > wy - 2 && s.cy - s.h < wy + 9) W_.push(s);
      if (dist(ROOM.quarry.x, 46, ROOM.quarry.z) < 34) W_.push(B.ring);
      if (wy > 122) for (const s of B.claws) W_.push(s);
    }
    cam.walls = W_;
  }
  const KEEP = new Set(); function hide(on) { // under the mountain nothing of outside is drawn: the lawn, the shell, the sky
    if (!on) { for (const o of hidden || []) o.visible = true; hidden = null; return; } if (hidden) return; hidden = []; for (const o of w.scene.children.flatMap(q => (q.isGroup && !q.name ? q.children : [q]))) { if (o === R?.group || KEEP.has(o) || !o.visible) continue; if (/^(nature|sky|turtle|sea|cloud|far|isles|course|pieces|grass|land|wonders)/i.test(o.name) || o.userData?.outside) { o.visible = false; hidden.push(o); } }
  }

  // ------------------------------------------------------------ the quiet button
  const offer = (id, x, y, z, r, icon, key, use, name) => { const d = hypot(p.x - x, p.z - z); if (d > r || abs(p.y - y) > 2.4 || near && near.d < d) return; near = { id, d, x, z, icon, label: t(key), name, use }; };
  function offers() {
    near = null; if (terrace?.fighting || yard?.fighting) return; if (busy || film || playing || calling || !p.ground) return; if (road2?.near) near = road2.near; if (town?.near) near = town.near; /* somebody of the kingdom to talk with */ for (const q of LIFT) if (open(q.id)) offer('lift.' + q.id, q.x, q.y, q.z, 1.9, 'rope', 'pk.liftgo', () => choose(q.id));
    if (again && !overGulf(p.x, p.z)) offer('again', p.x + 1.2, p.y, p.z, 1.5, 'rope', 'pk.again', () => ride({ x: again.x, y: again.y, z: again.z, yaw: again.yaw })); // further away than anything you stand at, so every other button goes first
    for (const g of FIVE) { if (lent.has(g.id) || out[g.id] > T) continue; if (GI.at(g.id)?.B?.body ? !drawn(g.id) : !(figure[g.id]?.on > 12)) continue; /* never a button for a giant that is not there yet */ if (bowed(g.id) && dist(g.x, me.y, g.z) < 10.8) { offer('g.' + g.id, g.x, g.y < -44.5 ? -44 : g.y, g.z, 10.5, 'heart', 'do.pet', () => pat(g), t.of?.(g.name)); continue; } if (!seen(g.id) && when[g.id] === undefined) continue; /* first you see it */ if (LAIR.realtime?.(g.id) || X.giant?.can && !X.giant.can()) continue; /* GIANT: no button, you strike or it sees you */ offer('g.' + g.id, g.stand.x, g.stand.y, g.stand.z, 6.5, 'duel', 'do.duel', () => meet(g), t.of?.(g.name)); }
    if (!room) east.offers(offer);
    if (!Q.opened && room === 'heart') { const n = lit(); offer('door', Q.door.x, Q.door.y, Q.door.z + 2.2, 8, 'lantern', n < 4 ? 'pk.door' : 'pk.go', () => (n < 4 ? lights() : opening())); }
  }
  const pat = g => { const B = GI.at(g.id)?.B; if (B) B.do('happy', { then: () => { if (!gone && B.body) B.do('bow'); } }); play('breath', { vol: 0.8, at: [g.x, g.y + 2, g.z], reach: 14 }); w.fx.burst?.('hearts', mix(g.x, me.x, 0.4), me.y + 2.2, mix(g.z, me.z, 0.4)); };

  // ------------------------------------------------------------ every picture
  let cp = p.cp, road = C.road, begun = false; const here = {};
  const since = {}, drawn = id => { if (!look.isWaiting?.(GI.at(id).B.root)) return true; since[id] ??= T; return T - since[id] > 4; }; // the graphics card is still getting ready for it: a first sight waits for that, never long
  function lairs() { // over the threshold: the lift goes from now on, everything falls silent, and the server hears that you are here
    let hushed = 0; for (const g of FIVE) { const r = ROOM_AT[g.id], y = g.y < -44.5 ? -44 : g.y, inn = hypot(me.x - r[0], me.z - r[1]) < (g.id === 'diepbek' ? 8.8 : g.r - 1.5) && abs(me.y - y) < 4; if (inn && !bowed(g.id)) hushed = 1;
      if (inn && !playing && !busy && p.ground && !lent.has(g.id) && !bowed(g.id) && hypot(me.x - g.x, me.z - g.z) < hypot(g.stand.x - g.x, g.stand.z - g.z) + 1.2 && GI.at(g.id)?.B?.body && drawn(g.id) && (!seen(g.id) || here[g.id] === 1)) { here[g.id] = 2; if (!(when[g.id] > T - 90)) sight(g); }
      if (playing || inn === !!here[g.id]) continue; /* GIANT: not in the middle of a fight */ here[g.id] = inn ? 1 : 0; if (!inn) continue; store?.do?.('lair', { id: g.id })?.then?.(() => { heard = { id: g.id, at: Date.now() }; import('./duel.js').catch(() => {}); const c = store.state?.team?.fight?.[0], own = store.state?.creatures?.find(q => q.id === c); if (own) crowd()?.load?.(own.species)?.catch?.(() => {}); /* what a fight needs comes while you look round */ }, () => {}); if (!told('l.' + g.id)) { tell('l.' + g.id); ui.say(t('pk.lift'), { icon: 'rope', ms: 3600 }); lift(g.id); } else if (!bowed(g.id)) ui.say(t('pk.quiet'), { icon: 'night', ms: 2200 }); }
    if (hushed !== quiet) { quiet = hushed; if (!playing) X.audio?.music?.(quiet ? 'off' : 'walk'); }
  }
  const lifts = {}; function lift(id) { if (!R || lifts[id]) return; const q = Q.lifts[id], o = R.put('lift', !!C.inside(q.x, q.y + 0.4, q.z)); o.position.set(q.x, q.y, q.z); o.rotation.y = q.yaw; lifts[id] = o; o.room = C.inside(q.x, q.y + 0.4, q.z) || ''; }
  function update(dt, now) {
    if (gone) return; real = now; T += dt; C.tend(p); if (!begun && p.ground) { begun = true; C.settle(p); cp = p.cp; road = C.road; } for (let i = naps.length - 1; i >= 0; i--) if ((naps[i][0] -= dt) <= 0) { const [, r] = naps[i]; naps.splice(i, 1); r(); }
    east.update(dt, room); inOut(dt); look2(dt); if (w.nature?.guest) { const e = camera.position; w.nature.guest.above = e.y > 0.5 && C.lawn(e.x, e.z) < -2; } if (R) { R.update(dt, { me, eye: camera.position, lan, room, open: Q.opened ? 1 : 0, lit: lit(), t: X.W?.t ?? T }); eyes(EYES); signs(dt); R.end(); crawler(); for (const k in lifts) lifts[k].visible = (!!lifts[k].room) === !!room; } giants(dt); behind(dt); storm(dt); lairs(); again = back.step(dt, { y: p.y, ground: !!p.ground, room }); offers();
    shake = max(0, shake - dt * 0.35); still = hypot(p.vx, p.vz) < 0.3 ? still + dt : 0; const hush = GI.hush ? 0.03 : quiet ? 0.12 : 1; const far = room ? 0 : clamp((me.x - 46) / 44), fog = far > 0 && C.areaAt(me.x, me.z)?.key === 'e_fog' ? 0.35 : 1; /* the storm stays behind in the neck */ X.sound?.quiet?.(far < 0.6 || fog < 1); loop('air', room ? 'cave_air' : far < 0.98 ? 'storm_air' : null, { vol: (room ? 0.9 : (0.35 + clamp(me.y / 90) * 0.65) * (1 - far)) * hush }); loop('ridge', far > 0.1 ? 'wind_high' : null, { vol: far * fog * hush * (0.08 + 0.6 * clamp((me.y - 12) / 20)) }); loop('water', room === 'slide_a' || room === 'slide_b' || room === 'bowl' ? 'wind' : null, { vol: 0.5, cut: 1400 });
    if (p.cp !== cp || C.road !== road) { const same = C.road === road; road = C.road; cp = p.cp; const c = C.checkpoints[cp]; if (c?.y > 10) back.at(Q.rests.find(q => q.key === c.key)); if (same && cp > 0 && road !== 'east' && c && !told('r.' + c.key)) { tell('r.' + c.key); X.audio?.play?.('lantern'); w.fx.burst?.('dust', c.x, c.y + 0.4, c.z); ui.say(t(c.key === 'gate' ? 'pk.up' : 'pk.rest'), { icon: 'lantern', ms: 2200 }); if (c.key === 'oever') lift('diepbek'); } }
    if ((lampT -= dt) < 0) { lampT = 0.3; w.lampsOf([lan, ...(room ? [] : [{ x: Q.camp.x, y: Q.camp.y + 1, z: Q.camp.z, power: 1.2, lit: true }, ...east.lights()]), ...(X.hornfires || []), ...(town?.lights() || [])]); if (lit() !== shown) shown = lit(); }
  }
  let lampT = 0; const L3 = new THREE.Vector3(), stopLens = ui.each?.(dt => { // after the camera: a film, and the ground that shakes softly
    if (gone) return;
    if (film) {
      // Ease into the existing long pan from the actual eye, orientation
      // and field of view. A cut used to move 65% of the way in one frame.
      film.t += dt;
      const enter = ease(film.t / min(0.65, film.sec * 0.45));
      const k = enter * (0.65 + 0.35 * ease(film.t / film.sec));
      camera.position.set(...film.e.map((v, i) => mix(film.e0[i], v, k)));
      camera.fov = mix(film.f0, camera.aspect < 0.85 ? 62 : 48, enter);
      camera.updateProjectionMatrix(); camera.lookAt(L3.set(...film.l));
      camera.quaternion.slerp(film.q0, 1 - enter);
    }
    if (cam.shake !== false && shake > 0.01) { const k = shake * shake * 0.07; camera.position.x += k * sin(T * 31); camera.position.y += k * sin(T * 37 + 1); camera.rotateZ(k * 0.06 * sin(T * 23)); }
  });

  // the name at the top (nametag.js) and the line that says what would be nice to do now
  const tags = FIVE.map(g => ({ id: 'giant.' + g.id, giant: true, name: g.name, get on() { const o = figure[g.id]?.o; return !!o?.B?.body && o.B.root.visible && drawn(g.id) && o.state !== 'wait' && !playing; }, get have() { return bowed(g.id); }, b: { x: g.x, y: max(g.y, -44), z: g.z, get h() { return GI.at(g.id)?.B?.h || 6; } }, wild: { id: 'giant.' + g.id, species: g.id, level: g.team[0][1], stage: 1 } }));
  const wish = () => { if (quiet || playing) return null; const n = FIVE.filter(g => bowed(g.id)).length; return n >= 5 ? null : n === 4 ? { key: 'pk.w4', text: ['pk.w4'], icon: 'lantern', soft: true } : { key: 'pk.w' + n, text: ['pk.w', { n, m: 5 }], icon: 'lantern', soft: true }; };

  // for the tests: ?at=name
  const bridge = Q.bridges[0];
  const HERE = { door: [0, -12, -44, PI], quarry: [C.guards[0].stand.x, 46, C.guards[0].stand.z, C.guards[0].stand.yaw], isle: [18.4, -44, 8.6, PI / 2], slide: [-41, -19.2, -26.6, 0], stairs: [0, -12, -53, PI], foot: [30, 0, 34, -2.4], bridge: [bridge.x, bridge.y0, bridge.z0, PI], holle: [0, -24, -84, PI], ...Object.fromEntries(Q.rests.map(r => [r.key, [r.x, r.y, r.z, r.yaw]])) };
  HERE.maze = HERE.tempel; // the east doorway, clear of the wall between the first two cells
  const where = n => { const q = HERE[n] || HERE.camp; return { x: q[0], y: q[1], z: q[2], yaw: q[3] }; };
  const ready = createRock({ w, look, C }).then(o => { if (gone) return o.dispose(); R = o; if (Q.opened) R.door = 1; for (const q of LIFT) if (open(q.id)) lift(q.id); if (room) { hide(false); hide(true); } }).catch(e => console.warn('sky: the mountain without its picture', e));
  return {
    later: () => east.later(), /* world.js: warm */ get town() { return town; },
    get near() { return near; }, get road() { return road2; }, get grip() { return road2?.grip ?? null; }, get busy() { return !!busy || !!road2?.riding; }, get stands() { return !busy && !!road2?.riding; }, get view() { return view; }, get room() { return room; }, get rock() { return R; }, GI, SIGNS, get giants() { return tags; }, get wish() { return wish(); }, get playing() { return playing; }, lair: LAIR, ...createShown(store), meet, sight, bowed, lights, opening, choose, update, where, first: begin, hands(r) { road2?.hands(r); }, pose(o) { road2?.pose(o); }, light: (x, y, z) => R?.light(x, y, z) || [0.4, 0.45, 0.6, 0.5], get menuOpen() { return !!sheet; }, stop() { sheet?.(); road2?.stop(); },
    sign(k) { const s = SIGNS.find(q => q.key === k); if (s) { s.t = 0; s.go = s.b = 0; } }, flash: () => R?.flash(1), get shake() { return shake; },
    dispose() { gone = true; sheet?.(); stopLens?.(); for (const [, r] of naps.splice(0)) r(); hide(false); cam.indoors = 0; cam.walls = null; w.veil = 0; w.hush = 0; w.lampsOf(); const N = look.U?.fogN?.value; if (N) { N.z = -9; N.w = -33; } GI.dispose(); way?.dispose(); terrace?.dispose(); yard?.dispose(); town?.dispose(); east.dispose(); road2?.dispose(); bird?.removeFromParent(); chain?.removeFromParent(); chain?.dispose(); css.remove(); root.remove(); R?.dispose(); },
  };
}

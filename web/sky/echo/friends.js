// WOLKENTUIN: colleagues who play in this land right now. You see their character walk, with a first name above it, and you can wave to each other.
// Only there while "Samen spelen" is on in the book (it is off until you put it on): then you see them and they see you, never the one without the other.
// The talking is in together.js. Without a connection, or when the picture is not in view, nobody is there and the game is as it always was.
//   const F = createFriends({ w, C, me, X, ui, audio, save, t, call, here, line, trials, climb })     line, call: how to talk (play.js brings pretend ones)
//   quiet() -> true: a film or a game of its own, nobody is drawn      fight() -> null, or your own fight ({ x, z } of your animal, or true): friends stay, but thin and out of the way
//   crowd() -> the animals, arms() -> weapons are carried in this land: what a friend holds, his blows, his spells and who walks with him are drawn by mates_show.js
//   mount() -> the animal you ride (ride.js: back) or null: the others hear its kind and where it stands, and draw you on it (mates_walk.js)
//   climb() -> the race to the sky castle (race.js) or null: who strikes the gong takes along who stands near it
//   Talking to each other (the balloons, the button and the line to type in) is chat.js; it is made here.
//   F.set(on)      F.update(dt, real)      F.near  somebody to wave to, for the button      F.dots  for the map      F.names, F.state  for the book
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createTogether, createLine, createLimit, SAYS } from './together.js';
import { createChat, HEAR } from './chat.js';
import { floorAt } from '../sim.js';
import { createTeller, doingOf, fightOf, rides, RIDE } from './mates_say.js';
import { helm } from './helm.js'; // WORN
import { createFoes } from './mates_foes.js';
import { createPack, gather } from './mates_pack.js';
import { createAlong } from './mates_along.js';
import { RISE, risen } from './mates_rise.js'; // ENTRANCE: a giant that wakes for him wakes for you too
import { stillThere, fought } from './same_fight.js';

const ALONG = 8; // metres from a friend's fight at which you see the small sign to fight along
const FAR = 85, BODIES = 5, LIGHT = 3.5, HELLO = 7, RACE = 40, BACK = 9000, NAMES = ['#fff3d6', '#dcefe2', '#f7dfd6', '#dfe6f5', '#f1e0f0']; // metres you see somebody at, figures at once, metres from where the light figure is enough, metres for a wave, metres to run along with somebody who just began, ms you can wave back
const SAID = [], says = createLimit(SAYS, SAID), pace = () => says(Date.now()); // when you said something: one count for this page, whatever land you are in and however often you leave
const hash = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };

export function createFriends({ w, C, me, X, ui, audio, save, t, call = null, here = 'isles', line = null, trials = () => null, climb = () => null, games = () => null, quiet = () => false, store = null, same = null, busy = () => '', rise = () => null, mount = () => null, crowd = () => null, wild = () => null, lair = () => null, film = () => false, fight = () => null, giant = () => null, tale = () => null, along: strike = () => {}, joining = () => null, join = () => {}, arms = () => true, dance = () => null, place = () => null, calm = false, root = null, menu, input }) {
  const group = new THREE.Group(), figs = new Map(), greeted = new Set(), doc = w.renderer.domElement.ownerDocument, win = doc.defaultView, conf = win.STAFF_CONFIG || {}, talk = line || (conf.url && conf.key ? o => createLine({ url: conf.url, key: conf.key, ...o }) : null), can = !!(call && talk);
  let hat = helm.shown; /* WORN */ const OUT = {}, nearby = [], say = createTeller(), web_ = () => win.performance.now(); const along = createAlong({ zh: t.lang === 'zh' }); /* TOGETHER: any animal with everybody (mates_along.js) */ const foes = createFoes({ along, w, C, me, crowd, wild, lair, same, ours: id => (G?.id === id ? G : held?.id === id && real < held.until ? held : null), tagged: P => !!figs.get(P.id)?.tag?.visible, reduced: calm }); let checks = 0, check = null, told = null; // say: what you hold, who walks along, your fight (mates_say.js)
  const time = (now, sent, got) => { checks = 0; same?.measure(now, sent, got); recheck(); }, recheck = () => { clearTimeout(check); if (!same || same.about < 350 || checks++ >= 2) return; check = setTimeout(async () => { if (!T) return; const a = web_(), q = await call('together').catch(() => null); if (T && q) same.measure(q.now, a, web_(), false); recheck(); }, 15000); }; // a slow answer says less well what time it is: asked twice more at most
  const STANDS = (x, z, y) => Math.abs(floorAt(C, x, z, y + 0.7) - y) < 1.2, pack = createPack({ zh: t.lang === 'zh', tell: s => ui.say(s, { icon: 'heart', ms: 4200 }) }); let G = null, held = null; // TOGETHER: one giant with everybody. G: the one you fight now; held: your own bows or rises first, before you see the friend's again
  let T = null, on = false, waving = 0, near = null, built = -9, real = 0, road = null, lastRun = null, said = null, gong = null, leave = null; const ears = new Set(), door = { send: m => T?.race(m), hear: f => { ears.add(f); return () => ears.delete(f); } }; /* race.js: join(mates) */ const plays = new Set(); let table = null; const tables = () => { const G = games(); if (T && G && !table) G.join(table = { G, get me() { return T?.id; }, list: () => [...(T?.people.values() || [])].map(P => ({ id: P.id, name: P.name })), send: m => T?.game(m), hear: f => { plays.add(f); return () => plays.delete(f); }, again: (P, m) => { for (const f of [...plays]) f(P, m, true); } }); else if (table && (!T || G !== table.G)) { table.G.join(null); table = null; plays.clear(); } }; /* games */ group.name = 'friends'; group.userData.first = true; w.scene.add(group);
  // Who you are for the others is a made-up `i`. It stays the same when you load the page again, in this tab and on this day only, so that who does not want to hear you does not have to say so again. It is taken out while in use: a copy of the tab is somebody else.
  const ME = 'sky.mate', day = () => Math.floor(Date.now() / 864e5), take = () => { try { const o = JSON.parse(win.sessionStorage.getItem(ME)); win.sessionStorage.removeItem(ME); return o?.d === day() ? o : null; } catch { return null; } }, keep = o => { try { if (o?.id) win.sessionStorage.setItem(ME, JSON.stringify({ id: o.id, name: o.name, d: day(), s: SAID })); } catch { /* closed */ } }; let was = null;
  const chat = can && root && ui.layer ? createChat({ w, me, X, ui, audio, t, root, quiet, menu, input, figs, send: v => T?.say(v) ?? -1, up: () => T?.state === 'on' }) : null;

  let show = null, asked = false, over = false, away_ = null; const draws = () => { if (asked) return; asked = true; import('./mates_show.js').then(m => { if (!over) { show = m.createShow({ w, C, me, audio, beasts: crowd, arms, calm }); away_ = m.aside; } }).catch(e => { console.warn('sky: friends without their weapons', e); }); }; // fetched when the first friend has a body
  const step = (F, dt, own) => { const [x, z] = own && away_ ? away_(F.o, w.camera.position, me, own) : [0, 0], k = Math.min(1, dt * 6); F.ax = (F.ax || 0) + (x - (F.ax || 0)) * k; F.az = (F.az || 0) + (z - (F.az || 0)) * k; if (Math.abs(F.ax) + Math.abs(F.az) < 0.01) F.ax = F.az = 0; }; // before your own fight he stands a step aside

  // ---------------------------------------------------------------- the name above somebody: small near by, and from afar still to be read, with a little point under it
  function tag(name, i) {
    const k = doc.createElement('canvas'), g = k.getContext('2d'), font = '600 40px system-ui, "PingFang SC", "Noto Sans SC", sans-serif'; g.font = font; const b = Math.min(300, Math.ceil(g.measureText(name).width) + 44); k.width = b; k.height = 84;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(38,52,54,.72)'; g.beginPath(); g.roundRect(2, 2, b - 4, 60, 30); g.moveTo(b / 2 - 11, 61); g.lineTo(b / 2, 78); g.lineTo(b / 2 + 11, 61); g.fill(); g.fillStyle = NAMES[i % NAMES.length]; g.fillText(name, b / 2, 34, b - 32);
    const m = new THREE.CanvasTexture(k); m.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); s.userData.wide = b / 84; s.renderOrder = 7; s.visible = false; group.add(s); return s;
  }
  const untag = F => { F.tag.removeFromParent(); F.tag.material.map.dispose(); F.tag.material.dispose(); };

  // ---------------------------------------------------------------- they come and go
  const look = P => ({ ...P.look, who: P.look.who });
  function come(P) { const F = { P, c: null, p: { ground: null, jumps: undefined, dead: 0, stun: 0 }, o: {}, X: {}, tag: null, d: 1e3, wave: 0, face: 0, run: null, runT: 0 }; F.tag = tag(P.name, hash(P.id)); figs.set(P.id, F); if (!greeted.has(P.name)) { greeted.add(P.name); ui.say(t('together.here', { n: P.name }), { icon: 'person' }); audio.play?.('pick', { vol: 0.5 }); } }
  function go(P) { const F = figs.get(P.id); if (!F) return; chat?.gone(P); figs.delete(P.id); foes.leave(P); pack.leave(P.id); along.leave(P.id); bare(F); untag(F); if (near?.F === F) near = null; }
  function bare(F) { show?.drop(F); if (F.c) { w.people.remove(F.c.id); F.c = null; } }
  const roadOf = () => { const q = trials(); return q ? { now: q.now ?? q.run ?? null, last: q.last ?? null, start: q.start } : null; }; // echo/trials.js: the run you are on, the last one you finished, and how to begin one
  const run = (P, id, s) => { const F = figs.get(P.id); if (!F) return; if (s > 0) { F.run = null; if (road?.id === id || lastRun?.id === id || F.d < 40) ui.say(t('together.time', { n: P.name, s: s.toFixed(1) }), { icon: 'flag', ms: 4200 }); } else { F.run = id; F.runT = 14; } };
  const wave = P => { const F = figs.get(P.id); if (!F) return; F.wave = 1.9; if (F.d < 30) audio.play?.('pick', { vol: 0.6 }); };
  const start = () => { if (T || !on || !can || doc.hidden) return; was = take(); if (Array.isArray(was?.s) && !SAID.length) SAID.push(...was.s.filter(Number.isFinite).slice(-6)); T = createTogether({ say, before: was, pace, ask: () => call('together'), line: talk, me: () => ({ look: save.look }), here, on: { time, come, go, wave, run, word: (P, v) => chat?.heard(P, v), copy: () => chat?.copy(), game: (P, m) => { for (const f of [...plays]) f({ id: P.id, name: P.name }, m); }, race: (P, m) => { for (const f of ears) f({ id: P.id, name: P.name }, m); }, look: P => { const F = figs.get(P.id); if (!F) return; if (F.c) w.people.dress(F.c, look(P)); } } }); }, unjoin = () => { leave?.(); leave = gong = null; }, stop = () => { unjoin(); setTimeout(tables); clearTimeout(check); if (same) { same.on = same.with = false; same.folk.length = 0; } if (T) { keep(T.name === '?' ? was : T); T.close(); } T = null; nearby.length = 0; built = -9; waving = 0; if (X.anim === 'wave') X.anim = null; for (const F of [...figs.values()]) go(F.P); near = null; };
  const seen = () => { if (doc.hidden) stop(); else start(); }, away = () => stop(); doc.addEventListener('visibilitychange', seen); win.addEventListener('pagehide', away); win.addEventListener('pageshow', seen);

  function body(F, dt, own) {
    const { o, p, c } = F; let { x, y, z } = o; step(F, dt, own); x += F.ax; z += F.az; const floor = floorAt(C, x, z, o.y + 0.7); if (floor > -1e8 && (o.ground && Math.abs(floor - y) < 0.6 || y < floor)) y = floor; // on the ground he follows it, whatever we heard
    const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); const room = F.ride ? 1.3 : 0.75; /* an animal is broader */ if (d < room && Math.abs(y - me.y) < 1.4) { const a = d > 0.05 ? Math.atan2(dx, dz) : hash(F.P.id) % 628 / 100, k = room; F.out = a; x = me.x + Math.sin(a) * k; z = me.z + Math.cos(a) * k; } // nobody stands inside you
    for (const k of ['vx', 'vy', 'vz', 'glide', 'rail', 'sinking', 'lift']) p[k] = o[k]; p.x = x; p.y = y; p.z = z; p.yaw = o.yaw; p.ground = o.ground ? GROUND : null; p.air = o.ground ? 0 : (p.air || 0) + dt; p.slide = o.slide ? 0.3 : 0; p.dive = o.dive ? 1 : 0; p.climb = o.climb ? 0.3 : 0; p.flip = o.flip ? 0.3 : 0; p.vine = o.vine ? VINE : null; c.busy = !!F.fight || !!o.climb || o.anim === 'sit'; /* his wings stay folded in a fight and on an animal (wear.js) */
    const V = F.X; V.x = x; V.y = y; V.z = z; V.yaw = o.yaw; V.still = true; F.wave = Math.max(0, F.wave - dt); V.anim = F.wave > 0 && Math.hypot(o.vx, o.vz) < 1.5 ? 'wave' : o.anim; V.face = F.wave > 0 ? 'happy' : undefined; if (F.wave > 0 || d < 4 && !F.fight) V.look = [me.x, me.y + 1.35, me.z]; else V.look = undefined; const S = F.wave > 0 || F.fight ? null : chat?.speaker; if (S && S.id !== F.P.id && Math.hypot(S.x - x, S.z - z) < HEAR) V.look = [S.x, S.y, S.z]; /* everybody looks at who speaks */ const lips = chat?.face(F.P.id); if (lips) V.face = lips;
    F.y = y; F.x = x; F.z = z; F.riding = o.anim === 'sit' && rides(F.P); dance()?.mate(F, V); place()?.mate?.(F, V, dt); /* what this land lets you do: lying on the beach */ if (F.spot) { F.x = x = F.spot.x; F.y = y = F.spot.y; F.z = z = F.spot.z; V.yaw = F.spot.yaw; } /* he plays over the net (echo/beach/volley_play.js) */ show?.before(F, dt); if (F.riding) { V.anim = null; const at = SEAT; at.x = x; at.y = y; at.z = z; at.yaw = o.yaw; at.vx = o.vx; at.vz = o.vz; if (show?.mount(F, at, dt)) { x = at.x; z = at.z; F.y = y = at.y; } } else if (F.ride) show?.mount(F, SEAT, dt, F.ride = false); const e = w.camera.position; w.people.pose(c, p, x, y, z, V.yaw, dt, real, V); if (Math.hypot(e.x - x, e.y - y - 1, e.z - z) < (own ? 1.8 : 0.9)) c.root.visible = false; show?.after(F, dt);
  }
  const GROUND = { look: 'grass' }, VINE = {}, SEAT = {}; // SEAT: where his animal stands, then where he sits

  return {
    stay: (l, now) => stillThere(l, fought(foes.all), now, C.homes || []), // which animals are there: also the ones that a friend is still fighting
    can, foes, pack, along, chat, get beside() { let d = 99; for (const F of figs.values()) if (F.o.x != null && Math.abs(F.o.y - me.y) < 4) d = Math.min(d, Math.hypot(F.o.x - me.x, F.o.z - me.z)); return d; }, /* metres to the nearest friend */ get on() { return on; }, get near() { return near; }, figs, get talk() { return T; },
    get state() { return !on ? 'off' : T?.state || 'wait'; }, get names() { return [...figs.values()].map(F => F.P.name); }, get dots() { return [...figs.values()].filter(F => F.o.x != null).map(F => ({ x: F.o.x, z: F.o.z, name: F.P.name, color: '#b5402f', r: 4.4 })); },
    set(v) { on = !!v; if (on) start(); else { stop(); greeted.clear(); chat?.clear(); } },
    update(dt, tm) {
      real = tm; if (waving > 0 && ((waving -= dt) <= 0 || Math.hypot(me.vx, me.vz) > 1.5)) { waving = 0; if (X.anim === 'wave') X.anim = null; } tables(); if (!T) return;
      // Copy just the transmitted pose. The runner also owns course, input
      // and animation state that other players never need.
      const M = mount(), at = M ? M.root.position : X; /* you ride: where the animal stands, the others put you on its back */ OUT.x = at.x ?? me.x; OUT.y = at.y ?? me.y; OUT.z = at.z ?? me.z; OUT.yaw = X.yaw ?? me.yaw;
      OUT.vx = me.vx; OUT.vy = me.vy; OUT.vz = me.vz; OUT.anim = X.anim;
      OUT.ground = !!me.ground; OUT.glide = me.glide; OUT.slide = me.slide > 0; OUT.vine = !!me.vine;
      OUT.rail = me.rail; OUT.dive = me.dive > 0; OUT.climb = me.climb > 0; OUT.sinking = me.sinking; OUT.flip = me.flip > 0; OUT.lift = me.lift;
      if (store && (store.state !== told || hat !== helm.shown)) { hat = helm.shown; say.wear(told = store.state); } const up = rise(); if (up) say.doing(RISE + up[0], up[1]); else say.doing(M ? RIDE + M.id : busy(), X.anim === 'wave' ? '' : X.anim); if (same) { same.on = T.state === 'on'; same.with = same.on && !!T.people.size; }
      T.update(OUT);
      const g = climb(); if (g !== gong) { unjoin(); gong = g; leave = g?.join(door) || null; }
      const R = roadOf(); if (R?.now?.id !== road?.id) { road = R?.now || null; if (road) T.run(road.id, 0); } if (R?.last && R.last !== lastRun) { if (said) T.run(R.last.id, R.last.s); lastRun = R.last; } said ||= true;
      near = null; nearby.length = 0; if (same) same.folk.length = 0; G = giant(); if (G) held = { id: G.id, until: real + (G.e.hp <= 0 ? 14 : 2) }; if (!figs.size) { pack.update(G?.e || null); along.own(null); show?.frame(dt, nearby); return foes.draw(dt, !film(), !!fight()); } for (const F of figs.values()) { const o = F.o; if (!F.P.at(o)) continue; F.fight = fightOf(F.P, web_()); if (!fight()) risen(F, F.P.tale && F.P.track ? doingOf(F.P) : F.P.doing, lair(), o, me, audio); foes.see(F.P, F.fight, o); pack.hear(F.P.id, F.P.name, F.fight); along.hear(F.P.id, F.P.name, F.fight); if (F.P.beaten?.length) F.P.beaten = F.P.beaten.filter(id => !foes.beaten(F.P, id) && real - (F.came ??= real) < 60); const Z = !G && foes.where(F.P, F.fight); gather(F, G?.at || Z?.at, dt, STANDS, Z?.f); /* asked for once a picture: what happened in it is said only once */ const v = Math.hypot(o.vx, o.vz); o.pace = (o.pace || 0) + (v - (o.pace || 0)) * Math.min(1, dt * 9); o.still = o.pace < 0.4 ? (o.still || 0) + dt : 0; same?.folk.push(o); } pack.update(G?.e || null); along.own(tale()?.F || null); /* also in a fight: the animals look at them as well */ foes.draw(dt, !film(), !!fight()); if (quiet()) { for (const F of figs.values()) { if (F.c) F.c.root.visible = false; F.tag.visible = false; } show?.hide(); return; } /* a film, a duel, the arena: nobody walks through it */ const own = fight() || null; const cam = w.camera.position, dot = 2 * Math.tan((w.camera.fov || 50) * Math.PI / 360) / (w.renderer.domElement.clientHeight || 800) /* one dot of the screen, a metre away */, L = nearby; for (const F of figs.values()) { if (F.o.x == null) continue; F.d = Math.hypot(F.o.x - me.x, F.o.y - me.y, F.o.z - me.z); if (F.runT > 0) F.runT -= dt; L.push(F); } L.sort((a, b) => a.d - b.d);
      L.forEach((F, i) => {
        const o = F.o, show = i < BODIES && F.d < (F.c ? FAR + 6 : FAR); if (!show) bare(F); else if (!F.c && real - built > 0.6) { built = real; F.c = w.people.make('mate:' + F.P.id, look(F.P)); F.c.lightAt = LIGHT; F.since = real; F.seen = false; F.n = 0; draws(); }
        if (F.c && !F.seen) {
          // A nearby friend should not wait behind distant scenery in the
          // shader queue. Keep the name and wave prompt with their body.
          F.seen = ++F.n > 3 && !w.look.isWaiting?.(F.c.root) && (F.c.model?.visible !== false || real - F.since > 20);
          F.c.root.userData.first = !F.seen && F.d < 14;
        }
        if (F.c) { try { body(F, dt, own); F.lame = false; } catch (e) { if (!F.told) { F.told = true; console.error('sky: a friend', e); } F.lame = true; F.x = o.x; F.y = o.y; F.z = o.z; } /* one friend that goes wrong is not seen in this picture, and the others, the animals and the buttons go on */ if (!F.seen || F.lame) F.c.root.visible = false; } else { F.x = o.x; F.y = o.y; F.z = o.z; }
        const s = F.tag, far = Math.hypot(cam.x - F.x, cam.y - F.y - 1.9, cam.z - F.z), k = far * dot * (F.d < 8 ? 33 : F.d < 22 ? 29 : 25); s.visible = far > 1.2 && (F.lame || (F.c ? F.seen && F.c.root.visible : !show)) && F.d <= 160 && !chat?.over(F.P.id) /* then his name is in the balloon */; s.position.set(F.x, F.y + 1.84 + k * 0.5, F.z); s.scale.set(k * s.userData.wide, k, 1); s.material.opacity = F.d > 160 ? 0 : (F.d > 22 ? 0.72 : 1) * (own ? 0.45 : 1);
        const id = F.run, race = id && F.runT > 0 && !R?.now && R?.start && F.d < RACE ? id : null; if ((!near || race) && (race || F.c && F.seen && F.d < HELLO && Math.abs(o.y - me.y) < 3)) {
          const back = T && win.performance.now() - F.P.waved < BACK && !(F.back > F.P.waved); near = race ? { F, id: 'run.' + F.P.id, d: 2, x: F.x, y: F.y, z: F.z, icon: 'flag', label: t('do.runWith'), name: F.P.name, use() { F.runT = 0; R.start(race); } }
            : waving > 0 || Math.hypot(me.vx, me.vz) > 3.5 ? null : { F, id: (back ? 'back.' : 'wave.') + F.P.id, d: back ? Math.max(0.8, F.d - 3) : F.d + 2.5 /* whatever else is near goes first */, x: F.x, y: F.y, z: F.z, icon: 'hand', label: t(back ? 'do.waveBack' : 'do.wave'), name: F.P.name, use() { F.back = win.performance.now(); waving = 1.6; X.anim = 'wave'; T?.wave(); } };
        }
      });
      const J = own ? null : joining(), H = own || J || !strike(true) ? null : foes.hit(me, ALONG); if (own) near = null; else if (J && pack.of(J.id).some(q => !q.done)) near = { F: L[0], id: 'pack.' + J.id, d: 1, x: J.x, y: J.y, z: J.z, icon: 'heart', label: pack.text('join'), name: pack.of(J.id).map(q => q.name).slice(0, 2).join(', '), use: join }; else if (H) near = { F: figs.get(H.S.P.id) || L[0], id: 'along.' + H.q.id, d: 1, x: H.q.E.x, y: H.q.E.y, z: H.q.E.z, icon: 'heart', label: t('together.along'), name: H.S.P.name, use: () => strike() }; else for (const F of L) { const q = F.c && F.seen && dance()?.offer(F); if (q) { near = { F, name: F.P.name, x: F.x, y: F.y, z: F.z, ...q }; break; } } show?.frame(dt, L, own, G && pack.of(G.id).length || along.any ? 3 : 0);
    },
    watch(tale, fell) { say.watch(tale, fell); }, // after every step of the rules: is there a fight, and what happened in it
    mirror(ms) { say.mirror(ms); }, // MIRROR: your copies walk with you
    keep() { if (!T || OUT.x == null) return; say.doing('book', ''); T.update(Object.assign(OUT, { vx: 0, vy: 0, vz: 0, anim: null })); }, // a book is open: you stand where you stood, and hear who comes and goes
    told(id) { say.beat(id); }, // you beat this one: who comes in a moment finds it away as well
    get show() { return show; },
    dispose() { on = false; over = true; stop(); show?.dispose(); show = null; foes.dispose(); chat?.dispose(); doc.removeEventListener('visibilitychange', seen); win.removeEventListener('pagehide', away); win.removeEventListener('pageshow', seen); group.removeFromParent(); },
  };
}

// CLOUD GARDEN: the game. Loads the isles, lets you walk in them with one touch, and
// brings the parts together: who lives there (echo/wild, pack, home), what you do with
// them (echo/arena, rise), the wonders, the guide, the book and the photos.
// start() is called by the app and by play.html; it knows nothing about work.
//
// The first picture is the world and you; everything that lives comes in while you walk.
// A part that does not load is left out and the rest goes on.
import { DT, createRace, newRunner, floorAt, P } from './sim.js';
import { openPlace, placeOf, LANDS } from './courses.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { texts } from './texts.js';
import { createProfile } from './profile.js';
import { deviceTier, lowerTier, createPace, frameMode, lastStep, keepStep, lostCard, leanOf, scoreOf } from './device.js';
import { heading } from './camera.js';
import { lasting } from './again.js';
import { within, share, leave } from './fetch.js';
import { createMeter } from './echo/meter.js';
import { createStore } from './echo/store.js';
import { createWay, wishOf } from './echo/guide.js';
import { createLights } from './echo/lights.js';
import { createWatch, brokeOff } from './echo/watch.js';
import { createFeel, nearby } from './echo/feel.js'; // feel
import { STARTERS } from './echo/rules/core.js';
import { BY_ID, FAMILIES, isFoe } from './echo/rules/species.js';
import { canGrow, nameOf, xpFor } from './echo/rules/grow.js';
import { skyAt } from './echo/rules/clock.js';
import { wildsAt } from './echo/rules/wilds.js';
import { allowed } from './echo/rules/wear.js';
import { allowedWing, wingsOf } from './profile.js'; // PRINCESS WINGS
import { PERSON, foodFor, familyAt } from './echo/rules/treasures.js';
import { sameGround } from './combat/same_ground.js';
import { moor } from './places/wharf.js';
import { treadOf } from './moves.js'; // OWN MOVES
import { createSame } from './echo/same_clock.js';

const quiet = new Proxy({}, { get: () => () => {} }); // no sound: every call does nothing
const mix = (a, b, k) => a + (b - a) * k, wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const HUNTING = ['isles', 'peak', 'castle', 'bellwater', 'skerry', 'haunt']; // the lands of profile_replay.js where animals live
const COMMON = ['common', 'uncommon'], shy = w => !COMMON.includes(BY_ID[w.species].rarity);

export const start = lasting(begin); // it gets up again by itself: again.js
async function begin({ root, lang = 'en', me = {}, onExit = () => {}, opts = {}, call = null, life }) {
  const doc = root.ownerDocument, win = doc.defaultView, t = texts(lang), zh = t.lang === 'zh', el = doc.createElement('div'); el.className = 'sky'; el.lang = t.lang;
  const canvas = doc.createElement('canvas'); canvas.className = 'sky-canvas'; el.append(canvas); root.append(el);
  const id = me.id || 'me', save = createProfile(id), input = createInput(el, () => save.settings), ui = createUI(el, t);
  let audio = quiet, closed = false, w = null, store = null, raf = 0; const clean = [], listen = (o, n, f, q) => { o.addEventListener(n, f, q); clean.push(() => o.removeEventListener(n, f, q)); };
  import('./audio.js').then(m => { if (!closed) { audio = m.createAudio(); audio.set({ sfx: save.settings.sfx, music: save.settings.music }); parts.audio = audio; const mine = audio; import('./echo/say.js').then(m => { mine.speak = m.createSay(() => mine); }, () => {}); } }).catch(() => {});
  ui.show('load'); ui.again(life.why); if (life.why || opts.from || opts.back) ui.on.stay(); /* you were already playing, however you hold it */ let came = Date.now(), made = 0, drawn = 0, came_ = -1; const began = came; const bar = () => { const s = share(); if (s !== came_) { came_ = s; came = Date.now(); } ui.loading(0.7 * (s < 0 ? made : 0.6 * s + 0.4 * made) + 0.3 * drawn); }, loading = k => { came = Date.now(); made = k; bar(); }; loading(0.06); /* how much is in (in bytes), how much of it stands, and how much the graphics card has drawn once */ const parts = { audio: quiet };
  function close(told) { if (closed) return; closed = true; stand(true); win.cancelAnimationFrame(raf); for (const f of clean) f(); for (const k of ['prize', 'gift', 'mirror', 'ask', 'pals', 'light', 'snow', 'quest', 'questmark', 'tales', 'guest', 'habitat', 'craft', 'combat', 'minimap', 'friends', 'online', 'dance', 'touch', 'meal', 'nametag', 'duel', 'photo', 'book', 'stone', 'faces', 'resto', 'alive', 'village', 'temples', 'dragons', 'finds', 'discover', 'trials', 'night', 'travel', 'wonders', 'home', 'ride', 'pack', 'wild', 'beasts']) try { parts[k]?.dispose?.(); } catch { /* it is going anyway */ } parts.arena?.stop?.(); lights?.dispose(); store?.close(); audio.close(); input.destroy(); ui.destroy(); w?.dispose(); el.remove(); if (told) onExit(); }
  const gone = { close() {} }, broken = e => { if (closed) return gone; console.error(e); if (opts.from || key !== 'isles' && LANDS.includes(key)) { nap(60).then(() => life.go({ place: opts.from || 'isles', from: null, back: key, at: null })); return { close: () => close(false), debug: {} }; } /* a land that does not come: back to where you came from */ if (!life.why && el.isConnected && !/webgl/i.test(e?.message || '')) { nap(1200).then(() => life.again('load')); return { close: () => close(false), debug: {} }; } ui.show('wrong'); ui.on.exit = () => close(true); return { close: () => close(false), debug: {} }; }; // once more by itself, then we ask
  life.hold({ close: () => close(false) }); ui.on.retry = () => life.again('asked'); ui.on.exit = () => close(true);
  const fills = setInterval(() => (state === 'load' ? bar() : clearInterval(fills)), 150); clean.push(() => clearInterval(fills));
  // A cold shader compile can outlast the network watchdog. Rebuilding the
  // same world in mid-compile only starts that work over. Keep manual retry.
  let warming = false;
  const hangs = setInterval(() => { if (!el.isConnected) return close(false); if (state !== 'load' || doc.hidden) { came = Date.now(); return; } const s = (Date.now() - came) / 1000; if (s > 20) ui.slow(); if (s > (warming ? 120 : 45) && !life.why) life.again('slow'); }, 1000); clean.push(() => clearInterval(hangs)); // the way in: nothing new for 20 seconds, then there is a button; retry automatically once if progress stops
  let lights = null, stand = () => {}, state = 'load', iced = false; const nap = ms => new Promise(r => setTimeout(r, ms));

  const forced = opts.tier || (save.settings.quality !== 'auto' ? save.settings.quality : null), tier = forced || deviceTier(input.touch), key = opts.place || (LANDS.includes(save.at?.place) ? save.at.place : 'isles');
  let place, C; try {
    await new Promise(r => win.requestAnimationFrame(() => r()));
    if (brokeOff()) lostCard(); const plan = (key === 'isles' ? import('./places/isles.js') : openPlace(placeOf(key))).then(async m => { place = m; const c = open(sameGround(m.makeCourse({ level: 2 }))); c.bare = [...(c.bare || []), ...(await import('./echo/habitat/ground.js')).bareOf(key)]; for (const q of c.discover || []) c.bare.push(...q.bare); c.key ||= key; /* map */ C = c; if (m.PACK && m.PACK !== 'isles') import('./look.js').then(l => l.loadPack(m.PACK)).catch(() => {}); /* the models of the land alongside the rest: w.load joins the same promise and handles a failure */ return { C, PIECES: m.PIECES }; }), world = createWorld(canvas, { tier, plan, preloadIsles: key !== 'park', strict: !life.why, lean: Math.max(life.lean, leanOf()), onProgress: k => loading(0.08 + k * 0.7) }); await plan; t.add(C.texts);
    store = createStore({ call, id, C: key === 'isles' || C.homes?.length ? C : null, name: me.name || '' }); const opened = store.open().then(r => { if (key === 'skerry') import('./echo/snow.js').then(m => { if (!closed && m.standsHere(key, store.state.tales?.snow, store.now())) { iced = true; m.ahead(); } }).catch(() => {}); return r; }); [w] = await Promise.all([world, opened]); if (closed) { w.dispose(); return gone; }
    await w.load(place); if (closed) return gone; w.build(C); C.known?.(() => moor(C)); loading(0.9);
  } catch (e) { return broken(e); }

  // ------------------------------------------------------------ you, where you left off
  if (store.state.owned) save.setLook(allowedWing(allowed(save.look, store.state.owned.wear), store.state)); // only clothes you found, and the wings of who you saved
  if (PERSON[save.look.who] && !store.state.owned?.people?.includes(save.look.who)) save.setLook({ who: 'lan' }); // and only people who came along
  w.people.land = C; // where it is too low for open wings (wear.js)
  const cam = w.cam, you = w.people.make('me', save.look, { me: true }), was = save.at, stood = was?.place === key && store.state.started && !(opts.from && C.jetty), fits = stood && !C.big && !was.edition && Math.abs(floorAt(C, was.x, was.z, was.y + 0.6) - was.y) < 1.2, from = opts.from && C.jetty ? { x: C.start.x, y: C.start.y, z: C.start.z, yaw: C.start.yaw } : fits ? was : stood ? (await import('./places/big.js')).settle(C, was) : C.start; save.edition = C.edition; // an old spot goes along with its piece of the land, or to the nearest safe ground
  if (opts.who && !(PERSON[opts.who]?.secret && !store.state.owned?.people?.includes(opts.who)) && opts.who !== save.look.who) { save.setLook({ who: opts.who }); w.people.dress(you, save.look); }
  const p = newRunner('me', { look: save.look }), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.clock = 0; W.t = store.now() % 1440000 / 1000; // the time of the isles: what flies round is in the same place for everybody
  let foothold = null; import('./echo/foothold.js').then(m => { foothold = m.createFoothold(C); }).catch(() => {}); // firm ground to come back to (after the first picture: it is needed when you fall)
  let slide = null; import('./echo/slide.js').then(m => { slide = m.createSlide(C, { start: () => { audio?.play?.('slide'); w.fx?.burst?.('puff', p.x, p.y + .15, p.z, { n: 6 }); } }); }).catch(() => {}); // on every slide you sit down and slide by yourself
  const same = createSame({ store: () => store.now() }); // and stays so while you play together (echo/same_clock.js)
  const at = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, moving: false }, old = { x: 0, y: 0, z: 0, yaw: 0 }, G = { cut: true, hintT: 0, run: 0, looked: 0, still: 0, area: null, down: 0 }, X = { anim: null }; // at: where you are drawn; X: what the figure may do besides the rules
  function set(x, y, z, yaw) { p.x = x; p.z = z; p.y = floorAt(C, x, z, y + 1); if (!(p.y > -1e8)) p.y = y; p.yaw = yaw; p.vx = p.vy = p.vz = 0; p.ground = null; p.last = null; Object.assign(old, { x, y: p.y, z, yaw }); Object.assign(at, old); G.cut = true; cam.yaw = yaw; }
  set(from.x, from.y, from.z, from.yaw);
  const heaven = () => { const s = skyAt(store.now()); if (opts.weather) s.weather = opts.weather; if (opts.hour != null) { s.hour = opts.hour; s.phase = opts.hour < 0.29 ? 'morning' : opts.hour < 0.54 ? 'noon' : opts.hour < 0.75 ? 'dusk' : 'night'; } return s; }; // an hour that stays: only for trying things out (play.js)
  let scene = 0, acc = 0, real = 0, last = 0, sky = heaven();
  const play = () => state === 'play' && !scene;

  // ------------------------------------------------------------ a step of the rules
  const dir = { x: 0, z: 0 }, hands = { me: { x: 0, z: 0, jump: false, slide: false, use: false } }, I = hands.me, seen = {};
  function step() {
    if (play()) parts.ride?.step?.(DT); I.runScale = play() ? (parts.ride?.speed ?? 1) * (parts.resto?.pace ?? 1) : 1; old.x = p.x; old.y = p.y; old.z = p.z; old.yaw = p.yaw;
    const combat = parts.combat;
    if (combat?.paused) return;
    if (combat?.on) { const q = input.read(); if (q.x || q.z) G.hand = real; combat.move(q, I); }
    else if (play() && parts.resto?.busy) { guard('resto', o => o.hands(input.read())); Object.assign(old, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); I.x = I.z = 0; I.jump = I.slide = false; } // you sit or swing: the hands are for that
    else if (play() && parts.village?.busy) { guard('village', o => o.hands(input.read())); I.x = I.z = 0; I.jump = I.slide = false; } // you sit next to somebody
    else if (play() && parts.discover?.busy) { guard('discover', o => o.hands(input.read())); I.x = I.z = 0; I.jump = I.slide = false; } // you sit at a thing to discover
    else if (!play()) { I.x = I.z = 0; I.jump = I.slide = false; if (state === 'play') { const r = input.read(); const o = parts.duel?.on ? parts.duel : parts.touch?.on ? parts.touch : parts.trials?.on ? parts.trials : null; if (o) { const d = o.steer(r); I.x = d.x; I.z = d.z; /* in a fight you may walk round it; to an animal you walk up */ } } } else { const r = input.read(); steer(r); const calm = 1 - 0.4 * (parts.resto?.inside || 0); /* between the tables you do not run */ I.x = dir.x * calm; I.z = dir.z * calm; I.jump = r.jump; I.slide = r.act && !parts.ride?.on && !parts.carry?.on; if (r.act && !G.act && parts.ride?.on && parts.ride.sprint()) learn('sprint'); G.act = r.act; /* an animal never slides: there it is the sprint (ride_dash.js) */ G.push = Math.hypot(r.x, r.z); }
    same.steer(W, { C, hold: !!combat?.on || !!parts.duel?.on || !!parts.resto?.race?.on || !!parts.trials?.run, ride: !!p.ground?.move || !!parts.resto?.busy });
    slide?.before(p, I, { ride: !!parts.ride?.on, off: !!combat?.on || !!scene });
    W.step(hands); if (!combat?.on) slide?.after(p); if (!combat?.on && !C.fall) foothold?.step(p); if (combat?.live) combat.step(); if (combat && parts.friends) guard('friends', o => o.watch(combat.tale, p.dead > 0)); if (G.push > 0.2 || input.busy) G.hand = real; /* HANDS: a controller is a hand too */ /* a thumb that lies still on the stick is still a hand */ for (const e of W.ev) event(e); W.ev.length = 0; if (p.dead > 0 && !G.down) { G.down = 1; ui.cloud(true, true); }
  }
  function steer(r) { // the stick is read from the camera. Who keeps pulling it down runs on that way while the camera comes round, until the thumb does something else
    const m = Math.hypot(r.x, r.z), a = Math.atan2(r.x, r.z), b = G.back; if (b) { if (m > 0.25 && Math.abs(wrap(a - b.a)) < 0.6 && cam.hands <= 0) { dir.x = b.x * m; dir.z = b.z * m; return; } G.back = null; cam.round = false; }
    heading(cam.yaw, r.x, r.z, dir); if (!C.open || m < 0.5 || Math.abs(a) > 0.75 || cam.hands > 0 || !p.ground) { G.backT = 0; return; } if ((G.backT = (G.backT || 0) + DT) > 0.45) { G.back = { a, x: dir.x / m, z: dir.z / m }; G.backT = 0; cam.round = true; }
  }
  const buzz = ms => input.tick(ms);
  const feel = createFeel({ audio: () => audio, sights: l => nearby(parts, at, l, starters.map(o => ({ k: 's' + o.species, x: o.x, y: o.y + 0.5, z: o.z, like: true })).concat(G.still > 2 && w.camera ? [{ k: 'you', x: w.camera.position.x, y: w.camera.position.y, z: w.camera.position.z }] : [])) }), felt = { p: null, who: '', still: 0, idle: 0, night: 0, busy: false, lens: null }; // feel: a face, eyes and a small voice for who you are
  async function hop(q) { if (G.leaving || scene || parts.combat?.on) return; if (q.quick) { set(q.x, q.y, q.z, q.yaw ?? p.yaw); audio.play?.('glide'); w.fx.burst?.('petals', q.x, q.y + 1, q.z); G.wishT = 0; return; } /* inside one house: there at once, without a cloud */ G.leaving = true; audio.play?.('glide'); ui.cloud(true, true); await nap(200); if (closed) return; set(q.x, q.y, q.z, q.yaw ?? p.yaw); const end = performance.now() + 2500; if (parts.resto) await Promise.race([parts.resto.first(at), nap(2500)]); while (!closed && q.ready && performance.now() < end && !q.ready()) await nap(60); /* a friend you go to: he stands there when the cloud goes */ if (closed) return; ui.cloud(false, true); G.leaving = false; G.wishT = 0; } // a ride on a cloud: there at once
  function event(e) {
    const k = e.type; if (state === 'load' || k === 'finish') return; if (audio.on) audio.on(you.wings && !you.wings.away && (k === 'glide' || k === 'fold') ? { ...e, type: 'wings_' + k } : e, p, treadOf(e, you.who)); w.fx.on(e, p, W); feel.on(e, p); if (k === 'smash') w.smash(e, p);
    if (k === 'lantern') buzz(10); else if (k === 'smash' || k === 'hit') buzz(20); else if (k === 'land') { cam.kick(e.v); if (e.v > 14) buzz(12); } else if (k === 'respawn') { Object.assign(old, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); G.cut = true; G.down = 0; setTimeout(() => ui.cloud(false, true), 60); }
    if (k === 'jump') learn(e.k === 'long' ? 'long' : 'jump'); else if (k === 'jump2') learn('jump2'); else if (k === 'glide') G.glideAt = W.t; else if (k === 'slide' || k === 'dive' || k === 'wall' || k === 'smash') learn(k); else if (k === 'letgo') learn('rope');
  }

  // ------------------------------------------------------------ help: only what you need here, and only until you can do it
  const learn = m => { if (!play()) return; if (G.hint === m) tell(null); if (!seen[m] || real - seen[m] > 4) { seen[m] = real; save.learn(m); } };
  const tell = m => { if (G.hint === m) return; G.hint = m; G.hintT = 0; ui.hint(m, input.touch, input.where); };
  const LOW = P.H - 0.05, need = (m, n = 1) => save.knows(m) < n, spots = C.hints || [];
  const ahead = d => floorAt(C, p.x + Math.sin(p.yaw) * d, p.z + Math.cos(p.yaw) * d, p.y + 0.3);
  function blocked(d) { // something right before you: low enough to glide under, cracked, or a step up
    const x = p.x + Math.sin(p.yaw) * d, z = p.z + Math.cos(p.yaw) * d; let r = null;
    for (const s of C.near(x, z)) { if (s.gone || s === p.ground || s.kind === 'land') continue; if (x < s.x0 - 0.2 || x > s.x1 + 0.2 || z < s.z0 - 0.2 || z > s.z1 + 0.2) continue; const top = s.cy, foot = top - s.h; if (foot > p.y + LOW || top < p.y + 0.5) continue; if (s.crack) return 'crack'; if (foot > p.y + P.H_SLIDE - 0.2) return 'low'; if (top < p.y + 2.4) r = 'step'; } return r;
  }
  function help(dt) {
    G.hintT += dt; const v = Math.hypot(p.vx, p.vz), air = !p.ground; let m = null;
    if (G.push > 0.3) { G.run += dt; if (G.run > 1.2) learn('move'); } if (p.glide && W.t - (G.glideAt || W.t) > 0.5) learn('glide'); if (G.looked > 160) learn('look'); if ((G.lookT = (G.lookT || 0) - dt) < 0) { G.lookT = 0.12; G.wall = p.ground && !p.rail ? blocked(1.5) : null; }
    if (p.dead > 0 || p.stun > 0) m = null;
    else if (need('move') && G.run < 1.2) m = 'move';
    else if (p.vine) { if (p.vine.good === false) m = null; else if (p.vine.good || need('rope', 2) && (G.rope = (G.rope || 0) + dt) > 0.7 || G.hint === 'rope') m = 'rope'; }
    else if (air && p.wallT > 0 && need('wall', 2)) m = 'wall';
    else if (air && p.jumps >= 2 && p.vy < 1 && need('glide', 2) && !p.dived && floorAt(C, p.x, p.z, p.y) < p.y - 3) m = 'glide';
    else if (air && p.jumps === 1 && p.vy < 3 && need('jump2', 2) && ahead(2) < p.y - 1.5) m = 'jump2';
    else if (p.ground && !p.rail) { if (offer) m = null; else if (G.wall === 'low' && need('slide', 2)) m = 'slide'; else if (G.wall === 'crack' && need('smash')) m = 'smash'; else if (G.wall === 'step' && v > 1 && need('jump', 3)) m = 'jump'; else if (need('look') && save.knows('move') && G.run > 14 && v > 1) m = 'look'; }
    if (!m) for (const h of spots) if (need(h.show, h.times || 2) && Math.hypot(h.x - p.x, h.z - p.z) < (h.r || 4) && Math.abs((h.y ?? p.y) - p.y) < 4) { m = h.show; break; }
    if (parts.ride?.on) { if (['slide', 'smash', 'dive'].includes(m)) m = null; if (!m && p.ground && v > 6 && need('sprint', 2) && !parts.ride.dash.wait) m = 'sprint'; } // an animal does not slide
    if (m || G.hintT > 1.1 || parts.ride?.on && G.hint === 'slide') tell(m); // it stays a moment, so it can be read
  }
  function buttons(dt) { // what the two buttons do right now; the second one is only there when it helps
    if (parts.resto?.busy) return;
    const air = !p.ground && !p.rail, j = p.vine ? 'rope' : p.wallT > 0 && air ? 'wall' : p.glide || air && p.jumps >= 2 && p.silk > 0.15 && !p.dived ? 'glide' : air && p.air > P.COYOTE ? 'jump2' : 'jump', low = p.ground && (G.wall === 'low' || G.wall === 'crack'), v = Math.hypot(p.vx, p.vz);
    if (low || air && p.air > 0.25 && v > 5 && !p.glide || p.slide > 0 || v > 5.5 && p.vy < -2.2 && p.ground) G.actT = 0.8; else G.actT = (G.actT || 0) - dt; const can = G.actT > 0; if (can !== G.can) { G.can = can; el.classList.toggle('can-act', can); } input.show(j, parts.ride?.on ? 'sprint' : air && p.air > P.COYOTE ? 'dive' : 'slide', !!p.vine || p.rail || air && p.dived);
  }

  // ------------------------------------------------------------ who is there
  const homes = new Map((C.homes || []).map(h => [h.id, h])), met = new Map(), away = new Set(); let wilds = [], wildsKey = '', starters = [];
  function around() { // everybody who is out there now, and what you did to them
    if (parts.duel?.on || parts.combat?.on) return; // the one you just beat is still sitting there: it leaves when the fight is really over
    if (!C.homes?.length || !store.state.started) { wilds = []; return; } const now = store.now(), s = store.state; let l = wildsAt(now, C.homes); l = parts.friends?.stay?.(l, now) ?? l; /* what a friend still fights stays */ for (const q of l) met.set(q.id, q);
    const h = s.hold; if (h && now < h.until && !l.some(q => q.id === h.id) && met.has(h.id)) l.push(met.get(h.id)); // the one that waits for you
    l = l.filter(q => !s.gone.includes(q.id) && !away.has(q.id)); for (const q of [...parts.tales?.foes ?? [], ...parts.resto?.foes ?? [] /* the demons of the castle (echo/keep/foes.js) */]) if (!s.gone.includes(q.id)) l.push(q); if (met.size > 400) met.clear(); l = parts.resto?.shown?.(l) ?? l; /* STORY FORM: how strong they are for you now */ const k = l.map(q => q.id + '.' + q.level).join(); if (k === wildsKey && parts.wild === G.toldWild && !parts.wild?.late) return; wildsKey = k; G.toldWild = parts.wild;
    for (const q of l) { const o = q.place ?? homes.get(q.home); q.x = o.x; q.y = o.y; q.z = o.z; } wilds = l; guard('wild', o => o.set(l));
  }
  let mine = ''; // your creatures, given to the parts that show them; never in the middle of a scene
  function sync(force) {
    if (scene || G.leaving || parts.combat?.on) return; const s = store.state, k = s.creatures.map(c => c.id + c.stage + c.hue).join() + '|' + s.team.walk.join() + '|' + JSON.stringify(s.spots) + '|' + !!parts.pack + !!parts.home; if (k === mine && !force) return; mine = k;
    const walk = s.team.walk.map(i => s.creatures.find(c => c.id === i)).filter(Boolean); guard('pack', o => o.set(walk)); guard('home', o => o.set(s.creatures.filter(c => !s.team.walk.includes(c.id)), {})); /* HOUSE: what stood at the camp lies ready in your own house */
  }
  const faults = {}; // a part that keeps failing is left out: the walk goes on
  function guard(k, f) { const o = parts[k]; if (!o || faults[k] > 4) return; try { return f(o); } catch (e) { faults[k] = (faults[k] || 0) + 1; if (faults[k] < 3) console.error('sky: ' + k, e); if (faults[k] > 4) try { o.stop?.(); } catch { /* it is left out anyway */ } } }
  const bag = ms => { const b = store.state.bag; ui.bag({ crystals: b.crystals, dumplings: b.dumplings }, ms); };

  // The first friend: three wait for you on the lawn. You walk up to one.
  async function choices() {
    const B = parts.beasts; if (!B || C.live || store.state.started || starters.length) return; const s = C.start, n = STARTERS.length; await Promise.all(STARTERS.map(k => B.load(k).catch(() => {}))); if (closed || store.state.started) return;
    const tall = win.innerHeight > win.innerWidth; /* upright: nearer together, and the middle one further on, or it stands behind you and the other two outside the picture */
    STARTERS.forEach((k, i) => { const m = i - (n - 1) / 2, a = s.yaw + m * (tall ? -0.36 : -0.62), r = tall ? (m ? 6.4 : 8.6) : 6.2, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, y = floorAt(C, x, z, s.y + 2), b = B.make(k, 0); w.scene.add(b.root); b.place(x, y, z, a + Math.PI); b.glow?.(0.2); starters.push({ species: k, B: b, x, y, z, t: 1 + i * 1.3, a: a + Math.PI }); });
  }
  function wait(dt) { // they are curious: they look at you and call, one after another
    for (const o of starters) { const d = Math.hypot(o.x - at.x, o.z - at.z); if (o.off != null) { o.off += dt; if (o.off > 0.9 && o.take) continue; if (!o.take) { o.B.fade?.(Math.max(0, 1 - Math.max(0, o.off - 0.5) / 0.7)); if (o.off > 1.3) { w.scene.remove(o.B.root); parts.beasts.free(o.B); o.dead = true; } } continue; }
      if (d < 9) o.B.lookAt?.(at.x, at.y + 1.2, at.z); if ((o.t -= dt) < 0 && !o.B.busy) { o.t = 3.4 + Math.random() * 3; o.B.do(d < 3 ? 'happy' : Math.random() < 0.6 ? 'hop' : 'call'); } }
    if (starters.some(o => o.dead)) starters = starters.filter(o => !o.dead);
  }
  // Who you play belongs to your spells (rules/hero.js, PERSONS), so the service has to know it: told when the fights come and when you change.
  let telling = null, deaf = false; const whoNow = () => (save.look.own && save.look.who !== 'masker' ? 'own' : save.look.who);
  async function person() {
    if (telling || deaf || closed || !store.state.hero || (store.state.hero.who || null) === whoNow()) return telling;
    const who = whoNow(); telling = store.do('hero', { who }).then(() => true, e => { deaf = e?.code === 'bad'; /* a service from before this */ console.warn('sky: who you play was not kept', e?.code); return false; });
    const ok = await telling; telling = null; if (ok && who !== whoNow()) return person();
  }
  save.onLook = () => { person(); }; store.on((s, what) => { if (what.answer) person(); }); // and once more when the line is back
  // Real-time fights. First the traveller has to exist on the server, then the part comes: without him (an old server, no line) you keep the
  // fights turn by turn. Tried again as soon as there is a line, and when you have chosen your first friend.
  async function arms() {
    if (parts.combat || closed || !parts.beasts || !opts.combat || call && opts.combat !== 'wild' || !(opts.combat === 'wild' ? HUNTING : LANDS).includes(key) || !store.state.started) return parts.combat;
    if (!store.state.hero) { const hero = store.do('hero', { enter: true }); try { await within(hero, 8000); } catch (e) { console.warn('sky: fights turn by turn', e?.code); if (e?.code === 'slow') hero.then(arms, () => {}); return null; } }
    await within(person(), 8000).catch(() => {}); if (closed || !store.state.hero) return null;
    const fight = await need_('combat', './combat/integration.js', 'createHunt', {
      parts, openBook, /* BAG */ land: key, bosses: opts.combat !== 'wild', set, hunt, name: me.name, refused,
      idle: () => real - Math.max(G.sign || 0, G.hand || 0), peace: () => !!parts.habitat?.busy || !!parts.touch?.on, ready: settled, live: fought,
      available: () => play() && !parts.ride?.on && !ui.root.classList.contains('pz-on') && store.state.started && !G.leaving && !parts.resto?.menuOpen && !parts.travel?.menuOpen && !parts.resto?.busy && !parts.village?.busy && !parts.discover?.busy && !parts.trials?.run && !parts.tales?.run && !parts.snow?.run && !parts.guest?.busy && !(p.dead > 0),
      interact: () => ui.on.act(),
    });
    if (fight) G.armed ||= performance.now(); return fight;
  }
  async function choose(o) {
    if (G.leaving) return; G.leaving = true; ui.act(null); face(o); o.B.do('happy'); audio.play?.('check'); buzz(18); w.fx.burst?.('sparkle', o.x, o.y + 0.5, o.z);
    try { await store.do('start', { species: o.species }); arms(); } catch (e) { G.leaving = false; return refused(e); } around();
    for (const q of starters) if (q !== o) { q.off = 0; q.B.do('hop'); } ui.say(t('say.friend', { n: nameOf({ species: o.species, stage: 0 }, zh) }), { icon: 'heart' }); await nap(1100); o.take = true; w.scene.remove(o.B.root); parts.beasts.free(o.B); o.dead = true; G.leaving = false; sync(true); guard('pack', k => k.greet?.()); around();
  }

  // ------------------------------------------------------------ what you can do here
  const hush = k => { if (real - (G.hushed ?? -99) < 90 || parts.resto?.inside > 0 || need_told(k) || !play()) return; G.hushed = real; ui.say(t(k), { icon: 'paw', ms: 3800 }); }, need_told = k => { for (let i = 1; i <= 3; i++) if (!save.told(k + i)) { save.tell(k + i); return false; } return true; }; // how you win a shy one: said three times at most
  const face = o => { const x = o.x ?? o.B?.root.position.x, z = o.z ?? o.B?.root.position.z; if (Math.hypot(x - p.x, z - p.z) > 0.3) G.turn = Math.atan2(x - p.x, z - p.z); };
  const soon = (q, ms = 9000) => within(q, ms).catch(e => { if (e?.code === 'slow') return null; throw e; }); // no connection: what you did is kept and sent later, and you go on
  const refused = e => { const k = e?.code, m = { network: 'say.offline', gone: 'say.gone', no_dumplings: 'say.noFood', no_feast: 'say.noFeast', tired: 'say.tired', far: 'say.far', asleep: 'say.sleeps', need_three: 'say.need3', last_three: 'say.need3' }[k] || 'say.later'; ui.say(t(m), { icon: k === 'network' ? 'offline' : '' }); if (k && !['network', 'gone'].includes(k)) console.warn('sky: refused', k); };
  // Something of its own is played: the camera and the screen are for that part. Nothing else begins until it is over.
  // sec: so long without a touch and without an end (or a part that says `waits`: it is your turn), and you get the picture and the buttons back
  async function show(f, sec = 45) {
    if (scene || closed) return; guard('resto', o => o.stop()); guard('alive', o => o.stop?.()); guard('village', o => o.stop()); guard('discover', o => o.stop()); scene = 1; G.sign = real; G.limit = sec; const stuck = new Promise((_, no) => { G.free = () => no(Object.assign(new Error('stuck'), { code: 'stuck' })); }); stuck.catch(() => {}); tell(null); ui.act(null); ui.wish(null); ui.mark(false); ui.quiet(true); input.reset(); guard('pack', o => o.calm?.(true)); lights.beam(false); lights.wisp(false);
    try { return await Promise.race([f(), stuck]); } catch (e) { if (closed) return; if (e?.code === 'stuck') for (const k of ['combat', 'arena', 'rise', 'duel', 'touch', 'trials', 'snow']) try { parts[k]?.stop?.(); } catch { /* it hangs already */ } if (!e?.code) console.error(e); refused(e); } finally { G.free = null; if (!closed) { scene = 0; ui.quiet(false); guard('pack', o => o.calm?.(false)); G.wishT = 0; if (cam.now) { cam.yaw = cam.now.yaw; cam.glide(0.9); } sync(); around(); } }
  }
  // A fight in the open world is no scene: nothing stops, only the rest of the screen makes room, and gives it back.
  function fought(on) { if (closed) return; if (on) { parts.ride?.stop(); tell(null); ui.act(null); ui.mark(false); lights.beam(false); lights.wisp(false); G.show = null; offer = null; G.back = G.turn = null; cam.round = false; } ui.quiet(on); guard('carry', o => o.calm(on)); guard('guest', o => o.calm(on)); guard('pack', o => { o.calm?.(on); if (on) o.aside?.(); }); if (!on) { G.wishT = 0; sync(); around(); } }
  // the lights and the trick of an animal that has grown far: its part comes when there is one
  function grownUp(dt) { const i = store.state.team.walk[0], c = i && store.state.creatures.find(q => q.id === i); if (!parts.meal) { if (c?.level >= 6 && G.full && !coming.meal) need_('meal', './echo/meal.js', 'createMeal'); return; } guard('meal', o => o.walks(c, scene || parts.ride?.on ? null : guard('pack', q => q.at(i)), dt, G.still)); }
  const ups = l => { const u = (l || []).filter(o => o.ups > 0); if (u.length) { const c = store.state.creatures.find(q => q.id === u[0].id); if (c) setTimeout(() => ui.say(t('say.level', { n: nameOf(c, zh), k: u[0].level }), { icon: 'grow' }), 2600); } };
  // Only you fight, never an animal of yours: it steps aside (pack.calm). n: { wild }, { boss } or { giant }
  // Everybody who used to send his animals now asks a small puzzle instead (echo/ask.js).
  const hunt = n => show(async () => {
    G.turn = G.back = null; cam.round = false; parts.ride?.stop(); guard('pack', o => o.aside?.());
    const r = await parts.combat.meet(n);
    if (n.wild && (r?.won || r?.how === 'caught')) away.add(n.wild.id);
    return r;
  }, 300);
  const ask = async who => { const A = await need_('ask', './echo/ask.js', 'createAsk'); if (!A || closed || A.on) return null; tell(null); ui.act(null); return A.ask(who); };
  // a guard of a land ({ id, x, y, z, yaw, ring }): his puzzle, and whether you solved it. once: a door of a story, who has been let in does not have to again
  const guardAsk = g => (g.once && store.state.guards?.[g.id] ? Promise.resolve({ won: true }) : (face(g), ask(g.id)).then(r => ({ won: !!r?.won, left: !r })));
  // a giant of the dark mountain, from inside its lair: at = { x, y, z, yaw, B } the middle of the floor; the land has told the server that you are there (store.do('lair', { id }))
  const giantFight = (id, at) => parts.combat?.bosses ? hunt({ giant: id, ...at }).then(r => r || null) : Promise.resolve(null); giantFight.can = () => !!parts.combat?.bosses;
  async function stoneAsk(stone) { const A = await need_('ask', './echo/ask.js', 'createAsk'), who = A?.next(stone.area); if (who) { face(stone); await ask(who); } }
  const grow = c => show(async () => {
    const B = guard('pack', o => o.at(c.id)) || guard('home', o => o.at?.(c.id)) || null, x = B ? B.root.position.x : p.x + Math.sin(p.yaw) * 2.2, z = B ? B.root.position.z : p.z + Math.cos(p.yaw) * 2.2, was = nameOf(c, zh); let own = null;
    if (!B && parts.beasts) { await parts.beasts.load(c.species); own = parts.beasts.make(c.species, c.stage, { hue: c.hue }); w.scene.add(own.root); own.place(x, floorAt(C, x, z, p.y + 1), z, p.yaw + Math.PI); } face({ x, z });
    const done = store.do('grow', { id: c.id }); done.catch(() => {}); G.eats = 'feast.' + BY_ID[c.species].family; try { if (parts.rise) await parts.rise.play({ creature: c, B: B || own, x, y: floorAt(C, x, z, p.y + 1), z }); else await nap(900); const a = await soon(done), now = a?.creature || store.state.creatures.find(q => q.id === c.id) || c; ui.say(t('grow.is', { a: was, b: nameOf(now, zh) }), { icon: 'grow', ms: 4600 }); audio.play?.('finish'); } finally { G.eats = ''; if (own) { w.scene.remove(own.root); parts.beasts.free(own); } }
  });
  // stroking (echo/touch.js): c is one of yours, or a wild one that lets you. What a heart is worth, only the server knows
  const pet = (c, B, where) => show(async () => {
    (G.pets ||= {})[c.id] = real; if (where !== 'wild' && foodOf(c)) need_('meal', './echo/meal.js', 'createMeal'); /* its bowl is ready when you are done */ const T = await need_('touch', './echo/touch.js', 'createTouch', TOUCH); if (!T || !B?.body) return; const r = await T.play({ B, id: c.species, stage: c.stage, temper: c.temper, hearts: c.hearts, hold: on => where === 'wild' && guard('wild', o => o.hold?.(c.id, on)) }); G.pets[c.id] = real; if (!r?.strokes || where === 'wild') return;
    store.do('pet', { id: c.id }).then(a => { if (a.more) ui.say(t('hearts', { k: a.hearts }), { icon: 'heart' }); }).catch(() => {});
  }, 75), TOUCH = { turn: a => { G.turn = a; }, nav: () => parts.wild?.nav || parts.pack?.nav, goal: () => lead() };
  // food: you kneel, the bowl stands there, it eats (echo/meal.js). What is given without choosing: foodFor. A body nobody can kneel beside eats as before
  const foodOf = c => (c.level < 30 ? foodFor(BY_ID[c.species].family, store.state.bag, xpFor(c.level) - c.xp) : null);
  const feed = (c, B) => show(async () => {
    const food = foodOf(c); if (!food) return ui.say(t('say.noFood'), { icon: 'dumpling' }); const give = () => { store.do('feed', { id: c.id, ...food }).then(a => ups(a.xp)).catch(refused); G.fed = c.id; (G.pets ||= {})[c.id] = real; };
    const [T, M] = await Promise.all([need_('touch', './echo/touch.js', 'createTouch', TOUCH), need_('meal', './echo/meal.js', 'createMeal')]); if (!T || !M || !B?.body) { guard('home', o => o.feed(c.id)); audio.play?.('eat'); return give(); }
    await T.play({ B, id: c.species, stage: c.stage, temper: c.temper, hearts: c.hearts, meal: M.serve({ c, food, give }) }); (G.pets ||= {})[c.id] = real;
  }, 75);
  async function open_(o) { lights.take(o); audio.play?.('chest'); buzz(24); w.fx.burst?.('coins', o.f.x, o.f.y + 0.6, o.f.z); gather([o.f.id]); }
  let bagged = [], bagT = 0; const gather = ids => { store.do('gather', { ids }).then(a => { if (!a.found.length) for (const i of ids) lights.give(i); }).catch(() => {}); };
  const wonder = n => { face(n); n.use(); };

  // The one quiet button. It looks round ten times a second and offers the nearest thing.
  let offer = null; const O = { d: 0 };
  const put = (d, key, o) => { if (!offer || d < O.d) { O.d = d; offer = o; offer.key = key; } };
  const settled = () => G.armed ? (w.look.waiting || 0) < 3 || performance.now() - G.armed > 3000 : performance.now() - G.playAt > 60000 /* by the clock: on a slow phone the time of the game runs behind */; // a battle while the world is still being built was too much for a phone: the button waits those seconds
  function look() {
    offer = null; const s = store.state; if (!play() || ui.root.classList.contains('pz-on') || p.dead > 0 || G.leaving || parts.trials?.run || parts.snow?.asks) return ui.act(null); /* trials: no button in the way of a run */ const slow = Math.hypot(p.vx, p.vz) < 2.5, R = guard('resto', o => o.near), thing = (n, k) => ({ icon: n.icon || 'hand', label: n.label || t('do.wonder'), name: n.name, do: () => { if (!parts.resto?.busy && n.at !== null) face(n.at || n); n.use(); } });
    if (parts.resto?.busy) { if (R) put(0, 'resto.' + R.id, thing(R)); return ui.act(offer?.key || null, offer); }
    { const d = guard('carry', o => o.offer()); if (d) { put(0, 'carry.down', d); return ui.act(offer.key, offer); } } /* your arms are full */
    const V = guard('village', o => o.near), by_ = v => put(v.d, 'village.' + v.id, { icon: v.icon, label: v.label, do: () => { if (!parts.village?.busy) face(v); v.use(); } }); if (parts.village?.busy) { if (V) by_(V); return ui.act(offer?.key || null, offer); }
    if (parts.discover?.busy) { const u = guard('discover', o => o.near); if (u) put(0, 'discover.up', { icon: u.icon, label: u.label, do: u.use }); return ui.act(offer?.key || null, offer); } // you sit: only standing up
    if (!s.started) { for (const o of starters) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < 2.8 && o.off == null) { const sp = BY_ID[o.species]; put(d, 'start.' + o.species, { at: o, icon: 'friend', label: t('do.choose', { n: nameOf({ species: o.species, stage: 0 }, zh) }), color: FAMILIES[sp.family].color, name: t.of(FAMILIES[sp.family].name), do: () => choose(o) }); } }if (C.live) { const T = guard('travel', o => o.near); if (R) put(R.d ?? 1.2, 'resto.' + R.id, thing(R)); if (T) put(T.d ?? 1.2, 'travel.' + T.id, thing(T)); } }
    else {
      const her = guard('tales', o => o.near); // within reach of a hidden princess the button is for her, not for the animal beside you
      const n = parts.resto?.inside > 0.5 ? null : guard('wild', o => o.near); if (n?.wild && !n.wild.demon && !away.has(n.wild.id) && settled()) { const q = n.wild, name = nameOf(q, zh), color = FAMILIES[BY_ID[q.species].family].color, sub = t('level', { k: q.level }), still = guard('wild', o => o.list.get(q.id)?.glad), k = isFoe(q.species) || parts.combat?.mood?.(guard('wild', o => o.list.get(q.id))) === 'red' ? '' : n.d < 2.6 && G.still > (still ? 0.8 : 2.5) && (still || !shy(q)) && real - (G.pets?.[q.id] ?? -99) > 60 ? 'pet' : ''; if (k && !her) put(n.d - 0.6, 'wild.' + q.id + k, { at: n.B?.root.position, icon: 'hand', label: t('do.pet'), name, sub, color, do: () => pet(q, n.B, 'wild') }); }
      const cr = guard('craft', o => o.near); if (cr) put(cr.d - 0.4, 'craft.' + cr.id, { icon: cr.icon, label: cr.label, name: cr.name, do: () => { if (cr.d > 0.5) face(cr); cr.use(); } }); // something to make a lantern of, or the bench
      const hb = guard('habitat', o => o.near); if (hb) put(hb.d - 0.8, 'habitat.' + hb.id, { at: hb, icon: hb.icon, label: hb.label, name: hb.name, do: () => { face(hb); hb.use(); } }); // the home of a visitor: help, and it asks to come along
      const sn = guard('snow', o => o.near); if (sn) put(sn.d + (sn.soft ? 2 : -2.6), 'snow.' + sn.id, { at: sn, icon: sn.icon, label: sn.label, name: sn.name, do: () => { face(sn); sn.use(); } }); // the girl in the cage, her snowman, the palace of ice
      const ta = her; if (ta) put(ta.d - 2.4, 'tales.' + ta.id, { at: ta, icon: ta.icon, label: ta.label, name: ta.name, do: () => { face(ta); ta.use(); } }); const gu = guard('guest', o => o.near); if (gu) put(gu.d - 0.2, 'guest.' + gu.id, { at: gu, icon: gu.icon, label: gu.label, name: gu.name, do: () => { face(gu); gu.use(); } }); // a hidden princess: something small to do for her
      const la = guard('light', o => o.near); if (la) put(la.d + 0.7, 'light.' + la.id, { icon: la.icon, label: la.label, name: la.name, do: () => { face(la); la.use(); } }); // a lantern you put down
      // The peaceful interaction stays on E. A fight always needs a deliberate attack.
      const boss = parts.combat?.challenge();
      if (boss) put(0, boss.id, { at: boss, name: boss.name, label: t('do.fight'), icon: 'duel', do: () => hunt({ boss }) });
      const x = lights.near(p); if (x?.f.kind === 'chest') put(Math.hypot(x.f.x - p.x, x.f.z - p.z), 'chest.' + x.f.id, { icon: 'chest', label: t('do.open'), do: () => open_(x) });
      const q = guard('wonders', o => o.near); if (q) put(q.d ?? 1.2, 'wonder.' + q.id + (q.label || ''), { icon: q.icon || 'hand', label: q.label || t(t.has('do.' + q.kind) ? 'do.' + q.kind : 'do.wonder'), do: () => wonder(q) });
      const fr = guard('friends', o => o.near); if (fr) put(fr.d, fr.id, { at: fr, icon: fr.icon, label: fr.label, name: fr.name, do: () => { face(fr); fr.use(); } }); // friends: a wave
      if (R) put(R.d ?? 1.2, 'resto.' + R.id, thing(R)); const T = guard('travel', o => o.near); if (T) put(T.d ?? 1.2, 'travel.' + T.id, thing(T)); if (V) by_(V); const v = guard('alive', o => o.near); if (v) put(v.d ?? 1.2, 'alive.' + v.id, { icon: v.icon || 'hand', label: v.label || t('do.wonder'), name: v.name, do: () => { face(v); v.use ? v.use() : guard('alive', o => o.use(v)); } }); const fd = guard('finds', o => o.near); if (fd) put(fd.d - 0.4, 'finds.' + fd.id, { icon: fd.icon, label: fd.label, name: fd.name, do: () => { if (fd.d > 0.5) face(fd); fd.use(); } }); const tr = guard('trials', o => o.near); if (tr) put(tr.d, 'trials.' + tr.id, { icon: tr.icon, label: tr.label, name: tr.name, sub: tr.sub, do: () => { face(tr); tr.use(); } }); /* trials */
      const mi = guard('mirror', o => o.near); if (mi) put(mi.d - 1.4, 'mirror', { at: mi, icon: mi.icon, label: mi.label, name: mi.name, do: () => { face(mi); mi.use(); } }); // your own hero
      const dc = guard('discover', o => o.near); if (dc) put(dc.d, 'discover.' + dc.id, { at: dc.at === null ? null : dc, icon: dc.icon, label: dc.label, name: dc.name, do: () => { if (dc.at !== null) face(dc); dc.use(); } }); // things to discover
      const tm = guard('temples', o => o.near); if (tm) put(tm.d - 0.3, 'temple.' + tm.id, { at: tm, icon: tm.icon, label: tm.label, name: tm.name, do: () => { face(tm); tm.use(); } }); // temples
      if (C.areaAt?.(p.x, p.z)?.key === 'moon' && p.ground && !p.rail) put(6, 'home.camp', { icon: 'home', label: t('do.camp'), do: () => hop({ x: C.start.x, y: C.start.y, z: C.start.z, yaw: C.start.yaw }) }); // the isle far below: the way home is always there, whatever else is not
      for (const c of C.stones || []) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < 3.4 && Math.abs(c.y - p.y) < 2) put(d, 'stone.' + c.id, { icon: 'ask', label: t('do.puzzle'), do: () => stoneAsk(c) }); }
      const h = guard('home', o => o.near); if (h?.creature && !her) { const c = s.creatures.find(q => q.id === h.creature.id) || h.creature, fresh = real - (G.pets?.[c.id] ?? -99) < 25, k = fresh && foodOf(c) ? 'feed' : 'pet'; put(h.d, 'home.' + c.id + k, { at: h.B?.root.position, icon: k === 'feed' ? 'dumpling' : 'hand', label: t('do.' + k), name: nameOf(c, zh), sub: t('level', { k: c.level }), do: () => (k === 'feed' ? feed(c, h.B) : pet(c, h.B, 'home')) }); }
      const up = offer ? -9 : 2; /* your friend beside you goes before waving at somebody */ if ((!offer || /^(village\.)?wave/.test(offer.key)) && slow && G.still > 1.2 && !guard('habitat', o => o.busy) && !parts.ride?.on) for (const i of s.team.walk) { const B = guard('pack', o => o.at(i)), c = B && s.creatures.find(q => q.id === i); if (!c || B.busy) continue; const ago = real - (G.pets?.[i] ?? -99), eats = ago < 25 && !!foodOf(c); if (ago < 40 && !eats) continue; /* you petted it: now it would like something */ const b = B.root.position, d = Math.hypot(b.x - p.x, b.z - p.z); if (d < 2) put(d + up, 'pet.' + i + eats, { at: b, icon: eats ? 'dumpling' : 'hand', label: t(eats ? 'do.feed' : 'do.pet'), name: nameOf(c, zh), do: () => (eats ? feed(c, B) : pet(c, B, 'pack')) }); }
    }
    { const c = guard('carry', o => o.near); if (c) put(c.d - 2.7, 'carry.' + c.id, { at: c, icon: c.icon, label: c.label, name: c.name, do: () => { face(c); c.use(); } }); const q = offer?.key.startsWith('carry.') ? [guard('tales', o => o.near), guard('guest', o => o.near)].find(q => q && Math.hypot(q.x - c.x, q.z - c.z) < 0.6 && q.label === t('tl.talk')) : null; guard('carry', o => o.second(q ? { use: () => { face(q); q.use(); } } : null)); } // in your arms, or a word
    ui.act(offer?.key || null, offer);
  }

  // ------------------------------------------------------------ one small wish, and a light that shows the way
  const way = createWay(C), aim = { x: 0, y: 0, z: 0, far: 0 }; let wish = null, goal = null;
  let roads = null; const road = L => { if (L === wish) return way.next(at, L, aim); if (!roads) { roads = 1; import('./echo/quest_road.js').then(m => { roads = m.createRoad(C); }, () => {}); } roads.next ? roads.next(at, L.way || L, aim, real) : way.next(at, L.way || L, aim); const d = aim.far, q = L.land + L.step + aim.found; if (G.qk !== q || d < G.qd - 1) { G.qk = q; G.qd = d; G.qt = real; } else if (d > G.qd + 12) G.qd = d - 1; const u = Math.atan2(aim.x - at.x, aim.z - at.z) - Math.atan2(L.x - at.x, L.z - at.z); G.qb = !!aim.found && Math.cos(u) < .8; }; // G.qt: when you last came nearer. Straight on is not always the way: then the light shows the road; G.qb: the road goes another way than the marker
  const lead = () => (wish && wish.x != null && !wish.soft ? wish : parts.questmark?.on ? parts.questmark.spot : null); // QUEST MARK: one way at a time. Where the quest is goes before a wish of the game itself (dream), only a place you chose on the map goes before the quest
  let bands = null, chip = null; import('./echo/bands_show.js').then(m => { if (!closed) { chip = m.chip; bands = m.createBands(C, key); } }, () => {}); // the levels of the areas, after the first picture
  const myLevel = () => store.state.hero?.level || 1, sayBand = q => ui.place(q.name ? t.of(q.name) : t('area.' + q.key), chip(parts.resto?.band?.(q) ?? q.band, myLevel())), // name and levels of the SAME area
     areaName = a => t('area.' + a.key), told = k => save.told(k);
  function dream(dt) {
    if ((G.wishT = (G.wishT ?? 1.5) - dt) > 0) return; G.wishT = 0.7; const s = store.state; if (goal && G.area?.key === goal) goal = null;
    const R = parts.resto, q = R?.inside > 0 && !goal ? null : wishOf(s, { at, now: store.now(), C, wilds, areas: save.areas, told, goal, area: areaName, zh, first: starters[1] || C.start, home: guard('habitat', o => o.nearest()) }), n_ = C.live ? guard('resto', o => o.wish) || null : q && R?.home && /^(friend|rare|find)\./.test(q.key) ? null : q, n = parts.questmark?.spot && n_?.x != null && !n_.soft && !goal && s.creatures.length ? null : n_; // at the table nobody tells you about creatures
    if (n?.key !== wish?.key) { wish = n; G.wishAt = real; if (n) ui.wish(t(...n.text), n.icon); else ui.wish(null); ui.news(!!n?.book); } else if (n) Object.assign(wish, n); const L = lead(); if (L) { road(L); lights.beam(Math.hypot(L.x - at.x, L.z - at.z) > 9, L.x, L.y, L.z, L === wish ? '#ffe6a0' : '#ffc53a'); } else lights.beam(false);
    if (wish?.key === 'area.resto' && real - G.wishAt > 90) save.tell('resto'); if (wish?.key.startsWith('rare.') && real - G.wishAt > 60) save.tell(wish.key); // seen, not taken: then it is quiet about it
  }
  const V = w.camera.position.clone();
  function point(dt) { roads?.work?.(2); // the wisp flies ahead when you do not know: standing still a while, or walking away from it
    if (G.show) { const f = G.show, dx = f.x - at.x, dz = f.z - at.z, d = Math.hypot(dx, dz); if (real > f.until || d < 2.5) G.show = null; else { const k = Math.min(d, 5) / d; lights.wisp(true, at.x + dx * k, at.y + Math.max(-2, Math.min(3, (f.y - at.y) * k)) + 1.5, at.z + dz * k, at); return; } } // your animal shows you something (echo/pals.js)
    const L = lead(); if (!L) { lights.wisp(false); ui.mark(false); return; } const dx = aim.x - at.x, dz = aim.z - at.z, d = Math.hypot(dx, dz) || 1, far = Math.hypot(L.x - at.x, L.z - at.z), on = far > 5 && (G.still > 2.2 || G.lead > 0 || L !== wish && (G.qb || real - G.qt > 4)); G.lead = Math.max(0, (G.lead || 0) - dt); if (G.still > 2.2) G.lead = 3.5;
    const k = Math.min(d, 5.5) / d, x = at.x + dx * k, z = at.z + dz * k, f = floorAt(C, x, z, Math.max(at.y, aim.y) + 1.5); lights.wisp(on, x, (f > at.y - 4 ? f : at.y) + 1.5, z, at);
    if (far < 9 || L !== wish) return ui.mark(false); /* the quest has its own marker at the rim */ V.set(d < 14 ? aim.x : at.x + dx / d * 14, (d < 14 ? aim.y : at.y + (aim.y - at.y) * 14 / d) + 1.4, d < 14 ? aim.z : at.z + dz / d * 14); V.applyMatrix4(w.camera.matrixWorldInverse); const back = V.z > -0.1; V.applyMatrix4(w.camera.projectionMatrix); let u = V.x, v = V.y; if (back) { u = -u; v = -Math.abs(v) - 1; }
    if (!back && Math.abs(u) < 0.86 && Math.abs(v) < 0.86) return ui.mark(false); const W0 = canvas.clientWidth, H0 = canvas.clientHeight, m = Math.max(Math.abs(u) / 0.94, Math.abs(v) / 0.84); u /= m; v /= m; const sx = (u * 0.5 + 0.5) * W0, sy = (0.5 - v * 0.5) * H0; ui.mark(true, sx, sy, Math.atan2(-v * H0, u * W0));
  }

  // ------------------------------------------------------------ the screens
  const go = s => { state = s; const on = s === 'play'; w.playing = on; ui.show(on ? null : s); if (on) { input.attach(); acc = 0; } else { input.detach(); tell(null); ui.act(null); } };
  const rest = on => { if (closed || !!G.rest === on) return; G.rest = on; if (on) { input.reset(); input.detach(); return; } last = win.performance.now(); acc = 0; pace.clear(); eye.wake(); if (state === 'play') input.attach(); }; // a film lies over the game (echo/snow/cinema.js): nothing moves, nothing is drawn, friends still see you stand
  let facing = null; const faces = () => (facing ||= import('./echo/faces.js').then(m => (parts.faces ||= m.createFaces({ w, C, crowd: () => parts.beasts, sky: () => sky })), e => { facing = null; throw e; })); // comes with the first part that shows a portrait, not before the first picture
  const lent = cam.take ? cam : { take(f) { G.lens = f; }, release() { G.lens = null; } }; // the film of a new zone: it gets the picture as it would be, and turns it into its own
  // a part that is only fetched when it is needed: parts[k] = m[make](what it needs)
  // (asked for twice while it is still on its way, a second click on a slow line: the same one, or a second book stays open over the game for good)
  const coming = {}, need_ = (k, ...a) => (coming[k] ||= fetch_(k, ...a).finally(() => { delete coming[k]; })), fetch_ = async (k, file, make, more) => { if (parts[k]) return parts[k]; try { const m = await import(file); if (closed) return null; const part = await m[make]({ W, C, w, cam, same, me: at, beasts: parts.beasts, ui, get audio() { return audio; }, fx: w.fx, look: w.look, pieces: w.pieces, store, root: el, lang: t.lang, t, save, input, you, p, X, parts, arms: () => arms() /* echo/depths: the endless rooms have a fight of their own */, faces: await faces(), pack: () => parts.pack, sky: () => sky, nav: null, show, hop, play, feel, rest, ask: guardAsk, giant: giantFight, get sound() { return parts.travel?.sound || null; }, ...more }); if (closed) { part?.dispose?.(); return null; } return (parts[k] = part); } catch (e) { if (!/Failed to fetch|Importing|error loading/i.test(e?.message || '')) console.error(e); console.warn('sky: without ' + k); return null; } };
  const book_ = () => need_('book', './echo/book.js', 'createBook', { hooks: { quest: () => parts.questmark?.spot || null, close: closeBook, help: () => { closeBook(); guard('pals', o => o.help()); }, light: () => parts.light && { way: () => guard('light', o => o.way()), use: (how, kind) => { closeBook(); guard('light', o => o[how](kind)); } }, grow: c => { closeBook(); grow(c); }, photo: () => { closeBook(); photo(); }, story: async () => { const { createStory } = await import('./echo/tales/book.js'); if (!closed && state === 'book') { G.story?.close(); G.story = createStory({ ui, t, store, told: k => save.told(k), audio, root: el, save, rest }); G.story.open(); } }, land: key, goto: k => { goal = k; G.wishT = 0; closeBook(); }, leave: () => close(true), fight: () => parts.combat || null, practice: () => { closeBook(); parts.combat?.practice?.(); }, film: id => (parts.prize && id ? parts.prize.watch(id) : prize_().then(o => (id ? o?.watch(id) : null))) /* VESPER */, prize: () => { closeBook(); prize_().then(o => o?.open()); }, look: (o, seen) => { save.setLook(o); w.people.dress(you, seen || save.look); }, set: sets, runs: () => { const [fps, mb] = meter.words(); return t('runs.now', { fps, mb: String(mb) }); }, sky: () => sky, wilds: () => wilds, friends: () => parts.friends || null, together: canTalk, area: () => G.area?.key, bands: () => (bands?.marks(at.y) || []).map(m => ({ ...m, level: myLevel() })), goal: () => (wish && wish.x != null && !wish.soft ? wish : null) } });
  // VESPER: a win over her gives one skill of two (echo/vesper/prize.js). It waits for a moment in which nothing else goes on
  const owed = () => { const h = store.state.hero; return Math.min(2, h?.bosses?.vesper | 0) > (h?.won?.length | 0); }, prize_ = () => need_('prize', './echo/vesper/prize.js', 'createPrize', { rest, quiet: () => peace() && !parts.snow?.run }), peace = () => play() && store.state.started && !!p.ground && G.still > 0.6 && !(p.dead > 0) && !G.leaving && !doc.hidden && !parts.combat?.on && !parts.combat?.paused && !parts.combat?.film && !parts.carry?.on && !parts.ride?.on && !parts.resto?.busy && !parts.resto?.menuOpen && !parts.village?.busy && !parts.discover?.busy && !parts.travel?.busy && !parts.travel?.menuOpen && !parts.trials?.run && !parts.tales?.run && !parts.guest?.busy && !parts.discover?.busy && !ui.root.classList.contains('pz-on') && !el.querySelector('.rt-won:not([hidden])');
  const gift = dt => { if (parts.gift) guard('gift', o => o.look(dt)); else if (wingsOf(store.state).some(id => !save.told('wing.' + id)) && peace()) need_('gift', './wings/moment.js', 'createMoment', { quiet: () => !scene && peace() }); }; // PRINCESS WINGS: the first time they unfold, once for every princess you saved
  async function openBook(tab, focus) {
    if (state !== 'play' || scene || G.leaving || parts.combat?.on || parts.combat?.paused) return; guard('resto', o => o.stop()); guard('alive', o => o.stop?.()); guard('village', o => o.stop()); guard('discover', o => o.stop()); audio.play?.('pick'); const B = await book_(); if (!B || state !== 'play' || closed) return; go('book'); audio.wind?.(0); B.open(tab || (wish?.book ? 'friends' : null), focus || wish?.book);
  }
  function closeBook() { if (state !== 'book') return; G.story?.close(); parts.book.close(); w.look.follow(at.x, at.y, at.z); w.look.time?.(sky, true); last = win.performance.now(); pace.clear(); go('play'); G.wishT = 0; sync(); audio.play?.('fold'); }
  function sets(o) { save.set(o); const s = save.settings; audio.set({ sfx: s.sfx, music: s.music }); cam.shake = s.shake && !calm; if (o.haptics) buzz(20); if (o.quality) { w.setTier(o.quality === 'auto' ? deviceTier(input.touch) : o.quality); w.sharpness(1); pace.reset(); } if ('saver' in o) { G.warm = false; } if ('together' in o) { if (!o.together) guard('friends', q => q.set(false)); mates(); } }
  // friends: who else plays here right now (echo/friends.js). It is only fetched when "Samen spelen" is on in the book; off is off at once
  const talk = opts.talk || { call }, canTalk = !!(opts.talk || call && win.STAFF_CONFIG?.url && win.STAFF_CONFIG.key);
  let mating = Promise.resolve(); const mates = () => (mating = mating.then(mates_).catch(() => {})); // one after another, however quickly the switch is tapped
  async function mates_() { if (C.house && !parts.resto?.meet) return; /* HOUSE: who is in this one house */ if (canTalk && save.settings.together) await need_('friends', './echo/friends.js', 'createFriends', { call: talk.call, line: talk.line, here: C.house ? parts.resto.meet : key, trials: () => parts.trials, climb: () => parts.resto?.race || null, games: () => parts.resto?.games || null, rise: () => parts.combat?.rising || null, /* ENTRANCE */ busy: () => G.eats || parts.meal?.word || (parts.duel?.on ? 'duel' : parts.arena?.on ? 'arena' : state === 'photo' ? 'photo' : parts.resto?.cannon?.busy ? 'cannon.' + parts.resto.cannon.busy : parts.resto?.busy ? (typeof parts.resto.busy === 'string' ? parts.resto.busy : parts.resto.doing || 'busy') : parts.village?.busy || parts.discover?.busy ? 'bench' : parts.dance?.word || parts.carry?.word || parts.resto?.word || ''), place: () => parts.resto, haze: () => parts.snow?.haze, mount: () => (parts.ride?.on ? parts.ride.back : null), dance: () => parts.dance, quiet: () => !!scene || !!parts.duel?.on || !!parts.arena?.on, fight: () => parts.combat?.on ? parts.combat.tale?.F?.target || true : null, /* TOGETHER, echo/mates_pack.js, mates_along.js */ tale: () => (parts.combat?.on ? parts.combat.tale : null), along: ask => parts.combat?.along?.(ask === true), giant: () => { const f = parts.combat?.on ? parts.combat.tale : null, e = f?.kind === 'giant' ? f.F.primary : null; return e ? { id: e.id, e, at: e } : null; }, joining: () => { const n = parts.combat?.joining?.(); return n ? { id: n.g.id, x: n.g.at.x, y: n.g.at.y, z: n.g.at.z } : null; }, join: () => parts.combat?.join(), arms: () => !!opts.combat && LANDS.includes(key), film: () => !!scene || !!parts.duel?.on || !!parts.arena?.on, cinema: () => parts.combat, crowd: () => parts.beasts, wild: () => parts.wild, lair: () => parts.resto?.lair, calm, menu: () => !!(parts.resto?.menuOpen || parts.travel?.menuOpen) /* chat */ }); if (!closed) guard('friends', o => o.set(!!save.settings.together)); }
  const outside = () => play() && !parts.combat?.on && !parts.resto?.busy && !parts.village?.busy && !parts.discover?.busy && !parts.trials?.run && !parts.travel?.busy && !G.leaving, hub = () => canTalk && need_('online', './echo/online.js', 'createOnline', { call: talk.call, line: talk.line, here: key, mates: () => parts.friends, may: () => outside() && store.state.started, hop, sail: to => { stand(true); parts.travel?.fly ? parts.travel.fly(to) : life.go({ place: to, from: key, back: null, at: null }); }, turn: () => sets({ together: true }), doing: () => parts.dance?.word || '' }).then(() => need_('dance', './echo/dance.js', 'createDance', { mates: () => parts.friends, may: outside, pals: () => store.state.team.walk.map(i => parts.pack?.at(i)) })); // friends in all lands, and dancing with them
  async function photo() { const F = await need_('photo', './echo/photo.js', 'createPhoto'); if (!F || state !== 'play') return; go('photo'); w.playing = false; F.open(() => { cam.glide(0.8); go('play'); }); }
  const back = () => { if (parts.combat?.paused) parts.combat.back(); else if (state === 'book') { if (!parts.book.back()) closeBook(); } else if (state === 'photo') parts.photo.close(); else parts.stone?.cancel(); };
  Object.assign(ui.on, { tap() { audio.unlock(); }, act() { const o = offer; if (o && play()) { audio.play?.('tap'); o.do(); G.lookT2 = 0; } }, book: () => openBook(), make: () => openBook('friends'), map: () => openBook('map') /* map */, quest: id => openBook('quest', id) /* the line under the map */, close: () => (state === 'book' ? closeBook() : back()), exit: () => close(true) });
  input.onPause(() => { if (state === 'play' && !doc.hidden) { if (!parts.combat?.on) openBook(); else if (!parts.combat.paused) parts.combat.back?.(); /* SCREEN: Start on a controller, also in a fight */ } }); input.onTouch(() => { G.hint = null; });
  input.onBack(() => { if (!play() || parts.combat?.on || p.dead > 0 || C.fall) return; p.last = null; p.dead = 0.3; G.down = 1; ui.cloud(true, true); });
  listen(win, 'keydown', e => { if (e.target?.closest?.('.ch')) return; /* chat: what you type there is not for the game */ if (parts.resto?.menuOpen || parts.travel?.menuOpen || e.repeat || e.metaKey || e.ctrlKey || e.altKey || parts.combat?.on || parts.combat?.paused) return; if (e.code === 'Escape' && state !== 'play') { e.preventDefault(); back(); } else if ((e.code === 'KeyE' || e.code === 'Enter') && state === 'play' && ui.acting && (e.code === 'KeyE' || !doc.activeElement?.closest?.('button'))) { e.preventDefault(); ui.on.act(); } else if ((e.code === 'KeyB' || e.code === 'Tab') && play()) { e.preventDefault(); openBook(); } }, true);

  // ------------------------------------------------------------ every picture
  const calm = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches, KEEP = ['ground', 'rail', 'glide', 'vine', 'lift', 'climb', 'sinking', 'dive', 'slide', 'flip', 'breeze'] /* OWN MOVES: slide and flip too, else a colleague sees you run on */, L = { lookX: 0, lookY: 0, C, still: false, snap: false };
  const pace = createPace({ from: forced ? 0 : lastStep(w.tier), keep: k => { if (!forced && state !== 'load') keepStep(w.tier, k); }, sharp: v => w.sharpness(v), hot: () => (forced ? false : G.warm = true), lower: () => { if (forced || w.tier === 'low') return false; return w.setTier(lowerTier(w.tier)); } });
  function draw(dt) {
    const a = acc / DT, g = p.ground, now = W.t - DT * (1 - a); at.x = mix(old.x, p.x, a); at.y = mix(old.y, p.y, a); at.z = mix(old.z, p.z, a); if (G.turn != null) { const d = wrap(G.turn - p.yaw); p.yaw = wrap(p.yaw + d * Math.min(1, dt * 9)); old.yaw = p.yaw; if (Math.abs(d) < 0.03 || !scene && G.push > 0.2) G.turn = null; } at.yaw = old.yaw + wrap(p.yaw - old.yaw) * a; at.vx = p.vx; at.vy = p.vy; at.vz = p.vz; for (const k of KEEP) at[k] = p[k]; at.moving = Math.hypot(p.vx, p.vz) > 0.6;
    X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = at.yaw; X.gx = g && g.cx != null ? (g.cx - g.px) / DT : 0; X.gz = g && g.cz != null ? (g.cz - g.pz) / DT : 0; if (X.pet > 0) X.pet -= dt; guard('resto', o => { o.update(dt, real, now); o.pose(at, X); }); guard('travel', o => o.update(dt, same.beat(dt), G.frameSeconds)); guard('village', o => o.pose(at, X)); guard('discover', o => o.pose(at, X)); guard('ride', o => o.pose(at, dt)); guard('carry', o => o.pose(dt)); feels(dt); parts.combat?.pose(X, dt, a); w.people.pose(you, p, at.x, at.y, at.z, X.yaw, dt, real, X); guard('carry', o => o.place(dt)); if (you.motion?.step && p.ground) audio.step?.(p.ground.look, { vol: Math.min(1, 0.35 + Math.hypot(p.vx, p.vz) * 0.08) }); guard('ride', o => o.eye(at)); guard('friends', o => o.update(dt, real));
    // who lives here
    grownUp(dt); guard('wonders', o => o.update(dt, now)); guard('alive', o => o.update(dt, w.camera, w.look.U.night.value)); guard('night', o => o.update(dt)); guard('dragons', o => o.update(dt, w.camera)); guard('finds', o => o.update(dt, w.camera, w.look.U.night.value)); guard('discover', o => o.update(dt, w.camera, w.look.U.night.value)); guard('trials', o => o.update(dt, w.camera, w.look.U.night.value)); guard('temples', o => o.update(dt, w.camera.position, w.look.U.night.value)); guard('village', o => o.update(dt, w.camera, w.look.U.night.value, parts.duel?.on && parts.duel.site ? [parts.duel.site.x, parts.duel.site.z, 7] : parts.touch?.on ? [p.x, p.z, 4] : null)); guard('wild', o => o.update(dt, now)); guard('craft', o => o.update(dt, now)); guard('habitat', o => o.update(dt)); guard('tales', o => o.update(dt)); guard('snow', o => o.update(dt)); guard('quest', o => o.update(dt)); guard('light', o => o.update(dt)); guard('pack', o => o.update(dt, now)); guard('guest', o => o.update(dt, now)); guard('carry', o => o.update(dt)); guard('home', o => o.update(dt, now)); guard('arena', o => o.update?.(dt, now)); guard('rise', o => o.update?.(dt, now)); guard('touch', o => o.update(dt, now)); if (starters.length) wait(dt); lights.update(dt, real, at);
    // the camera: behind you, unless a part plays something of its own
    input.look(L); parts.combat?.frame(dt, a, L); guard('duel', o => o.update(dt, now, L)); G.looked += Math.abs(L.lookX) + Math.abs(L.lookY);
    if (state === 'photo') parts.photo.frame(dt, L); else if (!scene && !parts.combat?.on && !parts.combat?.film /* FINALE: its own lens */) { cam.view = parts.snow?.view || parts.resto?.view || parts.village?.view || parts.guest?.view || parts.discover?.view || null; if (slide) { slide.lens(cam, w.camera.aspect, dt, p); cam.view ||= slide.view; } L.snap = G.cut; G.cut = false; const far = (parts.ride?.lens || 1) * (parts.carry?.lens || 1), tip = cam.sky; cam.zoom *= far; if (parts.ride?.tip) cam.sky = (tip || 0) - parts.ride.tip; if (slide?.tip) cam.sky = (cam.sky || 0) + slide.tip; /* down a slide a little lower */ if (cam.view?.orbit) { cam.view.turn?.(L); cam.orbit(cam.view.orbit, dt, cam.view.ease); } /* a game that sets its own lens: ball/table.js */ else { w.beside?.(cam, at, dt, parts.resto?.busy ? null : offer?.at, L); cam.follow(at, dt, L); } cam.zoom /= far; cam.sky = tip; /* on an animal a little further back, and in a sprint higher */ if (!cam.view?.orbit) slide?.frame(w.camera, at, dt); parts.sight?.see(w.camera, at, dt, !cam.view && !cam.walls && !C.fall); /* over the edge you dropped behind */ G.lens?.(w.camera, dt); } for (const f of ui.frames) f(dt, now); guard('beasts', o => o.update(dt * (parts.arena?.on ? parts.arena.pace ?? 1 : parts.duel?.on ? parts.duel.pace : 1), now, w.camera)); guard('touch', o => o.late(dt)); guard('snow', o => o.late(dt));
    if (p.vx || p.vz || p.vy) w.fx.trail(you, p, dt); w.shadow(0, at.x, at.y, at.z, !(p.dead > 0)); w.look.press?.(at.x, at.y, at.z, 0.45); w.update(W, a, dt, at); parts.combat?.outside?.(); if (!parts.resto?.paint?.(dt)) w.render(dt); /* games: a small game draws its own picture */
    parts.combat?.presented();
  }
  function feels(dt) { felt.p = p; felt.who = you.who || save.look.who; felt.still = G.still; felt.idle = real - (G.sign || 0); felt.night = w.look.U.night.value; felt.busy = !!scene || !!parts.combat?.on || !!parts.resto?.busy || !!parts.village?.busy || !!parts.discover?.busy || !!parts.touch?.on; felt.lens = state === 'photo' ? w.camera.position : null; feel.update(dt, felt, X); } // feel
  let slowT = 0, lookT = 0, bad = 0;
  // how many pictures are enough: 2 the player wants to save the battery (or the phone is warm), 1 nothing moves that you would miss: you stand still, or a book is open. A finger on the glass and it is 60 again
  const meter = G.meter = createMeter({ about: () => ({ tier: w.tier, step: pace.step, mode: pace.mode, rate: pace.rate, saves: +pace.saves, lean: w.look.lean || 0, w: win.innerWidth, h: win.innerHeight, dpr: Math.round((win.devicePixelRatio || 1) * 100) / 100, px: w.renderer.domElement.width }) }); meter.lost(life.why);
  // During a ride the physical runner stays at the station. Its speed alone
  // cannot tell us whether the camera, vehicle or controls are active.
  const ease = () => frameMode(save.settings.saver || G.warm, state, scene || parts.combat?.on || parts.resto?.busy || parts.village?.busy || parts.discover?.busy, p.ground?.move || p.ground?.spin || parts.resto?.race?.on ? 0 : G.still, G.push, real - (G.sign || 0));
  const doing = () => (state !== 'play' ? state : scene || parts.combat?.on ? 'scene' : G.area?.key || 'play');
  const tellHow = () => { const r = meter.report(); if (r && store?.can?.('perf')) store.do('perf', r).catch(() => {}); };
  function frame(ms) { // one picture that fails is no more than that; forty in a row is a screen that stands still, and then the game is built again
    // A queued callback can outlive its world during a graphics restart.
    if (closed) return;
    raf = win.requestAnimationFrame(frame); eye.wake(); /* the phone still asks for pictures, also when a book lies over the world */ const t0 = performance.now(); try { one(ms); if (state !== 'load') meter.work(performance.now() - t0); bad = 0; } catch (e) { last = ms; if (bad++ < 3) console.error('sky: picture', e); if (bad > 40) { bad = 0; if (life.tired) { win.cancelAnimationFrame(raf); go('wrong'); } else life.again('fault'); } }
  }
  // The guard of the picture (echo/watch.js): gone, black or standing still, then the game is built again, lighter. What it saw goes to the server in a few words, without a name
  const trouble = o => { try { Promise.resolve(call?.('trouble', o)).catch(() => {}); } catch { /* it was only to tell */ } }, eye = createWatch({ gl: w.renderer.getContext(), seen: () => !doc.hidden && !G.rest && state !== 'load' && !G.lost && !closed, why: k => { if (closed || G.lost) return; lostCard(); stand(true); trouble({ why: k, ph: parts.duel?.on ? parts.duel.phase : state, lean: w.look.lean || 0, tier: w.tier, px: w.renderer.domElement.width, sec: Math.round(real) }); if (life.tired) { win.cancelAnimationFrame(raf); go('wrong'); } else life.again('lost'); } });
  // How smooth it really is on this phone, every minute, in numbers and without a name (server.js speedOf): only so can we repair what a computer does not show
  let laps = 0; const lapse = setInterval(() => { if (doc.hidden || closed || state === 'load' || laps > 30) return; const o = meter.lap(); if (o) { laps++; const i = w.renderer.info; try { Promise.resolve(call?.('speed', { ...o, land: key, ph: parts.combat?.on ? 'fight' : state, calls: i.render.calls, tri: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs?.length || 0, lean: w.look.lean || 0, sums: scoreOf() })).catch(() => {}); } catch { /* it was only to tell */ } } }, 60000); clean.push(() => clearInterval(lapse));
  eye.note({ land: key, tier: w.tier, lean: w.look.lean || 0, px: w.renderer.domElement.width }); if (eye.before) { trouble({ why: 'died', ...eye.before }); } const eyes = setInterval(() => eye.tick(), 1500); clean.push(() => { clearInterval(eyes); eye.close(); });
  const sign = () => { G.sign = real; }; listen(el, 'pointerdown', sign, { capture: true, passive: true }); listen(el, 'pointermove', sign, { capture: true, passive: true }); listen(win, 'keydown', sign, true);
  function one(ms) {
    pace.calm(ease()); if (!pace.turn(ms)) return; G.frameSeconds = Math.max(0.001, (ms - last) / 1000 || 0.016); const dt = Math.min(0.1, G.frameSeconds); if (state !== 'load') meter.frame((ms - last) / 1000, doing(), pace.mode); last = ms; if (doc.hidden || G.lost) return; if (G.rest) { guard('friends', o => o.keep()); return; } real += dt; if (scene && G.free) { if (parts.arena?.waits || parts.duel?.waits) sign(); if (real - G.sign > G.limit) G.free(); } w.resize(); if (state === 'load') return; if (state !== 'book' && parts.faces?.busy && !parts.combat?.on /* a portrait takes the phone a tenth of a second or more: not during a fight */) { if (!parts.duel?.on) parts.faces.pump(); else if (parts.duel.phase === 'ask' && real > (G.faceT || 0)) { G.faceT = real + 0.35; parts.faces.pump(true, true); } } /* in a battle: only while you choose, three times a second */ if (state === 'book') { guard('friends', o => o.keep()); parts.book.frame(dt, real); return; } pace.frame(dt);
    acc += Math.min(dt, 0.066); let n = 0; while (acc >= DT && n++ < 4) { step(); acc -= DT; } if (acc > DT) acc = DT; G.still = Math.hypot(p.vx, p.vz) < 0.4 && p.ground ? G.still + dt : 0;
    if (play() && !parts.combat?.on && !parts.combat?.paused) { if (!parts.resto?.busy) help(dt); else tell(null); /* no 'Walk' under your thumb while you sit in a ride */ buttons(dt); if ((lookT -= dt) < 0) { lookT = 0.1; look(); pick(); } dream(dt); point(dt); if (bagged.length && (bagT -= dt) < 0) { gather(bagged); bagged = []; } } guard('nametag', o => o.update(dt, play() && !parts.combat?.on && !parts.combat?.paused && !(parts.resto?.inside > 0) && !parts.resto?.busy)); audio.flow?.(p, dt, cam.yaw);
    if ((slowT -= dt) < 0) { slowT = 1.2; now_(); } draw(dt); eye.drawn(real, parts.duel?.on ? parts.duel.phase || 'load' : null);
  }
  function pick() { // what lies on your way is yours
    const o = lights.near(p, 1.5); if (!o || o.f.kind === 'chest') return; lights.take(o); audio.play?.('find'); buzz(12); w.fx.burst?.('sparkle', o.f.x, o.f.y + 0.7, o.f.z); bagged.push(o.f.id); bagT = 1; if (familyAt(o.f.id)) import('./echo/food.js').then(m => { if (!closed) ui.say(t.of(['For your animals: ', '给伙伴们：']) + m.foundWords([o.f.id], t).join(''), { icon: 'dumpling', ms: 4200 }); }).catch(() => {}); if (o.f.kind === 'crystal') G.wishT = 0;
  }
  function now_() { // now and then: the hour, the weather, where you are, who is out there
    sky = heaven(); w.look.time?.(sky); audio.sky?.(sky); around(); const a = C.areaAt?.(at.x, at.z); if (a && a !== G.area && p.ground) { const first = G.area; G.area = a; const n = C.zones.indexOf(a); audio.zone?.(n < 0 ? 0 : n % 4, a.tune || a.key); if (!w.look.open) w.look.mood(a.mood); save.visit(a.key); if (first) { const was = G.band; G.band = bands?.at(at.x, at.y, at.z); if (!G.band) ui.place(areaName(a)); else if (G.band !== was) sayBand(G.band); } G.wishT = 0; }
    else if (bands && p.ground && G.area && !parts.combat?.on) { const q = bands.at(at.x, at.y, at.z), was = G.band; if (q !== was) { G.band = q; if (q) sayBand(q); } } // the animals of another area: its name and its levels
    if (p.ground && !scene) stand(); if (parts.prize) guard('prize', o => o.look(1.2)); else if (owed()) prize_(); /* VESPER */ gift(1.2);
    if (G.area?.key === 'camp' && play() && real > (G.rested || 0) && store.state.creatures.some(c => c.left !== undefined || c.used)) { G.rested = real + 20; store.do('rest').then(() => { ui.say(t('say.rested'), { icon: 'heart' }); guard('pack', o => o.greet?.()); }).catch(() => {}); } // the camp makes everybody well again after a fight
  }
  stand = (force) => { if (state === 'load' || !store.state.started || !p.ground && !force || !p.ground) return; const q = save.at; if (q?.place === key && Math.hypot(q.x - p.x, q.z - p.z) < 1 && !force) return; save.stand(key, p, store.now()); };

  // ------------------------------------------------------------ the phone does something else
  listen(doc, 'visibilitychange', () => { if (doc.hidden) { audio.suspend?.(); stand(true); tellHow(); } else { audio.resume?.(); last = win.performance.now(); eye.wake(); pace.clear(); awake(); if (store.state.started && !call) return; store.do('hello').catch(() => {}); } }); listen(win, 'pagehide', () => stand(true));
  // The graphics card was taken away. Waiting for it to come back is waiting for ever on a phone without memory, and what comes back is empty: so
  // the game is built again on a new canvas, a step lighter, as soon as the card is there and after 2.5 seconds at the latest.
  const rebuild = () => { clearTimeout(G.wait); if (!G.lost || closed) return; if (doc.hidden) { G.wait = setTimeout(rebuild, 500); return; } if (life.tired) { G.lost = false; win.cancelAnimationFrame(raf); go('wrong'); } else life.again('lost'); };
  listen(canvas, 'webglcontextlost', e => { e.preventDefault(); if (closed) return; G.lost = true; lostCard(); stand(true); ui.again('lost'); ui.loading(0); ui.show('load'); clearTimeout(G.wait); G.wait = setTimeout(rebuild, 2500); }); listen(canvas, 'webglcontextrestored', () => { clearTimeout(G.wait); G.wait = setTimeout(rebuild, 60); }); clean.push(() => clearTimeout(G.wait));
  let lock = null; const awake = async () => { try { lock = await win.navigator.wakeLock?.request('screen'); } catch { /* fine */ } }; clean.push(() => lock?.release?.().catch(() => {}));
  // two rare lines of the server: the last powers of the hero are yours (also for a save from before), or a fight from before an update was closed
  const tidings = what => { const a = what.answer, k = a?.again ? null : a?.crown ? 'say.crown' : a?.how === 'old' ? 'say.old' : null; if (k) setTimeout(() => { if (!closed) ui.say(t(k), { icon: k === 'say.crown' ? 'grow' : 'paw', ms: 5200 }); }, state === 'load' ? 7000 : what.action === 'huntEnd' && a.won ? 7600 : 900); };
  // FOOD: what you had saved up before the feasts came is cooked now. Told once, when you stand in the world
  const cooked = (g, n = 0) => { if (closed || n > 200) return; if (state !== 'play' || scene) { setTimeout(() => cooked(g, n + 1), 3000); return; } import('./echo/food.js').then(m => { const l = m.namesOf(g, t); if (!closed && l.length) ui.say(t.of(['Cooked from what you had saved: ', '用你攒下的做好了：']) + l.join(', '), { icon: 'grow', ms: 7000 }); }).catch(() => {}); };
  clean.push(store.on((s, what) => { if (what.answer?.present?.feasts) cooked(what.answer.present); tidings(what); levelsLine(); if (state !== 'load' && (what.answer?.coinsWon || what.answer?.rareWon?.length)) setTimeout(() => import('./echo/houses.js').then(m => { if (!closed) m.houseNews(what.answer, ui, t.lang); }).catch(() => {}), 1500); /* HOUSE */ if ('offline' in what) { if (!what.offline && G.full) arms(); ui.offline(what.offline); ui.say(t(what.offline ? 'say.offline' : 'say.online'), { icon: what.offline ? 'offline' : 'check' }); return; } if (state === 'load') return; lights.set(there(s)); bag(); sync(); parts.book?.changed?.(what); if (what.answer?.meal?.length) setTimeout(() => import('./echo/food.js').then(m => { if (!closed) m.foodNews({ meal: what.answer.meal }, ui, t); }).catch(() => {}), 2600); /* FOOD: something you did gives its meal */ const g = what.answer?.got; if (g?.thing) setTimeout(() => ui.say(t('say.thing', { n: t('t_' + g.thing) }), { icon: 'home', ms: 4200 }), 1400); }));
  let toldLevels = false; const levelsLine = () => { if (toldLevels || !store.state.hero?.before || store.state.hero.ahead || save.told('levels')) return; toldLevels = true; setTimeout(function wait() { if (closed) return; if (!play()) return void setTimeout(wait, 1500); save.tell('levels'); ui.say(t('say.levels'), { icon: 'grow', ms: 11000 }); }, 2500); }; // LEVELS: once, when you stand in the world and nothing else is open
  levelsLine();
  const there = s => { const o = {}, n = store.now(); for (const k in s.back) if (s.back[k] > n) o[k] = 1; return o; };

  // ------------------------------------------------------------ ready: first you and the world, then everybody who lives there
  lights = createLights({ w, C }); lights.set(there(store.state)); bag(); cam.shake = save.settings.shake && !calm; cam.yaw = from.yaw; /* first the direction, then the place: else it looks for walls behind somebody who looks the other way, and starts too close */ cam.follow({ ...at, ground: p.ground }, 0.016, { C, snap: true }); cam.yaw = from.yaw; w.look.time?.(sky, true); if (!w.look.open) w.look.mood(C.areaAt?.(at.x, at.z)?.mood ?? 0, 1, true); w.update(W, 0, 0.016, at); lights.update(0.016, 0, at);
  const worn = c => Promise.race([Promise.all((c.pics || []).map(q => q.ready)).then(() => true, () => false), nap(6000)]); // first the clothes, then the curtain
  if (await worn(you) === false && !closed) { w.people.dress(you, { ...save.look, palette: 0, umbrella: 0 }); await worn(you); } // clothes that do not come: the first ones instead, never a black figure
  const living = o => { if (o) for (const [k, f] of Object.entries({ update() {}, stop() {}, hands() {}, pose() {}, dispose() {}, first: async () => {}, where: () => C.start })) if (!o[k]) o[k] = f; return o; }, sail = () => need_('travel', './echo/travel.js', 'createTravel', { cam: lent, here: key, from: opts.from, back: opts.back, set, stay: () => stand(true), go: (to, o) => { stand(true); life.go({ place: to, from: key, back: null, at: null, visit: null, ...o }); }, visit: opts.visit /* HOUSE */ }); // the boat to the other turtles
  const rides = { go: hop, camp: { x: C.start.x + 6, y: C.start.y, z: C.start.z + 2 } }, inn = () => (C.areas.some(q => q.key === 'resto') ? need_('resto', './echo/resto.js', 'createResto', { hooks: rides, nav: null }) : C.live ? need_('resto', ...C.live, { hooks: rides, lens: lent, nav: null, dance: () => parts.dance, friends: () => parts.friends, pack: () => parts.pack, war: () => !!parts.combat?.on, travel: () => parts.travel, crowd: () => parts.beasts, finds: () => parts.finds, visit: opts.visit }).then(living) : null); // the restaurant: its parts come when you are near. A land brings a living part of its own, that is called in the same way
  // Fetch the dock alongside the scenery. Starting at home never has to
  // wait for the boat, even if its models are slow to arrive.
  const ferry = sail();
  if (opts.at || C.live || C.areaAt?.(at.x, at.z)?.key === 'resto') { const R = await inn(); if (R) { if (opts.at) { const q = R.where(opts.at); set(q.x, q.y, q.z, opts.yaw ?? q.yaw); w.update(W, 0, 0.016, at); } loading(0.92); await Promise.race([R.first(at), nap(12000)]); loading(0.96); } }
  try {
    if (C.live || opts.from || opts.back) await ferry;
    if (closed) return gone;
    if (opts.from && !parts.travel) throw new Error('sky: missing arrival jetty');
    if (iced) { const end = performance.now() + 3000; await Promise.race([need_('snow', './echo/snow.js', 'createSnow', { land: key, busy: () => !!scene || !!parts.duel?.on || !!parts.combat?.on }).then(o => o?.first(end)), nap(3000)]); if (closed) return gone; w.update(W, 0, 0.016, at); } // your palace of ice stands here: no bare coast, at most 3 s longer
    loading(0.98); warming = true; await w.warm(k => { came = Date.now(); drawn = k; bar(); });
  } catch (e) { return broken(e); } finally { warming = false; }
  if (closed) return gone; ui.loading(1); leave(); last = win.performance.now(); meter.loaded((Date.now() - began) / 1000); state = 'play'; G.playAt = performance.now(); raf = win.requestAnimationFrame(frame); awake(); audio.music?.('race'); await nap(60); if (closed) return gone; go('play'); const here = C.areaAt?.(at.x, at.z); if (opts.from && parts.travel) guard('travel', o => o.land()); else if (here) ui.place(areaName(here)); // you play at once: where you are is only a name at the top
  if (C.harbour) need_('mirror', './own/wharf.js', 'createWharfMirror', { scene: w.scene, open: () => openBook('me', 'mirror') }); // your own hero: the mirror beside the gate of the wharf
  const indoors = () => { const R = parts.resto, z = R?.house?.zone; return !!scene || R?.inside > 0.5 || !!R?.busy || C.live && !!R?.room || !!(z && z !== 'out') || !!parts.travel?.busy || el.classList.contains('is-ride') || el.classList.contains('rt-live'); /* a fight: the bars of who you fight stand there */ };
  need_('quest', './echo/quest.js', 'createQuest', { far: () => parts.questmark?.text, hide: () => indoors() || !!parts.trials?.run || !!parts.tales?.run || !!parts.combat?.on, calm: () => outside() && !scene && !parts.combat?.paused && !parts.duel?.on && !parts.ride?.on && !parts.snow?.run && !parts.snow?.asks && !parts.guest?.busy && !(p.dead > 0) }); // QUESTS: the card and the small line under the map
  need_('questmark', './echo/quest_mark.js', 'createQuestMark', { here: key, quest: () => parts.quest?.now, hide: () => state !== 'play' || indoors() || !!parts.trials?.run || !!parts.tales?.run || !!parts.combat?.on || !!parts.combat?.film || !!parts.duel?.on || !!parts.snow?.conductor?.scene }); // QUEST MARK: where it is, always to be seen
  need_('sight', './sight.js', 'createSight'); hub(); need_('minimap', './echo/minimap.js', 'createMinimap', { goal: () => (wish && wish.x != null && !wish.soft ? wish : null), quest: () => parts.questmark?.spot || null, friends: () => parts.friends?.figs || null, boat: () => C.harbour?.ship || C.harbour || C.jetty || null, night: () => w.look.U.night.value, hide: indoors }); // map: the small one, at the top left
  const FILES = { pack: 'createPack', ride: 'createRide', pals: 'createPals', wild: 'createWild', discover: 'createDiscover', wonders: 'createWonders', home: 'createHome', rise: 'createRise', touch: 'createTouch', alive: 'createAlive', nametag: 'createNametag', village: 'createVillage', dragons: 'createDragons', night: 'createNight', finds: 'createFinds', trials: 'createTrials', temples: 'createTemples', habitat: 'createHabitat', guest: 'createGuest', carry: 'createCarry', light: 'createLight', tales: 'createTales', snow: 'createSnow' }, living_ = async k => { // the living parts, each one once
      if (parts[k]) return;
      // The park brings its own encounters. Companion care, names,
      // ambient creatures and lighting still run here.
      if ((C.park || C.house) && ['habitat','wild','wonders','home','arena','finds','craft','light','tales','snow'].includes(k) || k === 'tales' && !(await import('./echo/habitat/ground.js')).TALES_ON) return;
      if (!parts.beasts && ['pack', 'wild', 'habitat', 'home', 'arena', 'rise', 'touch'].includes(k) || C.live && k === 'village' || k === 'temples' && !C.temples || k === 'discover' && !C.discover?.length || k === 'trials' && !C.trials?.length) return; await need_(k, `./echo/${k}.js`, FILES[k], k === 'wild' ? { help: hush } : k === 'touch' ? TOUCH : k === 'village' ? { resto: () => parts.resto } : k === 'nametag' ? { mood: o => parts.combat?.mood?.(o), wilds: () => parts.wild, giants: () => parts.resto?.giants } : k === 'habitat' || k === 'tales' || k === 'guest' || k === 'snow' ? { land: key, busy: () => !!scene || !!parts.duel?.on || !!parts.combat?.on } : k === 'light' ? { land: key, home: () => guard('habitat', o => o.nearest?.()) || null, night: () => parts.night, quiet: () => !!scene || !!parts.combat?.on || !!parts.duel?.on || !!parts.arena?.on || parts.resto?.inside > 0 } : k === 'ride' ? { p, X, C, pack: () => parts.pack, free: () => (state === 'play' || state === 'book' || state === 'photo') && !scene && !G.leaving && !parts.combat?.on && !(parts.resto?.inside > 0) && !parts.resto?.busy && !parts.village?.busy && !parts.discover?.busy && !parts.discover?.busy && !parts.touch?.on && !parts.trials?.run && !p.rail && !p.vine && !(p.dead > 0) } : k === 'carry' ? { free: () => (state === 'play' || state === 'book' || state === 'photo') && !scene && !G.leaving && !parts.combat?.on && !parts.ride?.on && !parts.resto?.busy && !parts.village?.busy && !parts.discover?.busy && !parts.snow?.run && !parts.snow?.asks && !parts.touch?.on && !parts.trials?.run && !parts.travel?.busy && !parts.duel?.on && !parts.arena?.on && !parts.dance?.word && !p.rail && !p.vine && !(p.climb > 0) && !(p.dead > 0) && !p.sinking && !p.breeze } : k === 'pals' ? { p, C, ride: () => parts.ride, lead: f => { G.show = f && { ...f, until: real + 25 }; }, still: () => play() && !parts.combat?.on && !parts.trials?.run && !(p.dead > 0), shining: () => (parts.night?.on || 0) > 0.3 } : k === 'night' ? { resto: () => parts.resto, duel: () => parts.pals?.lamp || null } : k === 'alive' ? { at: parts.resto?.at || null, resto: () => parts.resto, lens: lent } : k === 'temples' ? { play_: n => ask(n.trainer) } : k === 'finds' ? { lens: lent } : null); if (closed) return; sync(true); if (k === 'wild') around(); await nap(30);
  };
  // FIGHT: who lives here and the fight come before all that is only pretty: fetched from the first picture on, and while you fight nothing else is built
  const early = !!opts.combat && HUNTING.includes(key) && !(C.park || C.house), hold = async () => { while (!closed && parts.combat?.on) await nap(300); }; if (early) for (const f of ['./combat/integration.js', './echo/wild.js']) import(f).catch(() => {});
  (async () => { // the living part, one after another so no picture has to wait
    if (opts.training && !call && !store.state.started) await store.do('start', { species: 'porsela' });
    if (opts.at && !store.state.started) await store.do('start', { species: STARTERS[0] }).catch(() => {}); await inn(); if (closed) return;
    try { const m = await import('./echo/beasts.js'); if (closed) return; parts.beasts = await m.createBeasts(w.look); await parts.beasts.warm?.(w.scene, w.camera); } catch (e) { console.warn('sky: without creatures', e?.message); } if (closed) return; if (!store.state.started) await choices(); const walkers = Promise.all(store.state.creatures.filter(q => store.state.team.walk.includes(q.id)).map(c => parts.beasts?.load(c.species).catch(() => {})));
    if (early) { await living_('wild'); if (closed) return; await arms(); if (closed) return; if (key === 'peak' || key === 'skerry') { await living_('snow'); if (closed) return; } /* the girl in the cage is part of that fight */ } await walkers; if (early) await living_('pack') /* who walks with you helps in it */; if (closed) return; await hold(); // FIGHT: who lives here and the fight itself before all that is only pretty
    if (!C.live) await w.pieces.rest?.(); if (closed) return; await hold(); // the models that the first picture could do without
    for (const k of Object.keys(FILES)) { await living_(k); if (closed) return; await hold(); }
    if (!await ferry && !closed) await sail(); if (closed) return; await mates(); if (C.live) await w.pieces.rest?.();
    // 'wild': for the staff, only roaming animals and only where the server knows the ground
    { const mode = await arms();
      if (mode && opts.training && key === 'isles' && !opts.from && !opts.back) await mode.train(opts.training);
    }
    G.full = true; G.armed ||= performance.now(); for (let n = 0; n < 60 && !closed; n++) { await nap(3000); if (closed || state === 'book') break; if (state === 'play' && !scene && !parts.combat?.on) { (await book_())?.warm(); break; } } // the book lies ready, so it opens at once
  })().catch(e => console.error(e));
  return { close: () => close(false), pop: back, debug: { feel, w, C, cam, ui, input, save, store, parts, lights, way, G, W, p, at, t, get state() { return state; }, get scene() { return scene; }, get wish() { return wish; }, get offer() { return offer; }, get resto() { return parts.resto; }, get wilds() { return wilds; }, get starters() { return starters; }, set, step, go, openBook, closeBook, photo, act: () => ui.on.act(), look, choose, ask, giant: giantFight, grow, pet, sync, around, set goal(k) { goal = k; G.wishT = 0; } } };
}

// The older gardens have no areas, homes or finds: then you simply walk there.
function open(C) {
  C.start ||= { x: C.checkpoints[0].x, y: C.checkpoints[0].y, z: C.checkpoints[0].z, yaw: Math.PI }; for (const k of ['areas', 'homes', 'finds', 'stones', 'perches', 'spots', 'wonders', 'trails']) C[k] ||= [];
  if (!C.areaAt) { const l = C.zones.map((q, i) => ({ key: 'camp', x: C.start.x, y: C.start.y, z: C.start.z, r: 20, mood: q.mood ?? i })); C.areaAt = (x, z) => l[C.zoneAt(x, z)] || l[0]; }
  return C;
}

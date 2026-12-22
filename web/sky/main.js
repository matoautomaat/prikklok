// CLOUD GARDEN: the game. Loads the garden, lets you walk in it, and keeps the
// screens down to what is needed. start() is called by play.html, and later by
// the app; it knows nothing about work and sends nothing to anybody.
import { DT, createRace, newRunner, floorAt, P } from './sim.js';
import { openPlace, placeOf } from './courses.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { texts } from './texts.js';
import { createProfile, medalTimes, medalOf, nextMedal, snap, ghostAt, RATE } from './profile.js';
import { deviceTier, lowerTier, createPace, lastStep, keepStep } from './device.js';
import { heading } from './camera.js';

const quiet = new Proxy({}, { get: () => () => {} }); // no sound: every call does nothing
const smooth = u => u * u * (3 - 2 * u), mix = (a, b, k) => a + (b - a) * k, wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export async function start({ root, lang = 'nl', me = {}, onExit = () => {}, opts = {} }) {
  const doc = root.ownerDocument, win = doc.defaultView, t = texts(lang), el = doc.createElement('div'); el.className = 'sky'; el.lang = t.lang;
  const canvas = doc.createElement('canvas'); canvas.className = 'sky-canvas'; el.append(canvas); root.append(el);
  const save = createProfile(me.id || 'me'), set = save.settings;
  let people = {}; try { const m = await import('./people.js'); people = { ...m.PEOPLE, umbrellas: m.UMBRELLA_COLOURS }; } catch { /* the figures of ui.js */ }
  const input = createInput(el, () => save.settings), ui = createUI(el, t, { look: save.look, people });
  let audio = quiet, closed = false; import('./audio.js').then(m => { if (!closed) { audio = m.createAudio(); audio.set({ sfx: set.sfx, music: set.music }); } }).catch(() => {});
  ui.show('load'); ui.loading(0.04); if (opts.demo !== false) win.history.replaceState?.(win.history.state, '');

  const forced = opts.tier || (set.quality !== 'auto' ? set.quality : null), tier = forced || deviceTier(input.touch);
  let w; try { await new Promise(r => win.requestAnimationFrame(() => r())); w = await createWorld(canvas, { tier, onProgress: k => ui.loading(0.05 + k * 0.75) }); } catch (e) { console.error(e); ui.show('wrong'); ui.on.exit = () => close(true); return { close: () => close(false) }; }
  if (closed) { w.dispose(); return { close() {} }; }

  // ------------------------------------------------------------ the garden and you
  const place = await openPlace(placeOf(opts.place || 'lotus')); await w.load(place);
  const C = place.makeCourse({ level: 2 }), medals = medalTimes(C), cam = w.cam, first = C.checkpoints[0], goal = { ...C.finish }, over = { ...C.finish, y: 1e9 };
  w.build(C); ui.loading(0.88); if (closed) { w.dispose(); return { close() {} }; }
  const you = w.people.make('me', save.look, { me: true }); let W, p, shade = null; // shade: the figure of your best run
  const at = { x: 0, y: 0, z: 0, yaw: Math.PI, vx: 0, vy: 0, vz: 0 }, old = { x: 0, y: 0, z: 0, yaw: Math.PI }, G = {}, X = {}; // at: where you are drawn; X: what the figure may do besides the rules
  let state = 'load', mode = save.mode, acc = 0, real = 0, raf = 0, last = 0, view = null, spin = 0, turnTo = 0;

  // One garden for everything: a new run only puts back what you took, broke and lit.
  function reset(kind) {
    for (const c of C.coins) c.got = false; for (const l of C.lanterns) l.lit = false; for (const s of C.cracks) { s.gone = false; s.show = 1; s.broke = 0; s.warn = 0; }
    for (let i = 0; i < C.gems.length; i++) C.gems[i].got = kind !== 'timed' && save.gems.includes(i); C.finish = goal;
    p = newRunner('me', { look: save.look }); W = createRace({ seed: 1, level: 2, runners: [p], countdown: 0, course: C }); W.timed = kind === 'timed'; W.clock = 0;
    p.x = first.x; p.z = first.z; p.y = floorAt(C, p.x, p.z, first.y + 2); p.yaw = Math.PI; Object.assign(old, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); Object.assign(at, { x: p.x, y: p.y, z: p.z, yaw: p.yaw });
    Object.assign(G, { kind, time: 0, going: false, rec: [], n: 0, ghost: kind === 'timed' ? save.ghost() : null, k: 0, delta: null, lights: 0, gems: C.gems.filter(g => g.got).length, down: 0, zone: -1, still: 0, hint: null, hintT: 0, seen: {}, run: 0, looked: 0, bow: null }); X.anim = null; G.g = { ...newRunner('ghost') }; G.thin = thin;
    if (G.ghost && !shade) { shade = w.people.make('ghost', you.look || save.look, {}); fade(shade.root); } else if (!G.ghost && shade) { w.people.remove('ghost'); shade = null; }
    acc = 0; w.fx.burst?.('none'); step(true);
  }
  const thin = [];
  function fade(o) { // your ghost: the same figure, thin as mist
    G.thin = thin; thin.length = 0;
    o.traverse(m => { if (!m.isMesh) return; if (m.userData.line) { m.visible = false; m.userData.gone = true; return; } m.castShadow = m.receiveShadow = false; m.material = [].concat(m.material).map(a => { const b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.transparent = true; b.opacity = 0.5; b.depthWrite = true; thin.push(b); return b; }); if (m.material.length === 1) m.material = m.material[0]; m.renderOrder = 5; });
  }

  // ------------------------------------------------------------ a step of the rules
  const dir = { x: 0, z: 0 }, hands = { me: { x: 0, z: 0, jump: false, slide: false, use: false } }, I = hands.me;
  function step(empty = false) {
    old.x = p.x; old.y = p.y; old.z = p.z; old.yaw = p.yaw;
    if (empty || state !== 'play') { I.x = I.z = 0; I.jump = I.slide = false; } else {
      const r = input.read(); heading(cam.yaw, r.x, r.z, dir); I.x = dir.x; I.z = dir.z; I.jump = r.jump; I.slide = r.act; G.push = Math.hypot(r.x, r.z);
      if (!G.going) { if (G.push > 0.1 || r.jump || r.act) G.going = true; else if (G.kind === 'timed') return; } // against the clock the garden waits for you
    }
    if (G.kind === 'timed' && G.going && !p.done && G.n++ % (60 / RATE) === 0) G.rec.push(snap(p));
    W.step(hands); if (state === 'play' && !p.done) G.time = W.clock;
    for (const e of W.ev) event(e); W.ev.length = 0;
    if (p.dead > 0 && !G.down) { G.down = 1; ui.cloud(true); }
  }
  const buzz = ms => input.tick(ms), show = e => { audio.on ? audio.on(e, e.id === 'me' ? p : null, {}) : audio.play(e.type); w.fx.on(e, p, W); };
  function event(e) {
    const k = e.type; if (state === 'load') return; if (k === 'finish') return finish(e); // the gong itself sounds when you hit it
    show(e); if (k === 'smash') w.smash(e, p);
    if (k === 'lantern') { G.lights++; buzz(14); } else if (k === 'gem') { G.gems++; buzz(18); if (G.kind !== 'timed') save.found([e.g], 0); } else if (k === 'smash' || k === 'hit') buzz(22);
    else if (k === 'land') { cam.kick(e.v); if (e.v > 14) buzz(12); }
    else if (k === 'respawn') { Object.assign(old, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); G.cut = true; G.down = 0; setTimeout(() => ui.cloud(false), 60); }
    if (k === 'jump') learn(e.k === 'long' ? 'long' : 'jump'); else if (k === 'jump2') learn('jump2'); else if (k === 'glide') G.glideAt = W.t; else if (k === 'slide' || k === 'dive' || k === 'wall' || k === 'smash') learn(k); else if (k === 'letgo') learn('rope');
  }

  // ------------------------------------------------------------ help: only what you need here, and only until you can do it
  const seen = {}, learn = m => { if (state !== 'play') return; if (G.hint === m) tell(null); if (!seen[m] || real - seen[m] > 4) { seen[m] = real; save.learn(m); } };
  const tell = m => { if (G.hint === m) return; G.hint = m; G.hintT = 0; ui.hint(m, input.touch, input.where); };
  const LOW = P.H - 0.05, need = (m, n = 1) => save.knows(m) < n, spots = C.hints || [];
  function lookAhead(d) { return floorAt(C, p.x + Math.sin(p.yaw) * d, p.z + Math.cos(p.yaw) * d, p.y + 0.3); }
  function help(dt) {
    G.hintT += dt; const v = Math.hypot(p.vx, p.vz), air = !p.ground, on = p.ground; let m = null;
    if (G.push > 0.3) { G.run += dt; if (G.run > 1.2) learn('move'); }
    if (p.glide && W.t - (G.glideAt || W.t) > 0.5) learn('glide'); if (G.looked > 160) learn('look');
    if (p.dead > 0 || p.stun > 0) m = null;
    else if (need('move') && G.run < 1.2) m = 'move';
    else if (p.vine) { if (need('rope', 2) && (G.rope = (G.rope || 0) + dt) > 0.7 && p.vz < -2) m = 'rope'; else if (G.hint === 'rope') m = 'rope'; }
    else if (air && p.wallT > 0 && need('wall', 2)) m = 'wall';
    else if (air && p.jumps >= 2 && p.vy < 1 && need('glide', 2) && !p.dived && floorAt(C, p.x, p.z, p.y) < p.y - 3) m = 'glide';
    else if (air && p.jumps === 1 && p.vy < 3 && need('jump2', 2) && lookAhead(2) < p.y - 1.5) m = 'jump2';
    else if (on && !p.rail) {
      const e = lookAhead(1.7), up = blocked(1.5);
      if (up === 'low' && need('slide', 2)) m = 'slide'; else if (up === 'crack' && need('smash')) m = 'smash';
      else if ((up === 'step' || v > 1 && e < p.y - 1.2) && need('jump', 3)) m = 'jump';
      else if (need('look') && save.knows('move') && G.run > 9 && v > 1) m = 'look';
    }
    if (!m) for (const h of spots) if (need(h.show, h.times || 2) && Math.hypot(h.x - p.x, h.z - p.z) < (h.r || 4) && Math.abs((h.y ?? p.y) - p.y) < 4) { m = h.show; break; }
    if (m || G.hintT > 1.1) tell(m); // it stays a moment, so it can be read
  }
  function blocked(d) { // something right before you: low enough to slide under, cracked, or a step up
    const x = p.x + Math.sin(p.yaw) * d, z = p.z + Math.cos(p.yaw) * d; let r = null;
    for (const s of C.near(x, z)) { if (s.gone || s === p.ground || s.kind === 'land') continue; if (x < s.x0 - 0.2 || x > s.x1 + 0.2 || z < s.z0 - 0.2 || z > s.z1 + 0.2) continue; const top = s.cy, foot = top - s.h; if (foot > p.y + LOW || top < p.y + 0.5) continue; if (s.crack) return 'crack'; if (foot > p.y + P.H_SLIDE - 0.2) return 'low'; if (top < p.y + 2.4) r = 'step'; } return r;
  }
  // what the two buttons do right now
  function buttons() {
    const air = !p.ground && !p.rail, below = air ? p.y - floorAt(C, p.x, p.z, p.y) : 0;
    const j = p.vine ? 'rope' : p.wallT > 0 && air ? 'wall' : p.glide || air && p.jumps >= 2 && p.silk > 0.15 && !p.dived ? 'glide' : air && p.air > P.COYOTE ? 'jump2' : 'jump';
    input.show(j, air && p.air > P.COYOTE ? 'dive' : 'slide', !!p.vine || p.rail || air && p.dived || below < 0);
  }

  // ------------------------------------------------------------ the screens
  const go = s => { state = s; const play = s === 'play'; w.playing = play || s === 'end'; ui.show(play ? null : s); if (play) input.attach(); else input.detach(); if (!play) tell(null); };
  function toHome(cut = false) { mode = save.mode; ui.timed(false); reset('explore'); ui.setMode(mode, save.best); cam.glide(cut ? 0.01 : 1.4); go('home'); audio.music('menu'); }
  function play() { audio.unlock(); ui.timed(mode === 'timed'); reset(mode); G.fresh = true; cam.glide(1.15); cam.yaw = Math.PI; go('play'); audio.music('race'); }
  function again() { ui.cloud(true, true); setTimeout(() => { if (closed) return; ui.timed(G.kind === 'timed'); reset(G.kind); G.cut = true; go('play'); audio.music('race'); ui.cloud(false, true); }, 130); }
  function finish(e) { // the clock stops here; you walk up to the gong and hit it, and only then comes the card
    const timed = G.kind === 'timed', time = timed ? Math.round((p.done || W.clock) * 100) / 100 + (p.penalty || 0) : 0, was = save.best; let newBest = false;
    if (timed) { newBest = save.ran(time); if (newBest) { G.rec.push(snap(p)); save.keepGhost(G.rec); } } else save.ringed(); save.found([], G.lights);
    ui.showEnd({ time, best: newBest ? was : save.best, newBest: newBest && !!was, medal: timed ? medalOf(time, medals) : null, next: timed ? nextMedal(time, medals) : null, lanterns: G.lights, allLanterns: C.lanterns.length, gems: G.gems, allGems: C.gems.length });
    C.finish = over; if (timed) G.time = time; tell(null); ui.cloud(false); input.detach(); ui.show('gong'); const g = w.parts.gong || { x: goal.x + goal.fx * 3, y: goal.y, z: goal.z + goal.fz * 3, yaw: 0, s: 1 }, x = g.x + Math.sin(g.yaw) * 0.95 - Math.cos(g.yaw) * 0.2, z = g.z + Math.cos(g.yaw) * 0.95 + Math.sin(g.yaw) * 0.2;
    at.x = p.x; at.y = p.y; at.z = p.z; at.yaw = p.yaw; G.bow = { t: 0, x0: at.x, z0: at.z, y0: at.y, x, z, yaw0: at.yaw, yaw1: g.yaw + Math.PI, T: Math.max(0.35, Math.min(1.9, Math.hypot(x - at.x, z - at.z) / 4)), e, g, hit: false, man: { ...newRunner('bow') } }; cam.glide(Math.max(1.4, Math.min(1.9, G.bow.T))); // the lens arrives with you, so you never walk out of the picture
  }
  // the last steps to the gong are for the eye only: the rules are done with you
  function bow(dt) {
    const b = G.bow, m = b.man, last = b.t; b.t += dt; const u = Math.min(1, b.t / b.T), k = u * u * (3 - 2 * u), v = 6 * u * (1 - u) / b.T, dx = b.x - b.x0, dz = b.z - b.z0; at.x = b.x0 + dx * k; at.z = b.z0 + dz * k;
    const f = floorAt(C, at.x, at.z, at.y + 0.6); at.y = f > at.y - 3 ? Math.max(f, at.y - 9 * dt) : at.y; at.yaw = b.yaw0 + wrap(b.yaw1 - b.yaw0) * Math.min(1, u * 1.3); m.vx = dx * v; m.vz = dz * v; m.vy = 0; m.x = at.x; m.y = at.y; m.z = at.z; m.yaw = at.yaw; m.ground = p.ground || SOIL; m.air = 0;
    X.anim = u < 1 ? null : b.t < b.T + 1.45 ? 'gong' : 'victory'; if (u >= 1 && b.t > b.T + 1.45) at.yaw = b.yaw1 + wrap(pose('end').yaw + Math.PI + 0.3 - b.yaw1) * smooth(Math.min(1, (b.t - b.T - 1.45) * 2.2)); // and turns round to you
    if (!b.hit && b.t > b.T + 0.745) { b.hit = true; w.ring(); buzz(30); show({ ...b.e, x: b.g.x, y: b.g.y, z: b.g.z }); audio.music('win'); }
    if (last < b.T + 2.5 && b.t >= b.T + 2.5) go('end'); return m;
  }
  const SOIL = { look: 'grass', kind: 'land', cx: 0, cy: 0, cz: 0, px: 0, py: 0, pz: 0, top: (x, z) => floorAt(C, x, z, at.y + 0.5) };
  Object.assign(ui.on, {
    tap() { audio.unlock(); audio.play('tap'); }, play, again, exit: () => close(true),
    mode(m) { mode = m; save.setMode(m); ui.setMode(m, save.best); },
    who() { view = 'who'; spin = 0; turnTo = 0; ui.showLook(save.look); cam.glide(0.9); go('who'); }, done() { if (view === 'pauseSets') { view = null; go('pause'); return; } view = null; cam.glide(0.9); go('home'); },
    settings() { view = state === 'pause' ? 'pauseSets' : 'sets'; ui.showSettings(save.settings, input.touch); const was = w.playing; go('sets'); w.playing = was; },
    look(o, k) { save.setLook(o); if (shade) { w.people.remove('ghost'); shade = null; } /* it comes back in the new clothes */ w.people.dress(you, save.look); ui.showLook(save.look); G.shows = k === 'umbrella'; turnTo = 0; spin = wrap(spin); },
    set(o) { save.set(o); const s = save.settings; audio.set({ sfx: s.sfx, music: s.music }); cam.shake = s.shake; if (o.haptics) buzz(20); if (o.quality) { const q = o.quality === 'auto' ? deviceTier(input.touch) : o.quality; w.setTier(q); w.sharpness(1); pace.reset(); } },
    pause() { if (state === 'play' && !p.done) { go('pause'); audio.wind(0); } }, resume() { audio.unlock(); acc = 0; go('play'); }, stop() { ui.cloud(true); setTimeout(() => { if (closed) return; toHome(true); ui.cloud(false); }, 240); },
    onward() { p.done = 0; p.x = at.x; p.y = at.y; p.z = at.z; p.yaw = at.yaw; p.vx = p.vy = p.vz = 0; Object.assign(old, at); G.bow = null; X.anim = null; G.kind = 'explore'; ui.timed(false); view = null; cam.yaw = Math.PI; cam.glide(1.2); G.fresh = true; go('play'); audio.music('race'); },
  });
  input.onPause(() => (state === 'play' ? ui.on.pause() : 0)); input.onTouch(() => { G.hint = null; });
  input.onBack(() => { if (state !== 'play' || p.dead > 0 || p.done) return; if (G.kind === 'timed') return again(); p.last = null; p.dead = 0.3; p.fallsHere = Math.max(0, p.fallsHere - 1); G.down = 1; ui.cloud(true); });
  const key = e => { if (e.repeat) return; if (e.code === 'Escape') { if (state === 'pause') { e.preventDefault(); ui.on.resume(); } else if (state === 'who' || state === 'sets') { e.preventDefault(); ui.on.done(); } } else if (e.code === 'KeyR' && state === 'end') again(); else if (e.code === 'Enter' && !doc.activeElement?.closest?.('button')) { if (state === 'home') play(); else if (state === 'end') again(); else if (state === 'pause') ui.on.resume(); } }; win.addEventListener('keydown', key);
  // turning the figure round with a finger while you choose clothes
  let grip = null; const gd = e => { if (state === 'who' && !e.target.closest('.sky-paper')) grip = e.clientX; }, gm = e => { if (grip != null) { spin += (e.clientX - grip) * 0.011; turnTo = spin; grip = e.clientX; } }, gu = () => { grip = null; };
  el.addEventListener('pointerdown', gd); el.addEventListener('pointermove', gm); win.addEventListener('pointerup', gu); win.addEventListener('pointercancel', gu);

  // ------------------------------------------------------------ where the camera stands when you do not play
  // WHO: from where you see your clothes: the sun on the face, the pavilion and the pond behind
  const WHO = 1.9, O = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 0, fov: 0, side: 0, up: 0, look: 0, shift: 0 };
  function pose(s) {
    const tall = w.camera.aspect < 0.85, f = C.views?.[s] || {}, slow = Math.sin(real * 0.11); O.x = at.x; O.y = at.y; O.z = at.z; O.shift = 0;
    if (s === 'who') { const up = G.shows ? 1 : 0; Object.assign(O, { yaw: WHO, pitch: 0.05 + up * 0.33, dist: (tall ? 5.2 : 3.9) + up * 1.7, fov: tall ? 46 : 38, side: tall ? 0 : 0.95 + up * 0.45, up: 0.86 + up * 0.36, look: 0, shift: tall ? 0.23 : 0 }); }
    else if (s === 'end') Object.assign(O, { yaw: Math.PI + (tall ? 0.3 : -0.32) + slow * 0.05, pitch: 0.08, dist: tall ? 7 : 6, fov: tall ? 58 : 46, side: tall ? 0 : 1.6, up: tall ? 0.45 : 1.25, look: tall ? 0 : 0.2 });
    else Object.assign(O, { yaw: Math.PI - (tall ? 0.1 : -0.02) + slow * (tall ? 0.12 : 0.05), pitch: (tall ? 0.005 : 0.05) + Math.sin(real * 0.083) * 0.015, dist: tall ? 6.4 : 5.6, fov: tall ? 58 : 44, side: tall ? 0.2 : state === 'sets' ? 1.3 : -1.5, up: tall ? 1.45 : 1.35, look: tall ? 0.5 : 0.4, ...f });
    return O;
  }

  // ------------------------------------------------------------ every picture
  const pace = createPace({ from: forced ? 0 : lastStep(w.tier), keep: k => { if (!forced && state !== 'load') keepStep(w.tier, k); }, sharp: v => w.sharpness(v), lower: () => { if (forced || w.tier === 'low') return false; return w.setTier(lowerTier(w.tier)); } }), L = { lookX: 0, lookY: 0, C, still: false, snap: false };
  function draw(dt) {
    const a = acc / DT, menu = state === 'home' || state === 'who' || state === 'sets' && view !== 'pauseSets', g = p.ground; let man = p;
    if (G.bow) man = bow(dt); else { at.x = mix(old.x, p.x, a); at.y = mix(old.y, p.y, a); at.z = mix(old.z, p.z, a); at.yaw = old.yaw + wrap(p.yaw - old.yaw) * a; }
    // the figure turns round to you while you choose, and lets a finger turn it further
    if (state !== 'who') { spin = wrap(spin); spin -= spin * Math.min(1, dt * 5); turnTo = 0; } else if (grip == null) spin += wrap(turnTo - spin) * Math.min(1, dt * 5); G.face = mix(G.face ?? 2.67, state === 'who' ? WHO + 0.1 : menu ? 2.67 : 0, Math.min(1, dt * 4)); // how far they turn round to you: on the first view a little less than all the way
    X.yaw = at.yaw + G.face + spin; X.x = at.x; X.y = at.y; X.z = at.z; X.gx = g && !G.bow && g.cx != null ? (g.cx - g.px) / DT : 0; X.gz = g && !G.bow && g.cz != null ? (g.cz - g.pz) / DT : 0;
    if (!G.bow) { const up = state === 'who' && G.shows; X.anim = menu && !up ? 'menu_pose' : null; X.umbrella = up ? 1 : 0; } /* a new umbrella is held up for you to see */ w.people.pose(you, man, at.x, at.y, at.z, X.yaw, dt, real, X);
    if (state === 'play' && you.motion?.step && p.ground && !G.bow) audio.step(p.ground.look, { vol: Math.min(1, 0.35 + Math.hypot(p.vx, p.vz) * 0.08) });
    if (shade) { const o = ghostAt(G.ghost, G.time + a * DT * (G.going ? 1 : 0), G.g), d = Math.hypot(o.x - at.x, o.y - at.y, o.z - at.z); w.people.pose(shade, o, o.x, o.y, o.z, o.yaw, dt, real, G.X ||= {}); const e = w.camera.position, q = Math.min(1, Math.max(0, (Math.hypot(o.x - e.x, o.y + 0.8 - e.y, o.z - e.z) - 4) / 4)) * Math.min(1, d / 1.4); // never in front of the lens, never over yourself
      shade.root.visible = !menu && !G.bow && !o.far && q > 0.03; for (const m of G.thin) m.opacity = 0.52 * q; }
    // the camera
    if (state === 'play' || state === 'pause' || view === 'pauseSets') {
      if (G.bow) cam.orbit(pose('end'), dt, 1.5); else { input.look(L); G.looked += Math.abs(L.lookX) + Math.abs(L.lookY); L.snap = !!G.cut || !!G.fresh; const g = cam.gliding; if (G.fresh && g) { G.fresh = false; const f = { ...at, vx: 0, vy: 0, vz: 0, ground: p.ground }; cam.follow(f, dt, { C, snap: 'soft' }); } else { G.cut = G.fresh = false; at.vx = p.vx; at.vy = p.vy; at.vz = p.vz; for (const k of KEEP) at[k] = p[k]; cam.follow(at, dt, L); } }
    } else if (state === 'end') cam.orbit(pose('end'), dt, 1.5); else if (state !== 'load') cam.orbit(pose(state === 'who' ? 'who' : 'home'), dt, 2.2);
    // light, things, people
    const z = C.zoneAt(at.x, at.z); if (z !== G.zone) { G.zone = z; const q = C.zones[z]; audio.zone(z); w.look.mood(q?.mood ?? z); }
    for (let i = 0; i < C.checkpoints.length; i++) w.rest(i, state !== 'home' && i <= p.cp && i > 0, dt);
    if (p.vx || p.vz || p.vy) w.fx.trail(you, p, dt); w.shadow(0, at.x, at.y, at.z, !(p.dead > 0)); w.still = !!G.bow; w.calm = menu; w.update(W, a, dt, at); w.render(dt);
  }
  const KEEP = ['ground', 'rail', 'glide', 'vine', 'lift', 'climb', 'sinking', 'dive'];
  function frame(ms) {
    raf = win.requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0.001, (ms - last) / 1000 || 0.016)); last = ms; if (doc.hidden) return; real += dt; w.resize();
    if (state !== 'load') pace.frame(dt);
    const run = state !== 'pause' && view !== 'pauseSets' && state !== 'load'; if (run) { acc += Math.min(dt, 0.066); let n = 0; while (acc >= DT && n++ < 4) { step(); acc -= DT; } if (acc > DT) acc = DT; } else input.look(L);
    if (state === 'play') { if (!G.bow) { help(dt); buttons(); } audio.flow?.(p, dt); pass(); }
    ui.hud(G.lights, C.lanterns.length, G.gems, C.gems.length, G.kind === 'timed' ? G.time : null, G.delta); draw(dt);
  }
  // how far before or behind your ghost: compared where the way passes a resting place
  function pass() { if (!G.ghost) return; const i = p.cp; if (i !== G.k) { G.k = i; const q = C.checkpoints[i]; let f = null; for (let j = 0; j < G.ghost.length; j++) { const r = G.ghost[j]; if (r[2] <= q.z + q.hz && Math.abs(r[0] - q.x) < q.hx + 3) { f = j / RATE; break; } } G.delta = f == null ? null : G.time - f; } }

  const vis = () => { if (doc.hidden) audio.suspend(); else { audio.resume(); last = win.performance.now(); pace.clear(); } }; doc.addEventListener('visibilitychange', vis);
  const pop = () => { if (state === 'play') ui.on.pause(); };
  let lock = null; const awake = async () => { try { lock = await win.navigator.wakeLock?.request('screen'); } catch { /* fine */ } };
  function close(told) {
    if (closed) return; closed = true; win.cancelAnimationFrame(raf); doc.removeEventListener('visibilitychange', vis); win.removeEventListener('keydown', key); win.removeEventListener('pointerup', gu); win.removeEventListener('pointercancel', gu); lock?.release?.().catch(() => {});
    audio.close(); input.destroy(); ui.destroy(); w?.dispose(); el.remove(); if (told) onExit();
  }

  // ------------------------------------------------------------ ready
  reset('explore'); cam.shake = set.shake; cam.cut({ ...pose('home') }); w.look.mood(C.zones[0]?.mood ?? 0, 1, true); w.update(W, 0, 0.016, at);
  const worn = c => Promise.race([Promise.all((c.pics || []).map(q => q.ready)).then(() => true, () => false), new Promise(r => setTimeout(r, 6000))]); // first the clothes, then the curtain
  if (await worn(you) === false && !closed) { w.people.dress(you, { ...save.look, palette: 0, umbrella: 0 }); await worn(you); } // clothes that do not come: the first ones instead, never a black figure; what you chose stays saved
  if (closed) return { close() {} }; await w.warm(); if (closed) return { close() {} }; ui.loading(1);
  last = win.performance.now(); toHome(true); raf = win.requestAnimationFrame(frame); awake();
  return { close: () => close(false), pop, debug: { w, C, cam, ui, input, save, G, get W() { return W; }, get p() { return p; }, get state() { return state; }, at, go, play, again, reset, step, medals } };
}

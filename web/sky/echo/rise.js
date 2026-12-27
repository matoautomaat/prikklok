// WOLKENTUIN: growing up, about eight seconds. The world becomes quiet, light comes together, silk of its family winds up round the
// creature, and there the new shape stands, shakes itself and calls so that everybody hears it. One small button skips to the end.
//
//   const rise = createRise({ w, C, beasts, audio, cam })
//   await rise.play({ creature, B, x, y, z })   creature: as it was (stage 0). B: the body that stands there, or null
//   rise.update(dt, t)   every picture, before w.update; while rise.on the camera is ours. Nobody calls it? Then it looks after itself
//   rise.skip()  rise.stop()  rise.on
//
// B is hidden and left on its place. The new body keeps standing there after play() until B is taken out of the scene (whoever has B
// shows the grown one from then on), or until B is shown again because it did not happen after all.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { clear } from '../camera.js';
import { BY_ID, FAMILIES } from './rules/species.js';
import { paintOf } from './paint.js';
import { bowlOf, bowlPaint } from './lights.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU);
const smooth = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, back = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const TURN = 3.5, CALL = 5, GLAD = 6.45, END = 7.9, LINGER = 8; // seconds: the new shape, its call, a dance, over; the longest it stays afterwards
// the silk of each family, and what flies along with it
const CLOTH = {
  ember: { a: '#ff9445', b: '#ffe6a0', bits: 'flame', n: 9, up: 1.6, k: 0.75 }, tide: { a: '#86c9f4', b: '#ffffff', bits: 'drop', n: 16, up: 3, k: 1 }, bloom: { a: '#97d46a', b: '#fbffe4', bits: 'petal', n: 16, up: 2.8, k: 1, more: 'leaf' },
  storm: { a: '#ffcf4a', b: '#ffffff', bits: 'twinkle', n: 14, up: 2, k: 1.2, more: 'petal' }, stone: { a: '#b596f2', b: '#f5ecff', bits: 'shard', n: 14, up: 3, k: 0.9, tint: ['#cdb8ff', '#8fe3dc', '#efe6ff'] }, dusk: { a: '#6d77dc', b: '#e2e5ff', bits: 'twinkle', n: 16, up: 1.8, k: 1.3, tint: ['#c9ccff', '#ffe6a8', '#9aa4f5'] },
};

export function createRise({ w, C = null, beasts, audio = null, cam = null, lang = null }) {
  const scene = w.scene, P = paintOf(scene, w.look), D = P.dots, K = P.strokes, view = cam || w.cam || null, doc = globalThis.document, say = (n, o) => audio?.play?.(n, o), now = () => globalThis.performance?.now() ?? 0;
  let on = false, T = 0, run = 0, done = null, queue = [], tweens = [], A = null, N = null, stay = null, seen = -1, tick0 = 0, hud = null, S = null, turned = false, ending = false;
  let tray = null; const clean = () => { if (!tray) return; tray.removeFromParent(); tray = null; };
  const later = (sec, fn) => { queue.push({ at: T + sec, fn }); }, tween = (sec, fn, end) => { tweens.push({ at: T, sec, fn, end }); };
  function clock() {
    for (let i = 0; i < queue.length; i++) if (queue[i].at <= T) { const q = queue[i]; queue.splice(i--, 1); q.fn(); if (!on) return; }
    for (let i = 0; i < tweens.length; i++) { const q = tweens[i], k = Math.min(1, (T - q.at) / q.sec); q.fn(k); if (!on) return; if (k >= 1) { const j = tweens.indexOf(q); if (j >= 0) { tweens.splice(j, 1); i = Math.min(i, j) - 1; } q.end?.(); } }
  }
  const call = (o, n, ...v) => { try { return o?.B?.[n]?.(...v); } catch (e) { if (!call.told) { call.told = true; console.warn(e); } } }; // a creature that stumbles never stops the show
  const white = (o, k) => { if (o?.B && 'white' in o.B) o.B.white = k; };

  // ------------------------------------------------------------ the camera: from a side that is free, with nobody in front, slowly round
  const O = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 0, fov: 36, side: 0, up: 0, look: 0, shift: 0 };
  function side(x, y, z, far) {
    const n = view?.now, d = w.camera.position, y0 = n?.yaw ?? Math.atan2(x - d.x, z - d.z), qx = (n?.x ?? x) - x, qz = (n?.z ?? z) - z; let best = y0, top = 1e9;
    for (let i = 0; i < 16; i++) {
      const off = wrap(i / 16 * TAU), yaw = y0 + off, sx = Math.sin(yaw), sz = Math.cos(yaw); let cost = Math.abs(off) * 0.35;
      const near = -(qx * sx + qz * sz), wide = Math.abs(qx * sz - qz * sx); if (qx || qz) cost += near > -0.2 && wide < 1.3 ? 6 : wide < 0.9 ? 1.2 : 0; // you yourself are not in the way
      if (C?.near) { const cx = x - sx * far, cz = z - sz * far; cost += (1 - clear(C, x, y + 0.8, z, cx, y + 1.6, cz)) * 9; const g = floorAt(C, cx, cz, y + 6, 0); if (g > y + 1.2) cost += 8; }
      if (cost < top) { top = cost; best = yaw; }
    }
    return best;
  }
  const need = (h, r) => Math.max(h * 0.88 + 0.22, (r * 1.5 + 0.25) / (w.camera.aspect || 1.7)) / Math.tan(O.fov * Math.PI / 360);
  function camera(dt) {
    const k = S.first ? 1 : 1 - Math.exp(-2.2 * dt), h = turned ? N.h : A.h, r = turned ? N.r : A.r, close = turned ? 1 + 0.1 * (1 - clamp((T - S.t1) / 3)) : 1.32 - 0.3 * smooth(clamp(T / TURN)); S.first = false;
    S.d = mix(S.d, need(h, r) * close, k); S.h = mix(S.h, S.y + h * 0.56 + (turned ? 0 : 0.06), k); const go = smooth(clamp(T / END));
    O.x = S.x; O.y = S.h; O.z = S.z; O.yaw = S.yaw + (go - 0.5) * 0.42; O.pitch = 0.2 - 0.09 * go; O.dist = S.d;
    if (view?.orbit) view.orbit(O, dt, 40); else { const sp = Math.sin(O.pitch), cp = Math.cos(O.pitch), q = w.camera; q.position.set(O.x - Math.sin(O.yaw) * cp * O.dist, O.y + sp * O.dist, O.z - Math.cos(O.yaw) * cp * O.dist); q.lookAt(O.x, O.y, O.z); if (Math.abs(q.fov - O.fov) > 0.01) { q.fov = O.fov; q.updateProjectionMatrix?.(); } }
  }

  // ------------------------------------------------------------ silk that winds up round it: ribbons, each a few pieces that follow each other
  function wind(x, y, z, r, h, turns, start, sec, F, width) {
    const parts = Math.max(1, Math.round(turns * 2.4)), st = turns * TAU / parts + 0.3, l = 4 / 3 * Math.tan(st / 4); // four points make a neat piece of a circle; each begins a little inside the one before
    for (let i = 0; i < parts; i++) {
      const p = (a, more) => { const k = a / parts, q = r * (1 - 0.3 * k); return [q, start + k * turns * TAU + more, y + 0.06 + h * k]; }, [r0, v0, y0] = p(i, 0), [r1, v1, y1] = p(i + 1, 0.3), dy = (y1 - y0) / 3;
      P.stroke(F.fire ? K.fire : K.silk, [x + Math.sin(v0) * r0, y0, z + Math.cos(v0) * r0], [x + (Math.sin(v0) + Math.cos(v0) * l) * r0, y0 + dy, z + (Math.cos(v0) - Math.sin(v0) * l) * r0], [x + (Math.sin(v1) - Math.cos(v1) * l) * r1, y1 - dy, z + (Math.cos(v1) + Math.sin(v1) * l) * r1], [x + Math.sin(v1) * r1, y1, z + Math.cos(v1) * r1],
        { width, delay: i / parts * sec, life: 1.05, color: F.a, color2: F.b, wave: 0.12, twist: 0.3 });
    }
  }
  function gather() { // the world holds its breath
    const { x, y, z } = S, F = S.F, h = A.h, r = A.r; say('gong', { vol: 0.24 }); S.yawTo = S.yaw + Math.PI + 0.38; call(A, 'mood', 'calm'); call(A, 'lookAt', x - Math.sin(S.yaw) * 3, y + h * 0.9, z - Math.cos(S.yaw) * 3);
    { // its feast stands before it, and it eats; the light that comes together takes the tray along
      const m = tray = new THREE.Mesh(bowlOf(BY_ID[S.c.species].family, true), bowlPaint(w)), a = S.yawTo; const tx = x + Math.sin(a) * (r + 0.42), tz = z + Math.cos(a) * (r + 0.42); m.position.set(tx, C ? floorAt(C, tx, tz, y + 0.6) + 0.01 : y, tz); m.userData.first = true; m.scale.setScalar(0.001); scene.add(m);
      tween(0.3, k => m.scale.setScalar(Math.max(0.001, k))); later(0.4, () => { call(A, 'do', 'eat', {}); say('eat', { vol: 0.6 }); }); later(2.05, () => { P.spray(D.gather, tx, y + 0.3, tz, 12, 0.7, 0.5, { color: F.b }); tween(0.45, k => m.scale.setScalar(Math.max(0.001, 1 - k)), clean); });
    }
    P.dot(D.pool, x, y + 0.05, z, 0, 0, 0, 1 + r * 1.5, 0.1, F.a); later(0.45, () => { call(A, 'mood', 'happy'); say('call', { vol: 0.6, species: S.c.species, stage: 0 }); });
    for (let i = 0; i < 6; i++) later(0.5 + i * 0.46, () => { P.spray(D.gather, x, y + h * 0.55, z, 9 + i, 1.1 + r - i * 0.05, 0.7, { color: i % 2 ? F.b : F.a, scale: 1.1 }); P.spray(D.rise, x, y + 0.08, z, 4, r + 0.35, 0.6, { color: F.b, spread: r }); if (i === 2 || i === 4) P.dot(D.pool, x, y + 0.06, z, 0, 0, 0, 0.9 + r + i * 0.14, 0, F.a); say('pick', { vol: 0.13 + i * 0.02, pitch: 0.75 * 2 ** ([0, 2, 4, 7, 9, 12][i] / 12) }); });
    later(1.15, () => { for (let i = 0; i < 2; i++) wind(x, y, z, r + 0.36, h * 1.5, 1.5, i / 2 * TAU, 1.5, F, F.fire ? 0.35 + h * 0.4 : 0.5 + h * 0.65); });
    later(1.95, () => { wind(x, y, z, r + 0.26, h * 1.7, 1.8, 1.4, 1.2, { a: F.b, b: F.a }, 0.35 + h * 0.5); say('power', { vol: 0.3, pitch: 0.85 }); });
    later(TURN - 1.5, () => call(A, 'do', 'grow', {})); tween(TURN, k => { call(A, 'glow', smooth(k)); white(A, 0.75 * k ** 5); });
    later(TURN, () => turn(false));
  }
  function turn(short) { // one moment of light, and it is somebody else
    if (turned) return; clean(); turned = true; S.t1 = T; S.first = false; const { x, y, z } = S, F = S.F, h = N.h, r = N.r, from = clamp(A.h / N.h * 1.15, 0.35, 0.8), tint = F.tint || [F.a, F.b];
    N.yaw = A.yaw = S.yawTo; N.up = Math.max(A.h * 0.45, 0.2); scene.add(N.B.root); call(N, 'fade', 1); call(N, 'scale', from); white(N, 1); call(N, 'glow', 1); call(N, 'mood', 'closed'); put(N); tween(0.12, k => call(A, 'fade', 1 - k)); white(A, 1);
    tween(0.75, k => call(N, 'scale', mix(from, 1, back(k)))); tween(0.95, k => { white(N, (1 - k) ** 1.5); call(N, 'glow', 1 - k); }); const up = N.up; tween(0.95, k => { N.up = up * (1 - k * k); }, () => { P.spray(D.puff, x, y + 0.05, z, 7, 1.1 + r, 0.5, { scale: 0.7 + r * 0.7, spread: r * 0.7 }); say('bounce', { vol: 0.26, pitch: 0.8 }); call(N, 'do', 'look', {}); call(N, 'mood', 'keen'); });
    P.dot(D.glow, x, y + h * 0.5, z, 0, 0, 0, 1.6 + h, 0, F.b); P.dot(D.star, x, y + h * 0.55, z, 0, 0, 0, 1.5 + h * 0.6, 0); for (let i = 0; i < 3; i++) P.dot(D.wave, x, y + 0.07, z, 0, 0, 0, 0.9 + r + i * 0.4, i * 0.14, i ? F.a : F.b);
    P.dot(D.pool, x, y + 0.06, z, 0, 0, 0, 2 + r, 0, F.b); P.stroke(K.beam, [x, y, z], [x, y + 1.6, z], [x, y + 3.2, z], [x, y + 5, z], { color: F.b, width: 4 + r * 5, life: 1.3 });
    P.spray(D[F.bits], x, y + h * 0.5, z, F.n, 2.2 + r, F.up, { spread: r * 0.6, scale: F.k, color: F.bits === 'petal' ? ['#ffc9d6', '#fff0d8', '#ffdf9a'] : F.bits === 'drop' ? null : tint }); if (F.more) P.spray(D[F.more], x, y + h * 0.5, z, 7, 1.8, 2.4, { spread: r * 0.5, color: F.more === 'petal' ? ['#fff3c4', '#ffffff'] : null }); P.spray(D.twinkle, x, y + h * 0.6, z, 14, 2.4, 2, { spread: r, color: [F.b, '#ffffff'] });
    if (F.fire) P.spray(D.spark, x, y + h * 0.5, z, 12, 3, 2.6, { color: F.b });
    say('gem', { vol: 0.5 }); say('confetti', { vol: 0.22 }); audio?.music?.('win'); try { globalThis.navigator?.vibrate?.(24); } catch { /* not here */ }
    const q = short ? 0.75 : CALL - TURN; later(q, big); later(q + (short ? 0.95 : GLAD - CALL), short ? finish : glad); if (!short) later(END - TURN, finish);
  }
  function big() { // so that everybody hears it
    const { x, y, z } = S, F = S.F, h = N.h, c = Math.sin(N.yaw), e = Math.cos(N.yaw), mx = x + c * N.r * 0.6, my = y + h * 0.85, mz = z + e * N.r * 0.6; call(N, 'lookAt', null); call(N, 'mood', 'happy'); call(N, 'do', 'call', {}); say('call', { species: S.c.species, stage: 1 });
    for (let i = 0; i < 4; i++) P.dot(D.ring, mx, my, mz, 0, 0, 0, 0.2 + h * 0.14 + i * 0.13, 0.1 + i * 0.17, i % 2 ? F.a : '#ffffff'); P.dot(D.wave, x, y + 0.07, z, 0, 0, 0, 1.4 + N.r, 0.15, F.b); P.spray(D.petal, x, y + h, z, 12, 1.5, 2.8, { spread: N.r, color: [F.a, F.b, '#ffffff'] });
  }
  function glad() { call(N, 'do', 'happy', {}); P.spray(D.twinkle, S.x, S.y + N.h, S.z, 10, 0.9, 1.2, { spread: N.r, color: [S.F.b, '#ffe6a8'] }); say('coin', { vol: 0.2 }); }
  const put = o => call(o, 'place', S.x, S.y + o.up, S.z, o.yaw);

  // ------------------------------------------------------------ from the beginning to the end
  async function play({ creature, B = null, x, y, z }) {
    if (on) stop(); let_go(); const mine = ++run, s = BY_ID[creature.species], F = { ...CLOTH[s.family], fire: s.family === 'ember' }; on = true; ending = turned = false; T = 0; A = N = S = null; queue.length = tweens.length = 0; const promise = new Promise(r => { done = r; });
    let slowly = null; try { if (beasts.ready?.(s.id) === false) await Promise.race([Promise.resolve(beasts.load?.(s.id)).catch(() => {}), new Promise(r => { slowly = setTimeout(r, 6000); })]); } finally { clearTimeout(slowly); }
    if (!on || mine !== run) return promise;
    try {
      const hue = creature.hue || 'plain', body = (st, b) => { const q = b || beasts.make(s.id, st, { hue }), o = s.stages[st]; return { B: q, own: !b, h: q.h || o.size, r: q.r || o.r, up: 0.03, yaw: q.root.rotation?.y || 0 }; };
      N = body(1); A = body(0, B); if (A.own) scene.add(A.B.root); call(A, 'fade', 1); call(A, 'walk', 0); y = Number.isFinite(y) && Math.abs(y) < 1e4 ? y : A.B.root.position.y;
      S = { c: creature, x, y, z, F, d: 0, h: 0, first: true, t1: 0, yaw: side(x, y, z, need(N.h, N.r) + 0.5), yawTo: 0 }; put(A); view?.glide?.(1.2); hud = doc && w.renderer?.domElement?.parentElement ? createHud() : null; gather();
    } catch (e) { console.warn(e); finish(); return promise; }
    seen = now(); care(); return promise;
  }
  function care() { // when nobody calls update we look after ourselves
    const raf = globalThis.requestAnimationFrame; if (!raf || !on && !stay) return; const n = now(); if (n - seen > 250) step(Math.min(0.05, Math.max(0, n - tick0) / 1000)); tick0 = n; raf(care);
  }
  function step(dt) {
    if (stay && ((stay.t -= dt) < 0 || stay.B.root.parent !== stay.was || stay.B.veil > 0.5)) let_go();
    if (!on || !S) { if (stay) P.update(dt); return; } dt = Math.min(0.1, dt); T += dt; clock(); if (!on) return;
    if (!turned) A.yaw = wrap(A.yaw + wrap(S.yawTo - A.yaw) * (1 - Math.exp(-4 * dt))); put(A); if (turned) put(N); P.update(dt); camera(dt);
  }
  function let_go() { if (!stay) return; const o = stay; stay = null; try { beasts.free(o.N.B); } catch { /* gone already */ } o.N.B.root.parent?.remove(o.N.B.root); }
  function skip() { if (!on || !S || ending) return; ending = true; hud?.off(); queue.length = 0; if (!turned) { tweens.length = 0; turn(true); } else { call(N, 'scale', 1); white(N, 0); call(N, 'glow', 0); tweens.length = 0; N.up = 0; later(0.25, finish); } }
  function finish() {
    if (!on) return; const f = done; done = null; on = false; run++; clean(); queue.length = tweens.length = 0; hud?.dispose(); hud = null; view?.glide?.(1.1); audio?.music?.(null);
    if (N && turned) { N.up = 0; white(N, 0); call(N, 'glow', 0); call(N, 'scale', 1); put(N); call(N, 'mood', 'calm'); }
    if (A) { A.up = 0; white(A, 0); call(A, 'glow', 0); call(A, 'mood', 'calm'); call(A, 'lookAt', null); if (S) put(A); if (A.own) { try { beasts.free(A.B); } catch { /* gone already */ } scene.remove(A.B.root); if (N) { stay = null; free(N); } } else if (N && turned && A.B.root.parent) { call(A, 'fade', 0); stay = { N, B: A.B, was: A.B.root.parent, t: LINGER }; care(); } else { call(A, 'fade', 1); free(N); } } else free(N);
    f?.();
  }
  const free = o => { if (!o) return; try { beasts.free(o.B); } catch { /* gone already */ } o.B.root.parent?.remove(o.B.root); };
  function stop() { if (!on) return; const o = A; turned = false; finish(); P.clear(); if (o && !o.own) call(o, 'fade', 1); }

  // ------------------------------------------------------------ on the glass: the edges of the picture go quiet, and one small button
  function createHud() {
    const root = w.renderer.domElement.parentElement, el = doc.createElement('div'), zh = (lang || root.lang || doc.documentElement.lang) === 'zh'; el.className = 'er';
    el.innerHTML = `<style>${CSS}</style><div class="er-hush"></div><button type="button" class="er-b" aria-label="${zh ? '跳过' : 'Skip'}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9.500l10 6.500-10 6.500ZM22.500 9.500v13"/></svg></button>`;
    const b = el.querySelector('button'); for (const n of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(n, e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); say('ui_tap', { vol: 0.4 }); skip(); }); root.append(el); void el.offsetWidth; el.classList.add('is-on'); later(TURN - 0.05, () => el.classList.add('is-light'));
    return { off() { el.classList.add('is-light'); b.remove(); }, dispose() { el.classList.remove('is-on'); el.classList.add('is-light'); b.remove(); setTimeout(() => el.remove(), 600); } };
  }

  return { play, skip, stop, get on() { return on; }, get time() { return T; }, get grown() { return N?.B || null; }, update(dt) { if (!on && !stay) return; seen = now(); step(dt); }, dispose() { stop(); let_go(); P.dispose(); } };
}

const CSS = `
.er { position: absolute; inset: 0; pointer-events: none; z-index: 6; }
.er-hush { position: absolute; inset: 0; background: radial-gradient(ellipse 62% 78% at 50% 52%, transparent 38%, rgba(14,30,48,.62) 100%); opacity: 0; transition: opacity 1.4s ease; }
.er.is-on .er-hush { opacity: 1; } .er.is-light .er-hush { opacity: 0; transition-duration: .5s; }
.er-b { position: absolute; right: calc(max(14px, env(safe-area-inset-right)) - 2px); top: calc(max(12px, env(safe-area-inset-top)) - 4px); width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border: 0; background: none; opacity: 0; transition: opacity .4s ease .5s; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.er.is-on .er-b { opacity: .8; } .er-b svg { width: 24px; height: 24px; fill: none; stroke: #fffaea; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 3px rgba(10,32,38,.6)); }
`;

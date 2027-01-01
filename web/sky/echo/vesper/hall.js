// VESPER, his hall after the fight. The shell breaks into light and ash, a tired man kneels there, and two friends step out of the light: Orin and Kael.
// You walk up to one or tap his name: his power in one line with a small moving picture, "Learn his power" or "Not yet". He may walk with you (guest.js).
// The camera stays yours, except in the few seconds in which it happens (lens.js); a step, a finger or Skip ends that. The service counts, gives and keeps.
//   const H = createHall(X, court, lord, lost)     H.called: you asked for the fight again     H.near  for the button     H.scene: is it playing     H.update(dt)  H.dispose()
import { createFolk } from '../folk.js';
import { people } from '../tales/looks.js';
import { createTalk, lasts } from '../tales/talk.js';
import { MEN, guestOf } from '../rules/tales.js';
import { waiting } from '../rules/hero.js';
import { SKILLS } from '../../combat/rt_skills.js';
import { SHORT } from '../skill_says.js';
import { esc } from '../../ui.js';
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { MAN, SAYS } from './men.js';
import { aside, boxOf } from './beside.js';
import { stillOf, faceOf } from './film.js';
import { createLens, createRoom, FACE, BACK, SIDE, SIDE_TALL, AHEAD } from './lens.js';
const { hypot, atan2, sin, cos, min, max, abs, PI } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), ease = k => k * k * (3 - 2 * k);
const LONGEST = 8, AWAY = 60, ORDER = ['vesperman', 'orin', 'kael'];
const CSS = `.vh-l{position:absolute;inset:0;pointer-events:none}.sky .vh-t{position:absolute;left:0;top:0;min-width:88px;min-height:44px;padding:5px 14px 6px;border-radius:22px;background:#1b1730b8;color:#fffaea;font:600 14px/1.2 var(--sans,sans-serif);text-align:center;pointer-events:auto;opacity:0;transition:opacity .25s;will-change:transform;box-shadow:0 0 0 1.5px #ffffff2b}.vh-t.is-on{opacity:1}.sky:not([data-view=play]) .vh-l,.sky.is-quiet .vh-t,.sky:has(.on-pop:not([hidden]),.qu-card) .vh-t{visibility:hidden}/* nobody's name lies on a page, a card or a film */.sky .vh-t:not(.is-on){pointer-events:none}.vh-t small{display:block;font:500 12px/1.2 var(--sans,sans-serif);color:#d9ccff}
.sky .vh-x{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 56px);min-width:56px;min-height:44px;padding:0 14px;border-radius:22px;background:#1b1730a0;color:#fff;font:600 15px/44px var(--sans,sans-serif);pointer-events:auto}
.vh-p{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translate(-50%,14px);opacity:0;transition:opacity .22s,transform .22s;width:min(560px,calc(100% - 24px));display:flex;gap:12px;align-items:stretch;padding:10px;border-radius:18px;background:#1b1730f0;color:#fffaea;box-shadow:0 6px 26px #0007,0 0 0 1.5px #ffffff26;pointer-events:auto}.vh-p.is-on{opacity:1;transform:translate(-50%,0)}
.vh-m{position:relative;flex:0 0 44%;border-radius:12px;overflow:hidden;background:#0e0b1c center/cover;aspect-ratio:16/9;align-self:center}.vh-m video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.vh-w{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:4px}.sky .vh-w h2{font:600 17px/1.2 var(--sans,sans-serif)}.vh-f{display:flex;gap:10px;align-items:center}.vh-f img{width:58px;height:58px;border-radius:12px;object-fit:cover}.vh-w b{font:600 14px/1.25 var(--sans,sans-serif);color:#d9ccff}.vh-w p{font:500 13px/1.35 var(--sans,sans-serif);opacity:.86}
.vh-b{display:flex;gap:8px;margin-top:5px}.sky .vh-b button{flex:1 1 auto;min-height:44px;padding:6px 12px;border-radius:22px;font:600 14px/1.15 var(--sans,sans-serif);color:#fffaea;background:#ffffff1f}.sky .vh-b .is-main{background:#2c6e66}
@media (orientation:portrait){.vh-p{flex-direction:column;gap:8px;width:min(420px,calc(100% - 24px))}.vh-m{flex:0 0 auto;width:100%;max-height:26vh}}`;

export function createHall(X, q, lord, lost) {
  const { w, me, p, store, ui, fx, look, t, cam } = X, parts = X.parts, zh = t.lang === 'zh', say_ = k => SAYS[k][zh ? 1 : 0], lens = createLens({ cam, me, q, root: X.root }), room = createRoom({ me, pets: () => parts.pack, riding: () => !!parts.ride?.on, fights: () => !!parts.combat?.on }), talk = createTalk({ ui, t, w, me, reach: 17, low: () => lens.on }), sound = (n, o) => X.audio?.play?.(n, o), hero = () => store.state.hero, wins = () => hero()?.bosses?.vesper | 0;
  // where they are: he in the middle of his hall, the two a step nearer to you, left and right. Forward is where he looked at you from (q.yaw)
  let yaw = q.yaw, f = [sin(yaw), cos(yaw)]; const put = (ahead, side) => ({ x: q.x + f[0] * ahead + f[1] * side, y: q.y, z: q.z + f[1] * ahead - f[0] * side }), PLACE = {}, stand = to => { yaw = to; f = [sin(yaw), cos(yaw)]; PLACE.vesperman = put(0, 0); const wide = innerWidth > innerHeight ? 2.7 : 1.75; /* an upright phone is narrow */ PLACE.orin = put(1.3, -wide); PLACE.kael = put(1.3, wide); }; stand(yaw);
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style); const layer = ui.layer('vh-l'), V = new THREE.Vector3(), N = {};
  let F = null, A = null, coming = false, closed = false, seen = wins(), scene = null, called = false, started = false, T = 0, near = null, panel = null, calm = false, busy = false, turned = null, line = 0, out = 0, fresh = false;
  const tags = {}, shown = { orin: 0, kael: 0, vesperman: 0 };

  function load() {
    if (coming || F || closed) return; coming = true;
    people({ createFolk, w, look, kinds: ORDER, along: true }).then(R => { if (closed) return R.dispose(); F = R; A = {}; for (const id of ORDER) { const a = A[id] = R.make(id), o = PLACE[id]; a.set(o.x, o.y, o.z, yaw).fade(0); a.show(false); if (id === 'orin') a.band = 'brow';  tags[id] = tag(id); } }, e => { console.warn('sky: nobody in the hall', e?.message); if (!closed) lost(); });
  }
  const tag = id => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vh-t'; 
    let at = null; b.onpointerdown = e => { e.stopPropagation(); at = [e.clientX, e.clientY]; try { b.setPointerCapture(e.pointerId); } catch { /* an old browser */ } }; b.onpointercancel = () => { at = null; }; // the name goes along with the camera: it keeps the finger that pressed it
    b.onpointerup = e => { const q = at; at = null; if (q && hypot(e.clientX - q[0], e.clientY - q[1]) < 14 && b.classList.contains('is-on')) { e.stopPropagation(); go(id); } }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(id); } }; layer.append(b); return b; };
  let boxes = [], boxT = 0, glideT = 0; const taken_ = () => { const n = performance.now(); if (n > boxT) { boxT = n + 400; boxes = [...X.root.querySelectorAll('.sky-mini:not([hidden]), .qu-line:not([hidden]), .pl-ride')].map(e => e.getBoundingClientRect()).filter(r => r.width > 8 && r.height > 8); } return boxes; }; // what stands at the left above, measured now and then
  const has = id => !!hero()?.won?.includes(MAN[id].skill), may = id => !has(id) && waiting(hero()) > 0, away = id => parts.guest?.out === id || guestOf(store.state.tales)?.id === id;
  let held = 0; // the graphics card gets somebody new ready first (look.js): the scene waits for that, a few seconds at most, or he would speak and nobody would stand there
  const ready = () => { let ok = true; for (const G of F.all) { G.group.userData.first = 1; G.group.traverse(o => { if (o.isMesh && !o.layers.mask) ok = false; }); } return ok; };
  const quiet = () => !(parts.combat?.on || parts.combat?.paused || parts.combat?.film || parts.prize?.on || document.hidden || p.dead > 0) && !X.root.querySelector('.rt-won:not([hidden])') && !!parts.prize, lentTo = () => !!lord()?.lair.lent();
  const there = () => wins() > 0 && !called && !parts.combat?.on && !lentTo();

  // ------------------------------------------------------------ the scene: at most eight seconds, and it never holds you
  function begin() {
    stand(hypot(me.x - q.x, me.z - q.z) > 1 ? atan2(me.x - q.x, me.z - q.z) : yaw); // wherever the fight ended: they step out towards you
    const first = wins() < 2, L = first ? MAN.vesperman.freed : MAN.vesperman.once; scene = { t: 0, L, i: -1, men: false, yaw: lens.begin(yaw) }; fresh = true; const o = PLACE.vesperman; A.vesperman.set(o.x, o.y, o.z, scene.yaw); A.vesperman.play('knees'); A.orin.band = 'joy';
    for (const k of ['orin', 'kael']) A[k].set(o.x, o.y, o.z, yaw);
    fx?.burst?.('glow', o.x, o.y + 1.2, o.z, { scale: 3 }); fx?.burst?.('stars', o.x, o.y + 1.6, o.z, { n: 14 }); fx?.burst?.('puff', o.x, o.y + .8, o.z, { n: 12, scale: 1.6 }); sound('gem', { vol: .8 });
    turned = !!cam;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'vh-x'; x.textContent = say_('skip'); x.onclick = e => { e.stopPropagation(); end(); }; layer.append(x); scene.x = x;
  }
  function play(dt) {
    const s = scene, a = A.vesperman; s.t += dt; shown.vesperman = min(1, s.t / .9); if (s.t < 2.6 && (s.ash = (s.ash || 0) - dt) < 0) { s.ash = .16; fx?.burst?.('fireflies', q.x, q.y + .8 + s.t * .5, q.z, { n: 3 }); }
    const each = 5.3 / max(2, s.L.length), i = min(s.L.length - 1, s.t < .7 ? -1 : (s.t - .7) / each | 0); if (i > s.i) { s.i = i; talk.say(a, s.L[i], each - .2); }
    const pose = s.t > 5.4 ? 'rise' : s.t > 1.9 ? 'hands' : 'knees'; if (s.pose !== pose) { s.pose = pose; if (pose !== 'knees') a.play(pose, pose === 'rise' ? { once: true, then: () => a.play('idle') } : undefined); } // he looks at his own hands, and gets up
    if (s.t > FACE - .05 && !s.men) { s.men = true; for (const k of ['orin', 'kael']) fx?.burst?.('glow', q.x, q.y + 1.2, q.z, { scale: 1.6 }); sound('pick', { vol: .7 }); }
    const tall = innerHeight > innerWidth, S = sin(s.yaw), C = cos(s.yaw), turn = (a, y, k) => a.yaw + wrap(y - a.yaw) * min(1, dt * k);
    if (s.men) { // out of the light to the left and right of him in the picture, and when the lens goes back to you, on to their own places
      const k = clamp((s.t - FACE) / 1.5, 0, 1), e = ease(k), g = clamp((s.t - BACK) / 1.3, 0, 1), h = ease(g);
      for (const id of ['orin', 'kael']) { const o = PLACE[id], n = (tall ? SIDE_TALL : SIDE) * MAN[id].side, x = q.x + (S * AHEAD + C * n) * e, z = q.z + (C * AHEAD - S * n) * e; shown[id] = away(id) ? 0 /* he stands beside you already */ : min(1, k * 2.4); A[id].set(x + (o.x - x) * h, q.y, z + (o.z - z) * h, turn(A[id], g > 0 && g < .9 ? atan2(o.x - x, o.z - z) : g ? yaw : s.yaw, 6)); }
    }
    if (s.t > BACK) a.set(q.x, q.y, q.z, turn(a, yaw, 4)); lens.update(s.t, a.at('face').y - q.y, tall, away('orin') ? 1 : away('kael') ? -1 : 0);
    if (s.t >= LONGEST - .5) end();
  }
  function end() { if (!scene) return; lens.off(); scene.x.remove(); scene = null; turned = null; talk.stop(); if (!/rise|idle/.test(A.vesperman.move)) A.vesperman.play('ground'); for (const id of ORDER) { const o = PLACE[id]; shown[id] = id !== 'vesperman' && away(id) ? 0 : 1; if (hypot(A[id].x - o.x, A[id].z - o.z) > .4) A[id].set(o.x, o.y, o.z, yaw); } }

  // ------------------------------------------------------------ one of the two: his power, and whether you want it
  function shut() { const b = panel; panel = null; if (!b) return; parts.prize?.film?.hide?.(); b.e.classList.remove('is-on'); setTimeout(() => b.e.remove(), 240); }
  function show(id) {
    shut(); const m = MAN[id], S = SKILLS[m.skill], e = document.createElement('div'); e.className = 'vh-p'; e.setAttribute('role', 'dialog'); for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) e.addEventListener(k, v => v.stopPropagation(), { passive: true });
    e.innerHTML = `<div class="vh-m" style="background-image:url('${stillOf(m.skill)}')"></div><div class="vh-w"><div class="vh-f"><img src="${faceOf(id)}" alt="" draggable="false"><div><h2>${esc(t.of(m.who))}</h2><b>${esc(zh ? S.zh : S.name)}</b></div></div><p>${esc(SHORT[m.skill][zh ? 1 : 0])}</p><div class="vh-b"><button type="button" class="is-main" data-learn>${esc(say_('learn'))}</button><button type="button" data-no>${esc(say_('notyet'))}</button></div></div>`;
    const face = e.querySelector('img'); face.onerror = () => face.remove(); layer.append(e); requestAnimationFrame(() => e.classList.add('is-on')); panel = { e, id }; parts.prize?.film?.show?.(m.skill, e.querySelector('.vh-m')); sound('tap');
    e.onclick = v => { v.stopPropagation(); const b = v.target.closest('button'); if (!b || panel?.e !== e) return; if ('no' in b.dataset) { sound('fold'); return shut(); } learn(id); };
  }
  async function learn(id) { // IN the tap: his film begins at once (vesper/prize.js); the service writes it down meanwhile
    const P = parts.prize; if (busy || !P) return; busy = true; talk.stop(); const over = P.learn(MAN[id].skill); shut(); try {
      await over; if (closed || !has(id)) return; const o = id === 'orin' ? 'kael' : 'orin'; A[id].play('bow', { once: true }); await talk.say(A[id], MAN[id].yours, 3); if (closed || !there()) return;
      if (!has(o) && !may(o) && !away(o)) await talk.say(A[o], MAN[o].waits, 4.2); if (!closed && there()) await ask(id);
    } finally { busy = false; }
  }
  async function ask(id, words = MAN[id].later[line++ % 2]) { // he asks nothing himself: a small button, and walking on is an answer too
    const a = A[id]; if (away(id)) return; if (!parts.guest?.bring) return void await talk.say(a, words, lasts(t, words));
    if (await talk.ask(a, words, [SAYS.come, SAYS.another]) !== true || closed) return; a.play('nod', { once: true }); await parts.guest.bring(id, { x: a.x, y: a.y, z: a.z, yaw: a.yaw });
  }
  async function go(id) {
    if (busy || scene || talk.asks || !there()) return; if (id !== 'vesperman' && may(id)) { talk.say(A[id], MAN[id].hail, 4); A[id].play(id === 'orin' && A.orin.band === 'joy' ? 'blindfold' : 'nod', { once: true }); return show(id); }
    shut(); busy = true; try {
      if (id === 'vesperman') { const L = MAN.vesperman.later; if (await talk.ask(A[id], L[line++ % L.length], [SAYS.battle, SAYS.sit]) === true && !closed) { called = true; started = false; sound('gem', { vol: .6 }); fx?.burst?.('puff', q.x, q.y + 1, q.z, { n: 10, scale: 1.4 }); } return; }
      if (!has(id)) return void await talk.say(A[id], MAN[id].again, 3.6); await ask(id);
    } finally { busy = false; }
  }

  // ------------------------------------------------------------ once a picture
  function around(d) {
    calm = there() && d < 15; near = null; const free = there() && !scene && !busy && !panel && !talk.asks && quiet();
    const now = performance.now(), glide = 1 - Math.exp((glideT - now) / 60), set = free ? [...taken_()] : []; glideT = now; // names step aside in a fifth of a second, on a slow phone too
    for (const id of ORDER) {
      const a = A[id], b = tags[id], on = free && !a.taken && shown[id] > .9 && !(id !== 'vesperman' && away(id)), e = hypot(a.x - me.x, a.z - me.z); let vis = on && e < (id === 'vesperman' ? 7 : 15) && abs(a.y - me.y) < 3;
      if (vis) { const h = a.at('head'); V.set(h.x, h.y + .1, h.z).project(w.camera); vis = V.z < 1 && abs(V.x) < .96 && abs(V.y) < 1; if (vis) { const text = `${esc(t.of(MAN[id].who))}${id !== 'vesperman' && may(id) ? `<small>${esc(zh ? SKILLS[MAN[id].skill].zh : SKILLS[MAN[id].skill].name)}</small>` : ''}`; if (b.text !== text) b.innerHTML = b.text = text; const W = innerWidth, Hh = innerHeight; const half = b.offsetWidth / 2 + 8, x0 = clamp((V.x + 1) / 2 * W, half, W - half), y0 = clamp((1 - V.y) / 2 * Hh, 100, Hh - 60), wide = half * 2 - 16, o = aside(x0, y0, wide, b.offsetHeight, set, b.side, W, Hh), k = b.classList.contains('is-on') ? glide : 1; b.side = o.side; set.push(boxOf(o, wide, b.offsetHeight)); b.ox = (b.ox || 0) + (o.x - x0 - (b.ox || 0)) * k; b.oy = (b.oy || 0) + (o.y - y0 - (b.oy || 0)) * k; b.style.transform = `translate(${(x0 + b.ox).toFixed(1)}px,${(y0 + b.oy).toFixed(1)}px) translate(-50%,-100%)`; } }
      b.classList.toggle('is-on', vis && !(e < 1.1));
      if (on && e < 2.6 && abs(a.y - me.y) < 1.7 && !(near && near.d <= e)) near = Object.assign(N, { id: 'hall.' + id, d: e, x: a.x, y: a.y, z: a.z, icon: 'person', label: id !== 'vesperman' && has(id) ? say_('come') : say_('talk'), name: t.of(MAN[id].who), use: () => go(id) });
    }
    if (panel && (!there() || hypot(A[panel.id].x - me.x, A[panel.id].z - me.z) > 17 /* a name can be tapped from 15 m */)) shut();
  }
  return {
    get called() { return called; }, get near() { return near; }, get scene() { return !!scene; }, get since() { return scene ? scene.t : -1; }, get view() { return lens.view; }, get calm() { return !!scene || calm; }, get people() { return A; }, get free() { return busy || scene || panel || !A || !there() ? [] : ['orin', 'kael'].filter(id => has(id) && shown[id] > .9 && !away(id) && !A[id].taken).map(id => ({ id, a: A[id], name: t.of(MAN[id].who) })); }, // who may be lifted (carry.js); while a.taken is true somebody else moves him
    get busy() { return busy || !!panel; }, go, skip: end, quiet,
    update(dt) {
      T += dt; const d = hypot(me.x - q.x, me.z - q.z), close = d < AWAY && abs(me.y - q.y) < 45, n = wins(); talk.update(dt);
      if (called) { if (parts.combat?.on) started = true; if (!close || n > seen) called = false; } // far away again: he sits there as before
      if (n > seen) { if (close && d < 40 && !(p.dead > 0)) { load(); if (!A || !quiet() || lentTo() || !ready() && (held += dt) < 5) return; seen = n; held = 0; called = false; begin(); } else seen = n; } else seen = n;
      if (close && (n || d < 40)) load(); // before the first fight as well: then they are there when it is over
      if (!A) return;
      if (turned) { if (cam.hands > 0 || hypot(me.vx, me.vz) > 1) turned = null; else cam.yaw = wrap(cam.yaw + wrap(atan2(q.x - me.x, q.z - me.z) + (innerWidth > innerHeight ? .24 : .1) /* a little aside: he kneels beside you in the picture, not behind you */ - cam.yaw) * min(1, dt * 2.6)); } // a finger on the picture or a step, and it is all yours
      const on = there() && close && seen === n; if (scene && !on) end(); if (scene) play(dt); room.update(dt, !!scene || !!panel, on && d < 14);
      for (const id of ORDER) {
        const a = A[id]; if (a.taken) { if (!there() && parts.carry?.figure !== a) { shown[id] = 0; a.show(false); } continue; } /* you have just set him down and call the fight again: he is not left standing in it */ const to = on && !(id !== 'vesperman' && away(id)) ? 1 : 0; if (!scene) shown[id] = clamp(shown[id] + (to ? dt * 1.6 : -dt * 3), 0, 1); a.show(shown[id] > .01); a.fade(shown[id]);
        if (!scene && id !== 'vesperman') { const y = d < 12 ? atan2(me.x - a.x, me.z - a.z) : yaw, o = PLACE[id]; a.set(o.x, o.y, o.z, a.yaw + clamp(wrap(y - a.yaw), -dt * 2, dt * 2)); }
        if (scene && lens.on) { id === 'vesperman' && scene.t < 2.1 ? a.look(null) /* his own hands */ : a.look(q.x + sin(scene.yaw) * 4, q.y + 1.5, q.z + cos(scene.yaw) * 4); } else d < 12 ? a.look(me.x, me.y + 1.5, me.z) : a.look(null);
      }
      const v = A.vesperman; if (!scene && v.move === 'idle') v.play('ground'); // cross-legged, in peace
      if (on) for (const id of ORDER) { const a = A[id]; if (a.taken) continue; const e = hypot(me.x - a.x, me.z - a.z); if (shown[id] > .5 && e < .75 && !p.rail) { const k = min(.75 - e, 4 * dt), u = e > .01 ? [(me.x - a.x) / e, (me.z - a.z) / e] : f; p.x += u[0] * k; p.z += u[1] * k; } } // nobody walks through them
      F.update(dt); around(d);
    },
    dispose() { closed = true; lens.off(0.01); room.off(); scene?.x.remove(); shut(); talk.dispose(); F?.dispose(); layer.remove(); style.remove(); },
  };
}

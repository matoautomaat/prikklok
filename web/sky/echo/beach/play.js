// Coral Beach: what you do there yourself. One button at a time, and walking on is always the way out.
//   const Y = createPlay({ X, L, S, crowd })     X: what every living part gets (main.js)   L: things (build.js)   S: the sea   crowd(): the people, or null as long as they are not there
//     Y.near Y.busy Y.view Y.word   Y.update(dt) Y.pose(at, X) Y.hands(r) Y.stop()   Y.mate(F, V, dt) a friend who lies, eats or swims
// Words for the friends: beach.lie, beach.sit (yaw and place are his own), beach.ice0..2, beach.stick, and how much of it is gone (eat.js). Swimming needs no word: who stands in deep water swims.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { fresh } from '../dances.js';
import { hold, pose } from '../dance_body.js';
import { doingOf } from '../mates_say.js';
import { ICE } from './build.js';
import { FOODS, WORDS, createEating, createNear, heardOf, sayOf, stepsOf } from './eat.js';
import { BEDS, CART, COURT, DEEP, FLOOR, GRILL, HAMMOCK, OUT, STAGE, TOWELS, TOWER, shoreOf } from '../../places/skerry_beach.js';
const { sin, cos, min, max, hypot, atan2, PI, abs } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, wrap = a => atan2(sin(a), cos(a)), put = (o, ...v) => { for (let i = 0; i < v.length; i++) o[i] = v[i]; };
export { FOODS }; export const LIE = 'beach.lie', SWIM = .92, LIGHT = 60, PACE = 1.1; // SWIM: how deep the water must be; LIGHT: seconds you run PACE times as fast on the sand after eating
const CSS = `.bc-ice{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);transform:translateX(-50%);display:flex;gap:10px;pointer-events:auto}.bc-ice[hidden]{display:none}.bc-ice button{display:flex;align-items:center;gap:7px;min-height:44px;padding:6px 14px 6px 8px;border:0;border-radius:24px;background:rgba(38,34,30,.62);color:#fff7e6;font:600 14px/1.1 inherit;white-space:nowrap}.bc-ice i{width:26px;height:26px;border-radius:50%;box-shadow:inset -3px -4px 0 rgba(0,0,0,.12)}@media (orientation:portrait){.bc-ice{bottom:calc(env(safe-area-inset-bottom,0px) + 190px)}.bc-ice button{padding-right:11px;font-size:13px}}
.sky .bc-eat{position:absolute;right:calc(var(--r) + 14px);bottom:calc(var(--b) + 94px);width:60px;height:60px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;align-content:center;gap:1px;pointer-events:auto;touch-action:none;color:#fff7e6;background:radial-gradient(circle,rgba(24,52,58,.62) 62%,transparent 64%),conic-gradient(#ffe2a0 var(--left,360deg),rgba(255,246,220,.28) 0);box-shadow:0 2px 8px rgba(18,44,52,.28);transition:transform .09s ease;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.sky .bc-eat[hidden]{display:none}.bc-eat::after{content:"";position:absolute;inset:-7px;border-radius:50%}.bc-eat.is-down{transform:scale(.92)}.bc-eat svg{width:31px;height:31px;margin-top:-3px;display:block;pointer-events:none}.bc-eat b{font:600 12px/1 var(--sans);pointer-events:none}`;
const CONE = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 16h12l-6 14z" fill="#e2a058"/><circle cx="16" cy="13" r="7.2" fill="${c}"/><circle cx="16" cy="6.4" r="4.8" fill="${c}"/></svg>`, STICK = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 27 28 4" stroke="#f3dba8" stroke-width="2"/><g stroke-width="7.5" stroke-linecap="round"><path d="m11 21 .1-.1" stroke="#c46f38"/><path d="m16.500 15.500.1-.1" stroke="#6fae48"/><path d="m22 10 .1-.1" stroke="#e0503a"/></g></svg>';
// the body on its back: the head to the land, the feet to the sea, the hands behind the head, one knee up. h: how high the back lies
export function lying(P, t, h = .1, bed = 0) { const br = sin(t * 1.3) * .006; Object.assign(P, { x: 0, y: h + .12 - .865 + br, z: 0, tip: -PI / 2 + .02, turn: 0, lean: 0, spin: 0, elbow: .35, knee: 1.2 }); put(P.chest, .10, 0, 0); put(P.head, .30, .10 * sin(t * .21), 0); put(P.L, .13, h + .20, -.63 ); put(P.R, -.13, h + .20, -.63); for (const e of [P.L, P.R]) e[1] -= P.y; put(P.l, .13, h + .10, .82, -1.35); const k = .5 + .5 * sin(t * .17); put(P.r, -.14, h + .02 + .05 * (1 - k), .46 + .12 * (1 - k), -.1); if (bed) P.r[1] += .02; return P; }
// the body in deep water (up: how deep it is): flat behind the arms that pull, or upright and treading water when you do not move
export function swimming(P, t, up, go) { const k = soft(go), a = t * 3.4, f = t * 8; Object.assign(P, { x: 0, y: up - .93 * k - 1.26 * (1 - k) + .03 * sin(t * 2), z: -.25 * k, tip: 1.30 * k + .1, turn: 0, lean: .10 * k * sin(a), spin: 0, elbow: .3, knee: -.4 * k }); put(P.chest, -.12 * k, .14 * k * sin(a), 0); put(P.head, -.95 * k - .1, 0, 0); const hy = .865 + P.y;
  for (const [H, F, s, q] of [[P.L, P.l, 1, 0], [P.R, P.r, -1, PI]]) { const c = cos(a + q), d = sin(a + q); put(H, s * (.24 + .30 * (1 - k)), (hy + .06 + .30 * max(0, d) - .22 * max(0, -d)) * k + (hy + .16 + .05 * sin(t * 2.4 + q)) * (1 - k) - P.y, (.50 + .42 * c) * k + (.26 + .10 * sin(t * 2.4)) * (1 - k) - P.z); put(F, s * .1, (hy - .16 + .10 * sin(f + q)) * k + (hy - .74 + .06 * sin(t * 3 + q)) * (1 - k), -.78 * k + .10 * sin(t * 3 + q) * (1 - k) - .25 * k, 1.0 * k + .3); } return P; }

// sitting on the sand: the knees up, one hand behind you, the other one free for what you eat. h: how high you sit
export function seated(P, t, h = .05) { const br = sin(t * 1.4) * .006; Object.assign(P, { x: 0, y: h + .13 - .865 + br, z: 0, tip: -.20, turn: 0, lean: 0, spin: 0, elbow: -.4, knee: 1.1 }); put(P.chest, .16, 0, 0); put(P.head, .04, .08 * sin(t * .3), 0); put(P.L, .27, h + .10 - P.y, -.30); put(P.R, -.17, h + .47 - P.y, .36); put(P.l, .13, h + .09, .60, -.15); put(P.r, -.13, h + .09, .50, -.1); return P; }

export function createPlay({ X, L, S, crowd, dj = () => null, match = () => null }) {
  const { C, w, p, ui, t, me, cam, you } = X, F = X.X, g = C.ground, root = new THREE.Group(), T = { t: 0 }; root.name = 'beach-mine'; w.scene.add(root); const doc = X.root.ownerDocument;
  if (!doc.getElementById('bc-css')) { const e = doc.createElement('style'); e.id = 'bc-css'; e.textContent = CSS; doc.head.append(e); }
  const layer = ui.layer('bc-layer'), bar = doc.createElement('div'); bar.className = 'bc-ice'; bar.hidden = true; layer.append(bar); layer.style.pointerEvents = 'none'; for (let i = 0; i < 3; i++) { const b = doc.createElement('button'); b.type = 'button'; b.innerHTML = '<i></i><span></span>'; b.firstChild.style.background = ICE[i][0]; b.lastChild.textContent = t('bc.ice' + (i + 1)); b.dataset.ice = i; b.onclick = () => take('ice' + i); bar.append(b); }
  const say_ = k => WORDS[k][t.lang === 'zh' ? 1 : 0];
  const sound = (n, o) => X.sound?.has?.(n) && X.sound.play(n, o), P = fresh(), PS = fresh(), E = createEating({ scene: root, mat: L.plain, camera: w.camera, sound, sunny: () => !(w.look?.U?.night?.value > .5) });
  let near = null, lie = null, still = 0, swim = 0, go = 0, told = 0, wade = 0, bump = 0, say = 0, press = false, want = false, light = 0, fight = false, faced = false, body = null, last = { yaw: 0, pitch: 0 };
  const M = E.mouthful({ bitten: () => X.input?.tick?.(9), done() { light = LIGHT; press = want = false; ui.say(say_('yum') + ' ' + say_('light'), { icon: 'heart', ms: 2600 }); X.input?.tick?.(24); } });
  // one round button above the jump: a tap is a bite, holding it eats on calmly
  const eat = doc.createElement('button'); eat.type = 'button'; eat.className = 'bc-eat'; eat.hidden = true; eat.innerHTML = '<span></span><b></b>'; eat.lastChild.textContent = say_('eat'); eat.setAttribute('aria-label', say_('eat')); layer.append(eat); const free = () => { press = false; eat.classList.remove('is-down'); };
  eat.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { eat.setPointerCapture?.(e.pointerId); } catch { /* it is gone already */ } press = want = true; eat.classList.add('is-down'); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) eat.addEventListener(k, free); eat.addEventListener('contextmenu', e => e.preventDefault()); eat.addEventListener('click', e => { if (!e.detail) want = true; }); // no detail: from a keyboard
  function button() { const on = !!M.food && !fight && !(swim > .4) && !(p.dead > 0) && !X.dance?.()?.dance; if (eat.hidden === on) { eat.hidden = !on; if (!on) { free(); want = false; } } if (on) eat.style.setProperty('--left', `${Math.round(M.left * 360)}deg`); return on; }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 30).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false })); ring.visible = false; ring.name = 'beach-ring'; root.add(ring);

  // ---- where you can lie: beds, towels, the hammock, and the free sand
  const beds = [...BEDS.map(([x, z, yaw], i) => ({ x, z, yaw, h: .40, taken: i === 1 || i === 3 })), ...TOWELS.map(([x, z, yaw], i) => ({ x, z, yaw, h: .09, taken: i === 1 || i === 3 })), { x: HAMMOCK.x, z: HAMMOCK.z, yaw: HAMMOCK.yaw + PI / 2, h: .56, sway: 1 }].filter(q => !q.taken);
  const onSand = () => me.z > 46 && me.z < shoreOf(me.x) - 1.6 && me.x > -86 && me.x < -36 && me.y < 1.2 && !(abs(me.x - COURT.x) < COURT.hx + .6 && abs(me.z - COURT.z) < COURT.hz + .8) && hypot(me.x - FLOOR.x, me.z - FLOOR.z) > FLOOR.r;
  function down(b) { lie = { ...b, t: 0, from: { x: p.x, z: p.z, dist: 0 }, out: 0 }; p.x = lie.x; p.z = lie.z; p.y = g(lie.x, lie.z); p.vx = p.vy = p.vz = 0; p.yaw = lie.yaw; last = { yaw: cam.yaw, pitch: cam.pitch }; bar.hidden = true; if (b.sit) return; cam.glide?.(1.1); cam.yaw = (lie.sway ? 0 : lie.yaw) + (M.food ? 2.35 : 0); cam.pitch = M.food ? .30 : .13; /* with something to eat you see your own face, else the sea */ cam.hands = 1; }
  function up() { if (!lie) return; const b = lie; lie = null; if (!b.sit) { cam.glide?.(.7); cam.pitch = max(.18, last.pitch); } if (b.h > .2) { const s = b.sway ? 0 : 1; p.x = b.x + cos(b.yaw) * 1.0 * s + (b.sway ? 0 : 0); p.z = b.z - sin(b.yaw) * 1.0 * s + (b.sway ? 1.1 : 0); } p.y = g(p.x, p.z); if (body && F.body === body) F.body = null; F.anim = null; F.face = undefined; }
  function take(k) { M.take(k); press = want = false; eat.firstChild.innerHTML = k === 'stick' ? STICK : CONE(ICE[+k.slice(3)][0]); bar.hidden = true; bar.open = false; /* or the flavours come back by themselves after the last bite */ X.audio?.play?.('pop', { vol: .5 }); X.input?.tick?.(12); }
  function drop() { if (!M.food) return; M.drop(); if (body && F.body === body) F.body = null; button(); }
  const near_ = createNear(); // who stands or sits and eats is seen from nearby (eat.js)
  function eating(dt) { // every picture, also when you walked away from the beach with it
    if (light > 0) light -= dt; if (M.food && match()?.busy) drop(); /* a match starts: both hands free */ if (button() && (press || want) && M.bite(!want)) want = false; M.step(dt); E.update(dt); near_.step(dt, { biting: M.biting, food: !!M.food, sit: !!lie?.sit, away: still < .12 || fight || swim > .1 || !!lie && !lie.sit || p.dead > 0 || !!match()?.busy || !!X.dance?.()?.dance || !!X.sit }, cam.now.dist);
    if (M.biting && still > .3 && !lie && !fight) { const d = wrap(cam.yaw + PI - .55 - p.yaw); if (abs(d) > .1) p.yaw = wrap(p.yaw + d * min(1, dt * 6)); } // who stands still turns a little to you, so that you see it
  }

  function offers() {
    near = null; if (!p.ground || p.dead > 0) bar.open = false; const shut = !(bar.open && !M.food); if (bar.hidden !== shut) bar.hidden = shut; /* only when it changes: every write makes a phone put the page together again */ if (!p.ground || p.dead > 0) return;
    const add = (id, x, z, r, o) => { const d = hypot(me.x - x, me.z - z); if (d < r && (!near || d + (o.far || 0) < near.d)) near = { id, d: d + (o.far || 0), x, z, icon: 'hand', ...o }; };
    if (lie || match()?.busy) { near = null; return; } const Q = crowd()?.game; { const o = match()?.offer(); if (o) { near = o; return; } }
    if (Q?.inside) { if (Q.mine >= 0) near = { id: 'hit', d: .1, at: null, icon: 'hand', label: t('bc.hit'), use() { if (Q.hit()) bump = .55; } }; return; }
    { const d = hypot(me.x - CART.x, me.z - CART.z); if (d > 3.6) bar.open = false; if (d < 3 && !M.food && !bar.open) add('ice', CART.x, CART.z, 3, { icon: 'hand', label: t('bc.ice'), use() { bar.open = true; bar.hidden = false; } }); if (bar.open) return; }
    if (!M.food) add('stick', GRILL.x, GRILL.z, 2.5, { label: t('bc.stick'), use: () => take('stick') });
    const D = X.dance?.(); if (D && !D.dance) add('dance', FLOOR.x, FLOOR.z, FLOOR.r, { icon: 'note', far: -1, label: t('bc.dance'), use() { const n = crowd()?.danceName?.(X.same?.now?.() ?? Date.now()); drop(); if (n) D.start(n); } });
    { const J = dj(); if (J && !D?.dance) add('dj', STAGE.x, STAGE.z, 3.6, { icon: 'note', far: -2, label: J.label, use() { J.next(); X.audio?.play?.('tap', { vol: .5 }); ui.say(J.name, { icon: 'note', ms: 2000 }); } }); }
    const G = crowd()?.guard; if (G && abs(me.y - G.a.y) < .6) add('guard', G.x, G.z, 2.4, { icon: 'person', label: t('bc.talk'), name: t('bc.guard'), use() { ui.say(t(say++ % 2 ? 'bc.g2' : 'bc.g1'), { icon: 'person', ms: 3600 }); G.talks = 2.8; } });
    for (const b of beds) add('lie', b.x, b.z, 1.7, { at: null, icon: 'sit', label: t('bc.lie'), use: () => down(b) });
    if (!near && M.food && !M.biting && still > 1.1 && onSand()) near = { id: 'sit', d: 1.9, x: me.x, z: me.z, at: null, icon: 'sit', label: say_('sit'), use: () => down({ x: p.x, z: p.z, yaw: cam.yaw + PI - .6, h: .05, sit: 1 }) };
    else if (!near && still > 1.1 && onSand()) near = { id: 'lie', d: 1.9, x: me.x, z: me.z, at: null, icon: 'sit', label: t('bc.lie'), use: () => down({ x: p.x, z: p.z, yaw: atan2(sin(cam.yaw) * .4, 1) * .5, h: .05 }) };
  }
  // ---- the water: slower the deeper you are, and past the buoys it brings you back
  function water(dt, sea) {
    const d = me.z - shoreOf(me.x), depth = me.x < -20 && me.z > 50 ? sea - me.y : 0, sp = hypot(p.vx, p.vz); swim += ((depth > SWIM && !lie ? 1 : 0) - swim) * min(1, dt * 5); go += (clamp(sp / 2.2) - go) * min(1, dt * 4); if (depth < .12) return; const slow = clamp((depth - .15) / 1.1), cap = 6.2 - 3.1 * slow; if (sp > cap && p.ground) { const k = max(cap / sp, 1 - dt * 5); p.vx *= k; p.vz *= k; }
    if (sp > 1 && (wade -= dt * min(3, sp)) < 0) { wade = depth > .8 ? 2.6 : 1.5; w.fx?.burst?.('water', p.x + sin(p.yaw) * .3, sea + .05, p.z + cos(p.yaw) * .3, { n: 4, scale: .7 }); X.audio?.play?.('splash', { vol: .16, pitch: .9 + .2 * sin(T.t * 7) }); }
    const land = S.land, side = land.sd(p.x, p.z) + 3.2, far = max(d - OUT - (p.x < -76 ? 2.5 : 0), side); if (far > 0) { const k = min(1, far / 2) * 5 * dt, nx = -62 - p.x, nz = shoreOf(-62) - 2 - p.z, l = hypot(nx, nz) || 1; p.x += nx / l * k; p.z += nz / l * k; p.vx *= .8; p.vz *= .8; if (far > .5 && T.t > told) { told = T.t + 14; ui.say(t('bc.back'), { icon: 'jump', ms: 2600 }); } }
  }
  const mine = (c, dt) => { // after the clip, as a dance does
    if (lie?.sit) { pose(c, '', 0, soft(lie.t / .6), seated(P, T.t, lie.h)); M.arm(c); return; }
    if (lie) { const k = soft(lie.t / .7); lying(P, T.t, lie.h + (lie.sway ? .015 * sin(T.t * 1.1) : 0), lie.h > .2); if (lie.sway) P.lean = .05 * sin(T.t * 1.1); pose(c, '', 0, k, P); M.arm(c); return; }
    if (swim > .02) { swimming(PS, T.t, S.level() - me.y, go); pose(c, '', 0, soft(swim), PS); return; }
    if (bump > 0) { const k = soft((.55 - bump) / .16) * soft(bump / .2), y = .92 + .32 * k; hold(c, 'l', [.05, y, .36], min(1, k * 1.4 + .2)); hold(c, 'r', [-.05, y, .36], min(1, k * 1.4 + .2)); return; }
    M.arm(c);
  };
  body = mine;
  // your animals swim: they stay with their backs above the water (after they walked, before the picture)
  const end = ui.each(() => { for (const o of X.pack?.()?.list || []) { const q = o.B?.root; if (!q || o.taken || q.position.x > -20 || q.position.z < 58) continue; const h = (o.B.size?.h || o.B.h || .8) * .55, y = S.level() - h; if (q.position.y < y) q.position.y = y + .04 * sin(T.t * 2.2 + q.position.x); } });
  const word = () => (lie || M.food ? sayOf(lie ? (lie.sit ? 'sit' : 'lie') : '', M.food, M.n) : '');
  const Y = {
    get near() { return near; }, get busy() { return lie ? word() : match()?.busy || ''; }, get view() { return lie && !lie.sit ? VIEW : near_.view; }, get word() { return !lie && match()?.busy || word(); }, get lie() { return lie; }, get food() { return M.food; }, get eater() { return M; }, get eats() { return E; }, get light() { return light; },
    get pace() { return light > 0 && !fight && !lie && !match()?.busy && me.z > 44 && me.x < -34 && me.y < 2 && me.z < shoreOf(me.x) + .5 ? PACE : 1; }, /* only the feet, only on the sand */ get swim() { return swim; }, beds, down, up, take,
    away(dt) { fight = false; still = hypot(p.vx, p.vz) < .3 ? still + dt : 0; eating(dt); },
    update(dt, sea, fighting = false) {
      T.t += dt; fight = fighting; still = hypot(p.vx, p.vz) < .3 ? still + dt : 0; if (bump > 0) bump -= dt; eating(dt); if (lie) { lie.t += dt; Object.assign(p, { x: lie.x, z: lie.z, y: g(lie.x, lie.z), vx: 0, vy: 0, vz: 0 }); if (X.quiet?.()) up(); } water(dt, sea); offers();
      const Q = crowd()?.game; if (Q?.inside && still > .25 && !lie) { const d = wrap(Q.dir - p.yaw); if (abs(d) > .5) p.yaw = wrap(p.yaw + d * min(1, dt * 4)); } if (Q && Q.mine >= 0) { const [x, , z] = Q.spot, s = max(.12, Q.left / 1.6) + .5; ring.visible = true; ring.position.set(x, g(x, z) + .09, z); ring.scale.setScalar(s); ring.material.color.set(Q.left < .85 ? 0xffd34d : 0xffffff); } else ring.visible = false;
    },
    pose(at, x) { const on = lie || swim > .02 || bump > 0 || M.on; if (on && (!x.body || x.body === body)) { x.body = body; if (M.face) { x.face = M.face; faced = true; } else if (faced) { x.face = undefined; faced = false; } if (lie) { if (!M.face) x.anim = 'idle'; x.face = T.t % 11 < 7 && lie.t > 1.5 && !lie.sit ? 'shut' : 'smile'; x.yaw = lie.yaw; } } else if (!on && x.body === body) x.body = null; if (lie) x.yaw = at.yaw = lie.yaw; },
    late() { M.hold(you, lie ? lie.yaw : me.yaw); },
    hands(r) { if (match()?.busy) return match().hands(r); if (!lie) return; if (lie.t > .6 && (hypot(r.x, r.z) > .4 || r.jump)) up(); }, stop() { up(); drop(); match()?.stop(); },
    // a friend, before he is drawn
    mate(F_, V, dt) {
      const o = F_.o; if (!o) return; const what = F_.P?.tale && F_.P.track ? doingOf(F_.P).what : F_.P?.doing?.what || '', deep = o.x < -20 && o.z > 50 ? S.level() - o.y : 0, B = F_.beach ||= { P: fresh(), k: 0, s: 0, g: 0, body: null, M: null }, H = heardOf(what), L1 = !!H.rest, f = H.food; if (L1) B.sit = H.rest === 'sit';
      B.k = clamp(B.k + (L1 ? dt : -dt * 2) * 1.6); B.s = clamp(B.s + (deep > SWIM && !L1 ? dt : -dt) * 4); B.g += (clamp(hypot(o.vx, o.vz) / 2.2) - B.g) * min(1, dt * 4); if (B.hit > 0) B.hit -= dt;
      const Q = B.M || (f ? B.M = E.mouthful({ loud: .5 }) : null); if (Q) { // his bites: every new number is one, and after the last one it is gone
        const was = Q.food; if (f && (f !== was || H.n < Q.n)) { if (!Q.biting || f !== was) Q.take(f, H.n); } else if (f && H.n > Q.n && !Q.biting) { if (H.n > Q.n + 1) Q.take(f, H.n - 1); Q.bite(); } else if (!f && was && !Q.biting) { if (Q.n === stepsOf(was) - 1 && !deep) Q.bite(); else Q.drop(); } Q.step(dt); }
      if (!B.k && !B.s && !Q?.on && !Q?.face && !(B.hit > 0)) { if (V.body && V.body === B.body) V.body = undefined; return; } if (V.body && V.body !== B.body) return; // he dances
      if (B.k || B.s) V.anim = 'idle'; if (Q?.face) { V.face = Q.face; B.faced = true; } else if (B.faced) { V.face = undefined; B.faced = false; } if (B.k) { if (!Q?.face) V.face = B.sit || T.t % 11 >= 7 ? 'smile' : 'shut'; const b = beds.find(q => hypot(q.x - o.x, q.z - o.z) < .6); B.h = b ? b.h : .05; }
      V.body = B.body ||= c => { if (B.k) pose(c, '', 0, soft(B.k), B.sit ? seated(B.P, T.t + 3, .05) : lying(B.P, T.t + 3, B.h || .05, B.h > .2)); else if (B.s) pose(c, '', 0, soft(B.s), swimming(B.P, T.t + 1, S.level() - F_.o.y, B.g)); else if (B.hit > 0) { const k = soft((.55 - B.hit) / .16) * soft(B.hit / .2); hold(c, 'l', [.05, .92 + .32 * k, .36], k); hold(c, 'r', [-.05, .92 + .32 * k, .36], k); } if (B.M?.on && !B.s) B.M.arm(c); B.M?.hold(c, F_.o.yaw || 0); };
    },
    dispose() { end?.(); up(); drop(); E.dispose(); layer.remove(); root.removeFromParent(); ring.geometry.dispose(); ring.material.dispose(); },
  };
  const VIEW = { dist: 3.3, up: .75 }; return Y;
}

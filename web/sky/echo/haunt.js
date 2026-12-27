// WOLKENTUIN, the lands: what lives in the haunted house. You carry a lantern, you look for five candles from the cellar to the attic and light them;
// each brings a part of the house back to life, and at the end the ghosts sit at the long table and there is a chair for you. On the way about ten
// frights, once per visit each, announced and never two close together (echo/haunt_rules.js). At the gate you choose once: scary or soft.
//   const L = createHaunt(X)   near, busy, view, update(dt, real), hands(r), pose(at), stop(), first(), where(name), dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { LEVEL, ROOMS, CANDLES, SEATS, TABLE, STONES, POND, ROUND, GATE, GHOSTS, THINGS } from '../places/haunt.js';
import { createHouse, SIGN } from './haunt_house.js';
import { createFolk } from './folk.js';
import { createHouseLens } from './haunt_lens.js';
import * as RU from './haunt_rules.js';
import { standsAt } from './rules/story_form.js';

const { sin, cos, abs, min, max, PI, hypot, atan2, exp } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, calm = (a, b, dt, k) => a + (b - a) * (1 - exp(-k * dt));
const wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; }, G = LEVEL.ground, F1 = LEVEL.first, AT = LEVEL.attic, B = LEVEL.cellar;
export const HERE = { gate: [0, 0, 30, PI], garden: [2, 0, 12, PI], pond: [10, 0, 8, 1.98], hall: [0, G, -9.6, PI], dining: [-6.2, G, -10, -1.9], kitchen: [-7, G, -18.6, -2.2], library: [6.6, G, -12.4, 1.5], music: [6.6, G, -21, 1.6], back: [3.4, G, -21.4, -1.6], landing: [-2.4, F1, -18.9, 1.5], run: [6.2, F1, -19, 1.571], child: [8.6, F1, -15.4, 0.6], attic: [-5, AT, -19.4 + 3, 1.5], nook: [0, AT, -12.4, 0], jars: [-6.2, B, -24.4, -1], vault: [-9, B, -16.6, 0.2], table: [-6.0, G, -12.7, -1.571], trench: [-9, 0, 1, PI] };

export function createHaunt(X) {
  const { w, C, cam, ui, t } = X, me = X.me, look = X.look || w.look, camera = w.camera, V = new THREE.Vector3(), root = ui.layer('ht-layer');
  const KEY = 'wolkentuin.haunt.1.' + (X.save?.who || 'me'); let S = RU.fresh(); try { S = RU.tidy(JSON.parse(localStorage.getItem(KEY))); } catch { /* a private window */ } S.seed++; const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* full */ } }; keep();
  let H = null, F = null, gone = false, near = null, busy = '', view = null, T = 0, real = 0, kIn = 0, quietT = 0, sheetOpen = null, act = null, still = 0, asked = false, lookYaw = 0; const eye = { x: 0, y: 2, z: 44, yaw: PI }, lan = { x: 0, y: 1, z: 40, power: 0, up: 0, lit: true }, was = { x: 0, z: 0 };
  const soft = () => S.soft !== false, zone = () => (H ? H.zone : 'out'), inside = () => zone() !== 'out', fear = RU.createFear({ seed: S.seed * 7919 + (Date.now() % 9973) });
  const NAMES = { close: 'creak', chair: 'creak', light: 'lamp', steps: 'steps_up', splash: 'drip', laugh: 'giggle' };
  const play = (n, o) => { if (n === 'note') X.audio?.play?.('gem', o); else if (X.sound) X.sound.play(NAMES[n] || n, o); }; // the sounds of the land come from its own maker (echo/lands_sound.js); nothing is ever louder than the set volume
  let lockT = -99; const doorSound = (n, d) => { if (n === 'locked') { if (T - lockT > 12) { lockT = T; play('rattle', { at: [d.x, d.y + 1, d.z], vol: 0.6 }); ui.say(t('haunt.locked'), { ms: 1800 }); } return; } play(n, { at: [d.x, d.y + 1, d.z], vol: n === 'creak' ? 0.7 : 0.5 }); };

  // ------------------------------------------------------------ balloons and the sheet with the choice
  const css = document.createElement('style'); css.textContent = `.ht-b{position:absolute;left:0;top:0;max-width:min(60vw,260px);padding:7px 13px 8px;border-radius:17px;background:rgba(240,246,250,.94);color:#28304a;font:500 15.5px/1.35 var(--serif,serif);text-align:center;box-shadow:0 3px 14px rgba(10,14,40,.35);opacity:0;transition:opacity .3s;will-change:transform}.ht-b.is-on{opacity:1}.ht-b::after{content:"";position:absolute;left:50%;bottom:-6px;width:13px;height:13px;margin-left:-6px;background:inherit;transform:rotate(45deg);border-radius:3px}.ht-b.is-low{background:rgba(24,28,52,.72);color:#dfe9f5;font-style:italic}
.ht-cold{position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(190,215,240,0) 30%,rgba(190,215,240,.55) 78%,rgba(214,230,246,.85));transition:opacity .5s}.ht-cold.is-on{opacity:1}
.ht-five{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);transform:translateX(-50%);display:flex;gap:9px;opacity:0;transition:opacity .8s;pointer-events:none}.ht-five i{width:9px;height:13px;border-radius:50% 50% 50% 50%/65% 65% 38% 38%;border:1.5px solid rgba(214,226,246,.75);box-sizing:border-box;transition:all .8s}.ht-five i.is-lit{border-color:#ffe6b0;background:#ffb648;box-shadow:0 0 9px 2px rgba(255,176,72,.75)}
.ht-ask{position:absolute;left:50%;bottom:calc(var(--b,20px) + 18px);transform:translateX(-50%);width:min(92vw,400px);padding:16px 16px 14px;border-radius:22px;background:rgba(22,27,52,.88);color:#eef2f8;pointer-events:auto;text-align:center;box-shadow:0 10px 40px rgba(6,8,26,.5)}.ht-ask h2{margin:0 0 12px;font:600 19px/1.3 var(--serif,serif);color:#ffe2ae}.ht-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ht-two button{appearance:none;display:block;border:1px solid rgba(255,226,174,.35);border-radius:16px;padding:13px 8px 11px;min-height:86px;background:rgba(255,255,255,.06);color:inherit;font:600 18px/1.25 var(--serif,serif);cursor:pointer}.ht-two button small{display:block;margin-top:5px;font:400 13.5px/1.35 var(--serif,serif);opacity:.85}.ht-two button.is-now{border-color:#ffcf7d;background:rgba(255,190,90,.16)}.ht-more{appearance:none;border:0;background:none;color:#cfd8ea;margin-top:10px;padding:9px 14px;min-height:44px;font:500 15px/1.2 var(--serif,serif);cursor:pointer}`; document.head.append(css);
  const five = document.createElement('div'); five.className = 'ht-five'; five.innerHTML = '<i></i>'.repeat(RU.COUNT); root.append(five); let fiveT = 0, fiveN = -1; // five small flames: how many candles burn. Clear for a moment, then hardly there
  function count(dt) { const n = S.lit.length; if (n !== fiveN) { fiveN = n; fiveT = 7; [...five.children].forEach((e, i) => e.classList.toggle('is-lit', i < n)); } if (H.zone !== five.z) { if ((five.z || 'out') === 'out') fiveT = 5; five.z = H.zone; } fiveT -= dt; const k = S.soft === null || film || busy || fighting ? 0 : fiveT > 0 ? 1 : 0.4; if (k !== five.k) five.style.opacity = five.k = k; }
  const cold = document.createElement('div'); cold.className = 'ht-cold'; root.append(cold); const talks = [];
  function say(who, key, sec = 2.6, o = {}) { const e = document.createElement('div'); e.className = 'ht-b' + (o.low ? ' is-low' : ''); e.textContent = t(key); root.append(e); talks.push({ who, e, T: sec, up: o.up ?? 0.25 }); }
  function balloons(dt) { const W = innerWidth, HH = innerHeight; for (let i = talks.length - 1; i >= 0; i--) { const b = talks[i]; b.T -= dt; if (b.T < -0.4) { b.e.remove(); talks.splice(i, 1); continue; } const q = b.who.at ? b.who.at('head') : b.who; V.set(q.x, q.y + b.up, q.z).project(camera); const back = V.z >= 1, hw = b.e.offsetWidth / 2 + 8, x = back ? W / 2 : (V.x + 1) / 2 * W, y = back ? HH * 0.62 : (1 - V.y) / 2 * HH; b.e.classList.toggle('is-on', b.T > 0); b.e.style.transform = `translate(${clamp(x, hw, W - hw).toFixed(1)}px,${clamp(y - 10, 110, HH - 170).toFixed(1)}px) translate(-50%,-100%)`; } }
  function ask() { // scary or soft: once, and again whenever you read the sign
    if (sheetOpen) return; busy = 'ask'; const e = document.createElement('div'); e.className = 'ht-ask'; const b = (k, v) => `<button type="button" data-k="${v}" class="${S.soft === v ? 'is-now' : ''}">${t('haunt.' + k)}<small>${t('haunt.' + k + '2')}</small></button>`; e.innerHTML = `<h2>${t('haunt.ask')}</h2><div class="ht-two">${b('scary', false)}${b('soft', true)}</div>${S.lit.length ? `<button type="button" class="ht-more" data-k="again">${t('haunt.again')}</button>` : ''}`; root.append(e); sheetOpen = e;
    e.addEventListener('click', q => { const k = q.target.closest('button')?.dataset.k; if (!k) return; q.stopPropagation(); if (k === 'again') { S.lit = []; S.sat = 0; fear.again(); feast(false); H.doors.secret.stay = false; /* else its fright has nothing left to open */ } else { const first = S.soft === null; S.soft = k === 'true'; if (first) ui.say(t('haunt.goal'), { icon: 'lantern', ms: 5200 }); } keep(); X.audio?.play?.('ui_tap'); e.remove(); sheetOpen = null; if (busy === 'ask') busy = ''; });
  }

  // ------------------------------------------------------------ who and what is there
  const A = {}, L = {}, guests = [], homes = []; let ready, onChair = null; // onChair: how you are drawn, while you sit at the table
  const show = (a, on) => { a.on = on; a.show(on); }, ghost = (k, kind, variant = 0, size = 1) => { const a = F.make(kind, { variant, size }); a.fade(1); show(a, false); A[k] = a; return a; };
  async function make() {
    [H, F] = await Promise.all([createHouse({ w, look, C }), createFolk({ w, look, kinds: ['lantern', 'lady', 'imp', 'follower', 'butler'] })]); if (gone) { H.dispose(); F.dispose(); return; }
    ghost('lady', 'lady', 0); ghost('imp', 'imp', 0); ghost('follower', 'follower'); ghost('second', 'follower', 0, 0.94); ghost('lampion', 'lantern', 1); ghost('butler', 'butler'); F.light = lightAt;
    L.lamp = H.put('handlamp', 'out', { fixed: 1 }); L.lamp.scale.multiplyScalar(0.8); L.candles = CANDLES.map(c => { const o = H.put('candle', RU.ZONE(c.room), { fixed: 0.0 }); o.position.set(c.x, c.y, c.z); o.userData.on = true; const f = H.put('flame', RU.ZONE(c.room), { fixed: 1 }); f.position.set(c.x, c.y + 0.35, c.z); f.userData.on = S.lit.includes(c.id); return { c, o, f }; });
    const R0 = THINGS.find(q => q[0] === 'rocker'); L.rocker = H.put('rocker', 'child'); L.rocker.position.set(R0[1], R0[5], R0[2]); L.rocker.rotation.y = R0[7]; L.rocker.userData.on = true; L.ball = H.put('ball', 'child'); L.ball.position.set(11.6, F1 + 0.16, -13.6); L.ball.userData.on = true;
    L.lids = THINGS.filter(q => q[0] === 'trunk').map(([, x, z, , , y, , yaw = 0]) => { const o = H.put('lid', 'attic'); o.rotation.order = 'YXZ'; o.rotation.y = yaw; o.position.set(x - sin(yaw) * 0.42, y + 0.46, z - cos(yaw) * 0.42); o.userData.on = true; return { o, x, z, y, yaw }; });
    const PX = -3.3, PY = F1 + 2.0, PZ = -19.93; for (const n of ['lady', 'ladyless', 'goldframe']) { const o = H.put(n, 'hall'); o.position.set(PX, PY, PZ + (n === 'goldframe' ? -0.03 : 0)); o.userData.on = n !== 'ladyless'; L['p_' + n] = o; } L.eyes = [-1, 1].map(s => { const o = H.put('eyeball', 'hall', { fixed: 0 }); o.position.set(PX + s * 0.066, PY + 0.29, PZ + 0.01); o.scale.multiplyScalar(0.026); o.userData.on = true; o.userData.x = PX + s * 0.066; return o; }); L.p = { x: PX, y: PY, z: PZ };
    L.box = H.put('musicbox', 'child'); L.box.position.set(12.0, F1 + 0.46, -16.2); L.box.userData.on = false; L.mask = H.put('mask', 'attic', { fixed: 0 }); L.mask.userData.on = false; L.hands = Array.from({ length: 7 }, () => { const o = H.put('hand', 'out', { fixed: 0.3 }); o.userData.on = false; return o; });
    homes.push(...[['lantern', 2, STONES[1][0] + 1.6, STONES[1][1] - 1, 'out'], ['imp', 1, 13.2, -10.0, 'child'], ['lady', 1, 7.9, -23.6, 'music'], ['lantern', 0, -11.4, -15, 'vault']].map(([k, v, x, z, zn], i) => { const a = F.make(k, { variant: v }), y = zn === 'out' ? H.top(x, z) : ROOMS[zn].y0; a.play('float'); return { a, lady: k === 'lady', x, y, z, hx: x, hz: z, zone: zn, shy: 0, i, yaw: 0, off: false }; }));
    RU.GUESTS.forEach(([k, v], i) => { const s = SEATS[i + 1], a = F.make(k, { variant: v }); a.set(s.x, s.y + (k === 'lady' || k === 'butler' ? 0 : 0.42), s.z, s.yaw); a.play('sit'); show(a, false); guests.push(a); }); A.butler.set(-7.0, G, -19.6, 0.6); show(A.butler, true); feast(S.lit.length >= RU.COUNT); step(0.016);
  }
  ready = make().catch(e => console.warn('sky: haunt', e)); let fed = false;
  function feast(on) { fed = on; for (const a of guests) { show(a, on); if (on) { a.play('sit'); a.mood('happy'); } } for (const h of homes) h.off = on; if (F) { if (on) A.butler.set(-13.2, G, -10.9, 1.9).play('serve'); else A.butler.set(-7.0, G, -19.6, 0.6).play('idle'); } for (const q of L.candles || []) q.f.userData.on = S.lit.includes(q.c.id); if (H && on) H.doors.secret.stay = true; }
  // how light it is somewhere, for the figures: [r, g, b, 1 = only this]
  function lightAt(x, y, z) { const d2 = (x - lan.x) ** 2 + (y - lan.y) ** 2 + (z - lan.z) ** 2, d = Math.sqrt(d2), k = lan.power / (1 + 0.1 * d + 0.16 * d2) * 0.8, r = RU.roomAt(x, y, z), wm = r && H ? H.warm[RU.ZONE(r)] || 0 : 0; return [0.20 + 1.5 * k + 0.85 * wm, 0.25 + 0.98 * k + 0.62 * wm, 0.40 + 0.5 * k + 0.36 * wm, r ? 1 : 0.75]; }

  // ------------------------------------------------------------ the frights. Each is a small script; yield s = wait so many seconds, yield = the next picture
  const face2 = (x, z) => atan2(me.x - x, me.z - z), dist = (x, z) => hypot(me.x - x, me.z - z), sees = (x, y, z, far = 24) => { V.set(x, y, z).project(camera); return V.z < 1 && abs(V.x) < 0.96 && abs(V.y) < 1 && hypot(x - eye.x, z - eye.z) < far; };
  const behind = (x, z) => (x - me.x) * sin(eye.yaw) + (z - me.z) * cos(eye.yaw) < -0.4; // between the lens and your back: you do not look at that, and it must never fill the picture
  const dark = { t: -1, n: 0, deep: 0.7 }, flick = (n, deep = 0.72) => { dark.t = 0; dark.n = n; dark.deep = deep; };
  const place = r => { const R = ROOMS[r]; return R && { ...R, cx: (R.x0 + R.x1) / 2, cz: (R.z0 + R.z1) / 2 }; };
  function wallSpot() { // a wall that you are looking at, at least three metres away
    const r = RU.roomAt(me.x, me.y, me.z), R = place(r); if (!R || r === 'trench' || r.startsWith('run')) return null; const fx = sin(eye.yaw), fz = cos(eye.yaw); let best = null, bd = 0.55;
    for (const [x, z] of [[R.x0, clamp(me.z + fz * 3, R.z0 + 1.2, R.z1 - 1.2)], [R.x1, clamp(me.z + fz * 3, R.z0 + 1.2, R.z1 - 1.2)], [clamp(me.x + fx * 3, R.x0 + 1.2, R.x1 - 1.2), R.z0], [clamp(me.x + fx * 3, R.x0 + 1.2, R.x1 - 1.2), R.z1]]) { const dx = x - me.x, dz = z - me.z, d = hypot(dx, dz), q = (dx * fx + dz * fz) / d; if (d > 2.8 && d < 9 && q > bd) { bd = q; best = { x, z, r, y: me.y }; } } return best; }
  const can = id => {
    const z = zone(), slow = still > 0.25; if (busy || act || G_lock > 0) return null;
    switch (id) {
      case 'wall': return ['library', 'music', 'back', 'child', 'attic', 'hall', 'kitchen'].includes(z) ? wallSpot() : null;
      case 'figure': return z === 'run' && me.x < 9 && sin(eye.yaw) > 0.8 ? { x: 14.0, y: F1, z: -19 } : null;
      case 'follow': return z === 'out' ? (me.z > 6 && me.z < 21 && slow ? { x: me.x - sin(eye.yaw) * 9, z: me.z - cos(eye.yaw) * 9, y: 0 } : null) : z === 'jars' || z === 'vault' || z === 'attic' ? { x: me.x - sin(eye.yaw) * 5, z: me.z - cos(eye.yaw) * 5, y: me.y, room: RU.roomAt(me.x, me.y, me.z) } : null;
      case 'portrait': return z === 'hall' && me.y > F1 - 1.4 ? { ...L.p } : null;
      case 'door': return (z === 'library' || z === 'music') && !H.doors.secret.stay && dist(H.doors[z].x, H.doors[z].z) > 1.2 ? { z } : null; // not while you stand in the door itself
      case 'hands': return z === 'out' && hypot(me.x - POND.x, me.z - POND.z) < POND.r + 2.6 ? { x: POND.x, z: POND.z } : null;
      case 'rocker': return z === 'child' ? { x: L.rocker.position.x, z: L.rocker.position.z } : null;
      case 'whisper': return inside() && slow ? { x: me.x, z: me.z } : null;
      case 'trunk': { if (z !== 'attic') return null; let b = null; for (const q of L.lids) { const d = dist(q.x, q.z); if (d > 1.8 && d < 8 && sees(q.x, q.y + 0.6, q.z)) { if (!b || d < b.d) b = { q, d }; } } return b; }
      case 'face': return z === 'attic' && me.z > -15.5 && abs(me.x) < 5 && cos(eye.yaw) > 0.5 ? { in: true } : z === 'out' && me.z > -2 && me.z < 21 && abs(me.x) < 9 && cos(eye.yaw) < -0.75 ? { in: false } : null;
    } return null; };
  let G_lock = 0, dtNow = 0.016, breath = 0;
  function caught() { if (breath > 0 || busy || X.war?.()) return; breath = 1.6; cold.classList.add('is-on'); play('chill', { vol: 0.8 }); H.puff(me.x, me.y + 0.9, me.z, 7); X.input?.tick?.(24); const out = !inside(); ui.say(t('haunt.cold'), { ms: 3000 }); G_lock = 4; setTimeout(() => { if (!gone && !X.war?.()) X.hop?.(out ? { x: 0, y: 0, z: 13, yaw: PI } : { x: 0, y: G, z: -9.8, yaw: PI }); }, 650); }
  const drift = (a, x, y, z, yaw) => { a.set(x, y + 0.06 * sin(T * 2.1), z, yaw); return a; };
  const acts = {
    *wall(p) { // out of the wall: she looks at you, and then she comes, straight through the room. Step aside and she misses you
      const s = soft(), a = s ? A.imp : A.lady, dx0 = p.x - me.x, dz0 = p.z - me.z, l0 = hypot(dx0, dz0), y = p.y; let x = p.x + dx0 / l0 * 1.2, z = p.z + dz0 / l0 * 1.2, yaw = face2(x, z), hit = false, past = 0, was = 99, rush = false; show(a, true); a.fade(0); a.mood(s ? 'happy' : 'open'); a.play('float'); play('whisper', { at: [x, y + 1, z] });
      for (let u = 0; u < 6 && past < 0.42; u += dtNow) { const d = dist(x, z), v = s ? 2.2 : u < 1.25 ? 1.9 : min(7.2, 1.9 + (u - 1.25) * 9); if (s && d < 2) break; if (!rush) yaw = face2(x, z); if (!s && u > 1.25 && !rush) { rush = true; a.play('boo', { once: true }); play('boo', { at: [x, y + 1, z] }); } if (rush && d > was) past += dtNow; was = d;
        x += sin(yaw) * v * dtNow; z += cos(yaw) * v * dtNow; a.fade(min(1, u / 0.5) * (hit ? 0.6 : 1)); a.look(me.x, me.y + 1.4, me.z); drift(a, x, y, z, yaw); if (d < 0.75 && !hit) { hit = true; if (!s) caught(); } yield; }
      if (s) { a.play('scared', { once: true }); say(a, 'haunt.b.hello', 2.2); for (let u = 0; u < 2.0; u += dtNow) { drift(a, x, y, z, face2(x, z)); yield; } a.play('hide', { once: true }); }
      for (let u = 0; u < 0.4; u += dtNow) { a.fade(1 - u / 0.4); if (rush) { x += sin(yaw) * 5 * dtNow; z += cos(yaw) * 5 * dtNow; } drift(a, x, y, z, yaw); yield; } H.puff(x, y + 1, z, 4); },
    *figure(p) { // at the end of the corridor; every time the light goes down it is nearer
      const s = soft(), a = s ? A.lampion : A.follower; a.fade(1); a.mood(s ? 'happy' : 'open'); let x = p.x; const steps = [0, 0.42, 0.74, 1]; flick(4, s ? 0.45 : 0.86); play('steps', { at: [x, F1 + 1, p.z] });
      for (let i = 0; i < 4; i++) { while (dark.t >= 0 && dark.t < i * RU.EVERY + 0.45) yield; x = lerp(p.x, me.x + 1.45, steps[i]); a.set(x, F1, p.z, -PI / 2); show(a, true); a.play(s ? 'peek' : i === 3 ? 'reach' : 'freeze'); if (i) play('steps', { at: [x, F1 + 1, p.z], vol: 0.4 + 0.2 * i }); while (dark.t >= 0 && dark.t < i * RU.EVERY + 1.4) { if (!s && dist(x, p.z) < 0.85) { caught(); break; } if (zone() !== 'run' && me.x < 5) break; yield; } }
      if (s) { a.play('boo', { once: true }); say(a, 'haunt.b.boo', 1.8); yield 1.6; } else { play('boo', { at: [x, F1 + 1, p.z] }); for (let u = 0; u < 0.7; u += dtNow) { a.set(x + 0.7 * ease(u / 0.5) * sign(me.x - x), F1, p.z, face2(x, p.z)); if (dist(x, p.z) < 0.9) caught(); yield; } flick(1, 0.92); yield 0.5; } show(a, false); },
    *follow(p) { // they only move when you do not look. As long as you never saw them they stay behind the lens; the race begins when you have looked. Fair: a moment of rest after every look, slower than a slow walk, a heartbeat when one is near; who gets away from them, or out of the room, is rid of them
      const s = soft(), n = s ? 1 : 2, l = [A.follower, A.second].slice(0, n).map((a, i) => ({ a, x: p.x + i * 1.6 - 0.6, z: p.z + i * 0.9, yaw: 0, looked: 0, rest: 0 })), R = p.room ? place(p.room) : null, y0 = p.y; let away = 0, beat = 0, far = 0; for (const f of l) { if (R) { f.x = clamp(f.x, R.x0 + 0.6, R.x1 - 0.6); f.z = clamp(f.z, R.z0 + 0.6, R.z1 - 0.6); } f.a.fade(0); show(f.a, true); f.a.mood(s ? 'shy' : 'open'); f.a.play('freeze'); }
      for (let u = 0; u < 38; u += dtNow) { let end = false, close = 99; for (const f of l) { const y = p.room ? y0 : H.top(f.x, f.z), back = behind(f.x, f.z), looked = !back && sees(f.x, y + 1.2, f.z), met = f.looked > 0.2; f.rest = looked ? RU.REST : f.rest - dtNow; const d = RU.creep(f, me, looked || (met && f.rest > 0), dtNow, met ? (s ? 0.9 : RU.CREEP) : 3, R, met ? 0.5 : hypot(eye.x - me.x, eye.z - me.z) + 0.9); if (met) close = min(close, d); f.v = calm(f.v ?? 1, back ? 0.25 : 1, dtNow, 7); f.a.fade(min(f.v, u / 1.2)); if (f.moves !== f.m) { f.m = f.moves; f.a.play(f.moves ? 'walk' : 'freeze', { speed: 1 }); if (!f.moves && u > 2) play('steps', { at: [f.x, y, f.z], vol: 0.5 }); } if (looked) f.looked += dtNow; f.a.set(f.x, y, f.z, f.yaw); if (d < 0.95) { if (s) { say(f.a, 'haunt.b.shy', 2); end = true; } else { caught(); end = true; } } }
        if (!s && close < 3.4 && (beat -= dtNow) < 0) { beat = 0.55 + close * 0.2; play('heart', { vol: 0.5 }); } if (close < 99 && !far) far = max(5.5, close + 1.5); away = far && (close > far || (R && RU.roomAt(me.x, me.y, me.z) !== p.room)) ? away + dtNow : 0;
        if (away > 0.8 || l.every(f => f.looked > 7) || abs(me.y - (p.room ? y0 : me.y)) > 2.5 || (p.room ? !inside() : inside())) end = true; if (end) break; yield; }
      for (const f of l) f.a.play('sink'); for (let u = 0; u < 1; u += dtNow) { for (const f of l) f.a.fade(1 - u); yield; } },
    *portrait(p) { // her eyes go with you. Then you look away
      const s = soft(); L.watch = 1; let away = 0; for (let u = 0; u < 9 && away < 0.5; u += dtNow) { away = sees(p.x, p.y, p.z, 14) ? 0 : away + dtNow; if (u > 5.5 && !away) { flick(1, 0.8); yield 0.5; break; } yield; }
      L.p_lady.userData.on = false; L.p_ladyless.userData.on = true; L.watch = 2; play('creak', { at: [p.x, p.y, p.z], vol: 0.5 }); for (let u = 0; u < 6; u += dtNow) { if (sees(p.x, p.y, p.z, 14)) break; yield; } yield 1.5;
      const a = A.lady; let x = clamp(me.x - sin(eye.yaw) * 1.7, -4.4, 4.4), z = clamp(me.z - cos(eye.yaw) * 1.7, -19.4, -18.5), y = max(me.y, F1 - 0.1), v = 0.25; show(a, true); a.fade(0); a.mood(s ? 'shy' : 'open'); a.play('float'); say(a, s ? 'haunt.b.fan' : 'haunt.b.behind', 2.4, { low: !s }); play('whisper', { at: [x, y + 1.6, z] });
      for (let u = 0; u < 4; u += dtNow) { const back = behind(x, z), seen = !back && sees(x, y + 1.4, z, 14); a.fade(min(ease(u / 0.8), v = calm(v, back ? 0.25 : 1, dtNow, 9))); if (seen && u > 0.6) { if (!s) { a.play('boo', { once: true }); play('boo', { at: [x, y + 1.6, z] }); } yield s ? 1.4 : 0.9; break; } drift(a, x, y, z, face2(x, z)); yield; }
      for (let u = 0; u < 1.1; u += dtNow) { a.fade(1 - u / 1.1); drift(a, x, y + u * 0.8, z, face2(x, z)); yield; } H.puff(x, y + 1.6, z, 4); yield 6; for (let u = 0; u < 20 && sees(p.x, p.y, p.z, 14); u += dtNow) yield; L.p_lady.userData.on = true; L.p_ladyless.userData.on = false; L.watch = 0; },
    *door(p) { // the door falls shut behind you. Another one opens
      for (const id of p.z === 'library' ? ['library'] : ['music']) { const d = H.doors[id]; d.shut = 5; d.open > 0.05 ? 0 : play('thud', { at: [d.x, d.y + 1, d.z] }); } yield 0.4; play('knock', { at: [0, G, -12] }); X.input?.tick?.(14); flick(1, 0.6); yield 2.6; const d = H.doors.secret; d.stay = true; play('creak', { at: [d.x, d.y + 1, d.z] }); yield 1.2; if (soft()) { A.imp.set(d.x, G, d.z + (p.z === 'library' ? -1.4 : 1.4), p.z === 'library' ? 0 : PI); A.imp.fade(1); show(A.imp, true); A.imp.play('wave'); say(A.imp, 'haunt.b.peek', 2.4); yield 3; A.imp.play('hide', { once: true }); H.puff(A.imp.at('chest').x, G + 0.6, A.imp.at('chest').z, 4); } else yield 2; },
    *hands() { // out of the black water
      const s = soft(), a0 = atan2(me.x - POND.x, me.z - POND.z), l = L.hands.map((o, i) => { const a = a0 + (i - 3) * 0.32 + 0.1 * sin(i * 7), r = POND.r - 0.9 - (i % 3) * 1.0; o.position.set(POND.x + sin(a) * r, POND.y - 1.6, POND.z + cos(a) * r); o.userData.on = true; o.rotation.set(0.25, a + 0.5 * sin(i * 3), 0); return { o, i, h: 0.9 + 0.5 * sin(i * 2.3) ** 2 }; }); play('splash', { at: [POND.x, 0, POND.z], vol: 0.4 });
      for (let u = 0; u < 7; u += dtNow) { for (const q of l) { const k = ease((u - q.i * 0.16) / 1.3) * ease((6.8 - u) / 0.9); q.o.position.y = POND.y - 1.6 + (0.5 + q.h) * k * (s ? 0.75 : 1); q.o.rotation.x = 0.35 * sin(T * 1.3 + q.i) + (s ? 0 : 0.2); q.o.rotation.z = (s ? 0.5 * sin(T * 4.5 + q.i) : 0.22 * sin(T * 1.7 + q.i * 2)); if (!s && u > 1.2 && k > 0.5 && dist(q.o.position.x, q.o.position.z) < 0.95) { caught(); u = 6.2; } } yield; }
      for (const q of l) q.o.userData.on = false; play('splash', { at: [POND.x, 0, POND.z], vol: 0.25 }); if (s) { const d = A.imp; d.set(POND.x + sin(a0) * 2.6, POND.y, POND.z + cos(a0) * 2.6, a0); d.fade(1); show(d, true); d.play('wave'); say(d, 'haunt.b.duck', 2); yield 2.2; H.puff(d.at('chest').x, 0.4, d.at('chest').z, 4); } },
    *rocker(p) { // it rocks by itself. It stops when you come near. Then somebody is there
      const s = soft(); let u = 0; for (; u < 16; u += dtNow) { L.rock = 1; if (dist(p.x, p.z) < 2.9 && u > 1) break; if (zone() !== 'child') { L.rock = 0; return; } yield; } L.rock = -1; play('thud', { at: [p.x, F1, p.z], vol: 0.4 }); yield 1.7; L.roll = 1; play('knock', { at: [11.6, F1, -13.6], vol: 0.4 }); yield 1.4;
      const a = A.imp, x = clamp(me.x - sin(eye.yaw) * 1.5, 6, 14.4), z = clamp(me.z - cos(eye.yaw) * 1.5, -16.4, -8.7); a.set(x, F1, z, face2(x, z)); a.fade(1); a.mood(s ? 'happy' : 'open'); show(a, true); a.play('laugh'); say(a, s ? 'haunt.b.sock' : 'haunt.b.peek', 2.4, { low: !s }); play('laugh', { at: [x, F1 + 0.6, z], pitch: 1.5, vol: 0.6 }); for (let v = 0; v < 3.4; v += dtNow) { a.set(x, F1, z, face2(x, z)); if (sees(x, F1 + 0.5, z) && v > 0.5) { a.play('boo', { once: true }); if (!s) play('boo', { at: [x, F1 + 0.6, z] }); yield 1.0; break; } yield; } H.puff(x, F1 + 0.6, z, 5); show(a, false); L.rock = 0; },
    *whisper() { // right behind you
      const s = soft(), a = s ? A.lampion : A.lady, R = place(RU.roomAt(me.x, me.y, me.z)), y = me.y; let x = me.x - sin(eye.yaw) * 1.25, z = me.z - cos(eye.yaw) * 1.25; const yaw0 = eye.yaw; play('whisper', { at: [x, y + 1.6, z] }); say({ x, y: y + 1.9, z }, s ? 'haunt.b.hello' : 'haunt.b.behind', 2.8, { low: true, up: 0 }); a.fade(0); a.mood(s ? 'shy' : 'open'); a.play('float'); show(a, true);
      for (let u = 0; u < 7; u += dtNow) { const turned = abs(wrap(eye.yaw - yaw0)) > 1.9 || (abs(wrap(eye.yaw - yaw0)) > 1.0 && sees(x, y + 1.2, z, 12)); if (!turned) { const tx = clamp(me.x - sin(eye.yaw) * 1.3, R.x0 + 0.5, R.x1 - 0.5), tz = clamp(me.z - cos(eye.yaw) * 1.3, R.z0 + 0.5, R.z1 - 0.5); x = calm(x, tx, dtNow, 3); z = calm(z, tz, dtNow, 3); } a.fade(turned ? 1 : 0); drift(a, x, y, z, face2(x, z)); if (turned && u > 0.5) { a.play(s ? 'hide' : 'boo', { once: true }); if (!s) play('boo', { at: [x, y + 1.6, z] }); yield s ? 1.3 : 1.0; break; } yield; }
      for (let u = 0; u < 0.4; u += dtNow) { a.fade(1 - u / 0.4); yield; } H.puff(x, y + 1.2, z, 5); },
    *trunk({ q }) { // a lid goes up, slowly
      const s = soft(); play('creak', { at: [q.x, q.y, q.z] }); for (let u = 0; u < 1.9; u += dtNow) { q.o.rotation.x = -0.5 * ease(u / 1.9) - 0.03 * sin(u * 9); yield; } yield 0.8; const a = s ? A.lampion : A.imp; a.fade(1); a.mood(s ? 'shy' : 'open'); show(a, true); a.play(s ? 'peek' : 'boo', { once: true }); play(s ? 'light' : 'boo', { at: [q.x, q.y + 1, q.z] }); if (s) say(a, 'haunt.b.shy', 2);
      for (let u = 0; u < 2.4; u += dtNow) { q.o.rotation.x = -0.5 - 1.25 * ease(u / (s ? 0.9 : 0.22)); a.set(q.x, q.y + 0.1 + (s ? 0.35 : 0.75) * ease(u / (s ? 1.2 : 0.3)) - 0.9 * ease((u - 1.9) / 0.5), q.z, face2(q.x, q.z)); if (!s && dist(q.x, q.z) < 1.0) caught(); yield; } show(a, false); for (let u = 0; u < 0.4; u += dtNow) { q.o.rotation.x = -1.75 * (1 - ease(u / 0.4)); yield; } q.o.rotation.x = 0; play('thud', { at: [q.x, q.y, q.z] }); },
    *face(p) { // something looks in. Or out
      const s = soft(), o = L.mask; o.userData.zone = p.in ? 'attic' : 'out'; o.userData.on = true; const dim = v => { if (p.in) H.dim.attic = v; }; const z = p.in ? ROUND.z + 0.02 : -7.62, k0 = o.userData.k * 1.28; o.rotation.set(0, p.in ? PI : 0, 0); play('whisper', { at: [0, ROUND.y, z] }); if (!p.in) flick(1, 0.4);
      for (let u = 0; u < 5.4; u += dtNow) { const k = ease(u / 2.4) * (1 - ease((u - 4.4) / 0.9)), lx = clamp((me.x - 0) * 0.05, -0.25, 0.25); o.position.set(lx, ROUND.y - 2.3 * (1 - k) + 0.03 * sin(T * 1.2), z - (p.in ? 0.16 : -0.14) * k); const bl = u > 3.3 && u < 3.5 ? 0.9 : 1; o.scale.set(k0, k0 * bl, k0 * (s ? 0.7 : 1)); dim(1 - 0.9 * k); o.rotation.z = (s ? 0.18 * sin(T * 1.8) : 0.05 * sin(T * 0.7)); if (u > 2.6 && u - dtNow <= 2.6) { play('boo', { at: [0, ROUND.y, z], vol: p.in ? 0.8 : 0.5 }); if (s) say({ x: 0, y: ROUND.y + 1, z }, 'haunt.b.peek', 2); } yield; } o.userData.on = false; dim(1); },
  };
  const sign = x => (x < 0 ? -1 : 1), WARNS = { wall: () => play('whisper', { vol: 0.35 }), figure: () => flick(1, 0.35), follow: () => play('steps', { vol: 0.35 }), portrait: () => { L.watch = 1; }, door: () => play('creak', { vol: 0.35 }), hands: () => play('splash', { vol: 0.15 }), rocker: () => { L.rock = 1; }, whisper: () => flick(1, 0.3), trunk: p => play('knock', { at: [p.q.x, p.q.y, p.q.z], vol: 0.5 }), face: () => play('creak', { vol: 0.35 }) };
  let wait = 0, gen = null; function start(id, p) { gen = acts[id](p); act = id; wait = 0; }
  function run(dt) { if (!gen) return; wait -= dt; let n = 0; while (gen && wait <= 0 && n++ < 3) { const r = gen.next(); if (r.done) { end(); return; } if (r.value) wait = r.value; else break; } }
  function end() { try { gen?.return(); } catch { /* it was over */ } gen = null; act = null; fear.over(); if (!A.lady) return; for (const k of ['lady', 'imp', 'follower', 'second', 'lampion']) { show(A[k], false); A[k].look?.(null); } for (const o of L.hands) o.userData.on = false; L.mask.userData.on = false; if (H.dim) H.dim.attic = 1; for (const q of L.lids) q.o.rotation.x = 0; if (L.rock !== 0) L.rock = 0; if (L.watch === 1) L.watch = 0; }

  // ------------------------------------------------------------ the candles, the table
  function light(c) { if (S.lit.includes(c.id)) return; S.lit.push(c.id); keep(); play('light', { at: [c.x, c.y, c.z] }); L.candles.find(q => q.c === c).f.userData.on = true; H.puff(c.x, c.y + 0.5, c.z, 4, [1, 0.86, 0.6], 0.25, 0.5); fear.hush(14); X.input?.tick?.(12); const n = S.lit.length; if (n < RU.COUNT) { ui.say(t('haunt.n' + n), { icon: 'lantern', ms: 3600 }); return; } finale(); }
  async function finale() { S.done++; keep(); try { X.save?.tell?.('ht.done'); } catch { /* not there */ } feast(true); if (!X.show) return ui.say(t('haunt.n5'), { ms: 5000 });
    film = { t: 0 }; try { await X.show(async () => { ui.say(t('haunt.n5'), { icon: 'lantern', ms: 5200 }); while (film && film.t < 5 && !gone) await new Promise(r => setTimeout(r, 60)); }, 14); } finally { film = null; } X.hop?.({ x: -5.9, y: G, z: -12.7, yaw: -PI / 2 }); }
  let film = null; const FILM = [[[-6.2, G + 2.5, -10.4], [-10, G + 1.3, -12.9]], [[-7.6, G + 1.9, -9.4], [-11, G + 1.0, -13.2]], [[-13.4, G + 2.4, -9.2], [-9, G + 0.9, -13.2]]];
  function filmCam(dt) { film.t += dt; const u = clamp(film.t / 5) * 2, i = min(1, Math.floor(u)), k = ease(u - i), a = FILM[i], b = FILM[i + 1], m = (p, q) => p.map((v, j) => lerp(v, q[j], k)); const p = m(a[0], b[0]), l = m(a[1], b[1]); camera.position.set(...p); camera.lookAt(...l); if (camera.fov !== 64) { camera.fov = 64; camera.updateProjectionMatrix(); } }
  // The seat faces back across the table. Start either move from the current
  // picture, even when the player gets up halfway through sitting down.
  const seatEye = new THREE.Vector3(), seatTurn = new THREE.Quaternion();
  let seatMove = 1, sitT = 0, greeting = 0;
  function changeSeat() { seatEye.copy(camera.position); seatTurn.copy(camera.quaternion); seatMove = 0; }
  function frameSeat(dt) {
    if (seatMove === 1) return;
    seatMove = min(1, seatMove + dt / 0.85);
    const k = ease(seatMove);
    camera.position.lerp(seatEye, 1 - k);
    camera.position.y += 0.55 * 4 * k * (1 - k) * clamp(-camera.position.x - 5.4);
    camera.quaternion.slerp(seatTurn, 1 - k); camera.updateMatrixWorld();
  }
  function sit() { changeSeat(); greeting = sitT = 0; const s = SEATS[0]; busy = 'sit'; S.sat = 1; keep(); X.audio?.play?.('fold'); H.puff(s.x, s.y + 0.8, s.z, 2); }
  function up() { changeSeat(); busy = ''; const s = SEATS[0]; X.p.x = me.x = s.x + 0.75; X.p.z = me.z = s.z; }
  const TUNE = [69, 72, 76, 74, 72, 69, 64, 67, 69]; let tune = -1, tuneT = 0, song = 0;

  function offers() { // the one quiet button
    near = null; if (!H || film) return; if (busy === 'sit') { near = { id: 'up', d: 0, icon: 'hand', label: t('haunt.up'), use: up }; return; } if (busy) return; let bd = 9; const put = (id, x, z, y, r, o) => { const d = dist(x, z); if (d < r && abs(me.y - y) < 1.7 && d < bd) { bd = d; near = { id, d, x, z, icon: 'hand', ...o }; } };
    put('sign', SIGN.x, SIGN.z, 0, 2.3, { label: t('haunt.choose'), name: t('haunt.sign'), use: ask }); for (const c of CANDLES) if (!S.lit.includes(c.id)) put('c.' + c.id, c.x, c.z, ROOMS[c.room].y0, 2.1, { icon: 'lantern', label: t('haunt.light'), name: t('haunt.candle'), use: () => light(c) });
    if (fed) put('sit', SEATS[0].x + 0.5, SEATS[0].z, G, 1.8, { label: t('haunt.sit'), name: t('haunt.table'), use: sit }); if (S.lit.includes('music')) /* first the candle that stands on it */ put('piano', 12.6, -22.4, G, 1.5, { label: t('haunt.play'), name: t('haunt.piano'), use: () => { tune = 0; tuneT = 0; } });
    const g = C.guards?.[0]; if (!fed && g && A.butler?.on && X.ask && T > duelT) put('puzzle', g.x, g.z, g.y, 2.4, { icon: 'ask', label: t('do.puzzle'), name: GHOSTS[4].name[X.lang === 'zh' ? 1 : 0], use: fight }); if (S.lit.includes('child')) put('box', 12.0, -16.2, F1, 1.5, { label: t('haunt.wind'), name: t('haunt.box'), use: () => { song = 18; } }); }
  let duelT = 0, fighting = false; async function fight() { duelT = T + 1.5; A.butler.play('bow', { once: true }); fighting = true; let r; try { r = await X.ask(C.guards[0]); } finally { fighting = false; } if (r?.won) { say(A.butler, 'haunt.b.eat', 2.4); A.butler.play('bow', { once: true }); } }

  // ------------------------------------------------------------ every picture
  function step(dt) {
    dtNow = dt; T += dt; const vx = (me.x - was.x) / max(dt, 0.001), vz = (me.z - was.z) / max(dt, 0.001), v = hypot(vx, vz); still = v < 1.2 ? still + dt : 0; was.x = me.x; was.z = me.z; camera.getWorldDirection(V); eye.x = camera.position.x; eye.y = camera.position.y; eye.z = camera.position.z; eye.yaw = atan2(V.x, V.z);
    if (G_lock > 0) G_lock -= dt; if (breath > 0 && (breath -= dt) <= 0) cold.classList.remove('is-on');
    // the lantern in your hand
    if (dark.t >= 0) { dark.t += dt; if (dark.t > dark.n * RU.EVERY) dark.t = -1; } const warmHere = H.warm[zone()] || 0, dim = (dark.t >= 0 ? RU.dip(dark.t, dark.n, dark.deep) : 1), sx = cos(me.yaw), sz = -sin(me.yaw), hx = me.x - sx * 0.36 + sin(me.yaw) * 0.26, hz = me.z - sz * 0.36 + cos(me.yaw) * 0.26, hy = me.y + 0.98; if (hypot(lan.x - hx, lan.z - hz) > 3 || abs(lan.y - hy) > 3) { lan.x = hx; lan.z = hz; lan.y = hy - 0.3; } const lx = calm(lan.x, hx, dt, 16), lz = calm(lan.z, hz, dt, 16); lan.x = lx; lan.z = lz; lan.y = calm(lan.y, hy - 0.26, dt, 14); lan.power = (1.32 + 0.05 * sin(T * 2.3) + 0.03 * sin(T * 5.1)) * dim * (1 - 0.25 * warmHere);
    const o = L.lamp; o.position.set(lan.x, lan.y + 0.26, lan.z); o.rotation.set(clamp(vz * 0.03, -0.3, 0.3), me.yaw, clamp(-vx * 0.03, -0.3, 0.3)); o.visible = busy !== 'sit';
    if (H.zone && (quietT -= dt) < 0) { quietT = 0.4; w.lampsOf([lan, ...(inside() ? [] : H.stones.map(q => ({ ...q, power: 0.9, lit: true })))]); }
    H.update(dt, { me, eye, lan, warm: z => (z === 'out' ? 0.12 + 0.88 * RU.warmth('out', S.lit) : RU.warmth(z, S.lit)), sound: doorSound });
    // halos: your lantern, the stone lanterns, the candles that burn
    const h = H.halos; h.start(); const wc = H.WARMC; if (o.visible) h.add(lan.x, lan.y - 0.02, lan.z, 0.62, wc, 0.42 * dim); if (H.sees.has('out')) for (const q of H.stones) h.add(q.x, q.y, q.z, 1.25, wc, 0.42 + 0.05 * sin(T * 1.7 + q.x)); for (const q of L.candles) if (q.f.userData.on && H.sees.has(q.f.userData.zone)) { q.f.scale.setScalar(q.f.userData.k); q.f.scale.y *= 1 + 0.12 * sin(T * 6 + q.c.x); h.add(q.c.x, q.c.y + 0.42, q.c.z, 0.9, wc, 0.6 + 0.05 * sin(T * 3)); } else if (!q.f.userData.on && H.sees.has(q.o.userData.zone)) h.add(q.c.x, q.c.y + 0.3, q.c.z, 0.5, [0.45, 0.62, 1], 0.16 + 0.07 * sin(T * 1.6)); // an unlit one gleams softly, so you find it
    if (fed && H.sees.has('dining')) for (const x of [-2.3, 0, 2.3]) h.add(TABLE.x + x, G + 1.5, TABLE.z, 0.8, wc, 0.17); h.end();
    // the portrait's eyes, the rocking chair, the ball
    for (const e of L.eyes) { const k = L.watch ? 1 : 0.55, d = hypot(me.x - L.p.x, me.z - L.p.z) || 1; e.position.x = calm(e.position.x, e.userData.x + clamp((me.x - L.p.x) / d, -1, 1) * 0.014 * k, dt, 5); e.position.y = L.p.y + 0.29 + clamp((me.y + 1.4 - L.p.y) / 6, -1, 1) * 0.008; e.userData.on = L.watch !== 2; }
    L.ra = calm(L.ra || 0, L.rock === 1 ? 1 : 0, dt, L.rock === -1 ? 60 : 1.2); L.rocker.rotation.x = L.rock === -1 ? 0.13 : 0.15 * L.ra * sin(T * 4.2); L.rocker.rotation.order = 'YXZ'; if (L.rock === 1 && sin(T * 4.2) > 0.97 && T - (L.rs || 0) > 1) { L.rs = T; play('chair', { at: [L.rocker.position.x, F1, L.rocker.position.z], vol: 0.35 }); }
    if (L.roll > 0) { L.roll = max(0, L.roll - dt * 0.42); L.ball.position.x -= dt * 2.6 * L.roll; L.ball.position.z += dt * 0.9 * L.roll; L.ball.rotation.z += dt * 15 * L.roll; } L.box.userData.on = S.lit.includes('child');
    residents(dt); if (tune >= 0 && (tuneT -= dt) <= 0) { if (tune >= TUNE.length) tune = -1; else { play('note', { pitch: 2 ** ((TUNE[tune] - 69) / 12), vol: 0.5 }); tune++; tuneT = tune % 3 ? 0.34 : 0.62; } }
    if (X.war?.()) { if (act) end(); fear.hush(6); } // BUSY: the house is polite, nobody jumps out while you fight
    else if (!busy && !film && S.soft !== null) { const e = fear.update(dt, can); if (e?.step === 'warn') WARNS[e.id]?.(e.place); else if (e?.step === 'now') { start(e.id, e.place); } } run(dt); if (S.lit.length >= RU.COUNT && !act) fear.hush(20);
    if (song > 0) { song -= dt; X.sound?.song?.(song > 0 ? 'musicbox' : null, { at: [12, F1 + 0.6, -16.2] }); }
    X.sound?.loop?.('ht.clock', zone() === 'hall' ? 'clock' : null, { at: [-4.6, G + 1.6, -9.6], reach: 5 });
    F.update(dt); balloons(dt); offers(); count(dt);
  }
  // the ones that live here: shy, and curious when you stand still
  function residents(dt) {
    for (const h of homes) { const on = !h.off && H.sees.has(h.zone); if (on !== h.on) { h.on = on; h.a.show(on); } if (!on) continue; const d = dist(h.x, h.z), warm = H.warm[h.zone] > 0.5 && h.zone !== 'out'; h.shy = calm(h.shy, !warm && d < 3.4 && still < 1.4 ? 1 : 0, dt, 2.4); const a = T * 0.35 + h.i * 2, tx = h.hx + sin(a) * 0.8, tz = h.hz + cos(a * 0.8) * 0.8; h.x = calm(h.x, tx, dt, 1); h.z = calm(h.z, tz, dt, 1); h.yaw += wrap(face2(h.x, h.z) - h.yaw) * (1 - exp(-3 * dt)); const m = h.shy > 0.5 ? 'hide' : d < 3 ? (warm ? 'wave' : 'peek') : 'float'; if (m !== h.m) { h.m = m; h.a.play(h.lady && m !== 'wave' ? (m === 'hide' ? 'turnaway' : 'float') : m); if (m === 'hide' && !act && T > (h.said || 0) && sees(h.x, h.y + 1, h.z, 9)) { h.said = T + 20; say(h.a, 'haunt.b.shy', 1.8); } else if (m === 'wave' && T > (h.said || 0)) { h.said = T + 20; say(h.a, 'haunt.b.thanks', 2); } } h.a.fade(1 - 0.7 * h.shy); h.a.set(h.x, h.y + 0.12 * sin(T * 1.4 + h.i), h.z, h.yaw); h.a.mood(warm ? 'happy' : 'shy'); }
  }

  // ------------------------------------------------------------ the lens stays in the room
  const shot = createHouseLens({ C, cam, camera });
  const stopLens = ui.each(dt => {
    if (!H || gone) return; const U = look.U; if (U?.lamps) U.lamps.value[0].set(lan.x, lan.y + 0.1, lan.z, lan.power * 1.15 * (1 - 0.8 * (U.dark?.value || 0)));
    if (film) { filmCam(dt); return; } const inn = inside(); kIn = clamp(kIn + (inn ? 1 : -1) * dt / 0.5); const k = ease(kIn); cam.indoors = k; w.veil = k; w.hush = k; if (!inn && abs(camera.position.x) < 3.6) { const u = ease((3.6 - abs(camera.position.z - GATE.z)) / 1.8), y = camera.position.y; if (u > 0 && y > 2) { camera.position.y = lerp(y, 2, u); camera.updateMatrixWorld(); } } /* the lens goes under the roof of the gate, not through it */ if (busy === 'sit') { seated(dt); return; } if (k <= 0 || fighting) { seatMove = 1; return; } // a fight keeps its own picture
    shot.step(dt, k, me); frameSeat(dt);
  });
  function seated(dt) {
    sitT += dt;
    if (greeting < guests.length && sitT >= 0.7 + greeting * 2.3) {
      const i = greeting++, a = guests[i];
      a.play(i % 2 ? 'wave' : 'laugh', { once: true, then: () => a.play('sit') });
      say(a, ['haunt.b.eat', 'haunt.b.thanks', 'haunt.b.sock', 'haunt.b.soup', 'haunt.b.boo', 'haunt.b.fan', 'haunt.b.hello'][i], 2.4);
    }
    const a = ease(sitT), sw = sin(T * 0.12) * 0.25;
    camera.position.set(-12.9, G + 2.1 + 0.25 * a, -12.0 + sw * 0.6); camera.lookAt(-6.9, G + 0.85, -12.7); frameSeat(dt);
  }

  return {
    get wish() { if (S.soft === null || !H) return null; if (S.lit.length < RU.COUNT) return { key: 'ht.goal', text: ['haunt.five'], icon: 'lantern', soft: true }; return S.sat ? null : { key: 'ht.table', text: ['haunt.table'], icon: 'lantern', x: -5.9, y: G, z: -12.7 }; }, // the one line at the top
    get inside() { return 0.01; }, // you carry the lantern of this house everywhere, also in the garden: so no second one (echo/night.js), no name label and no great dragon low over the roof. Hardly more than 0: you walk as fast as outside
    get lair() { return X.parts?.rose?.conductor?.parts.boss?.lair ?? null; }, stands: (id, full) => (X.store ? standsAt(id, full, X.store.state, X.store.now()) : full), // THE UNINVITED: she is there only while the story says so (rose/boss.js)
    get near() { return near; }, get busy() { return !!busy; }, get view() { return view; }, get act() { return act; }, get time() { return T; }, get house() { return H; }, get folk() { return F; }, get state() { return S; }, fear, HERE,
    update(dt, r) { real = r; if (!H || !F || gone || !L.lamp) return; step(min(0.1, dt)); if (S.soft === null && !asked && !busy && !film && zone() === 'out' && me.z < 32 && me.z > 20) { asked = true; ask(); } },
    pose(at, x) { if (busy === 'sit') { const s = SEATS[0]; at.x = s.x; at.y = s.y + 0.03; at.z = s.z; at.yaw = s.yaw; at.vx = at.vy = at.vz = 0; at.moving = false; if (x) Object.assign(x, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, anim: 'sit' }); onChair = x; } else if (onChair) { onChair.anim = null; onChair = null; } }, hands() { }, stop() { if (busy === 'sit') up(); if (sheetOpen) { sheetOpen.remove(); sheetOpen = null; busy = ''; } }, first: () => ready, where: n => { const q = HERE[n] || HERE.gate; return { x: q[0], y: q[1], z: q[2], yaw: q[3] }; },
    // for the tests and the pictures
    fright(id, p) { end(); if (id === 'door') H.doors.secret.stay = false; const q = p || can(id); if (!q) return false; start(id, q); return true; }, light(id) { const c = CANDLES.find(q => q.id === id); if (c) light(c); }, set soft(v) { S.soft = v; keep(); }, sit, ask, set lit(l) { S.lit = l.slice(); keep(); feast(l.length >= RU.COUNT); },
    dispose() { gone = true; if (onChair) onChair.anim = null; stopLens?.(); cam.indoors = 0; w.veil = 0; w.hush = 0; w.lampsOf(); css.remove(); root.remove(); H?.dispose(); F?.dispose(); },
  };
}

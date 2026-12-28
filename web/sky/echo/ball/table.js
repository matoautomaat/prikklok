// TABLE TENNIS in the garden of the restaurant: what you see, hear and touch. The rules are in pong.js, the swing in swing.js, the bodies in pong_body.js.
//   const T = createTable(env)      env: what resto_play.js has at hand (see there)
//   T.act      one of its acts: go, tick, end, view, body      T.mate(F, V, dt)  a friend who stands at the table      T.offer(end)  what the button there says
// You see yourself in front, whichever end you stand at. Everything of the match is in your own view (x to the right, f away from you); put() makes metres of the site of it.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { pose } from '../dance_body.js';
import { createSwing } from './swing.js';
import { HOME, TABLE, createMatch, pack } from './pong.js';
import { createOnlook } from './onlook.js';
import { agree, createDuo, first } from './duo.js';
import { createStance, strokeKind, wear } from './pong_body.js';
import { createButtons } from './buttons.js';
import { createFire } from './fire.js';
import { createSign } from './sign.js';
import { HUE, PREP, edge, kindOf } from './moment.js';
const { sin, cos, abs, min, max, PI, hypot, round, sqrt } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const WHO = ['easy', 'good', 'master'], KEY = 'sky.pong'; const MINE = '#ffb52e', THEIRS = '#4fb4ff', TAIL = 16, PLACE = { easy: 0.8, good: 0.3, master: 0, friend: 0.3 };
const CSS = `.pp{position:absolute;inset:0;pointer-events:none;font:700 17px/1 system-ui,"PingFang SC","Noto Sans SC",sans-serif;color:#fff}
.pp-f{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 55% 45%,#fffdf0 0,#ffe9b0 55%,rgba(255,214,130,.5) 100%)}
.pp-n{position:absolute;top:calc(env(safe-area-inset-top,0px) + 12px);display:flex;align-items:center;gap:8px;padding:5px 12px 5px 6px;border-radius:20px;background:rgba(28,34,38,.5)}.pp-n b{min-width:26px;height:26px;border-radius:13px;display:grid;place-items:center;color:#20262a;font-size:18px;font-variant-numeric:tabular-nums}.pp-n span{font-size:13px;font-weight:600;max-width:112px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-a{right:calc(50% + 6px)}.pp-a b{background:${MINE}}.pp-b{left:calc(50% + 6px);flex-direction:row-reverse;padding:5px 6px 5px 12px}.pp-b b{background:${THEIRS}}.pp-n.is-up b{animation:pp-up .5s ease-out}.pp-n i{width:6px;height:6px;border-radius:50%;background:#fff;opacity:0}.pp-n.is-on i{opacity:.95}
@keyframes pp-up{0%{transform:scale(1)}35%{transform:scale(1.7)}100%{transform:scale(1)}}
.pp-r{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);left:50%;transform:translateX(-50%);font-size:15px;opacity:0;text-shadow:0 1px 5px rgba(0,0,0,.55);transition:opacity .25s;font-variant-numeric:tabular-nums}.pp-r.is-on{opacity:.95}
.pp-t{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);padding:9px 16px;border-radius:20px;background:rgba(28,34,38,.72);color:#fff;font:600 15px/1.2 inherit;font-family:inherit;white-space:nowrap;opacity:0;transition:opacity .2s,background .06s,color .06s}.pp-t.is-on{opacity:1}.pp-t.is-now{background:${MINE};color:#2a2110}
.pp-m{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 62px);transform:translateX(-50%);display:flex;gap:8px;align-items:center;white-space:nowrap}.pp-m[hidden]{display:none}.pp-m button{pointer-events:auto;min-height:44px;padding:0 15px;border:0;border-radius:22px;background:rgba(28,34,38,.6);color:#fff;font:600 14px/1 inherit;font-family:inherit}.pp-m button.is-on{background:#fff4d6;color:#3a2f1c}.pp-m .pp-go{background:${MINE};color:#2a2110;font-size:16px;padding:0 22px}
.pp-c{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 56px);transform:translateX(-50%);font-size:26px;white-space:nowrap;opacity:0;text-shadow:0 2px 8px rgba(0,0,0,.7)}
.pp-m em{position:absolute;left:0;right:0;top:-24px;text-align:center;font-style:normal;font-size:13px;font-weight:600;text-shadow:0 1px 5px rgba(0,0,0,.8)}
.is-ran .sky-hint{display:none!important}
@media (orientation:landscape){.pp-c{left:26%;top:calc(env(safe-area-inset-top,0px) + 78px)}.pp-a{right:auto;left:calc(env(safe-area-inset-left,0px) + 16px)}.pp-b{left:auto;right:calc(env(safe-area-inset-right,0px) + 64px)}}
@media (orientation:portrait){.pp-c{top:calc(env(safe-area-inset-top,0px) + 108px)}.pp-t{bottom:calc(env(safe-area-inset-bottom,0px) + 50px);font-size:13px}.pp-m{left:12px;right:12px;transform:none;justify-content:center;bottom:calc(env(safe-area-inset-bottom,0px) + 252px);gap:6px}.pp-m button{flex:none;padding:0 min(2.4vw,12px);font-size:min(3.35vw,13px)}.pp-m .pp-go{font-size:min(3.9vw,15px);padding:0 min(3.6vw,18px)}}`;

export const behind = (f, wide, tall) => max(-7, f - (tall ? 2.3 + 0.9 * wide : 2.85)); // how far back the lens stands: never into the hedge behind your end
export function createTable(env) {
  const { P: PLAY, ahead, world, F, S, H, prop, hide, glow, buzz, burst, crowd, cam, w, ui, t, you, me, out, wrap, at, look } = env, win = globalThis, doc = win.document, root = ui.root; // without a page (a test) there is only the play itself: no glass, no finger
  const st = [createStance(), createStance()], Q = [0, 0, 0], view = { dist: 3, orbit: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.2, dist: 3, fov: 50, up: 0, look: 0, side: 0 }, ease: 7 }; let swing = null, bar = null, pads = null, fire = null, sign = null, mineDown = false, barLeft = 0, A = null, m = null, stop = 0, real = 0, tail = null, shade = null, mark = null, place = null, joy = [0, 0], joyN = 0, film = [], replay = null, clapped = 0, lastNow = 0, hinted = false, heldAt = 0, free_ = false;
  const saved = (() => { try { const o = JSON.parse(win.localStorage.getItem(KEY)); return WHO.includes(o?.foe) ? { foe: o.foe, row: o.row | 0, best: o.best | 0 } : null; } catch { return null; } })() || { foe: 'easy', row: 0, best: 0 }, keep = () => { try { win.localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* closed */ } };
  const put = (x, f) => ahead(Q, f, -x), spot = (x, f, h, o) => { const [a, b] = put(x, f); return world(a, h, b, o); }, V = {}, V2 = {}, V3 = {}, name = () => (A?.friend ? A.friend.name : t('pp.' + m.foe));

  // ---------------------------------------------------------------- the ball: its tail, its shadow, the ring where it came down
  function make() {
    if (tail) return; fire = createFire(w.scene); sign = createSign(w.scene); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TAIL * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TAIL * 8), 4).setUsage(THREE.DynamicDrawUsage)); const I = []; for (let i = 0; i < TAIL - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    const flat = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, ...o }); tail = new THREE.Mesh(g, flat({ vertexColors: true })); tail.frustumCulled = false; tail.renderOrder = 6; tail.p = [];
    shade = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14).rotateX(-PI / 2), flat({ color: '#10201c', opacity: 0.42 })); shade.renderOrder = 4; mark = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 28).rotateX(-PI / 2), flat({ color: '#fff4d6', opacity: 0 })); mark.renderOrder = 5; place = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 36).rotateX(-PI / 2), flat({ color: '#fff4d6', opacity: 0 })); place.renderOrder = 3; place.k = 0; for (const o of [tail, shade, mark, place]) { o.name = 'pong'; o.visible = false; if (o !== shade && o !== place) o.material.depthTest = false; o.userData.first = true; w.scene.add(o); }
  }
  // the bats and the ball that always lie on the table are put away while you play: they are part of the garden, so their points go into the table top for a while
  let away = null; function clear(on) {
    if (!on) { for (const [a, i, y] of away || []) { a.setY(i, y); a.needsUpdate = true; } away = null; return; } away = []; const [cx, cz, yaw] = PLAY.pingpong.at, v = new THREE.Vector3(), o = {};
    for (const n of ['garden:west', 'garden:east']) { const g = w.scene.getObjectByName(n), a = g?.geometry?.attributes.position; if (!a) continue; const inv = g.matrixWorld.clone().invert(); world(cx, 0.74, cz, o); const low = v.set(o.x, o.y, o.z).applyMatrix4(inv).y; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(g.matrixWorld); const q = env.site(v), dx = q.x - cx, dz = q.z - cz, f = dx * sin(yaw) + dz * cos(yaw), s = dx * cos(yaw) - dz * sin(yaw); if (q.y > 0.7605 && q.y < 0.83 && abs(f) < 1.3 && abs(f) > 0.05 && abs(s) < 0.72 && abs(s) > 0.05) { away.push([a, i, a.getY(i)]); a.setY(i, low); a.needsUpdate = true; } } }
  }
  // a weak phone: the isles in the distance are not drawn while you look at the ball
  // The film from the side looks along the hedges: what lies behind them (cliffs, water, the village) is not drawn meanwhile. Only on a light phone.
  const BEHIND = /^(cliff|water|fall|up|village things|push_grove|paint|alive|dragons:body)$/; let gone = null; function aside(on) { if (!on) { for (const [o, l] of gone || []) o.layers.mask = l; gone = null; } else if (!gone) { gone = []; const hide = o => { if (o.isMesh) { gone.push([o, o.layers.mask]); o.layers.mask = 0; } }; if (w.look?.tier === 'low') w.scene.traverse(o => { if (BEHIND.test(o.name)) hide(o); }); const [x, z, y] = PLAY.pingpong.at; for (const o of env.pack?.()?.list || []) { const p = o.B?.root?.position; if (!p || !env.site) continue; const q = env.site(p); if ((q.x - x) * cos(y) - (q.z - z) * sin(y) < 1) o.B.root.traverse(hide); } /* an animal of yours that still sits on the side of the lens */ } }
  // What drifts in the air near the table (petals, seeds, glow-worms, a butterfly, the little light that shows the way) looks like a second ball: it stays away while you play. Rain stays.
  let hushed = null; function hush(on) { if (on && (w.look?.U?.rain?.value || 0) > 0.05) on = false; if (on === !!hushed) return; if (!on) { for (const [o, l] of hushed) o.layers.mask = l; hushed = null; w.game = null; return; } hushed = []; w.scene.traverse(o => { if (o.name === 'drift' || o.name === 'air' || o.name === 'small light') { hushed.push([o, o.layers.mask]); o.layers.mask = 0; } }); const [x, z] = PLAY.pingpong.at, q = world(x, 0, z, {}); w.game = { x: q.x, z: q.z, r: 6 }; }
  // The garden (with the table in it) and the people are loaded each on their own: no match before the table stands there and the other one is at his end. He gets five seconds, then it begins all the same.
  const stands = () => { if (!env.part) return true; const g = env.part('garden'); return !!g && g.group?.visible !== false; }; let wait = 0;
  function ready(dt) { if (!stands()) return false; if (A.friend || !crowd?.rival || !A.o || A.o.here) { wait = 0; return true; } return (wait += dt) > 5; }
  // your own animals sit down beside the table and look on, as they do while you sing (pack.js watch): never between you and the ball
  const end_ = () => (cos(Q[2] - PLAY.pingpong.at[2]) > 0 ? 1 : -1); // 1: this end of the table, -1: the far end
  let herd = null; function sit(on) { if (!on) { if (herd) { herd.nav.song = null; herd.calm?.(false); } herd = null; return; } const P = env.pack?.(); if (herd || !P?.nav || P.nav.quiet) return; herd = P; const [x, z, y] = PLAY.pingpong.at, c = world(x, 0, z, {}), yaw = Q[2]; P.nav.song = { x: c.x, y: c.y, z: c.z, good: (px, pz) => { V3.x = px; V3.y = 0; V3.z = pz; const q = env.site(V3), dx = q.x - x, dz = q.z - z; return dx * cos(y) - dz * sin(y) > 1.9 /* where the guests watch: the other side is for the lens */ && dx * sin(yaw) + dz * cos(yaw) > -1.95; } }; P.calm?.(true); }
  let far = null; function calm(on) { if (!on) { for (const o of far || []) if (!o.parent) w.scene.add(o); far = null; } else if (!far && w.look?.tier === 'low') { far = w.scene.children.filter(o => /^(far_|homeshell)/.test(o.name)); for (const o of far) o.removeFromParent(); } }

  // your own body is see-through while it would hide the ball: its cloth can do that during the match (made ready when you step up, so nothing stutters later)
  let ghosts = null, thin = 1; function ghost(on) { if (!on) { for (const m of ghosts || []) { m.transparent = false; m.opacity = 1; m.needsUpdate = true; } ghosts = null; return; } if (ghosts || !you?.root?.traverse) return; ghosts = []; thin = 1; you.root.traverse(o => { if (o.isMesh && o.visible && o.name !== 'line') for (const m of [o.material].flat()) if (!m.transparent && !ghosts.includes(m) && m !== prop('bat').material) { m.transparent = true; m.needsUpdate = true; ghosts.push(m); } }); }
  const E = new THREE.Vector3(), before = (x, f, h) => { const o = spot(x, f, h, V2); E.set(o.x, o.y, o.z).project(w.camera); return E; };
  function veil(dt) { let k = 1; if (!replay && m.phase === 'fly' && m.ball.on) { const q = m.men[0], a = before(m.ball.x, m.ball.f, m.ball.h), x = a.x, y = a.y, b = before(q.x, q.f, 1.45), bx = b.x, by = b.y, c = before(q.x + 0.42, q.f, 1); if (abs(x - bx) < abs(c.x - bx) && y < by + 0.12 && m.ball.f > q.f) k = 0.34; } thin += (k - thin) * (1 - Math.exp(-dt * (k < thin ? 16 : 7))); for (const m of ghosts || []) m.opacity = thin; }

  const burns = () => m.smash && m.ball.on && (m.phase === 'fly' || m.phase === 'point' && m.ph < 0.25);
  const hot = () => (m?.s ? clamp((0.52 - m.s.T) / 0.16) : 0);
  function drawTail(x, y, z, k, kind, flame) { // k: how strongly
    const l = tail.p; l.unshift([x, y, z, k]); if (l.length > TAIL) l.pop(); const pos = tail.geometry.attributes.position, col = tail.geometry.attributes.color, c = tailC.set(HUE[flame ? 'fire' : kind]), e = w.camera.position; let any = false;
    for (let i = 0; i < TAIL; i++) { const a = l[min(i, l.length - 1)], b = l[min(i + 1, l.length - 1)], dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], ex = e.x - a[0], ey = e.y - a[1], ez = e.z - a[2]; let nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex; const n = hypot(nx, ny, nz) || 1, r = (flame ? 0.085 : kind === 'flat' ? 0.044 : 0.074) * (1 - i / TAIL) / n; nx *= r; ny *= r; nz *= r; pos.setXYZ(i * 2, a[0] + nx, a[1] + ny, a[2] + nz); pos.setXYZ(i * 2 + 1, a[0] - nx, a[1] - ny, a[2] - nz); const v = i >= l.length ? 0 : a[3] * (1 - i / TAIL) ** 1.4 * 0.85; any ||= v > 0.02; for (const q of [0, 1]) col.setXYZW(i * 2 + q, c.r, c.g, c.b, v); }
    pos.needsUpdate = col.needsUpdate = true; tail.visible = any;
  }
  const tailC = new THREE.Color();

  // ---------------------------------------------------------------- the glass: score, rally, who you play
  function glass() {
    if (!ui.layer) return;
    if (!doc.getElementById('pp-css')) { const e = doc.createElement('style'); e.id = 'pp-css'; e.textContent = CSS; doc.head.append(e); } bar = ui.layer('pp'); bar.innerHTML = `<div class="pp-f"></div><div class="pp-n pp-a"><b>0</b><span></span><i></i></div><div class="pp-n pp-b"><b>0</b><span></span><i></i></div><div class="pp-r"></div><div class="pp-t"></div><div class="pp-c"></div><div class="pp-m" hidden></div>`;
    pads = createButtons(bar, t, doc); root?.classList.add('is-pong'); bar.querySelector('.pp-m').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) again(); else if (b.dataset.foe) other(b.dataset.foe); });
  }
  function loud(text, big = 0) { const e = bar && el('pp-c'); if (!e) return; e.textContent = text; e.style.fontSize = `${26 + big}px`; e.animate?.([{ opacity: 0, transform: 'translateX(-50%) scale(.5)' }, { opacity: 1, transform: 'translateX(-50%) scale(1.15)', offset: 0.15 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: 0.7 }, { opacity: 0, transform: 'translateX(-50%) scale(1)' }], { duration: 1000 }); }
  const flash = () => { const e = bar && el('pp-f'); e?.animate?.([{ opacity: 0.34 }, { opacity: 0 }], { duration: 170, easing: 'ease-out' }); }; let shake = 0, slow = 0;
  const el = k => bar.querySelector('.' + k);
  function score(up = -1) { if (!bar) return; const a = el('pp-a'), b = el('pp-b'); [a, b].forEach((e, i) => { e.firstChild.textContent = m.score[i]; e.classList.remove('is-up'); if (up === i) { void e.offsetWidth; e.classList.add('is-up'); } }); a.children[1].textContent = t('pp.you'); b.children[1].textContent = name(); turns(); }
  const turns = () => { if (!bar) return; el('pp-a').classList.toggle('is-on', m.phase === 'serve' && m.server === 0); el('pp-b').classList.toggle('is-on', m.phase === 'serve' && m.server === 1); };
  // one line until you have struck three balls: first that it is your serve, then when to swipe. It lights up the moment the ball is there
  // the buttons and the bar: each says once what it is for (buttons.js)
  const off_ = () => m.best && hypot(m.best.x - m.men[0].x, m.best.f - m.men[0].f) > 0.45 && m.due > 0.16;
  function thumb(dt) { if (!pads) return; barLeft = m.bar.on && !m.tossing ? 0.4 : barLeft - dt; const b = !replay && barLeft > 0 ? m.bar : null, mine = m.phase === 'fly' && m.to === 0 && !replay; pads.press(swing?.spot === 'smash' ? 'smash' : swing?.spot ? 'hit' : ''); pads.show({ cool: m.cool[0], bar: b, alarm: mine && !!m.smash, busy: m.rest > 0, hint: b && !m.tossing ? 'bar' : !mine || off_() ? '' : pads.known.hit && m.cool[0] <= 0 && !m.s.smash ? 'smash' : 'hit' }); }
  let struck = 0; function tip() { if (!bar) return; const e = el('pp-t'), on = struck < 3 && !replay && m.phase === 'fly' && m.to === 0 && !!off_(), k = 'pp.walk'; e.classList.toggle('is-on', on); e.classList.toggle('is-now', false); if (on && e.dataset.k !== k) { e.dataset.k = k; e.textContent = t(k); } }
  function menu(k) { if (!bar) return; const e = el('pp-m'); if (e.dataset.k === k) return; e.dataset.k = k; e.hidden = !k; if (!k) return; const l = A.friend ? '' : WHO.map(q => `<button type="button" data-foe="${q}" class="${q === m.foe ? 'is-on' : ''}">${t('pp.' + q)}</button>`).join(''); e.innerHTML = (k === 'end' ? `<button type="button" class="pp-go" data-go="1">${t('pp.again')}</button>` : '') + l + (A.friend ? '' : `<em>${t('pp.' + m.foe + '.is')}</em>`); }

  // ---------------------------------------------------------------- a friend at the other end (duo.js)
  function watched() { const [x, z] = PLAY.pingpong.at, o = world(x, 0, z, V3); return !!line?.list?.().some(q => { const F = line.who?.(q.id); return F?.x != null && hypot(F.x - o.x, F.z - o.z) < 26; }); }
  let line = null, deaf = null; const duo = createDuo({ me: () => line?.me || '', send: q => line?.send(q), watched }), on = duo.on, tellAll = () => duo.now(A.g, m.score);
  const games = { join(q) { deaf?.(); deaf = null; line = q; if (q) deaf = q.hear((P, o) => duo.hear(P, o)); } };
  const sync = (s, g) => { if (g > A.g) next(g); if (agree(m, s, g, A.g, duo.mine)) { score(); tellAll(); } }, next = g => { A.g = g; m.again(first(duo.mine, g)); m.pause = longOne = false; replay = null; film = []; joy = [0, 0]; score(); menu(''); swing?.clear(); tellAll(); };
  on.here = o => { A.friend = o; A.g = 0; start('friend', first(duo.mine, 0)); tellAll(); st[1] = createStance(); crowd?.rival?.(false); ui.say(t('pp.here', { n: o.name }), { icon: 'bat', ms: 3000 }); };
  on.away = o => { A.friend = null; const s = m.score.slice(), end = m.phase === 'end'; ask(saved.foe); start(saved.foe); if (!end) { m.score[0] = s[0]; m.score[1] = s[1]; score(); } ui.say(t('pp.away', { n: o.name, m: t('pp.' + saved.foe) }), { icon: 'bat', ms: 3000 }); };
  on.move = e => { Q[2] = wrap(PLAY.pingpong.at[2] + (e ? PI : 0)); lens(true); cam?.glide?.(0.6); };
  on.walk = (x, f) => { if (m) m.see(x, f); }; on.word = q => sync(q.s, q.g); on.miss = (s, g) => { if (g !== A.g) return; for (const e of (m.miss(), m.step(0))) told(e); sync(s, g); };
  on.hit = (q, s, g) => { if (g > A.g) next(g); if (replay) { replay = null; cut = 2; for (const o of st) o.reset(); } m.pause = false; if (m.hear(q)) for (const e of m.step(0)) told(e); };
  const posts = new Map(); // how you see who stands there: your friend as the play knows him, somebody else simply ready to play
  function mate(F, V, dt) {
    const o = duo.ends.find(q => q?.id === F.P.id); let p = posts.get(F.P.id); if (!o) { if (p) { p.bat?.removeFromParent(); if (F.c?.umb) F.c.umb.visible = true; if (V.body === p.body) V.body = undefined; F.pal = null; posts.delete(F.P.id); } return; }
    if (!p) { const s = createStance(); posts.set(F.P.id, p = { s, q: { x: 0.2, f: HOME, side: 1, prep: 0, u: 9, mood: 0, wait: true }, bat: null, body: c => { p.bat ||= prop('bat').clone(); pose(c, '', 0, 1, p.s.P); hold(c, p.s, p.bat); if (c.umb) c.umb.visible = false; } }); }
    const you_ = A?.friend?.id === o.id && m, q = you_ ? (replay ? replay.now[1] : seen[1]) : !A && onlook.m ? shown[o.end === onlook.end ? 0 : 1] : p.q; if (q.x === undefined) return; p.s.step(q, max(dt, 1e-3), real); const yaw = PLAY.pingpong.at[2] + (o.end ? PI : 0), [a, b] = ahead([PLAY.pingpong.at[0], PLAY.pingpong.at[1], yaw], q.f, -q.x), w0 = world(a, 0, b, V2);
    V.put = [w0.x, w0.y, w0.z]; { const [c, d] = ahead([PLAY.pingpong.at[0], PLAY.pingpong.at[1], yaw], HOME - 0.3, cos(yaw - PLAY.pingpong.at[2]) > 0 ? 1.95 : -1.95), z = world(c, 0, d, V3); F.pal = [z.x, z.y, z.z]; } // his animal waits beside him, not before your eyes, and on the side of the guests
    V.yaw = wrap(yaw + at.yaw); V.anim = 'idle'; V.body = p.body; V.look = undefined; V.face = q.mood > 0 ? 'happy' : q.mood < 0 ? 'sad' : undefined;
  }

  // ---------------------------------------------------------------- you only look on: the match as you hear it (onlook.js), with the ball, both bodies and the one of the restaurant
  const onlook = createOnlook(), shown = [{}, {}]; let ball = null, match = null, foe = null; on.look = (e, q) => { if (!A && stands()) onlook.hear(e, q, !!(duo.ends[0] && duo.ends[1])); };
  function unwatch() { if (!match) return; match = null; onlook.stop(); clear(false); if (foe) { foe = null; crowd?.rival?.(false); } for (const o of [ball, tail, shade, mark]) if (o) o.visible = false; fire?.update(9, null); tail.p.length = 0; tail.material.depthTest = mark.material.depthTest = false; fire?.hides(false); }
  function watch(dt) {
    if (A || !duo.ends[0] && !duo.ends[1] || !onlook.m) { onlook.stop(); return unwatch(); } const l = onlook.update(dt), M = onlook.m, q = PLAY.pingpong.at, spot_ = { x: q[0], z: q[1] }; real += dt; Q[0] = q[0]; Q[1] = q[1]; Q[2] = wrap(q[2] + (onlook.end ? PI : 0));
    if (match !== M) { if (!match) { make(); clear(true); ball ||= (() => { const o = prop('pong').clone(); hide('pong'); o.traverse(n => { if (n.material) { n.material = n.material.clone(); n.material.depthTest = true; } }); o.scale.setScalar(2.2); w.scene.add(o); return o; })(); tail.material.depthTest = mark.material.depthTest = true; fire.hides(true); } match = M; tail.p.length = 0; joy = [0, 0]; for (const i of [0, 1]) shown[i] = {}; }
    if (!onlook.two && onlook.foe) { const who = WHO[onlook.foe - 1]; if (foe?.who !== who || foe.end !== onlook.end) { const [x, z] = put(0, 1.98); foe = { x, y: 0, z, yaw: wrap(Q[2] + PI), who, end: onlook.end, drive }; st[1] = createStance(who === 'master'); crowd?.rival?.(true, foe); } } else if (foe) { foe = null; crowd?.rival?.(false); }
    const B = M.ball, [bx, bz] = put(B.x, B.f), here = [bx, B.h, bz]; for (const e of l) {
      if (e.e === 'hit') { const o = shown[e.who]; o.hit = 0; o.kind = e.smash ? 'sm' : o.kind || 'fh'; joy = [0, 0]; S.play(e.smash ? 'smash' : 'pong', spot_, { at: here, pitch: 1 + e.power * 0.1, vol: 0.5 }); if (e.smash) S.play('blaze', spot_, { at: here, vol: 0.6 }); }
      else if (e.e === 'bounce') { S.play('tock', spot_, { at: here, vol: 0.5 }); mark.k = 1; mark.who = M.striker; world(bx, TABLE.h + 0.006, bz, mark.position); } else if (e.e === 'net') S.play('tnet', spot_, { at: here, vol: 0.6 }); else if (e.e === 'point') { joyN = (Math.random() * 3) | 0; joy = e.who ? [-1, 1] : [1, -1]; }
    }
    lookAt(0, dt, M, shown); lookAt(1, dt, M, shown); ball.visible = B.on; world(bx, B.h, bz, ball.position); const inside = abs(B.x) < TABLE.wide && abs(B.f) < TABLE.half; shade.visible = B.on; world(bx, inside ? TABLE.h + 0.004 : 0.03, bz, shade.position); shade.scale.setScalar(1 + clamp((B.h - 0.8) * 1.2));
    fire.update(dt, B.on && M.smash && M.phase === 'fly' ? ball.position : null); drawTail(ball.position.x, ball.position.y, ball.position.z, B.on && M.phase === 'fly' ? 0.6 : 0, kindOf(M.s), M.smash); mark.k = max(0, (mark.k || 0) - dt * 3); mark.visible = mark.k > 0.02; mark.scale.setScalar(0.03 + 0.1 * (1 - mark.k)); mark.material.opacity = mark.k * 0.8; mark.material.color.set(mark.who ? THEIRS : MINE);
  }

  // ---------------------------------------------------------------- somebody on the other side
  function ask(foe) { const [x, z] = put(0, -(-1.98)); if (A.friend) return crowd?.rival?.(false); A.o = { x, y: 0, z, yaw: wrap(Q[2] + PI), who: foe, drive: drive }; st[1] = createStance(foe === 'master'); crowd?.rival?.(true, A.o); }
  function start(foe, first = 0) { m = createMatch({ foe, first }); longOne = false; film = []; replay = null; joy = [0, 0]; score(); menu(''); }
  function other(foe) { if (foe !== m.foe) { saved.foe = foe; saved.row = 0; keep(); ask(foe); start(foe); menu('new'); } else if (m.phase === 'end') again(); swing?.clear(); }
  function again() { if (m.phase !== 'end') return; if (A.friend) { next(A.g + 1); return duo.again(A.g); } m.again(); longOne = false; film = []; joy = [0, 0]; score(); menu(''); swing?.clear(); }

  // what a stance needs to know about somebody, in his own view
  const seen = [{}, {}];
  function lookAt(i, dt, m, seen) { // m, seen: the match you play, or the one you look at
    const q = m.men[i], o = seen[i], L = m.L, fly = m.phase === 'fly'; o.x = q.x; o.f = q.f; o.vx = q.vx; o.vf = q.vf; o.aim = q.aim; o.mood = 0; o.wait = m.phase === 'serve' && m.server !== i; o.toss = null; o.hit = (o.hit ?? 9) + dt;
    if (fly && m.to === i && L.meet && !m.lost) { const w = m.reach(i), late = m.ph > w.t, mx = late ? m.ball.x * (i ? -1 : 1) : w.x, before = m.ph - (i === 0 && m.held ? max(w.t, m.held.at + PREP) : w.t), held = i === 0 && !m.look ? !!m.held : before > -0.13, h = late ? m.ball.h : w.h; o.kind = strokeKind(h, w.side, i ? h > 1.2 : !!m.held?.s.smash && m.cool[0] <= 0 && !m.s.smash); o.ball = [clamp(q.x - mx, -1, 1), clamp(h, 0.35, 1.75), clamp((late ? m.ball.f * (i ? -1 : 1) : w.f) - q.f, 0.2, 0.75)]; o.prep = soft((before + 0.62) / 0.3) * (i || m.look || swing?.held || before > -0.5 ? 1 : 0.6); o.u = held && before > -0.12 ? min(0, before) : -9; o.dive = q.dive; }
    else if (o.hit < 0.6) { o.u = o.hit; o.prep = 0; } else { o.u = 9; o.prep = 0; o.dive = 0; }
    if (o.air > 0) { o.air -= dt; o.u = 0.34 - o.air - 0.1; }
    if (m.phase === 'serve' && m.server === i) { o.toss = m.tossing ? m.tossing.t / 0.36 : 0; o.ball = [-(0.2 - q.x), 1.03, 0.36]; o.kind = 'fh'; }
    if (joy[i] && (m.phase === 'point' || m.phase === 'end') && m.ph > 0.18) { o.mood = joy[i]; o.moodT = m.phase === 'end' ? (o.moodT || 0) + dt : m.ph - 0.18; o.n = joyN + i; }
    return o;
  }
  function drive(P, dt, X) { // the one from the restaurant: in his own view he stands at the other end
    const M = A ? m : onlook.m; if (!M) return; const q = !A ? shown[1] : replay ? replay.now[1] : seen[1]; if (q.x === undefined) return; const [x, z] = put(-q.x, -q.f); P.x = x; P.z = z; P.yaw = wrap(Q[2] + PI); st[1].step(q, dt, real); const b = A && replay ? replay.ball : M.ball, [bx, bz] = put(b.x, b.f); wear(st[1], P, X.G, { calm: X.calm, smile: X.smile, mood: q.mood, eyes: B => (q.mood ? X.eyesMe(B) : X.eyesAt(B, bx, b.h, bz, 0.9)) });
  }

  // ---------------------------------------------------------------- what happened, for eye, ear and hand
  function told(e) {
    const s = A.s, B = m.ball, at_ = (x, f, h) => { const [a, b] = put(x, f); return [a, h, b]; }, here = () => at_(B.x, B.f, B.h);
    if (e.e === 'toss') return; if (e.e === 'brake') { const [x, z] = put(m.men[0].x + clamp(m.men[0].vx, -1, 1) * 0.2, m.men[0].f); burst('dust', x, 0.02, z, { n: 4, scale: 0.8, floor: 'grass' }); return; }
    if (e.e === 'bar') { pads?.done('bar'); if (e.grade !== 'yellow') pads?.word(e.grade); if (e.grade === 'green') { S.play('sweet', s, { at: here(), vol: 0.7, pitch: 1.12 }); buzz(18); } return; }
    if (e.e === 'swing') { heldAt = 1; return; }
    if (e.e === 'hit') {
      if (A.friend && e.who === 0) duo.hit(e.word); else if (!A.friend) duo.show(pack(m.s, m.n), WHO.indexOf(m.foe) + 1, e.who === 1); // who looks on sees it too
      const o = seen[e.who], big = e.smash, p = here(); o.hit = 0; o.air = 0; swing?.hint(false); hinted = true; if (e.who) o.kind ||= 'fh'; else if (big) o.kind = 'sm'; o.dive = m.men[e.who].dive; S.play(big ? 'smash' : 'pong', s, { at: p, pitch: (e.who ? 0.93 : 1) + e.power * 0.14 + (e.spin > 0.3 ? 0.05 : e.spin < -0.25 ? -0.12 : 0), vol: 0.75 + e.power * 0.5 }); if (o.dive > 0.7) { const [x, z] = put((e.who ? -1 : 1) * (o.x + 0.2 * m.men[e.who].side), (e.who ? -1 : 1) * o.f); burst('dust', x, 0.02, z, { n: 5, floor: 'grass' }); }
      if (big) { S.play('blaze', s, { at: p, vol: 1 }); } if (e.ace) { burst('glow', ...p, { scale: 0.4 }); if (e.who) S.play('sweet', s, { at: p, vol: 0.5 }); } if (e.back) { const q = m.men[e.who], k = e.who ? -1 : 1, [x, z] = put(k * q.x, k * (q.f + 0.1)); burst('dust', x, 0.02, z, { n: 7, floor: 'grass' }); if (!e.who) { shake = max(shake, 0.6); buzz(22); } }
      if (e.who === 0) { if (!e.serve) { if (!big && m.last?.k !== 'good') pads?.word(m.last?.k === 'perfect' ? 'exact' : m.last?.k); struck++; pads?.done(big ? 'smash' : 'hit'); } if (e.k === 'perfect' || big) { stop = 0.04; glow(1); burst('glow', ...p, { scale: big ? 0.5 : 0.22 }); buzz(big ? 26 : 16); } else buzz(e.k === 'good' ? 10 : 6); if (e.k === 'perfect') S.play('sweet', s, { at: p, vol: 0.5, pitch: 1 + min(12, m.rally) * 0.03 }); if (big) { burst('stars', ...p, { n: 7, scale: 0.6 }); stop = 0.05; slow = A.friend ? 0 : 0.26; shake = 1; flash(); S.play('oh', s, { at: [p[0], 1.4, p[2]], vol: 0.8 }); } } else if (big) { stop = 0.03; shake = 0.7; burst('glow', ...p, { scale: 0.5 }); }
      const r = bar ? el('pp-r') : { classList: { toggle() {} } }; r.textContent = m.rally > 3 ? t('pp.rally', { n: m.rally }) : ''; r.classList.toggle('is-on', m.rally > 3); if (m.rally >= 6 && m.rally % 2 === 0) loud(`${m.rally}`, min(26, m.rally)); if (m.rally >= 10 && m.rally % 5 === 0) { S.play('claps', s, { vol: 0.45 }); crowd?.clap?.(1.2); } if (m.rally >= 8 && m.rally % 4 === 0) people(true); if (e.smash && e.who === 0) crowd?.clap?.(1.2); menu(''); turns(); return;
    }
    if (e.e === 'bounce') { const f = e.f ?? 0, x = e.who === 0 && !e.own || e.own && e.who === 1 ? -e.x : e.x; S.play('tock', s, { at: here(), vol: 0.8 }); if (!e.own && edge(m.s)) { loud(t('pp.edge')); S.play('tock', s, { at: here(), vol: 1, pitch: 1.6 }); S.play('oh', s, { vol: 0.5 }); } mark.k = 1; mark.who = m.striker; const [a, b] = put(B.x, B.f); world(a, TABLE.h + 0.006, b, mark.position); return; }
    if (e.e === 'net') return S.play('tnet', s, { at: here() }); if (e.e === 'grass') return S.play('soft', s, { at: here(), vol: 0.7 });
    if (e.e === 'miss' && A.friend) { A.missed = true; return; }
    if (e.e === 'air') { seen[e.who].air = 0.34; if (!e.again) { S.play('whiff', s, { vol: 0.5 }); if (e.who === 0 && m.phase === 'fly' && m.to === 0) pads?.word(e.far ? 'far' : 'soon'); } return; } if (e.e === 'miss') { seen[0].air = 0; return; }
    if (e.e === 'point') { if (!A.friend && (e.why === 'miss' || e.why === 'far')) duo.show(null, WHO.indexOf(m.foe) + 1, e.who === 0); tellAll(); if (A.missed) { A.missed = false; duo.miss(); } joyN = (Math.random() * 3) | 0; joy = e.who ? [-1, 1] : [1, -1]; score(e.who); if (!e.end && max(...m.score) >= 6 && m.score[0] !== m.score[1]) loud(t('pp.point')); S.play(e.who ? 'soft' : 'good', s, { n: m.score[0] }); if (e.big || e.rally > 7 || e.end) { S.play('claps', s, { vol: 0.8 }); crowd?.clap?.(2.4); } if (bar) { const r = el('pp-r'), two = e.short && e.why === 'miss'; if (two) r.textContent = t('pp.twice'); r.classList.toggle('is-on', two); } if (e.end || e.rally >= 24 && !longOne) { m.pause = true; if (!e.end) longOne = true; } /* once more only for the last point, and for one very long rally in a match */ if (e.who === 0) buzz(14); return; }
    if (e.e === 'end') { const won = e.who === 0; if (!A.friend) { saved.row = won ? saved.row + 1 : 0; saved.best = max(saved.best, saved.row); keep(); } if (won) { const [x, z] = put(m.men[0].x, -1.6); burst('petals', x, 2, z, { n: 22 }); S.play('yum', s); } ui.say(won ? (saved.row > 1 && !A.friend ? t('pp.row', { n: saved.row }) : t('pp.won')) : t('pp.lost', { n: name() }), { icon: won ? 'heart' : 'bat', ms: 2600 }); seen[0].moodT = seen[1].moodT = 0; menu('end'); }
  }
  let longOne = false, cut = 0, watching = false; function people(on) { if (on === watching) return; watching = on; if (!on) return crowd?.look_on?.(null); const l = [[-1.8, 0.75], [-1.95, -0.25], [-2.2, 1.7], [-2.5, 0.3]] /* all on one side: the other side is where the lens stands for the replay */.map(([x, f]) => { const [a, b] = put(x * end_(), f); return [a, b, Math.atan2(PLAY.pingpong.at[0] - a, PLAY.pingpong.at[1] - b)]; }); crowd?.look_on?.(l); }

  // ---------------------------------------------------------------- once more, from the side: only the last point and one very long rally
  const copy = o => ({ ...o, ball: o.ball?.slice() }); let filmT = 0;
  function record(dt) { if ((filmT += dt) < 1 / 40) return; filmT = 0; film.push({ t: m.t, b: { x: m.ball.x, f: m.ball.f, h: m.ball.h, on: m.ball.on }, m: [copy(seen[0]), copy(seen[1])], who: m.striker, k: hot(), kind: kindOf(m.s), fire: burns() }); if (film.length > 110) film.shift(); }
  function again_(dt) { // -> true as long as it runs
    if (!replay) { if (!m.pause || m.ph < 0.75) return false; const end = film.length ? film.at(-1).t - 0.45 : 0, l = film.filter(q => q.t > end - 1.75 && q.t < end); if (l.length < 12) { m.pause = false; return false; } replay = { l, t: l[0].t, i: 0, end, now: l[0].m, ball: l[0].b }; tail.p.length = 0; cut = 2; swing?.clear(); }
    replay.t += dt * (replay.t > replay.end - 0.9 ? 0.5 : 0.85); const l = replay.l; while (replay.i < l.length - 2 && l[replay.i + 1].t < replay.t) replay.i++; const a = l[replay.i], b = l[replay.i + 1], k = clamp((replay.t - a.t) / max(1e-3, b.t - a.t)); replay.now = a.m.map((q, i) => ({ ...q, x: mix(q.x, b.m[i].x, k), u: abs(b.m[i].u - q.u) < 0.3 ? mix(q.u, b.m[i].u, k) : q.u })); replay.ball = { x: mix(a.b.x, b.b.x, k), f: mix(a.b.f, b.b.f, k), h: mix(a.b.h, b.b.h, k), on: a.b.on }; replay.kind = a.kind; replay.fire = a.fire; replay.k = max(0.5, a.k);
    if (replay.t >= replay.end || swing?.read() || H.tap) { replay = null; m.pause = false; tail.p.length = 0; cut = 2; for (const s of st) s.reset(); } return !!replay;
  }

  // ---------------------------------------------------------------- the lens: low behind your shoulder, a little beside you; once more: from the side
  function lens(first) {
    aside(!!replay); const o = view.orbit, tall = (w.camera.aspect || 1) < 0.85, x = m.men[0].x; if (replay) { const [a, b] = put(0, (tall ? 0.45 : 0.1) * end_()), k = wrap(PLAY.pingpong.at[2] + (tall ? PI - 0.76 : PI / 2 + 0.22) + at.yaw); /* one free corner of the lawn, for both ends of the table: no tree, nobody who watches and no pet stands there */ world(a, 0.95, b, o); o.yaw = k; o.pitch = tall ? 0.2 : 0.13; o.dist = tall ? 6.8 : 4.7; o.fov = tall ? 68 : 46; o.side = 0; view.ease = cut-- > 0 ? 400 : 9; return; }
    const f = m.men[0].f, wide = abs(x) / 2.2, ex = x * 0.94 - (tall ? 0.1 : 0.42), ef = behind(f, wide, tall), eye = (tall ? 2.05 : 2.3) + 0.12 * wide, ax = x * 0.3, af = tall ? 0.25 : 0.45, aim = tall ? 0.7 : 0.3; // the eye low and close behind you, and it goes with you; it looks at the far half, so the table stands askew when you are wide
    let dx = ax - ex, df = af - ef; const l = hypot(dx, df); if (tall) { const h = Math.atan2(x - ex, f - ef), v = min(h + 0.13, max(h - 0.13, Math.atan2(dx, df))); dx = sin(v) * l; df = cos(v) * l; } /* a narrow picture: it never turns so far to the table that you fall out of it */ o.yaw = wrap(Q[2] + at.yaw - Math.atan2(dx, df)); o.pitch = Math.atan2(eye - aim, l); o.dist = 2.4; { const k = 2.4 * cos(o.pitch) / l, [a, b] = put(ex + dx * k, ef + df * k); world(a, eye - 2.4 * sin(o.pitch), b, o); } o.up = 0; o.fov = tall ? 64 : 47; o.look = 0; if (shake > 0) { const a = cam?.shake === false ? 0 : shake * shake * 0.035; o.x += sin(real * 91) * a; o.y += sin(real * 73 + 1) * a; } view.ease = cut-- > 0 ? 400 : first ? 4 : 8;
  }

  // ---------------------------------------------------------------- the bat in your own hand: along the stroke, whatever the wrist does
  const BX = new THREE.Vector3(), BY = new THREE.Vector3(), BZ = new THREE.Vector3(), BM = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  function hold(c, s, bat) { const h = c.bones.hand_r; if (bat.parent !== h) h.add(bat); BY.fromArray(s.blade).normalize(); BZ.fromArray(s.face); BX.crossVectors(BY, BZ).normalize(); BZ.crossVectors(BX, BY); q1.setFromRotationMatrix(BM.makeBasis(BX, BY, BZ)); q0.identity(); for (let k = h; k?.isBone; k = k.parent) q0.premultiply(k.quaternion); bat.quaternion.copy(q0.invert().multiply(q1)); bat.position.set(-0.045, -0.052, 0.012); bat.visible = true; }
  const body = (c, dt) => { if (!A || !m) return; pose(c, '', 0, soft(A.k), st[0].P); hold(c, st[0], prop('bat')); if (c.umb) { c.umb.visible = false; umb = c.umb; } for (const o of c.bones.hips?.children || []) if (/^combat-/.test(o.name) && o.layers.mask) { belt.push([o, o.layers.mask]); o.layers.mask = 0; } }; let umb = null; const belt = []; /* no sword at your hip here */ // the umbrella on your back stays by the table

  const act = {
    art: 'bat', view, body,
    go(a) {
      unwatch(); A = a; make(); ghost(true); clear(true); calm(true); const q = PLAY.pingpong.at; Q[0] = q[0]; Q[1] = q[1]; Q[2] = wrap(q[2] + (a.s.far ? PI : 0)); glass(); if (root) swing ||= createSwing({ root }); mineDown = false; swing?.on({ from: 0.46, quick: true, spot: (x, y) => pads?.spot(x, y) }); barLeft = 0; hinted = false; free_ = false; st[0].reset(); seen[0] = {}; seen[1] = {}; watching = false; A.g = 0; start(saved.foe); ask(saved.foe); menu('new'); duo.stand(a.s.far ? 1 : 0, 0, m.score); lastNow = win.performance.now(); wait = 0; lens(true); cam?.glide?.(0.6);
    },
    tick(a, dt) {
      real += dt; shake = max(0, shake - dt * 4.5); const now = win.performance.now(); if (hypot(H.x, H.z) < 0.1) free_ = true; m.move(free_ && !replay && !a.out ? H.x : 0, free_ && !replay && !a.out ? -H.z : 0); /* the thumb that brought you here lets go first */ if (m.men[0].vx || m.men[0].vf) root?.classList.add('is-ran'); if (H.tap) swing?.tap(); F.anim = 'idle';
      const once = again_(dt); if (!once) {
        hush(true); if (a.k >= 1) sit(true); if (a.k >= 1 && !a.out && !ready(dt)) { swing?.clear(); lastNow = now; } else if (a.k >= 1 && !a.out) {
          const own = m.phase === 'serve' && m.server === 0, s = swing?.read(); if (swing) swing.patient = own; if (own && swing && (s || swing.held)) m.hold(lastNow - swing.since); /* the marker stands as soon as the finger is down */ for (let q = s; q; q = swing.read()) { // the press itself is the stroke; what the finger does next only says where to. Your serve goes when the finger is lifted
            if (q.down && own) mineDown = true; else if (q.after) { if (own && mineDown) m.swing({ ...q, late: lastNow - q.at }); else if (!q.tap) m.steer(q); mineDown = false; } else if (m.phase === 'end') again(); else m.swing({ ...q, late: lastNow - q.at }); } lastNow = now;
          if (stop > 0) { stop -= dt; dt = max(0, -stop); } if (slow > 0) { slow -= dt; dt *= 0.35; } /* a hard one hangs for a moment (not with a friend: his clock goes on) */ for (const e of dt > 0 ? m.step(dt) : []) told(e); turns(); tip(); thumb(dt);
        }
        if (A.friend) { const q = m.men[0]; duo.walk(clamp(q.x + q.vx * 0.2, -2.2, 2.2), clamp(q.f + q.vf * 0.2, -4.37, -1.5)); } // a little ahead, because the word takes a moment
        lookAt(0, dt, m, seen); lookAt(1, dt, m, seen); record(dt);
      } else { lastNow = now; thumb(dt); }
      const q = replay ? replay.now[0] : seen[0], b = replay ? replay.ball : m.ball; st[0].step(q, max(dt, 1e-3), real); [F.x, F.z] = put(q.x, q.f); F.y = st[0].lift * 0.6; F.yaw = Q[2]; F.face = q.mood > 0 ? 'happy' : q.mood < 0 ? 'sad' : q.u > -0.2 && q.u < 0.2 ? 'effort' : undefined; F.l = F.r = null; F.lean = F.knee = F.tilt = F.nod = 0;
      // the ball
      const B = prop('pong'); if (!B.userData.top) { B.userData.top = true; B.renderOrder = 7; B.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.depthTest = false; q.material.transparent = true; q.renderOrder = 7; } }); } B.visible = b.on && a.k > 0.5; spot(b.x, b.f, b.h, B.position); B.scale.setScalar(1.9); /* larger than life, and never hidden behind yourself */ const inside = abs(b.x) < TABLE.wide && abs(b.f) < TABLE.half; shade.visible = B.visible; spot(b.x, b.f, inside ? TABLE.h + 0.004 : 0.03, shade.position); shade.scale.setScalar(1 + clamp((b.h - 0.8) * 1.2));
      const flame = B.visible && (replay ? replay.fire : burns()); fire.update(dt, flame ? B.position : null); drawTail(B.position.x, B.position.y, B.position.z, B.visible && (replay || m.phase === 'fly') ? (replay ? replay.k : 0.42 + 0.58 * max(hot(), kindOf(m.s) !== 'flat' ? 0.95 : 0)) : 0, replay ? replay.kind : kindOf(m.s), flame);
      mark.k = max(0, (mark.k || 0) - dt * 3); mark.visible = mark.k > 0.02 && !replay; mark.scale.setScalar(0.03 + 0.1 * (1 - mark.k)); mark.material.opacity = mark.k * 0.8; mark.material.color.set(mark.who ? THEIRS : MINE);
      const L = m.L; if (!replay && m.phase === 'fly' && m.to === 0 && L.down && m.ph < L.down && !m.s.bad) { const k = 1 - m.ph / L.down; spot(-m.s.x, -m.s.f, TABLE.h + 0.006, mark.position); mark.visible = true; mark.scale.setScalar(0.07 + 0.16 * k); mark.material.opacity = 0.35 + 0.5 * (1 - k); mark.material.color.set(HUE[kindOf(m.s)]); } // where it will come down on your half
      if (!replay && m.phase === 'fly' && m.to === 0 && m.L.meet && !m.held && !m.lost) sign.show(B.position, w.camera, m.due, { wide: m.wide(), busy: m.rest > max(0, m.due) }); else sign.hide();
      if (watching && crowd) { const [x, z] = put(b.x, b.f); (crowd.look_on.ball ||= { x: 0, y: 0, z: 0 }).x = x; crowd.look_on.ball.y = b.h; crowd.look_on.ball.z = z; }
      { const q = !replay && m.phase === 'fly' && m.to === 0 && m.ph < m.L.second ? m.best : null, on = q ? PLACE[m.foe] ?? 0.4 : 0; if (q) { place.q = q; } place.k += (on - place.k) * (1 - Math.exp(-max(dt, 1e-3) * 12)); place.visible = place.k > 0.02; if (place.q) spot(place.q.x, place.q.f, 0.035, place.position); const near = q ? 1 - clamp((hypot(q.x - m.men[0].x, q.f - m.men[0].f) - 0.12) / 0.3) : 0; place.material.opacity = place.k; place.material.color.set(near > 0.5 ? MINE : '#fff4d6'); place.scale.setScalar(1.25 - 0.25 * near); } // the soft ring on the grass: stand there
      veil(max(dt, 1e-3)); lens(false);
    },
    end() { duo.stand(null); ghost(false); sit(false); clear(false); calm(false); aside(false); hush(false); crowd?.rival?.(false); people(false); swing?.off(); root?.classList.remove('is-ran', 'is-pong'); bar?.remove(); bar = pads = null; fire?.update(9, null); sign?.hide(); for (const o of [tail, shade, mark, place]) if (o) o.visible = false; tail?.p && (tail.p.length = 0); if (umb) { umb.visible = true; umb = null; } for (const [o, l] of belt.splice(0)) o.layers.mask = l; A = m = replay = null; cam?.glide?.(0.6); },
  };
  const free = s => { const e = s.far ? 1 : 0; if (duo.ends[e] || !stands()) return false; const o = duo.ends[1 - e], k = o ? o.id : ''; if (s.with !== k) { s.with = k; s.label = o ? t('pp.with', { n: o.name }) : t('resto.pong'); } return true; };
  return { act, mate, games, free, listen(dt) { duo.update(dt); watch(dt); }, duo, onlook, get match() { return m; }, get swing() { return swing; }, get replay() { return replay; }, dispose() { swing?.dispose(); fire?.dispose(); sign?.dispose(); if (ball) { ball.removeFromParent(); ball.traverse(n => n.material?.dispose()); } for (const o of [tail, shade, mark, place]) if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } } };
}

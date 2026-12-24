// WOLKENTUIN: catching is a thing of its own, out in the world. You come close, you throw a lantern you made, and when it touches
// the animal it opens like a flower of light. Nothing here happens in a fight.
//
//   const T = createThrow({ C, w, cam, me, p, X, ui, audio, fx, store, save, input, you, beasts, t, wild, craft, free, on })
//     me: where you are drawn; p: your body in the rules; X: how your figure stands (main.js); wild() craft(): the parts, or null
//     free() -> may there be a button now?     on: { make(), caught(q, a), lost(q, a), refused(e) }
//   T.frame(dt, L)     before the camera: L { lookX, lookY, zoom } is what the hands turned
//   T.lens(camera, dt) after the camera: a little over your shoulder while you aim, never through a wall
//   T.pose(X, dt)      before your figure is drawn: the arm
//   T.update(dt, t)    after it: the lantern in your hand, in the air, on the ground, round an animal; the arc, the eye, the button
//   T.aiming  T.slow (0..1: how fast you walk)  T.busy  T.odds { id, line }  T.stop()
//
// What it costs on the screen, at most: the lantern in use, two that lie on the ground, the flower or the arc, the eye. Six strokes.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { clear } from '../camera.js';
import { icon } from '../icons.js';
import { createNav, wrap } from './nav.js';
import { LANTERNS, catchChance, eyeOf, isUnseen, FULL } from './rules/catch.js';
import { BY_ID } from './rules/species.js';
import { nameOf } from './rules/grow.js';

export const KINDS = Object.keys(LANTERNS), NEAR = 16, G = 13, TAP = 0.19, BACK = 30, LIE = 2; // m, m/s2, s, s, how many may lie about
const LIGHT = { paper: '#ffcf7a', jade: '#a6f5c9', gold: '#ffe08a', sky: '#c9dcff' }, R0 = 0.17; // R0: how thick it is when it bounces
const TAU = Math.PI * 2, { sin, cos, min, max, hypot, abs, atan2, exp, PI } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------------------------------------ how it flies (no picture needed)
// the speed it needs to come from S to T; o gets vx vy vz and time
export function arc(S, T, o = {}) { const d = hypot(T.x - S.x, T.z - S.z), time = o.time = 0.3 + d * 0.05 + max(0, T.y - S.y) * 0.05; o.vx = (T.x - S.x) / time; o.vz = (T.z - S.z) / time; o.vy = (T.y - S.y) / time + G * time / 2; return o; }
// one small step of a lantern b { x y z vx vy vz lies }. -> '' | 'bounce' | 'wall' | 'lies' | 'gone' (over the edge)
export function drift(C, nav, b, dt) {
  if (b.lies) return ''; const x = b.x, y = b.y, z = b.z; b.vy -= G * dt; const nx = x + b.vx * dt, nz = z + b.vz * dt; let ny = y + b.vy * dt, say = '';
  if (hypot(b.vx, b.vz) > 0.4 && clear(C, x, y, z, nx + b.vx * 0.03, y, nz + b.vz * 0.03) < 1) { b.vx *= -0.32; b.vz *= -0.32; b.vy = min(b.vy, 1.2); say = 'wall'; } else { b.x = nx; b.z = nz; }
  let f = nav.floor(b.x, b.z, y); if (f > -1e9) { const d = nav.deep(b.x, b.z, f); if (d > 0.05) { f += d; b.wet = true; } } // it floats
  if (f > -1e9 && ny <= f + R0) { ny = f + R0; const v = -b.vy; if (v > 1.4) { b.vy = v * (b.wet ? 0.12 : 0.42); b.vx *= 0.62; b.vz *= 0.62; say = 'bounce'; } else { b.vy = 0; const k = exp(-dt * (b.wet ? 3.5 : 2.2)); b.vx *= k; b.vz *= k; b.rolls = true; if (hypot(b.vx, b.vz) < 0.25) { b.vx = b.vz = 0; b.lies = true; say = 'lies'; } } }
  b.y = ny; if (b.y < (b.y0 ?? 0) - 14) { b.lies = true; return 'gone'; } return say;
}
// does it touch this body? A little bigger than it is: you should feel that you hit it
export const touches = (b, o, more = 0) => hypot(b.x - o.x, b.z - o.z) < o.r + 0.3 + more && b.y > o.y - 0.25 && b.y < o.y + o.h + 0.4 + more;
// who may be caught now: really there, awake or asleep, and nobody else is busy with it
export const open = o => !!(o?.B && o.b && o.here && !o.bye && !o.gift && !o.out && !o.held && !o.inCombat && o.fade > 0.4);
// the one you mean: near, and rather in front of you (yaw). wide: also behind you
export function choose(list, me, yaw, wide = false, far = NEAR) {
  let best = null, m = 1e9; for (const o of list) { if (!open(o)) continue; const dx = o.b.x - me.x, dz = o.b.z - me.z, d = hypot(dx, dz); if (d > far || abs(o.b.y - me.y) > 6) continue; const a = abs(wrap(atan2(dx, dz) - yaw)); if (!wide && a > 1.15 && d > 1.6) continue; const s = d + a * 5; if (s < m) { m = s; best = o; } } return best;
}

// ------------------------------------------------------------------------------------------------ the shapes
function plainLamp(kind) { // only until echo/craft_shapes.js is there: a round paper lantern with ribs, half a metre
  const c = new THREE.Color(LANTERNS[kind].color), rim = new THREE.Color('#a8583c'), g = new THREE.SphereGeometry(0.22, 18, 12).toNonIndexed(), n = g.attributes.position, a = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) { const q = abs(n.getY(i)) > 0.19 || abs(sin(atan2(n.getZ(i), n.getX(i)) * 4.5)) < 0.14 ? rim : c; a.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
const PETALS = 9, ALONG = 7;
// the flower: folded paper that lies open (k = 0) or stands closed round the animal (k = 1). Written into one geometry again and again
function flower() {
  const g = new THREE.BufferGeometry(), n = PETALS * ALONG * 3, idx = [], col = new Float32Array(n * 4); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  for (let p = 0; p < PETALS; p++) for (let i = 0; i < ALONG - 1; i++) for (let s = 0; s < 2; s++) { const a = (p * ALONG + i) * 3 + s; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } g.setIndex(idx);
  return { g, set(k, r, h, light, a, open) { // r, h: how big the animal is; open 0..1: how far the petals have come out
    const P = g.attributes.position.array, c = g.attributes.color.array, L = (r * 1.5 + h) * open; let j = 0;
    for (let p = 0; p < PETALS; p++) { const at = p / PETALS * TAU + (p % 2) * 0.06, out = p % 2 ? 1 : 0.93;
      for (let i = 0; i < ALONG; i++) { const u = i / (ALONG - 1), w = sin(PI * (0.1 + u * 0.86)) ** 0.8, flat = r * 0.55 + u * L * 0.95, round = r * 0.45 + sin(PI * (0.08 + u * 0.88)) * r * 0.9, q = mix(flat, round, k) * out, y = mix(0.05 + 0.16 * sin(u * PI) + u * u * 0.18, u * (h * 1.45), k) + (p % 2) * 0.012;
        for (let s = -1; s < 2; s++) { const ang = at + s * w * mix(0.34, 0.37, k) * (u > 0.97 ? 0.05 : 1), qq = q * (s ? 1 : 1 - 0.05 * k); P[j * 3] = sin(ang) * qq; P[j * 3 + 1] = y - (s ? 0 : 0.03 * (1 - k)); P[j * 3 + 2] = cos(ang) * qq; const e = s ? 1.12 : 0.92; c[j * 4] = light.r * e; c[j * 4 + 1] = light.g * e; c[j * 4 + 2] = light.b * e; c[j * 4 + 3] = a * (s ? 0.86 : 0.5) * (1 - 0.35 * u * (1 - k)); j++; } } }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}
const DOTS = 30, RIM = 28;
function trace() { // the arc and the ring where it comes down: one geometry
  const g = new THREE.BufferGeometry(), n = DOTS * 4 + RIM * 2, idx = [], P = new Float32Array(n * 3), c = new Float32Array(n * 4); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(c, 4).setUsage(THREE.DynamicDrawUsage));
  for (let i = 0; i < DOTS; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } for (let i = 0; i < RIM; i++) { const a = DOTS * 4 + i * 2, b = DOTS * 4 + (i + 1) % RIM * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(idx); return { g, P, c };
}
const EYES = 4;
function eyes(doc) { // four small drawings: asleep to it, a slit, half open, wide open
  const k = doc.createElement('canvas'), q = k.getContext('2d'), S = 96; k.width = S * EYES; k.height = S; if (!q) return null;
  for (let i = 0; i < EYES; i++) { const x = S * (i + 0.5), y = S / 2, up = [0, 9, 17, 25][i], w = 34, lid = v => { q.beginPath(); q.moveTo(x - w, y); q.quadraticCurveTo(x, y - v * 1.7, x + w, y); q.quadraticCurveTo(x, y + v * 1.5, x - w, y); q.closePath(); };
    q.lineJoin = q.lineCap = 'round'; const ink = i === 3 ? '#c8452e' : '#2f3a40', paper = ['#fdf6e3', '#fdf6e3', '#ffe9b0', '#ffd98a'][i];
    if (!i) { for (const [c, l] of [['rgba(255,250,235,.95)', 15], [ink, 6.5]]) { q.strokeStyle = c; q.lineWidth = l; q.beginPath(); q.moveTo(x - w * 0.8, y - 3); q.quadraticCurveTo(x, y + 17, x + w * 0.8, y - 3); for (const a of [-0.55, 0, 0.55]) { q.moveTo(x + a * w, y + 6 - abs(a) * 6); q.lineTo(x + a * w * 1.3, y + 16 - abs(a) * 5); } q.stroke(); } continue; }
    lid(up); q.strokeStyle = 'rgba(255,250,235,.95)'; q.lineWidth = 14; q.stroke(); q.fillStyle = paper; q.fill(); q.save(); lid(up); q.clip(); q.fillStyle = ink; q.beginPath(); q.arc(x, y, [0, 11, 12, 13][i], 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(x + 4, y - 5, 3.6, 0, TAU); q.fill(); q.restore(); lid(up); q.strokeStyle = ink; q.lineWidth = 6; q.stroke(); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.repeat.x = 1 / EYES; return t;
}

// ------------------------------------------------------------------------------------------------ the arm of your figure
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = V(), vb = V(), Y = V(0, 1, 0);
function aimBone(bone, local, x, y, z, k) { qa.identity(); for (let b = bone.parent; b?.isBone; b = b.parent) qa.premultiply(b.quaternion); va.set(x, y, z).normalize().applyQuaternion(qa.invert()); bone.quaternion.slerp(qb.setFromUnitVectors(vb.copy(local).normalize(), va), k); }
const POSE = { // where the arms point: upper arm and forearm, right and left; how far the chest turns. x < 0 is to the right
  hold: [-0.62, 0.12, -0.42, -0.2, 1, -0.12, 0.5, -0.45, 0.72, 0.1, 0.25, 1, -0.42], back: [-0.6, 0.45, -0.75, -0.1, 0.75, -0.7, 0.45, -0.1, 0.9, 0.1, 0.2, 1, -0.62],
  out: [-0.12, 0.55, 0.85, 0.05, 0.25, 1, 0.62, -0.7, -0.1, 0.5, -0.5, 0.4, 0.38], down: [0.2, -0.45, 0.85, 0.35, -0.6, 0.75, 0.6, -0.8, -0.2, 0.4, -0.7, 0.3, 0.45],
}, row = new Float64Array(13), blend = (a, b, k) => { for (let i = 0; i < 13; i++) row[i] = mix(POSE[a][i], POSE[b][i], k); };
export const SWING = 0.52, LET = 0.17; // s: the whole swing, and when it leaves the hand

// ------------------------------------------------------------------------------------------------
export async function createThrow({ C, w, cam, me, p, X, ui, audio, fx, store, save, root, input, you, t, wild = () => null, craft = () => null, free = () => true, on = {} }) {
  const doc = root.ownerDocument, zh = t.lang === 'zh', nav = createNav(C), scene = w.scene, say = (k, o) => audio?.play?.(k, o);
  const [shapes, pics] = await Promise.all([import('./craft_shapes.js').catch(() => null), import('./craft_art.js').catch(() => null)]);
  const geos = {}, geoOf = k => (geos[k] ||= (() => { let g = null; try { g = shapes?.lanternShape?.(k); g = g?.isBufferGeometry ? g : g?.geometry || null; if (g) { g = g.clone(); g.center(); } } catch { g = null; } return g || plainLamp(k); })());
  const paint = w.look.toon({ kind: 'plain', vertexColors: true, glow: 0.5, side: THREE.DoubleSide }), soft = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const flat = [soft(), soft()], F = flower(), A = trace(), petals = new THREE.Mesh(F.g, flat[0]), line = new THREE.Mesh(A.g, flat[1]), map = eyes(doc), eye = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  petals.name = 'lantern_flower'; line.name = 'lantern_arc'; eye.name = 'lantern_eye'; petals.renderOrder = 3; line.renderOrder = 4; eye.renderOrder = 7; for (const m of [petals, line, eye]) { m.frustumCulled = false; m.visible = false; m.castShadow = m.receiveShadow = false; scene.add(m); }

  // ---------------------------------------------------------------- lanterns: one in use (L), the others lie where they fell
  const lying = [], spare = []; let L = null, T = 0, dead = false;
  const lamp = kind => { const m = spare.pop() || new THREE.Mesh(geoOf(kind), paint); m.geometry = geoOf(kind); m.name = 'lantern'; m.castShadow = false; m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(1); if (!m.parent) scene.add(m); return { m, kind, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, t: 0, phase: 'air' }; };
  const drop = o => { if (!o) return; o.m.visible = false; scene.remove(o.m); spare.push(o.m); const i = lying.indexOf(o); if (i >= 0) lying.splice(i, 1); if (L === o) L = null; };
  const bag = () => store.state.bag.lanterns || {}, lent = k => lying.filter(o => o.kind === k).length + (L && L.kind === k && !L.paid ? 1 : 0), have = k => max(0, (bag()[k] | 0) - lent(k)), all = () => KINDS.reduce((n, k) => n + have(k), 0);
  let kind = 'paper'; const pick = () => { if (!have(kind)) kind = KINDS.find(k => have(k)) || kind; return have(kind) > 0; };

  // ---------------------------------------------------------------- the button
  const el = input?.where?.('throw'), pix = {}; let shown = false, key = '', near = null, lookT = 0;
  const face = k => (pix[k] ||= (() => { let s = ''; try { s = pics?.lampArt?.(k) || ''; } catch { /* our own then */ } return s || `<i style="color:${LANTERNS[k].color}">${icon('lantern')}</i>`; })());
  function button() {
    const can = near && !dead, out = can ? lying.length : 0, n = can ? all() || out : 0, k = can ? `${kind}.${have(kind)}.${n > 0}.${out}.${!!L}.${KINDS.filter(have).join()}` : ''; if (!!can !== shown) { shown = !!can; root.classList.toggle('can-throw', shown); } if (!can || k === key || !el) return; key = k; const own = KINDS.filter(have);
    el.innerHTML = `<span class="th-art">${n ? face(kind) : icon('lantern')}</span>${n ? `<b>${have(kind) || out}</b>` : `<b class="is-plus">+</b>`}${own.length > 1 ? `<span class="th-dots">${own.map(q => `<i class="${q === kind ? 'is-on' : ''}" style="--c:${LANTERNS[q].color}"></i>`).join('')}</span>` : ''}<kbd>F</kbd>`;
    el.classList.toggle('is-dim', !!L); el.setAttribute('role', 'button'); el.setAttribute('aria-label', n ? `${t.of(LANTERNS[kind].name)} (${have(kind)})` : t('do.make'));
  }
  const turnKind = d => { const own = KINDS.filter(have); if (own.length < 2) return false; const i = own.indexOf(kind); kind = own[(i + d + own.length) % own.length]; say('tap', { vol: 0.35, pitch: 1 + KINDS.indexOf(kind) * 0.09 }); input?.tick?.(6); ui.say?.(t.of(LANTERNS[kind].name), { ms: 1300 }); return true; };

  // ---------------------------------------------------------------- the hands
  const aim = { on: false, down: -1, k: 0, reach: 7, yaw: 0, at: V(), from: V(), hit: null, v: {}, wheel: 0 }, swing = { t: 9, auto: null, yaw: 0 };
  const hands = {
    get can() { return shown; }, get aiming() { return aim.on; },
    down() { if (L || swing.t < SWING) return; aim.down = T; if (!pick() && lying.length) back(lying[0]); aim.empty = !pick(); }, // the last one still lies out there: it comes to your hand
    up() { const d = aim.down; if (d < 0) return; aim.down = -1; if (aim.empty) { aim.on = false; if (shown) on.make?.(); return; } if (!shown) { aim.on = false; return; } const free_ = aim.on; aim.on = false; let to = null, o = null;
      if (free_) { to = aim.hit ? body(aim.hit) : { x: aim.at.x, y: aim.at.y + 0.1, z: aim.at.z }; o = aim.hit; } else { o = choose(list(), me, cam.yaw) || near; to = o ? body(o) : null; } if (to) toss(to, o); },
    off() { aim.down = -1; aim.on = false; },
    flick(dx, dy) { if (abs(dx) < 24 || abs(dx) < 2 * abs(dy)) return false; turnKind(dx > 0 ? 1 : -1); return true; },
    kind(i) { const k = KINDS[i]; if (k && k !== kind && have(k)) { kind = k; say('tap', { vol: 0.35, pitch: 1 + i * 0.09 }); ui.say?.(t.of(LANTERNS[k].name), { ms: 1300 }); } },
  };
  input?.toss?.(hands);
  const list = () => wild()?.list?.values() || [], body = o => ({ x: o.b.x, y: o.b.y + o.b.h * 0.55, z: o.b.z });
  function toss(to, o) { swing.t = 0; swing.to = to; swing.o = o; swing.auto = o; swing.yaw = atan2(to.x - me.x, to.z - me.z); swing.sent = false; swing.kind = kind; swing.unseen = o ? isUnseen(o.seen || 0, o.side ?? 1) : false; save?.tell?.('how.throw'); }
  function fling() { // it leaves the hand
    swing.sent = true; if (!have(swing.kind) || L) return; const S = handAt(va), o = swing.o; L = lamp(swing.kind); L.x = S.x; L.y = S.y; L.z = S.z; L.y0 = me.y; L.unseen = swing.unseen; L.mark = o; const to = swing.to; arc(L, to, L);
    if (o && open(o)) { const b = body(o), k = L.time * 0.85, x = b.x + (o.b.vx || 0) * k, z = b.z + (o.b.vz || 0) * k; if (hypot(x - to.x, z - to.z) < 2.2) arc(L, { x, y: b.y, z }, L); } // where it will be
    L.spin = 9; say('brush', { vol: 0.8, pitch: 1.15 }); say('jump', { vol: 0.16, pitch: 1.7 }); input?.tick?.(10);
  }
  const hand = V(), handAt = out => { const b = you?.bones?.hand_r; if (b) { out.set(0, -0.02, 0).applyMatrix4(b.matrixWorld); if (hypot(out.x - me.x, out.z - me.z) < 1.6 && abs(out.y - me.y) < 3) return out; } const a = X.yaw ?? p.yaw; return out.set(me.x + sin(a) * 0.3 - cos(a) * 0.3, me.y + 1.5, me.z + cos(a) * 0.3 + sin(a) * 0.3); };

  // ---------------------------------------------------------------- aiming, before the camera moves
  const odds = { id: null, line: '' }; let oddT = 0;
  function frame(dt, l) {
    if (aim.down >= 0 && !aim.on && !aim.empty && T - aim.down > TAP && shown) { aim.on = true; const o = choose(list(), me, cam.yaw); aim.reach = o ? clamp(hypot(o.b.x - me.x, o.b.z - me.z), 3, NEAR) : 7; aim.hit = null; aim.fresh = true; say('lantern', { vol: 0.25, pitch: 1.2 }); }
    if (aim.on && (!shown || p.glide || p.dead > 0 || p.stun > 0 || p.vine)) { hands.off(); } // falling off, a rope, a blow: the lantern stays in your bag
    if (!aim.on) { odds.id = null; return; }
    aim.reach = clamp(aim.reach * exp(-(l?.lookY || 0) * 0.0052), 2.2, NEAR); if (l?.zoom) { aim.wheel += l.zoom; l.zoom = 0; if (abs(aim.wheel) > 0.7) { turnKind(aim.wheel > 0 ? 1 : -1); aim.wheel = 0; } }
    cam.hands = max(cam.hands || 0, 0.3); aim.yaw = cam.yaw; const x = me.x + sin(aim.yaw) * aim.reach, z = me.z + cos(aim.yaw) * aim.reach; let f = floorAt(C, x, z, me.y + 3); if (!(f > me.y - 12)) f = me.y - 0.5; else { const d = nav.deep(x, z, f); if (d > 0) f += d; }
    let hit = null, m = 1.15; for (const o of list()) if (open(o)) { const d = hypot(o.b.x - x, o.b.z - z) - o.b.r; if (d < m + (o === aim.hit ? 0.35 : 0) && abs(o.b.y - me.y) < 5) { m = d; hit = o; } } if (hit !== aim.hit && hit) { input?.tick?.(5); say('tap', { vol: 0.2, pitch: 1.5 }); } aim.hit = hit; aim.at.set(hit ? hit.b.x : x, hit ? hit.b.y : f, hit ? hit.b.z : z);
    if ((oddT -= dt) < 0 || odds.id !== (hit?.wild.id ?? null)) { oddT = 0.2; odds.id = hit?.wild.id ?? null; odds.line = hit ? t.of(chance(hit)) : ''; }
  }
  function chance(o) { const s = store.state, q = o.wild, best = max(1, ...(s.party || []).map(i => s.creatures.find(c => c.id === i)?.level || 1)), r = catchChance({ species: q.species, level: q.level, elder: !!q.elder, best, lantern: kind, unseen: isUnseen(o.seen || 0, o.side ?? 1) && !(s.woke || []).includes(q.id), page: s.pages?.[q.species] === FULL, trust: s.trust?.[q.species] || 0, few: s.creatures.length < 3 }); return r.line; }
  const side = V(), look = V();
  function lens(camera, dt) {
    aim.k += ((aim.on ? 1 : 0) - aim.k) * (1 - exp(-dt * 7)); if (aim.k < 0.004 || !camera?.matrixWorld) return; const k = aim.k * (camera.aspect < 0.85 ? 0.7 : 1), c = camera.position; camera.getWorldDirection(look); side.set(-look.z, 0, look.x).normalize();
    const x = c.x + side.x * 0.62 * k + look.x * 1.7 * k, y = c.y + look.y * 1.2 * k + 0.12 * k, z = c.z + side.z * 0.62 * k + look.z * 1.7 * k, was = clear.skip; clear.skip = false; const u = clear(C, c.x, c.y, c.z, x, y, z); clear.skip = was; c.set(mix(c.x, x, u), mix(c.y, y, u), mix(c.z, z, u));
  }

  // ---------------------------------------------------------------- the arm
  let armK = 0, turned = null; const seeAt = [0, 0, 0];
  const pull = (c, dt) => { // after the clip: breathing, legs and hair go on as always
    const B = c.bones; if (armK < 0.01 || !B?.upperarm_r) return; const s = swing.t; if (s < SWING) { if (s < LET * 0.55) blend('hold', 'back', ease(s / (LET * 0.55))); else if (s < LET) blend('back', 'out', ease((s - LET * 0.55) / (LET * 0.45))); else blend('out', 'down', ease((s - LET) / 0.22)); } else blend('hold', 'hold', 0);
    const q = row, k = armK; B.spine.quaternion.premultiply(qa.setFromAxisAngle(Y, -q[12] * 0.45 * k)); B.chest.quaternion.premultiply(qa.setFromAxisAngle(Y, -q[12] * 0.55 * k)); B.neck.quaternion.premultiply(qa.setFromAxisAngle(Y, q[12] * 0.8 * k));
    aimBone(B.upperarm_r, B.forearm_r.position, q[0], q[1], q[2], k); aimBone(B.forearm_r, B.hand_r.position, q[3], q[4], q[5], k); aimBone(B.upperarm_l, B.forearm_l.position, q[6], q[7], q[8], k * 0.75); aimBone(B.forearm_l, B.hand_l.position, q[9], q[10], q[11], k * 0.75);
  };
  function pose(XX, dt) {
    const busy = aim.on || swing.t < SWING; armK += ((busy ? 1 : 0) - armK) * (1 - exp(-dt * (busy ? 20 : 9))); if (armK > 0.01 && (!XX.body || XX.body === pull)) XX.body = pull; else if (XX.body === pull) XX.body = null;
    if (busy) { const want = aim.on ? atan2(aim.at.x - me.x, aim.at.z - me.z) : swing.yaw, v = hypot(p.vx, p.vz); let to = want; if (v > 1) { const go = atan2(p.vx, p.vz); to = go + clamp(wrap(want - go), -0.9, 0.9); } turned = turned == null ? XX.yaw : turned; turned = wrap(turned + wrap(to - turned) * (1 - exp(-dt * 16))); XX.yaw = turned; if (v < 0.6) p.yaw = turned; const o = aim.on ? aim.hit : swing.o; if (o?.b) { seeAt[0] = o.b.x; seeAt[1] = o.b.y + o.b.h * 0.6; seeAt[2] = o.b.z; XX.look = seeAt; } else if (XX.look === seeAt) XX.look = null; }
    else { turned = null; if (XX.look === seeAt) XX.look = null; }
  }

  // ---------------------------------------------------------------- the flower round the animal: five seconds, and you walk on
  const col = new THREE.Color(), gold = new THREE.Color('#ffd45e'), white = new THREE.Color('#fff6e0'), kindC = new THREE.Color();
  function hit(o) {
    const q = o.wild, b = o.b, W = wild(); if (!W.lift(q.id, 0)) return false; L.phase = 'open'; L.t = 0; L.o = o; L.q = q; L.r = max(0.42, b.r * 1.12); L.h = max(0.5, b.h); L.cx = b.x; L.cy = b.y; L.cz = b.z; L.sway = -1; L.a = null; L.e = null; L.end = 0; L.id = q.id;
    kindC.set(LIGHT[L.kind]); say('rustle', { vol: 1 }); say('chime', { vol: 0.3, pitch: 0.8 }); fx?.burst('glow', b.x, b.y + b.h * 0.6, b.z, { scale: 1.1 }); fx?.burst('petals', b.x, b.y + b.h, b.z, { n: 6 }); input?.tick?.(18); o.B.mood?.('worried');
    const mine = L; store.do('catch', { wild: q.id, lantern: L.kind, unseen: L.unseen }).then(a => { mine.a = a; mine.paid = true; if (mine.left) late(mine, a); }, e => { mine.e = e || {}; }); return true;
  }
  function late(o, a) { if (a.ok) on.caught?.(o.q, a, false); drop(o); } // the answer came after we had given up: it still counts
  const SWAY = 0.9, FIRST = 1.0;
  function open_(dt) {
    const o = L; o.t += dt; const W = wild(), u = o.t, close = ease((u - 0.38) / 0.55), out = ease(u / 0.4), up = ease((u - 0.5) / 0.6) * (0.28 + 0.12 * o.h), top = o.h * 1.5 + 0.12; let k = close, a = 0.8 * out, tilt = 0; col.copy(kindC);
    const n = (u - FIRST) / SWAY, i = Math.floor(n), known = o.a || o.e;
    if (!o.end && n >= 0) { const go = o.a ? clamp(o.a.sways | 0, 1, 3) : 3; if (i < go) { if (i !== o.sway) { o.sway = i; const pitch = [0.75, 0.94, 1.12][i]; say('chime', { vol: 0.42, pitch }); say('pick', { vol: 0.14, pitch: pitch * 0.7 }); fx?.burst('fireflies', o.cx, o.cy + o.h * 0.6, o.cz, { n: 3 }); input?.tick?.(8); } const f = n - i; tilt = sin(f * TAU) * (1 - f * 0.35) * 0.24 * (i % 2 ? -1 : 1); a += 0.14 * sin(f * PI); } else if (known) { o.end = u; finish(o); } else { a += 0.1 * sin(u * 4); tilt = sin(u * 2.2) * 0.06; if (u > 9) { o.e = { code: 'network' }; o.left = true; o.end = u; finish(o); } } } // no answer yet: it hangs there quietly
    if (o.end) { const v = u - o.end; if (o.a?.ok) { col.lerp(gold, ease(v / 0.25)); if (v < 0.5) k = 1 + 0.12 * sin(v / 0.5 * PI); else { k = 1 - ease((v - 0.5) / 0.35); a *= 1 - ease((v - 0.6) / 0.5); } if (v > 0.5 && !o.done) { o.done = true; joy(o); } if (v > 1.15) return over(o); }
      else { k = 1 - ease(v / 0.35); a *= 1 - ease((v - 0.25) / 0.55); if (v > 0.16 && !o.done) { o.done = true; no(o); } if (v > 0.85) return over(o); } }
    if (!o.done) W?.lift(o.id, up, 0); petals.visible = a > 0.01; petals.position.set(o.cx, o.cy + (o.done ? 0 : up * 0.7), o.cz); petals.rotation.set(tilt * cos(cam.yaw), T * 0.12, -tilt * sin(cam.yaw) * -1); petals.rotation.x = tilt * 0.6; petals.rotation.z = tilt; F.set(k, o.r, o.h, col, clamp(a), out);
    if (o.a || !o.e) { const s = o.end ? max(0, 1 - (u - o.end) / 0.35) : 1, h = mix(o.y, o.cy + up + top + 0.12, min(1, u * 6)); o.m.visible = s > 0.02; o.m.position.set(mix(o.x, o.cx, min(1, u * 6)) - sin(tilt) * 0.2, h + 0.03 * sin(T * 2.4), mix(o.z, o.cz, min(1, u * 6))); o.m.rotation.set(0, T * 0.7, tilt); o.m.scale.setScalar(max(0.01, s * 0.82)); }
  }
  function finish(o) { if (o.a?.ok) say('friend', { vol: 0.8 }); else say('chime', { vol: 0.3, pitch: 0.56 }); }
  function joy(o) { const b = o.o.b, x = o.cx, y = o.cy, z = o.cz; fx?.burst('stars', x, y + o.h * 0.7, z, { scale: 1 }); fx?.burst('petals', x, y + o.h, z, { n: 16 }); fx?.burst('ring', x, y, z); input?.tick?.(26); if (hypot(p.vx, p.vz) < 0.8 && !X.anim) { X.anim = 'cheer'; setTimeout(() => { if (X.anim === 'cheer') X.anim = null; }, 1300); } X.face = 'happy'; setTimeout(() => { if (X.face === 'happy') X.face = undefined; }, 1800); on.caught?.(o.q, o.a, true); if (b) b.pitch = 0; }
  function no(o) {
    const W = wild(), a = o.a; fx?.burst('puff', o.cx, o.cy + 0.3, o.cz, { n: 4, scale: 0.7 });
    if (a) { const saw = !o.unseen && (o.o.seen || 0) >= 0.55; o.o.seen = 1; W?.hop(o.id); on.lost?.(o.q, { ...a, why: saw && !a.why ? null : a.why, saw }); return; }
    W?.free(o.id); o.lost = true; const e = o.e; if (e?.code === 'gone') W?.scare?.(o.id); on.refused?.(e, o.q); // nothing is lost: the lantern lies there again
  }
  function over(o) { petals.visible = false; if (o.a || !o.lost) return drop(o); o.phase = 'air'; o.t = 0; o.x = o.cx + 0.5; o.y = o.cy + o.h + 0.5; o.z = o.cz; o.vx = o.vy = o.vz = 0; o.m.visible = true; o.m.scale.setScalar(0.8); o.cold = 1; if (o.left) { o.left = o.left && !o.a; } }

  // ---------------------------------------------------------------- every picture
  let trailT = 0, eyeK = 0, eyeOn = null;
  function lamps(dt) {
    if (L?.phase === 'open') open_(dt);
    else if (L) { const o = L; o.t += dt; let end = ''; for (let s = min(dt, 0.1); s > 0 && !end; s -= 1 / 120) { const h = min(s, 1 / 120), r = drift(C, nav, o, h); if (r === 'bounce' || r === 'wall') { say('rustle', { vol: 0.5, pitch: 1.25 }); say('pop', { vol: 0.14, pitch: 0.7 }); fx?.burst(o.wet ? 'water' : 'puff', o.x, o.y - R0, o.z, o.wet ? { scale: 0.3 } : { n: 3, scale: 0.5 }); o.spin *= 0.55; o.hits = (o.hits || 0) + 1; } if (r === 'lies' || r === 'gone') end = r; if (!o.cold && (o.hits || 0) < 3) for (const q of list()) if (open(q) && touches(o, q.b)) { if (hit(q)) { open_(0); return; } } }
      o.m.position.set(o.x, o.y + 0.05, o.z); const sp = hypot(o.vx, o.vz); if (!o.lies) { o.m.rotation.x += o.spin * dt; o.m.rotation.z += (o.rolls ? sp * 3 : 3) * dt; } o.m.scale.setScalar(min(0.82, 0.62 + o.t));
      if ((trailT -= dt) < 0 && !o.rolls) { trailT = 0.045; fx?.burst('fireflies', o.x, o.y, o.z, { n: 1 }); } if (end === 'gone') { back(o); return; } if (end === 'lies' || o.hits && o.t > 0.5) { o.phase = 'lies'; o.t = o.lies ? o.t : 0; lying.push(o); L = null; if (lying.length > LIE) back(lying[0]); } }
    for (let i = lying.length - 1; i >= 0; i--) { const o = lying[i]; o.t += dt; if (!o.lies) for (let s = min(dt, 0.1); s > 0; s -= 1 / 120) { const r = drift(C, nav, o, min(s, 1 / 120)); if (r === 'gone') { back(o); break; } } if (!lying.includes(o)) continue;
      const d = hypot(o.x - me.x, o.z - me.z); if (o.home == null && o.t > 0.45 && d < 1.15 && abs(o.y - me.y) < 1.9) { o.home = 0; say('pick', { vol: 0.55 }); input?.tick?.(8); }
      if (o.home != null) { o.home += dt * 5; o.m.position.set(mix(o.x, me.x, ease(o.home)), mix(o.y, me.y + 0.95, ease(o.home)) + sin(clamp(o.home) * PI) * 0.35, mix(o.z, me.z, ease(o.home))); o.m.scale.setScalar(max(0.05, 0.82 * (1 - o.home * 0.7))); if (o.home >= 1) drop(o); continue; }
      const sp = hypot(o.vx, o.vz); if (o.lies) { o.m.rotation.x += wrap(-o.m.rotation.x) * min(1, dt * 5); o.m.rotation.z += wrap((o.wet ? 0.12 * sin(T * 1.7) : 0.3) - o.m.rotation.z) * min(1, dt * 5); } else { o.m.rotation.x += sp * 4 * dt; } const g = 0.5 + 0.5 * sin(T * 3); o.m.position.set(o.x, o.y + 0.04 + (o.wet ? 0.03 * sin(T * 2) : 0), o.z); o.m.scale.setScalar(0.8 + 0.035 * g); if ((o.gl = (o.gl ?? 0) - dt) < 0) { o.gl = 1.1; fx?.burst('fireflies', o.x, o.y + 0.25, o.z, { n: 1 }); } if (o.t > BACK) back(o); }
  }
  function back(o) { fx?.burst('fireflies', o.x, max(o.y, me.y - 3) + 0.2, o.z, { n: 6 }); fx?.burst('fireflies', me.x, me.y + 1, me.z, { n: 3 }); say('pick', { vol: 0.25, pitch: 1.3 }); drop(o); } // it comes back by itself
  const seg = { a: V(), b: V(), s: V() }, e3 = V();
  function arcs() { // small strokes along the way it will go, and the ring where it comes down
    line.visible = aim.on; if (!aim.on) return; const S = handAt(aim.from), to = aim.hit ? { x: aim.at.x, y: aim.at.y + aim.hit.b.h * 0.55, z: aim.at.z } : { x: aim.at.x, y: aim.at.y + 0.1, z: aim.at.z }, v = arc(S, to, aim.v), P = A.P, c = A.c, k = ease(aim.k), light = aim.hit ? gold : white; let ox = S.x, oy = S.y, oz = S.z, stop = 1; e3.setFromMatrixPosition(w.camera.matrixWorld);
    for (let i = 1; i <= 10; i++) { const u = i / 10 * v.time, x = S.x + v.vx * u, y = S.y + v.vy * u - G * u * u / 2, z = S.z + v.vz * u; if (i < 10 && clear(C, ox, oy, oz, x, y, z) < 1) { stop = i / 10; break; } ox = x; oy = y; oz = z; }
    const run = (T * 1.1) % 1; for (let i = 0; i < DOTS; i++) { const j = i * 4, f = (i + run) / DOTS * stop, at = u => { u *= v.time; return [S.x + v.vx * u, S.y + v.vy * u - G * u * u / 2, S.z + v.vz * u]; }; seg.a.set(...at(f)); seg.b.set(...at(min(stop, f + 0.018))); seg.s.copy(seg.b).sub(seg.a).cross(look.copy(e3).sub(seg.a)).normalize().multiplyScalar(0.016 + 0.0022 * e3.distanceTo(seg.a) * 0.9);
      for (let n = 0; n < 4; n++) { const q = n < 2 ? seg.a : seg.b, s = n % 2 ? 1 : -1; P[(j + n) * 3] = q.x + seg.s.x * s; P[(j + n) * 3 + 1] = q.y + seg.s.y * s; P[(j + n) * 3 + 2] = q.z + seg.s.z * s; const w4 = (j + n) * 4; c[w4] = light.r; c[w4 + 1] = light.g; c[w4 + 2] = light.b; c[w4 + 3] = 0.95 * k * ease(f * 7) * (f > stop - 0.03 ? 0 : 1); } }
    const blocked = stop < 1, rx = blocked ? ox : aim.at.x, rz = blocked ? oz : aim.at.z, R = (aim.hit && !blocked ? aim.hit.b.r + 0.32 : 0.42) * (1 + 0.05 * sin(T * 5)); for (let i = 0; i < RIM; i++) { const a = i / RIM * TAU, j = DOTS * 4 + i * 2; for (let n = 0; n < 2; n++) { const r = R * (n ? 1 : 0.84), x = rx + sin(a) * r, z = rz + cos(a) * r, f = nav.floor(x, z, aim.at.y + 0.4), h = (f > aim.at.y - 0.7 ? max(f, aim.hit ? -1e9 : aim.at.y) : aim.at.y) + 0.07; P[(j + n) * 3] = x; P[(j + n) * 3 + 1] = h; P[(j + n) * 3 + 2] = z; const w4 = (j + n) * 4; c[w4] = light.r; c[w4 + 1] = light.g; c[w4 + 2] = light.b; c[w4 + 3] = (blocked ? 0.4 : n ? 0.95 : 0.55) * k; } }
    A.g.attributes.position.needsUpdate = A.g.attributes.color.needsUpdate = true;
  }
  function eyes_(dt) { // how much it has seen of you
    const o = shown && !L ? (aim.on && aim.hit) || near : null, want = o && open(o) && hypot(o.b.x - me.x, o.b.z - me.z) < 13 ? 1 : 0; if (want) eyeOn = o; eyeK += (want - eyeK) * min(1, dt * 7); eye.visible = eyeK > 0.03 && !!eyeOn?.b; if (!eye.visible) return; const n = eyeOf(eyeOn.seen || 0), b = eyeOn.b; if (map) map.offset.x = n / EYES; if (n !== eyeOn.eye) { if (n === 3 && eyeOn.eye != null) say('tap', { vol: 0.25, pitch: 0.7 }); eyeOn.eye = n; eyeOn.eyeT = T; }
    e3.setFromMatrixPosition(w.camera.matrixWorld); const far = hypot(e3.x - b.x, e3.y - b.y, e3.z - b.z), pop = 1 + 0.35 * max(0, 1 - (T - (eyeOn.eyeT ?? -9)) * 4), s = clamp(far * 0.055, 0.28, 0.75) * pop; eye.position.set(b.x, b.y + b.h + 0.18 + s * 0.42, b.z); eye.scale.set(s, s, 1); eye.material.opacity = eyeK * (n ? 1 : 0.8);
  }

  // ---------------------------------------------------------------- the first time: three short words in the world itself, one after another
  const tip = doc.createElement('div'); tip.className = 'sky-tip'; tip.setAttribute('role', 'status'); root.append(tip); let tipKey = null, tipT = 0, tipAt = null, tipNext = 0; const been = {};
  const known = k => save?.told?.(k), stones = () => Object.values(store.state.bag.stones || {}).reduce((a, b) => a + (b | 0), 0);
  function tips(dt) {
    const s = store.state; if ((tipNext -= dt) < 0) { tipNext = 0.3; const near_ = craft()?.near || null, stone = near_ && near_.kind !== 'bench' ? near_ : null, n = stones(), lamps_ = KINDS.reduce((a, k) => a + (s.bag.lanterns?.[k] | 0), 0); if (been.n != null && n > been.n) save?.tell?.('how.pick'); if (been.l != null && lamps_ > been.l && n < been.n) save?.tell?.('how.make'); been.n = n; been.l = lamps_;
      let k = null, at = null; if (!free() || !s.started) k = null; else if (near && all() && !L && !known('how.throw') && hypot(near.b.x - me.x, near.b.z - me.z) < 11) { k = 'how.throw'; at = near.b; } else if (stone && !known('how.pick')) { k = 'how.pick'; at = stone; } else if (!known('how.make') && known('how.pick') && (s.bag.stones?.reed | 0) >= 2 && (s.bag.stones?.quartz | 0) >= 1) { k = 'how.make'; at = me; }
      if (k !== tipKey) { tipKey = k; tipT = 0; if (k) tip.textContent = t(k === 'how.throw' && !input?.touch ? 'how.throw.key' : k); tip.classList.toggle('is-on', !!k); } tipAt = at; }
    if (!tipKey) return; tipT += dt; if (tipT > 14) { save?.tell?.(tipKey); tipNext = 0; return; } // seen long enough: it does not nag
    const a = tipAt; if (!a) return; e3.set(a.x, a.y + (a.h || (a === me ? 1.75 : 0.5)) + (tipKey === 'how.throw' ? 0.95 : 0.35), a.z).project(w.camera); const W0 = root.clientWidth, H0 = root.clientHeight, out = e3.z > 1; tip.style.transform = `translate(${clamp((e3.x * 0.5 + 0.5) * W0, 110, W0 - 110).toFixed(0)}px,${clamp((0.5 - e3.y * 0.5) * H0, 70, H0 - 150).toFixed(0)}px) translate(-50%,-100%)`; tip.style.visibility = out ? 'hidden' : '';
  }

  const holding = { m: null, kind: '' };
  function inHand() { // the lantern you are about to throw
    const on_ = (aim.on || swing.t < LET) && !L; if (!on_) { if (holding.m) { holding.m.visible = false; scene.remove(holding.m); spare.push(holding.m); holding.m = null; } return; } const k = aim.on ? kind : swing.kind; if (!holding.m) { holding.m = spare.pop() || new THREE.Mesh(geoOf(k), paint); holding.m.castShadow = false; holding.m.name = 'lantern'; holding.m.visible = true; scene.add(holding.m); } holding.m.geometry = geoOf(k); handAt(hand); const s = 0.62 * ease(max(armK, 0.2)); holding.m.position.set(hand.x, hand.y + 0.3 * s, hand.z); holding.m.rotation.set(0.12 * sin(T * 2), T * 0.6, 0.1 * sin(T * 1.7)); holding.m.scale.setScalar(max(0.05, s));
  }
  return {
    get aiming() { return aim.on; }, get slow() { return aim.on ? 0.36 : 1; }, get busy() { return !!L; }, get on() { return shown; }, get odds() { return odds; }, get kind() { return kind; }, get near() { return near; }, get lamp() { return L; }, lying, have, hands, aim, swing, frame, lens, pose, eye, petals,
    update(dt) {
      if (dead) return; T += dt; if ((lookT -= dt) < 0) { lookT = 0.1; const ok = free() && store.state.started; near = ok ? choose(list(), me, cam.yaw, true) : null; if (L && ok && !near) near = L.o && L.phase === 'open' ? L.o : null; pick(); button(); }
      if (swing.t < SWING) { const was = swing.t; swing.t += dt; if (was < LET && swing.t >= LET && !swing.sent) fling(); } inHand(); lamps(dt); arcs(); eyes_(dt); tips(dt);
    },
    stop() { hands.off(); near = null; button(); tip.classList.remove('is-on'); tipKey = null; line.visible = eye.visible = false; }, // a fight or a scene begins; what is in the air simply goes on
    dispose() { if (dead) return; if (L?.phase === 'open' && !L.done) wild()?.free?.(L.id); this.stop(); dead = true; input?.toss?.(null); root.classList.remove('can-throw'); tip.remove(); if (X.body === pull) X.body = null; for (const o of [L, ...lying]) if (o) scene.remove(o.m); if (holding.m) scene.remove(holding.m); for (const m of [petals, line, eye]) scene.remove(m); F.g.dispose(); A.g.dispose(); for (const m of flat) m.dispose(); map?.dispose(); eye.material.dispose(); for (const g of Object.values(geos)) g.dispose(); },
  };
}
export const lampName = (q, zh) => nameOf(q, zh);

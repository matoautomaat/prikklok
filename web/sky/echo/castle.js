// WOLKENTUIN, the lands: what lives in the sky castle. The knight at the gate gives you the task; the doors on the floors open when you have
// beaten who stands before them; the old suits of armour walk only while you do not look at them; the dragon lies before the tower; the princess
// calls, lets down her braid when the dragon has given in, and up there she tells you how it really was. main.js calls this as echo/resto.js.
//   const L = createCastle(X)   near, busy, view, update(dt, real), hands(r), pose(at, X), stop(), first(at), where(name), dispose()
// What you did is kept in save.told: cs.task, cs.r1..4 (bells you passed), cs.g1, cs.g2 (doors), cs.dragon, cs.done, cs.friend (she may visit the camp).
import { balloonRoom } from './tales/clear.js';
import { createFoes } from './keep/foes.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createFolk } from './folk.js';
import { lensAt } from '../lens.js';
import { solidAt } from '../kit.js';
import { createGong } from './race_look.js';
import { createCannon } from './cannon.js';
import { createRopeGuide } from './castle_guide.js';
import { lastDoor } from './cards/last.js'; // the card castle: only its door
import { demonGate } from './demon/gate.js'; // DEMON: fetches the demon castle when you walk towards its gate

const { sin, cos, abs, min, max, PI, hypot, atan2 } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, calm = (a, b, dt, w) => a + (b - a) * (1 - Math.exp(-w * dt));
const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
export const CLIMB = 1.8, WAKE = 3.4, WALK = 1.5; // the braid, m/s; how near a suit of armour wakes; how fast it goes

function createStory(X) {
  const { C, w, cam, p, t, save, ui, lens } = X, Q = C.plan, { F0, F1, F2, F3, DZ } = Q, told = k => save.told('cs.' + k), tell = k => save.tell('cs.' + k), camera = w.camera, V = new THREE.Vector3(), layer = ui.layer('cs-layer'), gone = { v: false };
  const nap = s => new Promise(r => naps.push([s, r])), naps = []; C.late(); // seconds of the game, so a film stands still when the game does
  const play = (n, o) => { if (X.sound) X.sound.play(n, o); else X.audio?.play?.(n, o); };
  let F = null, near = null, busy = '', real = 0, view = null, film = null, room = 0;

  // ------------------------------------------------------------ small text balloons
  const talks = []; const css = document.createElement('style'); css.textContent = '.cs-b{position:absolute;left:0;top:0;max-width:min(62vw,300px);padding:8px 14px 9px;border-radius:18px;background:rgba(255,252,243,.95);color:#3b3344;font:500 16px/1.35 var(--serif,serif);text-align:center;box-shadow:0 3px 14px rgba(40,40,80,.22);opacity:0;transition:opacity .25s;will-change:transform;white-space:pre-line}.cs-b.is-on{opacity:1}.cs-b::after{content:"";position:absolute;left:calc(50% + var(--tail,0px));bottom:-7px;width:14px;height:14px;margin-left:-7px;background:inherit;transform:rotate(45deg);border-radius:3px}.cs-b.is-far{font-size:19px;color:#b3365c}'; document.head.append(css);
  function say(who, key, sec = 3, o = {}) { hush(who); const e = document.createElement('div'); e.className = 'cs-b' + (o.far ? ' is-far' : ''); e.textContent = o.text || t(key); layer.append(e); const b = { who, e, T: sec, far: o.far, keep: o.keep }; talks.push(b); return nap(sec); }
  function hush(who) { for (const b of talks) if (!who || b.who === who) b.T = min(b.T, 0); }
  const hang = balloonRoom(); function balloons(dt) { const W = innerWidth, H = innerHeight; for (let i = talks.length - 1; i >= 0; i--) { const b = talks[i]; b.T = b.who.shadow ? min(b.T, 0) - dt : b.T - dt; /* in your arms they say something else */ if (b.T < -0.3) { b.e.remove(); talks.splice(i, 1); continue; } const q = b.who.at ? b.who.at('head') : b.who; V.set(q.x, q.y + 0.25, q.z).project(camera); const off = V.z >= 1 || b.keep && (abs(V.x) > 1.05 || abs(V.y) > 1.05 || hypot(q.x - X.me.x, q.y - X.me.y, q.z - X.me.z) > 24 && !b.far), on = b.T > 0 && (!off || b.keep); b.e.classList.toggle('is-on', on); if (off) { if (!b.keep) continue; V.x = 0; V.y = 1; } const hw = b.e.offsetWidth / 2 + 8; hang(b.e, clamp((V.x + 1) / 2 * W, hw, W - hw), clamp((1 - V.y) / 2 * H - 14, b.e.offsetHeight + 60, H - 190), (1 - V.y) / 2 * H, W); } }

  // ------------------------------------------------------------ who is there
  const A = {}, armour = [], guards = []; // figures by name
  const doors = { g1: { x0: 9.5, x1: 12.1, z0: DZ - 25.8, z1: DZ - 25.4, y: F0 }, g2: { x0: -8.2, x1: -7.8, z0: DZ - 32.3, z1: DZ - 29.7, y: F1 } };
  const shut = k => { const d = doors[k]; if (d.s || told(k)) return; d.s = C.more({ kind: 'box', look: 'none', wall: true, x: (d.x0 + d.x1) / 2, z: (d.z0 + d.z1) / 2, hx: (d.x1 - d.x0) / 2, hz: (d.z1 - d.z0) / 2, y: d.y + 3.2, h: 3.2 }); }, open = k => { const d = doors[k]; d.s?.away(); d.s = null; d.up = 0; };
  function gates() { // the iron gates before the stairs: drawn here, because they go up
    for (const k in doors) { const d = doors[k], g = new THREE.Group(), long = max(d.x1 - d.x0, d.z1 - d.z0), side = d.x1 - d.x0 > d.z1 - d.z0, parts = X.pieces.has('ck_grid') ? X.pieces.parts('ck_grid') : [{ geometry: new THREE.BoxGeometry(1, 3.1, 0.12).translate(0, 1.55, 0), material: w.look.toon({ kind: 'metal', color: '#7C8796' }) }]; for (const q of parts) { const m = new THREE.Mesh(q.geometry, q.material); m.castShadow = true; if (!X.pieces.has('ck_grid')) m.scale.x = long; g.add(m); } g.position.set((d.x0 + d.x1) / 2, d.y, (d.z0 + d.z1) / 2); g.rotation.y = side ? 0 : PI / 2; w.scene.add(g); d.g = g; d.k = told(k) ? 1 : 0; }
  }
  // ------------------------------------------------------------ the rooms: only those you can see from where you are
  const ROOMS = { gate: [-7, 7, -26, -17, 0, 'gate hall'], hall: [-7, 7, -47, -26, 0, 'hall gate kitchen arms'], kitchen: [-14.7, -7, -47, -33, 0, 'kitchen hall'], arms: [7, 14.7, -47, -33, 0, 'arms hall suits'], suits: [7, 14.7, -33, -25.6, 0, 'suits arms stair'], stair: [7, 14.7, -25.6, -17, 0, 'stair suits library'], library: [-7, 7, -26, -17, 1, 'library stair throne'], throne: [-8, 8, -47, -26, 1, 'throne library landing'], landing: [-14.7, -8, -35, -26, 1, 'landing throne stairb'], stairb: [-14.7, -7, -26, -17, 1, 'stairb landing'] }; for (const k in ROOMS) { ROOMS[k][2] += DZ; ROOMS[k][3] += DZ; } // written down as if the castle still stood at z -32
 
  const rooms = {}; let inside = null, shown = '';
  function build() { for (const k in ROOMS) if (X.pieces.has('ci_' + k)) { const g = X.pieces.make('ci_' + k); g.position.set(0, ROOMS[k][4] ? F1 : F0, DZ - 32); g.traverse(o => { o.receiveShadow = true; o.castShadow = !/cloth|glow|metal/.test(o.material?.name || o.name || ''); }); g.visible = false; w.scene.add(g); rooms[k] = g; } }
  const roomAt = (x, y, z0) => { const z = z0 - DZ; if (x > 7 && z > -25.6 && z < -17 && y > F0 - 1 && y < F2 - 1 && x < 14.7) return 'stair'; if (x < -7 && x > -14.7 && z > -26 && z < -17 && y > F1 - 1 && y < F2 + 4) return 'stairb'; const f = y > F0 - 1 && y < F1 - 1.5 ? 0 : y >= F1 - 1.5 && y < F2 - 1 ? 1 : -1; for (const k in ROOMS) { const r = ROOMS[k]; if (r[4] === f && x >= r[0] && x <= r[1] && z0 >= r[2] && z0 <= r[3]) return k; } return null; };
  const extra = []; // the lamp of the card castle's door (cards/door.js), lit with the gate hall
  function open_(at) { inside = roomAt(at.x, at.y, at.z); const see = inside ? ROOMS[inside][5] : at.y > F0 - 3 && at.y < F0 + 9 && at.z > DZ - 17.4 && at.z < DZ + 12 && abs(at.x) < 12 ? 'gate hall' : at.y > F2 - 1 && hypot(at.x + 10.8, at.z - DZ + 22) < 16 ? 'stairb' : ''; if (see === shown) return; shown = see; const l = see.split(' '); for (const k in rooms) rooms[k].visible = l.includes(k); cast(l); w.lampsOf([...LAMPS.filter(q => l.includes(q[3])).map(([x, y, z]) => ({ x, y, z, power: 1.2 })), ...(l.includes('gate') ? extra : [])]); }
  // and who stands in a room you cannot see is not drawn either; the dragon and the princess not from between the walls
  function cast(l) { if (!F) return; for (const o of guards) o.a.show(l.includes(o.key === 'g1' ? 'hall' : 'throne')); for (const s of armour) s.a.show(l.includes(s.room ||= roomAt(s.hx, s.y + 0.5, s.hz) || 'hall')); const up = !inside || inside === 'stairb'; A.dragon.show(up); A.princess.show(up || !!A.princess.taken /* carry.js */); A.knight.show(!inside); }
  // between the walls you see nothing of the land outside, only from the gate hall and the great hall when you look back to the door: then it is not drawn
  // is the open door to the bridge (x -2.6 to 2.6, z DZ - 17) in the picture? Seen from above: the two sides of the door against the two sides of the picture
  const door = (c, e) => { const up = Math.abs(e[9]), v = Math.tan(camera.fov * PI / 360), h = Math.atan(v * camera.aspect / max(0.2, Math.sqrt(1 - up * up) - v * up)) + 0.06, a = x => { const dx = x - c.x, dz = DZ - 17 - c.z; return atan2(dx * -e[10] - dz * -e[8], dx * -e[8] + dz * -e[10]); }, p = a(-2.6), q = a(2.6); return abs(p - q) < PI && min(p, q) < h && max(p, q) > -h; };
  let away = false, under = false; const outside = () => { const e = camera.matrixWorld.elements, c = camera.position, deep = inside && room > 0.97 && c.z < DZ - 17.3 && c.z > DZ - 46.8 && abs(c.x) < 14.5 && !(inside === 'stairb' && c.y > F2 - 2.6), blind = deep && (inside !== 'gate' && inside !== 'hall' || !door(c, e)); if (!!blind === away && !!deep === under) return; away = !!blind; under = !!deep; // under: through the open door you see the sky, the turtle lies below the edge of the floor
    for (const g of w.scene.children) for (const o of [g, ...g.children]) if (o.isGroup && (o.name === 'nature' || o.name === 'turtle' || o.name.startsWith('far_'))) o.visible = !(o.name === 'turtle' ? under : away); };
  // before the gate and on the bridge the castle and its isle stand between you and the head of the turtle; and creatures behind a wall are not drawn
  let head = null, high = false, deep = false, far = false; const hid = new Set(); function behind(at) {
    const d = room > 0.97; if (d !== deep) { deep = d; w.scene.traverse(o => { if (o.name === 'herd') o.layers.mask = d ? 0 : 1; }); } // the animals on the land below cannot be seen from a room
    const h = at.y > F0 - 3 && at.y < F2 - 1 && at.z > DZ - 26 && at.z < DZ + 14; if (h !== high || !head) { high = h; head ||= w.scene.getObjectByName('lt_head') || null; if (head) { head.visible = !h; head.parent.traverse(o => { if (o.isMesh && o.material.side === THREE.BackSide) o.visible = !h; }); } } // (and from up here its ink lines are too thin to see)
    const c = camera.position, v = high && c.z < DZ - 4 && c.y < F0 + 6; if (v !== far) { far = v; for (const o of w.scene.children) if (o.name === 'boat' || o.name === 'lt_jetty') o.visible = !v; } // the boat lies under the edge of this floor
    for (const o of w.scene.children) if (o.name === 'boat' || o.name === 'lt_jetty' || o.name === 'turtle') { const v = o.name === 'turtle' ? hypot(c.x, c.z) > 34 : hypot(o.position.x - c.x, (o.name === 'boat' ? o.position.z : 74) - c.z) < 42; if (o.ink !== v) { o.ink = v; o.traverse(q => { if (q.name === 'line') q.visible = v; }); } } // the ink round them is too thin to see from far
    const l = shown.split(' '); for (const o of w.scene.children) { if (!o.name.startsWith('beast-')) continue; const q = o.position, k = roomAt(q.x, q.y + 0.4, q.z), off = !!k && !l.includes(k); if (off && o.visible) { o.visible = false; hid.add(o); } else if (!off && hid.delete(o)) o.visible = true; }
    for (const o of hid) if (!o.parent) hid.delete(o);
  }
  // where the light comes from in the rooms: torches, lamps, hearths
  const LAMPS = [[0, F0 + 3.6, -21.5, 'gate'], [0, F0 + 3.4, -41, 'hall'], [0, F0 + 3.4, -33, 'hall'], [0, F0 + 0.9, -45.6, 'hall'], [-10.8, F0 + 1, -45.4, 'kitchen'], [-9, F0 + 2.8, -38, 'kitchen'], [10.8, F0 + 3.4, -39.5, 'arms'], [10.8, F0 + 2.8, -29.3, 'suits'], [10.8, F0 + 3, -19, 'stair'], [12.6, F1 + 2, -22, 'stair'], [0, F1 + 4.2, -21.6, 'library'], [0, F1 + 4.6, -40, 'throne'], [0, F1 + 4.6, -32, 'throne'], [-11.3, F1 + 4, -30.5, 'landing'], [-12, F1 + 3, -19, 'stairb'], [-10.8, F2 + 1.6, -22, 'stairb']]; for (const q of LAMPS) q[2] += DZ;
  // somebody who cannot be drawn (yet) is a still nobody, so the story goes on
  const nobody = () => { const P = { x: 0, y: 0, z: 0, yaw: 0, set(x, y, z, yaw) { Object.assign(P, { x, y, z }); if (yaw !== undefined) P.yaw = yaw; return P; }, at: () => ({ x: P.x, y: P.y + 2.6, z: P.z }) }; for (const k of ['look', 'fade', 'glow', 'mood', 'talk', 'show', 'remove']) P[k] = () => P; P.play = (m, o) => { if (o?.then) naps.push([1.5, o.then]); return P; }; return P; };
  const who = (kind, o) => { try { return F.make(kind, o); } catch (e) { console.warn('sky: castle without ' + kind, e.message); return nobody(); } };
  // ------------------------------------------------------------ the village: children who play tag round the well, somebody with errands, people who sit and look
  const lawn = (x, z) => C.solids[0].top(x, z), folk = []; // each: { a, tick(dt, now), key? = what he says when you come by }
  function village() {
    const add = (variant, x, z, yaw, move, o = {}) => { const a = F.make('visitor', { variant }); a.set(x, lawn(x, z), z, yaw); if (move) a.play(move); folk.push({ a, ...o }); return a; };
    // tag: they run round the well, the last one tries to catch the first, and then it is the other way round
    const kids = [2, 6, 10].map((v, i) => ({ a: F.make('visitor', { variant: v }), s: i * 2.6, v: 0 })), R0 = s => { const a = s / 5.2, r = 4.6 + 1.1 * sin(a * 2.3 + 1); return [-9.5 + r * cos(a), 38.2 + r * 0.86 * sin(a)]; }; let it = 0, rest = 0, dir = 1;
    const tag = dt => { if ((rest -= dt) > 0) { for (const k of kids) { const [x, z] = R0(k.s); k.a.set(x, lawn(x, z), z); } return; } const c = kids[it], prey = kids[(it + (dir > 0 ? 1 : 2)) % 3]; for (const k of kids) { const want = k === c ? 3.7 : 3.1 + 0.5 * sin(real * 0.7 + k.s); k.v = calm(k.v, want, dt, 3); k.s += k.v * dt * dir; const [x, z] = R0(k.s), [x2, z2] = R0(k.s + 0.1 * dir); k.a.set(x, lawn(x, z), z, atan2(x2 - x, z2 - z)); } const gap = (((prey.s - c.s) * dir) % 32.7 + 32.7) % 32.7; if (gap < 0.9 && c.v > 3) { rest = 2.4; for (const k of kids) { k.v = 0; k.a.play(k === c ? 'cheer' : 'laugh', { once: true }); } it = kids.indexOf(prey); dir = -dir; } };
    kids.forEach((k, i) => { const [x, z] = R0(k.s); k.a.set(x, lawn(x, z), z, 0); folk.push({ a: k.a, tick: i ? null : tag, key: i ? null : 'cs.v3' }); });
    // errands: from the house to the stall, to the gate and home again
    const W_ = [[20, 36.4], [14, 39.6], [10.6, 38.6], [2, 36.6], [1.5, 27], [1.4, 23.6], [1.4, 33], [5, 38.4], [12, 40.4]], stop = { 2: ['talk', 4], 5: ['wave', 3], 0: ['idle', 5] }, r = add(1, ...W_[0], 0, null, { key: 'cs.v1' }); let n = 1, wait = 2, x = W_[0][0], z = W_[0][1], v = 0;
    folk.at(-1).tick = dt => { if ((wait -= dt) > 0) { v = 0; r.set(x, lawn(x, z), z); return; } const [tx, tz] = W_[n], dx = tx - x, dz = tz - z, d = hypot(dx, dz); v = calm(v, 2.6, dt, 3); if (d < 0.25) { if (stop[n]) { r.play(stop[n][0], stop[n][0] === 'idle' ? {} : { once: true }); wait = stop[n][1]; } n = (n + 1) % W_.length; return; } if (hypot(p.x - x, p.z - z) < 1.1 && abs(p.y - lawn(x, z)) < 2) { v = 0; r.set(x, lawn(x, z), z); return; } const k = min(d, v * dt); x += dx / d * k; z += dz / d * k; r.set(x, lawn(x, z), z, r.yaw + wrap(atan2(dx, dz) - r.yaw) * min(1, dt * 7)); };
    // who sits: two at the lake, one alone, one who watches the children
    const sit = (variant, bx, bz, yaw, dx, o) => add(variant, bx + dx * cos(yaw), bz - dx * sin(yaw), yaw, 'sit', o); sit(3, 5.4, 9.2, PI - 0.12, -0.42, { key: 'cs.v4' }); sit(4, 5.4, 9.2, PI - 0.12, 0.42); sit(5, -5.4, 9.2, PI + 0.12, 0.1); sit(7, -17, 39.4, PI / 2, 0.3, { key: 'cs.v2' });
    add(8, 9.6, 35.3, -0.5, 'serve', { key: 'cs.v5' }); add(0, -2.8, 49, 0.9, 'talk'); add(9, -1.7, 49.8, 0.9 - PI, 'idle');
    return folk.map(o => o.a);
  }
  const met = new Set(); let on_ = true;
  function live(dt, at) { const on = at.y < 16; if (on !== on_) { on_ = on; for (const o of folk) o.a.show(on); } if (!on) return; for (const o of folk) { o.tick?.(dt); if (o.key && !film && !met.has(o.key) && hypot(o.a.x - at.x, o.a.z - at.z) < 3.2 && abs(o.a.y - at.y) < 2) { met.add(o.key); say(o.a, o.key, 3.4); } } }
  async function people() {
    F = await createFolk({ w, look: w.look, kinds: ['princess', 'knight', 'armour', 'visitor'] }); if (gone.v) return F.dispose(); const K = Q.knight; A.knight = F.make('knight', { variant: 0 }); A.knight.set(K.x, K.y, K.z, K.yaw); A.princess = F.make('princess'); A.dragon = who('dragon');
    A.villagers = village();
    C.guards.forEach((g, i) => { if (g.giant || g.id === 'cs_dragon') return; const a = F.make('knight', { variant: i + 1 }); a.set(g.x, g.y, g.z, g.yaw); guards.push({ g, a, key: i ? 'g2' : 'g1' }); });
    for (const [x, y, z, yaw] of Q.armour) { const a = F.make('armour'); a.set(x, y, z, yaw); a.play('stand'); armour.push({ a, x, y, z, yaw, hx: x, hz: z, home: yaw, state: 'stand', t: 0 }); }
    A.braid = F.braid({ x: Q.braid.x, y: Q.braid.y, z: Q.braid.z - 0.35, length: Q.braid.y - F2 - 0.5, out: [0, 0, 1] }); homes(); shown = null;
  }
  const D = { x: 0, y: F2, z: DZ - 33.5, yaw: 0 }; const talk = (a, key, sec, o) => { a.talk?.(true); return say(a, key, sec, o).then(() => { a.talk?.(false); }); };
  function homes() { // everybody where the story has them
    A.dragon.set(D.x, D.y, D.z, D.yaw).play(told('dragon') ? 'sleep' : 'idle'); if (told('done')) A.princess.set(1.6, F3, Q.PT.z + 0.6, 0.6).play('idle'); else A.princess.set(0, F3, Q.PT.z + 3.45, 0).play('idle'); A.braid.now?.(told('dragon') ? 1 : 0); A.braid.down(told('dragon') ? 1 : 0);
  }

  // ------------------------------------------------------------ the suits of armour: they only walk while you do not see them
  const sees = (x, y, z) => { V.set(x, y + 1, z).project(camera); return V.z < 1 && abs(V.x) < 1.02 && abs(V.y) < 1.1; };
  function suits(dt, at) {
    for (const s of armour) {
      s.t += dt; const dx = at.x - s.x, dz = at.z - s.z, d = hypot(dx, dz), level = abs(at.y - s.y) < 1.6;
      if (s.state === 'stand') { if (level && d < WAKE && !busy && !film) { s.state = 'wake'; s.t = 0; s.a.play('wake'); play('armour_shake', { at: [s.x, s.y, s.z] }); } }
      else if (s.state === 'wake') { if (s.t > 0.9) { s.state = 'walk'; s.t = 0; } }
      else if (s.state === 'walk') {
        const seen = sees(s.x, s.y, s.z); if (seen !== s.seen) { s.seen = seen; s.a.play(seen ? 'stand' : 'walk'); }
        if (!seen && level && d < 9) { const v = min(WALK * dt, max(0, d - 0.7)), nx = s.x + dx / d * v, nz = s.z + dz / d * v; if (free(nx, s.y, nz)) { s.x = nx; s.z = nz; } s.yaw = atan2(dx, dz); }
        if (level && d < 1.05 && s.t > 1) { s.state = 'heap'; s.t = 0; s.a.play('fall', { once: true }); say(s.a, 'cs.boo', 1.4); play('armour', { vol: 0.9, at: [s.x, s.y, s.z] }); w.fx.burst?.('dust', s.x, s.y + 0.4, s.z); p.vx += dx / d * 4; p.vz += dz / d * 4; X.input.tick?.(20); }
        else if (!level || s.t > 26) { s.state = 'back'; s.t = 0; }
      } else if (s.state === 'heap') { s.a.fade(1 - clamp((s.t - 1.2) / 0.8)); if (s.t > 14) { s.state = 'back'; s.t = 0; } }
      else if (s.t > 2 && !(level && d < 8) && !sees(s.hx, s.y, s.hz)) { Object.assign(s, { state: 'stand', x: s.hx, z: s.hz, yaw: s.home, seen: null }); s.a.fade(1); s.a.play('stand'); }
      s.a.set(s.x, s.y, s.z, s.yaw);
    }
  }
  const free = (x, y, z) => { for (const q of C.near(x, z)) { if (q.gone || q.kind === 'land' || q.y < y + 0.3 || q.y - q.h > y + 1.6) continue; const d = q.kind === 'cyl' ? hypot(x - q.x, z - q.z) - q.r : max(abs(x - q.x) - q.hx, abs(z - q.z) - q.hz); if (d < 0.4) return false; } return true; };

  // ------------------------------------------------------------ the film: a list of [seconds, from, to]; from and to: { e: [x, y, z], l: [x, y, z] }
  const E = new THREE.Vector3(), L_ = new THREE.Vector3();
  function shot(sec, a, b = a) { film = { t: 0, sec, a, b }; return nap(sec); }
  function shoot(dt) { if (!film) return; film.t += dt; const k = ease(film.t / film.sec), { a, b } = film; E.set(...a.e.map((v, i) => mix(v, b.e[i], k))); L_.set(...a.l.map((v, i) => mix(v, b.l[i], k))); camera.position.copy(E); camera.fov = mix(a.f || 46, b.f || a.f || 46, k) * (camera.aspect < 0.85 ? 1.25 : 1); camera.updateProjectionMatrix(); camera.lookAt(L_); }

  // ------------------------------------------------------------ the story
  // No films: at most one short picture (3 s, a tap ends it), only the first time. What they say goes on as a line while you walk.
  const glimpse = (f, a, b) => X.show(async () => { let end; const tap = new Promise(r => { end = r; }), on = () => end(); globalThis.addEventListener?.('pointerdown', on, true); try { f(); shot(3, a, b); await Promise.race([nap(3), tap]); } finally { globalThis.removeEventListener?.('pointerdown', on, true); film = null; } }, 10);
  const lines = async l => { for (const [a, key, sec, o] of l) { if (gone.v) return; await talk(a, key, sec, { keep: true, ...o }); } }, help = () => { call = 24; A.princess.play('call', { once: true }); play('horn_far', { pitch: 1.6 }); };
  const arrive = () => { tell('seen'); help(); lines([[A.princess, 'cs.help', 3.2, { far: true }]]); }; // the first time you come: she calls, and you walk on
  const task = () => { const k = A.knight; tell('task'); k.play('wave', { once: true, then: () => k.play('talk') }); lines([[k, 'cs.k1', 3.2]]).then(() => { if (gone.v) return; help(); return lines([[A.princess, 'cs.help', 2.6, { far: true }], [k, 'cs.k2', 3.1], [k, 'cs.k3', 3.2]]); }).then(() => { if (gone.v) return; k.play('idle'); ui.say(t('cs.go'), { icon: 'grow', ms: 4200 }); }); };
  // a small puzzle before a door (echo/ask.js). As often as you like: nobody stays outside for ever
  async function pass(o) {
    const { g, a, key } = o, r = await X.ask(g); if (gone.v || !r?.won) return false; tell(key); if (doors[key]) { open(key); play('gate'); say(a, 'cs.' + key + 'b', 3.4); } return true;
  }
  const dragon = async () => {
    if (!told('d1')) { tell('d1'); await glimpse(() => { A.dragon.play('roar', { once: true }); play('horn', { pitch: 0.55 }); say(A.dragon, 'cs.d1', 3); }, { e: [6, F2 + 2, DZ - 23], l: [0, F2 + 1.6, D.z] }, { e: [3.4, F2 + 1.4, DZ - 26], l: [0, F2 + 2, D.z] }); if (gone.v) return; hush(); }
    if (await pass({ g: C.guards[2], a: A.dragon, key: 'dragon' })) await braidFilm();
  };
  const braidFilm = () => glimpse(() => {
    A.dragon.play('bow', { once: true, then: () => A.dragon.play('sleep') }); A.princess.play('lean'); play('braid'); A.braid.down(1); w.fx.burst?.('petals', Q.braid.x, F2 + 1, Q.braid.z); lines([[A.dragon, 'cs.d2', 3], [A.princess, 'cs.p1', 3]]).then(() => gone.v || ui.say(t('cs.climb'), { icon: 'grow', ms: 4200 }));
  }, { e: [3.6, F3 + 0.6, DZ - 31], l: [0, F3 + 0.4, DZ - 38], f: 50 }, { e: [6.6, F2 + 5, DZ - 26], l: [0, F2 + 6, DZ - 38], f: 56 });
  const twist = () => {
    tell('done'); tell('friend'); homes(); const P = A.princess, z = Q.PT.z; // kept first: who leaves in the middle of it may never be stuck up here (the braid is on the other side of the rail)
    return glimpse(() => {
      P.play('wave', { once: true }); play('fanfare'); w.fx.burst?.('hearts', 1.6, F3 + 1.9, z + 0.6); X.audio?.play?.('finish');
      lines([[P, 'cs.p2', 3.2], [P, 'cs.p3', 3.2], [P, 'cs.p4', 3.6], [P, 'cs.p5', 3.4], [P, 'cs.p6', 3.4]]).then(() => { if (gone.v) return; P.play('idle'); ui.say(t('cs.friend'), { icon: 'heart', ms: 4600 }); });
    }, { e: [0.5, F3 + 1.6, z + 3.1], l: [1.6, F3 + 1.35, z + 0.6], f: 40 }, { e: [0.7, F3 + 1.55, z + 2.7], l: [1.6, F3 + 1.38, z + 0.6], f: 40 });
  };
  const set = (x, y, z, yaw) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.ground = null; p.yaw = yaw; p.last = { x, y, z }; };

  // ------------------------------------------------------------ the braid: up is up, down is down; the jump button goes up too
  let climb = 0, moving = 0, half = false; const B = Q.braid;
  function grab() { busy = 'braid'; climb = max(0.6, min(p.y - F2 + 0.3, 1.2)); view = { dist: 6.4, up: 1.6 }; moving = 0; half = told('done'); X.input.reset?.(); }
  function letGo(top) { busy = ''; view = null; A.braid.pull?.(0); if (top) { set(0, F3, Q.PT.z + 3.3, PI); if (!told('done')) twist(); } else set(B.x, F2, B.z + 0.9, p.yaw); }
  const hands = r => { if (busy !== 'braid') return; const go = r.jump ? 1 : clamp(-r.z * 1.3, -1, 1); moving = calm(moving, abs(go) > 0.15 ? go : 0, 1 / 60, 7); climb += moving * CLIMB / 60 * (moving < 0 ? 1.7 : 1); const y = F2 + climb; if (!half && climb > (F3 - F2) * 0.5) { half = true; talk(A.princess, 'cs.half', 3); } if (y > F3 + 0.5) return letGo(true); if (climb < 0.2) return letGo(false); const b = A.braid?.point ? A.braid.point(max(0, B.y - y - 1.2)) : B; p.x = b.x; p.z = b.z + 0.34; p.y = y; A.braid.pull?.(0.6); p.vx = p.vy = p.vz = 0; p.yaw = PI; p.ground = null; p.climb = 0.2; p.last = { x: B.x, y: F2, z: B.z + 1.5 }; };

  // ------------------------------------------------------------ the quiet button
  const TOP = { dist: 5, up: 1.5 }; // under her roof the lens stays close
  const offer = (id, x, y, z, r, icon, key, use, name) => { const d = hypot(p.x - x, p.z - z); if (d > r || abs(p.y - y) > 2.2 || near && near.d < d) return; near = { id, d, x, z, icon, label: t(key), name, use }; };
  function offers() {
    near = null; if (!F || busy || film || !p.ground) return; const K = Q.knight;
    if (A.knight.taken) ; /* in your arms, or on his way back: then he has no errand for you */ else if (!told('task') && !told('done')) offer('knight', K.x, K.y, K.z, 4.2, 'person', 'cs.talk', task); else offer('knight', K.x, K.y, K.z, 3, 'person', told('done') ? 'cs.up' : 'cs.talk', () => (told('done') ? X.hop({ x: 1.4, y: F3, z: Q.PT.z + 2.4, yaw: PI, quick: true }) : say(A.knight, 'cs.k4', 3.6)));
    for (const o of guards) if (!told(o.key) && !o.a.taken) offer(o.key, o.g.x, o.g.y, o.g.z, 3.6, 'ask', 'do.puzzle', () => pass(o), t.of?.(o.g.name));
    if (!told('dragon')) offer('dragon', D.x, D.y, D.z + 2, 6.5, 'ask', 'do.puzzle', dragon); else if (!told('done')) offer('braid', B.x, F2, B.z, 3, 'rope', 'cs.up1', grab); if (told('done') || p.y > F3 - 0.5) { offer('braid', B.x, F2, B.z, 2.4, 'rope', 'cs.up1', grab); const a = A.princess.at('chest'); offer('princess', a.x, F3, a.z, 2.6, 'heart', 'cs.talk', chat); }
  }
  let said = 0; const chat = () => { A.princess.play('talk', { once: true }); talk(A.princess, 'cs.c' + (1 + said++ % 4), 3.6); };

  // ------------------------------------------------------------ on the way up: stand still for a moment and the lens turns to what you jump to next. Your own thumb goes before it
  const nextOf = new Map(), aimOf = i => { for (let k = i + 1; k < C.way.length; k++) { const q = C.way[k], s = [].concat(q.s)[0]; if (q.walls) return { x: (q.walls[0].x + q.walls[1].x) / 2, z: q.walls[0].z }; if (s && !q.stroll) return s; } return null; };
  C.way.forEach((q, i) => { const a = aimOf(i); if (a) for (const s of [].concat(q.s)) if (s) nextOf.set(s, a); }); const L1 = Q.path, first_ = C.way.find(q => [].concat(q.s)[0]?.look === 'sk_step').s; let rested = 0, mine = 0, turning = 0;
  const landing = {};
  function guide(dt) {
    mine = cam.hands > 0 ? 3 : max(0, mine - dt); const g = p.ground, still = g && !busy && !film && !inside && !mine && hypot(p.vx, p.vz) < 1.5; rested = still ? rested + dt : 0; let a = still && nextOf.get(g);
    if (still && !a && p.y > L1.y0 - 1.4 && p.y < L1.y1 + 0.8 && hypot(p.x - L1.x, p.z - L1.z) < L1.r1 + 1) { let u = atan2(p.x - L1.x, p.z - L1.z) * 180 / PI; while (u > L1.a0 + 40) u -= 360; while (u < L1.a0 - 320) u += 360; const v = (u - 42) * PI / 180; a = u < L1.a1 + 16 ? first_ : { x: L1.x + sin(v) * L1.r1, z: L1.z + cos(v) * L1.r1 }; } // round the first tower: along the path
    // Aim a little ahead of moving stones. The stored x,z mark the
    // middle of the motion, sometimes over two metres from the platform.
    if (a?.move) a = solidAt(a, (X.W?.t ?? real) + 0.4, landing);
    const d = a && rested > 0.12 ? wrap(atan2(a.x - p.x, a.z - p.z) - cam.yaw) : 0; let to = clamp(d * 3.2, -2.4, 2.4);
    if ((!still && g || p.sinking) && !busy && !film && !inside && !mine) for (const T of [Q.A, Q.B]) { // you move close along a great tower: the lens swings to its outside, not against the stones
      const x = T.x - p.x, z = T.z - p.z, l = hypot(x, z); if (l > T.r + 7 || l < T.r || p.y > T.y - 1.5 || p.y < 3) continue; const e = wrap(cam.yaw + PI - atan2(x, z)), k = clamp((1.75 - abs(e)) / 0.5) * clamp((T.r + 7 - l) / 2); to = (e < 0 ? -1 : 1) * 1.9 * k;
    }
    // Let the player keep their take-off heading through the jump.
    turning = g || p.sinking ? calm(turning, to, dt, 9) : 0; /* sliding down a tower is no jump: there the lens may turn */ if (abs(turning) > 0.004 && !mine && !busy && !film && !inside) cam.yaw = wrap(cam.yaw + turning * dt);
  }

  // ------------------------------------------------------------ every picture
  let call = 6, still = 0, look_ = 0, rung = null;
  const indoors = () => (inside ? 1 : 0);
  function update(dt, now) {
    real = now; for (let i = naps.length - 1; i >= 0; i--) if ((naps[i][0] -= dt) <= 0) { const [, r] = naps[i]; naps.splice(i, 1); r(); }
    const at = X.me; open_(at); room = calm(room, indoors(), dt, 5); if (room < 0.002) room = 0; cam.indoors = room; w.hush = room > 0.5 || at.x < -98 /* DEMON: the island lies far behind you */ ? 1 : high ? 0.7 : 0; outside(); if ((look_ -= dt) < 0) { look_ = 0.15; behind(at); }
    if (F) { suits(dt, at); live(dt, at); F.update(dt); for (const a of [A.knight, A.princess, A.dragon, ...(A.villagers || []), ...guards.map(o => o.a)]) if (hypot(a.at().x - at.x, a.at().y - at.y, a.at().z - at.z) < 7) a.look(at.x, at.y + 1.2, at.z); else a.look(null); }
    for (const k in doors) { const d = doors[k]; if (d.up !== undefined && d.k < 1) d.k = min(1, d.k + dt / 1.6); if (d.g) { d.g.position.y = d.y + 3.05 * ease(d.k || 0); d.g.visible = d.k < 1 && abs(at.y - d.y) < 6 && hypot(at.x - d.g.position.x, at.z - d.g.position.z) < 34; } }
    if (F && !told('seen') && !film && !busy) { if (hypot(at.x, at.z - 60) < 14 && at.y < 3 && p.ground && !document.querySelector?.('.sky-map')) { if ((still += dt) > 1.4) arrive(); } else if (told('task')) tell('seen'); }
{ // the bells along the way ring when you pass; nothing is kept there. The last one is the bridge of the castle
      const b = p.ground && Q.bells.find(b => b.key !== 'rim' && hypot(p.x - b.x, p.z - b.z) < b.r + 1.6 && abs(p.y - b.y) < 1.2); if (b && b !== rung) { play('ding', { pitch: 0.8, at: [b.x, b.y, b.z] }); w.fx.burst?.('petals', b.x, b.y + 1.4, b.z); const k = 'r' + Q.bells.indexOf(b); if (!told(k)) { tell(k); ui.say(t('cs.' + k), { icon: 'bell', ms: 3000 }); } } if (b || p.y < 8) rung = b || null; }
    if (F && told('task') && !told('dragon') && !film && !busy && !talks.length && (call -= dt) < 0) { call = 24 + Math.random() * 14; if (at.y < F0 - 2 || at.y > F2 - 1) { A.princess.play('call', { once: true }); say(A.princess, 'cs.help', 2.6, { far: true }); play('horn_far', { pitch: 1.6, vol: 0.5 }); } }
    { const fall = p.ground || inside ? 0 : clamp((-p.vy - 13) / 15); X.sound?.loop?.('cs_wind', (at.y > 14 || fall > 0) && !inside ? 'wind_high' : null, { vol: min(1, clamp((at.y - 14) / 40, 0, 1) * 0.5 + fall * 0.6) }); } // and it blows past your ears when you fall
    X.sound?.loop?.('cs_snore', F && told('dragon') && at.y > F2 - 2 ? 'snore' : null, { at: [D.x, D.y + 1, D.z], reach: 6 });
    { // from the grass you see the castle; in a long fall the lens looks along with you
      up_ = max(0, up_ - dt); const dx = Q.RC[0] - at.x, dz = Q.RC[1] - at.z, a = abs(wrap(atan2(dx, dz) - cam.yaw)), l = hypot(dx, dz), low = clamp((5 - at.y) / 2), to = clamp((1.25 - a) / 0.6) * clamp((l - 34) / 16) * low, still_ = hypot(p.vx, p.vz) < 1.2 ? 1 : 0.8, hand = clamp((0.55 - cam.pitch) / 0.2);
      const rise = Math.atan2(F0 + 14 - at.y, l) * 0.58 - 0.06; cam.sky = room > 0.1 || busy || film ? 0 : p.breeze ? 0.14 : up_ > 0 ? cam.pitch + min(0.42, Math.atan2(F0 + 6 - at.y, l) * 0.72) : p.ground || p.y < 6 && p.vy > -12 ? max(0, cam.pitch + min(0.25, rise)) * to * still_ * hand * (cam.home ? 0 : 1) /* in a home (habitat.js) you look at who lives there, not at the towers */ : -0.3 * clamp((-p.vy - 13) / 9);
    }
    guide(dt); offers(); balloons(dt); shoot(dt); if (busy === 'braid') cam.orbit?.({ x: 0.0018 * 60 * dt * 6, y: 0 }, dt);
  }
  // ------------------------------------------------------------ the lens stays in the room (lens.js, as in the haunted house); only when the camera follows you, so a fight or a film keeps its own picture
  const O = {}, sp = { back: 3, rise: 0.6 }, walls = [], N = new THREE.Vector3(), P0 = new THREE.Vector3(), G_ = new THREE.Vector3(), follow = cam.follow;
  function roomLens(dt, snap) {
    const k = ease(room); if (k < 0.02) return; const n = cam.now, tall = camera.aspect < 0.85, hx = n.x, hz = n.z, hy = n.y + 1.32, yaw = n.yaw, e = clamp(n.pitch, 0.02, 0.9), dist = tall ? 3.4 : 3.1;
    if (snap || real - (walls.t ?? -9) > 0.25 || hypot(hx - walls.x, hz - walls.z) > 1) { walls.t = real; walls.length = 0; walls.x = hx; walls.z = hz; for (const s of C.solids) if ((s.wall || s.lens) && abs(s.cx - hx) < (s.r || s.hx) + 5 && abs(s.cz - hz) < (s.r || s.hz) + 5) walls.push(s); }
    lensAt(walls, hx, hy, hz, yaw, clamp(sin(e) * dist, 0.2, 1.7), cos(e) * dist, O); if (snap) { sp.back = O.back; sp.rise = O.rise; } sp.back = O.back < sp.back ? max(O.back, calm(sp.back, O.back, dt, 22)) : calm(sp.back, O.back, dt, 3.5); if (sp.back > O.hard) sp.back = O.hard; sp.rise = min(O.cap, calm(sp.rise, O.rise, dt, 9));
    N.set(hx - sin(yaw) * sp.back, hy + sp.rise, hz - cos(yaw) * sp.back); P0.copy(camera.position); camera.position.lerpVectors(P0, N, k); V.set(hx + sin(yaw) * 3, hy - sp.rise * 0.72 + 0.12 - Math.tan(min(0, n.pitch - 0.02)) * 5, hz + cos(yaw) * 3); if (k < 1) { camera.getWorldDirection(G_).multiplyScalar(5).add(P0); V.lerpVectors(G_, V, k); } camera.lookAt(V);
  }
  if (follow) cam.follow = (at, dt, L) => { const o = follow(at, dt, L); roomLens(dt, L?.snap); return o; };
  // the hands go with the climbing: still when you hang still, backwards when you go down
  const stopHands = X.ui.each?.(dt => { const m = X.you?.motion; if (busy === 'braid' && m?.kind === 'climb') { m.t += dt * (moving - 1); if (m.t < 0) m.t += 5.2; } });
  // look up at the castle for a moment (the gong), and always a little when you stand on the grass before it
  let up_ = 0; const gaze = sec => { up_ = max(up_, sec); };
  // for the tests: ?at=name
  const HERE = { gate: [0, 0, 27, PI], rim: [0, 0, 63, PI], village: [0, 0, 40, PI], bridge: [0, F0, DZ + 2.6, PI], hall: [0, F0, DZ - 20, PI], knights: [-2.6, F0, DZ - 26.8, PI * 0.93], kitchen: [-9, F0, DZ - 39, -PI / 2], armoury: [9, F0, DZ - 39, PI / 2], stairs: [10.8, F0, DZ - 27.5, 0], library: [5, F1, DZ - 22, -PI / 2], throne: [0, F1, DZ - 28, PI], landing: [-10.8, F1, DZ - 30, 0], terrace: [-6, F2, DZ - 22, PI], dragon: [2, F2, DZ - 26, PI], braid: [0.6, F2, DZ - 35.8, PI], top: [1.4, F3, DZ - 39.6, PI], ...Object.fromEntries(Q.bells.map((r, i) => ['r' + i, [r.x, r.y, r.z, PI]])) };
  const where = n => { const [x, y, z, yaw] = HERE[n] || HERE.rim; return { x, y, z, yaw }; };
  build(); gates(); shut('g1'); shut('g2'); const ready = people().catch(e => console.warn('sky: the castle without people', e));
  // the one quiet line at the top: what comes next
  const wish = () => { const K = Q.knight; if (!told('task') && !told('done')) return { key: 'cs.w1', text: ['cs.w1'], icon: 'person', x: K.x, y: K.y, z: K.z }; const k = told('done') ? null : told('dragon') ? ['cs.w5', 'rope'] : told('g2') ? ['cs.w4', 'duel'] : told('g1') ? ['cs.w3', 'duel'] : p.y > F0 - 4 ? ['cs.w2', 'duel'] : ['cs.go', 'grow']; return k && { key: k[0], text: [k[0]], icon: k[1], soft: true }; };
  return {
    get wish() { return wish(); }, get near() { return near; }, get busy() { return busy; }, get view() { return view || (p.y > F3 - 0.5 && hypot(p.x, p.z - Q.PT.z) < 4.6 ? TOP : null); }, update, hands, where, first: () => ready, pose() {}, stop() { if (busy) letGo(false); },
    extra, relight() { shown = null; }, gaze, get folk() { return F; }, get room() { return inside; }, rooms, A, armour, doors, say, scenes: { arrive, task, dragon, braidFilm, twist, grab, pass }, told, tell,
    dispose() { gone.v = true; room = 0; inside = null; outside(); if (follow) cam.follow = follow; stopHands?.(); for (const [, r] of naps.splice(0)) r(); layer.remove(); css.remove(); for (const k in doors) doors[k].g?.removeFromParent(); for (const k in rooms) rooms[k].removeFromParent(); w.lampsOf(); X.sound?.loop?.('cs_wind', null); X.sound?.loop?.('cs_snore', null); F?.dispose(); },
  };
}

// ------------------------------------------------------------ the story above, and beside it the race (race.js, race_look.js) and the cannon before the gate (cannon.js).
// Each has its own button; while one of them has your hands the others wait. L.race and L.cannon are for the tests and for Samen spelen.
export function createCastle(X) {
  const N = createFoes(X, () => V.way?.K.stands); // the demon castle: who stands there
  const S = createStory(X), G = createGong(X, S.gaze && { gaze: s => S.gaze(s) }), K = createCannon(X), D = lastDoor(X, { F0: X.C.plan.F0, DZ: X.C.plan.DZ, relight: S.relight }, S.extra), V = demonGate(X), H = createRopeGuide(X, { say: (k, sec) => X.ui.say(X.t(k), { icon: 'rope', ms: sec * 1000 }) }), L = Object.defineProperties({}, Object.getOwnPropertyDescriptors(S)), get = o => { for (const k in o) Object.defineProperty(L, k, { get: o[k], configurable: true, enumerable: true }); };
  get({
    busy: () => S.busy || K.busy || (G.busy ? 'race' : ''), view: () => K.view || G.view || N.hall?.view /* VESPER: the great moment */ || S.view, games: () => G.games, wish: () => G.wish || (D.near || X.me.x < -58 /* DEMON: no knight out there */ ? null : S.wish), /* the little pointer to the knight behind you would lie over the button of the door */
    near: () => { if (S.busy || G.busy) return null; if (K.busy) return K.near; let b = null; for (const o of [S.near, G.near, K.near, D.near, V.near, N.near]) if (o && !(b && b.d <= o.d)) b = o; return b; },
  });
  get({ foes: () => N.foes, lair: () => N.lair });
  return Object.assign(L, {
    first: at => Promise.all([S.first(at), V.first(at)]),
    race: G, cannon: K, rope: H, cards: D, demon: V, keep: N,
    update(dt, now) { S.update(dt, now); N.update(dt); G.update(dt); K.update(dt); D.update(dt, now); H.update(dt, X.W?.t ?? now); V.update(dt, X.W?.t ?? now); }, pose(at, x) { S.pose(at, x); K.pose(x); }, hands(r) { if (S.busy) S.hands(r); else if (K.busy) K.hands(r); },
    stop() { S.stop(); K.stop(); }, where: n => (n === 'gong' ? G.where() : n === 'cannon' ? K.where() : V.where(n) || S.where(n)), dispose() { N.dispose(); V.dispose(); D.dispose(); G.dispose(); K.dispose(); H.dispose(); S.dispose(); },
  });
}

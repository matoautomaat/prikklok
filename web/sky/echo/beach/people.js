// Coral Beach: the people. The figures of the lands (echo/folk.js) in beach clothes: shorts, loose shirts, summer dresses, sandals, straw hats. Everybody is an adult.
// They play a real rally, queue for ice cream, turn the skewers, dance on the shared beat, lie in the sun, stand in the waves. The rally itself is only numbers (echo/beach/rally.js).
//   const P = await createPeople({ C, w, L, now, t, ui, quiet = () => false })    P.update(dt, t, { me, night, dance, sea })    P.guard P.cook P.vendor P.game (the rally)    P.items the things in hands
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createFolk } from '../folk.js';
import { DATA, ROW, NB } from '../folk_draw.js';
import { G, LONG, MOVES } from '../folk_moves.js';
import { DANCES, SIX, beatOf, fresh, poseOf, tempo } from '../dances.js';
import { danceAt } from './dj.js';
import { BEDS, CART, COURT, FLOOR, GRILL, STAGE, TOWELS, TOWER, shoreOf } from '../../places/skerry_beach.js';
import { createRally } from './rally.js';
import { moves as MATCH } from './volley_body.js';
import { createLines, createMen, guardAt, heightAt, walkTo } from './men.js';
const { sin, cos, min, max, hypot, atan2, PI, abs } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------ moves of the beach. P.t runs from the start of the move
const both = (g, h, x, y, z, grip) => { h(g, 0, x, y, z, grip); h(g, 1, x, y, z, grip); }, still = g => { g[G.side] = g[G.roll] = g[G.hr] = g[G.hy] = g[G.hp] = 0; };
const beach = {
  bready(P, g, t, { hand }) { still(g); both(g, hand, -.14, .98 + .02 * sin(t * 5), .30, 'palm'); g[G.lean] = .26; g[G.up] = -.09 + .015 * sin(t * 5); g[G.hp] = -.2; P.quick = 2; },
  bbump(P, g, t, { hand }) { still(g); const k = soft(t / .22), o = soft((t - .3) / .4); both(g, hand, -.03, .88 + .34 * k - .2 * o, .40, 'fold'); g[G.lean] = .3 - .24 * k; g[G.up] = -.16 + .17 * k; g[G.hp] = -.25; P.quick = 3; P.face = 'happy'; },
  bset(P, g, t, { hand }) { still(g); const k = soft(t / .2); both(g, hand, -.10, 1.44 + .20 * k, .16, 'up'); g[G.up] = -.08 + .12 * k; g[G.hp] = -.38; P.quick = 3; P.face = 'open'; },
  bspike(P, g, t, { hand }) { still(g); const k = clamp(t / .5), a = soft((t - .16) / .14); hand(g, 0, -.20 + .1 * a, 1.72 - .42 * soft((t - .3) / .3), -.12 + .5 * a, 'up'); hand(g, 1, -.22, 1.45 - .4 * a, .24, 'up'); g[G.up] = .52 * sin(PI * k); g[G.kL] = g[G.kR] = .5 * sin(PI * k); g[G.lean] = -.16 + .36 * a; P.quick = 4; P.face = 'wow'; },
  bdive(P, g, t, { hand }) { still(g); both(g, hand, -.06, 1.55, .18, 'fold'); g[G.hp] = -.45; P.quick = 3; P.face = 'wow'; },
  blie(P, g, t, { hand }) { still(g); both(g, hand, -.08, 1.44, -.13, 'temple'); g[G.hp] = .12; g[G.kL] = .85 + .05 * sin(t * .5); g[G.fz] = 0; P.face = sin(t * .13 + P.slot) > -.3 ? 'shut' : 'open'; },
  blook(P, g, t, { hand }) { still(g); both(g, hand, -.085, 1.40, .17, 'cup'); g[G.hy] = .75 * sin(t * .32); g[G.twist] = .3 * sin(t * .32); },
  bcone(P, g, t, { hand }) { const u = t % 5.2, k = soft(u / .4) * (1 - soft((u - 1.5) / .5)); hand(g, 0, -.13 + .09 * k, 1.05 + .235 * k, .25 - .06 * k, 'carry'); g[G.hp] = -.02 + .10 * k * (1 + .5 * sin(t * 9)); P.face = k > .7 ? (sin(t * 9) > 0 ? 'talk' : 'happy') : 'happy'; },
  bscoop(P, g, t, { hand }) { hand(g, 0, -.10 + .10 * sin(t * 2.1), 1.02 + .03 * sin(t * 4.2), .36, 'fist'); hand(g, 1, -.14, 1.06, .28, 'carry'); g[G.lean] = .16; g[G.hp] = .12; P.face = 'happy'; },
  bturn(P, g, t, { hand }) { const u = t % 3, k = soft(u / .4) * (1 - soft((u - 1.7) / .4)); hand(g, 0, -.16 + .14 * sin(t * .8), 1.10 - .06 * k, .36, 'pole'); hand(g, 1, -.20, .94, .07, 'hip'); g[G.lean] = .14 + .06 * k; g[G.hp] = .16; g[G.R + 3] += .5 * sin(t * 6) * k; P.face = 'happy'; },
  bdeck(P, g, t, { hand }) { hand(g, 0, -.14 + .05 * sin(t * 4.3), 1.03, .33, 'table'); hand(g, 1, .02, 1.44, .06, 'shy'); g[G.up] = .02 * abs(sin(t * 4.3)); g[G.hp] = .14 + .08 * sin(t * 8.6); g[G.roll] = .06 * sin(t * 4.3); P.face = 'happy'; },
  bwade(P, g, t, { hand }) { const s = sin(t * 1.4 + P.slot); hand(g, 0, -.38, 1.0 + .05 * s, .18, 'spread'); hand(g, 1, -.38, 1.0 - .05 * s, .18, 'spread'); g[G.twist] = .35 * s; P.face = 'happy'; },
  bsplash(P, g, t, { hand }) { const k = soft(t / .25), o = soft((t - .35) / .4); both(g, hand, -.12, .92 + .36 * k - .3 * o, .22 + .3 * k - .2 * o, 'palm'); g[G.lean] = .32 - .4 * k + .1 * o; P.quick = 3; P.face = 'laugh'; },
  bswim(P, g, t, { hand }) { still(g); for (const s of [0, 1]) { const a = t * 3 + s * PI; hand(g, s, -.17, 1.18 + .52 * cos(a), .05 + .34 * sin(a), 'up'); } g[G.roll] = .12 * sin(t * 3); g[G.hp] = -.75; g[G.kL] = .22 * max(0, sin(t * 7)); g[G.kR] = .22 * max(0, -sin(t * 7)); P.quick = 3; },
  bdance(P, g, t, { hand }) { const D = P.step; if (!D) return; still(g); hand(g, 0, D.R[0], D.R[1], D.R[2], D.R[1] > 1.35 ? 'up' : 'fist'); hand(g, 1, -D.L[0], D.L[1], D.L[2], D.L[1] > 1.35 ? 'up' : 'fist'); g[G.up] = D.y; g[G.side] = D.x; g[G.fz] = D.z; g[G.lean] = (D.tip + D.chest[0]) * .8; g[G.twist] = D.turn + D.chest[1]; g[G.roll] = D.lean + D.chest[2]; g[G.hp] = D.head[0]; g[G.hr] = D.head[2]; g[G.kL] = clamp((D.l[1] - .085) * 3.4); g[G.kR] = clamp((D.r[1] - .085) * 3.4); P.quick = 3.2; P.face = 'happy'; },
};
Object.assign(beach, MATCH); Object.assign(LONG, { bbump: .7, bset: .6, bspike: .75, bdive: 1.5, bsplash: 1.1 });

// ------------------------------------------------------------ clothes: which bones are bare here (arms of a loose shirt, legs under shorts)
const BARE = { visitor1: ['shl', 'shr', 'fal', 'far'], visitor3: ['shl', 'shr', 'fal', 'far'], keeper: ['shl', 'shr'], keeper1: ['shl', 'shr'], keeper2: ['shl', 'shr'] };
function dress(F, kind, L) {
  const N = F.D.extras.bones.human.map(q => q[0]), bare = new Set((BARE[kind] || []).map(k => N.indexOf(k))), done = new Map(); if (!bare.size) return;
  for (const [, , g] of L.meshes) { const c = g.attributes.color; if (!done.has(c)) { const a = c.array.slice(), J = g.attributes.skinIndex, W = g.attributes.skinWeight; for (let i = 0; i < J.count; i++) { let b = 0; for (let k = 1; k < 4; k++) if (W.array[i * 4 + k] > W.array[i * 4 + b]) b = k; if (bare.has(J.array[i * 4 + b])) { a[i * 4 + 1] = 0; a[i * 4 + 3] = 153; } } const n = new THREE.BufferAttribute(a, 4, true); done.set(c, n); } g.setAttribute('color', done.get(c)); }
}
const K = new THREE.Color(), TOPS = ['#ff7f6b', '#3fb8b0', '#ffc94a', '#5aa7e0', '#fff4de', '#f58fb0', '#8fd06a', '#ff9d4d'], PANTS = ['#2f7f9c', '#f2644f', '#4a63a8', '#fff1d8', '#2f9c86', '#d9574c', '#f0b440', '#6a5aa8'];
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), Y = new THREE.Matrix4(), v = new THREE.Vector3(), HID = new THREE.Matrix4().makeScale(0, 0, 0);

export async function createPeople({ C, w, L, now, t, ui, quiet = () => false }) {
  const low = w.tier === 'low', [F, M] = await Promise.all([createFolk({ w, look: w.look, kinds: ['visitor0', 'visitor1', 'visitor3', 'keeper1'] }), createMen({ w, moves: beach })]), g = C.ground, bones = F.D.extras.bones.human.map(q => q[0]), HEAD = bones.indexOf('head'), root = new THREE.Group(), list = []; root.name = 'beach-people-things'; w.scene.add(root); for (const k in beach) { MOVES.visitor[k] = beach[k]; MOVES.keeper[k] = beach[k]; }
  for (const k of ['visitor0', 'visitor1', 'visitor3', 'keeper1']) dress(F, k, F.D.lot(k));
  // things in hands and on heads: one drawing for each sort
  const items = {}, item = (k, n) => { const m = new THREE.InstancedMesh(L.make[k], L.plain, n); m.name = 'beach-' + k; m.frustumCulled = false; m.count = 0; root.add(m); items[k] = { m, n: 0 }; }; for (const [k, n] of [['hat', 9], ['cap', 1], ['cone0', 5], ['cone2', 5], ['skewer', 12], ['coconut', 6], ['glass', 1], ['board', 1], ['tongs', 1]]) item(k, n);
  const FAR = { hat: 30, cap: 24, board: 40, shade: 14, tongs: 7 }, put = (k, M) => { const q = items[k], e = M.elements, c = w.camera.position; if ((e[12] - c.x) ** 2 + (e[14] - c.z) ** 2 > (FAR[k] || 14) ** 2) return; /* a cone in a hand is a dot from there */ if (q.n < q.m.instanceMatrix.count) q.m.setMatrixAt(q.n++, M); };
  let count = 0; function add(kind, variant, x, z, yaw, o = {}) {
    const f = kind === 'hunk' ? M.F : F, a = f.make(kind, { variant, size: o.size || 1 }), reach = a.reach = kind === 'hunk' ? .75 : .48 /* so many people: the plain ones get their simple shape a little sooner */, q = { a, f, x, z, yaw, y: null, tip: 0, lift: 0, hold: null, hat: null, home: [x, z, yaw], ...o }, n = count++, at = a.slot * ROW * 4 + DATA;
    const tone = (i, h) => { K.set(h); F.D.rows.set([K.r, K.g, K.b], at + i * 4); }; if (f === F) { tone(2, o.top || TOPS[(n * 3) % TOPS.length]); tone(4, o.pants || PANTS[(n * 5 + 1) % PANTS.length]); tone(5, o.shoe || '#c99a66'); if (o.trim) tone(3, o.trim); }
    const tick = a.tick; a.tick = dt => { tick(dt); if (q.tip || q.lift) tilt(a, q.tip, q.lift, q.roll || 0, f); else a.mx = a.my = a.mz = undefined; }; a.set(x, q.y ?? g(x, z), z, yaw); if (o.move) a.play(o.move); a.t = n * 1.7; list.push(q); return q;
  }
  // the whole body turned over: who lies down, dives or swims. About the feet, then lifted
  const T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), T3 = new THREE.Matrix4(); function tilt(a, tip, lift, roll, f) {
    T1.makeTranslation(-a.x, -a.y, -a.z).premultiply(T2.makeRotationY(-a.yaw)).premultiply(T2.makeRotationZ(roll)).premultiply(T2.makeRotationX(tip)).premultiply(T2.makeRotationY(a.yaw)).premultiply(T2.makeTranslation(a.x, a.y + lift, a.z)); const R = f.D.rows, o = a.slot * ROW * 4;
    for (let b = 0; b < NB; b++) { T3.fromArray(R, o + b * 16).premultiply(T1); T3.toArray(R, o + b * 16); } const l = a.height * .5; a.mx = a.x + sin(a.yaw) * sin(tip) * l; a.mz = a.z + cos(a.yaw) * sin(tip) * l; a.my = a.y + lift + cos(tip) * l;
  }
  // ---- volleyball: two pairs
  const game = createRally({ court: COURT, ground: g }), looks = [['hunk', 1, {}], ['visitor', 0, { top: '#ffc94a', pants: '#f2644f' }], ['visitor', 5, { top: '#3fb8b0', pants: '#fff1d8' }], ['visitor', 8, { top: '#5aa7e0', pants: '#fff1d8' }]];
  const team = game.players.map((p, i) => { const [k, n, o] = looks[i]; return add(k, n, p.x, p.z, p.yaw, { ...o, move: 'bready', play: p }); });
  // ---- the ice cream cart: who scoops, who waits, who eats
  const spot = (q, a, d) => [q.x + a * cos(q.yaw) + d * sin(q.yaw), q.z - a * sin(q.yaw) + d * cos(q.yaw)], face = (x, z, q) => atan2(q.x - x, q.z - z);
  const [vx, vz] = spot(CART, 0, -.95), vendor = add('keeper', 1, vx, vz, CART.yaw, { top: '#fff4de', pants: '#f58fb0', move: 'bscoop', hold: 'cone0', hat: 'hat' });
  const queue = [0, 1].map(i => { const [x, z] = spot(CART, -.7 - i * .35, 1.55 + i * .95); return add('visitor', [9, 4][i], x, z, face(x, z, CART), { hat: i ? 'hat' : null }); });
  { const [x, z] = spot(CART, 2.7, 1.1); add('visitor', 13, x, z, -.9, { move: 'bcone', hold: 'cone2', hat: 'hat' }); if (!low) add('visitor', 12, x + .2, z + 1.25, -2.3, { move: 'bcone', hold: 'cone0' }); }
  // ---- the grill
  const [gx, gz] = spot(GRILL, -.1, -.85), cook = add('hunk', 2, gx, gz, GRILL.yaw, { move: 'bturn', tool: 'tongs', job: 'cook' }); { const [x, z] = spot(GRILL, -.9, 1.7); add('visitor', 17, x, z, face(x, z, GRILL) + .5, { move: 'bcone', hold: 'skewer' }); if (!low) { const [a, b] = spot(GRILL, .6, 1.9); add('visitor', 20, a, b, face(a, b, GRILL) - .3, { move: 'talk', hat: 'hat' }); } }
  // ---- the party
  const [dx, dz] = spot(STAGE, 0, -.95), dj = add('visitor', 21, dx, dz, STAGE.yaw, { y: STAGE.y, move: 'bdeck', hat: 'cap', top: '#8fd06a' }), dancers = [[-1.7, -1.3], [.3, -2.0], [-1.6, 1.4], [.9, 1.5], [2.0, -.4]].slice(0, low ? 4 : 5).map(([a, b], i) => add('visitor', [4, 1, 8, 13, 5][i], FLOOR.x + a, FLOOR.z + b, STAGE.yaw + PI + (i - 2) * .3, { move: 'bdance', dance: fresh(), base: STAGE.yaw + PI + (i - 2) * .3, hat: i === 3 ? 'hat' : null }));
  // ---- lying down (in trousers: a knee is up): two on beds, one on a towel, somebody who sits with a coconut
  for (const [i, n] of [[1, 25], [3, 9]]) { const [x, z, yaw] = BEDS[i]; add('visitor', n, x + sin(yaw) * .98, z + cos(yaw) * .98, yaw, { move: 'blie', tip: -PI / 2, lift: .50 }); } { const [x, z, yaw] = TOWELS[1]; add('visitor', 5, x + sin(yaw) * .9, z + cos(yaw) * .9, yaw, { move: 'blie', tip: -PI / 2, lift: .19 }); } { const [x, z, yaw] = TOWELS[3], q = add('visitor', 0, x, z, yaw, { move: 'sit', hold: 'coconut', hat: 'hat' }); q.a.seat = .09; q.a.stay(true); }
  // ---- the lifeguard on the tower
  const guard = add('hunk', 0, TOWER.x + .55, TOWER.z + .5, 0, { y: C.towerY, move: 'blook', job: 'guard' }), strong = [guard, team[0], cook];
  // ---- in the water: two who splash each other, one who swims his lengths
  const wade = [[-68, 5.2, 1.1], [-66.2, 5.6, -1.6]].map(([x, d, yaw], i) => add('visitor', [12, 21][i], x, shoreOf(x) + d, yaw, { move: 'bwade', next: 2 + i * 1.7 })), swim = add('visitor', 5, -60, shoreOf(-60) + 11, PI / 2, { move: 'bswim', tip: 1.36, swim: true, top: '#2f7f9c' });
  // ---- two who stroll along the boulevard
  const walk = low ? [] : [0, 1].map(i => add('visitor', [0, 9][i], -44, 43.6 + i * .8, -PI / 2, { stroll: i, hat: i ? null : 'hat' })), WAY = [[-43, 44.6], [-50, 43.6], [-62, 43], [-70, 43.3]], len = WAY.slice(1).map((q, i) => hypot(q[0] - WAY[i][0], q[1] - WAY[i][1])), whole = len.reduce((a, b) => a + b);
  const dark = new THREE.InstancedMesh(new THREE.CircleGeometry(.34, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x5a4632, transparent: true, opacity: .26, depthWrite: false }), list.length); dark.name = 'beach-shade'; dark.frustumCulled = false; dark.renderOrder = 1; root.add(dark);
  const headTop = q => { const r = q.f.D.extras.folk[q.a.kindKey].rest[HEAD]; return r; }, ball = new THREE.Mesh(L.ballG, L.plain); ball.name = 'beach-ball'; root.add(ball);
  const skew = []; for (let i = 0; i < 5; i++) skew.push([-.7 + i * .3, i]);
  let when = 0, there = false, met = 0; const lines = ui && t ? createLines({ root: ui, camera: w.camera, t }) : null, WORD = q => (job[0] === 'party' && q !== team[0] ? 'bc.m4' : q === guard ? 'bc.m0' : q === team[0] ? 'bc.m1' : job[1] === 'surf' ? 'bc.m3' : 'bc.m2');
  // ---- the day of the lifeguard and of the grill master: the sun is up, it goes down, there is a party
  const PARTY = [[-3.1, .3], [2.9, 1.7]].map(([a, b]) => [FLOOR.x + a, FLOOR.z + b]), TOWATER = [[-72, 47], [-72, 54.5], [-70.3, 57.5], [-70.3, 61.4]]; let job = ['', ''];
  function days(dt, t, ms, me, night, hour) {
    const party = hour >= .75 || hour < .04, eve = hour >= .54 && !party, far = hypot(me.x - FLOOR.x, me.z - FLOOR.z) > 70 && hypot(me.x - TOWER.x, me.z - TOWER.z) > 70;
    [[guard, party ? 'party' : 'round', 0], [cook, party ? 'party' : eve ? 'surf' : 'cook', 1]].forEach(([q, want, i]) => {
      const S = want === 'round' ? guardAt(ms / 1000, C) : null, along = want === 'surf' ? surf(t) : null;
      if (job[i] !== want) { const first = !job[i]; job[i] = want; const goal = S ? [S.x, S.z] : along ? [along.x, along.z] : want === 'cook' ? [gx, gz] : PARTY[i]; q.way = first || far ? [] : [...(q === guard && heightAt(q.x, q.z, C) > g(q.x, q.z) + .3 ? [...(q.z > TOWER.z - 1.36 ? [[TOWER.x, TOWER.z - 1.2]] : []), [TOWER.x, TOWER.z - 6.5]] : []) /* down by the stairs */, ...(q === cook ? (want === 'surf' ? TOWATER : want === 'cook' && q.z > 56 ? [...TOWATER].reverse() : []) : S ? [[TOWER.x, TOWER.z - 6.5]] : []), goal]; if (!q.way.length) { q.x = goal[0]; q.z = goal[1]; } q.dance = q.dance || fresh(); }
      q.tip = q.lift = 0; q.board = 0; q.tool = ''; if (q.way.length) { const goal = S || along; if (goal) q.way[q.way.length - 1] = [goal.x, goal.z]; /* his round goes on while he walks to it */ if (S && q.way.length === 1 && S.floor > g(S.x, S.z) + .3 && heightAt(q.x, q.z, C) < g(q.x, q.z) + .3) q.way.unshift([TOWER.x, TOWER.z - 6.5], [TOWER.x, TOWER.z - 1.2]); /* and up by the stairs */ const there = walkTo(q, q.way, dt, 1.7); q.y = q === guard ? Math.max((h => h > (q.y ?? h) + .5 ? g(q.x, q.z) /* under the tower */ : h)(heightAt(q.x, q.z, C)), (q.y ?? -9) - dt * 3) /* or he lets go of the bar */ : null; q.a.play('idle'); if (!there) return; }
      if (S) { q.x = S.x; q.z = S.z; q.yaw = S.yaw; q.y = S.y; q.tip = S.tip; q.lift = S.lift; q.a.floor = S.floor; if (q.i !== S.i) { q.i = S.i; if (q.a.move !== S.move) q.a.play(S.move); q.a.t = S.t; } else if (!q.a.end && q.a.move !== S.move) { q.a.play(S.move); q.a.t = S.t; } if (S.move === 'mpush' || S.move === 'mpull') q.a.t = S.t; return; }
      q.y = null; if (along) { q0(q, along.x, along.z, along.yaw); q.board = 1; q.a.play('mboard'); return; }
      if (want === 'cook') { q.x = gx; q.z = gz; q.yaw = GRILL.yaw; q.tool = 'tongs'; if (!q.a.end) q.a.play('bturn'); return; }
      poseOf(this_.name, this_.beat, q.dance); q.a.step = q.dance; q.yaw = STAGE.yaw + PI + (i - .5) * .5 + q.dance.spin; q.a.play('bdance');
    });
    if ((idle -= dt) < 0) { idle = 11; if (job[1] === 'cook' && !cook.see) cook.a.play('mhair', { once: true }); }
  }
  let idle = 9; const this_ = { name: '', beat: 0 }, surf = t => { const u = (t * .95) % 68, back = u > 34, x = -44 - (back ? 68 - u : u), s = (x + 60) * 8 / 784; return { x, z: shoreOf(x) - 1.5, yaw: back ? atan2(1, s) : atan2(-1, -s) }; };
  return {
    F, M, strong, team, match: null, was: false, hush: false, late: 0, get says() { return !!lines?.on; }, get ready() { return there; }, /* joy.js */ root, list, game, items, guard, cook, vendor, dj, dancers, swim, get count() { return F.D.stat.near + F.D.stat.far + M.F.D.stat.near + M.F.D.stat.far; },
    danceName(ms) { return tempo.bpm ? danceAt(ms) : SIX[Math.floor(ms / 64000) % SIX.length]; },
    update(dt, t, { me, night = 0, dance = '', sea = -.5, mates = [], hour = .4 }) {
      const MT = this.match, on = MT?.live; if (on) MT.team(team, ball, dt); else if (this.was) MT.free(team, ball); this.was = on; if (!on) game.update(dt, MT ? { x: me.x, z: me.z, y: 99 } : me, MT ? [] : mates); /* the match (volley_play.js), else the friendly rally */ if (!on) for (const q of team) { const p = q.play; q.x = p.x; q.z = p.z; q.yaw = p.yaw; q.tip = p.dive > 0 ? 1.35 * soft((1.4 - p.dive) / .3) * soft(p.dive / .4) : 0; q.lift = q.tip ? .12 : 0; if (p.act) { q.a.play(p.act, { once: true }); p.act = ''; } }
      if (!on) { const b = game.ball; ball.position.set(b.x, b.y, b.z); ball.rotation.set(t * 5, t * 3, 0); }
      const ms = now(), name = dance || this.danceName(ms), D = DANCES[name], beat = beatOf(D, ms); this_.name = name; this_.beat = beat; for (const q of dancers) { poseOf(name, beat, q.dance); q.a.step = q.dance; q.yaw = q.base + q.dance.spin; } dj.a.t = beat * PI / 4.3;
      for (const q of wade) { if ((q.next -= dt) < 0) { q.next = 3 + 3 * ((sin(t * 7.3 + q.x) + 1) / 2); q.a.play('bsplash', { once: true }); q.wet = .3; } if (q.wet > 0 && (q.wet -= dt) <= 0) w.fx?.burst?.('water', q.x + sin(q.yaw) * .9, sea + .1, q.z + cos(q.yaw) * .9, { n: 6, scale: .8 }); }
      { const u = (t * .9) % 26, k = u < 13 ? u : 26 - u; q0(swim, -66.5 + k, shoreOf(-60) + 11.5, u < 13 ? PI / 2 : -PI / 2); swim.y = sea - 1.02; swim.lift = .95; swim.roll = .1 * sin(t * 3); }
      days(dt, t, ms, me, night, hour);
      if (this.hush) this.late += dt; /* they stand still for it */ for (const q of walk) { const L2 = whole * 2, u = ((t - this.late) * .85) % L2, back = u > whole; let s = back ? L2 - u : u, i = 0; while (i < len.length - 1 && s > len[i]) s -= len[i++]; const [ax, az] = WAY[i], [bx, bz] = WAY[i + 1], k = s / len[i], yaw = atan2(bx - ax, bz - az) + (back ? PI : 0), o = q.stroll ? .45 : -.45; q0(q, ax + (bx - ax) * k + cos(yaw) * o, az + (bz - az) * k - sin(yaw) * o, yaw); }
      // the evening: who lay in the sun gets up a little later than the sun does; they simply stay
      if ((when -= dt) < 0) { when = .5; for (const q of [vendor, ...strong, ...queue]) { const d = hypot(me.x - q.x, me.z - q.z); { const was = q.see; q.see = d < (q.play ? 4.4 : 3.4) && abs(me.y - q.a.y) < 2; if (q.see && !was && strong.includes(q) && !game.inside && !q.tip && q.a.move !== 'mpull' && !this.hush && lines?.say(q, WORD(q)) && !q.play && q.a.move !== 'bdance' && q.a.move !== 'mboard') q.a.play('mnod', { once: true }); } } }
      for (const q of list) { const y = q.y ?? g(q.x, q.z); q.a.set(q.x, y, q.z, q.yaw); if (q === vendor || q === guard || q === cook) q.a.look(q.see && !q.tip && q.a.move !== 'mpull' ? me.x : null, me.y + 1.4, me.z); if (q.play) { const b = on ? ball.position : game.ball; q.a.look(b.x, b.y, b.z); } }
      strong.forEach((q, i) => { if (q.talks > 0) q.talks -= dt; q.a.talk(q.talks > 0 || lines?.who === q); q.a.mood(q.a.move === 'bdance' && sin(t * .8 + i * 2) > .55 ? 'laugh' : 'open'); }); // they move their mouths when they say something, and laugh now and then while they dance
      F.update(dt); M.F.update(dt); lines?.update(dt, quiet());
      list.forEach((q, i) => { const a = q.a, lies = q.tip < -1, wet = q.swim || q.move === 'bwade'; if (wet || q.y === STAGE.y && !a.seen) dark.setMatrixAt(i, HID); else { const y = q.play ? g(q.x, q.z) : q.y ?? g(q.x, q.z); A.makeRotationY(q.yaw).setPosition(q.x - (lies ? sin(q.yaw) * .8 : 0), y + .075, q.z - (lies ? cos(q.yaw) * .8 : 0)); if (lies) A.multiply(B.makeScale(.9, 1, 2.6)); dark.setMatrixAt(i, A); } }); dark.instanceMatrix.needsUpdate = true;
      for (const k in items) items[k].n = 0; for (const q of list) { const R = q.f.D.rows;
        const a = q.a; if (!a.seen && a.d > 6) continue; const o = a.slot * ROW * 4; if (q.hat) { const r = headTop(q), cap = q.hat === 'cap'; A.fromArray(R, o + HEAD * 16); B.makeTranslation(r[0], r[1] + (cap ? .285 : .30), r[2] - .02); put(q.hat, A.multiply(B)); }
        const hand = (k, side = 'handR', up = 0) => { const h = a.at(side); A.makeTranslation(h.x + sin(a.yaw) * .05, h.y + .045 + up, h.z + cos(a.yaw) * .05).multiply(Y.makeRotationY(a.yaw)); put(k, A); }; if (q.hold) hand(q.hold); if (q.board) { A.makeTranslation(a.x + cos(a.yaw) * -.30, a.y + .98, a.z + sin(a.yaw) * .30).multiply(Y.makeRotationY(a.yaw)).multiply(B.makeRotationX(PI / 2 - .08)); put('board', A); } if (q.tool === 'tongs' && a.move === 'bturn') { const h = a.at('handR'); A.makeTranslation(h.x, h.y, h.z).multiply(Y.makeRotationY(a.yaw)).multiply(B.makeRotationX(.5)); put('tongs', A); } if (q === guard && q.a.move === 'blook' && !q.see) { A.fromArray(R, o + HEAD * 16); const r = headTop(q); A.multiply(B.makeTranslation(r[0], r[1] + .135, r[2] + .20)); put('glass', A); }
      }
      { const y = g(GRILL.x, GRILL.z) + 1.02; for (const [a, i] of skew) { const [x, z] = spot(GRILL, a, .13); A.makeTranslation(x, y, z).multiply(Y.makeRotationY(GRILL.yaw)).multiply(B.makeRotationX(-PI / 2)).multiply(T3.makeRotationY(t * .5 + i)); put('skewer', A); } }
      if (!there) there = ++met > 3 && !w.look.isWaiting?.(F.group) && !w.look.isWaiting?.(M.F.group); // no hats and glasses in the air before the people themselves can be drawn
      for (const k in items) { const q = items[k]; q.m.count = q.n; q.m.visible = q.n > 0 && there; q.m.instanceMatrix.needsUpdate = true; }
    },
    show(on) { F.group.visible = M.F.group.visible = root.visible = on; },
    dispose() { lines?.dispose(); F.dispose(); M.F.dispose(); dark.geometry.dispose(); dark.material.dispose(); dark.dispose(); root.removeFromParent(); for (const k in items) items[k].m.dispose(); },
  };
}
function q0(q, x, z, yaw) { q.x = x; q.z = z; q.yaw = yaw; }

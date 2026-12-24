// CHEN'S GARDEN: the guests who eat here and the people who cook and bring it. Who they are and what they do; how they are drawn and moved is
// in crowd_body.js, what they hold in crowd_things.js, where they can walk in crowd_way.js. Nobody in here exists.
// Nobody talks: no voices, no balloons, no talking mouths. You see it at their hands, their heads and how they lean to each other.
// Everybody has a list of things to do (todo): walk there, sit down, bring a dish. At the table they do one thing after the other (an act),
// each of a few steps; a step waits until the hand is really there, so nobody grasps in the air.
//
//   const crowd = await createCrowd({ w, look, at, seats, food, plan, yard, inn, kitchen, garden, t })      group: metres of the site
//   crowd.update(dt, me, cam, night)     me, cam: in the world
//   crowd.serve(seatId, kind) -> promise: a server brings it, resolved when it stands on the table      crowd.taken(seatId), crowd.hold(seatId, on)
//   crowd.greet()     who is near looks up and waves      crowd.rival(on, { x, y, z, yaw }), crowd.swing()     a server plays table tennis with you
//   crowd.near        somebody to wave at, for the button: { id, d, icon, label, use }
//   crowd.folk()      where everybody is, for who walks or looks: [{ x, z, y, h, r, sit, walk }], always the same list, metres of the site
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createBodies, G } from './crowd_body.js';
import { createWay, groundOf, GATE, BOX } from './crowd_way.js';
import { createTable } from './crowd_eat.js';
import { createSeats } from './resto_seat.js';

const { sin, cos, max, min, abs, PI, hypot, atan2, floor } = Math, TAU = PI * 2, R = Math.random, some = l => l[floor(R() * l.length)], wrap = a => a - TAU * Math.round(a / TAU), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), rnd = (a, b) => a + R() * (b - a), bump = k => sin(clamp(k, 0, 1) * PI);
// the chairs of the terrace, when the garden does not say them itself
export const outSeats = (plan, yard) => (yard?.OUT_TABLES || []).flatMap(([t, x, z, turn, kind]) => plan.KINDS[kind].seats.map(([a, b], i) => { const c = cos(turn), s = sin(turn), dx = a * c + b * s, dz = -a * s + b * c; return { id: `${t}.${i}`, table: t, room: 'garden', x: x + dx, y: 0, z: z + dz, yaw: plan.KINDS[kind].r ? atan2(-dx, -dz) : atan2(-b * s, -b * c) }; }));

// ------------------------------------------------------------------ who. drink: what stands beside the plate; fork, or sticks; tempo: how quick; big: how large the gestures; gay: how often a laugh; pot: pours the tea
const who = (id, cm, o = {}) => ({ id, size: cm / 162, tempo: 1, big: 1, gay: 0.3, drink: 'glass', ...o, party_: true, with: [o.fork ? 'fork' : 'sticks', o.drink || 'glass', 'bite', 'cloth', ...(o.bowl ? ['bowl'] : []), ...(o.pot ? ['teapot', 'tea'] : [])] });
const PARTIES = [
  { name: 'pair', tables: ['f2', 'f1', 's4'], likes: ['scampi', 'duck', 'rice'], who: [who('g04', 188, { tempo: 0.92, big: 1.1, gay: 0.4 }), who('g03', 162, { tempo: 1.05, big: 0.8, bowl: true, drink: 'juice' })] },
  { name: 'family', tables: ['v2', 'v1', 'b4'], likes: ['dumplings', 'noodles', 'rice', 'soup'], old: true, who: [who('g07', 171, { old: true, tempo: 0.8, big: 0.8, drink: 'cup', pot: true }), who('g13', 173, { drink: 'cup', gay: 0.35 }), who('g08', 112, { kid: true, tempo: 1.2, big: 1.25, gay: 0.8, fork: true, drink: 'juice' }), who('g05', 157, { tempo: 1.08, big: 1.1, gay: 0.9, drink: 'cup', bowl: true })] },
  { name: 'friends', tables: ['b1', 's3', 'f3'], likes: ['curry', 'soup', 'noodles', 'babi'], who: [who('g11', 192, { big: 1.25, gay: 0.6 }), who('g12', 168, { big: 1.1, gay: 0.6, drink: 'cup', pot: true }), who('g09', 177, { tempo: 1.1, big: 0.9, drink: 'juice' }), who('g17', 155, { tempo: 1.12, drink: 'cup', gay: 0.5, bowl: true })] },
  { name: 'ladies', tables: ['s2', 's1', 'f3'], likes: ['scampi', 'soup', 'duck'], who: [who('g02', 175, { tempo: 0.9, big: 0.85 }), who('g15', 179, { tempo: 0.86, big: 0.8, drink: 'cup', pot: true })] },
  { name: 'terrace', tables: ['t2', 't3', 't1'], likes: ['dumplings', 'babi', 'curry'], who: [who('g10', 185, { tempo: 1.08, big: 1.1, gay: 0.5 }), who('g18', 195, { tempo: 0.86, big: 1.2, fork: true }), who('g19', 174, { big: 1.1, gay: 0.6, drink: 'juice' })] },
  { name: 'window', tables: ['v5', 'v4', 's4'], likes: ['rice', 'curry', 'dumplings'], who: [who('g14', 160, { tempo: 0.95, big: 0.8, drink: 'cup', pot: true }), who('g16', 170, { tempo: 1.05, gay: 0.5 })] },
];
const work_ = (id, cm, ...w) => ({ id, size: cm / 162, staff: true, tempo: 1, big: 1, gay: 0.3, with: w });
const SERVERS = [work_('s1', 166, 'tray', 'dish', 'plate', 'menu', 'bat'), work_('s2', 178, 'tray', 'dish', 'plate', 'menu', 'bat')], COOKS = [work_('s3', 174, 'wok', 'ladle', 'toss', 'noodles'), work_('s4', 180, 'knife', 'dough', 'dish', 'plate')], BARS = [work_('s5', 170, 'glass', 'towel', 'bottle', 'shaker', 'tea', 'juice')];

export async function createCrowd({ look, at, seats = [], food = () => {}, plan, yard = null, inn = null, kitchen = null, garden = null, t = null }) {
  const out = seats.some(s => s.room === 'garden') ? [] : outSeats(plan, yard), chairs = [...seats, ...out].map(s => ({ ...s })), seat = new Map(chairs.map(s => [s.id, s])), { FLOOR, TABLE_H, SEAT_H, BAR, DOORS, KITCHEN } = plan;
  const B = await createBodies(look, [...PARTIES.flatMap(p => p.who), ...SERVERS, ...COOKS, ...BARS]), all = B.all, held = new Set(), used = new Map(); let i0 = 0;
  const ground = groundOf(plan, yard, inn, garden, kitchen), way = createWay({ solids: ground, seats: chairs, plan, box: BOX, start: GATE }), seating = createSeats({ seats: chairs, plan, way, solids: ground, inn }); // seating: how you get on a chair and off it again

  // ---------------------------------------------------------------- steam: soft puffs above what is hot
  const HOT = 9, PUFF = 3, steam = (() => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(HOT * PUFF * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', a); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...look.glsl.uniforms }, vertexShader: `attribute vec4 spot; uniform float skTime; varying vec2 q; varying float k; varying vec3 at;
      void main() { float u = fract( skTime * 0.34 + spot.w ); q = position.xy; k = sin( u * 3.1416 ) * ( 1.0 - u * 0.4 ); vec3 o = spot.xyz + vec3( sin( skTime * 1.3 + spot.w * 40.0 ) * 0.03 * u, 0.03 + u * 0.30, cos( skTime * 1.1 + spot.w * 23.0 ) * 0.02 * u );
        vec4 v = modelViewMatrix * vec4( o, 1.0 ); v.xy += position.xy * vec2( 0.035 + 0.05 * u, 0.055 + 0.06 * u ); at = ( modelMatrix * vec4( o, 1.0 ) ).xyz; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `${look.glsl.pars}\nvarying vec2 q; varying float k; varying vec3 at; void main() { float r = dot( q, q ), w = 0.75 + 0.25 * sin( q.x * 5.0 + q.y * 3.0 + at.x * 9.0 ); gl_FragColor = vec4( skFog( mix( vec3( 0.95 ), skSunCol, 0.3 ), at ), smoothstep( 1.0, 0.0, r ) * k * 0.34 * w ); ${look.glsl.end} }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.name = 'steam'; B.group.add(o); return { o, g, a, m };
  })();

  // ---------------------------------------------------------------- small helpers
  const me = { x: 0, y: 0, z: 0, d: 99 }, hot = new Map(), dishOf = new Map(); // seat -> [kind, how much is left]
  const local = (P, x, y, z) => { const dx = x - P.x, dz = z - P.z, c = cos(P.yaw), s = sin(P.yaw); return [(dx * c - dz * s) / P.size, (y - P.y) / P.size, (dx * s + dz * c) / P.size]; };
  const ahead = (P, x, z) => [P.x + (x * cos(P.yaw) + z * sin(P.yaw)), P.z + (-x * sin(P.yaw) + z * cos(P.yaw))]; // x to the left, z before him, in metres
  // where he looks: the head turns, the eyes are in it; the shoulders come along a little
  function eyesAt(P, x, y, z, most = 1.15) { const [a, b, c] = local(P, x, y, z), e = P.rest[3][1] + 0.127 + P.c[G.hy], q = clamp(atan2(a, c), -most, most); P.g[G.yaw] = q; P.g[G.down] = clamp(-atan2(b - e, hypot(a, c)), -0.45, 0.75); P.g[G.twist] += q * 0.22; }
  const eyesOn = (P, Q, most) => { const e = B.eyes(Q); eyesAt(P, e.x, e.y, e.z, most); };
  const eyesMe = P => eyesAt(P, me.x, me.y + 1.42, me.z);
  const reach = s => { const T = plan.TABLES.find(q => q[0] === s.table), K = T && plan.KINDS[T[5]]; return K ? (K.r ? hypot(s.x - T[2], s.z - T[3]) - K.r : 0.72 - K.hz) + 0.195 : 0.5; }; // as in resto_in.js: the middle of the place mat
  const plateAt = s => { const d = (s.far ??= reach(s)); return [s.x + sin(s.yaw) * d, s.y + TABLE_H, s.z + cos(s.yaw) * d]; };
  const HEAT = { noodles: 1, curry: 1, rice: 0.8, babi: 1, dumplings: 1, soup: 1.3, duck: 0.8, scampi: 0.8 };
  function dish(id, kind, left = 1) { const s = seat.get(id); if (!s) return; if (kind) { dishOf.set(id, [kind, left]); if (HEAT[kind]) hot.set(id, { s, age: 0 }); } else { dishOf.delete(id); hot.delete(id); } try { food(s, kind, left); } catch (e) { console.warn('sky: food', e.message); } }

  // ---------------------------------------------------------------- things to do, one after the other. A step says true when it is done
  const run = (P, dt) => { let n = 0; while (P.todo.length && n++ < 4) { if (!P.todo[0](dt)) return true; P.todo.shift(); dt = 0.001; } return P.todo.length > 0; };
  const calm = P => { P.goals(); P.quick = P.calm = 1; P.arc = 0; const g = P.g; g[G.brow] = 0.5; if (P.at) { sit(P); } else g[G.lean] = P.r.old ? 0.07 : 0.015; };
  const carry = P => P.has.has('tray');
  const laden = P => P.things.dish?.at?.[0] === 'on' || P.things.plate?.at?.[0] === 'on', TRAY = [0.149, 1.046, 0.362]; // TRAY: where a plate stands on the tray, in his own metres
  function arms(P) { if (carry(P) && (P.load || laden(P))) P.hand('L', 0.17, 1.02, 0.29, 'tray'); else if (P.things.dish?.at === 'R') P.hand('R', 0.10, 1.03, 0.31, 'tray'); if (P.has.has('menu')) P.hand('L', 0.06, 1.0, 0.20, 'palm'); } // standing and walking: they hang by themselves
  const during = (P, T, f) => { let q = 0; return dt => { q += dt; f?.(q, min(1, q / T), dt); return q >= T; }; };
  const call = f => () => { f(); return true; };
  const face = (P, yaw, f) => { let T = 0; return dt => { T += dt; const d = wrap((typeof yaw === 'function' ? yaw() : yaw) - P.yaw), v = clamp(d * 5, -3.4, 3.4) * min(1, T * 5); calm(P); arms(P); P.g[G.yaw] = clamp(d, -0.7, 0.7); P.yaw += abs(v * dt) > abs(d) ? d : v * dt; f?.(); return abs(d) < 0.04; }; };
  // on foot: along the way, softly round its corners; who meets somebody steps to the right, and waits when there is no room
  const walk = (P, to, speed = 1.2, o = {}) => { let path = null, k = 2, T = 0, stuck = 0, side = 0, tries = 0, sharp = -1, held_ = 0, ask = null, mx = P.x, mz = P.z, mT = 0; return dt => {
    if (!path) { ask ??= way.ask(P.x, P.z, ...(typeof to === 'function' ? to() : to)); calm(P); arms(P); P.sp = max(0, P.sp - dt * 3.2); if (!ask.done) return false; path = ask.path; const [, , x, z] = ask.a; ask = null; k = 2; sharp = -1; if (!path) { if (!P.seen || tries++ > 5) { P.x = x; P.z = z; P.y = way.height(x, z); return true; } return false; } }
    T += dt; calm(P); arms(P); P.walks = true; const n = path.length, ex = path[n - 2], ez = path[n - 1], left = hypot(ex - P.x, ez - P.z); let tx = path[k], tz = path[k + 1]; const d = hypot(tx - P.x, tz - P.z), last = k >= n - 2;
    if (last ? left < (o.near || 0.035) || left < 0.14 && abs(wrap(atan2(ex - P.x, ez - P.z) - P.yaw)) > 1.1 : d < 0.26) { if (last) { P.sp = 0; return true; } k += 2; return false; }
    if (!last && d < 0.7 && sharp !== k) { const u = (0.7 - d) / 0.7 * 0.5; tx += (path[k + 2] - tx) * min(u, 0.6 / (hypot(path[k + 2] - tx, path[k + 3] - tz) || 1)); tz += (path[k + 3] - tz) * min(u, 0.6 / (hypot(path[k + 2] - path[k], path[k + 3] - path[k + 1]) || 1)); if (!way.free(P.x + (tx - P.x) * 0.5, P.z + (tz - P.z) * 0.5)) { sharp = k; tx = path[k]; tz = path[k + 1]; } } // decided once for a corner, or he would tremble between two ways
    const want = atan2(tx - P.x, tz - P.z), turn = wrap(want - P.yaw); let v = speed * clamp(1.15 - abs(turn) * 0.85, 0.12, 1) * (last ? clamp(0.18 + left * 1.35, 0.2, 1) : 1), push = 0, wait = o.wait?.() || false; if (last && left < 1.15 && left > 0.5 && held_ < 9 && all.some(Q => Q !== P && Q.on && !Q.at && !Q.walks && !Q.lane && abs(Q.x - ex) < 0.46 && abs(Q.z - ez) < 0.46)) { wait = true; held_ += dt; } // somebody works on that very spot: a moment of patience
    const meet = (x, z, r, moves) => { const ax = x - P.x, az = z - P.z, l = hypot(ax, az); if (l > 1.5 || l < 0.01) return; const f = (ax * sin(want) + az * cos(want)) / l, s = (ax * cos(want) - az * sin(want)); if (f < 0.35 || abs(s) > r + 0.30) return; push = max(push, clamp((1.5 - l) / 0.8, 0, 1)); if (l < r + 0.62) { v *= clamp((l - r - 0.16) * 2.4, 0, 1); stuck += dt; } if (moves && l < 1.1) v *= 0.75; };
    P.thin = max(0, (P.thin || 0) - dt); for (const Q of all) if (Q !== P && Q.on && !Q.at && !Q.hidden && abs(Q.x - P.x) < 1.5 && abs(Q.z - P.z) < 1.5) meet(Q.x, Q.z, P.thin > 0 || Q.thin > 0 ? -0.10 : 0.25, Q.walks); if (P.thin > 0) { v = min(v, 0.55); P.g[G.twist] = 0.55; } if (abs(me.y - P.y) < 1.2) { meet(me.x, me.z, 0.27, false); if (me.close(P) < 1.6) eyesMe(P); }
    if (!push) stuck = max(0, stuck - dt); if (stuck > 2.2 && P.sp < 0.2) { stuck = 0; P.thin = 2.6; path = null; return false; } // no room: sideways past each other
    side += ((push ? (stuck > 1.6 ? -1 : 1) * push * 0.55 : 0) - side) * min(1, dt * 4); if (wait) v = 0; if ((mT += dt) > 1.2) { if (!wait && !push && hypot(P.x - mx, P.z - mz) < 0.10) path = null; mT = 0; mx = P.x; mz = P.z; if (!path) return false; } const go = P.sp += clamp(v - P.sp, -dt * 3.2, dt * 2.2);
    P.yaw += clamp(turn, -dt * 4.2, dt * 4.2) * min(1, 0.35 + abs(turn)); const rx = -cos(want), rz = sin(want), dir = P.yaw + turn * 0.55; let nx = P.x + sin(dir) * go * dt + rx * side * go * dt, nz = P.z + cos(dir) * go * dt + rz * side * go * dt;
    if (!way.free(nx, nz) && way.free(P.x, P.z)) { nx = P.x + (tx - P.x) / (d || 1) * go * dt; nz = P.z + (tz - P.z) / (d || 1) * go * dt; } P.x = nx; P.z = nz; P.y += (way.height(P.x, P.z) - P.y) * min(1, dt * 9);
    if (me.close(P) > 1.6) { P.g[G.yaw] = clamp(turn * 0.9, -0.6, 0.6) + 0.10 * sin(P.age * 0.7 + P.i); P.g[G.down] = 0.05; } return T > 70;
  }; };
  me.close = P => hypot(P.x - me.x, P.z - me.z);

  // ---------------------------------------------------------------- on a chair
  const high = P => (P.r.kid ? 0.10 : 0.012); // a cushion for who is small
  function sit(P, k = 1) { // hips on the seat, back against the chair, feet on the floor
    const g = P.g, s = P.size; g[G.sit] = 1; g[G.hy] = (P.seat / s + P.sitH - P.hip0) * k; g[G.hz] = (-(0.21 / s - 0.128)) * k; g[G.hf] = -0.06 * k; g[G.lean] = 0.055; P.dangle = !!P.r.kid; P.knees = P.who?.skirt ? -0.022 : P.r.kid ? 0 : 0.012;
  }
  function settle(P, s, now) { P.at = s; used.set(s.id, P); P.x = s.x; P.z = s.z; P.y = s.y; P.yaw = s.yaw; P.seat = (s.h ?? SEAT_H) + high(P); P.toes = (P.r.kid ? 0.3 : 0.30 + (P.i % 3) * 0.02); P.slide = ((P.i * 7) % 5 - 2) * 0.022; lay(P); P.act = null; if (now) { dine(P, 0); P.snap(); } }
  function lay(P, tool) { // (tool: only that) glass and sticks beside the plate, the pot in between
    const s = P.at, y = s.y + TABLE_H + 0.004, p = (r, f, a = 0, ...l) => [s.x + sin(s.yaw) * f - cos(s.yaw) * r, y, s.z + cos(s.yaw) * f + sin(s.yaw) * r, s.yaw + a, ...l]; plateAt(s); const f = s.far, k = P.r.kid ? 0.85 : 1; P.spot = { drink: p(0.205 * k, f + 0.075), tool: p(0.150 * k, f + 0.085 * k, 0.05, P.things[P.tool ||= P.r.fork ? 'fork' : 'sticks'].name === 'spoon' ? 0.49 - PI / 2 : -PI / 2), bowl: p(-0.175 * k, f + 0.02), pot: p(-0.09, f + 0.215, -0.9) }; P.spot.tool[1] += 0.008;
    if (tool) return P.put(P.tool, P.spot.tool); P.put('cloth', null); P.full_ = false; P.put(P.r.drink, P.spot.drink); P.put(P.tool, P.spot.tool); P.put('bowl', P.spot.bowl); P.put('teapot', P.spot.pot); P.put('bite', null); P.put('tea', null); P.pinch = 1;
  }
  const strip = P => { for (const n of ['sticks', 'fork', 'glass', 'cup', 'juice', 'bowl', 'bite', 'teapot', 'tea', 'cloth']) P.put(n, null); };
  // sitting down and getting up: the curve of resto_seat.js. The chair comes out, a step round it, bow, hips back and down, slide in, settle; and the same way back
  function follow(P, s, o, off) { // off: how far he stood from where the curve begins
    const z = P.size, H = ['L', 'R']; calm(P); P.sits = true; P.x = o.x + off[0]; P.z = o.z + off[1]; P.y += (s.y - P.y) * min(1, off[3] * 9); P.yaw = o.yaw + off[2]; P.seat = (s.h ?? SEAT_H) + high(P);
    if (o.q > 2) { const c = cos(o.yaw), n = sin(o.yaw), dx = o.fx - o.x, dz = o.fz - o.z; P.toes = clamp((dx * n + dz * c) / z, -0.05, P.r.kid ? 0.46 : 0.42) + (P.r.kid ? 0.04 * o.low : 0); P.at = s; sit(P, o.low); P.at = null; P.g[G.hz] += o.fore / z; P.g[G.hf] += o.lean * 0.45; }
    const g = P.g; g[G.lean] = o.lean * (o.q > 2 ? 0.75 : 1); g[G.down] = o.look + (o.q > 2 ? 0 : 0.05); for (const n of H) { const h = o[n]; if (!(h.k > 0.3)) continue; const [x, y, w] = local(P, h.x, h.y, h.z); P.hand(n, n === 'L' ? x : -x, y + 0.012, w - 0.03, h.grip === 'back' ? 'edge' : h.grip === 'seat' ? 'lap' : 'table'); }
  }
  const sitDown = (P, id) => { let S = null, off = null; const s = seat.get(id); return dt => {
    if (!S) { S = seating.begin(s, P.r.id, { tempo: P.r.kid ? 1.12 : clamp(P.r.tempo, 0.84, 1.1) }); off = [P.x - S.now.x, P.z - S.now.z, wrap(P.yaw - S.now.yaw), dt]; if (hypot(off[0], off[1]) > 0.8) off[0] = off[1] = 0; }
    const e = Math.exp(-dt * 5); off[0] *= e; off[1] *= e; off[2] *= e; off[3] = dt; follow(P, s, S.step(dt), off); if (!S.done) return false; P.sits = false; settle(P, s); P.busy = false; return true;
  }; };
  const standUp = P => { let S = null, s = null; const off = [0, 0, 0, 0]; return dt => {
    if (!S) { s = P.at; P.act = P.steps = null; strip(P); P.at = null; P.busy = true; S = seating.begin(s, P.r.id, { q: 5, tempo: P.r.kid ? 1.12 : clamp(P.r.tempo, 0.84, 1.1) }); S.up(); }
    off[3] = dt; follow(P, s, S.step(dt), off); if (!S.done) return false; P.sits = false; P.g[G.sit] = 0; return true;
  }; };

  // ---------------------------------------------------------------- at the table: crowd_eat.js
  const { wipe, start, act, home, holds, smile, nodding, eat, drink, tell, wave, laugh, toast, pour, dine, soon } = createTable({ B, me, dishOf, food, local, eyesAt, eyesOn, eyesMe, calm, carry, arms, lay, TABLE_H, staff: () => servers });

  // ---------------------------------------------------------------- the parties
  const parties = PARTIES.map(p => { const q = { ...p, who: all.slice(i0, i0 += p.who.length), talker: null, T: rnd(0.5, 3), stay: rnd(150, 420), state: 'here', next: 0, tea: rnd(8, 40), cheer: rnd(12, 60), fun: rnd(6, 20) }; q.who.forEach((P, i) => { P.party = q; P.nr = i; P.todo = []; }); return q; });
  const servers = all.slice(i0, i0 += SERVERS.length), cooks = all.slice(i0, i0 += COOKS.length), bars = all.slice(i0, i0 += BARS.length); for (const P of all) { P.todo ||= []; P.sp = 0; P.cool = rnd(0, 4); P.busy = false; P.soft = true; }
  const { stand } = way, beside = s => seating.points(s).out, isFree = id => seat.has(id) && !used.has(id) && !held.has(id), hard = s => (seating.points(s).shut || seating.points(s).via.length ? 9 : 0) + hypot(beside(s)[0] - s.x, beside(s)[1] - s.z); // how far you go to get on this chair; not one you only reach past somebody else
  function places(q) { // chairs for a party, across from each other, where you get in easily
    const n = q.who.length, ways = [[0, 2, 1, 3], [1, 3, 0, 2], [0, 2, 3, 1], [1, 3, 2, 0]], names = [...q.tables, ...plan.TABLES.map(x => x[0]).sort(() => R() - 0.5)];
    for (const t of names) { const l = chairs.filter(s => s.table === t); if (l.length < n || !l.every(s => isFree(s.id))) continue; const c = l.length === 4 ? (n === 4 ? [[0, 1, 2, 3], [2, 3, 0, 1]] : ways) : l.length === 8 && plan.KINDS.round && l.length > n ? [0, 1, 2, 3, 4, 5, 6, 7].map(a => l.map((_, i) => (a + i * (n > 3 ? 2 : 3)) % 8)) : [l.map((_, i) => i)], best = c.map(o => o.slice(0, n).map(i => l[i])).sort((a, b) => max(...a.map(hard)) - max(...b.map(hard)))[0]; if (max(...best.map(hard)) < 1.3) return best.map(s => s.id); } return null;
  }
  const S = DOORS.street, HALL = way.near(-1.5, (S[1] + S[3]) / 2) || [-1.5, 1.5], ENTRY = way.near(-3.1, 1.1) || [-3, 1.1];
  function open(q, now) { // everybody at the table at once, or in from the street, behind a server
    const l = places(q); if (!l) return false; q.seats = l; q.led = now; q.who.forEach((P, i) => { P.on = true; if (now) { settle(P, seat.get(l[i]), true); P.todo = []; P.busy = false; dish(l[i], q.likes[(i + q.next) % q.likes.length], rnd(0.35, 1)); return; }
      used.set(l[i], P); P.busy = true; [P.x, P.z] = [GATE[0] + (i % 2) * 0.7, GATE[1] + (i - 1) * 0.75]; P.y = 0; P.yaw = -PI / 2; P.at = null; P.act = null; calm(P); P.snap(); const v = P.r.kid ? 1.2 : q.old ? 0.95 : 1.12, hall = () => way.near(HALL[0] + 0.5 + floor(i / 2) * 0.8, HALL[1] + (i % 2 ? 0.45 : -0.4), 1) || HALL; let T = 0;
      P.todo = [during(P, i * 0.55, () => calm(P)), walk(P, hall, v), dt => { T += dt; calm(P); const s = q.lead; if (s) eyesOn(P, s); else { P.g[G.yaw] = 0.5 * sin(P.age * 0.6 + i); P.weight = sin(P.age * 0.25 + i) > 0 ? 1 : -1; } smile(P); if (i === 0 && !q.lead && !q.asked) { q.asked = true; jobs.unshift({ lead: q, age: 1, id: l[0] }); } return q.led || T > 14; }, during(P, 0.35 + i * 0.6, () => calm(P)), walk(P, () => beside(seat.get(l[i])), v), sitDown(P, l[i])]; }); q.asked = false; q.lead = null; return true;
  }
  const nodStep = (P, T, deep = 1, to) => during(P, T, (q, k) => { calm(P); arms(P); const b = ease(k / 0.35) * (1 - ease((k - 0.55) / 0.4)); P.g[G.lean] = 0.30 * b * deep; P.g[G.hf] = 0.12 * b * deep; P.g[G.hz] = -0.03 * b * deep; const o = to?.(); if (o) eyesOn(P, o); P.g[G.down] = max(P.g[G.down], 0) + 0.34 * b * deep; smile(P, 1.2); if (!carry(P) && P.r.staff && !P.has.has('menu')) { P.hand('L', -0.045, 0.90, 0.155, 'fold'); P.hand('R', -0.035, 0.885, 0.18, 'fold'); } });
  // at the street: nobody goes up in smoke before your eyes. They look round, say goodbye to each other and are gone when you look away
  const bye = P => { let T = 0; return dt => { T += dt; calm(P); smile(P); const o = P.party.who.find(Q => Q !== P && Q.on && !Q.at); if (o && T % 6 < 3.5) { eyesOn(P, o); nodding(P, 3); } else P.g[G.yaw] = 0.6 * sin(T * 0.5 + P.i); P.weight = sin(T * 0.4 + P.i) > 0 ? 1 : -1; return !P.seen || P.d > 20 || T > 45; }; };
  const watched = () => hypot(e.x - GATE[0], e.z - GATE[1]) < 18 && seen(GATE[0], 1, GATE[1], 1.4);
  function leave(q) { // paid with a nod, up, and out
    q.state = 'going'; const n = q.who.length; q.who.forEach((P, i) => { const id = q.seats[i], v = q.old && !P.r.kid ? 0.9 : 1.1; P.busy = true; P.todo = [dt => { dine(P, dt); return (P.T0 = (P.T0 || 0) + dt) > 0.4 + i * 0.7 && (P.soft || P.T0 > 7); }, call(() => { P.T0 = 0; P.want = null; }), standUp(P), call(() => { const d = dishOf.get(id); if (d) jobs.push({ clear: true, id, age: 0 }); used.delete(id); }), walk(P, HALL, v), walk(P, [GATE[0] - 0.3 - parties.indexOf(q) % 3 * 1.1, GATE[1] + (i - (n - 1) / 2) * 0.62], v, { near: 0.4 }), bye(P), call(() => { P.on = false; })]; });
  }
  function party(q, dt) {
    q.T -= dt; const here = q.who.filter(P => P.at && !P.busy), n = q.who.length;
    if (q.state === 'here') {
      if (q.T < 0) { const was = q.talker; q.talker = here.length > 1 && R() < 0.72 ? some(here.filter(P => P !== was)) : null; q.T = q.talker ? rnd(3.5, 7) : rnd(1.5, 4.5); if (q.talker?.soft) q.talker.steps = null; }
      if (here.length === n) {
        if ((q.fun -= dt) < 0) { q.fun = rnd(10, 26) / (0.6 + max(...q.who.map(P => P.r.gay))); q.talker = null; const T = rnd(1.5, 2.6); for (const P of here) if (R() < 0.55 + P.r.gay) soon(P, p => start(p, 'laugh', laugh(p, T * rnd(0.8, 1.1)), true)); }
        if ((q.cheer -= dt) < 0 && here.every(P => P.soft && P.act !== 'laugh' && !P.want)) { q.cheer = rnd(50, 110); cheers(q); }
        if ((q.tea -= dt) < 0) { const P = here.find(p => p.r.pot && p.soft && !p.want), l = P && here.filter(o => o.r.drink === 'cup' && o.act !== 'drink' && o.act !== 'toast' && near2(P, o.spot.drink) < 0.86); if (l?.length) { q.tea = rnd(28, 60); const Q = l.find(o => o !== P) || P; start(P, 'pour', pour(P, Q)); if (Q !== P) Q.eye = P; } else q.tea = 3; }
      }
      if ((q.stay -= dt) < 0 && here.length === n) { if (q.bill || parties.some(o => o !== q && o.state !== 'here')) { q.stay = 20; } else { q.bill = true; q.stay = 60; jobs.push({ bill: q, id: q.seats[0], age: 1 }); } }
    } else if (q.state === 'going') { if (q.who.every(P => !P.on)) { q.state = 'gone'; q.gone = rnd(25, 70); q.bill = false; } } else if (q.state === 'gone') { if ((q.gone -= dt) < 0 && (q.gone < -40 || !watched())) { q.next++; if (open(q)) q.state = 'coming'; else q.gone = 15; } }
    else if (q.who.every(P => P.at && !P.busy)) { q.state = 'here'; q.stay = rnd(200, 460); q.who.forEach((P, i) => jobs.push({ id: P.at.id, kind: q.likes[(i + q.next) % q.likes.length], age: -i * 3 })); }
  }
  const near2 = (P, w) => hypot(w[0] - P.x, w[2] - P.z) / P.size;
  function cheers(q) { const l = q.who.filter(P => P.at), c = { x: 0, z: 0 }; for (const P of l) { c.x += P.x / l.length; c.z += P.z / l.length; } q.talker = null; q.T = 8; for (const P of l) { P.want = null; P.even = true; start(P, 'toast', [...toast(P, c), () => { P.even = false; }]); } }

  // ---------------------------------------------------------------- the servers
  const H = plan.INNER?.hatch, PASS = H ? [...(way.near(H[0] + 1.25, H[3] - 0.45, 1.2) || [-13.9, -1]), -PI / 2] : [...(way.near(BAR.box[2] + 0.45, DOORS.service[1] + 0.45) || [-9.4, 0.4]), -PI / 2], jobs = [];
  const posts = [[BAR.box[2] + 0.6, BAR.box[1] + 1.4, PI / 2], [plan.ROOMS.veranda.box[2] + 0.55, 6.6, -PI / 2 + 0.5]].map(([x, z, y]) => [...(way.near(x, z) || [x, z]), y]);
  servers.forEach((P, i) => { [P.x, P.z, P.yaw] = posts[i]; P.y = way.height(P.x, P.z); P.post = posts[i]; P.rest_ = rnd(1, 6); });
  const HATCH = H ? [H[0] + 0.55, FLOOR + 0.925, H[3] - 0.45] : null, SHELF = H ? [H[0] - 0.16, H[4] + 0.004, H[3] - 0.455] : null; // where a full plate stands: on the steel top behind the bar; on the kitchen's side of the hatch, between the bell and the plate that is there
  const WAIT = way.near(DOORS.service[0] + 1.3, DOORS.service[3] - 0.35, 1.5) || PASS; let mine = null, mineT = 0; // behind the bar is room for one: the other waits before the door until he is back
  const queue = P => { const go = walk(P, WAIT, 1.2); let there = false; return dt => { if (mine === P) return true; if (!mine) { mine = P; mineT = 0; return true; } if (!there) { there = go(dt); return false; } calm(P); arms(P); P.g[G.yaw] = 0.3 * sin(P.age * 0.5); return false; }; }, passed = P => call(() => { if (mine === P) mineT = 100; });
  const hatchFree = dt => { if (!mine) return; mineT += dt; if (mineT > 100 && hypot(mine.x - PASS[0], mine.z - PASS[1]) > 2.6 || mineT > 160 || !mine.busy) mine = null; };
  const loaded = P => { P.put('tray', 'L'); P.put('dish', ['on', 'tray', 0.006]); }, empty = P => { P.load = false; P.put('tray', null); P.put('dish', null); P.put('plate', null); };
  // from the hatch on the tray; from the tray before the guest. The hand takes it, carries it over in an arc, sets it down and lets go
  const until = (P, T, f, near = 0.02) => { let q = 0; return dt => { q += dt; f(q, min(1, q / T)); return q >= T && (P.there('R', near) || q > T + 0.6); }; }; // and until the hand is there
  // a plate between the tray (u = 0) and a place on the table or in the hatch (u = 1), h above it: from the side of the tray it goes out over the rim, never through it
  function plateTo(P, name, to, u, h) { const [ax, ay, az] = local(P, to[0], to[1], to[2]), l = hypot(ax, az) || 1, f = min(l, 0.80), a = ax / l * f, c = az / l * f; P.grasp('R', name, TRAY[0] + (a - TRAY[0]) * u, TRAY[1] + (ay - TRAY[1]) * u + h, TRAY[2] + (c - TRAY[2]) * u, u < 0.35 ? 'rim' : 'give'); P.arc = 0; const g = P.g; g[G.lean] = 0.04 + 0.26 * u; g[G.hf] = 0.16 * u; g[G.hz] = -0.05 * u; if (u < 0.35) { g[G.down] = 0.50; g[G.yaw] = 0.34; } else eyesAt(P, ...to); }
  const work1 = P => { calm(P); arms(P); };
  function takeUp(P) { return [call(() => { P.put('tray', 'L'); P.load = true; P.put('dish', [HATCH[0], HATCH[1], HATCH[2], 0]); if (junior.things.dish.at && junior.things.dish.at[0] < -15) junior.put('dish', null); }), until(P, 0.70, () => { work1(P); plateTo(P, 'dish', HATCH, 1, 0.008); }), call(() => P.put('dish', 'R')), during(P, 0.30, () => { work1(P); plateTo(P, 'dish', HATCH, 1, 0.10); }), during(P, 0.62, (q, k) => { work1(P); plateTo(P, 'dish', HATCH, 1 - ease(k), 0.13); }), until(P, 0.36, () => { work1(P); plateTo(P, 'dish', HATCH, 0, 0.002); }), call(() => loaded(P)), during(P, 0.35, (q, k) => { work1(P); plateTo(P, 'dish', HATCH, 0, 0.03 * k); P.g[G.down] = 0.3; })]; }
  function setDown(P, s, name, does, from = false) { // from: takes the empty plate away instead
    const p = plateAt(s), at_ = (u, h) => { work1(P); plateTo(P, name, p, u, h); }; const on = call(() => { P.load = true; }), off = call(() => { P.load = false; });
    if (!from) return [on, until(P, 0.46, () => at_(0, 0.002)), call(() => P.put(name, 'R')), during(P, 0.30, () => at_(0, 0.13)), during(P, 0.66, (q, k) => at_(ease(k), 0.13 + 0.03 * bump(k))), until(P, 0.42, () => at_(1, 0.010), 0.016), call(() => { P.put(name, null); does(); }), during(P, 0.24, () => at_(1, 0.022)), during(P, 0.55, (q, k) => at_(1 - 0.6 * ease(k), 0.09)), off];
    return [on, during(P, 0.62, () => at_(1, 0.10)), until(P, 0.38, () => at_(1, 0.010), 0.016), call(() => { P.put(name, 'R'); does(); }), during(P, 0.32, () => at_(1, 0.14)), during(P, 0.66, (q, k) => at_(1 - ease(k), 0.14)), until(P, 0.36, () => at_(0, 0.002)), call(() => P.put(name, ['on', 'tray', 0.006])), during(P, 0.28, (q, k) => at_(0, 0.05 * k)), off];
  }
  const towards = (P, x, z) => () => atan2(x() - P.x, z() - P.z), freeUp = (P, a = 1, b = 4) => call(() => { P.busy = false; P.job = null; P.rest_ = rnd(a, b); });
  function bring(P, job) {
    const s = seat.get(job.id), quick = job.mine ? 1.75 : 1.2, sits = used.get(job.id), pl = plateAt(s); P.job = job; P.busy = true; const done = () => { dish(job.id, job.kind); job.ok?.(true); if (sits?.party && sits.soft) { sits.eye = P; sits.gz = 1.6; } };
    if (job.mine && !P.seen && hypot(P.x - PASS[0], P.z - PASS[1]) > 3 && !lookedAt(PASS)) { [P.x, P.z, P.yaw] = PASS; P.y = FLOOR; loaded(P); P.snap(); }
    P.todo = [...(laden(P) ? [] : [queue(P), walk(P, PASS, quick), face(P, PASS[2]), ...takeUp(P), passed(P)]), walk(P, stand(s), quick), face(P, towards(P, () => pl[0], () => pl[2])), ...setDown(P, s, 'dish', done), nodStep(P, 1.15, 0.9, () => sits), freeUp(P)];
  }
  function clear(P, job) { const s = seat.get(job.id), pl = plateAt(s); P.busy = true; P.job = job; P.todo = [call(() => P.put('tray', 'L')), walk(P, stand(s), 1.2), face(P, towards(P, () => pl[0], () => pl[2])), ...setDown(P, s, 'plate', () => dish(job.id, null), true), nodStep(P, 0.8, 0.6, () => used.get(job.id)), queue(P), walk(P, PASS, 1.2), face(P, PASS[2]), until(P, 0.5, () => { P.load = true; work1(P); plateTo(P, 'plate', HATCH || PASS, 0, 0.002); }), call(() => P.put('plate', 'R')), during(P, 0.7, (q, k) => { work1(P); plateTo(P, 'plate', HATCH || PASS, ease(k), 0.11); }), until(P, 0.4, () => { work1(P); plateTo(P, 'plate', HATCH || PASS, 1, 0.004); }), call(() => { P.load = false; empty(P); const g = used.get(job.id); if (g?.at && g.party.state === 'here') jobs.push({ id: job.id, kind: some(g.party.likes), age: -rnd(4, 14) }); }), passed(P), walk(P, P.post, 1.1), face(P, P.post[2]), freeUp(P)]; }
  function lead(P, q) { // to the door, a bow, the way to the table, "please"
    const s = seat.get(q.seats[0]), first = q.who[0], spot = () => stand(s), show = (T, yaw) => during(P, T, (k_, k) => { calm(P); const b = ease(k / 0.3) * (1 - ease((k - 0.75) / 0.25)); P.hand('R', 0.18 + 0.14 * b, 0.86 + 0.18 * b, 0.20 + 0.10 * b, 'open'); if (b < 0.05) P.hang('R'); if (!carry(P)) P.hand('L', -0.02, 0.92, 0.15, 'fold'); P.g[G.lean] = 0.10 * b; eyesOn(P, first); smile(P, 1.3); if (yaw) P.yaw += clamp(wrap(yaw() - P.yaw), -0.02, 0.02); });
    P.busy = true; P.job = { lead: q }; P.todo = [walk(P, ENTRY, 1.3), face(P, towards(P, () => first.x, () => first.z)), call(() => { q.lead = P; }), nodStep(P, 1.2, 1, () => first), show(1.1), call(() => { q.led = true; }), walk(P, spot, 0.98, { wait: () => hypot(P.x - first.x, P.z - first.z) > 3.2 && first.sp > 0.05 }), face(P, towards(P, () => s.x, () => s.z)), show(1.6), nodStep(P, 1.0, 0.8, () => first), freeUp(P)];
  }
  function bill(P, q) { const g = q.who.find(p => p.at) || q.who[0], s = g.at; if (!s) { P.rest_ = 1; q.bill = false; return; } P.busy = true; P.job = { bill: q }; P.todo = [call(() => { empty(P); P.put('menu', 'L'); }), walk(P, stand(s), 1.15), face(P, towards(P, () => s.x, () => s.z)), during(P, 0.9, (_, k) => { calm(P); arms(P); P.hand('L', 0.03, 0.98, 0.20 + 0.16 * ease(k), 'palm'); P.g[G.lean] = 0.12 * ease(k); eyesOn(P, g); smile(P); }), call(() => { soon(g, p => start(p, 'pay', [[0.4, () => { home(p, 'L'); home(p, 'R'); eyesOn(p, P); smile(p, 1.4); }], [0.9, (_, k) => { home(p, 'L'); home(p, 'R'); eyesOn(p, P); p.g[G.down] += 0.32 * bump(k); p.g[G.lean] = 0.05 + 0.08 * bump(k); smile(p, 1.5); }], [0.4, () => { home(p, 'L'); home(p, 'R'); eyesOn(p, P); smile(p, 1.4); }]], true)); }), during(P, 1.5, () => { calm(P); arms(P); eyesOn(P, g); smile(P); }), nodStep(P, 1.3, 1.1, () => g), call(() => { P.put('menu', null); if (q.state === 'here') leave(q); }), freeUp(P, 0.5, 2)]; }
  function visit(P) { const q = some(parties.filter(o => o.state === 'here')), g = q?.who[0], s = g?.at; if (!s) return; P.busy = true; P.todo = [walk(P, stand(s), 1.05), face(P, towards(P, () => s.x, () => s.z)), nodStep(P, 1.1, 0.7, () => g), call(() => { for (const o of q.who) if (o.soft && o.at) { o.eye = P; o.gz = 2; } }), during(P, 1.6, q_ => { calm(P); if (!carry(P)) P.hand('L', -0.02, 0.92, 0.16, 'fold'); const b = ease(q_ / 0.4); P.hand('R', 0.14, 0.96 + 0.08 * b, 0.22 + 0.06 * b, 'open'); eyesOn(P, q.who[floor(q_ / 0.9) % q.who.length]); P.g[G.lean] = 0.10; P.g[G.over] = 0.06; smile(P, 1.3); }), nodStep(P, 0.9, 0.7, () => g), freeUp(P, 3, 8)]; }
  function work(dt) {
    hatchFree(dt); for (const j of jobs) j.age += dt; for (const P of servers) {
      if (P.rival) { P.rest_ = 2; continue; } if (P.busy) continue; if ((P.rest_ -= dt) > 0) { idle(P, dt); continue; }
      const i = jobs.findIndex(j => j.age > 0 && (j.lead || seat.has(j.id))); if (i >= 0) { const [j] = jobs.splice(i, 1), o = used.get(j.id); if (j.lead) lead(P, j.lead); else if (j.bill) bill(P, j.bill); else if (j.clear) clear(P, j); else if (o && o.at) bring(P, j); continue; }
      for (const [id, d] of dishOf) if (d[1] <= 0.03 && used.get(id)?.party && !servers.some(o => o.job?.id === id)) { clear(P, { id, clear: true }); break; } if (P.busy) continue;
      if (R() < 0.35) visit(P); else if (hypot(P.x - P.post[0], P.z - P.post[1]) > 0.5) { P.busy = true; P.todo = [walk(P, P.post, 1.1), face(P, P.post[2]), freeUp(P, 3, 9)]; } else P.rest_ = rnd(2, 6);
    }
  }
  function idle(P, dt) { // hands folded before the apron, an eye on the guests; the weight goes from leg to leg
    calm(P); if (P.steps && P.act === 'wave') { if (!act(P, dt)) return; P.steps = P.act = null; } if (!carry(P)) { P.hand('L', -0.048, 0.905, 0.150, 'fold'); P.hand('R', -0.038, 0.890, 0.176, 'fold'); } P.shiftT = (P.shiftT ?? rnd(1, 5)) - dt; if (P.shiftT < 0) { P.shiftT = rnd(4, 9); P.weight = some([-1, 1, 0.5, -0.5]); P.wander = [rnd(-0.8, 0.8), rnd(-0.05, 0.12)]; } P.g[G.over] = 0.05 * sin(P.age * 0.4); if (me.close(P) < 2.6) { eyesMe(P); smile(P, 1.2); } else { P.g[G.yaw] = P.wander?.[0] || 0; P.g[G.down] = P.wander?.[1] || 0; P.g[G.twist] = P.g[G.yaw] * 0.15; }
  }

  // ---------------------------------------------------------------- behind the bar
  const lane = { x: BAR.box[0] - 0.36, z0: BAR.behind[1] + 0.5, z1: BAR.behind[3] - 1.9, yaw: PI / 2, y: FLOOR }, V = yard?.PAVILION, yardLane = V && { x: V.counter[2] + 0.36, z0: V.counter[1] + 0.5, z1: V.counter[3] - 0.5, yaw: -PI / 2, y: 0 };
  const atBar = (P, l) => { P.lane = l; P.x = l.x; P.z = (l.z0 + l.z1) / 2; P.y = l.y; P.yaw = l.yaw; P.act = P.steps = null; for (const n of BARS[0].with) P.put(n, null); calm(P); P.snap(); }; bars.forEach(P => atBar(P, lane));
  function barkeep(P, dt) {
    if (yardLane && (P.sw = (P.sw || 0) - dt) < 0) { P.sw = 1; const o = P.lane === lane ? yardLane : lane, a = hypot(e.x - o.x, e.z - (o.z0 + o.z1) / 2), b = hypot(e.x - P.x, e.z - P.z); if (!P.seen && a + 3 < b && !lookedAt([o.x, (o.z0 + o.z1) / 2])) { atBar(P, o); } } // one barkeeper for two bars: she is at the one where you are
    const L = P.lane, g = P.g, top = BAR.h / P.size, mine = ['glass', 'towel', 'bottle', 'shaker', 'tea'], tidy = () => { for (const n of mine) P.put(n, null); }, on = (dx, dz) => { const [x, z] = ahead(P, dx, dz); return [x, L.y + BAR.h + 0.004, z, P.yaw]; }; calm(P); if (!P.steps) {
      const how = P.next || some(['polish', 'polish', 'pour', 'shake', 'wipe', 'step', 'look']); P.next = null; tidy();
      if (how === 'polish') start(P, 'polish', [call_(() => { P.put('glass', 'L'); P.put('towel', 'R'); }), [rnd(5, 9), q => { const a = q * 5.2, up = max(0, sin(q * 0.75) - 0.75) * 0.9; P.grasp('L', 'glass', 0.045, 1.03 + up * 0.4, 0.27, 'rub'); P.hand('R', 0.075 + 0.016 * cos(a), 1.075 + 0.022 * sin(a) + up * 0.4, 0.27 + 0.012 * sin(a), 'rub'); P.quick = 1.5; g[G.over] = 0.07; if (up > 0) { g[G.down] = -0.12; } else if (sin(q * 0.42 + P.i) > 0.3) { g[G.yaw] = 0.55 * sin(q * 0.31); g[G.down] = 0.05; smile(P); } else g[G.down] = 0.40; P.weight = sin(q * 0.5) > 0 ? 1 : -1; }], call_(tidy)], true);
      else if (how === 'pour') { const spot = on(0.02, 0.34), bx = on(-0.20, 0.36), glass = () => local(P, ...spot); start(P, 'pourdrink', [call_(() => { P.put('glass', 'L'); P.put('bottle', bx); }), [0.6, () => { const [a, b, c] = glass(); P.grasp('L', 'glass', a, b, c, 'glass'); const [x, y, z] = local(P, ...bx); P.grasp('R', 'bottle', x, y, z, 'glass'); g[G.down] = 0.45; g[G.lean] = 0.08; }, 'R'], call_(() => { P.put('bottle', 'R'); P.put('glass', spot); }), [0.7, () => { const [a, b, c] = glass(); P.grasp('R', 'bottle', a - 0.21, b + 0.16, c, 'lift'); g[G.down] = 0.45; g[G.lean] = 0.1; }],
        [1.9, (q, k) => { const [a, b, c] = glass(), h = 0.05 * bump(k); P.grasp('R', 'bottle', a - 0.265, b + 0.215 + h, c, 'tilt'); P.hand('L', 0.07, b + 0.02, c - 0.05, 'glass'); g[G.down] = 0.46; g[G.lean] = 0.12; const s = B.spout(P, 'bottle', 0, 0.277, 0); if (k > 0.3 && k < 0.86 && s) { P.put('tea', [spot[0] * 0.8 + s[0] * 0.2, s[1], spot[2] * 0.8 + s[2] * 0.2, 0]); P.things.tea.ky = max(0.02, s[1] - spot[1] - 0.05); } else P.put('tea', null); }], call_(() => P.put('tea', null)), [0.7, () => { const [x, y, z] = local(P, ...bx); P.grasp('R', 'bottle', x, y, z, 'glass'); g[G.down] = 0.4; g[G.lean] = 0.08; }, 'R'], call_(() => P.put('bottle', bx)), [1.4, () => { P.hand('R', 0.19, top + 0.03, 0.30, 'table'); P.hand('L', 0.19, top + 0.03, 0.30, 'table'); g[G.lean] = 0.1; smile(P, 1.3); }], call_(tidy)], true); }
      else if (how === 'shake') start(P, 'shake', [call_(() => P.put('shaker', 'R')), [0.6, () => { P.hand('R', 0.05, 1.12, 0.24, 'shake'); P.hand('L', 0.02, 1.22, 0.25, 'shake'); }], [rnd(2.2, 3.4), q => { const w = sin(q * 21), k = ease(q / 0.4); P.quick = 2.6; P.calm = 2; P.hand('R', 0.10 + 0.05 * w * k, 1.20 + 0.055 * w * k, 0.21 - 0.03 * w * k, 'shake'); P.hand('L', -0.02 - 0.05 * w * k, 1.30 + 0.055 * w * k, 0.22 - 0.03 * w * k, 'shake'); g[G.twist] = -0.10 + 0.05 * w * k; g[G.side] = 0.03 * w; g[G.hy] = -0.012 + 0.010 * w * k; g[G.over] = 0.08; smile(P, 1.4); }], [0.7, () => { P.grasp('R', 'shaker', -0.12, top + 0.004, 0.34, 'glass'); P.hand('L', 0.19, top + 0.03, 0.30, 'table'); g[G.down] = 0.35; g[G.lean] = 0.08; }, 'R'], call_(() => P.put('shaker', on(-0.12, 0.34 * P.size))), [0.9, () => { P.hand('R', 0.19, top + 0.03, 0.30, 'table'); P.hand('L', 0.19, top + 0.03, 0.30, 'table'); smile(P); }], call_(tidy)], true);
      else if (how === 'wipe') start(P, 'wipe', [call_(() => P.put('towel', 'R')), [rnd(2.5, 4.5), q => { const a = q * 3.6; P.hand('R', 0.08 + 0.13 * sin(a), top + 0.045, 0.36 + 0.035 * cos(a), 'table'); P.hand('L', 0.21, top + 0.03, 0.29, 'table'); g[G.lean] = 0.20; g[G.down] = 0.45; g[G.side] = 0.03 * sin(a - 0.4); }], call_(tidy)], true);
      else if (how === 'step') { const z = rnd(L.z0, L.z1); start(P, 'step', [[0.2, () => {}], [30, () => {}]], true); P.goal = z; } else start(P, 'look', [[rnd(2.5, 5), q => { P.hand('R', 0.20, top + 0.03, 0.30, 'table'); P.hand('L', 0.20, top + 0.03, 0.30, 'table'); g[G.lean] = 0.10; g[G.yaw] = 0.6 * sin(q * 0.6 + P.i); g[G.down] = 0.04; P.weight = 1; smile(P); }]], true);
    }
    if (P.act === 'step') { const d = P.goal - P.z; if (abs(d) > 0.04) { const y = d > 0 ? 0 : PI, u = clamp(abs(d) * 2.2, 0.25, 0.8); P.sp += clamp(u - P.sp, -dt * 2, dt * 2); P.yaw += clamp(wrap(y - P.yaw), -dt * 4, dt * 4); if (abs(wrap(y - P.yaw)) < 0.9) P.z += Math.sign(d) * min(abs(d), dt * P.sp); g[G.down] = 0.05; return; } P.sp = 0; P.steps = null; }
    P.yaw += clamp(wrap(L.yaw - P.yaw), -dt * 4, dt * 4); if (act(P, dt)) P.steps = null; if (me.close(P) < 2.4 && P.act !== 'pourdrink' && P.act !== 'wave') { P.g[G.twist] = 0; eyesMe(P); smile(P, 1.3); }
  }
  const call_ = f => f;

  // ---------------------------------------------------------------- the kitchen: the head cook at the fire, the young cook at the board, the steamer and the hatch
  const K = KITCHEN?.stations, close = (st, d) => [st[0] + sin(st[2]) * d, st[1] + cos(st[2]) * d, st[2]]; // a station, d nearer to the counter
  const wokAt = [-24.30, K?.wok1[1] ?? -3.94], WOK = K && [-23.73, wokAt[1], -PI / 2], WOK_Y = FLOOR + 0.915, BOARD = FLOOR + 0.97, [chef, junior] = cooks; // as resto_kitchen.js has them: the free fire, the round chopping block 0.59 before the station
  if (K) { [chef.x, chef.z, chef.yaw] = WOK; [junior.x, junior.z, junior.yaw] = K.chop; for (const P of cooks) { P.y = FLOOR; calm(P); P.snap(); } } else for (const P of cooks) P.on = false;
  // the wok: stir with the ladle; lay it down; then both hands on the handle: pull back, push and lift, the noodles fly up in a bow, the wok comes under them and catches them
  function cookFire(P, dt) {
    calm(P); const g = P.g, [wx, wy, wz] = local(P, wokAt[0], WOK_Y + 0.02, wokAt[1]); if (!P.steps) {
      const lie = [...ahead(P, 0.36, 0.40)].reduce((o, v, i) => (o[i * 2] = v, o), [0, WOK_Y + 0.012, 0, P.yaw + 2.6, PI / 2]), inWok = () => { P.put('toss', ['on', 'wok', 0.036]); P.put('noodles', ['on', 'wok', 0.030]); };
      P.put('wok', 'R'); inWok(); const n = floor(rnd(3, 6)), l = [], hold = (dz = 0, dy = 0) => { P.grasp('R', 'wok', wx, wy + dy, wz + dz, 'pan'); g[G.lean] = 0.12; g[G.down] = 0.42; g[G.R + 12] = 0.2; }, both = () => { P.hand('L', g[G.R] + 0.012, g[G.R + 1] + 0.004, g[G.R + 2] + 0.105, 'pan'); g[G.L + 12] = 0.2; g[G.twist] = -0.05; };
      const far = () => { const [a, b, c] = local(P, lie[0], lie[1], lie[2]); P.grasp('L', 'ladle', a, b + 0.05, c, 'stir'); };
      l.push(() => { if (P.things.ladle.at !== 'L') P.put('ladle', lie); }, [0.45, () => { hold(); far(); }], () => P.put('ladle', 'L'), [rnd(2.2, 3.6), q => { hold(0.008 * sin(q * 8)); const a = q * 6.2; P.grasp('L', 'ladle', wx + 0.02 + 0.055 * cos(a), wy + 0.045 + 0.012 * sin(a * 2), wz + 0.02 + 0.055 * sin(a), 'stir'); P.quick = 1.4; g[G.side] = 0.02 * sin(a); g[G.twist] = 0.08; P.weight = sin(q * 0.8) > 0 ? 1 : -1; }], [0.45, () => { hold(); far(); g[G.yaw] = 0.35; }], () => P.put('ladle', lie), [0.42, () => { hold(); both(); }]);
      for (let i = 0; i < n; i++) { let v0 = null; l.push(() => { v0 = null; }, [0.98, (q, k) => {
        const back_ = bump(k / 0.34) * 0.095, up = bump((k - 0.24) / 0.36), dip = bump((k - 0.62) / 0.3); hold(-back_ + 0.06 * up, 0.085 * up - 0.012 * bump(k / 0.3) - 0.022 * dip); P.quick = 2.1; P.calm = 1.6; g[G.R + 5] += -0.30 * up; both(); g[G.lean] = 0.10 + 0.06 * bump(k / 0.4) - 0.05 * up; g[G.hy] = -0.018 * bump(k / 0.35) + 0.012 * up - 0.012 * dip; g[G.R + 12] = g[G.L + 12] = 0.2 + 0.4 * up;
        const fly = (name, t0, T, h, off, spin) => { const f = (k - t0) / T; if (f <= 0 || f >= 1) { P.put(name, ['on', 'wok', name === 'toss' ? 0.036 : 0.030]); return 0; } const s = B.spout(P, 'wok', off * 0.4, 0.045, 0); if (!s) return 0; v0 ??= [s[0], s[1], s[2]]; const e1 = ease((f - 0.45) / 0.55), x = v0[0] + (s[0] - v0[0]) * e1, z = v0[2] + (s[2] - v0[2]) * e1, y = v0[1] + (s[1] - v0[1]) * e1, w = 0.07 * bump(f); P.put(name, [x + sin(P.yaw) * w, y + h * 4 * f * (1 - f), z + cos(P.yaw) * w, off * 3 + f * 1.2, -f * spin]); return bump(f); };
        const up1 = fly('noodles', 0.40, 0.50, 0.30, 0.3, 2.6); fly('toss', 0.37, 0.56, 0.40, -0.3, 4.4); g[G.down] = 0.42 - 0.34 * up1; if (k > 0.8) smile(P, 1.2); }], () => { inWok(); }); }
      l.push([0.9, () => { hold(); both(); g[G.yaw] = 0.7; g[G.down] = 0.05; smile(P, 1.2); }]); start(P, 'wok', l);
    }
    if (act(P, dt)) P.steps = null;
  }
  function cookBoard(P, dt) { // chops, folds dumplings, looks after the steamer, and carries a full plate to the hatch
    const g = P.g, b = (BOARD - FLOOR) / P.size, far = 0.55 / P.size, tidy = () => { for (const n of ['knife', 'dough']) P.put(n, null); }; if (run(P, dt)) return; calm(P); if (!P.steps) {
      tidy(); P.turns = (P.turns || 0) + 1; if (P.turns % 4 === 3 && HATCH) { const full = K.plate, st = K.steam, free = p => way.near(p[0], p[1], 0.7) || p, front = way.near(SHELF[0] - 0.56, SHELF[2], 0.7) || free(full);
        P.todo = [face(P, wrap(P.yaw + PI * 0.7)), walk(P, free(st), 1.15), face(P, st[2]), during(P, 2.2, (q, k) => { calm(P); const u = ease(k / 0.3) * (1 - ease((k - 0.75) / 0.25)); P.hand('L', 0.16, b + 0.12 + 0.16 * u, 0.36, 'edge'); P.hand('R', 0.16, b + 0.12 + 0.16 * u, 0.36, 'edge'); g[G.lean] = 0.14 - 0.10 * u; g[G.down] = 0.4; g[G.side] = 0.05 * u; if (k > 0.55) smile(P, 1.4); }), call(() => P.put('dish', 'R')), walk(P, front, 1.1), face(P, full[2]), until(P, 0.95, (q, k) => { calm(P); const [x, y, z] = local(P, ...SHELF); P.grasp('R', 'dish', x, y + 0.12 * (1 - ease((k - 0.4) / 0.6)), z, 'give'); g[G.lean] = 0.14; g[G.down] = 0.35; }), call(() => { P.put('dish', [...SHELF, 0]); }), during(P, 0.9, (q, k) => { calm(P); P.hand('R', 0.10, 1.10 + 0.02 * sin(q * 14), 0.36, 'table'); g[G.yaw] = 0.3; smile(P, 1.2); }), walk(P, free(K.chop), 1.15), face(P, K.chop[2]), call(() => { P.put('dish', null); })]; return; }
      const fold = P.turns % 2 === 0; if (!fold) start(P, 'chop', [() => P.put('knife', 'R'), [0.5, () => { P.grasp('R', 'knife', -0.02, b + 0.12, far - 0.08, 'cut'); P.hand('L', 0.07, b + 0.055, far - 0.12, 'pinch'); g[G.down] = 0.5; g[G.lean] = 0.14; }], [rnd(4, 7), q => { const w = q * 17, rest_ = sin(q * 1.3) > 0.86, u = rest_ ? 1 : max(0, sin(w)), x = -0.05 + ((q * 0.055) % 0.10); P.quick = 2.6; P.grasp('R', 'knife', x, b + 0.048 + 0.045 * u, far - 0.08, 'cut'); P.hand('L', 0.065 + 0.02 * (1 - (q * 0.55) % 1), b + 0.055, far - 0.10, 'pinch'); g[G.down] = 0.52; g[G.lean] = 0.15; g[G.R + 12] = 0.3 + 0.15 * u; g[G.side] = 0.02 * sin(q * 0.9); P.weight = sin(q * 0.45) > 0 ? 1 : -1; }], [0.5, () => { P.grasp('R', 'knife', -0.10, b + 0.055, far - 0.06, 'cut'); g[G.down] = 0.3; smile(P); }], tidy]);
      else start(P, 'fold', [[rnd(4.5, 7), q => { const c = q % 1.7, k = c / 1.7, a = q * 10; P.hand('R', 0.035 + 0.008 * sin(a), b + 0.115, far - 0.14 + 0.006 * cos(a), 'pinch'); P.hand('L', 0.035 + 0.008 * sin(a + 2), b + 0.115, far - 0.14, 'pinch'); const y = k > 0.8 ? (k - 0.8) * 5 : 0; P.put('dough', [...((p) => [p[0], BOARD + 0.095 - 0.09 * ease(y), p[1]])(ahead(P, 0.10 * ease(y), 0.46 + 0.08 * ease(y))), q * 0.9]); if (y > 0) P.hand('L', 0.035 + 0.09 * ease(y), b + 0.115 - 0.05 * ease(y), far - 0.10, 'pinch'); P.quick = 1.8; g[G.down] = 0.50; g[G.lean] = 0.12; g[G.over] = 0.05 * sin(q * 0.8); P.weight = sin(q * 0.4) > 0 ? 1 : -1; if (sin(q * 0.7) > 0.8) { g[G.yaw] = 0.5; g[G.down] = 0.08; smile(P, 1.3); } }], tidy]);
    }
    P.yaw += clamp(wrap(K.chop[2] - P.yaw), -dt * 4, dt * 4); if (act(P, dt)) P.steps = null;
  }

  // ---------------------------------------------------------------- what the others ask
  const canHello = P => P.on && P.act !== 'wave' && P.act !== 'toast' && P.act !== 'pour' && !P.rival;
  const hello = P => { if (!canHello(P)) return; P.cool = rnd(24, 50); if (P.party) { if (P.at) soon(P, p => start(p, 'wave', wave(p, true))); } else if (P === chef || P === junior && P.todo.length) return; else if (P === junior || bars.includes(P)) { for (const n of P.r.with) P.put(n, null); start(P, 'wave', wave(P, false)); } else if (!P.busy) start(P, 'wave', wave(P, false)); };
  const lookedAt = ([x, z]) => hypot(e.x - x, e.z - z) < 40 && seen(x, 1.1, z, 1.2) && plan.inRoom(x, z) === plan.inRoom(e.x, e.z);
  function serve(id, kind) {
    if (!seat.has(id)) return Promise.resolve(false); return new Promise(ok => {
      let open_ = true; const job = { id, kind, mine: true, age: 1, ok: v => { if (open_) { open_ = false; clearTimeout(late); ok(v); } } }, late = setTimeout(() => { if (open_) { dish(id, kind); job.ok(true); } }, 21000);
      const cost = a => (a.job?.lead ? 40 : a.busy && laden(a) ? 6 : a.busy ? 3 : 0) + hypot(a.x - PASS[0], a.z - PASS[1]) * (a.seen ? 1 : 0.3), P = servers.filter(q => !q.rival && !q.job?.mine && !q.job?.lead).sort((a, b) => cost(a) - cost(b))[0]; if (!P) { jobs.unshift(job); return; }
      if (P.job?.id && !P.job.mine) jobs.push({ ...P.job, age: 0 }); if (P.job?.bill) P.job.bill.bill = false; empty(P); P.put('menu', null); bring(P, job);
    });
  }
  let swung = 9; function rival(on, o) {
    const had = servers.find(P => P.rival); if (!on) { if (had) { had.rival = null; had.put('bat', null); had.busy = false; had.todo = []; had.rest_ = 0.5; } return; } const P = had || servers.filter(q => !q.job?.mine && !q.job?.lead).sort((a, b) => hypot(a.x - o.x, a.z - o.z) - hypot(b.x - o.x, b.z - o.z))[0]; if (!P) return; if (P.job?.id) jobs.push({ ...P.job, age: 0 }); P.job = null; empty(P); P.put('menu', null); P.put('bat', 'R'); P.rival = o; P.busy = true; P.steps = null;
    if (hypot(P.x - o.x, P.z - o.z) > 4) { P.x = o.x + sin(o.yaw) * -2; P.z = o.z + cos(o.yaw) * -2; P.y = 0; P.snap(); }
    P.todo = [dt => { const dx = o.x - P.x, dz = o.z - P.z, d = hypot(dx, dz); P.y = o.y || 0; calm(P); if (d < 0.06) return true; const v = min(d, dt * clamp(d * 2.2, 0.4, 1.6)); P.yaw += clamp(wrap(atan2(dx, dz) - P.yaw), -dt * 5, dt * 5); P.x += dx / d * v; P.z += dz / d * v; return false; }, face(P, o.yaw), dt => { swung += dt; calm(P); const a = clamp(swung / 0.14, 0, 1), k = swung < 0.5 ? bump(swung / 0.5) : 0; P.g[G.hy] = -0.07 - 0.02 * k; P.g[G.lean] = 0.24; P.g[G.hf] = 0.08; P.g[G.twist] = -0.32 * (1 - k) + 0.40 * k; P.wide = 0.05; P.quick = 2.4; P.calm = 2; P.hand('R', 0.26 - 0.34 * k, 1.0 + 0.16 * k, 0.20 + 0.20 * k, 'bat'); P.hand('L', 0.2, 1.0, 0.18, 'open'); eyesAt(P, me.x, me.y + 1, me.z); smile(P, 1.3); P.weight = sin(P.age * 2.2) > 0 ? 0.7 : -0.7; return !P.rival; }, call(() => { P.wide = 0; })];
  }

  // ---------------------------------------------------------------- every picture
  const frustum = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), eye = new THREE.Vector3(), e = { x: 0, y: 0, z: 0 }, ca = cos(at.yaw), sa = sin(at.yaw), folk = []; let hotT = 0, near = null, inKitchen = true;
  const seen = (x, y, z, r) => { ball.center.set(at.x + x * ca + z * sa, at.y + y, at.z - x * sa + z * ca); ball.radius = r; return frustum.intersectsSphere(ball); };
  const zone = (x, z) => { const r = plan.inRoom(x, z, 0.05); return r === 'kitchen' ? 'k' : r ? 'h' : x < plan.WALL_W && x > BAR.back[0] - 0.2 && z < 1.6 && z > BAR.back[1] - 0.2 ? 'h' : 'o'; };
  function update(dt, who_, cam, night = 0) {
    dt = min(dt, 0.1); way.step(0.35); B.light(night); if (cam) { cam.getWorldPosition(eye); frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const x = eye.x - at.x, z = eye.z - at.z; e.x = x * ca - z * sa; e.y = eye.y - at.y; e.z = x * sa + z * ca; } if (who_) { const x = who_.x - at.x, z = who_.z - at.z; me.x = x * ca - z * sa; me.y = who_.y - at.y; me.z = x * sa + z * ca; }
    let best = null, bd = 2.1; me.d = 99; for (const P of all) { P.walks = false; if (!P.on) continue; const d = me.close(P) + abs(P.y - me.y) * 0.5; me.d = min(me.d, d); P.cool -= dt; if (P !== chef && d < bd) { bd = d; best = P; } if (d < 2.6 && P.cool < 0 && !P.busy && P.seen && !P.hidden) hello(P); }
    near = best && !best.busy && canHello(best) ? { id: 'hello', d: bd, icon: 'wave', label: t?.('restoHello') || 'Zwaai', use: () => { hello(best); best.party?.who.forEach(P => { if (P !== best && P.at && R() < 0.6) hello(P); }); return true; } } : null;
    for (const q of parties) { party(q, dt); for (const P of q.who) if (P.on && !run(P, dt) && P.at) dine(P, dt); } work(dt); for (const P of servers) { run(P, dt); } for (const P of bars) barkeep(P, dt);
    // the kitchen works when somebody can look in: from the kitchen itself, through the hatch, the round window or the door
    const z = zone(e.x, e.z); if (K) { inKitchen = z === 'k' || z === 'h' && e.x < -9 && e.x > -25 && e.z < 4 || z === 'o' && e.x < -15 && e.x > -34 && e.z > 1.5 && e.z < 13; if (inKitchen || !chef.first) { chef.first = true; cookFire(chef, dt); cookBoard(junior, dt); } }
    for (const P of all) { if (!P.on) continue; const o = zone(P.x, P.z), r = o === 'o' ? 0 : 1; P.room += clamp(r - P.room, -dt * 1.5, dt * 1.5); P.hidden = o === 'k' ? !inKitchen : z === 'k' && o === 'h' && P.x > -9 || z === 'k' && o === 'o' && P.x > -12; if (!P.at && !P.rival && !P.sits) apart(P); }
    let n = 0; for (const P of all) if (P.on && P.d < 40) { const o = folk[n] ||= {}; n++; o.x = P.x; o.y = P.y; o.z = P.z; o.sit = !!P.at; o.h = P.at ? P.seat + 0.80 * P.size : 1.62 * P.size; o.r = 0.24; o.walk = P.walks; o.id = P.r.id; } folk.length = n;
    if ((hotT -= dt) < 0) { hotT = 0.4; let m = 0; const a = steam.a.array, l = [...hot.values()].filter(h => { h.age += 0.4; return h.age < 50 && hypot(h.s.x - e.x, h.s.z - e.z) < 11; }).sort((p, q) => hypot(p.s.x - e.x, p.s.z - e.z) - hypot(q.s.x - e.x, q.s.z - e.z)).map(h => plateAt(h.s)); if (K && inKitchen) l.unshift([wokAt[0], WOK_Y + 0.10, wokAt[1]]); for (const p of l.slice(0, HOT)) for (let i = 0; i < PUFF; i++) { a[m * 4] = p[0] + (i - 1) * 0.035; a[m * 4 + 1] = p[1] + 0.03; a[m * 4 + 2] = p[2] + (i % 2) * 0.03; a[m * 4 + 3] = i / PUFF + p[0] * 0.37 % 1; m++; } steam.a.needsUpdate = true; steam.g.instanceCount = m; steam.o.visible = m > 0; }
    seating.update(dt); B.update(dt, e, seen);
  }
  // nobody stands in anybody: who is on his feet is moved away softly
  function apart(P) { const off = (x, z, r) => { const dx = P.x - x, dz = P.z - z, l = hypot(dx, dz); if (l >= r || l < 1e-4) return; const m = (r - l) * 0.12, nx = P.x + dx / l * m, nz = P.z + dz / l * m; if (P.lane) { P.z = clamp(nz, P.lane.z0, P.lane.z1); return; } if (way.free(nx, nz)) { P.x = nx; P.z = nz; } }; for (const Q of all) if (Q !== P && Q.on && !Q.at && abs(Q.x - P.x) < 0.5 && abs(Q.z - P.z) < 0.5) off(Q.x, Q.z, P.thin > 0 || Q.thin > 0 ? 0.30 : 0.46); if (abs(me.y - P.y) < 1) off(me.x, me.z, 0.50); }
  for (const P of all) { P.d = 99; P.room = zone(P.x, P.z) === 'o' ? 0 : 1; } for (const q of parties) { if (!open(q, true)) { q.state = 'gone'; q.gone = 20; for (const P of q.who) P.on = false; } for (const P of q.who) P.room = zone(P.x, P.z) === 'o' ? 0 : 1; }
  return {
    group: B.group, update, serve, rival, swing() { swung = 0; }, taken: id => used.has(id) || held.has(id), hold(id, on) { if (on) held.add(id); else { held.delete(id); if (dishOf.has(id) && !used.has(id)) jobs.push({ clear: true, id, age: 0 }); } },
    greet() { let n = 0; for (const P of [...all].sort((a, b) => me.close(a) - me.close(b))) if (P.on && !P.busy && n < 7 && me.close(P) < 9) { n++; P.cool = 0; hello(P); } }, get near() { return near; }, folk: () => folk, play() {},
    // for who tests: let a party do something now
    now: { dish, toast: q => { q.who.forEach(lay); cheers(q); }, laugh: q => q.who.forEach(P => { lay(P); start(P, 'laugh', laugh(P, 2.2), true); }), eat: P => { lay(P); start(P, 'eat', eat(P)); }, drink: P => { lay(P); start(P, 'drink', drink(P)); }, wipe: P => { lay(P); start(P, 'wipe', wipe(P)); }, tell: P => { lay(P); start(P, 'tell', tell(P), true); }, wave: P => { if (P.at) lay(P); start(P, 'wave', wave(P, !!P.at)); }, pour: (P, Q) => { lay(P); start(P, 'pour', pour(P, Q)); }, sit: P => { const id = P.at.id; P.busy = true; P.todo = [standUp(P), during(P, 0.4, () => calm(P)), sitDown(P, id)]; }, leave, open: q => { if (open(q)) q.state = 'coming'; }, bill: q => jobs.unshift({ bill: q, id: q.seats[0], age: 1 }) },
    people: all, parties, servers, cooks, bars, way, seating, bodies: B, dishes: dishOf, jobs, dispose() { steam.g.dispose(); steam.m.dispose(); B.dispose(); },
  };
}

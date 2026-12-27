// CHEN'S GARDEN: the guests who eat here and the people who cook and bring it. Who they are and what they do; how they are drawn and moved is
// in crowd_body.js, what they hold in crowd_things.js, where they can walk in crowd_way.js. Nobody in here exists.
// Nobody talks: no voices, no balloons, no talking mouths. You see it at their hands, their heads and how they lean to each other.
// Everybody has a list of things to do (todo): walk there, sit down, bring a dish. At the table they do one thing after the other (an act),
// each of a few steps; a step waits until the hand is really there, so nobody grasps in the air.
//
//   const crowd = await createCrowd({ w, look, at, seats, food, plan, yard, inn, kitchen, garden, t })      group: metres of the site
//   crowd.update(dt, me, cam, night)     me, cam: in the world
//   crowd.serve(seatId, kind) -> promise: a server brings it, resolved when it stands on the table      crowd.taken(seatId), crowd.hold(seatId, on)
//   crowd.greet()     who is near looks up and waves      crowd.rival(on, { x, y, z, yaw, who, drive })     somebody plays table tennis with you; crowd.look_on(places), crowd.clap()     guests who watch
//   crowd.near        somebody to wave at, for the button: { id, d, icon, label, use }
//   crowd.folk()      where everybody is, for who walks or looks: [{ x, z, y, h, r, sit, walk }], always the same list, metres of the site
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createBodies, G } from './crowd_body.js';
import { createWay, groundOf, GATE, BOX } from './crowd_way.js';
const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // SPEED: the one of Math is slow on every phone

const { sin, cos, max, min, abs, PI, atan2, floor } = Math, TAU = PI * 2, R = Math.random, some = l => l[floor(R() * l.length)], wrap = a => a - TAU * Math.round(a / TAU), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), rnd = (a, b) => a + R() * (b - a), bump = k => sin(clamp(k, 0, 1) * PI);
// the chairs of the terrace, when the garden does not say them itself
export const outSeats = (plan, yard) => (yard?.OUT_TABLES || []).flatMap(([t, x, z, turn, kind]) => plan.KINDS[kind].seats.map(([a, b], i) => { const c = cos(turn), s = sin(turn), dx = a * c + b * s, dz = -a * s + b * c; return { id: `${t}.${i}`, table: t, room: 'garden', x: x + dx, y: 0, z: z + dz, yaw: plan.KINDS[kind].r ? atan2(-dx, -dz) : atan2(-b * s, -b * c) }; }));

// ------------------------------------------------------------------ who. drink: what stands beside the plate; fork, or sticks; tempo: how quick; big: how large the gestures; gay: how often a laugh; pot: pours the tea
const who = (id, cm, o = {}) => ({ id, size: cm / 162, tempo: 1, big: 1, gay: 0.3, drink: 'glass', ...o, with: [o.fork ? 'fork' : 'sticks', o.drink || 'glass', 'bite', ...(o.bowl ? ['bowl'] : []), ...(o.pot ? ['teapot', 'tea'] : [])] });
const PARTIES = [
  { name: 'pair', tables: ['f2', 'f1', 's4'], likes: ['scampi', 'duck', 'rice'], who: [who('g04', 188, { tempo: 0.92, big: 1.1, gay: 0.4 }), who('g03', 162, { tempo: 1.05, big: 0.8, bowl: true, drink: 'juice' })] },
  { name: 'family', tables: ['v2', 'v1', 'b4'], likes: ['dumplings', 'noodles', 'rice', 'soup'], old: true, who: [who('g07', 171, { tempo: 0.8, big: 0.8, drink: 'cup', pot: true }), who('g13', 173, { drink: 'cup', gay: 0.35 }), who('g08', 112, { kid: true, tempo: 1.2, big: 1.25, gay: 0.8, fork: true, drink: 'juice' }), who('g05', 157, { tempo: 1.08, big: 1.1, gay: 0.9, drink: 'cup', bowl: true })] },
  { name: 'friends', tables: ['b1', 's3', 'f3'], likes: ['curry', 'soup', 'noodles', 'babi'], who: [who('g11', 192, { big: 1.25, gay: 0.6 }), who('g12', 168, { big: 1.1, gay: 0.6, drink: 'cup', pot: true }), who('g09', 177, { tempo: 1.1, big: 0.9, drink: 'juice' }), who('g17', 155, { tempo: 1.12, drink: 'cup', gay: 0.5, bowl: true })] },
  { name: 'ladies', tables: ['s2', 's1', 'f3'], likes: ['scampi', 'soup', 'duck'], who: [who('g02', 175, { tempo: 0.9, big: 0.85 }), who('g15', 179, { tempo: 0.86, big: 0.8, drink: 'cup', pot: true })] },
  { name: 'terrace', tables: ['t2', 't3', 't1'], likes: ['dumplings', 'babi', 'curry'], who: [who('g10', 185, { tempo: 1.08, big: 1.1, gay: 0.5 }), who('g18', 195, { tempo: 0.86, big: 1.2, fork: true }), who('g19', 174, { big: 1.1, gay: 0.6, drink: 'juice' })] },
  { name: 'window', tables: ['v5', 'v4', 's4'], likes: ['rice', 'curry', 'dumplings'], who: [who('g14', 160, { tempo: 0.95, big: 0.8, drink: 'cup', pot: true }), who('g16', 170, { tempo: 1.05, gay: 0.5 })] },
];
const work_ = (id, cm, ...w) => ({ id, size: cm / 162, staff: true, tempo: 1, big: 1, gay: 0.3, with: w });
const SERVERS = [work_('s1', 166, 'tray', 'dish', 'plate', 'menu', 'bat'), work_('s2', 178, 'tray', 'dish', 'plate', 'menu', 'bat')], COOKS = [work_('s3', 174, 'wok', 'ladle', 'toss', 'noodles'), work_('s4', 180, 'knife', 'dough', 'dish', 'plate', 'bat')], MASTER = [work_('g07', 171, 'bat')], BARS = [work_('s5', 170, 'glass', 'towel', 'bottle', 'shaker', 'tea', 'juice')];

export async function createCrowd({ look, at, seats = [], food = () => {}, plan, yard = null, inn = null, kitchen = null, garden = null, t = null }) {
  const out = seats.some(s => s.room === 'garden') ? [] : outSeats(plan, yard), chairs = [...seats, ...out].map(s => ({ ...s })), seat = new Map(chairs.map(s => [s.id, s])), { FLOOR, TABLE_H, SEAT_H, BAR, DOORS, KITCHEN } = plan;
  const B = await createBodies(look, [...PARTIES.flatMap(p => p.who), ...SERVERS, ...COOKS, ...BARS, ...MASTER]), all = B.all, held = new Set(), used = new Map(); let i0 = 0;
  const pause = () => new Promise(r => setTimeout(r, 12)); await pause(); const ground_ = groundOf(plan, yard, inn, garden, kitchen); await pause();
  const way = createWay({ solids: ground_, seats: chairs, plan, box: BOX, start: GATE }); await pause();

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
  let yours = false; /* you work in the kitchen (acts): the young cook stays at his board, or slips past behind you */ const me = { x: 0, y: 0, z: 0, d: 99 }, hot = new Map(), dishOf = new Map(); // seat -> [kind, how much is left]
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
  // o.near: how near is near enough; o.by: a place you only come past, so you do not slow down for it and everybody passes where he is; o.loose: if somebody stands on the spot, beside him is good too
  const walk = (P, to, speed = 1.2, o = {}) => { let path = null, k = 2, T = 0, stuck = 0, side = 0, tries = 0, sharp = -1, held_ = 0, ask = null, mx = P.x, mz = P.z, mT = 0; return dt => {
    if (!path) { ask ??= way.ask(P.x, P.z, ...(typeof to === 'function' ? to() : to)); calm(P); arms(P); P.sp = max(0, P.sp - dt * 3.2); if (!ask.done) return false; path = ask.path; const [, , x, z] = ask.a; ask = null; k = 2; sharp = -1; if (!path) { if (!P.seen || tries++ > 5) { P.x = x; P.z = z; P.y = way.height(x, z); return true; } return false; } }
    T += dt; calm(P); arms(P); P.walks = true; const n = path.length, ex = path[n - 2], ez = path[n - 1], left = hypot(ex - P.x, ez - P.z); let tx = path[k], tz = path[k + 1]; const d = hypot(tx - P.x, tz - P.z), last = k >= n - 2;
    if (last ? left < (o.near || 0.035) || left < 0.14 && abs(wrap(atan2(ex - P.x, ez - P.z) - P.yaw)) > 1.1 : d < 0.26) { if (last) { if (!o.by) P.sp = 0; return true; } k += 2; return false; }
    if (!last && d < 0.7 && sharp !== k) { const u = (0.7 - d) / 0.7 * 0.5; tx += (path[k + 2] - tx) * min(u, 0.6 / (hypot(path[k + 2] - tx, path[k + 3] - tz) || 1)); tz += (path[k + 3] - tz) * min(u, 0.6 / (hypot(path[k + 2] - path[k], path[k + 3] - path[k + 1]) || 1)); if (!way.free(P.x + (tx - P.x) * 0.5, P.z + (tz - P.z) * 0.5)) { sharp = k; tx = path[k]; tz = path[k + 1]; } } // decided once for a corner, or he would tremble between two ways
    const want = atan2(tx - P.x, tz - P.z), turn = wrap(want - P.yaw); let v = speed * clamp(1.15 - abs(turn) * 0.85, 0.12, 1) * (last && !o.by ? clamp(0.18 + left * 1.35, 0.2, 1) : 1), push = 0, wait = o.wait?.() || false; if (last && left < 1.15 && left > 0.5 && held_ < 9 && all.some(Q => Q !== P && Q.on && !Q.at && !Q.walks && !Q.lane && abs(Q.x - ex) < 0.46 && abs(Q.z - ez) < 0.46)) { if (o.loose) { P.sp = 0; return true; } wait = true; held_ += dt; } // somebody works on that very spot: a moment of patience
    const meet = (x, z, r, moves) => { const ax = x - P.x, az = z - P.z, l = hypot(ax, az); if (l > 1.5 || l < 0.01) return; const f = (ax * sin(want) + az * cos(want)) / l, s = (ax * cos(want) - az * sin(want)); if (f < 0.35 || abs(s) > r + 0.30) return; push = max(push, clamp((1.5 - l) / 0.8, 0, 1)); if (l < r + 0.62) { v *= clamp((l - r - 0.16) * 2.4, 0, 1); stuck += dt; } if (moves && l < 1.1) v *= 0.75; };
    P.thin = max(0, (P.thin || 0) - dt); if (yours && P === junior && me.close(P) < 1.3) P.thin = 1; for (const Q of all) if (Q !== P && Q.on && !Q.at && !Q.hidden && abs(Q.x - P.x) < 1.5 && abs(Q.z - P.z) < 1.5) meet(Q.x, Q.z, P.thin > 0 || Q.thin > 0 ? -0.10 : 0.25, Q.walks); if (P.thin > 0) { v = min(v, 0.55); P.g[G.twist] = 0.55; } if (abs(me.y - P.y) < 1.2) { meet(me.x, me.z, 0.27, false); if (me.close(P) < 1.6) eyesMe(P); }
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
  function lay(P) { // glass and sticks beside the plate, the pot in between
    const s = P.at, y = s.y + TABLE_H + 0.004, p = (r, f, a = 0, ...l) => [s.x + sin(s.yaw) * f - cos(s.yaw) * r, y, s.z + cos(s.yaw) * f + sin(s.yaw) * r, s.yaw + a, ...l]; plateAt(s); const f = s.far, k = P.r.kid ? 0.85 : 1; P.spot = { drink: p(0.205 * k, f + 0.075), tool: p(0.150 * k, f - 0.085 * k, 0.06, PI / 2), bowl: p(-0.175 * k, f + 0.02), pot: p(-0.09, f + 0.215, -0.9) }; P.spot.tool[1] += 0.008;
    P.tool = P.r.fork ? 'fork' : 'sticks'; P.put(P.r.drink, P.spot.drink); P.put(P.tool, P.spot.tool); P.put('bowl', P.spot.bowl); P.put('teapot', P.spot.pot); P.put('bite', null); P.put('tea', null); P.pinch = 1;
  }
  const strip = P => { for (const n of ['sticks', 'fork', 'glass', 'cup', 'juice', 'bowl', 'bite', 'teapot', 'tea']) P.put(n, null); };
  // sitting down: a hand on the table, bend, hips back and down, slide in, settle
  const sitDown = (P, id) => { let q = 0, a = null; const s = seat.get(id), T = P.r.kid ? 1.5 : 1.9 / P.r.tempo; return dt => {
    if (!a) { a = [P.x, P.z, P.yaw]; P.seat = (s.h ?? SEAT_H) + high(P); P.toes = 0.30; } q += dt / T; const k = min(1, q), m = ease((k - 0.12) / 0.62), low = ease((k - 0.30) / 0.52); calm(P); P.x = a[0] + (s.x - a[0]) * m; P.z = a[1] + (s.z - a[1]) * m; P.y += (s.y - P.y) * min(1, dt * 9); P.yaw = a[2] + wrap(s.yaw - a[2]) * ease(k / 0.42);
    if (k > 0.44) { P.at = s; sit(P, low); P.at = null; } else if (low > 0) { P.g[G.hy] = -0.10 * low; P.g[G.hz] = -0.06 * low; } P.g[G.lean] = 0.055 + 0.42 * bump((k - 0.08) / 0.84); P.g[G.hf] += 0.16 * bump((k - 0.1) / 0.7); P.g[G.down] = 0.45 * bump(k * 1.05); const e = (s.far - 0.17) / P.size, ty = TABLE_H / P.size + 0.035;
    if (k > 0.16 && k < 0.86) { P.hand('L', 0.20, ty, e + 0.02, 'table'); P.hand('R', 0.17, k < 0.5 ? ty + 0.05 : (P.seat / P.size) + 0.10, k < 0.5 ? e - 0.05 : 0.02, 'lap'); } else if (k >= 0.86) { P.hand('L', 0.12, ty - 0.10, e - 0.10, 'lap'); P.hand('R', 0.12, ty - 0.10, e - 0.10, 'lap'); }
    if (q < 1.08) return false; settle(P, s); P.busy = false; return true;
  }; };
  const standUp = P => { let q = 0, a = null, b = null, s = null; const T = P.r.kid ? 1.3 : 1.7 / P.r.tempo; return dt => {
    if (P.at) { s = P.at; P.act = P.steps = null; a = [P.x, P.z, P.yaw]; b = way.beside(s); strip(P); P.at = null; P.busy = true; P.toes = 0.20; } q += dt / T; const k = min(1, q), up = ease((k - 0.28) / 0.40), m = ease((k - 0.42) / 0.5), e = (s.far - 0.17) / P.size, ty = TABLE_H / P.size + 0.035; calm(P); if (k < 0.62) { P.at = s; sit(P, 1 - up); P.at = null; } if (k > 0.5) P.g[G.sit] = 0;
    P.g[G.lean] = 0.05 + 0.50 * bump(k / 0.8); P.g[G.hf] += 0.14 * bump(k / 0.8); P.g[G.down] = 0.35 * bump(k); if (k > 0.05 && k < 0.66) { P.hand('L', 0.17, ty, e + 0.04, 'table'); P.hand('R', 0.17, ty, e + 0.04, 'table'); } P.x = a[0] + (b[0] - a[0]) * m; P.z = a[1] + (b[1] - a[1]) * m; return q >= 1;
  }; };

  // ---------------------------------------------------------------- at the table: acts. A step: [how long, what (q: seconds, k: 0..1), 'R' = and until that hand is there]; a function alone is done at once
  const start = (P, name, steps, soft = false) => { P.act = name; P.steps = steps; P.sn = 0; P.q = 0; P.soft = soft; };
  function act(P, dt) { if (!P.steps) return true; let s = P.steps[P.sn]; while (typeof s === 'function') { s(); s = P.steps[++P.sn]; P.q = 0; } if (!s) return true; P.dt = dt; P.q += dt * (P.even ? 1 : P.r.tempo); s[1](P.q, min(1, P.q / s[0]), dt); if (P.q >= s[0] && (!s[2] || P.there(s[2], s[3] || 0.02) || P.q > s[0] + 0.7)) { P.sn++; P.q = 0; } return false; }
  const TY = P => TABLE_H / P.size, EDGE = P => (P.at.far - 0.195) / P.size; // the table, in his own metres: how high, and where it begins
  const holds = P => (P.has.has(P.tool) && P.things[P.tool].at === 'R' ? P.tool : null);
  function home(P, side) { // where an idle hand lies
    const m = P.rests[side === 'L' ? 0 : 1], ty = TY(P), e = EDGE(P), k = P.r.kid ? 0.8 : 1; if (side === 'R' && holds(P)) { P.hand('R', 0.13 * k, ty + 0.075, e + 0.06, 'sticks'); return; }
    if (m === 'lap') P.hand(side, 0.075, (P.seat / P.size) + 0.175, 0.20, 'lap'); else if (m === 'fold') P.hand(side, side === 'L' ? -0.02 : -0.05, ty + (side === 'L' ? 0.032 : 0.062), e + (side === 'L' ? 0.10 : 0.075), 'fold'); else if (m === 'edge') P.hand(side, 0.17 * k, ty + 0.028, e + 0.005, 'edge'); else P.hand(side, 0.145 * k, ty + 0.030, e + 0.075, 'table');
  }
  const RESTS = [['table', 'table'], ['edge', 'table'], ['lap', 'table'], ['fold', 'fold'], ['table', 'edge'], ['lap', 'lap']];
  function gaze(P, dt) { // whom he looks at when he does nothing special with his eyes
    P.gz -= dt; const q = P.party, talks = q.talker; if (P.gz < 0) { P.gz = rnd(1.3, 3.8); const o = q.who.filter(O => O !== P && O.at), r = R(); P.eye = talks && talks !== P && r < 0.78 ? talks : o.length && r < 0.72 ? some(o) : r < 0.85 ? 'dish' : 'round'; if (P.eye === 'round') P.wander = [rnd(-1, 1), rnd(-0.12, 0.1)]; if (me.close(P) < 3.2 && R() < 0.3 && abs(me.y - P.y) < 1.5) P.eye = 'you'; }
    const e = P.eye; if (e === 'you') eyesMe(P); else if (e && typeof e === 'object') eyesOn(P, e); else if (e === 'dish') { P.g[G.yaw] = 0; P.g[G.down] = 0.5; } else { P.g[G.yaw] = P.wander?.[0] || 0; P.g[G.down] = P.wander?.[1] || 0; P.g[G.twist] += P.g[G.yaw] * 0.2; }
  }
  const smile = (P, k = 1) => { P.g[G.sx] = 1 + 0.25 * k; P.g[G.sy] = 1 + 0.1 * k; };
  const nodding = (P, w = 5) => { P.g[G.down] += max(0, sin(P.age * w + P.i)) * 0.13 * (sin(P.age * 0.8 + P.i * 2) > 0.1 ? 1 : 0); };
  const mouthAt = (P, dx = 0, dy = 0, dz = 0) => [P.mouth[0] + dx, P.mouth[1] + dy, P.mouth[2] + dz];
  // take something from the table into the right hand; put it back where it stood
  const take = (P, n, where, grip, up = 0) => [[0.42, () => { const [a, b, c] = local(P, ...where); P.grasp('R', n, a, b + up, c, grip); gazeDish(P, a, c); }, 'R'], () => P.put(n, 'R')];
  const back = (P, n, where, grip, up = 0) => [[0.48, () => { const [a, b, c] = local(P, ...where); P.grasp('R', n, a, b + up + 0.004, c, grip); gazeDish(P, a, c); }, 'R', 0.012], () => P.put(n, where)];
  const gazeDish = (P, a, c) => { P.g[G.yaw] = clamp(atan2(a, c) * 0.7, -0.6, 0.6); P.g[G.down] = 0.46; };
  const lift = (P, n, grip, x, y, z) => [0.34, () => { P.grasp('R', n, x, y, z, grip); gaze(P, 0); }];
  const downTool = P => (holds(P) ? [[0.42, () => { const [a, b, c] = local(P, ...P.spot.tool); P.tip(a + 0.01, b + 0.012, c + 0.09, 'sticks', P.tool); gazeDish(P, a, c); }, 'R', 0.03], () => P.put(P.tool, P.spot.tool)] : []);
  const upTool = P => (holds(P) ? [] : [[0.40, () => { const [a, b, c] = local(P, ...P.spot.tool); P.tip(a + 0.01, b + 0.012, c + 0.09, 'sticks', P.tool); gazeDish(P, a, c); }, 'R', 0.03], () => P.put(P.tool, 'R')]);

  function eat(P) { // from the bowl or the plate to the mouth, two or three times
    const g = P.g, ty = TY(P), e = EDGE(P), s = P.size, bowl = P.has.has('bowl') && R() < 0.65, n = P.r.kid ? 2 : R() < 0.5 ? 3 : 2, l = [...upTool(P)], far = P.at.far / s, kid = P.r.kid ? 0.8 : 1, up = u => { const m = P.mouth; return [0.05 - 0.02 * u, ty + 0.10 + (m[1] - 0.165 - ty - 0.10) * u, e + 0.07 + (m[2] + 0.115 - e - 0.07) * u]; }, was = [0, 0, 0]; let hi = 0;
    if (bowl) l.push([0.40, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.02, c - 0.07, 'palm'); P.hand('R', 0.12, ty + 0.10, e + 0.08, 'sticks'); gazeDish(P, a, c); }, 'L', 0.03], () => P.put('bowl', 'L'));
    const from = [0, ty + 0.045, far], lean = bowl ? 0.10 : 0.20, left = (u = 1) => { if (bowl) { hi += (u - hi) * min(1, P.dt * 5.6); const b = up(hi); P.grasp('L', 'bowl', ...b, 'palm'); from[0] = b[0] - 0.01; from[1] = b[1] + 0.068; from[2] = b[2] + 0.005; } else home(P, 'L'); };
    for (let i = 0; i < n; i++) {
      const dx = rnd(-0.03, 0.03) * (bowl ? 0.5 : 1), dz = rnd(-0.03, 0.03) * (bowl ? 0.5 : 1);
      l.push([0.42, () => { g[G.lean] = lean; left(); P.tip(from[0] + dx, from[1] + 0.05, from[2] + dz, bowl ? 'bite' : 'sticks', P.tool); g[G.yaw] = 0; g[G.down] = 0.52; }], // over the food
        [0.44, q => { g[G.lean] = lean + 0.02; left(); P.quick = 1.35; P.tip(from[0] + dx + sin(q * 15) * 0.010, from[1] + 0.004 + abs(sin(q * 10)) * 0.016, from[2] + dz, bowl ? 'bite' : 'sticks', P.tool); P.pinch = 1 - 0.55 * abs(sin(q * 10)); g[G.yaw] = 0; g[G.down] = 0.55; }], // pick
        () => { P.pinch = 0.6; if (P.tool === 'sticks' || P.tool === 'fork') P.put('bite', ['on', P.tool, 0.004]); },
        [0.40, (q, k) => { g[G.lean] = lean + 0.05; left(); P.arc = 0.5; const m = mouthAt(P, -0.02, 0.0, 0.10), u = ease(k); P.tip(from[0] + dx + (m[0] - from[0] - dx) * u, from[1] + 0.07 + (m[1] - from[1] - 0.07) * u, from[2] + dz + (m[2] - from[2] - dz) * u, bowl || k > 0.35 ? 'bite' : 'sticks', P.tool); g[G.yaw] = 0; g[G.down] = 0.42; }], // up
        [0.34, (q, k) => { g[G.lean] = lean + 0.07; left(); const m = mouthAt(P, 0, -0.002, 0.018 - 0.014 * k); P.tip(...m, 'bite', P.tool); P.quick = 1.4; g[G.yaw] = 0; g[G.down] = 0.24; g[G.tx] = 0.5; g[G.ty] = q > 0.05 ? 0.85 : 0; }, 'R', 0.03], // the mouth opens, the bite goes in
        () => { P.put('bite', null); P.pinch = 1; const d = dishOf.get(P.at.id); if (d && !bowl) { d[1] = max(0, d[1] - 0.045); food(P.at, d[0], d[1]); } },
        [0.36, () => { g[G.lean] = lean; left(); P.tip(...mouthAt(P, -0.06, -0.08, 0.13), 'bite', P.tool); g[G.sx] = 0.6; g[G.sy] = 1.2; g[G.down] = 0.15; }],
        [i === n - 1 ? rnd(1.3, 2.2) : rnd(0.7, 1.4), q => { g[G.lean] = lean * 0.45 + 0.04; left(0.25); P.hand('R', 0.13 * kid, ty + 0.10, e + 0.08, 'sticks'); const c = sin(q * 9.5); g[G.sx] = 0.72 + 0.12 * c; g[G.sy] = 1.1 + 0.18 * c; gaze(P, 0.016); if (P.eye && P.party.talker === P.eye) nodding(P); }]); // chewing: he looks at who tells something
    }
    if (bowl) l.push([0.44, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.014, c - 0.07, 'palm'); P.hand('R', 0.13, ty + 0.10, e + 0.08, 'sticks'); gazeDish(P, a, c); }, 'L', 0.016], () => P.put('bowl', P.spot.bowl)); if (R() < 0.55) l.push(...downTool(P)); return l;
  }
  function sip(P, from) { // the glass is in the hand: to the mouth, head back, and down again
    const g = P.g, n = P.r.drink, ty = TY(P), e = EDGE(P), top = n === 'cup' ? 0.056 : n === 'juice' ? 0.150 : 0.106, both = P.r.kid || n === 'cup' && R() < 0.5, L = () => { if (both) { const q = P.c; P.hand('L', q[G.R] + 0.115, q[G.R + 1] + 0.005, q[G.R + 2] + 0.005, 'sip'); } else home(P, 'L'); };
    return [[0.46, (q, k) => { const m = mouthAt(P, -0.004, -top * 0.80 - 0.05 * (1 - k), 0.062 + 0.05 * (1 - k)); P.grasp('R', n, ...m, 'sip'); L(); g[G.lean] = 0.07; g[G.yaw] *= 0.3; g[G.down] = 0.12; }], [n === 'juice' ? 1.2 : 0.95, (q, k) => { const b = bump(k); P.grasp('R', n, ...mouthAt(P, -0.004, -top * 0.80 + 0.012 * b, 0.058 + 0.012 * b), 'sip'); L(); g[G.lean] = 0.06 - (n === 'juice' ? -0.06 : 0.05) * b; g[G.down] = n === 'juice' ? 0.3 : 0.02 - 0.24 * b; g[G.yaw] = 0; g[G.sx] = 0.55; g[G.sy] = 1.15; }],
      [0.40, () => { P.grasp('R', n, ...mouthAt(P, -0.05, -0.20, 0.17), 'lift'); g[G.lean] = 0.05; gaze(P, 0); smile(P); home(P, 'L'); }]];
  }
  const drink = P => { const w = P.spot.drink, n = P.r.drink, up = 0; return [...downTool(P), ...take(P, n, w, 'glass', up), ...sip(P), ...(R() < 0.35 ? [[rnd(0.8, 1.8), q => { P.grasp('R', n, -0.10, TY(P) + 0.13 + 0.006 * sin(q * 2), EDGE(P) + 0.10, 'lift'); home(P, 'L'); gaze(P, 0.016); smile(P); nodding(P); }]] : []), ...back(P, n, w, 'glass', up), [0.35, () => { home(P, 'R'); home(P, 'L'); gaze(P, 0.016); smile(P); }]]; };
  // telling something: only with hands, head and shoulders. Every sentence is one gesture: a small wind up, the stroke, a hold with two small beats, back
  const SAY = {
    open: (P, k, b) => { P.hand('R', 0.16, TY(P) + 0.17 * k + b, EDGE(P) + 0.11 + 0.05 * k, 'open'); }, two: (P, k, b) => { P.hand('R', 0.20, TY(P) + 0.17 * k + b, EDGE(P) + 0.10 + 0.05 * k, 'open'); P.hand('L', 0.20, TY(P) + 0.17 * k + b, EDGE(P) + 0.10 + 0.05 * k, 'open'); },
    large: (P, k, b) => { const w = 0.10 + 0.19 * k * P.r.big; P.hand('R', w, TY(P) + 0.24 + b, EDGE(P) + 0.08, 'tell'); P.hand('L', w, TY(P) + 0.24 + b, EDGE(P) + 0.08, 'tell'); }, heart: (P, k, b) => { P.hand('R', -0.055, P.rest[2][1] + P.c[G.hy] + 0.02 + b * 0.4, 0.155, 'heart'); }, left: (P, k, b) => { P.hand('L', 0.15, TY(P) + 0.17 * k + b, EDGE(P) + 0.12 + 0.05 * k, 'open'); },
    roll: (P, k, b, q) => { const a = q * 6; P.hand('R', 0.10 + 0.045 * cos(a), TY(P) + 0.22 + 0.045 * sin(a), EDGE(P) + 0.10, 'tell'); }, there: (P, k, b) => { P.hand('R', 0.30, TY(P) + 0.30 * k + b, EDGE(P) + 0.16, 'open'); },
  };
  function tell(P) {
    const g = P.g, n = floor(rnd(2, 4.4)), l = [...(R() < 0.6 ? downTool(P) : [])], names = Object.keys(SAY); let was = '';
    for (let i = 0; i < n; i++) { const free = !holds(P) || l.length, w = some(names.filter(x => x !== was && (free || x === 'left'))), T = rnd(1.1, 1.9), side = rnd(-1, 1), who_ = some(P.party.who.filter(o => o !== P && o.at)); was = w; l.push(() => { P.eye = who_; P.gz = T + 0.4; }, [T, (q, k) => { home(P, 'L'); home(P, 'R'); const s = ease(k / 0.22), b = 0.028 * P.r.big * sin(q * 9.5) * s; SAY[w](P, s, b, q); gaze(P, 0); g[G.lean] = 0.07 + 0.07 * s; g[G.over] = 0.07 * side * s; g[G.side] += 0.03 * side; g[G.brow] = 0.7 * bump(k * 1.4); g[G.down] += 0.05 * sin(q * 9.5 - 0.6) * s; 0; P.calm = 1.1; smile(P, 0.8); P.g[G.R + 12] = P.g[G.L + 12] = w === 'two' || w === 'large' ? 0.5 * s : 0; }]); }
    l.push([0.4, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0); smile(P); }]); return l;
  }
  function rest(P) { // listening, looking round, chin in the hand, leaning back
    const g = P.g, T = rnd(2.2, 4.8), how = P.r.kid ? some(['look', 'sway']) : some(['look', 'lean', 'chin', 'listen', 'listen', 'back', 'wipe']); if (R() < 0.6) P.rests = some(RESTS);
    if (how === 'chin' && !holds(P)) return [[T, () => { home(P, 'L'); const m = P.mouth; P.hand('R', 0.035, m[1] - 0.105, m[2] - 0.045, 'chin'); g[G.lean] = 0.19; g[G.side] = -0.05; gaze(P, 0.016); g[G.over] = -0.09; g[G.R + 12] = 0.8; nodding(P, 3.5); }]];
    if (how === 'wipe' && !holds(P)) return [[0.5, () => { home(P, 'L'); P.hand('R', -0.012, P.mouth[1] - 0.06, P.mouth[2] + 0.055, 'mouth'); g[G.down] = 0.25; }, 'R'], [0.6, q => { home(P, 'L'); P.hand('R', -0.012 + 0.02 * sin(q * 11), P.mouth[1] - 0.06, P.mouth[2] + 0.055, 'mouth'); g[G.down] = 0.25; P.quick = 1.4; }], [0.5, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P); }]];
    if (how === 'back') { P.rests = some([['lap', 'lap'], ['edge', 'edge'], ['lap', 'table']]); return [...downTool(P), [T, () => { home(P, 'L'); home(P, 'R'); g[G.lean] = -0.02; g[G.hf] = -0.09; gaze(P, 0.016); smile(P, 0.6); g[G.R + 12] = g[G.L + 12] = -0.4; }]]; }
    return [[T, q => { home(P, 'L'); home(P, 'R'); g[G.lean] = how === 'listen' || how === 'lean' ? 0.17 : 0.06; gaze(P, 0.016); g[G.side] = (how === 'lean' ? 0.09 : 0.025) * sin(P.i * 2.1 + floor(P.age / 7)); g[G.over] = 0.08 * sin(P.age * 0.55 + P.i); if (how === 'listen') { nodding(P); smile(P, 0.7); g[G.brow] = 0.4; } if (how === 'sway') { g[G.side] = 0.09 * sin(q * 2.6); g[G.over] = -0.10 * sin(q * 2.6 - 0.5); smile(P); } }]];
  }
  function wave(P, sits) { // look up, eyes wide, a smile, and then the hand
    const g = P.g, L = sits ? holds(P) || P.act === 'drink' : carry(P) ? false : false, side = L ? 'L' : 'R', hi = P.rest[3][1] + (P.r.kid ? 0.16 : 0.10), other = side === 'L' ? 'R' : 'L', idle = () => { if (sits) { home(P, 'L'); home(P, 'R'); g[G.lean] = 0.03; } else arms(P); eyesMe(P); smile(P, 1.6); };
    const o = side === 'R' ? G.R : G.L, m = side === 'R' ? -1 : 1, T = P.r.kid ? 1.9 : 1.35;
    return [[0.32, () => { idle(); g[G.brow] = 1; P.wide_ = 1.12; }], [0.36, () => { idle(); g[G.brow] = 1; P.hand(side, 0.33, hi + P.c[G.hy] - 0.03, 0.09, 'wave'); g[o + 12] = 0.7; g[G.over] = -0.05 * m; }],
      [T, q => { idle(); P.wide_ = 1; const w = sin(q * 13.5 * (0.9 + 0.1 * P.r.tempo)); P.hand(side, 0.335 + 0.035 * w, hi + P.c[G.hy], 0.09, 'wave'); g[o + 3] += m * 0.42 * w; g[o + 12] = 0.7; P.quick = 1.75; g[G.over] = -0.09 * m; g[G.side] = -0.035 * m; g[G.joy] = P.r.gay > 0.55 && q > 0.35 && q < 1 ? 1 : 0; if (P.r.gay > 0.7) { g[G.tx] = 0.8; g[G.ty] = 0.6; } }], [0.5, () => { idle(); g[G.lean] += 0.06; P.g[G.down] += 0.06; }]];
  }
  function laugh(P, T) { const g = P.g, how = some(['mouth', 'back', 'table', 'side']), shut = R() < 0.4, away = rnd(0, 0.35), s = R() < 0.5 ? 1 : -1; return [[away + 0.05, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0); smile(P, 1.5); }], [T, (q, k) => { home(P, 'L'); home(P, 'R'); gaze(P, 0); const e = 1 - ease((k - 0.72) / 0.28), sh = sin(q * 21) * e; P.calm = 1.8; P.quick = 1.5; g[G.joy] = shut && k > 0.2 && k < 0.7 ? 1 : 0; g[G.tx] = 0.95; g[G.ty] = k < 0.85 ? 0.72 + 0.22 * sin(q * 10.5) : 0; g[G.brow] = 0.8; g[G.lean] = (how === 'back' ? -0.07 : how === 'table' ? 0.24 : 0.05) * e + 0.05 + sh * 0.022; g[G.down] += (how === 'back' ? -0.26 : how === 'table' ? 0.22 : -0.08) * e + sh * 0.03; g[G.side] = how === 'side' ? 0.11 * s * e : 0.03 * s; g[G.over] = 0.07 * s * e; g[G.R + 12] = g[G.L + 12] = 0.4 * e + sh * 0.6; if (how === 'mouth' && !holds(P)) P.hand('R', -0.012, P.mouth[1] - 0.055, P.mouth[2] + 0.075, 'mouth'); if (how === 'table') P.hand('L', 0.13, TY(P) + 0.03 + 0.05 * max(0, sin(q * 12)) * e, EDGE(P) + 0.10, 'table'); }], [0.5, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P, 1.4); }]]; }
  // all glasses to the middle: everybody at the same moment
  function toast(P, c) {
    const g = P.g, n = P.r.drink, w = P.spot.drink, dx = c.x - P.x, dz = c.z - P.z, d = hypot(dx, dz) || 1, far = clamp(d - 0.045, 0.3, 0.70), p = [P.x + dx / d * far - cos(P.yaw) * 0.02, P.at.y + TABLE_H + 0.27, P.z + dz / d * far + sin(P.yaw) * 0.02], up = (k, more = 0) => { const [a, b, z] = local(P, ...p); P.grasp('R', n, a, b - 0.05 + more, z - 0.10 * (1 - k), 'toast'); g[G.lean] = 0.10 + 0.10 * k; home(P, 'L'); gaze(P, 0.016); smile(P, 1.4); g[G.brow] = 0.7; };
    return [...take(P, n, w, 'glass'), [0.55, () => { P.grasp('R', n, -0.11, TY(P) + 0.20, EDGE(P) + 0.05, 'lift'); home(P, 'L'); gaze(P, 0.016); smile(P, 1.4); }], [0.50, (q, k) => { up(ease(k)); }], [0.42, (q, k) => { up(1.15 - 0.3 * ease(k), 0.02 * bump(k)); P.quick = 1.3; }], [0.35, () => { up(0.2); }], ...sip(P), ...back(P, n, w, 'glass'), [0.5, () => { home(P, 'R'); home(P, 'L'); gaze(P, 0.016); smile(P, 1.4); g[G.down] += 0.05; }]];
  }
  function pour(P, Q) { // tea for the neighbour, or for himself
    const g = P.g, w = P.spot.pot, cup = Q.spot.drink, pot = P.things.teapot, tea = P.things.tea; let y0 = 0; const over = (k, h) => { const [a, b, c] = local(P, ...cup), dx = a - 0.0, dz = c, l = hypot(dx, dz) || 1; P.grasp('R', 'teapot', a - 0.175 + 0.03 * k, b + 0.135 + h, c - 0.075, k > 0.5 ? 'pour' : 'pot'); g[G.lean] = 0.16; P.g[G.yaw] = clamp(atan2(a, c), -0.8, 0.8); P.g[G.down] = 0.42; P.hand('L', 0.10, TY(P) + 0.03, EDGE(P) + 0.05, 'edge'); };
    const from = () => { const [a, b, c] = local(P, ...w); P.grasp('R', 'teapot', a, b, c, 'pot'); gazeDish(P, a, c); home(P, 'L'); }; return [...downTool(P), [0.5, from, 'R'], () => P.put('teapot', 'R'), [0.62, () => { over(0, 0.05); P.arc = 1; }, 'R', 0.05], [0.45, () => over(1, 0.02)], [1.35, q => { over(1, 0.02 + 0.04 * bump(q / 1.35)); if (q > 0.18 && q < 1.2) stream(P, cup); else P.put('tea', null); if (q > 0.3 && Q !== P && Q.soft) { Q.eye = P; Q.gz = 1; } }], () => P.put('tea', null), [0.4, () => { over(0, 0.06); smile(P); }], [0.55, () => { from(); P.arc = 1; }, 'R', 0.014], () => P.put('teapot', w), [0.4, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P, 1.2); }]];
  }
  function stream(P, cup) { const e = B.spout(P, 'teapot', 0, 0.092, 0.122); if (!e) return; const [x, y, z] = e, h = max(0.02, y - cup[1] - 0.045); P.put('tea', [x + (cup[0] - x) * 0.15, y, z + (cup[2] - z) * 0.15, 0]); P.things.tea.ky = h; }
  function pick(P) { // what now?
    const q = P.party, left = dishOf.get(P.at.id)?.[1] || 0; if (P.gift) { const f = P.gift; P.gift = null; f(P); if (P.steps) return; } if (P.want) { const f = P.want; P.want = null; if (f(P)) return; } const mine = q.talker === P;
    if (mine) return start(P, 'tell', tell(P), true); const r = R(); if (q.talker && r < 0.35) return start(P, 'rest', rest(P), true); if (left > 0.03 && r < 0.72) return start(P, 'eat', eat(P)); if (r < 0.86) return start(P, 'drink', drink(P)); start(P, 'rest', rest(P), true);
  }
  function dine(P, dt) {
    P.rests ||= some(RESTS); P.gz ??= 0; calm(P); P.arc = 1; P.wide_ = 1; if (!P.act || !P.steps) pick(P); if (act(P, dt)) { pick(P); act(P, 0.001); } const g = P.g;
    if (P.r.kid) { const v = P.act === 'eat' ? 0.10 : 0.34, w = P.age * 4.3; P.kick = (P.kick || 0) + (v - (P.kick || 0)) * min(1, dt * 1.5); P.legs[0] = sin(w) * P.kick; P.legs[1] = sin(w + 2.6 + sin(P.age * 0.3)) * P.kick; g[G.ho] += 0.02 * sin(w); }
  }
  const soon = (P, f) => { if (P.soft || !P.steps) { f(P); } else P.want = q => { f(q); return true; }; }; // now, if he does nothing that must be finished first; otherwise right after it

  // ---------------------------------------------------------------- the parties
  const parties = PARTIES.map(p => { const q = { ...p, who: all.slice(i0, i0 += p.who.length), talker: null, T: rnd(0.5, 3), stay: rnd(150, 420), state: 'here', next: 0, tea: rnd(8, 40), cheer: rnd(12, 60), fun: rnd(6, 20) }; q.who.forEach((P, i) => { P.party = q; P.nr = i; P.todo = []; }); return q; });
  const servers = all.slice(i0, i0 += SERVERS.length), cooks = all.slice(i0, i0 += COOKS.length), bars = all.slice(i0, i0 += BARS.length), master = all.slice(i0, i0 += 1)[0]; master.on = false; master.todo = []; for (const P of all) { P.todo ||= []; P.sp = 0; P.cool = rnd(0, 4); P.busy = false; P.soft = true; }
  const { beside, stand } = way, isFree = id => seat.has(id) && !used.has(id) && !held.has(id), hard = s => hypot(beside(s)[0] - s.x, beside(s)[1] - s.z); // how far you slide to get on this chair
  function places(q) { // chairs for a party, across from each other, where you get in easily
    const n = q.who.length, ways = [[0, 2, 1, 3], [1, 3, 0, 2], [0, 2, 3, 1], [1, 3, 2, 0]], names = [...q.tables, ...plan.TABLES.map(x => x[0]).sort(() => R() - 0.5)];
    for (const t of names) { const l = chairs.filter(s => s.table === t); if (l.length < n || !l.every(s => isFree(s.id))) continue; const c = l.length === 4 ? (n === 4 ? [[0, 1, 2, 3], [2, 3, 0, 1]] : ways) : l.length === 8 && plan.KINDS.round && l.length > n ? [0, 1, 2, 3, 4, 5, 6, 7].map(a => l.map((_, i) => (a + i * (n > 3 ? 2 : 3)) % 8)) : [l.map((_, i) => i)], best = c.map(o => o.slice(0, n).map(i => l[i])).sort((a, b) => max(...a.map(hard)) - max(...b.map(hard)))[0]; if (max(...best.map(hard)) < 1.3) return best.map(s => s.id); } return null;
  }
  const S = DOORS.street, HALL = way.near(-1.5, (S[1] + S[3]) / 2) || [-1.5, 1.5], ENTRY = way.near(-3.1, 1.1) || [-3, 1.1];
  function open(q, now) { // everybody at the table at once, or in from the street, behind a server
    const l = places(q); if (!l) return false; q.seats = l; q.led = now; q.who.forEach((P, i) => { P.on = true; if (now) { settle(P, seat.get(l[i]), true); P.todo = []; P.busy = false; dish(l[i], q.likes[(i + q.next) % q.likes.length], rnd(0.35, 1)); return; }
      used.set(l[i], P); P.busy = true; [P.x, P.z] = [GATE[0] + (i % 2) * 0.7, GATE[1] + (i - 1) * 0.75]; P.y = 0; P.yaw = -PI / 2; P.at = null; P.act = null; calm(P); P.snap(); const v = P.r.kid ? 1.2 : q.old ? 0.95 : 1.12, hall = () => way.near(HALL[0] + 0.5 + floor(i / 2) * 0.8, HALL[1] + (i % 2 ? 0.45 : -0.4), 1) || HALL; let T = 0;
      P.todo = [during(P, i * 0.55, () => calm(P)), walk(P, hall, v, { loose: true }), dt => { T += dt; calm(P); const s = q.lead; if (s) eyesOn(P, s); else { P.g[G.yaw] = 0.5 * sin(P.age * 0.6 + i); P.weight = sin(P.age * 0.25 + i) > 0 ? 1 : -1; } smile(P); if (i === 0 && !q.lead && !q.asked) { q.asked = true; jobs.unshift({ lead: q, age: 1, id: l[0] }); } return q.led || T > (q.lead ? 20 : 14); }, during(P, 0.35 + i * 0.6, () => calm(P)), walk(P, () => beside(seat.get(l[i])), v), sitDown(P, l[i])]; }); q.asked = false; q.lead = null; return true;
  }
  const nodStep = (P, T, deep = 1, to) => during(P, T, (q, k) => { calm(P); arms(P); const b = ease(k / 0.35) * (1 - ease((k - 0.55) / 0.4)); P.g[G.lean] = 0.30 * b * deep; P.g[G.hf] = 0.12 * b * deep; P.g[G.hz] = -0.03 * b * deep; const o = to?.(); if (o) eyesOn(P, o); P.g[G.down] = max(P.g[G.down], 0) + 0.34 * b * deep; smile(P, 1.2); if (!carry(P) && P.r.staff && !P.has.has('menu')) { P.hand('L', -0.045, 0.90, 0.155, 'fold'); P.hand('R', -0.035, 0.885, 0.18, 'fold'); } });
  // at the street: nobody goes up in smoke before your eyes. They look round, say goodbye to each other and are gone when you look away
  const bye = P => { let T = 0; return dt => { T += dt; calm(P); smile(P); const o = P.party.who.find(Q => Q !== P && Q.on && !Q.at); if (o && T % 6 < 3.5) { eyesOn(P, o); nodding(P, 3); } else P.g[G.yaw] = 0.6 * sin(T * 0.5 + P.i); P.weight = sin(T * 0.4 + P.i) > 0 ? 1 : -1; return !P.seen || P.d > 20 || T > 45; }; };
  const watched = () => hypot(e.x - GATE[0], e.z - GATE[1]) < 18 && seen(GATE[0], 1, GATE[1], 1.4);
  function leave(q) { // paid with a nod, up, and out
    q.state = 'going'; const n = q.who.length; q.who.forEach((P, i) => { const id = q.seats[i], v = q.old && !P.r.kid ? 0.9 : 1.1; P.busy = true; P.todo = [dt => { dine(P, dt); return (P.T0 = (P.T0 || 0) + dt) > 0.4 + i * 0.7 && (P.soft || P.T0 > 7); }, call(() => { P.T0 = 0; P.want = null; }), standUp(P), call(() => { const d = dishOf.get(id); if (d) jobs.push({ clear: true, id, age: 0 }); used.delete(id); }), walk(P, HALL, v, { near: 1, by: true }), walk(P, [GATE[0] - 0.3 - parties.indexOf(q) % 3 * 1.1, GATE[1] + (i - (n - 1) / 2) * 0.62], v, { near: 0.4 }), bye(P), call(() => { P.on = false; })]; });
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
    const s = seat.get(q.seats[0]), first = q.who[0], spot = () => stand(s), far = () => hypot(P.x - first.x, P.z - first.z), show = (T, yaw) => during(P, T, (k_, k) => { calm(P); const b = ease(k / 0.3) * (1 - ease((k - 0.75) / 0.25)); P.hand('R', 0.18 + 0.14 * b, 0.86 + 0.18 * b, 0.20 + 0.10 * b, 'open'); if (b < 0.05) P.hang('R'); if (!carry(P)) P.hand('L', -0.02, 0.92, 0.15, 'fold'); P.g[G.lean] = 0.10 * b; eyesOn(P, first); smile(P, 1.3); if (yaw) P.yaw += clamp(wrap(yaw() - P.yaw), -0.02, 0.02); });
    let was = 99; const behind = () => { const d = far(), o = d > 3.2 && first.sp > 0.05 && d < was; was = d; return o; }; // he waits for who follows and comes nearer, not for who went ahead
    P.busy = true; P.job = { lead: q }; P.todo = [walk(P, ENTRY, 1.3), face(P, towards(P, () => first.x, () => first.z)), call(() => { q.lead = P; }), nodStep(P, 1.2, 1, () => first), show(1.1), call(() => { q.led = true; }), walk(P, spot, 0.98, { wait: behind }), face(P, towards(P, () => s.x, () => s.z)), show(1.6), nodStep(P, 1.0, 0.8, () => first), freeUp(P)];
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
      tidy(); P.turns = (P.turns || 0) + 1; if (P.turns % 4 === 3 && HATCH && !yours) { const full = K.plate, st = K.steam, free = p => way.near(p[0], p[1], 0.7) || p, front = way.near(SHELF[0] - 0.56, SHELF[2], 0.7) || free(full);
        P.todo = [face(P, wrap(P.yaw + PI * 0.7)), walk(P, free(st), 1.15), face(P, st[2]), during(P, 2.2, (q, k) => { calm(P); const u = ease(k / 0.3) * (1 - ease((k - 0.75) / 0.25)); P.hand('L', 0.16, b + 0.12 + 0.16 * u, 0.36, 'edge'); P.hand('R', 0.16, b + 0.12 + 0.16 * u, 0.36, 'edge'); g[G.lean] = 0.14 - 0.10 * u; g[G.down] = 0.4; g[G.side] = 0.05 * u; if (k > 0.55) smile(P, 1.4); }), call(() => P.put('dish', 'R')), walk(P, front, 1.1), face(P, full[2]), until(P, 0.95, (q, k) => { calm(P); const [x, y, z] = local(P, ...SHELF); P.grasp('R', 'dish', x, y + 0.12 * (1 - ease((k - 0.4) / 0.6)), z, 'give'); g[G.lean] = 0.14; g[G.down] = 0.35; }), call(() => { P.put('dish', [...SHELF, 0]); }), during(P, 0.9, (q, k) => { calm(P); P.hand('R', 0.10, 1.10 + 0.02 * sin(q * 14), 0.36, 'table'); g[G.yaw] = 0.3; smile(P, 1.2); }), walk(P, free(K.chop), 1.15), face(P, K.chop[2]), call(() => { P.put('dish', null); })]; return; }
      const fold = P.turns % 2 === 0; if (!fold) start(P, 'chop', [() => P.put('knife', 'R'), [0.5, () => { P.grasp('R', 'knife', -0.02, b + 0.12, far - 0.08, 'cut'); P.hand('L', 0.07, b + 0.055, far - 0.12, 'pinch'); g[G.down] = 0.5; g[G.lean] = 0.14; }], [rnd(4, 7), q => { const w = q * 17, rest_ = sin(q * 1.3) > 0.86, u = rest_ ? 1 : max(0, sin(w)), x = -0.05 + ((q * 0.055) % 0.10); P.quick = 2.6; P.grasp('R', 'knife', x, b + 0.048 + 0.045 * u, far - 0.08, 'cut'); P.hand('L', 0.065 + 0.02 * (1 - (q * 0.55) % 1), b + 0.055, far - 0.10, 'pinch'); g[G.down] = 0.52; g[G.lean] = 0.15; g[G.R + 12] = 0.3 + 0.15 * u; g[G.side] = 0.02 * sin(q * 0.9); P.weight = sin(q * 0.45) > 0 ? 1 : -1; }], [0.5, () => { P.grasp('R', 'knife', -0.10, b + 0.055, far - 0.06, 'cut'); g[G.down] = 0.3; smile(P); }], tidy]);
      else start(P, 'fold', [[rnd(4.5, 7), q => { const c = q % 1.7, k = c / 1.7, a = q * 10; P.hand('R', 0.035 + 0.008 * sin(a), b + 0.115, far - 0.14 + 0.006 * cos(a), 'pinch'); P.hand('L', 0.035 + 0.008 * sin(a + 2), b + 0.115, far - 0.14, 'pinch'); const y = k > 0.8 ? (k - 0.8) * 5 : 0; P.put('dough', [...((p) => [p[0], BOARD + 0.095 - 0.09 * ease(y), p[1]])(ahead(P, 0.10 * ease(y), 0.46 + 0.08 * ease(y))), q * 0.9]); if (y > 0) P.hand('L', 0.035 + 0.09 * ease(y), b + 0.115 - 0.05 * ease(y), far - 0.10, 'pinch'); P.quick = 1.8; g[G.down] = 0.50; g[G.lean] = 0.12; g[G.over] = 0.05 * sin(q * 0.8); P.weight = sin(q * 0.4) > 0 ? 1 : -1; if (sin(q * 0.7) > 0.8) { g[G.yaw] = 0.5; g[G.down] = 0.08; smile(P, 1.3); } }], tidy]);
    }
    P.yaw += clamp(wrap(K.chop[2] - P.yaw), -dt * 4, dt * 4); if (act(P, dt)) P.steps = null;
  }

  // ---------------------------------------------------------------- what the others ask
  const canHello = P => P.on && P.act !== 'wave' && P.act !== 'toast' && P.act !== 'pour' && !P.rival;
  const hello = P => { if (!canHello(P)) return; P.cool = rnd(24, 50); if (P.party) { if (P.at) soon(P, p => start(p, 'wave', wave(p, true))); } else if (P === chef || P === junior && P.todo.length) return; else if (P === junior || bars.includes(P)) { for (const n of P.r.with) P.put(n, null); start(P, 'wave', wave(P, false)); } else if (!P.busy) start(P, 'wave', wave(P, false)); };
  // something you made and bring yourself (acts/index.js): he looks up, eats or drinks, and thanks you. It is drawn there: here only his hands and his plate know of it
  function give(id, thing, how, ok) {
    const P = used.get(id); if (!P?.at || P.busy || !P.party) return false; P.cool = 30; const g = P.g, now = f => { if (P.soft || !P.steps) f(P); else P.gift = f; };
    if (how === 'eat') dish(id, 'mine.' + thing); else P.things[P.r.drink].k = 0.01;
    now(p => { if (p.at?.id !== id) return; start(p, how, [[0.9, () => { home(P, 'L'); home(P, 'R'); eyesMe(P); smile(P, 1.6); g[G.brow] = 0.9; g[G.lean] = 0.08; }], ...(how === 'drink' ? drink(p) : eat(p))]); p.gift = q => { if (q.at?.id !== id) return; ok?.(); start(q, 'wave', wave(q, true)); }; }); return true;
  }
  const lookedAt = ([x, z]) => hypot(e.x - x, e.z - z) < 40 && seen(x, 1.1, z, 1.2) && plan.inRoom(x, z) === plan.inRoom(e.x, e.z);
  function serve(id, kind) {
    if (!seat.has(id)) return Promise.resolve(false); return new Promise(ok => {
      let open_ = true; const job = { id, kind, mine: true, age: 1, ok: v => { if (open_) { open_ = false; clearTimeout(late); ok(v); } } }, late = setTimeout(() => { if (open_) { dish(id, kind); job.ok(true); } }, 21000);
      const cost = a => (a.job?.lead ? 40 : a.busy && laden(a) ? 6 : a.busy ? 3 : 0) + hypot(a.x - PASS[0], a.z - PASS[1]) * (a.seen ? 1 : 0.3), P = servers.filter(q => !q.rival && !q.job?.mine && !q.job?.lead).sort((a, b) => cost(a) - cost(b))[0]; if (!P) { jobs.unshift(job); return; }
      if (P.job?.id && !P.job.mine) jobs.push({ ...P.job, age: 0 }); if (P.job?.bill) P.job.bill.bill = false; empty(P); P.put('menu', null); bring(P, job);
    });
  }
  // who plays table tennis with you: o { x, y, z, yaw, who: 'easy' a server | 'good' the young cook | 'master' the old gardener, drive(P, dt, tools) } (ball/table.js moves him)
  let foe = null; const back_ = P => { P.put('bat', null); P.lift = P.wide = 0; P.quick = P.calm = 1; P.todo = []; P.busy = false; P.rival = null; P.rest_ = 0.5; };
  function rival(on, o) {
    const old = foe; if (old && (!on || old.rival.who !== o.who)) { foe = null; const q = old.rival; q.drive = null; old.put('bat', null); old.lift = old.wide = 0; if (servers.includes(old)) back_(old); else { let T = 0; old.todo = [face(old, wrap(q.yaw + PI)), walk(old, [q.x + sin(q.yaw) * -7, q.z + cos(q.yaw) * -7], 1.5), dt => { calm(old); return (T += dt) > 30 || !old.seen || old.d > 20; }, call(() => { back_(old); if (old === master) old.on = false; else if (K) { [old.x, old.z, old.yaw] = K.chop; old.y = FLOOR; calm(old); old.snap(); } })]; } }
    if (!on) return; const P = foe || (o.who === 'master' ? master : o.who === 'good' && junior.on ? junior : servers.filter(q => !q.job?.mine && !q.job?.lead).sort((a, b) => hypot(a.x - o.x, a.z - o.z) - hypot(b.x - o.x, b.z - o.z))[0]); if (!P) return; foe = P; P.rival = o; P.busy = true; P.steps = null; P.on = true;
    if (servers.includes(P)) { if (P.job?.id) jobs.push({ ...P.job, age: 0 }); P.job = null; empty(P); P.put('menu', null); } else for (const n of P.r.with) P.put(n, null); P.put('bat', 'R');
    if (hypot(P.x - o.x, P.z - o.z) > 4) { P.x = o.x + sin(o.yaw) * -3.2; P.z = o.z + cos(o.yaw) * -3.2; P.y = 0; P.yaw = o.yaw; P.snap(); }
    P.todo = [dt => { const dx = o.x - P.x, dz = o.z - P.z, d = hypot(dx, dz); P.y = o.y || 0; calm(P); if (d < 0.06) return true; const v = min(d, dt * clamp(d * 3, 0.5, 2.6)); P.yaw += clamp(wrap(atan2(dx, dz) - P.yaw), -dt * 7, dt * 7); P.x += dx / d * v; P.z += dz / d * v; return false; }, dt => { const d = wrap(o.yaw - P.yaw); P.yaw += clamp(d, -dt * 8, dt * 8); if (o.drive) { o.here = true; o.drive(P, dt, TOOLS); } return !P.rival; }];
  }
  const TOOLS = { calm, smile, eyesAt, eyesMe, G };
  // a long rally: guests who were on their way come and look, and clap. l: places [x, z, yaw]; clap: how long (s)
  const crew = []; let clapT = 0; function look_on(l) {
    if (!l) { for (const P of crew) if (!P.gone) { P.gone = true; P.todo = [walk(P, [P.x + sin(P.yaw) * -6, P.z + cos(P.yaw) * -6], 1.2), dt => { calm(P); return !P.seen || P.d > 20; }, call(() => { P.on = false; P.busy = false; crew.splice(crew.indexOf(P), 1); })]; } return 0; }
    if (crew.length) return crew.length; if (!parties.some(q => q.state === 'gone')) { const q = parties.find(q => q.state === 'here' && !q.old && q.who.every(P => !P.seen && P.d > 14)); if (q) { q.state = 'gone'; q.bill = false; for (const [i, P] of q.who.entries()) { P.on = false; P.at = P.act = P.steps = null; strip(P); used.delete(q.seats[i]); dish(q.seats[i], null); } } } // everybody sits: a table that nobody sees now has just finished
    for (const q of parties) if (q.state === 'gone' && crew.length < l.length) for (const P of q.who) if (crew.length < l.length && !P.r.kid && P.r.id !== master.r.id) { const [x, z, yaw] = l[crew.length]; q.gone = max(q.gone, 90); crew.push(P); P.gone = false; P.on = true; P.busy = true; P.at = null; strip(P); P.x = x - sin(yaw) * 5; P.z = z - cos(yaw) * 5; P.y = 0; P.yaw = yaw; calm(P); P.snap(); P.todo = [walk(P, [x, z], 1.5), face(P, yaw), dt => { watch(P); return false; }]; }
    return crew.length;
  }
  function watch(P) { calm(P); smile(P, 1.4); const b = look_on.ball; if (b) eyesAt(P, b.x, b.y, b.z, 0.9); if (clapT > 0) { const k = 0.05 * abs(sin(P.age * 11 + P.i)); P.hand('R', -0.02 + k, 1.16, 0.30, 'palm'); P.hand('L', -0.02 + k, 1.16, 0.30, 'palm'); P.quick = 3; } }
  const fans = dt => { clapT = max(0, clapT - dt); };

  // ---------------------------------------------------------------- every picture
  const frustum = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), eye = new THREE.Vector3(), e = { x: 0, y: 0, z: 0 }, ca = cos(at.yaw), sa = sin(at.yaw), folk = []; let hotT = 0, near = null, inKitchen = true;
  const seen = (x, y, z, r) => { ball.center.set(at.x + x * ca + z * sa, at.y + y, at.z - x * sa + z * ca); ball.radius = r; return frustum.intersectsSphere(ball); };
  const zone = (x, z) => { const r = plan.inRoom(x, z, 0.05); return r === 'kitchen' ? 'k' : r ? 'h' : x < plan.WALL_W && x > BAR.back[0] - 0.2 && z < 1.6 && z > BAR.back[1] - 0.2 ? 'h' : 'o'; };
  function update(dt, who_, cam, night = 0) {
    dt = min(dt, 0.1); way.step(0.35); B.light(night); if (cam) { cam.getWorldPosition(eye); frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const x = eye.x - at.x, z = eye.z - at.z; e.x = x * ca - z * sa; e.y = eye.y - at.y; e.z = x * sa + z * ca; } if (who_) { const x = who_.x - at.x, z = who_.z - at.z; me.x = x * ca - z * sa; me.y = who_.y - at.y; me.z = x * sa + z * ca; }
    let best = null, bd = 2.1; me.d = 99; for (const P of all) { P.walks = false; if (!P.on) continue; const d = me.close(P) + abs(P.y - me.y) * 0.5; me.d = min(me.d, d); P.cool -= dt; if (P !== chef && d < bd) { bd = d; best = P; } if (d < 2.6 && P.cool < 0 && !P.busy && P.seen && !P.hidden) hello(P); }
    near = best && !best.busy && canHello(best) ? { id: 'hello', d: bd, icon: 'wave', label: t?.('restoHello') || 'Wave', use: () => { hello(best); best.party?.who.forEach(P => { if (P !== best && P.at && R() < 0.6) hello(P); }); return true; } } : null;
    for (const q of parties) { party(q, dt); for (const P of q.who) if (P.on && !run(P, dt) && P.at) dine(P, dt); } work(dt); for (const P of servers) { run(P, dt); } for (const P of bars) barkeep(P, dt); if (master.rival) run(master, dt); if (junior.rival) run(junior, dt); fans(dt);
    // the kitchen works when somebody can look in: from the kitchen itself, through the hatch, the round window or the door
    const z = zone(e.x, e.z); if (K) { inKitchen = z === 'k' || z === 'h' && e.x < -9 && e.x > -25 && e.z < 4 || z === 'o' && e.x < -15 && e.x > -34 && e.z > 1.5 && e.z < 13; if (inKitchen || !chef.first) { chef.first = true; cookFire(chef, dt); if (!junior.rival) cookBoard(junior, dt); } }
    for (const P of all) { if (!P.on) continue; const o = zone(P.x, P.z), r = o === 'o' ? 0 : 1; P.room += clamp(r - P.room, -dt * 1.5, dt * 1.5); P.glass = z === 'o' && P.room > .5; /* seen from the garden, through a window */ P.hidden = o === 'k' ? !inKitchen : z === 'k' && o === 'h' && P.x > -9 || z === 'k' && o === 'o' && P.x > -12 || P !== master && master.on && P.r.id === master.r.id; if (!P.at && !P.rival) apart(P); }
    let n = 0; for (const P of all) if (P.on && P.d < 40) { const o = folk[n] ||= {}; n++; o.x = P.x; o.y = P.y; o.z = P.z; o.sit = !!P.at; o.h = P.at ? P.seat + 0.80 * P.size : 1.62 * P.size; o.r = 0.24; o.walk = P.walks; o.id = P.r.id; } folk.length = n;
    if ((hotT -= dt) < 0) { hotT = 0.4; let m = 0; const a = steam.a.array, l = [...hot.values()].filter(h => { h.age += 0.4; return h.age < 50 && hypot(h.s.x - e.x, h.s.z - e.z) < 11; }).sort((p, q) => hypot(p.s.x - e.x, p.s.z - e.z) - hypot(q.s.x - e.x, q.s.z - e.z)).map(h => plateAt(h.s)); if (K && inKitchen) l.unshift([wokAt[0], WOK_Y + 0.10, wokAt[1]]); for (const p of l.slice(0, HOT)) for (let i = 0; i < PUFF; i++) { a[m * 4] = p[0] + (i - 1) * 0.035; a[m * 4 + 1] = p[1] + 0.03; a[m * 4 + 2] = p[2] + (i % 2) * 0.03; a[m * 4 + 3] = i / PUFF + p[0] * 0.37 % 1; m++; } steam.a.needsUpdate = true; steam.g.instanceCount = m; steam.o.visible = m > 0; }
    B.update(dt, e, seen);
  }
  // nobody stands in anybody: who is on his feet is moved away softly
  function apart(P) { const off = (x, z, r) => { const dx = P.x - x, dz = P.z - z, l = hypot(dx, dz); if (l >= r || l < 1e-4) return; const m = (r - l) * 0.12, nx = P.x + dx / l * m, nz = P.z + dz / l * m; if (P.lane) { P.z = clamp(nz, P.lane.z0, P.lane.z1); return; } if (way.free(nx, nz)) { P.x = nx; P.z = nz; } }; for (const Q of all) if (Q !== P && Q.on && !Q.at && abs(Q.x - P.x) < 0.5 && abs(Q.z - P.z) < 0.5) off(Q.x, Q.z, P.thin > 0 || Q.thin > 0 ? 0.30 : 0.46); if (abs(me.y - P.y) < 1) off(me.x, me.z, 0.50); }
  for (const P of all) { P.d = 99; P.room = zone(P.x, P.z) === 'o' ? 0 : 1; } for (const q of parties) { if (!open(q, true)) { q.state = 'gone'; q.gone = 20; for (const P of q.who) P.on = false; } for (const P of q.who) P.room = zone(P.x, P.z) === 'o' ? 0 : 1; }
  return {
    set yours(v) { yours = !!v; }, give, chair: id => seat.get(id), plate: id => (seat.has(id) ? plateAt(seat.get(id)) : null), held: P => (P && !P.busy && P.at && P.spot ? [B.spout(P, P.r.drink, 0, 0, 0), P.spot.drink, P.things[P.r.drink].at === 'R'] : null), back(P) { const q = P?.things[P.r.drink]; if (q) q.k = 1; }, // back: his own glass again
    group: B.group, update, serve, rival, look_on, clap(s = 1.6) { clapT = s; return crew.length; }, get foe() { return foe; }, taken: id => used.has(id) || held.has(id), hold(id, on) { if (on) held.add(id); else { held.delete(id); if (dishOf.has(id) && !used.has(id)) jobs.push({ clear: true, id, age: 0 }); } },
    greet() { let n = 0; for (const P of [...all].sort((a, b) => me.close(a) - me.close(b))) if (P.on && !P.busy && n < 7 && me.close(P) < 9) { n++; P.cool = 0; hello(P); } }, get near() { return near; }, folk: () => folk, play() {},
    // for who tests: let a party do something now
    now: { toast: q => { q.who.forEach(lay); cheers(q); }, laugh: q => q.who.forEach(P => { lay(P); start(P, 'laugh', laugh(P, 2.2), true); }), eat: P => { lay(P); start(P, 'eat', eat(P)); }, drink: P => { lay(P); start(P, 'drink', drink(P)); }, tell: P => { lay(P); start(P, 'tell', tell(P), true); }, wave: P => { if (P.at) lay(P); start(P, 'wave', wave(P, !!P.at)); }, pour: (P, Q) => { lay(P); start(P, 'pour', pour(P, Q)); }, sit: P => { const id = P.at.id; P.busy = true; P.todo = [standUp(P), during(P, 0.4, () => calm(P)), sitDown(P, id)]; }, leave, open: q => { if (open(q)) q.state = 'coming'; }, bill: q => jobs.unshift({ bill: q, id: q.seats[0], age: 1 }) },
    people: all, parties, servers, cooks, bars, way, bodies: B, dishes: dishOf, jobs, dispose() { steam.g.dispose(); steam.m.dispose(); B.dispose(); },
  };
}

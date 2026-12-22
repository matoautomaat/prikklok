// CHEN'S GARDEN: the guests who eat here and the people who bring it. Who they are and what they do; how they are drawn and moved is in
// crowd_body.js, where they can walk in crowd_way.js. Nobody in here exists. Everybody has a list of things to do (todo): walk there, sit
// down, eat a bite, bring a dish. Parties talk to each other, come and go slowly; children run to the trampoline now and then.
//
//   const crowd = await createCrowd({ w, look, at, seats, food, plan, yard, inn, garden, t })      group: metres of the site
//   crowd.update(dt, me, cam, night)     me, cam: in the world
//   crowd.serve(seatId, kind) -> promise: a server brings it, resolved when it stands on the table      crowd.taken(seatId), crowd.hold(seatId, on)
//   crowd.greet()     who is near looks up and waves      crowd.rival(on, { x, y, z, yaw }), crowd.swing()     a server plays table tennis with you
//   crowd.near        somebody to wave at, for the button: { id, d, icon, label, use }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createBodies, G } from './crowd_body.js';
import { createWay } from './crowd_way.js';
import { wallsOf, tablesOf } from './resto_solids.js';

const { sin, cos, max, min, abs, PI, hypot, atan2, floor } = Math, TAU = PI * 2, R = Math.random, some = l => l[floor(R() * l.length)], wrap = a => a - TAU * Math.round(a / TAU), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => k * k * (3 - 2 * k), rnd = (a, b) => a + R() * (b - a);
const SKIN = { fair: '#F8DCCB', rose: '#F3CDB6', warm: '#EBC09C', tan: '#D39B74', brown: '#A56E4C', deep: '#7C4D37' };
// the chairs of the terrace, when the garden does not say them itself
export const outSeats = (plan, yard) => (yard?.OUT_TABLES || []).flatMap(([t, x, z, turn, kind]) => plan.KINDS[kind].seats.map(([a, b], i) => { const c = cos(turn), s = sin(turn), dx = a * c + b * s, dz = -a * s + b * c; return { id: `${t}.${i}`, table: t, room: 'garden', x: x + dx, y: 0, z: z + dz, yaw: plan.KINDS[kind].r ? atan2(-dx, -dz) : atan2(-b * s, -b * c) }; }));

// ------------------------------------------------------------------ who: body f m k, clothes, colours. face: 2 or 1 more to the right on the sheet = an older face
function person(body, hair, top, legs, colors, o = {}) {
  const b = body === 'k' ? 'f' : body, bare = ['tee', 'stripe', 'rolled', 'dress'].includes(top);
  return { body, wear: [`head_${body}`, `look_${body}`, hair === 'scarf' || hair === 'toque' ? hair : `hair_${hair}`, ...(hair === 'toque' ? ['hair_grey'] : []), `${top}_${b}`, `${legs}_${b}`, `${bare ? 'arms' : 'hands'}_${b}`, ...(o.extra || [])], with: o.with || [o.fork ? 'fork' : 'sticks', o.cup ? 'cup' : 'glass', 'bowl', 'plate'], size: 1.12, eyes: 0, ...o, colors: { shoes: '#4A3A38', trim: colors.top, ...colors, skin: SKIN[colors.skin] || colors.skin } };
}
const PARTIES = [
  { tables: ['f2', 'f1', 's4'], likes: ['scampi', 'duck', 'rice'], who: [ // two in love
    person('f', 'long', 'dress', 'nude', { skin: 'rose', hair: '#734639', top: '#D8604E', shoes: '#8C3B3A' }, { size: 1.10, eyes: 3 }), person('m', 'short', 'rolled', 'long', { skin: 'fair', hair: '#D08A53', top: '#4C78A8', trim: '#DCE8F2', legs: '#3B4256' }, { size: 1.18, eyes: 2 })] },
  { tables: ['v2', 'v1', 'b4'], likes: ['noodles', 'dumplings', 'babi', 'rolls'], family: true, who: [ // father, mother and two children
    person('m', 'messy', 'tee', 'long', { skin: 'tan', hair: '#46322E', top: '#4E8A6A', legs: '#566076' }, { size: 1.17, extra: ['beard'], eyes: 0 }), person('f', 'bob', 'knit', 'long', { skin: 'warm', hair: '#8C553C', top: '#E9B65C', trim: '#F5DFB0', legs: '#4B5A78' }, { size: 1.10, eyes: 0 }),
    person('k', 'pigs', 'tee', 'short', { skin: 'warm', hair: '#734534', top: '#F08A5D', trim: '#F6D24C', legs: '#5C7FB8', shoes: '#E05A6A' }, { size: 0.76, head: 1.24, kid: true, eyes: 0, fork: true, cup: true }), person('k', 'bowl', 'hood', 'long', { skin: 'tan', hair: '#46312B', top: '#4FA3C4', legs: '#6B5B4A', shoes: '#E8E4DC' }, { size: 0.70, head: 1.28, kid: true, eyes: 1, cup: true })] },
  { tables: ['b1', 'b6', 's3'], likes: ['curry', 'soup', 'noodles'], who: [ // three friends
    person('f', 'scarf', 'knit', 'bare', { skin: 'warm', hair: '#45312E', top: '#7C6BA8', trim: '#5FA8A0', legs: '#3E4358' }, { size: 1.10, eyes: 0 }), person('f', 'curls', 'tee', 'long', { skin: 'brown', hair: '#452E2B', top: '#F2C14E', legs: '#3F5E86' }, { size: 1.12, eyes: 1 }), person('m', 'crop', 'hood', 'long', { skin: 'deep', hair: '#352825', top: '#C8574A', legs: '#474B58' }, { size: 1.18, eyes: 1 })] },
  { tables: ['s2', 's1', 'f3'], likes: ['babi', 'rice', 'soup'], old: true, who: [ // together for fifty years
    person('m', 'bald', 'knit', 'long', { skin: 'rose', hair: '#F7F2EC', top: '#8A6A4E', trim: '#F1EDE4', legs: '#6A6258' }, { size: 1.13, face: 1, extra: ['glasses'], belly: 0.035, eyes: 2, fork: true }), person('f', 'pixie', 'shirt', 'bare', { skin: 'fair', hair: '#FFFDF6', top: '#B99CC8', legs: '#6C5F7E' }, { size: 1.04, face: 2, belly: 0.018, eyes: 2, fork: true, cup: true })] },
  { tables: ['t2', 't3', 't1'], likes: ['dumplings', 'scampi', 'curry'], who: [ // on the terrace, in the sun
    person('f', 'tail', 'stripe', 'short', { skin: 'fair', hair: '#E5A057', top: '#FFFFFF', trim: '#D8483E', legs: '#5277A6', shoes: '#F1EEE8' }, { size: 1.11, eyes: 2 }), person('m', 'grey', 'rolled', 'long', { skin: 'warm', hair: '#826B5F', top: '#F0E6D6', trim: '#F0E6D6', legs: '#8C7A5E' }, { size: 1.17, extra: ['glasses'], eyes: 0, belly: 0.012 }), person('f', 'bun', 'dress', 'nude', { skin: 'tan', hair: '#4B3431', top: '#3F9C8A', trim: '#F0C24B', shoes: '#C79A5B' }, { size: 1.09, eyes: 0 })] },
];
const BLACK = { top: '#2B2A32', trim: '#2B2A32', legs: '#2A2C38', apron: '#3B3540', shoes: '#241F22' }, STAFF = { with: ['tray', 'bat'], extra: ['apron'], staff: true };
const SERVERS = [person('f', 'tail', 'shirt', 'long', { skin: 'fair', hair: '#3C2E31', ...BLACK, trim: '#B8402F' }, { ...STAFF, size: 1.09, eyes: 1 }), person('m', 'short', 'rolled', 'long', { skin: 'warm', hair: '#35292C', ...BLACK }, { ...STAFF, size: 1.16, eyes: 1 }), person('f', 'bun', 'rolled', 'long', { skin: 'rose', hair: '#A26242', ...BLACK, trim: '#2B2A32' }, { ...STAFF, size: 1.11, eyes: 3 })];
const HOSTS = [person('m', 'crop', 'shirt', 'long', { skin: 'tan', hair: '#3B2E2E', ...BLACK }, { ...STAFF, with: ['glass', 'towel'], size: 1.16, eyes: 0 }), person('f', 'bob', 'shirt', 'long', { skin: 'fair', hair: '#453439', ...BLACK }, { ...STAFF, with: ['glass', 'towel'], size: 1.10, eyes: 1 })];
const COOK = person('m', 'toque', 'chef', 'long', { skin: 'warm', hair: '#463836', top: '#F6F3EC', legs: '#5B5F6B', apron: '#EDE8DE' }, { with: ['pan'], extra: ['apron'], staff: true, size: 1.16, belly: 0.03, eyes: 1 });

export async function createCrowd({ look, at, seats = [], food = () => {}, plan, yard = null, inn = null, garden = null, t = null }) {
  const out = seats.some(s => s.room === 'garden') ? [] : outSeats(plan, yard), chairs = [...seats, ...out].map(s => ({ ...s })), seat = new Map(chairs.map(s => [s.id, s])), { FLOOR, TABLE_H, SEAT_H, BAR, DOORS } = plan;
  const flat = PARTIES.flatMap(p => p.who), B = await createBodies(look, [...flat, ...SERVERS, ...HOSTS, COOK]), all = B.all, held = new Set(), used = new Map(); let i0 = 0;
  const solid = [...(inn?.solids || [...wallsOf(plan), ...tablesOf(plan)]), ...(garden?.solids || [])]; for (const [, x, z, turn, kind] of garden?.solids ? [] : yard?.OUT_TABLES || []) { const k = plan.KINDS[kind]; solid.push({ kind: 'box', x, z, hx: k.hx, hz: k.hz, yaw: turn, y: TABLE_H, h: TABLE_H }); }
  { const H = plan.HOUSE, wall = (a, b, c, d) => solid.push({ kind: 'box', x: (a + c) / 2, z: (b + d) / 2, hx: abs(c - a) / 2 + 0.1, hz: abs(d - b) / 2 + 0.1, y: 3, h: 3 }), S = DOORS.street, D = DOORS.garden, F = H.front, V = H.veranda; // the walls to the street and the garden
    wall(F[2], F[1], F[2], S[1]); wall(F[2], S[3], F[2], F[3]); wall(V[2], F[3], F[2], F[3]); wall(V[0], V[3], D[0], V[3]); wall(D[2], V[3], V[2], V[3]); wall(V[2], F[3], V[2], V[3]); wall(F[0], F[1], F[2], F[1]); wall(V[0], V[1], V[0], V[3]);
    if (!garden?.solids && yard) { const p = yard.POND.box, c = yard.PAVILION.counter; wall(p[0], p[1], p[2], p[1]); wall(p[0], p[3], p[2], p[3]); wall(p[0], p[1], p[0], p[3]); wall(p[2], p[1], p[2], p[3]); wall(c[0], c[1], c[2], c[3]); } }
  const GATE = [13.4, 1.2], way = createWay({ solids: solid, seats: chairs, plan, box: [-34, -9, 15, 21], start: GATE });

  // ---------------------------------------------------------------- steam: soft puffs above what is hot
  const HOT = 8, PUFF = 3, steam = (() => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(HOT * PUFF * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', a); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...look.glsl.uniforms }, vertexShader: `attribute vec4 spot; uniform float skTime; varying vec2 q; varying float k; varying vec3 at;
      void main() { float u = fract( skTime * 0.34 + spot.w ); q = position.xy; k = sin( u * 3.1416 ) * ( 1.0 - u * 0.4 ); vec3 o = spot.xyz + vec3( sin( skTime * 1.3 + spot.w * 40.0 ) * 0.03 * u, 0.03 + u * 0.30, cos( skTime * 1.1 + spot.w * 23.0 ) * 0.02 * u );
        vec4 v = modelViewMatrix * vec4( o, 1.0 ); v.xy += position.xy * vec2( 0.035 + 0.05 * u, 0.055 + 0.06 * u ); at = ( modelMatrix * vec4( o, 1.0 ) ).xyz; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `${look.glsl.pars}\nvarying vec2 q; varying float k; varying vec3 at; void main() { float r = dot( q, q ), w = 0.75 + 0.25 * sin( q.x * 5.0 + q.y * 3.0 + at.x * 9.0 ); gl_FragColor = vec4( skFog( mix( vec3( 0.95 ), skSunCol, 0.3 ), at ), smoothstep( 1.0, 0.0, r ) * k * 0.34 * w ); ${look.glsl.end} }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.name = 'steam'; B.group.add(o); return { o, g, a, m };
  })();

  // ---------------------------------------------------------------- small helpers
  const local = (P, x, y, z) => { const dx = x - P.x, dz = z - P.z, c = cos(P.yaw), s = sin(P.yaw); return [(dx * c - dz * s) / P.size, (y - P.y) / P.size, (dx * s + dz * c) / P.size]; };
  const site = (P, x, y, z) => { const c = cos(P.yaw), s = sin(P.yaw), k = P.size; return [P.x + (x * c + z * s) * k, P.y + y * k, P.z + (-x * s + z * c) * k]; };
  const eyesAt = (P, x, y, z, most = 1.1) => { const [a, b, c] = local(P, x, y, z), e = P.c[G.sit] > 0.5 ? P.seat / P.size + 0.63 : 1.35; P.g[G.hy] = clamp(atan2(a, c), -most, most); P.g[G.hp] = clamp(-atan2(b - e, hypot(a, c)), -0.45, 0.6); };
  const eyesOn = (P, Q, most) => { const e = B.eyes(Q); eyesAt(P, e.x, e.y, e.z, most); };
  const me = { x: 0, y: 0, z: 0, d: 99 }, hot = new Map(), dishOf = new Map(); // seat -> [kind, how much is left]
  const reach = s => { const T = plan.TABLES.find(q => q[0] === s.table), K = T && plan.KINDS[T[5]]; return K ? (K.r ? hypot(s.x - T[2], s.z - T[3]) - K.r : 0.72 - K.hz) + 0.195 : 0.5; }; // as in resto_in.js: the middle of the place mat
  const plateAt = s => { const d = (s.far ??= reach(s)); return [s.x + sin(s.yaw) * d, s.y + TABLE_H, s.z + cos(s.yaw) * d]; };
  const HEAT = { noodles: 1, curry: 1, rice: 0.8, babi: 1, dumplings: 1, soup: 1.3, duck: 0.8, scampi: 0.8 };
  function dish(id, kind, left = 1) { const s = seat.get(id); if (!s) return; const own = !inn?.food; if (kind) { dishOf.set(id, [kind, left]); if (HEAT[kind]) hot.set(id, { s, age: 0 }); } else { dishOf.delete(id); hot.delete(id); } if (own) { const P = used.get(id); P?.show?.('plate', !!kind); } else try { food(s, kind, left); } catch (e) { console.warn('sky: food', e.message); } }
  const voice = (P, q) => max(0, sin(q * 12.6 + P.i) * 0.6 + sin(q * 19.3 + P.i * 2) * 0.5) * (sin(q * 2.1 + P.i) > -0.75 ? 1 : 0.1) * 0.85;

  // ---------------------------------------------------------------- things to do, one after the other. A step says true when it is done
  const run = (P, dt) => { if (P.todo.length && P.todo[0](dt)) P.todo.shift(); return P.todo.length > 0; };
  const calm = P => { P.g[G.lean] = P.at ? 0.08 : 0.02; P.g[G.twist] = P.g[G.roll] = P.g[G.hr] = 0; P.g[G.joy] = P.g[G.talk] = P.g[G.brow] = 0; };
  const carry = P => P.has.has('tray');
  function arms(P) { // standing and walking
    if (carry(P)) P.hand('L', 0.02, 0.98, 0.30, 'tray'); else P.hand('L', -0.205, 0.795, 0.02, 'hang'); P.swing[0] = 1; P.swing[1] = carry(P) ? 0 : 1; P.hand('R', -0.205, 0.795, 0.02, 'hang');
  }
  const walk = (P, to, speed = 1.25, gap = 0.12) => { let path = null, k = 0, stuck = 0, T = 0; return dt => {
    if (!path) { const [x, z] = typeof to === 'function' ? to() : to; path = way.way(P.x, P.z, x, z); k = 2; if (!path) { if (!P.seen) { P.x = x; P.z = z; P.y = way.height(x, z); return true; } path = [P.x, P.z, x, z]; } }
    T += dt; calm(P); arms(P); P.g[G.sit] = 0; const tx = path[k], tz = path[k + 1], dx = tx - P.x, dz = tz - P.z, d = hypot(dx, dz), last = k >= path.length - 2; if (d < (last ? gap : 0.22)) { if (last) { P.speed = 0; return true; } k += 2; return false; }
    const want = atan2(dx, dz), turn = wrap(want - P.yaw); P.yaw += clamp(turn, -dt * 7, dt * 7); let v = speed * max(0.12, cos(clamp(turn, -1.45, 1.45))) * (last ? clamp(d / 0.5, 0.35, 1) : 1), side = 0;
    // somebody in the way: slower, and a little to the right
    for (const Q of all) if (Q !== P && Q.on && Q.g[G.sit] < 0.5 && !(Q.solo && Q.solo === P.solo)) { const ax = Q.x - P.x, az = Q.z - P.z, l = hypot(ax, az), f = (ax * sin(P.yaw) + az * cos(P.yaw)) / (l || 1); if (l < 0.85 && f > 0.5) { v *= stuck > 1.6 ? 1 : clamp((l - 0.35) * 1.6, 0.05, 1); side = 0.5; stuck += dt; } }
    if (me.d < 90) { const ax = me.x - P.x, az = me.z - P.z, l = hypot(ax, az), f = (ax * sin(P.yaw) + az * cos(P.yaw)) / (l || 1); if (l < 1 && f > 0.4 && abs(me.y - P.y) < 1.2) { v *= clamp((l - 0.45) * 1.8, 0, 1); side = 0.6; stuck += dt; eyesAt(P, me.x, me.y + 1.3, me.z); if (stuck > 1.2) P.g[G.brow] = 0.6; } } if (!side) stuck = max(0, stuck - dt * 0.5);
    P.speed += (v - P.speed) * min(1, dt * 6); const rx = -cos(P.yaw), rz = sin(P.yaw), s = side * min(1, stuck) * 0.4, nx = P.x + sin(P.yaw) * P.speed * dt + rx * s * dt, nz = P.z + cos(P.yaw) * P.speed * dt + rz * s * dt; if (way.free(nx, nz) || !way.free(P.x, P.z)) { P.x = nx; P.z = nz; } else { P.x += dx / d * v * dt; P.z += dz / d * v * dt; }
    P.y += (way.height(P.x, P.z) - P.y) * min(1, dt * 9); P.walk(P.speed, dt); P.moving = true; if (me.d > 3 || side) { P.g[G.hy] = clamp(turn * 0.6, -0.5, 0.5); P.g[G.hp] = 0.02; } if (T > 60) return true; return false;
  }; };
  const face = (P, yaw) => dt => { const d = wrap((typeof yaw === 'function' ? yaw() : yaw) - P.yaw); P.yaw += clamp(d, -dt * 6, dt * 6); if (abs(d) > 0.05) P.walk(0.35, dt), P.moving = true; return abs(d) < 0.03; };
  const during = (P, T, f) => { let q = 0; return dt => { q += dt; f?.(q, min(1, q / T), dt); return q >= T; }; };
  const call = f => () => { f(); return true; };
  // beside a chair: where you stand before you sit down
  function beside(s) { const f = [sin(s.yaw), cos(s.yaw)], r = [f[1], -f[0]]; for (const [a, b] of [[0.52, -0.1], [-0.52, -0.1], [0.45, -0.45], [-0.45, -0.45], [0, -0.66]]) { const x = s.x + r[0] * a + f[0] * b, z = s.z + r[1] * a + f[1] * b; if (way.free(x, z)) return [x, z]; } return way.near(s.x - f[0] * 0.6, s.z - f[1] * 0.6) || [s.x, s.z]; }
  const high = P => (P.r.kid ? 0.17 : 0.045); // a cushion for who is small
  function settle(P, s, now) { // on the chair, right away
    P.at = s; used.set(s.id, P); P.x = s.x; P.z = s.z; P.y = s.y; P.yaw = s.yaw; P.seat = (s.h ?? SEAT_H) + high(P); P.g[G.sit] = 1; P.dangle = !!P.r.kid; lay(P); if (now) { dine(P, 0); P.snap(); }
  }
  function lay(P) { // glass and sticks beside the plate
    const s = P.at, y = s.y + TABLE_H, p = (r, f, a = 0) => [s.x + sin(s.yaw) * f - cos(s.yaw) * r, y, s.z + cos(s.yaw) * f + sin(s.yaw) * r, s.yaw + a]; const f = plateAt(s) && s.far; P.spotG = p(0.21, f + 0.05); P.spotS = p(0.155, f - 0.06, 0.1); P.stand.gl = P.spotG; P.stand.pr = P.spotS; P.stand.dish = plateAt(s); P.show(P.r.cup ? 'cup' : 'glass'); P.show(P.r.fork ? 'fork' : 'sticks');
  }
  const sitDown = (P, id) => { let q = 0, a = null; const s = seat.get(id); return dt => {
    a ||= [P.x, P.z, P.yaw]; q += dt / 1.15; calm(P); const k = ease(min(1, q)), m = ease(clamp(q * 1.6, 0, 1)); P.x = a[0] + (s.x - a[0]) * m; P.z = a[1] + (s.z - a[1]) * m; P.y = s.y; P.yaw = a[2] + wrap(s.yaw - a[2]) * k; P.seat = (s.h ?? SEAT_H) + high(P); P.g[G.sit] = q > 0.4 ? 1 : 0; P.g[G.lean] = 0.28 * sin(min(1, q) * PI); if (q < 0.6) { P.walk(0.5, dt); P.moving = true; } P.hand('L', -0.1, 0.72, 0.2, 'lap'); P.hand('R', -0.1, 0.72, 0.2, 'lap');
    if (q < 1) return false; settle(P, s); P.busy = false; return true;
  }; };
  const standUp = P => { let q = 0, a = null, b = null; return dt => {
    const s = P.at; if (s) { a = [P.x, P.z, P.yaw]; b = beside(s); for (const n of ['glass', 'cup', 'sticks', 'fork', 'bowl', 'plate']) P.show(n, false); P.stand = {}; used.delete(s.id); P.at = null; P.busy = true; } q += dt / 0.95; calm(P); const m = ease(clamp(q * 1.5 - 0.5, 0, 1)); P.g[G.sit] = q > 0.25 ? 0 : 1; P.g[G.lean] = 0.32 * sin(min(1, q) * PI); P.x = a[0] + (b[0] - a[0]) * m; P.z = a[1] + (b[1] - a[1]) * m; if (q > 0.4) { P.walk(0.5, dt); P.moving = true; } P.hand('L', -0.12, 0.74, 0.16, 'lap'); P.hand('R', -0.12, 0.74, 0.16, 'lap'); return q >= 1;
  }; };

  // ---------------------------------------------------------------- at the table
  function pick(P) { // what now?
    const q = P.party, left = dishOf.get(P.at.id)?.[1] || 0, talks = q.talker === P; P.t = 0; P.act = talks ? 'talk' : left > 0 && R() < 0.72 ? 'eat' : R() < 0.42 ? 'drink' : 'rest'; P.T = { eat: rnd(3.0, 4.6), drink: 3.5, talk: rnd(1.8, 3.6), rest: rnd(1.4, 3) }[P.act]; P.eye = some(q.who); P.free = R() < 0.35; P.arm = floor(R() * 3); if (P.act === 'eat' && P.has.has('bowl') !== P.rice) P.show('bowl', P.rice);
  }
  function dine(P, dt) {
    if (!P.act || P.t >= P.T) pick(P); P.t += dt; const g = P.g, q = P.t, T = P.T, s = P.size, party = P.party, ty = TABLE_H / s, tz = 0.32 / s, plate = P.at.far / s, m = P.mouth; calm(P); g[G.sit] = 1; P.quick = 1; P.grin = 0.5;
    const other = P.eye && P.eye !== P && P.eye.at ? P.eye : party.who.find(o => o !== P && o.at), glance = () => { if (other) eyesOn(P, other); else { g[G.hy] = sin(P.breath * 0.3) * 0.7; g[G.hp] = 0; } }; P.hand('L', -0.12, ty + 0.035, tz + 0.02, 'table'); let hand = false; const kid = !!P.r.kid;
    if (P.greet > 0) { P.greet -= dt; wave(P, q, true); return; }
    if (party.laugh > 0 && P.act !== 'drink' && !(P.act === 'eat' && q < 2.4)) { party.laugh > 0.2 && (g[G.joy] = 1); g[G.talk] = 0.55 + 0.35 * sin(q * 17); g[G.lean] = -0.05 + 0.05 * sin(q * 15 + P.i); g[G.roll] = 0.05 * sin(q * 3 + P.i); g[G.brow] = 0.6; glance(); g[G.hp] -= 0.14; if (P.arm === 0) P.hand('R', 0.05, ty + 0.30, 0.16, 'chin'); else rest(); return; }
    function rest() { hand = true; P.stand.pr ||= P.spotS; P.hand('R', -0.11, ty + 0.035, tz + 0.01, 'table'); }
    if (P.act === 'eat') {
      const grip = P.r.fork ? 'fork' : 'sticks', bx = P.rice ? 0.03 : 0; g[G.lean] = 0.15; let look = 0; if (P.rice) P.hand('L', 0.02, ty + 0.10, tz + 0.03, 'palm'); const px = P.rice ? 0.02 : 0, py = P.rice ? ty + 0.19 : ty + 0.045, pz = P.rice ? tz + 0.09 : plate;
      if (P.stand.pr && q < 0.4) { const [a, b, c] = local(P, ...P.spotS.slice(0, 3)); P.hand('R', -(-a), b + 0.045, c - 0.04, 'table'); P.quick = 1.8; P.g[G.R] = a; if (q > 0.3) P.stand.pr = null; look = 1; }
      else if (q < 1.15) { P.stand.pr = null; P.tip(px + sin(q * 13) * 0.012, py + max(0, sin(q * 13)) * 0.02, pz, grip); look = 1; } else if (q < 2.05) { const k = ease(clamp((q - 1.15) / 0.55, 0, 1)); g[G.lean] = 0.20; if (k < 0.25) P.tip(px, py + 0.08, pz - 0.05, grip); else P.tip(m[0], m[1] - 0.004, m[2] + 0.012, 'bite'); P.quick = 1.5; g[G.talk] = q > 1.5 && q < 1.92 ? 0.62 : 0; look = q > 1.55 ? 2 : 1; if (q > 1.9 && !P.bit) { P.bit = true; const d = dishOf.get(P.at.id); if (d) { d[1] -= 0.045; if (inn?.food) food(P.at, d[0], d[1]); } } }
      else { P.bit = false; P.tip(px - 0.05, py + 0.10, pz - 0.05, grip); g[G.talk] = 0; P.grin = 0.1 + 0.9 * abs(sin(q * 5.5)) * (q < T - 0.6 ? 1 : 0.6); look = 0; if (party.talker === other && R() < 0.02) g[G.hp] += 0.12; } // chewing
      if (look === 1) { g[G.hy] = 0; g[G.hp] = 0.42; } else if (look === 2) { g[G.hy] = 0; g[G.hp] = 0.12; } else { glance(); if (party.talker === other) g[G.hp] += max(0, sin(q * 6)) * 0.10; } return;
    }
    P.stand.pr ||= P.spotS;
    if (P.act === 'drink') {
      const [a, b, c] = local(P, ...P.spotG.slice(0, 3)), up = b + 0.05; let hp = 0;
      if (q < 0.6) P.grasp(a, up, c, 'glass'); else if (q < 2.6) { P.stand.gl = null; const k = q < 0.8 ? 0 : 1; if (k) { P.grasp(m[0] - 0.004, m[1] - 0.045, m[2] + 0.052, 'sip'); hp = q > 1.2 && q < 2.35 ? -0.16 : 0; } else P.grasp(a, up + 0.08, c - 0.03, 'glass'); } else if (q < 3.1) P.grasp(a, up, c, 'glass'); else { P.stand.gl = P.spotG; P.hand('R', -0.13, ty + 0.035, tz + 0.05, 'table'); P.grin = 1; }
      if (q > 3 && !P.stand.gl) P.stand.gl = P.spotG; if (hp) { g[G.hy] = 0; g[G.hp] = hp; if (q > 1.4) P.blink = min(P.blink, 0.12); } else glance(); return;
    }
    if (P.stand.gl !== P.spotG) P.stand.gl = P.spotG;
    if (P.act === 'talk') {
      glance(); g[G.talk] = voice(P, q); g[G.lean] = 0.07 + 0.03 * sin(q * 1.7); g[G.brow] = 0.5 + 0.5 * sin(q * 2.3); g[G.hr] = 0.06 * sin(q * 1.9 + P.i); g[G.hp] += 0.05 * sin(q * 5.1); const u = sin(q * 3.7) * 0.03, w = cos(q * 2.9) * 0.035;
      if (P.arm === 0) { P.hand('R', -0.13, ty + 0.17 + u, tz + 0.04 + w, 'open'); P.hand('L', -0.13, ty + 0.15 - w, tz + 0.03, 'open'); } else if (P.arm === 1) P.hand('R', -0.11, ty + 0.20 + u, tz + 0.05 + w, 'open'); else { P.hand('L', -0.12, ty + 0.18 + u, tz + 0.03 + w, 'open'); rest(); } return;
    }
    // looking round, chin in hand, listening
    if (P.arm === 0 && !kid) { P.hand('R', 0.045, m[1] - 0.075, m[2] - 0.015, 'chin'); g[G.lean] = 0.16; } else rest(); if (P.free) { g[G.hy] = sin(P.breath * 0.35 + P.i) * 0.8; g[G.hp] = -0.04; } else { glance(); if (party.talker === other) g[G.hp] += max(0, sin(q * 5)) * 0.12; } void hand;
  }
  function wave(P, q, sits) { // to you
    const s = P.size, y = sits ? P.seat / s + 0.67 : 1.38; eyesAt(P, me.x, me.y + 1.25, me.z); P.g[G.hr] = 0.06 * sin(q * 4); P.g[G.brow] = 1; P.g[G.joy] = P.greet < 1.7 && P.greet > 0.7 ? 1 : 0; P.g[G.talk] = P.greet > 1.9 ? 0.6 : 0; P.grin = 1.4; if (sits) P.stand.pr ||= P.spotS; if (P.stand.gl === null && P.spotG) P.stand.gl = P.spotG; P.quick = 1.6;
    if (!carry(P)) P.hand('R', -0.235 + sin(q * 11) * 0.055, y, 0.13, 'wave'); if (sits) P.hand('L', -0.13, TABLE_H / s + 0.035, 0.39 / s, 'table');
  }

  // ---------------------------------------------------------------- the parties
  const parties = PARTIES.map(p => { const q = { ...p, who: all.slice(i0, i0 += p.who.length), talker: null, T: rnd(0.5, 3), laugh: 0, stay: rnd(150, 420), state: 'here', next: 0 }; q.who.forEach((P, i) => { P.party = q; P.nr = i; P.todo = []; P.solo = q; P.rice = i % 3 === 1 && !P.r.kid; }); return q; });
  const servers = all.slice(i0, i0 += SERVERS.length), hosts = all.slice(i0, i0 += HOSTS.length), cook = all[i0]; for (const P of [...servers, ...hosts, cook]) { P.todo = []; P.speed = 0; P.greet = 0; P.cool = 0; } for (const P of all) { P.speed = 0; P.greet = 0; P.cool = rnd(0, 4); }
  const isFree = id => seat.has(id) && !used.has(id) && !held.has(id);
  function places(q) { // chairs for a party, across from each other
    for (const t of [...q.tables, ...plan.TABLES.map(x => x[0]).sort(() => R() - 0.5)]) { const l = chairs.filter(s => s.table === t); if (l.length < q.who.length || !l.every(s => isFree(s.id))) continue; const o = l.length === 4 && q.who.length < 4 ? [0, 2, 1, 3] : l.length === 4 ? [0, 1, 2, 3] : l.map((_, i) => i); return o.slice(0, q.who.length).map(i => l[i].id); } return null;
  }
  function open(q, now) { const l = places(q); if (!l) return false; q.seats = l; q.who.forEach((P, i) => { P.on = true; if (now) { settle(P, seat.get(l[i]), true); P.todo = []; P.busy = false; dish(l[i], q.likes[(i + q.next) % q.likes.length], rnd(0.35, 1)); } else { used.set(l[i], P); P.busy = true; [P.x, P.z] = [GATE[0] + rnd(-0.4, 0.4), GATE[1] + (i - 1) * 0.6]; P.y = 0; P.yaw = -PI / 2; P.at = null; P.g[G.sit] = 0; P.snap(); P.todo = [during(P, i * 0.9), walk(P, () => beside(seat.get(l[i])), P.r.kid ? 1.35 : q.old ? 0.95 : 1.2), sitDown(P, l[i])]; } }); return true; }
  function leave(q) { q.state = 'going'; q.who.forEach((P, i) => { const id = q.seats[i]; P.busy = true; P.todo = [during(P, i * 0.8 + 0.2, () => dine(P, 0)), standUp(P), call(() => { const d = dishOf.get(id); if (d) jobs.push({ clear: true, id, age: 0 }); }), walk(P, GATE, q.old ? 0.9 : 1.15), during(P, 0.1), call(() => { P.on = false; })]; }); }
  function party(q, dt) {
    q.T -= dt; q.laugh = max(0, q.laugh - dt); if (q.state === 'here') {
      const here = q.who.filter(P => P.at && !P.busy); if (q.T < 0) { const was = q.talker; q.talker = here.length > 1 && R() < 0.8 ? some(here) : null; q.T = q.talker ? rnd(2.4, 5.5) : rnd(1.5, 4); if (was && here.length > 1 && R() < 0.3) { q.laugh = rnd(1.2, 2.4); q.talker = null; } if (q.talker && q.talker.act !== 'drink' && !(q.talker.act === 'eat' && q.talker.t < 2.2)) q.talker.T = 0; }
      if ((q.stay -= dt) < 0 && here.length === q.who.length && me.d > 0) { if (parties.filter(o => o.state !== 'here').length || q.who.some(P => P.d < 2.5)) q.stay = 20; else { q.gone = rnd(25, 70); leave(q); } }
    } else if (q.state === 'going') { if (q.who.every(P => !P.on)) q.state = 'gone'; } else if (q.state === 'gone') { if ((q.gone -= dt) < 0) { q.next++; if (open(q)) { q.state = 'coming'; } else q.gone = 15; } } else if (q.who.every(P => P.at && !P.busy)) { q.state = 'here'; q.stay = rnd(200, 460); q.who.forEach((P, i) => jobs.push({ id: P.at.id, kind: q.likes[(i + q.next) % q.likes.length], age: 0 })); }
  }
  // the children: to the trampoline and back
  const tramp = yard?.PLAY?.trampoline; let playT = rnd(25, 60);
  function toPlay(q, dt) {
    if (!tramp || !q.family || q.state !== 'here' || (playT -= dt) > 0) return; playT = rnd(90, 170); const [tx, tz] = tramp.at, r = tramp.r; q.stay = max(q.stay, 70); q.who.filter(P => P.r.kid && P.at && !P.busy).forEach((P, i) => {
      const id = P.at.id, edge = way.near(tx + r + 0.75, tz + (i ? 0.75 : -0.6), 3) || [tx + r + 0.7, tz], v = i ? 2.0 : 2.2, spot = [tx + (i ? -0.55 : 0.5), tz + (i ? 0.45 : -0.4)]; P.busy = true; const long = rnd(14, 22); let a = null;
      const hop = (to, y) => { let b = null; return during(P, 0.7, (q_, k) => { b ||= [P.x, P.y, P.z]; const x = typeof to === 'function' ? to() : to; P.x = b[0] + (x[0] - b[0]) * k; P.z = b[2] + (x[1] - b[2]) * k; P.y = b[1] + (y - b[1]) * k + sin(k * PI) * 0.45; calm(P); P.hand('R', -0.34, 1.25, 0.05, 'wave'); P.hand('L', -0.34, 1.25, 0.05, 'wave'); }); };
      P.todo = [during(P, i * 0.5, () => dine(P, 0)), standUp(P), call(() => { used.set(id, P); P.keep = id; }), walk(P, edge, v), hop(spot, tramp.y), during(P, long, (q_, k, d) => { const f = (q_ * 1.05 + i * 0.4) % 1, h = 4 * f * (1 - f); a ||= P.yaw; P.y = tramp.y + h * 0.75 - (f < 0.08 || f > 0.92 ? 0.08 : 0); P.yaw = a + q_ * (i ? -0.7 : 0.5); calm(P); P.g[G.joy] = sin(q_ * 1.3 + i) > -0.2 ? 1 : 0; P.g[G.talk] = 0.7 * h; P.g[G.up] = f < 0.1 || f > 0.9 ? -0.10 : 0; P.hand('R', -0.33, 1.02 + h * 0.36, 0.04, 'wave'); P.hand('L', -0.33, 1.02 + h * 0.36, 0.04, 'wave'); P.quick = 2; P.tuck = h; }), call(() => { P.tuck = 0; P.quick = 1; P.g[G.up] = 0; }), hop(edge, 0), walk(P, () => beside(seat.get(id)), v * 0.85), sitDown(P, id)];
    });
  }

  // ---------------------------------------------------------------- the servers
  const PASS = way.near(BAR.box[2] + 0.45, (DOORS.service?.[1] ?? 0) + 0.45) || [-9.4, 0.4], jobs = [], posts = [[BAR.box[2] + 0.55, BAR.box[1] + 1.3, PI / 2], [plan.ROOMS.veranda.box[2] + 0.55, 6.6, -PI / 2 + 0.5], [-12.6, 10.6, 0.5]].map(([x, z, y]) => [...(way.near(x, z) || [x, z]), y]);
  const order = { noodles: 0 }; void order; servers.forEach((P, i) => { [P.x, P.z, P.yaw] = posts[i]; P.y = way.height(P.x, P.z); P.post = posts[i]; P.rest = rnd(1, 6); });
  function stand(s) { // where a server stands to reach the plate of this chair
    const f = [sin(s.yaw), cos(s.yaw)], r = [f[1], -f[0]]; let best = null, c = 9; for (const [a, b] of [[0.62, 0.15], [-0.62, 0.15], [0.6, -0.15], [-0.6, -0.15], [0.55, -0.45], [-0.55, -0.45], [0, -0.75], [0.95, 0.1], [-0.95, 0.1]]) { const x = s.x + r[0] * a + f[0] * b, z = s.z + r[1] * a + f[1] * b, q = hypot(a, b - 0.45) + (chairs.some(o => o !== s && hypot(o.x - x, o.z - z) < 0.42) ? 0.8 : 0); if (way.free(x, z) && q < c) { c = q; best = [x, z]; } } return best || way.near(s.x - f[0] * 0.7, s.z - f[1] * 0.7, 2.2) || [s.x - f[0] * 0.7, s.z - f[1] * 0.7];
  }
  const nod = (P, T = 1.1) => during(P, T, q => { calm(P); arms(P); P.g[G.lean] = 0.22 * sin(min(1, q / T) * PI); P.g[G.hp] = 0.30 * sin(min(1, q / T) * PI); P.grin = 1.2; P.g[G.joy] = q > 0.25 && q < T - 0.2 ? 1 : 0; });
  // the right hand goes to the plate, and then it stands there (or it is gone)
  function give(P, s, does) { const p = plateAt(s); let did = false; return during(P, 1.5, (q, k) => { calm(P); arms(P); const [a, b, c] = local(P, p[0], p[1] + 0.05, p[2]), l = hypot(a, c) || 1, far = min(l, 0.52), u = sin(clamp(q / 0.75, 0, 1) * PI / 2) * (q > 0.95 ? max(0, 1 - (q - 0.95) / 0.5) : 1); P.g[G.lean] = 0.50 * u * clamp(l / 0.6, 0.6, 1.2); P.g[G.twist] = clamp(atan2(a, c), -0.6, 0.6) * u; P.quick = 1.5; if (u > 0.05) P.hand('R', a / l * far, b + 0.03, c / l * far, 'give'); eyesAt(P, ...p); if (q > 0.78 && !did) { did = true; does(); } }); }
  function bring(P, job) {
    const s = seat.get(job.id), quick = job.mine ? 1.9 : 1.3, spot = stand(s), sits = used.get(job.id); P.job = job; P.busy = true; const done = () => { dish(job.id, job.kind); job.ok?.(true); };
    if (job.mine && !P.seen && hypot(P.x - PASS[0], P.z - PASS[1]) > 3) { [P.x, P.z] = PASS; P.y = FLOOR; P.show('tray'); } // nobody sees it: the way to the kitchen is behind him
    P.todo = [...(carry(P) ? [] : [walk(P, PASS, quick), face(P, -PI / 2), during(P, job.mine ? 0.35 : 0.8, () => { calm(P); arms(P); }), call(() => P.show('tray'))]), walk(P, spot, quick), face(P, () => atan2(plateAt(s)[0] - P.x, plateAt(s)[2] - P.z)), give(P, s, done), call(() => { if (sits && sits.party) sits.eye = P; P.show('tray', false); P.quick = 1; }), nod(P), call(() => { P.busy = false; P.job = null; P.rest = rnd(1, 4); })];
  }
  function clear(P, job) { const s = seat.get(job.id); P.busy = true; P.job = job; P.todo = [walk(P, stand(s), 1.25), face(P, () => atan2(plateAt(s)[0] - P.x, plateAt(s)[2] - P.z)), give(P, s, () => { dish(job.id, null); P.show('tray'); }), nod(P, 0.8), walk(P, PASS, 1.25), face(P, -PI / 2), during(P, 0.5, () => { calm(P); arms(P); }), call(() => { P.show('tray', false); P.busy = false; P.job = null; P.rest = rnd(1, 4); const G_ = used.get(job.id); if (G_?.at && G_.party.state === 'here') jobs.push({ id: job.id, kind: some(G_.party.likes), age: -rnd(4, 14) }); })]; }
  function visit(P) { // is everything all right?
    const q = some(parties.filter(o => o.state === 'here')); if (!q) return; const s = q.who[0].at; if (!s) return; P.busy = true; P.todo = [walk(P, stand(s), 1.15), face(P, () => atan2(s.x - P.x, s.z - P.z)), during(P, 3, k => { calm(P); arms(P); const o = q.who[floor(k / 1.6) % q.who.length]; eyesOn(P, o); P.g[G.talk] = k < 1.5 ? voice(P, k) : 0; P.g[G.lean] = 0.10; P.hand('L', 0.02, 0.92, 0.20, 'lap'); P.hand('R', k < 1.5 ? -0.12 : 0.02, k < 1.5 ? 1.08 : 0.90, 0.24, k < 1.5 ? 'open' : 'lap'); if (k > 1.2 && !P.told) { P.told = true; q.laugh = 1.4; } }), nod(P, 0.9), call(() => { P.told = false; P.busy = false; P.rest = rnd(3, 8); })];
  }
  function work(dt) {
    for (const j of jobs) j.age += dt; for (const P of servers) {
      if (P.rival) { P.rest = 2; continue; } if (P.busy) { if (P.greet > 0) P.greet -= dt; continue; } if ((P.rest -= dt) > 0) { idle(P, dt); continue; }
      const i = jobs.findIndex(j => j.age > 0 && seat.has(j.id)); if (i >= 0) { const [j] = jobs.splice(i, 1), who = used.get(j.id); if (j.clear || (who && who.at)) (j.clear ? clear : bring)(P, j); continue; }
      for (const [id, d] of dishOf) if (d[1] <= 0.03 && used.get(id)?.party && !servers.some(o => o.job?.id === id)) { clear(P, { id }); break; } if (P.busy) continue;
      if (R() < 0.35) visit(P); else if (hypot(P.x - P.post[0], P.z - P.post[1]) > 0.5) { P.busy = true; P.todo = [walk(P, P.post, 1.15), face(P, P.post[2]), call(() => { P.busy = false; P.rest = rnd(3, 9); })]; } else P.rest = rnd(2, 6);
    }
  }
  function idle(P, dt) { // hands folded before the apron, an eye on the guests
    calm(P); P.t = (P.t || 0) + dt; P.hand('L', -0.055, 0.935, 0.155, 'fold'); P.hand('R', -0.05, 0.92, 0.18, 'fold'); P.g[G.roll] = 0.03 * sin(P.breath * 0.4); if (P.greet > 0) { P.greet -= dt; wave(P, P.t, false); return; } if (me.near === P) eyesAt(P, me.x, me.y + 1.3, me.z); else { P.g[G.hy] = 0.7 * sin(P.breath * 0.27 + P.i); P.g[G.hp] = 0.04; } P.grin = 0.9;
  }

  // ---------------------------------------------------------------- behind the bars, and the cook
  const Z = (BAR.behind[1] + BAR.behind[3]) / 2, bars = [[(BAR.behind[0] + BAR.behind[2]) / 2 + 0.06, Z, PI / 2, FLOOR, [BAR.behind[1] + 0.6, BAR.behind[3] - 0.7]]]; if (yard?.PAVILION) { const q = yard.PAVILION, b = q.behind; bars.push([q.counter[2] + 0.46, (q.counter[1] + q.counter[3]) / 2, -PI / 2, 0, [q.counter[1] + 0.5, q.counter[3] - 0.5]]); void b; }
  hosts.forEach((P, i) => { const b = bars[i]; if (!b) { P.on = false; return; } [P.x, P.z, P.yaw, P.y] = b; P.home = b; P.act = 'polish'; P.t = rnd(0, 5); P.T = rnd(6, 10); P.show('glass'); P.show('towel'); P.snap(); });
  function host(P, dt) {
    if (!P.home) return; calm(P); P.t += dt; const q = P.t; if (P.greet > 0) { P.greet -= dt; P.show('glass', false); wave(P, q, false); return; } if (q > P.T) { P.t = 0; P.T = rnd(5, 10); P.act = P.act === 'polish' ? some(['wipe', 'step', 'look']) : 'polish'; if (P.act === 'step') P.goal = rnd(...P.home[4]); }
    const top = (BAR.h + 0.0) / P.size; P.show('glass', P.act === 'polish'); P.g[G.hy] = 0; P.g[G.hp] = 0.3; P.grin = 0.8; P.stand.pr = null;
    if (P.act === 'polish') { P.grasp(0.02, 1.13, 0.27, 'glass'); P.stand.pr = null; P.hand('L', 0.03 + cos(q * 6) * 0.018, 1.165 + sin(q * 6) * 0.012, 0.31, 'chin'); P.g[G.lean] = 0.05; if (sin(q * 0.8) > 0.4) { P.g[G.hy] = 0.4 * sin(q * 0.31); P.g[G.hp] = 0.04; } }
    else if (P.act === 'wipe') { P.g[G.lean] = 0.2; P.hand('R', -0.05 + sin(q * 3.4) * 0.14, top + 0.05, 0.36, 'table'); P.hand('L', -0.2, top + 0.04, 0.28, 'table'); }
    else if (P.act === 'step') { const d = P.goal - P.z; if (abs(d) > 0.05) { const y = d > 0 ? 0 : PI; P.yaw += clamp(wrap(y - P.yaw), -dt * 6, dt * 6); P.z += clamp(d, -dt * 0.8, dt * 0.8); P.walk(0.8, dt); P.moving = true; arms(P); P.g[G.hp] = 0; return; } P.act = 'look'; } else { P.hand('L', -0.2, top + 0.04, 0.26, 'table'); P.hand('R', -0.2, top + 0.04, 0.26, 'table'); P.g[G.lean] = 0.10; P.g[G.hy] = 0.6 * sin(q * 0.5); P.g[G.hp] = 0.02; }
    P.yaw += clamp(wrap(P.home[2] - P.yaw), -dt * 5, dt * 5); if (me.near === P) eyesAt(P, me.x, me.y + 1.3, me.z);
  }
  { const c = inn?.cook || [plan.WALL_W - 1.35, (DOORS.service?.[1] ?? 0) + 0.62, PI / 2 - 0.35]; [cook.x, cook.z, cook.yaw] = c; cook.y = FLOOR; cook.t = 0; cook.show('pan'); cook.snap(); }
  function cooks(P, dt) { calm(P); P.t += dt; const q = P.t; if (P.greet > 0) { P.greet -= dt; P.g[G.joy] = P.greet > 0.5 ? 1 : 0; eyesAt(P, me.x, me.y + 1.3, me.z); P.hand('L', -0.25 + sin(q * 11) * 0.05, 1.4, 0.12, 'wave'); P.hand('R', -0.10, 0.98, 0.26, 'pan'); return; } const toss = q % 4 > 2.6 ? max(0, sin((q % 4 - 2.6) / 1.4 * PI * 3)) : 0; P.hand('R', -0.10, 0.97 + toss * 0.10, 0.27 + sin(q * 5) * 0.02 - toss * 0.04, 'pan'); P.hand('L', -0.05, 1.02 + sin(q * 5) * 0.02, 0.36, 'open'); P.g[G.hp] = 0.35 - toss * 0.2; P.g[G.hy] = -0.1; P.g[G.lean] = 0.08; P.quick = 1.6; }

  // ---------------------------------------------------------------- what the others ask
  const hello = P => { if (P.on && P.greet <= 0 && !(P.act === 'drink' && P.at) && !(P.at && P.act === 'eat' && P.t < 2.1)) { P.greet = 2.7; P.cool = rnd(22, 45); if (P.party) P.t = P.at ? P.T - 0.1 : P.t; } };
  function serve(id, kind) {
    if (!seat.has(id)) return Promise.resolve(false); return new Promise(ok => {
      let open_ = true; const job = { id, kind, mine: true, age: 1, ok: v => { if (open_) { open_ = false; clearTimeout(late); ok(v); } } }, late = setTimeout(() => { if (open_) { dish(id, kind); job.ok(true); } }, 19000);
      const free = servers.filter(P => !P.rival && !(P.job?.mine)), P = free.sort((a, b) => (a.busy && carry(a) ? 6 : a.busy ? 3 : 0) + hypot(a.x - PASS[0], a.z - PASS[1]) * (a.seen ? 1 : 0.3) - (b.busy && carry(b) ? 6 : b.busy ? 3 : 0) - hypot(b.x - PASS[0], b.z - PASS[1]) * (b.seen ? 1 : 0.3))[0]; if (!P) { jobs.unshift(job); return; }
      if (P.job && !P.job.mine) jobs.push({ ...P.job, age: 0, clear: !P.job.kind }); P.show('tray', false); bring(P, job);
    });
  }
  let swung = 9; function rival(on, o) {
    const had = servers.find(P => P.rival); if (!on) { if (had) { had.rival = null; had.show('bat', false); had.busy = false; had.todo = []; had.rest = 0.5; } return; } const P = had || servers.filter(q => !q.job?.mine).sort((a, b) => hypot(a.x - o.x, a.z - o.z) - hypot(b.x - o.x, b.z - o.z))[0]; if (!P) return; if (P.job) jobs.push({ ...P.job, age: 0, clear: !P.job.kind }); P.job = null; P.show('tray', false); P.show('bat'); P.rival = o; P.busy = true; P.todo = [];
    if (hypot(P.x - o.x, P.z - o.z) > 4) { P.x = o.x + sin(o.yaw) * -2; P.z = o.z + cos(o.yaw) * -2; P.y = 0; } P.todo = [dt => { const dx = o.x - P.x, dz = o.z - P.z, d = hypot(dx, dz); P.y = o.y || 0; calm(P); arms(P); if (d < 0.06) return true; P.yaw += clamp(wrap(atan2(dx, dz) - P.yaw), -dt * 8, dt * 8); P.x += dx / d * min(d, dt * 1.8); P.z += dz / d * min(d, dt * 1.8); P.walk(1.8, dt); P.moving = true; return false; }, face(P, o.yaw), dt => { swung += dt; calm(P); const k = swung < 0.4 ? sin(swung / 0.4 * PI) : 0; P.g[G.up] = -0.06; P.g[G.lean] = 0.22; P.g[G.sit] = 0; P.g[G.twist] = -0.25 + k * 0.7; P.quick = 3; P.hand('R', -0.24 + k * 0.30, 1.02 + k * 0.12, 0.22 + k * 0.16, 'bat'); P.hand('L', -0.2, 1.0, 0.18, 'open'); eyesAt(P, me.x, me.y + 1, me.z); P.grin = 1.2; return !P.rival; }, call(() => { P.quick = 1; P.g[G.up] = 0; })];
  }

  // ---------------------------------------------------------------- every picture
  const frustum = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), eye = new THREE.Vector3(), e = { x: 0, y: 0, z: 0 }, ca = cos(at.yaw), sa = sin(at.yaw); let hotT = 0, near = null;
  const seen = (x, y, z, r) => { ball.center.set(at.x + x * ca + z * sa, at.y + y, at.z - x * sa + z * ca); ball.radius = r; return frustum.intersectsSphere(ball); };
  function update(dt, who, cam, night = 0) {
    dt = min(dt, 0.1); B.light(night); if (cam) { cam.getWorldPosition(eye); frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const x = eye.x - at.x, z = eye.z - at.z; e.x = x * ca - z * sa; e.y = eye.y - at.y; e.z = x * sa + z * ca; } if (who) { const x = who.x - at.x, z = who.z - at.z; me.x = x * ca - z * sa; me.y = who.y - at.y; me.z = x * sa + z * ca; }
    let best = null, bd = 2.1; me.d = 99; for (const P of all) { P.moving = false; if (!P.on) continue; const d = hypot(P.x - me.x, P.z - me.z) + abs(P.y - me.y) * 0.5; me.d = min(me.d, d); P.cool -= dt; if (d < bd && P !== cook) { bd = d; best = P; } if (d < 2.7 && P.cool < 0 && !P.busy && P.d < 12) hello(P); }
    me.near = best; near = best && !best.busy && best.greet <= 0 ? { id: 'hello', d: bd, icon: 'wave', label: t?.('restoHello') || 'Zwaai', use: () => { best.cool = 0; hello(best); best.party && (best.party.laugh = 0, best.party.who.forEach(P => { if (P !== best && P.at && R() < 0.6) hello(P); })); return true; } } : null;
    for (const q of parties) { party(q, dt); toPlay(q, dt); for (const P of q.who) if (P.on) { P.t = P.t || 0; if (P.keep && P.at) P.keep = null; if (!run(P, dt) && P.at) dine(P, dt); } } work(dt); for (const P of servers) run(P, dt); for (const P of hosts) host(P, dt); cooks(cook, dt);
    for (const P of all) { if (!P.moving) P.walk(0, dt); const r = plan.inRoom(P.x, P.z, 0.1) || P.x < plan.WALL_W && P.z < 2 && P.x > -14 ? 1 : 0; P.room += clamp(r - P.room, -dt * 1.5, dt * 1.5); } if ((hotT -= dt) < 0) { hotT = 0.4; let n = 0; const a = steam.a.array, l = [...hot.values()].filter(h => { h.age += 0.4; return h.age < 50 && hypot(h.s.x - e.x, h.s.z - e.z) < 11; }).sort((p, q) => hypot(p.s.x - e.x, p.s.z - e.z) - hypot(q.s.x - e.x, q.s.z - e.z)); for (const h of l.slice(0, HOT)) { const p = plateAt(h.s); for (let i = 0; i < PUFF; i++) { a[n * 4] = p[0] + (i - 1) * 0.035; a[n * 4 + 1] = p[1] + 0.03; a[n * 4 + 2] = p[2] + (i % 2) * 0.03; a[n * 4 + 3] = i / PUFF + h.s.x * 0.37 % 1; n++; } } steam.a.needsUpdate = true; steam.g.instanceCount = n; steam.o.visible = n > 0; }
    B.update(dt, e, seen);
  }
  for (const q of parties) open(q, true); for (const q of parties) for (const P of q.who) P.on = !!P.at; for (const P of all) { P.snap(); P.room = plan.inRoom(P.x, P.z, 0.1) || P === cook || P === hosts[0] ? 1 : 0; } jobs.length = 0;
  return {
    group: B.group, update, serve, rival, swing() { swung = 0; }, taken: id => used.has(id) || held.has(id), hold(id, on) { if (on) held.add(id); else { held.delete(id); if (dishOf.has(id) && !used.has(id)) jobs.push({ clear: true, id, age: 0 }); } },
    greet() { let n = 0; for (const P of [...all].sort((a, b) => a.d - b.d)) if (P.on && !P.busy && n < 7 && hypot(P.x - me.x, P.z - me.z) < 9) { n++; P.cool = 0; hello(P); } }, get near() { return near; },
    play() { playT = 0; }, people: all, parties, servers, way, bodies: B, dispose() { steam.g.dispose(); steam.m.dispose(); B.dispose(); },
  };
}

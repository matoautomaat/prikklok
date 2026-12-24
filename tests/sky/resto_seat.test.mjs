// CHEN'S GARDEN: sitting down and getting up, on every chair, bench and sofa: nobody gets stuck, goes through wood or jumps, and you can always walk away.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { createSeats, poseAt } from '../../web/sky/echo/resto_seat.js';
import { createWay, groundOf, GATE, BOX } from '../../web/sky/echo/crowd_way.js';
import { createRestoPlay } from '../../web/sky/echo/resto_play.js';
import * as room from '../../web/sky/echo/resto_in.js';
import * as kitchen from '../../web/sky/echo/resto_kitchen.js';
import { SOLIDS as SERVICE } from '../../web/sky/echo/resto_station.js';
import * as garden from '../../web/sky/echo/resto_garden.js';

const OUT = garden.SEATS || [], SEATS = [...plan.SEATS, ...OUT].map(s => ({ ...s })), solids = [...groundOf(plan, yard, { solids: room.SOLIDS }, { solids: garden.SOLIDS }, { solids: kitchen.SOLIDS }), ...SERVICE] /* the same as in the game (crowd.js) */, way = createWay({ solids, seats: SEATS, plan, box: BOX, start: GATE });
const shift = plan.SEATS.map(() => [0, 0, 0]), T = createSeats({ seats: SEATS, plan, way, solids, inn: { seats: plan.SEATS, nudge(i, x, z, a = 0) { shift[i] = [x, z, a]; } } }), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const inside = (s, x, z, m = 0) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z; return s.kind === 'cyl' ? Math.hypot(dx, dz) < s.r + m : Math.abs(dx * c - dz * n) < s.hx + m && Math.abs(dx * n + dz * c) < s.hz + m; };
const freeAt = (x, z) => !solids.some(o => o.kind !== 'ramp' && o.y >= 0.42 && o.y - (o.h ?? 1) < 1.6 && inside(o, x, z, 0.17)); // a body has room
const chairAt = (s, o, x, z, m = 0) => { const y = s.yaw + (o?.turn || 0), [cx, cz] = [s.x + (o ? (o.side * Math.cos(s.yaw) - o.back * Math.sin(s.yaw)) : 0), s.z + (o ? (-o.side * Math.sin(s.yaw) - o.back * Math.cos(s.yaw)) : 0)], dx = x - cx, dz = z - cz, a = dx * Math.cos(y) - dz * Math.sin(y), b = dx * Math.sin(y) + dz * Math.cos(y); return Math.abs(a) < 0.218 + m && b > -0.25 - m && b < 0.23 + m; };
const high = solids.filter(s => s.kind !== 'ramp' && s.y >= 0.42 && s.y - (s.h ?? 1) < 0.9 && !(s.kind === 'cyl' && SEATS.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 0.08)));

test('every seat can be reached, but for the one behind the partition', () => { assert.deepEqual(SEATS.filter(s => T.points(s).shut).map(s => s.id), ['b6.3']); assert.ok(OUT.length >= 30, 'the garden is in it'); });

for (const fps of [30, 60]) test(`${fps} pictures a second: down and up on every seat, no jump, nothing through wood, chair back home`, () => {
  for (const s of SEATS) {
    const p = T.points(s); if (p.shut) continue; const S = T.begin(s, 'me'); let last = null, t = 0, seen = 0; const look = (o, what) => {
      for (const k of ['x', 'z', 'yaw', 'low', 'lean', 'back', 'turn', 'fx', 'fz']) assert.ok(Number.isFinite(o[k]), `${s.id} ${k}`);
      if (last) { const d = Math.hypot(o.x - last.x, o.z - last.z, (o.low - last.low) * 0.42); assert.ok(d < 1.07 / fps, `${s.id} ${what} at ${o.q.toFixed(2)}: step ${(d * 100).toFixed(1)} cm`); assert.ok(Math.abs(turn(o.yaw - last.yaw)) * fps < 8, `${s.id} turns too quickly`); assert.ok(Math.abs(o.back - last.back) * fps < 1.3, `${s.id} chair`); } last = { ...o };
      if (o.q <= 2) { assert.ok(!chairAt(s, o, o.x, o.z, p.via.length ? 0 : 0.03), `${s.id} ${what}: through his own chair at ${o.q.toFixed(2)}`); for (const w of high) assert.ok(!inside(w, o.x, o.z), `${s.id} ${what}: in a table or wall at ${o.q.toFixed(2)}`); for (const q of SEATS) if (q.id !== s.id && !p.via.some(v => v.id === q.id) && Math.hypot(q.x - o.x, q.z - o.z) < 0.6) assert.ok(!chairAt(q, null, o.x, o.z), `${s.id} ${what}: through ${q.id}`); }
      const i = plan.SEATS.findIndex(q => q.id === s.id); if (i >= 0 && o.back > 0.02) { const [x, z] = shift[i]; assert.ok(Math.hypot(x, z) > 0.015, `${s.id}: the chair is drawn where it is`); for (const a of [-0.19, 0.19]) { const bx = s.x + x + a * Math.cos(s.yaw + o.turn) - 0.23 * Math.sin(s.yaw + o.turn), bz = s.z + z - a * Math.sin(s.yaw + o.turn) - 0.23 * Math.cos(s.yaw + o.turn); for (const w of high) assert.ok(!inside(w, bx, bz, -0.02), `${s.id}: the chair goes into a wall`); } }
    };
    while (!S.done && t < 9) { look(S.step(1 / fps), 'down'); T.update(1 / fps); t += 1 / fps; } assert.equal(S.done, 'down', s.id + ' sits'); assert.ok(t > 2.2 && t < 6.2, `${s.id} ${t}`); assert.ok(Math.hypot(last.x - s.x, last.z - s.z) < 0.01 && Math.abs(turn(last.yaw - s.yaw)) < 0.01, s.id + ' sits on it');
    S.up(); t = 0; while (!S.done && t < 9) { look(S.step(1 / fps), 'up'); T.update(1 / fps); t += 1 / fps; } assert.equal(S.done, 'up'); assert.ok(freeAt(last.x, last.z), `${s.id}: he stands free`); for (let i = 0; i < 90; i++) T.update(1 / fps); assert.ok(shift.every(q => Math.hypot(...q) < 1e-6), s.id + ': the chair is home');
  }
});

test('walking away at any moment: up within a second and on a free place, and the chair goes home', () => {
  for (const s of SEATS) for (const stop of [0.3, 1.2, 1.7, 2.4, 2.9, 3.5, 4.6, 5]) { if (T.points(s).shut) continue; const S = T.begin(s, 'me'); let o = null, last = null, t = 0; while (S.q < stop && !S.done) o = S.step(1 / 60); last = { ...o }; S.up(); S.hurry(); while (!S.done && t < 3) { o = S.step(1 / 60); t += 1 / 60; const d = Math.hypot(o.x - last.x, o.z - last.z); assert.ok(d < 0.075, `${s.id} from ${stop}: ${(d * 100).toFixed(1)} cm`); last = { ...o }; } assert.ok(t < (T.points(s).via.length ? 2.3 : 1.8), `${s.id} from ${stop}: ${t.toFixed(2)} s`); assert.ok(freeAt(o.x, o.z), `${s.id} from ${stop}: free`); }
  for (let i = 0; i < 90; i++) T.update(1 / 30); assert.ok(shift.every(q => Math.hypot(...q) < 1e-6));
});

// your own figure, with bones: the feet stay on the floor and the hips come down on the seat
const rig = () => { const by = {}, put = (n, up, x, y, z) => { const o = by[n] = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); if (up) by[up].add(o); }; put('hips', null, 0, 0.93, 0); put('spine', 'hips', 0, 0.10, 0); put('chest', 'spine', 0, 0.18, 0); put('head', 'chest', 0, 0.30, 0); for (const [s, m] of [['l', 1], ['r', -1]]) { put('shoulder_' + s, 'chest', m * 0.03, 0.14, 0); put('upperarm_' + s, 'shoulder_' + s, m * 0.10, 0, 0); put('forearm_' + s, 'upperarm_' + s, m * 0.143, -0.17, 0); put('hand_' + s, 'forearm_' + s, m * 0.13, -0.155, 0); put('thigh_' + s, 'hips', m * 0.085, -0.05, 0); put('shin_' + s, 'thigh_' + s, 0, -0.40, 0.005); put('foot_' + s, 'shin_' + s, 0, -0.40, -0.01); } return by; };
test('you: from every side to every seat, down, up, and on your feet beside it; and away with the stick at any moment', () => {
  const t = Object.assign(k => k, { of: w => w[0] }), w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() }, look = { toon: () => new THREE.MeshBasicMaterial() }, p = { vx: 0, vz: 0 }, me = {}, X = {}, by = rig(), rest = Object.entries(by).map(([n, o]) => [o, o.position.clone()]), cam = { yaw: 0, pitch: 0.3, glides: [], glide(s) { this.glides.push(s); } };
  const taken = new Set(), crowd = { way, seating: T, taken: id => taken.has(id), hold(id, on) { on ? taken.add(id) : taken.delete(id); }, serve: () => new Promise(() => {}) }, play = createRestoPlay({ w, cam, look, me, p, X, you: { bones: by }, crowd, at: plan.AT, plan, yard, garden: { seats: OUT }, t, fx: {}, ui: { say() {} }, sound: { play() {} } }), DT = 1 / 30; let went = 0;
  for (const s of SEATS) for (const [i, a] of [0.4, 2.0, 3.6, 5.2].entries()) {
    let from = null; for (let r = 0.75; r < 1.15 && !from; r += 0.1) { const q = [s.x + Math.sin(a) * r, s.z + Math.cos(a) * r]; if (way.free(...q) && plan.inRoom(...q) === plan.inRoom(s.x, s.z)) from = q; } if (!from) continue; const sp = play.spots.find(q => q.seat?.id === s.id); Object.assign(p, plan.toWorld(from[0], s.y, from[1]), { yaw: a, vx: 0, vz: 0, vy: 0, ground: {} }); Object.assign(me, p); if (T.points(s).shut) { play.update(0.2); assert.notEqual(play.near?.seat?.id, s.id); continue; }
    const walk = i === 3 ? 0.4 + (went % 11) * 0.42 : 99; let last = null, hip = null, sat = 0, n = 0, clock = 0, away = 0; cam.glides.length = 0; went++; sp.use(); assert.equal(play.busy, 'sit', s.id);
    for (; play.busy && n < 900; n++) {
      clock += DT; const st = play.state; play.hands({ x: 0, z: clock > walk ? 1 : 0, jump: false }); if (clock > walk) away += DT; if (!play.busy) break; const o = { ...p }; play.update(DT); play.pose(o, X); for (const [q, v] of rest) { q.position.copy(v); q.quaternion.identity(); } X.bend?.(by); by.hips.updateMatrixWorld(true);
      if (last) { const d = Math.hypot(o.x - last.x, o.z - last.z); assert.ok(d < (clock > walk ? 0.17 : 0.055), `${s.id} from ${a}: ${(d * 100).toFixed(1)} cm at ${st.C?.q}`); assert.ok(Math.abs(o.y - last.y) < 0.05, s.id + ' up or down at once'); } last = o; const H = by.hips.getWorldPosition(new THREE.Vector3()), h = [o.x + H.x * Math.cos(o.yaw) + H.z * Math.sin(o.yaw), o.y + H.y, o.z - H.x * Math.sin(o.yaw) + H.z * Math.cos(o.yaw)];
      if (hip && clock <= walk) { const d = Math.hypot(h[0] - hip[0], h[1] - hip[1], h[2] - hip[2]); assert.ok(d < 0.055, `${s.id} from ${a}: hips ${(d * 100).toFixed(1)} cm at ${st.C?.q}`); } hip = h;
      if (st.C?.q > 2.3) for (const k of ['l', 'r']) { const y = o.y + by['foot_' + k].getWorldPosition(H).y - plan.AT.y - s.y; assert.ok(y > 0.03 && y < 0.17, `${s.id}: ankle ${y.toFixed(2)} above the floor at ${st.C.q.toFixed(2)}`); }
      if (st.C?.done === 'down') { sat += DT; if (sat > 0.6) play.use(); }
    }
    assert.equal(play.busy, '', `${s.id} from ${a}: free again`); if (walk > 90) assert.ok(sat > 0.5, s.id + ' really sat'); else assert.ok(away < 2.2, `${s.id}: away in ${away.toFixed(1)} s`); const x = p.x - plan.AT.x, z = p.z - plan.AT.z; assert.ok(freeAt(x, z), `${s.id} from ${a}: you stand free, not in ${x.toFixed(2)} ${z.toFixed(2)}`); assert.ok(cam.glides.length <= 2, 'one turn of the camera'); assert.ok(!taken.has(s.id)); for (let k = 0; k < 40; k++) T.update(0.05); assert.ok(shift.every(q => Math.hypot(...q) < 1e-6), s.id + ': the chair is home');
  }
  assert.ok(went > 170, went + ' times'); const offered = new Set(); for (const s of SEATS) for (let r = 0.3; r < 1.5 && !offered.has(s.id); r += 0.1) for (let k = 0; k < 24; k++) { const x = s.x + Math.sin(k * 0.2618) * r, z = s.z + Math.cos(k * 0.2618) * r; if (!way.free(x, z)) continue; Object.assign(p, plan.toWorld(x, s.y, z), { yaw: Math.atan2(s.x - x, s.z - z), vx: 0, vz: 0, vy: 0, ground: {} }); Object.assign(me, p); play.update(0.2); if (play.near?.seat) offered.add(play.near.seat.id); }
  assert.deepEqual(SEATS.filter(s => !offered.has(s.id)).map(s => s.id), ['f5.2', 's3.1', 'v3.3', 'v3.5', 'v3.7', 'b4.2', 'b4.4', 'b4.6', 'b6.3'], 'the button offers every chair, but for those at the window behind another chair: that one is always nearer'); play.dispose();
});

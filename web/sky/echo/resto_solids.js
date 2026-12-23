// CHEN'S GARDEN: what you bump into. The parts say it in metres of the site ({ kind: 'box'|'cyl'|'ramp', x, y, z, hx, hz, h, r, yaw },
// y = the top); here it becomes what the rules know (kit.js): a box that lies along x or z, a cylinder, a slope. A box that is turned
// becomes a row of cylinders as wide as the box. A ramp climbs towards (sin yaw, cos yaw), from y - h up to y (or from y0 to y1).
// Every wall has a hole where a door of the plan is: they are right also when a part is missing.
// No three.js in here: the tests walk through it.
import { RIDGE, EAVE } from '../places/resto_front.js';

export function solidsOf(list, at) {
  let tag = {}; const out = [], c = Math.cos(at.yaw), s = Math.sin(at.yaw), put = (o, x, z) => out.push({ ...o, ...tag, x: at.x + x * c + z * s, z: at.z - x * s + z * c, y: at.y + o.y });
  for (const o of list) {
    tag = { name: o.name, ...(o.soft ? { surf: 'soft' } : {}) }; const yaw = (o.yaw || 0) + at.yaw, q = Math.round(yaw / (Math.PI / 2)), straight = Math.abs(yaw - q * Math.PI / 2) < 0.06, turned = q % 2 !== 0, h = o.h ?? 1;
    if (o.kind === 'cyl') put({ kind: 'cyl', y: o.y, h, r: o.r }, o.x, o.z);
    else if (o.kind === 'ramp') { const w = o.along === 'x' ? Math.round((at.yaw + Math.PI / 2) / (Math.PI / 2)) : q, side = w % 2 !== 0, long = o.along === 'x' ? o.hx : o.hz, wide = o.along === 'x' ? o.hz : o.hx, y0 = o.y0 ?? o.y - h, y1 = o.y1 ?? o.y; put({ kind: 'ramp', y: Math.max(y0, y1), y0: at.y + y0, y1: at.y + y1, h: 0.5, hx: side ? long : wide, hz: side ? wide : long, lhx: wide, lhz: long, ux: Math.round(Math.sin(w * Math.PI / 2)), uz: Math.round(Math.cos(w * Math.PI / 2)) }, o.x, o.z); }
    else if (straight) put({ kind: 'box', y: o.y, h, hx: turned ? o.hz : o.hx, hz: turned ? o.hx : o.hz }, o.x, o.z);
    else { const long = o.hx >= o.hz, a = Math.max(o.hx, o.hz), r = Math.min(o.hx, o.hz), n = Math.max(1, Math.ceil((a - r) / r) + 1), w = o.yaw || 0, dx = long ? Math.cos(w) : Math.sin(w), dz = long ? -Math.sin(w) : Math.cos(w); for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1) * 2 - 1) * (a - r) : 0; put({ kind: 'cyl', y: o.y, h, r }, o.x + dx * u, o.z + dz * u); } }
  }
  return out;
}

const T = 0.12, HIGH = 3.6; // half a wall, and how high it is
// a wall from (x0, z0) to (x1, z1), along x or z, with a hole for every door that lies in it
function wall(out, doors, x0, z0, x1, z1, y = HIGH, h = HIGH) {
  const alongX = Math.abs(z1 - z0) < 0.01, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, at = alongX ? z0 : x0, cuts = [];
  for (const k in doors) { const [dx0, dz0, dx1, dz1, up] = doors[k], dX = Math.abs(dz1 - dz0) < 0.01; if (dX === alongX && Math.abs((alongX ? dz0 : dx0) - at) < 0.35) { const u = alongX ? dx0 : dz0, v = alongX ? dx1 : dz1; if (v > a0 && u < a1) cuts.push([u, v, up]); } }
  cuts.sort((p, q) => p[0] - q[0]); let from = a0; const bar = (u, v, y_, h_) => { if (v - u > 0.02 && h_ > 0.05) out.push(alongX ? { kind: 'box', x: (u + v) / 2, z: at, y: y_, h: h_, hx: (v - u) / 2, hz: T, name: 'wall' } : { kind: 'box', x: at, z: (u + v) / 2, y: y_, h: h_, hx: T, hz: (v - u) / 2, name: 'wall' }); };
  for (const [u, v, up] of cuts) { bar(from, u, y, h); bar(Math.max(u, a0), Math.min(v, a1), y, y - up - 0.15); from = v; } bar(from, a1, y, h);
}
// all the walls of the rooms, the outer ones too: with nothing but the plan every room is closed, but for its doors. The rest of the outside comes from places/resto_front.js.
export function wallsOf({ DOORS, ROOMS, WALL_W, BAR }) {
  const out = [], R = k => ROOMS[k].box, go = (...a) => wall(out, DOORS, ...a), [bx0, bz0, bx1] = R('bar'), [vx0, vz0, vx1, vz1] = R('veranda'), [fx0, fz0, fx1] = R('front'), [, ez0, , ez1] = R('entry'), sz1 = R('south')[3], back = BAR.back[0], bar1 = BAR.box[3], cut = 0.9;
  go(fx0, fz0, fx0, vz1); go(fx1, fz0 + cut, fx1, sz1); go(fx0, fz0, fx1 - cut, fz0); go(fx0, sz1, fx1, sz1); out.push({ kind: 'box', x: fx1 - cut / 2, z: fz0 + cut / 2, y: HIGH, h: HIGH, hx: cut * 0.71, hz: T, yaw: -Math.PI / 4, name: 'wall' }); // the glass front, its corner cut off
  go(fx0, ez0, fx1, ez0); go(fx0, ez1, fx1, ez1); go(back, bz0, bx1, bz0); go(back, bz0, back, bar1); go(WALL_W, bar1, WALL_W, vz0);
  go(vx0, vz0, vx1, vz0); go(vx0, vz0, vx0, vz1); go(vx0, vz1, vx1, vz1);
  if (ROOMS.kitchen) { const [kx0, kz0, kx1, kz1] = R('kitchen'), [px0, pz0, px1, pz1] = R('pass'); go(kx0, kz0, kx1, kz0); go(kx0, kz1, kx1, kz1); go(kx0, kz0, kx0, kz1); go(kx1, kz0, kx1, kz1); go(px0, pz1, px1, pz1); go(px0, pz0, bx0, pz0); go(BAR.box[0], pz0, px1, pz0); } // the passage is open to the place behind the bar
  return out;
}
// Of what lies outside: not what fills a room you can walk into, or shuts one of its doors.
export function openTo({ ROOMS, DOORS }, list) {
  const at = []; for (const k in ROOMS) { const [x0, z0, x1, z1] = ROOMS[k].box; for (const u of [0.2, 0.5, 0.8]) for (const v of [0.2, 0.5, 0.8]) at.push([x0 + (x1 - x0) * u, z0 + (z1 - z0) * v]); } for (const k in DOORS) { const [x0, z0, x1, z1] = DOORS[k]; at.push([(x0 + x1) / 2, (z0 + z1) / 2]); }
  return list.filter(s => s.kind !== 'box' || s.y < 0.9 || s.y - (s.h ?? 1) > 2.2 || !at.some(([x, z]) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z; return Math.abs(dx * c - dz * n) < s.hx && Math.abs(dx * n + dz * c) < s.hz; }));
}
// What of the inside you feel: a chair is slimmer than it looks and gives way a little (soft), so you brush past it and never stick
export const feel = l => l.map(s => (/^seat/.test(s.name || '') ? { kind: 'cyl', x: s.x, z: s.z, y: s.y, h: s.h ?? 1, r: 0.15, name: s.name, soft: true } : /^cooler/.test(s.name || '') ? { ...s, kind: 'cyl', r: 0.12 } : s));
export const stiff = feel; // its old name
// what lies over your head: the ceiling, the flat roofs, and the two slopes of the big roof (who glides down on it stands on the slates)
export function roofsOf({ HOUSE, CEIL, ROOMS }) {
  const lid = ([x0, z0, x1, z1], y, h) => ({ kind: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, y, h, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, name: 'lid' }), m = HOUSE.main, [x, top] = RIDGE, over = EAVE[0] - m[2], low = EAVE[1], mid = (m[1] + m[3]) / 2, hz = (m[3] - m[1]) / 2 + 0.4;
  return [lid(HOUSE.front, CEIL + 0.25, 0.25), lid(HOUSE.veranda, CEIL + 0.25, 0.25), lid(m, CEIL + 0.25, 0.25), ...(ROOMS?.kitchen ? [lid(ROOMS.kitchen.box, CEIL + 0.25, 0.25)] : []),
    { kind: 'ramp', x: (m[0] - over + x) / 2, z: mid, hx: (x - m[0] + over) / 2, hz, y0: low, y1: top, along: 'x' }, { kind: 'ramp', x: (m[2] + over + x) / 2, z: mid, hx: (m[2] + over - x) / 2, hz, y0: top, y1: low, along: 'x' }];
}
// tables and the bar, for as long as the inside does not say it itself
export function tablesOf({ TABLES, KINDS, BAR, TABLE_H, FLOOR }) {
  const b = BAR.box, k = BAR.back; return [...TABLES.map(([, , x, z, turn, kind]) => { const q = KINDS[kind]; return q.r ? { kind: 'cyl', x, z, r: q.r, y: FLOOR + TABLE_H, h: TABLE_H } : { kind: 'box', x, z, hx: q.hx, hz: q.hz, yaw: turn, y: FLOOR + TABLE_H, h: TABLE_H }; }),
    { kind: 'box', x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, hx: (b[2] - b[0]) / 2, hz: (b[3] - b[1]) / 2, y: FLOOR + BAR.h, h: BAR.h, name: 'bar' }, { kind: 'box', x: (k[0] + k[2]) / 2, z: (k[1] + k[3]) / 2, hx: (k[2] - k[0]) / 2, hz: (k[3] - k[1]) / 2, y: 2.4, h: 2.4, name: 'bar back' }];
}
// Does the lens stop for this solid (lens.js)? Walls, ceilings, and indoors what is higher than you and broader than a post; from the street the whole house. n: which part it is of
export const isWall = (n, s) => s.kind !== 'ramp' && (s.name === 'wall' || s.name === 'lid' || (n === 'inn' || n === 'kitchen') && s.h > 1.5 && s.surf !== 'soft' && (s.r ?? Math.max(s.hx, s.hz)) > 0.3 || n === 'house' && s.h > 3.2);
// 0..1: how near you are to a door to the outside
export function nearDoor({ DOORS }, x, z) { let k = 0; for (const n of ['street', 'garden', 'back']) { const [x0, z0, x1, z1] = DOORS[n]; k = Math.max(k, Math.min(1, (6 - Math.hypot(x - (x0 + x1) / 2, z - (z0 + z1) / 2)) / 4.2)); } return k * k * (3 - 2 * k); }
// how far the lens is indoors (cam.indoors), one step on: softly from what it was, never back to the start in a doorway
export const inwards = (was, room, door, dt) => was + Math.max(-dt / 0.6, Math.min(dt / 0.4, (room ? 1 : door * 0.96) - was));

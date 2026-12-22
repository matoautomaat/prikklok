// CHEN'S GARDEN: what you bump into. The parts say it in metres of the site ({ kind: 'box'|'cyl'|'ramp', x, y, z, hx, hz, h, r, yaw },
// y = the top); here it becomes what the rules know (kit.js): a box that lies along x or z, a cylinder, a slope. A box that is turned
// becomes a row of cylinders as wide as the box. A ramp climbs towards (sin yaw, cos yaw), from y - h up to y (or from y0 to y1).
// The walls themselves come from the plan, with every door of it open: they are always right, also when a part is missing.
// No three.js in here: the tests walk through it.
export function solidsOf(list, at) {
  const out = [], c = Math.cos(at.yaw), s = Math.sin(at.yaw), put = (o, x, z) => out.push({ ...o, x: at.x + x * c + z * s, z: at.z - x * s + z * c, y: at.y + o.y });
  for (const o of list) {
    const yaw = (o.yaw || 0) + at.yaw, q = Math.round(yaw / (Math.PI / 2)), straight = Math.abs(yaw - q * Math.PI / 2) < 0.06, turned = q % 2 !== 0, h = o.h ?? 1;
    if (o.kind === 'cyl') put({ kind: 'cyl', y: o.y, h, r: o.r }, o.x, o.z);
    else if (o.kind === 'ramp') { const a = q * Math.PI / 2, y0 = o.y0 ?? o.y - h, y1 = o.y1 ?? o.y; put({ kind: 'ramp', y: Math.max(y0, y1), y0: at.y + y0, y1: at.y + y1, h: 0.5, hx: turned ? o.hz : o.hx, hz: turned ? o.hx : o.hz, lhx: o.hx, lhz: o.hz, ux: Math.round(Math.sin(a)), uz: Math.round(Math.cos(a)) }, o.x, o.z); }
    else if (straight) put({ kind: 'box', y: o.y, h, hx: turned ? o.hz : o.hx, hz: turned ? o.hx : o.hz }, o.x, o.z);
    else { const long = o.hx >= o.hz, a = Math.max(o.hx, o.hz), r = Math.min(o.hx, o.hz), n = Math.max(1, Math.ceil((a - r) / r) + 1), w = o.yaw || 0, dx = long ? Math.cos(w) : Math.sin(w), dz = long ? -Math.sin(w) : Math.cos(w); for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1) * 2 - 1) * (a - r) : 0; put({ kind: 'cyl', y: o.y, h, r }, o.x + dx * u, o.z + dz * u); } }
  }
  return out;
}

const T = 0.12, HIGH = 3; // half a wall, and how high it is
// a wall from (x0, z0) to (x1, z1), along x or z, with a hole for every door that lies in it
function wall(out, doors, x0, z0, x1, z1, y = HIGH, h = HIGH) {
  const alongX = Math.abs(z1 - z0) < 0.01, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, at = alongX ? z0 : x0, cuts = [];
  for (const k in doors) { const [dx0, dz0, dx1, dz1, up] = doors[k], dX = Math.abs(dz1 - dz0) < 0.01; if (dX === alongX && Math.abs((alongX ? dz0 : dx0) - at) < 0.35) { const u = alongX ? dx0 : dz0, v = alongX ? dx1 : dz1; if (v > a0 && u < a1) cuts.push([u, v, up]); } }
  cuts.sort((p, q) => p[0] - q[0]); let from = a0; const bar = (u, v, y_, h_) => { if (v - u > 0.02) out.push(alongX ? { kind: 'box', x: (u + v) / 2, z: at, y: y_, h: h_, hx: (v - u) / 2, hz: T } : { kind: 'box', x: at, z: (u + v) / 2, y: y_, h: h_, hx: T, hz: (v - u) / 2 }); };
  for (const [u, v, up] of cuts) { bar(from, u, y, h); bar(Math.max(u, a0), Math.min(v, a1), y, y - up - 0.15); from = v; } bar(from, a1, y, h);
}
export function wallsOf({ HOUSE, DOORS, ROOMS, CEIL }) {
  const out = [], R = k => ROOMS[k].box, go = (...a) => wall(out, DOORS, ...a), [bx0, bz0, bx1, bz1] = R('bar'), [vx0, vz0, vx1, vz1] = R('veranda'), [fx0, fz0, fx1] = R('front'), sz = R('south')[3];
  go(fx1, fz0, fx1, sz); go(fx0, fz0, fx1, fz0); go(fx0, sz, fx1, sz);                       // the glass front, its two ends
  go(fx0, fz0, fx0, vz1); go(fx0, R('entry')[1], fx1, R('entry')[1]); go(fx0, R('entry')[3], fx1, R('entry')[3]); // the long wall behind it, both walls of the entrance
  go(bx0, bz0, bx1, bz0); go(bx0, bz0, bx0, bz1); go(vx0, vz0, vx1, vz0);                    // bar room, and the wall to the veranda
  go(vx0, vz0, vx0, vz1); go(vx0, vz1, vx1, vz1);                                             // veranda
  out.push({ kind: 'box', x: (bx0 + fx1) / 2, z: (fz0 + vz1) / 2, y: CEIL + 0.5, h: 0.5, hx: (fx1 - bx0) / 2 + 1, hz: (vz1 - fz0) / 2 }); // the ceiling: you do not jump through the roof
  for (const k of ['wing', 'annex']) { const [a, b, c, d, h] = HOUSE[k]; out.push({ kind: 'box', x: (a + c) / 2, z: (b + d) / 2, y: h, h, hx: (c - a) / 2, hz: (d - b) / 2 }); } // kitchen and stores: closed
  { const [a, b, , d] = HOUSE.main; out.push({ kind: 'box', x: (a + bx0) / 2 - T / 2, z: (b + d) / 2, y: HIGH, h: HIGH, hx: (bx0 - a) / 2 - T / 2, hz: (d - b) / 2 }); } // what lies behind the bar room
  return out;
}
// tables and the bar, for as long as the inside does not say it itself
export function tablesOf({ TABLES, KINDS, BAR, TABLE_H, FLOOR }) {
  const b = BAR.box, k = BAR.back; return [...TABLES.map(([, , x, z, turn, kind]) => { const q = KINDS[kind]; return q.r ? { kind: 'cyl', x, z, r: q.r, y: FLOOR + TABLE_H, h: TABLE_H } : { kind: 'box', x, z, hx: q.hx, hz: q.hz, yaw: turn, y: FLOOR + TABLE_H, h: TABLE_H }; }),
    { kind: 'box', x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, hx: (b[2] - b[0]) / 2, hz: (b[3] - b[1]) / 2, y: FLOOR + BAR.h, h: BAR.h }, { kind: 'box', x: (k[0] + k[2]) / 2, z: (k[1] + k[3]) / 2, hx: (k[2] - k[0]) / 2, hz: (k[3] - k[1]) / 2, y: 2.4, h: 2.4 }];
}

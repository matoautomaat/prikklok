// DISNEY PARK: of a block you see at most three of its six sides, of a pole at most half. All copies of a shape are one drawing, so a side cannot be left out of one of them.
// But a block turned by a quarter is the same block: the shape in the card is half a block (three sides that meet in a corner), and every copy turns that corner to you.
//   const H = halves(geometry, n)      n: 0 a block of 1 x 1 x 1, else a round thing of n equal sides round y: a pole, as wide above as below, or `turned` (a bell, a turret). H.g: the half
//   H.turn(mat, eye) -> number         which turn shows an eye there all it can see. BOTH is added when another side may come into view before the next look (SAFE): then the other half goes along
//   H.write(mat, turn, array, at) -> at     puts it into the numbers of an InstancedMesh, one or two copies
//   H.slide(turn) -> u     a picture round the thing goes along with the turn: so far has it to slide back (sliding(material): its paint does that, by the number `slide` of every copy)
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
export const SAFE = 2, BOTH = 64; // metres the eye may go before somebody asks again
const { PI, sin, cos, abs, round, atan2, sqrt } = Math, NO = 0;

export function halves(g, n, turned = false) {
  const p = g.attributes.position, all = g.index ? g.index.array : Uint16Array.from({ length: p.count }, (_, i) => i), step = n ? 2 * PI / n : 0, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), list = [];
  for (let i = 0; i < all.length; i += 3) { a.fromBufferAttribute(p, all[i]); b.fromBufferAttribute(p, all[i + 1]); c.fromBufferAttribute(p, all[i + 2]); b.sub(a); c.sub(a); const m = b.cross(c).normalize().clone(); list.push({ i, m, d: m.dot(a) }); }
  const caps = !!n && !turned && list.some(f => f.m.y < -.5), wrap = v => atan2(sin(v), cos(v)); let mid = 0, keep = null;
  if (!n) keep = list.filter(f => f.m.x + f.m.y + f.m.z > 0);
  else for (const at of [0, step / 2]) { // you stand in the slice round `at`: which sides can you see from anywhere in it
    const l = list.filter(f => (turned && abs(f.m.y) > .999 ? true : !turned && abs(f.m.y) > .5 ? f.m.y > 0 : abs(wrap(atan2(f.m.x, f.m.z) - at)) - step / 2 < PI / 2 - 1e-4)); if (!keep || l.length < keep.length) { keep = l; mid = at; } }
  const lost = []; for (const f of list) if (!keep.includes(f) && !lost.some(q => q.m.distanceTo(f.m) + abs(q.d - f.d) < 1e-3)) lost.push(f); // the sides that are not there
  const half = new T.BufferGeometry(); for (const k in g.attributes) half.setAttribute(k, g.attributes[k]); half.setIndex(keep.flatMap(f => [all[f.i], all[f.i + 1], all[f.i + 2]]));
  const C = [], S = []; for (let k = 0; k < n; k++) { C.push(cos(k * step)); S.push(sin(k * step)); }
  const other = t => (n ? ((t & 31) + (n >> 1) + (caps && mid && !(t & 32) ? 1 : 0)) % n + (caps ? (t & 32) ^ 32 : 0) : t ^ 7); // half a turn on; one that stands on its head counts the other way round
  return { g: half, count: keep.length, n,
    turn(M, eye) {
      const m = M.elements, x = eye.x - m[12], y = eye.y - m[13], z = eye.z - m[14], xx = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], yy = m[4] * m[4] + m[5] * m[5] + m[6] * m[6], zz = m[8] * m[8] + m[9] * m[9] + m[10] * m[10];
      let u = (x * m[0] + y * m[1] + z * m[2]) / xx, v = (x * m[4] + y * m[5] + z * m[6]) / yy, w = (x * m[8] + y * m[9] + z * m[10]) / zz, t = NO; // the eye as the block sees it
      if (!n) { if (u < 0) t |= 1; if (v < 0) t |= 2; if (w < 0) t |= 4; return (abs(u) + .5) * sqrt(xx) < SAFE || (abs(v) + .5) * sqrt(yy) < SAFE || (abs(w) + .5) * sqrt(zz) < SAFE ? t | BOTH : t; }
      const over = caps && v < 0, f = atan2(u, w), k = ((round((over ? f + mid : f - mid) / step) % n) + n) % n; t = k + (over ? 32 : 0);
      const q = C[k], s = S[k], h = q * u - s * w; w = s * u + q * w; u = over ? -h : h; if (over) v = -v;  // now it stands in the slice
      for (const { m: e, d } of lost) if ((e.x * u + e.y * v + e.z * w - d) / sqrt((e.x * e.x + e.z * e.z) / xx + e.y * e.y / yy) > -SAFE) return t | BOTH; return t;
    },
    write(M, t, to, at) {
      const m = M.elements;
      for (let turn = t & 63, i = 0; i < (t & BOTH ? 2 : 1); i++, turn = other(turn), at += 16) {
        if (!n) { const sx = turn & 1 ? -1 : 1, sy = turn & 2 ? -1 : 1, sz = turn & 4 ? -1 : 1, swap = sx * sy * sz < 0; // an odd corner: x and z change places, or it would be a mirror
          for (let j = 0; j < 3; j++) { to[at + j] = swap ? sz * m[8 + j] : sx * m[j]; to[at + 4 + j] = sy * m[4 + j]; to[at + 8 + j] = swap ? sx * m[j] : sz * m[8 + j]; } }
        else { const k = turn & 31, o = turn & 32 ? -1 : 1, q = C[k], s = S[k]; for (let j = 0; j < 3; j++) { to[at + j] = o * (q * m[j] - s * m[8 + j]); to[at + 4 + j] = o * m[4 + j]; to[at + 8 + j] = s * m[j] + q * m[8 + j]; } }
        to[at + 3] = to[at + 7] = to[at + 11] = 0; to[at + 12] = m[12]; to[at + 13] = m[13]; to[at + 14] = m[14]; to[at + 15] = 1;
      }
      return at;
    },
    slide: t => (n ? (t & 31) / n : 0), other,
  };
}

// the paint of a turned thing with a picture round it. Whoever has no `slide` gets 0 and looks as ever
export function sliding(m) {
  const make = m.onBeforeCompile, key = m.customProgramCacheKey; m.map.wrapS = T.RepeatWrapping;
  m.onBeforeCompile = function (p, R) { make.call(this, p, R); p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute float slide;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv.x += slide;\n#endif'); };
  m.customProgramCacheKey = function () { return key.call(this) + '|slide'; }; return m;
}

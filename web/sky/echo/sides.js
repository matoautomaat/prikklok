// CLOUD GARDEN: of a table, a cupboard, a wall you never see the far side. The graphics card throws away what looks the other way, but only after it has worked out all its corners. In every square (lighter.js)
// the triangles lie sorted by the way they look, in 26 ways: those that look away from you wherever you look in that square are not even handed over. Not one dot is different.
//   sided(list, P) -> { at, edge, tilt }      puts a list of corners in order, in place: way after way, then the others. null: nothing worth it
//   away(q, k, e, far, slack) -> does all of way k look away from e      far: metres to the furthest point of the square      slack: how far its things may lean in the wind (as a slope)
//   runs(q, e, far, slack, use)      use(from, to): the pieces that do count
export const FEW = 12; // triangles of one way in one square from which it is worth keeping apart
export const WAYS = (() => { const l = []; for (let y = -1; y <= 1; y++) { const ring = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; if (y) l.push([0, y, 0]); for (const [x, z] of ring) l.push([x, y, z]); } return l.map(v => { const n = Math.hypot(...v); return v.map(c => c / n); }); })(), N = WAYS.length; // round and round, so what you see lies mostly together
export function sided(list, P) {
  const n = list.length / 3, way = new Uint8Array(n), edge = new Float32Array(N).fill(1e9), tilt = new Float32Array(N), count = new Uint32Array(N + 1), lean = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = list[i * 3], b = list[i * 3 + 1], c = list[i * 3 + 2], ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), ux = P.getX(b) - ax, uy = P.getY(b) - ay, uz = P.getZ(b) - az, vx = P.getX(c) - ax, vy = P.getY(c) - ay, vz = P.getZ(c) - az;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); let k = N, top = 0; if (l > 0) for (let j = 0; j < N; j++) { const W = WAYS[j], d = (x * W[0] + y * W[1] + z * W[2]) / l; if (d > top) { top = d; k = j; } }
    way[i] = k; lean[i] = Math.sqrt(Math.max(0, 1 - top * top)); count[k]++;
  }
  let some = false; for (let i = 0; i < n; i++) if (way[i] < N) { if (count[way[i]] < FEW) way[i] = N; else some = true; } if (!some) return null;
  const at = [0], out = []; for (let k = 0; k <= N; k++) { if (k === N || count[k] >= FEW) for (let i = 0; i < n; i++) if (way[i] === k) { out.push(list[i * 3], list[i * 3 + 1], list[i * 3 + 2]); if (k === N) continue; const W = WAYS[k]; tilt[k] = Math.max(tilt[k], lean[i]); for (let j = 0; j < 3; j++) { const p = list[i * 3 + j]; edge[k] = Math.min(edge[k], P.getX(p) * W[0] + P.getY(p) * W[1] + P.getZ(p) * W[2]); } } at.push(out.length); }
  for (let i = 0; i < out.length; i++) list[i] = out[i]; return { at, edge, tilt };
}
// it looks a little (tilt) this way or that; from e to a corner p is at most `far`. So if every p lies further along the way than e, by more than tilt × far, none of them looks at e
export const away = (q, k, e, far, slack = 0) => { const W = WAYS[k]; return q.edge[k] - (e.x * W[0] + e.y * W[1] + e.z * W[2]) > (q.tilt[k] + slack) * far + 1e-4 * (1 + far); }; // the last: what the numbers of the card round off
export function runs(q, e, far, slack, use) { let a = -1; for (let k = 0; k <= N; k++) { const from = q.at[k]; if (from === q.at[k + 1]) continue; if (k < N && away(q, k, e, far, slack)) { if (a >= 0) use(a, from); a = -1; } else if (a < 0) a = from; } if (a >= 0) use(a, q.at[N + 1]); }

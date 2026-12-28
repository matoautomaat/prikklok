// The great lands: far away the little light (quest_road.js) does not search the whole land for you. It goes along the roads that are drawn there (C.trails),
// one stage of some 60 m at a time, and only the last piece is looked for over the open ground. Light for a phone, and it never points straight through a mountain.
//   const F = createFar(C)   (null: a small land, or one without roads)     F(from, to, lost) -> { x, y, z, rest } the end of this stage and how far it is from there, or null: go straight for it
import { createNav } from './nav.js';
export const STAGE = 60, NEAR = 90; // metres
const { hypot, abs } = Math;

export function createFar(C) {
  if (!C.big || !C.trails?.length) return null; const nav = createNav(C), P = [], next = []; let goal = null, stage = null, last = false, shut = false, back = false, beside = null, tried = false; /* beside: here the roads were of no help; tried: and straight for it there was no way. last: you are near, straight for it now; shut: but there is no way through from here */
  const node = ([x, y, z]) => { const h = nav.floor(x, z, y + 25), t = h > y ? h : y; let i = P.findIndex(p => hypot(p.x - x, p.z - z) < 2 && abs(p.y - t) < 2); if (i < 0) { i = P.push({ x, y: t, z }) - 1; next.push([]); } return i; }; // the height of the ledge or the bridge, not of what lies under it
  for (const t of C.trails) { let a = -1; for (const p of t.pts) { const b = node(p); if (a >= 0 && a !== b) { const d = hypot(P[a].x - P[b].x, P[a].z - P[b].z); next[a].push([b, d]); next[b].push([a, d]); } a = b; } }
  const close = q => { let k = 0, m = 1e9; P.forEach((p, i) => { const d = hypot(p.x - q.x, p.z - q.z) + abs(p.y - q.y) * 2; if (d < m) { m = d; k = i; } }); return k; };
  const off = q => { let m = 1e9; for (const t of C.trails) for (let i = 1; i < t.pts.length; i++) { const [a, , b] = t.pts[i - 1], [c, , d] = t.pts[i], u = Math.max(0, Math.min(1, ((q.x - a) * (c - a) + (q.z - b) * (d - b)) / ((c - a) * (c - a) + (d - b) * (d - b) || 1))); m = Math.min(m, hypot(a + (c - a) * u - q.x, b + (d - b) * u - q.z)); } return m; }; // how far beside the drawn roads
  function plan(from, to) {
    if (!tried && off(from) + off(to) > hypot(to.x - from.x, to.z - from.z) / 2) return null; // most of the way there is no road (the mountain: only its valley has them): straight for it, no detour to a road
    const a = close(from), b = close(to), far = P.map(() => 1e9), done = new Set(); if (a === b) return null; /* the same bend is nearest to both of you: no road helps */ far[b] = 0; // from the end back to you
    for (;;) { let k = -1; for (let i = 0; i < P.length; i++) if (!done.has(i) && far[i] < 1e9 && (k < 0 || far[i] < far[k])) k = i; if (k < 0 || k === a) break; done.add(k); for (const [i, d] of next[k]) if (far[k] + d < far[i]) far[i] = far[k] + d; }
    if (far[a] > 1e8) return null; const end = hypot(P[b].x - to.x, P[b].z - to.z); let i = a, gone = hypot(P[a].x - from.x, P[a].z - from.z);
    while (i !== b && gone < STAGE) { let k = -1, w = 0; for (const [n, d] of next[i]) if (abs(far[n] + d - far[i]) < 1e-6 && (k < 0 || far[n] < far[k])) { k = n; w = d; } if (k < 0) return null; i = k; gone += w; }
    return i === b && hypot(P[b].x - from.x, P[b].z - from.z) < 25 ? null : { ...P[i], rest: far[i] + end };
  }
  return (from, to, lost = false) => {
    if (!goal || hypot(goal.x - to.x, goal.z - to.z) > 2) { goal = { x: to.x, z: to.z }; stage = beside = null; last = shut = back = tried = false; } const d = hypot(to.x - from.x, to.z - from.z); if (last && lost) { last = false; shut = true; } if (d > NEAR * 1.5) last = false; else if (d < NEAR && abs(to.y - from.y) < 4 && !shut) last = true; if (last) { back = false; return stage = null; } // near now: the way back to the road is over too
    if (lost && stage && !back) { let m = 1e9, w = null; for (const p of P) { const e = hypot(p.x - from.x, p.z - from.z); if (abs(p.y - from.y) < 3 && e > 3 && e < m) { m = e; w = p; } } if (w) { back = true; return stage = { ...w, rest: d }; } } // you fell off the road and there is no way up from here: first back to where it runs as low as you are
    if (back) { if (hypot(stage.x - from.x, stage.z - from.z) > 3 && !lost) return stage; back = false; stage = null; }
    if (beside) { if (lost) tried = true; else if (hypot(beside.x - from.x, beside.z - from.z) < 20) return null; beside = null; } // not worked out again at every step
    if (!stage || hypot(stage.x - from.x, stage.z - from.z) < 22 && abs(stage.y - from.y) < 4 || hypot(stage.x - from.x, stage.z - from.z) > STAGE * 2) { stage = plan(from, to); if (!stage) beside = { x: from.x, z: from.z }; } return stage;
  };
}

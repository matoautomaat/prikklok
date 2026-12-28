// CLOUD GARDEN: of something wide (a garden, a house, a row of rooms: lighter.js, in squares) also the squares that stand behind a wall are left out. unseen.js knows only whole things:
// one flowerpot in the window and the entire garden was worked out. Here a handful of squares of it is drawn by itself, last, and the graphics card says whether one dot got through.
//   const C = createCovered(gl)     C.begin(eye) once before each picture     C.end() after it: nobody may ask then
//   const l = C.of(thing, squares)  what we know of it     l.hidden(i, d) leave square i out, d: metres it is away     l.turn(i, d, inside) is it square i's turn: draw it with the others whose turn it is, between C.ask(l) and C.asked()
// A handful that is seen is asked again in halves, down to one square; a handful that is not seen twice running is left out, until you have moved a bit or a moment has passed: then all that is left out is asked in one go.
export const COVER = { handful: 8, a: 2, sure: 2, hide: 20, step: .6, rest: 45, calm: 3, most: 3, busy: 76, full: 85, brim: 88, ample: 115e3, turn: .99997, slip: .04 }; // handful: squares in the first question; a: questions in one picture (each is one drawing more); sure: no's before we believe it; hide: most pictures left out without asking; step: metres you may move meanwhile, for what is far away too: it is the door post beside you that it comes out from behind; rest: pictures before what was seen is asked again; calm: and so many times twice as long, as long as you stay where you are; most: questions of one thing on their way; turn: a square at the edge of the picture may show itself as you turn: so far (half a degree) what we know of it holds; slip: and so many metres, for a step aside does the same; busy, full: from so many drawings one question a picture, or one in three; brim, ample: with so many drawings and so few triangles a question costs more than it brings

// pure: the memory of one thing with `n` squares
export function memory(n) {
  const gone = new Uint8Array(n), at = new Int32Array(n).fill(-999), X = new Float32Array(n * 3), D = new Float32Array(n * 3), edge = new Uint8Array(n), calm = new Uint8Array(n), queue = []; let now = 0, ex = 0, ey = 0, ez = 0, dx = 0, dy = 0, dz = 1, group = null, out = 0, next = 0;
  const note = (i, q) => { X[i * 3] = q.x; X[i * 3 + 1] = q.y; X[i * 3 + 2] = q.z; D[i * 3] = q.dx; D[i * 3 + 1] = q.dy; D[i * 3 + 2] = q.dz; if (q.edge) edge[i] |= 2; else edge[i] &= 1; }; // 2: a part of it lay outside the picture when we asked
  const moved = (i, k = 1) => { if (edge[i] & 2 && D[i * 3] * dx + D[i * 3 + 1] * dy + D[i * 3 + 2] * dz < COVER.turn) return true; const x = X[i * 3] - ex, y = X[i * 3 + 1] - ey, z = X[i * 3 + 2] - ez, r = edge[i] & 2 ? COVER.slip : COVER.step * k; return x * x + y * y + z * z > r * r; };
  const rested = i => gone[i] === 0 && now - at[i] >= COVER.rest * (calm[i] && !moved(i) ? 1 << calm[i] : 1);
  const me = {
    n, get asking() { return group; }, get left() { return out; }, get blind() { return !!group?.blind; }, /* from the very spot where they were hidden: then without colour and as coarse as it gets */ gone, edge, // edge: 1 it is not wholly in the picture
    part(i, is) { edge[i] = edge[i] & 2 | (is ? 1 : 0); }, // does a part of it lie outside the picture. What was noted when we asked stays
    aim(x, y, z) { dx = x; dy = y; dz = z; }, // where the lens looks
    // has it something to ask now? What was seen from this very spot is asked less and less often: else what stands near keeps all the questions for itself
    wants(picture, x, y, z, inView) { now = picture; ex = x; ey = y; ez = z; return queue.length > 0 || inView.some(i => gone[i] === 1 && (moved(i) || now - at[i] >= COVER.hide)) || now >= next && inView.some(rested); },
    // before its squares are looked at. may: is there room for a question in this picture. inView: the squares in the picture, dist: how far
    plan(picture, x, y, z, may, inView, dist) {
      now = picture; ex = x; ey = y; ez = z; group = null; if (!may) return;
      const old = inView.filter(i => gone[i] === 1 && (moved(i) || now - at[i] >= COVER.hide)).slice(0, COVER.handful * 2); if (old.length) { group = { l: old, no: COVER.sure, blind: old.every(i => !moved(i)) }; for (const i of old) gone[i] = moved(i) ? 3 : 2; return; } // on its way: 2 left out meanwhile, 3 you have moved and it may be in sight: drawn until we know
      while (queue.length) { const q = queue.shift(); q.l = q.l.filter(i => gone[i] === 0 && inView.includes(i)); if (q.l.length) { group = q; return; } }
      if (now < next) return; const l = inView.filter(rested); if (!l.length) return; next = now + 6; for (let i = 0; i < l.length; i += COVER.handful) queue.push({ l: l.slice(i, i + COVER.handful), no: 0 }); group = queue.shift();
    },
    hidden(i) { return gone[i] !== 0 && gone[i] !== 3 && !(group && group.l.includes(i)) && now - at[i] < COVER.hide * 2 && !moved(i, 2); }, // a question may be late: twice the room, and then it is simply drawn
    turn: i => !!group && group.l.includes(i),
    sent() { const q = group; group = null; if (q) { q.x = ex; q.y = ey; q.z = ez; q.dx = dx; q.dy = dy; q.dz = dz; q.edge = q.l.some(i => edge[i] & 1); q.t = now; } return q; },
    answer(q, seen) {
      if (seen) { for (const i of q.l) { calm[i] = moved(i) ? 0 : Math.min(COVER.calm, calm[i] + 1); gone[i] = 0; at[i] = q.t; note(i, q); } if (q.l.length > 1) { const h = q.l.length >> 1; queue.push({ l: q.l.slice(0, h), no: 0 }, { l: q.l.slice(h), no: 0 }); } }
      else if (q.no + 1 >= COVER.sure) for (const i of q.l) { gone[i] = 1; calm[i] = 0; at[i] = q.t; note(i, q); }
      else queue.unshift({ l: q.l, no: q.no + 1 });
      out = 0; for (let i = 0; i < n; i++) if (gone[i]) out++;
    },
  }; return me;
}

// what is drawn now leaves no trace, it is only counted. With a material: as that wants it again. three.js keeps its own notes of both and notices nothing, so always give them back in the same drawing
export const shut = (gl, m = null) => { const c = !!m && m.colorWrite !== false; gl.colorMask?.(c, c, c, c); gl.depthMask?.(!!m && m.depthWrite !== false); };

export function createCovered(gl) {
  const ANY = gl.ANY_SAMPLES_PASSED_CONSERVATIVE, all = new WeakMap(), way = [], free = [], want = new Map(), first = new Set(); let n = 0, calls = 0, room = 0, light = false, x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 1;
  return {
    begin(eye, dir = null) { n++; if (dir) { vx = dir.x; vy = dir.y; vz = dir.z; } room = calls > COVER.brim && light ? 0 : calls > COVER.full ? (n % 3 ? 0 : 1) : calls > COVER.busy ? 1 : COVER.a; x = eye.x; y = eye.y; z = eye.z; let k = 0; for (const a of way) { if (!gl.getQueryParameter(a.q, gl.QUERY_RESULT_AVAILABLE)) { way[k++] = a; continue; } const seen = !!gl.getQueryParameter(a.q, gl.QUERY_RESULT); free.push(a.q); a.m.way--; a.m.answer(a.g, seen); } way.length = k; first.clear(); for (const m of [...want.keys()].sort((a, b) => a.last - b.last).slice(0, room)) first.add(m); for (const [m, t] of want) if (n - t > 3) want.delete(m); },
    end(drawn = 0, tris = 0) { room = 0; if (drawn) { calls = drawn; light = tris < COVER.ample; } }, // drawn: how many drawings this picture was, and triangles
    of(o, cuts) { let m = all.get(o); if (!m || m.cuts !== cuts) { all.set(o, m = memory(cuts.length)); m.cuts = cuts; m.way = 0; m.last = 0; m.inView = []; m.dist = new Float32Array(cuts.length); } return m; }, // another list: it was made anew
    plan(m, worth) { m.aim(vx, vy, vz); const may = worth && m.way < COVER.most && m.wants(n, x, y, z, m.inView); if (may) want.set(m, n); else want.delete(m); /* whoever waited longest goes first; a place that is left is for who comes by */ const mine = first.delete(m); m.plan(n, x, y, z, may && room > 0 && (mine || room > first.size), m.inView, m.dist); if (m.asking) { room--; m.last = n; } },
    ask(m) { const q = free.pop() || gl.createQuery(); way.push({ q, m, g: m.sent() }); m.way++; gl.beginQuery(ANY, q); },
    asked() { gl.endQuery(ANY); },
    dispose() { for (const a of way) gl.deleteQuery(a.q); for (const q of free) gl.deleteQuery(q); way.length = free.length = 0; },
  };
}

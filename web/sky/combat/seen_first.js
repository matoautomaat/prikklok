// Nobody fights what is not drawn yet. Just after the first picture the graphics card still has a long row to make ready (look.js, waits);
// an animal near you used to stand at the end of it, behind the houses. Who is near you goes first, and a fight waits for the one it begins with.
//   const seen = createSeen({ look, clock })
//   seen.step(bodies)   ten times a second: the bodies near you, the nearest first        seen.shown(body)   it is drawn (or it takes too long: see LONG)
//   seen.dispose()
export const LONG = 6000, MOST = 5; // ms after which a fight begins all the same; so many go before the scenery
export function createSeen({ look, clock = () => performance.now() }) {
  const row = new Map(), waits = B => !!(B?.root && look?.isWaiting?.(B.root)); // body -> { since, first }: what stood there before us
  const drop = (B, q) => { row.delete(B); if (q.set !== B.root.userData.first) return; /* a fight has taken it over */ if (q.first === undefined) delete B.root.userData.first; else B.root.userData.first = q.first; };
  const add = B => { let q = row.get(B); if (!q) row.set(B, q = { since: clock(), first: B.root.userData.first, set: undefined }); return q; };
  return {
    step(bodies) {
      const l = bodies.filter(waits).slice(0, MOST);
      for (const [B, q] of row) if (!l.includes(B)) drop(B, q);
      l.forEach((B, i) => { const q = add(B); B.root.userData.first = q.set = 1.9 - i * .1; }); // you (1) stand already; whoever a fight itself asks for (2) goes first
    },
    shown(B) { if (!waits(B)) return true; return clock() - add(B).since > LONG; },
    dispose() { for (const [B, q] of row) drop(B, q); },
  };
}

// Do the pictures come evenly? A fight used to wait 4.5 s after the world stood there, because one while everything was still being built was too much
// for a phone. The building stops now as soon as a fight is on, so an even row of pictures is enough; 3 s is the longest wait (main.js).
//   const S = createSteady(); S.step() every picture; S.on: the last SPAN was even, no picture much longer than the others. Once on, it stays on.
export const SPAN = 450, LEAST = 6;
export function createSteady(clock = () => performance.now()) {
  let last = null, on = false; const row = [];
  return {
    get on() { return on; },
    step() {
      if (on) return true; const t = clock(); if (last !== null) row.push(t - last); last = t; let sum = 0; for (const d of row) sum += d; while (row.length > LEAST && sum - row[0] >= SPAN) sum -= row.shift();
      if (row.length < LEAST || sum < SPAN) return false; const usual = [...row].sort((a, b) => a - b)[(row.length - 1) >> 1]; return on = Math.max(...row) <= Math.max(60, usual * 1.8);
    },
  };
}

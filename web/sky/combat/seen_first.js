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

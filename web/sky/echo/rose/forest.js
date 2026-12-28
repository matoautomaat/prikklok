// WOLKENTUIN, the Hundred-Year Night, a part: THE AWAKE FOREST. Owner: the forest session. The look itself stands in ../awake/ and hangs in the haunted land (../haunt.js); here is only its dial.
//   create(K) -> { setAwake(k, from), k, ready, update(dt), dispose() }
//   setAwake(0..1): 0 the haunted dusk, 1 the summer morning. It may be called in every picture, up and down, and from any value to any other
//   from (may be left out): { x, z }, then the garden wakes up in a ring that runs out from that place, and goes to sleep the same way. Film 2: K.places.pond
//   ready: true once the land is there to be shown; until then the wish is kept and given to it as soon as it comes
//   dispose() gives the land back exactly as it was
export function create(K) {
  let k = 0, from = null, given = null, gone = false; const land = () => (gone ? null : K.X.parts?.resto), give = () => { const L = land(); if (!L?.setAwake || given === L) return; given = L; L.setAwake(k, from); };
  return {
    get k() { return k; }, get ready() { return !!land()?.awakeReady; },
    setAwake(v, at = null) { v = Math.max(0, Math.min(1, +v || 0)); if (gone || v === k && at?.x === from?.x && at?.z === from?.z) return; k = v; from = at ? { x: at.x, z: at.z } : null; given = null; give(); },
    update() { give(); }, dispose() { if (gone) return; K.X.parts?.resto?.setAwake?.(0); k = 0; gone = true; },
  };
}

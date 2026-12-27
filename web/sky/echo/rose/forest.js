// WOLKENTUIN, the Hundred-Year Night, a part: THE AWAKE FOREST. Owner: the forest session. This is a plain stand-in.
//   create(K) -> { setAwake(k), k, update(dt), dispose(), ready? }
//   setAwake(0..1): 0 the haunted dusk, 1 the summer morning. It may be called in every picture, up and down, and from any value to any other; film 2 drives it, afterwards the conductor does (1 all day, softly down in the last ten minutes)
//   ready: true once everything may be shown (left out: at once). Until then the conductor keeps 0
//   dispose() must give the land back exactly as it was
export function create(K) {
  let k = 0;
  return { stub: true, get k() { return k; }, setAwake(v) { k = v; }, update() { }, dispose() { k = 0; } };
}

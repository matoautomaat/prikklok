// PLAIN (rt_plain.js): an ordinary monster strikes normally first and its red abilities wait. For a test that is about a red one: ready at once.
// slot: only that one of the two.
export const ripe = (F, slot = -1) => {
  F.redAt = -99;
  for (const e of F.enemies) { e.strikes = 1; e.redAt = -99; e.cools = [0, 1].map(i => slot < 0 || i === slot ? 0 : 1e9); }
  return F;
};

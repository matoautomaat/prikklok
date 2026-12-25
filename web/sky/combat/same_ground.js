// A fight is played twice: on the phone, and again on the service from the controls alone. Both must stand on the same ground.
// But the game puts things in the world that the service has never heard of (C.more: the stones and shells of a visitor's home, the tables of
// the village, the boat). Bump into one of those in a fight and the service sees you walk on: it no longer agrees that you won.
// So as long as a fight lasts they are not there, for your feet and for what you see through. You may walk through a shell; the win stays yours.
// Some things never came through C.more (the stones that sing, the giant that walks by, what you put in your own garden): those stand only in the
// lists of C.near. So in a fight C.near answers with nothing but what the course itself was made of, whoever wrapped it.
//   sameGround(C)      once, before anything uses C.more -> C
//   C.apart(true)      from the first step of a fight;  C.apart(false)  when it is over
export function sameGround(C) {
  const more = C.more, late = C.late, guests = new Set(), hid = new Set(); let own = 0, apart = false; if (!more || C.apart) return C;
  const known = new Set(C.solids), sieve = new Map(); let near = C.near, clean = null;
  const sift = l => { let m = sieve.get(l); if (!m || m.n !== l.length) sieve.set(l, m = { n: l.length, l: l.every(s => known.has(s)) ? l : l.filter(s => known.has(s)) }); return m.l; };
  Object.defineProperty(C, 'near', { configurable: true, enumerable: true, get: () => clean || near, set(f) { near = f; if (apart) clean = only(f); } });
  const only = f => (x, z) => apart ? sift(f(x, z)) : f(x, z); // looks each time: somebody may keep this one for after the fight
  C.more = o => {
    const s = more(o); if (own) { known.add(s); return s; } // C.late: the service calls that one too
    const away = s.away; guests.add(s); if (apart) { s.gone = true; hid.add(s); } s.away = () => { guests.delete(s); hid.delete(s); away(); }; return s;
  };
  if (late) C.late = () => { own++; try { return late(); } finally { own--; } };
  C.apart = on => { if (on === apart) return; apart = on; sieve.clear(); clean = on ? only(near) : null; if (on) { for (const s of guests) if (!s.gone) { s.gone = true; hid.add(s); } } else { for (const s of hid) s.gone = false; hid.clear(); } };
  return C;
}

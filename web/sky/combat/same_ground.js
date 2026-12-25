// A fight is played twice: on the phone, and again on the service from the controls alone. Both must stand on the same ground.
// But the game puts things in the world that the service has never heard of (C.more: the stones and shells of a visitor's home, the tables of
// the village). Bump into one of those in a fight and the service sees you walk on: it no longer agrees that you won.
// So as long as a fight lasts they are not there, for your feet and for what you see through. You may walk through a shell; the win stays yours.
// Some parts put things in the world without C.more: your own furniture on the camp isle (nav.solid), the singing stones and the great sky creature
// (echo/wonders.js). Those are looked for when a fight begins: whatever is not from the course itself is a guest.
// Some things never came through C.more (the stones that sing, the giant that walks by, what you put in your own garden): those stand only in the
// lists of C.near. So in a fight C.near answers with nothing but what the course itself was made of, whoever wrapped it.
//   sameGround(C)      once, before anything uses C.more -> C
//   C.known(f)         what f puts in the world stays there in a fight: the service has it as well
//   C.apart(true)      from the first step of a fight;  C.apart(false)  when it is over
export function sameGround(C) {
  const more = C.more, late = C.late, guests = new Set(), hid = new Set(), known = new Set(C.solids); let own = 0, apart = false; if (!more || C.apart) return C;
  const sieve = new Map(); let near = C.near, clean = null;
  const sift = l => { let m = sieve.get(l); if (!m || m.n !== l.length) sieve.set(l, m = { n: l.length, l: l.every(s => known.has(s)) ? l : l.filter(s => known.has(s)) }); return m.l; };
  Object.defineProperty(C, 'near', { configurable: true, enumerable: true, get: () => clean || near, set(f) { near = f; if (apart) clean = only(f); } });
  const only = f => (x, z) => apart ? sift(f(x, z)) : f(x, z); // looks each time: somebody may keep this one for after the fight
  C.more = o => {
    const s = more(o); if (own) { known.add(s); return s; } // C.late: the service calls that one too
    const away = s.away; guests.add(s); if (apart) { s.gone = true; hid.add(s); } s.away = () => { guests.delete(s); hid.delete(s); away(); }; return s;
  };
  if (late) C.late = () => { own++; try { return late(); } finally { own--; } };
  C.known = f => { own++; try { return f(); } finally { own--; sieve.clear(); } }; // what the service puts there too: the harbour (places/wharf.js)
  const hide = l => { for (const s of l) if (!known.has(s) && !s.gone) { s.gone = true; hid.add(s); } };
  function strangers() { // every cell of the grid of the course (kit.js: 6 m), as the game asks for it now
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const s of known) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z); }
    const seen = new Set(); for (let x = Math.floor(x0 / 6) * 6 - 21; x < x1 + 24; x += 6) for (let z = Math.floor(z0 / 6) * 6 - 21; z < z1 + 24; z += 6) { const l = near(x, z); if (!seen.has(l)) { seen.add(l); hide(l); } }
    hide(C.movers || []);
  }
  C.apart = on => { if (on === apart) return; apart = on; sieve.clear(); clean = on ? only(near) : null; if (on) { hide(guests); strangers(); } else { for (const s of hid) s.gone = false; hid.clear(); } };
  return C;
}

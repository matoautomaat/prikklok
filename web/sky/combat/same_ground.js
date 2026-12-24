// A fight is played twice: on the phone, and again on the service from the controls alone. Both must stand on the same ground.
// But the game puts things in the world that the service has never heard of (C.more: the stones and shells of a visitor's home, the tables of
// the village). Bump into one of those in a fight and the service sees you walk on: it no longer agrees that you won.
// So as long as a fight lasts they are not there, for your feet and for what you see through. You may walk through a shell; the win stays yours.
//   sameGround(C)      once, before anything uses C.more -> C
//   C.known(f)         what f puts in the world stays there in a fight: the service has it as well
//   C.apart(true)      from the first step of a fight;  C.apart(false)  when it is over
export function sameGround(C) {
  const more = C.more, late = C.late, guests = new Set(), hid = new Set(); let own = 0, apart = false; if (!more || C.apart) return C;
  C.more = o => {
    const s = more(o); if (own) return s; // C.late: the service calls that one too
    const away = s.away; guests.add(s); if (apart) { s.gone = true; hid.add(s); } s.away = () => { guests.delete(s); hid.delete(s); away(); }; return s;
  };
  if (late) C.late = () => { own++; try { return late(); } finally { own--; } };
  C.known = f => { own++; try { return f(); } finally { own--; } }; // what the service puts there too: the harbour (places/wharf.js)
  C.apart = on => { if (on === apart) return; apart = on; if (on) { for (const s of guests) if (!s.gone) { s.gone = true; hid.add(s); } } else { for (const s of hid) s.gone = false; hid.clear(); } };
  return C;
}

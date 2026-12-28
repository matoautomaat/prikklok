// WOLKENTUIN, the long road to Ashyoke: the rocks you push and the gates they open. Pure, no picture (tests/sky/cow_road.test.mjs). Ground: places/peak_road.js.
//   const R = createRocks(C.cow, { WITH })      R.update(dt, me, { stick, others, pet })     R.open(gate), R.home(gate)     R.done -> [gate, gate]
//     me, others: { x, y, z } (me also .ground);  stick: { x, z } where your thumb goes;  pet: true once you gave your animal the sign
//     R.heard: what happened since the last time, [{ k: 'move' | 'stop' | 'mouth' | 'open' | 'block' | 'side' | 'home', rock?, gate? }]
// Alone: three rocks, each in its own groove, forward and back. One that lies in its mouth stays there. Nobody can get it stuck, for a rock only ever stands in the way of one
// that has to come after it. Walk away without finishing and after a while they stand where they stood.
// Two: a rock goes no further than AHEAD of the other one, and rolls back when nobody pushes. How far the other one's rock is, is where he stands behind it: every phone
// already says that, so there is no word more on the line, and who drops out just lets go. Both at the end within HOLD seconds: the gate opens, for each on his own phone.
export const WITH = 'pet';    // THE SWITCH, the owner decides: 'pet' = a friend, or your own animal when nobody is there. 'friend' = only with a friend
export const PUSH = 1.8, SLOW = 1.15, AHEAD = .45, BACK = .16, HOLD = 3, HALF = 1.15, YOU = .42, REST = 45, CLING = 2.6; // m/s, m/s for the animal, share, share a second, s, m, m, s nobody near and they go home, m/s to the middle
const { abs, min, max, sign, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const placeOf = r => ({ x: r.x + (r.ax === 'x' ? r.at : 0), z: r.z + (r.ax === 'z' ? r.at : 0) });
export const behind = (r, far = 0) => { const q = placeOf(r), d = -sign(r.to) * (HALF + YOU + far); return r.ax === 'x' ? { x: q.x + d, z: q.z } : { x: q.x, z: q.z + d }; }; // where you stand to push it on
// which way somebody at q leans on rock r: 1 = on towards the mouth, -1 = back, 0 = not
export function leans(r, q, stick) {
  if (!(q.y < 1.2 && q.y > -.6) || !stick) return 0; const c = placeOf(r), [a, b, s, w] = r.ax === 'x' ? [q.x - c.x, q.z - c.z, stick.x, stick.z] : [q.z - c.z, q.x - c.x, stick.z, stick.x];
  if (abs(b) > HALF + .1 || abs(a) > HALF + YOU + .22 || abs(a) < HALF - .1 || abs(s) < .35 || abs(s) < abs(w) * .8 || sign(s) === sign(a)) return 0; return sign(s) * sign(r.to);
}
// somebody leans on it from its side: across the groove it never goes, and that has to be felt
export const across = (r, q, stick) => !!stick && !leans(r, q, stick) && !!leans({ ...placeOf(r), at: 0, ax: r.ax === 'x' ? 'z' : 'x', to: 1 }, q, stick);
const hits = (a, b, at) => { const p = placeOf({ ...a, at }), q = placeOf(b), g = 2 * HALF + .04; return abs(p.x - q.x) < g && abs(p.z - q.z) < g; };
export function createRocks(cow, { WITH: how = WITH } = {}) {
  const { rocks, gates } = cow, done = gates.map(() => false), heard = [], solo = rocks.filter(r => !r.duo), duo = rocks.filter(r => r.duo), near = [0, 0]; let T = 0, last = -99, side = -99, pal = null, home = false, hand = null;
  for (const r of rocks) Object.assign(r, { at: 0, on: 0, lock: false, end: -99, was: 0, still: 9 }); for (const g of gates) g.s.gone = false;
  const news = (k, o) => heard.push({ k, ...o }), len = r => abs(r.to), share = r => abs(r.at) / len(r);
  function open(i, quiet) { if (done[i]) return; done[i] = true; gates[i].s.gone = true; for (const r of rocks) if (r.gate === i) { r.at = r.to; r.lock = true; r.on = 0; } if (!quiet) news('open', { gate: i }); }
  function go(r, d) { // d: metres, on or back; as far as nothing lies in the way
    const s = sign(r.to), to = s * clamp(abs(r.at) + d, 0, len(r)); if (to === r.at) return false; for (const q of rocks) if (q !== r && q.gate === r.gate && hits(r, q, to) && !hits(r, q, r.at)) { if (r.still > .5) news('block', { rock: r }); r.still = 0; return false; } r.at = to; return true;
  }
  return {
    rocks, done, heard, share, open, get pet() { return pal; }, get push() { return hand; }, get how() { return how; },
    home(i) { for (const r of rocks) if (r.gate === i && !done[i]) { r.at = 0; r.lock = false; } },
    update(dt, me, { stick, others = [], pet = false } = {}) {
      T += dt; const mine = !done[1] || !done[0] ? rocks.find(r => !r.lock && !done[r.gate] && leans(r, me, stick)) : null, way = mine ? leans(mine, me, stick) : 0; hand = mine && way > 0 ? (mine.ax === 'x' ? sign(mine.to) * Math.PI / 2 : mine.to > 0 ? 0 : Math.PI) : null; /* which way you push: for the lens */ if (mine) { const c = placeOf(mine), b = mine.ax === 'x' ? 'z' : 'x', w = stick[b] || 0, k = CLING * dt * (abs(w) > .8 ? 0 : 1); me[b] += clamp(c[b] - me[b], -k, k); if (k && 'vx' in me) me['v' + b] = 0; } // a thumb is never straight: while you push you stay behind the middle of it
      if (!mine && T - side > 1.4) { const r = rocks.find(r => !r.lock && !done[r.gate] && across(r, me, stick)); if (r) { side = T; news('side', { rock: r }); } }
      for (const r of rocks) { r.still += dt; r.on = 0; }
      gates.forEach((g, i) => { if (done[i]) return; const all = [me, ...others], q = i ? cow.hall : cow.court; if (all.some(o => hypot(o.x - q.x, o.z - q.z) < 26)) near[i] = T; else if (T - near[i] > REST && rocks.some(r => r.gate === i && r.at)) { this.home(i); news('home', { gate: i }); } });
      // ---- alone
      if (!done[0]) {
        if (mine && !mine.duo) { if (go(mine, way * PUSH * dt)) mine.on = way; if (mine.at === mine.to) { mine.lock = true; mine.on = 0; news('mouth', { rock: mine }); if (solo.every(r => r.lock)) open(0); } }
      }
      // ---- two
      if (!done[1] && duo.length) {
        const own = mine?.duo ? mine : null; pal = null; let friend = false;
        for (const r of duo) {
          let speed = r === own && way > 0 ? PUSH : 0, who = null; if (r !== own) for (const [i, o] of others.entries()) { // somebody else behind it: it lies as far as he stands
            const b = behind(r), [d, e] = r.ax === 'x' ? [(o.x - b.x) * sign(r.to), o.z - b.z] : [(o.z - b.z) * sign(r.to), o.x - b.x]; if (abs(e) < HALF + .2 && d > -.5 && (d < 1.6 || r.who === (o.id ?? i)) && abs(o.y) < 1.2) { friend = true; who = o.id ?? i; if (d > -.12) speed = max(speed, min(PUSH * max(1.6, d * 2), max(d, 0) * 12)); r.hold = T; } // who: once he pushes it he may be far ahead of it here, after a hole in the line: then the rock comes after him
          }
          r.who = who;
          r.want = speed;
        }
        if (how === 'pet' && pet && !friend) { const r = duo.find(q => q !== (own || pal_(duo, me))); pal = r; if (r) { const o = duo.find(q => q !== r); r.want = share(r) < share(o) + .3 ? SLOW : 0; r.hold = T; } }
        for (const r of duo) {
          const o = duo.find(q => q !== r), most = r.who != null ? 1 /* his own phone knew how far it may go */ : min(1, share(o) + AHEAD), k = share(r); if (r === own && way > 0) r.hold = T;
          let to = k; if (r.want > 0) to = k + r.want * dt / len(r); else if (r === own && way < 0) to = k - PUSH * dt / len(r); else if (!(T - (r.hold ?? -9) < .5)) to = k - BACK * dt;
          if (to > most) { to = max(most, k - BACK * dt); if (r === own && r.still > .5 && most < 1) { news('block', { rock: r }); } r.still = 0; }
          to = clamp(to, 0, 1); r.on = to > k + 1e-6 ? 1 : to < k - 1e-6 ? -1 : 0; r.at = to * r.to || 0; if (to > .985) { if (T - r.end > HOLD) news('mouth', { rock: r }); r.end = T; }
        }
        if (own && way > 0 && share(own) > .8) last = T; const g = gates[1]; if (duo.every(r => T - r.end < HOLD) || T - last < 8 && others.some(o => o.x < g.x - .8 && o.x > g.x - 14 && abs(o.z - g.z) < 6 && abs(o.y) < 2)) open(1); // or your friend is through already: his phone saw you both at the end
      }
      const moving = rocks.some(r => r.on); if (moving !== home) { home = moving; news(moving ? 'move' : 'stop', {}); }
    },
    free() { for (const g of gates) g.s.gone = true; },
  };
}
const pal_ = (l, me) => { const [a, b] = l.map(r => { const q = placeOf(r); return hypot(me.x - q.x, me.z - q.z); }); return a < b ? l[0] : l[1]; }; // the one you stand at
// You ask your animal for something while it cannot come yet: the wish stays a few seconds and is tried again, instead of a button that does nothing. send() says whether it went.
export function createCall(send, most = 6) {
  let left = 0; return { get waits() { return left > 0; }, ask() { left = send() ? 0 : most; }, update(dt, may) { if (!(left > 0)) return; if (!may) { left = 0; return; } left -= dt; if (send()) left = 0; } };
}

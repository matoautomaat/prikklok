// WOLKENTUIN, the dark mountain: THE RIDE in the chain lift beside the long road. You stand in the bowl, the chains take it up and out over the lava, a cloud, and it comes down at the other
// end. Three and a half seconds; whoever pulls the stick or jumps is there at once. Page only: no rule, no save and no friend knows about it.
//   const L = createLiftRide({ p, lift, hop, play })      hop(q): there on a cloud, a promise (echo/peak.js: ride)
//   L.mates([{ x, y, z }]) every picture: a friend who rides takes the bowl along on your screen too
//   L.go('up' | 'down')      L.hands(r) every step while L.on      L.pose(at) every picture      L.stop()      L.bowls: where the two bowls hang now (peak_road_look.js draws them)
const { min, max, hypot, sin, PI } = Math, ease = k => k * k * (3 - 2 * k), DT = 1 / 60;
export const RIDE = { up: 1.7, down: 1.8, high: 6.2, edge: .1, free: .45, far: 30 }; // seconds up, seconds down, how high, the bottom of the bowl, so long the thumb that pressed the button does not count, metres: more than this at once was the cloud
export const OUT = { low: [-7.5, -3], high: [1.5, 9.5] }; // which way out over the lava, from each end
const LOOK = .8; // back at the low plate the lens stands over the open floor, not behind the heaps of slag
const STAND = { name: 'bowl', look: 'stone', surf: null, gone: true /* only for the picture: the next step of the rules (sim.js) lets go of it */ }, LAST = 5; // no ride hangs in the air for longer than this, whatever happens to the cloud

// where the bowl hangs: k 0 on its plate, 1 out over the lava
export function hang(end, out, k) { const u = ease(max(0, min(1, k))), v = max(0, min(1, k * 1.45 - .45)); return { x: end.x + out[0] * v * v, y: (end.y || 0) + RIDE.high * u, z: end.z + out[1] * v * v }; }

// how far a friend is on his ride from this end: 0 he is not in the air there
export function along(end, out, m) { if (!(m.y - (end.y || 0) > .3) || hypot(m.x - end.x, m.z - end.z) > 14) return 0; let best = 0, d = 1.3; for (let k = .1; k <= 1.001; k += .05) { const q = hang(end, out, k), e = hypot(q.x - m.x, q.y + RIDE.edge - m.y, q.z - m.z); if (e < d) { d = e; best = k; } } return best; }

export function createLiftRide({ p, lift, hop, play }) {
  const bowls = { low: { x: lift.low.x, y: 0, z: lift.low.z, turn: 0 }, high: { x: lift.high.x, y: 0, z: lift.high.z, turn: 0 } }; let R = null, run = 0;
  const home = n => { const q = lift[n]; Object.assign(bowls[n], { x: q.x, y: q.y || 0, z: q.z, turn: 0 }); };
  const hold = (n, k) => { const q = hang(lift[n], OUT[n], k), b = bowls[n]; b.x = q.x; b.y = q.y; b.z = q.z; b.turn = .07 * sin(R.t * 2.1) * min(1, k * 3); const s = min(1, R.t / .3), inn = R.leg === 'up' ? 1 - ease(s) : 0; /* from where you stood to the middle */ p.x = q.x + R.dx * inn; p.y = q.y + (k > 0 ? RIDE.edge : 0); p.z = q.z + R.dz * inn; p.vx = p.vy = p.vz = 0; p.glide = false; };
  const land = () => { const n = R.to, q = lift[n], id = R.id; if (id !== run) return; home('low'); home('high'); p.x = q.x; p.y = q.y || 0; p.z = q.z; p.vx = p.vy = p.vz = 0; p.last = { x: q.x, y: q.y || 0, z: q.z }; R = null; play?.('land_stone', { vol: .5, pitch: .8 }); };
  const back = () => { const q = lift[R.from]; home('low'); home('high'); p.x = q.x; p.y = q.y || 0; p.z = q.z; p.vx = p.vy = p.vz = 0; R = null; }; // the cloud did not come: you stand where you were
  function cloud() { // the second half begins when the cloud goes
    R.leg = 'cloud'; R.since = 0; const mine = R, q = lift[R.to]; Promise.resolve(hop({ x: q.x, y: q.y || 0, z: q.z, yaw: R.to === 'low' ? LOOK : q.yaw })).catch(() => {}).then(() => { if (R !== mine) return; if (!mine.there && !there()) return back(); if (mine.skip) return land(); home(R.from); R.leg = 'down'; R.t = 0; play?.('hornleaf', { vol: .45, pitch: 1.25 }); hold(R.to, 1); });
  }
  const there = () => hypot(p.x - lift[R.to].x, p.z - lift[R.to].z) < RIDE.far;
  return {
    mates(l) { for (const n of ['low', 'high']) { if (R && n === (R.leg === 'up' || !R.there && R.leg === 'cloud' ? R.from : R.to)) continue; /* your own bowl */ home(n); const q = lift[n]; for (const m of l) { const k = along(q, OUT[n], m); if (k > 0) { Object.assign(bowls[n], { x: m.x, y: m.y - RIDE.edge, z: m.z }); break; } } } },
    bowls, get on() { return !!R; }, get leg() { return R?.leg || null; },
    go(way) { if (R) return false; const from = way === 'up' ? 'low' : 'high', q = lift[from]; R = { id: ++run, from, to: way === 'up' ? 'high' : 'low', leg: 'up', t: 0, since: 0, dx: p.x - q.x, dz: p.z - q.z, free: false, all: 0 }; play?.('hornleaf', { vol: .5, pitch: 1.1 }); return true; },
    hands(r = {}) {
      if (!R) return; R.t += DT; R.all += DT; const pull = hypot(r.x || 0, r.z || 0) > .35 || !!r.jump; if (!pull) R.free = true; const skip = pull && (R.free || R.all > 1.2) && R.all > RIDE.free;
      if (R.leg === 'up') { if (skip) { R.skip = true; return cloud(); } hold(R.from, R.t / RIDE.up); if (R.t >= RIDE.up) cloud(); }
      else if (R.leg === 'cloud') { if (there()) R.there = true; if (skip) R.skip = true; if (R.there) hold(R.to, R.skip ? 0 : 1); else hold(R.from, 1); if ((R.since += DT) > LAST) R.there ? land() : back(); }
      else if (skip || R.t >= RIDE.down) land(); else hold(R.to, 1 - R.t / RIDE.down);
    },
    pose(o) { if (R) p.ground = o.ground = STAND; }, // before the figure is drawn: it stands in the bowl, it does not fall
    stop() { if (R) there() ? land() : back(); },
  };
}

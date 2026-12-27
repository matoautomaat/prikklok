// WOLKENTUIN: the small life of the three men, seldom and without a word. Who leads them (the scene, the walk) stays the boss: this only chooses a move and where they look.
//   const L = createLife(P, 'orin')     once a picture, after P.set:   const o = L.tick(dt, { you, still, night, water, busy })
//     you: { x, y, z } your feet   still: you stand   night: it is dark and the sky is open   water: [x, y, z] the nearest water, or null   busy: he talks, is carried, sits, a fight: then nothing at all
//     o.wait: let him stand where he is for now (he looks at the water, picks something up)   o.yaw: which way he would like to turn, or null
//   Orin looks up at the stars when you stand still at night. Kael stops at water, also when you walk on; more than AWAY from you he comes along at once. Both look at you when you stand still, and away again.
//   Vesper tidies the hall: wipes, picks up; when you come near he looks up and stops.
export const EVERY = { stars: 75, water: 100, tidy: 14 }, AWAY = 7, SHORE = 4, NEAR = 3.2, LONG_ = { stars: 6.8, water: 7.6, dust: 4.7, gather: 5.1 };
const { hypot, atan2 } = Math;
export function createLife(P, id, { rand = Math.random } = {}) {
  let t = 0, stood = 0, doing = null, end = 0, next = EVERY[{ orin: 'stars', kael: 'water', vesperman: 'tidy' }[id]] * (0.15 + rand() * 0.25), turn = rand() < 0.5, yaw = null; const o = { wait: false, yaw: null, doing: null };
  const start = (m, every) => { doing = m; end = t + LONG_[m]; next = end + every * (1 + rand() * 0.8); P.look(null); P.play(m, { once: true, then: 'idle' }); };
  const stop = () => { if (!doing) return; doing = null; yaw = null; if (P.move in LONG_) P.play('idle'); };
  function tick(dt, { you, still = false, night = false, water = null, busy = false }) {
    t += dt; stood = still ? stood + dt : 0; const d = hypot(you.x - P.x, you.z - P.z); if (doing && t >= end) { doing = null; yaw = null; }
    if (busy) { if (doing) { doing = null; yaw = null; } o.wait = false; o.yaw = null; o.doing = null; return o; } // whoever made him busy has given him a move already
    if (id === 'orin') { if (doing && !still) stop(); else if (!doing && night && stood > 4 && d < AWAY && t > next) start('stars', EVERY.stars); }
    else if (id === 'kael') { if (doing && d > AWAY) stop(); else if (!doing && water && d < AWAY - 3 && t > next && hypot(water[0] - P.x, water[2] - P.z) < SHORE) { yaw = atan2(water[0] - P.x, water[2] - P.z); start('water', EVERY.water); } }
    else if (doing && d < NEAR && doing !== 'gather') stop(); else if (!doing && d > NEAR + 0.8 && t > next) { turn = !turn; start(turn ? 'gather' : 'dust', EVERY.tidy); }
    // where he looks: at you, a while, and away again, so that it is never a stare
    if (!doing) { const at = id === 'vesperman' ? d < NEAR + 0.8 : stood > 1.2 && d < AWAY; if (at && t % 9 < 5) P.look(you.x, you.y + 1.5, you.z); else P.look(null); }
    o.wait = !!doing; o.yaw = yaw; o.doing = doing; return o;
  }
  return { tick, stop };
}

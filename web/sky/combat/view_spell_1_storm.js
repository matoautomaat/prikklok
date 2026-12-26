// 1 Elektroschok: a white thread with a blue edge, tied to the palm. Its bends stay between two beats and break into new
// ones on a beat, and on every beat a tall bolt comes down on the first of the row (how it opens on the ground: spell_burst.js). On the animal it runs on over the shoulders. Rank: one body more, one fork more, a thicker thread.
import { noise, smooth, clamp } from './spell_kit.js';
import { createBurst } from './spell_burst.js';
const { sin, cos, min, max, PI } = Math, BLUE = 0x5a35f0, SKY = 0xb7a2ff, WHITE = 0xffffff;
export default kit => {
  const { V } = kit, a = V(), b = V(), c = V(), d = V(), u = V(), v = V(), path = Array.from({ length: 40 }, V), fork = Array.from({ length: 6 }, V), ends = Array.from({ length: 6 }, V);
  const show = createBurst(kit), sky = V(), foot = V(); let opened = 9, chain = [], beat = 0, since = 9, live = false, loose = 0, rank = 1;
  // Bends of one thread: big ones in the middle, sharp, the same until the next beat.
  function bends(out, n, A, B, seed, wild) {
    d.copy(B).sub(A); const l = d.length() || 1; u.set(-d.z, 0, d.x).normalize(); if (u.lengthSq() < .1) u.set(1, 0, 0); v.copy(d).cross(u).normalize();
    const amp = min(.5, .1 + l * .075) * wild, K = max(2, Math.round(l * .85) + 1), at = (i, m) => (noise(seed * 1.3 + i * m) - .5) * 2; // a few large bends, and in them many small ones
    for (let i = 0; i < n; i++) { const k = i / (n - 1), e = min(1, min(k, 1 - k) * 6), q = k * K, j = Math.floor(q), f = q - j, creep = sin(kit.age * 21 + i * 1.7) * .035, fine = (i % 2 ? 1 : -1) * .1 * (.3 + noise(seed + i * 3.1));
      const s = (at(j, 7.1) * (1 - f) + at(j + 1, 7.1) * f) * amp + fine * wild + creep, w = (at(j, 4.7) * (1 - f) + at(j + 1, 4.7) * f) * amp + at(i, 2.9) * .07 * wild - creep; out[i].copy(A).addScaledVector(d, k).addScaledVector(u, s * e).addScaledVector(v, w * e); }
  }
  function thread(out, n, w, k) { // from outside to the heart
    if (!kit.low) kit.style(BLUE, BLUE, .3 * k, .7).ribbon('line', out, n, () => w * 6);
    kit.style(BLUE, SKY, .95 * k, .35).ribbon('line', out, n, x => w * (2.6 - .6 * x)); kit.style(SKY, WHITE, k, .5).ribbon('line', out, n, x => w * (1.3 - .35 * x));
  }
  function branch(from, to, seed, w, k) { bends(fork, 5, from, to, seed, 1.5); kit.style(BLUE, SKY, .85 * k, .35).ribbon('line', fork, 5, x => w * 1.7 * (1 - x * .75)); kit.style(WHITE, WHITE, k, .5).ribbon('line', fork, 5, x => w * .62 * (1 - x * .8)); }
  return {
    ids: [1],
    event(ev, F) {
      rank = ev.rank;
      if (ev.stage === 'wind') { chain = []; live = true; loose = 0; since = 9; beat = 0; }
      if (ev.stage === 'pulse') { chain = ev.targets.map(kit.byId).filter(Boolean); beat = ev.n + ev.rank * 40; since = 0; live = true; const first = chain[0], art = kit.art;
        if (first && art) { const r = min(1.9, .75 + kit.broad(first)) * (1 + (rank - 1) * .08); foot.set(first.x, kit.ground(first.x, first.z, first.y || 0), first.z); if (opened > .75) { opened = 0; show.open(1, foot, r, { h: 0, bits: 0, life: 1.1 }); } else art.ground('shock', foot, r * .8, 'lightning', .22); art.column(foot, r * .42, 1.9, 'lightning', .14); art.burst('lightning', a.copy(foot).setY(foot.y + .25), { n: 5, r: .3, size: 1.5 }); }
        for (const e of chain) show.mark(1, e, .42);
        for (const e of chain) { kit.chest(a, e); for (let i = 0; i < (kit.low ? 3 : 6); i++) { const h = Math.random() * 6.3; kit.fly({ cell: 'dot', at: a, v: b.set(sin(h) * 2.6, 1 + Math.random() * 2.4, cos(h) * 2.6), life: .22 + Math.random() * .2, size: .055, edge: SKY, core: WHITE, add: .5, g: 9, long: .05 }); } } }
      if (ev.stage === 'end' || ev.stage === 'break') { if (live && chain.length) loose = .12; live = false; }
    },
    step(F, dt, H) {
      since += dt; opened += dt; show.step(dt); const A = H.action, on = live && (!!H.storm || A?.skill === 1); if (live && !on) { live = false; if (chain.length) loose = .12; }
      if (!on && loose <= 0) return; const k = on ? 1 : loose / .12; if (!on) loose -= dt;
      kit.palm(a); if (on && !H.storm && A) kit.art?.gather(a, 'lightning', clamp(A.t / max(.05, A.contact || .2))); const crack = max(0, 1 - since / .1), bolt = max(0, 1 - max(0, since - .06) / .17), // every bolt is one of a row: it strikes and is gone
         size = 1 + (rank - 1) * .16, beatK = .72 + .28 * crack;
      // the knot in the hand, and light on the sleeve and the ground
      kit.light(0x8a6cff, (.75 + .5 * crack) * k, a, 0);
      kit.style(BLUE, SKY, .4 * k, .6).board('glow', a, (.5 + .25 * crack) * size); kit.style(BLUE, WHITE, .95 * k, .4).board('star', a, (.5 + .26 * crack) * size, undefined, beat * 1.3 + Math.floor(kit.age * 20));
      kit.style(BLUE, SKY, (.2 + .14 * crack) * k, .5).flat('glow', kit.p.x, kit.p.y, kit.p.z, 1.3);
      for (let i = 0; i < (kit.low ? 2 : 3); i++) { const h = Math.floor(kit.age * 24) * 1.7 + i * 2.1; b.set(a.x + sin(h) * .24, a.y + cos(h * 1.3) * .24, a.z + cos(h) * .24); branch(a, b, h, .035, k); }
      if (!chain.length) return;
      let from = a;
      for (let i = 0; i < chain.length; i++) {
        const e = chain[i], end = ends[i]; if (e.hp > 0 || since < .25) kit.chest(end, e); else continue;
        const w = (i ? .07 : .11) * size * beatK, l = from.distanceTo(end), n = max(7, min(38, Math.round(l * 3.4) + 5)), wild = i ? 1.25 : 1;
        bends(path, n, from, end, beat * 7.7 + i * 31, wild);
        if (!on) for (let j = 0; j < n; j++) path[j].y += (1 - k) * .25 * sin(j * 1.9); // nothing holds it any more
        if (bolt <= .02) { from = end; continue; } thread(path, n, w * (.5 + .5 * bolt), k * bolt);
        for (let j = 0, m = rank + (kit.low ? 0 : 1) - i; j < m; j++) { const q = path[1 + Math.floor(noise(beat + j * 7 + i) * (n - 3))], h = noise(beat * 3 + j + i) * 6.3, r = .35 + .3 * noise(beat + j * 3); b.set(q.x + sin(h) * r, q.y + (noise(beat + j) - .3) * .7, q.z + cos(h) * r); branch(q, b, beat + j * 5, w * .62, k * bolt * (.55 + .45 * crack)); }
        if (!i && bolt > .02) { // down from the sky: thick for two pictures, then a thread that is eaten
          const lean = noise(beat * 5.3) * 6.3; foot.set(end.x, (e.y || 0) + .05, end.z); sky.set(foot.x + sin(lean) * 1.3, foot.y + 6.2, foot.z + cos(lean) * 1.3); const n2 = kit.low ? 15 : 22, thick = .17 * size * (.35 + .65 * bolt) * (1 + .5 * crack);
          bends(path, n2, sky, foot, beat * 3.1 + 5, 1.9); thread(path, n2, thick, k * min(1, bolt * 1.6)); for (let j = 0; j < 3; j++) { const q = path[3 + j * 3], h = noise(beat * 2 + j) * 6.3; b.set(q.x + sin(h) * .9, q.y - .8, q.z + cos(h) * .9); branch(q, b, beat + j * 11, thick * .7, k * bolt); }
          kit.style(BLUE, WHITE, .5 * crack, .7).beam('streak', sky, foot, .3, .9, 0, 1, 1, .6);
        }
        // over the shoulders of the animal, and one short one into the ground
        const t = kit.tall(e), r = kit.broad(e); for (let j = 0; j < (kit.low ? 2 : 4); j++) { const h = beat * 2.1 + j * 1.7 + Math.floor(kit.age * 18) * .9; b.set(end.x + sin(h) * r * .95, end.y + (noise(h) - .35) * t * .6, end.z + cos(h) * r * .95); branch(end, b, h, w * .55, k * bolt); }
        b.set(end.x + sin(beat) * r * 1.3, (e.y || 0) + .05, end.z + cos(beat) * r * 1.3); if (crack > 0) branch(end, b, beat + 9, w * .6, crack);
        kit.style(BLUE, WHITE, (.35 + .6 * crack) * k, .45).board('star', end, (.55 + .4 * crack) * min(1.7, .6 + t * .5) * (i ? .8 : 1), undefined, beat); kit.tint(e, 0xcdbcff, (.12 + .5 * crack) * k);
        kit.style(BLUE, SKY, (.2 + .2 * crack) * k, .5).flat('glow', e.x, e.y || 0, e.z, r * 2.6);
        from = end;
      }
    },
    clear() { show.clear(); opened = 9; chain = []; live = false; loose = 0; },
  };
};

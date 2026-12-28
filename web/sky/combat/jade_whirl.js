// The way of the jade dragon of 51 Whirl: it uncoils out of what you hold, winds round you as a rising spiral, exactly as fast as you turn yourself (rt_does_two.js: a turn every 18 ticks), snaps when a turn hits,
// sweeps low round the ground with the last cut, and then flies up and falls apart into green wind. It moves with you while you walk. Only a picture: nothing here touches a fight.
//   const J = createWhirl(scene)     J.begin({ reach, rank, face, at }): face: the way to who stands nearest, at: what you hold     J.hit(n)     J.off(): hit, dodged, or the fight is over
//   J.step(dt, t, { x, y, z, ground, ramp, narrow }): narrow: a phone held upright, so it stays on the screen. t: seconds since the cast, or null when it is over (then it finishes by itself)     J.on     J.clear()   J.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { SPELLS } from '../echo/rules/spells.js';
import { createJade, thickAt, N } from './spell_jade.js';
const { sin, cos, PI, min, max, exp, floor } = Math, TAU = PI * 2, S = SPELLS[51], K = 60, WIND = S.wind, EVERY = S.every, FULL = (S.turns + 1) * EVERY, LOW = S.turns * EVERY + 9; // LOW: the tick of the low cut, counted from the first turn
const clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, span = (n, a, b) => smooth((n - a) / (b - a));
export const END = FULL + 30, LONG = 27; // ticks: so long it is there; so far its tail comes after its head
// turned(n): how many turns after n ticks. As fast as your own body, and when you stand still again it goes on, slower and slower
export const turned = n => (n <= FULL ? n / EVERY : FULL / EVERY + (1 - exp(-(n - FULL) / 26)) * 26 / EVERY);
export const high = n => mix(.55, 1.8, span(n, 0, 44)) + (n < 0 ? .4 * clamp(-n / WIND) : 0) - 1.3 * span(n, 64, LOW - 4) + 4.4 * clamp((n - LOW - 6) / 40) ** 1.5; // of its head above the ground
export const wide = n => mix(.12, 1, span(n, -WIND, 5)) * (1 + .06 * span(n, 66, LOW)) * (1 - .45 * span(n, LOW + 8, END)); // of its way, 1: the edge of the reach
const lower = n => 1.35 * span(n, 2, 30) * (1 - span(n, 60, LOW - 3)); // so much lower its tail is than its head, on top of that

export function createWhirl(scene) {
  const D = createJade(scene), way = Array.from({ length: N }, () => new Vector3()), old = Array.from({ length: N }, () => new Vector3()), a = new Vector3(), b = new Vector3(), hand = new Vector3(), last = { x: 0, y: 0, z: 0 }; let on = null, age = 0;
  const hide = () => { on = null; D.mesh.visible = false; };
  function begin({ reach = 2.6, rank = 1, face = 0, at = null } = {}) {
    const from = on && D.mesh.visible ? on : null; if (from) for (let i = 0; i < N; i++) old[i].copy(way[i]); // cast again while it is still in the air: it comes back down to you
    on = { n: -WIND, reach, rank, turn: face - PI, join: from ? 0 : 1, gone: 0, was: from ? from.gone : 0, off: 0, snap: 0, hits: 0, bite: 0, at: !!at, seen: from ? 1 : 0 }; if (at) hand.copy(at); else hand.set(0, 1, 0); D.mesh.visible = false;
  }
  function step(dt, t, o) {
    if (!on) return; age += dt; if (t === null) { on.n += dt * K; if (on.n < LOW && !on.off) on.off = .001; } else on.n = max(on.n, t * K - WIND);
    if (on.off) { on.off += dt; if (on.off > .32) return hide(); } if (on.n > END) return hide();
    if (Number.isFinite(o.x)) { last.x = o.x; last.y = o.y; last.z = o.z; } const n = on.n, big = 1 + .07 * (on.rank - 1), R = on.reach * (o.narrow ? .64 : .76), thick = (o.narrow ? .135 : .150) * big, low = span(n, LOW - 16, LOW - 4) * (1 - span(n, LOW + 6, LOW + 16)); on.snap = max(0, on.snap - dt * 5.5); on.join = min(1, on.join + dt * 5);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), m = n - LONG * u, q = turned(m) * TAU + on.turn, out = smooth((m + WIND) / 7), wave = min(1, u * 7) * (1 - .5 * low), r = R * wide(max(-WIND, m)) + .13 * big * wave * sin(u * 21 - age * 8) + (i < 5 ? .22 * on.snap * (1 - i / 5) : 0);
      const x = last.x + sin(q) * r, z = last.z + cos(q) * r, floor_ = o.ground ? o.ground(x, z, last.y) : last.y, y = max(thick * (1.05 + .5 * thickAt(u)) + .04, high(max(-WIND, m)) * (.9 + .1 * big) - lower(m) * u + .12 * wave * sin(u * 16 - age * 7 + 1));
      b.set(x, mix(last.y, floor_, 1 - clamp((n - LOW - 6) / 20)) + y, z); a.set(last.x + hand.x, last.y + hand.y, last.z + hand.z).lerp(b, out); if (on.join < 1) { a.lerpVectors(old[i], b.copy(a), smooth(on.join)); } way[i].copy(a); D.P[i].w = max(on.join < 1 ? 1 : 0, out);
    }
    for (let i = 1; i < N - 1; i++) D.P[i].set(way[i].x, (way[i - 1].y + way[i].y * 2 + way[i + 1].y) / 4, way[i].z, D.P[i].w); D.P[0].set(way[0].x, way[0].y, way[0].z, D.P[0].w); D.P[N - 1].set(way[N - 1].x, way[N - 1].y, way[N - 1].z, D.P[N - 1].w);
    for (let i = 0; i < N; i++) { a.set(way[i].x - last.x, 0, way[i].z - last.z); const l = a.length() || 1, lean = .5 + .25 * sin(i * .5 - age * 5); D.U[i].set(a.x / l * lean, 1, a.z / l * lean).normalize(); } // its back a little outward, so its pale belly is seen on the far side
    const w = D.u; w.thick.value = thick; w.time.value = age; w.snap.value = on.snap; w.jaw.value = clamp(.55 + .3 * sin(age * 9) - 1.1 * on.snap * (on.snap > .5 ? 1 : 0)) * smooth((n + WIND) / 8); w.gone.value = on.off ? clamp(on.off / .3) : max(on.was * (1 - on.join), clamp((n - LOW - 12) / (END - LOW - 14))); w.k.value = .97 * smooth((n + WIND) / 4) * min(1, on.seen += dt * 9); w.clear_.value = .24;
    w.heart.value.set(last.x, last.y + 1, last.z); D.own.set(o.ramp || null); D.mesh.visible = true;
  }
  return { begin, step, hit(n) { if (on) { on.snap = 1; on.hits = n; } }, off() { if (on && on.n < LOW + 4 && !on.off) on.off = .001; }, clear: hide, dispose() { D.dispose(); on = null; },
    get on() { return !!on; }, get n() { return on ? on.n : null; }, get head() { return way[0]; }, get way() { return way; }, get mesh() { return D.mesh; }, get low() { return !!on && on.n > LOW - 14 && on.n < LOW + 8; }, get gone() { return D.u.gone.value; }, get rank() { return on?.rank || 0; }, get size() { return D.u.thick.value * 1.3; } };
}

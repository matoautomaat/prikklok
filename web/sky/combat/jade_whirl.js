// The way of the phantom dragon of 51 Whirl. During the first turns there is only wind (view_jade.js); with the last turn it shows for a glimpse, SHOW to END, about three quarters of a second: it grows out of that wind, head first,
// whirls once round you as fast as you turn yourself, comes down with the low cut, slows, rises and is gone. It moves with you while you walk. Only a picture: nothing here touches a fight.
//   const J = createWhirl(scene)     J.begin({ reach, rank, face }): face: the way to who stands nearest     J.hit()     J.off(): hit, dodged, or the fight is over
//   J.step(dt, t, { x, y, z, ground, ramp, narrow }): narrow: a phone held upright, so it stays on the screen. t: seconds since the cast, or null when it is over (then it finishes by itself)     J.on: a cast is going     J.seen: the dragon is there     J.clear()   J.dispose()
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { SPELLS } from '../echo/rules/spells.js';
import { createJade, thickAt, N } from './spell_jade.js';
const { sin, cos, PI, min, max, exp, floor } = Math, TAU = PI * 2, S = SPELLS[51], K = 60, WIND = S.wind, EVERY = S.every, FULL = (S.turns + 1) * EVERY, LOW = S.turns * EVERY + 9; // LOW: the tick of the low cut, counted from the first turn
const clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, span = (n, a, b) => smooth((n - a) / (b - a));
export const SHOW = LOW - 23, END = LOW + 23, LONG = 27; // ticks: when it comes, when it has gone; so far its tail comes after its head
// turned(n): how many turns after n ticks. As fast as your own body till the low cut, and then slower and slower, so its head is seen well for a moment
export const turned = n => (n <= LOW ? n / EVERY : LOW / EVERY + (1 - exp(-(n - LOW) / 13)) * 13 / EVERY);
export const high = n => 1.7 - 1.2 * span(n, 62, LOW - 3) + 2.6 * clamp((n - LOW - 4) / 19) ** 1.4; // of its head above the ground
export const wide = n => 1 + .06 * span(n, 66, LOW) - .3 * span(n, LOW + 6, END); // of its way, 1: the edge of the reach
const lower = n => 1.1 * (1 - span(n, 60, LOW - 3)); // so much lower its tail is than its head, on top of that

export function createWhirl(scene) {
  const D = createJade(scene), way = Array.from({ length: N }, () => new Vector3()), a = new Vector3(), last = { x: 0, y: 0, z: 0 }; let on = null, next = null, age = 0;
  const hide = () => { on = next; next = null; D.mesh.visible = false; };
  function begin({ reach = 2.6, rank = 1, face = 0 } = {}) { const q = { n: -WIND, reach, rank, turn: face - PI, off: 0, snap: 0 }; if (on && D.mesh.visible) next = q; else { on = q; next = null; } } // cast again while the last one is still going: that one finishes first
  function step(dt, t, o) {
    if (!on) return; age += dt; if (next) { if (t !== null) next.n = max(next.n, t * K - WIND); else next = null; } if (t === null || next) { on.n += dt * K; if (!next && on.n < LOW && !on.off) on.off = .001; } else on.n = max(on.n, t * K - WIND);
    if (on.off) { on.off += dt; if (on.off > .32 || !D.mesh.visible) return hide(); } if (on.n > END) return hide(); if (on.n < SHOW) return;
    if (Number.isFinite(o.x)) { last.x = o.x; last.y = o.y; last.z = o.z; } const n = on.n, big = 1 + .07 * (on.rank - 1), R = on.reach * (o.narrow ? .64 : .76), thick = (o.narrow ? .135 : .150) * big, low = span(n, LOW - 16, LOW - 4) * (1 - span(n, LOW + 6, LOW + 16)); on.snap = max(0, on.snap - dt * 5.5); 
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), m = n - LONG * u, q = turned(m) * TAU + on.turn, wave = min(1, u * 7) * (1 - .5 * low), r = R * wide(m) + .13 * big * wave * sin(u * 21 - age * 8) + (i < 5 ? .22 * on.snap * (1 - i / 5) : 0);
      const x = last.x + sin(q) * r, z = last.z + cos(q) * r, floor_ = o.ground ? o.ground(x, z, last.y) : last.y, y = max(thick * (1.05 + .5 * thickAt(u)) + .04, high(m) * (.9 + .1 * big) - lower(m) * u + .12 * wave * sin(u * 16 - age * 7 + 1));
      way[i].set(x, mix(last.y, floor_, 1 - clamp((n - LOW - 4) / 16)) + y, z); D.P[i].w = smooth((n - SHOW - 9 * u) / 8); // it grows out of the wind, from its head to its tail
    }
    for (let i = 1; i < N - 1; i++) D.P[i].set(way[i].x, (way[i - 1].y + way[i].y * 2 + way[i + 1].y) / 4, way[i].z, D.P[i].w); D.P[0].set(way[0].x, way[0].y, way[0].z, D.P[0].w); D.P[N - 1].set(way[N - 1].x, way[N - 1].y, way[N - 1].z, D.P[N - 1].w);
    for (let i = 0; i < N; i++) { a.set(way[i].x - last.x, 0, way[i].z - last.z); const l = a.length() || 1, lean = .5 + .25 * sin(i * .5 - age * 5); D.U[i].set(a.x / l * lean, 1, a.z / l * lean).normalize(); } // its back a little outward, so its pale belly is seen on the far side
    const w = D.u; w.thick.value = thick; w.time.value = age; w.snap.value = on.snap; w.jaw.value = clamp(.65 + .3 * sin(age * 9) - 1.1 * on.snap * (on.snap > .5 ? 1 : 0)); w.gone.value = on.off ? clamp(on.off / .3) : clamp((n - LOW - 7) / (END - LOW - 7)); w.k.value = .97 * smooth((n - SHOW) / 9) * (on.off ? 1 - clamp(on.off / .32) : 1); w.clear_.value = .24;
    w.heart.value.set(last.x, last.y + 1, last.z); D.own.set(o.ramp || null); D.mesh.visible = true;
  }
  return { begin, step, hit() { if (on) { on.snap = 1; } }, off() { if (on && on.n < LOW + 4 && !on.off) on.off = .001; }, clear() { next = null; hide(); }, dispose() { D.dispose(); on = next = null; },
    get on() { return !!on; }, get seen() { return !!on && D.mesh.visible; }, get n() { return on ? on.n : null; }, get head() { return way[0]; }, get way() { return way; }, get mesh() { return D.mesh; }, get low() { return !!on && on.n > LOW - 14 && on.n < LOW + 8; }, get gone() { return D.u.gone.value; }, get here() { return D.u.k.value; }, get rank() { return on?.rank || 0; }, get size() { return D.u.thick.value * 1.3; } };
}

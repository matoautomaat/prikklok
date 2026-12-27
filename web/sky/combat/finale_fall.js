// How the one who is beaten looks in a long film: he goes down and stays down. A film sets three numbers in every picture and the body follows; no clip is started, so nothing of the fight is disturbed.
//   const F = createFall(S)      F.down 0..1: standing .. lying as after his last blow      F.crush 0..1: pressed flat, legs apart      F.hang 0..1: held in the air, he struggles
//   F.land 1: whatever clip he was in, his feet are on the ground
//   F.dispose() when the film is over. Did he lie down, then his own end (view_giant.js) begins there and he does not get up first.
import { compile, sample, CH } from '../echo/beasts/_move.js';
const C = Object.fromEntries(CH.map((k, i) => [k, i])), { sin, min, max } = Math, clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export function createFall(S) {
  const B = S.foe.body || S.kit.beast?.(S.foe.e) || null, faint = B?.body?.form?.acts?.faint, clip = faint?.keys || faint?.tracks ? compile(faint) : null, was = B?.touch, F = { land: 0, down: 0, crush: 0, hang: 0, dispose() { if (!B) return; if (was) B.touch = was; else delete B.touch; if (F.down >= 1 && S.foe.e?.hp > 0) B.felled = performance.now(); /* only for the next moment: whoever only looked on keeps his own giant */ } }; let t = 0;
  const feel = function (M, dt, mood) {
    t += dt; const a = M.act, k = smooth(F.down * 3), h = smooth(F.hang), c = smooth(F.crush); if (F.land) { a[C.up] = min(0, a[C.up]); a[C.y] = min(0, a[C.y]); } if (k + h + c <= 0) return was?.call(this, M, dt, mood);
    if (k > 0 && clip) { for (let i = 0; i < a.length; i++) a[i] *= 1 - k; sample(clip, clip.dur * clamp(F.down), a, k); }
    if (h > 0) { for (let i = 0; i < a.length; i++) a[i] *= 1 - .7 * h; a[C.pitch] += h * (-9 + 5 * sin(t * 7)); a[C.twist] += h * 13 * sin(t * 9.4); a[C.roll] += h * 5 * sin(t * 5.3); a[C.hy] += h * 20 * sin(t * 8.1); a[C.hp] += h * (-16 + 8 * sin(t * 11)); a[C.jaw] += h * (.7 + .3 * sin(t * 13)); a[C.flz] += h * .16 * sin(t * 12); a[C.frz] -= h * .16 * sin(t * 12); a[C.fly] += h * .1 * (1 + sin(t * 12)); a[C.fry] += h * .1 * (1 - sin(t * 12)); a[C.hlz] -= h * .13 * sin(t * 12); a[C.hrz] += h * .13 * sin(t * 12); a[C.tail] += h * 22 * sin(t * 6); a[C.wide] += .8 * h; }
    if (c > 0) { a[C.sq] -= .44 * c; for (const [l, r, w] of [['flx', 'frx', .2], ['hlx', 'hrx', .16]]) { a[C[l]] += w * c; a[C[r]] -= w * c; } a[C.jaw] += .25 * c; a[C.lid] += c; }
    return k > .6 ? 'closed' : 'worried'; };
  if (B) B.touch = feel; return F;
}

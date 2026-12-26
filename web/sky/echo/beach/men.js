// Coral Beach: the three strong men. The lifeguard, the volleyball player, the grill master who surfs when the sun goes down. Shapes: assets/beachmen.pack (art/sky/beach_men.py),
// the same bones as everybody (echo/folk.js), so every move and dance fits them; here are the moves of their own and how their day goes.
//   const M = await createMen({ C, w })     M.F the figures (kinds hunk 0 1 2)    guardAt(s, C) where the lifeguard is and what he does at second s of the shared clock    walkTo(q, way, dt)
import { createFolk } from '../folk.js';
import { G, GRIPS, LONG, LOOKS, MOVES } from '../folk_moves.js';
import { BAR, TOWER, shoreOf } from '../../places/skerry_beach.js';
const { sin, cos, min, max, hypot, atan2, PI, abs } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const W = '#ffffff', two = (g, h, x, y, z, grip) => { h(g, 0, x, y, z, grip); h(g, 1, x, y, z, grip); }, still = g => { g[G.side] = g[G.roll] = g[G.hr] = g[G.hy] = g[G.hp] = 0; };
export const PULL = .40, TOE = .15; // how far he pulls himself up; how high the ankles are when he stands on his toes
const SH = 1.37, ARM = 1.13, up1 = t => .5 - .5 * cos(t * 2.1); // his shoulder, his arm against the standard body
export const pushTip = t => 1.29 + .19 * up1(t); // push-ups: how far the body lies over
GRIPS.bar = [0, .96, .28, 0, -.28, .96, 1.5]; // both hands round a bar above the head
const own = {
  base(P, g, l, { hand }) { MOVES.any.base(P, g, l, { hand }); hand(g, 0, -.235, .785, .03, 'hang'); hand(g, 1, -.240, .780, .05, 'hang'); g[G.up] += .006 * sin(l * 1.9); },
  mhair(P, g, t, { hand }) { const k = soft(t / .5) * (1 - soft((t - 1.9) / .6)), u = soft((t - .5) / 1.2); hand(g, 0, -.24 + .15 * k, .79 + .80 * k, .03 + (.13 - .22 * u) * k, k > .4 ? 'temple' : 'hang'); g[G.hp] = -.10 * k; g[G.hr] = .12 * k; g[G.roll] = -.05 * k; },
  mstretch(P, g, t, { hand }) { still(g); const k = soft(t / .9), s = sin(t * .9); two(g, hand, -.03, 1.0 + .62 * k, .04, 'up'); g[G.roll] = .24 * s * k; g[G.side] = -.05 * s * k; g[G.hp] = -.12 * k; g[G.up] = .01 * k; },
  mtwist(P, g, t, { hand }) { still(g); const s = sin(t * 1.5); two(g, hand, -.17, .93, .06, 'hip'); g[G.twist] = .55 * s; g[G.hy] = .3 * s; },
  mnod(P, g, t, { hand }) { const k = soft(t / .3) * (1 - soft((t - 1.8) / .5)); hand(g, 0, -.24 - .07 * k + .05 * k * sin(t * 8), .79 + .56 * k, .05 + .1 * k, k > .4 ? 'wave' : 'hang'); g[G.hp] = .20 * k * max(0, sin(t * 5)); g[G.lean] = .03 * k; },
  mpull(P, g, t, { hand }) { still(g); two(g, hand, -.26, 1.16 + (BAR.y - .07 - (P.y - P.floor) - SH) / ARM, -.02, 'bar'); g[G.lean] = .04; g[G.hp] = -.16; g[G.kL] = .55; g[G.kR] = .42; P.quick = 6; },
  mpush(P, g, t, { hand }) { still(g); const a = pushTip(t), D = 1.31, h = .12 - TOE, y = D * sin(a) + h * cos(a), z = D * cos(a) - h * sin(a); two(g, hand, -.235, 1.16 + (y - SH) / ARM, (z + .03) / ARM, 'wave'); g[G.hp] = -.35; P.quick = 6; },
  mhigh(P, g, t, { hand }) { const k = soft(t / .28) * (1 - soft((t - .75) / .4)); hand(g, 0, -.20 + .12 * k, .82 + .76 * k, .08 + .30 * k, 'up'); g[G.lean] = .08 * k; g[G.up] = .03 * k; P.quick = 3; P.face = k > .3 ? 'laugh' : 'open'; },
  mboard(P, g, t, { hand }) { hand(g, 0, -.33, .80, .02, 'fold'); hand(g, 1, -.24, .79, .05, 'hang'); },
};
Object.assign(LONG, { mhair: 2.6, mnod: 2.4, mhigh: 1.2 }); LOOKS.hunk = { tall: 1.83, elbow: .55, more: true, each: [{}, {}, {}], sets: [[W, '#5a1a1e', '#e0787a', '#3a2620', W, W, W, W]] /* 1 the mouth inside, 2 the tongue, 3 lashes */ };

// ---- where the lifeguard goes: a round on the clock that everybody shares, so friends see him at the same spot
const T = TOWER, foot = [T.x, T.z - 6.5], top = [T.x, T.z - 1.2], sea = x => [x, shoreOf(x) - 1.3], SPEED = 1.25;
const DAY = [['stay', [T.x + .55, T.z + .5], 0, 34, 'blook'], ['stay', [T.x + .55, T.z + .5], 0, 4, 'mhair'], ['stay', [T.x + .55, T.z + .5], 0, 16, 'blook'], ['go', top], ['go', foot], ['go', [-53, 53]], ['go', [-53.7, 58]], ['go', sea(-53.7)], ['go', sea(-47)], ['go', sea(-40)], ['stay', sea(-40), 0, 7, 'mstretch'], ['go', sea(-47)], ['go', sea(-53.7)], ['go', [-53.7, 58]], ['go', [-53, 53]], ['go', [-49.6, 52.8]], ['go', [BAR.x, BAR.z - 1.2]],
  ['stay', [BAR.x, BAR.z - 1.2], 0, 5, 'mtwist'], ['go', [BAR.x, BAR.z - .02]], ['stay', [BAR.x, BAR.z - .02], 0, 15, 'mpull'], ['go', [BAR.x, BAR.z - 1.7]], ['stay', [BAR.x, BAR.z - 1.7], PI, 2.5, 'mhair'], ['stay', [BAR.x, BAR.z - 1.7], PI, 14, 'mpush'], ['stay', [BAR.x, BAR.z - 1.7], 0, 6, 'mstretch'], ['go', [-49.6, 52.8]], ['go', foot], ['go', top], ['go', [T.x + .55, T.z + .5]]];
const plan = []; let whole = 0; { let at = DAY[0][1]; for (const [k, to, yaw, long, move] of DAY) { const l = hypot(to[0] - at[0], to[1] - at[1]), n = k === 'go' ? l / SPEED : long; plan.push({ from: whole, n, a: at, b: to, move: k === 'go' ? 'idle' : move, yaw: k === 'go' ? atan2(to[0] - at[0], to[1] - at[1]) : yaw }); whole += n; at = to; } }
export const ROUND = whole, PLAN = plan;
export function heightAt(x, z, C) { const a = abs(x - T.x), y = C.ground(x, z); if (a < 1.4 && z > T.z - 1.36 && z < T.z + 1.36) return C.towerY; const f = T.z - 6.15; if (a < .75 && z > f && z <= T.z - 1.35) return max(y, C.ground(T.x, f) + (C.towerY - C.ground(T.x, f)) * clamp((z - f) / 4.8)); return y; }
export function guardAt(s, C) {
  const u = ((s % whole) + whole) % whole, i = max(0, plan.findIndex(q => u < q.from + q.n)), q = plan[i], k = q.n ? (u - q.from) / q.n : 1, x = q.a[0] + (q.b[0] - q.a[0]) * k, z = q.a[1] + (q.b[1] - q.a[1]) * k, floor = heightAt(x, z, C), t = u - q.from, o = { x, z, y: floor, floor, yaw: q.yaw, move: q.move, t, i, tip: 0, lift: 0 };
  if (q.move === 'mpull') { const on = soft(t / .5) * soft((q.n - t) / .4); o.y += on * (.24 + PULL * (.5 - .5 * cos(max(0, t - .8) * 2.0)) * soft((q.n - .6 - t) / .8)); }
  if (q.move === 'mpush') { const on = soft(t / .9) * soft((q.n - t) / .9); o.tip = pushTip(t) * on; o.lift = TOE * on; }
  return o;
}
// from where he is along a way, step by step; true when he is there
export function walkTo(q, way, dt, v = 1.5) { while (way.length) { const [x, z] = way[0], dx = x - q.x, dz = z - q.z, l = hypot(dx, dz), s = v * dt; if (l > s) { q.x += dx / l * s; q.z += dz / l * s; q.yaw = atan2(dx, dz); return false; } q.x = x; q.z = z; way.shift(); } return true; }

// one short friendly line above a head: only when you come near, one at a time, and the same one not again for a while
export function createLines({ root, camera, t }) {
  const doc = root.ownerDocument, win = doc.defaultView, css = doc.createElement('style'), e = doc.createElement('div'), last = new Map(); let who = null, left = 0, now = 0;
  css.textContent = '.bc-line{position:absolute;left:0;top:0;max-width:min(60vw,240px);padding:6px 12px 7px;border-radius:16px;background:rgba(255,252,243,.95);color:#3b3344;font:500 15px/1.35 var(--serif,serif);text-align:center;box-shadow:0 3px 14px rgba(40,40,80,.22);opacity:0;transition:opacity .25s;pointer-events:none;will-change:transform}.bc-line.on{opacity:1}.bc-line::after{content:"";position:absolute;left:50%;bottom:-5px;width:12px;height:12px;margin-left:-6px;background:inherit;transform:rotate(45deg);border-radius:3px}';
  doc.head.append(css); e.className = 'bc-line'; root.append(e);
  return {
    get on() { return left > 0; }, get who() { return left > .4 ? who : null; }, say(q, key) { if (left > 0 || now - (last.get(q) ?? -99) < 60) return false; last.set(q, now); who = q; left = 3.2; e.textContent = t(key); return true; },
    update(dt, quiet) { now += dt; if (!who) return; left -= dt; if (quiet) left = min(left, 0); if (left < -.4) { who = null; return; } const h = who.a.at('head'), x = h.x, y = h.y + .52, z = h.z, m = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], d = -(m[2] * x + m[6] * y + m[10] * z + m[14]), on = left > 0 && d > .3 && d < 13; e.classList.toggle('on', on); if (!on) return;
      const X = (p[0] * cx / d + 1) / 2 * win.innerWidth, Y = (1 - p[5] * cy / d) / 2 * win.innerHeight, half = e.offsetWidth / 2 + 8; e.style.transform = `translate(${clamp(X, half, win.innerWidth - half).toFixed(1)}px,${clamp(Y, e.offsetHeight + 56, win.innerHeight - 170).toFixed(1)}px) translate(-50%,-100%)`; },
    dispose() { e.remove(); css.remove(); },
  };
}

export async function createMen({ w, moves }) { MOVES.hunk = { ...moves, ...own }; MOVES.visitor.mhigh = own.mhigh; return { F: await createFolk({ w, look: w.look, kinds: ['hunk'], pack: 'beachmen' }) }; }

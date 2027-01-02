// 67 HEART OF THE GALE, the long film, in the land itself. You stand still; leaves, dust and drops come in to you from everywhere and turn round a glow in your chest; then all of it hangs quite still. You open both arms wide: a small bubble
// swells, slowly, and then the dome runs out. A giant stands against it, is pushed back and loses pieces of its stone or armour; anybody smaller is thrown high into the air and far off, and lies there. From above you see the dome run over the land,
// and at the end the leaves and drops come down round you while your arms sink.
// How a film is made: finale.js. The paint: gale_look.js, the same as in the short cast (view_gale.js).
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix } from './spell_kit.js';
import { keeper } from './finale_spare.js';
import { createFall } from './finale_fall.js';
import { clear } from '../camera.js';
import { dome, wall, hollow, tracks, ribbons, drift, galePaints, CRUST, JADE, PALE, DUST } from './gale_look.js';
import { STILL, HEART, DEEP, WIDE, AFTER } from './view_gale.js';
import own from './sound_more_gale.js';
const { sin, cos, PI, min, max, exp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), G = .92;
export const IN = 1.9, HEARTS = 4.3, HUSH = 5.1, BURST = 5.95, OUT = 7, HIT = 7.45, HIGH = 9.3, REST = 11.3, LONG = 14.6, FLY = 1.95;
const LOW = [-.3, -.7, -.25, -1.2, .6, 0, .05, 0, 0, .02, 0, .3, -1.2, .6];
// Who is hit, and how far away: a giant is seen from its own feet, one who flies from where you stand. So three things of a shot depend on it.
let small = false, far = 5, away = 9;
const hitShot = { from: OUT, to: HIGH, dark: .2, get ease() { return small ? 'line' : 'out'; }, get on() { return small ? 'me' : 'foe'; }, get keys() { return small ? [[OUT, [3.4, .9, far - 1.6], [0, .9, far], 50, .03], [HIT, [3.5, .9, far - 1.4], [0, 1, far], 50, 0], [HIT + .55, [4, 1, far], [0, 2.7, far + away * .3], 52, -.03], [HIT + FLY * .52, [5, 1.3, far + away * .3], [0, 3.7, far + away * .53], 58, 0], [HIT + FLY * .8, [5.2, 1.4, far + away * .5], [0, 2.7, far + away * .8], 58, 0], [HIGH, [5.2, 1.4, far + away * .62], [0, 1, far + away * .95], 56, 0]] : [[OUT, [6.4, 1, 8.4], [0, 3.5, 0], 56, .03], [HIT, [6.8, 1.2, 9], [0, 3.7, 0], 54, 0], [HIGH, [9.4, 2.6, 10.5], [0, 3.1, -1.2], 54, -.02]]; } };
const keep = keeper();
// The edge of the dome, in metres from you, and the clock of what flies: both slow while it swells, and once more from the start when you see it from above
export const edge = (t, d = 5) => t < BURST ? 0 : t < OUT ? .85 + 2.2 * (1 - (1 - (t - BURST) / (OUT - BURST)) ** 2) : t < HIT ? mix(3.05, max(3.1, d), ((t - OUT) / (HIT - OUT)) ** 1.4) : t < HIGH ? max(3.1, d) + 9 * (t - HIT) : 4.5 + 13 * clamp((t - HIGH) / 1.75) ** .8;
export const blown = t => t < BURST ? -1 : t < OUT ? .3 * (t - BURST) : t < HIGH ? .315 + (t - OUT) : t < REST ? .3 + .9 * (t - HIGH) : 1.5 + .9 * (t - REST);

export default { id: 67, long: LONG, late: HEARTS, sounds: own.make[67],
  shots: [
    { from: 0, to: IN, on: 'me', hide: 'foe' /* a giant's jaw would hang before the lens */, dark: .2, ease: 'soft', keys: [[0, [1.3, .5, 3.5], [0, 1.05, 0], 42], [IN, [.9, .8, 2.8], [0, 1.22, 0], 40]] },
    { from: IN, to: HEARTS, on: 'me', dark: .3, ease: 'soft', keys: [[IN, [4.9, 1.1, -2], [0, 1.5, .6], 56, .03], [HEARTS, [4, 2.7, -4.3], [0, 1.45, .6], 54, -.02]] },
    { from: HEARTS, to: BURST - .18, on: 'me', dark: .42, ease: 'soft', keys: [[HEARTS, [.95, 1.25, 1.9], [0, 1.2, 0], 40], [BURST - .18, [.7, 1.3, 1.5], [0, 1.24, 0], 38, .03]] },
    { from: BURST - .18, to: OUT, on: 'me', hide: 'foe', dark: .28, ease: 'out', keys: [[BURST - .18, [2.5, .5, 2.9], [0, 1.45, 0], 54], [OUT, [3.5, .6, 3.7], [0, 1.7, 0], 62, -.03]] },
    hitShot,
    { from: HIGH, to: REST, on: 'me', ease: 'out', keys: [[HIGH, [-8, 10, -11], [0, .8, 2.5], 58, .03], [REST, [-10.5, 15.5, -14.5], [0, 0, 3], 58, 0]] },
    { from: REST, to: LONG, on: 'me', hide: 'foe', ease: 'soft', keys: [[REST, [2.3, .7, 4.3], [0, 1.3, 0], 44], [LONG, [1.4, 1.1, 3.1], [0, 1.3, 0], 40]] },
  ],
  pose(row, t, set, S) { const k = S.span; set(row, STILL, k(0, .25)); set(row, LOW, .5 + .5 * sin(t * 1.7)); set(row, HEART, k(IN - .15, 3.2)); set(row, DEEP, k(HEARTS - .3, HUSH + .2)); set(row, WIDE, k(BURST - .1, BURST + .16)); if (t > BURST && t < HIGH) { const q = .014 * sin(t * 37) * (1 - S.lin(OUT, HIGH)); row[4] += q; row[13] += q; } set(row, AFTER, k(HIGH - .3, HIGH + .6)); set(row, STILL, k(REST + .7, LONG - .7)); },
  spare: (space) => keep.make(space, () => galePaints(null)),
  make(S) {
    const early = keep.take(), { kit: K, me, foe, low } = S, world = S.w.scene, L = S.w.look?.U, big = !!foe.e.boss, u = foe.k, tall = foe.tall, a = V(), b = V(), c = V(), you = K.you, light0 = you?.lightAt, B = K.beast?.(foe.e), body = B?.root, turned = body ? [body.rotation.x, body.rotation.z] : null, fallen = createFall(S), fx = sin(me.yaw), fz = cos(me.yaw);
    small = !big; far = S.dist; K.as?.(67);
    // how far there is room behind the one who flies: no wall, no edge, no hill
    const behind = (p, X, Z, most = 9) => { for (let m = 1; m <= most; m++) { const x = p.x + X * (m + .6), z = p.z + Z * (m + .6), y = S.ground(x, z); clear.tight = true; const open = clear(S.C, p.x, p.y + .8, p.z, x, y + .8, z); clear.tight = false; if (open < 1 || Math.abs(y - p.y) > 2.2) return m - 1; } return most; };
    const room = big ? 0 : behind(foe.p, fx, fz); away = max(1, room);
    const rest = (K.F?.enemies || []).filter(e => e !== foe.e && !e.boss && e.hp > 0).map((e, i) => { const r = K.beast?.(e)?.root, x = e.x - me.p.x, z = e.z - me.p.z, d = Math.hypot(x, z) || 1; if (!r || d > 12) return null; const X = x / d, Z = z / d, home = r.position.clone(); return { r, X, Z, home, d, turn: r.rotation.x, room: behind(home, X, Z, 7 + i % 3), at: HIT + clamp((d - S.dist) / 9, -.25, .9) }; }).filter(Boolean); // the others round you: whoever is not a giant flies too
    const air = (f, far) => 4 * f * (1 - f) * min(4.6, 2 + far * .45);
    const M = { shell: dome(low), heart: dome(true, true), dust: wall(low, L), air: ribbons(low ? 16 : 30), leaf: drift('leaf', low ? 90 : 190, L), drop: drift('drop', low ? 26 : 60, L), stone: drift('stone', low ? 26 : 60, L), chip: drift('chip', low ? 26 : 44, L) };
    const ground = (x, z) => S.ground(me.p.x + x, me.p.z + z) - me.p.y; for (const k of ['leaf', 'drop', 'stone']) { M[k].lay(ground, 9); M[k].U.at.value.copy(me.p); } M.air.U.at.value.copy(me.p); M.air.U.far.value = 9;
    M.hole = hollow(low, L, ground); M.hole.mesh.position.copy(me.p); const push = .3 * tall * G; /* as far as the rule puts it back */ if (big) { M.track = tracks(L, (x, z) => S.ground(foe.p.x + x, foe.p.z + z) - foe.p.y, fx, fz, .34 * tall, push + .25 * tall, .15 * tall); M.track.mesh.position.copy(foe.p); } for (const q of Object.values(M)) world.add(q.mesh);
    const hitAt = max(.5, S.dist - (big ? .22 * tall : .3)); M.chip.dye(CRUST[foe.e.boss]); M.chip.near(max(.8, tall * .42), tall, clamp(tall / 3.4, .7, 2)); M.chip.U.way.value.set(fx, 0, fz);
    return { step(t, dt) {
      if (you) you.lightAt = 1e9; /* close by: the full figure */ if (S.at(.1) || S.late && S.at(HEARTS + .05)) S.play('breath', .6); if (S.at(BURST)) S.play('burst', .95);
      const still = S.span(HUSH, HUSH + .25) * (1 - S.span(BURST - .02, BURST + .02)), clock = t < HUSH ? t : t < BURST ? HUSH + .12 * (1 - exp(-(t - HUSH) * 8)) : t - BURST + HUSH + .12, g = .05 * S.span(.5, IN) + .95 * S.span(IN + .1, HEARTS + .2), bt = blown(t), R = edge(t, hitAt), above = t >= HIGH && t < REST;
      for (const k of ['leaf', 'drop', 'stone']) { const q = M[k]; q.mesh.visible = true; q.U.t.value = clock; q.U.g.value = g; q.U.b.value = bt; q.U.k.value = above ? 1.7 : 1; } M.leaf.U.wide.value = t < REST ? 1 : .3; /* now they come down close by */
      M.air.mesh.visible = t > IN && (bt < 1.2); M.air.U.t.value = clock; M.air.U.g.value = S.span(IN, IN + .8) * (1 - .85 * still); M.air.U.b.value = bt; M.air.U.far.value = above ? 18 : 9; M.air.U.k.value = .9;
      me.chest(a); const beat = .5 + .5 * sin(t * 5.2), warm = S.span(1, HEARTS) * (1 - S.span(BURST, BURST + .3)); if (warm > .01) { S.glow(a, (.35 + .55 * warm + .05 * beat), JADE, .8 * warm); K.light(JADE, 1.1 * warm, a, .14 * warm); } else if (t < BURST + 1) K.light(PALE, 1 - S.lin(BURST, BURST + 1), a, .1);
      const heart = S.span(HEARTS - .1, HEARTS + .5) * (1 - S.span(BURST, BURST + .12)); M.heart.set(a.x, a.y, a.z, mix(.18, .5, S.span(HEARTS, HUSH)) + .015 * sin(t * 26) * still, .9 * heart, t * (1 - .8 * still));
      const fade = t < HIGH ? 1 - .45 * S.span(HIT + .5, HIGH) : 1 - S.span(HIGH + 1.1, REST - .1); M.shell.set(me.p.x, mix(a.y, me.p.y, S.span(BURST, OUT)), me.p.z, R, t < BURST || t >= REST ? 0 : fade * (above ? 1 : .95), t);
      M.dust.set(me.p.x, me.p.y, me.p.z, R * 1.02 + .2, t < OUT ? .25 + .7 * S.lin(BURST, OUT) : above ? 2.3 : 1.7, t < BURST || t >= REST ? 0 : S.span(BURST, BURST + .3) * fade, t);
      if (t < BURST) S.wind(.25 * sin(t * 3), .15 + .5 * g, .2, .25 + .6 * g * (1 - still)); else S.wind(.2, .55, -1, 1.1 * (1 - .75 * S.span(HIGH, REST)));
      if (dt && !S.reduced && t > IN && t < HUSH) for (let i = 0; i < (low ? 1 : 2); i++) { const q = Math.random() * 6.283, r = 2 + Math.random() * 4; K.fly({ cell: 'puff', at: b.set(me.p.x + sin(q) * r, S.ground(me.p.x + sin(q) * r, me.p.z + cos(q) * r) + .15, me.p.z + cos(q) * r), v: c.set(-sin(q) * r * .9 + cos(q), .5, -cos(q) * r * .9 - sin(q)), life: .9, size: .35, to: .1, edge: DUST, core: 0xffffff, add: 0, alpha: .3 }); }
      if (S.at(BURST)) { S.flash(.4, '#f2fff8'); S.shake(.1); S.dust(me.p, 12, 1.8, DUST); }

      // ---- who stands there
      const q = max(0, t - HIT), stay = 1 - S.span(LONG - 1.3, LONG - .2); M.chip.mesh.visible = false; // the ground is whole again before the film lets you go
      M.hole.set(t < BURST ? 0 : 1 + 6 * S.span(BURST, HIT), stay); M.track?.set(push * (1 - exp(-q * 2.6)) + .2 * tall * S.span(HIT, HIT + .2), q > 0 ? stay : 0);
      if (big) {
        if (t > HIT) { foe.mood(q < .8 ? 'hit' : 'daze'); foe.push(push * (1 - exp(-q * 2.6))); foe.tint(PALE, .5 * exp(-q * 4)); if (dt && q < 1.1 && !S.reduced) { b.set(foe.p.x + fx * push * (1 - exp(-q * 2.6)), 0, foe.p.z + fz * push * (1 - exp(-q * 2.6))); b.y = S.ground(b.x, b.z); S.dust(b, 2, 1.5 * u, DUST); } }
        if (body && q > 0) { body.rotation.x = turned[0] - .1 * exp(-q * 1.2) * sin(min(q * 5, PI * .8)); body.updateMatrixWorld(true); }
        const s = above ? 1 - S.span(HIGH + .8, HIGH + 1.5) : 1; M.chip.mesh.visible = q > 0 && t < REST && s > .02; M.chip.U.at.value.set(foe.p.x, foe.p.y, foe.p.z); M.chip.U.b.value = q; M.chip.U.k.value = s;
      } else if (t > HIT) { // up, over, and down again further on
        const f = min(1, q / FLY), up = air(f, room), x = foe.p.x + fx * room * f, z = foe.p.z + fz * room * f, drop = S.ground(x, z) - foe.p.y; foe.mood(f < 1 ? 'hit' : 'daze'); foe.push(room * f); fallen.hang = f < 1 ? .6 : 0; fallen.down = S.span(HIT + FLY - .12, HIT + FLY + .1);
        if (body) { body.position.y += up + drop * f; body.rotation.x = turned[0] - PI * 2 * smooth(f); body.updateMatrixWorld(true); } if (S.at(HIT + FLY)) { S.dust(b.set(x, foe.p.y + drop, z), 12, 1.2, DUST); S.shake(.08); }
      }
      for (const o of rest) { const f = clamp((t - o.at) / FLY), x = o.home.x + o.X * o.room * f, z = o.home.z + o.Z * o.room * f; if (!f) continue; o.r.position.set(x, mix(o.home.y, S.ground(x, z), f) + air(f, o.room), z); o.r.rotation.x = o.turn - PI * 2 * smooth(f); o.r.updateMatrixWorld(true); if (S.at(o.at + FLY)) S.dust(o.r.position, 8, 1, DUST); }
      if (S.at(HIT)) { S.flash(.3, '#f2fff8'); S.shake(big ? .22 * u : .12); foe.chest(b); S.sparks(b, low ? 8 : 16, 6 * u + 2, PALE, .5, .12); S.ring(b, tall * .5, .2 * u, PALE, .9); } if (q > 0 && q < .45) { foe.chest(b); S.ring(b, tall * (.3 + 1.5 * q), .3 * u * (1 - q * 2.2), PALE, 1 - q * 2.2); }

      // ---- and it comes down round you
      if (t > REST && dt && !S.reduced && t < LONG - 1 && Math.random() < (low ? .1 : .2)) { const w = Math.random() * 6.283, r = .8 + Math.random() * 1.8; K.fly({ cell: Math.random() < .6 ? 'leaf' : 'dot', at: b.set(me.p.x + sin(w) * r, me.p.y + 2.3 + Math.random(), me.p.z + cos(w) * r), v: c.set(.25 * sin(t), -.75, .2), life: 2.6, size: .13, to: .11, edge: JADE, core: PALE, add: .1, spin: 2, drag: .1 }); }
    }, dispose() { if (you) you.lightAt = light0; fallen.dispose(); for (const o of Object.values(M)) o.dispose(); if (body) { body.rotation.x = turned[0]; body.rotation.z = turned[1]; } for (const o of rest) { o.r.position.copy(o.home); o.r.rotation.x = o.turn; } early?.(); } };
  } };

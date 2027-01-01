// SIVARRE IN THE FIGHT: what the rules say (rt_duel.js) becomes a body that moves, a blade that draws its way, water that answers, your mirror image that breaks, and a death.
// It stands in front of view_giant.js and answers for this one boss only; every other giant goes on to that file as before. Nothing here is ever read by the rules.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { DT } from '../rt_space.js';
import { isDuel } from '../rt_duel.js';
import { COURT } from '../../places/skerry_court.js';
import { choose } from './moves.js';
import { createMirror } from './mirror.js';
import { createTrail } from './trail.js';
import { GRACE, SLOW, STILL } from './table.js';
const { sin, cos, min, max, abs, hypot, atan2, random, exp } = Math, V = () => new T.Vector3(), soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const WATER = 0xcff7ff, TEAL = 0x66e6d6, WHITE = 0xffffff, GOLD = 0xffd070, STEEL = 0xbfe9ff;
const over = (o, q) => Object.defineProperties(o, Object.getOwnPropertyDescriptors(q)); // like Object.assign, but a getter stays a getter
export const DEATH = 7.6; // seconds from the last blow until it lies still; the reward waits for it
export function withDuel(giants, { ink, light, scene, you, floor, beast, camera, cam, music }) {
  const mirror = createMirror({ scene, you }), blade = createTrail(ink, { life: .17, from: 8, to: 26, inner: .42 }), mine = createTrail(ink, { life: .13, from: 5, to: 15, inner: .3 }), K = giants.K, a = V(), b = V(), c = V(), hilt = V(), tip = V(), myHilt = V(), myTip = V(), eye = V(), wind = V();
  const drops = Array.from({ length: 90 }, () => ({ t: 9, life: 1, p: V(), v: V(), s: .05, c: WHITE })); let nd = 0, slowT = 9, F = null, armed = false, count = -1, shown = 0, last = null, low = false, reduced = false, heard = { swish: -9 }, age = 0, still = 0, deadT = 0, lit = 0, warm = false;
  const court = () => beast({ id: 'sivarre', boss: 'sivarre', species: 'sivarre' })?.court || last?.court || null, play = (k, v = 1, lag = 0, rate = 1) => K.sound.play(k, v, lag, rate), is = e => !!e && isDuel(e);
  const slow = () => (slowT < SLOW.hold ? SLOW.rate : slowT < SLOW.hold + SLOW.back ? SLOW.rate + (1 - SLOW.rate) * soft((slowT - SLOW.hold) / SLOW.back) : 1);
  const drop = (p, v, s, life, col) => { const d = drops[nd++ % drops.length]; d.p.copy(p); d.v.copy(v); d.s = s; d.life = life; d.t = 0; d.c = col; };
  function splash(x, z, k, dx = 0, dz = 0) { const q = court(), y = q?.level ?? COURT.y + .08; q?.ripple(x, z, min(1.4, .5 + k * .6)); const n = Math.round((low ? 5 : 9) * k * (reduced ? .5 : 1)); for (let i = 0; i < n; i++) { const t = random() * 6.28, r = (.5 + random()) * k; a.set(x + sin(t) * .15, y, z + cos(t) * .15); b.set(sin(t) * r + dx * (.6 + random()), (1.4 + random() * 2.6) * (.5 + .5 * k), cos(t) * r + dz * (.6 + random())); drop(a, b, .035 + random() * .035, .5 + random() * .4, WATER); } }
  function sparks(at, dx, dz, n, k, col) { if (reduced) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const t = atan2(dx, dz) + (random() - .5) * 2.4, r = (2.2 + random() * 3.4) * k; b.set(sin(t) * r, 1 + random() * 3.2 * k, cos(t) * r); drop(at, b, .02 + random() * .03, .22 + random() * .3, i % 3 ? col : WHITE); } }
  // where your blade meets it: the part of its body that is nearest to the blade, on your side of it
  const PARTS = ['chest', 'hips', 'upper_r', 'fore_r', 'upper_l', 'thigh_r', 'thigh_l', 'shin_r', 'shin_l'];
  function contact(out, B, me) { let best = 1e9; const along = armed; for (const k of PARTS) { B.bone(k, b); if (along) { c.subVectors(myTip, myHilt); const l = c.lengthSq() || 1, u = min(1, max(.35, a.subVectors(b, myHilt).dot(c) / l)); a.copy(myHilt).addScaledVector(c, u); } else a.set(me.x, me.y + 1.2, me.z); const d = a.distanceTo(b) + max(0, b.y - me.y - 2.1) * 2; if (d < best) { best = d; out.copy(b); eye.copy(a); } } c.subVectors(eye, out); const l = c.length() || 1; return out.addScaledVector(c, min(.3, l) / l); }
  function start(f, B) { F = f; last = B; count = -1; slowT = 9; blade.reset(); mine.reset(); deadT = 0; still = 0; mirror.stop(); mirror.warm(); B.moves.landed = (q, i) => { const k = f.enemies.find(is)?.duel?.state; const s = k === 'strike' || k === 'stumble' ? 1 : .55; splash(q.wx, q.wz, s * .45); play('plop', .22 * s, 0, .9 + random() * .3); }; }
  // would this dodge be one of the last moment? (the rules decide it a moment later; until then only the glass is there)
  const foreseen = (f, e) => { const q = e.cue, s = q?.marks?.[0]; if (!s || s.started) return false; const until = q.duration - q.t; return until > -DT && until < GRACE + .03; };
  const point = V(), way = V();
  function cue(ev) {
    const e = [ev.from, ev.source, ev.to, ev].find(q => is(q)), f = F; if (!e) { if (f && ev.type === 'dodge' && ev.to === f.player) { const q = f.enemies.find(is); if (q?.hp > 0) mirror.leave(foreseen(f, q)); } return giants.cue(ev); }
    const B = beast(e); if (!B?.duel) return false; const me = f?.player;
    switch (ev.type) {
      case 'hit': if (ev.to === e) { const dx = e.x - (ev.from?.x ?? me.x), dz = e.z - (ev.from?.z ?? me.z), l = hypot(dx, dz) || 1, k = ev.answer ? 'answer' : ev.heavy || ev.tier === 'third' ? 'heavy' : 'light'; if (ev.tier === 'tick') return false; const y = e.yaw, x = (dx * cos(y) - dz * sin(y)) / l, z = (dx * sin(y) + dz * cos(y)) / l; B.moves.hit(x, z, { light: .55, heavy: 1, answer: 1.35 }[k]); if (!ev.skill || ev.combo) { B.moves.freeze(STILL[k] * (reduced ? .5 : 1)); still = STILL[k]; } contact(point, B, me); sparks(point, dx / l * .2 - dx / l, dz / l * .2 - dz / l, { light: 4, heavy: 9, answer: 16 }[k], { light: .7, heavy: 1, answer: 1.35 }[k], ev.answer ? GOLD : STEEL); play(k === 'light' ? 'blade' : 'clank', { light: .28, heavy: .5, answer: .7 }[k], 0, k === 'light' ? 1.25 : 1.05); if (k !== 'light') splash(e.x - dx / l * .4, e.z - dz / l * .4, .7, dx / l, dz / l); } return false;
      case 'duel': {
        if (ev.state === 'kneel') { play('clank', .8, 0, .7); play('splash', .6, .32); } else if (ev.state === 'stumble') play('scrape', .45); else if (ev.state === 'turn') { play('toll', .7, .9, 1.3); } return true; }
      case 'perfect': { B.blade(hilt, tip); way.subVectors(tip, hilt).normalize(); const at = mirror.on ? mirror.at : ev.left || me; point.set(at.x, at.y + 1.05, at.z); c.set(at.x - e.x, 0, at.z - e.z).normalize(); const s = ev.from.cue?.n ?? e.duel?.n ?? 0; way.set(c.x * .5 + (s === 1 ? -c.z : s === 0 ? c.z : 0), s === 2 ? -.5 : .15, c.z * .5 + (s === 1 ? c.x : s === 0 ? -c.x : 0)); mirror.strike(point, way); slowT = 0; play('crack', .75, 0, 1.5); play('home', .5, .03, 1.5); play('open', .35, .1, 1.3); splash(at.x, at.z, .8); light?.dim(reduced ? .1 : .22, point, .5); return true; }
      case 'impact': if (ev.blow) { B.blade(hilt, tip); if (ev.n === 2 || tip.y < e.y + .5) { const x = e.x + sin(e.yaw) * 3, z = e.z + cos(e.yaw) * 3; splash(x, z, 1.9, sin(e.yaw), cos(e.yaw)); play('splash', .8); play('land', .35, 0, 1.3); court()?.ripple(x, z, 1.3); } } return true;
      case 'warn': if (ev.n > 0 || e.duel?.state === 'strike') lit = .001; return true;
      case 'roar': case 'phase': return true;
      case 'death': deadT = 0; slowT = .12; play('clank', .8, 0, .6); play('toll', .55, .25, .8); mirror.stop(); return true;
    }
    return ['weak', 'weakhit', 'shut', 'stuck', 'clasp', 'guard', 'seam', 'shaken', 'stagger'].includes(ev.type);
  }
  function creature(f, e, dt) {
    if (!is(e)) return giants.creature(f, e, dt); const B = beast(e); if (!B?.duel) return; if (F !== f || last !== B) start(f, B); const me = f.player, D = e.duel, k = slow(), M = B.moves; still = max(0, still - dt);
    eye.set(me.x, me.y + 1.25, me.z); wind.set(sin(age * .7) * .5, 0, .4); let quick = 0;
    if (e.hp <= 0) { deadT += dt * (deadT < .25 ? .45 : 1); B.deadT = deadT; B.clip('death', deadT); quick = 1; fell(B, e); }
    else if (D) { const q = e.cue, t = D.state === 'strike' && q ? q.t : D.t, id = D.count * 100 + D.n * 10 + (D.state === 'strike' ? 1 : 0); if (id !== count) { count = id; shown = max(0, t - DT); } else shown = min(t, max(t - DT, shown + dt)); choose(M, e, shown - t); quick = D.state === 'strike' || D.state === 'stumble' || D.state === 'kneel' ? 1 : 0; }
    else B.clip('calm', age);
    B.step(dt, { eye, wind, quick }); B.blade(hilt, tip); blade.add(hilt, tip, dt); blade.draw(TEAL, WHITE, reduced ? .6 : 1);
    const v = blade.speed; if (e.hp > 0 && v > 17 && age - heard.swish > .34) { heard.swish = age; play('swish', min(.75, v / 45), -.0, 1.15 + random() * .15); } if (tip.y < (court()?.level ?? 0) + .06 && v > 4 && random() < .5) splash(tip.x, tip.z, min(1, v / 20));
    // the light on its blade: a short gleam from the guard to the point says: now it comes
    if (lit > 0 && e.cue && e.hp > 0) { const u = (e.cue.t - (e.cue.duration - .42)) / .24; if (u > 0 && u < 1) { a.lerpVectors(hilt, tip, u); b.lerpVectors(hilt, tip, max(0, u - .25)); ink.stroke(a, b, .11, WHITE, .9 * (1 - u * .5), .2); K.orb(a, .16 + .12 * sin(u * 3.14), 0xbffff4, .9, 0, 8); } else if (u >= 1) lit = 0; }
    mirror.frame(dt, k); slowT += dt; pour(dt, k); const q = court(); if (q) q.reflect([B.rig.meshes.body, B.rig.meshes.blade, B.rig.meshes.light, you.away]);
  }
  const once = new Set(), at_ = (t, s, go) => { if (deadT > s && !once.has(t)) { once.add(t); go(); } };
  function fell(B, e) { if (deadT < .05) once.clear(); const R = B.root.position, y = B.root.rotation.y; at_('sword', 1.75, () => { B.bone('hand_r', a); splash(a.x, a.z, 1.1); play('clank', .6, 0, 1.15); }); at_('knee', 1.85, () => { splash(R.x + .2, R.z, 1); play('splash', .4, 0, 1.2); }); at_('knees', 2.25, () => { splash(R.x - .2, R.z, .9); play('scrape', .25); }); at_('lies', 5.9, () => { B.bone('chest', a); splash(a.x, a.z, 1.7); play('splash', .6, 0, .8); play('land', .3, 0, 1.1); court()?.ripple(a.x, a.z, 1.3); }); at_('still', 7, () => play('home', .4, 0, .7)); }
  function pour(dt, k) { const y = (court()?.level ?? 0) + .01; for (const d of drops) { if (d.t >= d.life) continue; const h = dt * k; d.t += h; d.v.y -= 9 * h; d.p.addScaledVector(d.v, h); if (d.p.y < y && d.v.y < 0) { d.t = 9; continue; } const u = 1 - d.t / d.life; a.copy(d.p).addScaledVector(d.v, -.022); ink.stroke(d.p, a, d.s, d.c, .9 * min(1, u * 2.5), .3); } }
  // your own blade: the way it really went
  function arm(f, m, o) { armed = false; if (!F || f !== F || !m?.userData.length) return; const fam = o.stats?.family; if (fam === 'bow' || fam === 'staff' || fam === 'book' || fam === 'wand') return; m.updateWorldMatrix(true, false); myHilt.set(0, .12, 0).applyMatrix4(m.matrixWorld); myTip.set(0, m.userData.length, 0).applyMatrix4(m.matrixWorld); armed = true; mine.add(myHilt, myTip, o.dt || 1 / 60); const A = f.hero.action; if (A?.kind === 'swing') mine.draw(A.answer ? GOLD : 0x9fd8ff, A.answer ? 0xfff3c8 : WHITE, A.answer ? 1 : .8); }
  const balls = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0, r: .5 })), body = B => { ['head', 'chest', 'hips', 'shin_l', 'shin_r', 'fore_r'].forEach((k, i) => { B.bone(k, b); Object.assign(balls[i], { x: b.x, y: b.y, z: b.z, r: [.34, .5, .46, .25, .25, .22][i] }); }); return balls; };
  return over(Object.create(giants), {
    get dueling() { return !!F; }, is: e => is(e) || giants.is(e), cue, creature, arm, slow,
    spot(out, e, me, B = beast(e)) { if (!is(e) || !B?.duel) return giants.spot(out, e, me, B); return contact(out, B, me || e); },
    at: e => (is(e) ? beast(e)?.root.position || e : giants.at(e)), body: e => (is(e) && beast(e)?.duel ? body(beast(e)) : giants.body(e)), away: (e, me) => (is(e) ? hypot(e.x - me.x, e.z - me.z) : giants.away(e, me)), room: e => (is(e) ? 1.1 : giants.room(e)), top: e => (is(e) ? 3.9 : giants.top(e)),
    frame(f, dt, o) { age += dt; low = !!o.low; reduced = !!o.reduced; giants.frame(f, dt, o); K.sound.update(f, { sivarre: 1 }); },
    ending: e => (is(e) ? deadT < DEATH : giants.ending(e)), ready(id) { if (id === 'sivarre') { if (!warm) { warm = true; K.sound.update({ enemies: [{ boss: id }] }, { sivarre: 1 }); } mirror.warm(); } else giants.ready(id); },
    clear(keep) { giants.clear(keep); F = null; mirror.stop(); blade.reset(); mine.reset(); once.clear(); }, dispose() { mirror.dispose(); },
    get voice() { return giants.voice; }, get K() { return K; },
  });
}

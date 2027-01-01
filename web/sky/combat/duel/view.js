// SIVARRE IN THE FIGHT: what the rules say (rt_duel.js) becomes a body that moves, a blade that draws its way, water that answers, your mirror image that breaks, and a death.
// It stands in front of view_giant.js and answers for this one boss only; every other giant goes on to that file as before. Nothing here is ever read by the rules.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { DT } from '../rt_space.js';
import { isDuel } from '../rt_duel.js';
import { COURT } from '../../places/skerry_court.js';
import { choose } from './moves.js';
import { createMirror } from './mirror.js';
import { createTrail } from './trail.js';
import { ACT, DEATH, END, ending, FLASH, GRACE, MOVES, SLASH, SLASHES, SLOW, STILL } from './table.js';
import { duelEars } from './ears.js';
import { hush, under } from './words.js';
import { quiet } from './quiet.js';
import { farewell } from './farewell.js';
const { sin, cos, min, max, abs, hypot, atan2, random, exp } = Math, V = () => new T.Vector3(), soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const WATER = 0xcff7ff, TEAL = 0x66e6d6, WHITE = 0xffffff, GOLD = 0xffd070, STEEL = 0xbfe9ff;
const over = (o, q) => Object.defineProperties(o, Object.getOwnPropertyDescriptors(q)); // like Object.assign, but a getter stays a getter
export function withDuel(giants, { ink, light, scene, you, floor, beast, camera, cam, audio, zh = false }) {
  const mirror = createMirror({ scene, you }), blade = createTrail(ink, { life: .17, from: 8, to: 26, inner: .42 }), mine = createTrail(ink, { ...SLASH }), K = giants.K, a = V(), b = V(), c = V(), hilt = V(), tip = V(), head_ = V(), myHilt = V(), myTip = V(), eye = V(), wind = V();
  const drops = Array.from({ length: 90 }, () => ({ t: 9, life: 1, p: V(), v: V(), s: .05, c: WHITE })); let nd = 0, slowT = 9, F = null, armed = false, count = -1, shown = 0, last = null, low = false, reduced = false, heard = { swish: -9 }, age = 0, still = 0, deadT = 0, lit = 0, warm = false;
  const ears = duelEars(audio), swing = V(), before = V(), say = (k, v = 1, lag = 0, r = 1) => ears.say(k, v, lag, r); let wet = -9, act = 1, voiced = -9, waved = -1;
  const effort = k => { if (age - voiced > .5) { voiced = age; say(k, .75, 0, .97 + random() * .07); } };
  const court = () => beast({ id: 'sivarre', boss: 'sivarre', species: 'sivarre' })?.court || last?.court || null, play = (k, v = 1, lag = 0, rate = 1) => K.sound.play(k, v, lag, rate), is = e => !!e && isDuel(e);
  const slow = () => (slowT < SLOW.hold ? SLOW.rate : slowT < SLOW.hold + SLOW.back ? SLOW.rate + (1 - SLOW.rate) * soft((slowT - SLOW.hold) / SLOW.back) : 1);
  const drop = (p, v, s, life, col) => { const d = drops[nd++ % drops.length]; d.p.copy(p); d.v.copy(v); d.s = s; d.life = life; d.t = 0; d.c = col; };
  function splash(x, z, k, dx = 0, dz = 0) { const q = court(), y = q?.level ?? COURT.y + .08; q?.ripple(x, z, min(1.4, .5 + k * .6)); const n = Math.round((low ? 5 : 9) * k * (reduced ? .5 : 1)); for (let i = 0; i < n; i++) { const t = random() * 6.28, r = (.5 + random()) * k; a.set(x + sin(t) * .15, y, z + cos(t) * .15); b.set(sin(t) * r + dx * (.6 + random()), (1.4 + random() * 2.6) * (.5 + .5 * k), cos(t) * r + dz * (.6 + random())); drop(a, b, .035 + random() * .035, .5 + random() * .4, WATER); } }
  function sparks(at, dx, dz, n, k, col) { if (reduced) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const t = atan2(dx, dz) + (random() - .5) * 2.4, r = (2.2 + random() * 3.4) * k; b.set(sin(t) * r, 1 + random() * 3.2 * k, cos(t) * r); drop(at, b, .02 + random() * .03, .22 + random() * .3, i % 3 ? col : WHITE); } }
  // where your blade meets it: the part of its body that is nearest to the blade, on your side of it
  const PARTS = ['chest', 'hips', 'upper_r', 'fore_r', 'upper_l', 'thigh_r', 'thigh_l', 'shin_r', 'shin_l'];
  function contact(out, B, me) { let best = 1e9; const along = armed; for (const k of PARTS) { B.bone(k, b); if (along) { c.subVectors(myTip, myHilt); const l = c.lengthSq() || 1, u = min(1, max(.35, a.subVectors(b, myHilt).dot(c) / l)); a.copy(myHilt).addScaledVector(c, u); } else a.set(me.x, me.y + 1.2, me.z); const d = a.distanceTo(b) + max(0, b.y - me.y - 2.1) * 2; if (d < best) { best = d; out.copy(b); eye.copy(a); } } c.subVectors(eye, out); const l = c.length() || 1; return out.addScaledVector(c, min(.3, l) / l); }
  function start(f, B) { quiet('fight'); court()?.sea.open(1); F = f; last = B; count = -1; slowT = 9; blade.reset(); mine.reset(); deadT = 0; still = 0; mirror.stop(); mirror.warm(); act = 1; waved = -1; ears.load(); ears.tune(0, .8); B.moves.landed = (q, i) => { const k = f.enemies.find(is)?.duel?.state; const s = k === 'strike' || k === 'stumble' ? 1 : .55; splash(q.wx, q.wz, s * .45); play('plop', .22 * s, 0, .9 + random() * .3); }; }
  // would this dodge be one of the last moment? (the rules decide it a moment later; until then only the glass is there)
  const foreseen = (f, e) => { const q = e.cue, s = q?.marks?.[0]; if (!s || s.started) return false; const until = q.duration - q.t; return until > -DT && until < GRACE + .03; };
  const point = V(), way = V();
  function cue(ev) {
    const e = [ev.from, ev.source, ev.to, ev].find(q => is(q)), f = F; if (!e) { if (f && ev.type === 'dodge' && ev.to === f.player) { const q = f.enemies.find(is); if (q?.hp > 0 && foreseen(f, q)) mirror.leave(true); } return giants.cue(ev); }
    const B = beast(e); if (!B?.duel) return false; const me = f?.player;
    switch (ev.type) {
      case 'hit': if (ev.to === e) { const dx = e.x - (ev.from?.x ?? me.x), dz = e.z - (ev.from?.z ?? me.z), l = hypot(dx, dz) || 1, k = ev.answer ? 'answer' : ev.heavy || ev.tier === 'third' ? 'heavy' : 'light'; if (ev.tier === 'tick') return false; const y = e.yaw, x = (dx * cos(y) - dz * sin(y)) / l, z = (dx * sin(y) + dz * cos(y)) / l; B.moves.hit(x, z, { light: .55, heavy: 1, answer: 1.35 }[k]); if (!ev.skill || ev.combo) { B.moves.freeze(STILL[k] * (reduced ? .5 : 1)); still = STILL[k]; } B.lit(FLASH[k] * (reduced ? .5 : 1)); contact(point, B, me); sparks(point, dx / l * .2 - dx / l, dz / l * .2 - dz / l, { light: 4, heavy: 9, answer: 16 }[k], { light: .7, heavy: 1, answer: 1.35 }[k], ev.answer ? GOLD : STEEL); play(k === 'light' ? 'blade' : 'clank', { light: .28, heavy: .5, answer: .7 }[k], 0, k === 'light' ? 1.25 : 1.05); if (k !== 'light') splash(e.x - dx / l * .4, e.z - dz / l * .4, .7, dx / l, dz / l); } return false;
      case 'duel': {
        if (ev.state === 'kneel') { play('clank', .8, 0, .7); play('splash', .6, .32); say('gasp', .9, .1); } else if (ev.state === 'stumble') { play('scrape', .45); say('hurt', .8); } else if (ev.state === 'turn') { court()?.cracks.close(); say('draw', .8, .9); say('ha3', .8, 1.85); act = e.phase; ears.tune(act - 1, 1.6); under('act' + act, zh, 3); } return true; }
      case 'perfect': { B.blade(hilt, tip); way.subVectors(tip, hilt).normalize(); const at = mirror.on ? mirror.at : ev.left || me; point.set(at.x, at.y + 1.05, at.z); c.set(at.x - e.x, 0, at.z - e.z).normalize(); way.copy(swing).normalize().multiplyScalar(.8).addScaledVector(c, .5); way.y += .12; mirror.strike(point, way); slowT = 0; say('glass', .95) || play('crack', .75, 0, 1.5); play('home', .5, .03, 1.5); play('open', .35, .1, 1.3); splash(at.x, at.z, .8); light?.dim(reduced ? .1 : .22, point, .5); return true; }
      case 'impact': if (ev.blow) { B.blade(hilt, tip); const M = ev.id || e.duel?.move; if (M === 'still') { burst(e); return true; } if (M === 'wave') return true; if (M === 'crescent') { for (let i = 0; i < 9; i++) { const t = e.yaw + i * .698; court()?.ripple(e.x + sin(t) * 4.4, e.z + cos(t) * 4.4, .5); if (i % 2) splash(e.x + sin(t) * 4, e.z + cos(t) * 4, .6, sin(t), cos(t)); } return true; } if (M === 'dive' || M === 'breaker') { splash(e.x, e.z, 2.6); for (let i = 0; i < 10; i++) { const t = i * .628; splash(e.x + sin(t) * 1.5, e.z + cos(t) * 1.5, .9, sin(t) * 3, cos(t) * 3); } say('burst', .55, 0, 1.3); court()?.ripple(e.x, e.z, 1.4); if (M === 'breaker') { const x = e.x + sin(e.yaw) * 2, z = e.z + cos(e.yaw) * 2; court()?.cracks.open(x, z, e.yaw, act); play('crack', .9, 0, .62); play('land', .7, .02, .6); for (let i = 0; i < 14; i++) { const t = i * .449; a.set(x + sin(t) * .5, (court()?.level ?? e.y) + .05, z + cos(t) * .5); b.set(sin(t) * (2 + random() * 2), 2.4 + random() * 3, cos(t) * (2 + random() * 2)); drop(a, b, .05 + random() * .05, .8 + random() * .4, i % 3 ? WATER : WHITE); } } } if (tip.y < e.y + .5) { const x = e.x + sin(e.yaw) * 3, z = e.z + cos(e.yaw) * 3; splash(x, z, 1.9, sin(e.yaw), cos(e.yaw)); play('splash', .8); play('land', .35, 0, 1.3); court()?.ripple(x, z, 1.3); } } return true;
      case 'knock': play('land', .8, 0, .8); play('scrape', .7, .16, .85); return true;
      case 'warn': if (ev.id === 'still') say('still', .7); waved = -1; if (ev.n > 0 || e.duel?.state === 'strike') lit = .001; return true;
      case 'roar': case 'phase': return true;
      case 'death': deadT = 0; slowT = -.55; quiet('scene'); hush(); say('hurt', .9); ears.hold(DEATH + .6); { const B = last; if (B) { B.blade(hilt, tip); contact(point, B, me || e); sparks(point, 0, 0, 22, 1.5, GOLD); } } play('clank', .8, 0, .6); play('toll', .55, .25, .8); mirror.stop(); return true;
    }
    return ['weak', 'weakhit', 'shut', 'stuck', 'clasp', 'guard', 'seam', 'shaken', 'stagger'].includes(ev.type);
  }
  function creature(f, e, dt) {
    if (!is(e)) return giants.creature(f, e, dt); const B = beast(e); if (!B?.duel) return; if (F !== f || last !== B) start(f, B); const me = f.player, D = e.duel, k = slow(), M = B.moves; still = max(0, still - dt);
    eye.set(me.x, me.y + 1.25, me.z); wind.set(sin(age * .7) * .5, 0, .4); let quick = 0;
    if (e.hp <= 0) { deadT = ending(deadT, dt); B.deadT = deadT; B.clip('death', deadT); quick = 1; fell(B, e, dt); }
    else if (D) { const q = e.cue, t = D.state === 'strike' && q ? q.t : D.t, id = D.count * 100 + D.n * 10 + (D.state === 'strike' ? 1 : 0); if (id !== count) { count = id; shown = max(0, t - DT); } else shown = min(t, max(t - DT, shown + dt)); choose(M, e, shown - t); quick = D.state === 'strike' || D.state === 'stumble' || D.state === 'kneel' ? 1 : 0; }
    else B.clip('calm', age);
    B.step(dt, { eye, wind, quick }); B.blade(hilt, tip); B.root.position.blade = tip; B.root.position.head = B.bone('head', head_); /* lens.js keeps them in the picture */ if (dt > 0) { swing.subVectors(tip, before); before.copy(tip); } blade.add(hilt, tip, dt); blade.draw(ACT[act - 1].trail, ACT[act - 1].edge, reduced ? .6 : 1); if (e.hp > 0) water(e, dt, v_());
    const v = blade.speed; if (e.hp > 0 && v > 17 && age - heard.swish > .34) { heard.swish = age; if (v > 24 && e.duel?.state === 'strike') effort(e.duel.move === 'dive' || e.duel.move === 'breaker' || e.duel.move === 'flood' && e.duel.n > 3 ? 'ha3' : random() < .5 ? 'ha1' : 'ha2'); play('swish', min(.75, v / 45), -.0, 1.15 + random() * .15); } if (tip.y < (court()?.level ?? 0) + .06 && v > 4 && random() < .5) splash(tip.x, tip.z, min(1, v / 20));
    // the light on its blade: a short gleam from the guard to the point says: now it comes
    if (lit > 0 && e.cue && e.hp > 0) { const u = (e.cue.t - (e.cue.duration - .42)) / .24; if (u > 0 && u < 1) { a.lerpVectors(hilt, tip, u); b.lerpVectors(hilt, tip, max(0, u - .25)); ink.stroke(a, b, .11, WHITE, .9 * (1 - u * .5), .2); K.orb(a, .16 + .12 * sin(u * 3.14), 0xbffff4, .9, 0, 8); } else if (u >= 1) lit = 0; }
    if (f.hero.hurled?.low && dt > 0 && age - wet > .1) { wet = age; const q = f.hero.hurled; for (const o of [-.22, .28]) splash(me.x + cos(q.yaw) * o, me.z - sin(q.yaw) * o, .3, sin(q.yaw) * 1.6, cos(q.yaw) * 1.6); } mirror.frame(dt, k); slowT += dt; pour(dt, k); const q = court(); if (q) q.reflect([B.rig.meshes.body, B.rig.meshes.blade, B.rig.meshes.light, you.away]);
  }
  const once = new Set(), at_ = (t, s, go) => { if (deadT > s && !once.has(t)) { once.add(t); go(); } };
  function fell(B, e, dt) {
    if (deadT < .05) once.clear(); const R = B.root.position, q = court();
    at_('sword', 1.62, () => { B.blade(hilt, tip); a.lerpVectors(hilt, tip, .4); splash(a.x, a.z, .9); say('clash', .8, 0, .8) || play('clank', .6, 0, 1.15); play('home', .5, .05, 1.3); q?.ripple(a.x, a.z, 1.2); }); at_('ring', 1.95, () => play('clank', .22, 0, 1.5));
    at_('knee', 1.85, () => { splash(R.x + .2, R.z, .8); play('splash', .35, 0, 1.2); }); at_('knees', 2.25, () => { splash(R.x - .2, R.z, .7); play('scrape', .2); }); at_('breath', 2.5, () => say('gasp', .75)); at_('crack', END.crack[0], () => { say('glass', .55, 0, 1.25) || play('crack', .5, 0, 1.6); });
    at_('words', 4.75, () => { under('last', zh, 2.6); say('last', .9, .1); }); at_('lies', 7.3, () => { B.bone('chest', a); splash(a.x, a.z, 1.5); play('splash', .55, 0, .8); play('land', .3, 0, 1.1); q?.ripple(a.x, a.z, 1.3); }); at_('light', END.light[0] + .2, () => say('still', .5)); at_('away', END.fade[0], () => play('home', .45, 0, .7));
    farewell(B, q, deadT, dt); const g = (deadT - END.light[0]) / (END.twin[1] - END.light[0]); if (g > 0 && g < .85 && random() < dt * (low ? 22 : 38)) { const t = random() * 6.28, r = random() * 1.2; a.set(R.x + .5 + sin(t) * r, (q?.level ?? R.y) + .05 + random() * .4, R.z + cos(t) * r); b.set((random() - .5) * .5, 2.3 + random() * 1.6, (random() - .5) * .5); drop(a, b, .018 + random() * .022, .7 + random() * .6, WHITE); } // the light runs out, and glitters a while over the water
  }
  function pour(dt, k) { const y = (court()?.level ?? 0) + .01; for (const d of drops) { if (d.t >= d.life) continue; const h = dt * k; d.t += h; d.v.y -= 9 * h; d.p.addScaledVector(d.v, h); if (d.p.y < y && d.v.y < 0) { d.t = 9; continue; } const u = 1 - d.t / d.life; a.copy(d.p).addScaledVector(d.v, -.022); ink.stroke(d.p, a, d.s, d.c, .9 * min(1, u * 2.5), .3); } }
  const v_ = () => blade.speed, E1 = V(), E2 = V(), E3 = V(), E4 = V();
  // water that fights along: the wave that runs from the blade, and the quiet before everything rises
  let wall = 9; const wallAt = V();
  function burst(e) { wall = 0; wallAt.set(e.x, e.y, e.z); say('burst', 1) || play('splash', 1); play('land', .5); for (let i = 0; i < 14; i++) { const t = i * .449; splash(e.x + sin(t) * 2.4, e.z + cos(t) * 2.4, 1.3, sin(t) * 4, cos(t) * 4); } court()?.ripple(e.x, e.z, 1.4); }
  function crest(A, B, h, lean, k, h2 = h) { // one piece of a standing wave between two points on the floor; lean: metres its top hangs over
    const y = court()?.level ?? 0; E1.copy(A).setY(y); E2.copy(B).setY(y); E3.copy(B).setY(y + h2).add(lean); E4.copy(A).setY(y + h).add(lean); ink.quad(E1, E2, E3, E4, ACT[act - 1].trail, .18 * k, .5 * k); E1.copy(E4).lerp(a.copy(A).setY(y), .22); E2.copy(E3).lerp(b.copy(B).setY(y), .22); ink.quad(E1, E2, E3, E4, WHITE, .1 * k, .9 * k);
  }
  function water(e, dt) {
    const q = e.cue, D = e.duel; wall += dt;
    if (wall < .7) { const u = wall / .7, r = 1 + 7 * soft(u * 1.25), h = 2.1 * sin(3.14 * min(1, u * 1.1 + .1)) * (1 - u * .4), n = low ? 20 : 32, k = (1 - u) * (reduced ? .5 : 1); for (let i = 0; i < n; i++) { const t0 = i / n * 6.2832, t1 = (i + 1) / n * 6.2832; hilt_.set(wallAt.x + sin(t0) * r, 0, wallAt.z + cos(t0) * r); tip_.set(wallAt.x + sin(t1) * r, 0, wallAt.z + cos(t1) * r); way.set(sin(t0), 0, cos(t0)).multiplyScalar(.5 * h * .5); crest(hilt_, tip_, h * (.78 + .14 * sin(t0 * 5) + .08 * sin(t0 * 11)), way, k, h * (.78 + .14 * sin(t1 * 5) + .08 * sin(t1 * 11))); } }
    if (!q || D?.state !== 'strike') return;
    if (D.move === 'wave') { const t = q.t - (q.duration - .37); if (t > 0 && t < .62) { const s = sin(q.yaw), c_ = cos(q.yaw), far = 1.4 + 10.6 * min(1, t / .40), k = t < .4 ? 1 : max(0, 1 - (t - .4) / .22), w = MOVES.wave.blows[0].wide / 2 + .1; way.set(s * .55, 0, c_ * .55); for (let i = -3; i < 3; i++) { const u0 = i / 3, u1 = (i + 1) / 3, f0 = far - u0 * u0 * .5, f1 = far - u1 * u1 * .5; hilt_.set(e.x + s * f0 + c_ * u0 * w, 0, e.z + c_ * f0 - s * u0 * w); tip_.set(e.x + s * f1 + c_ * u1 * w, 0, e.z + c_ * f1 - s * u1 * w); crest(hilt_, tip_, (1 - .62 * u0 * u0) * .95 * min(1, t * 9), way, k, (1 - .62 * u1 * u1) * .95 * min(1, t * 9)); } const n = Math.floor(t / .05); if (n !== waved) { if (waved < 0) say('wave', .9) || play('surf', .5); waved = n; if (t < .42) splash(e.x + s * far, e.z + c_ * far, .8, s * 4, c_ * 4); } } }
    if (D.move === 'still' && q.t < q.duration && random() < dt * (low ? 26 : 44)) { const t = random() * 6.28, r = 1.5 + random() * 6, u = q.t / q.duration; a.set(e.x + sin(t) * r, (court()?.level ?? 0) + .03, e.z + cos(t) * r); b.set(-sin(t) * .6, 2 + 2.4 * u, -cos(t) * .6); drop(a, b, .03 + .03 * u, .5 + .3 * u, WATER); if (random() < .3) court()?.ripple(a.x, a.z, .25 + .3 * u); }
  }
  const hilt_ = V(), tip_ = V();
  // your own blade: the way it really went
  function arm(f, m, o) { armed = false; if (!F || f !== F || !m?.userData.length) return; const fam = o.stats?.family; if (fam === 'bow' || fam === 'staff' || fam === 'book' || fam === 'wand') return; m.updateWorldMatrix(true, false); myHilt.set(0, .12, 0).applyMatrix4(m.matrixWorld); myTip.set(0, m.userData.length, 0).applyMatrix4(m.matrixWorld); armed = true; mine.add(myHilt, myTip, o.dt || 1 / 60); const A = f.hero.action; if (A?.kind === 'swing') { const k = A.answer || A.combo === 3 ? SLASHES.strong : SLASHES.plain; mine.draw(k[0], k[1], reduced ? .6 : 1); } }
  const balls = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 0, r: .5 })), body = B => { ['head', 'chest', 'hips', 'shin_l', 'shin_r', 'fore_r'].forEach((k, i) => { B.bone(k, b); Object.assign(balls[i], { x: b.x, y: b.y, z: b.z, r: [.34, .5, .46, .25, .25, .22][i] }); }); return balls; };
  return over(Object.create(giants), {
    get dueling() { return !!F; }, is: e => is(e) || giants.is(e), cue, creature, arm, slow,
    spot(out, e, me, B = beast(e)) { if (!is(e) || !B?.duel) return giants.spot(out, e, me, B); return contact(out, B, me || e); },
    at: e => (is(e) ? beast(e)?.root.position || e : giants.at(e)), body: e => (is(e) && beast(e)?.duel ? body(beast(e)) : giants.body(e)), away: (e, me) => (is(e) ? hypot(e.x - me.x, e.z - me.z) : giants.away(e, me)), room: e => (is(e) ? 1.1 : giants.room(e)), top: e => (is(e) ? 3.9 : giants.top(e)),
    frame(f, dt, o) { age += dt; low = !!o.low; reduced = !!o.reduced; giants.frame(f, dt, o); if (F) { ears.step(dt); if (f?.hero && !(f.hero.hp > 0)) ears.tune(-1, 2); } K.sound.update(f, { sivarre: 1 }); },
    ending: e => (is(e) ? deadT < DEATH : giants.ending(e)), ready(id) { if (id === 'sivarre') { if (!warm) { warm = true; K.sound.update({ enemies: [{ boss: id }] }, { sivarre: 1 }); } mirror.warm(); } else giants.ready(id); },
    clear(keep) { giants.clear(keep); if (F) { court()?.cracks.close(); ears.stop(); hush(); quiet(''); court()?.sea.open(0); } F = null; wall = 9; mirror.stop(); blade.reset(); mine.reset(); once.clear(); }, dispose() { ears.stop(); hush(); quiet(''); mirror.dispose(); },
    // the last scene is over by itself, or with one tap; then the reward may come
    async last(wait) { let tap = false; const from = performance.now(), go = () => { if (performance.now() - from > END.tap * 1000) tap = true; }, T = globalThis; T.addEventListener?.('pointerdown', go, true); T.addEventListener?.('keydown', go, true); for (let i = 0; i < DEATH * 10 && !tap; i++) await wait(100); T.removeEventListener?.('pointerdown', go, true); T.removeEventListener?.('keydown', go, true); if (tap) { hush(); ears.stop(); } quiet('after'); },
    get voice() { return giants.voice; }, get K() { return K; },
  });
}

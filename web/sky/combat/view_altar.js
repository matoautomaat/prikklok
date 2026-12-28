// 65 Altar of Still Water in a fight, the short film of five seconds (the long one, for the last blow: finale_65.js). Two hands make the sign, one drop falls, the ground becomes black
// still water; for a moment the altar stands behind it with its candles lit. The cuts hang in the air as thin lines; then nothing, for a breath, every line at once, and the water burns violet.
// All of it on the beats of the rules (rt_does_altar.js). The altar and the fire are those of the long film (finale_65_stage.js), fetched only for who has this spell; not there yet: the rest goes on without.
// The lens: spell_scene.js · the sound: sound_more_starless.js · marks: spell_kit.js.
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { BufferGeometry, Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, min, max, PI, floor } = Math, TAU = PI * 2, K = 1 / 60, W = SPELLS[65], LAST = W.first + W.every * (W.beats - 1), GONE = W.fire + 84;
const NIGHT = 0x04070f, DEEP = 0x0b2036, FOAM = 0xdcefff, VIOLET = 0x7a3cf0, PALE = 0xe9dcff, FIRE = 0x8a24e8, HOT = 0xffd0f4;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a));
//            blade       right arm      chest          weight         left arm
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], DROP = [16, 37]; // ticks: it lets go, it is on the ground
POSE[65] = (row, a, t) => {
  const n = t / K; set(row, [.1, -1.35, .06, .02, .62, 0, .12, 0, 0, .1, 0, -.06, .02, .62], span(n, 0, 11)); // both hands before your breast: the sign
  set(row, [.2, -1.3, .5, -.75, .5, 0, -.04, 0, 0, .06, 0, -.5, -.75, .5], span(n, W.open - 4, W.first)); row[7] += .012 * sin(t * 2.4) * span(n, W.first, W.first + 20); // and then you only stand there; nobody sees what cuts
  set(row, [.2, -1.2, .4, -.7, .5, .22, 0, 0, .02, .1, .03, .7, .35, 1], span(n, W.fire - 8, W.fire - 1)); // one hand out, and it burns
  set(row, HOME, span(n, W.busy - 18, W.busy));
};

// So small and so far off on a small phone, the tiniest faces of the altar (tiles, candle sticks) are less than a point: they stay out. share: how much of its surface is kept
export function plain(geo, share = .95) {
  const P = geo.attributes.position, I = geo.index, n = (I ? I.count : P.count) / 3, at = i => I ? I.getX(i) : i, a = new Vector3(), b = new Vector3(), c = new Vector3(), size = new Float32Array(n), list = Array.from({ length: n }, (_, i) => i); let all = 0;
  for (let i = 0; i < n; i++) { a.fromBufferAttribute(P, at(i * 3)); b.fromBufferAttribute(P, at(i * 3 + 1)).sub(a); c.fromBufferAttribute(P, at(i * 3 + 2)).sub(a); all += size[i] = b.cross(c).length(); }
  list.sort((x, y) => size[y] - size[x]); const keep = []; let sum = 0; for (const i of list) { if (sum >= all * share) break; sum += size[i]; keep.push(at(i * 3), at(i * 3 + 1), at(i * 3 + 2)); }
  const g = new BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(keep); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; return g;
}

export default { ids: [65], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), away = V(), side = V(); let on = null, after = null, stage = null, asked = false, gone = false; // on: { n, reach, x, y, z, hit, spots, blow } · after: the fight is over, the fire still burns out
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(13 + k); }, foes = f => { for (const id of on.hit) { const e = kit.byId(id); if (e?.hp > 0) f(e); } };
  function fetchStage() { asked = true; import('./finale_65_stage.js').then(async m => { const G = await m.altar(); if (gone) return; const tower = m.tower(G), fire = m.fire(kit.low, .5); tower.mesh.visible = false; tower.mesh.name = 'spell-altar-short'; light(tower.mesh.children[0]); stage = { tower, fire }; kit.scene.add(tower.mesh, fire.mesh); }).catch(() => {}); }
  let full = null, few = null; const light = body => { full ??= body.geometry; body.geometry = kit.low ? few ??= plain(full) : full; };
  const hide = () => { if (stage) stage.tower.mesh.visible = stage.fire.mesh.visible = false; };

  function sign(n) { // light between the palms, and the drop that falls from it
    const k = span(n, 4, 14) * (1 - span(n, DROP[0] + 4, DROP[1] + 6)); kit.palm(a, 'l'); kit.palm(b, 'r'); a.add(b).multiplyScalar(.5);
    if (k > .01) { kit.style(VIOLET, PALE, k, .8).board('glow', a, .95 + .1 * sin(kit.age * 31)); kit.style(VIOLET, 0xffffff, k, .85).board('star', a, .6 * k, undefined, kit.age * 2); kit.light(VIOLET, .7 * k, a); }
    const u = (n - DROP[0]) / (DROP[1] - DROP[0]); if (u > 0 && u < 1) { c.copy(a); c.y = mix(a.y, on.y, u * u); b.copy(c); b.y += .1 + .5 * u; kit.style(FOAM, 0xffffff, .9, .8).beam('line', b, c, .015, .06); kit.style(FOAM, 0xffffff, 1, .8).board('dot', c, .17); on.dx = a.x; on.dz = a.z; }
  }
  function lake(n, burn) { // black and still: only the rings of that one drop go over it, and a rim that hardly moves
    const go = span(n, DROP[1] - 1, W.first), k = go * (1 - smooth((burn - .2) / .8)), R = on.reach * go; if (k <= .01) return; if (!after) kit.look?.eclipse?.(.68 * k, 0); kit.as(0); // the water is black, whoever you are
    kit.style(NIGHT, DEEP, .94 * k, 0).flat('glow', on.x, on.y, on.z, R * 1.32, 0, .035); kit.style(NIGHT, DEEP, .9 * k, 0).flat('glow', on.x, on.y, on.z, R * 1.05, .7, .045); kit.as(65);
    kit.style(VIOLET, FOAM, .55 * k, .6).hoop('line', on.x, on.y, on.z, R * .985, R, { times: 3, h0: .07, h1: .07 });
    const s = (n - DROP[1]) * K; for (let i = 0; i < 4; i++) { const r = (s - i * .24) * 5.2, f = k * (1 - r / on.reach) * .85; if (r > .05 && f > .01) kit.style(FOAM, 0xffffff, f, .7).hoop('line', on.dx ?? on.x, on.y, on.dz ?? on.z, max(0, r - .09), r, { times: 2, h0: .08, h1: .08 }); }
    for (let i = 0; i < (kit.low ? 7 : 14); i++) { const q = i * 2.399, r = R * Math.sqrt((i + .5) / 14) * .9; kit.style(FOAM, 0xffffff, .5 * k * (.4 + .6 * noise(i * 3)), .9).flat('dot', on.x + sin(q) * r, on.y, on.z + cos(q) * r, .05, 0, .09); } // stars in it
    kit.light(VIOLET, .3 * k, a.set(on.x, on.y + .2, on.z), .25 * k);
  }
  function altar(n, burn) { // seen for a moment beyond the water; and once more in the light of the fire
    if (!stage) return; const g = stage.tower; if (on.set && n < LAST - 20) { a.copy(g.mesh.position).setY(on.y + 2).project(kit.camera); if (a.z > 1 || Math.abs(a.x) > .95) { on.set = false; on.from = n; away.set(on.x - kit.camera.position.x, 0, on.z - kit.camera.position.z).normalize(); side.set(1, 0, 0).applyQuaternion(kit.camera.quaternion).setY(0).normalize(); } } // the lens turned away from it: it comes up again where you look
    const from = on.from ??= max(n, W.first + 10), up = span(n, from, from + 36) * (1 - smooth((burn - .5) / .7)), o = g.mesh; o.visible = up > .01; if (!o.visible) return;
    const big = kit.F?.enemies.some(e => e.boss && e.hp > 0) ? .2 : .17; if (!on.set) { on.set = true; const aside = kit.camera.aspect < 1 ? .13 : .42; let far = on.reach + 7; for (; far > 6; far -= 2) { a.set(on.x + away.x * far - side.x * far * aside, on.y, on.z + away.z * far - side.z * far * aside); if (!kit.F?.visible || kit.F.visible(on, a)) break; } /* before a wall, not behind it */ o.position.copy(a).setY(on.y - .15); o.rotation.y = Math.atan2(on.x - o.position.x, on.z - o.position.z); g.U.s && (g.U.s.value = big); o.scale.setScalar(big); o.updateMatrixWorld(true); }
    const f = o.rotation.y; g.U.t.value = kit.age; g.U.show.value = up; g.U.lit.value = min(up * 52 - 5, mix(-4, 48, span(n, from + 14, from + 56))); g.U.open.value = span(n, LAST - 6, LAST + 6); g.U.fire.value = on.blow ? 1 - smooth(burn / 1) : 0; g.U.glim.value = .55;
    for (const m of o.children) { m.material.uniforms.front?.value.set(sin(f), 0, cos(f)); if (/fox|bells/.test(m.name)) m.visible = !kit.low; } // too small to be seen on a small phone
  }
  function line(i, k, wide, u) { // cut i: through whoever stands there, always the same line, so it can come back at the end
    const spot = on.spots[i % max(1, on.spots.length)] || (on.none ||= { id: '', at: V().set(on.x + away.x * 3, on.y + 1.1, on.z + away.z * 3), size: 1.1 }), e = kit.byId(spot.id); if (e?.hp > 0) { kit.chest(spot.at, e); spot.size = clamp(kit.tall(e) * .75, .8, 3.4); } c.copy(spot.at); // it fell: where it stood
    const size = spot.size, long = 2.6 * size + 1.4 * noise(i * 11), w = (i % 3 - 1) * .62 + (noise(i * 5) - .5) * .5 + (i % 2 ? .5 * PI : 0); // two ways across each other, as in the long film
    c.addScaledVector(kit.right, (noise(i * 13) - .5) * size * .9).addScaledVector(kit.up, (noise(i * 17) - .5) * size * .8); a.copy(c).addScaledVector(kit.right, cos(w) * long).addScaledVector(kit.up, sin(w) * long); b.copy(c).addScaledVector(kit.right, -cos(w) * long).addScaledVector(kit.up, -sin(w) * long);
    if (spot.size < 2) { const E = kit.camera.position, near = max(1.5, c.distanceTo(E) - 3); for (const q of [a, b]) if (q.distanceTo(E) < near) q.lerp(c, .5); } a.y = max(on.y + .08, a.y); b.y = max(on.y + .08, b.y); b.lerpVectors(a, b, min(1, u)); kit.style(VIOLET, PALE, .75 * k, .7).beam('line', a, b, wide * 3.2); kit.style(PALE, 0xffffff, k, .85).beam('line', a, b, wide);
  }
  function cuts(n, burn) {
    const at = (n - W.first) / W.every, last = min(W.beats - 1, floor(at)); if (at < 0 || burn > .25) return;
    if (n < LAST + 5) { for (let i = max(0, last - 2); i <= last; i++) { const u = (at - i) / 2.6; if (u < 1) line(i, (1 - u) ** 1.4, .07 + .05 * (1 - u), u * 14); } return; }
    const k = span(n, W.fire - 8, W.fire - 5) * (1 - smooth(burn / .22)); if (k > .01) for (let i = 0; i < W.beats; i += kit.low ? 2 : 1) line(i, k, .06, 9); // a breath of nothing, then all of them at once
    foes(e => kit.tint(e, 0xb890ff, .4 * k));
  }
  function burns(burn) { kit.as(0); // the fire is violet for everybody, as its text says; the cuts and the light in the hands have the colour of who casts it
    const k = smooth(burn / .14) * (1 - smooth((burn - .6) / .75)); if (k <= .01) { if (stage) stage.fire.mesh.visible = false; return; }
    if (stage) { away.set(on.x - kit.camera.position.x, 0, on.z - kit.camera.position.z).normalize(); const o = stage.fire.mesh, U = stage.fire.U; o.visible = true; o.position.set(on.x + away.x * on.reach * .34, on.y - .1, on.z + away.z * on.reach * .34); o.rotation.y = Math.atan2(-away.x, -away.z); U.t.value = kit.age * 1.15; U.up.value = (.15 + .85 * smooth(burn / .3)) * (.35 + .65 * k); U.k.value = k; U.wide.value = min(1, on.reach / 7.5); }
    kit.style(FIRE, VIOLET, .75 * k, .7).flat('glow', on.x, on.y, on.z, on.reach * 1.1, 0, .06); kit.style(FIRE, HOT, .9 * k, .6).hoop('wave', on.x, on.y, on.z, on.reach * .8, on.reach, { times: 7, h1: .7, from: kit.age * .3 });
    const m = stage ? (kit.low ? 9 : 16) : (kit.low ? 18 : 30); for (let i = 0; i < m; i++) { const q = i * 2.399 + .4, r = on.reach * mix(.5, .97, noise(i * 9)), h = (1.5 + 1.9 * noise(i * 3)) * k * (.8 + .2 * sin(kit.age * 21 + i * 2)); a.set(on.x + sin(q) * r, 0, on.z + cos(q) * r); a.y = kit.ground(a.x, a.z, on.y); kit.style(FIRE, HOT, .85 * k, .6, .25 * clamp(burn)).stand(i % 3 ? 'flame2' : 'flame3', a, h * .6, h, .14 * sin(kit.age * 8 + i), 0); }
    kit.light(0xb060ff, k, a.set(on.x + away.x * 3, on.y + 1.5, on.z + away.z * 3), .2 * k); foes(e => kit.tint(e, 0xa050ff, .42 * k));
  }
  return {
    event(ev, F) {
      if (ev.skill !== 65) return; const s = ev.stage, p = F.player; if (s === 'break') { on = null; hide(); return; }
      if (s === 'start') on = { n: W.wind, reach: ev.reach || 9, x: p.x, y: kit.ground(p.x, p.z, p.y), z: p.z, hit: [], spots: [], blow: false }; if (s === 'start') after = null;
      if (!on) return; if (s === 'pulse') { on.hit = ev.targets; for (const id of ev.targets) if (!on.spots.some(q => q.id === id)) on.spots.push({ id, at: V().set(on.x, on.y + 1, on.z), size: 1 }); if (ev.n && ev.n % 3 === 0) shake(.7); }
      if (s === 'peak') { on.hit = ev.targets; on.blow = true; shake(9); kit.as(0); for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); kit.fly({ cell: 'star', at: a, life: .3, size: 2, to: 3.4, edge: FIRE, core: 0xffffff, add: .8 }); for (let i = 0; i < (kit.low ? 4 : 9); i++) { const q = i * 2.399; kit.fly({ cell: 'dot', at: a, v: b.set(sin(q) * 2.6, 3 + noise(i) * 4, cos(q) * 2.6), life: 1, size: .16, to: .03, edge: FIRE, core: HOT, add: .8, g: 2, drag: 1.2, long: .05 }); } } }
    },
    step(F, dt, H) { if (F.finale) { on = after = null; hide(); return; } /* a long film has begun: what an earlier cast left does not burn in it */
      if (!asked && F.stats?.skills?.includes(65)) fetchStage(); if (after) { after = null; hide(); } if (!on) return;
      const act = H.action?.skill === 65 ? H.action : null; on.n = act ? act.t / K : on.n + dt / K; if (on.n > GONE) { on = null; hide(); return; }
      if (on.n < W.first + 10 || !on.set) { away.set(on.x - kit.camera.position.x, 0, on.z - kit.camera.position.z).normalize(); side.set(1, 0, 0).applyQuaternion(kit.camera.quaternion).setY(0).normalize(); }
      const n = on.n, burn = on.blow ? max(0, (n - W.fire) * K) : 0; kit.as(65); if (n < DROP[1] + 6) sign(n); lake(n, burn); if (n > W.first + 10) altar(n, burn); cuts(n, burn); if (on.blow) burns(burn);
    },
    get on() { return on; }, get busy() { return !!after; }, // the last of them fell: the fire goes out by itself, it is not cut off
    after(dt) { on = after; on.n += dt / K; const burn = (on.n - W.fire) * K; if (on.n > GONE) { on = after = null; hide(); return; } kit.as(65); lake(on.n, burn); altar(on.n, burn); burns(burn); on = null; },
    clear() { if (on?.blow) { after = on; after.hit = []; } else if (!after) hide(); on = null; },
    dispose() { gone = true; if (stage) { stage.tower.mesh.removeFromParent(); stage.fire.mesh.removeFromParent(); stage.tower.dispose(); stage.fire.dispose(); stage = null; few?.dispose(); } },
  };
} };

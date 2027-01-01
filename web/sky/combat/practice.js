// The practice place on the isles, a few steps from where you begin: one big straw figure and two smaller ones beside it.
// Walk up and hit it, that is all. The same rules as a real fight, but only on this phone: no ticket, no reward, nothing
// saved, and it never falls. Spells charge by themselves here, so that a new spell can be tried again and again.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { fightPath, HUNT_VERSION } from './profile_path.js';
import { charge } from './rt_spells.js';

export const SPOTS = [{ id: 'straw-1', x: 5.6, z: 7, k: 1 }, { id: 'straw-2', x: 7.5, z: 6.1, k: .72 }, { id: 'straw-3', x: 7, z: 8.8, k: .72 }];
export const LIFE = 5000, QUICK = 28; // points of charge per second, on top of what your blows give
const DT = 1 / 60, WALK = 7.5, STAY = .8; // so far away, so long: you are done
const PART = 1.6; // seconds after the last blow
const FRIEND = 3; // seconds that a figure stays on your side, then you can try again
const CALM = 3; // so many seconds after the last blow they are one drawing again (createPractice)
const GAP = 1.2, SPAN = 5, LONG = 10, SHOW = 3.4; // seconds: a string ends, what counts for "per second" and for "in ten seconds", how long the numbers stay
// CAMP: the figures of the training camps (echo/camp/plan.js). move: [x, z, seconds] it slides to and fro on a rail. drill: it strikes back with the warning of a real
// animal, only while you stand at it, and never for more than a scratch. What it does stands in DRILL: its blow, so near you must be, the share of your life.
export const DRILL = { blow: 'stomp', near: 4.3, hurts: .06, pause: 1.1 };
export const placeOf = (q, t) => { if (!q.move) return q; const s = Math.sin(t / q.move[2] * Math.PI * 2); return { ...q, x: q.x + q.move[0] * s, z: q.z + q.move[1] * s }; };

// What a blow, a string and a second were worth. Pure, so that it can be checked.
export function createCount() {
  const list = []; let last = -9, string = 0, hit = 0, begun = 0;
  return {
    add(t, amount) {
      if (t - last > GAP) string = 0;
      if (t - last > SPAN) begun = t; if (t - last > LONG) list.length = 0;
      hit = amount; string += amount; last = t; list.push([t, amount]); while (t - list[0][0] > LONG) list.shift();
    },
    more(amount) { hit += amount; string += amount; list.at(-1)[1] += amount; }, // the same blow on another figure
    read(t) {
      if (t - last > SHOW) return null;
      let sum = 0, ten = 0; for (const [at, n] of list) { ten += n; if (last - at < SPAN) sum += n; }
      return { hit: Math.round(hit), string: Math.round(string), second: Math.round(sum / Math.min(SPAN, Math.max(1, last - begun))), ten: Math.round(ten) };
    },
  };
}

// ------------------------------------------------------------ the rules part: no picture, no server
export function beginPractice({ C, W, player, stats, spots, at, clock = 0, quick = QUICK, leave = 0 }) { // clock: where the rail is now; quick: how fast spells fill; leave: so far from all of them without a blow for a moment and you are done (the drill master stands close by)
  const p = player, v = Math.min(1, 7.9 / Math.max(.001, Math.hypot(p.vx || 0, p.vz || 0)));
  const near = spots.map(q => placeOf(q, clock)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  C.apart?.(true);
  let path; try {
    path = fightPath(C, { version: HUNT_VERSION, map: C.seed, clock: at ?? W?.t ?? 0, seed: 1 + Math.floor((W?.t || 0) * 60) % 1e6, stats,
      start: { x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, vx: (p.vx || 0) * v, vz: (p.vz || 0) * v },
      enemies: near.map(q => ({ id: q.id, species: 'strawman', family: 'straw', dummy: true, ...(q.drill && { drill: true, stationary: true }), level: stats.level || 1, x: q.x, y: q.y, z: q.z, yaw: q.yaw || 0 })) }, p, W);
  } catch (e) { C.apart?.(false); throw e; }
  const { F } = path, count = createCount(), home = new Map(spots.map(q => [q.id, q])), now = id => placeOf(home.get(id), clock + F.t), drill = F.enemies.find(e => e.drill), calm = new Map(); let staged = null, struck = 0, far = 0, blow = -1, whole = 9;
  const heals = F.stats.skills.includes(25); // a healing spell needs something to heal: a little tired here, every time again
  F.practice = true; // it has no end of its own (rules.js)
  for (const e of F.enemies) { e.max = e.hp = e.drill ? LIFE * 20 : LIFE; e.helper = false; }
  if (quick > QUICK) charge(F, 168); // the camp: everything is ready at once
  // Only inside a step it is an animal that may act; for everybody who looks on it is a straw figure like the others
  const armed = go => { if (!drill) return go(); const close = Math.hypot(drill.x - p.x, drill.z - p.z) < DRILL.near; drill.dummy = !close && !drill.cue;
    if (close && !drill.cue) { drill.queue = DRILL.blow; if (drill.calm === undefined) { drill.calm = 1; drill.rest = Math.max(drill.rest, DRILL.pause); } } else if (!close) drill.calm = undefined;
    go(); drill.dummy = true; if (drill.cue) for (const q of [drill.cue, ...drill.cue.marks]) q.damage = Math.min(q.damage, Math.ceil(F.hero.max * DRILL.hurts)); F.hero.hp = Math.max(F.hero.hp, Math.ceil(F.hero.max * .3)); };
  function before(input) {
    const d = Math.min(...F.enemies.map(e => Math.hypot(e.x - p.x, e.z - p.z)));
    far = d > WALK || leave && d > leave && F.t - struck > PART ? far + DT : 0;
    charge(F, quick * DT); F.hero.dodgeCd = Math.max(0, F.hero.dodgeCd - DT);
    whole = F.hero.hp < F.hero.max ? 0 : whole + DT; if (heals && whole > 2.5) F.hero.hp = Math.round(F.hero.max * .7);
    return far > STAY ? { ...input, escape: true } : input;
  }
  function after() {
    for (const ev of F.events) if (ev.type === 'hit' && ev.to?.dummy && ev.amount > 0) { struck = F.t; if (blow === F.frame) count.more(ev.amount); else { blow = F.frame; count.add(F.t, ev.amount); } }
    for (const e of F.enemies) { if (!home.has(e.id)) continue; const q = now(e.id); if (e.side === 'friend') { const k = (calm.get(e.id) || 0) + DT; calm.set(e.id, k); if (k > FRIEND) { e.sideUntil = 0; calm.delete(e.id); } } else if (e.again) e.again = 0;
      e.hp = e.max; e.x = q.x; e.y = q.y; e.z = q.z; }
    return F.result;
  }
  return { F, open: { at: 0 }, count: () => count.read(F.t),
    prepare(input, I) { if (!staged && !F.result) { staged = before(input); armed(() => path.steer(staged, I)); } },
    step(input = {}) { if (F.result) return F.result; if (!staged) armed(() => path.advance(before(input))); else { const a = staged; staged = null; armed(() => path.contact(a)); } return after(); },
    finish: async () => ({}), retreat: async () => {} };
}

// ------------------------------------------------------------ the figures: straw, sackcloth and a red band on a wooden post
const STRAW = 0xe0b458, PALE = 0xf3d78c, SACK = 0xc99f66, WOOD = 0x7b5234, BAND = 0xb8433a, INK = 0x33231c;
const HUE = { fire: 0xff7a2c, ice: 0x9fe8ff, water: 0x58c4ff, lightning: 0xbfe2ff, wind: 0xc9f5d2, gravity: 0xb09bff, shadow: 0x9a6fe0, poison: 0x9ad24a, light: 0xffe9a0, energy: 0x9cd8ff };
function join(parts) { // one body of many pieces, each with its own colour: one thing to draw
  const pos = [], nor = [], col = [], c = new T.Color();
  for (const [g, hex, m] of parts) {
    const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(m); c.set(hex);
    pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return out;
}
const put = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export function figure() { // BAG: the living stage has the same straw figures
  const parts = [], add = (g, c, ...a) => parts.push([g, c, put(...a)]), tuft = (y, r, long, n, c, tip) => {
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, w = .8 + (i * 7 % 5) * .1; add(new T.ConeGeometry(.05, long * w, 4), i % 3 ? c : PALE, Math.sin(a) * r, y - long * w / 2, Math.cos(a) * r, 0, a, 0); parts.at(-1)[2].multiply(put(0, 0, 0, Math.PI + tip, 0, 0)); }
  };
  add(new T.CylinderGeometry(.055, .075, 1.72, 7), WOOD, 0, .86, 0);
  add(new T.CylinderGeometry(.045, .045, 1.16, 6), WOOD, 0, 1.12, 0, 0, 0, Math.PI / 2);
  add(new T.LatheGeometry([[0, .44], [.2, .47], [.29, .66], [.27, .92], [.31, 1.12], [.2, 1.27], [0, 1.3]].map(([x, y]) => new T.Vector2(x, y)), 12), STRAW, 0, 0, 0);
  for (const y of [.62, .8, 1.16]) add(new T.TorusGeometry(y > 1 ? .3 : .285, .016, 5, 14), WOOD, 0, y, 0, Math.PI / 2);
  add(new T.CylinderGeometry(.302, .29, .13, 12), BAND, 0, .96, 0);
  add(new T.SphereGeometry(.2, 12, 9), SACK, 0, 1.52, 0, 0, 0, 0, 1, 1.08, 1); add(new T.TorusGeometry(.12, .024, 5, 12), BAND, 0, 1.33, 0, Math.PI / 2);
  for (const s of [-1, 1]) { // stitched eyes: a small cross each; sleeves of straw
    for (const r of [.78, -.78]) add(new T.BoxGeometry(.085, .017, .012), INK, s * .075, 1.555, .188, -.05, s * .36, r);
    add(new T.CylinderGeometry(.085, .115, .34, 8), SACK, s * .36, 1.12, 0, 0, 0, Math.PI / 2 * -s);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; add(new T.ConeGeometry(.035, .2, 4), i % 2 ? STRAW : PALE, s * .6, 1.12 + Math.sin(a) * .055, Math.cos(a) * .055, 0, 0, Math.PI / 2 * -s); }
  }
  add(new T.BoxGeometry(.13, .016, .012), INK, 0, 1.46, .193, .1);
  tuft(.52, .19, .3, 11, STRAW, -.32); tuft(1.36, .13, .13, 9, PALE, -.9);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(new T.ConeGeometry(.032, .2, 4), i % 2 ? STRAW : PALE, Math.sin(a) * .05, 1.8, Math.cos(a) * .05, Math.cos(a) * .4, 0, -Math.sin(a) * .4); }
  return join(parts);
}
function board() { // the sign: a target on a plank, no letters, so it says the same to everybody
  const parts = [], add = (g, c, ...a) => parts.push([g, c, put(...a)]);
  for (const s of [-1, 1]) add(new T.CylinderGeometry(.04, .05, 1.15, 6), WOOD, s * .3, .57, 0);
  add(new T.BoxGeometry(.9, .6, .06), 0xa8764a, 0, 1.05, 0); add(new T.BoxGeometry(.98, .07, .1), WOOD, 0, 1.38, 0);
  for (const [r, c] of [[.23, PALE], [.17, BAND], [.11, PALE], [.055, BAND]]) add(new T.CylinderGeometry(r, r, .02, 18), c, 0, 1.05, .035 + (.23 - r) * .09, Math.PI / 2);
  for (const s of [-1, 1]) add(new T.BoxGeometry(.42, .035, .02), INK, 0, 1.05, .062, 0, 0, s * .8);
  return join(parts);
}
export class Straw { // what the fight picture asks of a body (echo/beasts.js), for something that stands on a post
  constructor(geometry, material, q) {
    this.root = new T.Object3D(); this.swing = new T.Object3D(); this.mesh = new T.Mesh(geometry, material); this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.root.add(this.swing); this.swing.add(this.mesh); this.root.position.set(q.x, q.y, q.z); this.root.rotation.y = q.yaw; this.root.scale.setScalar(q.k);
    this.h = 1.7 * q.k; this.size = this.tall = this.veil = 1; this.r = .42 * q.k; this.body = null; this.busy = false; this.material = material; this.what = '';
    this.x = this.z = this.vx = this.vz = this.t = this.sq = this.vs = 0; this.el = ''; this.age = 9; this.tint = new T.Color(1, 1, 1); this.on = false;
  }
  rise(h) { this.mesh.position.y = h / this.root.scale.y; } place() { return this; } walk() { return this; } lookAt() { return this; } glow() { return this; } fade() { return this; } mood() { return this; } scale() { return this; } do() { return this; } tick() {} ink() {}
  hit(ev, small) {
    const f = ev.from || {}, dx = this.root.position.x - (f.x ?? this.root.position.x), dz = this.root.position.z - (f.z ?? this.root.position.z - 1), l = Math.hypot(dx, dz) || 1, a = this.root.rotation.y;
    const k = (ev.tier === 'tick' ? .5 : ev.heavy || ev.tier === 'heavy' ? 7.5 : ev.combo === 3 ? 6 : 3.8) * (small ? 1.25 : 1), x = dx / l, z = dz / l;
    this.vx += (x * Math.cos(a) - z * Math.sin(a)) * k; this.vz += (x * Math.sin(a) + z * Math.cos(a)) * k; this.vs -= ev.heavy ? 3 : 1.4; this.on = true;
    if (!ev.combo && HUE[ev.element]) { this.el = ev.element; this.age = 0; this.tint.set(HUE[ev.element]); }
  }
  update(dt, calm) {
    if (!this.on) return; dt = Math.min(.05, dt); this.age += dt; this.t += dt;
    const e = this.age < .9 ? this.el : '', stiff = e === 'ice' ? 260 : e === 'water' ? 60 : 120, soft = e === 'ice' ? 9 : 4.2;
    for (let n = 0; n < 3; n++) { const h = dt / 3; this.vx -= (this.x * stiff + this.vx * soft) * h; this.vz -= (this.z * stiff + this.vz * soft) * h; this.vs -= (this.sq * 420 + this.vs * 16) * h; this.x += this.vx * h; this.z += this.vz * h; this.sq += this.vs * h; }
    const g = Math.max(0, 1 - this.age / .9), j = calm ? 0 : 1, shake = e === 'lightning' ? Math.sin(this.t * 90) * .06 * g * j : e === 'shadow' ? Math.sin(this.t * 11) * .12 * g : 0;
    const lean = e === 'wind' ? 1.5 : 1, hop = e === 'fire' ? Math.abs(Math.sin(this.age * 12)) * .05 * g * j : 0, low = e === 'gravity' ? .16 * g : 0, cap = v => Math.max(-.62, Math.min(.62, v * lean * (calm ? .5 : 1)));
    this.swing.rotation.set(cap(this.z), shake, cap(-this.x)); this.swing.position.y = hop; this.swing.scale.set(1 + low * .5 - this.sq * .3, 1 - low + this.sq, 1 + low * .5 - this.sq * .3);
    this.material.color.setRGB(1, 1, 1).lerp(this.tint, .75 * g);
    if (Math.abs(this.x) + Math.abs(this.z) + Math.abs(this.vx) + Math.abs(this.vz) < .004 && this.age > 1) { this.on = false; this.swing.rotation.set(0, 0, 0); this.swing.scale.setScalar(1); }
  }
}
export { figure as strawBody }; // BAG: the same figures on the living stage (stage.js)
export function createPractice({ C, w, floor, settings, camp = null }) { // camp: { spots, clock, quick, name } of echo/camp/yards.js; without it the place where you begin
  const group = new T.Group(), toon = o => w.look?.toon ? w.look.toon(o) : new T.MeshLambertMaterial({ vertexColors: true }), start = C.start || { x: 1, z: 13 };
  const spots = camp ? camp.spots : SPOTS.map(q => ({ ...q, y: floor(q.x, q.z, 3), yaw: Math.atan2(start.x - q.x, start.z - q.z) })), body = figure();
  const list = spots.map((q, i) => { const m = toon({ kind: 'cloth', vertexColors: true, color: ['#ffffff', '#fffffe', '#fffffd', '#fffefe', '#fffefd'][i] }), B = new Straw(body, m, q); w.look?.outline?.(B.mesh, 1); w.opens?.(B.root); group.add(B.root); return B; });
  const sign = camp ? null : new T.Mesh(board(), toon({ kind: 'wood', vertexColors: true, color: '#fffffc' })); if (sign) { sign.position.set(4, floor(4, 6, 3), 6); sign.rotation.y = Math.atan2(start.x - 4, start.z - 6); sign.castShadow = true; w.look?.outline?.(sign, 1); w.opens?.(sign); /* CLEAR */ group.add(sign); }
  // While nobody fights they stand still and look alike: then all of them are one thing to draw. The very same form and paint, so you never see it change
  const crowd = new T.InstancedMesh(body, toon({ kind: 'cloth', vertexColors: true, color: '#ffffff' }), list.length); crowd.name = 'straw'; list.forEach((B, i) => { B.root.updateMatrix(); crowd.setMatrixAt(i, B.root.matrix); });
  crowd.computeBoundingSphere(); crowd.castShadow = crowd.receiveShadow = true; w.look?.outline?.(crowd, 1); w.opens?.(crowd); group.add(crowd);
  let clock = 0, begun = 0, fight = null, still = CALM; const rails = spots.map((q, i) => q.move ? i : -1).filter(i => i >= 0), at = i => rails.includes(i) ? list[i].root.position : spots[i]; /* where a figure is now */ const single = on => { crowd.visible = !on; for (const B of list) B.mesh.visible = on; }, wake = () => { still = 0; single(true); }; single(false);
  group.name = camp ? 'camp figures' : 'practice'; w.scene.add(group);
  return {
    spots, list, group, crowd, body(id) { wake(); return list[spots.findIndex(q => q.id === id)]; }, // whoever asks for one is going to move it
    // the figure your weapon would reach now
    near(p, reach) { let best = null, d = reach; if (!group.visible || w.look?.isWaiting?.(group)) return null; // never before you can see them
      spots.forEach((q, i) => { const l = Math.hypot(at(i).x - p.x, at(i).z - p.z) - list[i].r; if (l < d && Math.abs(q.y - p.y) < 1.6) { d = l; best = q; } }); return best; },
    stand: () => { const q = spots[0], a = q.yaw; return { x: q.x + Math.sin(a) * 2.4, y: q.y, z: q.z + Math.cos(a) * 2.4, yaw: a + Math.PI }; },
    begin(o) { const P = beginPractice({ C, spots, clock, ...(camp && { quick: camp.quick, leave: camp.leave }), ...o }); fight = P.F; begun = clock; wake(); return P; },
    // every picture: they swing, and you never stand inside one
    frame(dt, events, p) {
      const near = p && Math.hypot(p.x - spots[0].x, p.z - spots[0].z) < 60; group.visible = !!near; group.userData.first = !!near && Math.hypot(p.x - spots[0].x, p.z - spots[0].z) < 14; if (!near) return;
      for (const ev of events) if (ev.type === 'hit' && ev.to?.dummy) { const i = spots.findIndex(q => q.id === ev.to.id); if (i >= 0) { wake(); list[i].hit(ev, i > 0); } }
      clock = fight ? begun + fight.t : clock + dt; for (const i of rails) { const q = placeOf(spots[i], clock), B = list[i]; B.root.position.x = q.x; B.root.position.z = q.z; B.root.updateMatrix(); if (crowd.visible) { crowd.setMatrixAt(i, B.root.matrix); crowd.instanceMatrix.needsUpdate = true; } } // CAMP: the one on the rail
      if (fight) for (const e of fight.enemies) if (e.drill) { const c = e.cue, k = c ? Math.min(1, c.t / c.duration) : 0; list[spots.findIndex(q => q.id === e.id)]?.rise((e.lift || 0) + (c && k < 1 ? .55 * Math.sin(Math.min(1, k * 1.15) * Math.PI * .5) * (k > .9 ? (1 - k) * 10 : 1) : 0)); } // it rises on its post and comes down with the blow
      for (const B of list) B.update(dt, settings?.reduced);
      if (fight?.result) fight = null; if (fight || list.some(B => B.on)) still = 0; else if (still < CALM && (still += dt) >= CALM) single(false);
    },
    push(p) { spots.forEach((q, i) => { const o = at(i), r = list[i].r * .6 + .3, dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz); if (l < r && l > .001 && Math.abs(p.y - q.y) < 1.7 * q.k) { p.x = o.x + dx / l * r; p.z = o.z + dz / l * r; } }); },
    dispose() { w.scene.remove(group); crowd.dispose(); body.dispose(); sign?.geometry.dispose(); },
  };
}

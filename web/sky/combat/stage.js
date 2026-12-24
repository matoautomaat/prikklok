// The living stage of the book: you on a round stone under the open sky, with what you hold, and every skill shown with the REAL
// rules and the REAL pictures, against straw figures that never fall. Only a picture: it asks nothing of the service, gives no
// reward, never touches the game's own fight or your place in the world. It draws with the renderer that is there; no second one.
//   createStage({ w, you, at, audio, settings, beasts, layer, p })   at { x, y, z }: high above the isles. layer: an element for the one number
//   -> ready     false: this page cannot use it, keep the old picture
//      enter()   the world goes out of the picture and is remembered, leave() puts exactly that back. warm(): fetches the animals of the examples
//      figure({ stats, focus, face, hold })   you, with these stats. focus: 'weapon' | 'offhand' | 'back' | 'head' | 'umbrella' | null. hold: in your hands
//      show(key, { stats, rank, was, done })  the example of a spell (its number) or a gift (its name). false: there is none
//      again() stop() turn(dx) frame(dt, t, rect, { low, reduced })   rect: the free part of the picture, css pixels. playing: the key, or null
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createCombat } from './rules.js';
import { createCombatView } from './view.js';
import { createPose } from './view_pose.js';
import { armory } from './view_carry.js';
import { regalia } from './view_regalia.js';
import { figure as straw, Straw, LIFE } from './practice.js';
import { SHOWS } from './stage_shows.js';
import { SPELLS } from '../echo/rules/spells.js';
import { GIFTS, TOP } from '../echo/rules/tree.js';
import { fits } from '../echo/rules/arms.js';

const { sin, cos, tan, PI, min, max, exp, hypot, atan2 } = Math, DT = 1 / 60;
export const ROUNDS = 3, REST = .5, LIFT = { 19: 1.1, 20: 1.6, 28: 1.1 }, WIDE = new Set([15, 21, 9, 33]);
const FAR = { id: 'far', species: 'strawman', family: 'straw', dummy: true, level: 1 };
const NEAR = { head: [.66, 1.38, .11], face: [.66, 1.38, .11], back: [1, 1.12, .11], umbrella: [2.1, 1.14, .42] }; // how much of you: height, middle, seen from how high
const FACE = { weapon: -.42, offhand: .5, back: PI + .5, head: .35 };
const wrap = a => atan2(sin(a), cos(a));

// The fight of an example. Pure, so that a test can run all of them without a picture. half: 0 without the gift, 1 with it.
export function stageFight(key, { stats, rank = 1, was = null, half = 1, at = { x: 0, y: 0, z: 0 }, body = null, seed = 5 }) {
  const S = SHOWS[key]; if (!S) return null;
  const id = +key || S.do.find(q => q[1].skill)?.[1].skill || 1, gift = GIFTS[key], own = { kind: stats.family || 'sword', shield: !!stats.shield };
  const good = (!+key || fits(id, own)) && (!gift?.kinds || gift.kinds.includes(own.kind)) && (!gift?.shield || own.shield) && !S.shield | own.shield;
  const kind = good ? own.kind : S.kind || (gift?.kinds?.[0]) || 'sword', shield = good ? own.shield : !!S.shield;
  let st = { ...(half ? stats : was || stats) };
  if (gift && !half && !was) for (const [k, n] of Object.entries(gift.add)) st[k] = (st[k] || 0) - n * rank; // the same you, without this gift
  st = { ...st, family: kind, shield, form: false, perk: good ? st.perk : null, skills: [id, ...[1, 16, 38].filter(k => k !== id)].slice(0, 4), ranks: { ...st.ranks, [id]: +key ? rank : st.ranks?.[id] || 1 }, crit: S.crit ? 1 : 0 };
  const you = Object.assign(body || {}, { x: at.x, y: at.y, z: at.z, yaw: 0, vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, jumps: 0, slide: 0, glide: false, rail: null, vine: null, belly: 0, ground: { look: 'stone', kind: 'box', cy: at.y } });
  const spots = S.at.map(([x, z, k], i) => ({ id: (S.foe ? 'foe' : 'straw') + i, x: at.x + x, y: at.y, z: at.z + z, k: k || 1, yaw: atan2(-x, -z) }));
  const enemies = spots.length ? spots.map(q => S.foe ? { id: q.id, species: S.foe, level: 5, temper: 'calm', x: q.x, y: q.y, z: q.z, yaw: q.yaw } : { ...FAR, id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }) : [{ ...FAR, x: at.x, y: at.y, z: at.z + 60, yaw: PI }];
  const F = createCombat({ player: you, floor: () => at.y, enemies, companions: S.friend ? [{ id: 'friend', species: S.friend, family: 'storm', level: 7, x: at.x + 1.4, y: at.y, z: at.z + .4, yaw: 0 }] : [], seed, stats: st });
  F.practice = true; for (const e of F.enemies) { e.max = e.hp = LIFE; e.rest = .3; e.helper = false; }
  F.hero.breath = S.breath ?? (S.says === 'breath' ? F.hero.breath : 100); if (S.hp) F.hero.hp = Math.round(F.hero.max * S.hp);
  const did = new Set(), secs = S.two ? S.secs / 2 : S.secs; let t = 0, sum = 0, up = 0, quick = 0, started = F.hero.breath;
  return { F, S, id, spots, stats: st, secs, two: !!S.two, own: good, get t() { return t; }, get over() { return t >= secs; }, idle: false,
    step() {
      t += DT; const i = {}; if (!this.idle) S.do.forEach((q, j) => { if (t >= q[0] && !did.has(j)) { did.add(j); Object.assign(i, q[1]); } });
      if (S.hold && !this.idle && t >= S.hold[0] && t < S.hold[1]) i.held = id;
      const cue = S.dodge && !quick && F.warnings.find(s => s.source.cue && s.at - s.source.cue.t < .08); if (cue) { i.dodge = true; i.x = 1; i.z = 0; quick = .3; }
      F.step(i);
      if (quick > 0) { you.x += 5.4 * DT * (F.hero.dodge > 0 ? 1 : 0); quick = max(.001, quick - DT); }
      const walk = S.walk && t >= S.walk[0] && t < min(S.walk[1], secs); you.vz = walk ? S.walk[3] * (F.hero.speed || 1) : 0; if (walk) you.z += you.vz * DT;
      if (LIFT[id]) { up += ((F.hero.hover > 0 || F.hero.flight ? LIFT[id] : 0) - up) * (1 - exp(-DT * 5)); you.y = at.y + (up < .01 ? 0 : up); you.ground = up < .05 ? { look: 'stone', kind: 'box', cy: at.y } : null; }
      for (const e of F.events) if (e.type === 'hit' && e.amount > 0 && e.to !== you) sum += e.amount;
      for (const [n, e] of F.enemies.entries()) { e.hp = e.max; if (e.dummy && spots[n] && e.side !== 'friend') { e.x = spots[n].x; e.y = spots[n].y; e.z = spots[n].z; } }
      if (F.hero.hp <= 1) F.hero.hp = 1; F.result = null;
    },
    // the one number: what really happened in these rules
    get number() { const H = F.hero; return S.says === 'hit' ? sum && { n: Math.round(sum), on: 'foe' } : S.says === 'life' ? { n: Math.round(H.hp), on: 'you' } : S.says === 'shield' ? { n: Math.round(H.shield), on: 'you' } : S.says === 'breath' ? { n: Math.floor(H.breath), on: 'you', from: started } : null; } };
}

export function createStage({ w, you, at, audio, settings, beasts = null, layer = null, p = null }) {
  if (!w?.scene || !w.camera || !you?.root) return { ready: false, playing: null, enter() {}, leave() {}, warm() {}, figure() {}, show() { return false; }, again() {}, stop() {}, turn() {}, frame() {}, dispose() {} };
  const herd = () => (typeof beasts === 'function' ? beasts() : beasts), cam = w.camera, look = w.look, V = new T.Vector3();
  // everything of ours hangs in one group: what is new waits there for the graphics card, as a whole, and nothing stays behind
  const group = new T.Group(); group.name = 'stage'; group.userData.first = 3; group.visible = false; w.scene.add(group);
  const stone = new T.Group(); { const add = (r0, r1, h, y, color) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 64), look.toon({ color })); m.position.y = y; m.receiveShadow = true; stone.add(m); }; add(1, 1, .06, -.03, 0xf3ead2); add(1.05, 1.02, .045, -.062, 0x3f9484); add(1, .72, .16, -.16, 0xe6d9b8); } group.add(stone);
  let loud = false, bus = null; // sound: only of a spell you tapped, at 60 %, never music
  const quiet = { play() {}, music() {}, get tap() { const q = loud ? audio?.tap : null; if (!q?.ctx) return null; if (!bus || bus.context !== q.ctx) { bus = q.ctx.createGain(); bus.gain.value = .6; bus.connect(q.sfx); } return { ...q, sfx: bus, music: 0 }; } };
  const scene = { scene: group, camera: cam, renderer: w.renderer, look: { isWaiting: () => look.isWaiting?.(group), tint() {} }, get tier() { return w.tier; } };
  const X = { x: 0, y: 0, z: 0, yaw: 0, gx: 0, gz: 0, face: 'happy' }, me = Object.create(p || null), bodies = new Map(), straws = [];
  const poser = createPose(), gear = armory(you), suit = regalia(scene, you), options = { stats: {}, low: false, reduced: false, aim: null };
  let view = null, on = false, hidden = [], mine = [], from = '', ex = null, half = 1, round = 0, rest = 0, acc = 0, sum = null, stand = null, body = null, foes = [];
  const now = { stats: {}, focus: null, face: 'happy', hold: false, turn: .35, spin: 0, tall: 1.62, mid: .78, high: .11, want: null };
  const events = [], tag = layer && document.createElement('b'); if (tag) { tag.className = 'you-number'; tag.setAttribute('aria-hidden', 'true'); tag.hidden = true; layer.append(tag); }

  // What hangs on your body belongs to one of us at a time: the game's own fight, the figure, or the example.
  const worn = () => { const l = []; you.root.traverse(m => { if (m.parent?.isBone && m.name.startsWith('combat-')) l.push(m); }); return l; };
  function strip(who) { if (from === who) return; from = who; for (const m of worn()) m.removeFromParent(); if (X.body) X.body = null; }
  const plain = () => { for (const m of [you.head, you.hair, you.body]) if (m) m.visible = !you.isFar; };

  function clear() { // the example goes off the stage
    if (view) view.frame(null, DT, [], { stats: { ...now.stats, form: false } });
    for (const B of foes) { delete B.root.userData.first; herd()?.free(B); } foes = []; bodies.clear(); for (const s of straws) s.root.visible = false;
    ex = null; sum = null; events.length = 0; acc = 0; loud = false; if (tag) tag.hidden = true;
  }
  function begin() { // one round, or one half of it
    const had = ex; ex = stageFight(sum.key, { stats: sum.stats, rank: sum.rank, was: sum.was, half, at, body: me }); events.length = 0; acc = 0;
    for (const [i, q] of ex.spots.entries()) {
      if (ex.S.foe) { let B = foes[i]; if (!B) { B = foes[i] = herd().make(ex.S.foe, 0, { hue: 'plain' }); B.root.userData.first = true; w.scene.add(B.root); } B.place(q.x, q.y, q.z, q.yaw); B.fade?.(1); bodies.set(q.id, B); }
      else { const B = straws[i] ||= figureAt(i); B.root.visible = true; B.root.position.set(q.x, q.y, q.z); B.root.rotation.y = q.yaw; B.root.scale.setScalar(q.k); B.h = 1.7 * q.k; B.r = .42 * q.k; bodies.set(q.id, B); }
    }
    if (ex.S.friend) { let B = foes[9]; if (!B) { B = foes[9] = herd().make(ex.S.friend, 0, { hue: 'plain' }); B.root.userData.first = true; w.scene.add(B.root); } B.place(at.x + 1.4, at.y, at.z + .4, 0); bodies.set('friend', B); }
    if (!had) now.want = null;
  }
  function figureAt(i) { body ||= straw(); const m = look.toon({ kind: 'cloth', vertexColors: true, color: ['#ffffff', '#fffffe', '#fffffd'][i % 3] }), B = new Straw(body, m, { x: 0, y: 0, z: 0, yaw: 0, k: 1 }); look.outline?.(B.mesh, 1); group.add(B.root); return B; }
  const needs = S => [S.foe, S.friend].filter(Boolean);

  // ------------------------------------------------------------ the lens: what it looks at stands in the middle of the free part, whatever its shape
  function lens(tx, ty, tz, dx, dy, dz, f, wide, high, rect) {
    const c = w.renderer.domElement, W = c.clientWidth || 1, H = c.clientHeight || 1, r = rect || { left: 0, top: 0, width: W, height: H }, k = tan(f * PI / 360), l = hypot(dx, dy, dz) || 1;
    const d = max(high / max(.05, r.height / H), wide / max(.05, r.width / H)) / (2 * k);
    if (cam.view?.enabled) cam.clearViewOffset(); cam.fov = f; cam.updateProjectionMatrix(); cam.position.set(tx + dx / l * d, ty + dy / l * d, tz + dz / l * d); cam.lookAt(tx, ty, tz);
    const px = (r.left + r.width / 2 - W / 2) / H * 2 * k * d, py = (r.top + r.height / 2 - H / 2) / H * 2 * k * d; cam.translateX(-px); cam.translateY(py); cam.updateMatrixWorld();
  }
  function aim(dt, rect) {
    if (ex || sum) {
      const S = SHOWS[sum.key], broad = WIDE.has(+sum.key) || !!S.walk, r = 20 * PI / 180, m = broad ? 2.7 : S.at.length ? 1.7 : 0;
      lens(at.x, at.y + (LIFT[+sum.key] ? 1.35 : .95), at.z + m, -cos(r), .16, sin(r), 30, broad ? 8.5 : S.at.length > 1 ? 5.8 : S.at.length ? 5.2 : 3, LIFT[+sum.key] ? 3.5 : 2.6, rect); return;
    }
    const n = NEAR[now.focus], k = 1 - exp(-dt * 5), [h, m, u] = n && !now.hold ? n : [1.62, .8, .11]; now.tall += (h - now.tall) * k; now.mid += (m - now.mid) * k; now.high += (u - now.high) * k;
    lens(at.x, at.y + now.mid, at.z, 0, now.high, 1, 26, now.hold ? 1.75 : 1.4, (now.tall * 1.02 + .12) / .74, rect);
  }
  function number() {
    if (!tag) return; const n = ex?.number; if (!n || sum.fine) { tag.hidden = !n || !!sum?.fine; if (tag.hidden) return; }
    const q = n.on === 'foe' ? ex.spots[0] : ex.F.player; V.set(q.x, q.y + (n.on === 'foe' ? 1.95 * (ex.spots[0].k || 1) : 1.95), q.z).project(cam); const c = w.renderer.domElement.getBoundingClientRect(), L = layer.getBoundingClientRect();
    const text = String(n.n); if (tag.textContent !== text) tag.textContent = text; tag.classList.toggle('is-gold', ex.two ? !!half : true); tag.hidden = false;
    tag.style.transform = `translate(${(c.left - L.left + (V.x + 1) / 2 * c.width).toFixed(1)}px,${(c.top - L.top + (1 - V.y) / 2 * c.height).toFixed(1)}px) translate(-50%,-50%)`;
  }

  // ------------------------------------------------------------ one picture
  function example(dt, t) {
    const S = ex.S, ready = !look.isWaiting?.(group);
    if (ready && dt) { acc = min(acc + dt, 3 * DT); while (acc >= DT - 1e-6) { acc -= DT; if (rest <= 0 || ex.idle) { ex.step(); for (const e of ex.F.events) events.push(e); } } }
    const F = ex.F, q = F.player;
    strip('example'); options.stats = ex.stats; X.x = q.x; X.y = q.y; X.z = q.z; X.yaw = q.yaw; X.umbrella = 0; X.face = null; options.alpha = 1;
    view.pose(F, X, dt, options); w.people.pose(you, q, q.x, q.y, q.z, q.yaw, dt, t, X);
    for (const e of F.enemies) { const B = bodies.get(e.id); if (B && !e.dummy) { B.place(e.x, e.y + (e.lift || 0), e.z, e.yaw); } }
    for (const e of events) if (e.type === 'hit' && e.to?.dummy) bodies.get(e.to.id)?.hit(e, false);
    for (const s of straws) if (s.root.visible) s.update(dt, options.reduced);
    if (foes.length) herd()?.update(dt, t, cam);
    view.frame(F, dt, events, options); events.length = 0;
    if (!ready || ex.idle) return;
    if (rest > 0) { if ((rest -= dt) <= 0) next(); } else if (ex.over) { if (ex.two && !half) { half = 1; begin(); } else rest = REST; }
    void S;
  }
  function next() {
    rest = 0; if (++round >= (options.reduced ? 1 : ROUNDS)) { ex.idle = true; loud = false; if (sum.fine !== true) { sum.fine = false; const f = sum.done; sum.done = null; f?.(); } return; }
    half = ex.two ? 0 : 1; loud = false; begin(); // sound the first time only
  }
  function still(dt, t) {
    strip('figure'); if (now.want != null) { const d = wrap(now.want - now.turn); now.turn += d * (1 - exp(-dt * 6)); if (Math.abs(d) < .01) now.want = null; } else { now.turn += now.spin * dt; now.spin *= exp(-dt * 4); }
    options.stats = now.stats; options.alpha = 1; X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = now.turn; X.face = now.face; X.umbrella = now.focus === 'umbrella' ? 1 : 0;
    const F = now.hold && !now.stats.form ? stand : null; if (F) { F.player.yaw = now.turn; F.primary.x = at.x + sin(now.turn) * 60; F.primary.z = at.z + cos(now.turn) * 60; F.aim = now.turn; }
    Object.assign(me, REST_BODY, { x: at.x, y: at.y, z: at.z, yaw: now.turn }); poser.pose(F, X, dt, options); w.people.pose(you, me, at.x, at.y, at.z, now.turn, dt, t, X);
    if (you.bones) { gear.update(F, options, t); suit.show(null, t, now.stats); }
  }
  const REST_BODY = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, jumps: 0, slide: 0, glide: false, rail: null, vine: null, belly: 0, ground: { look: 'stone', kind: 'box', cy: at.y } };

  return {
    ready: true, get playing() { return sum && ex && !ex.idle ? sum.key : null; }, get shown() { return sum?.key ?? null; }, get inOwnHands() { return ex ? ex.own : true; }, now, get fight() { return ex; }, group,
    warm() { const H = herd(); for (const k of ['theepo', 'vliero']) if (H && !H.ready?.(k)) H.load?.(k).catch(() => {}); },
    enter() {
      if (on) return; on = true; const keep = new Set([group, you.root, look.sky, look.sun, look.sun?.target, look.hemi, cam]); hidden = [];
      for (const o of w.scene.children) if (!keep.has(o) && !o.isLight) { hidden.push([o, o.visible]); o.visible = false; }
      mine = worn().map(m => [m, m.parent]); from = ''; strip('figure'); plain(); group.visible = true; now.turn = .35; now.spin = 0; now.want = null; stone.position.set(at.x, at.y, at.z);
    },
    leave() {
      if (!on) return; on = false; if (sum || ex) clear(); poser.pose(null, X, 0, {}); suit.show(null, 0, {}); strip('game'); plain(); X.body = null;
      for (const [m, bone] of mine) if (Object.values(you.bones || {}).includes(bone)) bone.add(m); mine = [];
      for (const [o, v] of hidden) o.visible = v; hidden = []; group.visible = false;
    },
    figure({ stats, focus = null, face = 'happy', hold = now.hold } = {}) {
      if (sum || ex) clear();
      if (stats && (stats !== now.stats || !stand)) { now.stats = stats; const q = { x: at.x, y: at.y, z: at.z, yaw: now.turn, vx: 0, vy: 0, vz: 0, ground: true }; stand = createCombat({ player: q, floor: () => at.y, enemies: [{ ...FAR, x: at.x, y: at.y, z: at.z + 60, yaw: PI }], stats: { ...stats }, seed: 1 }); }
      now.hold = hold; if (focus !== now.focus || focus) { const to = hold ? { weapon: -.42, offhand: .42 }[focus] : FACE[focus]; now.focus = focus; if (to != null) { now.want = to; now.spin = 0; } } now.face = face;
    },
    show(key, { stats = now.stats, rank = 1, was = null, done = null, sound = true } = {}) {
      key = String(key); const S = SHOWS[key]; if (!S || !(SPELLS[key] || GIFTS[key])) return false; const H = herd();
      for (const k of needs(S)) if (!H || H.ready && !H.ready(k)) { H?.load?.(k).catch(() => {}); return false; }
      if (sum || ex) clear(); view ||= createCombatView({ w: scene, you, audio: quiet, cam: { shake: false }, input: { tick() {} }, beast: e => bodies.get(e.id), floor: () => at.y });
      sum = { key, stats, rank: min(rank, TOP.spell), was, done, fine: false }; round = 0; rest = 0; half = S.two ? 0 : 1; loud = !!sound; begin(); return true;
    },
    again() { if (sum) { ex = null; round = 0; rest = 0; half = SHOWS[sum.key].two ? 0 : 1; loud = true; begin(); } },
    stop() { if (sum || ex) clear(); },
    turn(dx) { if (sum) return; now.want = null; now.turn += dx * .011; now.spin = dx * .5; },
    frame(dt, t, rect, { low = false, reduced = false } = {}) {
      if (!on) return; options.low = low; options.reduced = reduced; you.root.visible = true; look.follow(at.x, at.y, at.z);
      const wide = !!sum, r = wide ? 3.4 : .68; stone.scale.set(r, wide ? .5 : min(1, r * .8 + .2), r); stone.position.z = at.z + (wide && SHOWS[sum.key].at.length ? 1.7 : wide && SHOWS[sum.key].walk ? 2.6 : 0);
      aim(dt, rect); if (ex) example(dt, t); else still(dt, t); number(); look.render(dt);
    },
    dispose() { this.leave(); view?.dispose(); gear.dispose(); suit.dispose(); tag?.remove(); group.removeFromParent(); body?.dispose(); for (const m of stone.children) m.geometry.dispose(); },
  };
}

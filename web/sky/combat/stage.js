// The living stage of the book: your own figure high above the isles, and for every skill a short example of it.
// It borrows the renderer, the light, the camera and your own body. The fight on it is a real one, with the real rules and the
// real pictures, but only here: its own player, its own straw figures, no server, nothing saved, and it never touches the game.
//   const G = createStage({ w, you, at, audio, settings, beasts, zh })
//   G.enter(), G.leave()      the world out of the picture, and back exactly as it was
//   G.warm()                  fetch the animals of the examples
//   G.figure({ stats, focus, face, hold, soon })   stand quietly; soon: skills whose model may be fetched already; hold: weapon in your hands. focus: 'weapon' 'offhand' 'head' 'back' 'umbrella'
//   G.show(key, { stats, bare, rank, next, done })   play the example of a spell, a gift or a lesson ('root.storm'). bare: the same you
//     without it. next: a higher rank that plays in turn with yours, in the same picture, so you see what it adds. G.rankNow: which one plays
//   G.shine(color)            a short light round you: you learned something
//   G.frame(dt, t, rect, { low, reduced })   once a picture; rect: the free part of the screen, css px
import { longOf } from './rt_chain.js'; // CHAIN
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createCombat } from './rules.js';
import { createCombatView } from './view.js';
import { strawBody, Straw } from './practice.js';
import { SHOWS } from './stage_shows.js';
import { GIFTS } from '../echo/rules/spells.js';
import { fits, HANDS } from '../echo/rules/spells.js';
import { SPELLS, needOf, storeOf } from '../echo/rules/spells.js';
import { DAY } from '../echo/faces.js';
import { weightOf } from './rt_beat.js';

const DT = 1 / 60, LIFE = 5000, ROUNDS = 3, TURNS = 4, REST = .5, LOUD = .6, RUN = 9;
const { sin, cos, tan, min, max, PI, hypot, atan2, exp, abs, round } = Math, tenth = n => round(n * 10) / 10;
const NEAR = { mirror: [.46, 1.37], head: [.72, 1.36], face: [.66, 1.38], back: [1.15, 1.1], umbrella: [2.1, 1.14], wings: [2.7, 1.2] }; // height in the picture, middle
const EVENING = { phase: 'dusk', k: .95, hour: .8, weather: 'clear', day: 1 }; // the lantern of the mirror
const MODEL = { 51: 'spell-jade', 57: 'spell-hound', 58: 'spell-wyrm', 61: 'spell-palms' }; // spells with a model of their own that has to be fetched: the example waits for it, but not for ever
const FAR = 60; // where the figure stands that only keeps a fight going

// Which weapon is in your hands in the example of `key`: your own when it goes with the skill.
export function handsOf(key, held) {
  const s = SHOWS[key], id = +key, g = GIFTS[key]; if (!s) return held;
  const good = id ? fits(id, held) : !(g?.kinds && !g.kinds.includes(held.kind)) && !(g?.shield && !held.shield);
  if (good && !(s.need && s.need !== held.kind)) return held;
  return { kind: s.kind || 'sword', shield: !!s.shield };
}
// The share of a gift that you can say in one small sign: +6%, +18
export const worthOf = (key, rank, zh) => {
  const [k, n] = Object.entries(GIFTS[key]?.add || {})[0] || []; if (!k || !rank) return '';
  const v = n * rank, text = abs(n) < 1 ? String(round(v * 1000) / 10) + '%' : String(round(v * 10) / 10); return (k === 'cdr' ? '−' : '+') + text;
};

export function createStage({ w, you, at, audio, settings, beasts = null, zh = false } = {}) {
  if (!w?.scene || !you || !at) return empty();
  const scene = w.scene, camera = w.camera, own = new Set(), put_ = new Map(), kept = new Map(), hidden = [], worn = [], sprites = {};
  let held = 0, unseen = true /* something of ours has never been in a picture: nobody knows yet whether it has to wait (look.js) */, on = false, glow = null, view = null, still = null, body = null, stone = null, flat = null, paint = [], sign = null, disposed = false;
  let mode = null, show = null, fitted = { stats: null, focus: null, face: 'happy', hold: false, soon: [] }, age = 0, rect = null;
  const now = { turn: .35, spin: 0, tall: 1.62, mid: .78, look: null };
  const p = {}, X = { x: 0, y: 0, z: 0, yaw: 0, gx: 0, gz: 0, face: null }, straw = [], friends = new Map(), models = new Map(), events = [];
  const say = n => String(n);

  // ------------------------------------------------------------ sound: the skill itself, softer, and only in the first round after a tap
  let gain = null, home = null, loud = false;
  const quiet = {
    get tap() {
      const q = loud && on && audio?.tap; if (!q || !q.ctx || !q.sfx) return null;
      if (home !== q.sfx) { try { gain?.disconnect(); } catch { /* it was gone */ } gain = q.ctx.createGain(); gain.gain.value = LOUD; gain.connect(q.sfx); home = q.sfx; }
      return { ctx: q.ctx, sfx: gain, wet: q.wet, loud: q.loud, mus: null, musWet: null, music: 0 };
    },
    play(name, o = {}) { if (loud && on) audio?.play?.(name, { ...o, vol: (o.vol ?? 1) * LOUD }); },
    music() {}, step() {},
  };

  // Everything that `f` hangs in the world is ours.
  function claim(f) { const n = scene.children.length, was = new Set(scene.children), r = f(); if (scene.children.length !== n) for (const o of scene.children) if (!was.has(o)) own.add(o); return r; }
  function build() {
    if (view || disposed) return;
    claim(() => {
      const plate = (g, r0, r1, h, y, color) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 64), w.look.toon({ color })); m.position.y = y; m.receiveShadow = true; g.add(m); };
      stone = new T.Group(); plate(stone, 1, 1, .06, -.03, 0xf3ead2); plate(stone, 1.05, 1.02, .045, -.062, 0x3f9484); plate(stone, 1, .72, .16, -.16, 0xe6d9b8);
      flat = new T.Group(); plate(flat, 1, 1, .05, -.026, 0xf3ead2); plate(flat, 1.012, 1, .05, -.06, 0x3f9484);
      for (const g of [stone, flat]) { g.name = 'stage-floor'; g.userData.first = 4; g.visible = false; scene.add(g); }
      body = strawBody();
      sign = createSign(); sign.mesh.visible = false; scene.add(sign.mesh);
      view = createCombatView({ w, you, audio: quiet, cam: { shake() {}, kick() {} }, input: { rumble() {}, buzz() {} }, beast: e => models.get(e?.id) || null, floor: () => at.y });
    });
    for (let i = 0; i < 8; i++) dummy(i).root.visible = false; // all of them now: the picture learns them unseen, and your first example is whole
  }
  function dummy(i) { // straw figure i, made once and kept
    if (straw[i]) return straw[i];
    const m = w.look.toon({ kind: 'cloth', vertexColors: true, color: '#' + (0xffffff - 16 - i).toString(16) }), B = new Straw(body, m, { x: 0, y: 0, z: 0, yaw: 0, k: 1 });
    B.root.rotation.order = 'YXZ'; B.root.userData.first = 3 - i * .1; w.look.outline?.(B.mesh, 1); claim(() => scene.add(B.root)); paint.push(m); return straw[i] = B;
  }
  function animal(name, i) { // a real animal; null until it has come
    if (!beasts) return null; if (!beasts.ready(name)) { beasts.load(name)?.catch?.(() => {}); return null; }
    const k = name + i; let B = friends.get(k); if (!B) { B = beasts.make(name, 0, {}); B.root.userData.first = 2; claim(() => scene.add(B.root)); friends.set(k, B); unseen = true; } return B;
  }
  const away = () => { for (const B of straw) B.root.visible = false; for (const B of friends.values()) B.root.visible = false; models.clear(); };

  // ------------------------------------------------------------ in and out
  const keeps = o => own.has(o) || o === w.look.sky || o === you.root || o.isLight || o === w.look.sun?.target || o.isCamera;
  function sweep() { for (const o of scene.children) if (o.visible && !keeps(o) && !put_.has(o) && !(o.userData.first && hypot(o.position.x - at.x, o.position.y - at.y, o.position.z - at.z) < 45)) { put_.set(o, true); hidden.push(o); o.visible = false; } }
  function strip() { // what the game itself hung on you: its own weapon waits until you come back
    you.root.traverse(o => { if (o.isMesh && /^combat-/.test(o.name) && !o.userData.stage) worn.push([o, o.visible]); }); for (const [o] of worn) o.visible = false;
  }
  const mark = () => you.root.traverse(o => { if (o.isMesh && /^combat-/.test(o.name) && !worn.some(q => q[0] === o)) o.userData.stage = true; });
  let lens = 0, seen = true;
  function enter() {
    if (on || disposed) return; on = true; lens = camera.fov; seen = you.root.visible; strip(); build(); for (const [o, v] of kept) o.visible = v; kept.clear(); sweep(); beasts?.load?.('theepo')?.catch?.(() => {});
    w.look.follow(at.x, at.y, at.z); w.look.time?.(DAY, true); mode ||= 'figure';
  }
  function leave() {
    if (!on) return; stop(); on = false; loud = false; away(); if (view) { view.frame(null, 0, [], { stats: fitted.stats || {} }); view.frame(null, DT, [], { stats: fitted.stats || {} }); }
    for (const o of own) { kept.set(o, o.visible); o.visible = false; }
    you.root.traverse(o => { if (o.userData.stage) o.visible = false; });
    for (const [o, v] of worn) o.visible = v; worn.length = 0; for (const o of hidden) o.visible = true; hidden.length = 0; put_.clear();
    if (camera.view?.enabled) camera.clearViewOffset(); camera.fov = lens || camera.fov; camera.updateProjectionMatrix(); you.root.visible = seen;
  }

  // ------------------------------------------------------------ one example
  const range = (v, r) => typeof v === 'function' ? v(r) : v;
  function begin(half) { // the fight of this round, or of this half of it
    const s = show.s, rank = show.rank = show.ranks[show.round % show.ranks.length], two = s.two && half === 0, base = two && show.bare ? show.bare : show.stats;
    away(); show.half = half; show.t = 0; show.go = false; show.left = 0; show.did.clear(); show.F = null; show.sum = show.healed = show.count = 0; show.took = null; show.works = false; show.shown = null; show.tell = null; show.acc = 0; show.back = null; events.length = 0;
    show.list = range(s.at, rank); if (s.foe && show.list.some((_, i) => !animal(s.foe, i)) || s.friend && !animal(s.friend, 'f')) return false; // it is still on its way: you stand ready
    show.do = range(s.do, rank); const id = show.spell = show.id || s.spell || show.do.find(q => q[1].skill)?.[1].skill || 1;
    Object.assign(p, { x: at.x, y: at.y, z: at.z, yaw: 0, vx: 0, vy: 0, vz: 0, ground: { look: 'stone' }, jumps: 0, slide: 0, act: 0, stun: 0, dead: 0, glide: false });
    const enemies = show.list.map(([x, z, k = 1], i) => ({ id: 'stage-' + i, x: at.x + x, y: at.y, z: at.z + z, yaw: PI, ...(s.foe ? { species: s.foe, level: s.level || 5, temper: 'calm' } : { species: 'strawman', family: 'straw', dummy: !s.loose, level: 1 }) }));
    if (!enemies.length) enemies.push({ id: 'stage-far', species: 'strawman', family: 'straw', dummy: true, level: 1, x: at.x, y: at.y - 40, z: at.z + FAR, yaw: PI });
    const st = { ...base, skills: [id, ...(base.skills || []).filter(k => k !== id)].slice(0, 4), ranks: { ...base.ranks, [id]: show.id ? rank : base.ranks?.[id] || 1 }, crit: s.crit === true ? 1 : 0, perk: null, form: false };
    const F = show.F = createCombat({ player: p, enemies, floor: () => at.y, seed: 11 + show.round * 7, stats: st, companions: s.friend ? [{ id: 'stage-friend', species: s.friend, level: 7, x: at.x + 1.3, y: at.y, z: at.z - .1 }] : [] }); F.stage = true; // THUNDER: a small place, so a small dragon
    F.practice = true;
    for (const e of F.enemies) { e.hp = e.max = LIFE; e.rest = s.rest ?? (s.foe ? .3 : 9); if (s.still) e.stationary = true; }
    if (s.says !== 'charge') for (const k in F.hero.charge) F.hero.charge[k] = needOf(+k, st.cdr) * storeOf(+k); if (s.hp) F.hero.hp = round(F.hero.max * s.hp); if (s.friend) for (const c of F.companions) c.next = .25;
    if (!s.foe && s.says !== 'shield') F.hero.shield = 0; // nobody strikes back here: the bubble of your shield would only stand in front of what you came to see
    show.life = F.hero.hp; show.guard = F.hero.shield;
    show.list.forEach(([, , k = 1], i) => {
      const e = F.enemies[i]; if (s.foe) { const B = animal(s.foe, i); B.root.visible = true; B.fade?.(1); B.lookAt?.(null); B.walk?.(0); models.set(e.id, B); }
      else { const B = dummy(i); B.root.visible = true; B.root.scale.setScalar(k); B.root.rotation.set(0, PI, 0); B.root.position.set(e.x, e.y, e.z); B.h = 1.7 * k; B.r = .42 * k; B.x = B.z = B.vx = B.vz = B.sq = B.vs = 0; B.age = 9; B.lie = 0; B.on = true; models.set(e.id, B); }
    });
    if (s.friend) { const B = animal(s.friend, 'f'); B.root.visible = true; B.fade?.(1); models.set('stage-friend', B); }
    return true;
  }
  const length = () => show.s.two ? range(show.s.secs, show.rank) / 2 : range(show.s.secs, show.rank);
  function step() { // one sixtieth of a second, with the presses that belong to it
    const { s, F } = show, input = {}, t = show.t += DT, h = F.hero, plain = s.two && !show.half && show.id; // a spell shown twice: first without
    show.do.forEach((q, i) => { if (t < q[0] || show.did.has(i)) return; show.did.add(i); if (!(plain && q[1].skill)) Object.assign(input, q[1]); });
    p.vx = p.vz = 0; if (s.walk && t >= s.walk[0] && t < s.walk[1]) { const v = s.walk[3] * F.stats.speed, a = s.walk[2]; p.yaw = a; p.vx = sin(a) * v; p.vz = cos(a) * v; p.x += p.vx * DT; p.z += p.vz * DT; }
    if (s.crit === 1) F.stats.crit = h.combo === longOf(F) - 1 && h.action?.pulses || h.combo === longOf(F) ? 1 : 0; // the last blow finds the weak spot
    if (s.dodge && !show.did.has('dodge')) { const c = F.enemies[0].cue; if (c && c.duration - c.t < .1 && c.t > .1) { show.did.add('dodge'); input.dodge = true; input.move = PI / 2; } }
    if (s.loose) for (const e of F.enemies) e.stun = max(e.stun, .1); // straw thinks of nothing, but it can be thrown
    F.step(input);
    for (const ev of F.events) {
      events.push({ ...ev, to: ev.to, from: ev.from });
      if (ev.type === 'heal') show.healed += ev.amount || 0;
      if (ev.type === 'hit') { show.sum += ev.amount || 0; if (++show.count === s.until) show.took = show.t; if (!show.last || show.t - show.last.t > .02) show.last = { t: show.t, e: ev.to }; if (!s.foe) { const B = models.get(ev.to?.id); B?.hit?.(ev, B.r < .4); } }
      if (ev.type === 'spell' && ev.skill === show.id && (ev.stage === 'start' || ev.stage === 'peak' && ev.time)) show.works = true;
      if (ev.type === 'perfect') show.perfect = true;
    }
    if (!s.foe) for (const e of F.enemies) { e.hp = e.max; }
    if (h.hp < 12) h.hp = 12;
  }
  // The one number above the straw figure: always out of the rules, never made up.
  function worth() {
    const { s, F } = show, h = F.hero;
    switch (s.says) {
      case 'hit': return show.sum ? tenth(show.sum + F.enemies.reduce((n, e) => n + (e.crumb || 0), 0)) : null; // with what the rules keep for the next blow
      case 'life': return s.foe ? tenth(h.hp - show.life - (h.graze || 0)) : round(h.hp);
      case 'heal': return tenth(show.healed + (h.sip || 0));
      case 'left': return round(h.hp);
      case 'shield': return round(h.shield);
      case 'charge': return round(100 * (h.charge[show.spell] || 0) / needOf(show.spell, F.stats.cdr)); // how full it is, in percent
      case 'far': return round(hypot(p.x - at.x, p.z - at.z) * 100) / 100 || null;
      case 'lasts': { const q = SPELLS[show.id], n = (q.stays || q.lasts)?.[show.rank - 1]; return show.works && n ? round(n * DT) : null; }
      case 'time': return show.took == null ? null : round(show.took * 100) / 100;
      default: return null;
    }
  }
  function next() { // this half or round is over
    const s = show.s; if (!s.two || show.half) show.result = { before: show.before, after: show.end, sum: show.sum, hp: show.F?.hero.hp }; if (s.two && !show.half) { show.before = show.end; if (!begin(1)) show.F = null; return; }
    show.round++; loud = false; const f = show.done; f?.();
    if (show && (show.round >= (show.ranks.length > 1 ? TURNS : ROUNDS) || show.reduced && show.round >= show.ranks.length)) { show.over = true; return; }
    if (show) begin(0);
  }
  function drive(dt) {
    if (!show.F) { if (!begin(show.half || 0)) return; }
    if (show.over) { show.idle = true; return; }
    if (!show.go && MODEL[show.id] && (show.model ||= 0) < .8 && !scene.children.some(o => o.name === MODEL[show.id])) { show.model += dt; return; }
    if (!show.go && MODEL[show.id] && held < 2) { const o = scene.children.find(o => o.name === MODEL[show.id]); if (o && (!show.known || w.look.isWaiting?.(o))) { show.known = true; held += dt; return; } } // here, but its paint is still being made ready
    if (!show.go && held < 4 && (unseen || w.look.isWaiting?.(flat) || show.F.enemies.some(e => { const B = models.get(e.id); return B && w.look.isWaiting?.(B.root); }))) { held += dt; return; } // the picture is still learning whom it hits: you stand ready, never a blow at nobody
    if (!show.go) { show.go = true; const s = show.s; if (show.id && !s.two && !s.foe) show.t = max(0, (show.do.find(q => q[1].skill)?.[0] || 0) - .1); } // you asked for it: no standing about before it
    const long = length();
    if (show.t < long) { show.acc = min(show.acc + dt, 6 * DT); /* as much as one picture may last here (h): a slow phone sees it at its real speed */ while (show.acc >= DT - 1e-6 && show.t < long) { step(); show.acc -= DT; } return; } // never catching up
    // over: a short rest, and whoever went away runs back to the middle
    if (!show.left) show.end = worth(); show.left += dt; const h = show.F.hero, dx = at.x - p.x, dz = at.z - p.z, far = hypot(dx, dz);
    if (show.left < REST) { p.vx = p.vz = 0; if (p.y > at.y) p.y = max(at.y, p.y - dt * 4); if (p.y <= at.y) p.ground ||= { look: 'stone' }; return; }
    if (far > .12 && show.left < REST + 1.4) { const v = min(RUN, far / dt); p.yaw = atan2(dx, dz); p.vx = dx / far * v; p.vz = dz / far * v; p.x += p.vx * dt; p.z += p.vz * dt; h.action = null; return; }
    next();
  }

  // ------------------------------------------------------------ a short light when you learn something: a ring over the floor and a few leaves of light going up
  const LEAVES = 14, m4 = new T.Matrix4(), q4 = new T.Quaternion(), v4 = new T.Vector3(), k4 = new T.Vector3(), up4 = new T.Vector3(0, 0, 1);
  function shine(color = '#e9b94a') {
    if (!on || !view) return;
    if (!glow) claim(() => {
      const mat = o => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, ...o });
      glow = { t: 9, ring: new T.Mesh(new T.RingGeometry(.9, 1, 56).rotateX(-PI / 2), mat({ color: 0xffe9b0 })), leaves: new T.InstancedMesh(new T.PlaneGeometry(.07, .16), mat({ color: 0xffe9b0 }), LEAVES) };
      for (const o of [glow.ring, glow.leaves]) { o.name = 'stage-shine'; o.renderOrder = 6; o.frustumCulled = false; o.userData.first = true; o.visible = false; scene.add(o); }
    });
    glow.t = 0; glow.leaves.material.color.set(color).lerp(new T.Color(0xffe9b0), .45);
  }
  function shining(dt, still) {
    if (!glow) return; const k = (glow.t += dt) / 1.1, live = k < 1; glow.ring.visible = live; glow.leaves.visible = live && !still; if (!live) return;
    const u = 1 - (1 - k) ** 3; glow.ring.position.set(p.x, at.y + .03, p.z); glow.ring.scale.setScalar(.35 + u * 1.15); glow.ring.material.opacity = (1 - k) * .95;
    for (let i = 0; i < LEAVES; i++) { const a = i * 2.4 + k * 1.6, r = .34 + (i % 4) * .1, s = max(0, min(1, k * 1.5 - (i % 5) * .08)); v4.set(p.x + cos(a) * r, at.y + .1 + s * (1.3 + (i % 3) * .3), p.z + sin(a) * r); q4.copy(camera.quaternion).multiply(new T.Quaternion().setFromAxisAngle(up4, a)); k4.setScalar(sin(PI * min(1, s)) + .001); glow.leaves.setMatrixAt(i, m4.compose(v4, q4, k4)); }
    glow.leaves.instanceMatrix.needsUpdate = true; glow.leaves.material.opacity = 1 - k * k;
  }

  // ------------------------------------------------------------ the picture
  // The camera, with the middle of what it looks at in the middle of the free part of the screen.
  function aim(r) {
    const el = w.renderer.domElement, W = el.clientWidth || 1, H = el.clientHeight || 1, bw = max(60, r.width), bh = max(60, r.height);
    let f, d, mx, my, mz, yaw, up;
    if (mode === 'show' && show) {
      const s = show.s, v = range(s.lens, show.top) || {}, wide = v.wide || 5.4, tall = v.tall || 2.5; f = v.fov || 30; yaw = (v.turn ?? 20) * PI / 180; up = v.up ?? .12;
      d = max(wide * H / bw, tall * H / bh) / (2 * tan(f * PI / 360)); mx = at.x + (v.x || 0); my = at.y + (v.y ?? .95); mz = at.z + (v.mid ?? 1.6);
      const dx = -cos(yaw), dz = sin(yaw), half = tan(f * PI / 360) * bw / H, cu = cos(up), l = range(s.at, show.top) || [], ends = range(s.ends, show.top) || [];
      if (l.length || ends.length) for (let i = 0; i < 3; i++) { // you and everybody that is hit stay in the free part of the picture, on every screen
        let lo = 9, hi = -9; for (const [i_, [x, z, k0 = 1]] of [[0, 0, 1.2], ...l, ...ends].entries()) { const k = i_ && s.foe ? k0 * 1.9 : k0 /* a real animal has a tail, and walks about */, qx = at.x + x - mx, qz = at.z + z - mz, deep = max(1, d - (qx * dx + qz * dz) * cu), side = qx * dz - qz * dx; lo = min(lo, (side - .55 * k) / deep / half); hi = max(hi, (side + .55 * k) / deep / half); }
        const move = (lo + hi) / 2 * d * half, more = (hi - lo) / 2 / .94; mx += dz * move; mz -= dx * move; if (more > 1) d *= more;
      }
      camera.position.set(mx + dx * d * cos(up), my + d * sin(up), mz + dz * d * cos(up));
    } else {
      const [h, m] = NEAR[fitted.focus] || [1.62, .78]; const near = max(h, .1); now.want = near; now.m = m; f = 26; up = .1;
      d = max((now.tall * 1.02 + .12) * H / (bh * .74), 1.45 * min(1, now.tall / 1.2) * H / bw) / (2 * tan(f * PI / 360)) + .3;
      mx = at.x; my = at.y + now.mid; mz = at.z; camera.position.set(mx, my + d * up, mz + d);
    }
    camera.fov = f; camera.aspect = W / H; const ox = round(W / 2 - (r.left + r.width / 2)), oy = round(H / 2 - (r.top + r.height / 2));
    camera.setViewOffset(W, H, ox, oy, W, H); camera.updateProjectionMatrix(); camera.lookAt(mx, my, mz); camera.updateMatrixWorld();
  }
  function posed(F, dt, t, opts, yaw) {
    X.x = p.x; X.y = p.y; X.z = p.z; X.yaw = yaw; X.face = F ? null : fitted.face || 'happy'; X.look = null; X.umbrella = !F && (fitted.focus === 'umbrella' || fitted.focus === 'wings') ? 1 : 0;
    view.pose(F, X, dt, opts); you.root.visible = true; w.people.pose(you, p, p.x, p.y, p.z, yaw, dt, t, X);
  }
  function guard() { // a fight in which nothing happens: you hold your weapon up
    if (!still) still = createCombat({ player: p, enemies: [{ id: 'stage-far', species: 'strawman', family: 'straw', dummy: true, x: at.x, y: at.y - 40, z: at.z + 9, yaw: PI }], floor: () => at.y, stats: { ...fitted.stats, skills: [...(fitted.stats?.skills || []), ...fitted.soon] } });
    still.target = null; return still;
  }
  function bodies(dt) {
    const F = show.F, s = show.s, h = F.hero;
    F.enemies.forEach((e, i) => {
      const B = models.get(e.id); if (!B) return;
      if (s.foe) { B.place(e.x, e.y + (e.lift || 0), e.z, e.yaw); return; }
      const down = e.down > 0 && e.stun > .2 ? 1 : 0; B.lie += ((down ? 1 : 0) - B.lie) * (1 - exp(-dt * (down ? 11 : 6)));
      B.root.position.set(e.x, e.y + (e.lift || 0), e.z); B.root.rotation.set(-1.25 * B.lie, PI, 0); B.update(dt, show.reduced);
    });
    if (s.friend) { const c = F.companions[0], B = models.get('stage-friend'); if (B && c) B.place(c.x, c.y, c.z, atan2(F.enemies[0].x - c.x, F.enemies[0].z - c.z)); }
  }
  function label(dt) {
    const s = show?.s, F = show?.F; if (!s || !F || !s.says && !s.two) { sign.mesh.visible = false; return; }
    const gift = !show.id, late = !s.two || show.half === 1, v = show.left ? show.end : worth(), chip = gift && late && (s.two || v != null) ? show.chip ?? worthOf(show.key, show.rank, zh) : '';
    const text = v == null ? '' : say(v) + (s.says === 'lasts' ? zh ? ' 秒' : ' s' : s.says === 'charge' ? '%' : ''), was = s.two && late && show.before != null && show.before !== v ? say(show.before) : ''; if (!text && !chip) { sign.mesh.visible = false; return; }
    sign.write({ icon: s.says === 'left' ? 'life' : s.says === 'lasts' ? 'time' : s.says || '', text, was, chip, gold: late });
    const e = s.says === 'life' || s.says === 'left' || s.says === 'charge' || s.says === 'shield' || s.says === 'far' || s.says === 'lasts' && !s.foe || !F.enemies[0] || F.enemies[0].id === 'stage-far' ? null : F.enemies[0];
    sign.at.set(e ? e.x : p.x, (e ? e.y + 2.05 : p.y + 2.0), e ? e.z : p.z); sign.pos.lerp(sign.at, sign.mesh.visible ? 1 - exp(-dt * 14) : 1); sign.mesh.position.copy(sign.pos); sign.mesh.visible = true;
    const d = camera.position.distanceTo(sign.mesh.position), px = 2 * d * tan(camera.fov * PI / 360) / (w.renderer.domElement.clientHeight || 1); sign.size(px); sign.mesh.quaternion.copy(camera.quaternion);
    // it never hangs over the edge of the free part of the screen, nor behind the paper
    const W = w.renderer.domElement.clientWidth || 1, H = w.renderer.domElement.clientHeight || 1, q = sign.see.copy(sign.pos).project(camera), x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H, half = sign.half() + 6, in_ = (v, a, b) => (a > b ? (a + b) / 2 : max(a, min(b, v)));
    const gy = in_(y, rect.top + 24, rect.top + rect.height - 24) - y, shut = y + gy < 74 && rect.left + rect.width > W - 40 ? 58 : 0; // upright the round sign to close lies in that corner
    const gx = in_(x, rect.left + half, rect.left + rect.width - half - shut) - x;
    if (gx || gy) sign.mesh.position.add(sign.see.set(gx * px, -gy * px, 0).applyQuaternion(camera.quaternion));
  }
  function frame(dt, t, r, { low = false, reduced = false } = {}) {
    if (!on || !view) return; rect = r || rect || { left: 0, top: 0, width: 300, height: 300 }; age += dt; if (((age * 60) | 0) % 20 === 0) sweep();
    w.look.follow(at.x, at.y, at.z); const shown = mode === 'show' && show; if (shown) show.reduced = reduced;
    stone.visible = !shown; flat.visible = !!shown; const h = min(dt, .1);
    if (shown) {
      drive(h); const F = show.F, v = range(show.s.lens, show.top) || {}, k = v.floor || 1.75; flat.position.set(at.x + (v.x || 0), at.y, at.z + (v.on ?? v.mid ?? 1.6)); flat.scale.set(min(k, 2.6), 1, k);
      const st = F ? F.stats : show.stats, o = { stats: st, low, reduced, aim: null, alpha: 1 };
      if (!F) { Object.assign(p, { x: at.x, y: at.y, z: at.z, vx: 0, vz: 0, yaw: 0, ground: { look: 'stone' } }); away(); }
      posed(F || guard(), h, t, o, p.yaw); if (F) bodies(h); aim(rect); beasts?.update?.(h, t, camera);
      claim(() => view.frame(F || guard(), h, events, o)); events.length = 0; aim(rect); label(h);
    } else {
      if (now.to != null) now.turn += (((now.to - now.turn) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * (1 - exp(-dt * 7)); now.turn += now.spin * dt; now.spin *= exp(-dt * 4); const k = 1 - exp(-dt * 6); now.tall += ((now.want || 1.62) - now.tall) * k; now.mid += ((now.m ?? .78) - now.mid) * k;
      Object.assign(p, { x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, yaw: now.turn, ground: { look: 'stone' }, jumps: 0, slide: 0, act: 0, stun: 0, dead: 0, glide: false });
      stone.position.set(at.x, at.y, at.z); stone.scale.set(.72, .78, .72); sign.mesh.visible = false; const o = { stats: fitted.stats || {}, low, reduced, aim: null, alpha: 1 }, F = fitted.hold || fitted.focus === 'weapon' || fitted.focus === 'offhand' ? guard() : null;
      posed(F, h, t, o, now.turn); aim(rect); beasts?.update?.(h, t, camera); claim(() => view.frame(F, h, [], o));
    }
    shining(h, reduced); mark(); w.look.render(dt); unseen = false;
  }

  function stop() { if (show) { show = null; events.length = 0; away(); if (view) view.frame(null, DT, [], { stats: fitted.stats || {} }); } mode = 'figure'; if (sign) sign.mesh.visible = false; }
  return {
    get ready() { return !disposed; }, enter, leave, get on() { return on; },
    warm() { for (const k of ['theepo', 'vliero']) if (beasts && !beasts.ready(k)) beasts.load(k)?.catch?.(() => {}); }, get shown() { return show?.key ?? null; },
    figure({ stats, focus = null, face = 'happy', hold = fitted.hold, soon = [] } = {}) { if (show) stop(); if (stats !== fitted.stats || soon.join() !== fitted.soon.join()) still = null; fitted = { stats: stats || fitted.stats, focus, face, hold, soon }; mode = 'figure'; if (NEAR[focus] && (focus === 'back' || focus === 'wings') && cos(now.turn) > 0) now.spin = 10; },
    show(key, { stats, bare = null, rank = 1, next = 0, was = 0, done = null, sound = true, chip = null } = {}) {
      const s = SHOWS[key]; if (!s || !stats) return false; if (show) { view?.frame(null, DT, [], { stats }); } events.length = 0; still = null;
      const held = handsOf(key, { kind: stats.family, shield: !!stats.shield }), fix = o => o && (o.family === held.kind && !!o.shield === held.shield ? o : { ...o, family: held.kind, shield: held.shield, hands: HANDS[held.kind], perk: null });
      show = { key, id: +key || 0, s, stats: fix(stats), bare: fix(bare), rank: max(1, rank), ranks: next > rank ? [max(1, rank), next] : [max(1, rank)], top: max(1, rank, next), chip, was, done, round: 0, half: 0, t: 0, F: null, did: new Set(), before: null, reduced: false, last: null }; mode = 'show'; loud = !!sound; if (on) begin(0); return true;
    },
    again() { if (!show) return; loud = true; show.round = 0; show.did.clear(); show.over = show.idle = false; show.before = null; begin(0); }, stop,
    face(to) { now.to = to; now.spin = 0; }, light(k) { w.look.time?.(k === 'day' ? DAY : EVENING, true); w.look.torch?.(at.x + .5, at.y + 1.5, at.z + .9, k === 'day' ? 0 : 1.2); }, // the mirror: which side of you, and by which light
    turn(dx) { if (mode === 'figure') { now.to = null; now.turn += dx * .011; now.spin = dx * .5; } }, frame, get playing() { return show ? show.key : null; }, get resting() { return !!show?.over; }, get rankNow() { return show?.F ? show.rank : 0; }, shine,
    get debug() { return { show, p, now, own, hidden, view, models, sign, camera }; },
    dispose() {
      if (disposed) return; leave(); disposed = true; if (!view) return; view.dispose(); for (const B of friends.values()) beasts?.free?.(B); friends.clear(); for (const o of own) o.removeFromParent();
      for (const g of [stone, flat]) for (const m of g.children) { m.geometry.dispose(); m.material.dispose?.(); } for (const m of paint) m.dispose?.(); body.dispose(); sign.dispose(); if (glow) for (const o of [glow.ring, glow.leaves]) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } try { gain?.disconnect(); } catch { /* gone */ } view = null; own.clear();
    },
  };
}
const empty = () => ({ ready: false, on: false, playing: null, shown: null, rankNow: 0, shine() {}, warm() {}, resting: false, enter() {}, leave() {}, figure() {}, show() { return false; }, again() {}, stop() {}, turn() {}, face() {}, light() {}, frame() {}, dispose() {} });

// ------------------------------------------------------------ the number: one small paper label that always looks at you
const MARK = { // small pictures of our own, 24 x 24
  hit: 'M5 19 16 5 20 4 19 8 8 19Z M4 15 9 20 M6 18 3 21', heal: 'M11 19C2 13 4 5 9 5Q11 5 12 8Q13 5 15 5C18 5 20 8 19 11 M18 14V22 M14 18H22', life: 'M12 20C2 13 4 5 9 5Q11 5 12 8Q13 5 15 5C20 5 22 13 12 20Z', shield: 'M12 3Q16 6 20 6Q20 16 12 21Q4 16 4 6Q8 6 12 3Z',
  charge: 'M13 2 5 13H11L10 22 19 10H13Z', far: 'M3 12H21M16 7 21 12 16 17M3 7V17', time: 'M12 3A9 9 0 1 1 11.9 3Z M12 7V12L16 14',
};
function createSign() {
  const WIDE = 176, e = document.createElement('canvas'), W = 512, H = 128, g = e.getContext('2d'); e.width = W; e.height = H; const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), mesh = new T.Mesh(new T.PlaneGeometry(1, H / W), mat); mesh.name = 'stage-sign'; mesh.renderOrder = 12; mesh.frustumCulled = false; mesh.userData.first = true; let key = '', wide = 0;
  return {
    mesh, at: new T.Vector3(), pos: new T.Vector3(), see: new T.Vector3(), half: () => wide / 2 * WIDE / W, size(px) { mesh.scale.setScalar(px * WIDE); }, // so wide on the screen, in points
    write(o) {
      const k = JSON.stringify(o); if (k === key) return; key = k; g.clearRect(0, 0, W, H); g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round';
      const font = (n, b = 600) => { g.font = `${b} ${n}px system-ui, "PingFang SC", sans-serif`; }, parts = []; let x = 0;
      const text = (s, n, color) => { font(n); const l = g.measureText(s).width; parts.push([s, n, color, x]); x += l + 14; };
      if (o.icon && (o.text || o.was)) x += 58; if (o.was) { text(o.was, 44, '#5f7370'); text('→', 40, '#5f7370'); } if (o.text) text(o.text, 58, o.gold ? '#9a6c14' : '#24383b'); const chip = x; if (o.chip) { x += 8; text(o.chip, 42, '#fffaea'); x += 8; }
      const all = x - 14, s0 = min(1, (W - 60) / all), left = (W - all * s0) / 2; wide = (all + 44) * s0; g.save(); g.translate(left, H / 2); g.scale(s0, s0);
      g.fillStyle = 'rgba(251,245,230,.95)'; g.strokeStyle = '#c7a35a'; g.lineWidth = 3; g.beginPath(); g.roundRect(-22, -44, all + 44, 88, 44); g.fill(); g.stroke();
      if (o.icon && MARK[o.icon] && (o.text || o.was)) { g.save(); g.translate(-4, -24); g.scale(2, 2); g.lineWidth = 1.9; g.strokeStyle = o.gold ? '#9a6c14' : '#2c6e66'; g.stroke(new Path2D(MARK[o.icon])); g.restore(); }
      if (o.chip) { font(42); const l = g.measureText(o.chip).width; g.fillStyle = '#2c6e66'; g.beginPath(); g.roundRect(chip - 6, -31, l + 28, 62, 31); g.fill(); }
      for (const [s, n, c, u] of parts) { font(n); g.fillStyle = c; g.fillText(s, u, 3); } g.restore(); map.needsUpdate = true;
    },
    dispose() { map.dispose(); mat.dispose(); mesh.geometry.dispose(); },
  };
}

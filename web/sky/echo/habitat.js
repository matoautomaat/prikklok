// WOLKENTUIN: the homes of the visitors, out in the world. You follow wet tracks, help somebody with its home, and then it asks to
// come along. Nothing here can be hurt, nothing costs anything, nothing hurries. What a home asks and who decides: rules/habitat.js.
// This file is the same for every kind: where you are in the task, the visitor and how it shows you things, the marks on the ground, the
// sounds, what to press. What a home LOOKS like is a small file of its own: habitat/<id>.js.
//
//   createHabitat({ C, w, p, me, beasts, ui, audio, fx, look, store, t, land, busy }) -> { near, nearest(), homes, update(dt), dispose() }
//     near       { id, d, x, y, z, icon, label, name, use } or null, like the others (main.js: look)
//     nearest()  { id, x, y, z, name } of the nearest home here whose visitor has not come along yet (a kind you do not have goes first), or null: for the light, the guide and the small map
//
// habitat/<id>.js:  export function build({ row, look, U, C, w, fx, low, THREE, ground(x, z), step(kind) }) -> {
//     group      everything it draws (one Group; it is hidden when you are far away)
//     things     { turn: [Object3D], repeat: [...], place: [...], light: [...] }: what you touch, in the order of the row. They stand where the
//                row says; this file turns them, lets them bounce and carries them
//     bodies     [{ x, y, z, r, h }]: what you do not walk through (turn: mesh, it turns along with that one)   (may be left out, like all below)
//     keep       { water(k, dt), flower(k, dt) }: k 0..1, how far a change that stays has come. At 1 from the start when it was done before
//     solids     { flower: [{ x, y, z, r, h }] }: ground that is there once that change is complete (y = the top)
//     pin        a small thing it brings you when it asks to come along (one Object3D of about 0.2 m, y up): this file carries it
//     lit(i, k)  how brightly thing i shines (0..1): it was touched, or shown
//     update(T, dt, { near, d, night, step, now, play, me }), dispose() }      step: how far you are at the first visit (later: 99); now: the step itself, play: how far you are in it
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { HABITATS, REACH, createPlay, guestOf, homeOf, isHere, keptOf, stepsOf } from './rules/habitat.js';
import { BY_ID } from './rules/species.js';
import { createNav, actor, plan, drop, idle, live, show as pose, act, feel, gaze, clamp, wrap } from './nav.js';
import { bodyOf } from './wild.js';
import { firm } from './firm.js';

export const EASY = 0.8; // standing still counts so far outside its ring too: beside the nest of the lights there was only a strip of 36 cm for your feet (the server believes you up to REACH)
export const SEE = 64, HERE = 40; // metres: a home is drawn, its visitor is there
const { sin, cos, hypot, min, max, PI, abs, atan2 } = Math, MOST = 96, GREET = 7.5;
const ICON = { turn: 'turn', repeat: 'note', light: 'lantern', place: 'hand', hole: 'put' };

// Everything flat on the ground, of all homes, in one stroke. kind 0: a wet print of two claws, 1: a ring that grows, 2: a soft round, 3: a ring that stands,
// 4: a paw, 5: a hoof, 6: a leaf, 7: a little light, 9: a bird, 10: a square stamp of red ink
function signs(U) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const A = [['iP', 4], ['iC', 4], ['iK', 3]].map(([k, n]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }), [P, C, K] = A.map(b => b.array);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { t: U.time, fn: U.fogNear, ff: U.fogFar, night: U.night },
    vertexShader: `attribute vec4 iP, iC; attribute vec3 iK; uniform float fn, ff; varying vec2 q; varying vec4 c; varying vec2 k; void main() { q = position.xy; k = vec2(iK.x, iK.z); c = iC; float s = sin(iK.y), o = cos(iK.y);
      vec4 m = viewMatrix * vec4(iP.xyz + vec3(o * q.x + s * q.y, 0.0, -s * q.x + o * q.y) * iP.w, 1.0); c.a *= 1.0 - smoothstep(fn, ff, -m.z); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float t, night; varying vec2 q; varying vec4 c; varying vec2 k; float blob(vec2 p, vec2 a, vec2 s, float e) { return smoothstep(1.0, e, length((p - a) / s)); }
      void main() { float r = length(q), a; vec3 col = c.rgb;
        if (k.x < 0.5) { vec2 p = vec2(abs(q.x), q.y); float d = max(blob(p, vec2(0.42, -0.02), vec2(0.23, 0.42), 0.8), max(blob(p, vec2(0.30, 0.50), vec2(0.10, 0.26), 0.75), blob(p, vec2(0.60, 0.46), vec2(0.10, 0.24), 0.75))); d = max(d, max(blob(p, vec2(0.88, -0.32), vec2(0.07, 0.11), 0.6), blob(p, vec2(0.86, -0.62), vec2(0.06, 0.10), 0.6))); if (d < 0.02) discard;
          float w = smoothstep(0.55, 1.0, sin(q.x * 5.0 + q.y * 7.0 + t * 1.7 + k.y * 6.0)) * d; col = mix(col, vec3(0.86, 0.97, 1.0), w * 0.85); a = d * (0.62 + 0.3 * w); }
        else if (k.x < 1.5) { float e = 1.0 - k.y, w = mix(0.10, 0.035, k.y); a = 0.0; for (int i = 0; i < 2; i++) { float R = k.y * (1.0 - 0.34 * float(i)); a = max(a, smoothstep(w, 0.0, abs(r - R * 0.92)) * (1.0 - 0.4 * float(i))); } a = a * e * sqrt(e) * 1.2; }
        else if (k.x < 2.5) a = pow(max(0.0, 1.0 - r), 1.8);
        else if (k.x > 9.5) { vec2 p = abs(q) * 1.45; float b = max(p.x, p.y), e = smoothstep(1.0, 0.93, b) * smoothstep(0.74, 0.80, b), v = q.y * 1.45, i = smoothstep(0.10, 0.05, abs(p.x - 0.28)) * step(abs(v), 0.46) + smoothstep(0.10, 0.05, abs(abs(v) - 0.40)) * step(p.x, 0.36) + smoothstep(0.10, 0.05, abs(v)) * step(p.x, 0.36); a = min(1.0, max(e, i)) * (0.74 + 0.26 * sin(q.x * 23.0 + k.y * 9.0) * sin(q.y * 19.0)); if (a < 0.02) discard; }
        else if (k.x > 8.5) { vec2 p = vec2(abs(q.x), q.y); float d = max(blob(p, vec2(0.0, 0.28), vec2(0.13, 0.62), 0.7), blob(p, vec2(0.0, -0.55), vec2(0.10, 0.30), 0.7)); vec2 e = mat2(0.62, 0.78, -0.78, 0.62) * (p - vec2(0.05, -0.18)); d = max(d, blob(e, vec2(0.0, 0.42), vec2(0.13, 0.52), 0.7)); if (d < 0.02) discard; float w = smoothstep(0.55, 1.0, sin(q.x * 5.0 + q.y * 7.0 + t * 1.7 + k.y * 6.0)); col = mix(col, vec3(1.0, 0.98, 0.90), w * d * 0.5); a = min(1.0, d) * (0.66 + 0.3 * w); }
        else if (k.x > 3.5) { float d, w = smoothstep(0.55, 1.0, sin(q.x * 5.0 + q.y * 7.0 + t * 1.7 + k.y * 6.0)); vec2 p = vec2(abs(q.x), q.y);
          if (k.x < 4.5) { d = max(blob(p, vec2(0.0, -0.22), vec2(0.42, 0.36), 0.78), max(blob(p, vec2(0.18, 0.44), vec2(0.15, 0.22), 0.72), blob(p, vec2(0.50, 0.18), vec2(0.13, 0.20), 0.72))); }
          else if (k.x < 5.5) d = blob(p, vec2(0.26, 0.02 - 0.12 * p.x), vec2(0.21, 0.62 - 0.25 * p.x), 0.8);
          else if (k.x < 6.5) { float h = 0.44 * sin(3.1416 * pow(clamp(q.y * 0.5 + 0.5, 0.0, 1.0), 0.8)); d = smoothstep(h, h - 0.09, p.x) * step(r, 1.0) * (0.55 + 0.45 * smoothstep(0.02, 0.06, p.x)); }
          else { d = pow(max(0.0, 1.0 - r), 2.2) + smoothstep(0.24, 0.12, r); w = 0.5 + 0.5 * sin(t * 1.9 + k.y * 40.0); }
          if (d < 0.02) discard; col = mix(col, vec3(1.0, 0.98, 0.90), w * d * (k.x > 6.5 ? 0.55 : 0.6)); a = min(1.0, d) * (0.62 + 0.3 * w); }
        else { float w = 0.72 + 0.28 * sin(atan(q.y, q.x) * 6.0 + t * 1.4); a = (smoothstep(0.075, 0.0, abs(r - 0.86)) * w + 0.12 * smoothstep(0.9, 0.3, r)); }
        a *= c.a; if (a < 0.004) discard; gl_FragColor = vec4(col * mix(1.0, 0.72, night), min(1.0, a));
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.name = 'habitat:signs'; let n = 0;
  return { mesh: o, clear() { n = 0; }, put(kind, x, y, z, s, c, a, yaw = 0, k = 0) { if (n >= MOST || a < 0.01) return; let i = n * 4; P[i] = x; P[i + 1] = y + 0.035; P[i + 2] = z; P[i + 3] = s; C[i] = c.r; C[i + 1] = c.g; C[i + 2] = c.b; C[i + 3] = a; i = n * 3; K[i] = kind; K[i + 1] = yaw; K[i + 2] = k; n++; }, done() { g.instanceCount = n; o.visible = n > 0; if (n) for (const b of A) b.needsUpdate = true; }, free() { g.dispose(); m.dispose(); } };
}
const col = h => new THREE.Color(h), WET = col('#2f4f5c'), PRINT = { claw: 0, paw: 4, hoof: 5, leaf: 6, light: 7, bird: 9, stamp: 10 }, RING = col('#d9fbff'), NOTE = ['#ffb08c', '#8fd9ff', '#b9f08a', '#ffd879', '#d3b0ff'].map(col), GOLD = col('#ffe2a0');

const ARRIVE = 4; // so near the middle of a home you are there, whichever way you came
export function createHabitat({ C, w, p, me, beasts, ui, audio, fx, look, store, t, cam = {}, land = 'isles', busy = () => false, rows = HABITATS }) {
  const G = new THREE.Group(), U = look.U, nav = createNav(C), marks = signs(U), rings = [], homes = [], low = look.tier === 'low'; G.name = 'habitat'; G.add(marks.mesh); G.userData.first = true; /* one small mesh, and the tracks are the first you must see */ w.scene.add(G);
  let T = 0, near = null, closed = false, tick = 0, stay = null, again = 0;
  const ground = (x, z, y = 3) => { const f = nav.floor(x, z, y); return f > -50 ? f : 0; }, now = () => store.now(), species = o => t.of(BY_ID[o.row.id].stages[o.guest.stage].name), say = (k, v, icon) => ui.say(typeof k === 'string' ? t(k, v) : t.of(k), { icon, ms: 4600 });
  const sound = (name, o, x, z) => { const d = hypot(x - me.x, z - me.z); if (d > 46) return; audio.play?.(name, { ...o, vol: (o.vol ?? 0.6) * clamp(1.12 - d / 46) }); };
  const ring = (x, y, z, size = 0.9, c = RING, life = 1.5, a = 0.9) => { rings.push({ x, y, z, size, c, life, a, t: 0 }); if (rings.length > 24) rings.shift(); };

  for (const row of rows) if (row.land === land) homes.push({ row, id: row.id, x: row.at[0], z: row.at[1], y: ground(...row.at, (row.y ?? 0) + 3), d: 1e9, art: null, coming: null, out: [], sending: false, v: null, kept: {}, solid: {}, bodies: [], lit: [], play: null, visit: -1, i: 0, said: {}, no: false });

  // ------------------------------------------------------------ where you are in it: the server knows, this only runs ahead of it a little
  function sync(o) {
    const h = homeOf(store.state.homes, o.id); if (h.n !== o.visit) { o.visit = h.n; o.i = 0; o.out.length = 0; o.play = null; o.no = false; o.hail = false; } o.h = h; o.guest = guestOf(o.row, h.n); o.steps = stepsOf(o.row, h.n, h);
    const s = max(h.s, o.out.length ? o.out.at(-1).step + 1 : 0); if (s !== o.i || !o.play) { o.i = s; begin(o); } o.here = !!store.state.started && isHere(store.state.homes, o.id, now());
  }
  function begin(o) { // a step starts, or starts again after a reload: from how the world is now
    const s = o.step = o.steps[o.i] ?? null; o.play = createPlay(s ?? { kind: 'still', at: o.row.at }); o.demo = null; o.still = 0; o.slow = 0; o.seen = false; o.asked = 0; o.lit = []; o.trail = trailOf(o); o.wave = null; if (o.v) drop(o.v);
    if (o.art) lay(o, true);
  }
  const shownStep = (o, kind) => { const k = o.steps.findIndex(s => s.kind === kind), j = k < 0 ? o.row.steps.findIndex(s => s.kind === kind) : k; return j < 0 ? null : k >= 0 ? [o.steps[k], k < o.i, k === o.i] : [o.row.steps[j], true, false]; };
  function lay(o, at_once) { // things stand as the step says
    for (const kind in o.art.things ?? {}) { const q = shownStep(o, kind); if (!q) continue; const [s, done, now_] = q;
      o.art.things[kind].forEach((m, i) => { const D = m.userData; D.yaw ??= m.rotation.y; D.home ??= m.position.clone(); D.bump ??= 0;
        if (kind === 'turn') { const P = s.parts[i], v = done ? P.goal : now_ ? o.play.state[i] : P.from; D.to = D.yaw - v / P.n * PI * 2; if (at_once) m.rotation.y = D.to; }
        if (kind === 'place') { const st = done ? s.holes.findIndex(h => h.takes === i) : now_ ? o.play.state.indexOf(i) : -1, hole = st >= 0 ? s.holes[st] : null; D.goal = hole ? new THREE.Vector3(hole.at[0], hole.y ?? ground(...hole.at, o.y + 3) + (hole.up ?? 0), hole.at[1]) : D.home; if (at_once) m.position.copy(D.goal); } }); }
  }
  function send(o) { // in order, one after the other; without a line it waits and tries again
    if (o.sending || !o.out.length) return; o.sending = true; const q = o.out[0];
    store.do('habitat', { id: o.id, do: 'step', visit: q.visit, step: q.step, answer: q.answer, at: q.at }).then(() => { o.sending = false; o.out.shift(); if (!closed) { sync(o); send(o); } }, e => { o.sending = false; if (closed) return; if (['network', 'slow', 'refused'].includes(e.code)) { o.wait = 4; return; } o.out.length = 0; sync(o); }); // it says no: then we are where the server says
  }
  function finish(o) { // a step is done
    const s = o.step, first = !o.h.n && s.keeps && o.kept[s.keeps] === undefined; o.out.push({ visit: o.visit, step: o.i, answer: o.play.answer(), at: [round(me.x), round(me.z)] }); if (first) o.kept[s.keeps] = 0; o.i++; begin(o); send(o); o.glad = 1.5;
    if (o.v) { drop(o.v); feel(o.v, 'happy'); if (o.perch) back(o); plan(o.v, 'turn', me.x, 0, me.z, 0.7); plan(o.v, 'do', 'happy'); } buzz(16);
  }
  const round = v => Math.round(v * 100) / 100, buzz = n => { try { if (navigator.vibrate && ui.touch !== false) navigator.vibrate(n); } catch { /* not here */ } };

  // ------------------------------------------------------------ touching
  const spot = (s, i) => (s.parts ?? s.spots ?? s.holes)[i], thing = (o, kind, i) => o.art?.things?.[kind]?.[i];
  function chime(o, s, i, loud = 1) { // a thing sounds, bounces and shows a ring: with the sound off you see the same
    const q = spot(s, i), [x, z] = q.at, y = ground(x, z, o.y + 1), m = thing(o, s.kind, i); if (m) m.userData.bump = 1; o.lit[i] = 1; const n = q.note ?? i * 2; ring(x, y, z, 1.25, NOTE[i % NOTE.length], 1.1, 1); ring(x, y, z, 0.7, RING, 0.7, 0.7); sound('note', { n, on: q.on ?? (i ? 'bl' : 'gz'), vol: 0.75 * loud }, x, z); sound('tap', { vol: 0.35 * loud }, x, z);
  }
  function touch(o, i, what) {
    const s = o.step; if (!s || closed) return; stopDemo(o); const r = o.play.touch(i, what); if (r === 'no') return;
    if (s.kind === 'think') { if (r === 'done') { finish(o); sound('gem', { vol: 0.5 }, me.x, me.z); } return; }
    if (s.kind === 'turn') { const q = s.parts[i], m = thing(o, 'turn', i); if (m) m.userData.bump = 0.6; lay(o); sound('creak', { vol: 0.5, pitch: 1.25 }, ...q.at); sound(r === 'done' ? s.sound?.done ?? 'splash' : s.sound?.name ?? 'tap', { vol: 0.5 }, ...q.at); ring(q.at[0], q.high ?? ground(...q.at, o.y + 1), q.at[1], 1.1); if (!s.sound) fx?.burst?.('water', q.at[0], ground(...q.at, o.y + 1) + 0.25, q.at[1], { n: 5, scale: 0.6 }); }
    else if (s.kind === 'place') { lay(o); sound(what === 'hole' && r !== 'wrong' ? 'pick' : 'tap', { vol: 0.5 }, me.x, me.z); if (what === 'hole' && r !== 'wrong') { const q = s.holes[i].at; ring(q[0], ground(...q, o.y + 1), q[1], 0.9, NOTE[i % 5]); } }
    else chime(o, s, i);
    if (r === 'wrong') { o.slow = min(3, o.slow + 1); o.lit = []; if (o.v) { drop(o.v); feel(o.v, 'calm'); plan(o.v, 'look', me.x, me.y + 1.2, me.z, 0.5); plan(o.v, 'do', 'look'); } o.show = 1.5; } // it only shows you once more, a little slower
    else if (r === 'done') { finish(o); sound('gem', { vol: 0.4 }, me.x, me.z); }
    else if (o.v) gaze(o.v, me.x, me.y + 1.2, me.z, 1);
  }

  // ------------------------------------------------------------ its puzzle (puzzle_view.js): solved is the whole step
  let sheet = null;
  async function think(o) {
    if (sheet || o.step?.kind !== 'think') return; const s = o.step; sheet = {}; let m; try { m = await import('./puzzle_view.js'); } catch { sheet = null; return say('hab.line', { n: species(o) }, 'offline'); } if (closed || o.step !== s) { sheet = null; return; }
    sheet = m.openPuzzle({ root: ui.root, t, game: s.game, name: species(o), face: o.id, stage: o.guest.stage, sound: (n, q) => audio.play?.(n, q), done: a => o.step === s && touch(o, a), closed: () => { sheet = null; } });
  }

  // ------------------------------------------------------------ the visitor
  function come(o) {
    if (o.v || !beasts || !o.here || !o.art || o.joining) return; const B = beasts.make(o.row.id, o.guest.stage, { hue: o.guest.hue, elder: o.guest.elder }); if (!B) return; B.root.userData.first = true; // it was the last in look.js its row: a home with nobody in it
    const [x, z] = o.row.wait ?? o.row.at, y = ground(x, z, o.y + 1), f = bodyOf(o.row.id, o.guest.stage), yaw = o.row.face ?? atan2(me.x - x, me.z - z), v = o.v = actor({ B, id: 'visitor.' + o.id, visitor: true }); f.r = B.r || f.r; f.h = B.h || f.h; v.b = nav.join({ ...f, tag: 'visitor', x, y, z, yaw }); v.b.o = v; nav.put(v.b, x, y, z, yaw); v.fade = 0; v.want = 1; w.scene.add(B.root); B.root.visible = false; B.root.name = v.id; feel(v, 'calm'); v.next = 1;
  }
  function away(o) { const v = o.v; if (!v) return; o.v = null; o.demo = null; nav.leave(v.b); w.scene.remove(v.B.root); delete v.B.root.userData.first; beasts.free(v.B); }
  const stopDemo = o => { if (o.demo) { o.demo = null; if (o.v) drop(o.v); } o.show = 0; };
  // what it can show you first: a tune, an order, a way to hop (route with show: true)
  const tells = s => s.kind === 'repeat' || s.kind === 'light' && !!s.order && !s.look || s.kind === 'route' && !!s.show;
  const back = o => { if (o.perch) { o.perch = false; const [x, , z] = mid(o); plan(o.v, 'leap', x, ground(x, z, o.y + 1), z); } else plan(o.v, 'go', ...mid(o)); }; // from a stone it hops to its own place: a small stone is no ground for walking
  function hops(o, dt) { // it hops from stone to stone; at each one you hear and see how far that was
    const D = o.demo, v = o.v, s = o.step, i = D.list[D.k], q = s.points[i]; D.t += dt; if (!q) return;
    if (!D.set) { D.set = true; o.perch = true; drop(v); plan(v, 'turn', q[0], 0, q[1], 0.5); plan(v, 'leap', q[0], ground(...q, o.y + 1), q[1]); return; }
    if ((!idle(v) || v.b.J.on) && D.t < 5) return; if (!D.rang) { D.rang = true; D.t = 0; ring(q[0], ground(...q, o.y + 1), q[1], 1.2, NOTE[i % 5], 1.3, 1); sound('note', { n: i * 2, on: 'pp', vol: 0.6 }, ...q); sound('tap', { vol: 0.4 }, ...q); return; }
    if (D.t > 0.35 + (s.beats?.[i] ?? 0) * 0.45) { D.k++; D.t = 0; D.set = D.rang = false; if (D.k >= D.list.length) { o.demo = null; o.seen = true; drop(v); back(o); plan(v, 'turn', me.x, 0, me.z, 1); plan(v, 'do', 'call'); v.next = 7; } }
  }
  // it goes to the first thing, taps, goes to the next: no hurry, and slower after a mistake. You may begin whenever you like
  function demo(o, dt) {
    if (o.step.kind === 'route') return hops(o, dt);
    const D = o.demo, v = o.v, s = o.step, i = D.list[D.k]; D.t += dt;
    if (D.phase === 'go') { if (D.t === dt || !D.set) { D.set = true; const q = spot(s, i).at, b = v.b, r = (o.row.touch ?? 0.5) + b.r, dx = o.row.wait[0] - q[0], dz = o.row.wait[1] - q[1], l = hypot(dx, dz) || 1; drop(v); plan(v, 'go', q[0] + dx / l * r, b.walk * (1.5 - 0.2 * o.slow), q[1] + dz / l * r, 0.12); plan(v, 'turn', q[0], 0, q[1], 0.9); } gaze(v, spot(s, i).at[0], o.y + 0.3, spot(s, i).at[1], 0.3); if (idle(v) && !v.B.busy || D.t > 5) { D.phase = 'tap'; D.t = 0; act(v, o.row.tap ?? 'attack'); } }
    else if (D.phase === 'tap') { if (D.t > 0.4 && !D.rang) { D.rang = true; chime(o, s, i); } if (D.t > 0.95 + 0.35 * o.slow) { D.k++; D.phase = 'go'; D.t = 0; D.set = D.rang = false; if (D.k >= D.list.length) { o.demo = null; o.seen = true; drop(v); plan(v, 'go', ...mid(o)); plan(v, 'turn', me.x, 0, me.z, 1); plan(v, 'do', 'call'); v.next = 6 + 5 * Math.random(); } } }
  }
  const mid = o => { const [x, z] = o.step?.stand ?? o.row.wait; return [x, o.v.b.walk * 1.2, z, 0.2]; };
  function knock(o) { // the hollow tap that you hear from afar, and see as a ring
    const v = o.v, b = v.b; act(v, o.row.tap ?? 'attack'); o.knock = 0.4;
    const l = o.step?.kind === 'follow' ? o.trail : null; if (l) { let k = 0, bd = 1e9; l.forEach((q, i) => { const d = hypot(q.x - me.x, q.z - me.z); if (d < bd) { bd = d; k = i; } }); o.wave = { k: max(0, k), t: 0 }; } gaze(v, b.x, b.y, b.z, 0.1);
  }
  function nextOf(o, s) { // where the next thing to do is
    const P = o.play; if (s.kind === 'think') return null; if (s.kind === 'still') return s.at; if (s.kind === 'place') { if (P.held === null) return s.things.find((_, i) => !P.state.includes(i))?.at; return (s.any ? s.holes.find((_, i) => P.state[i] === null) : s.holes.find(h => h.takes === P.held))?.at; }
    const l = s.points ?? (s.parts ?? s.spots).map(q => q.at), i = s.kind === 'light' && !s.order || s.kind === 'route' ? l.findIndex((_, k) => !P.state.includes(k)) : P.next; return l[i];
  }
  function mind(o, dt) { // what it does next
    const v = o.v, b = v.b, s = o.step, dm = hypot(me.x - b.x, me.z - b.z), close = dm < GREET && abs(me.y - b.y) < 2.5; v.next -= dt; if (o.glad > 0) o.glad -= dt;
    if (o.knock > 0 && (o.knock -= dt) <= 0) { ring(b.x + sin(b.yaw) * 0.4, b.y, b.z + cos(b.yaw) * 0.4, 1.5, RING, 1.8, 1); const c = o.row.call; sound(c?.name ?? 'note', { n: -3, on: 'gz', vol: 0.7, ...c }, b.x, b.z); if (!c) sound('tap', { vol: 0.6, pitch: 0.62 }, b.x, b.z); }
    if (o.demo) { demo(o, dt); return; }
    if (o.show > 0 && (o.show -= dt) <= 0 && s && tells(s) && !busy()) { o.demo = { list: s.kind === 'repeat' ? s.tune : s.kind === 'route' ? s.points.map((_, i) => i) : s.order, k: 0, phase: 'go', t: 0 }; if (!o.demo.list.length) o.demo = null; return; }
    if (close && idle(v)) gaze(v, me.x, me.y + 1.25, me.z, 0.5);
    if (!idle(v) || v.B.busy || o.glad > 0) return;
    if (!s) { // it asks you
      const home = hypot(me.x - o.x, me.z - o.z) < o.row.r + 1; if (!o.no && home && dm > 1.75) { const a = atan2(b.x - me.x, b.z - me.z), x = me.x + sin(a) * 1.2, z = me.z + cos(a) * 1.2; if (dm > 1.75 && v.next < 0) { plan(v, 'go', x, b.walk * 1.5, z, 0.25); plan(v, 'turn', me.x, 0, me.z, 0.6); v.next = 0.8; } }
      else if (v.next < 0) { v.next = 3.4 + Math.random() * 3; if (o.no && hypot(b.x - o.row.wait[0], b.z - o.row.wait[1]) > 0.7) plan(v, 'go', ...mid(o)); else if (close) { plan(v, 'turn', me.x, 0, me.z, 0.7); plan(v, 'do', Math.random() < 0.5 ? 'call' : 'happy'); } else plan(v, 'do', 'sit', 2); } return;
    }
    if (s.kind === 'follow') { if (v.next < 0) { v.next = 3.6; if (close) plan(v, 'turn', me.x, 0, me.z, 0.5); knock(o); } return; }
    const [sx, , sz] = mid(o); if (hypot(b.x - sx, b.z - sz) > 0.6) { back(o); return; }
    if (!close || v.next > 0) return; v.next = 5 + Math.random() * 3;
    if (tells(s) && !(s.kind === 'route' && o.play.state.length)) { if (!o.play.state.length && (!o.seen || ++o.asked > 2)) { o.asked = 0; o.show = 0.4; return; } plan(v, 'turn', me.x, 0, me.z, 0.7); plan(v, 'do', 'call'); return; }
    const q = nextOf(o, s); if (!q) return; if (s.look) { v.next = 1.2; plan(v, 'turn', q[0], 0, q[1], 0.8); plan(v, 'look', q[0], o.y + 1.2, q[1], 2.2); if (o.slow || ++o.asked > 5) ring(q[0], ground(...q, o.y + 1), q[1], 1.2, GOLD, 1.8, 0.9); return; } // look: you watch its head. Only after a mistake, or a long time, there is a ring as well
    plan(v, 'turn', q[0], 0, q[1], 1); plan(v, 'look', q[0], o.y + 0.4, q[1], 0.8); plan(v, 'do', 'call'); plan(v, 'turn', me.x, 0, me.z, 0.8); ring(q[0], ground(...q, o.y + 1), q[1], 1.2, GOLD, 1.8, 0.9); // it points: it looks at the thing, then at you
  }

  // ------------------------------------------------------------ yes, or not now
  // After your answer the button is quiet for a moment. A double tap on "yes" used to fall on what came next: stroking the friend beside you.
  const CALM = 1.4; let calm = 0;
  async function join(o) {
    if (o.joining || !o.v) return; if (store.state.creatures.length >= 60) { o.no = true; calm = CALM; ask(null); return say('hab.full', { n: species(o) }); } o.joining = true; calm = Infinity; ask(null); const v = o.v, b = v.b, name = species(o); sound('friend', { vol: 0.8 }, me.x, me.z); drop(v); plan(v, 'turn', me.x, 0, me.z, 0.5); plan(v, 'do', 'happy');
    let born = null; try {
      for (let i = 0; o.out.length && i < 60; i++) { send(o); await new Promise(r => setTimeout(r, 100)); } if (o.out.length) throw Object.assign(new Error('network'), { code: 'network' });
      born = nav.born = { species: o.row.id, hue: o.guest.hue, x: b.x, y: b.y, z: b.z, yaw: b.yaw, used: false };
      const a = await store.do('habitat', { id: o.id, do: 'join', visit: o.visit, at: [round(me.x), round(me.z)] }); if (closed) return; calm = CALM; o.joining = false; o.here = false; say('say.friend', { n: name }, 'friend'); fx?.burst?.('glow', b.x, b.y + 0.4, b.z, { scale: 1 }); buzz(24); o.leaving = { t: 0, born, a }; sync(o);
    } catch (e) { if (closed) return; calm = CALM; if (born && !born.used) nav.born = null; o.joining = false; if (e.code === 'full') { o.no = true; say('hab.full', { n: name }); } else if (e.code === 'gone') sync(o); else say('hab.line', { n: name }, 'offline'); } // it stays here, and asks you again
  }
  function refuse(o) { o.no = true; calm = CALM; ask(null); audio.play?.('tap'); say('hab.stay', { n: species(o) }); if (o.v) { drop(o.v); plan(o.v, 'do', 'happy'); plan(o.v, 'go', ...mid(o)); } }
  function ask(o) { // 'not now' as a small second button above the one that is always there
    if ((stay?.o ?? null) === o) return; stay?.el.remove(); stay = null; const box = o && ui.root?.querySelector?.('.sky-act'); if (!box) return;
    const el = document.createElement('button'); el.type = 'button'; el.className = 'sky-do is-dim hb-stay'; el.innerHTML = '<b></b>'; el.firstChild.textContent = t('hab.no'); el.style.cssText = 'height:40px;padding:0 16px;order:-1'; el.onclick = e => { e.stopPropagation(); refuse(o); }; el.addEventListener('pointerdown', e => e.stopPropagation()); box.prepend(el); stay = { o, el };
  }

  // ------------------------------------------------------------ what to press
  const N = { id: '', d: 0, x: 0, y: 0, z: 0, icon: '', label: '', name: '', use: null };
  function offer(o, id, x, z, y, r, icon, label, name, use) { const d = hypot(x - me.x, z - me.z); if (d > r || abs(y - me.y) > 1.6 || near && near.d <= d) return; Object.assign(N, { id: o.id + '.' + id, d, x, y, z, icon, label, name, use, r }); near = N; }
  function press() {
    near = null; let wants = null; if (!busy()) for (const o of homes) {
      if (!o.art || !o.v || o.joining || o.leaving /* it has just joined: nothing to ask any more */ || o.d > o.row.r + 4) continue; const s = o.step, v = o.v.b;
      if (!s) { if (o.d > o.row.r + REACH - 0.2) continue; /* further away the server says 'far' */ offer(o, 'join', v.x, v.z, v.y, stay?.o === o ? 3.6 : 2.6 /* it may take a step while it asks: the question stays */, 'friend', t('hab.yes'), species(o), () => join(o)); if (near?.id === o.id + '.join' && !o.no) wants = o; continue; }
      const r = s.r ?? 2, L = k => (s.label ? t.of(s.label) : t('hab.' + k));
      if (s.kind === 'think') offer(o, 'think', v.x, v.z, v.y, r, 'ask', t('do.puzzle'), species(o), () => think(o));
      else if (s.kind === 'turn') s.parts.forEach((q, i) => { if (o.play.state[i] !== q.goal || s.parts.length === 1) offer(o, 't' + i, q.at[0], q.at[1], o.y, r, ICON.turn, L('turn'), '', () => touch(o, i)); });
      else if (s.kind === 'repeat' || s.kind === 'light') { s.spots.forEach((q, i) => { if (s.kind === 'repeat' || !o.play.state.includes(i)) offer(o, 's' + i, q.at[0], q.at[1], o.y, r, ICON[s.kind], L(s.kind), '', () => touch(o, i)); }); if (!near && (s.kind === 'repeat' || s.order) && !o.demo && o.seen) offer(o, 'again', v.x, v.z, v.y, 1.9, 'again', t('hab.again'), species(o), () => { o.play.reset(); o.show = 0.05; }); }
      else if (s.kind === 'route' && s.show && !o.demo && o.seen) offer(o, 'again', v.x, v.z, v.y, 1.9, 'again', t('hab.again'), species(o), () => { o.show = 0.05; });
      else if (s.kind === 'place') { if (o.play.held === null) s.things.forEach((q, i) => { if (!o.play.state.includes(i)) offer(o, 'p' + i, q.at[0], q.at[1], o.y, r, ICON.place, L('take'), '', () => touch(o, i)); }); else s.holes.forEach((q, i) => { if (o.play.state[i] === null) offer(o, 'h' + i, q.at[0], q.at[1], o.y, r, ICON.hole, t('hab.lay'), '', () => touch(o, i, 'hole')); }); }
    } ask(wants);
  }

  // ------------------------------------------------------------ every picture
  function trailOf(o) { const s = o.step; if (s?.kind !== 'follow') return null; const l = [], m = s.marks; let left = 0.4; for (let k = 0; k + 1 < m.length; k++) { const dx = m[k + 1][0] - m[k][0], dz = m[k + 1][1] - m[k][1], d = hypot(dx, dz), yaw = atan2(dx, dz); for (; left < d; left += 0.875) { const x = m[k][0] + dx * left / d + (l.length % 2 ? 0.07 : -0.07), z = m[k][1] + dz * left / d; l.push({ x, z, y: ground(x, z, max(3, o.y + 3)), yaw: yaw + (l.length % 2 ? 0.16 : -0.12) }); } left -= d; } return l; }
  function walkInto(o, dt) { // the steps you do with your feet
    const s = o.step, speed = hypot(p?.vx || 0, p?.vz || 0); if (!s || !store.state.started || !o.here || busy()) return;
    if (s.kind === 'follow') { const q = s.marks.at(-1); const l = hypot(q[0] - me.x, q[1] - me.z), r = s.r ?? 2.5, level = abs(me.y - o.y) < 2, there = level && o.v && (o.d < ARRIVE || hypot(o.v.b.x - me.x, o.v.b.z - me.z) < 2.6); o.came = there ? (o.came || 0) + dt : 0;
      if (level && l < r || o.came > 0.8 && l < r + REACH - 0.3 /* further from the last print the server does not believe you */) { o.play.touch(0); o.hail = true; finish(o); }
      else if (o.came > 0.8 && T - (o.showed ?? -9) > 2.2) { o.showed = T; ring(q[0], ground(...q, o.y + 1), q[1], 1.5, GOLD, 2.1, 1); if (T - (o.hinted ?? -99) > 15) { o.hinted = T; say('hab.prints', null, 'paw'); } } } // you came to the middle another way: it shows where the tracks end
    else if (s.kind === 'still') { const d = hypot(s.at[0] - me.x, s.at[1] - me.z); o.still = d < (s.r ?? 2) + EASY && speed < 0.4 ? o.still + dt : max(0, o.still - dt * 0.5); if (o.still >= s.s) { o.play.touch(0); finish(o); } }
    else if (s.kind === 'route') s.points.forEach((q, i) => { if (o.step === s && !o.play.state.includes(i) && hypot(q[0] - me.x, q[1] - me.z) < (s.r ?? 1.4)) { const r = o.play.touch(i); if (r === 'no') return; ring(q[0], ground(...q, o.y + 1), q[1], 1.1, NOTE[i % 5]); sound('note', { n: i * 2, on: 'pp', vol: 0.6 }, ...q); if (r === 'done') finish(o); } });
  }
  function draw(o, dt) {
    const s = o.step, k = clamp(1.4 - o.d / SEE), A = o.art; A.group.visible = o.d < SEE;
    if (s && o.here && store.state.started) {
      if (s.kind === 'follow' && o.trail) { if (o.wave) { o.wave.t += dt; const at = o.wave.k + floor(o.wave.t * 5); if (at !== o.wave.at && at < min(o.trail.length, o.wave.k + 9)) { o.wave.at = at; if ((at - o.wave.k) % 2 === 0) { const q = o.trail[at]; ring(q.x, q.y, q.z, 0.75, RING, 1.3, 0.85); } } } o.trail.forEach((q, i) => { const d = hypot(q.x - me.x, q.z - me.z); if (d < 26) marks.put(PRINT[o.row.print?.kind] ?? 0, q.x, q.y, q.z, o.row.print?.size ?? 0.27, o.ink ??= o.row.print?.color ? col(o.row.print.color) : WET, clamp((26 - d) / 6) * 0.95, q.yaw, (i * 0.37) % 1); }); }
      const spots = s.kind === 'turn' || s.kind === 'light' ? s.parts ?? s.spots : s.kind === 'place' ? o.play.held === null ? s.things : s.holes : s.kind === 'still' ? [s] : s.kind === 'route' ? s.points.map(at => ({ at })) : null;
      if (spots && o.d < 20) spots.forEach((q, i) => { const done = s.kind === 'turn' ? o.play.state[i] === q.goal : s.kind === 'place' && o.play.held !== null ? o.play.state[i] !== null : s.kind === 'still' ? false : o.play.state.includes(i); if (!done) { const on = near?.x === q.at[0] && near?.z === q.at[1]; marks.put(3, q.at[0], q.high ?? ground(...q.at, o.y + 1), q.at[1], s.kind === 'still' ? (s.r ?? 2) * 0.55 * (1 - 0.35 * clamp(o.still / s.s)) : 0.78 + 0.05 * sin(T * 2 + i), on ? GOLD : RING, on ? 0.95 : s.kind === 'route' && s.order ? i === o.play.state.length ? 0.8 : 0.16 : 0.4); } });
      if (s.kind === 'repeat' && near?.id.startsWith(o.id + '.s')) marks.put(3, near.x, ground(near.x, near.z, o.y + 1), near.z, 0.82, GOLD, 0.9);
    }
    for (const kind in A.things ?? {}) A.things[kind].forEach((m, i) => { const D = m.userData; if (D.to !== undefined) m.rotation.y += (D.to - m.rotation.y) * min(1, dt * 4.5); if (D.body) D.body.cyaw = m.rotation.y; D.bump = max(0, (D.bump || 0) - dt * 1.6); const b = sin(D.bump * PI * 3) * D.bump * 0.12; m.scale.set(1 - b * 0.6, 1 + b, 1 - b * 0.6);
      if (kind === 'place' && s?.kind === 'place') { if (o.play.held === i) { const yaw = p?.yaw ?? 0; m.position.lerp(tmp.set(me.x + sin(yaw) * 0.42, me.y + 1.02, me.z + cos(yaw) * 0.42), min(1, dt * 12)); } else if (D.goal) m.position.lerp(D.goal, min(1, dt * 7)); }
      if (s && s.kind === kind && A.lit) { o.lit[i] = max(s.kind === 'light' && o.play.state.includes(i) ? 0.8 : 0, (o.lit[i] || 0) - dt * 0.9); A.lit(i, o.lit[i], kind); } else A.lit?.(i, kind === 'light' && (o.i > o.steps.indexOf(shownStep(o, kind)?.[0]) || o.h.n > 0) ? 0.8 : 0, kind); });
    for (const n of keptOf(o.row, { n: o.h.n, s: max(o.h.s, o.h.n ? 0 : o.i) })) { const was = o.kept[n]; o.kept[n] = was === undefined ? 1 : min(1, was + dt / (A.time?.[n] ?? 6)); A.keep?.[n]?.(o.kept[n], dt); if (o.kept[n] >= 1 && !o.solid[n]) o.solid[n] = (A.solids?.[n] ?? []).map(q => C.more({ kind: 'cyl', look: 'none', h: 0.4, ...q })); }
    if (A.pin) { const P = A.pin, v = o.v?.b, L = o.leaving, on = v && (!s && o.here || o.joining || L && L.t < 1.1); o.pin = on ? min(1, (o.pin || 0) + dt * 2) : 0; P.visible = o.pin > 0; // it lies before its feet and shines a little; when you say yes it comes to you
      if (on) { const r = v.r + 0.16, k = L ? min(1, L.t / 1.0) : 0, e = k * k * (3 - 2 * k), x = v.x + sin(v.yaw) * r, z = v.z + cos(v.yaw) * r; P.position.set(x + (me.x - x) * e, v.y + 0.1 + 0.03 * sin(T * 2.2) + (me.y + 1.15 - v.y) * e, z + (me.z - z) * e); P.rotation.y = T * 0.9; P.scale.setScalar(max(0.001, o.pin * (1 - 0.75 * e))); if (!L) marks.put(2, x, v.y, z, 0.42 + 0.04 * sin(T * 2.2), GOLD, 0.5 * o.pin); } }
    A.update?.(T, dt, { near: k, d: o.d, night: U.night.value, step: o.h.n ? 99 : o.i, now: s, play: o.play, me });
  }
  const tmp = new THREE.Vector3(), floor = Math.floor;

  function update(dt) {
    if (closed) return; dt = min(dt, 0.1); T += dt; calm = max(0, calm - dt); tick -= dt; const look_ = tick <= 0; if (look_) tick = 0.1; if ((again -= dt) < 0) { again = 5; for (const o of homes) sync(o); } marks.clear();
    for (const o of homes) {
      o.d = hypot(me.x - o.x, me.z - o.z); const from = o.step?.marks?.[0], far = min(o.d, from ? hypot(me.x - from[0], me.z - from[1]) + 8 : 1e9);
      if (far > SEE) { if (o.v) away(o); if (o.art) o.art.group.visible = false; continue; }
      if (!o.art) { o.coming ??= load(o); continue; } if (o.wait > 0 && (o.wait -= dt) <= 0) send(o);
      if (o.v && (far > HERE + 8 || !o.here && !o.leaving && !o.joining)) away(o); else if (!o.v && far < HERE && o.here) come(o);
      o.art.group.userData.first = o.d < 45; walkInto(o, dt);
      if (o.v) { const v = o.v;
        if (o.leaving) { const L = o.leaving; L.t += dt; if (L.born?.used) { o.leaving = null; away(o); } else { if (L.t > 1.6) { v.want = 0; v.B.glow?.(1); if (v.fade <= 0.02) { if (nav.born === L.born) nav.born = null; o.leaving = null; away(o); } } if (o.v) { live(nav, v, dt, me); nav.move(v.b, dt, null); pose(v, dt); } } }
        else { if (!o.joining) mind(o, dt); live(nav, v, dt, me); nav.move(v.b, dt, me); pose(v, dt); A_say(o); } }
      if (o.firm?.(dt, me)) o.firm = null; /* solid once you see it */ draw(o, dt);
    }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; if (r.t > r.life) { rings.splice(i, 1); continue; } marks.put(1, r.x, r.y, r.z, r.size, r.c, r.a, 0, r.t / r.life); } marks.done(); if (look_) press(); cam.home = homes.some(o => o.d < o.row.r + 5); /* castle.js: here the lens does not look up at the towers */
  }
  function A_say(o) { // the line of a step. Said from afar it is said once more when you stand close; and again when you were gone for a while and come back
    const s = o.step; if (!s?.say) return; const d = hypot(me.x - o.v.b.x, me.z - o.v.b.z), q = o.said[o.id + o.visit + o.i] ??= { t: -99, near: false, gone: true }; if (d > 9) { q.gone = true; q.near = false; }
    if (d < 6.5 && q.gone && T - q.t > 20 || d < 3.6 && !q.near && T - q.t > 4.6) { q.t = T; q.gone = false; q.near = d < 3.6; say(s.say); }
  }
  async function load(o) {
    try { const [m] = await Promise.all([import(`./habitat/${o.row.art ?? o.id}.js`), beasts?.load(o.id)]); if (closed) return; sync(o); const A = o.art = await m.build({ row: o.row, look, U, C, w, fx, low, THREE, ground: (x, z) => ground(x, z, o.y + 1), step: kind => o.row.steps.find(s => s.kind === kind) }); if (closed) { A.dispose?.(); return; } A.group.userData.first = o.d < 45; w.scene.add(A.group); /* each home by itself in the scene: look.js shows what hangs under one parent only when all of it is ready, and what is `first` before the rest */ o.bodies = (A.bodies ?? []).map(({ turn, ...q }) => { const s = C.more({ kind: 'cyl', look: 'none', ...q, ...(turn && { turns: true, yaw: turn.rotation.y }) }); if (turn) turn.userData.body = s; return s; }); o.firm = firm(look, A.group, o.bodies); lay(o, true); for (const n of keptOf(o.row, o.h)) { o.kept[n] = 1; A.keep?.[n]?.(1, 0); } }
    catch (e) { console.warn('sky: without the home of ' + o.id, e?.message); }
  }
  for (const o of homes) sync(o);
  const off = store.on(() => { if (!closed) for (const o of homes) sync(o); });
  return {
    get near() { return near; }, get busy() { return calm > 0; }, homes, update,
    nearest() { let b = null, d = 1e9; const have = new Set(store.state.creatures?.map(c => c.species)); for (const o of homes) { if (homeOf(store.state.homes, o.id).n) continue; const e = hypot(o.x - me.x, o.z - me.z) + (have.has(o.id) ? 1e6 : 0); if (e < d) { d = e; b = o; } } /* somebody new first: your first friend may live next to the camp, and then the guide had nothing to say */ const q = b?.step?.kind === 'follow' ? b.step.marks.at(-1) : null; /* the light stands where the tracks end: there it begins */ return b && { id: b.id, x: q ? q[0] : b.x, y: b.y, z: q ? q[1] : b.z, name: t.of(b.row.name) }; },
    visitor: id => homes.find(o => o.id === id)?.v ?? null, REACH,
    dispose() { closed = true; cam.home = false; off(); ask(null); sheet?.close?.(); for (const o of homes) { away(o); for (const s of [...o.bodies, ...Object.values(o.solid).flat()]) s.away(); if (o.art) { w.scene.remove(o.art.group); o.art.dispose?.(); } } marks.free(); w.scene.remove(G); },
  };
}

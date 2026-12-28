// THE FINALE DIRECTOR: plays the long film of a great spell that ends a giant, a boss or a lord of the castle. Whether there is one is decided by the rules (rt_finale.js):
// the page gets the event `finale`, takes no step while the film is on, and the first step after it lets the giant fall and brings the usual winning scene. So a film never
// hurts, never counts and never shows the giant dead: it ends with the giant beaten back, still standing. All it can do wrong is look bad.
//
// ONE FILE FOR EACH FILM: combat/finale_<id>.js, fetched when a giant is under 35 % and the spell is on the bar. Nothing else has to be changed. Example: finale_53.js.
//   export default {
//     id: 53, long: 11,                 seconds, 7 to 12
//     late: 5.6,                        where it begins when the spell was already on its way (the bear, the mirror, a last burn): at its strike, without the build-up
//     shots: [ SHOT, ... ],             one after another, a hard cut between two
//     pose(row, t, set, S),             your body: the rows of view_pose.js / spell_pose.js. set(row, [14 numbers], how much)
//     files: { name: url }, sounds: { name: () => Float32Array }    (sound_wave.js) heard with S.play(name, loud)
//     make(S) -> { step(t, dt), dispose() }     everything that is drawn; t: seconds of the film, dt: 0 while it stands still
//   }
//   SHOT = { from, to, on, keys: [[t, eye, look, fov?, roll?], ...], ease?, dark?, hot?, hide? }
//     on: where the numbers of eye and look are counted from. x: to the side (the free side is chosen for you), y: up, z: ahead, in metres
//         'me'     your feet, z towards the giant             'foe'   the feet of the giant, z towards you; 1 = a seventh of its height, so it fits a boar and a mountain
//         'both'   your feet, z = 1 is the giant itself       'space' only what is in S.space is drawn (nothing of the island): build it round 0,0,0
//     ease: 'soft' (default) · 'in' · 'out' · 'line'      dark, hot: 0..1, how black the sky goes and how much cold light falls (look.eclipse)      hide: 'me', 'foe' or 'both'
// What a film gets (S):
//     S.t S.long S.low S.reduced S.late · S.dark(k, hot) · S.flash(k, colour) · S.shake(metres) · S.slow(k) this picture the film runs at k times its speed
//     S.at(sec) true in the one picture that passes that second · S.span(a, b) 0..1, soft · S.lin(a, b) 0..1, straight
//     S.me   { p, yaw, hand(out, 'l'|'r'), chest(out), bones } the caster       S.wind(x, y, z, k) blows hair and cloak
//     S.foe  { e, p, tall, k, chest(out), mood('stand'|'hit'|'daze'), push(metres), tint(colour, k) }
//     S.to(on, x, y, z, out) a place in the numbers of a shot, in the world · S.ground(x, z)
//     S.kit  brushes, all of it one draw: style board beam ribbon hoop flat fly light (spell_kit.js)
//     S.beam(a, b, wide, k, [edge, mid, core]) · S.bolt(a, b, wide, seed, k, [edge, core]) · S.ring(p, radius, wide, colour, k) a hoop turned to the lens · S.dust(p, n, wide, colour) · S.glow(p, size, colour, k) · S.sparks(p, n, speed, colour)
//     S.space a THREE.Group: only drawn in shots on 'space'      S.near a THREE.Group in the numbers of the world, for the other shots (pieces of a giant); the director clears both away      S.play(name, loud)
//     S.foe.gone = true: the giant is not drawn this picture (say it every picture) · S.foe.body {root, body}: how it is drawn, to copy its shape and its colours from; never change it
// A phone (S.low): at most 90 things to draw and 130,000 triangles in every shot. Test: node tests/sky/tools/finale.cjs <id> --strip.
import { createTurns } from './finale_spare.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createKit, clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { clear } from '../camera.js';
import { turn, around, wider } from './film_free.js'; // LENS
import { SKILLS } from './rt_skills.js';
import { RATE } from './sound_wave.js';
import { alive, cutOf } from './finale_alive.js'; // FULL: he lives on
import { createTrack, clockOf, filmOf } from './finale_track.js'; // one recorded track for a whole film: assets/ult/f<id>.mp3. slow: [[from, to, speed], ...] in a film: its slow parts, equally long at every frame rate, and where its track is when the film begins late. lead: .23 = its track begins that many seconds after the film
import { filmLight } from '../echo/film_light.js'; // FILM WEIGHT

const { sin, cos, min, max, PI, hypot, atan2, abs } = Math, V = () => new T.Vector3(), LAYER = 21, SKIP = 1.5, JOIN = 5 /* until this second of a friend's film its track may still join in */, UP = new T.Vector3(0, 1, 0);
const EASE = { soft: smooth, line: x => x, in: x => x * x, out: x => 1 - (1 - x) * (1 - x) };
const plain = id => ({ id, plain: true, long: 5.2, late: 1.6, shots: [ // a spell whose own film is not there yet, or did not come over the line
  { from: 0, to: 1.8, on: 'me', keys: [[0, [1.5, 1, 2.9], [0, 1.25, 0], 42], [1.8, [1, .7, 2.3], [0, 1.35, 0], 38]], dark: .7 },
  { from: 1.8, to: 3.2, on: 'both', keys: [[1.8, [5, 2.2, -.35], [0, 1.8, .5], 46], [3.2, [6, 2.8, -.45], [0, 1.8, .55], 46]], dark: .75 },
  { from: 3.2, to: 5.2, on: 'foe', keys: [[3.2, [6, 2.5, 9], [0, 3.6, 0], 48], [5.2, [4.5, 2, 11], [0, 3.8, 0], 46]], dark: .4 }],
  pose(row, t, set) { set(row, [-.3, .5, -.6, .9, .9, 0, -.1, 0, 0, .05, 0, .5, 1, .95], smooth(t / .6)); set(row, [-.3, 1.2, .05, .06, 1, .05, .3, 0, 0, .2, .1, -.05, .05, 1], smooth((t - 2) / .15)); },
  make(S) { const a = V(), b = V(), c = V(), hue = HUES[SKILLS[id]?.element] || HUES.light; return { step(t, dt) {
    S.me.hand(a, 'l'); S.glow(a, .5 + 1.5 * S.span(.2, 1.7), hue[1], S.lin(0, .5) * (1 - S.lin(3, 3.4))); S.foe.chest(b);
    if (t > 2.05 && t < 3.6) { S.beam(a, c.copy(a).lerp(b, S.lin(2.05, 2.25)), 1.2, 1 - S.lin(3.2, 3.6), hue); if (dt) S.sparks(c, S.low ? 2 : 5, 6, hue[1]); }
    if (S.at(2.25)) { S.flash(.7); S.shake(.35); S.dust(S.foe.p, 14, 3); } if (t > 2.25) { S.foe.mood('daze'); S.foe.push(1.2 * S.span(2.25, 2.8)); S.foe.tint(hue[1], .6 * (1 - S.lin(2.3, 4))); } } }; } });
const HUES = { fire: [0xd8330a, 0xff8a3a, 0xfff0c8], ice: [0x2a7ad8, 0x9be6ff, 0xffffff], lightning: [0x2a5cff, 0x9cc8ff, 0xffffff], water: [0x0a50d8, 0x3aa4ff, 0xe8fbff], wind: [0x2f9f7a, 0xa8f0d0, 0xffffff], shadow: [0x4a1f9c, 0xa070ff, 0xf4e8ff], gravity: [0x5a2ab8, 0xc49aff, 0xffffff], poison: [0x3f8a1f, 0xa8e860, 0xf8ffe0], light: [0xd89a20, 0xffe08a, 0xffffff], physical: [0xb8863a, 0xffe2a8, 0xffffff] };

let now = null; // the film that has the body of the caster
const set = (row, l, k = 1) => { k = clamp(k); for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); };
POSE.finale = row => { if (now) now.def.pose?.(row, now.t, set, now.S); };

export function createFinale({ root, w, C, zh = false, audio, floor, beast, cam, input, settings }) {
  const doc = root.ownerDocument, box = doc.createElement('div'); box.className = 'rt-finale'; box.innerHTML = '<i></i><i></i><u></u><button type="button"></button>'; root.append(box); const skipB = box.lastChild, white = box.children[2]; skipB.textContent = zh ? '跳过' : 'Skip';
  const defs = new Map(), asked = new Map(), buffers = new Map(), space = new T.Group(); space.name = 'combat-finale-space'; /* `combat`: echo/quiet.js lets it stand */ space.userData.first = true; space.visible = false; w.scene.add(space);
  const eye = V(), look = V(), p1 = V(), p2 = V(), q = V(), side = V(), lens = { fov: 50, layers: 1, view: null }; const put = [];
  const track = createTrack(audio);
  const load = (id, his = false) => { if (!his) track.unpack(id); /* ten megabytes: a friend's only when it begins */ if (!asked.has(id)) asked.set(id, import(`./finale_${id}.js`).then(m => m.default, () => plain(id)).then(d => { defs.set(id, d); prepare(d); return d; })); return asked.get(id); };
  function prepare(d) { const c = audio?.tap?.ctx; for (const [k, url] of Object.entries(d.files || {})) if (c && !buffers.has(d.id + k)) { buffers.set(d.id + k, null); fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => buffers.set(d.id + k, b)).catch(() => {}); }
    const todo = Object.entries(d.sounds || {}); const one = () => { const n = todo.shift(), ctx = audio?.tap?.ctx; if (!n || !ctx || buffers.get(d.id + n[0])) return; const l = n[1](), b = ctx.createBuffer(1, l.length, RATE); b.getChannelData(0).set(l); buffers.set(d.id + n[0], b); setTimeout(one, 60); }; setTimeout(one, 60); }

  // What a film needs of the graphics card is made while you still fight, unseen (look.js does that by itself for what stands in the world): def.spare(space, body of the giant, low) puts it there and
  // gives back what takes it away again, or null: not yet. Only paint, no shapes and no pictures. rest(): the giant is far away or gone
  // ONE BY ONE: all of it at once held a fight of two up for 0.2 s right at its start. So one paint in a while, and none while the giant has only just come (createTurns: finale_spare.js)
  const turns = createTurns(), spares = new Map(); function soon(id, e, casts = false, may = true) { if (casts) turns.cast(); const busy = w.look?.own > 0; turns.step(busy); const d = defs.get(id); if (!may || !d?.spare || going || spares.has(id) || !turns.free || !turns.calm(busy)) return; const g = new T.Group(); g.name = 'combat-finale-spare'; g.visible = false; g.userData.first = true; try { const off = d.spare(g, at_(e), w.tier === 'low' || settings.particles === 'low'); if (!off) return; turns.add(g); w.scene.add(g); spares.set(id, () => { turns.drop(g); off(); g.removeFromParent(); }); } catch (err) { console.error('sky: a film', err); spares.set(id, () => {}); } }
  const rest = () => { for (const off of spares.values()) off(); spares.clear(); turns.rest(); };
  const at_ = (e, o = making || going?.o) => (o?.foeBody && e === o.e ? o.foeBody() : beast(e)); let making = null; // the giant of a friend's fight has its body there
  // ------------------------------------------------------------ what the makers of a film get
  function stage(def, o) { // o: { me: { root, bones, skeleton, away }, p, e, B, yaw, late, F }
    const kit = createKit({ scene: w.scene, camera: w.camera, you: o.me, beast: at_, floor, cam, input }), mesh = w.scene.children.findLast(m => m.name === 'spell-marks'); mesh.layers.enable(LAYER); mesh.renderOrder = 9; kit.warm(); kit.F = o.F; kit.H = o.F?.hero; kit.p = o.p; kit.stats = o.stats; kit.age = 0; kit.events = [];
    const group = new T.Group(), near = new T.Group(); near.name = 'combat-finale-near'; near.userData.always = true; space.add(group); w.scene.add(near); const S = {
      def, kit, brush: mesh, space: group, near, late: !!o.late, lives: !!o.live /* he is whole again as soon as the film lets go of him */, long: def.long, t: 0, was: 0, low: false, reduced: false, dist: 5, sideways: 1, speed: 1, rock: 0, veil: [0, 0], w, C,
      at: s => S.was < s && S.t >= s, lin: (a, b) => clamp((S.t - a) / (b - a || 1)), span: (a, b) => smooth((S.t - a) / (b - a || 1)),
      dark(k, hot = 0) { S.veil[0] = max(S.veil[0], k); S.veil[1] = max(S.veil[1], hot); }, flash(k, colour = '#fff') { S.white = max(S.white || 0, k * (S.reduced ? .35 : 1)); white.style.background = typeof colour === 'number' ? '#' + colour.toString(16).padStart(6, '0') : colour; }, shake(m) { S.rock = max(S.rock, m); }, slow(k) { S.speed = k; },
      me: { p: o.p, yaw: o.yaw, bones: o.me.bones, hand: (out, l = 'l') => kit.palm(out, l), chest: out => kit.chest(out, null) },
      wind(x, y, z, k = 1) { const h = o.me.whip ||= { x: 0, y: 0, z: 0, k: 0 }; const X = cos(o.yaw) * S.sideways, Z = -sin(o.yaw) * S.sideways; h.x = X * x + sin(o.yaw) * z; h.z = Z * x + cos(o.yaw) * z; h.y = y; h.k = max(h.k, k); },
      foe: { e: o.e, p: V().set(o.e.x, o.e.y, o.e.z), tall: 5, k: 1, now: 'stand', back: 0, gone: false, get body() { return at_(o.e) || null; }, chest(out) { const B = at_(o.e); kit.chest(out, o.e); if (!B?.body) out.set(o.e.x, o.e.y + S.foe.tall * .55, o.e.z); const f = S.foe.moved || 0; out.x += sin(S.me.yaw) * f; out.z += cos(S.me.yaw) * f; /* where push() has him by now */ return out; }, mood(m) { S.foe.now = m; }, push(m) { S.foe.back = m; }, tint(c, k) { kit.tint(o.e, c, min(1, k)); } },
      ground: (x, z) => { const y = floor(x, z, o.p.y + 1); return Number.isFinite(y) && abs(y - o.p.y) < 6 ? y : o.p.y; },
      to(on, x, y, z, out = V()) {
        if (on === 'space') return out.set(x, y, z).add(space.position); const fx = sin(o.yaw), fz = cos(o.yaw), s = S.sideways, rx = fz * s, rz = -fx * s;
        if (on === 'foe') { const k = S.foe.k; return out.set(S.foe.p.x + (rx * x - fx * z) * k, S.foe.p.y + y * k, S.foe.p.z + (rz * x - fz * z) * k); }
        const n = on === 'both' ? z * S.dist : z, up = on === 'both' ? (S.foe.p.y - o.p.y) * clamp(z) : 0; return out.set(o.p.x + rx * x + fx * n, o.p.y + y + up, o.p.z + rz * x + fz * n); },
      beam(a, b, wide, k = 1, [edge, mid, core] = HUES.water) { if (k <= .01) return; kit.style(edge, mid, .85 * k, .45).beam('line', a, b, wide * 1.5, wide * 1.7); kit.style(mid, 0xffffff, .95 * k, .65).beam('line', a, b, wide * .85, wide); kit.style(core, 0xffffff, k, .85).beam('line', a, b, wide * .4, wide * .46); },
      bolt(a, b, wide = .2, seed = 0, k = 1, [edge, core] = [0x5ab4ff, 0xffffff], bend = .16) { if (k <= .01) return; const m = S.low ? 6 : 9, l = p1.copy(b).sub(a).length(), beat = Math.floor(S.t * 22) + seed * 17; let was = p2.copy(a); side.copy(p1).normalize(); for (let i = 1; i <= m; i++) { const u = i / m, r = i === m ? 0 : l * bend * (1 - abs(u - .5)); q.copy(a).addScaledVector(p1, u); q.x += (noise(beat + i * 3.1) - .5) * r; q.y += (noise(beat + i * 5.7) - .5) * r; q.z += (noise(beat + i * 7.3) - .5) * r; const w = wide * (1.15 - u * .8); kit.style(edge, core, k * .75, .8).beam('line', was, q, w * 1.9); kit.style(core, core, k, .9).beam('line', was, q, w * .7); was = bits.copy(q); } },
      ring(p, r, wide = .3, colour = 0x3aa4ff, k = 1, turn = null) { if (k <= .01) return; const m = S.low ? 28 : 48, x = turn ? turn[0] : kit.right, y = turn ? turn[1] : kit.up; for (let i = 0; i < m; i++) { const a = i / (m - 1) * PI * 2; loop[i].copy(p).addScaledVector(x, sin(a) * r).addScaledVector(y, cos(a) * r); } kit.style(colour, 0xffffff, k, .8).ribbon('line', loop, m, () => wide); },
      dust(p, n = 10, wide = 2, colour = 0xcdbfa6) { for (let i = 0; i < (S.low ? n >> 1 : n); i++) { const a = i * 2.399 + S.t, v = .6 + noise(i + S.t) * .8; kit.fly({ cell: 'puff', at: q.set(p.x + sin(a) * wide * .4, S.ground(p.x, p.z) + .3, p.z + cos(a) * wide * .4), v: p1.set(sin(a) * wide * v, .8 + v, cos(a) * wide * v), life: 1 + v * .6, size: wide * .35, to: wide * .9, edge: colour, core: 0xffffff, add: .05, alpha: .5, drag: 2.4, cut: .5 }); } },
      glow(p, size, colour = 0x3aa4ff, k = 1) { if (k > .01) { kit.style(colour, 0xffffff, .8 * k, .8).board('glow', p, size); kit.style(colour, 0xffffff, k, .8).board('dot', p, size * .4); } },
      sparks(p, n = 4, speed = 5, colour = 0x3aa4ff, life = .5, size = .16) { for (let i = 0; i < n; i++) kit.fly({ cell: 'dot', at: p, v: p1.set((Math.random() - .5) * 2 * speed, (Math.random() - .3) * speed, (Math.random() - .5) * 2 * speed), life: life * (.6 + Math.random() * .8), size, to: .02, edge: colour, core: 0xffffff, add: .8, g: speed * .9, long: .05 }); },
      play(name, loud = .6) { if (track.on === def.id) return; /* the track has them all */ const c = audio?.tap, b = buffers.get(def.id + name); if (!c || !b || !c.loud) return; const s = c.ctx.createBufferSource(), g = c.ctx.createGain(); s.buffer = b; g.gain.value = loud; s.connect(g); g.connect(c.sfx); s.start(); put.push({ s, g, ctx: c.ctx }); s.onended = () => g.disconnect(); },
    }; const bits = V(), loop = Array.from({ length: 48 }, V); return S;
  }

  // ------------------------------------------------------------ playing
  // The free side of a shot: where neither a wall nor a hill stands between the lens and what it looks at.
  const free = (a, b) => { clear.tight = true; const k = clear(C, a.x, a.y, a.z, b.x, b.y, b.z); clear.tight = false; return k; };
  function choose(S, shot) { if (shot.on === 'space') return; const was = S.sideways; let best = was, most = -1; for (const s of [was, -was]) { S.sideways = s; let k = s === was ? .15 : 0; for (const [, a, b] of shot.keys) k += free(S.to(shot.on, ...b, look), S.to(shot.on, ...a, eye)) / shot.keys.length; if (k > most) { most = k; best = s; } } S.sideways = best;
    // LENS: neither side has room (the wall of a cave): turned round what it looks at (film_free.js)
    S.turn = around(a => { let k = 1; const K = shot.keys, far = tallAt(shot); for (let i = 0; i < K.length; i++) for (const u of i + 1 < K.length ? [0, .5] : [0]) { S.to(shot.on, ...K[i][1], eye); S.to(shot.on, ...K[i][2], look); if (u) { eye.lerp(S.to(shot.on, ...K[i + 1][1], p1), u); look.lerp(S.to(shot.on, ...K[i + 1][2], p1), u); } if (far) eye.sub(look).multiplyScalar(far).add(look); k = min(k, free(look, turn(eye, look, a))); } return k; }); }
  const tallAt = shot => (w.camera.aspect < .85 ? shot.on === 'space' ? 1.6 : 1.35 : 0); // a tall picture shows less to the side
  function shoot(S, shot, dt) {
    const K = shot.keys, t = S.t; let i = 0; while (i + 1 < K.length && K[i + 1][0] <= t) i++; const a = K[i], b = K[min(i + 1, K.length - 1)], u = b === a ? 0 : (EASE[shot.ease] || smooth)(clamp((t - a[0]) / (b[0] - a[0]))), tall = w.camera.aspect < .85; let near = 1;
    S.to(shot.on, ...a[1], eye); S.to(shot.on, ...a[2], look); if (b !== a) { eye.lerp(S.to(shot.on, ...b[1], p1), u); look.lerp(S.to(shot.on, ...b[2], p1), u); }
    if (tall) eye.sub(look).multiplyScalar(tallAt(shot)).add(look); if (shot.on !== 'space') turn(eye, look, S.turn);
    if (shot.on !== 'space') { const k = free(look, eye); if (k < 1) eye.lerpVectors(look, eye, near = max(.25, k * .92)); eye.y = max(eye.y, S.ground(eye.x, eye.z) + .22); }
    if (S.rock > .002) { const s = S.t * 31; eye.x += sin(s * 1.7) * S.rock; eye.y += sin(s * 2.3 + 1) * S.rock; look.x += sin(s * 1.9 + 2) * S.rock * .6; S.rock *= Math.exp(-dt * 6); }
    const c = w.camera, fov = wider(mix(a[3] || 50, b[3] || a[3] || 50, u) * (tall ? 1.12 : 1), near), roll = mix(a[4] || 0, b[4] ?? a[4] ?? 0, u); if (c.view?.enabled) c.clearViewOffset(); if (abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
    c.position.copy(eye); c.up.copy(UP); c.lookAt(look); if (roll) c.rotateZ(roll); c.updateMatrixWorld(); const far = shot.on === 'space'; c.layers.set(far ? LAYER : 0); space.visible = true;
  }
  // Signs, strokes and marks of the fight itself are put away for the film; its own brushes and the light on your body stay.
  const hidden = new Map(), MARKS = /^(spell-marks|combat-ribbons|combat-mark|look-(ground|air|glass))$/; let going = null;
  function veil(on, S) { if (on) { for (const o of w.scene.children) if (o !== S.mesh && MARKS.test(o.name) && !hidden.has(o)) { hidden.set(o, o.layers.mask); o.layers.mask = 0; } } else { for (const [o, m] of hidden) if (!o.layers.mask) o.layers.mask = m; hidden.clear(); } }
  const still = () => { for (const v of put.splice(0)) try { v.g.gain.setTargetAtTime(0, v.ctx.currentTime, .12); v.s.stop(v.ctx.currentTime + .6); } catch { /* already over */ } }; // the small sounds of a film go out
  // FULL: he lives on: on the blow the film puts its own things away and looks at him once more (finale_alive.js)
  function spare(g) { try { g.it?.dispose?.(); } catch (e) { console.error('sky: a film', e); } empty(g.S.space); empty(g.S.near); g.S.space.clear(); g.S.near.clear(); g.S.speed = 1; g.it = g.end = alive(g.S, g.cut); g.shot = null; }
  const empty = q => q.traverse(m => { m.geometry?.dispose(); for (const x of [].concat(m.material || [])) x.dispose(); });
  function finish() {
    if (!going) return; track.stop(); const { S, it, done, o } = going; root.classList.remove('rt-film'); try { it?.dispose?.(); } catch (e) { console.error('sky: a film', e); } still();
    veil(false); S.kit.dispose(); for (const q of [S.space, S.near]) { empty(q); q.removeFromParent(); } space.visible = false; const c = w.camera; c.layers.mask = lens.layers; c.fov = lens.fov; c.updateProjectionMatrix(); const body = at_(o.e, o); if (body?.root) body.root.visible = true; if (o.e && o.back) o.back();
    root.classList.remove('rt-film'); box.classList.remove('on', 'may'); white.style.opacity = 0; audio?.dim?.(1, .8); going = now = null; done?.();
  }
  const skip = e => { if (!going) return; e?.preventDefault?.(); e?.stopImmediatePropagation?.(); if (going.real > SKIP) finish(); };
  const tap = e => { if (going && e.target !== skipB && !e.target.closest?.('button')) { if (e.type === 'pointerdown') going.down = going.real > SKIP; else if (going.down) skip(e); } }; box.addEventListener('pointerdown', tap); box.addEventListener('pointerup', tap); // a tap anywhere, begun while the film was on, not the last blow of a finger that was still busy
  const key = e => { if (going && (e.code === 'Escape' || e.code === 'Enter') && !e.repeat) skip(e); }, win = doc.defaultView; skipB.addEventListener('click', skip); win.addEventListener('keydown', key, true);
  return {
    load, soon, rest, want: id => track.want(id), /* its sound, as soon as the spell is chosen */ get sound() { return track.on; }, get on() { return !!going; }, get mine() { return !!going && going.o.own !== false; }, get def() { return going?.S.def; }, get S() { return going?.S; }, get who() { return going?.o.who || null; }, skip, finish,
    ready: id => defs.has(id),
    // o: { me, p, e, yaw, late, live: he lives on, F, stats, own: false for a film of a friend, who, since: seconds ago that it began }   done: when it is over or skipped
    begin(id, o, done) {
      if (going) return false; const def = defs.get(id); if (!def || !o.e) { load(id); return false; } making = o;
      const S = stage(def, o), B = at_(o.e, o); S.mesh = S.brush; S.dist = max(2.5, hypot(o.e.x - o.p.x, o.e.z - o.p.z)); const tall = B?.h ? B.h * B.size / B.tall : 3; S.foe.tall = max(1.6, o.tall || tall); S.foe.k = clamp(S.foe.tall / 7, .32, 1.7);
      if (B?.root) S.foe.p.set(B.root.position.x, o.e.y, B.root.position.z); S.dist = max(S.dist, hypot(S.foe.p.x - o.p.x, S.foe.p.z - o.p.z)); space.position.set(o.p.x, o.p.y + 60, o.p.z); space.userData.light = filmLight(o.me); /* FILM WEIGHT */
      S.t = S.was = o.late ? def.late || 0 : 0; lens.fov = w.camera.fov; lens.layers = w.camera.layers.mask; S.low = w.tier === 'low' || settings.particles === 'low'; let it = null; try { it = def.make(S); } catch (e) { console.error('sky: a film', e); S.kit.dispose(); S.space.removeFromParent(); S.near.removeFromParent(); making = null; return false; } S.space.traverse(m => { m.layers.set(LAYER); m.userData.always = true; /* never left out: echo/unseen.js */ }); S.near.traverse(m => { m.userData.always = true; });
      going = { S, it, done, o, real: 0, clock: performance.now(), shot: null, cut: o.live ? cutOf(def) : Infinity, end: null, down: false, ahead: min(5, max(0, o.since || 0)) }; going.heard = clockOf(S.t + going.ahead, def.slow); if (!track.start(id, going.heard - (def.lead || 0), !S.speed) && o.own === false) track.unpack(id); /* the film of a friend comes unasked: its track is on its way, and joins in below */ now = { def, S, get t() { return S.t; } }; veil(true, S); root.classList.add('rt-film'); box.classList.add('on'); audio?.dim?.(.35, .3); if (o.own !== false) audio?.speak?.say?.(id); making = null; rest(); return true;
    },
    // once a picture, after the bodies have their place. hold: the pause menu is open
    frame(hold = false) {
      if (!going) return; const g = going, S = g.S, at = performance.now(), dt = hold ? 0 : min(1, max(0, (at - g.clock) / 1000)); g.clock = at; g.real += dt; if (g.real > SKIP) box.classList.add('may');
      S.low = w.tier === 'low' || settings.particles === 'low'; S.reduced = !!settings.reduced; S.was = S.t; const held = hold || !S.speed; S.t = (S.def.slow && S.speed ? filmOf(clockOf(S.t, S.def.slow) + dt, S.def.slow) : S.t + dt * S.speed) + g.ahead; if (!held) g.heard += dt; g.ahead = 0; S.speed = 1; if (g.o.own === false && track.on == null && S.t < JOIN && !held && track.start(S.def.id, g.heard - (S.def.lead || 0))) still(); track.follow(g.heard - (S.def.lead || 0), held); /* the time that went by, not the list of slow parts: that knows only their mean */ S.white = (S.white || 0) * Math.exp(-dt * 7.5); S.veil[0] = S.veil[1] = 0; S.foe.moved = S.foe.back; S.foe.back = 0; S.foe.now = 'stand'; S.foe.gone = false;
      if (!g.end && S.t >= g.cut) { S.was = g.cut - 1e-6; S.t = max(S.t, g.cut); spare(g); } if (S.t >= (g.end || S.def).long) return finish(); const shots = (g.end || S.def).shots, shot = shots.find(s => S.t < s.to) || shots.at(-1); if (shot !== g.shot) { g.shot = shot; choose(S, shot); }
      shoot(S, shot, dt); const K = S.kit; K.dt = min(.1, dt); K.age += dt; K.low = S.low; K.reduced = S.reduced; K.start(); K.as?.(typeof S.def.id === 'number' ? S.def.id : 0); S.dark(shot.dark || 0, shot.hot || 0);
      try { g.it?.step?.(S.t, dt); } catch (e) { if (!g.told) { g.told = true; console.error('sky: a film', e); } } K.finish(min(.1, dt)); w.look.eclipse?.(S.veil[0], S.veil[1]); white.style.opacity = min(1, S.white).toFixed(3); const B = at_(S.foe.e); if (B?.root && S.foe.back) { const f = S.foe.back; B.root.position.x += sin(S.me.yaw) * f; B.root.position.z += cos(S.me.yaw) * f; }
      const h = shot.hide || ''; if (h === 'me' || h === 'both') g.o.me.root.visible = false;
      if (B?.root) { B.root.visible = h !== 'foe' && h !== 'both' && !S.foe.gone; const u = B.body?.mat?.eb; if (u?.ebHole) u.ebHole.value.w = 0; if (u?.ebCut) u.ebCut.value = 0; if (S.foe.e.hp > 0 && B.veil < 1) B.fade(1); } // in a film the giant never opens round you or goes thin: view_giant.js did that a moment ago for the lens of a fight
    },
    // How the giant stands in the film: for the one moment that it is drawn. -> gives everything back
    foe() { const e = going?.S.foe.e, m = going?.S.foe.now; if (!e || m === 'stand') return () => {}; const was = [e.broken, e.weak, e.cue]; if (m === 'daze') { e.broken = max(e.broken || 0, 1); e.cue = null; } else if (m === 'hit') e.weak = max(e.weak || 0, 1); return () => { [e.broken, e.weak, e.cue] = was; }; },
    act: { kind: 'cast', skill: 'finale', t: 1, contact: .3, duration: 99, yaw: 0, paid: true, pulses: 0, rank: 1 }, // the action the body plays; its rows come from pose(). t stays past the contact: at 0 the body never leaves the pose it had
    dispose() { finish(); rest(); track.stop(); skipB.removeEventListener('click', skip); win.removeEventListener('keydown', key, true); space.removeFromParent(); box.remove(); },
  };
}

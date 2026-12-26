// Coral Beach: the music of the party (the tunes of the dances, on the shared beat, softer the farther you are), the sound of the sea and the grill, balls you can kick, crabs that run away, gulls.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import '../dance.js'; // brings the tune `dance_beat`
import { DANCES } from '../dances.js';
import { FLOOR, GRILL, shoreOf } from '../../places/skerry_beach.js';
import { OWN, createDJ } from './dj.js';
const { sin, cos, min, max, hypot, atan2, PI, abs } = Math, HEARD = 27;
export function createParty({ X, L, S, crowd }) {
  const { C, w, me, p, ui, t } = X, g = C.ground, root = new THREE.Group(), o = new THREE.Object3D(), clock = () => X.same?.now?.() ?? Date.now(); root.name = 'beach-party'; w.scene.add(root); let beat = -1, tune = '', on = false, wave = 0, hiss = 0, T = 0;
  const sound = (n, q) => X.sound?.has?.(n) && X.sound.play(n, q);
  const dj = createDJ({ X });
  function music(dt, fighting) { // two eighths ahead is enough: a slow picture does not make it stumble
    if (dj.update(dt, fighting)) { tune = ''; return dj.hold(on = dj.far < OWN + (on ? 4 : 0), fighting); } if (fighting) { tune = ''; return; }
    const D = X.dance?.(), d = hypot(me.x - FLOOR.x, me.z - FLOOR.z), own = D?.dance || D?.tune, k = d < HEARD && !own && dj.pick ? crowd()?.danceName(clock()) || '' : ''; if (own) { on = false; tune = ''; X.audio && (X.audio.quiet = false); return; }
    on = !!k; dj.hold(on); if (k !== tune) { tune = k; beat = -1; } if (!k) return;
    const q = DANCES[k], len = 30000 / q.bpm, i = Math.floor((clock() + 160) / len); if (i === beat) return; const late = beat < 0 || i - beat > 2 || i < beat; beat = i; if (late) return; const n = q.beats * 2; X.audio?.play?.('dance_beat', { dance: k, i: ((i % n) + n) % n, at: max(0, (i * len - clock()) / 1000), vol: .75 * max(0, 1 - d / HEARD) ** 1.3 });
  }
  // ---- balls
  const balls = [[-54, 47.6], [-67.6, 48.2], [-62, 61.2]].map(([x, z]) => ({ x, z, y: g(x, z) + .24, vx: 0, vy: 0, vz: 0, a: 0, home: [x, z], quiet: 0 })), B = new THREE.InstancedMesh(L.beachG, L.plain, balls.length); B.frustumCulled = false; B.name = 'beach-balls'; root.add(B);
  function kick(dt) {
    balls.forEach((b, i) => {
      const dx = b.x - me.x, dz = b.z - me.z, d = hypot(dx, dz), sp = hypot(p.vx, p.vz); if (d < .62 && abs(b.y - .24 - me.y) < .8 && !p.rail) { const f = 1.5 + sp * 1.15, n = d || 1; b.vx = dx / n * f * .7 + p.vx * .5; b.vz = dz / n * f * .7 + p.vz * .5; b.vy = 1.4 + sp * .42; b.x = me.x + dx / n * .64; b.z = me.z + dz / n * .64; if (!(b.quiet > 0)) { b.quiet = .4; sound('volley', { vol: .5, pitch: .8, at: [b.x, b.y, b.z] }); X.input?.tick?.(8); } }
      if (b.quiet > 0) b.quiet -= dt; b.vy -= 7.5 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; const gy = g(b.x, b.z), sea = S.level(), wet = b.z > shoreOf(b.x) - 2 && gy < sea, y = max(gy, wet ? sea - .08 : -99) + .24; if (b.y < y) { b.y = y; b.vy = b.vy < -1.2 ? -b.vy * .55 : 0; const k = Math.exp(-dt * (wet ? 1.6 : 1.9)); b.vx *= k; b.vz *= k; if (wet) { b.vz -= dt * .5; } }
      if (b.x < -88 || b.x > -34 || b.z < 45 || b.z > shoreOf(b.x) + 14 || !Number.isFinite(b.y)) { if (hypot(me.x - b.x, me.z - b.z) > 5 || b.z < 44) Object.assign(b, { x: b.home[0], z: b.home[1], y: g(...b.home) + 2, vx: 0, vz: 0, vy: 0 }); else { b.vx *= -.6; b.vz *= -.6; b.x = max(-88, min(-34, b.x)); b.z = max(45, b.z); } }
      const v = hypot(b.vx, b.vz); if (v > .02) { b.a += v * dt / .24; b.dir = atan2(b.vx, b.vz); } o.position.set(b.x, b.y, b.z); o.rotation.set(b.a, b.dir || 0, 0, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); B.setMatrixAt(i, o.matrix);
    }); B.instanceMatrix.needsUpdate = true;
  }
  // ---- crabs: they go sideways, stop, and run when you come
  const crabs = [[-49, 61.4], [-73, 61.8], [-58, 61.8], [-83, 60]].map(([x, z], i) => ({ x, z, tx: x, tz: z, yaw: i, wait: i, run: 0 })), K = new THREE.InstancedMesh(L.crabG, L.plain, crabs.length); K.frustumCulled = false; K.name = 'beach-crabs'; root.add(K); L.zones.push([K, new THREE.Box3(new THREE.Vector3(-92, -1, 59), new THREE.Vector3(-40, 1, 68)).expandByScalar(1)]); // behind you: not drawn
  function scuttle(dt) {
    let near = 0; crabs.forEach((c, i) => {
      const dx = c.x - me.x, dz = c.z - me.z, d = hypot(dx, dz); if (d < 3.4 && !(c.run > 0)) { c.run = 1.3; const a = atan2(dx, dz) + (i % 2 ? .5 : -.5); c.tx = c.x + sin(a) * 4.5; c.tz = c.z + cos(a) * 4.5; } if (c.run > 0) c.run -= dt; if ((c.wait -= dt) < 0) { c.wait = 3 + 4 * abs(sin(T + i)); if (!(c.run > 0)) { c.tx = c.x + 2.4 * sin(T * 3 + i * 2); c.tz = c.z + 1.0 * cos(T * 2 + i); } }
      c.tx = max(-86, min(-36, c.tx)); c.tz = max(48, min(shoreOf(c.tx) + .3, c.tz)); const ex = c.tx - c.x, ez = c.tz - c.z, l = hypot(ex, ez), v = c.run > 0 ? 3.6 : .8, go = l > .06; if (go) { const s = min(l, v * dt); c.x += ex / l * s; c.z += ez / l * s; const w0 = atan2(ex, ez) + PI / 2, q = atan2(sin(w0 - c.yaw), cos(w0 - c.yaw)); c.yaw += q * min(1, dt * 9); }
      o.position.set(c.x, g(c.x, c.z) + .05 + (go ? .015 * abs(sin(T * 26)) : 0), c.z); o.rotation.set(0, c.yaw, go ? .06 * sin(T * 26) : 0, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); if (d < 12) K.setMatrixAt(near++, o.matrix); // farther they are a dot
    }); K.count = near; K.instanceMatrix.needsUpdate = true;
  }
  // ---- gulls over the bay
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .16, 0, 0, -.16, .8, .04, -.1], 3)); wing.setIndex([0, 1, 2, 0, 2, 1]); wing.computeVertexNormals(); const n = 4, wm = w.look.toon({ kind: 'plain', color: 0xf7f7f0, side: THREE.DoubleSide }), W = new THREE.InstancedMesh(wing, wm, n * 2); W.frustumCulled = false; W.name = 'beach-gulls'; root.add(W); L.zones.push([W, new THREE.Box3(new THREE.Vector3(-94, 7, 57), new THREE.Vector3(-26, 15, 91))]);
  function gulls() { for (let i = 0; i < n; i++) { const a = T * (.15 + .02 * i) + i * 1.7, r = 11 + i * 4, x = -60 + sin(a) * r * 1.4, z = 74 + cos(a) * r * .7, y = 8.5 + i * 1.3 + sin(T * .5 + i), f = .2 + .45 * max(0, sin(T * .7 + i * 2)) * sin(T * 9 + i); for (const e of [0, 1]) { o.position.set(x, y, z); o.rotation.set(0, a + PI / 2 + (e ? PI : 0), e ? -f : f, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); W.setMatrixAt(i * 2 + e, o.matrix); } } W.instanceMatrix.needsUpdate = true; }
  return {
    balls, crabs, dj, get tune() { return tune; },
    join(c) { const Q = c.game.on; Q.touch = (k, b) => { const d = hypot(b.x - me.x, b.z - me.z); if (d < 32) sound('volley', { vol: k === 'me' ? .9 : .5, pitch: k === 'bspike' ? 1.25 : k === 'bset' ? 1.1 : .95, at: [b.x, b.y, b.z] }); if (k === 'me') X.input?.tick?.(16); if (k[0] === 'g') { const F = c.mates?.[+k.slice(1)]?.F; if (F?.beach) F.beach.hit = .55; } if (k === 'bdive' || k === 'save') w.fx?.burst?.('dust', b.x, g(b.x, b.z) + .1, b.z, { n: 4, scale: .7 }); }; Q.row = v => { ui.say(t('bc.row', { n: v }), { icon: 'heart', ms: 1900 }); X.audio?.play?.('check', { vol: .5 }); }; let told = false; Q.join = v => { if (v && !told) { told = true; ui.say(t('bc.court'), { icon: 'hand', ms: 3400 }); } }; },
    update(dt, night, fighting = false) { T += dt; dj.near(); music(dt, fighting); L.shine = dj.beat(clock()); kick(dt); scuttle(dt); gulls(); if ((wave -= dt) < 0) { wave = 5.0 + sin(T) * .6; const x = max(-86, min(-34, me.x)); sound('surf', { vol: .7, at: [x, 0, shoreOf(x) + 2], reach: 13 }); } if ((hiss -= dt) < 0) { hiss = 2.3; if (hypot(me.x - GRILL.x, me.z - GRILL.z) < 9) sound('sizzle', { vol: .6, at: [GRILL.x, 1, GRILL.z], reach: 4 }); } },
    rest(dt = 0) { on = false; tune = ''; dj.leave(dt); }, dispose() { this.rest(); dj.dispose(); root.removeFromParent(); wing.dispose(); B.dispose(); K.dispose(); W.dispose(); },
  };
}

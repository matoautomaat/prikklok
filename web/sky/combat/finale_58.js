// 58 THUNDER WYRM, the long film: bolts from a black sky come to one point and become the beast itself; it roars, goes round its prey and falls on it. All of it is finale_wyrm.js,
// a function of time with a lens of its own; this file only hands it to the director (finale.js): every shot gives, picture by picture, the place where that lens stands.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createFall } from './finale_fall.js';
import { createFinale, sceneOf, roomOf, lens, dark, CUES, CUTS, LONG, HIT, SKIN, EYES, RIDE, TOP } from './finale_wyrm.js';
import sound from './sound_more_thunder.js';
const { sin, cos, tan, atan, min, PI, exp } = Math, V = () => new T.Vector3(), eye = V(), to = V(), way = V(), across = V();
let live = null; // the film that is on: { S, scene }

// The place of my lens in the numbers of the director ('foe': x to the free side, y up, z towards you). He takes a tall picture further off (1.35 of the way to where it looks) and wider (1.12):
// so I let it look at a point close by, in the free air, and take both off again.
const NEAR = 1, back = (S, p) => { const f = S.foe.p, k = S.foe.k, s = sin(S.me.yaw), c = cos(S.me.yaw), x = p.x - f.x, z = p.z - f.z; return [(c * x - s * z) / S.sideways / k, (p.y - f.y) / k, -(s * x + c * z) / k]; };
function key() {
  if (!live) return [0, [0, 3, 8], [0, 3, 0], 50]; const { S, scene } = live, a = S.w.camera.aspect, tall = a < .85, shake = lens(S.t, scene, a, eye, to) * (S.reduced ? 0 : .032), q = S.t * 31; way.subVectors(to, eye).normalize(); across.set(way.z, 0, -way.x).normalize();
  way.addScaledVector(across, sin(q * 1.7) * shake).normalize(); way.y += sin(q * 2.3 + 1) * shake; way.normalize(); to.copy(eye).addScaledVector(way, NEAR); if (tall) eye.addScaledVector(way, NEAR - NEAR / 1.35);
  return [S.t, back(S, eye), back(S, to), atan(tan((tall ? 32 : 25) * PI / 180) * scene.wide) * 360 / PI / (tall ? 1.12 : 1)];
}
const RISE = [0, .6, -.32, 1.42, 1, -.14, -.1, .02, 0, .12, -.03, .75, -.72, .62], DOWN = [0, -.6, .22, -.92, 1, .5, .56, -.05, -.02, .36, .16, 1.15, .1, .85], REST = [0, -.3, .1, -.72, .9, .3, .34, 0, 0, .26, .08, .7, -.4, .6]; // one arm to the sky, then down: it comes

export default { id: 58, lead: .25, long: LONG, late: RIDE + .1, files: sound.files[58], sounds: sound.make[58],
  shots: CUTS.map((from, i) => ({ from, to: CUTS[i + 1] ?? LONG, on: 'foe', ease: 'line', get keys() { return [key()]; } })),
  pose(row, t, set, S) { set(row, RISE, S.span(.2, .9)); if (t > 1) { row[4] += .02 * sin(t * 37); row[7] += .012 * sin(t * 29); } set(row, DOWN, S.span(TOP + .1, TOP + .3)); set(row, REST, S.span(HIT + .7, HIT + 1.3)); },
  make(S) {
    const f = S.foe, foe = { x: f.p.x, y: f.p.y, z: f.p.z, r: 2.5 * f.tall / 4.6, h: f.tall }, others = S.w.scene.children.filter(m => m.name === 'spell-wyrm').map(m => [m, m.layers.mask]), /* the dragon of the spell itself, when it was on its way already */ C = S.C, scene = sceneOf({ foe, me: S.me.p, ground: (x, z) => S.ground(x, z), ...(C ? roomOf({ C, scene: S.w.scene, foe }) : {}) }), film = createFinale(S.kit, scene), fallen = createFall(S), a = V();
    for (const [m] of others) m.layers.mask = 0;
    const mine = live = { S, scene };
    return { step(t, dt) {
      const [k, hot] = dark(t, S.reduced); S.dark(k, hot); for (const [at, name, loud] of CUES) if (S.at(at)) S.play(name, loud); film.draw(t);
      if (t > SKIN) S.wind(.3, .5, -1, S.span(SKIN, RIDE)); if (t > EYES && t < HIT) S.kit.light(0x74c4ff, .35, a.set(foe.x, foe.y + 12, foe.z), .1);
      if (S.at(HIT)) S.flash(.55, '#e6f6ff'); if (t < HIT) return; const q = t - HIT; fallen.down = S.span(HIT, HIT + .55); fallen.crush = .5 * fallen.down; // he goes down under it and does not get up
      f.mood(q < .3 ? 'hit' : 'daze'); f.push(min(1.6, f.tall * .25) * S.span(HIT, HIT + .5)); f.tint(0xbfeaff, .9 * exp(-q * 2.2)); if (dt && S.at(HIT + .05)) S.dust(f.p, 12, f.tall * .5, 0x55729c);
    }, dispose() { fallen.dispose(); film.dispose(); for (const [m, l] of others) m.layers.mask = l; if (live === mine) live = null; } };
  } };

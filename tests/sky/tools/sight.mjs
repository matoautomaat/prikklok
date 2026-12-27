// Who strikes from outside the picture? Fights of packs with the real lens of the game (fight_lens.js, camera.js) and no browser: at the moment an animal
// begins a normal attack or a red ability, is its body in the picture of the one it aims at? Flat ground, nobody touches the view.
//   node tests/sky/tools/sight.mjs [--n 3] [--at 14,25] [--size 2,3,5] [--who normal,careless] [--kinds lotil,lampio] [--mates] [--list] [--sight '{"half":.2}': try other numbers]
import '../../../web/sky/combat/rules.js'; // first: the files of the fight need each other in this order
import { PerspectiveCamera, Vector3 } from '../../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../../web/sky/camera.js';
import { combatFraming } from '../../../web/sky/combat/framing.js';
import { createFightLens } from '../../../web/sky/combat/fight_lens.js';
import { BY_ID } from '../../../web/sky/echo/rules/species.js';
import { load } from './wild-lands.mjs';
import { kitOf } from '../../../web/sky/combat/rt_brain.js';
import { SIGHT } from '../../../web/sky/combat/rt_sight.js';
import { fileURLToPath } from 'node:url';
export const SCREENS = { lying: 844 / 390, upright: 390 / 844 }, SHOOTERS = Object.keys(BY_ID).filter(k => { try { return kitOf({ species: k })?.plain?.far; } catch { return false; } });
// One eye on a fight: give step() to fight() as `each`. seen: every begun blow with where its giver was in the picture (-1 to 1)
export function eyeOn(aspect) {
  const C = { near: () => [], ground: () => 0 }, camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view }), v = new Vector3(), DT = 1 / 60, seen = [], me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }; let begun = false;
  return { seen, step(F) {
    const p = F.player; me.vx = begun ? (p.x - me.x) / DT : 0; me.vz = begun ? (p.z - me.z) / DT : 0; if (Math.hypot(me.vx, me.vz) > 14) me.vx = me.vz = 0; me.x = p.x; me.y = p.y; me.z = p.z; me.yaw = p.yaw;
    if (!begun) { begun = true; cam.yaw = p.yaw; cam.pitch = .25; cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = p.yaw; for (let i = 0; i < 90; i++) cam.follow(me, DT, { C, still: true }); lens.begin(0); }
    lens.step(DT, { me, F, turned: false, reduced: false, touch: true }); cam.view = view; cam.follow(me, DT, { C, still: true }); camera.updateMatrixWorld(true);
    for (const e of F.enemies) if (e.hp > 0 && e.cue && e.sequence !== e.sighted) { e.sighted = e.sequence; v.set(e.x, e.y + (BY_ID[e.species]?.stages[0].size || .8) * .67, e.z).project(camera);
      seen.push({ t: F.t, id: e.id, species: e.species, far: !!e.cue.far, red: !e.cue.plain, main: e === F.target, x: v.z > 1 ? 9 : v.x, y: v.z > 1 ? 9 : v.y, d: Math.hypot(e.x - p.x, e.z - p.z), at: Math.atan2(e.x - p.x, e.z - p.z), look: F.look, lens: cam.yaw, back: cam.now?.dist }); }
  } };
}
export const outside = q => Math.abs(q.x) > 1 || Math.abs(q.y) > 1;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; }, R = await load(), tried = Object.assign(SIGHT, JSON.parse(opt('--sight', '{}'))), n = +opt('--n', 3), kinds = opt('--kinds', SHOOTERS.join(',')).split(','); console.log('shooters: ' + kinds.join(' '));
  for (const [name, aspect] of Object.entries(SCREENS)) for (const mates of args.includes('--mates') ? [false, true] : [false]) for (const level of opt('--at', '14,25').split(',').map(Number)) for (const size of opt('--size', '2,3,5').split(',').map(Number)) {
    const all = []; for (const who of opt('--who', 'normal,careless').split(',')) for (const k of kinds) for (let i = 0; i < n; i++) { const eye = eyeOn(aspect); R.fight(k, who, { level, group: size, herd: true, mates, seed: i * 31 + size, each: eye.step }); all.push(...eye.seen); }
    const say = l => `${l.filter(outside).length}/${l.length} (${(100 * l.filter(outside).length / Math.max(1, l.length)).toFixed(1)} %)`;
    console.log(`${name.padEnd(8)} ${mates ? 'two players' : 'alone      '} level ${level} pack ${size}: normal ${say(all.filter(q => !q.red))} | red ${say(all.filter(q => q.red))}`);
    if (args.includes('--list')) for (const q of all.filter(outside).slice(0, 14)) console.log('   ', JSON.stringify(q, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
  }
}

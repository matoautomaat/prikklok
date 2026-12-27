// Fights inside the haunted house, with the real rooms, the real walking and the real lens, and no browser: is the picture good, and does everybody play fair?
//   node tests/sky/tools/house.mjs [--n 4 beginnings in each room] [--rooms vault,attic_w] [--size 2,3] [--list]
// Counted while a fight goes on: you and the one you fight both in the picture; blows that began outside it; how many strike at once. A program plays, not a person.
import '../../../web/sky/combat/rules.js'; // first: the files of the fight need each other in this order
import { PerspectiveCamera, Vector3 } from '../../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera, turn } from '../../../web/sky/camera.js';
import { combatFraming } from '../../../web/sky/combat/framing.js';
import { createFightLens } from '../../../web/sky/combat/fight_lens.js';
import { createHouseLens } from '../../../web/sky/echo/haunt_lens.js';
import { makeCourse } from '../../../web/sky/places/haunt.js';
import { combatGround } from '../../../web/sky/combat/profile_ground.js';
import { fightPath, HUNT_VERSION } from '../../../web/sky/combat/profile_path.js';
import { BY_ID } from '../../../web/sky/echo/rules/species.js';
import { load } from './wild-lands.mjs';
import { fileURLToPath } from 'node:url';

export const SCREENS = { lying: 844 / 390, upright: 390 / 844 }, ROOMS = ['back_hall', 'library', 'music', 'kitchen', 'child', 'attic_w', 'attic_e', 'jars', 'vault'], OUTSIDE = ['gate_w', 'lawn_w', 'pond', 'side_e'];
const DT = 1 / 60, roll = s => () => (s = s * 16807 % 2147483647) / 2147483647, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export async function house() {
  const R = await load(), C = makeCourse(); C.late?.(); const { floor, visible } = combatGround(C);
  const stands = (x, y, z) => { const f = floor(x, z, y); return Math.abs(f - y) < .4 && [0, 1, 2, 3].every(i => Math.abs(floor(x + Math.sin(i * 1.57) * .45, z + Math.cos(i * 1.57) * .45, y) - y) < .4) ? f : null; };
  // One fight. seed: where everybody stands and how the player plays. good: 0..1 how well
  return function fight(room, aspect, { seed = 1, size = 3, level = 21, species = 'vonkel', most = 45, back = seed % 3 === 0, touch = true, each = null } = {}) {
    const H = C.homes.find(h => h.id === 'hn_' + room), rand = roll(seed * 7919 + 13), r = (a, b) => a + (b - a) * rand(), indoors = ROOMS.includes(room) ? 1 : 0, foes = []; let me = null;
    for (let i = 0; foes.length < size && i < 400; i++) { const a = r(0, 6.283), d = r(0, H.r + .8), x = H.x + Math.sin(a) * d, z = H.z + Math.cos(a) * d, y = stands(x, H.y, z); if (y === null || foes.some(q => far(q, { x, z }) < .9) || foes[0] && !visible(foes[0], { x, y, z })) continue; foes.push({ ...R.real(species, level, seed + i), id: 'w' + foes.length, home: H.id, x, y, z, yaw: 0, pack: size, herd: size, ...(!foes.length && { chief: true }) }); }
    for (let i = 0; !me && i < 800; i++) { const a = r(0, 6.283), d = r(2.4, 3.6), x = foes[0].x + Math.sin(a) * d, z = foes[0].z + Math.cos(a) * d, y = stands(x, H.y, z); if (y !== null && visible({ x, y, z }, foes[0])) me = { x, y, z }; } if (!me || foes.length < size) return null;
    const yaw = to(me, foes[0]) + (back ? Math.PI + r(-.6, .6) : r(-.6, .6)), stats = R.stats(level), path = fightPath(C, { version: HUNT_VERSION, map: C.seed, start: { ...me, yaw, vx: 0, vz: 0 }, clock: 100, enemies: foes, stats, seed: seed * 31 + 7, inside: !!indoors }), { F } = path, p = F.player;
    const camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view }), room_ = createHouseLens({ C, cam, camera }), v = new Vector3(), at = { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, ground: {}, yaw };
    const shoot = calm => { cam.indoors = indoors; cam.view = calm ? null : view; view.fov = !calm && indoors ? lens.wide : 0; cam.follow(at, DT, { C, still: !calm, snap: calm === 'snap' }); if (indoors) room_.step(DT, 1, at); camera.updateMatrixWorld(true); };
    cam.yaw = yaw; cam.pitch = .2; shoot('snap'); cam.yaw = yaw; for (let i = 0; i < 90; i++) shoot(true); lens.begin(seed % 2 ? 1 : 0);
    const S = { room, frames: 0, both: 0, me: 0, foe: 0, first: { out: 0 }, blows: 0, out: [], red: 0, redOut: 0, most: 0, turn: 0, seconds: 0, hidden: 0 }, spot = (q, y) => { v.set(q.x, (q.y || 0) + y, q.z).project(camera); return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; }, seen = new Map(); let next = 0, was = null, turnTo = 1, last = cam.now.yaw;
    while (!F.result && F.t < most) {
      const e = F.target?.hp > 0 ? F.target : F.enemies.find(q => q.hp > 0); if (!e) { path.advance({ x: 0, z: 0 }); continue; } const d = far(p, e), look = to(p, e), I = { x: 0, z: 0 }; let go = d > 2.2 ? look : null;
      const w = F.warnings.find(q => !q.done && q.source?.cue && !q.source.cue.plain && q.source.hp > 0); if (w && !seen.has(w.source.cue)) seen.set(w.source.cue, { at: F.t + r(.25, .45), roll: rand() < .7, used: false }); const o = w && seen.get(w.source.cue);
      if (o && F.t > o.at) { const left = (w.at ?? 0) - w.source.cue.t; if (o.roll && !o.used && left < .25 && !F.hero.dodgeCd) { o.used = I.dodge = true; } else if (!o.roll) go = look + turnTo * 1.9; }
      if (F.t > next && !I.dodge) { next = F.t + r(.22, .42); if (rand() < .12 && d < 5) { const i = Math.floor(rand() * 3), id = F.stats.skills[i]; if (id && !F.hero.action) I.skill = I.held = id; } else if (d < 3.8) I.attack = true; if (rand() < .05) turnTo *= -1; }
      if (go !== null) { I.x = Math.sin(go); I.z = Math.cos(go); } path.advance(I);
      at.vx = (p.x - at.x) / DT; at.vz = (p.z - at.z) / DT; if (Math.hypot(at.vx, at.vz) > 14) at.vx = at.vz = 0; at.x = p.x; at.y = p.y; at.z = p.z; at.yaw = p.yaw; at.ground = p.ground; lens.step(DT, { me: at, F, turned: false, reduced: false, touch, indoors }); shoot(false); each?.({ F, camera, cam, view, lens, S });
      if (F.t < 45) { const q = F.target?.hp > 0 ? F.target : F.primary.hp > 0 ? F.primary : e, tall = (BY_ID[q.species]?.stages[0].size || .8), a = spot(at, .9) && spot(at, 1.5), b = q.hp > 0 ? spot(q, tall * .67) : true; S.frames++; if (a) S.me++; else if (F.t < 8) S.first.out += DT; if (b) S.foe++; if (a && b) S.both++; if (was !== null) S.turn = Math.max(S.turn, Math.abs(Math.atan2(Math.sin(cam.now.yaw - last), Math.cos(cam.now.yaw - last))) / DT); last = cam.now.yaw; was = 1; }
      let n = 0; for (const q of F.enemies) { if (q.hp > 0 && q.cue) n++; if (q.hp > 0 && q.cue && q.sequence !== q.sighted) { q.sighted = q.sequence; S.blows++; const red = !q.cue.plain, out = !spot(q, (BY_ID[q.species]?.stages[0].size || .8) * .67); if (red) S.red++; if (out) { S.out.push({ t: +F.t.toFixed(2), red, main: q === F.target, x: +v.x.toFixed(2), y: +v.y.toFixed(2), d: +far(p, q).toFixed(1), back: +Math.hypot(camera.position.x - at.x, camera.position.z - at.z).toFixed(1), off: +turn(to(p, q) - cam.now.yaw).toFixed(2), want: +(turn(cam.yaw - cam.now.yaw)).toFixed(2), spin: +lens.spin.toFixed(1), room: F.room === undefined ? null : +turn(to(p, q) - F.room).toFixed(2), away: +(Math.hypot(at.vx, at.vz)).toFixed(1) }); if (red) S.redOut++; } } } S.most = Math.max(S.most, n);
    }
    S.seconds = F.t; S.left = Math.max(0, F.hero.hp) / F.hero.max; S.result = F.result; return S;
  };
}
export const KINDS = ['vonkel', 'tingel', 'zegella', 'lumi', 'trommo'];
export function total(l) { const s = k => l.reduce((a, q) => a + q[k], 0), f = s('frames') || 1; return { fights: l.length, both: +(100 * s('both') / f).toFixed(1), me: +(100 * s('me') / f).toFixed(1), foe: +(100 * s('foe') / f).toFixed(1), worst: +Math.min(...l.map(q => 100 * q.both / q.frames)).toFixed(0), first: +(l.reduce((a, q) => a + q.first.out, 0) / l.length).toFixed(2), blows: s('blows'), out: l.reduce((a, q) => a + q.out.length, 0), red: s('red'), redOut: s('redOut'), most: Math.max(...l.map(q => q.most)), turn: +Math.max(...l.map(q => q.turn)).toFixed(1), sec: +(s('seconds') / l.length).toFixed(1), left: Math.round(100 * s('left') / l.length), won: l.filter(q => q.result === 'win').length }; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; }, fight = await house(), n = +opt('--n', 4), rooms = opt('--rooms', ROOMS.join(',')).split(','), sizes = opt('--size', '2,3').split(',').map(Number);
  for (const [name, aspect] of Object.entries(SCREENS)) { const all = []; for (const room of rooms) { const l = []; for (const size of sizes) for (let i = 1; i <= n; i++) { const q = fight(room, aspect, { seed: i * 17 + size, size, species: KINDS[i % KINDS.length] }); if (q) l.push(q); } if (!l.length) continue; all.push(...l); console.log(name.padEnd(8), room.padEnd(10), JSON.stringify(total(l))); if (args.includes('--list')) for (const q of l) for (const o of q.out) console.log('     ', JSON.stringify(o)); } console.log(name.padEnd(8), 'ALL       ', JSON.stringify(total(all))); }
}

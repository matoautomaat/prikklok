// The rooms of the Lantern Deep (echo/rules/depths.js) for the fight: the floor, the pillars, and what the boons do while you fight.
// The phone and the service use exactly these functions, so a room is played again to the last digit.
//   courseOf(layout)          -> the course of a room (a tiny one: the service makes it in a blink)
//   setupOf(ticket)           -> what a fight needs (fightPath, createCombat)
//   bless(F, ticket)          once, before the first step
//   endRoom(ticket, tape, n)  -> { result, hp, tick }
import { Math } from './rt_exact.js';
import { createKit } from '../kit.js';
import { fightPath, HUNT_VERSION, bad } from './profile_path.js';
import { decodeTape } from './profile_codec.js';
import { ORDERS } from '../echo/rules/spells.js';
import { SHORT } from './rules.js';
import { flinch } from './rt_flinch.js'; // FLINCH
import { field, heal, hit, strikeArea } from './rt_hits.js';
import { charge, needOf, storeOf, classOf } from './rt_spells.js';
import { carryOut } from './rt_carry.js';
import { disc, dist } from './rt_space.js';

export const AT = { x: 0, y: 78, z: 420 }; // where the rooms stand: far from everything, as high as the castle
export const DOOR = 1.35; // half as wide as a door
export const START = 1.6; // so far inside the door you stand when a room begins
// half: from the middle to a wall. pillars: [x, z, r], from the middle. Thin enough to see past; you and they walk round them.
export const LAYOUTS = [
  { half: 8, pillars: [] },
  { half: 8, pillars: [[-4.6, 0, .55], [4.6, 0, .55]] },
  { half: 8, pillars: [[-4.8, -4.6, .55], [4.8, -4.6, .55], [-4.8, 4, .55], [4.8, 4, .55]] },
  { half: 8, pillars: [[-5.4, 2.4, .7], [5.4, -2, .7]] },
  { half: 8, pillars: [[-2.6, 1.4, .5], [2.6, 1.4, .5], [-6, -5.4, .5], [6, -5.4, .5]] },
  { half: 10.5, pillars: [[-8, -8, .7], [8, -8, .7], [-8, 8, .7], [8, 8, .7]] },
];
export const mapOf = layout => 71000 + layout;
const HALL = 5; // metres of passage behind the far door
export function courseOf(layout) {
  const L = LAYOUTS[layout]; if (!L) bad();
  const K = createKit({ seed: mapOf(layout) }), { x, y, z } = AT, h = L.half, wall = (a, b, hx, hz, o = {}) => K.box(x + a, y + 6, z + b, hx, hz, { h: 8, through: { on: true } /* the lens looks through them; you do not walk through them */, look: 'none', ...o });
  const floor = K.box(x, y, z, h, h, { h: 2, look: 'none', surf: 'normal' });
  K.box(x, y, z - h - HALL / 2, DOOR + .2, HALL / 2, { h: 2, look: 'none' });
  K.checkpoint(floor, z + h - START);
  const side = (h - DOOR) / 2 + .5, mid = DOOR + side;
  wall(-h - .5, 0, .5, h + 1); wall(h + .5, 0, .5, h + 1); wall(0, h + .5, h + 1, .5);
  wall(-mid, -h - .5, side, .5); wall(mid, -h - .5, side, .5);
  wall(-DOOR - .7, -h - HALL / 2 - .5, .5, HALL / 2 + .5); wall(DOOR + .7, -h - HALL / 2 - .5, .5, HALL / 2 + .5); wall(0, -h - HALL - .5, 2.5, .5);
  const gate = wall(0, -h - .5, DOOR, .5);
  for (const [a, b, r] of L.pillars) { K.cyl(x + a, y + 5, z + b, r, { h: 7, look: 'none' }); }
  const C = K.seal({ finish: { x, y, z: z - 9999 }, sea: () => y - 40, wide: 60 });
  C.seed = mapOf(layout); C.gate = gate; C.half = h; C.open = true; C.key = 'depths';
  C.start = { x, y, z: z + h - START, yaw: Math.PI };
  return C;
}
export function setupOf({ version, map, stats, room, boons, hp, charge: had }) {
  if (version !== HUNT_VERSION || map !== mapOf(room.layout)) bad('old');
  const { x, y, z } = AT, many = room.foes.length, C = LAYOUTS[room.layout];
  return { version, map, seed: room.seed, clock: 0, nonlethal: false, stats, charge: had, companions: [], start: { x, y, z: z + C.half - START, yaw: Math.PI, vx: 0, vz: 0 }, boons, hp,
    enemies: room.foes.map(({ x: a, z: b, ...e }) => ({ ...e, x: x + a, y, z: z + b, yaw: 0, capturable: false, ...(many > 1 ? { pack: many } : {}) })) };
}

const EMBER = { every: .4, lasts: 1.6, power: 7, r: 1.5 }, SPARK = 16, FALLEN = 9 /* points of charge, about eight cuts */, CRACK = 26, COLD = 1.1, AGAIN = 1; // AGAIN: seconds between two second steps
export function bless(F, { boons, hp }) {
  if (F.blessed) return F; F.blessed = true;
  const n = id => { let k = 0; for (const b of boons) if (b === id) k++; return k; }, h = F.hero, p = F.player, own = F.step;
  const twice = n('twice'), ember = n('ember'), thread = n('thread'), spark = n('spark'), frost = n('frost'), burst = n('burst'), gulp = n('gulp'), last = n('last'), base = F.stats.attack;
  h.hp = Math.max(1, Math.min(h.max, hp));
  if (n('paper')) { h.shield += 15 * n('paper'); h.shieldMax = Math.max(h.shieldMax, h.shield); }
  if (n('lungs')) for (const id in h.charge) h.charge[id] = Math.max(h.charge[id], needOf(+id, F.stats.cdr, F.stats.up?.[id]) * (classOf(+id) === 'ultimate' ? .5 : storeOf(+id, F.stats.up?.[id]))); // an ultimate stays an event: half
  for (const e of F.enemies) if (e.life) e.max = e.hp = Math.max(1, Math.round(e.max * e.life));
  let ready = 0; // from when a second step may come
  F.step = input => {
    if (F.result) return own(input);
    // the second step: the pause after the first one is gone, once
    if (twice && input?.dodge && h.dodgeCd > 0 && h.dodge <= 0 && F.t >= ready) { h.dodgeCd = 0; ready = F.t + AGAIN; }
    F.stats.attack = last && h.hp < h.max * .35 ? base * 1.4 : base;
    own(input);
    const list = F.events.slice(); // what a boon does itself wakes no other boon
    for (const ev of list) {
      if (F.result === 'lose') break;
      if (ev.type === 'dodge' && ev.to === p && ember) field(F, disc(p, EMBER.r), 'fire', 0, .1, s => strikeArea(F, s, EMBER.power * ember, 'fire', 0, { secondary: true }), EMBER.lasts, EMBER.every);
      else if (ev.type === 'perfect' && thread) heal(F, 8);
      else if (ev.type === 'hit' && spark && ev.combo === 3 && ev.from === p && !ev.skill && ev.to.hp > 0 && ev.tier !== 'tick') strikeArea(F, disc(ev.to, 1.8), SPARK * spark, 'lightning', 0, { secondary: true });
      else if (ev.type === 'hurt' && frost && ev.from && ev.from !== p && ev.from.hp > 0) { ev.from.frost = 2; flinch(F, ev.from, COLD); }
      else if (ev.type === 'death' && ev.to !== p) {
        if (gulp) charge(F, FALLEN * gulp);
        if (burst && !F.result) for (const e of F.enemies) if (e.hp > 0 && dist(e, ev.to) < 4) hit(F, e, CRACK * burst, 'fire', 0, { secondary: true, from: ev.to });
      }
    }
    if (F.result) F.warnings.length = F.fields.length = 0;
    return F.result;
  };
  return F;
}

export function endRoom(ticket, tape, maxSteps, local = false) {
  const limit = Math.min(maxSteps, SHORT); if (!(limit >= 1)) bad();
  const inputs = decodeTape(tape, limit), C = courseOf(ticket.room.layout), { F, advance } = fightPath(C, setupOf(ticket)); bless(F, ticket);
  for (const input of inputs) {
    if (F.result) bad();
    if (input.skill && !F.stats.skills.includes(input.skill) && !ORDERS.includes(input.skill)) bad();
    advance(input);
  }
  return { result: F.result, hp: F.hero.hp, tick: F.frame, charge: carryOut(F) };
}
export { HUNT_VERSION };

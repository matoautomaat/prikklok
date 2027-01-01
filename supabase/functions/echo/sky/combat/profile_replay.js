// No browser coordinates, health totals, clocks or claimed outcomes in the tape.
// The verifier recreates movement on a private course. A course contains mutable
// platforms and hazards, so concurrent fights never share their simulation state.
import { endHall, ticketOf } from './profile_wicks.js';
import { setupOf, endRoom } from './profile_depths.js'; // the endless rooms
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { combatGround } from './profile_ground.js';
import { fightPath, HUNT_VERSION, bad } from './profile_path.js';
import { decodeTape } from './profile_codec.js';
import { poseCourse } from '../kit.js';
import { moor } from '../places/wharf.js';
import { MAX_STEPS } from './rules.js';
import { order } from './rt_nature.js';
import { fellOf } from './rt_fell.js'; // TOGETHER
import { fighter, openSetup } from './profile_open.js';
import { carryOut } from './rt_carry.js';
export { MAX_STEPS };

const maps = {
  isles: () => import('../places/isles.js'),
  peak: () => import('../places/peak.js'),
  castle: () => import('../places/castle.js'), bellwater: () => import('../places/bellwater.js'), skerry: () => import('../places/skerry.js'),
  haunt: () => import('../places/haunt.js'),
};
async function terrain(land, local, open) {
  if (typeof land !== 'string' || !Object.hasOwn(maps, land)) bad();
  if (local) return local;
  const { makeCourse } = await maps[land]();
  const C = makeCourse();
  moor(C); // the quay and the ship, as on the phone (main.js)
  C.late?.();
  if (open && C.door?.s) C.door.s.gone = true;
  return C;
}

export function localEngine(C) {
  return {
    practice: true, version: HUNT_VERSION,
    spawn: (args, target, now) => spawn(args, target, now, C),
    replay: (f, tape, max) => replay(f, tape, max, true),
    open: (ticket, begin, tape, max) => replayOpen(ticket, begin, tape, max, true),
    wick: ticketOf, endWick: (ticket, tape, picks, max) => endHall(ticket, tape, picks, max),
    room: setupOf, endRoom: (ticket, tape, max) => endRoom(ticket, tape, max),
  };
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function position(p) {
  if (![p?.x, p?.y, p?.z, p?.yaw].every(n => Number.isFinite(n) && Math.abs(n) <= 640)) bad(); // as far as profile_open.js
  return { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
}

export async function spawn({ land, player, enemies, version, map, open }, target, now, local = null) {
  if (version !== HUNT_VERSION || !Number.isSafeInteger(map)) bad('old');
  const C = await terrain(land, local, open === true);
  if (map !== C.seed) bad('old');
  const clock = now % 1440000 / 1000;
  poseCourse(C, clock);
  const { floor, visible } = combatGround(C);
  const grounded = point => {
    const y = floor(point.x, point.z, point.y);
    if (!Number.isFinite(y) || Math.abs(y - point.y) > 1) bad('far');
    return { ...point, y };
  };
  const home = target.boss
    ? land === 'peak' ? C.guards?.find(g => g.id === target.boss && g.giant)
      : land === 'isles' && ['raijin', 'sovereign'].includes(target.boss) ? { x: 54, y: 2.4, z: -20 } : null
    : C.homes.find(h => h.id === target.home);
  const start = grounded(position(player)), asked = position(enemies[0]);
  if (!home || distance(home, asked) > (target.boss ? 6 : 16)) bad('far');
  // The lake guardian's display model floats beyond the bank. Its combat
  // position is just inside the shore, on the line to the lair's stand.
  const first = target.boss ? { x: home.x, y: home.y, z: home.z, yaw: 0 } : asked;
  if (target.boss === 'diepbek') { first.x = 32.5; first.y = home.stand.y; }
  const at = grounded(first);
  if (distance(start, at) > (home.giant ? 24 : 10.5) || !visible(start, at)) bad('far');
  at.yaw = Math.atan2(start.x - at.x, start.z - at.z);
  const list = [{ ...fighter(target), ...at }];
  if (enemies.length > 1) {
    const echo = grounded(position(enemies[1]));
    if (target.boss || enemies[1].id !== 'echo' || distance(at, echo) > 3.5 || !visible(at, echo)) bad();
    list.push({ ...echo, id: 'echo', species: target.species, level: target.level, family: target.family, capturable: false });
  }
  return { start, enemies: list, version, map, clock, ...(open === true && C.door ? { open: true } : {}) };
}

export async function replay(f, tape, maxSteps, local = false) {
  if (f.setup.version !== HUNT_VERSION || f.setup.start == null) bad('old');
  return again(f.land, () => ({ ...f.setup, friends: !!f.setup.enemies[0].boss }) /* TOGETHER: a boss can be a friend's too */, tape, maxSteps, local, f.setup.open === true);
}
// A fight that began in the open world: the ticket says who, `open` where everybody stood (profile_open.js).
export async function replayOpen(ticket, open, tape, maxSteps, local = false) {
  if (ticket.version !== HUNT_VERSION) bad('old');
  return again(ticket.land, C => { if (ticket.map !== C.seed) bad('old'); if (open?.shut === true && C.horn) for (const s of [...C.horn.leaves, C.horn.wicket]) s.gone = false; return openSetup(C, ticket, open); }, tape, maxSteps, local, open?.door === true);
}
async function again(land, setup, tape, maxSteps, local, open) { // open: the great door of the mountain stood open
  const limit = Math.min(maxSteps, MAX_STEPS);
  if (!Number.isInteger(limit) || limit < 1) bad();
  // Read the header and the first controls before constructing terrain.
  const inputs = decodeTape(tape, limit), first = inputs.next();
  if (first.done) bad();
  const C = await terrain(land, null, open);
  const { F, advance, shared, struck, own } = fightPath(C, setup(C));
  const casts = new Set(), reactions = new Set();
  let since = local ? performance.now() : 0;
  for (let frame = first; !frame.done; frame = inputs.next()) {
    const input = frame.value;
    if (F.result || F.frame >= limit) bad();
    if (input.skill && !order(input.skill) && fellOf(input.skill) < 0 && !F.stats.skills.includes(input.skill) || input.held && !F.stats.skills.includes(input.held)) bad();
    advance(input);
    if (local && F.frame % 16 === 0 && performance.now() - since > 3) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(done => setTimeout(done, 0));
      since = performance.now();
    }
    for (const ev of F.events) {
      if (ev.type === 'cast') casts.add(ev.skill);
      if (ev.type === 'reaction') reactions.add(ev.name);
    }
  }
  if (!F.frame) bad();
  return { shared, struck: [...struck], own, /* TOGETHER */ tick: F.frame, result: F.result, phase: F.primary.phase, left: F.primary.hp / F.primary.max, casts: [...casts], reactions: [...reactions], charge: carryOut(F),
    fallen: F.enemies.filter(e => e.hp <= 0 && !e.helper && !(e.called && !e.leads) /* came because it was called; the leader that called is one of them itself */ && !e.joined && !e.gone && e.id !== 'echo').map(e => e.id) };
}

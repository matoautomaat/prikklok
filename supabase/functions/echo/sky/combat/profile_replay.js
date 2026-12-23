// No browser coordinates, health totals, clocks or claimed outcomes in the tape.
// The verifier recreates movement on a private course. A course contains mutable
// platforms and hazards, so concurrent fights never share their simulation state.
import { combatGround } from './profile_ground.js';
import { fightPath, HUNT_VERSION, bad } from './profile_path.js';
import { createTape, decodeTape } from './profile_codec.js';
import { poseCourse } from '../kit.js';
import { MAX_STEPS } from './rules.js';
export { MAX_STEPS };

const maps = {
  isles: () => import('../places/isles.js'),
  peak: () => import('../places/peak.js'),
  castle: () => import('../places/castle.js'),
};
async function terrain(land, local) {
  if (typeof land !== 'string' || !Object.hasOwn(maps, land)) bad();
  if (local) return local;
  const { makeCourse } = await maps[land]();
  const C = makeCourse();
  C.late?.();
  return C;
}

export function localEngine(C) {
  return {
    practice: true,
    spawn: (args, target, now) => spawn(args, target, now, C),
    replay: (f, tape, failed, max, prefix) => replay(f, tape, failed, max, prefix, true),
  };
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function position(p) {
  if (![p?.x, p?.y, p?.z, p?.yaw].every(n => Number.isFinite(n) && Math.abs(n) <= 500)) bad();
  return { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
}

export async function spawn({ land, player, enemies, version, map }, target, now, local = null) {
  if (version !== HUNT_VERSION || !Number.isSafeInteger(map)) bad('old');
  const C = await terrain(land, local);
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
  const list = [{ ...target, ...at }];
  if (enemies.length > 1) {
    const echo = grounded(position(enemies[1]));
    if (target.boss || enemies[1].id !== 'echo' || distance(at, echo) > 3.5 || !visible(at, echo)) bad();
    list.push({ ...echo, id: 'echo', species: target.species, level: target.level, family: target.family, capturable: false });
  }
  return { start, enemies: list, version, map, clock };
}

// A failed song commits the inputs already paid for. The next attempt may
// extend those controls, never replace them with a different battle history.
async function fingerprint(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

export async function replay(f, tape, failed, maxSteps, prefix, local = false) {
  if (f.setup.version !== HUNT_VERSION || f.setup.start == null) bad('old');
  const limit = Math.min(maxSteps, MAX_STEPS);
  if (!Number.isInteger(limit) || limit < 1) bad();
  // Read the header and the first controls before constructing terrain.
  const inputs = decodeTape(tape, limit), first = inputs.next();
  if (first.done) bad();
  const C = await terrain(f.land);
  const { F, advance } = fightPath(C, f.setup);
  const casts = new Set(), reactions = new Set();
  const committed = failed.at(-1), history = committed ? createTape() : null;
  let attempt = 0, since = local ? performance.now() : 0;
  for (let frame = first; !frame.done; frame = inputs.next()) {
    const input = frame.value;
    if (F.result || F.frame >= limit) bad();
    if (input.skill && !F.stats.skills.includes(input.skill) || input.held && !F.stats.skills.includes(input.held)) bad();
    if (history && F.frame < committed) history.push(input);
    advance(input);
    if (F.frame === committed && await fingerprint(history.encode()) !== prefix) bad('old');
    if (local && F.frame % 16 === 0 && performance.now() - since > 3) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(done => setTimeout(done, 0));
      since = performance.now();
    }
    for (const ev of F.events) {
      if (ev.type === 'cast') casts.add(ev.skill);
      if (ev.type === 'reaction') reactions.add(ev.name);
    }
    while (failed[attempt] === F.frame) {
      if (!F.primary.canCapture || F.result) bad();
      F.capture(false); attempt++;
    }
  }
  if (!F.frame || attempt !== failed.length) bad();
  const e = F.primary;
  return { tick: F.frame, result: F.result, phase: e.phase, canCapture: e.canCapture,
    prefix: e.canCapture ? await fingerprint(tape) : undefined, left: e.hp / e.max,
    status: !!(e.stun || e.burn || e.frost || e.shock), casts: [...casts], reactions: [...reactions] };
}

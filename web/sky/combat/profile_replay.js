// Rebuild the static map used for a solo encounter. No renderer, network or camera state.
// This is the only module that needs all three maps, and is loaded only for adjudication.
import { makeCourse as isles } from '../places/isles.js';
import { makeCourse as peak } from '../places/peak.js';
import { makeCourse as castle } from '../places/castle.js';
import { combatGround } from './profile_ground.js';
import { createCombat } from './rules.js';

const maps = { isles, peak, castle }, cache = new Map();
const bad = (code = 'bad') => { throw Object.assign(new Error(code), { code }); };
function terrain(land) {
  if (typeof land !== 'string' || !Object.hasOwn(maps, land)) bad();
  if (!cache.has(land)) {
    const C = maps[land]();
    C.late?.();
    cache.set(land, { C, ...combatGround(C) });
  }
  return cache.get(land);
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function position(p) {
  if (![p?.x, p?.y, p?.z, p?.yaw].every(n => Number.isFinite(n) && Math.abs(n) <= 500)) bad();
  return { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
}
export function spawn({ land, player, enemies }, target) {
  const { C, visible } = terrain(land);
  const start = position(player), first = position(enemies[0]);
  const home = target.boss
    ? land === 'peak' ? C.guards.find(g => g.id === target.boss && g.giant)
      : land === 'isles' && ['raijin', 'sovereign'].includes(target.boss) ? { x: 54, y: 2.4, z: -20 } : null
    : C.homes.find(h => h.id === target.home);
  if (!home || distance(home, first) > (target.boss ? 6 : 16) || distance(start, first) > 24) bad('far');
  const list = [{ ...target, ...first }];
  if (enemies.length > 1) {
    const echo = position(enemies[1]);
    if (target.boss || enemies[1].id !== 'echo' || distance(first, echo) > 10 || !visible(first, echo)) bad();
    list.push({ ...echo, id: 'echo', species: target.species, level: target.level, family: target.family, capturable: false });
  }
  return { start, enemies: list };
}

export const MAX_STEPS = 18000; // five minutes of 60 Hz simulation, no menu or capture time
export function replay(f, tape, failed, maxSteps) {
  if (!Array.isArray(tape) || !tape.length || tape.length > MAX_STEPS) bad();
  const { floor, visible } = terrain(f.land);
  const p = { ...f.start, ground: true, vx: 0, vy: 0, vz: 0 };
  const F = createCombat({ ...structuredClone(f.setup), player: p, floor, visible });
  const skill = n => !n || f.setup.stats.skills.includes(n);
  const casts = new Set(), reactions = new Set();
  let tick = 0, attempt = 0;
  for (const r of tape) {
    if (!Array.isArray(r) || r.length !== 14 || !Number.isInteger(r[0]) || r[0] < 1 || r[0] + tick > Math.min(maxSteps, MAX_STEPS)) bad();
    const [n, x, y, z, yaw, vx, vy, vz, mask, id, held, aim, move, assist] = r;
    if (!r.every((v, i) => (v === null && (i === 11 || i === 12)) || Number.isFinite(v) && (!i || Math.abs(v) <= (i === 8 ? 1023 : 511)))) bad();
    if (!Number.isInteger(mask) || mask < 0 || !skill(id) || !skill(held) || assist < 0 || assist > 1 || Math.hypot(vx, vz) > 30 || Math.abs(vy) > 40) bad();
    const input = {
      attack: !!(mask & 4), dodge: !!(mask & 8), lock: !!(mask & 16), cycle: !!(mask & 32), up: !!(mask & 64),
      down: !!(mask & 128), escape: !!(mask & 256), skill: id, held, aim: aim ?? undefined, move: move ?? undefined, assist,
    };
    for (let k = 0; k < n; k++) {
      if (F.result || Math.hypot(x - p.x, z - p.z) > .42 || Math.abs(y - p.y) > .8) bad();
      Object.assign(p, { x, y, z, yaw, vx, vy, vz, ground: !!(mask & 1), air: !!(mask & 512) });
      F.nonlethal = !!(mask & 2);
      F.step(input); tick++;
      for (const ev of F.events) {
        if (ev.type === 'cast') casts.add(ev.skill);
        if (ev.type === 'reaction') reactions.add(ev.name);
      }
      if (failed[attempt] === tick) {
        if (!F.primary.canCapture || F.result) bad();
        F.capture(false); attempt++;
      }
    }
  }
  if (attempt !== failed.length || failed.length && failed[failed.length - 1] >= tick) bad();
  const e = F.primary;
  return { tick, result: F.result, canCapture: e.canCapture, left: e.hp / e.max, status: !!(e.stun || e.burn || e.frost || e.shock), casts: [...casts], reactions: [...reactions] };
}

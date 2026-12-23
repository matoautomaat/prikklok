// WOLKENTUIN: back to a place where you have been. On the map in the book you tap a region: "Wijs de weg" (the wisp shows you) or "Ga erheen", and
// you stand there. Only where you have been yourself, so walking there the first time stays the adventure. No loading screen and no film: one soft cloud.
//
//   gatesOf(C)                   where you come down: [{ area, x, y, z, yaw }]. From the land itself (C.gates); the home world of today has its places here
//   known(C, areas, state)       the keys of the areas you have been to: what this phone remembers (save.areas) and what your own progress proves
//   const G = createGates({ C, p, at, w, ui, save, store, parts, set, audio, scene, closed })
//     G.list                     the same as gatesOf(C); empty in a land without such places: then the map works as it always did
//     G.place(area)              the ground to walk to, or null (for the way that is shown)
//     G.why(area)                null: you can go. Else one word why not: new here first fight trial race flight ride wait   (texts.js: 'gate.' + word)
//     await G.go(area)           goes there -> null, or the word why not
//     await G.land(q, soft)      the cloud, down on q { x, y, z, yaw }, the cloud away: main.js uses it for its own hop() too
//     G.on                       while the cloud is there: the stick does nothing
// No three.js and nothing of the screen in here; everything comes in, so the test can play it (tests/sky/gates.test.mjs).
import { floorAt, DT } from '../sim.js';

export const MOST = 2500, SHUT = 250, NEAR = 12; // ms at most until the cloud opens again, ready or not; ms for the cloud to close; m from the place: you are there already
// The home world: [x, y, z, which way you look]. Beside a road, flat for two steps all round, away from everybody's home and from whatever has a button.
const HOME = {
  camp: [1, 2.2, 13, Math.PI], meadow: [0, 0, -30, Math.PI], grove: [-66, -2.4, 11, -1.6], falls: [8, -0.6, -57, -1.9],
  ember: [56, 0.6, 28, 1.2], crags: [56, 2.4, -19, 0.6], moon: [85, -12, -112, 1.2], resto: [10.5, 0.4, 74, -2.6],
};

const isHome = C => (C.key ? C.key === 'isles' : Object.keys(HOME).every(k => C.areas?.some(a => a.key === k))); // the mountain has a camp as well
export function gatesOf(C) {
  const l = C.gates?.length ? C.gates : isHome(C) ? Object.entries(HOME).map(([area, [x, y, z, yaw]]) => ({ area, x, y, z, yaw })) : [];
  return l.filter(q => C.areas.some(a => a.key === q.area) && Math.abs(floorAt(C, q.x, q.z, q.y + 0.6) - q.y) < 0.6); // never down into the air, whatever changed in the land
}

// What you found, solved or won somewhere proves that you have been there. So a new phone, where save.areas starts empty, knows it again
// without asking the server anything: all of this is in the state that is there already. Nothing is ever taken away.
export function known(C, areas, state) {
  const s = state || {}, been = new Set(areas || []), of = (list, has) => { for (const q of list || []) if (has(q.id)) been.add(q.area); }, among = l => id => Array.isArray(l) && l.includes(id), key = o => id => !!o && o[id] !== undefined;
  of(C.finds, key(s.back)); of(C.cats, among(s.cats)); of(C.treasures, among(s.treasures)); of(C.trials, key(s.trials)); of(C.wonders, key(s.wonders));
  for (const id in s.temples || {}) been.add(id.split('.')[0]); // 'meadow.hard'
  if (s.started) been.add('camp'); // everybody begins there
  return (C.areas || []).map(a => a.key).filter(k => been.has(k));
}

const wait = ms => new Promise(r => setTimeout(r, ms));
export function createGates({ C, p, at = p, w = {}, ui, save, store, parts, set, audio = () => null, scene = () => false, closed = () => false, nap = wait }) {
  const list = gatesOf(C), by = new Map(list.map(q => [q.area, q])); let on = false;
  const rides = g => !!g && (!!g.giant || !!g.move || Math.hypot(g.cx - g.px, g.cy - g.py, g.cz - g.pz) > 0.5 * DT); // the back of the giant, a raft, a lift

  // what you are in the middle of. In that order: the first one is what you are told
  function held() {
    const { duel, arena, combat, trials, travel, resto } = parts;
    if (duel?.on || arena?.on || combat?.on) return 'fight';
    if (resto?.race?.on || resto?.race?.busy) return 'race';
    if (trials?.on || trials?.run) return 'trial';
    if (travel?.busy || p.glide) return 'flight';
    if (p.rail || p.vine || rides(p.ground)) return 'ride';
    if (!p.ground && p.air > 0.3) return 'flight'; // a jump or a fall; a small step down is not
    return scene() || p.dead > 0 || p.stun > 0 ? 'wait' : null;
  }
  const sits = () => !!(parts.village?.busy || parts.resto?.busy); // on a bench or a swing: you get up first, that goes by itself
  function why(area) {
    const q = by.get(area); if (!q || !known(C, save.areas, store.state).includes(area)) return 'new'; if (!store.state.started) return 'first';
    if (Math.hypot(q.x - p.x, q.z - p.z) < NEAR && Math.abs(q.y - p.y) < 4) return 'here'; return on ? 'wait' : held();
  }

  // The ground that is made round you (w.ground, world.js) and the walls of the restaurant: whichever this world has. One that fails holds nobody up.
  const stands = q => Promise.allSettled([() => w.ground?.(q.x, q.z), () => parts.resto?.first?.(at)].map(async f => f()));
  async function land(q, soft = false, may = () => null) {
    if (on) return 'wait'; on = true; let left = MOST - SHUT;
    try {
      audio()?.play?.('glide'); ui.cloud(true, !soft); await nap(SHUT); if (closed()) return 'wait';
      if (soft) { for (; sits() && left > 1000; left -= 50) { await nap(50); if (closed()) return 'wait'; } if (sits()) return 'ride'; }
      const no = may(); if (no) return no; // somebody began something while the cloud came
      set(q.x, q.y, q.z, q.yaw ?? p.yaw); p.slide = 0; if ('rush' in p) p.rush = p.rushT = 0; // you stand still there
      await Promise.race([stands(q), nap(left - 50)]); if (!closed()) await nap(50); // and one picture of it before you look
      return null;
    } finally { on = false; if (!closed()) ui.cloud(false, !soft); }
  }
  const go = async area => why(area) || land(by.get(area), true, held);
  return { list, place: area => by.get(area) || null, why, go, land, get on() { return on; } };
}

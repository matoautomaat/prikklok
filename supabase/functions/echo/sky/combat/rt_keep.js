// THE DEMON CASTLE in the open world: the same demons (rt_demons.js, rt_demon_*.js) in a place under the sky, without a run: no waves, no cards,
// no drops, no clock. It gives them the same F.horde the halls gave them, so their rules did not change.
//   openKeep(F, { at: { x, y, z }, half, level, load? })   F.enemies stand there already, made by enemy() from strong(raw, level)
//   strong({ species, props?, role? }, level) -> what enemy() needs: its life, its part, how wide it is
// at, half: the middle of the court or yard and how far it goes to each side. A boss alone, or a group of at most eight.
// `ticket` is only there in a run: whoever asks "is this a run" asks F.horde?.ticket.
import { Math } from './rt_exact.js';
import { DT, clamp, dist, emit, spot, turn, yawTo } from './rt_space.js';
import { tickStatuses } from './rt_hits.js';
import { enemy } from './rt_threats.js';
import { rate } from './rt_brain.js';
import { yardOf } from './rt_beat.js';
import { KINDS, blow, fall, think } from './rt_demons.js';
import { bossStep, border, worth } from './rt_demon_boss.js';
import { guests } from './rt_guests.js';
import './rt_castle.js'; // three that live only here
import { createLate } from './rt_late.js'; // who comes in the middle of it

const GRID = 65536, even = v => (Math.round(v * GRID) || 0) / GRID;
export const KEEP = { group: 8, points: 5, far: 2, gap: [.15, .4], ring: [[6, 1.95], [10, 4.4]], out: 8, helpers: 6, born: .35 };
const LAVA = 1 / 3; // so much of your life the lava takes in a fight; outside a fight nothing
const LIMIT = { react: [2, 15], burst: [6, 60], chain: [4, 60], hit: [30, 15] };
// How strong at a level. An animal of that level is the measure: an imp is two or three blows, the others by their own number, a boss like the giants of the world.
const animal = level => (139 + 4 * level) * 1.45 * (1 + .03 * clamp(level - 14, 0, 30));
const SMALL = .2, ONE = .012, ELITE = 1.6, LORD = { knell: 17, vesper: 19, ozmarel: 21, vhorrak: 23 };
export const expectAt = level => 1.3 * (100 + 3 * (level - 1)) * (1 + .008 * Math.max(0, level - 10)); // the life somebody of that level has
export function strong({ props = null, role, ...raw }, level, lord = false) { // lord: called by one, so without what the yards have more
  const K = KINDS[raw.species], part = role || K.role, A = animal(level);
  const max = Math.round(part === 'boss' ? A * (LORD[raw.species] || 18) : A * (K.role === 'small' ? SMALL : ONE * K.life) * (part === 'elite' ? ELITE : 1) * (lord ? 1 : yardOf(level)[part === 'small' ? 'small' : 'big']));
  return { ...raw, level, max, demon: true, role: part, boss: part === 'boss' ? raw.species : undefined, props: props?.length ? props : null, wide: K.r };
}
const own = (e, i) => Object.assign(e, { helper: false, index: i % 8, born: 0, rest: .3 + .25 * (i % 5), blow: null, points: 0, great: false, afar: false, seat: null, near: 99, chills: 0, open: 0, touch: 0, touch2: 0, called: false });

export function openKeep(F, { at, half, level, load = {}, late = null }) {
  const used = {}, seats = []; let ready = 0, next = 0;
  F.enemies.forEach(own); F.pack = F.enemies.length > 1;
  const L = createLate(F, { at, half, late, add(q, { x, z, born, entry }) { // no reward of its own: that lies with those who stood there
    const y = F.floor(x, z, at.y); if (!Number.isFinite(y)) return null;
    const e = own(enemy({ ...strong(q, level), id: 'late' + ++next, x: even(x), y, z: even(z), yaw: even(yawTo({ x, z }, F.player)), pack: 2 }, 0), next); Object.assign(e, { joined: true, born, entry, near: dist(e, F.player) }); F.enemies.push(e); if (!(F.primary?.hp > 0)) F.primary = e; return e;
  } });
  const H = F.horde = {
    keep: true, level, at: { ...at }, half, stage: 1, expect: expectAt(level), fury: 0, left: 0, alive: F.enemies.length, load: { helpers: KEEP.helpers, ...load },
    boss: F.enemies.find(e => e.role === 'boss') || null, worth: (e, from) => worth(F, e, from), border: (e, amount) => border(F, e, amount),
    may(what) { const [most, steps] = LIMIT[what] || LIMIT.react, w = Math.floor(F.frame / steps), u = used[what] ||= { w: -1, n: 0 }; if (u.w !== w) { u.w = w; u.n = 0; } return u.n < most && !!++u.n; },
    ask(e, points = 1, heavy = false, far = false) { // who may strike now: never more at once than you can read
      if (e.blow || !(e.hp > 0) || F.t < ready) return false;
      let sum = 0, great = 0, away = 0; for (const q of F.enemies) if (q !== e && q.hp > 0 && q.points > 0) { sum += q.points; if (q.great) great++; if (q.afar) away++; }
      if (sum + points > KEEP.points || heavy && great || far && away >= KEEP.far) return false;
      e.points = points; e.great = heavy; e.afar = far; ready = F.t + KEEP.gap[points > 1 ? 1 : 0]; return true;
    },
    place(e) { const s = e.seat, p = F.player, most = half - .8; return s ? { x: clamp(p.x + Math.sin(s.yaw) * s.far, at.x - most, at.x + most), z: clamp(p.z + Math.cos(s.yaw) * s.far, at.z - most, at.z + most) } : { x: e.x, z: e.z }; },
    call(kind, places) {
      let n = 0, came = 0; for (const q of F.enemies) if (q.hp > 0 && q.called) n++;
      for (const q of places) if (n + came < H.load.helpers) {
        const y = F.floor(q.x, q.z, at.y); if (!Number.isFinite(y)) continue;
        const e = own(enemy({ ...strong({ species: kind }, level, !!H.boss), id: 'called' + ++next, x: even(q.x), y, z: even(q.z), yaw: even(yawTo(q, F.player)), max: 1 }, 0), next); Object.assign(e, { called: true, born: KEEP.born, near: dist(q, F.player) }); F.enemies.push(e); came++;
      }
      return came;
    },
    get waiting() { return L.waiting; },
    last: dead => H.boss ? dead === H.boss : !L.waiting && !F.enemies.some(q => q.hp > 0 && !q.called),
    felled(dead) {
      dead.points = 0; dead.bye = F.frame + 60; fall(F, dead);
      if (H.last(dead)) {
        if (dead.gone && F.enemies.every(q => q.gone || q.called || q.joined)) { F.result = 'escape'; return; } // the gremlin got away with its purse // the called ones go with whoever called them
        for (const q of F.enemies) if (q.hp > 0) { q.hp = 0; q.bye = F.frame + 60; emit(F, 'death', q, { from: F.player, element: 'fire' }); fall(F, q); }
        F.result = 'win'; return;
      }
      if (dead === F.primary) F.primary = H.boss?.hp > 0 ? H.boss : F.enemies.find(q => q.hp > 0) || dead;
    },
    step() {
      if (H.boss) H.boss.phase = 1 + (H.boss.reign?.phase || 0); // for the hint afterwards
      H.alive = 0; for (const e of F.enemies) if (e.hp > 0) H.alive++;
      for (const e of F.enemies) if (e.hp > 0 && KINDS[e.species]) { const h = half - Math.min(half / 2, .4 + (e.wide || 0) / 2); e.x = Math.max(at.x - h, Math.min(at.x + h, e.x)); e.z = Math.max(at.z - h, Math.min(at.z + h, e.z)); const y = F.floor(e.x, e.z, at.y); if (Number.isFinite(y) && Math.abs(y - e.y) > .42) e.y = y; } // the ground may go on, they do not: nobody leaves his own place, and nobody hangs above its floor or stands in it
      const hot = F.player.hops > 0; if (hot && !H.hot && F.hero.hp > 0) F.hero.hp = Math.max(1, F.hero.hp - Math.floor(F.hero.max * LAVA)); H.hot = hot; // into the lava: once for a whole fall, however often it bounces you until you stand again (places/demon.js), and never the last bit
      if (!F.result) L.step(); if (F.frame % 15 === 1) seat();
      for (let i = F.enemies.length - 1; i >= 0; i--) if (F.enemies[i].called && F.enemies[i].bye && F.frame >= F.enemies[i].bye) F.enemies.splice(i, 1); // the ones that live here stay in the list: their reward is counted from it
    },
  };
  function seat() { // the nearest close by, the others behind them, evenly round you
    const p = F.player, list = F.enemies.filter(e => e.hp > 0 && !(e.born > 0) && KINDS[e.species] /* after a win somebody who is no demon stands in for the breath that follows */).sort((a, b) => a.near - b.near || a.index - b.index); seats.length = 0;
    for (const [n, far] of KEEP.ring) for (let k = 0; k < n; k++) seats.push({ yaw: k * 2 * Math.PI / n, far, free: true });
    for (const e of list) {
      const mine = yawTo(p, e), K = KINDS[e.species]; if (K.far) { e.seat = { yaw: mine, far: K.keep || KEEP.out }; continue; }
      let best = null, least = Infinity; for (const s of seats) if (s.free) { const c = Math.abs(turn(s.yaw - mine)) + (s.far > 3 ? 9 : 0); if (c < least) { least = c; best = s; } }
      if (best) { best.free = false; e.seat = { yaw: best.yaw, far: best.far > 3 ? best.far : Math.max(best.far - .5, K.keep || 0) }; }
    }
  }
  L.open(); return H;
}

// One demon, once a step (rt_threats.js act). Everything that all of them share happens here; what it wants is M's.
export function demon(F, e) {
  const H = F.horde, p = F.player;
  if (e.hp > 0) tickStatuses(F, e);
  if (!(e.hp > 0) || F.result) return;
  if (e.born > 0) { e.born = Math.max(0, e.born - DT); return; }
  const k = !H.left && H.alive < 4 && KINDS[e.species].far ? .5 /* the last ones do not run round for long */ : H.fury ? 1.3 : 1; e.rate = k; e.rest -= rate(e); e.near = even(dist(p, e));
  if (!e.blow && !(e.stun > 0) && !(e.open > 0)) { const round = turn(yawTo(e, p) - e.yaw); e.yaw += round < 1e-6 - Math.PI ? .12 : clamp(round, -.12, .12); }
  if (e.sees === undefined || (F.frame + e.index) % 8 === 0) e.sees = F.visible(e, p, true);
  if (KINDS[e.species].role === 'boss') bossStep(F, e); else if (e.blow) blow(F, e); else think(F, e);
  if (!e.blow) e.points = 0;
}
guests.openKeep = openKeep; guests.strong = strong; guests.demon = demon;

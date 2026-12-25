// What the eight newer spells do in a fight (47 to 54). Numbers: echo/rules/spells.js. The same rules as rt_spells.js: no picture, no
// clock, every beat one event `spell`, and the service plays exactly this again. rt_spells.js hands over its tools (T).
//   47 the lift · 48 the sea dragon · 49 nine cold lines · 50 the thrown shield · 51 the whirl · 52 the long blue sword · 53 the river · 54 the twin star
import { Math } from './rt_exact.js';
import { DT, clamp, disc, dist, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { field, FIRM } from './rt_hits.js';

const BIG = .95, BODY = .35; // how much wider a boss is; floor there must be behind a body
export const CLOSE = new Set(['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets']); // what you hit with yourself
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// gear: it asks for another weapon · far: nobody there to do it for · air: with both feet on the ground only · again: it is still on
export function refusedTwo(F, id, s, within) {
  if (id < 47) return '';
  const h = F.hero, p = F.player;
  if (s.gear === 'shield' && !F.stats.shield && F.stats.who !== 'bo' /* he throws his wok */ || s.gear === 'close' && !CLOSE.has(F.stats.family)) return 'gear';
  if (id === 50 && h.thrown || id === 52 && h.edge) return 'again';
  if (s.whole && (h.hover || p.ground === false || p.ground === null)) return 'air';
  if (s.whole && !within(F, disc(p, s.reach), 1).length) return 'far';
  return '';
}
// Held for the length of the scene, whoever it is: such a spell is rare, and after it an animal stands firm for a long time.
function still(F, e, seconds) {
  if (e.boss || e.stationary && !F.practice) return false; // the straw figures may fly, only on your own phone
  e.stun = Math.max(e.stun, seconds); e.fly = null; e.shove = null; if (!e.helper) e.firm = Math.max(e.firm || 0, seconds + FIRM);
  return true;
}

const ids = l => l.map(e => e.id);
function pass(a, b, p) { // how near you come to p on the way from a to b
  const x = b.x - a.x, z = b.z - a.z, l = x * x + z * z, k = l ? clamp(((p.x - a.x) * x + (p.z - a.z) * z) / l, 0, 1) : 0;
  return Math.hypot(a.x + x * k - p.x, a.z + z * k - p.z);
}
function stepsTwo({ tell, works, within, foesOf, reachable, blow, send, done, alive }) {
  // Paid at once; from then on nothing hurts you, and you look the way you chose.
  function scene(F, a, n, s) {
    const h = F.hero, p = F.player;
    if (n === s.wind) { works(F, a); tell(F, a.skill, 'start', p, { time: (s.grab || s.slash || s.rush || s.open) * DT }); }
    if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * DT);
    if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .6; if (h.pending) return done(F, a); }
  }

  return {
    // You rise; one hand lifts everybody round you, holds them there and throws them down.
    47(F, a, n, s) {
      const p = F.player; scene(F, a, n, s); if (F.hero.action !== a) return;
      if (n === s.grab) {
        a.list = within(F, disc(p, s.reach), s.targets); a.up = [];
        for (const e of a.list) if (still(F, e, (s.land - s.grab) * DT + s.down)) a.up.push({ e, from: e.lift || 0, late: a.up.length % 4 * 3 });
        tell(F, 47, 'pulse', p, { targets: ids(a.list), reach: s.reach });
      }
      if (n > s.grab && n <= s.land) for (const q of a.up) {
        if (!alive(q.e)) { q.e.lift = 0; continue; }
        const high = 2.7, k = n < s.slam ? ease((n - s.grab - q.late) / 24) : 1 - (n - s.slam) / (s.land - s.slam) * (n - s.slam) / (s.land - s.slam);
        q.e.lift = n === s.land ? 0 : q.from + (high - q.from) * k;
      }
      if (n !== s.land) return;
      const list = a.list.filter(alive); tell(F, 47, 'peak', p, { targets: ids(list), reach: s.reach });
      for (const e of list) {
        if (a.up.some(q => q.e === e)) { e.down = s.down; e.stun = Math.max(e.stun, s.down); }
        tell(F, 47, 'land', e, { targets: [e.id] });
        blow(F, e, 47, s.power, { heavy: true, from: p });
      }
    },

    // One slash lets a dragon of sea light out of the blade. It goes once round you and then through everybody.
    48(F, a, n, s) {
      const p = F.player; scene(F, a, n, s); if (F.hero.action !== a || n !== s.slash) return;
      const list = within(F, disc(p, s.reach), s.targets), wait = new Set(list), yaw = a.yaw; let k = 0, last = 0;
      for (const e of list) still(F, e, (s.coil + 20) * DT);
      tell(F, 48, 'pulse', p, { targets: ids(list), yaw });
      const f = field(F, { ...disc(p, .1), yaw }, 'water', 48, DT, q => {
        k++; q.beat = k;
        if (k <= s.coil) { // round you, a little wider all the time
          const u = k / s.coil, t = yaw + (1 - u) * 2 * Math.PI, r = 1.2 + .7 * u, c = F.player;
          q.x = c.x + Math.sin(t) * r; q.z = c.z + Math.cos(t) * r; q.y = c.y; q.yaw = k === s.coil ? yaw : t - Math.PI / 2; return;
        }
        for (const e of wait) if (!alive(e)) wait.delete(e);
        const goal = [...wait].sort((x, y) => dist(q, x) - dist(q, y))[0];
        if (goal) q.yaw += clamp(turn(yawTo(q, goal) - q.yaw), -.19, .19);
        const next = spot(q, q.yaw, s.speed * DT); if (!F.visible(q, next)) { q.remaining = 0; return tell(F, 48, 'end', q); }
        for (const e of [...wait]) if (pass(q, next, e) < 1.15 + (e.boss ? BIG : 0) && F.visible(q, e)) {
          wait.delete(e); tell(F, 48, 'land', e, { targets: [e.id], yaw: q.yaw });
          const from = { x: q.x, y: q.y, z: q.z }; send(F, e, 48, q.yaw, 1.1, { down: s.down, high: .8 }); blow(F, e, 48, s.power, { heavy: true, from }); last = k;
        }
        q.x = next.x; q.z = next.z; const y = F.floor(q.x, q.z, q.y); if (Number.isFinite(y) && Math.abs(y - q.y) < 1.5) q.y = y; // over a gap it simply flies on
        if (k > s.coil + 150 || !wait.size && k > Math.max(last, s.coil) + 40) { q.remaining = 0; tell(F, 48, 'end', q); }
      }, (s.coil + 152) * DT, DT);
      f.kind2 = 'dragon'; f.beat = 0; f.coil = s.coil;
    },

    // Deep down, cold light breaks out; then eight strokes from one to the other, a moment of quiet, and all of them open at once.
    49(F, a, n, s) {
      const p = F.player, h = F.hero; scene(F, a, n, s); if (h.action !== a) return;
      const over = s.rush + s.strokes * s.each, burst = over + s.still;
      if (n === s.rush) {
        a.list = within(F, disc(p, s.reach), s.targets); a.met = new Set(); a.side = 1;
        for (const e of a.list) still(F, e, (burst - n) * DT + .5);
      }
      if (n >= s.rush && n < over) {
        const i = Math.floor((n - s.rush) / s.each), k = (n - s.rush) % s.each;
        if (!k) {
          const left = a.list.filter(alive), e = left[i % Math.max(1, left.length)] || null, ground = h.land ?? p.y; a.side = -a.side;
          const way = e && dist(p, e) > .1 ? yawTo(p, e) : a.yaw, goal = e ? spot(e, way + a.side * .6, 1.7 + (e.boss ? BIG : 0)) : spot(p, a.yaw + a.side * .8, 2.6);
          const end = trace(F, p, yawTo(p, goal), dist(p, goal), ground);
          a.from = { x: p.x, y: p.y, z: p.z }; a.to = end; a.foe = e; if (dist(p, end) > .1) a.yaw = yawTo(p, end);
          tell(F, 49, 'pulse', end, { from: a.from, yaw: a.yaw, n: i + 1, targets: e ? [e.id] : [] });
        }
        const u = Math.min(1, (k + 1) / 5); p.x = a.from.x + (a.to.x - a.from.x) * u; p.z = a.from.z + (a.to.z - a.from.z) * u; if (p.ground) p.y = a.from.y + (a.to.y - a.from.y) * u;
        if (k === 3) for (const e of foesOf(F)) { // whoever stands on the line; the one it was for always
          if (!(pass(a.from, a.to, e) < (e === a.foe ? 1.5 : .8) + (e.boss ? BIG : 0)) || Math.abs(e.y - p.y) > 3 || !F.visible(a.from, e) || a.met.size >= s.targets && !a.met.has(e)) continue;
          a.met.add(e); blow(F, e, 49, s.power * (e === a.foe ? 1 : .5), { from: a.from });
        }
      }
      if (n === burst) {
        const list = [...a.met].filter(alive); tell(F, 49, 'peak', p, { targets: ids(list) });
        for (const e of list) { if (!e.boss && !e.stationary) { e.down = .9; e.stun = Math.max(e.stun, .9); } blow(F, e, 49, s.last, { heavy: true, from: p }); }
      }
      if (n === burst + 30) tell(F, 49, 'land', p); // on one knee, the blade goes home
    },

    // Flat over the ground from one to the next, and back into your open hand.
    50(F, a, n, s) {
      const p = F.player; a.pace = .6;
      if (n !== s.wind) return;
      works(F, a); F.hero.thrown = true;
      const first = !a.aimed && reachable(F, F.target, s.reach) ? F.target : within(F, lane(p, a.yaw, s.reach, 1.6), 1)[0], yaw = first ? yawTo(p, first) : a.yaw, met = new Set();
      let goal = first || null, way = s.reach, home = false, k = 0;
      tell(F, 50, 'start', p, { yaw, targets: first ? [first.id] : [] });
      const f = field(F, { ...disc(spot(p, yaw, .5), .3), yaw }, 'physical', 50, DT, q => {
        k++;
        if (home) {
          const d = dist(q, F.player), step = Math.min(d, s.speed * 1.15 * DT); q.yaw = d > .01 ? yawTo(q, F.player) : q.yaw; const to = spot(q, q.yaw, step); q.x = to.x; q.z = to.z; q.y = F.player.y;
          if (d < .7 || k > 200) { q.remaining = 0; F.hero.thrown = false; tell(F, 50, 'land', F.player); tell(F, 50, 'end', F.player); }
          return;
        }
        if (goal && !alive(goal)) goal = null; if (goal) q.yaw = yawTo(q, goal);
        const step = Math.min(way, s.speed * DT), to = spot(q, q.yaw, step), wall = !F.visible(q, to);
        const e = wall ? null : foesOf(F).filter(x => !met.has(x) && Math.abs(x.y - q.y) < 2.6 && pass(q, to, x) < .5 + (x.boss ? BIG : 0)).sort((x, y) => dist(q, x) - dist(q, y))[0];
        if (e) {
          met.add(e); tell(F, 50, 'pulse', e, { targets: [e.id], n: met.size, yaw: q.yaw });
          blow(F, e, 50, s.power * (met.size > 1 ? s.others : 1), { from: { x: q.x, y: q.y, z: q.z }, tear: true, stagger: 12 });
          goal = met.size < s.targets ? foesOf(F).filter(x => !met.has(x) && dist(q, x) <= s.jump && F.visible(q, x)).sort((x, y) => dist(q, x) - dist(q, y))[0] : null; way = s.jump + 1; home = !goal; return;
        }
        if (!wall) { q.x = to.x; q.z = to.z; } way -= step; if (wall || way < 1e-6) home = true;
      }, 210 * DT, DT);
      f.kind2 = 'shield';
    },

    // Round and round while you walk on; the last turn goes low and is the strong one.
    51(F, a, n, s) {
      const p = F.player; a.pace = n < s.busy - 14 ? .85 : .3;
      if (n === s.wind) { works(F, a); tell(F, 51, 'start', p, { reach: s.reach }); }
      if (n < s.wind) return;
      const t = n - s.wind, i = Math.floor(t / s.every);
      if (t % s.every !== 9 || i > s.turns) return;
      const low = i === s.turns, list = within(F, disc(p, s.reach), s.targets);
      tell(F, 51, low ? 'peak' : 'pulse', p, { n: i + 1, reach: s.reach, targets: ids(list) });
      for (const e of list) { if (low) send(F, e, 51, yawTo(p, e), .8, { down: .8 }); blow(F, e, 51, low ? s.last : s.power, { heavy: low, from: { x: p.x, y: p.y, z: p.z } }); }
    },

    // For some seconds your blade is twice as long: strike() and preview() in rt_hero.js read hero.edge.
    52(F, a, n, s) {
      a.pace = .8; if (n !== s.wind) return;
      works(F, a); const h = F.hero, time = s.lasts * DT; let k = 0;
      h.edge = { until: F.t + time, most: time, longer: s.longer, wider: s.wider, others: s.others, harder: s.harder * (F.stats.affinity?.of.includes('water') ? 1 + F.stats.affinity.more : 1) }; // your element: it works through the blows of the blade
      tell(F, 52, 'start', F.player, { time });
      field(F, disc(F.player, .1), 'water', 52, DT, q => { if (++k < s.lasts) return; h.edge = null; q.remaining = 0; tell(F, 52, 'end', F.player); }, (s.lasts + 2) * DT, DT).kind2 = 'edge';
    },

    // One line drawn in the air opens and a river of light runs out of it: straight on, through everybody on its road, and it takes
    // along whoever is not too heavy. A giant stands in it like a rock. Until it opens you turn with the one you mean.
    53(F, a, n, s) {
      const p = F.player;
      if (n === s.wind) { // never a river past everybody
        a.foe = !a.aimed && reachable(F, F.target, s.reach) ? F.target : within(F, lane(p, a.yaw, s.reach, s.width), 1)[0] || within(F, disc(p, s.reach), 1)[0] || null;
      }
      scene(F, a, n, s); if (F.hero.action !== a) return;
      if (n >= s.wind && n < s.open && alive(a.foe)) a.yaw += clamp(turn(yawTo(p, a.foe) - a.yaw), -.12, .12);
      if (n < s.open) return;
      if (n === s.open) { a.up = []; tell(F, 53, 'peak', p, { yaw: a.yaw, reach: s.reach, width: s.width, time: (s.shut - s.open) * DT }); }
      const k = n - s.open - 5;
      if (k >= 0 && k % s.every === 0 && k / s.every < s.beats) {
        const i = k / s.every + 1, road = lane(p, a.yaw, s.reach, s.width), wide = { ...road, width: s.width + BIG };
        const list = [...new Set([...within(F, road, s.targets), ...within(F, wide, 9).filter(e => e.boss)])].slice(0, s.targets);
        for (const e of list) if (!a.up.some(q => q.e === e) && still(F, e, (s.shut - n) * DT + s.down)) a.up.push({ e, from: e.lift || 0, at: n, far: e.dummy || e.stationary ? 0 : Math.max(s.carry, 5 - dist(p, e)), done: 0 }); // out of the gate first, so you see it
        tell(F, 53, 'pulse', p, { yaw: a.yaw, n: i, targets: ids(list) });
        for (const e of list) blow(F, e, 53, i === s.beats ? s.last : s.power, { heavy: i === s.beats, from: { x: p.x, y: p.y, z: p.z } });
      }
      if (n <= s.shut) for (const q of a.up) {
        const e = q.e; if (!alive(e)) { e.lift = 0; continue; }
        const up = ease((n - q.at) / 12), off = 1 - ease((n - s.shut + 12) / 12); e.lift = n === s.shut ? 0 : (q.from * (1 - up) + .6 * up) * off;
        const v = clamp((n - q.at) / (s.shut - q.at || 1), 0, 1), step = q.far * v * (2 - v) - q.done; if (!(step > 0)) continue; q.done += step; // quick at first
        const room = trace(F, e, a.yaw, step + BODY); if (dist(e, room) > step + BODY - 1e-6) Object.assign(e, trace(F, e, a.yaw, step)); // never over an edge or through a wall
      }
      if (n !== s.shut) return;
      for (const q of a.up) if (alive(q.e)) { q.e.down = s.down; q.e.stun = Math.max(q.e.stun, s.down); tell(F, 53, 'land', q.e, { targets: [q.e.id] }); }
    },

    // You and a you of light carry one turning star between you, run with it and press it on the one you chose.
    54(F, a, n, s) {
      const p = F.player, h = F.hero; a.pace = n < s.wind ? .25 : 0;
      if (n === s.wind) {
        works(F, a); const e = !a.aimed && reachable(F, F.target, s.reach + 2) ? F.target : null, far = e ? clamp(dist(p, e) - 1.1 - (e.boss ? BIG : 0), 0, s.reach) : s.reach * .6;
        if (e) a.yaw = yawTo(p, e); a.foe = e; a.from = { x: p.x, y: p.y, z: p.z }; a.to = trace(F, p, a.yaw, far, h.land ?? p.y); a.time = Math.max(8, Math.min(s.run, Math.ceil(dist(p, a.to) / .32)));
        h.safe = Math.max(h.safe, .2); tell(F, 54, 'start', p, { yaw: a.yaw, time: a.time * DT });
      }
      if (n <= s.wind) return;
      const k = n - s.wind;
      if (k <= a.time) { const u = k / a.time; p.vx = p.vz = 0; p.x = a.from.x + (a.to.x - a.from.x) * u; p.z = a.from.z + (a.to.z - a.from.z) * u; if (p.ground) p.y = a.from.y + (a.to.y - a.from.y) * u; }
      if (k !== a.time + 3) return;
      const at = spot(p, a.yaw, 1.1), main = alive(a.foe) && F.visible(p, a.foe) && dist(at, a.foe) < s.blast ? a.foe : null, wall = !F.visible(p, at), from = wall ? { x: p.x, y: p.y, z: p.z } : at, list = within(F, disc(from, s.blast), s.targets, main);
      tell(F, 54, 'peak', from, { radius: s.blast, targets: ids(list), yaw: a.yaw });
      list.forEach((e, i) => { const first = i === 0 && e === main; send(F, e, 54, first ? a.yaw : yawTo(from, e), first ? 1.4 : 1, { down: first ? s.down : 0, high: .4 }); blow(F, e, 54, s.power * (i ? s.others : 1), { heavy: first, from: p }); });
    },
  };
}
let steps = null;
export const DOES_TWO = [47, 48, 49, 50, 51, 52, 53, 54].map(id => ({ id, stays: [48, 50, 52].includes(id), step: (F, a, n, s, T) => (steps ||= stepsTwo(T))[id](F, a, n, s) }));

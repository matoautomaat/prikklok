// PACKS, what they do before you come (the open world alive): every kind has one calm habit that you can tell from far away, by where they stand and how they move,
// and one clear sign when they notice you: the one that keeps watch looks up and calls, then the rest. Only a picture: nobody attacks sooner, nothing extra is drawn.
//   tussle  two of them play-fight: they bow, jump past each other and chase each other in a ring; the others sit round it and look on
//   guard   the leader stands a little higher than the rest and looks round, first here, then there; the others eat at its feet
//   row     they walk to the water behind each other, the leader first, drink side by side and walk back the same way
//   wheel   who flies or floats: all of them in a slow, low circle, one behind the other
//   and every kind: when a pack sleeps, one of them stays awake
// As everything in herd.js it comes from the shared clock and the number of the pack, so every phone shows the same without a message.
//   const life = createLife({ nav, clock, sound })
//   life.go(o, G) -> true   the steps of this one for now (G: the plan of herd.js); false: it does what packs always did
//   life.notice(list, folk, T)   the sign; as often as you like
import { plan, drop, act, gaze, TAU } from './nav.js';
import { diceFor, nearest, TURN, LONG } from './same_wild.js';
import { clear } from '../camera.js';

export const HABIT = { vonkel: 'tussle', bambas: 'tussle', snippo: 'tussle', lumi: 'tussle', trommo: 'guard', mosso: 'guard', dakko: 'guard', geodor: 'guard', tingel: 'guard', oeli: 'guard', kwaki: 'row', porsela: 'row', zegella: 'row', lotil: 'row', theepo: 'row', sleet: 'row', vliero: 'wheel', zijdra: 'wheel', lampio: 'wheel' };
const LATE = new Set(['lampio', 'oeli', 'lumi']); // awake in the dark (herd.js: NIGHT): these do it at night too
export const SIGHT = { day: 12, night: 7, again: 20, rest: 2.4 }; // metres: from here the watch sees you, by day and when the others sleep; so far away you are forgotten; seconds they look
const BEAT = 8000, STEP = 1.8, WALK = 10, WAY = 4.5, RING = 1.65, WIDE = 2.4; // ms of one round of the game; metres between two in a row; how far they go for water, and a shorter walk nobody sees; how wide the two run round, and how wide the fliers go. Wide shapes: from thirty metres an animal is a dozen dots high, and you only see how they stand
export const JUMP = [[1.5, 1], [.9, .8]]; // the two that play: how high (metres) and how long (seconds) each jumps, one over the other. High and slow: that is what you see from twenty-five metres
export const awakeOf = G => 1 + Math.floor(diceFor(G.seed ^ 0x2f1, Math.floor(G.turn / LONG))() * (G.herd - 1)); // who stays awake: never the leader
// which habit a pack has in this turn. Of every four turns the first is the walk to a new place and the last is quiet, and one time in five it has none at all
export const habitOf = (species, seed, turn, sky) => { const k = HABIT[species], n = turn % LONG; return !k || !n || n === LONG - 1 && k !== 'guard' || sky.weather === 'rain' || sky.weather === 'storm' || sky.phase === 'night' && k !== 'guard' && !LATE.has(species) || diceFor(seed ^ 0x77c3, Math.floor(turn / LONG))() > .8 ? null : k; };

export function createLife({ nav, clock, sound }) {
  const ok = (c, x, z, r) => nav.free(x, c.y + .5, z, r) && Math.abs(nav.F - c.y) < 1.2 && clear(nav.C, c.x, c.y + .9, c.z, x, nav.F + .9, z) === 1; // free ground from where they see each other
  // may it walk there in one straight line?
  const open = (c, x, z, r) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); return d < .1 || nav.reach(c.x, c.y, c.z, dx / d, dz / d, d, r, null) > d - .3; };
  const into = G => (clock() + G.seed % TURN) % TURN; // ms since this turn began
  const block = (G, n) => diceFor(G.seed ^ n, Math.floor(G.turn / LONG));

  // ---------------------------------------------------------- where: once for each turn, from the place of the leader (G.lead)
  function ring(G, r, fars = G.herd > 2 ? [r + 2.5, r + 3, r + 3.5, r + 2.1] : [0, 1, 2], wide = RING, most = 7) { // a free round for the game, beside the leader; two that live alone play where they stand
    const c = G.lead, R = block(G, 0x91), a0 = R() * TAU; for (const far of fars) for (let i = 0; i < 12; i++) {
      const a = a0 + i * TAU / 12, x = c.x + Math.sin(a) * far, z = c.z + Math.cos(a) * far; if (!ok(c, x, z, .5)) { if (!far) break; continue; }
      const y = nav.F; let free = 0; for (let k = 0; k < 8; k++) if (ok({ x, y, z }, x + Math.sin(k * TAU / 8) * wide, z + Math.cos(k * TAU / 8) * wide, .35)) free++; if (free >= most) return { x, y, z, a }; if (!far) break; }
    return null;
  }
  function hill(G, r) { // the highest free place a few steps from the others
    const c = G.lead, a0 = block(G, 0x3b)() * TAU; let best = null; for (let i = 0; i < 36; i++) { const a = a0 + i * TAU / 12, d = r + (i < 12 ? 3.4 : i < 24 ? 2.6 : 1.8) /* apart from the rest: that is what you see from afar */, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (ok(c, x, z, r) && open(c, x, z, r) && (!best || nav.F > best.y + (i % 12 ? .05 : .4))) best = { x, y: nav.F, z, a }; }
    return best;
  }
  function path(G, r, home) { // to the nearest water that they can walk to, else to the far side of their field. To water they go up to WALK metres from home (a fight may begin up to 16 from it: profile_open.js), else never farther than they roam
    const c = G.lead, most = home.r * 1.7 + 1.5, inside = (x, z, most) => Math.hypot(x - home.x, z - home.z) <= most, l = []; let best = null, least = 1e9;
    for (const w of nav.C.water || []) if (w.y > c.y - 1.5 && w.y < c.y + 1) for (const b of w.blobs) { const x = w.x + b[0], z = w.z + b[1]; if (Math.hypot(x - c.x, z - c.z) < b[2] + WALK * 2) l.push([x, z, b[2]]); }
    for (const [x, z, q] of l) for (let i = 0; i < 24; i++) { const a = i * TAU / 24; for (let k = q + r; k < q + r + 1.6; k += .25) { const u = x + Math.sin(a) * k, v = z + Math.cos(a) * k, d = Math.hypot(u - c.x, v - c.z); if (!inside(u, v, WALK) || d < WAY || d > least) continue; if (ok(c, u, v, r) && wet(u - Math.sin(a) * (r + .5), v - Math.cos(a) * (r + .5), nav.F) && open(c, u, v, r)) { nav.free(u, c.y + .5, v, r); best = { x: u, y: nav.F, z: v, sx: x, sz: z, water: true }; least = d; break; } } }
    if (!best) { let far = WAY - .4; const a0 = block(G, 0x55)() * TAU; for (let i = 0; i < 24; i++) for (let d = far + .4; d < most * 1.8; d += .5) { const a = a0 + i * TAU / 24, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (!inside(x, z, most) || !ok(c, x, z, r) || !open(c, x, z, r)) break; far = d; best = { x, y: nav.F, z, sx: x + Math.sin(a) * 3, sz: z + Math.cos(a) * 3, water: false }; } }
    if (!best) return null; // side by side at the end of it
    const ux = best.sx - best.x, uz = best.sz - best.z, n = Math.hypot(ux, uz) || 1, px = -uz / n, pz = ux / n; best.at = Array.from({ length: G.herd }, (_, s) => { const side = (s % 2 ? 1 : -1) * Math.ceil(s / 2) * (r * 2 + .6); for (const back of [0, .4, .8, 1.3, 1.9]) { const x = best.x + px * side - ux / n * back, z = best.z + pz * side - uz / n * back; if (ok(best, x, z, r) && !(nav.deep(x, z, nav.F) > .14)) return { x, z }; } return { x: best.x - ux / n * s * STEP, z: best.z - uz / n * s * STEP }; });
    return best;
  }
  const wet = (x, z, y) => { const f = nav.floor(x, z, y); return nav.deep(x, z, f > -1e9 ? f : y - .4) > .1; };
  const PLACE = { tussle: (G, r) => ring(G, r), guard: hill, row: path, wheel: (G, r) => ring(G, r, [0, 1.2, 2.4, 3.4], WIDE, 8) };
  // where the habit of this pack takes place now, the same for every one of them; null: no room for it here. (tests/sky/packs-life.test.mjs looks at it too)
  function stage(G, r, home) { if (!PLACE[G.act] || !G.lead) return null; const k = G.act + Math.floor(G.turn / LONG); if (G.stage?.k !== k) G.stage = { k, at: PLACE[G.act](G, r, home) }; return G.stage.at; }

  // ---------------------------------------------------------- what: the steps of one of them
  const rest = (o, s) => { if (s > .05) plan(o, 'wait', s); };
  const look = (o, a, s, up = .9) => { plan(o, 'turn', o.b.x + Math.sin(a) * 5, 0, o.b.z + Math.cos(a) * 5, 1); plan(o, 'look', o.b.x + Math.sin(a) * 9, o.b.y + up, o.b.z + Math.cos(a) * 9, s); };
  const HOW = {
    tussle(o, G, Q, own) {
      const w = o.wild, b = o.b, pair = w.herd > 2 ? w.slot - 1 : w.slot; // the two youngest slots play; the leader only when there are two
      if (pair < 0 || pair > 1) { if (own && Math.hypot(own.x - b.x, own.z - b.z) > .5) plan(o, 'go', own.x, b.walk, own.z); plan(o, 'turn', Q.x, 0, Q.z, 1); plan(o, 'look', Q.x, Q.y + .5, Q.z, .4); plan(o, 'do', 'sit', 3 + w.slot * .4); return; }
      const t = into(G), k = Math.floor(t / BEAT), left = (BEAT - t % BEAT) / 1000, R = diceFor(G.seed ^ 0x1d7, G.turn * 2 + k), a = R() * TAU, s = pair ? -1 : 1, ux = Math.sin(a), uz = Math.cos(a), X = d => Q.x + ux * d, Z = d => Q.z + uz * d;
      if (left < 6) { plan(o, 'turn', Q.x, 0, Q.z, .8); rest(o, left - .8); return; } // too late for this round: the next one
      if (k % 2) { // in a ring behind each other
        for (let i = 0; i < 9; i++) { const v = a + (i - (pair ? 1.5 : 0)) * TAU / 7, x = Q.x + Math.sin(v) * RING, z = Q.z + Math.cos(v) * RING; if (nav.free(x, Q.y + .5, z, b.r)) plan(o, 'go', x, b.run * .5, z, .45); }
        plan(o, 'turn', Q.x, 0, Q.z, .5); plan(o, 'do', 'happy', 0); plan(o, 'run', q => { if (q.near2 < 20) sound(q, 'happy', .4); }); return;
      }
      plan(o, 'go', X(s), b.walk * 1.3, Z(s)); plan(o, 'turn', Q.x, 0, Q.z, .7); plan(o, 'do', 'play', 1.1 + .25 * pair); // bow
      for (let i = 0; i < 2; i++) { const d = i ? s : -s, x = X(d) + uz * .42 * s, z = Z(d) - ux * .42 * s; if (nav.free(x, Q.y + .5, z, b.r)) { const y = nav.F, [h, T] = JUMP[pair ^ i]; plan(o, 'run', q => { q.B.do('hop'); nav.leap(q.b, x, y, z, h, T); }); plan(o, 'wait', T + .05); } else plan(o, 'do', 'hop', 0); plan(o, 'turn', Q.x, 0, Q.z, .55); if (!i) plan(o, 'wait', .45 + .2 * (1 - pair)); }
    },
    guard(o, G, Q, own) {
      const w = o.wild, b = o.b; if (!w.chief) { if (own && Math.hypot(own.x - b.x, own.z - b.z) > .5) plan(o, 'go', own.x, b.walk, own.z); plan(o, 'do', 'eat', 2.2); plan(o, 'run', q => { if (q.near2 < 14) sound(q, 'eat', .4); }); plan(o, 'do', 'eat', 2.2); plan(o, 'wait', .3 + w.slot * .2); return; }
      if (Math.hypot(Q.x - b.x, Q.z - b.z) > .4) plan(o, 'go', Q.x, b.walk, Q.z); const n = Math.floor(into(G) / 4000); look(o, Q.a + [-1, .1, 1.1, .2][n % 4], 1.4); plan(o, 'do', 'look', 0);
    },
    row(o, G, Q, own) {
      const w = o.wild, b = o.b, c = G.lead, t = into(G) / 1000, out = G.turn % LONG === 1, E = Q.at[w.slot], pace = b.walk * (w.chief ? 1 : 1.06);
      if (out ? Math.hypot(E.x - b.x, E.z - b.z) < .6 : own && Math.hypot(own.x - b.x, own.z - b.z) < .6) { if (!out) { plan(o, 'do', 'eat', 2.2); plan(o, 'wait', .5); return; } plan(o, 'turn', Q.sx, 0, Q.sz, .8); plan(o, 'do', 'eat', 2.2); plan(o, 'look', Q.sx, Q.y + .8, Q.sz, .8); return; }
      rest(o, Math.max(0, w.slot * STEP / b.walk - t)); // each one a little after the one before it, and all of them over the same ground
      const A = out ? c : Q, B = out ? Q : c, d = Math.hypot(B.x - A.x, B.z - A.z), on = (b.x - A.x) * (B.x - A.x) / d / d + (b.z - A.z) * (B.z - A.z) / d / d;
      for (const u of [.15, .5, .8]) if (u > on) plan(o, 'go', A.x + (B.x - A.x) * u, pace, A.z + (B.z - A.z) * u, .5);
      const end = out ? E : own || c; plan(o, 'go', end.x, pace, end.z);
    },
    wheel(o, G, Q) { // where each of them is on the circle says the clock
      const w = o.wild, b = o.b, way = G.seed % 2 ? 1 : -1, speed = .95 / WIDE, at = s => (clock() / 1000 + s) * speed % TAU * way + w.slot * TAU / w.herd, X = s => Q.x + Math.sin(at(s)) * WIDE, Z = s => Q.z + Math.cos(at(s)) * WIDE;
      if (b.wing && !o.wheel) o.wheel = { up: b.up }; if (o.wheel) b.up = .55 + .25 * Math.sin(w.slot * 2.1 + Math.floor(clock() / 4000)); // low: it is not out of your reach
      const d = Math.hypot(X(1) - b.x, Z(1) - b.z), first = d > 1.6 ? d / b.walk + .4 : 1; for (let i = 0; i < 3; i++) plan(o, 'go', X(first + i), Math.max(.95, d > 1.6 && !i ? b.walk : 0) + .25, Z(first + i), .3);
    },
    sleep(o, G, Q, own) { // the one that stays awake
      const w = o.wild, b = o.b; if (own && Math.hypot(own.x - b.x, own.z - b.z) > .5) plan(o, 'go', own.x, b.walk, own.z); const a = Math.atan2((own || b).x - G.lead.x, (own || b).z - G.lead.z), n = Math.floor(into(G) / 4000); look(o, a + [-.9, 0, .9, 0][n % 4], 1.8); plan(o, 'do', 'look', 0);
    },
  };
  const down = o => { if (o.wheel) { if (o.b) o.b.up = o.wheel.up; o.wheel = null; } }; // back to how high it was
  function go(o, G, own) {
    if (G.act !== 'wheel') down(o);
    const E = o.sign, left = E ? (E.till - clock()) / 1000 : 0; if (left > .2 && left < 9) { plan(o, 'turn', E.x, 0, E.z, .7); plan(o, 'look', E.x, E.y, E.z, left); return true; } // a new turn began while it looks at you: it goes on looking
    if (G.act === 'sleep') { if (o.wild.slot !== awakeOf(G) || !G.lead) return false; HOW.sleep(o, G, null, own); return true; }
    const Q = HOW[G.act] && stage(G, o.b.r, o.home); if (!Q) return false; HOW[G.act](o, G, Q, own); return true;
  }

  // ---------------------------------------------------------- the sign that they noticed you
  const saw = new Map(); let next = 0;
  const calm = o => o.B && o.b && !o.inCombat && !o.held && !o.lent && !o.bye && !o.out && !o.gift && !o.anger && !o.alarm && o.fade > .6;
  function answer(first, l, who, d) { // its call: now the rest, one after the other
    l.filter(o => o !== first && calm(o) && !o.told).sort((a, b) => a.wild.slot - b.wild.slot).forEach((o, i) => { const x = who.x, y = who.y + 1.1, z = who.z, slept = o.pose === 'sleep'; if (slept && d > 5) return; // far off its call wakes nobody
      drop(o); if (o.mode) o.mode = ''; o.sign = { x, y, z, till: clock() + (.55 + SIGHT.rest) * 1000 }; plan(o, 'wait', .55 + i * .15); plan(o, 'run', q => { if (q.pose) act(q, slept ? 'wake' : 'idle'); gaze(q, x, y, z, SIGHT.rest); }); plan(o, 'turn', x, 0, z, .7); plan(o, 'look', x, y, z, SIGHT.rest - .4 + i * .1); o.next = .6; });
  }
  function notice(list, me, folk, T, planOf) {
    if (T < next) return; next = T + .2; const packs = new Map(); for (const o of list) if (o.wild.herd > 1 && o.b) { const l = packs.get(o.home.id); if (l) l.push(o); else packs.set(o.home.id, [o]); }
    for (const id of saw.keys()) if (!packs.has(id)) saw.delete(id);
    for (const [id, l] of packs) {
      const G = planOf(l[0]), asleep = G.act === 'sleep', first = l.find(o => o.wild.slot === (asleep ? awakeOf(G) : 0)); if (!first || !calm(first)) continue;
      const who = nearest(me, folk, first.b), d = Math.hypot(who.x - first.b.x, who.z - first.b.z), up = Math.abs(who.y - first.b.y); if (d > SIGHT.again) saw.delete(id); if (saw.has(id) || first.told) continue;
      if (d > (asleep ? SIGHT.night : SIGHT.day) || up > 3 || clear(nav.C, first.b.x, first.b.y + .9, first.b.z, who.x, who.y + 1.2, who.z) < 1) continue;
      saw.set(id, T); drop(first); for (const o of l) down(o); first.sign = { x: who.x, y: who.y + 1.1, z: who.z, till: clock() + (1.3 + SIGHT.rest) * 1000 }; gaze(first, who.x, who.y + 1.1, who.z, 1.2); nav.turn(first.b, who.x, who.z); /* it calls while it turns: who comes running is there in a second */ act(first, 'call'); sound(first, 'call', .9); plan(first, 'wait', 1.3); plan(first, 'look', who.x, who.y + 1.1, who.z, SIGHT.rest); first.next = .5; answer(first, l, who, d);
    }
  }
  return { go, stage, notice, down };
}

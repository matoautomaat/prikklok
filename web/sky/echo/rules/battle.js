// ECHO ISLES: the automatic battle, three against three. The phone shows it, the server plays the
// same one again from the seed and the taps: same seed + same acts = same battle.
//
// Ten steps a second. One creature at a time does something, so you can follow it: whose turn it is
// follows from speed. Blows given and taken load an ability. When it is full a ring closes round the
// portrait: tap when the ring touches (SWEET) and it works a little better; tap earlier and it comes sooner;
// do nothing and it comes by itself. Side 0 is you.
import { BY_ID, FAMILIES, ABILITIES } from './species.js';
import { statsOf } from './grow.js';
import { rng } from './rand.js';

export const TPS = 10;                 // steps a second
export const SWEET = [8, 13];          // steps after it is full: tap from the first up to and with the last
export const WAIT = 18, HOLD = 48;     // after so many steps it goes by itself, if it makes sense now; at the latest after HOLD
export const HIT = 7, LAND = 3;        // a blow takes so long, and lands after so many steps
export const CAST = 13, CASTLAND = 6;  // the same for an ability
const STRONG = 1.25, WEAK = 0.8, PERFECT = 1.2;
const K = 0.44;                        // how hard blows are, compared with health
const LOAD = { hit: 21, hurt: 11, start: 20 }; // of 100
const GUARD = 45, HASTE = 80, SOFT = 0.8; // steps, steps, and what is left of a blow on a guard
const LUCK = 0.14, LUCKY = 1.6;       // now and then a blow lands beautifully
const COURAGE = 0.12;                  // for every friend who sat down the others try harder: it stays exciting to the end
const LATE = 230, LAST = 460;          // from here everything hits harder; here it stops

// Two of one family, or one of each role: a small gift for the whole team, with a name.
export const SYNERGIES = {
  ember: { name: ['Haardvuur', '炉火'], note: ['Twee van vuur: jullie slaan harder.', '两只火系：攻击更强。'], stat: 'power', k: 1.03 },
  tide: { name: ['Getij', '潮汐'], note: ['Twee van water: jullie houden het langer vol.', '两只水系：体力更多。'], stat: 'health', k: 1.04 },
  bloom: { name: ['Lentetuin', '春园'], note: ['Twee van bloei: genezen gaat beter.', '两只木系：治疗更有效。'], stat: 'care', k: 1.12 },
  storm: { name: ['Meewind', '顺风'], note: ['Twee van storm: jullie zijn sneller.', '两只风系：速度更快。'], stat: 'speed', k: 1.03 },
  stone: { name: ['Oude muur', '古墙'], note: ['Twee van steen: jullie zijn steviger.', '两只石系：更加坚固。'], stat: 'defense', k: 1.05 },
  dusk: { name: ['Schemeruur', '暮光'], note: ['Twee van schemer: krachten laden sneller.', '两只暮系：充能更快。'], stat: 'load', k: 1.05 },
  circle: { name: ['Hechte kring', '同心圆'], note: ['Een aanvaller, een beschermer en een helper: alles gaat iets beter.', '攻击、守护、辅助齐全：各方面都更好。'], stat: 'all', k: 1.005 },
};
export function synergiesOf(team) { // keys of SYNERGIES this team has
  const list = team.map(c => BY_ID[c.species]).filter(Boolean), out = [];
  for (const f in FAMILIES) if (list.filter(s => s.family === f).length >= 2) out.push(f);
  if (['attacker', 'guardian', 'support'].every(r => list.some(s => s.role === r))) out.push('circle');
  return out;
}
export const against = (a, b) => (FAMILIES[a].beats === b ? 1 : FAMILIES[b].beats === a ? -1 : 0); // family against family: 1 strong, -1 weak

// a, b: one to three creatures each, in order: who stands opposite whom matters a little.
// step() -> events of this step (the same array every time: read it, don't keep it):
//   { k: 'start', syn: [[keys], [keys]] }
//   { k: 'attack', s, i, ts, ti, land }        somebody starts a blow; it lands after `land` steps
//   { k: 'full', s, i }                         an ability is ready: the ring starts closing (SWEET, WAIT)
//   { k: 'special', s, i, ability, perfect, to: [[s, i], ...], land }
//   { k: 'hit', s, i, from: [s, i], n, left, eff, blocked, back, lucky }   s, i is hit; eff 1 strong / -1 weak / 0; left 0..1 health; blocked: by a shield; back: bounced off; lucky: a beautiful one
//   { k: 'heal', s, i, n, left } { k: 'shield', s, i, n } { k: 'guard', s, i } { k: 'haste', s, i } { k: 'charge', s, i } { k: 'stun', s, i } { k: 'free', s, i } (a stun taken away)
//   { k: 'down', s, i } { k: 'courage', s, i } (a friend sat down: this one tries harder)  { k: 'late' } (the stone hums louder: everything hits harder)  { k: 'end', winner }
export function createBattle({ seed, a, b }) {
  const R = rng(seed >>> 0), ev = [], syn = [synergiesOf(a), synergiesOf(b)];
  const make = (c, side, i) => {
    const sp = BY_ID[c.species], st = statsOf(c), g = { health: 1, power: 1, defense: 1, speed: 1, care: 1, load: 1 };
    for (const k of syn[side]) { const y = SYNERGIES[k]; if (y.stat === 'all') { for (const x of ['health', 'power', 'defense', 'speed']) g[x] *= y.k; } else g[y.stat] *= y.k; }
    const max = Math.round(st.health * g.health * (c.might ?? 1));
    return {
      side, i, id: c.id, species: c.species, stage: c.stage ? 1 : 0, level: c.level, hue: c.hue, family: sp.family, role: sp.role, ability: sp.ability,
      max, hp: max, power: st.power * g.power, defense: st.defense * g.defense, speed: st.speed * g.speed, care: g.care, load: g.load,
      shield: 0, charge: LOAD.start, full: -1, tap: 0, turn: 0, hasteTo: 0, hasteK: 1, guardTo: 0, thorns: 0, stunned: false, down: false,
      get left() { return this.hp / this.max; },
    };
  };
  const sides = [a.slice(0, 3).map((c, i) => make(c, 0, i)), b.slice(0, 3).map((c, i) => make(c, 1, i))], units = [...sides[0], ...sides[1]];
  for (const u of units) u.turn = (0.35 + 0.4 * R()) / u.speed; // who begins: the quick ones, mostly
  let t = 0, freeAt = 6, now = 0, move = null, over = false, winner = null, late = 1;
  const acts = [];

  const up = side => sides[side].filter(u => !u.down);
  const heart = u => 1 + COURAGE * (sides[u.side].length - up(u.side).length);
  const blow = u => K * u.power * u.power * heart(u); // divided by (power + defense of the other) it is one blow
  const pure = u => K * u.power * 0.56; // what heals and shields are measured in
  const guardOf = side => sides[side].find(u => !u.down && u.guardTo > t);
  function opposite(u) { // the one in front of you; has it fallen, then the most tired one
    const foes = sides[1 - u.side], f = foes[Math.min(u.i, foes.length - 1)];
    if (!f.down) return f;
    let best = null;
    for (const x of foes) if (!x.down && (!best || x.hp / x.max < best.hp / best.max)) best = x;
    return best;
  }
  function prey(u, k) { // for a big blow: whoever it can finish, else who it is strong against, else the most tired one
    let best = null, top = -1;
    for (const x of up(1 - u.side)) {
      const e = against(u.family, x.family), m = e > 0 ? STRONG : e < 0 ? WEAK : 1, d = blow(u) / (u.power + x.defense) * m * k;
      const w = m + (d >= x.hp + x.shield ? 0.6 : 0) + (1 - x.hp / x.max) * 0.3;
      if (w > top) { top = w; best = x; }
    }
    return best;
  }
  function load(u, n) {
    if (u.down || u.full >= 0) return;
    u.charge = Math.min(100, u.charge + n * u.load);
    if (u.charge >= 100) { u.full = t; u.tap = 0; ev.push({ k: 'full', s: u.side, i: u.i }); }
  }
  function hurt(x, n, from, eff, back = false, lucky = false) {
    if (x.down) return;
    n = Math.max(1, Math.round(n));
    const soak = Math.min(x.shield, n);
    x.shield -= soak; x.hp = Math.max(0, x.hp - (n - soak));
    ev.push({ k: 'hit', s: x.side, i: x.i, from: [from.side, from.i], n, left: x.hp / x.max, eff, blocked: soak >= n, back, lucky });
    if (x.hp <= 0) { x.down = true; x.full = -1; x.charge = 0; x.guardTo = 0; x.shield = 0; ev.push({ k: 'down', s: x.side, i: x.i }); for (const f of up(x.side)) ev.push({ k: 'courage', s: f.side, i: f.i }); return; }
    if (!back) load(x, LOAD.hurt);
  }
  function strike(u, x, k, single = true) { // one blow; somebody on guard steps in front of the others
    if (!x || x.down) return null;
    if (single) { const g = guardOf(x.side); if (g) x = g; }
    const e = against(u.family, x.family), m = e > 0 ? STRONG : e < 0 ? WEAK : 1, soft = x.guardTo > t ? SOFT : 1, lucky = R() < LUCK;
    const n = blow(u) / (u.power + x.defense) * m * k * soft * late * (0.85 + 0.3 * R()) * (lucky ? LUCKY : 1);
    hurt(x, n, u, e, false, lucky);
    if (x.thorns && x.guardTo > t && single) hurt(u, n / soft * x.thorns, x, 0, true);
    return x;
  }
  function heal(x, n) {
    if (x.down) return;
    n = Math.min(x.max - x.hp, Math.round(n));
    x.hp += n;
    if (n > 0) ev.push({ k: 'heal', s: x.side, i: x.i, n, left: x.hp / x.max });
  }
  const weakest = side => { let w = null; for (const x of up(side)) if (!w || x.hp / x.max < w.hp / w.max) w = x; return w; };
  const free = x => { if (x.stunned) { x.stunned = false; ev.push({ k: 'free', s: x.side, i: x.i }); } };
  const toOf = (u, A) => { // who an ability is meant for: known when it starts, so the picture can look there
    switch (A.kind) {
      case 'strike': { const x = guardOf(1 - u.side) ?? prey(u, A.power); return x ? [x] : []; }
      case 'flurry': { const l = up(1 - u.side), out = []; for (let h = 0; h < A.hits; h++) out.push(l[(u.i + h) % l.length]); return out; }
      case 'wave': return up(1 - u.side);
      case 'guard': return [u];
      case 'heal_one': return [weakest(u.side)];
      default: return up(u.side);
    }
  };
  function effect({ u, A, to, k }) { // the moment an ability lands
    const n = A.power * k;
    if (A.kind === 'strike') {
      const x = strike(u, to[0].down ? prey(u, A.power) : to[0], n);
      if (x && A.stun && !x.down) { x.stunned = true; ev.push({ k: 'stun', s: x.side, i: x.i }); }
      if (A.haste && !u.down) { u.hasteTo = t + HASTE; u.hasteK = 1 + A.haste * k; ev.push({ k: 'haste', s: u.side, i: u.i }); }
    } else if (A.kind === 'flurry') for (const x of to) strike(u, x.down ? weakest(x.side) : x, n);
    else if (A.kind === 'wave') for (const x of to) strike(u, x, n, false);
    else if (A.kind === 'heal_all') for (const x of to) heal(x, pure(u) * n * u.care);
    else if (A.kind === 'heal_one') { const x = to[0].down ? weakest(u.side) : to[0]; if (x) { heal(x, pure(u) * n * u.care); free(x); } }
    else if (A.kind === 'shield_all') { for (const x of to) if (!x.down) { const s = Math.round(pure(u) * n * u.care); x.shield = Math.max(x.shield, s); ev.push({ k: 'shield', s: x.side, i: x.i, n: s }); } }
    else if (A.kind === 'guard') { u.guardTo = t + GUARD; u.thorns = (A.thorns ?? 0) * k; ev.push({ k: 'guard', s: u.side, i: u.i }); heal(u, pure(u) * n * u.care); }
    else if (A.kind === 'haste_all') for (const x of to) { if (!x.down) { x.hasteTo = t + HASTE; x.hasteK = 1 + A.power * k; ev.push({ k: 'haste', s: x.side, i: x.i }); } }
    else if (A.kind === 'charge_all') for (const x of to) if (x !== u && !x.down) { ev.push({ k: 'charge', s: x.side, i: x.i }); load(x, n); }
  }
  function wise(u) { // is this a good moment? (when nobody taps)
    const A = ABILITIES[u.ability], l = up(u.side);
    if (A.kind === 'heal_all' || A.kind === 'heal_one') { let miss = 0, worst = 0; for (const x of l) { const m = 1 - x.hp / x.max; miss += m / l.length; if (m > worst) worst = m; } return A.kind === 'heal_all' ? miss > 0.2 : worst > 0.3; }
    if (A.kind === 'guard') return !guardOf(u.side);
    if (A.kind === 'haste_all') return l.every(x => x.hasteTo <= t);
    if (A.kind === 'shield_all') return l.every(x => x.shield < pure(u) * A.power * 0.4);
    return true;
  }
  const ready = u => { if (u.full < 0 || u.down || u.stunned) return false; const d = t - u.full; return !!u.tap || d >= HOLD || (d >= WAIT && wise(u)); };
  function finish() {
    over = true;
    const share = side => { let h = 0, m = 0; for (const x of sides[side]) { h += x.hp; m += x.max; } return h / m; }, l = up(0).length, r = up(1).length;
    winner = l && !r ? 0 : r && !l ? 1 : share(0) >= share(1) ? 0 : 1;
    ev.push({ k: 'end', winner });
  }

  const B = {
    units, sides, syn, acts, TPS,
    get t() { return t; }, get over() { return over; }, get winner() { return winner; },
    unit: (side, i) => sides[side]?.[i] ?? null,
    // 0..1 how far the ring has closed round this one (null: not full); 1 at the middle of the sweet moment
    ring(side, i) { const u = sides[side]?.[i]; return !u || u.full < 0 || u.tap ? null : (t - u.full) / ((SWEET[0] + SWEET[1]) / 2); },
    // your tap: only when it is full. true when it counted; `perfect` can be read from the unit (tap === 2)
    act(side, i) {
      const u = sides[side]?.[i];
      if (over || !u || u.down || u.full < 0 || u.tap) return false;
      const d = t - u.full;
      u.tap = d >= SWEET[0] && d <= SWEET[1] ? 2 : 1;
      if (side === 0) acts.push([t, i]);
      return true;
    },
    step() {
      ev.length = 0;
      if (over) return ev;
      t++;
      if (t === 1) ev.push({ k: 'start', syn });
      if (t === LATE) ev.push({ k: 'late' });
      if (t >= LATE && (t - LATE) % 10 === 0) late *= 1.09;
      if (move && t >= move.at) {
        const m = move; move = null;
        if (m.A) effect(m); else { const x = m.to.down ? opposite(m.u) : m.to; if (x) { strike(m.u, x, 1); load(m.u, LOAD.hit); } }
        if (!up(0).length || !up(1).length || t >= LAST) { finish(); return ev; }
      }
      if (move || t < freeAt) return ev;
      // abilities first: the one that was tapped, then who waited longest
      let who = null;
      for (const u of units) if (ready(u) && (!who || (u.tap ? 1 : 0) > (who.tap ? 1 : 0) || (!!u.tap === !!who.tap && u.full < who.full))) who = u;
      if (who) {
        const A = ABILITIES[who.ability], to = toOf(who, A), perfect = who.tap === 2;
        who.full = -1; who.tap = 0; who.charge = 0;
        move = { u: who, A, to, k: perfect ? PERFECT : 1, at: t + CASTLAND }; freeAt = t + CAST;
        ev.push({ k: 'special', s: who.side, i: who.i, ability: who.ability, perfect, to: to.map(x => [x.side, x.i]), land: CASTLAND });
        return ev;
      }
      // then whoever's turn it is
      for (;;) {
        who = null;
        for (const u of units) if (!u.down && (!who || u.turn < who.turn)) who = u;
        now = Math.max(now, who.turn);
        who.turn = now + 1 / (who.speed * (who.hasteTo > t ? who.hasteK : 1));
        if (!who.stunned) break;
        who.stunned = false; ev.push({ k: 'free', s: who.side, i: who.i }); // misses this turn, then it is over
      }
      const x = guardOf(1 - who.side) ?? opposite(who);
      if (!x) { finish(); return ev; }
      move = { u: who, to: x, at: t + LAND }; freeAt = t + HIT;
      ev.push({ k: 'attack', s: who.side, i: who.i, ts: x.side, ti: x.i, land: LAND });
      return ev;
    },
  };
  return B;
}

// The whole battle at once: what the server does. acts: [[step, i], ...] of side 0; what cannot be is left out.
export function playBattle({ seed, a, b, acts = [] }) {
  const B = createBattle({ seed, a, b });
  let n = 0, good = 0;
  while (!B.over) {
    while (n < acts.length && acts[n][0] <= B.t) { if (acts[n][0] === B.t && B.act(0, acts[n][1])) good += B.unit(0, acts[n][1]).tap === 2 ? 1 : 0; n++; }
    B.step();
  }
  return { winner: B.winner, t: B.t, seconds: B.t / TPS, perfect: good, left: B.sides.map(l => l.filter(u => !u.down).length) };
}

// ECHO ISLES: everything the server decides. The phone asks, this answers; nothing the
// phone says is believed. The same file runs in the browser with a memory db (play.html, tests).
//
//   const core = createCore(db)
//   await core.run({ staff, name, action, args, now, roll }) -> answer
// now: the time in ms (of the server); roll(): a number 0..1 nobody can guess. args.rid: a text of your own
// for this call; the same rid again gives the same answer and does nothing twice (use one for every
// action, and the same one when you try again after a dropped connection).
//
// An answer: { rev, now, ... what happened ..., and the parts of the state that changed }. applyAnswer(state, answer)
// puts them in the state. A refusal is an Error with a `code`: see REFUSALS.
import { BY_ID, FAMILIES, RARITY, MAX_LEVEL } from './species.js';
import { addXp, canGrow, grown, levelled } from './grow.js';
import { MIN, DAY, skyAt, starAt, tuneOf } from './clock.js';
import { wildById, wildThen, wildsAt, GRACE, WINDOW } from './wilds.js';
import { playBattle } from './battle.js';
import { KEEPER, teamOf } from './keepers.js';
import { hash, rng, shuffle } from './rand.js';
import { playField } from './field.js';
import { learnsOf, learnt } from './moves.js';
import { MATERIALS, LODES, LANTERNS, isFull, fullByNow, PAGE_GIFT, STARS, canMake, make, catchChance, elderById, hasStar, starsOf, withStars, meetingStars } from './catch.js';
import { EASE, TEMPLE, TRAINER, givesAgain, roadsOf, trainerAt, trainerTeam } from './temples.js';
import { TRIALS, pushSolved } from './trials.js';
import { AGAIN, AGAIN_AFTER, ALL_FIVE, FIRST_FOUR, GIANT, GIANTS, HINT_AFTER, HINT_ORDER, NEAR, giantTeam } from './giants.js';
import { found, settle, takeCat, openChest, meetSomebody, isCat, isChest, strongest, catsOf, CATS } from './treasures.js';
import { GUARD, guardAgain, guardTeam } from './guards.js';
import { LANDS } from './lands.js';
import { heroOf, changeHero, gain, befriended, mendHero } from './hero.js';
import { beginHunt, endHunt, leaves, shelve, tidyHunts } from './hunt.js';
import { helpHome } from './habitat.js';
import * as WORLD from './homes.js';

export const REFUSALS = ['bad', 'slow', 'not_started', 'started', 'gone', 'no_crystals', 'no_dumplings', 'full', 'need_three', 'not_ready', 'locked', 'not_yours', 'last_three', 'not_now', 'tune', 'old'];
export const REFUSALS_2 = ['no_lantern', 'no_stones', 'tired']; // those that came with the lanterns and the fights in the field
export const REFUSALS_3 = ['far', 'asleep']; // those that came with the giants: you are not in its lair; it only wakes when the other four have bowed
export const ALL_REFUSALS = [...REFUSALS, ...REFUSALS_2, ...REFUSALS_3];
export const STARTERS = ['bambas', 'vonkel', 'porsela'];
export const MAX_CREATURES = 60, EVEN = 15; // EVEN: the level everybody has in a friendly battle
export const BACK = { crystal: 12 * MIN, dumpling: 12 * MIN, shard: 30 * MIN, chest: 5 * 60 * MIN }; // when a find is there again
export const CAMP_BACK = 4 * MIN; // at the camp much sooner: nobody is ever stuck without crystals
export const DUMPLING_XP = 26;
export const THINGS = ['swing', 'fountain', 'lanterntree', 'mill', 'teatable', 'drum', 'crystallamp', 'tent', 'pinwheels', 'koi', 'moonlamp', 'kite']; // `t_` + name is the piece
export const WONDER_GIFTS = { giant: 'pinwheels', sleeper: 'drum', upfall: 'fountain', under: 'crystallamp', star: 'moonlamp', choir: 'tent', trail: 'moonlamp' }; // no gift left: a crystal
const LIMIT = { crystals: 99, dumplings: 299, shards: 199, stones: 299, lanterns: 99 };
const TRY = { common: 0.4, uncommon: 0.3, rare: 0.25, mythic: 0.22 }; // how much more a kind trusts you after it hopped away
const RESPECT = 0.5; // ... and after you won a sparring match with it
export const PARTY = 6; // so many go with you
const AWAY = 10 * MIN; // away for so long, and everybody has slept
const LOW = 3; // fewer crystals than this and the camp fills them up
const NAP = 3 * MIN; // when everybody is tired they are well again by themselves after this
const SPARE = 5; // fewer paper lanterns than this, and a crystal you find becomes the light of a new one too: nobody is ever without a lantern

const no = (code, message) => { throw Object.assign(new Error(message || code), { code }); };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const isId = x => typeof x === 'string' && x.length > 0 && x.length <= 60;
const own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
const round = x => Math.round(x * 1000) / 1000;
const BITS = { young: 1, grown: 2, dawn: 4, jade: 8, moon: 16 }; // the book of friends: what you have had of a kind
export const bookBits = c => (c.stage ? BITS.young | BITS.grown : BITS.young) | (BITS[c.hue] ?? 0);

export const newPlayer = now => ({
  rev: 0, started: false, at: now,
  bag: { crystals: 0, dumplings: 0, shards: Object.fromEntries(Object.keys(FAMILIES).map(f => [f, 0])), stones: Object.fromEntries(Object.keys(MATERIALS).map(k => [k, 0])), lanterns: { paper: 5, jade: 0, gold: 0, sky: 0 } },
  team: { fight: [], walk: [] }, trust: {}, spar: {}, book: {}, got: {}, gone: [], hold: null,
  keepers: {}, guards: {}, lost: {}, things: [], spots: {}, wonders: {}, share: false, met: {},
  v: 2, party: [], pages: {}, temples: {}, roads: ['meadow'], trials: {}, beat: null, woke: [], fight: null, fought: 0, giants: {}, lair: null, // giants: { nian: { met, n: times it bowed, at, lost } }; lair: the one you stand in
  // fight: the one that is going on; only that one counts. fought: when the last one ended
  cats: [], treasures: [], owned: { wear: [], people: [] }, // found once, kept for ever (treasures.js)
  homes: {}, // who you helped at home, and how far you are (habitat.js)
  helped: 0, nine: true, pace: { n: 60, d: 12, g: 30, t: 10, u: 4, at: now }, done: [],
});
// A save from before the lanterns and the temples: what it had stays as it was, the new things come beside it.
function renew(p, list) {
  Object.assign(p, found(p)); // from before the lucky cats
  p.homes ??= {}; // from before the visitors
  p.guards ??= {}; // from before the lands on the other turtles
  if (!p.nine) { // from when a study page had ten stars, one of them for a won fight
    p.nine = true;
    const n = fullByNow(p.pages) * PAGE_GIFT.lanterns.gold;
    if (n) { p.bag.lanterns.gold = Math.min(LIMIT.lanterns, (p.bag.lanterns.gold | 0) + n); p.present = { lanterns: { gold: n } }; }
  }
  const mended = mendHero(p.hero); // before the line below: this one is for every save, also one that is up to date. true: tell the phone
  if (p.v >= 2) return mended;
  const n = newPlayer(p.at);
  p.bag = { ...n.bag, ...p.bag };
  for (const k of ['pages', 'temples', 'trials', 'beat', 'woke']) p[k] = n[k];
  p.roads = roadsOf(p.keepers); // who beat somebody at the old stones has been there already
  p.party = [...new Set([...p.team.fight.filter(id => list.some(c => c.id === id)), ...list.map(c => c.id)])].slice(0, PARTY);
  p.v = 2;
  if (p.started) p.present = { lanterns: { paper: n.bag.lanterns.paper } }; // the first hello tells it
  return mended;
}
// what a phone gets to see of it
const PARTS = {
  hero: p => p.hero ?? null,
  bag: p => p.bag, team: p => p.team, trust: p => p.trust, spar: p => p.spar, book: p => p.book, gone: p => p.gone, hold: p => p.hold,
  back: (p, W) => Object.fromEntries(Object.entries(p.got).map(([id, at]) => [id, at + W.backOf(id)])), // a find's id -> when it is there again
  keepers: p => p.keepers, things: p => p.things, spots: p => p.spots, wonders: p => p.wonders, share: p => p.share, started: p => p.started,
  party: p => p.party, pages: p => p.pages, temples: p => p.temples, guards: p => p.guards ?? {}, roads: p => p.roads, trials: p => p.trials, giants: p => p.giants ?? {}, woke: p => p.woke, cats: p => p.cats, treasures: p => p.treasures, owned: p => p.owned, homes: p => p.homes ?? {}, beat: p => p.beat && { id: p.beat.id, until: p.beat.until },
};
export const emptyState = () => ({ rev: 0, creatures: [], ...Object.fromEntries(Object.keys(PARTS).map(k => [k, PARTS[k](newPlayer(0), { backOf: () => 0 })])) });
// puts an answer in the state (a new state; the old one is not touched). `creatures` holds only who changed, `left` who went.
export function applyAnswer(state, a) {
  if (!a || a.rev < state.rev) return state; // an old answer that came late
  const s = { ...state, rev: a.rev };
  for (const k in PARTS) if (k in a) s[k] = a[k];
  if (a.all) s.creatures = a.creatures;
  else if (a.creatures || a.left) {
    const by = new Map(state.creatures.map(c => [c.id, c]));
    for (const c of a.creatures ?? []) by.set(c.id, c);
    for (const id of a.left ?? []) by.delete(id);
    s.creatures = [...by.values()];
  }
  return s;
}

// How well three taps were: each a number of ms beside the right moment (null = not tapped). 0..1 each.
export const tapQuality = ms => { const e = Math.abs(ms); return !(e <= 400) ? 0.15 : e <= 90 ? 1 : e <= 180 ? 0.7 : e <= 300 ? 0.4 : 0.2; };
export function chanceOf({ rarity, trust = 0, taps = [], friends = 9 }) {
  const r = RARITY[rarity];
  if (friends < 3 && (rarity === 'common' || rarity === 'uncommon')) return 1; // the first two always say yes
  let c = r.trust + trust;
  for (let i = 0; i < 3; i++) if (typeof taps[i] === 'number') c += r.note * tapQuality(taps[i]);
  return Math.min(1, c);
}

export function createCore(db, world = WORLD, realtime = null) {
  const HOMES = world.HOMES ?? [], lands = Object.values(world.LANDS ?? LANDS), PLACES = [HOMES, ...lands.map(l => l.HOMES)].filter(l => l.length), finds = new Map([...lands.flatMap(l => l.FINDS), ...(world.FINDS ?? []), ...LODES].map(f => [f.id, f])), trials = new Map((world.TRIALS ?? TRIALS).map(t => [t.id, t])), spots = new Map((world.SPOTS ?? []).map(s => [s.id, s])), wonders = new Map((world.WONDERS ?? []).map(w => [w.id, w]));
  const W = { backOf: id => { const f = finds.get(id); return !f ? 0 : f.area === 'camp' && f.kind !== 'chest' ? CAMP_BACK : MATERIALS[f.kind]?.back ?? BACK[f.kind] ?? BACK.crystal; } };

  // One action. x: { t (the transaction), p (the player), list (his creatures), now, roll, args, staff, part(...names), changed(creature) }
  const act = {
    hero(x) {
      if (!realtime) no('locked');
      const h = x.p.hero ??= heroOf(x.p);
      if (x.args.enter !== true) changeHero(h, x.args);
      x.part('hero');
      return {};
    },
    async hunt(x) { return beginHunt(x, { wildFor, engine: await realtime?.() }); },
    async huntEnd(x) { return endHunt(x, { engine: await realtime?.(), fresh, giantResult }); },
    async start(x) {
      const { p } = x, species = x.args.species;
      if (p.started) no('started');
      if (!STARTERS.includes(species)) no('bad');
      p.started = true;
      p.bag.crystals = 5; p.bag.dumplings = 4; p.bag.shards[BY_ID[species].family] = 3;
      const c = await x.add({ species, level: 3, temper: ['brave', 'playful', 'calm'][Math.floor(x.roll() * 3)], hue: 'plain', from: 'camp', hearts: 1 });
      x.part('bag', 'started');
      return { creature: c };
    },
    habitat(x) { return helpHome(x, no, MAX_CREATURES); }, // somebody at home, somewhere in the world: help, and it asks to come along
    async befriend(x) {
      const { p, now } = x, taps = x.args.taps ?? [];
      if (!isId(x.args.wild) || !Array.isArray(taps) || taps.length > 3 || taps.some(v => v !== null && !(typeof v === 'number' && Number.isFinite(v)))) no('bad');
      const w = wildFor(p, x.args.wild, now);
      if (!w || p.gone.includes(w.id)) no('gone');
      const s = BY_ID[w.species];
      if (x.list.length >= MAX_CREATURES) no('full');
      if (p.bag.crystals < 1) no('no_crystals');
      p.bag.crystals--;
      const chance = chanceOf({ rarity: s.rarity, trust: p.trust[s.id] ?? 0, taps, friends: x.list.length }), r = x.roll(), ok = r < chance;
      p.gone = fresh([...p.gone, w.id], now);
      if (p.hold?.id === w.id) p.hold = null;
      x.part('bag', 'gone', 'hold');
      if (!ok) {
        p.trust[s.id] = round(Math.min(1, (p.trust[s.id] ?? 0) + TRY[s.rarity]));
        x.part('trust');
        return { ok, wild: w.id, species: s.id, chance: round(chance), turns: r > (1 + chance) / 2 ? 1 : 2 }; // how often the crystal turns before it hops away
      }
      const c = await x.add({ species: s.id, level: w.level, temper: w.temper, hue: w.hue, from: w.area, hearts: 0 });
      x.star(s.id, 'seen', 'caught', ...meetingStars(now));
      return { ok, wild: w.id, species: s.id, chance: round(chance), turns: 3, creature: c, xp: x.xp(p.team.walk.filter(id => id !== c.id), 14) };
    },
    gather(x) {
      const { p, now } = x, ids = x.args.ids, sent = x.args.by === undefined ? null : x.mine(x.args.by), by = sent && BY_ID[sent.species].family; // by: the companion you sent
      if (!Array.isArray(ids) || !ids.length || ids.length > 30 || !ids.every(isId)) no('bad');
      const found = [];
      for (const id of new Set(ids)) {
        const f = finds.get(id);
        if (!f || now < (p.got[id] ?? -Infinity) + W.backOf(id)) continue; // not there (yet): no harm done
        if (p.pace.g < 1) break; // nobody picks up so much in so little time
        p.pace.g--; p.got[id] = now;
        const fam = wants(x);
        if (f.kind === 'chest') found.push({ id, kind: 'chest', ...x.give({ crystals: 3, dumplings: 4, shards: { [fam]: 4 }, lanterns: { paper: 2 } }) });
        else if (MATERIALS[f.kind]) { if (sent && by === MATERIALS[f.kind].hand) x.star(sent.species, 'shown'); found.push({ id, kind: f.kind, ...x.give({ stones: { [f.kind]: MATERIALS[f.kind].n + (by === MATERIALS[f.kind].hand ? 1 : 0) } }) }); }
        else found.push({ id, kind: f.kind, ...x.give(f.kind === 'crystal' ? { crystals: 1, ...((p.bag.lanterns.paper | 0) < SPARE ? { lanterns: { paper: 1 } } : {}) } : f.kind === 'dumpling' ? { dumplings: 1 } : { shards: { [fam]: 2 } }) });
      }
      if (found.length) x.part('back');
      return { found };
    },
    team(x) { // party: up to six, the first one stands in front and the first three walk along; moves: { creature: [up to four it knows] }
      const { p } = x, { party, moves } = x.args, mine = id => x.list.some(c => c.id === id), fine = (l, n) => Array.isArray(l) && l.length <= n && new Set(l).size === l.length && l.every(mine);
      if (party !== undefined && (!fine(party, PARTY) || !party.length)) no('bad');
      const fight = x.args.fight ?? (party?.length >= 3 ? party.slice(0, 3) : p.team.fight), walk = x.args.walk ?? (party ? party.slice(0, 3) : p.team.walk);
      if (!fine(fight, 3) || !fine(walk, 3)) no('bad');
      if (fight.length < Math.min(3, x.list.length)) no('need_three');
      if (moves !== undefined) {
        if (!moves || typeof moves !== 'object' || Array.isArray(moves)) no('bad');
        for (const id in moves) {
          const c = x.mine(id), l = moves[id], may = learnt(c);
          if (!Array.isArray(l) || !l.length || l.length > 4 || new Set(l).size !== l.length || !l.every(m => may.includes(m))) no('bad');
          x.changed({ ...c, moves: l.slice() });
        }
      }
      p.team = { fight: fight.slice(), walk: walk.slice() };
      p.party = party ? party.slice() : [...new Set([...(x.args.fight ? fight : []), ...p.party])].slice(0, PARTY);
      x.part('team', 'party');
      return {};
    },
    rest(x) { // at the camp: everybody is well and has breath again
      return { well: x.well(x.list) };
    },
    feed(x) {
      const { p } = x, c = x.mine(x.args.id), n = x.args.n ?? 1;
      if (!Number.isInteger(n) || n < 1 || n > 50) no('bad');
      if (p.bag.dumplings < n) no('no_dumplings');
      if (c.level >= MAX_LEVEL && !isWorn(c)) no('not_ready');
      p.bag.dumplings -= n;
      x.part('bag');
      x.well([c]); // food makes it well again
      const xp = x.xp([c.id], n * DUMPLING_XP);
      x.star(c.species, 'fed', ...(learnt(x.mine(c.id)).length > 4 ? ['shown'] : [])); // it knows something of its own by now, and shows it
      return { id: c.id, xp };
    },
    grow(x) {
      const { p } = x, c = x.mine(x.args.id), s = BY_ID[c.species];
      if (!canGrow(c, p.bag.shards)) no('not_ready');
      p.bag.shards[s.family] -= s.grows.shards;
      const g = x.changed(grown(c));
      p.book[s.id] = (p.book[s.id] ?? 0) | bookBits(g);
      x.star(s.id, 'grown');
      x.part('bag', 'book');
      return { creature: g };
    },
    pet(x) {
      const c = x.mine(x.args.id), rest = 3 * MIN; // a heart now and then, not by tapping fast
      const more = (c.hearts | 0) < 5 && x.now >= (c.petAt ?? -Infinity) + rest;
      if (more) x.changed({ ...c, hearts: (c.hearts | 0) + 1, petAt: x.now });
      const hearts = (c.hearts | 0) + (more ? 1 : 0);
      if (hearts >= 5) x.star(c.species, 'friend');
      return { id: c.id, hearts, more };
    },
    spar(x) {
      const { p, now } = x;
      if (!isId(x.args.wild)) no('bad');
      const w = wildFor(p, x.args.wild, now);
      if (!w || p.gone.includes(w.id)) no('gone');
      // it brings two friends of the same area
      const R = rng(w.seed ^ 77), near = shuffle(R, Object.values(BY_ID).filter(s => s.id !== w.species && s.rarity === 'common' && s.homes[w.area === 'camp' || w.area === 'moon' ? 'meadow' : w.area])), extra = Object.values(BY_ID).filter(s => s.rarity === 'common' && s.id !== w.species);
      const pals = [...new Set([...near, ...shuffle(R, extra)])].slice(0, 2);
      const b = [{ id: w.id, species: w.species, stage: 0, level: w.level, temper: w.temper, hue: w.hue }, ...pals.map((s, i) => ({ id: `${w.id}+${i + 1}`, species: s.id, stage: 0, level: Math.max(1, w.level - 2), temper: 'calm', hue: 'plain' }))];
      p.hold = { id: w.id, until: Math.max(w.until, now + 5 * MIN) }; // it waits for you, even when its time is over
      x.part('hold');
      return x.duel({ kind: 'spar', vs: w.id, species: w.species, a: x.three(), b });
    },
    async rivals(x) {
      const day = Math.floor(x.now / DAY), all = await x.t.rivals(x.staff, 40);
      return { rivals: shuffle(rng(hash('rivals', x.staff, day)), all).slice(0, 8).map(r => ({ id: 'r:' + r.id, name: r.name, team: r.team.map(small), done: x.p.met[r.id] === day })) };
    },
    async duel(x) {
      const { p } = x, vs = x.args.vs;
      if (!isId(vs)) no('bad');
      if (vs.startsWith('r:')) {
        const r = await x.t.rival(vs.slice(2));
        if (!r || r.id === x.staff || r.team.length < 3) no('gone');
        return x.duel({ kind: 'rival', vs, name: r.name, a: x.three().map(c => levelled(c, EVEN)), b: r.team.map((c, i) => ({ ...levelled(small(c), EVEN), id: 'r.' + i })) });
      }
      const k = own(KEEPER, vs);
      if (!k) no('bad');
      if (k.n > 1 && !p.keepers[`${k.area}${k.n - 1}`]) no('locked');
      return x.duel({ kind: 'keeper', vs, a: x.three(), b: teamOf(k, p.keepers[vs] ? 0 : Math.min(3, p.lost[vs] ?? 0)) });
    },
    async duelEnd(x) {
      const { p, now } = x, acts = x.args.acts ?? [];
      if (!isId(x.args.duel) || !Array.isArray(acts) || acts.length > 80 || !acts.every((a, i) => Array.isArray(a) && a.length === 2 && Number.isInteger(a[0]) && a[0] >= 0 && a[0] <= 1000 && Number.isInteger(a[1]) && a[1] >= 0 && a[1] <= 2 && (!i || a[0] >= acts[i - 1][0]))) no('bad');
      const d = await x.t.duel(x.args.duel);
      if (!d || d.staff !== x.staff) no('gone');
      if (d.won !== null) return { duel: d.id, won: d.won, again: true }; // decided already: nothing twice
      if (now - d.at > 60 * MIN) no('old');
      const r = playBattle({ seed: d.seed, a: d.a, b: d.b, acts }), won = r.winner === 0, day = Math.floor(now / DAY), ids = d.a.map(c => c.id), out = { duel: d.id, vs: d.vs, won, perfect: r.perfect, left: r.left, seconds: r.seconds };
      await x.t.endDuel(d.id, won, now);
      const extra = Math.min(6, r.perfect) * 3;
      const lvl = d.b.reduce((m, c) => m + c.level, 0) / d.b.length;
      if (d.kind === 'keeper') {
        const first = won && !p.keepers[d.vs], k = KEEPER[d.vs], fam = BY_ID[k.team[0][0]].family, mine = wants(x, ids);
        if (won) p.keepers[d.vs] = (p.keepers[d.vs] ?? 0) + 1; else p.lost[d.vs] = (p.lost[d.vs] ?? 0) + 1;
        out.first = first;
        out.xp = x.xp(ids, (won ? (first ? 46 : 26) + lvl * (first ? 7 : 4) : 16 + lvl * 3) + extra);
        const today = p.met[d.vs] === day;
        if (won) p.met[d.vs] = day;
        if (first) out.got = x.give({ crystals: 2, dumplings: 3, shards: fam === mine ? { [mine]: 5 } : { [mine]: 3, [fam]: 2 }, thing: k.gift });
        else if (won && !today) out.got = x.give({ crystals: 1, dumplings: 1, shards: { [mine]: 1 } }); // once per day of the isles
        x.part('keepers');
      } else if (d.kind === 'rival') {
        const id = d.vs.slice(2), today = p.met[id] === day;
        out.xp = x.xp(ids, (won ? 60 : 34) * (today ? 0.4 : 1) + extra);
        if (!today) { p.met[id] = day; out.got = x.give(won ? { crystals: 1, dumplings: 2, shards: { [wants(x, ids)]: 1 } } : { dumplings: 1 }); }
      } else {
        const id = d.b[0].species;
        out.species = id;
        out.xp = x.xp(ids, (won ? 20 + lvl * 4 : 12 + lvl * 2) + extra);
        p.trust[id] = round(Math.min(1, (p.trust[id] ?? 0) + (won ? (p.spar[id] ? 0.1 : RESPECT) : 0.1)));
        if (won) p.spar[id] = (p.spar[id] ?? 0) + 1;
        if (p.hold?.id === d.vs) p.hold = { id: d.vs, until: Math.max(p.hold.until, now + 4 * MIN) };
        x.part('trust', 'spar', 'hold');
      }
      // forget old days, so the list stays small
      for (const k in p.met) if (p.met[k] < day - 3) delete p.met[k];
      return out;
    },
    place(x) {
      const { p } = x, { spot, item = null } = x.args;
      if (!isId(spot) || !spots.has(spot)) no('bad');
      if (item !== null && !p.things.includes(item)) no('not_yours');
      for (const k in p.spots) if (p.spots[k] === item || k === spot) delete p.spots[k]; // one of each: it moves
      if (item) p.spots[spot] = item;
      x.part('spots');
      return {};
    },
    wonder(x) {
      const { p, now } = x, w = isId(x.args.id) ? wonders.get(x.args.id) : null, day = Math.floor(now / DAY);
      if (!w) no('bad');
      if (w.kind === 'sleeper' || w.kind === 'choir') { // it wants to hear its own notes (yesterday's too: you may have begun before midnight)
        const played = x.args.tune, right = [now, now - DAY].some(ms => { const t = tuneOf(w.kind, w.id, ms); return Array.isArray(played) && played.length === t.length && t.every((v, i) => v === played[i]); });
        if (!right) no('tune');
      }
      if (w.kind === 'star' && !starAt(now).on && !starAt(now - GRACE).on) no('not_now');
      if (p.wonders[w.id] === day) return { id: w.id, again: true };
      const first = p.wonders[w.id] === undefined;
      p.wonders[w.id] = day;
      x.part('wonders');
      const thing = first ? WONDER_GIFTS[w.kind] : null;
      return { id: w.id, first, got: x.give(thing && !p.things.includes(thing) ? { thing, crystals: 1 } : { crystals: first ? 3 : 1, dumplings: 1 }) };
    },
    async release(x) {
      const { p } = x, c = x.mine(x.args.id), fam = BY_ID[c.species].family;
      if (x.list.length <= 3) no('last_three');
      await x.t.removeCreature(c.id);
      x.list.splice(x.list.indexOf(c), 1); x.left.push(c.id);
      p.team = { fight: p.team.fight.filter(id => id !== c.id), walk: p.team.walk.filter(id => id !== c.id) };
      p.party = p.party.filter(id => id !== c.id);
      if (!p.party.length) p.party = p.team.fight.length ? p.team.fight.slice() : [x.list[0].id];
      for (const o of x.list) if (p.team.fight.length < 3 && !p.team.fight.includes(o.id)) p.team.fight.push(o.id);
      x.part('team', 'party');
      return { id: c.id, got: x.give({ shards: { [fam]: c.stage ? 10 : 3 + Math.floor(c.level / 5) } }) };
    },
    // ---- the giants of the dark mountain (giants.js)
    lair(x) { // { id }: you step into its lair. Only from there you can begin
      const { p, now } = x, g = isId(x.args.id) && own(GIANT, x.args.id);
      if (!g) no('bad');
      p.giants ??= {};
      const first = !p.giants[g.id];
      p.giants[g.id] ??= { met: now, n: 0, at: 0, lost: 0 };
      p.lair = { id: g.id, at: now };
      x.part('giants');
      return { id: g.id, first };
    },
    // ---- the field: fights turn by turn (field.js), lanterns, stones, study pages, temples and trials
    async fight(x) { // { wild }, { trainer }, { guard } or { giant } -> what createField needs; it counts only when fightEnd has seen your choices
      const { p, now } = x, { wild, trainer, guard, giant } = x.args;
      let f;
      if (giant !== undefined) { // in the table it is a trainer called `giant.<id>`
        const g = isId(giant) && own(GIANT, giant);
        if (!g) no('bad');
        if (p.lair?.id !== g.id || now - p.lair.at > NEAR) no('far');
        if (g === GIANTS[4] && FIRST_FOUR.some(id => !p.giants[id]?.n)) no('asleep');
        x.well(x.list); // before a giant everybody is well, so it is only about how you play
        f = { kind: 'trainer', vs: 'giant.' + g.id, skill: 'master', theirs: giantTeam(g.id), luck: null };
      } else if (guard !== undefined) { // somebody who stands guard in a land (guards.js): kept as a trainer's fight, with his id
        const g = isId(guard) && own(GUARD, guard);
        if (!g) no('bad');
        x.well(x.list); // he lets everybody rest first, so you can always try again at once
        f = { kind: 'trainer', vs: g.id, skill: g.skill, theirs: guardTeam(g, p.lost[g.id] ?? 0, x.list.length), luck: null };
      } else if (trainer !== undefined) {
        const t = isId(trainer) && own(TRAINER, trainer);
        if (!t) no('bad');
        const is = trainerAt(t, now, { won: p.temples, roads: p.roads });
        if (!is.there) no(is.why === 'road' || is.why === 'first' ? 'locked' : 'not_now');
        f = { kind: 'trainer', vs: t.id, skill: t.skill, theirs: trainerTeam(t, p.temples[t.id] ? 0 : Math.min(EASE, p.lost[t.id] ?? 0), x.list.length), luck: null };
      } else {
        if (!isId(wild)) no('bad');
        const w = wildFor(p, wild, now);
        if (!w || p.gone.includes(w.id)) no('gone');
        p.hold = { id: w.id, until: Math.max(w.until, now + 10 * MIN) };
        x.part('hold');
        x.star(w.species, 'seen', ...meetingStars(now));
        f = { kind: 'wild', vs: w.id, skill: w.elder ? 'hard' : 'easy', theirs: [{ id: w.id, ...small(w), area: w.area, ...(w.elder ? { elder: true } : {}) }], luck: null }; // no lantern in a fight: that is `catch`
      }
      let mine = x.party();
      if (mine.every(c => c.left === 0)) { if (now - (p.fought ?? 0) < NAP) no('tired'); x.well(x.list); mine = x.party(); } // all tired: the camp helps at once, a while on its own too, so nobody is ever stuck
      if (p.pace.d < 1) no('slow');
      p.pace.d--;
      f = { ...f, seed: Math.floor(x.roll() * 4294967296) >>> 0, mine };
      shelve(p, now); // a real-time fight that still has to come in
      p.fight = await x.t.addFight({ ...f, at: now });
      return { fight: p.fight, ...f };
    },
    async fightEnd(x) { // { fight, choices (F.log) } -> who won and everything that comes of it
      const { p, now } = x, { fight, choices } = x.args;
      if (!isId(fight) || !Array.isArray(choices) || choices.length > 400) no('bad');
      const f = await x.t.fight(fight);
      if (!f || f.realtime || f.staff !== x.staff) no('gone');
      if (f.result) return { ...f.result, again: true }; // decided already: nothing twice
      if (p.fight !== f.id || (f.kind === 'wild' && p.gone.includes(f.vs))) no('gone'); // you began another one, or that animal has gone home or with you already
      if (now - f.at > (own(GUARD, f.vs) ? 7 * 24 : 3) * 60 * MIN) no('old'); // a guard's present comes once: a phone locked for a whole shift may still bring it
      if (choices.some(c => c?.lantern !== undefined)) { // nobody comes along out of a fight any more
        if (f.luck === null) no('bad');
        // Begun when that was still possible: it closes. Nothing is thrown, nobody is tired, and the animal walks on.
        const out = { fight: f.id, vs: f.vs, kind: f.kind, won: false, how: 'old', turns: 0 };
        if (p.hold?.id === f.vs) { p.hold = null; x.part('hold'); }
        p.fight = null;
        await x.t.endFight(f.id, out, now);
        return out;
      }
      const r = playField({ seed: f.seed, mine: f.mine, theirs: f.theirs, kind: f.kind, skill: f.skill, choices });
      if (!r.ok || !r.done) no('bad');
      const { won, how, turns } = r.result, w = f.theirs[0], out = { fight: f.id, vs: f.vs, kind: f.kind, won, how, turns };
      for (const { id, left, used } of r.result.team) { const c = x.list.find(o => o.id === id); if (c) x.changed(worn(c, left, used)); }
      x.learn(out, r.result.xp);
      for (const s of new Set(r.strong ?? [])) x.star(s, 'strong');
      if (f.vs.startsWith('giant.')) {
        giantResult(x, f.vs.slice(6), out, won, how === 'lost', r.result.part);
      } else if (f.kind === 'trainer' && own(GUARD, f.vs)) {
        const was = p.guards[f.vs];
        if (won) {
          out.first = !was;
          out.got = x.give(was ? guardAgain(was, now) : GUARD[f.vs].gives);
          p.guards[f.vs] = { n: (was?.n ?? 0) + 1, at: now, gave: out.first || now - (was.gave ?? was.at) >= DAY ? now : was.gave ?? was.at };
          x.part('guards');
        } else if (how === 'lost') p.lost[f.vs] = (p.lost[f.vs] ?? 0) + 1;
        x.well(x.list); // and afterwards again: it costs nothing
      } else if (f.kind === 'trainer') {
        const t = TRAINER[f.vs], first = won && !p.temples[t.id];
        if (won) {
          p.temples[t.id] = { n: (p.temples[t.id]?.n ?? 0) + 1, at: now };
          out.first = first;
          out.got = x.give(first ? t.gives : givesAgain(t));
          const next = first && t.rank === 'hard' ? TEMPLE[t.area].next : null;
          if (next && !p.roads.includes(next)) { p.roads.push(next); out.road = next; }
          x.part('temples', 'roads');
        } else if (how === 'lost') p.lost[t.id] = (p.lost[t.id] ?? 0) + 1;
      } else {
        if (how === 'beaten') {
          p.gone = fresh([...p.gone, w.id], now);
          out.got = x.give({ shards: { [wants(x)]: w.elder ? 4 : 1 }, stones: { ...leaves(x, w), ...(w.elder ? { star: 1 } : {}) } });
          x.part('gone');
        }
        x.part('hold');
      }
      p.fight = null;
      p.fought = now;
      await x.t.endFight(f.id, out, now);
      return out;
    },
    async catch(x) { // never in a fight: { wild, lantern, unseen } at one that walks about. unseen comes from the phone, so it is only a small help, seldom, and never at one that knows you are there
      const { p, now } = x, { wild, lantern, unseen } = x.args;
      if (!isId(wild) || !isId(lantern) || !own(LANTERNS, lantern)) no('bad');
      const w = wildFor(p, wild, now);
      if (!w || p.gone.includes(wild)) no('gone');
      if (x.list.length >= MAX_CREATURES) no('full');
      if ((p.bag.lanterns[lantern] | 0) < 1) no('no_lantern');
      if (p.pace.t < 1) no('slow'); // nobody throws so often
      p.pace.t--; p.bag.lanterns[lantern]--;
      const quiet = unseen === true && !p.woke.includes(wild) && p.pace.u >= 1, best = Math.max(...x.party().map(c => c.level));
      if (quiet) p.pace.u--;
      const { chance, good, bad } = catchChance({ ...x.luck(w.species), species: w.species, level: w.level, elder: !!w.elder, unseen: quiet, best, lantern });
      const r = x.roll(), ok = r < chance, out = { ok, wild, species: w.species, lantern, chance, why: ok ? good : bad, sways: ok ? 3 : clamp(1 + Math.floor(3 * chance / Math.max(r, 0.01)), 1, 3) };
      x.part('bag', 'gone', 'woke');
      if (ok) {
        out.creature = await x.bring(w);
        if (p.hold?.id === w.id) { p.hold = null; x.part('hold'); }
        x.learn(out, p.party.filter(id => id !== out.creature.id).map(id => ({ id, n: 8 + w.level * 2 })));
        return out;
      }
      x.knows(w.species);
      out.stays = true; // awake now: it has seen you, but you may try again
      if (!p.woke.includes(wild)) p.woke = fresh([...p.woke, wild], now);
      return out;
    },
    craft(x) { // { make: 'jade', n } at the camp fire or a workbench
      const { p } = x, { make: kind, n = 1 } = x.args;
      if (!isId(kind) || !own(LANTERNS, kind) || !Number.isInteger(n) || n < 1 || n > 20) no('bad');
      if (canMake(kind, p.bag) < n) no('no_stones');
      if ((p.bag.lanterns[kind] | 0) + n > LIMIT.lanterns) no('full'); // the stones stay yours
      p.bag = make(kind, p.bag, n);
      x.part('bag');
      return { made: kind, n };
    },
    scan(x) { // { wild } or { id } (one of your own): a look at it, for its study page
      const { p, now } = x;
      if (x.args.id !== undefined) {
        const c = x.mine(x.args.id);
        x.star(c.species, 'seen', 'caught', ...(c.stage ? ['grown'] : []), ...((c.hearts | 0) >= 5 ? ['friend'] : []));
        return { species: c.species };
      }
      if (!isId(x.args.wild)) no('bad');
      const w = wildFor(p, x.args.wild, now), was = w ? null : among(l => wildThen(x.args.wild, now, l)); // was: met without a connection, told later
      if (!w && !was) no('gone');
      x.star((w ?? was).species, 'seen', ...meetingStars(w ? now : was.since));
      return { species: (w ?? was).species };
    },
    trial(x) { // { id, ms } for a run, { id, steps } for the rocks
      const { p, now } = x, t = isId(x.args.id) ? trials.get(x.args.id) : null, { ms, steps } = x.args, day = Math.floor(now / DAY);
      if (!t) no('bad');
      if (t.kind === 'run' && !(Number.isFinite(ms) && ms >= t.least * 1000 && ms < 60 * MIN)) no('bad');
      if (t.kind === 'push' && !(t.rows && pushSolved(t.rows, steps))) no('bad');
      const was = p.trials[t.id], first = !was, best = t.kind === 'run' ? Math.min(Math.round(ms), was?.best ?? Infinity) : null;
      p.trials[t.id] = { n: (was?.n ?? 0) + 1, day, ...(best === null ? {} : { best }) };
      x.part('trials');
      return { id: t.id, first, ...(best === null ? {} : { best, record: !first && best < was.best }), ...(first || was.day !== day ? { got: x.give(first ? t.gives : t.again) } : {}) };
    },
    // ---- once and for ever: lucky cats, treasure chests, people you meet (treasures.js)
    cat(x) { // { id }
      const { p } = x, { id } = x.args;
      if (!isId(id) || !isCat(id)) no('bad');
      const again = p.cats.includes(id);
      if (!again) { if (p.pace.g < 1) no('slow'); p.pace.g--; } // nobody picks up so much in so little time
      const fresh = x.keep(takeCat(p, id));
      return { id, n: catsOf(p), of: CATS.length, ...(again ? { again } : {}), ...(fresh ? { fresh } : {}) };
    },
    chest(x) { // { id }: what is in it is the same for everybody
      const { p } = x, { id } = x.args;
      if (!isId(id) || !isChest(id)) no('bad');
      const again = p.treasures.includes(id), fresh = x.keep(openChest(p, id));
      return { id, ...(again ? { again } : {}), ...(fresh ? { fresh } : {}) };
    },
    meet(x) { // { id }: somebody who comes along when your strongest friend is strong enough
      const { p } = x, r = isId(x.args.id) ? meetSomebody(p, x.args.id, strongest(x.list)) : null;
      if (!r) no('bad');
      const fresh = x.keep(r);
      return { id: x.args.id, joined: r.joined, need: r.need, best: r.best, ...(r.had ? { again: true } : {}), ...(fresh ? { fresh } : {}) };
    },
    share(x) {
      if (typeof x.args.on !== 'boolean') no('bad');
      x.p.share = x.args.on;
      x.part('share');
      return {};
    },
  };

  function giantResult(x, id, out, won, lost, part) {
    const { p, now } = x, g = GIANT[id], q = p.giants[g.id];
    out.giant = g.id;
    if (won) {
      out.first = !q.n;
      out.got = x.give(out.first ? g.gives : now - q.at > AGAIN_AFTER ? AGAIN : {});
      if (out.first || now - q.at > AGAIN_AFTER) q.at = now;
      q.n++; q.lost = 0;
      if (GIANTS.every(o => p.giants[o.id]?.n)) { p.owned ??= { wear: [], people: [] }; if (!p.owned.people.includes(ALL_FIVE.people)) { p.owned.people.push(ALL_FIVE.people); out.people = ALL_FIVE.people; x.part('owned'); } } // all five
    } else {
      if (lost && ++q.lost >= HINT_AFTER) out.hint = (q.lost - HINT_AFTER) % 2 ? HINT_ORDER : g.hints[part];
      x.well(x.list); // you are carried outside, and nothing is lost
    }
    x.part('giants');
  }

  function wants(x, ids = x.p.team.walk) { // the colour of a shard: of the first companion who still needs some to grow up, else of the one in front
    const l = [...ids, ...x.p.team.walk, ...x.p.team.fight, ...x.list.map(c => c.id)].map(id => x.list.find(c => c.id === id)).filter(Boolean), need = l.find(c => !c.stage && (x.p.bag.shards[BY_ID[c.species].family] | 0) < BY_ID[c.species].grows.shards);
    return BY_ID[(need ?? l[0] ?? x.list[0]).species].family;
  }
  const small = c => ({ species: c.species, stage: c.stage, level: c.level, temper: c.temper, hue: c.hue });
  const isWorn = c => c.left !== undefined || c.used !== undefined;
  const worn = ({ left: _, used: __, ...c }, left = 1, used = {}) => ({ ...c, ...(left < 1 ? { left: left > 0 ? Math.max(0.001, round(left)) : 0 } : {}), ...(Object.keys(used).length ? { used } : {}) }); // how it came out of a fight
  const among = f => { for (const l of PLACES) { const w = f(l); if (w) return w; } return null; }; // the isles first, then every land on its own
  const wildFor = (p, id, now) => among(l => wildById(id, now, l) ?? elderById(id, now, l)) ?? (p.hold?.id === id && now < p.hold.until ? heldWild(id, now) : null);
  function heldWild(id, now) { // one that waited for you after sparring, though its window is over
    for (let k = 1; k <= 2; k++) { const w = among(l => wildsAt(now - k * 5 * MIN, l).find(v => v.id === id)); if (w) return w; }
    return null;
  }

  async function run({ staff, name = '', action, args = {}, now, roll = Math.random }) {
    if (typeof action !== 'string' || (action !== 'hello' && !own(act, action))) no('bad', 'Unknown action.');
    if (!args || typeof args !== 'object' || Array.isArray(args)) no('bad');
    const rid = args.rid;
    if (rid !== undefined && (typeof rid !== 'string' || rid.length < 4 || rid.length > 40)) no('bad');
    const dice = typeof roll === 'function' ? roll : () => roll;
    return db.tx(staff, async t => {
      const p = await t.player() ?? newPlayer(now), list = await t.creatures(), x = { t, p, list, now, args, staff, roll: dice, left: [], stars: [] };
      const mended = renew(p, list);
      // the same call again: the same answer, with everything as it is now
      const before = rid && p.done.find(d => d.rid === rid);
      if (before && mended) await t.savePlayer(p);
      if (before) return answer(x, mended ? { ...before.out, crown: true } : before.out, Object.keys(PARTS), list, true);
      if (!pace(p, now, action)) no('slow');
      const parts = new Set(), touched = new Map();
      x.part = (...names) => { for (const n of names) parts.add(n); };
      if (mended) x.part('hero');
      x.changed = c => { const i = list.findIndex(o => o.id === c.id); if (i < 0) list.push(c); else list[i] = c; touched.set(c.id, c); return c; };
      x.mine = id => (isId(id) && list.find(c => c.id === id)) || no('not_yours');
      x.add = async c => {
        const n = x.changed({ id: await t.newId(), stage: 0, xp: 0, at: now, ...c });
        p.book[n.species] = (p.book[n.species] ?? 0) | bookBits(n);
        if (p.team.fight.length < 3) p.team.fight.push(n.id);
        if (p.team.walk.length < 3) p.team.walk.push(n.id);
        if (p.party.length < PARTY) p.party.push(n.id);
        x.part('book', 'team', 'party');
        return n;
      };
      x.bring = async w => { // one that came along in a lantern
        const c = await x.add({ species: w.species, stage: w.stage ? 1 : 0, level: w.level, temper: w.temper, hue: w.hue, from: w.area, hearts: 0, ...(w.elder ? { elder: true } : {}) });
        p.gone = fresh([...p.gone, w.id], now);
        x.part('gone');
        x.star(w.species, 'caught');
        if (p.hero) { befriended(p.hero); x.part('hero'); }
        return c;
      };
      x.friend = species => { // somebody whose home you helped comes along. Never `spar` or `beaten`: that is another story
        x.star(species, 'caught', 'helped');
        if (p.hero) { befriended(p.hero); x.part('hero'); }
      };
      x.party = () => p.party.map(id => list.find(c => c.id === id)).filter(Boolean).map(c => ({ id: c.id, ...small(c), ...(c.moves ? { moves: c.moves } : {}), ...(c.left !== undefined ? { left: c.left } : {}), ...(c.used ? { used: c.used } : {}) }));
      x.luck = species => ({ page: isFull(p.pages[species]), trust: p.trust[species] ?? 0, few: list.length < 4, full: list.length >= MAX_CREATURES }); // what counts when you throw a lantern, beside the animal itself
      x.knows = species => { p.trust[species] = round(Math.min(1, (p.trust[species] ?? 0) + TRY[BY_ID[species].rarity])); x.part('trust'); }; // it got away, and next time its kind knows you a little
      x.well = l => { const ids = []; for (const c of l) if (isWorn(c)) { x.changed(worn(list.find(o => o.id === c.id))); ids.push(c.id); } return ids; };
      x.star = (species, ...stars) => { // stars on the study page of a kind; what is new goes with the answer
        const was = p.pages[species] | 0, is = withStars(was, stars);
        if (is === was) return;
        p.pages[species] = is;
        x.part('pages');
        x.stars.push({ species, fresh: STARS.map(s => s[0]).filter(k => hasStar(is, k) && !hasStar(was, k)), n: starsOf(is), ...(isFull(is) && !isFull(was) ? { full: true, got: x.give(PAGE_GIFT) } : {}) });
      };
      x.learn = (out, l) => { // [{ id, n }]: out.xp, and which moves are new
        out.xp = []; out.learned = [];
        for (const { id, n } of l) {
          const c = list.find(o => o.id === id), was = c?.level;
          out.xp.push(...x.xp([id], n));
          if (c) for (const m of learnsOf(c.species)) if (m.level > was && m.level <= list.find(o => o.id === id).level) out.learned.push({ id, move: m.move });
        }
      };
      x.xp = (ids, n) => { // -> [{ id, n, ups, level }]
        const out = [];
        for (const id of ids) { const c = list.find(o => o.id === id); if (!c) continue; const r = addXp(c, n); x.changed(r.creature); out.push({ id, n: Math.round(n), ups: r.ups, level: r.creature.level }); }
        return out;
      };
      x.give = g => { // puts it in the bag; -> what you really got
        const b = p.bag, out = {};
        if (g.crystals) { b.crystals = Math.min(LIMIT.crystals, b.crystals + g.crystals); out.crystals = g.crystals; }
        if (g.dumplings) { b.dumplings = Math.min(LIMIT.dumplings, b.dumplings + g.dumplings); out.dumplings = g.dumplings; }
        if (g.shards) { out.shards = {}; for (const f in g.shards) { b.shards[f] = Math.min(LIMIT.shards, (b.shards[f] | 0) + g.shards[f]); out.shards[f] = g.shards[f]; } }
        for (const bag of ['stones', 'lanterns']) if (g[bag]) { out[bag] = {}; for (const k in g[bag]) { b[bag][k] = Math.min(LIMIT[bag], (b[bag][k] | 0) + g[bag][k]); out[bag][k] = g[bag][k]; } }
        if (g.thing && !p.things.includes(g.thing)) { p.things.push(g.thing); out.thing = g.thing; x.part('things'); }
        x.part('bag');
        return out;
      };
      x.keep = ({ cats, treasures, owned, fresh }) => { Object.assign(p, { cats, treasures, owned }); x.part('cats', 'treasures', 'owned'); return fresh.wear.length + fresh.people.length ? fresh : null; };
      x.three = () => { const l = p.team.fight.map(id => list.find(c => c.id === id)).filter(Boolean); if (l.length < 3) no('need_three'); return l.map(c => ({ id: c.id, ...small(c) })); };
      x.duel = async d => {
        if (p.pace.d < 1) no('slow');
        p.pace.d--;
        const seed = Math.floor(dice() * 4294967296) >>> 0, id = await t.addDuel({ kind: d.kind, vs: d.vs, seed, a: d.a, b: d.b, at: now });
        return { duel: id, seed, a: d.a, b: d.b, vs: d.vs, kind: d.kind, ...(d.name ? { name: d.name } : {}), ...(d.species ? { species: d.species } : {}) };
      };
      let out;
      if (action === 'hello') {
        out = {};
        if (p.started && p.bag.crystals < LOW && now >= p.helped + 10 * MIN) { p.helped = now; out.gift = x.give({ crystals: LOW + 1 - p.bag.crystals }); }
        const late = x.keep(settle(p)); if (late) out.found = late; // something new in a chest you opened before
        if (p.present) { out.present = p.present; delete p.present; }
        if (now - (p.seen ?? now) > AWAY) x.well(list);
        const seen = p.seen ?? now, n = p.share ? Math.min(5, await t.visits(staff, seen)) : 0; // colleagues who played with your team: only how many
        p.seen = now;
        if (n) out.visits = { n, got: x.give({ dumplings: n }) };
        tidy(p, now);
      } else {
        if (action !== 'start' && !p.started) no('not_started');
        out = await act[action](x);
        // Only a traveller who opted in has this page. Derive XP from actual finds and
        // new discoveries, never an amount supplied by the browser or a repeated claim.
        if (p.hero && !['hunt', 'huntEnd'].includes(action)) {
          const n = (action === 'gather' ? out.found.length * 3 : 0)
            + (['wonder', 'trial'].includes(action) && out.first ? 25 : 0)
            + x.stars.reduce((sum, s) => sum + s.fresh.length * 4, 0)
            + (['cat', 'chest', 'meet'].includes(action) && !out.again ? 12 : 0);
          if (n) { gain(p.hero, n); out.heroXP = n; x.part('hero'); }
        }
      }
      if (mended) out.crown = true; // the same word as after beating the Sovereign (hero.js): the phone tells it once
      if (x.stars.length) out.stars = x.stars;
      p.rev++;
      if (rid && action !== 'hello') p.done = [...p.done, { rid, out }].slice(-12);
      for (const c of touched.values()) if (!x.left.includes(c.id)) await t.saveCreature(c);
      await t.savePlayer(p);
      return action === 'hello' || ['huntEnd', 'fightEnd'].includes(action) && out.again ? answer(x, out, Object.keys(PARTS), list, true) : answer(x, out, [...parts], [...touched.values()], false);
    });
  }
  const show = ({ petAt, ...c }) => c;
  function answer(x, out, parts, creatures, all) {
    const a = { ...out, rev: x.p.rev, now: x.now };
    for (const k of parts) a[k] = PARTS[k](x.p, W);
    if (all) { a.all = true; a.creatures = creatures.map(show); }
    else { if (creatures.length) a.creatures = creatures.map(show); if (x.left.length) a.left = x.left; }
    return structuredClone(a);
  }
  function pace(p, now, action) { // so much at once, and so much a second: a person never notices
    const q = p.pace, s = clamp((now - q.at) / 1000, 0, 3600);
    q.at = Math.max(q.at, now); q.n = Math.min(60, q.n + s * 1.5); q.d = Math.min(12, q.d + s / 20); q.g = Math.min(30, q.g + s / 3);
    q.t = Math.min(10, (q.t ?? 10) + s / 6); q.u = Math.min(4, (q.u ?? 4) + s / 20); // lanterns thrown, and those from behind
    if (q.n < 1) return false;
    q.n--;
    return true;
  }
  const fresh = (gone, now) => gone.filter(id => !(Number(id.split('.').pop()) < now / WINDOW - 3)).slice(-150); // who is long gone need not be remembered
  function tidy(p, now) { // forget what is long over
    for (const id in p.got) if (!finds.has(id) || now > p.got[id] + W.backOf(id)) delete p.got[id];
    p.gone = fresh(p.gone, now);
    if (p.hold && now > p.hold.until) p.hold = null;
    p.woke = fresh(p.woke, now);
    p.beat = null; // from when a beaten one sat down for a lantern
    for (const k in p.spots) if (!spots.has(k)) delete p.spots[k];
    tidyHunts(p, now);
  }
  return { run, skyAt };
}

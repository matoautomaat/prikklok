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
import { BY_ID, FAMILIES, MAX_LEVEL } from './species.js';
import { addXp, canGrow, grown, levelled, snacksFor } from './grow.js';
import { MIN, DAY, skyAt, tuneOf } from './clock.js';
import { wildById, wildThen, wildsAt, WINDOW } from './wilds.js';
import { playBattle } from './battle.js';
import { KEEPER, teamOf } from './keepers.js';
import { hash, rng, shuffle } from './rand.js';
import { playField } from './field.js';
import { learnsOf, learnt } from './moves.js';
import { MATERIALS, LODES, LANTERNS, isFull, fullByNow, setLamp, takeLamp, leadLamp, PAGE_GIFT, STARS, canMake, make, elderById, hasStar, starsOf, withStars, meetingStars } from './catch.js';
import { EASE, TEMPLE, TRAINER, givesAgain, roadsOf, trainerAt, trainerTeam } from './temples.js';
import { TRIALS, pushSolved } from './trials.js';
import { AGAIN, AGAIN_AFTER, ALL_FIVE, FIRST_FOUR, GIANT, GIANTS, HINT_AFTER, HINT_ORDER, NEAR, giantTeam } from './giants.js';
import { found, settle, takeCat, openChest, meetSomebody, isCat, isChest, strongest, catsOf, CATS, PERSON, mayBe, discover } from './treasures.js';
import { GUARD, guardAgain, guardTeam } from './guards.js';
import { LANDS } from './lands.js';
import { heroOf, changeHero, gain, befriended, mendHero } from './hero.js';
import { beginHunt, endHunt, gather, isKeep, isRoom, isWick, leaves, shelve, showCharge, showDepths, showWicks, settleHeld, tidyHunts } from './hunt.js';
import { askerOf, helpHome, puzzleBy, solved, solvedBy } from './habitat.js';
import { FIRST, PURSE, newHouse, deco, buy, shown, tally, earned, roomOf } from './house.js'; // HOUSE
import { follow, onePal, palHelp } from './grow.js'; // one goes with you, the others are at hand
import { LIMIT_DISHES, LIMIT_FEASTS, FEAST_AGAIN, ONCE, dishBack, dishXp, dueMeals, emptyFood, familyAt, feastAgain, firstFamily, isFamily, oldDishes, oldFeasts, oldSnacks } from './treasures.js'; // FOOD
import * as WORLD from './homes.js';

export const REFUSALS = ['bad', 'slow', 'not_started', 'started', 'gone', 'no_dumplings', 'need_three', 'not_ready', 'locked', 'not_yours', 'last_three', 'not_now', 'tune', 'old'];
export const REFUSALS_2 = ['no_lantern', 'no_stones', 'full', 'tired']; // those that came with the lanterns and the fights in the field
export const REFUSALS_3 = ['far', 'asleep', 'watch']; // those that came with the giants: you are not in its lair; it only wakes when the other four have bowed; you fell twice beside a friend and watch now (watch.js)
export const REFUSALS_4 = ['no_coins', 'no_room', 'no_feast']; // HOUSE, FOOD
export const ALL_REFUSALS = [...REFUSALS, ...REFUSALS_2, ...REFUSALS_3, ...REFUSALS_4];
export const STARTERS = ['bambas', 'vonkel', 'porsela'];
export const MAX_CREATURES = 60, EVEN = 15; // EVEN: the level everybody has in a friendly battle
export const BACK = { crystal: 12 * MIN, dumpling: 40 * MIN, chest: ONCE }; // when a find is there again. FOOD: a chest is there once; dumplings no longer lie about (an old page may still ask for one)
export const CAMP_BACK = 4 * MIN; // at the camp much sooner: nobody is ever stuck without crystals
export const DUMPLING_XP = 26, LEARN = 0.5; // LEARN: so much of what a fight or a puzzle is worth goes to the animal that walks along. Food is how it grows
export const THINGS = ['swing', 'fountain', 'lanterntree', 'mill', 'teatable', 'drum', 'crystallamp', 'tent', 'pinwheels', 'koi', 'moonlamp', 'kite']; // `t_` + name is the piece
export const WONDER_GIFTS = { giant: 'pinwheels', sleeper: 'drum', upfall: 'fountain', under: 'crystallamp', choir: 'tent', trail: 'moonlamp' }; // no gift left: a crystal
const LIMIT = { crystals: 99, dumplings: 299, stones: 299, lanterns: 99 };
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

// bag.shards: the star pieces of before 27-12. Nothing gives, asks or shows them any more; what somebody had stays stored, and an open page of before that day still reads it.
export const newPlayer = now => ({
  rev: 0, started: false, at: now,
  bag: { crystals: 0, dumplings: 0, shards: Object.fromEntries(Object.keys(FAMILIES).map(f => [f, 0])), stones: Object.fromEntries(Object.keys(MATERIALS).map(k => [k, 0])), lanterns: { paper: 5, jade: 0, gold: 0, sky: 0 }, ...emptyFood() },
  team: { fight: [], walk: [] }, trust: {}, spar: {}, book: {}, got: {}, gone: [], hold: null,
  keepers: {}, guards: {}, lost: {}, things: [], spots: {}, wonders: {}, share: false, met: {},
  v: 2, party: [], pages: {}, temples: {}, roads: ['meadow'], trials: {}, beat: null, woke: [], fight: null, fought: 0, giants: {}, lair: null, lamps: [], // lamps: lanterns you put down somewhere (`light`). giants: { nian: { met, n: times it bowed, at, lost } }; lair: the one you stand in
  // fight: the one that is going on; only that one counts. fought: when the last one ended
  cats: [], treasures: [], owned: { wear: [], people: [] }, // found once, kept for ever (treasures.js)
  discovered: [], // the things to discover that you have found (treasures.js)
  tales: {}, // the hidden princesses: how far you are with each (tales.js)
  favs: [], homes: {}, // who you helped at home, and how far you are (habitat.js)
  meals: [], feastAt: {}, // FOOD: which meals were given, and when a family last gave one more feast
  helped: 0, nine: true, pace: { n: 60, d: 12, g: 30, t: 10, u: 4, at: now }, done: [],
});
// A save from before the lanterns and the temples: what it had stays as it was, the new things come beside it.
function renew(p, list, shown) {
  Object.assign(p, found(p)); // from before the lucky cats
  p.homes ??= {}; p.tales ??= {}; // from before the visitors, and the princesses
  onePal(p, list);
  p.guards ??= {}; // from before the lands on the other turtles
  if (!p.bag.feasts) { // FOOD: from before food had to be found. Snacks stay; saved star pieces, and what is done already, become feasts, once
    Object.assign(p.bag, emptyFood()); p.feastAt = {}; const got = {};
    for (const o of [oldFeasts(p.bag.shards), ...dueMeals(p, firstFamily(list, BY_ID), true).map(g => g.feasts)]) for (const f in o) got[f] = Math.min(LIMIT_FEASTS, (got[f] | 0) + o[f]);
    const more = oldDishes(p.bag.shards), had = p.bag.dumplings | 0, few = Math.min(oldSnacks(p.bag.shards), Math.max(0, LIMIT.dumplings - had)); Object.assign(p.bag.feasts, got); Object.assign(p.bag.dishes, more); p.bag.dumplings = had + few;
    if (p.started && (few || Object.keys({ ...got, ...more }).length)) p.present = { ...p.present, feasts: got, dishes: more, ...(few && { dumplings: few }) };
  }
  if (!p.nine) { // from when a study page had ten stars, one of them for a won fight
    p.nine = true;
    const n = fullByNow(p.pages) * PAGE_GIFT.lanterns.gold;
    if (n) { p.bag.lanterns.gold = Math.min(LIMIT.lanterns, (p.bag.lanterns.gold | 0) + n); p.present = { ...p.present, lanterns: { gold: n } }; }
  }
  const mended = mendHero(p.hero, shown); // before the line below: this one is for every save, also one that is up to date. true: tell the phone
  if (p.hero?.before && p.depths?.run?.base > p.hero.level) Object.assign(p.depths.run, { base: p.hero.level, fight: null }); // LEVELS: a walk below that was begun before goes on at your level now, the same room once more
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
  crew: p => (p.crew ? { news: p.crew.news ?? [] } : null), // THE PARTY (crew.js): what its members did. Never an id
  coins: p => p.coins | 0, house: p => p.house ?? null, // HOUSE
  skyrace: p => ({ best: p.skyrace?.best ?? {} }), // the ring race: your best time on each course
  fishing: p => ({ book: p.fishing?.book ?? {}, bag: p.fishing?.bag ?? {} }), // the fish book, and the fish you carry
  depths: showDepths, wicks: showWicks, charge: showCharge,
  hero: p => (p.hero ? { ...p.hero, v: 2 } : null), // BAG: v says that learning works here, also to a save of before
  bag: p => p.bag, team: p => p.team, trust: p => p.trust, spar: p => p.spar, book: p => p.book, gone: p => p.gone, hold: p => p.hold,
  back: (p, W) => Object.fromEntries(Object.entries(p.got).map(([id, at]) => [id, at + W.backOf(id)])), // a find's id -> when it is there again
  keepers: p => p.keepers, things: p => p.things, spots: p => p.spots, wonders: p => p.wonders, share: p => p.share, started: p => p.started,
  meals: p => p.meals ?? [],
  helped: p => p.helped ?? 0, favs: p => p.favs ?? [], party: p => p.party, pages: p => p.pages, temples: p => p.temples, guards: p => p.guards ?? {}, roads: p => p.roads, trials: p => p.trials, giants: p => p.giants ?? {}, woke: p => p.woke, lamps: p => p.lamps ?? [], cats: p => p.cats, treasures: p => p.treasures, owned: p => p.owned, homes: p => p.homes ?? {}, tales: p => p.tales ?? {}, discovered: p => p.discovered ?? [], beat: p => p.beat && { id: p.beat.id, until: p.beat.until },
};
// LAST SEEN: only roughly how long ago leaves the service, so nobody can work out a clock time: steps of five minutes, after an hour whole hours, after two days whole days
export const rough = ms => { const a = Math.max(0, ms), step = a < 36e5 ? 3e5 : a < 1728e5 ? 36e5 : 864e5; return Math.floor(a / step) * step; };
// both times go to their five minutes of the clock first: else whoever asks every second sees the very second at which a step jumps
export const agoOf = (now, at) => rough(Math.floor(now / 3e5) * 3e5 - Math.ceil(at / 3e5) * 3e5);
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

// Animals never fight each other any more: `spar`, `duel` and `fight` begin nothing. What was still open when that changed may come in and is paid.
// { turns: true } is only for the tests of the old rules, until those are cleared away.
export function createCore(db, world = WORLD, realtime = null, { turns = false } = {}) {
  const HOMES = world.HOMES ?? [], lands = Object.values(world.LANDS ?? LANDS), PLACES = [HOMES, ...lands.map(l => l.HOMES)].filter(l => l.length), finds = new Map([...lands.flatMap(l => l.FINDS), ...(world.FINDS ?? []), ...LODES].map(f => [f.id, f])), trials = new Map((world.TRIALS ?? TRIALS).map(t => [t.id, t])), spots = new Map((world.SPOTS ?? []).map(s => [s.id, s])), wonders = new Map((world.WONDERS ?? []).map(w => [w.id, w])), places = new Map([...lands.flatMap(l => l.DISCOVER ?? []), ...(world.DISCOVER ?? [])].map(q => [q.id, q]));
  const W = { backOf: id => { const f = finds.get(id); return !f ? 0 : f.kind === 'dish' ? dishBack(id) : f.kind === 'feast' ? ONCE : f.area === 'camp' && f.kind !== 'chest' ? CAMP_BACK : MATERIALS[f.kind]?.back ?? BACK[f.kind] ?? BACK.crystal; } };

  // One action. x: { t (the transaction), p (the player), list (his creatures), now, roll, args, staff, part(...names), changed(creature) }
  const act = {
    hero(x) {
      if (!realtime) no('locked');
      const h = x.p.hero ??= heroOf(x.p);
      if (isId(x.args.who) && !mayBe(x.p, x.args.who)) no('locked'); // only people who came along
      if (x.args.open !== undefined && !x.tester) no('locked');
      if (x.args.enter !== true) changeHero(h, x.args);
      if (x.tester) h.tester = true;
      h.v = 2; // BAG
      x.part('hero');
      return {};
    },
    async hunt(x) { await settleHeld(x, endIt); return beginHunt(x, { wildFor: await withTales(x.args.ids), engine: await realtime?.() }); },
    async deep(x) { return (await import('./depths.js')).goDeep(x, await realtime?.()); },
    async wicks(x) { return (await import('./wicks_run.js')).goWicks(x, await realtime?.()); },
    async huntEnd(x) { if (isWick(x.args.hunt)) return (await import('./wicks_run.js')).endWick(x, await realtime?.(), { gather }); if (isRoom(x.args.hunt)) return (await import('./depths.js')).endRoom(x, await realtime?.(), { gather }); return endIt(x); },
    async start(x) {
      const { p } = x, species = x.args.species;
      if (p.started) no('started');
      if (!STARTERS.includes(species)) no('bad');
      p.started = true;
      p.bag.crystals = 5; p.bag.dumplings = 6; p.bag.dishes[BY_ID[species].family] = 1; // the first favourite dish shows what one does
      const c = await x.add({ species, level: 3, temper: ['brave', 'playful', 'calm'][Math.floor(x.roll() * 3)], hue: 'plain', from: 'camp', hearts: 1 });
      x.part('bag', 'started');
      return { creature: c };
    },
    habitat(x) { return helpHome(x, no, MAX_CREATURES); }, // somebody at home, somewhere in the world: help, and it asks to come along
    async order(x) { return (await import('./orders.js')).goOrder(x, no); }, // a guest in Chen's Garden asks for something, and you bring it
    async fishing(x) { return (await import('./fishing.js')).goFishing(x, no); }, // a cast, and the fish played again here; for an animal or for the cook
    async skyrace(x) { return (await import('./skyrace.js')).goSkyrace(x, no); }, // the ring race: a flight begins, and is flown again here
    async snow(x) { return (await import('./snow.js')).goSnow(x, no); }, // the girl in the cage, her snowman and the palace of ice
    async crew(x) { return (await import('./crew.js')).goCrew(x, no); }, // THE PARTY: friends who do the stories of the princesses together
    async board(x) { return (await import('./boards.js')).goBoard(x, no); }, // BOARD GAMES: chess at the stone tables in the parks
    async rose(x) { return (await import('./rose.js')).goRose(x, no); }, // the Hundred-Year Night: Elowen, the dream and the forest that wakes for a day
    async tale(x) { return (await import('./tales.js')).helpTale(x, no); }, // a hidden princess: one small kind thing, one page in the story book
    befriend() { no('gone'); }, // the old song with a crystal, from a page that was still open. Nobody comes along like that any more: habitat.js
    gather(x) {
      const { p, now } = x, ids = x.args.ids, sent = x.args.by === undefined ? null : x.mine(x.args.by), by = sent && BY_ID[sent.species].family; // by: the companion you sent
      if (!Array.isArray(ids) || !ids.length || ids.length > 30 || !ids.every(isId)) no('bad');
      const found = [];
      for (const id of new Set(ids)) {
        const f = finds.get(id);
        if (!f || now < (p.got[id] ?? -Infinity) + W.backOf(id)) continue; // not there (yet): no harm done
        if (p.pace.g < 1) break; // nobody picks up so much in so little time
        if (f.kind === 'dumpling') continue; // FOOD
        p.pace.g--; p.got[id] = now;
        if (f.kind === 'chest') found.push({ id, kind: 'chest', ...x.give({ crystals: 3, dumplings: 4, lanterns: { paper: 2 } }) });
        else if (f.kind === 'dish' || f.kind === 'feast') { const of = familyAt(id); if (of) found.push({ id, kind: f.kind, family: of, ...x.give({ [f.kind === 'dish' ? 'dishes' : 'feasts']: { [of]: 1 } }) }); }
        else if (MATERIALS[f.kind]) { if (sent && by === MATERIALS[f.kind].hand) x.star(sent.species, 'shown'); found.push({ id, kind: f.kind, ...x.give({ stones: { [f.kind]: MATERIALS[f.kind].n + (by === MATERIALS[f.kind].hand ? 1 : 0) } }) }); }
        else found.push({ id, kind: f.kind, ...x.give(f.kind === 'crystal' ? { crystals: 1, ...((p.bag.lanterns.paper | 0) < SPARE ? { lanterns: { paper: 1 } } : {}) } : {}) });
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
      p.team = { fight: fight.slice(), walk: walk.slice(0, 1) }; // an old page may still send three
      p.party = party ? party.slice() : [...new Set([...(x.args.fight ? fight : []), ...p.party])].slice(0, PARTY);
      x.part('team', 'party');
      return {};
    },
    follow: x => follow(x, no), // { id } goes with you: grow.js
    rest(x) { // at the camp: everybody is well and has breath again
      return { well: x.well(x.list) };
    },
    feed(x) { // { id, n }: snacks. { id, dish: family }: one favourite dish
      const { p } = x, c = x.mine(x.args.id), n = x.args.n ?? 1, dish = x.args.dish;
      const eat = Math.min(n, snacksFor(c)); // never more than the next level takes, whatever a page asks
      if (!Number.isInteger(n) || n < 1 || n > 50) no('bad');
      if (dish !== undefined && (!isFamily(dish) || n !== 1)) no('bad');
      if (dish ? !(p.bag.dishes[dish] > 0) : p.bag.dumplings < n) no('no_dumplings');
      if (c.level >= MAX_LEVEL && !(isWorn(c) && !dish)) no('not_ready');
      if (dish) p.bag.dishes[dish]--; else p.bag.dumplings -= eat;
      x.part('bag');
      x.well([c]); // food makes it well again
      const xp = x.xp([c.id], dish ? dishXp(dish, BY_ID[c.species].family) : eat * DUMPLING_XP);
      x.star(c.species, 'fed', ...(learnt(x.mine(c.id)).length > 4 ? ['shown'] : [])); // it knows something of its own by now, and shows it
      return { id: c.id, xp, ...(dish ? { dish, loved: dish === BY_ID[c.species].family } : {}) };
    },
    grow(x) { // the level, and one feast of its family. The feast goes only when it evolves
      const { p } = x, c = x.mine(x.args.id), s = BY_ID[c.species];
      if (!canGrow(c)) no('not_ready');
      if (!(p.bag.feasts[s.family] > 0)) no('no_feast');
      p.bag.feasts[s.family]--;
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
      if (!turns) no('old');
      const { p, now } = x;
      if (!isId(x.args.wild)) no('bad');
      const w = wildFor(p, x.args.wild, now);
      if (!w || p.gone.includes(w.id)) no('gone');
      // it brings two friends of the same area
      const R = rng(w.seed ^ 77), near = shuffle(R, Object.values(BY_ID).filter(s => s.id !== w.species && s.rarity === 'common' && s.homes[w.area === 'camp' || w.area === 'moon' ? 'meadow' : w.area])), extra = Object.values(BY_ID).filter(s => s.rarity === 'common' && s.id !== w.species);
      const pals = [...new Set([...near, ...shuffle(R, extra)])].slice(0, 2);
      const b = [{ id: w.id, species: w.species, stage: 0, level: Math.min(MAX_LEVEL, w.level), temper: w.temper, hue: w.hue }, ...pals.map((s, i) => ({ id: `${w.id}+${i + 1}`, species: s.id, stage: 0, level: Math.max(1, Math.min(MAX_LEVEL, w.level) - 2), temper: 'calm', hue: 'plain' }))];
      p.hold = { id: w.id, until: Math.max(w.until, now + 5 * MIN) }; // it waits for you, even when its time is over
      x.part('hold');
      return x.duel({ kind: 'spar', vs: w.id, species: w.species, a: x.three(), b });
    },
    async rivals(x) {
      if (!turns) return { rivals: [] };
      const day = Math.floor(x.now / DAY), all = await x.t.rivals(x.staff, 40);
      return { rivals: shuffle(rng(hash('rivals', x.staff, day)), all).slice(0, 8).map(r => ({ id: 'r:' + r.id, name: r.name, team: r.team.map(small), done: x.p.met[r.id] === day })) };
    },
    async duel(x) {
      if (!turns) no('old');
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
        const first = won && !p.keepers[d.vs], k = KEEPER[d.vs];
        if (won) p.keepers[d.vs] = (p.keepers[d.vs] ?? 0) + 1; else p.lost[d.vs] = (p.lost[d.vs] ?? 0) + 1;
        out.first = first;
        out.xp = x.xp(ids, (won ? (first ? 46 : 26) + lvl * (first ? 7 : 4) : 16 + lvl * 3) + extra);
        const today = p.met[d.vs] === day;
        if (won) p.met[d.vs] = day;
        if (first) out.got = x.give({ crystals: 2, dumplings: 2, thing: k.gift });
        else if (won && !today) out.got = x.give({ crystals: 1 }); // once per day of the isles
        x.part('keepers');
      } else if (d.kind === 'rival') {
        const id = d.vs.slice(2), today = p.met[id] === day;
        out.xp = x.xp(ids, (won ? 60 : 34) * (today ? 0.4 : 1) + extra);
        if (!today) { p.met[id] = day; out.got = x.give(won ? { crystals: 1 } : {}); }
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
      if (x.args.id === 'star') no('not_now'); // the falling star is out of the game; a page of before that day may still ask, and knows this answer
      if (!w) no('bad');
      if (w.kind === 'sleeper' || w.kind === 'choir') { // it wants to hear its own notes (yesterday's too: you may have begun before midnight)
        const played = x.args.tune, right = [now, now - DAY].some(ms => { const t = tuneOf(w.kind, w.id, ms); return Array.isArray(played) && played.length === t.length && t.every((v, i) => v === played[i]); });
        if (!right) no('tune');
      }
      if (p.wonders[w.id] === day) return { id: w.id, again: true };
      const first = p.wonders[w.id] === undefined;
      p.wonders[w.id] = day;
      x.part('wonders');
      const thing = first ? WONDER_GIFTS[w.kind] : null;
      return { id: w.id, first, got: x.give(thing && !p.things.includes(thing) ? { thing, crystals: 1 } : { crystals: first ? 3 : 1 }) };
    },
    async release(x) {
      const { p } = x, c = x.mine(x.args.id);
      if (x.list.length <= 3) no('last_three');
      await x.t.removeCreature(c.id);
      x.list.splice(x.list.indexOf(c), 1); x.left.push(c.id);
      p.team = { fight: p.team.fight.filter(id => id !== c.id), walk: p.team.walk.filter(id => id !== c.id) }; p.favs = p.favs.filter(id => id !== c.id); x.part('favs');
      p.party = p.party.filter(id => id !== c.id);
      if (!p.party.length) p.party = p.team.fight.length ? p.team.fight.slice() : [x.list[0].id];
      for (const o of x.list) if (p.team.fight.length < 3 && !p.team.fight.includes(o.id)) p.team.fight.push(o.id);
      x.part('team', 'party');
      return { id: c.id, got: x.give({ crystals: c.stage ? 3 : 1 }) };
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
      if (!turns) no('old');
      const { p, now } = x, { wild, trainer, guard, giant } = x.args;
      let f;
      if (giant !== undefined) { // in the table it is a trainer called `giant.<id>`
        const g = isId(giant) && !own(GIANT, giant)?.realtime && own(GIANT, giant);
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
        x.star(w.species, 'seen', ...meetingStars(now), ...(w.stage ? ['big'] : []));
        f = { kind: 'wild', vs: w.id, skill: w.elder ? 'hard' : 'easy', theirs: [{ id: w.id, ...small(w), area: w.area, ...(w.elder ? { elder: true } : {}) }], luck: null };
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
    help(x) { return palHelp(x, no); }, // the one that walks with you brings something (grow.js, PAL)
    puzzle(x) { // { who, visit: how often you solved one of his, answer }: somebody at a temple, a guard or a keeper asks a small puzzle (habitat.js). Solved: what a won battle used to bring
      const { p, now } = x, { who, visit, answer } = x.args, a = isId(who) && askerOf(who), n = a && solvedBy(p, who);
      if (!a || !Number.isInteger(visit) || visit < 0 || visit > n) no('bad');
      if (visit < n) { x.part('temples', 'guards', 'keepers', 'roads'); return { who, won: true, again: true }; } // an answer that never arrived: it was right already
      if (a.who === 'temple') { const is = trainerAt(TRAINER[who], now, { won: p.temples, roads: p.roads }); if (!is.there) no(is.why === 'road' || is.why === 'first' ? 'locked' : 'not_now'); }
      if (a.who === 'keeper' && KEEPER[who].n > 1 && !p.keepers[`${KEEPER[who].area}${KEEPER[who].n - 1}`]) no('locked');
      if (!solved(puzzleBy(who, n), answer)) no('tune');
      const out = { who, won: true, first: !n }, day = Math.floor(now / DAY), learn = k => x.learn(out, p.team.walk.map(id => ({ id, n: k })));
      if (a.who === 'temple') {
        const t = TRAINER[who], more = feastAgain(p, Object.keys(FEAST_AGAIN).find(f => FEAST_AGAIN[f] === who), now); /* the first time it only starts the 20 hours: that feast is in MEALS */ p.temples[who] = { n: n + 1, at: now }; out.got = x.give(n ? { ...givesAgain(t), ...more } : { ...t.gives, dumplings: 2 });
        const next = !n && t.rank === 'hard' ? TEMPLE[t.area].next : null;
        if (next && !p.roads.includes(next)) { p.roads.push(next); out.road = next; }
        x.part('temples', 'roads'); learn(20 + 20 * a.size);
      } else if (a.who === 'guard') {
        const was = p.guards[who]; out.got = x.give(was ? guardAgain(was, now) : GUARD[who].gives);
        p.guards[who] = { n: n + 1, at: now, gave: !was || now - (was.gave ?? was.at) >= DAY ? now : was.gave ?? was.at };
        x.part('guards'); if (!was) learn(30);
      } else {
        const k = KEEPER[who], today = p.met[who] === day; p.keepers[who] = n + 1; p.met[who] = day;
        if (!n) out.got = x.give({ crystals: 2, dumplings: 2, thing: k.gift });
        else if (!today) out.got = x.give({ crystals: 1 }); // once per day of the isles
        x.part('keepers'); if (!n || !today) learn(n ? 20 : 40);
        for (const q in p.met) if (p.met[q] < day - 3) delete p.met[q];
      }
      return out;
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
          x.beat = w.species; // HOUSE: coins
          p.gone = fresh([...p.gone, w.id], now);
          out.got = x.give({ stones: { ...leaves(x, w), ...(w.elder ? { star: 1 } : {}) } });
          x.part('gone');
        }
        x.part('hold');
      }
      p.fight = null;
      p.fought = now;
      await x.t.endFight(f.id, out, now);
      return out;
    },
    catch() { no('gone'); }, // a lantern thrown at an animal: that is over, for everybody and everywhere. Nothing is looked at and nothing is taken
    craft(x) { // { make: 'jade', n } at the camp fire or a workbench
      const { p } = x, { make: kind, n = 1 } = x.args;
      if (!isId(kind) || !own(LANTERNS, kind) || !Number.isInteger(n) || n < 1 || n > 20) no('bad');
      if (canMake(kind, p.bag) < n) no('no_stones');
      if ((p.bag.lanterns[kind] | 0) + n > LIMIT.lanterns) no('full'); // the stones stay yours
      p.bag = make(kind, p.bag, n);
      x.part('bag');
      return { made: kind, n };
    },
    light(x) { // a lantern is a light: { lantern, use: 'set', land, at: [x, y, z] } puts it down, { take: id } picks it up again, { lantern, use: 'lead' } lets its light fly before you
      const { p } = x, { lantern, use, land, at, take } = x.args, o = { bag: p.bag, lamps: p.lamps };
      if (take === undefined && (!isId(lantern) || !['set', 'lead'].includes(use) || use === 'set' && land !== 'isles' && !own(LANDS, isId(land) ? land : ''))) no('bad');
      const r = take !== undefined ? takeLamp(o, take) : use === 'set' ? setLamp(o, { lantern, land, at }) : leadLamp(o, lantern);
      if (typeof r === 'string') no(r);
      p.bag = r.bag; x.part('bag');
      if (r.lamps) { p.lamps = r.lamps; x.part('lamps'); }
      return { ...(use === 'lead' && take === undefined ? { lit: lantern } : { id: r.id }), ...(r.back ? { back: r.back } : {}) };
    },
    async scan(x) { // { wild } or { id } (one of your own): a look at it, for its study page
      const { p, now } = x;
      if (x.args.id !== undefined) {
        const c = x.mine(x.args.id);
        x.star(c.species, 'seen', 'caught', ...(c.stage ? ['grown'] : []), ...((c.hearts | 0) >= 5 ? ['friend'] : []));
        return { species: c.species };
      }
      if (!isId(x.args.wild)) no('bad');
      const w = (await withTales())(p, x.args.wild, now), was = w ? null : among(l => wildThen(x.args.wild, now, l)); // was: met without a connection, told later
      if (!w && !was) no('gone');
      if (BY_ID[(w ?? was).species].foe) no('bad'); // THE HERD: no page to look for
      x.star((w ?? was).species, 'seen', ...meetingStars(w ? now : was.since), ...((w ?? was).stage ? ['big'] : []));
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
    discover(x) { // { id, answer }: a cave that sang, the log of a ship, ... answer: how the stones of a ruin stand
      const { p } = x, row = isId(x.args.id) ? places.get(x.args.id) : null, r = row && discover(p, row, x.args.answer);
      if (!r) no('bad');
      if (r.again) return { id: row.id, again: true };
      p.discovered = r.discovered; x.part('discovered');
      return { id: row.id, ...(r.gift ? { got: x.give(r.gift) } : {}) };
    },
    meet(x) { // { id }: somebody who comes along when your strongest friend is strong enough
      const { p } = x, r = isId(x.args.id) ? meetSomebody(p, x.args.id, strongest(x.list)) : null;
      if (!r) no('bad');
      const fresh = x.keep(r);
      return { id: x.args.id, joined: r.joined, need: r.need, best: r.best, ...(r.had ? { again: true } : {}), ...(fresh ? { fresh } : {}) };
    },
    // ---- HOUSE: your own island (house.js). Who visits only looks: there is no action here that changes somebody else's
    async houses(x) { return { houses: (await x.t.houses(x.staff, 40)).map(({ id, name }) => ({ id, name })) }; },
    // ---- LAST SEEN: who has "Play together" on is in the list of when you were last here (echo/last_seen.js), and only who is in it can read it. { off: true }: out of it again
    async seen(x) {
      const { off } = x.args; if (off === true) { delete x.p.together; return { seen: [] }; }
      if (off !== undefined) no('bad'); // anything else is not a choice: who is in the list stays as it was
      x.p.together = true; return { seen: (await x.t.seen(x.staff, 40, x.now)).map(({ name, at }) => ({ name, ago: agoOf(x.now, at) })) };
    },
    async house(x) { // {}: your own, made the first time. { visit }: what stands at somebody else's
      const { p } = x, { visit } = x.args;
      if (visit !== undefined) {
        const h = isId(visit) ? await x.t.house(visit) : null;
        if (!h) no('gone');
        return { visit: { name: h.name, room: roomOf(h.id), ...shown(h.house) } };
      }
      const first = !p.house;
      if (first) { p.house = newHouse(p); p.coins = Math.min(PURSE, (p.coins | 0) + FIRST); x.part('coins'); }
      x.part('house');
      return { first, room: roomOf(x.staff) };
    },
    deco(x) { const h = deco(x.p, x.args); if (typeof h === 'string') no(h); x.p.house = h; x.part('house'); return {}; },
    buy(x) { const r = buy(x.p, x.args.thing); if (typeof r === 'string') no(r); Object.assign(x.p, r); x.part('house', 'coins'); return { thing: x.args.thing }; },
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
      out.got = x.give(out.first ? { ...g.gives, dumplings: 5 } : now - q.at > AGAIN_AFTER ? { ...AGAIN, ...feastAgain(p, g.family, now) } : {});
      if (out.first || now - q.at > AGAIN_AFTER) q.at = now;
      q.n++; q.lost = 0;
      if (GIANTS.every(o => p.giants[o.id]?.n)) { p.owned ??= { wear: [], people: [] }; if (!p.owned.people.includes(ALL_FIVE.people)) { p.owned.people.push(ALL_FIVE.people); out.people = ALL_FIVE.people; x.part('owned'); } } // all five
    } else {
      if (lost && ++q.lost >= HINT_AFTER) out.hint = (q.lost - HINT_AFTER) % 2 ? HINT_ORDER : g.hints[part];
      x.well(x.list); // you are carried outside, and nothing is lost
    }
    x.part('giants');
  }

  const small = c => ({ species: c.species, stage: c.chief ? BY_ID[c.species].wild || 0 : c.stage, /* PACKS: who leads one is grown; as a friend it begins like every other */ level: c.level, temper: c.temper, hue: c.hue });
  const isWorn = c => c.left !== undefined || c.used !== undefined;
  const worn = ({ left: _, used: __, ...c }, left = 1, used = {}) => ({ ...c, ...(left < 1 ? { left: left > 0 ? Math.max(0.001, round(left)) : 0 } : {}), ...(Object.keys(used).length ? { used } : {}) }); // how it came out of a fight
  const among = f => { for (const l of PLACES) { const w = f(l); if (w) return w; } return null; }; // the isles first, then every land on its own
  // the end of a fight: also of one that waited for the win of a friend (TOGETHER, rules/shared.js)
  const endIt = async x => { const out = await endHunt(x, { wildFor: await withTales(x.args.open?.animals?.map?.(a => a?.id)), engine: await realtime?.(), fresh, giantResult }); if (out.fallen && !out.again) { const T = await import('./tale_foes.js'); for (const q of out.fallen) if (T.fell(x.p.tales ??= {}, q.id)) x.part('tales'); } if (out.won && out.giant && !out.again) (x.fell ??= []).push(out.giant); /* THE PARTY */ if (out.giant === 'uninvited') (await import('./rose.js')).threadFell(x, out); if (out.giant === 'ashyoke') (await import('./snow.js')).keyFell(x, out); return out; };
  const withTales = async ids => { const T = await import('./tale_foes.js'), K = isKeep(ids?.[0]) ? await import('./keep.js') : null; /* the demon castle: nobody else needs its list */ return (p, id, now) => K ? K.foeById(id, now) : T.foeOf(p.tales, id, heroOf(p).level) ?? wildFor(p, id, now); }; // who stands before a hidden princess: only to fight, never to befriend
  const wildFor = (p, id, now) => among(l => wildById(id, now, l) ?? elderById(id, now, l)) ?? (p.hold?.id === id && now < p.hold.until ? heldWild(id, now) : null);
  function heldWild(id, now) { // one that waited for you after sparring, though its window is over
    for (let k = 1; k <= 2; k++) { const w = among(l => wildsAt(now - k * 5 * MIN, l).find(v => v.id === id)); if (w) return w; }
    return among(l => wildThen(id, now, l)); // BUSY: a short life
  }

  // THE PARTY: these may move a story, so everybody of the party is locked as well. fights: only when one that matters to a story is open
  const PARTY_OF = { crew: a => ({ who: typeof a.who === 'string' ? a.who : null }), hello: () => ({}), snow: () => ({}), rose: () => ({}), tale: () => ({}), hunt: () => ({ fights: true }), huntEnd: () => ({ fights: true }) };
  async function run({ staff, mark = null, tester = false, shown = false, name = '', action, args = {}, now, roll = Math.random }) {
    if (typeof action !== 'string' || (action !== 'hello' && !own(act, action))) no('bad', 'Unknown action.');
    if (!args || typeof args !== 'object' || Array.isArray(args)) no('bad');
    const rid = args.rid;
    if (rid !== undefined && (typeof rid !== 'string' || rid.length < 4 || rid.length > 40)) no('bad');
    const dice = typeof roll === 'function' ? roll : () => roll;
    return db.tx(staff, async t => {
      const p = await t.player() ?? newPlayer(now), list = await t.creatures(), x = { t, p, list, now, args, staff, tester, roll: dice, left: [], stars: [] };
      const mended = renew(p, list, shown); // shown: LEVELS, rebase in mood.js
      if (mark && p.mark !== mark) p.mark = mark;
      const crew = p.crew || action === 'crew' ? await import('./crew.js') : null, along = async a => (crew && (action === 'crew' || t.near) ? Object.assign(a, await crew.view(x, action === 'crew')) : a); // along: who is in it now, never kept with an old answer
      // the same call again: the same answer, with everything as it is now
      const before = rid && p.done.find(d => d.rid === rid);
      if (before && mended) await t.savePlayer(p);
      if (before) return along(answer(x, mended === true ? { ...before.out, crown: true } : before.out, Object.keys(PARTS), list, true));
      if (!pace(p, now, action)) no('slow');
      const parts = new Set(), touched = new Map();
      x.part = (...names) => { for (const n of names) parts.add(n); };
      if (mended) x.part('hero');
      if (p.dirty) { x.part(...p.dirty.filter(k => PARTS[k])); if (!args.more && !args.ready) delete p.dirty; /* those two answers the phone throws away (store.js) */ }
      if (p.hero && !!p.hero.tester !== tester) { if (tester) p.hero.tester = true; else { if (p.hero.open) changeHero(p.hero, { open: false }); delete p.hero.tester; } x.part('hero'); }
      x.changed = c => { const i = list.findIndex(o => o.id === c.id); if (i < 0) list.push(c); else list[i] = c; touched.set(c.id, c); return c; };
      x.mine = id => (isId(id) && list.find(c => c.id === id)) || no('not_yours');
      x.add = async c => {
        const n = x.changed({ id: await t.newId(), stage: 0, xp: 0, at: now, ...c });
        p.book[n.species] = (p.book[n.species] ?? 0) | bookBits(n);
        if (p.team.fight.length < 3) p.team.fight.push(n.id);
        if (!p.team.walk.length) p.team.walk.push(n.id);
        if (p.favs.length < 3) { p.favs.push(n.id); x.part('favs'); } // the first few are at hand by themselves
        if (p.party.length < PARTY) p.party.push(n.id);
        x.part('book', 'team', 'party');
        return n;
      };
      x.friend = species => { // somebody whose home you helped comes along. Never `spar` or `beaten`: that is another story
        x.star(species, 'caught', 'helped');
        if (p.hero) { befriended(p.hero); x.part('hero'); }
      };
      x.party = () => p.party.map(id => list.find(c => c.id === id)).filter(Boolean).map(c => ({ id: c.id, ...small(c), ...(c.moves ? { moves: c.moves } : {}), ...(c.left !== undefined ? { left: c.left } : {}), ...(c.used ? { used: c.used } : {}) }));
      x.well = l => { const ids = []; for (const c of l) if (isWorn(c)) { x.changed(worn(list.find(o => o.id === c.id))); ids.push(c.id); } return ids; };
      x.star = (species, ...stars) => { // stars on the study page of a kind; what is new goes with the answer
        if (BY_ID[species]?.foe) return; // THE HERD: it has no page
        const was = p.pages[species] | 0, is = withStars(was, stars);
        if (is === was) return;
        p.pages[species] = is;
        x.part('pages');
        if (is === withStars(was, ['big'])) return; // that a grown one was there is no star
        x.stars.push({ species, fresh: STARS.map(s => s[0]).filter(k => hasStar(is, k) && !hasStar(was, k)), n: starsOf(is), ...(isFull(is) && !isFull(was) ? { full: true, got: x.give(PAGE_GIFT) } : {}) });
      };
      x.learn = (out, l) => { // [{ id, n }]: out.xp, and which moves are new
        out.xp = []; out.learned = [];
        for (const { id, n } of l) {
          const c = list.find(o => o.id === id), was = c?.level;
          out.xp.push(...x.xp([id], n * LEARN));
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
        for (const bag of ['dishes', 'feasts']) if (g[bag]) { out[bag] = {}; for (const k in g[bag]) { b[bag][k] = Math.min(bag === 'dishes' ? LIMIT_DISHES : LIMIT_FEASTS, (b[bag][k] | 0) + g[bag][k]); out[bag][k] = g[bag][k]; } } // FOOD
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
      let out; await crew?.begin(x);
      if (action === 'hello') {
        out = {};
        if (p.started && p.bag.crystals < LOW && now >= p.helped + 10 * MIN) { p.helped = now; out.gift = x.give({ crystals: LOW + 1 - p.bag.crystals }); }
        const late = x.keep(settle(p)); if (late) out.found = late; // something new in a chest you opened before
        if (p.present) { out.present = p.present; delete p.present; }
        if (now - (p.seen ?? now) > AWAY) x.well(list);
        const seen = p.seen ?? now, n = p.share ? Math.min(5, await t.visits(staff, seen)) : 0; // colleagues who played with your team: only how many
        p.seen = now;
        if (n) out.visits = { n, got: x.give({ crystals: 1 }) };
        tidy(p, now); await settleHeld(x, endIt); // TOGETHER
      } else {
        if (action !== 'start' && !p.started) no('not_started');
        const was = tally(p); // HOUSE: coins and rare things come from what was really beaten in this action
        out = await act[action](x);
        const meals = dueMeals(p, firstFamily(x.list, BY_ID)); if (meals.length) { out.meal = meals.map(({ id, ...g }) => ({ id, ...x.give(g) })); x.part('meals'); } // FOOD: a story, a temple or a secret place that is done
        const e = earned(p, was, x.beat);
        if (e.coins) { p.coins = Math.min(PURSE, (p.coins | 0) + e.coins); out.coinsWon = e.coins; x.part('coins'); }
        if (e.rare.length) out.rareWon = e.rare;
        // Only a traveller who opted in has this page. Derive XP from actual finds and
        // new discoveries, never an amount supplied by the browser or a repeated claim.
        if (p.hero && !['hunt', 'huntEnd', 'deep', 'wicks'].includes(action)) {
          const n = (action === 'gather' ? out.found.length * 3 : 0)
            + (['wonder', 'trial'].includes(action) && out.first ? 25 : 0)
            + x.stars.reduce((sum, s) => sum + s.fresh.length * 4, 0)
            + (['cat', 'chest', 'meet', 'discover'].includes(action) && !out.again ? 12 : 0);
          if (n) { Object.assign(out, gain(p.hero, n)); out.heroXP = n; x.part('hero'); }
        }
      }
      if (mended === true) out.crown = true; // the same word as after beating the Sovereign (hero.js): the phone tells it once
      if (x.stars.length) out.stars = x.stars;
      await crew?.share(x);
      p.rev++;
      if (rid && action !== 'hello' && !(action === 'crew' && args.do === 'look')) p.done = [...p.done, { rid, out }].slice(-12);
      for (const c of touched.values()) if (!x.left.includes(c.id)) await t.saveCreature(c);
      await t.savePlayer(p);
      return along(action === 'hello' || ['huntEnd', 'fightEnd'].includes(action) && out.again ? answer(x, out, Object.keys(PARTS), list, true) : answer(x, out, [...parts], [...touched.values()], false));
    }, PARTY_OF[action]?.(args) ?? null);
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

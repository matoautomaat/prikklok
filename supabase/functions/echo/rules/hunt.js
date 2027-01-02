// The real-time branch uses the same player row, per-player lock and fight ledger as field.js.
// Fighting is only fighting: a hunt ends in one reward and nothing in it helps to make a friend. A beaten animal is gone
// and leaves one or two things for making lanterns. Inputs never carry stats, damage or loot.
import { trophy } from './wear.js';
import { BY_ID } from './species.js';
import { GIANT, GIANTS, FIRST_FOUR, NEAR } from './giants.js';
import { LIE, meetingStars } from './catch.js';
import { heroOf, statsOf, reward } from './hero.js';
import { shareOf, fallenXP, worthOf, partOf, PART } from './mood.js';
import { oneOf, packIds, STILL } from './wilds.js';
const falls = () => import('./watch.js'); // WATCH: twice down beside a friend, and you watch
const shared = () => import('./shared.js'); // TOGETHER: who beats it beats it for everybody. Only fetched when a fight is over: the first picture does without

const no = code => { throw Object.assign(new Error(code), { code }); };
// Leave room for the auth token, action, hunt UUID and request ID.
export const HUNT_PART = 21000;
const MAX_TAPE = 240000;
// So long the service waits for the last answer of a fight: the phone keeps the recording (store.js) until it has a line again.
export const HUNT_KEEP = 3 * 864e5;
const HALF_SENT = 18e5; // a part of a recording that never got its end
// You begin something else, on this phone or on another device. The fight that was open may still come in afterwards, but only
// with what fits in the time before `until`: two fights at the same moment never count both.
export function shelve(p, now) {
  if (p.hunt && p.hunt.id === p.fight) {
    const { parts: _, ...h } = p.hunt;
    p.hunts = [...(p.hunts || []), { ...h, until: now }].slice(-3);
  }
  p.hunt = null;
}
export function tidyHunts(p, now) {
  if (p.hunt) {
    p.hunt.at ??= now; // from the first weeks, when it had no date
    delete p.hunt.failed; delete p.hunt.prefix; // songs that did not work out: there are none any more
    if (p.hunt.id !== p.fight) p.hunt = null;
    else if (now - p.hunt.at > HUNT_KEEP) p.hunt = p.fight = null;
  }
  if (p.hunts) p.hunts = p.hunts.filter(h => now - h.until < HUNT_KEEP);
  if (!p.hunts?.length) delete p.hunts;
  if (p.felled) p.felled = p.felled.filter(q => now - q.to < HUNT_KEEP); if (!p.felled?.length) delete p.felled; // TOGETHER: what fell in your last fights, for who fought beside you
  if (p.falls) p.falls = p.falls.filter(q => now - q.at < HUNT_KEEP); if (!p.falls?.length) delete p.falls; // WATCH
  if (p.near) p.near = p.near.filter(h => now - h.at < HUNT_KEEP);
  if (!p.near?.length) delete p.near;
  if (p.hunted) p.hunted = p.hunted.filter(q => now - q[1] < HUNT_KEEP);
  if (!p.hunted?.length) delete p.hunted;
  for (const h of [p.hunt, ...p.hunts || [], ...p.near || []]) if (h?.parts && !(now - h.sent < HALF_SENT)) { delete h.parts; delete h.sent; }
}
// When you really fought, from and to: two fights at the same moment never count both, whichever of them comes in first.
const SKEW = 1500, busyAt = (p, from, to) => (p.hunted || []).some(([a, b]) => from < b - SKEW && to > a + SKEW);
const fought = (p, from, tick) => { p.hunted = [...(p.hunted || []), [from, from + Math.ceil(tick * 1000 / 60)]].slice(-12); };

// ---- CARRY: the charges of your spells go with you from fight to fight. p.charge = { id: the fight that left them, at, v: { spell: uses }, was: the last few before it }.
// A fight only says which state it began from (`from`, the id), never how much that was. Both the beginning and the end come from here and from the replay.
// Began before the newer state was known (two phones, or an end that came in late): played again from the old one, and nothing gets fuller by it.
const NOTHING = { id: '', v: {} };
export const showCharge = p => (p.charge ? { id: p.charge.id, at: p.charge.at, v: p.charge.v } : null);
export function carried(p, from, at) {
  const c = p.charge || NOTHING; return (from === c.id ? c : c.was?.find(q => q.id === from && at < q.to) || c).v;
}
export function carry(x, hunt, from, v) {
  const { p, now } = x, c = p.charge || NOTHING; if (!v || c.id === hunt) return; const next = { ...c.v };
  for (const id in v) next[id] = from === c.id ? v[id] : Math.min(next[id] ?? v[id], v[id]);
  p.charge = { id: hunt, at: now, v: next, was: [...(c.was || []), { id: c.id, v: c.v, to: now }].slice(-3) }; x.part('charge');
}
const having = p => ({ from: p.charge?.id || '', charge: p.charge?.v || {} }); // for a fight whose beginning the service writes down itself

// ---- fights in the open world: no button and no wait. You come near a home and the phone asks for a ticket: the service says who is there,
// the seed and how strong you are. Nothing has begun and nothing is held. When a blow falls the phone begins at once
// (combat/profile_open.js puts everybody down), and only a fight in which an animal fell comes back, with the recording and where everybody stood.
// A ticket is for one fight, and good for three minutes. It lives in your own row (p.near), not in the ledger.
// No animal of yours stands in a fight: only you do. What three of them used to do for you is in your own arm and health now, so it is not harder.
const NOBODY = [];
export const ALONE = { attack: 1.14, hp: 1.3 };
export const aloneStats = s => ({ ...s, attack: Math.round(s.attack * ALONE.attack * 1000) / 1000, hp: Math.round(s.hp * ALONE.hp) });
export const TICKET = 180000, NEAR_MAX = 5, KEEP_MAX = 8;
export const isKeep = id => typeof id === 'string' && id.startsWith('keep.'); // a demon of the castle (keep.js): they come in larger groups
const mostOf = id => (isKeep(id) ? KEEP_MAX : NEAR_MAX);
export const SPENT_MAX = 8;
const AGAIN = 60000, EARLY = 300; // so long the same question gets the same ticket; the clock of a phone may be a little behind
// TOGETHER: an animal whose visit is over, while somebody else is still fighting it. Who joins him may fight it too. Nothing a page says counts for this:
// the ticket of the other one lies here, made by this service when the animal was there, and the animal is taken from it. Never one of a tale, that is his own.
async function stillFought(x, ids) {
  const l = ids.length && x.t.running ? await x.t.running(ids) : [], out = new Map();
  for (const w of l) if (ids.includes(w?.id) && !w.tale && !w.boss && Object.hasOwn(BY_ID, w.species) && x.now >= w.since && x.now < w.until + STILL) out.set(w.id, w);
  return out;
}
export async function readyHunt(x, { wildFor, engine }) {
  const { p, now, args: { land, version, map, ids, spent = [] } } = x; // spent: tickets this phone has already begun a fight with
  if (!engine?.open) no('locked');
  if (version !== engine.version || !Number.isSafeInteger(map)) no('old');
  if (typeof land !== 'string' || land.length > 20 || !Array.isArray(ids) || !ids.length || ids.length > mostOf(ids[0]) || new Set(ids).size !== ids.length || ids.some(i => typeof i !== 'string' || i.length > 60)) no('bad');
  if (!Array.isArray(spent) || spent.length > SPENT_MAX || spent.some(i => typeof i !== 'string' || i.length > 60)) no('bad');
  const big = Object.hasOwn(GIANT, ids[0]) ? giantFor(p, ids[0], now, engine) : null; // GIANT: in its lair, alone
  if (big && (ids.length > 1 || land !== (GIANT[big.id].land || 'peak'))) no('bad'); // BELLHART: it lives somewhere else
  let down = 0; if (big && p.falls) { const W = await falls(); if (x.args.over === true) W.close(p, big.id, now); if (W.mustWatch(p, big.id, now)) no('watch'); down = W.fallsOf(p, big.id, now); } // WATCH
  const here = big ? [] : ids.map(id => wildFor(p, id, now)), late = big ? null : await stillFought(x, ids.filter((id, i) => !here[i] && !p.gone.includes(id)));
  let animals = big ? [big] : here.map((w, i) => w ?? late.get(ids[i])).filter(w => w && !p.gone.includes(w.id)).map(w => ({ ...w, family: BY_ID[w.species].family, capturable: false }));
  if (!animals.length) no('gone');
  if (animals.some(w => w.id === 'ashyoke' || w.id === 'uninvited' || w.home?.startsWith('pk_horn') || w.full)) { // STORY FORM: Ashyoke and his guards, for who still needs the key; who else stands there is read from the tickets that this service gave
    const { needsNow, othersOf, storyOf } = await import('./story_form.js'); // not with the first picture: tests/sky/files.test.mjs
    const { level } = p.hero ??= heroOf(p), list = x.t.running ? await x.t.running(animals.map(w => w.id)) : [];
    animals = animals.map(w => storyOf(w, { level, needs: needsNow(w, p, now) }, othersOf(list, w.id, now), now));
  }
  if (animals.some(w => w.home !== animals[0].home) || new Set(animals.map(w => oneOf(w.id))).size < animals.length) no('bad'); // BUSY: never the same animal twice in one fight
  const hero = p.hero ??= heroOf(p), tries = hero.tester && hero.open && animals[0].demon && animals[0].level > hero.level, stats = aloneStats(statsOf(tries ? { ...hero, level: animals[0].level } : hero)) /* who tests the game, with everything open: in the demon castle you fight at the level of who stands there */, companions = NOBODY;
  const same = JSON.stringify([land, map, version, stats, companions, animals.map(w => [w.id, w.level])]);
  let h = p.near?.find(q => !q.out && !q.held && !q.parts && !spent.includes(q.id) /* AGAIN: a fight broken off before anybody fell begins again at once, on a new ticket. The old one stays as it was, for its fight may still be going on; who fell on one of them is dead on the other (endOpen) */ && now - q.at < AGAIN && JSON.stringify([q.land, q.map, q.version, q.stats, q.companions, q.animals.map(w => [w.id, w.level])]) === same);
  if (!h) {
    const seed = Math.floor(x.roll() * 4294967296) >>> 0;
    let id = 'open-' + now.toString(36) + '-' + seed.toString(36); while (p.near?.some(q => q.id === id)) id += 'b'; // two questions in one moment
    h = { id, at: now, land, version, map, seed, stats, companions, animals, ...(late?.size ? { late: [...late.keys()] } : {}) }; // late: they were given because of a friend
    const list = [...(p.near || []), h], done = list.filter(q => q.out).slice(-NEAR_MAX), held = list.filter(q => q.held && !q.out).slice(-NEAR_MAX); // held: it waits for the win of a friend
    p.near = [...done, ...held, ...list.filter(q => !q.out && !q.held).slice(-NEAR_MAX - 2)];
  }
  x.part('hero', 'charge');
  const { id: hunt, at, late: _, ...setup } = h;
  return { hunt, ready: true, at, setup, ...(down && { falls: down }) };
}
// GIANT: one of the five, for somebody who stands in its lair. `engine.bosses`: false = none in real time, a list = only these.
export function giantFor(p, id, now, engine) {
  if (engine.bosses === false || Array.isArray(engine.bosses) && !engine.bosses.includes(id)) no('asleep');
  if (p.lair?.id !== id || now - p.lair.at > NEAR) no('far');
  if (id === GIANTS[4].id && FIRST_FOUR.some(k => !p.giants[k]?.n)) no('asleep');
  return { id, boss: id, home: id, species: id, family: GIANT[id].family, level: GIANT[id].level, stage: 1, temper: 'brave', capturable: false, ...(GIANT[id].demon && { demon: true }) };
}
// The parts of a long recording, laid down in order -> the whole text, or { received } while there is more to come.
export function gather(h, a, now) {
  const { tape, part = 0, more = false } = a;
  const parts = part === 0 ? [] : h.parts || []; // the first part always begins the list anew
  if (!Number.isSafeInteger(part) || part < 0 || typeof more !== 'boolean' ||
      typeof tape !== 'string' || !tape.length || tape.length > HUNT_PART ||
      part * HUNT_PART + tape.length > MAX_TAPE || !/^[A-Za-z0-9_-]+$/.test(tape)) no('bad');
  if (part > parts.length) no('old'); // an earlier part is missing: the phone begins again
  if (more) {
    if (tape.length !== HUNT_PART || (part + 1) * HUNT_PART >= MAX_TAPE) no('bad');
    if (part === parts.length) parts.push(tape);
    else if (parts[part] !== tape) no('old');
    h.parts = parts; h.sent = now;
    return { received: part + 1 };
  }
  if (part !== parts.length) no('old');
  return parts.join('') + tape;
}
async function endOpen(x, h, { wildFor, engine, fresh, giantResult }) {
  const { p, now, args: { hunt, open, retreat } } = x;
  if (h.out) { x.part('charge'); return { ...h.out, again: true }; }
  const close = out => { h.out = out; for (const k of Object.keys(h)) if (!['id', 'at', 'out'].includes(k)) delete h[k]; return out; };
  if (h.held && x.args.together !== undefined && h.animals[0].boss && p.falls && (await falls()).inBattle(p, h.animals[0].boss, hunt)) h.claims = { ...h.claims, ...(await shared()).claimsOf(x.args.together) }; // WATCH: he fell too, came back on a new ticket and won it with that one
  if (h.held) return settleOpen(x, h, h.held, close, { fresh, giantResult }); // TOGETHER: played already, it only waits for the fight of a friend
  if (retreat === true) return close({ hunt, won: false, how: 'left' });
  const claims = (await shared()).claimsOf(x.args.together), tape = gather(h, x.args, now);
  if (typeof tape !== 'string') return { hunt, ...tape };
  if (!open || typeof open !== 'object' || !Number.isSafeInteger(open.at) || !Array.isArray(open.animals) || !open.animals.length || open.animals.length > mostOf(open.animals[0]?.id)) no('bad');
  if (open.at < h.at - EARLY || open.at > h.at + TICKET || open.at > now + EARLY) no('old');
  const asked = open.animals.map(a => a?.id).filter(id => id !== 'echo');
  if (!asked.length || asked.some(id => !h.animals.some(w => w.id === id))) no('bad');
  const big = h.animals[0].boss; // GIANT
  if (!big && asked.some(id => p.gone.includes(id) || h.dead?.includes(id) || !h.late?.includes(id) && !h.animals.some(w => w.id === id && w.tale) /* THE PARTY: a friend was first and that step is done. It stood on your own ticket, so your own win counts; a second one of yours is stopped by h.dead */ && !wildFor(p, id, open.at))) no('gone');
  let r, unchecked;
  if (big && h.version !== engine.version) return close({ hunt, won: false, how: 'old' }); // GIANT: it opens doors, so it has to be seen
  if (h.version !== engine.version) { // begun before an update: counts for the first one, without equipment (see endHunt)
    r = { result: 'win', casts: [], reactions: [], fallen: [asked[0]], tick: 60 };
    unchecked = true;
  } else {
    if (['taps', 'lantern', 'attempt'].some(k => x.args[k] !== undefined)) no('bad');
    r = await engine.open({ ...h, charge: carried(p, open.from ?? '', open.at) }, open, tape, engine.practice ? Infinity : 60 + Math.floor((now - open.at) * .06));
    const whole = r.result !== null; if (!whole && r.fallen.length) r.result = 'escape'; // it broke off after one had fallen (profile_record.js: broken)
    if (!['win', 'lose', 'escape'].includes(r.result)) no('bad');
    if (busyAt(p, open.at, open.at + r.tick * 1000 / 60)) no('gone');
    if (whole) carry(x, hunt, open.from ?? '', r.charge); // broken off: what you had stays what it was
  }
  fought(p, open.at, r.tick);
  const { charge: _, left: __, ...played } = r; h.claims = claims; if (engine.practice) h.trust = true;
  const n = big && r.result === 'lose' && x.args.beside !== undefined ? await (await falls()).fell(x, big, hunt, x.args.beside) : 0; // WATCH
  const out = await settleOpen(x, h, { r: played, open: { at: open.at, along: open.along === true, animals: asked.map(id => ({ id })) }, unchecked }, close, { fresh, giantResult }); return n ? { ...out, falls: n } : out;
}
// What it was worth, once everything is known. Is the fight of a friend not in yet, then this one waits here (h.held).
async function settleOpen(x, h, held, close, { fresh, giantResult }) {
  const { p, now } = x, { open, unchecked } = held, hunt = h.id, big = h.animals[0].boss, asked = open.animals.map(a => a.id), first = h.animals.find(w => w.id === asked[0]);
  const { felled, judge } = await shared(), theirs = (held.r.shared || []).map(q => q.id).filter(id => id !== 'echo'), J = await judge({ ...x, trust: h.trust, battle: big && p.falls ? (await falls()).inBattle(p, big, hunt) : 0 }, h, { r: held.r, open, big });
  if (J.wait) {
    felled(p, hunt, open.at, held.r.tick, J.sure, [], J.roots, J.maybe); // what fell by your own hand is true already, also for the friend who waits for you
    if (!h.held) {
      h.held = held; delete h.parts; delete h.sent;
      if (!big && theirs.length) { p.gone = fresh([...p.gone, ...held.r.fallen], now); x.part('gone'); }
    }
    return { hunt, wait: true };
  }
  if (h.held && !big) { // it stood in the list of what is away since it waited: only what is really beaten stays there
    const back = held.r.shared?.length ? held.r.fallen.filter(id => !J.gone.includes(id) && !h.dead?.includes(id)) : []; if (back.length) { p.gone = p.gone.filter(id => !back.includes(id)); x.part('gone'); }
    const had = id => h.dead?.includes(id) || !theirs.length && p.gone.includes(id); if (J.pay.some(had)) J.pay = J.r.fallen = J.pay.filter(id => !had(id)); // you fell, came back, and were paid for it in your next fight
  }
  const r = J.r, out = { hunt, wild: first.id, species: first.species, ...(unchecked && { unchecked }), ...(J.refused.length && { refused: J.refused }), ...(J.by.length && { together: true }) };
  felled(p, hunt, open.at, r.tick, J.gone, J.by, J.roots);
  Object.assign(out, { won: r.result === 'win', how: r.result, fallen: [] });
  if (big) { // GIANT: the same reward and the same saved record as the fight turn by turn
    const w = h.animals[0];
    if (out.won) {
      if (p.falls) (await falls()).clean(p, big); // WATCH: the battle is over
      out.fallen.push({ id: w.id, species: w.species });
      Object.assign(out, reward(p.hero ??= heroOf(p), { boss: big, level: w.level, casts: r.casts, reactions: r.reactions }, x.roll));
      const core = w.full ? Math.round(GIANT[big].core * w.level / w.full) : GIANT[big].core; if (core) { p.hero.dust += core; out.dust = (out.dust || 0) + core; out.core = core; } // BELLHART: the core of its bell, always
      x.part('hero');
      x.learn(out, x.p.team.walk.map(id => ({ id, n: 8 + w.level * 2 })));
    }
    giantResult(x, big, out, out.won, r.result === 'lose', r.phase - 1);
    const left = out.won ? trophy(p, big, x.roll) : null; if (left) { out.trophy = left; x.part('owned'); } // TROPHY
    return close(out);
  }
  // Every animal that fell is paid, also when you ran or lost afterwards. The first one, or the leader of the group, gives the equipment.
  const down = h.animals.filter(w => r.fallen.includes(w.id)), many = Math.max(asked.length, first.herd || 1) /* PACKS: each is worth its part of the whole pack, however many you took on */, lead = down.find(w => w.chief) ?? (asked.length > 2 ? leader(asked.map(id => h.animals.find(w => w.id === id))) : null);
  // PACKS: one reward a pack: the equipment comes with the last one of it, also when you needed two fights for that. Each of them falls once, so that happens once.
  const whole = !(first.herd > 1) || packIds(first).every(id => p.gone.includes(id) || J.gone.includes(id));
  const main = down.includes(lead) ? lead : down[0], got = { stones: {} }; let learn = 0; // no food from a fight (treasures.js, FOOD)
  const as = w => (open.along === true ? { ...w, level: partOf(h.stats.level, w.level), elder: w.elder && w.level <= h.stats.level + PART.up } : w); // TOGETHER: your part was of your own level, and that is what it is worth
  for (const w of [main, ...down.filter(q => q !== main)]) if (w) {
    const a = as(w), share = w.demon ? w.pay : shareOf(many) * (w === lead ? 1.5 : 1), xp = w.demon ? worthOf({ level: a.level, mine: Math.min(h.stats.level, p.hero?.level || 1), share }) : fallenXP({ level: a.level, mine: h.stats.level, many, leads: w === lead }), plain = out.unchecked || w !== main || !whole;
    const q = reward(p.hero ??= heroOf(p), { level: a.level, casts: w === main ? r.casts : [], reactions: w === main ? r.reactions : [], plain, xp, more: w.demon ? Math.min(2, down.length - 1) : down.length - 1 }, x.roll);
    together(out, q);
    out.fallen.push({ id: w.id, species: w.species, xp: q.heroXP });
    learn += (8 + a.level * 2) * share;
    if (w.demon) { if (w !== main) p.hero.wins--; /* a crowd is one win */ else got.stones = leaves(x, w); continue; } // in no book, and a whole crowd leaves as much as one animal
    if (!BY_ID[w.species].foe) p.spar[w.species] = (p.spar[w.species] || 0) + 1;
    if (w === main) got.stones = leaves(x, w);
    x.star(w.species, 'seen', ...meetingStars(open.at));
  }
  if (first.herd > 1) out.pack = { n: first.herd, whole: whole && down.length > 0 };
  if (down.length) {
    for (const q of p.near) if (q !== h && !q.out) q.dead = [...(q.dead || []), ...J.gone].slice(-12); // another ticket for the same animal stays without a reward, also much later
    x.part('gone', 'spar', 'hero');
    out.got = x.give(got);
    x.learn(out, x.p.team.walk.map(id => ({ id, n: Math.round(learn) }))); // it waited for you, and learns from it
  }
  if (J.gone.length) { p.gone = fresh([...new Set([...p.gone, ...J.gone])], now); x.part('gone'); } // also one that a friend beat before you had struck it
  return close(out);
}
// Several rewards of one fight in one answer (each field: hero.js reward()).
function together(out, { heroXP, levels, gained, opened, ...q }) {
  out.heroXP = (out.heroXP || 0) + heroXP;
  if (levels) out.levels = (out.levels || 0) + levels;
  if (gained) out.gained = [...(out.gained || []), ...gained];
  if (opened) out.opened = [...(out.opened || []), ...opened];
  Object.assign(out, q, q.dust && { dust: (out.dust || 0) + q.dust });
}
// The same one as in the fight (jobs() in combat/rt_brain.js): the strongest, the first one when equal.
const leader = list => list.reduce((b, w) => w.level > b.level ? w : b, list[0]);

const VERSUS = {
  raijin: { species: 'inkra', family: 'storm', level: 12, hue: 'moon', area: 'crags' },
  sovereign: { species: 'inkra', family: 'stone', level: 25 },
};
export async function beginHunt(x, { wildFor, engine }) {
  const { p, now, args: { enemies, land } } = x;
  if (x.args.ready === true) return readyHunt(x, { wildFor, engine });
  if (!engine) no('locked');
  if (!Array.isArray(enemies) || enemies.length < 1 || enemies.length > 2 || typeof enemies[0]?.id !== 'string') no('bad');
  const { id, boss } = enemies[0];
  const hero = p.hero ??= heroOf(p);
  let target;
  if (boss !== undefined) {
    if (engine.bosses === false || Array.isArray(engine.bosses) && !engine.bosses.includes(boss)) no('locked'); // GIANT: a list
    if (boss !== id || enemies.length > 1 || Object.hasOwn(GIANT, boss) && GIANT[boss].realtime) no('bad');
    if (Object.hasOwn(GIANT, boss)) {
      if (p.lair?.id !== id || now - p.lair.at > NEAR) no('far');
      if (id === GIANTS[4].id && FIRST_FOUR.some(k => !p.giants[k]?.n)) no('asleep');
      const g = GIANT[id];
      target = { species: id, family: g.family, level: g.level };
    } else {
      if (!Object.hasOwn(VERSUS, boss)) no('bad');
      if (boss === 'sovereign' && hero.quest < 1) no('locked');
      target = VERSUS[boss];
    }
    target = { ...target, id, boss, stage: 1, temper: 'brave', capturable: false };
  } else {
    const wild = wildFor(p, id, now);
    if (!wild || p.gone.includes(id)) no('gone');
    target = { ...wild, family: BY_ID[wild.species].family, capturable: false };
    p.hold = { id, until: Math.max(wild.until, now + 600000) };
    x.part('hold');
    x.star(wild.species, 'seen', ...meetingStars(now));
  }
  if (p.pace.d < 1) no('slow');
  p.pace.d--;
  const { start, enemies: foes, version, map, clock, open } = await engine.spawn(x.args, target, now) ?? {};
  if (!start || !Array.isArray(foes) || !foes.length) no('old');
  const seed = Math.floor(x.roll() * 4294967296) >>> 0;
  const companions = NOBODY;
  const setup = { version, map, clock, start, seed, enemies: foes, stats: aloneStats(statsOf(hero)), companions, nonlethal: false, ...having(p), at: now /* MIRROR: who still walks with you comes along */, ...(open ? { open } : {}) };
  shelve(p, now);
  p.fight = await x.t.addFight({ kind: boss ? 'trainer' : 'wild', vs: id, seed, at: now, realtime: true, setup, land, start });
  p.hunt = { id: p.fight, at: now };
  x.part('hero');
  return { hunt: p.fight, setup };
}

// What a beaten animal leaves behind: what lies in its own part of the land, a grown or a rare one two pieces.
export function leaves(x, w) {
  const lies = Object.entries(LIE[w.area] ?? LIE.meadow), all = lies.reduce((n, [, k]) => n + k, 0);
  const one = () => { let r = x.roll() * all; return (lies.find(([, k]) => (r -= k) < 0) ?? lies[0])[0]; };
  const stones = {}, n = w.boss || w.elder || w.stage || BY_ID[w.species].rarity !== 'common' || x.roll() < 0.5 ? 2 : 1;
  for (let i = 0; i < n; i++) { const k = one(); stones[k] = (stones[k] | 0) + 1; }
  return stones;
}
export async function endHunt(x, { wildFor, engine, fresh, giantResult }) {
  const { p, now, args: { hunt, tape } } = x;
  if (!engine) no('locked');
  if (typeof hunt !== 'string' || hunt.length > 60) no('bad');
  const near = p.near?.find(q => q.id === hunt);
  if (near) return endOpen(x, near, { wildFor, engine, fresh, giantResult });
  const f = await x.t.fight(hunt);
  if (!f?.realtime || f.staff !== x.staff) no('gone');
  if (f.result) { x.part('charge'); return { ...f.result, again: true }; } // the full state accompanies a retry on another device
  const late = p.fight !== hunt || p.hunt?.id !== hunt, h = late ? p.hunts?.find(q => q.id === hunt) : p.hunt;
  if (!h || p.gone.includes(f.vs)) no('gone');
  async function close(out) {
    if (late) p.hunts = p.hunts.filter(q => q !== h);
    else {
      if (p.hold?.id === f.vs) { p.hold = null; x.part('hold'); }
      p.fight = null; p.hunt = null;
    }
    await x.t.endFight(hunt, out, now);
    return out;
  }
  if (x.args.retreat === true && !h.held) return close({ hunt, won: false, how: 'left' });
  // `old`: begun by a version whose fights nobody can play again. Closed, for good: nothing paid, nothing given, only its own
  // hold and parts go. The phone says that the game was renewed.
  const old = { hunt, won: false, how: 'old' };
  if (now - f.at > HUNT_KEEP) no('gone');
  if (!f.start || !f.setup?.enemies?.length || !f.setup.stats) return close(old);
  if (now < f.at) no('old');
  const { claimsOf, felled, judge } = await shared(), claims = claimsOf(x.args.together), whole = h.held ? '' : gather(h, x.args, now);
  if (typeof whole !== 'string') return { hunt, ...whole };
  const w = f.setup.enemies[0], boss = w.boss, out = { hunt, wild: w.id, species: w.species };
  let r;
  if (h.held) r = h.held.r; // TOGETHER: played already, it only waited for the fight of a friend
  else if (engine.version !== undefined && f.setup.version !== engine.version) {
    if (boss) return close(old); // it opens doors (hero.js, giants.js), so it has to be seen. He stands there again at once
    // Begun before an update: nobody can play it again exactly, and that is not the fault of who played. It counts, without
    // equipment. Its recording is never read: the buttons may mean something else now. No new fight can get here: a page with older rules cannot begin one.
    r = { result: 'win', casts: [], reactions: [] };
    out.unchecked = true;
  } else {
    if (['taps', 'lantern', 'attempt'].some(k => x.args[k] !== undefined)) no('bad'); // no catching in a fight
    const limit = engine.practice ? Infinity : 60 + Math.floor(((late ? Math.min(now, h.until) : now) - f.at) * .06);
    r = await engine.replay(f, whole, limit);
    if (r.result) carry(x, hunt, f.setup.from ?? '', r.charge);
  }
  delete h.parts; delete h.sent;
  if (r.tick && !h.held) fought(p, f.at, r.tick);
  if (boss && !out.unchecked) { // TOGETHER: a boss that a friend beat, as in the open world
    if (!h.held) { const { charge: _, left: __, ...played } = r; r = { ...played, fallen: r.fallen ?? (r.result === 'win' ? [w.id] : []) }; h.claims = claims; if (engine.practice) h.trust = true; }
    const J = await judge({ ...x, trust: h.trust }, h, { r, open: { at: f.at }, big: boss });
    if (J.wait) { h.held = { r }; return { hunt, wait: true }; }
    r = J.r; felled(p, hunt, f.at, r.tick, J.gone, J.by, J.roots); if (J.by.length) out.together = true; if (J.refused.length) out.refused = J.refused;
  }
  Object.assign(out, { won: r.result === 'win', how: r.result });
  if (r.result !== 'win' && r.result !== 'lose' && r.result !== 'escape') no('bad');
  if (out.won) {
    Object.assign(out, reward(p.hero, { boss, level: w.level, casts: r.casts, reactions: r.reactions, plain: out.unchecked }, x.roll));
    x.part('hero');
    if (!boss) {
      p.gone = fresh([...p.gone, w.id], now);
      if (!BY_ID[w.species].foe) p.spar[w.species] = (p.spar[w.species] || 0) + 1;
      x.part('gone', 'spar');
      out.got = x.give({ stones: leaves(x, w) });
    } else if (Object.hasOwn(VERSUS, boss)) out.got = x.give({ stones: leaves(x, { ...w, area: 'crags' }) });
    x.learn(out, x.p.team.walk.map(id => ({ id, n: 8 + w.level * 2 })));
  }
  if (boss && Object.hasOwn(GIANT, boss)) giantResult(x, boss, out, out.won, r.result === 'lose', r.phase - 1);
  return close(out);
}

// the endless rooms in the castle (depths.js): what every phone gets of them, and which hunt is a room
export const newDepths = () => ({ best: 0, rooms: 0, gifts: [], run: null });
export const showDepths = p => { const d = p.depths ?? newDepths(); if (!d.run) return d; const { fight: _, ...run } = d.run; return { ...d, run }; };
export const isRoom = id => typeof id === 'string' && id.startsWith('deep-');
// the Hundred Wicks (wicks_run.js), the same way
export const newWicks = () => ({ v: 1, best: { depth: 0, kills: 0 }, prizes: [], run: null });
export const showWicks = p => { const d = p.wicks ?? newWicks(); if (!d.run) return d; const { fight: _, ...run } = d.run; return { ...d, run }; };
export const isWick = id => typeof id === 'string' && id.startsWith('wick-');

// TOGETHER: the fights that wait for the win of a friend are asked again before the next hunt and when you open the game. Nothing of it can stop what you came for.
export async function settleHeld(x, end) {
  const l = [...x.p.near || [], ...x.p.hunts || [], x.p.hunt].filter(h => h?.held && !h.out).slice(0, 6), args = x.args;
  for (const h of l) try { x.args = { hunt: h.id, ask: true }; await end(x); } catch (e) { if (!e?.code) console.error('echo: a fight that waits', e); } finally { x.args = args; }
}

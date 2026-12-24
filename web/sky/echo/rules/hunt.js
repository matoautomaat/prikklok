// The real-time branch uses the same player row, per-player lock and fight ledger as field.js.
// A hunt may end in one capture or one defeat reward. Failed songs cost one crystal each and
// stay on the same fight. Inputs never carry stats, damage, loot or a capture probability.
import { BY_ID } from './species.js';
import { GIANT, GIANTS, FIRST_FOUR, NEAR } from './giants.js';
import { catchChance, LANTERNS, meetingStars } from './catch.js';
import { heroOf, statsOf, reward } from './hero.js';

const no = code => { throw Object.assign(new Error(code), { code }); };
// Leave room for the auth token, action, hunt UUID, request ID and song.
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
  if (p.hunt && (p.hunt.id !== p.fight || now - (p.hunt.at ?? now) > HUNT_KEEP)) p.hunt = null;
  if (p.hunts) p.hunts = p.hunts.filter(h => now - h.until < HUNT_KEEP);
  if (!p.hunts?.length) delete p.hunts;
  for (const h of [p.hunt, ...p.hunts || []]) if (h?.parts && !(now - h.sent < HALF_SENT)) { delete h.parts; delete h.sent; }
}
const VERSUS = {
  raijin: { species: 'inkra', family: 'storm', level: 12, hue: 'moon', area: 'crags' },
  sovereign: { species: 'inkra', family: 'stone', level: 25 },
};
export async function beginHunt(x, { wildFor, engine }) {
  const { p, now, args: { enemies, land, nonlethal } } = x;
  if (!engine) no('locked');
  if (!Array.isArray(enemies) || enemies.length < 1 || enemies.length > 2 || typeof enemies[0]?.id !== 'string' || typeof nonlethal !== 'boolean') no('bad');
  const { id, boss } = enemies[0];
  const hero = p.hero ??= heroOf(p);
  let target;
  if (boss !== undefined) {
    if (engine.bosses === false) no('locked');
    if (boss !== id || enemies.length > 1) no('bad');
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
    target = { ...target, id, boss, stage: 1, temper: 'brave', capturable: boss === 'raijin' && !hero.raijinCaught };
  } else {
    const wild = wildFor(p, id, now);
    if (!wild || p.gone.includes(id)) no('gone');
    target = { ...wild, family: BY_ID[wild.species].family, capturable: true };
    p.hold = { id, until: Math.max(wild.until, now + 600000) };
    x.part('hold');
    x.star(wild.species, 'seen', ...meetingStars(now));
  }
  if (p.pace.d < 1) no('slow');
  p.pace.d--;
  const { start, enemies: foes, version, map, clock } = await engine.spawn(x.args, target, now) ?? {};
  if (!start || !Array.isArray(foes) || !foes.length) no('old');
  const seed = Math.floor(x.roll() * 4294967296) >>> 0;
  const companions = p.team.walk.map(i => x.mine(i)).map(c => ({ id: c.id, species: c.species, family: BY_ID[c.species].family, level: c.level }));
  const setup = { version, map, clock, start, seed, enemies: foes, stats: statsOf(hero), companions, nonlethal: !boss && nonlethal };
  shelve(p, now);
  p.fight = await x.t.addFight({ kind: boss ? 'trainer' : 'wild', vs: id, seed, at: now, realtime: true, setup, land, start });
  p.hunt = { id: p.fight, at: now, failed: [] };
  x.part('hero');
  return { hunt: p.fight, setup };
}

async function song(x, w, r, out, chanceOf, h) {
  const { p, args: { taps, lantern } } = x;
  if (!Array.isArray(taps) || taps.length !== 3 || !taps.every(v => v === null || Number.isFinite(v) && Math.abs(v) <= 650)) no('bad');
  const luck = x.luck(w.species);
  if (luck.full) no('full');
  if (p.bag.crystals < 1) no('no_crystals');
  if (lantern !== undefined) {
    if (typeof lantern !== 'string' || !Object.hasOwn(LANTERNS, lantern)) no('bad');
    if (!p.bag.lanterns[lantern]) no('no_lantern');
    p.bag.lanterns[lantern]--;
  }
  p.bag.crystals--;
  x.part('bag');
  const song = chanceOf({ rarity: BY_ID[w.species].rarity, trust: luck.trust, taps, friends: x.list.length });
  const field = catchChance({ ...luck, species: w.species, level: w.level, left: r.left, status: r.status,
    best: Math.max(...x.party().map(c => c.level)), elder: w.elder, lantern });
  // Keep the first two easy friends certain. A proud animal still asks for the three notes.
  const blend = w.temper === 'proud' ? 0.6 : 0.4;
  const chance = song === 1 && luck.few && !w.elder ? 1 : Math.round(1000 * (field.chance * (1 - blend) + song * blend)) / 1000;
  const dice = x.roll(), ok = dice < chance;
  Object.assign(out, { ok, chance, turns: ok ? 3 : dice > (chance + 1) / 2 ? 1 : 2 });
  if (ok && w.boss === 'raijin') {
    // Keep the temple open for rematches. Only roaming animals enter the gone list.
    out.creature = await x.add({ species: w.species, stage: w.stage, level: w.level, temper: w.temper,
      hue: w.hue, from: w.area, hearts: 0, elder: true });
    x.star(w.species, 'seen', ...meetingStars(x.now), 'caught');
  } else if (ok) out.creature = await x.bring(w);
  else { h.failed.push(r.tick); h.prefix = r.prefix; x.knows(w.species); }
}

export async function endHunt(x, { engine, chanceOf, fresh, giantResult }) {
  const { p, now, args: { hunt, attempt, taps, tape } } = x;
  if (!engine) no('locked');
  if (typeof hunt !== 'string' || hunt.length > 60) no('bad');
  const f = await x.t.fight(hunt);
  if (!f?.realtime || f.staff !== x.staff) no('gone');
  if (f.result) return { ...f.result, again: true }; // the full state accompanies a retry on another device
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
  if (x.args.retreat === true) return close({ hunt, won: false, how: 'left' });
  if (!f.start || !f.setup?.enemies?.length || !f.setup.stats) no('old');
  if (now - f.at > HUNT_KEEP) no('gone');
  if (now < f.at || attempt !== h.failed.length) no('old');
  const capture = taps !== undefined;
  const { part = 0, more = false } = x.args;
  const parts = part === 0 ? [] : h.parts || []; // the first part always begins the list anew
  if (!Number.isSafeInteger(part) || part < 0 || typeof more !== 'boolean' ||
      typeof tape !== 'string' || !tape.length || tape.length > HUNT_PART ||
      part * HUNT_PART + tape.length > MAX_TAPE || !/^[A-Za-z0-9_-]+$/.test(tape)) no('bad');
  if (part > parts.length) no('old'); // an earlier part is missing: the phone begins again
  if (more) {
    if (capture || tape.length !== HUNT_PART || (part + 1) * HUNT_PART >= MAX_TAPE) no('bad');
    if (part === parts.length) parts.push(tape);
    else if (parts[part] !== tape) no('old');
    h.parts = parts; h.sent = now;
    return { hunt, received: part + 1 };
  }
  if (part !== parts.length) no('old');
  const w = f.setup.enemies[0], boss = w.boss;
  if (capture && boss && (boss !== 'raijin' || !w.capturable || p.hero.raijinCaught)) no('bad');
  const limit = engine.practice ? Infinity : 60 + Math.floor(((late ? Math.min(now, h.until) : now) - f.at) * .06);
  const r = await engine.replay(f, parts.join('') + tape, h.failed, limit, h.prefix);
  delete h.parts; delete h.sent;
  const out = { hunt, wild: w.id, species: w.species, won: r.result === 'win', how: r.result };
  if (capture) {
    if (r.result || !r.canCapture || boss && (r.phase !== 3 || !(r.left > 0 && r.left <= .3))) no('not_ready');
    // Elder odds apply to the song only. The boss already has its own health scaling.
    await song(x, boss ? { ...w, elder: true } : w, r, out, chanceOf, h);
    if (!out.ok) return out;
    out.won = true; out.how = 'caught';
  } else if (r.result !== 'win' && r.result !== 'lose' && r.result !== 'escape') no('bad');
  if (out.won) {
    Object.assign(out, reward(p.hero, { boss, level: w.level, caught: capture, casts: r.casts, reactions: r.reactions }, x.roll));
    x.part('hero');
    if (!capture && !boss) {
      x.star(w.species, 'beaten');
      p.gone = fresh([...p.gone, w.id], now);
      p.spar[w.species] = (p.spar[w.species] || 0) + 1;
      x.part('gone', 'spar');
      out.got = x.give({ shards: { [w.family]: w.elder ? 4 : 1 } });
    }
    x.learn(out, f.setup.companions.map(c => ({ id: c.id, n: 8 + w.level * 2 })));
  }
  if (boss && Object.hasOwn(GIANT, boss)) giantResult(x, boss, out, out.won, r.result === 'lose', r.phase - 1);
  return close(out);
}

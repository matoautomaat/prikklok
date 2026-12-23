// The real-time branch uses the same player row, per-player lock and fight ledger as field.js.
// A hunt may end in one capture or one defeat reward. Failed songs cost one crystal each and
// stay on the same fight. Inputs never carry stats, damage, loot or a capture probability.
import { BY_ID } from './species.js';
import { GIANT, GIANTS, FIRST_FOUR, NEAR } from './giants.js';
import { catchChance, LANTERNS, meetingStars } from './catch.js';
import { heroOf, statsOf, reward } from './hero.js';

const no = code => { throw Object.assign(new Error(code), { code }); };
const VERSUS = {
  raijin: { species: 'inkra', family: 'storm', level: 12 },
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
    target = { ...target, id, boss, stage: 1, temper: 'brave', capturable: false };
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
  const { start, enemies: foes } = engine.spawn(x.args, target);
  const seed = Math.floor(x.roll() * 4294967296) >>> 0;
  const companions = p.team.walk.map(i => x.mine(i)).map(c => ({ id: c.id, species: c.species, family: BY_ID[c.species].family, level: c.level }));
  const setup = { seed, enemies: foes, stats: statsOf(hero), companions, nonlethal };
  p.fight = await x.t.addFight({ kind: boss ? 'trainer' : 'wild', vs: id, seed, at: now, realtime: true, setup, land, start });
  p.hunt = { id: p.fight, failed: [] };
  x.part('hero');
  return { hunt: p.fight, setup };
}

async function song(x, w, r, out, chanceOf) {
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
  if (ok) out.creature = await x.bring(w);
  else { p.hunt.failed.push(r.tick); x.knows(w.species); }
}

export async function endHunt(x, { engine, chanceOf, fresh, giantResult }) {
  const { p, now, args: { hunt, attempt, taps, tape } } = x;
  if (!engine) no('locked');
  if (typeof hunt !== 'string' || hunt.length > 60) no('bad');
  const f = await x.t.fight(hunt);
  if (!f?.realtime || f.staff !== x.staff) no('gone');
  if (f.result) { x.part('hero', 'gone', 'bag'); return { ...f.result, again: true }; }
  if (p.fight !== hunt || p.hunt?.id !== hunt || p.gone.includes(f.vs)) no('gone');
  if (now - f.at > 1800000 || attempt !== p.hunt.failed.length) no('old');
  const capture = taps !== undefined;
  const w = f.setup.enemies[0], boss = w.boss;
  if (capture && boss) no('bad');
  const r = engine.replay(f, tape, p.hunt.failed, engine.practice ? Infinity : 60 + Math.floor((now - f.at) * 0.06));
  const out = { hunt, wild: w.id, species: w.species, won: r.result === 'win', how: r.result };
  if (capture) {
    if (r.result || !r.canCapture) no('not_ready');
    await song(x, w, r, out, chanceOf);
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
  if (boss && Object.hasOwn(GIANT, boss)) giantResult(x, boss, out, out.won, r.result === 'lose', 0);
  if (p.hold?.id === w.id) { p.hold = null; x.part('hold'); }
  p.fight = null; p.hunt = null; p.fought = now;
  await x.t.endFight(hunt, out, now);
  return out;
}

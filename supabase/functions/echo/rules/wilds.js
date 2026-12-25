// ECHO ISLES: who lives where at this moment. Worked out from the clock, so everybody
// meets the same creatures and the server can check that one was really there.
//
// Every home gets new visitors every 6 minutes, one home after another. The kind depends on the area,
// the sort of place, the time of day and the weather. At any moment at most two of one kind in an
// area (one of a rare kind); the homes nearest to the camp always have common ones, even if that makes a third. A few rare
// kinds are there for certain when it is their hour (`sure` in species.js).
//
// BUSY: the homes of the other lands (busy: 1) are never empty, and one of a kind more may live there. Such a window has four lives of 90 seconds:
// the same animal in the same place, but a new meeting with an id of its own (home.slot.life.window). So whoever you beat is back within a minute and
// a half, for everybody the same, one reward a meeting. The page only changes the id of the ones that you did not beat (echo/wild.js).
import { SPECIES, RARITY, TEMPERS, HUES } from './species.js';
import { hash, rng, pick } from './rand.js';
import { MIN, skyAt } from './clock.js';

export const WINDOW = 6 * MIN;
export const LIVES = 4, LIFE = WINDOW / LIVES; // BUSY
export const GRACE = 90000; // so long after it left you can still finish befriending one
export const LEVELS = { camp: [2, 3], meadow: [3, 7], grove: [7, 13], falls: [10, 16], ember: [17, 23], crags: [24, 30], moon: [28, 37], crown: [34, 45], haunt: [11, 17], rime: [24, 28] }; // every zone a little stronger than the one before, in step with its temple (temples.js)
const NEAR = 4; // so many homes round the camp are always taken, by common ones (on dry land, where they all like it)
const GROUP = 10; // every tenth window starts afresh, so no phone has to look back further than an hour
const FIT = { // which body feels at home in which sort of place (missing = 1)
  grass: { flyer: 0.7, float: 0.3, crab: 0.7, serpent: 0.4 },
  water: { crab: 1.4, float: 1.2, serpent: 1, quad: 0, hopper: 0, bird: 0, flyer: 0, slide: 0 },
  ledge: { crab: 0.5, float: 0.5, hopper: 0.6 },
  air: { crab: 0, quad: 0, hopper: 0, bird: 0, slide: 0 },
  wood: { crab: 0.4, float: 0.6, flyer: 0.8, serpent: 0.5 },
};
export const fit = (kind, rig) => FIT[kind]?.[rig] ?? 1;
const cap = (s, A) => { const rare = s.rarity === 'rare' || s.rarity === 'mythic'; return !A?.busy ? (rare ? 1 : 2) : s.rarity === 'mythic' ? 1 : Math.max(rare ? 1 : 2, Math.ceil(A.slots.length / (rare ? 7 : 4))); };
const OLD_HOUSE = { oeli: 14, lumi: 14, lampio: 10, inkra: 5, tingel: 1.4, trommo: 1.2, zegella: 1.2, dakko: 1, vonkel: 0.6, vliero: 0.2 }; // BUSY: who likes an old house where it is always dusk
const living = area => (area === 'camp' ? 'meadow' : area);
export const likes = (sp, area) => area === 'haunt' ? OLD_HOUSE[sp.id] ?? 0 : sp.homes[living(area)] ?? (area === 'crown' && !sp.wild ? 0.6 : 0); // how gladly it lives there; on the crown, high on the shell, everybody comes to look now and then (not who has one place of its own)
const tempers = Object.keys(TEMPERS), hues = Object.keys(HUES);

const known = new WeakMap(); // list of homes -> its areas, worked out once
function areasOf(homes) {
  let A = known.get(homes);
  if (A) return A;
  const near = homes.filter(h => living(h.area) === 'meadow' && (h.near || h.kind === 'grass' || h.kind === 'wood')).map(h => ({ h, d: h.near ? -1 : h.x * h.x + h.z * h.z })).sort((a, b) => a.d - b.d || (a.h.id < b.h.id ? -1 : 1)).slice(0, NEAR).map(o => o.h.id);
  const by = new Map();
  for (const h of homes) { if (!by.has(h.area)) by.set(h.area, []); by.get(h.area).push(h); }
  A = [...by].map(([key, list]) => {
    list = list.map(h => ({ h, o: hash('order', h.id) })).sort((a, b) => a.o - b.o || (a.h.id < b.h.id ? -1 : 1)).map(o => o.h);
    const slots = [];
    list.forEach((h, i) => { for (let k = 0; k < Math.max(1, h.slots | 0); k++) slots.push({ home: h, k, near: near.includes(h.id), off: Math.floor(i / list.length * WINDOW) }); });
    const first = i => (slots[i].near && !slots[i].k ? 0 : 1), order = slots.map((s, i) => i).sort((a, b) => first(a) - first(b) || a - b); // the homes near the camp choose first
    return { key, slots, order, cache: new Map(), busy: list.some(h => h.busy) };
  });
  known.set(homes, A);
  return A;
}

// The creatures of window n in one area: one entry per slot, null = nobody.
// before: the window before it (still there in the homes that change later); after: the one that
// follows when that one is already fixed. Together they never show more than the cap of one kind.
function deal(A, n, before, after) {
  const { slots, order } = A, len = slots.length, out = new Array(slots.length).fill(null), skies = slots.map(s => skyAt(n * WINDOW + s.off + WINDOW / 2));
  const is = (list, i, sp) => (list[i]?.id === sp.id ? 1 : 0);
  const fits = (sp, i) => { // with one more of this kind in slot i: never too many, also while the homes change one after another
    const most = cap(sp, A) - 1; let all = 0;
    for (let j = 0; j < len; j++) all += is(out, j, sp);
    if (all > most) return false;
    if (before) { // up to slot j the new ones, after it still the old ones
      let n = 0;
      for (let j = 0; j < len; j++) n += j <= i ? is(out, j, sp) : is(before, j, sp);
      for (let j = i; ; ) { if (n > most) return false; if (++j >= len) break; n += is(out, j, sp) - is(before, j, sp); }
    }
    if (after) for (let j = 0, n = all; j <= i; j++) { if (n > most) return false; n += is(after, j, sp) - is(out, j, sp); }
    return true;
  };
  const own = new Map(); // a rare kind has one home of its own in an area where it is there for certain: you can learn where, and there are never two
  for (const sp of SPECIES) for (const w of sp.sure ?? []) {
    if (w.area !== living(A.key)) continue;
    if (!own.has(sp)) { const may = slots.map((s, i) => i).filter(i => !slots[i].k && !slots[i].near && fit(slots[i].home.kind, sp.rig) > 0); own.set(sp, may.length ? may[hash('sure', sp.id, A.key) % may.length] : -1); }
    const i = own.get(sp), s = skies[i];
    if (s && (!w.phase || s.phase === w.phase) && (!w.weather || s.weather === w.weather) && !out[i]) out[i] = sp; // it is their hour
  }
  for (const i of order) {
    const s = slots[i];
    if (out[i]) continue;
    const R = rng(hash('who', s.home.id, s.k, n)), sky = skies[i], full = R(), twin = R(), mate = s.k ? out[i - s.k] : null;
    if (!s.home.busy && !s.near && full > (s.k ? 0.62 : 0.86)) continue; // nobody home: that too
    if (!s.home.busy && s.near && s.k && full > 0.7) continue;
    if (mate && twin < 0.5 && fits(mate, i)) { out[i] = mate; continue; } // two of a kind play together
    const weigh = (sp, easy) => {
      const w = likes(sp, A.key);
      if (!w || (s.near && sp.rarity !== 'common') || (!easy && !fits(sp, i))) return 0;
      if (own.has(sp) && own.get(sp) !== i) return 0;
      return RARITY[sp.rarity].weight * w * fit(s.home.kind, sp.rig) * (sp.times[sky.phase] ?? 1) * (sp.weather[sky.weather] ?? 1) * (before?.[i]?.id === sp.id ? 0.5 : 1);
    };
    // first by weight alone, so a rare one stays rare; is that kind here already, then one of the others that still fits
    const one = pick(R, SPECIES, sp => weigh(sp, true));
    out[i] = one && fits(one, i) ? one : pick(R, SPECIES, sp => (cap(sp, A) > 1 ? weigh(sp, false) : 0));
    // nobody fits? the first homes near the camp are never empty: then for a moment one more of a kind that is not at the others
    if (!out[i] && s.near && !s.k) out[i] = pick(R, SPECIES, sp => (order.some(j => j !== i && slots[j].near && out[j]?.id === sp.id) ? 0 : weigh(sp, true)));
    if (!out[i] && s.home.busy) out[i] = pick(R, SPECIES, sp => (cap(sp) > 1 ? weigh(sp, true) : 0)); // BUSY: rather one more of a kind than nobody
    if (!out[i] && s.home.busy) out[i] = pick(R, SPECIES, sp => (sp.rarity === 'rare' || sp.rarity === 'mythic' ? 0 : likes(sp, A.key) / (1 + out.filter(q => q?.id === sp.id).length * out.filter(q => q?.id === sp.id).length))); // and where nobody of this land likes the ground (a pool in a wood) somebody of this land all the same
  }
  return out;
}
function windowOf(A, n) {
  const { cache } = A;
  if (cache.has(n)) return cache.get(n);
  if (cache.size > 40) cache.clear();
  const first = Math.floor(n / GROUP) * GROUP;
  const fresh = k => { if (!cache.has(k)) cache.set(k, deal(A, k, null, null)); return cache.get(k); };
  let prev = fresh(first);
  for (let k = first + 1; k <= n; k++) { if (!cache.has(k)) cache.set(k, deal(A, k, prev, k === first + GROUP - 1 ? fresh(first + GROUP) : null)); prev = cache.get(k); }
  return cache.get(n);
}

// Everybody who is out there now: { id, home, slot, area, species, stage, level, temper, hue, seed, since, until }
export function wildsAt(ms, homes) {
  const out = [];
  for (const A of areasOf(homes)) A.slots.forEach((s, i) => {
    const n = Math.floor((ms - s.off) / WINDOW), sp = windowOf(A, n)[i];
    if (!sp) return;
    const seed = hash('wild', s.home.id, s.k, n), R = rng(seed), [lo, hi] = s.home.lv ? [s.home.lv, s.home.lv + 2] : s.near ? LEVELS.camp : LEVELS[A.key] ?? LEVELS.meadow, night = skyAt(n * WINDOW + s.off + WINDOW / 2).phase === 'night';
    const from = n * WINDOW + s.off, life = s.home.busy ? Math.floor((ms - from) / LIFE) : -1;
    out.push({
      id: life < 0 ? `${s.home.id}.${s.k}.${n}` : `${s.home.id}.${s.k}.${life}.${n}`, home: s.home.id, slot: s.k, area: A.key, species: sp.id, stage: sp.wild || 0, level: lo + Math.floor(R() * (hi - lo + 1)),
      temper: tempers[Math.floor(R() * tempers.length)], hue: pick(R, hues, h => HUES[h].weight * (h === 'moon' ? (night ? 3 : 0) : 1)), seed, ...(life < 0 ? { since: from, until: from + WINDOW } : { life, since: from + life * LIFE, until: from + (life + 1) * LIFE }),
    });
  });
  return out;
}

// One of them by its id, when it is there now or left a moment ago; else null.
export function wildById(id, ms, homes) {
  if (typeof id !== 'string' || id.length > 60) return null;
  return wildsAt(ms, homes).find(w => w.id === id) ?? wildsAt(ms - GRACE, homes).find(w => w.id === id) ?? null;
}

// Somebody you met while there was no connection: who that was, up to three days later. Only for the study page, never to catch it.
export const LATE = 3 * 24 * 60 * MIN;
export function wildThen(id, ms, homes) {
  const [, home, k, life = 0, n] = (typeof id === 'string' && id.length <= 60 && id.match(/^([^.]+)\.(\d+)(?:\.(\d+))?\.(\d+)$/)) || [], A = home && areasOf(homes).find(a => a.slots.some(s => s.home.id === home && s.k === +k)); if (!A) return null;
  const at = +n * WINDOW + A.slots.find(s => s.home.id === home && s.k === +k).off + life * LIFE + 1; return at <= ms && at > ms - LATE ? wildsAt(at, homes).find(w => w.id === id) ?? null : null;
}

// BUSY: which animal it is, whatever its life: the id without it. Two ids of one animal never stand in one fight (hunt.js).
export const oneOf = id => String(id).replace(/^([^.]+\.\d+)\.\d+(\.\d+)$/, '$1$2');

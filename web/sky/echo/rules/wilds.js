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
//
// PACKS (the owner, 26-12-2026: "some monsters come in 1, some in packs of 2, 3, 4, 5. You should see that they are packed there"): at every home where
// one fights, except in the demon castle and round the first camp, ONE kind lives: one alone or a pack of up to five. How many: what the kind is like (PACK), how
// strong the area is and how much room there is. Slot 0 leads it: the grown form, a level above the others (`chief`). `herd` says how many they are.
// One home is one life, so a pack comes back as a whole; who strikes one has them all (combat/profile_open.js), and the reward is one (hunt.js).
import { BY_ID, SPECIES, RARITY, TEMPERS, HUES } from './species.js';
import { hash, rng, pick } from './rand.js';
import { MIN, skyAt } from './clock.js';

export const WINDOW = 6 * MIN;
export const LIVES = 4, LIFE = WINDOW / LIVES; // BUSY
export const STILL = 300000; // TOGETHER: so long after its visit you can still join a friend who is fighting it (hunt.js). Less than a window: what you have beaten is remembered longer (core.js, fresh)
export const GRACE = 90000; // so long after it left you can still finish befriending one
// ------------------------------------------------------------------ how strong the animals of an area are
// (in this file and not in one of its own: the first picture may ask for no more scripts, tests/sky/files.test.mjs) One ladder over all lands: every area has ONE narrow band, and inside a land every next area
// is stronger than the one before it (the owner, 26-12-2026: "you should know you're progressing, you go into a harder level").
// About thirty areas of three levels do not fit in sixty levels one after another, so some lands lie side by side: from 2 to 50 every level has a
// place, and never more than three lands at once. Above that comes the open Demon Castle (38-58, on its own path, not in this list). In step with the giants of a land (giants.js), whose own levels are not here.
//   BANDS[land] = { area: [low, high, name or null (then the words of the place itself), homes] }     bandOf(home id) -> [low, high] or null
//   homes: the ids without the first letters of the land, separated by spaces; `meadow*` is every meadow home. tests/sky/bands.test.mjs: every home has exactly one
//   landBand(land) -> [low, high] or null      areaOf(home id) -> { land, key, lo, hi, name } or null
const FIRST = { isles: '', bellwater: 'bw_', haunt: 'hn_', peak: 'pk_', skerry: 'sk_', castle: 'cs_' };
export const BANDS = {
  isles: {
    meadow: [2, 4, null, 'meadow*'], grove: [5, 7, null, 'grove*'], falls: [8, 10, null, 'falls*'], ember: [11, 13, null, 'ember*'], crags: [14, 16, null, 'crags*'], moon: [17, 19, null, 'moon*'],
  },
  bellwater: {
    bw_wharf: [5, 7, null, 'by bank bend dune weir'], bw_marsh: [8, 10, null, 'marsh reeds edge wraith1 wraith2 wraith3 wraith5 wraith6 weir1 shear1'], bw_spire: [8, 10, null, 'spire_sand spire_ledge wraith4 weir2 weir3'], bw_grove: [11, 13, null, 'maple leaves row bush reaper1 reaper2 boar5'], bw_orchard: [11, 13, null, 'reaper4 reaper5 reaper6 boar1 boar2 boar3 shear2'], bw_bridge: [14, 16, null, 'ford reaper3 eaves2 weir4'],
    foot: [17, 19, ['Under the Cliff', '崖下'], 'under foot far'], bw_shelf: [20, 22, null, 'mist shelf boar4 shear3'], bw_bells: [23, 25, null, 'north eaves1 weir5 shear4'],
  },
  haunt: {
    front: [11, 13, ['The Front Garden', '前院'], 'gate_w gate_e lawn_w front_w front_e pond shroud1'], sides: [14, 16, ['The Side Gardens', '侧院'], 'hill side_e side_w far_w far_e shroud3 mount1 mount2'],
    back: [17, 19, ['Behind the House', '屋后墓园'], 'back_w back_e back graves wood shroud4 mount3'], house: [20, 22, ['Inside the House', '老宅里'], 'back_hall library music kitchen child attic_w attic_e jars vault'],
  },
  peak: {
    foot: [20, 22, ['Foot of the Mountain', '山脚'], 'meadow1 meadow2 meadow3 meadow4 meadow5 meadow6 meadow8 meadow9 meadow10 meadow11'],
    flanks: [23, 25, ['The Flanks', '山腰两侧'], 'grove1 grove2 grove3 meadow7 crags1 ember1'], path: [23, 25, ['The Lower Path', '下山道'], 'ember2 ember3 moon6 crags4 moon7 crags5'],
    valley: [23, 25, ["The Daughter's Valley", '幼龟谷'], 'grove4 grove5 grove6 grove7 crags9 boar1 boar2 boar3 reaper1 weir1 shear1 shear2'],
    shoulder: [26, 28, ['The Far Slopes', '后坡'], 'moon3 moon4 crags3'], halls: [26, 28, ['The First Halls', '前洞'], 'moon8 moon9 moon10 crags7 crags8'],
    lake: [26, 28, ['Around the Cold Lake', '寒湖四周'], 'crags10 crags11 moon21 moon22 moon23 weir2 shroud1 eaves1'],
    high: [29, 31, ['The Upper Path', '上山道'], 'crags6 moon14 moon15 moon16 moon17 crown1 crown7 crown8 crown9 crown10'], heart: [32, 34, ['Heart of the Mountain', '山心'], 'moon11 moon18 moon19 moon20'],
    maze: [35, 37, ['The Maze', '迷宫'], 'crown2 crown3 crown4 crown5 crown11 crown12 crown13 crown14'],
    horntown: [36, 38, ['The Upper Town', '牛角王国上城'], 'hornroad hornstreet hornfields'], hornlow: [37, 39, ['The Lower Town', '牛角王国下城'], 'hornparade hornsmiths hornquarters'], // places/bull_guard.js
    horncamp: [37, 39, ['The Outer Camp', '牛角关外营'], 'horncamp'], bowl: [38, 40, ['The Deep Bowl', '深谷'], 'crown6'],
    hollow: [38, 40, ['The Hollow of the Empress', '女皇谷'], 'moon1 moon2 moon5 moon12 moon13 crags2'],
    horngate: [39, 41, ['The Horned Gate', '牛角关'], 'horngate'], horncourt: [39, 41, ['The Court of the Bull', '牛王府'], 'horncourt'],
  },
  skerry: { sk_wharf: [23, 25, null, 'wharf wreck3'], sk_salt: [23, 25, null, 'palms salt*'], sk_dunes: [23, 25, null, 'dune dune2 dune3 hound1 hound2'], sk_lamp: [26, 28, null, 'hound3 hound6 hound7 boar4 shear1 heath*'], sk_pines: [26, 28, null, 'hill hound5 boar1 boar2 boar3 pine*'], sk_pools: [26, 28, null, 'pools pools2 pools3 wreck1 wreck2'],
    sk_cliffs: [29, 31, null, 'east shear2 cliff*'], sk_stones: [29, 31, null, 'stones stones2 stones3 hound4 wreck4 wreck5 eaves1 eaves2'], sk_rime: [32, 34, null, 'rime*'] /* the ids are older than the great coast: `hill` and `east` moved */ },
  castle: {
    village: [36, 38, ['Castle Village', '城堡村'], 'meadow1 meadow2 meadow4 meadow5 meadow6 meadow7 meadow8'], fields: [38, 40, ['The Side Fields', '两侧原野'], 'meadow3 grove1 grove2 grove3 grove4 eaves1'],
    yards: [40, 42, ['The Yards', '城堡庭院'], 'falls1 falls2 falls7 falls8 falls9'], behind: [42, 44, ['Behind the Castle', '城堡后'], 'ember4 ember5 ember6 ember7 ember8'],
    hall: [44, 46, ['The Great Hall', '大厅'], 'falls3 falls4 falls5 falls6'], upstairs: [46, 48, ['Upstairs', '楼上'], 'ember1 ember2 ember3'], terrace: [48, 50, ['The Terrace', '天台'], 'crags1 crags2'],
  },
};
const HOME = new Map(), ALL = [];
for (const land in BANDS) for (const key in BANDS[land]) { const [lo, hi, name, homes] = BANDS[land][key], a = { land, key, lo, hi, band: [lo, hi], name }; for (const h of homes.split(' ')) if (h.endsWith('*')) ALL.push([FIRST[land] + h.slice(0, -1), a]); else HOME.set(FIRST[land] + h, a); }
export const areaOf = id => HOME.get(id) ?? ALL.find(([k]) => id.startsWith(k) && /^\d+$/.test(id.slice(k.length)))?.[1] ?? null;
export const bandOf = id => areaOf(id)?.band ?? null;
export const landBand = land => { const l = Object.values(BANDS[land] || {}); return l.length ? [Math.min(...l.map(a => a[0])), Math.max(...l.map(a => a[1]))] : null; };
export const LEVELS = { camp: [2, 3], ...Object.fromEntries(Object.entries(BANDS.isles).map(([k, [lo, hi]]) => [k, [lo, hi]])) }; // of the home isles; every home of every land has its own band in bands.js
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
  const all = homes; homes = homes.filter(h => !h.herd); // THE HERD: that home is not dealt, and it changes nothing for the others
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
  known.set(all, A);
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

// THE HERD: a home with `herd` always has that one kind, all its places full, grown and bold. It lives by the clock of a BUSY home: beaten is back with the next life.
// `herd` can name a troop: one kind for each place (places/bull_guard.js).
const kindAt = (h, k) => { const l = h.herd.split(' '); return l[k % l.length]; };
const herdOff = id => hash('herd', id) % WINDOW, herdAt = (ms, homes) => homes.filter(h => h.herd).flatMap(h => {
  const off = herdOff(h.id), n = Math.floor((ms - off) / WINDOW), from = n * WINDOW + off, life = Math.floor((ms - from) / LIFE), [lo, hi] = bandOf(h.id) ?? LEVELS[h.area] ?? LEVELS.meadow;
  return Array.from({ length: Math.max(1, h.slots | 0) }, (_, k) => { const seed = hash('wild', h.id, k, n), R = rng(seed); return { id: `${h.id}.${k}.${life}.${n}`, home: h.id, slot: k, area: h.area, species: kindAt(h, k), stage: BY_ID[kindAt(h, k)].wild, level: lo + Math.floor(R() * (hi - lo + 1)), temper: 'brave', hue: 'plain', seed, life, since: from + life * LIFE, until: from + (life + 1) * LIFE }; });
});
// PACKS
const PACK = { bambas: [3, 5], vonkel: [3, 5], snippo: [2, 5], vliero: [2, 5], porsela: [2, 4], kwaki: [2, 4], trommo: [2, 4], sleet: [2, 4], oeli: [2, 4], lumi: [2, 4], lotil: [2, 3], mosso: [1, 3], dakko: [1, 3], zegella: [1, 3], lampio: [1, 3], tingel: [1, 3], theepo: [1, 2], zijdra: [1, 2], geodor: [1, 2], inkra: [1, 1] };
export const PACK_MOST = 5, ROOMY = 2, TIGHT = 1.4; // metres round a home: below the first at most three, below the second two
const mostAt = hi => (hi <= 7 ? 2 /* where somebody below level six comes first */ : hi <= 13 ? 4 : PACK_MOST);
// How many live at this home in window n. 0: no pack rule here, every slot is dealt by itself.
function packAt(s, sp, n) {
  const a = areaOf(s.home.id); if (!a || a.land === 'castle' || s.near || !s.home.busy) return 0;
  const [least, hi] = PACK[sp.id] ?? [1, 1], lo = least + (a.lo >= 17 && hi > 2 ? 1 : 0) /* higher up they stick together more */, most = Math.min(mostAt(a.hi), s.home.r < TIGHT ? 2 : s.home.r < ROOMY ? 3 : PACK_MOST);
  return Math.min(most, lo + Math.floor(rng(hash('pack', s.home.id, n))() * (hi - lo + 1)));
}
// Who belongs to the same pack in the same life: the ids of all of them, the leader first.
export const packIds = w => (w?.herd > 1 ? Array.from({ length: w.herd }, (_, i) => w.id.replace(/^([^.]+)\.\d+/, '$1.' + i)) : [w.id]);

// Everybody who is out there now: { id, home, slot, area, species, stage, level, temper, hue, seed, since, until }
export function wildsAt(ms, homes) {
  const out = [];
  for (const A of areasOf(homes)) A.slots.forEach((s, i) => {
    const n = Math.floor((ms - s.off) / WINDOW), W = windowOf(A, n), sp = W[i], many = W[i - s.k] ? packAt(s, W[i - s.k], n) : 0;
    if (many) { if (!s.k) for (let k = 0; k < many; k++) out.push(oneAt(A, s, k, n, ms, sp, many)); } else if (sp) out.push(oneAt(A, s, s.k, n, ms, sp, 0));
  });
  return [...out, ...herdAt(ms, homes)];
}
function oneAt(A, s, k, n, ms, sp, many) {
  const seed = hash('wild', s.home.id, k, n), R = rng(seed), own = bandOf(s.home.id), [lo, hi] = s.near && !(own?.[0] > LEVELS.camp[0]) ? LEVELS.camp : own ?? LEVELS[A.key] ?? LEVELS.meadow, night = skyAt(n * WINDOW + s.off + WINDOW / 2).phase === 'night';
  const from = n * WINDOW + s.off, life = s.home.busy ? Math.floor((ms - from) / LIFE) : -1, one = R(), pack = many > 1, chief = pack && !k;
  const all = pack ? rng(hash('wild', s.home.id, 0, n)) : null, low = pack ? lo + Math.floor(all() * Math.max(1, hi - lo)) : 0, mind = pack ? all() : 0; // of a pack: one level and one temper for all, the leader a level higher
  return {
    id: life < 0 ? `${s.home.id}.${k}.${n}` : `${s.home.id}.${k}.${life}.${n}`, home: s.home.id, slot: k, area: A.key, species: sp.id, stage: chief ? 1 : sp.wild || 0, level: pack ? Math.min(hi, low + (chief ? 1 : 0)) : lo + Math.floor(one * (hi - lo + 1)),
    temper: tempers[Math.floor((pack ? (R(), mind) : R()) * tempers.length)], hue: pick(R, hues, h => HUES[h].weight * (h === 'moon' ? (night ? 3 : 0) : 1)), seed, ...(pack && { herd: many, ...(chief && { chief: true }) }), ...(life < 0 ? { since: from, until: from + WINDOW } : { life, since: from + life * LIFE, until: from + (life + 1) * LIFE }),
  };
}

// One of them by its id, when it is there now or left a moment ago; else null.
export function wildById(id, ms, homes) {
  if (typeof id !== 'string' || id.length > 60) return null;
  return wildsAt(ms, homes).find(w => w.id === id) ?? wildsAt(ms - GRACE, homes).find(w => w.id === id) ?? null;
}

// Somebody you met while there was no connection: who that was, up to three days later. Only for the study page, never to catch it.
export const LATE = 3 * 24 * 60 * MIN;
export function wildThen(id, ms, homes) {
  const [, home, k, life = 0, n] = (typeof id === 'string' && id.length <= 60 && id.match(/^([^.]+)\.(\d+)(?:\.(\d+))?\.(\d+)$/)) || [], off = !home ? null : homes.some(h => h.herd && h.id === home) ? herdOff(home) : +k < PACK_MOST ? areasOf(homes).flatMap(a => a.slots).find(s => s.home.id === home)?.off : null; if (off == null) return null;
  const at = +n * WINDOW + off + life * LIFE + 1; return at <= ms && at > ms - LATE ? wildsAt(at, homes).find(w => w.id === id) ?? null : null;
}

// BUSY: which animal it is, whatever its life: the id without it. Two ids of one animal never stand in one fight (hunt.js).
export const oneOf = id => String(id).replace(/^([^.]+\.\d+)\.\d+(\.\d+)$/, '$1$2');

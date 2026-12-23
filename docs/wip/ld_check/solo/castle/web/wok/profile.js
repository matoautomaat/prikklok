// WOK WARS: what a player owns and has done, kept on this device.
// Everything in the shop is looks only.

const ROUTE = 3, VERSION = 1;
const KEY = id => 'wok.save.' + id;

const list = (slot, rows) => rows.map(([id, price, extra]) => ({ id, slot, key: slot + ':' + id, price, ...extra }));
const set = (jacket, apron, pants, shoes) => ({ jacket, apron, pants, shoes });

export const SLOTS = ['hat', 'outfit', 'scarf', 'back', 'trail', 'head', 'dance'];
export const CATALOG = {
  hat: list('hat', [['toque', 0], ['none', 0], ['bamboo', 60], ['flower', 80], ['beanie', 90], ['party', 110], ['steamer', 150], ['wok', 200], ['panda', 300], ['crown', 450], ['dragon', 600]]),
  outfit: list('outfit', [
    ['white', 0, set('#FFF6E6', '#D8282F', '#3A2A33', '#2B1A1D')],
    ['jade', 0, set('#2FA982', '#FFF1CF', '#24463F', '#F2B33D')],
    ['sriracha', 60, set('#E23A2E', '#46A35A', '#7C1420', '#FFF1CF')],
    ['mango', 60, set('#FFB52E', '#FF7A3C', '#8A4B12', '#FFF6E6')],
    ['blueberry', 80, set('#4C6FE0', '#FFE3A3', '#233067', '#F06A6A')],
    ['lotus', 90, set('#F58FB4', '#FFF6E6', '#8E3B66', '#5FC7A0')],
    ['matcha', 90, set('#A8CB6A', '#5B3E2B', '#4F7040', '#FFF1CF')],
    ['sesame', 120, set('#2E2A33', '#E8DCC2', '#19161C', '#D8282F')],
    ['tiger', 160, set('#F58A1F', '#2B1A1D', '#FFF1CF', '#2B1A1D')],
    ['ube', 180, set('#8B5BD6', '#FFD45C', '#47297C', '#FF8FB1')],
    ['lagoon', 220, set('#28B7C6', '#FF6F61', '#0E5563', '#FFE08A')],
    ['goldleaf', 550, set('#F2B62F', '#B3141E', '#7A0F18', '#FFE9A8')],
  ]),
  scarf: list('scarf', [
    ['red', 0, { color: '#E02B33' }], ['green', 0, { color: '#22A67A' }], ['yellow', 30, { color: '#FFC23D' }], ['blue', 30, { color: '#3F7BEA' }],
    ['pink', 40, { color: '#FF7FAE' }], ['orange', 40, { color: '#FF8A2B' }], ['violet', 60, { color: '#8E5CE0' }], ['black', 80, { color: '#2A2026' }],
  ]),
  back: list('back', [['none', 0], ['basket', 90], ['noodle', 140], ['cookie', 180], ['wok', 240], ['koi', 380]]),
  trail: list('trail', [['none', 0], ['flour', 50], ['steam', 90], ['petals', 130], ['stars', 180], ['sparks', 260], ['rainbow', 500]]),
  head: list('head', [['chef', 0], ['bao', 320]]),
  dance: list('dance', [['dance1', 0], ['wave', 0], ['cheer', 60], ['laugh', 90], ['dance2', 160]]),
};
const FIRST = { hat: 'toque', outfit: 'white', scarf: 'red', back: 'none', trail: 'none', head: 'chef', dance: 'dance1' };
const find = (slot, id) => CATALOG[slot]?.find(i => i.id === id) || null;

// What a race is worth. A middling race gives about 45, a hot win about 80.
// place null = not finished; total 1 = against the clock.
// Three stars per level, for time. Pace is in metres per second along the whole
// climb, so a long mountain does not ask for more than a short one.
const PACE = { 1: [0, 4.0, 4.9], 2: [0, 3.9, 4.8], 3: [0, 3.5, 4.6] };
export const starTimes = (level, C) => PACE[level].map(p => (p ? Math.round(C.finish.s / p) : Infinity));

export function reward({ place = null, total = 1, coins = 0, level = 1, best = false, stars = 0 } = {}) {
  const parts = [], add = (key, n) => { n = Math.round(n); if (n > 0) parts.push({ key, n }); };
  add(place == null ? 'joined' : 'finish', place == null ? 5 : 15);
  if (place != null && total > 1) add('place', 30 * (total - place) / (total - 1));
  add('coins', Math.min(20, coins));
  if (place != null) add('heat', (level - 1) * 6);
  if (best) add('best', 10);
  add('stars', stars * 15);
  return { total: parts.reduce((s, p) => s + p.n, 0), parts };
}

const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

function clean(raw) {
  const r = obj(raw), s = obj(r.settings), e = obj(r.equipped);
  const owned = new Set();
  for (const slot of SLOTS) for (const i of CATALOG[slot]) if (!i.price || (Array.isArray(r.owned) && r.owned.includes(i.key))) owned.add(i.key);
  const equipped = {};
  for (const slot of SLOTS) equipped[slot] = find(slot, e[slot]) && owned.has(slot + ':' + e[slot]) ? e[slot] : FIRST[slot];
  const best = {}; // times from before the mountain (another, shorter route) do not count any more
  if (r.route === ROUTE) for (const [k, v] of Object.entries(obj(r.best))) if (/^(l[1-3]|d\d{1,12})$/.test(k) && typeof v === 'number' && v > 0 && v < 36000) best[k] = v;
  return {
    v: VERSION, route: ROUTE, coins: Math.round(num(r.coins, 0, 999999, 0)), owned, equipped, best,
    stars: [1, 2, 3].map(l => (r.route === ROUTE ? Math.round(num(r.stars?.[l - 1], 0, 3, 0)) : 0)), form: [0, 1, 2].map(i => num(Array.isArray(r.form) ? r.form[i] : null, 0, 1.15, 0.4)),
    races: Math.round(num(r.races, 0, 1e6, 0)), wins: Math.round(num(r.wins, 0, 1e6, 0)),
    settings: {
      quality: ['auto', 'high', 'medium', 'low'].includes(s.quality) ? s.quality : 'auto',
      sfx: num(s.sfx, 0, 1, 0.8), music: num(s.music, 0, 1, 0.6), sens: num(s.sens, 0.2, 2, 1),
      invertY: bool(s.invertY, false), tutorialDone: r.route === ROUTE && bool(s.tutorialDone, false),
    },
  };
}

export function createProfile(userId) {
  const key = KEY(userId ?? 'guest');
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
  const drop = k => { try { localStorage.removeItem(k); } catch { /* private window */ } };
  const parse = s => { try { return JSON.parse(s); } catch { return null; } };
  const raw = parse(read(key));
  let d = clean(raw && raw.v <= VERSION ? raw : null);
  const save = () => write(key, JSON.stringify({ ...d, owned: [...d.owned] }));
  const ghosts = {}; // also in memory, so a private window still has its ghost
  const gkey = k => key + '.ghost.' + String(k).replace(/[^\w-]/g, '');

  const P = {
    get coins() { return d.coins; },
    get owned() { return d.owned; },
    get equipped() { return d.equipped; },
    get settings() { return d.settings; },
    get best() { return d.best; },
    get races() { return d.races; },
    get wins() { return d.wins; },
    owns: (slot, id) => d.owned.has(slot + ':' + id),
    bestOf: level => d.best['l' + level] ?? null,
    bestDaily: seed => d.best['d' + seed] ?? null,
    // colours and ids in one object, ready for the 3D chef (chefs.js)
    look(eq = d.equipped) {
      const o = find('outfit', eq.outfit) || CATALOG.outfit[0], s = find('scarf', eq.scarf) || CATALOG.scarf[0];
      return { head: eq.head, hat: eq.hat, jacket: o.jacket, apron: o.apron, pants: o.pants, shoes: o.shoes, scarf: s.color, back: eq.back, trail: eq.trail, dance: eq.dance };
    },
    // id is 'hat:wok', or an id with its slot ('wok', 'hat')
    buy(id, slot) {
      let i = null;
      if (slot) i = find(slot, id);
      else if (String(id).includes(':')) i = find(...String(id).split(':'));
      else for (const s of SLOTS) { const c = find(s, id); if (c && (!i || (d.owned.has(i.key) && !d.owned.has(c.key)))) i = c; }
      if (!i || d.owned.has(i.key) || d.coins < i.price) return false;
      d.coins -= i.price; d.owned.add(i.key); save();
      return true;
    },
    equip(slot, id) {
      if (!find(slot, id) || !d.owned.has(slot + ':' + id)) return false;
      d.equipped = { ...d.equipped, [slot]: id }; save();
      return true;
    },
    addCoins(n) { d.coins = Math.round(num(d.coins + (Number(n) || 0), 0, 999999, d.coins)); save(); return d.coins; },
    starsOf: level => d.stars[level - 1],
    // what this time earned, how many of those are new, and what the next one asks
    addStars(level, time, need) {
      const n = time ? need.filter(x => time <= x).length : 0, old = d.stars[level - 1], fresh = Math.max(0, n - old);
      if (fresh) { d.stars[level - 1] = n; save(); }
      return { n, fresh, next: n < 3 ? need[n] : null };
    },
    form: level => d.form[level - 1],
    addForm(level, place, total) {
      const k = place == null ? -0.1 : [0.12, 0.05, 0.01, 0, -0.03, -0.05, -0.08][Math.min(6, Math.floor((place - 1) * 8 / total))];
      d.form[level - 1] = num(d.form[level - 1] + k, 0, 1.15, 0.4); save();
    },
    addRace(won) { d.races++; if (won) d.wins++; save(); },
    record({ level, seed, daily, time }) {
      const k = daily ? 'd' + seed : 'l' + level, old = d.best[k] ?? null;
      const ok = typeof time === 'number' && isFinite(time) && time > 0, isBest = ok && (old == null || time < old);
      if (isBest) {
        d.best[k] = time;
        const days = Object.keys(d.best).filter(x => x[0] === 'd' && x !== k); // the last two weeks will do
        for (const x of days.slice(0, Math.max(0, days.length - 13))) delete d.best[x];
        save();
      }
      return { best: isBest ? time : old, isBest, previous: old };
    },
    getGhost(k) { return ghosts[k] ?? read(gkey(k)); },
    setGhost(k, str) { ghosts[k] = String(str); return write(gkey(k), String(str)); },
    // d.settings stays the same object, so whoever holds it sees the change
    setSettings(patch) { Object.assign(d.settings, clean({ route: ROUTE, settings: { ...d.settings, ...patch } }).settings); save(); return d.settings; },
    reset() {
      try { for (const k of Object.keys(localStorage)) if (k.startsWith(key + '.ghost.')) localStorage.removeItem(k); } catch { /* fine */ }
      for (const k of Object.keys(ghosts)) delete ghosts[k];
      const live = d.settings;
      drop(key); d = clean(null); d.settings = Object.assign(live, d.settings);
    },
  };
  return P;
}

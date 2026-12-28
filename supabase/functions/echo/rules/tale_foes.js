// ECHO ISLES: who stands between you and a hidden princess (tales.js). Ordinary animals of the land in an ordinary fight in the open (hunt.js): own
// ticket, played again by the service, paid like any other. The only thing of their own: they are there for you alone, as long as you are at that step,
// and who you beat stays away, for ever, also when you lose the others. Pure; the fight, the page and the server read the same places.
//   HOMES[id]          where they live: a home as in the lands; y is the ground there (tests/echo/tales.test.mjs measures it)
//   foesOf(land, tales) -> [wild]       who stands there now      foeOf(tales, id) -> wild or null      fell(tales, id)      allFell(tales, tale, step)
export const FOES = {
  apple: { 1: { land: 'bellwater', area: 'grove', at: [-71.4, 8, -123.6], r: 2.6, who: [['bambas', 11], ['mosso', 11], ['lotil', 13]] } },
  soldier: {
    1: { land: 'peak', area: 'meadow', at: [44.8, 0, -6.6], r: 2.2, who: [['bambas', 23, 1]] },
    2: { land: 'peak', area: 'meadow', at: [44.8, 0, -6.6], r: 2.4, who: [['snippo', 23, 1], ['vonkel', 23, 1]] },
    3: { land: 'peak', area: 'meadow', at: [44.8, 0, -6.6], r: 2.4, who: [['zegella', 25, 1], ['trommo', 25, 1]] },
  },
  carpet: { 1: { land: 'bellwater', area: 'meadow', at: [172.6, 0, -36.3], r: 2, who: [['snippo', 7], ['vonkel', 7]] } }, // the levels of the land around them (BANDS in wilds.js)
  archer: { 0: { land: 'peak', area: 'moon', at: [-5, 0, -66], r: 2.2, who: [['trommo', 38, 1], ['sleet', 39, 1]] } },
  rose: { 1: { land: 'haunt', area: 'haunt', at: [30, 0, -4], r: 1.4, who: [['oeli', 16]] } }, // the Hundred-Year Night (rose.js): the night creature by the moss, at your own level when that is lower
  ice: { 1: { land: 'skerry', area: 'rime', at: [-57, 0, -191], r: 2, who: [['sleet', 33, 1]] } },
};
const AWAY = 8e15, own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
export const HOMES = {}, LIST = {};
for (const tale in FOES) for (const step in FOES[tale]) {
  const q = FOES[tale][step], id = `t_${tale}${step}`, home = HOMES[id] = { id, area: q.area, x: q.at[0], y: q.at[1], z: q.at[2], r: q.r, slots: q.who.length, kind: 'grass', fierce: true, tale, step: +step, land: q.land };
  q.who.forEach(([species, level, stage = 0], i) => { LIST[`${id}.${i}`] = { id: `${id}.${i}`, home: id, slot: i, area: q.area, species, stage, level, tale: true, temper: 'brave', hue: 'plain', seed: 7919 * (i + 1) + 104729 * +step + tale.length, since: 0, until: AWAY, place: home, bit: 1 << i }; });
}
const down = (tales, h) => { const n = h.tale === 'rose' ? tales?.rose?.m : tales?.[`${h.tale}.f${h.step}`]; return Number.isInteger(n) ? n : 0; };
export const allFell = (tales, tale, step) => { const q = own(FOES, tale)?.[step], h = HOMES[`t_${tale}${step}`]; return !!q && (down(tales, h) & (1 << q.who.length) - 1) === (1 << q.who.length) - 1; };
const at = (tales, k) => (k === 'rose' ? tales?.rose?.s : tales?.[k]), there = (tales, w) => (Number.isInteger(at(tales, w.place.tale)) ? at(tales, w.place.tale) : 0) === w.place.step && !(down(tales, w.place) & w.bit);
const LOW = 1, fit = (w, level) => (w.place.tale === 'rose' && level > 0 && level < w.level ? { ...w, level: Math.max(LOW, level) } : w);
export const foesOf = (land, tales, level = 0) => Object.values(LIST).filter(w => w.place.land === land && there(tales, w)).map(w => fit(w, level)); // level: of your hero
export function foeOf(tales, id, level = 0) { const w = typeof id === 'string' ? own(LIST, id) : null; if (!w || !there(tales, w)) return null; const { place: _, bit: __, ...q } = fit(w, level); return q; }
export function fell(tales, id) { const w = own(LIST, id); if (w?.place.tale === 'rose') { if (tales.rose && there(tales, w)) tales.rose = { ...tales.rose, m: 1 }; } else if (w) { const k = `${w.place.tale}.f${w.place.step}`; tales[k] = down(tales, w.place) | w.bit; } return !!w; }

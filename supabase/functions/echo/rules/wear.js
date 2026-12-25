// ECHO ISLES: everything you can put on, as plain data (the server and the tests read it too). Nothing here is for sale and
// nothing is chance: a thing is in a chest or belongs to a number of lucky cats (rules/treasures.js), and once found it is yours.
//   slot 'head' 'face' 'back'   one thing each, fits everybody (assets/wear.pack)
//   slot 'umbrella'             n: its number in look.umbrella. 0..5 are free for ever
//   slot 'cloth'                n: its number in look.palette, a painted pattern for everybody. 0..5 are free for ever
export const WEAR = [
  { id: 'straw', slot: 'head', name: ['Strohoed', '草帽'] },
  { id: 'panda', slot: 'head', name: ['Pandamuts', '熊猫帽'] },
  { id: 'draco', slot: 'head', name: ['Drakenmuts', '小龙帽'] },
  { id: 'cook', slot: 'head', name: ['Koksmuts', '厨师帽'] },
  { id: 'flowers', slot: 'head', name: ['Bloemenkrans', '花环'] },
  { id: 'winter', slot: 'head', name: ['Wintermuts', '护耳帽'] },
  { id: 'crown', slot: 'head', name: ['Wolkenkroon', '云冠'] },
  { id: 'shades', slot: 'face', name: ['Zonnebril', '墨镜'] },
  { id: 'fox', slot: 'face', name: ['Vossenmasker', '狐狸面具'] },
  { id: 'basket', slot: 'back', name: ['Dumplingmand', '蒸笼背篓'] },
  { id: 'lamp', slot: 'back', name: ['Lampion', '小灯笼'] },
  { id: 'wings', slot: 'back', name: ['Papieren vleugels', '纸翅膀'] },
  { id: 'drum', slot: 'back', name: ['Trommeltje', '小鼓'] },
  { id: 'kitten', slot: 'back', name: ['Slapend katje', '睡猫背包'] },
  { id: 'u_koi', slot: 'umbrella', n: 6, name: ['Koi-parasol', '锦鲤伞'] },
  { id: 'u_lantern', slot: 'umbrella', n: 7, name: ['Lampionparasol', '灯笼伞'] },
  { id: 'u_stars', slot: 'umbrella', n: 8, name: ['Sterrenparasol', '星空伞'] },
  { id: 'u_crane', slot: 'umbrella', n: 9, name: ['Kraanvogelparasol', '仙鹤伞'] },
  { id: 'u_lotus', slot: 'umbrella', n: 10, name: ['Lotusparasol', '莲花伞'] },
  { id: 'u_dragon', slot: 'umbrella', n: 11, name: ['Drakenparasol', '云龙伞'] },
  { id: 'c_wave', slot: 'cloth', n: 6, name: ['Golvenstof', '海浪纹'] },
  { id: 'c_bloom', slot: 'cloth', n: 7, name: ['Bloesemstof', '梅花纹'] },
];
export const WEAR_ID = Object.fromEntries(WEAR.map(q => [q.id, q])), SLOTS = ['head', 'face', 'back'], FREE = 6, LEFT_OUT = { masker: ['face', 'back'] }; // LEFT_OUT: he has a mask and a cloak of his own, so these stay off while you are him. FREE: how many umbrellas and colours are everybody's
export const wearAt = (slot, n) => WEAR.find(q => q.slot === slot && q.n === n) || null;

// what somebody may really wear: what is not theirs falls back to nothing, or to the first colour
export function allowed(look, owned = []) {
  const has = id => !id || owned.includes(id), o = { ...look };
  for (const s of SLOTS) if (o[s] && !(WEAR_ID[o[s]]?.slot === s && has(o[s]))) o[s] = '';
  for (const [k, s] of [['umbrella', 'umbrella'], ['palette', 'cloth']]) if ((o[k] | 0) >= FREE && !has(wearAt(s, o[k] | 0)?.id ?? '?')) o[k] = 0;
  return o;
}

// Your own hero, made in the mirror (own/record.js has the words and colours): a record beside the look there was. Free for everybody and only a look.
// Here is how many choices each part has, so that everybody who reads a save or hears a friend keeps known values and nothing else.
export const OWN_V = 1, OWN = { skin: 10, hair: 16, tone: 12, brow: 4, eye: 4, iris: 8, nose: 3, jaw: 3, mouth: 3, dots: 3, scar: 4, beard: 5, build: 4 };
export function cleanOwn(v) { // whatever came in -> a whole record, or null
  if (!v || typeof v !== 'object' || Array.isArray(v) || v.v !== OWN_V) return null; const o = { v: OWN_V };
  for (const k in OWN) { const n = Object.hasOwn(v, k) ? v[k] : 0; o[k] = Number.isInteger(n) && n >= 0 && n < OWN[k] ? n : 0; } return o;
}

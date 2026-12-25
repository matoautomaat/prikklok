// ECHO ISLES: everything you can put on, as plain data (the server and the tests read it too). Nothing here is for sale and
// nothing is chance: a thing is in a chest or belongs to a number of lucky cats (rules/treasures.js), and once found it is yours.
//   slot 'head' 'face' 'back'   one thing each, fits everybody (assets/wear.pack)
//   slot 'umbrella'             n: its number in look.umbrella. 0..5 are free for ever
//   slot 'cloth'                n: its number in look.palette, a painted pattern for everybody. 0..5 are free for ever
export const WEAR = [
  { id: 'straw', slot: 'head', name: ['Straw hat', '草帽'] },
  { id: 'panda', slot: 'head', name: ['Panda hat', '熊猫帽'] },
  { id: 'draco', slot: 'head', name: ['Dragon hat', '小龙帽'] },
  { id: 'cook', slot: 'head', name: ['Chef\'s hat', '厨师帽'] },
  { id: 'flowers', slot: 'head', name: ['Flower crown', '花环'] },
  { id: 'winter', slot: 'head', name: ['Winter hat', '护耳帽'] },
  { id: 'crown', slot: 'head', name: ['Cloud crown', '云冠'] },
  { id: 'shades', slot: 'face', name: ['Sunglasses', '墨镜'] },
  { id: 'fox', slot: 'face', name: ['Fox mask', '狐狸面具'] },
  { id: 'basket', slot: 'back', name: ['Dumpling basket', '蒸笼背篓'] },
  { id: 'lamp', slot: 'back', name: ['Lantern', '小灯笼'] },
  { id: 'wings', slot: 'back', name: ['Paper wings', '纸翅膀'] },
  { id: 'drum', slot: 'back', name: ['Little drum', '小鼓'] },
  { id: 'kitten', slot: 'back', name: ['Sleeping kitten', '睡猫背包'] },
  { id: 'u_koi', slot: 'umbrella', n: 6, name: ['Koi parasol', '锦鲤伞'] },
  { id: 'u_lantern', slot: 'umbrella', n: 7, name: ['Lantern parasol', '灯笼伞'] },
  { id: 'u_stars', slot: 'umbrella', n: 8, name: ['Star parasol', '星空伞'] },
  { id: 'u_crane', slot: 'umbrella', n: 9, name: ['Crane parasol', '仙鹤伞'] },
  { id: 'u_lotus', slot: 'umbrella', n: 10, name: ['Lotus parasol', '莲花伞'] },
  { id: 'u_dragon', slot: 'umbrella', n: 11, name: ['Dragon parasol', '云龙伞'] },
  { id: 'c_wave', slot: 'cloth', n: 6, name: ['Wave silk', '海浪纹'] },
  { id: 'c_bloom', slot: 'cloth', n: 7, name: ['Blossom silk', '梅花纹'] },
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

// ------------------------------------------------------------ the two trophy wings, and when you get one (own/wings.js draws them)
// Only something to look at: no speed, no height, no strength. They are won, never sold, and nobody needs them for anything.
// One more hard hunt that may give one: a line in WINGS_OF (the id of who you beat -> which wings) and, when it is no giant (giants go through giantResult in core.js), one call of trophy() after its win.
//   A win over one of these is one check, CHANCE of a hundred, one time for each player and each fight. The SURE-th win gives it for certain. What you have is not checked again.
export const CHANCE = 0.03, SURE = 40;
export const WINGS = {
  sail: { name: ['Teal sail', '青帆之翼'], from: ['Donderwiek or the Hollow Emperor', '雷鹏或空甲龙'] },
  fan: { name: ['Amber fan', '琥珀扇翼'], from: ['Bellhart', '钟鹿'] },
};
export const WINGS_OF = { donderwiek: 'sail', holle: 'sail', bellhart: 'fan' };
export const wingsOf = (p, id) => { const q = p?.wings?.[id]; return { n: q?.n | 0, got: !!q?.got }; };
export const cleanWings = v => (typeof v === 'string' && Object.hasOwn(WINGS, v) ? v : ''); // a look: known ones only

// after a win that counts. p: the player, roll(): 0..1, asked once -> { id, n, got } for the answer, or null: nothing to win here (any more)
export function trophy(p, foe, roll, now) {
  const id = Object.hasOwn(WINGS_OF, foe) ? WINGS_OF[foe] : null; if (!id) return null; p.wings ??= {}; const q = p.wings[id] ??= { n: 0 }; if (q.got) return null;
  q.n++; if (roll() < CHANCE || q.n >= SURE) q.got = now || 1; return { id, n: q.n, got: !!q.got };
}

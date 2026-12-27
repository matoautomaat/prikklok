// What else happens while a giant rises (entrance_lands.js, `does`): one word, one small thing you see, hear or feel. K: the tools of view_giant.js.
//   word(K, B, line)    line: [second, word, ...]
//   voiced(tap, id)     the roar itself, a file of its own; `call(id)` fetches it as soon as you come near, so it is there in time
import { desk } from './sound_level.js';
const { sin, cos, PI, random } = Math, SLAG = 0x4a3f3c, GOLD = 0xffc24a, LAVA = 0xff7a2a, STONE = 0xb7aec2, WATER = 0xbfe9f2, SAND = 0xd9c39a, LEAVES = [0xe2622a, 0xf0a63a, 0xc23b2a], EARTH = { nian: SLAG, krakel: 0x5f7f74, diepbek: WATER, donderwiek: 0x8a8fa6, holle: 0x7f86a8, ashyoke: SLAG, empress: STONE, skerrok: SAND, bellhart: 0xa9b87a, plough: 0x8a6a4a, uninvited: 0x8b8496 };
const few = (K, n) => Math.ceil(n * (K.low ? .5 : 1)), some = l => l[random() * l.length | 0];
const WORDS = {
  own: (K, B) => K.sound.play('snort', .8, 0, .55), // a sound of its own file (entrance.js asks giant_voice.js for it first)
  say: (K, B, name, vol = 1, rate = 1) => K.sound.play(name, vol, 0, rate),
  shake: (K, B, k) => K.quake(k),
  dust(K, B, bone, n = 6) { K.dust(K.bone(K.p, B, bone), n, .8, 1.6, EARTH[B.id]); },
  // a fist, a hoof or a tail comes down
  slam(K, B, bone, k = .6) { K.bone(K.p, B, bone); K.dust(K.p, 6 + 8 * k, 1 + k, 2 + 3 * k, EARTH[B.id]); K.quake(k); K.sound.play('land', .5 + .5 * k, 0, 1.15 - .45 * k); },
  smoke(K, B) { K.bone(K.p, B, 'head', 0, -.4, 1.2); K.dust(K.p, 5, .5, 1.4, 0x6a6266, .9); },
  sparks(K, B) { for (let i = few(K, 14); i--;) { K.bone(K.p, B, 'chest', (random() - .5) * 2, random(), .8); K.feather(K.p, 3.4, some([GOLD, LAVA]), 1.3, .22, 1.6); } K.sound.play('crackle', .8); },
  // stones that fly from a hole in the floor
  burst(K, B, size) { const R = B.root.position; K.p.set(R.x, R.y, R.z); K.dust(K.p, 10, size, 3, STONE, 1.2); for (let i = few(K, 9); i--;) { const a = random() * PI * 2; K.p.set(R.x + sin(a) * size * .7, R.y + .3, R.z + cos(a) * size * .7); K.feather(K.p, 3.6, STONE, 1, .4, 1.4); } K.quake(.35); K.sound.play('crack', .5, 0, .7); },
  leaves(K, B) { for (let i = few(K, 12); i--;) { K.bone(K.p, B, 'spine', (random() - .5) * 2.4, .8 + random(), (random() - .5) * 2.4); K.feather(K.p, 3.2, some(LEAVES), 1.8, .34, 1); } K.sound.play('swish', .3, 0, 1.4); },
  splash(K, B, size) { const R = B.root.position; K.p.set(R.x, R.y, R.z); K.dust(K.p, 12, size * .6, 2 + size * .7, WATER, 1 + size * .4); for (let i = few(K, 12); i--;) { const a = random() * PI * 2; K.p.set(R.x + sin(a) * size * .5, R.y + .5, R.z + cos(a) * size * .5); K.feather(K.p, 2 + size * .6, WATER, .9, .24, 1.7); } K.sound.play('splash', .4 + size * .13, 0, 1.2 - size * .08); },
  sand(K, B) { for (const b of ['chest', 'hips']) { K.bone(K.p, B, b); K.p.y += .6; for (let i = few(K, 6); i--;) K.feather(K.p, 1.8, SAND, 1.1, .26, .4); K.dust(K.p, 4, 1.4, 1.2, SAND); } },
  surf(K, B) { K.sound.play('surf', .7, .3, .8); },
  ring(K, B, k) { B.bells?.ring('l', k); B.bells?.ring('r', k * .8); K.sound.play('clank', .35 * k, 0, 1.3); },
  // the five of the mountain (entrance_peak.js), and the breath of every roar
  embers(K, B, n) { for (let i = few(K, n); i--;) { K.bone(K.p, B, 'chest', (random() - .5) * 3, random() * 2 - 1, random() * 2); K.feather(K.p, 2.6, some([GOLD, LAVA]), 2, .16, 1.9); } },
  tiles(K, B, n) { for (let i = few(K, n); i--;) { K.bone(K.p, B, i % 2 ? 'spine' : 'chest', (random() - .5) * 3, random(), (random() - .5) * 2); K.feather(K.p, 2.2, some([0x4f7a6c, 0x35564e, 0x9fc4b4]), 1.2, .32, .7); } },
  feathers(K, B, n) { for (let i = few(K, n); i--;) { K.bone(K.p, B, 'chest', (random() - .5) * 7, random() * 2, (random() - .5) * 2); K.feather(K.p, 3, i % 2 ? 0x20263c : 0x4a5890, 3, .5); } },
  light(K, B, n) { for (let i = few(K, n); i--;) { K.bone(K.p, B, 'chest', (random() - .5) * 3, random() * 2 - 1, .6); K.feather(K.p, 1.9, some([0xcfe0ff, 0x9fb8ff, 0xffffff]), 1.8, .15, 1.6); } },
  threads(K, B, n) { for (let i = few(K, n); i--;) { K.bone(K.p, B, 'chest', (random() - .5) * 3, random() * 2 - 1, 1); K.feather(K.p, 2.6, some([0xc9c3d6, 0xf3efff, 0x7d6a9c]), 2.2, .3, 1); } }, // THE UNINVITED
  gust(K, B, k) { const R = B.root.position; K.p.set(R.x, R.y, R.z); K.dust(K.p, 14, B.h * .5, 6 * k, EARTH[B.id], .8); K.sound.play('swish', .6, 0, .6); },
  wind(K, B, k) { const R = B.root.position; K.p.set(R.x, R.y, R.z); K.dust(K.p, 12, B.h * .35, 5 * k, EARTH[B.id], .7); },
  throat: (K, B, k) => B.throat?.set(k),
  bristles(K, B, k, hop) { B.bristles?.rise(k); if (hop) B.bristles?.shake(); },
};
export const KNOWN = Object.keys(WORDS);
export const word = (K, B, [, w, ...rest]) => WORDS[w]?.(K, B, ...rest);

const URLS = {}, kept = new Map(); let home = null;
for (const id of ['ashyoke', 'empress', 'bellhart', 'croaker', 'plough', 'skerrok']) URLS[id] = new URL(`../assets/roar/${id}.mp3`, import.meta.url).href;
export function call(tap, id, get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })) {
  if (!tap?.ctx || !URLS[id]) return null; if (home !== tap.ctx) { home = tap.ctx; kept.clear(); }
  if (!kept.has(id)) { const o = { b: null }, c = home; kept.set(id, o); get(URLS[id]).then(d => c.decodeAudioData(d)).then(b => { o.b = b; }).catch(() => { if (kept.get(id) === o) kept.delete(id); }); } return kept.get(id);
}
export const LOUD = .8;
// true: it sounds now. false: not there yet; the giant then roars with the made one (sound_giant.js), never in silence. stop: end it softly
export function voiced(tap, id, vol = 1) {
  const o = call(tap, id); if (!o?.b || !tap.loud) return false; const c = tap.ctx, D = desk(tap), s = c.createBufferSource(), g = c.createGain(); s.buffer = o.b; g.gain.value = LOUD * vol; s.connect(g); g.connect(D.warn);
  if (!D.claim('warn', vol, s, g, c.currentTime, c.currentTime + o.b.duration)) return false; s.start(); return { stop(secs = .25) { try { g.gain.setTargetAtTime(0, c.currentTime, secs / 3); s.stop(c.currentTime + secs * 1.5); } catch { /* over already */ } } };
}

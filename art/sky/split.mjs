// WOLKENTUIN: garden.pack and isles.pack hold every model there is; the first picture needs less than half of them. This makes three packs out of them:
//   base.pack   what every land needs, and what lights.js wants at once      home.pack   what stands on the isles
//   more.pack   the rest (toys for your own isle, pieces of the older gardens): pieces.js fetches it after the first picture
// node art/sky/files.mjs does this too (and checks it): run that after a change in one of the two packs, or in what stands in a land.
import { readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SKY = resolve(dirname(fileURLToPath(import.meta.url)), '../../web/sky'), ALWAYS = ['chest', 'chest_lid', 'f_crystal', 'f_dumpling', 'f_shard', 'lantern_post'];
const module = f => import(pathToFileURL(join(SKY, f)).href);

function read(name) {
  const b = gunzipSync(readFileSync(join(SKY, 'assets', name + '.pack'))), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), root = j.nodes.find(q => q.extras?.pieces).extras;
  const V = j.bufferViews.map(v => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)), at = [0, 0, 0, 0, 0], out = [];
  for (const [k, l] of Object.entries(root.pieces)) out.push([k, { l, at: root.at?.[k], cuts: l.map(([, a, m]) => [a * 6, a * 3, a * 4, a * 3, m * 2].map((q, i) => V[i].subarray(at[i], at[i] += q))) }]);
  return out;
}
function write(list, extra) {
  const views = [0, 1, 2, 3, 4].map(i => Buffer.concat(list.flatMap(([, p]) => p.cuts.map(c => c[i])))), pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]); let o = 0; const at = Object.fromEntries(list.filter(([, p]) => p.at).map(([k, p]) => [k, p.at]));
  const all = views.map(pad), bufferViews = all.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: views[i].length }; o += b.length; return v; }), bin = Buffer.concat(all);
  let js = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ extras: { pieces: Object.fromEntries(list.map(([k, p]) => [k, p.l])), at, ...extra } }], buffers: [{ byteLength: bin.length }], bufferViews })); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); mid.writeUInt32LE(bin.length, 0); mid.write('BIN\0', 4);
  const z = gzipSync(Buffer.concat([head, js, mid, bin]), { level: 9, memLevel: 9 }); z[9] = 255; return z; // the byte that says on which computer it was made
}
export async function packs() { // -> [[file, bytes]]
  const [{ stem, needs, PIECES }, { PLACES }] = await Promise.all([module('pieces.js'), module('courses.js')]), course = async f => { const m = await f; return needs(m.makeCourse({ level: 2 })); };
  const every = new Map([...read('garden'), ...read('isles')]), SHEET = /^(earth|silk|crystal|shine|glaze|leaves)$/; // these are painted from isles.webp: PAINT in pieces.js
  const base = new Set(ALWAYS), home = await course(module('places/isles.js')); for (const p of PLACES.filter(q => q.land)) for (const n of await course(p.load())) base.add(n);
  const which = k => (base.has(stem(k)) || base.has(k) ? 'base' : home.has(stem(k)) || home.has(k) ? 'home' : 'more'), L = { base: [], home: [], more: [] }; for (const e of every) L[which(e[0])].push(e); void PIECES;
  const sheet = Object.fromEntries(Object.entries(L).map(([k, l]) => [k, l.some(([, p]) => p.l.some(([kind]) => SHEET.test(kind)))])), rest = { home: [...new Set(L.home.map(([k]) => stem(k)))], more: [...new Set(L.more.map(([k]) => stem(k)))] };
  return Object.entries(L).map(([k, l]) => [join(SKY, 'assets', k + '.pack'), write(l, k === 'base' ? { rest, sheet } : {})]);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) for (const [f, b] of await packs()) { const p = JSON.parse(gunzipSync(b).subarray(20, 20 + gunzipSync(b).readUInt32LE(12))).nodes[0].extras; console.log(f.split('/').pop(), b.length, Object.keys(p.pieces).length, 'models', JSON.stringify(p.sheet || ''), Object.keys(p.pieces).length < 40 ? Object.keys(p.pieces).join(' ') : ''); }

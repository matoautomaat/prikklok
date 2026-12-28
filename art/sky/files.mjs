// WOLKENTUIN: the list of what the game is made of, so a phone can ask for everything at once and keep what did not change.
//   node art/sky/files.mjs            writes it again: after every change in web/sky/assets, and after a new import in the game
//                                     (it also makes base.pack, home.pack and more.pack again: split.mjs)
//   node art/sky/files.mjs --check    says whether it is still right (tests/sky/files.test.mjs does the same)
// It writes web/sky/files.js (every file of web/sky/assets with the first ten signs of its sha256 and its size: the version in its address) and,
// between the two marks in web/sky/early.js, which scripts are needed before the first picture, at home and for every land.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { packs } from './split.mjs';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '../../web'), SKY = join(WEB, 'sky'), MARK = ['/* LIST */', '/* END */'];
// what is loaded with import() before you see anything: the start of world.js and main.js. A new one there belongs here too (the test tells you)
export const START = ['main.js', 'texts.js']; // with these the loading screen stands: they go before everything else
export const HOME = ['main.js', 'texts.js', 'pieces.js', 'look.js', 'nature.js', 'people.js', 'fx.js', 'audio.js', 'places/isles.js', 'echo/giant_gifts.js', 'echo/habitat/ground.js'];
export const DOOR = 'open.js'; // it stands before anything is asked for and brings the rest: not in the list
export const FIRST = ['main.js', 'world.js', 'pieces.js', 'look.js', 'nature.js', 'people.js', 'fx.js']; // in these every import() is looked at
export const LATER = ['./echo/', './places/', './own/', './wings/']; // import() of what comes when you need it

const STAMP = /(export const STAMP = )'[0-9a-f]*'/;
const text = f => readFileSync(f, 'utf8');
export function closure(roots, seen = new Set()) { // everything that comes along with these files, each once, in the order the browser meets them
  for (const r of roots) { const f = resolve(SKY, r); if (seen.has(f)) continue; if (!existsSync(f)) throw new Error('no file ' + relative(WEB, f)); seen.add(f); closure([...text(f).matchAll(/^\s*(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)].map(m => join(dirname(f), m[1] || m[2])), seen); }
  return seen;
}
const short = f => relative(SKY, f).replaceAll('\\', '/');
export function scripts() {
  const start = closure(START), home = closure(HOME), out = { start: [...start].map(short).filter(f => f !== DOOR), home: [...home].filter(f => !start.has(f)).map(short) };
  for (const m of text(join(SKY, 'courses.js')).matchAll(/key: '(\w+)', land: true, load: \(\) => import\('([^']+)'\)/g)) { const live = /\blive\s*[=:]\s*\['([^']+)'/.exec(text(join(SKY, m[2]))); out[m[1]] = [...closure([m[2], ...(live ? [live[1], './echo/travel.js', './echo/stone_far.js'] : []), ...(m[1] === 'bellwater' ? ['./echo/stone_turtles.js'] : [])])].filter(f => !home.has(f)).map(short); }
  return out;
}
export function assets() {
  const out = {}, walk = d => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const f = join(d, e.name); if (e.isDirectory()) walk(f); else { const b = readFileSync(f); out[relative(join(SKY, 'assets'), f).replaceAll('\\', '/')] = createHash('sha256').update(b).digest('hex').slice(0, 10) + b.length.toString(36); } } }; walk(join(SKY, 'assets')); return out;
}
export function files() {
  const v = assets(), q = "'", list = Object.entries(v).map(([k, x]) => `  ${q}${k}${q}: ${q}${x}${q},`).join('\n');
  const js = `// WOLKENTUIN: made by art/sky/files.mjs, do not write in it. Every file of assets/ with what is in it: ten signs of its sha256, then how many bytes (in base 36).\n// fetch.js puts it in the address, so a phone keeps what did not change without asking, and checks it: a list that is out of date costs time, never a wrong picture.\nexport const FILES = {\n${list}\n};\n`;
  const e = join(SKY, 'early.js'), was = text(e), a = was.indexOf(MARK[0]), b = was.indexOf(MARK[1]); if (a < 0 || b < a) throw new Error('early.js: no marks');
  const early = was.slice(0, a) + `${MARK[0]} {\n${Object.entries(scripts()).map(([k, l]) => `  ${k}: '${l.join(' ')}',`).join('\n')}\n} ` + was.slice(b);
  // the stamp of the release: over every script and every style as they will be (early.js without its own stamp)
  const plain = early.replace(STAMP, "$1''"), h = createHash('sha256'), all = readdirSync(SKY, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\.(js|css|html)$/.test(f) && !f.startsWith('assets/')).sort(); if (!STAMP.test(early)) throw new Error('early.js: no stamp');
  for (const f of all) h.update(f + '\n').update(f === 'files.js' ? js : f === 'early.js' ? plain : text(join(SKY, f))); const stamp = h.digest('hex').slice(0, 12);
  return [[join(SKY, 'files.js'), js], [e, early.replace(STAMP, `$1'${stamp}'`)], [join(SKY, 'release.txt'), stamp + '\n']];
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  let wrong = 0; const check = process.argv.includes('--check');
  for (const [f, b] of await packs()) if (!existsSync(f) || !gunzipSync(readFileSync(f)).equals(gunzipSync(b))) { wrong++; if (check) console.log('out of date:', relative(WEB, f), '- run: node art/sky/files.mjs'); else { writeFileSync(f, b); console.log('written:', relative(WEB, f)); } }
  for (const [f, s] of files()) { if (existsSync(f) && text(f) === s) continue; wrong++; if (check) console.log('out of date:', relative(WEB, f), '- run: node art/sky/files.mjs'); else { writeFileSync(f, s); console.log('written:', relative(WEB, f)); } } if (!wrong) console.log('up to date'); else if (check) process.exitCode = 1;
}

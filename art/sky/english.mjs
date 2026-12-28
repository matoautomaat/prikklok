// The game speaks English and Chinese. This puts the English in, in place:   node art/sky/english.mjs          (change the files)
//                                                                            node art/sky/english.mjs --check  (change nothing, only tell)
// Safe to run again: what is English already stays. Run it after joining work that still has Dutch in it; it names every Dutch text it does not know.
// Add those to english/words.json and run it again, then: node tests/echo/copy.mjs && node art/sky/files.mjs && node --test tests/sky/english.test.mjs
//   words.json  words: Dutch -> English, for a text that stands beside its Chinese | by: 'Dutch|Chinese' -> English, where one Dutch word means two things
//               plain: per file, texts without a Chinese partner
//   edits.mjs   the few bits of code and tests that are not a text (decimal comma, the name of the language, expressions in tests)
// Only whole texts are matched, never words inside one. The browser loads nothing of this.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lex } from './english/lex.mjs';
import { EDITS } from './english/edits.mjs';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const T = JSON.parse(readFileSync(new URL('./english/words.json', import.meta.url), 'utf8')), HAN = /[\u3400-\u9fff]/;
const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined), split = s => s.toLowerCase().match(/[a-zà-ÿ]+/g) || [];
// Words that are only ever Dutch: every word of the Dutch texts that no English text has.
const english = new Set([...Object.values(T.words), ...Object.values(T.by)].flatMap(split)), DUTCH = new Set(Object.keys(T.words).filter(k => T.words[k] !== k).flatMap(split).filter(w => w.length > 2 && !english.has(w)));
const SMALL = /(^|[\s>'"(])(de|het|een|je|jij|jouw|niet|van|naar|voor|deze|nog|maar|wordt|geen|kan|hier|daar|terug|klaar|wacht|kies|tik|houd)(?=[\s.,!?:<'")]|$)/i;
const known = new Set([...Object.values(T.words), ...Object.values(T.by), ...Object.values(T.plain).flatMap(o => Object.values(o))]);
const PINYIN = /[āēīōūǎěǐǒǔǖǘǚǜ]/; // how Chinese is spoken: Dutch has none of these letters
export const isDutch = s => !PINYIN.test(s) && (split(s.replace(/\{\w+\}/g, ' ')).some(w => DUTCH.has(w)) || SMALL.test(s));

const clean = s => s.replace(/\\(['"`])/g, '$1');
export function files() {
  const all = (dir, ok) => readdirSync(ROOT + dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile() && ok(e.name)).map(e => `${e.parentPath}/${e.name}`.replace(/\\/g, '/').replace(/\/+/g, '/').slice(ROOT.length)).sort();
  return [...all('web/sky', n => /\.m?js$/.test(n)), ...all('tests/sky', n => /\.m?js$/.test(n)), ...all('tests/echo', n => /\.m?js$/.test(n)), ...new Set(EDITS.map(e => e[0]).filter(f => !/^(web\/sky|tests)\/.*\.m?js$/.test(f)))].filter(f => f !== 'tests/sky/english.test.mjs');
}

// one file -> { out, changed, dutch: [text at line], strange: [text at line that we do not know, perhaps English already] }
export function translate(file, src) {
  const test = file.startsWith('tests/'), dutch = [], strange = [];
  let changed = 0, out = src;
  if (/\.m?js$/.test(file) && file !== 'web/app.js') {
    const L = lex(src).sort((x, y) => x.a - y.a || y.b - x.b), ends = [...L].sort((x, y) => x.b - y.b), at = p => src.slice(0, p).split('\n').length, zh = new Map();
    // which text stands beside which Chinese: [dutch, chinese], {nl, zh}, word(dutch, chinese), or zh ? chinese : dutch
    let e = 0, prev = null;
    L.forEach((t, i) => {
      while (e < ends.length && ends[e].b <= t.a) prev = ends[e++];
      if (!HAN.test(t.key)) return;
      const next = L.slice(i + 1).find(o => o.a >= t.b);
      if (prev && !HAN.test(prev.key) && /^\s*,\s*(\w+\s*:\s*)?$/.test(src.slice(prev.b, t.a))) zh.set(prev, t.key);
      else if (next && !HAN.test(next.key) && /^\s*\)?\s*:\s*$/.test(src.slice(t.b, next.a))) zh.set(next, t.key);
    });
    const inside = new Set([...zh.keys()].filter(t => t.holes.length).flatMap(t => L.filter(u => u.a > t.a && u.b < t.b))); // a word that a text puts in: `${n} ${n > 1 ? 'fights' : 'fight'}`
    const english = t => {
      const k = clean(t.key), c = zh.get(t);
      let v = c === undefined ? own(T.plain[file], k) : own(T.by, `${k}|${clean(c)}`) ?? own(T.words, k);
      if (v === undefined && test && c === undefined && k.length > 3 && (/^[A-Z]/.test(k) || k.includes(' '))) v = own(T.words, k); // a test that quotes the text
      if (v !== undefined) return v;
      if (known.has(k) || HAN.test(k) || !/[a-z]/i.test(k)) return;
      if (c !== undefined && !test) (isDutch(k) ? dutch : strange).push(`${file}:${at(t.a)} ${JSON.stringify(k)}: ""  // ${c}`);
      else if (!test && inside.has(t) && isDutch(k)) dutch.push(`${file}:${at(t.a)} plain ${JSON.stringify(k)}`);
      else if (!test && !PINYIN.test(k) && / /.test(k) && !/;\s*\n/.test(k) && SMALL.test(k.replace(/<[^>]*>/g, m => (m.match(/(aria-label|title|placeholder|alt)="[^"]*"/g) || []).join(' ')))) dutch.push(`${file}:${at(t.a)} plain ${JSON.stringify(k.slice(0, 160))}`);
    };
    const walk = (from, to) => { // the source from..to with its texts in English
      let s = '', p = from;
      for (const t of L) {
        if (t.a < p || t.b > to) continue;
        const v = english(t), holes = t.holes.map(([a, b]) => walk(a, b)); s += src.slice(p, t.a);
        if (v !== undefined && v !== clean(t.key)) { changed++; s += t.q + v.replaceAll(t.q, '\\' + t.q).replace(/\{(\d+)\}/g, (m, n) => (t.q === '`' ? holes[n] ?? m : m)) + t.q; }
        else { let q = t.a; t.holes.forEach(([a, b], i) => { s += src.slice(q, a) + holes[i]; q = b; }); s += src.slice(q, t.b); }
        p = t.b;
      }
      return s + src.slice(p, to);
    };
    out = walk(0, src.length);
  }
  for (const [f, from, to] of EDITS) if (f === file) {
    if (out.includes(from) && !(to.includes(from) && out.includes(to))) { out = out.replaceAll(from, () => to); changed++; } else if (!out.includes(to)) strange.push(`${file} an edit no longer fits: ${from.slice(0, 90)}`);
  }
  return { out, changed, dutch, strange };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'); let n = 0, m = 0; const dutch = [], strange = [];
  for (const f of files()) {
    if (!existsSync(ROOT + f)) continue;
    const src = readFileSync(ROOT + f, 'utf8'), r = translate(f, src); dutch.push(...r.dutch); strange.push(...r.strange);
    if (r.out !== src) { n += r.changed; m++; if (!check) writeFileSync(ROOT + f, r.out); }
  }
  console.log(`${n} texts in ${m} files ${check ? 'are still to be changed' : 'changed'}`);
  if (dutch.length) console.log(`\nDUTCH that is not in the table (${dutch.length}):\n` + dutch.join('\n'));
  if (strange.length) console.log(`\nNew texts, or edits that do not fit; look whether these are right (${strange.length}):\n` + strange.join('\n'));
  if (dutch.length) process.exitCode = 1;
}

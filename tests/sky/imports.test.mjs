// What a file takes from another file is really there. A browser refuses the whole file for one missing name, and git joins two branches without a word: on 28-12 no animal would have had its name above it
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { dirname, join, resolve, relative } from 'node:path';
const root = resolve(import.meta.dirname, '../..'), text = new Map(), read = f => { if (!text.has(f)) text.set(f, readFileSync(f, 'utf8')); return text.get(f); };
const files = d => readdirSync(d, { recursive: true }).map(String).filter(f => f.endsWith('.js')).map(f => join(d, f)), names = s => s.replace(/\/\*[^]*?\*\//g, '').replace(/\/\/.*$/gm, '').split(',').map(q => q.trim()).filter(Boolean);
const has = (f, n, been = new Set()) => { // does this file give the name away, itself or passed on from another
  if (been.has(f)) return false; been.add(f); if (!existsSync(f)) return false; const s = read(f), N = n.replaceAll('$', '\\$');
  if (n === 'default' && /\bexport\s+default\b/.test(s) || new RegExp(`\\bexport\\s+(?:async\\s+)?(?:function\\s*\\*?|class)\\s*${N}(?![\\w$])`).test(s)) return true;
  for (const m of s.matchAll(/\bexport\s*\{([^}]*)\}/g)) if (names(m[1]).some(q => q.split(/\s+as\s+/).at(-1).trim() === n)) return true;
  for (const m of s.matchAll(/\bexport\s+(?:const|let|var)\b/g)) if (new RegExp(`(?:^export\\s+(?:const|let|var)\\s+|[,{]\\s*(?:[\\w$]+\\s*:\\s*)?)${N}\\s*(?:=|,|\\}|;)`).test(s.slice(m.index))) return true;
  return [...s.matchAll(/\bexport\s*\*\s*from\s*['"]([^'"]+)['"]/g)].some(m => has(resolve(dirname(f), m[1]), n, been));
};
test('every name that is taken from another file is given by it', () => {
  const bad = []; let n = 0; for (const f of [...files(join(root, 'web/sky')), ...files(join(root, 'supabase/functions/echo'))]) for (const m of read(f).matchAll(/^\s*(?:import|export)\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*['"](\.[^'"]+)['"]/gm)) {
    const t = resolve(dirname(f), m[2].split('?')[0]); if (/vendor/.test(t)) continue; if (!existsSync(t)) { bad.push(`${relative(root, f)}: no file ${m[2]}`); continue; } for (const q of names(m[1])) { n++; const k = q.split(/\s+as\s+/)[0].trim(); if (!has(t, k)) bad.push(`${relative(root, f)}: ${k} is not in ${m[2]}`); } }
  assert.ok(n > 1500, String(n)); assert.deepEqual(bad, []);
});

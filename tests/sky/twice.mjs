// Which name stands twice in the same object, class or function? The second quietly takes the place of the first, and nothing says so. Read with the parser inside Node, as names.mjs does:
//   node --expose-internals tests/sky/twice.mjs <file or folder> ...      prints { files, bad: [{ file, line, name, first }] } as JSON. twice.test.mjs does this for the game
import { createRequire, stripTypeScriptTypes } from 'node:module'; import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
const { parse } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');

const keyOf = n => (n.computed && n.key.type !== 'Literal' ? null : n.key.type === 'PrivateIdentifier' ? '#' + n.key.name : n.key.name ?? String(n.key.value)); // 1 and '1' are the same name
export function twice(code) {
  const out = [], list = l => { // [name, what, line]; a get and a set of one name belong together
    const seen = new Map(); for (const [name, what, line] of l) { const was = seen.get(name); if (was && !(was.what !== what && /^[gs]et$/.test(was.what) && /^[gs]et$/.test(what))) out.push({ name: name.replace(/^static /, ''), line, first: was.line }); seen.set(name, { what: was ? 'both' : what, line }); } };
  const go = n => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(go); if (typeof n.type !== 'string') return;
    if (n.type === 'ObjectExpression') { let l = []; for (const p of n.properties) if (p.type === 'SpreadElement') { list(l); l = []; } else { const k = keyOf(p); if (k !== null && !(k === '__proto__' && !p.shorthand && !p.method)) l.push([k, p.kind, p.loc.start.line]); } list(l); } // what a ...spread brings may be replaced on purpose
    if (n.type === 'ClassBody') list(n.body.filter(q => q.key && keyOf(q) !== null).map(q => [(q.static ? 'static ' : '') + keyOf(q), q.kind || 'field', q.loc.start.line]));
    if (n.type === 'Program' || n.type === 'BlockStatement') list(n.body.filter(q => q.type === 'FunctionDeclaration').map(q => [q.id.name, 'function', q.loc.start.line]));
    for (const k in n) if (k !== 'loc') go(n[k]);
  };
  go(parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true })); return out;
}

const scripts = p => (statSync(p).isDirectory() ? readdirSync(p).sort().flatMap(f => scripts(join(p, f))) : /\.(m?js|ts)$/.test(p) ? [p] : []);
if (process.argv[2] === '--code') console.log(JSON.stringify(twice(process.argv[3])));
else if (process.argv[2]) {
  const files = process.argv.slice(2).flatMap(scripts), bad = [];
  for (const file of files) { const text = readFileSync(file, 'utf8'); try { for (const u of twice(file.endsWith('.ts') ? stripTypeScriptTypes(text) : text)) bad.push({ file, ...u }); } catch (e) { bad.push({ file, line: e.loc?.line || 0, name: 'cannot be read: ' + e.message }); } }
  console.log(JSON.stringify({ files: files.length, bad }));
}

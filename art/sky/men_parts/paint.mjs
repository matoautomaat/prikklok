// node art/sky/men_parts/paint.mjs <folder> [who ...]   -> <folder>/<who>.png, the painted sheets of the three men
import { readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), H = dirname(fileURLToPath(import.meta.url)), [out, ...who] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { console.log('ERROR', e.message); }); await p.setContent('<body></body>');
for (const f of ['paint.js', 'cloth.js']) await p.addScriptTag({ content: readFileSync(join(H, f), 'utf8').replace("'use strict';", '') });
for (const w of who.length ? who : ['orin', 'kael', 'vesperman']) { const u = await p.evaluate(n => paint(n), w); writeFileSync(join(out, w + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(w); } await b.close();

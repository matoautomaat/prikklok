// PROTOTYPE, not for release. The scripts of the game as a few bundles with their content in their name.
//   node art/sky/proto/bundle.mjs <out> [--keep <older out>]...      (needs rollup and esbuild: NODE_LIBS=<folder with node_modules>)
// <out> becomes a whole copy of web/. The addresses that the staff app and play.html know (sky/main.js, early.js, play.js, open.js, sky.css) stay and are
// always asked for; they are small and only point at one set of files in sky/b/. A name in sky/b/ never gets other content, so sets cannot mix.
// --keep: the files in sky/b/ of an earlier release stay beside the new ones, for whoever has the game open while the new one goes live.
import { cpSync, readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const need = createRequire(resolve(process.env.NODE_LIBS || '.', 'x.js')), { rollup } = need('rollup'), esbuild = need('esbuild');
const [out, ...more] = process.argv.slice(2), keep = more.filter(a => a !== '--keep'), WEB = resolve(process.env.WEB || fileURLToPath(new URL('../../../web', import.meta.url))), SKY = join(WEB, 'sky');
const VISITS = JSON.parse(readFileSync(new URL('./visits.json', import.meta.url), 'utf8')); // per land the scripts that a visit really fetches: tests/sky/tools/proto_visits.cjs
const short = f => relative(SKY, f).replaceAll('\\', '/'), hash = b => createHash('sha256').update(b).digest('hex').slice(0, 10), min = (code, loader = 'js') => esbuild.transformSync(code, { loader, minify: true, target: loader === 'js' ? 'es2022' : undefined, legalComments: 'none', keepNames: false, format: loader === 'js' ? 'esm' : undefined }).code;
rmSync(out, { recursive: true, force: true }); cpSync(WEB, out, { recursive: true }); const B = join(out, 'sky/b'); mkdirSync(B, { recursive: true });

// workers: each a file of its own with everything in it. (Now they load the same script as the page, and all it imports, a second time.)
const WORKERS = { 'audio.js': null, 'echo/lands_sound.js': null, 'echo/thin.js': null, 'combat/sound_maker.js': null };
for (const w in WORKERS) { const r = esbuild.buildSync({ entryPoints: [join(SKY, w)], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, external: ['*three-wok.min.js'], legalComments: 'none' }).outputFiles[0].text; WORKERS[w] = `w-${w.split('/').pop().slice(0, -3)}-${hash(r)}.js`; writeFileSync(join(B, WORKERS[w]), r); }
const LANDS = Object.keys(VISITS), unknown = [], static_ = new Map(); // which script needs which at once
const plug = { name: 'sky', renderDynamicImport: () => ({ left: 'import(', right: ').catch(globalThis.skyLost)' }), moduleParsed(m) { static_.set(m.id, m.importedIds.filter(d => !d.startsWith('/vendor'))); }, resolveId(id, from) { if (/three-wok\.min\.js$/.test(id)) return { id: '/vendor/three-0.188.0/three-wok.min.js', external: 'absolute' }; if (id.startsWith('.') && from) { const f = resolve(dirname(from), id); if (!existsSync(f)) { unknown.push(short(from) + ' > ' + id); return false; } return f; } return null; },
  transform(code, id) {
    const me = short(id), dir = dirname(id);
    code = code.replace(/new Worker\((new URL\(import\.meta\.url\)|import\.meta\.url)/g, () => `new Worker(new URL('./${WORKERS[me]}', import.meta.WORKER)`).replace("new Worker(new URL('./sound_maker.js', import.meta.url)", `new Worker(new URL('./${WORKERS['combat/sound_maker.js']}', import.meta.WORKER)`);
    // import(something): rollup must know what it can be. `./beasts/${id}.js`: every script in that folder; import(file): every './x.js' that is written in this script
    code = code.replace(/import\((`[^`]*`|[A-Za-z_$][\w$.[\]]*)\)/g, (all, what) => {
      let l; if (what[0] === '`') { const m = /^`(\.[^$]*\/)([^/$]*)\$\{.*\}([^`]*)`$/.exec(what); if (!m) throw new Error(me + ' ' + what); const d = resolve(dir, m[1]); l = readdirSync(d).filter(f => f.startsWith(m[2]) && f.endsWith(m[3]) && resolve(d, f) !== id).map(f => m[1] + f); }
      else l = [...new Set([...code.matchAll(/'(\.\.?\/[\w./-]+\.js)'/g)].map(m => m[1]))].filter(f => existsSync(resolve(dir, f)));
      if (me === 'main.js') { // living_(k): `./echo/${k}.js` for every k of FILES; and the living part of a land (live: ['./echo/skerry.js', ...])
        const names = /\bFILES = \{([^}]*)\}/.exec(code)?.[1]; if (!names) throw new Error('main.js: no FILES'); for (const [, k] of names.matchAll(/(\w+):/g)) l.push(`./echo/${k}.js`);
        for (const p of readdirSync(join(SKY, 'places'))) for (const [, f] of readFileSync(join(SKY, 'places', p), 'utf8').matchAll(/\blive\s*[=:]\s*\['([^']+)'/g)) l.push(f); l = [...new Set(l)].filter(f => existsSync(resolve(dir, f))); }
      return `((f, all) => all[f] ? all[f]() : Promise.reject(new Error('sky: not in the bundles: ' + f)))(${what}, {${l.map(f => `'${f}': () => import('${f}')`).join(', ')}})`; });
    // the head start asks for the bundles and not for the scripts: which ones, the door of this set says (their names are not known yet here)
    if (me === 'early.js') { const old = code; code = code.replace(/const SCRIPTS = [^]*?\/\* END \*\/;/, () => `const SCRIPTS = ${JSON.stringify(Object.fromEntries(['start', 'home', ...LANDS].map(k => [k, ''])))};`).replace('opts = {} } = {})', 'opts = {}, sets = {} } = {})').replace('if (place !== HOME) want(SCRIPTS[place])', 'want(sets[place])'); if (!code.includes('sets[place]') || !code.includes('sets = {}') || code.length > old.length / 2) throw new Error('early.js looks different now'); }
    // the place of a script says where its pictures are: that stays the old place
    return { code: code.replaceAll('import.meta.url', `new URL('../${me}', import.meta.url).href`).replaceAll('import.meta.WORKER', 'import.meta.url'), map: null };
  } };
const where = {}; for (const l of LANDS) for (const f of VISITS[l]) (where[f] ||= []).push(l);
const list = readFileSync(join(SKY, 'early.js'), 'utf8'), begin = new Set(['start', 'home'].flatMap(k => new RegExp(`^  ${k}: '([^']*)'`, 'm').exec(list)[1].split(' ')));
const bundle = await rollup({ input: Object.fromEntries(['main', 'early', 'play', 'open'].map(n => [n, join(SKY, n + '.js')])), plugins: [plug], preserveEntrySignatures: 'strict', onwarn(w) { if (!['CIRCULAR_DEPENDENCY', 'CIRCULAR_CHUNK', 'EVAL'].includes(w.code)) console.warn(w.code, w.message.slice(0, 200)); if (w.code === 'CIRCULAR_CHUNK') console.warn(w.message); } });
const deps = (f, s = new Set()) => { if (!s.has(f)) { s.add(f); for (const g of static_.get(f) || []) deps(g, s); } return s; };
const first = new Set(); for (const f of [...begin, 'main.js', 'early.js', 'open.js']) if (existsSync(join(SKY, f)) && !f.startsWith('..')) for (const d of deps(join(SKY, f))) first.add(d);
const name = id => { if (short(id) === 'play.js') return undefined; /* it starts a game by itself: never in a bundle that others need */ if (first.has(id)) return short(id) === 'early.js' ? undefined : 'start'; const s = where[short(id)]; if (!s) return undefined; return s.length > 4 ? 'world' /* most lands: what these need is in at least as many, so nothing goes round in a circle */ : s.length === 1 ? s[0] : 'some-' + s.map(x => x.slice(0, 2)).join(''); };
const { output } = await bundle.generate({ dir: B, format: 'es', entryFileNames: 'e-[name]-[hash].js', chunkFileNames: '[name]-[hash].js', manualChunks: name, onlyExplicitManualChunks: true, experimentalMinChunkSize: 20000, hoistTransitiveImports: false, minifyInternalExports: true, plugins: [{ name: 'min', renderChunk: code => ({ code: min(code), map: null }) }] });
const entry = {}; for (const o of output) { writeFileSync(join(B, o.fileName), o.code); if (o.isEntry) entry[o.name] = o; }
if (unknown.length) console.warn('not found:', unknown);
// the styles: one file, with its content in its name. sky.css itself becomes empty: main.js of the same set brings its own
const css = f => readFileSync(f, 'utf8').replace(/@import url\("([^"]+)"\);/g, (_, g) => css(join(dirname(f), g))).replace(/url\((?!data:|["']?https?:)["']?([^)"']+)["']?\)/g, (_, u) => `url(../${short(join(dirname(f), u))})`), style = min(css(join(SKY, 'sky.css')), 'css'), sheet = `sky-${hash(style)}.css`; writeFileSync(join(B, sheet), style);
const has = n => output.find(o => o.name === n && !o.isEntry)?.fileName, id = hash(output.map(o => o.fileName).sort().join() + sheet + Object.values(WORKERS)), S = f => writeFileSync(join(out, 'sky', f.name), `/* made by art/sky/proto/bundle.mjs */\n${f.text}\n`);
S({ name: 'sky.css', text: `/* the styles stand in b/${sheet} */` });
const door = n => `./b/${entry[n].fileName}`, links = `for (const f of ${JSON.stringify([has('start'), has('world')].filter(Boolean))}) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: new URL('./b/' + f, import.meta.url).href }));`;
const wear = `const styled = document.querySelector('link[data-sky="${sheet}"]')?.done || (() => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.sky = '${sheet}'; l.href = new URL('./b/${sheet}', import.meta.url).href; const done = new Promise((ok, no) => { l.onload = ok; l.onerror = () => { l.remove(); no(new TypeError('Failed to fetch the styles')); }; }); l.done = done; done.catch(() => {}); document.head.append(l); return done; })();`;
// a script of this set that is not there (any more): was there a release, or was one taken back? Then one quiet line with a button; the game goes on as it was
const lost = `let told = 0; globalThis.skyLost = e => { if (!told && /failed to fetch|importing a module|error loading|load failed/i.test(e?.message || '')) { told = 1; fetch(import.meta.url, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
  const now = /release = '(\\w+)'/.exec(t)?.[1], at = document.querySelector('.sky'); if (!now || now === release || !at) { told = 0; return; } const zh = /^zh/.test(langs), d = document.createElement('div'); d.className = 'sky-renewed'; d.setAttribute('role', 'status'); d.style.cssText = 'position:absolute;z-index:60;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:10px;align-items:center;padding:0 6px 0 14px;border-radius:22px;background:#fffdf6f2;color:#33504f;font:500 14px/1.2 system-ui;pointer-events:auto;white-space:nowrap';
  d.innerHTML = '<span></span><button type="button" style="min-height:44px;padding:0 12px;border:0;background:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline"></button>'; d.firstChild.textContent = zh ? '游戏已更新' : 'The game was renewed'; d.lastChild.textContent = zh ? '重新打开' : 'Open again'; d.lastChild.onclick = () => location.reload(); at.append(d); }).catch(() => { told = 0; }); } throw e; }; let langs = 'en';`;
S({ name: 'main.js', text: `export const release = '${id}';\n${lost}\n${wear}\nconst game = import('${door('main')}');\nexport const start = async o => { langs = o.lang || 'en'; const [m] = await Promise.all([game, styled]); return m.start(o); };` });
const sets = Object.fromEntries(LANDS.map(l => [l, output.filter(o => !o.isEntry && (o.name === l || VISITS[l].some(f => o.moduleIds.includes(join(SKY, f)))) && !['start', 'world'].includes(o.name)).map(o => 'b/' + o.fileName).join(' ')]));
S({ name: 'early.js', text: `${links}\nimport { early as go } from '${door('early')}';\nexport const early = o => go({ ...o, sets: ${JSON.stringify(sets)} });` });
S({ name: 'play.js', text: `${links}\n${wear}\nawait styled; import('${door('play')}');` });
S({ name: 'open.js', text: `${wear}\nexport * from '${door('open')}';` });
const mine = readdirSync(B); for (const k of keep) for (const f of readdirSync(join(k, 'sky/b'))) if (!existsSync(join(B, f)) && f !== 'set.json') cpSync(join(k, 'sky/b', f), join(B, f)); writeFileSync(join(B, 'set.json'), JSON.stringify({ id, files: mine }));
console.log(JSON.stringify({ id, files: mine.length, start: output.find(o => o.name === 'start')?.code.length, world: output.find(o => o.name === 'world')?.code.length, all: output.reduce((n, o) => n + o.code.length, 0), big: output.map(o => [o.fileName, o.code.length]).sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x.join(' ')) }, null, 1));

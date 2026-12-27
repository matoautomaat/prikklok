// WOLKENTUIN: everything that comes over the line. A phone in a cellar or a lift must never leave somebody before a picture
// that does not move: who hears nothing for a while asks once more, and then says so.
//   await bytes(url)        -> ArrayBuffer          await picture(url) -> Image, unpacked
//   within(promise, ms)     -> the same, or an Error with code 'slow'
//   once(texture)           the picture leaves the memory of the page as soon as the graphics card has it. After a lost card the game is built again (again.js)
//   got                     { bytes, files, again, failed } since the page was opened, for the meter
//   ahead(urls)             asked for before anybody needs them (early.js); bytes() of the same address then takes what is on its way. share() 0..1: how much of that is in, -1: nothing was asked for
// Every file of assets/ has its version in its address (files.js: a piece of the sha256 of what is in it). With that a phone takes it from its own
// shelf without asking the server. What comes is held against the sha256 first: if it is another file after all (a release in the middle of loading,
// one that was taken back, a list that was not made again) the server is asked, so nobody can stay on something old.
import { FILES } from './files.js';
import { refused, rest, TRIES } from './open.js';
export const LIMIT = 15000; // so long nothing at all, then it hangs
export const got = { bytes: 0, files: 0, again: 0, failed: 0, idle: [] }; // idle: asked for beforehand and not used: they do not belong in first() of early.js
export const slow = what => Object.assign(new Error('slow: ' + what), { code: 'slow' });
export const within = (p, ms, what = '') => new Promise((ok, no) => { const t = setTimeout(() => no(slow(what)), ms); Promise.resolve(p).then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });

const ROOT = new URL('./assets/', import.meta.url).href, hash = globalThis.crypto?.subtle, version = url => (hash && url.startsWith?.(ROOT) && FILES[url.slice(ROOT.length)]) || '';
async function right(b, v) { if (b.byteLength !== parseInt(v.slice(10), 36)) return false; const h = new Uint8Array(await hash.digest('SHA-256', b), 0, 5); return [...h].map(n => n.toString(16).padStart(2, '0')).join('') === v.slice(0, 10); }
let heard = 0; // when anything at all came in: with twenty files on a thin line one of them may wait long for its turn
async function ask(url, ms, get, how) { // the clock starts again with every piece that comes in: slow is fine, silent is not
  const stop = typeof AbortController === 'function' ? new AbortController() : null; let t = 0, tell = null; const quiet = new Promise((_, no) => { tell = no; }); quiet.catch(() => {});
  const late = () => { const left = heard + ms - Date.now(); if (left > 5) { t = setTimeout(late, left); return; } tell(slow(url)); stop?.abort(); }, wind = () => { clearTimeout(t); t = setTimeout(late, ms); }; wind();
  const work = (async () => {
    const r = await get(url, stop ? { ...how, signal: stop.signal } : how); if (!r.ok) throw Object.assign(new Error(`sky: ${url} ${r.status}`), { code: 'http', status: r.status, after: r.headers?.get?.('retry-after') });
    const s = r.body?.getReader?.(); if (!s) return r.arrayBuffer(); const l = []; let n = 0; for (;;) { const { done, value } = await s.read(); if (done) break; l.push(value); n += value.length; heard = Date.now(); how?.tell?.(value.length); wind(); }
    const o = new Uint8Array(n); let i = 0; for (const p of l) { o.set(p, i); i += p.length; } return o.buffer;
  })(); work.catch(() => {});
  try { return await Promise.race([work, quiet]); } finally { clearTimeout(t); }
}
const early = new Map(), way = { all: 0, in: 0 };
export function ahead(urls) { for (const u of new Set(urls)) { if (early.has(u)) continue; const n = parseInt(version(u).slice(10), 36) || 0; let k = 0; way.all += n; const p = bytes(u, { more: { priority: 'low', tell: q => { q = Math.min(q, n - k); k += q; way.in += q; } } }); p.then(() => { way.in += n - k; k = n; }, () => {}); early.set(u, p); } } // low: the scripts go first
export const share = () => (way.all ? way.in / way.all : -1), leave = () => { got.idle = [...early.keys()]; early.clear(); way.all = way.in = 0; }; // leave: the world stands, what nobody took leaves the memory
export async function bytes(url, { ms = LIMIT, tries = 2, wait = /^file:/.test(url) ? () => {} : rest /* from the disk (tests): no line to wait for */, get = globalThis.fetch.bind(globalThis), more } = {}) {
  const was = early.get(url); if (was) { early.delete(url); try { return await was; } catch { /* then once more, now that somebody waits for it */ } }
  const v = version(url), at = v ? `${url}?v=${v}` : url, o = v ? { ...more, cache: 'force-cache' } : more;
  for (let n = 1; ; n++) try { let b = await ask(at, ms, get, n > 1 && v ? { ...o, cache: 'no-cache' } : o); /* a refusal may lie on the shelf too: the second time the server itself */ if (v && !await right(b, v)) b = await ask(at, ms, get, { ...o, cache: 'no-cache' }); got.bytes += b.byteLength; got.files++; return b; } catch (e) { if (n >= (e.code === 'slow' ? tries : Math.max(tries, TRIES)) || e.code === 'http' && !refused(e.status)) { got.failed++; throw e; } got.again++; if (e.code !== 'slow') await wait(n, e.after); }
}
const KIND = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
export async function picture(url, o) {
  const b = await bytes(url, o), at = URL.createObjectURL(new Blob([b], { type: KIND[/\.(\w+)(\?|$)/.exec(url)?.[1]] || 'image/webp' })), i = new Image();
  try { await within(new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('sky: no picture ' + url)); i.src = at; }), 10000, url); await i.decode?.().catch(() => {}); return i; } finally { URL.revokeObjectURL(at); }
}
export const once = t => { t.onUpdate = () => { t.onUpdate = null; const i = t.source.data; if (!i || i.data) return; t.source.data = null; i.close?.(); if ('src' in i) i.src = ''; else if ('getContext' in i) i.width = i.height = 0; }; return t; };
// Phones get the small sheets (<name>_s.webp, made by art/sky/phone.py). lean: the graphics card was lost before, then the largest ones are halved once more
export const sheet = (url, tier, lean = 0) => (tier === 'high' ? { url, most: 0 } : { url: url.replace(/\.webp$/, '_s.webp'), most: lean > 1 ? 512 : lean ? 768 : 0 });
export function squeeze(i, most) { if (!most || i.width <= most) return i; const c = document.createElement('canvas'); c.width = most; c.height = Math.round(i.height * most / i.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.src = ''; return c; }

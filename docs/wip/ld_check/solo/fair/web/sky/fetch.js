// WOLKENTUIN: everything that comes over the line. A phone in a cellar or a lift must never leave somebody before a picture
// that does not move: who hears nothing for a while asks once more, and then says so.
//   await bytes(url)        -> ArrayBuffer          await picture(url) -> Image, unpacked
//   within(promise, ms)     -> the same, or an Error with code 'slow'
//   once(texture)           the picture leaves the memory of the page as soon as the graphics card has it. After a lost card the game is built again (again.js)
//   got                     { bytes, files, again, failed } since the page was opened, for the meter
export const LIMIT = 15000; // so long nothing at all, then it hangs
export const got = { bytes: 0, files: 0, again: 0, failed: 0 };
export const slow = what => Object.assign(new Error('slow: ' + what), { code: 'slow' });
export const within = (p, ms, what = '') => new Promise((ok, no) => { const t = setTimeout(() => no(slow(what)), ms); Promise.resolve(p).then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });

async function ask(url, ms, get) { // the clock starts again with every piece that comes in: slow is fine, silent is not
  const stop = typeof AbortController === 'function' ? new AbortController() : null; let t = 0, tell = null; const quiet = new Promise((_, no) => { tell = no; }); quiet.catch(() => {});
  const wind = () => { clearTimeout(t); t = setTimeout(() => { tell(slow(url)); stop?.abort(); }, ms); }; wind();
  const work = (async () => {
    const r = await get(url, stop ? { signal: stop.signal } : undefined); if (!r.ok) throw Object.assign(new Error(`sky: ${url} ${r.status}`), { code: 'http', status: r.status });
    const s = r.body?.getReader?.(); if (!s) return r.arrayBuffer(); const l = []; let n = 0; for (;;) { const { done, value } = await s.read(); if (done) break; l.push(value); n += value.length; wind(); }
    const o = new Uint8Array(n); let i = 0; for (const p of l) { o.set(p, i); i += p.length; } return o.buffer;
  })(); work.catch(() => {});
  try { return await Promise.race([work, quiet]); } finally { clearTimeout(t); }
}
export async function bytes(url, { ms = LIMIT, tries = 2, get = globalThis.fetch.bind(globalThis) } = {}) {
  for (let n = 1; ; n++) try { const b = await ask(url, ms, get); got.bytes += b.byteLength; got.files++; return b; } catch (e) { if (n >= tries || e.code === 'http' && e.status < 500) { got.failed++; throw e; } got.again++; }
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

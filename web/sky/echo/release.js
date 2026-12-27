// WOLKENTUIN: one game is one release. No script has a version in its address, so a new release in the middle of loading would put old scripts beside new
// ones. early.js comes first of all and has the stamp of its release in it; release.txt says which release the server has now. The same: everything that
// came in between is of one release. Both are written by art/sky/files.mjs. The way back to an older release is just another stamp.
//   const open = gate(o); ... if (!await open()) return;   gate asks while the first drawing goes on, open() stands just before play. It never holds anybody up:
//        no answer, a refusal or a late one means: play. Another release: play.html opens itself once more (once per release, whatever the network serves);
//        inside the staff app NOTHING opens by itself (its page would go too): a line with a button, three seconds to tap it, then you play
//   await part(o)        after import() of a part that comes while you play: of another release -> false, it stays out, and the line says why
//   o: { root, zh, calm, before }   calm(): no fight, film, book or somebody in your arms: only then the line is there. before(): what must be kept first
import { STAMP } from '../early.js';
const AT = new URL('../release.txt', import.meta.url).href, KEY = 'sky.release', nap = ms => new Promise(ok => setTimeout(ok, ms)); let now = STAMP;
export const LATE = 1500, HOLD = 3000, SHOWN = 20000;
// past every cache: the browser's (no-store) and the one of the server (another address each time)
export async function same({ get = globalThis.fetch.bind(globalThis) } = {}) {
  if (now !== STAMP) return false;
  try { const r = await get(`${AT}?t=${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, { cache: 'no-store' }), s = r.ok ? (await r.text()).trim() : ''; if (/^[0-9a-f]{12}$/.test(s)) now = s; } catch { /* no line: then it is the same */ }
  return now === STAMP;
}
// once for every release: both are written down, so old and new in turn do not open it again and again. Nothing can be kept (a private window): never by itself
function once(store) { try { const l = (store().getItem(KEY) || '').split(' ').filter(Boolean); if (l.includes(now)) return false; const s = [...new Set([...l, STAMP, now])].slice(-20).join(' '); store().setItem(KEY, s); return store().getItem(KEY) === s; } catch { return false; } }
const reload = () => location.reload(), own = () => /\/sky\/play(\.html)?$/.test(location.pathname);
export function gate({ store = () => globalThis.sessionStorage, again = reload, alone = own(), late = LATE, hold = HOLD, say = line, get, ...o }) {
  const began = Date.now(); let open = false; const seen = same({ get }).then(ok => (ok ? 'same' : !open && alone && once(store) ? (again(), 'again') : 'other'));
  return async () => {
    const r = await Promise.race([seen, nap(Math.max(250, late - (Date.now() - began))).then(() => 'late')]); if (r === 'again') return false; // the page is on its way
    open = true; if (r === 'late') seen.then(k => { if (k !== 'same') say({ ...o, again }); }); if (r === 'other') { say({ ...o, again, large: true }); await nap(hold); } return true; };
}
// Asked after the script came in, or it proves nothing. Parts that come in together share one question, but only one that was asked after them
let running = null, next = null; const after = get => { if (!running) return running = Promise.race([same({ get }), nap(LATE).then(() => true)]).finally(() => { running = null; }); return next ||= running.then(() => { next = null; return after(get); }); };
export async function part({ get, say = line, ...o }) { if (await after(get)) return true; say(o); return false; }
let here = null;
export function line({ root, zh, calm = () => true, before, again = reload, large = false }) {
  if (here) { here.left = SHOWN; return here; } const d = document.createElement('div'), me = here = { d, left: SHOWN }; d.className = 'sky-renewed'; d.setAttribute('role', 'status'); d.innerHTML = `<span>${zh ? '游戏已更新' : 'The game was renewed'}</span><button type="button" class="sky-link">${zh ? '重新打开' : 'Open again'}</button>`;
  d.style.cssText = 'position:absolute;z-index:60;left:50%;transform:translateX(-50%);display:flex;align-items:center;padding:0 4px 0 14px;border-radius:22px;background:#fffdf6f2;color:#33504f;font-size:14px;pointer-events:auto;white-space:nowrap'; d.lastChild.style.cssText = 'min-height:44px;padding:0 12px;font-size:inherit';
  const high = () => `calc(env(safe-area-inset-top, 0px) + ${root.clientWidth > root.clientHeight ? 56 : 112}px)`; /* below the map and the line of your quest */ const loading = () => large && !!root.querySelector('.sky-load.is-on'), put = () => { const l = loading(); d.style.top = l ? 'auto' : high(); d.style.bottom = l ? 'max(14%, 40px)' : 'auto'; d.style.fontSize = l ? '17px' : '14px'; d.hidden = !l && !calm(); d.style.display = d.hidden ? 'none' : 'flex'; return !l && !d.hidden; };
  const t = setInterval(() => { if (!root.isConnected) return end(); if (put()) me.left -= 250; if (me.left <= 0) end(); }, 250), end = () => { clearInterval(t); d.remove(); if (here === me) here = null; };
  d.lastChild.onclick = async () => { if (!loading() && !calm()) return; d.lastChild.disabled = true; clearInterval(t); try { await Promise.race([before?.(), nap(2000)]); } catch { /* what waits is sent the next time */ } again(); }; root.append(d); put(); return me;
}

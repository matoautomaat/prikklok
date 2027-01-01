// WOLKENTUIN: one game is one release. No script has a version in its address, so a new release in the middle of loading would put old scripts beside new
// ones. early.js comes first of all and has the stamp of its release in it; release.txt says which release the server has now. The same: everything that
// came in between is of one release. Both are written by art/sky/files.mjs. The way back to an older release is just another stamp.
//   const open = gate(o); ... if (!await open()) return;   gate asks while the first drawing goes on, open() stands just before play. It never holds anybody up:
//        no answer, a refusal or a late one means: play. Another release: play.html opens itself once more (once per release, whatever the network serves);
//        inside the staff app NOTHING opens by itself (its page would go too): a line with a button, three seconds to tap it, then you play
//   await part(o)        after import() of a part that comes while you play: of another release -> false, it stays out, and the line stays until it is tapped
//        o.file, o.next: which script it was, and those that come after it: [[file, () => import(file)], ...]. While the question runs the next ones come in, so one question answers for a handful
//   o: { root, zh, calm, store, keep }   calm(): no fight, film, book or somebody in your arms: only then the line is there. keep(): where you stand, written down before it opens again
import { STAMP } from '../early.js';
const AT = new URL('../release.txt', import.meta.url).href, KEY = 'sky.release', nap = ms => new Promise(ok => setTimeout(ok, ms)); let now = STAMP;
export const LATE = 1500, HOLD = 3000, SHOWN = 20000;
// past every cache: the browser's (no-store) and the one of the server (another address each time)
export async function same(o) { await told(o); return now === STAMP; }
// true: the server gave the name of a release. Nothing, a refusal or no line: false, and then nobody else is let in by it
async function told({ get = globalThis.fetch.bind(globalThis) } = {}) {
  if (now !== STAMP) return true;
  try { const r = await get(`${AT}?t=${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, { cache: 'no-store' }), s = r.ok ? (await r.text()).trim() : ''; if (/^[0-9a-f]{12}$/.test(s)) { now = s; return true; } } catch { /* no line: then it is the same */ }
  return false;
}
// once for every release: both are written down, so old and new in turn do not open it again and again. Nothing can be kept (a private window): never by itself
function once(shelf) { try { const l = (shelf().getItem(KEY) || '').split(' ').filter(Boolean); if (l.includes(now)) return false; const s = [...new Set([...l, STAMP, now])].slice(-20).join(' '); shelf().setItem(KEY, s); return shelf().getItem(KEY) === s; } catch { return false; } }
const reload = () => location.reload(), own = () => /\/(sky\/play(\.html)?|play\/?)$/.test(location.pathname);
export function gate({ shelf = () => globalThis.sessionStorage, again = reload, alone = own(), late = LATE, hold = HOLD, say = line, get, ...o }) {
  const began = Date.now(); let open = false; const seen = same({ get }).then(ok => (ok ? 'same' : !open && alone && once(shelf) ? (again(), 'again') : 'other'));
  return async () => {
    const r = await Promise.race([seen, nap(Math.max(250, late - (Date.now() - began))).then(() => 'late')]); if (r === 'again') return false; // the page is on its way
    open = true; if (r === 'late') seen.then(k => { if (k !== 'same') say({ ...o, again }); }); if (r === 'other') { say({ ...o, again, large: true }); await nap(hold); } return true; };
}
// Asked after the script came in, or it proves nothing. Parts that come in together share one question, but only one that was asked after them
// came: scripts that came in and were not asked about yet. ours: the server still had our release after they came in, so they are of it
const AHEAD = 5, sent = new Set(), came = new Set(), ours = new Set();
const ahead = (next = []) => { for (const [file, bring] of next.filter(q => !ours.has(q[0])).slice(0, AHEAD)) if (!sent.has(file)) { sent.add(file); Promise.resolve().then(bring).then(() => came.add(file), () => sent.delete(file) /* asked for again when it is its turn */); } };
const ask = async get => { const l = [...came]; if (await told({ get }) && now === STAMP) for (const f of l) { ours.add(f); came.delete(f); } return now === STAMP; };
let running = null, next = null; const after = get => { if (!running) return running = Promise.race([ask(get), nap(LATE).then(() => true)]).finally(() => { running = null; }); return next ||= running.then(() => { next = null; return after(get); }); };
export async function part({ get, say = line, file, next: soon, ...o }) {
  if (file) { sent.add(file); if (!ours.has(file)) came.add(file); } const asks = now === STAMP && ours.has(file) || after(get); ahead(soon); if (await asks) return true; say({ ...o, stay: true }); return false; }
// What you did is sent first. A win, a find, something you made: that is written down on the phone too and goes again the next time, so two seconds is enough.
// What the store does not write down (store.loose) gets ten. No line: then waiting does not help
export async function settled(store, { keep, soon = 2000, long = 10000 } = {}) { keep?.(); const began = Date.now(); while (store?.waiting && !store.offline && Date.now() - began < (store.loose ? long : soon)) await nap(50); }
// large: under the loading picture. stay: a part was kept out, so it stays until you tap it and says what the tap is for
let here = null;
export function line({ root, zh, calm = () => true, store, keep, again = reload, large = false, stay = false }) {
  if (here?.root === root) { here.left = SHOWN; if (stay) here.more(); return here; }
  const d = document.createElement('div'), say = document.createElement('span'), b = document.createElement('button'), me = here = { d, root, left: SHOWN, more }; let going = false; d.className = 'sky-renewed'; d.setAttribute('role', 'status'); b.type = 'button'; b.className = 'sky-link';
  say.textContent = zh ? '游戏已更新' : 'The game was renewed'; b.textContent = zh ? '重新打开' : 'Open again'; say.style.paddingLeft = '14px'; b.style.cssText = 'min-height:44px;padding:0 14px 0 12px;font-size:inherit'; d.append(say, b);
  d.style.cssText = 'position:absolute;z-index:60;left:50%;transform:translateX(-50%);display:flex;align-items:center;border-radius:22px;background:#fffdf6f2;color:#33504f;font-size:14px;pointer-events:auto;white-space:nowrap';
  function more() { me.left = Infinity; say.hidden = true; b.style.paddingLeft = '14px'; b.textContent = zh ? '游戏已更新，点一下补全内容' : 'The game was renewed. Tap to get everything'; }
  const high = () => `calc(env(safe-area-inset-top, 0px) + ${root.clientWidth > root.clientHeight ? 56 : 112}px)`; /* below the map and the line of your quest */
  const loading = () => large && !!root.querySelector('.sky-load.is-on'), put = () => { const l = loading(); d.style.top = l ? 'auto' : high(); d.style.bottom = l ? 'max(14%, 40px)' : 'auto'; d.style.fontSize = l && !say.hidden ? '17px' : '14px'; d.hidden = !l && !calm(); d.style.display = d.hidden ? 'none' : 'flex'; return !l && !d.hidden; };
  const t = setInterval(() => { if (!root.isConnected) return end(); if (put() && !going) me.left -= 250; if (me.left <= 0) end(); }, 250), end = () => { clearInterval(t); d.remove(); if (here === me) here = null; };
  b.onclick = async () => { if (going || !loading() && !calm()) return; going = b.disabled = true; try { await settled(store, { keep }); } catch { /* what waits is sent the next time */ } if (loading() || calm()) { clearInterval(t); again(); } else going = b.disabled = false; /* something began meanwhile: the line comes back after it */ };
  if (stay) more(); root.append(d); put(); return me;
}

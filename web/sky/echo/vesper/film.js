// VESPER: the two painted films of the skills you win (assets/film/starless.mp4 and still_water.mp4), full screen, with their own sound.
// The same manners as the cinema of the snow story; an own player, because that one knows one film only.
//   const C = createFilm(X)     X: { root, zh, audio, rest(on): the game stands still }
//   C.fetch(id)    begins to fetch it quietly: only once the choice is on the screen. One at a time: another id lets the first one go
//   C.open(id)     -> a promise, over when it is closed: 'end' | 'skip' | 'lost'. Call it IN the tap itself: an iPhone gives sound only then
//   C.show(id, box)   a small moving picture of it, without sound, in that box; C.hide() takes it out again and keeps what was fetched for the film itself
//   C.stop()  C.on  C.video  C.dispose()
import { FILES } from '../../files.js';
import { wordsOf } from './words.js';
const at = f => { const v = FILES[f]; return new URL('../../assets/' + f, import.meta.url).href + (v ? '?v=' + v : ''); }; // its version is in its address, as fetch.js does
export const FILMS = { 64: 'starless', 65: 'still_water' };
export const filmOf = id => at(`film/${FILMS[id]}.mp4`), stillOf = id => at(`film/${FILMS[id]}.jpg`), faceOf = who => at(`tales/${who}.webp`);
const LATE = 12; // so many seconds without one new piece: the line is gone
const CSS = `.vf{position:absolute;inset:0;z-index:96;background:#000;opacity:0;transition:opacity .3s;pointer-events:auto;touch-action:none;overflow:hidden;cursor:pointer}.vf.is-on{opacity:1}
.vf video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;pointer-events:none}
.sky .vf-x{position:absolute;right:max(10px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));min-width:44px;height:44px;padding:0 14px;color:#fff;font:600 15px/44px var(--sans,sans-serif);opacity:.85;text-shadow:0 0 6px #000,0 0 2px #000}
.vf-l{position:absolute;left:0;right:0;bottom:env(safe-area-inset-bottom);height:2px;opacity:0;transition:opacity .4s;pointer-events:none}.vf.is-wait .vf-l{opacity:1}.vf-l::after{content:"";position:absolute;inset:0;background:#d9c7ff;transform:scaleX(var(--k,0));transform-origin:0 0;transition:transform .35s}
.vf-p{position:absolute;left:50%;top:50%;margin:-20px 0 0 -13px;border:solid transparent;border-width:20px 0 20px 32px;border-left-color:#fff;opacity:0;transition:opacity .2s;pointer-events:none;filter:drop-shadow(0 0 8px #0009)}.vf.is-still .vf-p{opacity:.85}
.vf-n{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;width:min(320px,calc(100% - 48px));text-align:center;color:#fff;font:500 15px/1.45 var(--sans,sans-serif)}.vf.is-lost .vf-n{display:block}.vf.is-lost .vf-p,.vf.is-lost .vf-l{opacity:0}
.sky .vf-n button{display:inline-block;min-height:44px;margin-top:12px;padding:9px 22px;border-radius:22px;background:#fffcf3f2;color:#3b3344;font:600 15px/1.2 var(--sans,sans-serif)}`;
let sheet = null; const styled = () => { if (sheet?.isConnected) return; sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); };
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (tag === 'button') e.type = 'button'; if (text) e.textContent = text; return e; };
const own = e => { for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); return e; }; // no finger here walks in the game

export function createFilm(X) {
  const { root = document.body, zh = false, rest = null } = X, word = wordsOf(zh); let kept = null, film = null, gone = false; styled();
  // the sound of the game: any touch would wake it (audio.js), so for as long as the film runs nobody can
  function hush() {
    const a = X.audio, s = globalThis.navigator?.audioSession, type = s?.type; try { if (s) s.type = 'playback'; } catch { /* only newer iPhones: heard with the switch on silent too */ }
    const back = () => { try { if (s) s.type = type; } catch { /* same */ } }; if (!a) return back; const { unlock, resume } = a; a.suspend?.(); a.unlock = a.resume = () => {};
    return () => { a.unlock = unlock; a.resume = resume; back(); if (!document.hidden) a.resume?.(); };
  }
  const screen = id => { const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.src = filmOf(id); return { id, v }; };
  const free = v => { v.pause(); v.removeAttribute('src'); v.load(); }; // its memory goes back at once
  const drop = () => { hide(); if (kept) free(kept.v); kept = null; };
  function fetch(id) { if (gone || film || !FILMS[id] || kept?.id === id || navigator.connection?.saveData) return; drop(); kept = screen(id); }
  const PIECE = { 64: [19.2, 23.2], 65: [7.6, 11.4] }; let small = null; // which seconds the small picture shows, over and over
  function show(id, box) {
    hide(); fetch(id); const v = kept?.id === id ? kept.v : null; if (!v || !box) return false; const [a, b] = PIECE[id], back = () => { if (v.currentTime < a - .3 || v.currentTime > b) v.currentTime = a; };
    v.muted = true; v.style.opacity = 0; const seen = () => { if (v.currentTime >= a - .3) v.style.opacity = 1; }; v.addEventListener('timeupdate', back); v.addEventListener('timeupdate', seen); box.append(v); if (v.readyState) back(); else v.addEventListener('loadedmetadata', back, { once: true }); v.play()?.catch?.(() => {}); /* not allowed: the painted picture under it stays */
    small = () => { v.removeEventListener('timeupdate', back); v.removeEventListener('timeupdate', seen); v.removeEventListener('loadedmetadata', back); v.pause(); v.remove(); v.muted = false; v.style.opacity = ''; if (v.readyState) v.currentTime = 0; }; return true;
  }
  function hide() { const f = small; small = null; f?.(); }
  function open(id) {
    hide();
    if (gone || !FILMS[id]) return Promise.resolve('lost'); if (film) return film.over;
    if (kept && kept.id !== id) drop(); const { v } = kept || screen(id); kept = null; if (v.error) v.src = filmOf(id);
    const box = own(el('div', 'vf is-wait')), x = el('button', 'vf-x', word('skip')), note = el('div', 'vf-n', word('lost')), again = el('button', '', word('again')), line = el('i', 'vf-l'); note.append(el('br', ''), again); box.append(v, line, el('i', 'vf-p'), note, x); root.append(box);
    let done, back = 0, got = -1, idle = 0, last = performance.now(), shut = false; const over = new Promise(r => { done = r; }), mark = (k, on) => box.classList.toggle('is-' + k, on), lost = () => box.classList.contains('is-lost');
    const play = () => { idle = 0; mark('still', false); v.play()?.catch?.(e => { if (!shut && e?.name === 'NotAllowedError') { mark('wait', false); mark('still', true); } }); }; // the phone wants one more tap
    const fail = () => { if (shut || lost()) return; back = v.currentTime || back; mark('lost', true); mark('wait', false); x.textContent = word('close'); v.pause(); };
    const retry = () => { mark('lost', false); mark('wait', true); x.textContent = word('skip'); got = -1; const from = back; v.src = filmOf(id); v.load(); if (from > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = from; }, { once: true }); play(); };
    const ahead = () => { const b = v.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + .3 && b.end(i) >= v.currentTime) return b.end(i); return v.currentTime; };
    v.addEventListener('waiting', () => { if (!lost()) mark('wait', true); }); v.addEventListener('playing', () => { mark('wait', false); mark('still', false); }); v.addEventListener('error', fail); v.addEventListener('ended', () => close('end'));
    v.addEventListener('pause', () => { if (!shut && !lost() && !v.ended) mark('still', true); }); // also when the phone does it: a call, the headphones out
    const clock = setInterval(() => { // the thin line, and whether anything still comes in
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000), end = ahead(); last = now; line.style.setProperty('--k', String(Math.max(.06, Math.min(1, (end - v.currentTime) / 3))));
      if (end !== got || !box.classList.contains('is-wait') || document.hidden) { got = end; idle = 0; } else if (!v.paused && (idle += dt) > (navigator.onLine === false ? 2 : LATE)) fail();
    }, 250);
    const tap = e => { e.stopPropagation(); if (e.target === x) return close(lost() ? 'lost' : 'skip'); if (e.target === again) return retry(); if (lost()) return; if (v.paused) play(); else v.pause(); };
    const key = e => { e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close('skip'); } else if (e.code === 'Space' && e.target !== x && e.target !== again) { e.preventDefault(); if (!e.repeat && !lost()) v.paused ? play() : v.pause(); } }, away = () => { if (document.hidden) v.pause(); };
    box.addEventListener('click', tap); window.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away);
    const loud = hush(); rest?.(true); play(); if (v.error) fail(); requestAnimationFrame(() => box.classList.add('is-on'));
    function close(how) {
      if (shut) return; shut = true; clearInterval(clock); window.removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away);
      free(v); film = null; loud(); rest?.(false); box.style.pointerEvents = 'none'; box.classList.remove('is-on'); setTimeout(() => box.remove(), 320); done(how);
    }
    film = { over, close, v }; return over;
  }
  return { fetch, show, hide, open, drop, stop: () => film?.close('skip'), get on() { return !!film; }, get video() { return film?.v ?? kept?.v ?? null; }, dispose() { gone = true; film?.close('skip'); drop(); } };
}

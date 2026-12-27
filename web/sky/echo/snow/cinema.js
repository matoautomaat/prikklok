// WOLKENTUIN, the snow quest: the cinema. The painted film of the princess (assets/film/eira.mp4, 66 s, 14 MB, both languages in the picture), full screen.
// It is fetched only when somebody chooses it: it stands in no list of files, and only its small still comes before.
//   const C = createCinema(X)      X: { root, t, ui, audio, save, rest(on): the game stands still }
//   C.open()  -> a promise, over when the film is closed. Call it IN the tap itself: an iPhone gives sound only then
//   C.fetch() begins to fetch it quietly, for a film that will come by itself      C.touch() call it IN a tap: then open() may come seconds later and still has its sound
//   C.open({ auto: true })  it came by itself, as the first half of the story: 'refused' when it could not begin, 'lost' when the line went on the way (the story never waits for it), and the black stays until C.lift()
//   C.card()  -> a promise: one card, "Watch the film" or "Later"      C.seen      C.on      C.dispose()
import { FILES } from '../../files.js';
import { WORDS } from './texts.js';
const at = f => { const v = FILES[f]; return new URL('../../assets/' + f, import.meta.url).href + (v ? '?v=' + v : ''); }; // its version is in its address, as fetch.js does
export const FILM = at('film/eira.mp4'), STILL = at('film/eira.jpg'), SEEN = 'sn.cinema', LATE = 15, PATIENCE = 6, DARK = 14; // PATIENCE: the same inside the story. DARK: after so long the black lifts by itself. LATE: so many seconds without a single new piece, then the line is gone
const MOST = .75; // whoever saw so much of it has seen it
const CSS = `.cine{position:absolute;inset:0;z-index:95;background:#000;opacity:0;transition:opacity .3s;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;overflow:hidden;cursor:pointer}.cine.is-on{opacity:1}
.cine video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;pointer-events:none}
.cine .cine-x{position:absolute;right:max(8px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));width:44px;height:44px;border:0;border-radius:50%;background:none;color:#fff;font:400 19px/44px var(--sans,sans-serif);opacity:.8;text-shadow:0 0 6px #000;cursor:pointer}
.cine-l{position:absolute;left:0;right:0;bottom:max(0px,env(safe-area-inset-bottom));height:2px;opacity:0;transition:opacity .4s;pointer-events:none}.cine.is-wait .cine-l{opacity:1}.cine-l::after{content:"";position:absolute;inset:0;background:#bfe6ff;transform:scaleX(var(--k,0));transform-origin:0 0;transition:transform .35s}
.cine-p{position:absolute;left:50%;top:50%;margin:-20px 0 0 -13px;border:solid transparent;border-width:20px 0 20px 32px;border-left-color:#fff;opacity:0;transition:opacity .2s;pointer-events:none;filter:drop-shadow(0 0 8px #0009)}.cine.is-still .cine-p{opacity:.8}
.cine .cine-n{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;min-height:44px;padding:9px 22px;border:0;border-radius:22px;background:#fffcf3f2;color:#3b3344;font:600 15px/1.2 var(--sans,sans-serif);cursor:pointer}.cine.is-lost .cine-n{display:block}.cine.is-lost .cine-p,.cine.is-lost .cine-l{opacity:0}
.cine-v{position:absolute;inset:0;z-index:90;display:grid;place-items:center;background:rgba(16,26,52,.34);opacity:0;transition:opacity .35s;pointer-events:auto;touch-action:none}.cine-v.is-on{opacity:1}
.cine-c{width:min(330px,calc(100vw - 40px));padding:10px;border-radius:18px;background:#fbfaf6;color:#3b3344;box-shadow:0 12px 40px rgba(14,22,50,.4);box-sizing:border-box}.cine-c img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:11px;background:#1c2f5c}
.cine-c div{display:flex;gap:8px;margin-top:10px}.cine-c button,.st-v .st-film{min-height:44px;padding:9px 16px;border:0;border-radius:22px;background:#43364a14;color:inherit;font:600 15px/1.2 var(--sans,sans-serif);cursor:pointer;-webkit-tap-highlight-color:transparent}.cine-c button{flex:1}.cine-c button:first-child,.st-v .st-film{background:#3f78b5;color:#fff}
.cine button:focus-visible,.cine-c button:focus-visible{outline:3px solid #ffd978}`;
let sheet = null; const styled = () => { if (sheet?.isConnected) return; sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); };
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (tag === 'button') e.type = 'button'; if (text) e.textContent = text; return e; };
const own = e => { for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); return e; }; // no finger on the film walks in the game

export function createCinema(X) {
  const { root = document.body, t, save } = X, word = k => t.of(WORDS[k]); let kept = null, film = null, card = null, dark = null, gone = false; styled();
  // the sound of the game: any touch would wake it (audio.js), so for as long as the film runs nobody can
  function hush() {
    const a = X.audio, s = globalThis.navigator?.audioSession, type = s?.type; try { if (s) s.type = 'playback'; } catch { /* only newer iPhones: heard with the switch on silent too, like any film */ }
    if (!a) return () => { try { if (s) s.type = type; } catch { /* same */ } }; const { unlock, resume } = a; a.suspend?.(); a.unlock = a.resume = () => {};
    return () => { a.unlock = unlock; a.resume = resume; try { if (s) s.type = type; } catch { /* same */ } if (!document.hidden) a.resume?.(); };
  }
  const screen = () => { const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.src = FILM; return v; };
  function fetch() { if (!gone && !film) kept ??= screen(); }
  function touch() { fetch(); if (kept) try { kept.play()?.catch?.(() => {}); kept.pause(); } catch { /* then it asks for one more tap */ } } // the phone remembers that a finger started this one
  const free = v => { v.pause(); v.removeAttribute('src'); v.load(); }; // its memory goes back at once
  const fade = box => { box.style.pointerEvents = 'none'; box.classList.remove('is-on'); setTimeout(() => box.remove(), 320); };
  function lift() { if (!dark) return; const { box, id } = dark; dark = null; clearTimeout(id); fade(box); }
  function open({ auto = false } = {}) {
    if (gone) return Promise.resolve(false); if (film) return film.over; lift();
    const box = own(el('div', 'cine is-wait')), v = kept || screen(), x = el('button', 'cine-x', '✕'), again = el('button', 'cine-n', word('try_film')), line = el('i', 'cine-l'); x.setAttribute('aria-label', t('close'));
    kept = null; if (v.error) v.src = FILM; box.append(v, line, el('i', 'cine-p'), again, x); root.append(box);
    let done, back = 0, got = -1, idle = 0, last = performance.now(), most = 0, shut = false; const over = new Promise(r => { done = r; }), mark = (k, on) => box.classList.toggle('is-' + k, on), lost = () => box.classList.contains('is-lost');
    const play = () => { idle = 0; mark('still', false); v.play()?.catch?.(e => { if (!shut && e?.name === 'NotAllowedError') auto ? close('refused') : mark('still', true); }); }; // the phone wants one more tap
    const fail = () => { if (shut || lost()) return; if (auto) return close(most > 0 ? 'lost' : 'refused'); back = v.currentTime || back; mark('lost', true); mark('wait', false); v.pause(); };
    const retry = () => { mark('lost', false); mark('wait', true); got = -1; const from = back; v.src = FILM; v.load(); if (from > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = from; }, { once: true }); play(); };
    const ahead = () => { const b = v.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + .3 && b.end(i) >= v.currentTime) return b.end(i); return v.currentTime; };
    v.addEventListener('waiting', () => { if (!lost()) mark('wait', true); }); v.addEventListener('playing', () => { mark('wait', false); mark('still', false); }); v.addEventListener('error', fail); v.addEventListener('ended', () => close());
    v.addEventListener('pause', () => { if (!shut && !lost() && !v.ended) mark('still', true); }); // also when the phone does it: a call, the headphones out
    const clock = setInterval(() => { // the thin line, and whether anything still comes in
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000), end = ahead(); last = now; if (v.duration > 0) most = Math.max(most, v.currentTime / v.duration); line.style.setProperty('--k', String(Math.max(.06, Math.min(1, (end - v.currentTime) / 3))));
      if (end !== got || !box.classList.contains('is-wait') || document.hidden) { got = end; idle = 0; } else if (!v.paused && (idle += dt) > (navigator.onLine === false ? 2 : auto ? most > 0 ? PATIENCE : 8 : LATE)) fail();
    }, 250);
    const tap = e => { e.stopPropagation(); if (e.target === x) return close(); if (e.target === again) return retry(); if (lost()) return; if (v.paused) play(); else { v.pause(); mark('still', true); } };
    const key = e => { e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); } else if (e.code === 'Space' && e.target !== x && e.target !== again) { e.preventDefault(); if (!e.repeat && !lost()) v.paused ? play() : v.pause(); } }, away = () => { if (document.hidden) v.pause(); };
    box.addEventListener('click', tap); window.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away);
    const loud = hush(); X.rest?.(true); play(); requestAnimationFrame(() => box.classList.add('is-on'));
    function close(how) {
      if (shut) return; shut = true; clearInterval(clock); window.removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away); if (v.ended || most > MOST) save?.tell?.(SEEN);
      free(v); film = null; loud(); X.rest?.(false); if (auto && how !== 'refused' && !gone) { box.replaceChildren(); dark = { box, id: setTimeout(lift, DARK * 1000) }; } else fade(box); done(how || true);
    }
    film = { over, close, v }; return over;
  }
  function show() { // one calm card. A finger that was still busy with the story chooses nothing: it listens after half a second
    if (gone || film) return Promise.resolve(false); if (card) return card.over;
    const box = own(el('div', 'cine-v')), c = el('div', 'cine-c'), img = document.createElement('img'), row = document.createElement('div'), yes = el('button', '', word('b_film')), no = el('button', '', word('b_later')); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', word('b_film'));
    img.alt = ''; img.src = STILL; row.append(yes, no); c.append(img, row); box.append(c); root.append(box); let done; const from = performance.now(), over = new Promise(r => { done = r; });
    const end = r => { if (!card) return; card = null; box.style.pointerEvents = 'none'; box.classList.remove('is-on'); setTimeout(() => box.remove(), 360); done(r); };
    box.addEventListener('click', e => { e.stopPropagation(); if (performance.now() - from < 500) return; if (e.target === yes) end(open()); /* in the tap */ else if (e.target === no || e.target === box) end(false); });
    card = { over, end }; requestAnimationFrame(() => box.classList.add('is-on')); return over;
  }
  return { open, lift, fetch, touch, card: show, get seen() { return !!save?.told?.(SEEN); }, get on() { return !!film || !!card || !!dark; }, get video() { return film?.v ?? null; }, dispose() { gone = true; if (kept) free(kept); kept = null; card?.end(false); film?.close(); lift(); } };
}

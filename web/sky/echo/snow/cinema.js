// WOLKENTUIN, the snow quest: the cinema. The painted film of the princess (assets/film/eira.mp4, 66 s, 14 MB, both languages in the picture), full screen.
// It is fetched only when somebody chooses it: it stands in no list of files, and only its small still comes before.
//   const C = createCinema(X)      X: { root, t, ui, audio, save, rest(on): the game stands still }
//   C.open()  -> a promise, over when the film is closed. Call it IN the tap itself: an iPhone gives sound only then
//   C.fetch() begins to fetch it quietly, for a film that will come by itself      C.touch() call it IN a tap: then open() may come seconds later and still has its sound
//   C.open({ auto: true })  it came by itself, as the second half of the story, out of the dark that is already there: 'refused' when it could not begin, 'lost' when the line went on the way (the story never waits for it), and the black stays until C.lift()
//   C.seen      C.on      C.dispose()
// Like in a cinema: the game goes slowly to black and its sound with it, a dark moment, the film comes out of the dark, and at its end it goes back the same way (the times: curtain.js).
import { FILES } from '../../files.js';
import { WORDS } from './texts.js';
import { FADE, painted } from './curtain.js';
const at = f => { const v = FILES[f]; return new URL('../../assets/' + f, import.meta.url).href + (v ? '?v=' + v : ''); }; // its version is in its address, as fetch.js does
export const FILM = at('film/eira.mp4'), STILL = at('film/eira.jpg'), LEAVE = .4, ASKS = 12, SEEN = 'sn.cinema', LATE = 15, PATIENCE = 6, DARK = 14; // LEAVE: the cross is quicker than the end. ASKS: a phone that wants one more tap in the story is asked so long. PATIENCE: the same inside the story. DARK: after so long the black lifts by itself. LATE: so many seconds without a single new piece, then the line is gone
const MOST = .75; // whoever saw so much of it has seen it
const CSS = `.cine{position:absolute;inset:0;z-index:95;background:#000;opacity:0;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;overflow:hidden;cursor:pointer}
.cine video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;pointer-events:none;opacity:0}
.cine .cine-x{position:absolute;right:max(8px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));width:44px;height:44px;border:0;border-radius:50%;background:none;color:#fff;font:400 19px/44px var(--sans,sans-serif);opacity:.8;text-shadow:0 0 6px #000;cursor:pointer}
.cine-l{position:absolute;left:0;right:0;bottom:max(0px,env(safe-area-inset-bottom));height:2px;opacity:0;transition:opacity .4s;pointer-events:none}.cine.is-wait .cine-l{opacity:1}.cine-l::after{content:"";position:absolute;inset:0;background:#bfe6ff;transform:scaleX(var(--k,0));transform-origin:0 0;transition:transform .35s}
.cine-p{position:absolute;left:50%;top:50%;margin:-20px 0 0 -13px;border:solid transparent;border-width:20px 0 20px 32px;border-left-color:#fff;opacity:0;transition:opacity .2s;pointer-events:none;filter:drop-shadow(0 0 8px #0009)}.cine.is-still .cine-p{opacity:.8}
.cine .cine-n{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;min-height:44px;padding:9px 22px;border:0;border-radius:22px;background:#fffcf3f2;color:#3b3344;font:600 15px/1.2 var(--sans,sans-serif);cursor:pointer}.cine.is-lost .cine-n{display:block}.cine.is-lost .cine-p,.cine.is-lost .cine-l{opacity:0}
.st-v .st-film{min-height:44px;padding:9px 16px;border:0;border-radius:22px;background:#43364a14;color:inherit;font:600 15px/1.2 var(--sans,sans-serif);cursor:pointer;-webkit-tap-highlight-color:transparent}.st-v .st-film{background:#3f78b5;color:#fff}
.cine button:focus-visible{outline:3px solid #ffd978}`;
let sheet = null; const styled = () => { if (sheet?.isConnected) return; sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); };
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (tag === 'button') e.type = 'button'; if (text) e.textContent = text; return e; };
const own = e => { for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); return e; }; // no finger on the film walks in the game

export function createCinema(X) {
  const { root = document.body, t, save } = X, word = k => t.of(WORDS[k]); let kept = null, film = null, dark = null, gone = false; styled();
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
  const ease = (e, to, sec) => { e.style.transition = `opacity ${sec}s ease-in-out`; void e.offsetWidth; e.style.opacity = to; }, fade = (box, sec) => { box.style.pointerEvents = 'none'; ease(box, 0, sec); setTimeout(() => box.remove(), sec * 1000 + 40); };
  function lift() { if (!dark) return; const { box, id } = dark; dark = null; clearTimeout(id); fade(box, .3); }
  function open({ auto = false } = {}) {
    if (gone) return Promise.resolve(false); if (film) return film.over; lift();
    const box = own(el('div', 'cine is-wait')), v = kept || screen(), x = el('button', 'cine-x', '✕'), again = el('button', 'cine-n', word('try_film')), line = el('i', 'cine-l'); x.setAttribute('aria-label', t('close'));
    kept = null; if (v.error) v.src = FILM; box.append(v, line, el('i', 'cine-p'), again, x); root.append(box); if (auto) box.style.opacity = 1; else { ease(box, 1, FADE.out); X.audio?.fade?.(0, FADE.out); }
    let done, back = 0, got = -1, idle = 0, last = performance.now(), most = 0, shut = false, going = false, lit = false, asks = 0, loud = null, volume = 0, asked = false; const over = new Promise(r => { done = r; }), mark = (k, on) => box.classList.toggle('is-' + k, on), lost = () => box.classList.contains('is-lost');
    const swell = (to, sec) => { clearInterval(volume); const from = v.volume, t0 = performance.now(); volume = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 1000 / sec); try { v.volume = from + (to - from) * k; } catch { /* no such thing here */ } if (k >= 1) clearInterval(volume); }, 40); }; // an iPhone keeps its own volume: there the film itself begins and ends softly
    const light = on => { if (lit === on) return; lit = on; ease(v, on ? 1 : 0, on ? FADE.in : FADE.out); swell(on ? 1 : 0, on ? FADE.in : FADE.out); };
    const first = () => { if (lit || asked) return; asked = true; let ok = false; const go = () => { if (ok) return; ok = true; asked = false; if (!shut && !lost()) light(true); }; if (v.requestVideoFrameCallback) { v.requestVideoFrameCallback(go); setTimeout(go, 1000); } else go(); }; // it says "playing" before its first picture is there: the light comes with the picture
    const play = () => { idle = 0; mark('still', false); v.play()?.catch?.(e => { if (!shut && going && e?.name !== 'AbortError') { mark('still', true); asks = 1e-6; } }); }; // the phone wants one more tap
    const fail = () => { if (shut || lost()) return; if (auto) return close(most > 0 ? 'lost' : 'refused'); if (!going) begin(); back = v.currentTime || back; mark('lost', true); mark('wait', false); v.pause(); };
    const retry = () => { mark('lost', false); mark('wait', true); got = -1; const from = back; v.src = FILM; v.load(); if (from > 0) v.addEventListener('loadedmetadata', () => { v.currentTime = from; }, { once: true }); play(); };
    const ahead = () => { const b = v.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + .3 && b.end(i) >= v.currentTime) return b.end(i); return v.currentTime; };
    v.addEventListener('waiting', () => { if (!lost()) mark('wait', true); }); v.addEventListener('playing', () => { if (!going) return; mark('wait', false); mark('still', false); asks = 0; first(); }); v.addEventListener('error', fail); v.addEventListener('ended', () => close());
    v.addEventListener('pause', () => { if (going && !shut && !lost() && !v.ended) mark('still', true); }); // also when the phone does it: a call, the headphones out
    const clock = setInterval(() => { // the thin line, and whether anything still comes in
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000), end = ahead(); last = now; if (v.duration > 0) most = Math.max(most, v.currentTime / v.duration); line.style.setProperty('--k', String(Math.max(.06, Math.min(1, (end - v.currentTime) / 3)))); if (lit && v.duration > 0 && v.duration - v.currentTime < FADE.out && !v.paused) light(false);
      if (auto && asks && (asks += dt) > ASKS) return close('refused'); if (end !== got || !box.classList.contains('is-wait') || document.hidden) { got = end; idle = 0; } else if (!v.paused && (idle += dt) > (navigator.onLine === false ? 2 : auto ? most > 0 ? PATIENCE : 8 : LATE)) fail();
    }, 100);
    const tap = e => { e.stopPropagation(); if (e.target === x) return close(); if (e.target === again) return retry(); if (lost() || !going) return; if (v.paused) play(); else { v.pause(); mark('still', true); } };
    const key = e => { e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); } else if (e.code === 'Space' && e.target !== x && e.target !== again) { e.preventDefault(); if (!e.repeat && !lost() && going) v.paused ? play() : v.pause(); } }, away = () => { if (document.hidden) v.pause(); };
    box.addEventListener('click', tap); window.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away);
    v.volume = 0; if (!auto) { try { v.play()?.catch?.(() => {}); v.pause(); } catch { /* one more tap then */ } } // the tap that chose it: from now on it may begin by itself, with its sound
    const begin = () => { if (shut || going) return; clearTimeout(wait); going = true; loud = hush(); X.rest?.(true); }, start = () => { if (going || shut) return; begin(); play(); }; let wait = setTimeout(auto ? start : () => { box.style.transition = 'none'; painted(box).then(() => { if (!going && !shut) wait = setTimeout(start, FADE.dark * 1000); }); }, auto ? 0 : FADE.out * 1000 + 30); // until it is dark, and really so in the picture, the world goes on
    function close(how) {
      if (shut) return; shut = true; clearInterval(clock); clearTimeout(wait); window.removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away); const whole = v.ended; if (whole || most > MOST) save?.tell?.(SEEN); const sec = whole ? FADE.in : LEAVE + .1;
      const end = () => { clearInterval(volume); free(v); film = null; loud?.(); if (going) X.rest?.(false); if (auto && how !== 'refused' && !gone) { box.replaceChildren(); dark = { box, id: setTimeout(lift, DARK * 1000) }; } else { if (!auto) X.audio?.fade?.(1, sec); fade(box, auto ? .3 : sec); } done(how || true); };
      if (whole || gone || !lit) return end(); lit = false; ease(v, 0, LEAVE); swell(0, LEAVE); setTimeout(end, LEAVE * 1000 + 30);
    }
    film = { over, close, v }; return over;
  }
  return { open, lift, fetch, touch, get seen() { return !!save?.told?.(SEEN); }, get on() { return !!film || !!dark; }, get video() { return film?.v ?? null; }, dispose() { gone = true; if (kept) free(kept); kept = null; film?.close(); lift(); } };
}

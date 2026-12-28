// WOLKENTUIN, the Hundred-Year Night, a part: A PAINTED FILM in the place of one the page draws itself. Which one, and its file: PAINTED in run.js ('' = the page's own film).
//   create(K, file) -> { play(done, { first }), stop(), update(dt), late(dt), dispose(), ready, T }       file: 'film/….mp4' in assets, 8 MB or less, about 72 s, the song in it, no words in the picture
//   play(done): done('end') or done('skip') exactly once: at its very end, never under the singing, its last picture melts by itself over the land, which is awake under it by then     first: no way out yet
// It is fetched when this part is made: from the walk home with her in your arms (STEP.carry in run.js), so nobody waits before a black picture; who does not play this quest fetches nothing. Its words are the page's: LINES in words.js, as they are sung in this recording, Chinese with the English under it. Its first picture lies beside it as a small .jpg and stands there at once.
// The page's own film 2 is the way back: no file, no picture, or the line gone on the way, and that one takes over, never both, from the same second when both have the same song. Broken while you still walk: it is asked for again every AGAIN seconds.
import { FILES } from '../../files.js';
import { END } from './wood_cuts.js';
import { lineAt } from './words.js';
export const MELT = 1.6, LEAVE = .5, BEGINS = 5, AGAIN = 30, PATIENCE = 6, WAITS = 3, BACK = 25; // seconds: it melts into the land; after `skip`; for the first picture; for the next one; before the scene, for its first piece; for the page's film to be ready
const CSS = `.rosepaint{position:absolute;inset:0;z-index:60;background:#000;pointer-events:none;color:#fffdf4;overflow:hidden;user-select:none;-webkit-user-select:none}.rosepaint video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .9s}.rosepaint p{position:absolute;left:3%;right:3%;bottom:max(3.2%,env(safe-area-inset-bottom));margin:0;text-align:center;opacity:0;text-shadow:0 1px 3px #23401c,0 0 14px #23401ccc}.rosepaint b{display:block;white-space:nowrap;font:600 clamp(20px,7.4vmin,48px)/1.2 "PingFang SC","Noto Sans SC","Microsoft YaHei",serif;letter-spacing:.1em}.rosepaint i{display:block;font:500 clamp(15px,4.8vmin,34px)/1.35 system-ui,-apple-system,'Segoe UI',sans-serif}@media (orientation:portrait){.rosepaint p{bottom:auto;top:calc(50% + 28.2vw + 14px)}}.rosepaint button{position:absolute;pointer-events:auto;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));min-width:44px;height:44px;padding:0 15px;border:1px solid #ffffff55;border-radius:22px;background:#1a162a88;color:#fbf7ff;font:500 13px/1 inherit}`;
const clamp = x => Math.max(0, Math.min(1, x)), at = f => new URL('../../assets/' + f, import.meta.url).href + (FILES[f] ? '?v=' + FILES[f] : ''), TAPS = ['pointerup', 'touchend', 'click', 'keydown'];
export function create(K, file, page = () => import('./film2.js')) {
  const w = K.w, v = document.createElement('video'); let on = false, gone = false, done = null, box = null, own = null, T = 0, rested = 0, last = -1, idle = 0, broke = false, back = null, wait = 0, mute = false, awake = -1, freed = false;
  v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.disableRemotePlayback = true; v.poster = at(file.replace(/mp4$/, 'jpg')); v.src = at(file);
  const ready = new Promise(yes => { v.addEventListener('canplay', yes, { once: true }); v.addEventListener('error', yes, { once: true }); setTimeout(yes, WAITS * 1000); });
  // a phone gives sound only to a film that a finger began: the first tap while it waits (the chair, `Wake her`) begins it and lays it down again
  const touch = () => { if (on || gone) return; for (const k of TAPS) removeEventListener(k, touch, true); try { v.play()?.catch?.(() => {}); v.pause(); } catch { /* then it plays without its own sound, see begin */ } }; for (const k of TAPS) addEventListener(k, touch, true);
  const free = () => { if (freed) return; freed = true; v.pause(); v.removeAttribute('src'); v.load(); }; // its memory goes back
  const wake = q => { const f = K.part('forest'); if (f && q !== awake) { awake = q; f.setAwake(q); } };
  const dim = () => { const R = w.renderer, a = R.getClearAlpha(), c = `#${R.getClearColor(shade).getHexString()}`; R.setRenderTarget(null); R.setClearColor('#0c0a14', 1); R.clear(); R.setClearColor(c, a); }, shade = new K.THREE.Color();
  const rest = yes => { if (yes === !!own) return; if (yes) { own = w.render; w.render = dim; } else { w.render = own; own = null; } }; // the land is not drawn while nobody can see it, only one dark colour: a picture that is all black is a broken one for the guard (echo/watch.js), and it would build the game again
  v.addEventListener('error', () => { if (!gone && !freed) lost(); }); v.addEventListener('playing', () => { if (on) v.style.opacity = 1; });
  const hidden = () => { if (on && !back) document.hidden ? v.pause() : v.play()?.catch?.(() => {}); }; document.addEventListener('visibilitychange', hidden);
  function curtain(first) { const d = document.createElement('div'); d.className = 'rosepaint'; d.innerHTML = `<style>${CSS}</style><p><b lang="zh"></b><i lang="en"></i></p><button type="button"></button>`; const b = d.querySelector('button'); if (first) b.remove(); else { b.textContent = K.X.t('skip'); b.addEventListener('click', () => finish('skip')); } d.prepend(v); (K.X.root || document.body).append(d); box = { d, b, p: d.querySelector('p'), zh: d.querySelector('b'), en: d.querySelector('i'), said: '' }; }
  function begin() { v.play()?.catch?.(e => { if (!on || back || mute || e?.name === 'AbortError') return; mute = v.muted = true; v.play()?.then?.(() => { if (on && !back) K.part('sound')?.waltz(true, { from: v.currentTime }); }).catch(() => lost()); }); } // no finger was there (a friend woke the forest): the picture runs silent, and the game sings the same song
  function melt(sec) { const q = box; box = null; if (!q) return free(); q.b.remove(); q.p.remove(); q.d.style.transition = `opacity ${sec}s ease-in-out`; requestAnimationFrame(() => requestAnimationFrame(() => { q.d.style.opacity = 0; })); const t0 = performance.now(), from = v.volume, id = setInterval(() => { const g = (performance.now() - t0) / 1000 / sec; try { v.volume = from * (1 - clamp(g)); } catch { /* an iPhone keeps its own volume */ } if (g >= 1.05) { clearInterval(id); q.d.remove(); free(); } }, 40); }
  function lost() { // the page's own film takes over
    broke = true; if (!on || back) return; const from = v.duration > 0 && Math.abs(v.duration - END) < 4 ? T : 0; back = {}; wait = 0; v.pause(); if (mute) K.part('sound')?.waltz(false); if (box) box.p.style.opacity = 0;
    page().then(m => { if (!on) return; const o = back.o = m.create(K); return Promise.resolve(o.ready).then(() => { if (!on || back.runs) return; back.runs = true; rest(false); const f = done; done = null; melt(.6); o.play(how => { on = false; f?.(how); }, { from }); }); }).catch(e => { console.warn('sky: rose painted', e?.message); finish('end'); });
  }
  function finish(how) { if (!on || back?.runs) return; on = false; if (mute && how === 'skip') K.part('sound')?.waltz(false); wake(1); rest(false); melt(how === 'skip' ? LEAVE : MELT); const f = done; done = null; f?.(how); }
  return {
    ready, get T() { return back?.o ? back.o.T : T; }, get on() { return on; }, get video() { return v; }, get page() { return back?.o ?? null; },
    play(f, { first = false } = {}) { if (on) return; on = true; done = f; T = idle = 0; last = -1; curtain(first); rest(true); wake(.0001); /* planted behind the black */ broke ? lost() : begin(); },
    stop() { back?.runs ? back.o.stop() : finish('skip'); },
    update(dt) {
      back?.o?.update?.(dt); if (!on) { if (broke && !back && !freed && (rested += dt) > AGAIN) { rested = 0; broke = false; v.src = at(file); v.load(); } return; } if (back?.runs) return; if (back) { if ((wait += dt) > BACK) finish('end'); return; } if (document.hidden) return;
      T = v.currentTime; idle = T > last ? 0 : idle + dt; last = Math.max(last, T); if (v.ended) return finish('end'); if (idle > (last > 0 ? PATIENCE : BEGINS)) return lost();
      if (v.duration > 0 && T > v.duration - .8) { wake(1); rest(false); } // one breath earlier, so that the first picture of the land is ready
      const l = lineAt(T), q = box; if (l && q.said !== l[2]) { q.said = l[2]; q.zh.textContent = l[2]; q.en.textContent = l[4]; } q.p.style.opacity = l ? clamp((T - l[0] + .1) / .4) * clamp((l[1] - T) / .4) : 0;
    },
    late(dt) { back?.o?.late?.(dt); },
    dispose() { if (gone) return; gone = true; for (const k of TAPS) removeEventListener(k, touch, true); document.removeEventListener('visibilitychange', hidden); finish('skip'); back?.o?.dispose(); rest(false); if (!v.isConnected) free(); }, // while it melts it goes on by itself
  };
}

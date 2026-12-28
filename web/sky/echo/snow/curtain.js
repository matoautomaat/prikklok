// WOLKENTUIN, the snow quest: the dark of a cinema. The picture goes slowly to black while the sound of the world fades; then a film; then the light comes back the same way.
//   const D = createCurtain({ root, audio })     await D.close(sec) the dark is complete     D.open(sec) the light comes back     D.on     D.dispose()
// It lies over everything of the game and over the film in the game itself, and under the painted film (cinema.js: z-index 95). No picture, no word, no button in it.
export const FADE = { out: 1.2, dark: .35, in: 1.5 }; // seconds: to black, the dark moment, and into the film
// BY ORDER, not by time: a slow phone may be some pictures behind with a fade. Resolves when `e` was really black in a picture that has been drawn: the first call sees it black, the next one comes after that picture.
export function painted(e) {
  const raf = globalThis.requestAnimationFrame; if (!raf || !globalThis.getComputedStyle) return Promise.resolve();
  return new Promise(r => { let n = 0, all = 0; const f = () => { n = +getComputedStyle(e).opacity > .999 ? n + 1 : 0; if (n > 1 || !e.isConnected || ++all > 240) r(); else raf(f); }; raf(f); });
}
export function createCurtain({ root = document.body, audio } = {}) {
  let box = null, over = null, id = 0; const sound = () => (typeof audio === 'function' ? audio() : audio);
  function close(sec = FADE.out) { // twice is once
    clearTimeout(id); sound()?.fade?.(0, sec); if (over) return over; if (!box) { box = document.createElement('div'); box.className = 'snowdark'; root.append(box); }
    const b = box, S = b.style; Object.assign(S, { position: 'absolute', inset: '0', zIndex: '94', background: '#000', opacity: b.dark || '0', transition: `opacity ${sec}s ease-in-out`, pointerEvents: 'auto', touchAction: 'none' }); void b.offsetWidth; S.opacity = '1'; b.dark = '1';
    const mine = over = new Promise(r => setTimeout(() => { if (over === mine) S.transition = 'none'; painted(b).then(r); }, sec * 1000 + 30)); return mine; // what is left of the fade goes at once; done when that black has been in the picture
  }
  function open(sec = FADE.in) { sound()?.fade?.(1, sec); if (!box) return; const b = box, S = b.style; over = null; S.transition = `opacity ${sec}s ease-in-out`; S.pointerEvents = 'none'; S.opacity = '0'; b.dark = ''; clearTimeout(id); id = setTimeout(() => { b.remove(); if (box === b) box = null; }, sec * 1000 + 60); }
  return { close, open, get on() { return !!over; }, dispose() { clearTimeout(id); if (over) sound()?.fade?.(1, .3); box?.remove(); box = over = null; } };
}

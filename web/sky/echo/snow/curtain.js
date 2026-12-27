// WOLKENTUIN, the snow quest: the dark of a cinema. The picture goes slowly to black while the sound of the world fades; then a film; then the light comes back the same way.
//   const D = createCurtain({ root, audio })     await D.close(sec) the dark is complete     D.open(sec) the light comes back     D.on     D.dispose()
// It lies over everything of the game and over the film in the game itself, and under the painted film (cinema.js: z-index 95). No picture, no word, no button in it.
export const FADE = { out: 1.2, dark: .35, in: 1.5 }; // seconds: to black, the dark moment, and into the film
export function createCurtain({ root = document.body, audio } = {}) {
  let box = null, over = null, id = 0; const sound = () => (typeof audio === 'function' ? audio() : audio);
  function close(sec = FADE.out) { // twice is once
    clearTimeout(id); sound()?.fade?.(0, sec); if (over) return over; if (!box) { box = document.createElement('div'); box.className = 'snowdark'; root.append(box); }
    const b = box, S = b.style; Object.assign(S, { position: 'absolute', inset: '0', zIndex: '94', background: '#000', opacity: b.dark || '0', transition: `opacity ${sec}s ease-in-out`, pointerEvents: 'auto', touchAction: 'none' }); void b.offsetWidth; S.opacity = '1'; b.dark = '1';
    const mine = over = new Promise(r => setTimeout(() => { if (over === mine) S.transition = 'none'; r(); }, sec * 1000 + 30)); return mine; // a slow phone may be a picture behind with the fade: now it is black
  }
  function open(sec = FADE.in) { sound()?.fade?.(1, sec); if (!box) return; const b = box, S = b.style; over = null; S.transition = `opacity ${sec}s ease-in-out`; S.pointerEvents = 'none'; S.opacity = '0'; b.dark = ''; clearTimeout(id); id = setTimeout(() => { b.remove(); if (box === b) box = null; }, sec * 1000 + 60); }
  return { close, open, get on() { return !!over; }, dispose() { clearTimeout(id); if (over) sound()?.fade?.(1, .3); box?.remove(); box = over = null; } };
}

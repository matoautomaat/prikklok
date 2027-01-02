// BOARD GAMES: four in a row under your finger. Hold a finger over a column and your disc hangs above it, let go and it falls. What is allowed comes from rules/four.js.
//   const V = createView(host, { say, act(m) })      V.show(S, seat, { mine })      V.stop()       (as in chess.js)
import * as G from '../rules/four.js';
export const rules = G, COLOR = ['#f0a034', '#2b7f86'];
export const paint = S => S.b + String.fromCharCode(40 + (S.l < 0 ? 63 : S.l));
export const note = () => '';
export const ahead = (S, seat, m) => { const q = structuredClone(S); return G.play(q, seat, m) ? q : null; };
// amber carries a sun, teal a moon: you can tell them apart without the colours
const ray = Array.from({ length: 8 }, (_, i) => `<path d="M24 11.500v-3.800" transform="rotate(${i * 45} 24 24)"/>`).join('');
const DISC = [`<circle cx="24" cy="24" r="21" fill="#f0a034" stroke="#8a4d12" stroke-width="2"/><g fill="none" stroke="#fff2cf" stroke-width="3" stroke-linecap="round"><circle cx="24" cy="24" r="6.500" fill="#fff2cf"/>${ray}</g>`,
  '<circle cx="24" cy="24" r="21" fill="#2b7f86" stroke="#0d3e45" stroke-width="2"/><path d="M29.500 11.500a13.500 13.500 0 1 0 6.800 18.600A11.500 11.500 0 0 1 29.500 11.500z" fill="#dff5ec" transform="translate(11.500 9) scale(.56)"/>'];
const disc = (c, cls = '') => `<svg viewBox="0 0 48 48" class="bt-d ${cls}" aria-hidden="true">${DISC[c]}</svg>`;

export function createView(host, { act }) {
  const e = document.createElement('div'); e.className = 'bt-four'; e.innerHTML = `<div class="bt-hang"></div><div class="bt-rack"><div class="bt-ds"></div><div class="bt-holes"></div><div class="bt-ring"></div></div>`; host.append(e);
  const hang = e.children[0], rack = e.children[1], [ds, , ring] = rack.children; let S = null, me = 0, mine = false, over = -1, was = '', down = false;
  const col = q => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(6, Math.floor((q.clientX - r.left) / r.width * 7))); };
  const float = () => { const ok = mine && over >= 0 && G.low(S.b, over) >= 0; hang.innerHTML = ok ? disc(me) : ''; hang.style.left = `${over * 100 / 7}%`; const i = ok ? G.low(S.b, over) : -1; ring.querySelector('.is-goal')?.remove(); if (i >= 0) ring.insertAdjacentHTML('beforeend', `<i class="is-goal" style="${at(i)}"></i>`); };
  const at = i => `left:${i % 7 * 100 / 7}%;top:${(5 - Math.floor(i / 7)) * 100 / 6}%`;
  e.addEventListener('pointerdown', q => { if (!S || !mine || S.o) return; q.preventDefault(); down = true; try { e.setPointerCapture(q.pointerId); } catch { /* gone already */ } over = col(q); float(); });
  e.addEventListener('pointermove', q => { if (!S || !mine || !down && q.pointerType === 'touch') return; const c = col(q); if (c !== over) { over = c; float(); } });
  e.addEventListener('pointerup', q => { if (!down) return; down = false; const c = col(q), r = e.getBoundingClientRect(), out = q.clientY < r.top - 40 || q.clientY > r.bottom + 40 || q.clientX < r.left - 40 || q.clientX > r.right + 40; over = -1; float(); if (mine && S && !S.o && !out && G.low(S.b, c) >= 0) act(c); });
  e.addEventListener('pointercancel', () => { down = false; over = -1; float(); });
  return { el: e, stop() { e.remove(); }, show(s, seat, o = {}) {
    S = s; me = Math.max(0, seat); mine = !!o.mine && !s.o; if (S.b !== was) { const grown = was && S.n && [...S.b].filter((c, i) => c !== was[i]).length === 1; ds.innerHTML = ''; for (let i = 0; i < 42; i++) if (S.b[i] !== '.') { const q = document.createElement('div'); q.style.cssText = at(i); q.innerHTML = disc(+S.b[i]); ds.append(q); if (grown && was[i] === '.') { const h = 6 - Math.floor(i / 7); q.animate?.([{ transform: `translateY(${-h * 100}%)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', offset: .72, easing: 'ease-out' }, { transform: 'translateY(-9%)', offset: .86, easing: 'ease-in' }, { transform: 'none' }], { duration: 190 + h * 55 }); } } was = S.b; }
    ring.innerHTML = (S.w || (S.l >= 0 ? [S.l] : [])).map(i => `<i class="${S.w ? 'is-won' : ''}" style="${at(i)}"></i>`).join(''); e.classList.toggle('is-mine', mine); float();
  } };
}
export function unpaint(b, m) { if (!/^[.01]{42}[(-g]$/.test(b)) return null; const l = b.charCodeAt(42) - 40, S = G.start(); S.b = b.slice(0, 42); S.n = [...S.b].filter(c => c !== '.').length; S.l = l < 42 && S.b[l] !== '.' ? l : -1; S.t = S.l >= 0 ? 1 - +S.b[S.l] : 0; return S; }

// BOARD GAMES: the flat chess board under your finger. Tap a piece and see where it may go, tap there and it goes. What is allowed comes from rules/chess.js.
//   const V = createView(host, { say, act(m) })      V.show(S, seat, { mine })      V.stop()
import * as G from '../rules/chess.js';
import { piece } from './pieces.js';
export const rules = G, DRAW = G.DRAW;
// what others see of it, as a line of text: the board and the last move. And back again, for the table in the world
export const paint = S => S.b + String.fromCharCode(40 + (S.l < 0 ? 64 : S.l & 63), 40 + (S.l < 0 ? 64 : S.l >> 6 & 63));
export const note = (S, seat, say) => (S.o ? '' : S.t === seat && G.checked(S) >= 0 ? say('check') : '');
export const ahead = (S, seat, m) => { const q = { ...structuredClone(S), q: [] }; return G.play(q, seat, m) ? q : null; }; // my own move at once, before the service has answered

export function createView(host, { say, act }) {
  const e = document.createElement('div'); e.className = 'bt-chess'; e.innerHTML = `<div class="bt-sq">${'<i></i>'.repeat(64)}</div><div class="bt-ps"></div><div class="bt-pick" hidden></div>`; host.append(e);
  const [sq, ps, pick] = e.children, cells = [...sq.children]; let S = null, me = 0, mine = false, from = -1, moves = [], was = '', wasMe = -1;
  const spot = s => (me === 1 ? [7 - (s & 7), s >> 3] : [s & 7, 7 - (s >> 3)]), cell = s => { const [x, y] = spot(s); return cells[y * 8 + x]; };
  const my = s => { const c = S.b[s]; return c !== '.' && (c === c.toUpperCase() ? 0 : 1) === me; };
  function marks() {
    const red = S.o && S.o.why !== 'mate' ? -1 : G.checked(S); cells.forEach((c, i) => { c.className = ((i >> 3) + i) & 1 ? 'is-d' : ''; }); if (S.l >= 0) { cell(S.l & 63).classList.add('is-last'); cell(S.l >> 6 & 63).classList.add('is-last'); } if (red >= 0) cell(red).classList.add('is-check');
    if (from >= 0) { cell(from).classList.add('is-from'); for (const m of moves) if ((m & 63) === from) cell(m >> 6 & 63).classList.add(S.b[m >> 6 & 63] !== '.' ? 'is-take' : 'is-to'); }
  }
  function draw() {
    const glide = was && was !== S.b && wasMe === me && S.l >= 0 && was[S.l & 63] !== '.' && S.b[S.l & 63] === '.', a = S.l & 63, b = S.l >> 6 & 63; ps.innerHTML = '';
    for (let s = 0; s < 64; s++) { const c = S.b[s]; if (c === '.') continue; const q = document.createElement('div'), [x, y] = spot(s); q.style.cssText = `left:${x * 12.5}%;top:${y * 12.5}%`; q.innerHTML = piece(c); ps.append(q);
      let o = glide && s === b ? a : -1; if (glide && c.toLowerCase() === 'r' && was[a].toLowerCase() === 'k' && Math.abs(a - b) === 2 && s === (a + b) / 2) o = b > a ? b + 1 : b - 2; if (o >= 0) { const [u, v] = spot(o); q.style.zIndex = 2; q.animate?.([{ transform: `translate(${(u - x) * 100}%, ${(v - y) * 100}%)` }, { transform: 'none' }], { duration: 230, easing: 'ease-out' }); } }
    was = S.b; wasMe = me;
  }
  function ask(l) { // the last row: which one do you want
    pick.hidden = false; pick.innerHTML = `<b>${say('pick')}</b><div>${[5, 4, 3, 2].map(k => { const c = '..nbrq'[k]; return `<button data-k="${k}" aria-label="${say(c)}">${piece(me ? c : c.toUpperCase())}</button>`; }).join('')}</div>`;
    pick.onclick = q => { const b = q.target.closest('[data-k]'); q.stopPropagation(); pick.hidden = true; if (b) { const m = l.find(m => m >> 12 === +b.dataset.k); from = -1; if (m) act(m); } marks(); };
  }
  sq.parentNode.addEventListener('pointerdown', q => {
    if (!S || !mine || S.o || !pick.hidden) return; const r = e.getBoundingClientRect(), x = Math.floor((q.clientX - r.left) / r.width * 8), y = Math.floor((q.clientY - r.top) / r.height * 8); if (x < 0 || x > 7 || y < 0 || y > 7) return; q.preventDefault();
    const s = me === 1 ? 7 - x + y * 8 : x + (7 - y) * 8, l = from >= 0 ? moves.filter(m => (m & 63) === from && (m >> 6 & 63) === s) : []; if (l.length) { if (l.length > 1) ask(l); else { from = -1; act(l[0]); } return; } from = from !== s && my(s) ? s : -1; marks();
  });
  return { el: e, show(s, seat, o = {}) { const other = !S || S.n !== s.n || me !== Math.max(0, seat); S = s; me = Math.max(0, seat); mine = !!o.mine; if (other) { from = -1; pick.hidden = true; } moves = mine && !S.o ? G.legal(S) : []; marks(); if (S.b !== was || wasMe !== me) draw(); }, stop() { e.remove(); } };
}
export function unpaint(b, m) { // what a friend shows of his game, for who looks on: only to look at
  if (!/^[pnbrqkPNBRQK.]{64}[(-h]{2}$/.test(b)) return null; const a = b.charCodeAt(64) - 40, z = b.charCodeAt(65) - 40; const S = { b: b.slice(0, 64), t: m.n & 1, c: 0, e: -1, h: 0, n: m.n, l: a > 63 || z > 63 ? -1 : a + z * 64, d: -1, o: null }; if (S.l >= 0 && S.b[z] !== '.') S.t = S.b[z] === S.b[z].toUpperCase() ? 1 : 0; return S.b.includes('k') && S.b.includes('K') ? S : null;
}

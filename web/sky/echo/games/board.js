// SMALL GAMES: the three with cards and tokens (pairs, four in a row, Last Lantern). All of it is buttons, so it is sharp, light and works with every hand.
//   const B = createBoard(game, body, { X, say, act, notes })     B.draw(table) after every change     B.free() -> true: nothing still moves
import { icon } from '../../icons.js';
import { faceOf } from '../faces.js';
import { nameOf } from '../rules/grow.js';
import { W, H } from './rules/four.js';
import { cardOf, fits, DRAW, ELEMENTS } from './rules/cards.js';

const PIC = { // our own signs of the four elements, and of what the special cards do
  fire: 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 2-3 2-6 1-10Z', water: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Z', leaf: 'M20 3C9 3 4 8 4 14c0 2 .6 3.700 1.500 5L4 21l1.500 1 2-2.300C15 21 21 15 20 3ZM8 16c2-4 5-6 8-8-2 3-4 6-8 8Z', wind: 'M3 8h11a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H3ZM3 11h15a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3ZM3 16h8a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3Z',
  rest: 'M14 2a10 10 0 1 0 8 14A9 9 0 0 1 14 2Z', turn: 'M12 4a8 8 0 0 1 7.700 6H22l-4 5-4-5h2.500A5 5 0 0 0 7.500 9L5 7a8 8 0 0 1 7-3ZM12 20a8 8 0 0 1-7.700-6H2l4-5 4 5H7.500a5 5 0 0 0 9 1L19 17a8 8 0 0 1-7 3Z', gift: 'M3 8h18v4H3ZM4 13h7v8H4ZM13 13h7v8h-7ZM12 8C8 8 6 6 7 4s4-1 5 2c1-3 4-4 5-2s-1 4-5 4Z', rainbow: 'M2 18a10 10 0 0 1 20 0h-3a7 7 0 0 0-14 0ZM7 18a5 5 0 0 1 10 0h-3a2 2 0 0 0-4 0Z',
}, COL = [['#f7894a', '#b93a1c', '#ff9a5c'], ['#5cbbe6', '#1f6796', '#7fd4ff'], ['#87c95d', '#3b7d38', '#a7e87a'], ['#b69be8', '#67489f', '#d0b8ff']], EL = [['Fire', '火'], ['Water', '水'], ['Leaf', '叶'], ['Wind', '风']], SIGN = { rest: ['Rest', '休息'], turn: ['Turn round', '反转'], gift: ['Gift of two', '送两张'], rainbow: ['Rainbow', '彩虹'] };
const pic = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PIC[k]}"/></svg>`;

export function createBoard(game, body, { X, say, act, notes }) {
  const zh = X.lang === 'zh', html = document.createElement('div'); body.append(html); let table = null, hold = 0, drawn = 0, timer = 0, gone = false; const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!gone) f(); }, ms); };
  const ALL = {
    memory: {
      make(s) { html.className = 'mm'; html.innerHTML = s.cards.map((id, i) => `<button data-i="${i}" aria-label="${i + 1}"><span class="mm-in"><span class="mm-back">${icon('paw')}</span><span class="mm-face">${faceOf({ species: id, stage: 0 })}<small>${nameOf({ species: id, stage: 0 }, zh)}</small></span></span></button>`).join(''); try { X.faces?.fill(html); } catch { /* the names are enough */ } },
      draw(s, T) {
        const up = new Set(s.open), l = s.last; const fresh = T.log.length > drawn; if (l && !l.hit && fresh) { up.add(l.a); up.add(l.b); hold = performance.now() + 900; later(() => ALL.memory.draw(table.state, table), 900); }
        if (fresh) { if (l?.hit) { notes.note(3, 0.2); notes.note(5, 0.2); } else notes.tick(); } [...html.children].forEach((e, i) => { const o = s.own[i]; e.classList.toggle('is-up', o >= 0 || up.has(i)); e.classList.toggle('is-mine', o === T.mine); e.classList.toggle('is-his', o >= 0 && o !== T.mine); }); drawn = T.log.length;
      },
      tap(e) { const b = e.target.closest('[data-i]'); if (b) act(+b.dataset.i); },
    },
    four: {
      make() { html.className = 'f4'; html.innerHTML = Array.from({ length: W }, (_, x) => `<button data-x="${x}" aria-label="${x + 1}">${Array.from({ length: H }, (_, r) => `<i data-c="${(H - 1 - r) * W + x}" style="--from:-${(r + 1) * 100}%"></i>`).join('')}</button>`).join(''); },
      draw(s, T) { const line = new Set(s.line || []); if (T.log.length > drawn) notes.note(s.last % W, 0.2, 0.4); for (const e of html.querySelectorAll('i')) { const c = +e.dataset.c, o = s.cells[c], k = o < 0 ? '' : 's' + (o === T.mine ? 0 : 1) + (c === s.last ? ' is-new' : '') + (line.has(c) ? ' is-line' : ''); if (e.className !== k) { e.className = k; e.innerHTML = o < 0 ? '' : `<b>${o === T.mine ? '☀' : '☾'}</b>`; } } drawn = T.log.length; },
      tap(e) { const b = e.target.closest('[data-x]'); if (b) act(+b.dataset.x); },
    },
    cards: {
      card(c, tag, cls = '', more = '') { const k = cardOf(c), q = COL[k.el] || ['#ffb45e', '#8b57c4']; return `<${tag} class="cd-c ${cls}" style="--a:${q[0]};--b:${q[1]}" ${more} aria-label="${k.el < 0 ? SIGN.rainbow[zh ? 1 : 0] : EL[k.el][zh ? 1 : 0] + ' ' + (k.sign ? SIGN[k.sign][zh ? 1 : 0] : k.v)}"><b>${k.sign ? pic(k.sign) : k.v}</b>${k.el < 0 ? '' : pic(ELEMENTS[k.el])}</${tag}>`; },
      make() { html.className = 'cd'; html.innerHTML = `<div class="cd-mid"><button class="cd-c is-back" data-draw>${icon('lantern')}<span>${say('take')}</span></button><div class="cd-pile"></div></div><div class="cd-hand"></div><div class="cd-four" hidden><div><p>${say('choose')}</p>${EL.map((n, i) => `<button data-el="${i}" style="--a:${COL[i][0]};--b:${COL[i][1]}">${pic(ELEMENTS[i])}${n[zh ? 1 : 0]}</button>`).join('')}</div></div>`; },
      draw(s, T) {
        const on = s.turn === T.mine && !s.over, pile = html.querySelector('.cd-pile'), top = s.pile[s.pile.length - 1]; if (T.log.length > drawn) s.last?.card != null ? notes.note(cardOf(s.last.card).v, 0.18) : notes.tick();
        if (pile.dataset.c !== `${top}.${s.el}`) { pile.dataset.c = `${top}.${s.el}`; pile.style.setProperty('--el', COL[s.el][2]); pile.innerHTML = ALL.cards.card(top, 'div'); pile.classList.remove('is-new'); void pile.offsetWidth; pile.classList.add('is-new'); }
        const mine = s.hands[T.mine].slice().sort((a, b) => a - b); html.querySelector('.cd-hand').innerHTML = mine.map(c => ALL.cards.card(c, 'button', on ? fits(s, c) ? 'is-yes' : 'is-no' : '', `data-c="${c}"`)).join(''); html.querySelector('[data-draw]').style.opacity = on ? 1 : 0.6; if (!on) html.querySelector('.cd-four').hidden = true; drawn = T.log.length;
      },
      tap(e) {
        const four = html.querySelector('.cd-four'), el = e.target.closest('[data-el]'); if (el) { four.hidden = true; act((+el.dataset.el + 1) * 100 + ALL.cards.wild); return; } if (e.target === four) { four.hidden = true; return; }
        if (e.target.closest('[data-draw]')) return act(DRAW); const b = e.target.closest('[data-c]'); if (!b || b.tagName !== 'BUTTON') return; const c = +b.dataset.c; if (table.state.turn !== table.mine || !fits(table.state, c)) return; if (c >= 40) { ALL.cards.wild = c; four.hidden = false; } else act(c);
      },
    },
  }, V = ALL[game];
  const tap = e => { if (table && performance.now() >= hold) V.tap(e); }; html.addEventListener('click', tap);
  return { draw(T) { if (table !== T) { table = T; drawn = 0; hold = 0; V.make(T.state); } V.draw(T.state, T); }, free: () => performance.now() >= hold, stop() { gone = true; clearTimeout(timer); html.remove(); } };
}

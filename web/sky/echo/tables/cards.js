// BOARD GAMES: Last Lantern under your finger. Your cards lie below, what fits stands a little higher; tap it and it goes to the pile. Rules: rules/cards.js.
//   const V = createView(host, { say, act(m) })      V.show(S, seat, { mine, names })      V.stop()       (as in chess.js; S as rules.seen() gives it)
import * as G from '../rules/cards.js';
export const rules = G, HIDDEN = true;
const INK = ['#d9503f', '#2f78c4', '#3c9152', '#8659b8'], PALE = ['#ffe2d2', '#d9edff', '#dcf3d6', '#eee0fb']; export const COLOR = ['#f0a034', '#2b7f86', '#c9598a', '#6a8f3a'];
const hand2 = n => String(n).padStart(2, '0');
export const paint = S => { const q = G.seen(S, -1); return `${q.c}${q.left.map(n => String.fromCharCode(40 + Math.min(80, n))).join('')}${hand2(q.p[q.p.length - 1])}${q.e}${q.t}${q.w > 0 ? '+' : '-'}`; };
export const chip = (S, i) => (S.left ? `<b>${S.left[i]}</b>` : '');
const sign = c => G.cardOf(c).sign;
export function note(S, seat, say, names) { // the last thing that happened, in a few words
  if (S.o) return ''; if (S.k >= 0 && S.t === seat) return say('saidfits'); const q = S.a?.[S.a.length - 1]; if (!q) return ''; const n = names(q.s); if (q.d !== undefined) return q.s === seat ? '' : say('saidtake', { n }); const k = sign(q.c), m = q.to !== undefined ? names(q.to) : '';
  const s = k === 'gift' || k === 'storm' ? say('said' + k, { n, m, g: q.g }) : k === 'rest' ? say('saidrest', { n, m }) : k === 'turn' ? say('saidturn', { n }) : k === 'rainbow' ? say('saidelement', { n, e: say(G.ELEMENTS[q.e]) }) : ''; return q.l === 1 && q.s !== seat ? say('saidone', { n }) : s;
}
// ---- our own cards: every element has its colour and its sign, so you can also tell them apart without the colours
const EL = ['<path d="M24 5c2 8 11 12 11 23a11 11 0 0 1-22 0c0-6 3-8 4-13 3 2 4 4 4 7 3-4 4-10 3-17z"/><path class="w" d="M24 25c1 4 5 5 5 10a5 5 0 0 1-10 0c0-4 4-6 5-10z"/>',
  '<path d="M24 5c6 9 12 15 12 23a12 12 0 0 1-24 0c0-8 6-14 12-23z"/><path class="wl" d="M16 29c3-3 5-3 8 0s5 3 8 0M18 35c2-2 4-2 6 0s4 2 6 0"/>',
  '<path d="M38 8c2 17-5 30-21 29-7-.5-9-8-5-14C17 14 27 12 38 8z"/><path class="wl" d="M10 41c5-10 12-17 20-22M20 29l1-7M25 24l8 0"/>',
  '<path class="l" d="M7 18h22a6 6 0 1 0-6-6M7 25h30a6 6 0 1 1-6 6M7 32h15a5 5 0 1 1-5 5"/>'];
const SIGN = { rest: '<path d="M32 30A14 14 0 1 1 22 9a11 11 0 0 0 10 21z"/><path class="l" d="M31 9h8l-8 9h8"/>', turn: '<path class="l" d="M10 20a15 15 0 0 1 27-4M38 28a15 15 0 0 1-27 4"/><path d="M40 7v12H28zM8 41V29h12z"/>', gift: '<path d="M8 20h32v7H8zM11 29h26v13H11z"/><path class="wl" d="M24 20v22"/><path class="l" d="M24 19c-4-9-13-9-12-4 0 4 7 4 12 4zm0 0c4-9 13-9 12-4 0 4-7 4-12 4z"/>',
  rainbow: '<path class="a" d="M6 36a18 18 0 0 1 36 0"/><path class="b" d="M11 36a13 13 0 0 1 26 0"/><path class="c" d="M16 36a8 8 0 0 1 16 0"/><path class="d" d="M20.500 36a3.500 3.500 0 0 1 7 0"/>', storm: '<path d="M13 27a8 8 0 0 1 1-16 11 11 0 0 1 20 2 7 7 0 0 1 1 14z"/><path class="y" d="M26 22l-9 12h6l-3 10 11-14h-6l4-8z"/>' };
const svg = (b, cls = '') => `<svg viewBox="0 0 48 48" class="${cls}" aria-hidden="true">${b}</svg>`;
export function face(c, e) { // e: the element a rainbow was given
  const k = G.cardOf(c), i = k.el >= 0 ? k.el : e ?? -1, num = +k.sign > 0, corner = num ? k.sign : svg(SIGN[k.sign]);
  return `<div class="bt-c ${k.el < 0 ? 'is-any' : ''}" style="--ink:${i < 0 ? '#34454a' : INK[i]};--pale:${i < 0 ? '#fff6df' : PALE[i]}"><i>${corner}</i><div>${num ? `${svg(EL[k.el])}<b>${k.sign}</b>` : svg(SIGN[k.sign], 'is-big') + (i >= 0 ? svg(EL[i], 'is-el') : '')}</div><u>${corner}</u></div>`;
}
const BACK = `<div class="bt-c is-back">${svg('<path class="l" d="M19 7h10M24 7v5M16 15q8-5 16 0v17q-8 5-16 0zM24 35v7"/><path d="M24 17c1 4 5 6 5 10a5 5 0 0 1-10 0c0-4 4-6 5-10z"/>')}</div>`;

export function createView(host, { say, act }) {
  const e = document.createElement('div'); e.className = 'bt-cards'; e.innerHTML = `<div class="bt-mid"><button class="bt-deck" aria-label="${say('takecard')}">${BACK}<s></s></button><div class="bt-pile"></div><div class="bt-el"></div></div><button class="bt-keep" hidden>${say('keepcard')}</button><div class="bt-hand"></div><div class="bt-pick" hidden></div>`; host.append(e);
  const q = k => e.querySelector(k), deck = q('.bt-deck'), pile = q('.bt-pile'), el = q('.bt-el'), keep = q('.bt-keep'), hand = q('.bt-hand'), pick = q('.bt-pick'); let S = null, me = 0, mine = false, can = [], last = -1, line = [], timer = 0, sent = -1;
  const lay = (c, el_, from) => { const d = document.createElement('div'); d.innerHTML = face(c, G.cardOf(c).el < 0 ? el_ : undefined); d.style.rotate = `${(c * 37) % 17 - 8}deg`; pile.append(d); while (pile.children.length > 3) pile.firstChild.remove(); const p = { me: 'translate(0, 130%) scale(1.05)', other: 'translate(-190%, -40%) scale(.5)' }[from]; if (p) d.animate?.([{ transform: p, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); };
  const element = i => { el.innerHTML = i >= 0 ? svg(EL[i]) : ''; el.style.cssText = i >= 0 ? `--ink:${INK[i]};--pale:${PALE[i]}` : ''; };
  function cards() { // in rows, so that every card stays wide enough for a finger; sorted by element
    const l = S.hand.slice().sort((a, b) => a - b), n = l.length, rows = n > 16 ? 3 : n > 7 ? 2 : 1, per = Math.ceil(n / rows); hand.className = `bt-hand is-${rows}`; hand.innerHTML = '';
    l.forEach((c, i) => { const r = Math.floor(i / per), k = i % per, m = Math.min(per, n - r * per), w = Math.min(15.500, m > 1 ? 79 / (m - 1) : 15), b = document.createElement('button'); b.className = mine ? (can.some(m => m % 100 === c && m < G.DRAW) ? 'is-ok' : 'is-no') : ''; if (S.k === c) b.classList.add('is-new'); b.dataset.c = c; b.style.cssText = `left:${50 + (k - (m - 1) / 2) * w}%;--r:${r};z-index:${i + 1}`; b.innerHTML = face(c); hand.append(b); });
    deck.classList.toggle('is-ok', mine && can.includes(G.DRAW) && can.length === 1); deck.disabled = !(mine && can.includes(G.DRAW)); deck.querySelector('s').textContent = S.deck ?? ''; keep.hidden = !(mine && can.includes(G.KEEP));
  }
  const step = () => { clearTimeout(timer); const a = line.shift(); if (a) { if (a.c !== undefined) { lay(a.c, a.e, a.s === me ? 'me' : 'other'); element(a.e); } timer = setTimeout(step, a.c !== undefined ? 620 : 320); return; } timer = 0; ready(); };
  function ready() { if (!S) return; const t = S.p[S.p.length - 1]; if (pile.dataset.t !== String(t) && !pile.children.length) lay(t, S.e); pile.dataset.t = t; element(S.e); can = mine ? G.legal(S, me) : []; cards(); }
  const go = m => { if (sent === S.n) return; sent = S.n; can = []; act(m); };
  hand.addEventListener('click', v => { const b = v.target.closest('[data-c]'); if (!b || !mine || timer) return; const c = +b.dataset.c, l = can.filter(m => m % 100 === c && m < G.DRAW); if (!l.length) { b.animate?.([{ transform: 'translateX(-50%)' }, { transform: 'translateX(calc(-50% - 4px))' }, { transform: 'translateX(calc(-50% + 4px))' }, { transform: 'translateX(-50%)' }], { duration: 180 }); return; } if (c < 88) { b.style.visibility = 'hidden'; return go(c); }
    pick.hidden = false; pick.innerHTML = `<b>${say('choose')}</b><div>${G.ELEMENTS.map((n, i) => `<button data-m="${(i + 1) * 100 + c}" style="--ink:${INK[i]};--pale:${PALE[i]}" aria-label="${say(n)}">${svg(EL[i])}</button>`).join('')}</div>`; });
  pick.addEventListener('click', v => { const b = v.target.closest('[data-m]'); pick.hidden = true; if (b) go(+b.dataset.m); });
  deck.addEventListener('click', () => { if (mine && !timer && can.includes(G.DRAW)) go(G.DRAW); }); keep.addEventListener('click', () => { if (mine && !timer && can.includes(G.KEEP)) go(G.KEEP); });
  return { el: e, get busy() { return !!timer; }, stop() { clearTimeout(timer); e.remove(); }, show(s, seat, o = {}) {
    const again = !S || s.n < last, grew = s.n > last; S = s; me = seat; mine = !!o.mine && !s.o; if (!mine || grew) pick.hidden = true; if (again) { clearTimeout(timer); timer = 0; line = []; pile.innerHTML = ''; sent = -1; } else if (grew) line.push(...(s.a || []).filter(q => q.n > last)); if (sent !== s.n) sent = -1; last = s.n;
    if (s.a && !s.a.length && !again && grew) { pile.innerHTML = ''; } if (!timer) step(); else cards();
  } };
}
export function unpaint(b, m) {
  const c = +b[0]; if (!(c >= 2 && c <= 4) || !new RegExp(`^${c}[(-x]{${c}}\\d\\d[0-3][0-3][+-]$`).test(b)) return null; const t = +b.slice(1 + c, 3 + c); if (t > 95) return null;
  return { c, me: -1, hand: [], left: [...b.slice(1, 1 + c)].map(q => q.charCodeAt(0) - 40), deck: '', p: [t], e: +b[3 + c], t: +b[4 + c] % c, w: b[5 + c] === '+' ? 1 : -1, n: m.n, k: -1, a: [], o: null };
}

// BOARD GAMES: The Missing Moon Lamp under your finger. One page with everybody, every place and every thing: it is your notebook and your question at once. What you have seen crosses itself out; when it is
// not your turn a tap puts your own question mark. Rules: rules/moon.js.
//   const V = createView(host, { say, act(m) })      V.show(S, seat, { mine, names })      V.stop()       (as in chess.js; S as rules.seen() gives it)
import * as G from '../rules/moon.js';
export const rules = G, HIDDEN = true, COLOR = ['#f0a034', '#2b7f86', '#c9598a', '#6a8f3a', '#7a63b8'];
const ch = n => String.fromCharCode(65 + n);
export const paint = S => { const e = S.l[S.l.length - 1]; return `${S.c}${S.t}${S.k}${S.at.map(a => (a < 0 ? '-' : ch(a))).join('')}${S.f.join('')}${e ? e.q.map(ch).join('') + e.s + (e.by < 0 ? '-' : e.by) : ''}`; };
export const chip = (S, i) => (S.f[i] ? '<b>✕</b>' : '');
export const note = (S, seat, say) => (S.o || S.t !== seat ? '' : say(S.k ? 'moonnext' : 'moonpick'));
export const told = (S, say) => (S.x ? say('moontruth', { a: say(G.CARDS[S.x[0]]), b: say(G.CARDS[S.x[1]]).toLowerCase(), c: say(G.CARDS[S.x[2]]).toLowerCase() }) : '');
// ---- our own pictures. People: a head with what you know them by; d: the dark line, s: skin, and a colour of their own
const face = (skin, a, b) => `<path d="M10 46c1-9 7-12 14-12s13 3 14 12z" fill="${a}"/><circle cx="24" cy="23" r="10.500" fill="${skin}"/><g fill="#2a3436"><circle cx="20" cy="24" r="1.400"/><circle cx="28" cy="24" r="1.400"/></g><path d="M20.500 28.500q3.500 2.500 7 0" stroke="#2a3436" stroke-width="1.500" fill="none" stroke-linecap="round"/>${b}`;
const ART = {
  marlo: face('#e8b98f', '#b5502f', '<path d="M12 18q12-5 24 0l-3-4V6H15v8z" fill="#3b4a63"/><path d="M15 12h18" stroke="#f2c14e" stroke-width="3"/><path d="M19 32q5 4 10 0" stroke="#8a5a34" stroke-width="3" fill="none"/>'),
  ginger: face('#d99c6c', '#e9e2cf', '<path d="M13 24c-2-12 24-12 22 0 1-4 1-8-2-10H15c-3 2-3 6-2 10z" fill="#c8612b"/><path d="M14 14c-5-9 5-11 6-8 2-5 10-4 9 1 5-2 9 3 5 7z" fill="#fffaf0" stroke="#d8cdb2"/>'),
  tansy: face('#9c6a47', '#1f4f7a', '<path d="M12 18c4-4 20-4 24 0l3-6c-5-6-25-6-30 0z" fill="#f4f0e2"/><path d="M12 18q12-5 24 0" stroke="#1f4f7a" stroke-width="3.500" fill="none"/><circle cx="24" cy="11.500" r="2.400" fill="#e3a42c"/>'),
  moth: face('#f0cfae', '#6a5a91', '<path d="M13 22c-1-12 23-12 22 0-4-5-18-5-22 0z" fill="#d9d4cf"/><g fill="none" stroke="#6a5a91" stroke-width="1.800"><circle cx="19.500" cy="24" r="4"/><circle cx="28.500" cy="24" r="4"/><path d="M20 12q-3-7-8-7M28 12q3-7 8-7"/></g>'),
  basalt: face('#c68d64', '#5e6a6e', '<path d="M14 25c0 14 20 14 20 0 0 4-4 4-10 4s-10 0-10-4z" fill="#4b4440"/><path d="M13 19c2-9 20-9 22 0z" fill="#8a9699"/><path d="M12 19h24" stroke="#5e6a6e" stroke-width="2.500"/>'),
  fennel: face('#e3b088', '#4b8a4e', '<path d="M6 19q18-7 36 0-5-4-9-4-2-9-9-9t-9 9q-4 0-9 4z" fill="#e0bc66"/><path d="M15 15q9-3 18 0" stroke="#4b8a4e" stroke-width="2.500" fill="none"/><circle cx="33" cy="12" r="3" fill="#e57b9a"/>'),
  tearoom: '<path d="M11 20h22v9a10 10 0 0 1-22 0z" fill="#5f9ea0"/><path d="M33 22c8-1 8 9-1 9" fill="none" stroke="#5f9ea0" stroke-width="3"/><path d="M7 42h30" stroke="#8a5a34" stroke-width="3.500" stroke-linecap="round"/><path d="M17 15q-3-4 0-8M25 15q-3-4 0-8" stroke="#9fb7b4" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
  noodles: '<path d="M6 23h36c0 10-7 18-18 18S6 33 6 23z" fill="#c9503c"/><path d="M10 23q3-8 7-2 3-8 7-1 4-7 7 1 4-5 7 2z" fill="#f4d58a"/><path d="M28 20L41 5M32 20L44 8" stroke="#7a4a26" stroke-width="2.500" stroke-linecap="round"/>',
  boathouse: '<path d="M6 31h36l-6 9H13z" fill="#a8693a"/><path d="M23 7v22H10z" fill="#fff4d8" stroke="#c9b27e"/><path d="M26 11v18h11z" fill="#e58b5b"/><path d="M4 44q5-4 10 0t10 0 10 0 10 0" stroke="#4f9fc4" stroke-width="2.800" fill="none"/>',
  startower: '<path d="M16 43l3-22h10l3 22z" fill="#8b93b5"/><path d="M14 21h20L24 9z" fill="#3f4a86"/><path d="M21 43v-8h6v8z" fill="#2c3352"/><path d="M38 5l1.500 4 4 .3-3 2.700 1 4-3.500-2.200L34.500 16l1-4-3-2.700 4-.3z" fill="#f2c14e"/>',
  scrolls: '<path d="M11 10h24v28H11z" fill="#f8ecc9"/><path d="M8 6h30v6H8zM8 36h30v6H8z" fill="#a5532f"/><path d="M16 18h14M16 24h14M16 30h9" stroke="#8a7a55" stroke-width="2.200" stroke-linecap="round"/>',
  moongarden: '<path d="M24 4a15 15 0 1 1 0 30 15 15 0 0 1 0-30z" fill="#dfe9ee"/><path d="M31 6a13 13 0 1 0 6 20A13 13 0 0 1 31 6z" fill="#8fb3c9"/><path d="M5 43c4-10 9-10 12 0 3-13 9-13 12 0 3-9 9-9 13 0z" fill="#4b8a4e"/>',
  bathhouse: '<path d="M6 25h36l-3 17H9z" fill="#b98a58"/><path d="M6 25h36M8 33h32" stroke="#7a5430" stroke-width="2.200"/><path d="M8 25q4-5 8 0t8 0 8 0 8 0" fill="#7cc3d6"/><path d="M16 16q-4-4 0-10M25 16q-4-4 0-10M34 16q-4-4 0-10" stroke="#a8c5c9" stroke-width="2.800" fill="none" stroke-linecap="round"/>',
  rod: '<path d="M8 43L36 6" stroke="#8a5a34" stroke-width="3.500" stroke-linecap="round"/><path d="M36 6q6 12 2 24" stroke="#5f7276" stroke-width="1.600" fill="none"/><path d="M38 30v5a3.500 3.500 0 1 1-6 0" stroke="#3b4a4e" stroke-width="2.400" fill="none"/><circle cx="17" cy="33" r="4" fill="#c9503c"/>',
  umbrella: '<path d="M5 24C7 2 41 2 43 24q-5-4-9.500 0-5-4-9.500 0-5-4-9.500 0Q10 20 5 24z" fill="#d9503f"/><path d="M24 7Q17 14 14.500 24M24 7q7 7 9.500 17" stroke="#f6d9a8" stroke-width="1.600" fill="none"/><path d="M24 22v18a4 4 0 0 0 8 0" stroke="#7a4a26" stroke-width="3" fill="none" stroke-linecap="round"/>',
  kite: '<path d="M27 3l14 15-17 15L11 13z" fill="#3e93c4"/><path d="M27 3l-3 30M11 13l30 5" stroke="#e9f4fa" stroke-width="1.800"/><path d="M24 33q-8 2-5 6t-8 6" stroke="#8659b8" stroke-width="2.400" fill="none"/><path d="M17 34l6 5M12 40l7 3" stroke="#e3a42c" stroke-width="3"/>',
  ladder: '<path d="M14 44L18 4M34 44L30 4" stroke="#a8743c" stroke-width="3.600" stroke-linecap="round"/><path d="M17 12h14M16 20h16M15 28h18M14 36h20" stroke="#c9974f" stroke-width="3"/>',
  ladle: '<path d="M30 25L38 5q5-1 4 4" stroke="#7d8b90" stroke-width="3.600" fill="none" stroke-linecap="round"/><path d="M6 25h27c0 10-5 17-13.500 17S6 35 6 25z" fill="#98a7ac"/><path d="M9 25h21q-2 5-10.500 5T9 25z" fill="#e8a552"/>',
  broom: '<path d="M37 5L23 26" stroke="#8a5a34" stroke-width="3.600" stroke-linecap="round"/><path d="M19 23l9 6c-3 8-9 14-19 15 0-9 4-16 10-21z" fill="#eadcb8"/><path d="M18 23l11 7" stroke="#c9503c" stroke-width="3.500"/><path d="M13 41q5-5 8-11M18 41q4-4 6-9" stroke="#b9a473" stroke-width="1.600" fill="none"/>',
};
const pic = c => `<svg viewBox="0 0 48 48" aria-hidden="true">${ART[G.CARDS[c]]}</svg>`, esc = s => String(s).replace(/[&<>"]/g, q => `&#${q.charCodeAt(0)};`);

export function createView(host, { say, act }) {
  const e = document.createElement('div'); e.className = 'bt-moon'; e.innerHTML = `<button class="bt-said" aria-label="${say('moonlist')}"></button>${G.ROW.map(([a, b], i) => `<div class="bt-row7" style="--n:${b - a}" role="group" aria-label="${say(['moonwho', 'moonwhere', 'moonwhat'][i])}">${Array.from({ length: b - a }, (_, k) => `<button data-c="${a + k}">${pic(a + k)}<span>${say(G.CARDS[a + k])}</span><em></em></button>`).join('')}</div>`).join('')}<div class="bt-do"><button data-ask></button><button data-end>${say('moonend')}</button><button data-say class="is-soft"></button></div><div class="bt-all" hidden></div>`; host.append(e);
  const q = k => e.querySelector(k), said = q('.bt-said'), all = q('.bt-all'), ask = q('[data-ask]'), end = q('[data-end]'), know = q('[data-say]'), tiles = [...e.querySelectorAll('[data-c]')]; let S = null, me = 0, mine = false, names = String, pick = [-1, -1, -1], sure = false, marks = new Set(), line = [], timer = 0, done = -1, sent = -1, hot = -1;
  const dot = s => `<u style="background:${COLOR[s]}"></u>`, three = a => `<span class="bt-three">${a.map(pic).join('')}</span>`, name = s => esc(names(s));
  const how = a => (a.w ? say(S.o?.why === 'found' && S.o.win === a.s ? (a.s === me ? 'moonyou' : 'moonright') : a.s === me ? 'moonnot' : 'moonwrong', { n: names(a.s) }) : a.by < 0 ? say('moonnone') : a.c >= 0 ? (a.s === me ? say('moonshown', { n: names(a.by), c: say(G.CARDS[a.c]) }) : say('moonshow', { n: names(a.s), c: say(G.CARDS[a.c]) })) : say('moonother', { n: names(a.by) }));
  const words = a => `${dot(a.s)}<b>${name(a.s)}</b>${three(a.q)}<small>${esc(how(a))}</small>`;
  function tell(a) { said.innerHTML = a ? words(a) : `<small>${esc(say('moonstory'))}</small>`; hot = a && !a.w ? a.c : -1; if (a) said.animate?.([{ opacity: .3, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }], { duration: 220 }); paintAll(); }
  const step = () => { clearTimeout(timer); timer = 0; const a = line.shift(); if (!a) return paintAll(); tell(a); if (line.length || a.s !== me) timer = setTimeout(step, line.length ? 1700 : 900); };
  function paintAll() {
    if (!S) return; const ready = mine && !timer, seen = new Map(); for (const a of S.l) if (a.c >= 0 && a.s === me) seen.set(a.c, a.by); if (!S.k && !sure && pick[1] >= 0 && pick[1] === S.at[me]) pick[1] = -1;
    for (const b of tiles) { const c = +b.dataset.c, own = S.hand.includes(c), open = S.b.includes(c), by = seen.get(c), no = own || open || by !== undefined, stay = ready && !S.k && !sure && c === S.at[me]; b.className = `${no ? 'is-no' : ''} ${own ? 'is-own' : ''} ${pick.includes(c) && mine ? 'is-sel' : ''} ${c === hot ? 'is-hot' : ''} ${stay ? 'is-stay' : ''} ${S.x?.includes(c) ? 'is-true' : ''}`; b.querySelector('em').innerHTML = own ? say('moonmine') : open ? '–' : by !== undefined ? dot(by) : marks.has(c) ? '?' : ''; }
    const full = pick.every(c => c >= 0), over = !!S.o; ask.hidden = over || !ready || S.k === 1 && !sure; ask.disabled = !full; ask.textContent = say(sure ? 'moonsay' : 'moonask'); end.hidden = over || !ready || S.k !== 1 || sure; know.hidden = over || !ready; know.textContent = say(sure ? 'moonback' : 'moonknow'); e.classList.toggle('is-sure', sure && ready); if (!all.hidden) list();
  }
  const list = () => { all.innerHTML = `<h3>${say('moonlist')}</h3>${S.l.slice().reverse().map(a => `<p>${words(a)}</p>`).join('') || `<p><small>${esc(say('moonstory'))}</small></p>`}`; };
  const go = m => { if (sent === S.n) return; sent = S.n; sure = false; act(m); };
  e.addEventListener('click', v => {
    if (!S) return; const k = s => v.target.closest(s); if (k('.bt-all')) { all.hidden = true; return; } if (k('.bt-said')) { all.hidden = false; list(); return; } const b = k('[data-c]');
    if (b) { const c = +b.dataset.c, i = G.KIND(c); if (mine && !timer && (S.k === 0 || sure)) { if (!sure && c === S.at[me]) { said.innerHTML = `<small>${esc(say('moonstay'))}</small>`; return; } pick[i] = pick[i] === c ? -1 : c; } else if (!S.o) { if (marks.has(c)) marks.delete(c); else marks.add(c); } paintAll(); return; }
    if (!mine || timer) return; if (k('[data-end]')) go(G.END); else if (k('[data-say]')) { sure = !sure; paintAll(); } else if (k('[data-ask]') && pick.every(c => c >= 0)) go((sure ? G.SAY : 0) + G.pack(pick));
  });
  return { el: e, get busy() { return !!timer; }, stop() { clearTimeout(timer); e.remove(); }, show(s, seat, o = {}) {
    const again = !S || s.n < S.n; S = s; me = seat; mine = !!o.mine && !s.o; names = o.names || String; if (sent !== s.n) sent = -1; if (!mine) sure = false;
    if (again) { clearTimeout(timer); timer = 0; line = []; marks = new Set(); pick = [-1, -1, -1]; sure = false; const a = S.l[S.l.length - 1]; done = s.n; tell(a); return; }
    if (s.n > done) { line.push(...s.l.filter(a => a.n > done), ...(s.w && s.w.n > done ? [{ ...s.w, w: true }] : [])); line.sort((a, b) => a.n - b.n); done = s.n; if (!timer && line.length) return step(); } paintAll();
  } };
}
export function unpaint(b, m) {
  const c = +b[0]; if (!(c >= 2 && c <= 5) || !new RegExp(`^${c}[0-4][01][-A-S]{${c}}[01]{${c}}([A-F][G-M][N-S][0-4][-0-4])?$`).test(b)) return null; const e = b.slice(3 + 2 * c), lt = s => s.charCodeAt(0) - 65, s = +e[3], by = e[4] === '-' ? -1 : +e[4]; if (+b[1] >= c || e && (s >= c || by >= c)) return null;
  return { c, me: -1, hand: [], left: Array(c).fill(Math.floor(16 / c)), b: [], t: +b[1], k: +b[2], n: m.n, f: [...b.slice(3 + c, 3 + 2 * c)].map(Number), at: [...b.slice(3, 3 + c)].map(q => (q === '-' ? -1 : lt(q))), l: e ? [{ n: m.n, s, q: [lt(e[0]), lt(e[1]), lt(e[2])], by, c: by < 0 ? -1 : -2 }] : [], w: null, o: null };
}

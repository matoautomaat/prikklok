// WOLKENTUIN: a small puzzle, in the hand (rules: rules/habitat.js, "the puzzles"). A low sheet over the world, no other screen: who asks it
// stays in sight. One line says what to do; a mistake costs nothing; the cross puts it away and you can come back whenever you like.
//   openPuzzle({ root, t, game, name, sound(name, o), done(answer), closed() }) -> { close() }
import { ASKS, beside, solved } from './rules/habitat.js';
const line = (d, more = '') => `<path d="${d}" ${more}/>`, dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const SIGNS = [ // leaf, drop, sun, moon, star, paw, cloud, wave
  line('M16 27C6 21 6 11 16 4c10 7 10 17 0 23Z') + line('M16 27V12', 'stroke="#0005"'), line('M16 4c6 8 9 12 9 16a9 9 0 0 1-18 0c0-4 3-8 9-16Z'),
  dot(16, 16, 6.5) + line('M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3', 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"'),
  line('M21 4a12.5 12.5 0 1 0 7 17A11 11 0 0 1 21 4Z'), line('M16 3l3.9 8.6 9.3 1-7 6.3 2 9.200L16 23.4 7.8 28.100l2-9.2-7-6.3 9.3-1Z'),
  dot(16, 21, 6) + dot(7.5, 13.5, 3) + dot(13, 8, 3) + dot(19.5, 8, 3) + dot(25, 13.5, 3), line('M9 25a6 6 0 0 1-.5-12A8 8 0 0 1 23.5 12 6.5 6.5 0 0 1 23 25Z'),
  line('M3 13c4-6 8-6 13 0s9 6 13 0M3 22c4-6 8-6 13 0s9 6 13 0', 'fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"'),
];
const HUE = ['#2f8f5b', '#2f7fc0', '#d48a12', '#6d5bb5', '#c9583f', '#8a5a34', '#4f7f94', '#1f8f8c'], TONE = ['#fff6dd', '#bfe3f2', '#f5c1ad'];
const sign = (k, tone = 0) => `<i class="pz-s" style="--c:${HUE[k]};--b:${TONE[tone]}"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${SIGNS[k]}</svg></i>`;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

export function openPuzzle({ root, t, game: g, name, won = ['Solved!', '解开了！'], sound = () => {}, done, closed = () => {} }) {
  const doc = root.ownerDocument, el = doc.createElement('div'), timers = new Set(); let over = false, round = 0, answer = [], open = null;
  if (!doc.querySelector('link[data-pz]')) { const l = doc.createElement('link'); l.rel = 'stylesheet'; l.dataset.pz = ''; l.href = new URL('./puzzle.css', import.meta.url); doc.head.append(l); }
  el.className = 'pz'; el.setAttribute('role', 'dialog'); el.innerHTML = `<header><b>${esc(name)}</b><p>${esc(t.of(ASKS[g.kind]))}</p><button type="button" class="pz-x" aria-label="${esc(t.of(['Close', '关闭']))}">✕</button></header><div class="pz-in"></div><p class="pz-say" aria-live="polite"></p>`;
  const box = el.querySelector('.pz-in'), told = el.querySelector('.pz-say'), later = (ms, f) => { const id = setTimeout(() => { timers.delete(id); if (!over) f(); }, ms); timers.add(id); };
  const say = q => { told.textContent = q ? t.of(q) : ''; };
  function close() { if (over) return; over = true; for (const id of timers) clearTimeout(id); el.remove(); root.classList.remove('pz-on'); closed(); }
  function end() { if (!solved(g, answer)) return false; el.classList.add('is-done'); say(won); sound('gem', { vol: .5 }); later(900, finish); return true; }
  function finish() { if (over) return; done(answer); close(); } // first the answer, then away: who waits for it hears that it was solved
  const miss = q => { sound('tap', { vol: .5, pitch: .7 }); el.classList.remove('is-no'); void el.offsetWidth; el.classList.add('is-no'); say(q); };

  function rounds() {
    const q = g.rounds[round], dots = g.rounds.map((_, i) => `<u class="${i < round ? 'ok' : i === round ? 'on' : ''}"></u>`).join(''), riddle = g.kind === 'riddle';
    box.innerHTML = `<div class="pz-dots">${dots}</div>` + (riddle ? `<p class="pz-ask">${esc(t.of(q.ask))}</p>` : `<div class="pz-row">${q.row.map(s => sign(s.sign, s.tone)).join('')}<i class="pz-s is-ask">?</i></div>`)
      + `<div class="pz-pick ${riddle ? 'is-words' : ''}">${q.options.map((o, i) => `<button type="button" data-i="${i}">${riddle ? esc(t.of(o)) : sign(o.sign, o.tone)}</button>`).join('')}</div>`;
  }
  function pick(i, b) {
    if (open) return; if (i !== g.rounds[round].right) { b.disabled = true; round = 0; answer = []; open = true; miss(['Not that one. Start again.', '不对，从头再来。']); return later(1100, () => { open = null; say(); rounds(); }); }
    answer.push(i); b.classList.add('ok'); sound('note', { n: round * 2, vol: .6 }); open = true; if (end()) return; later(420, () => { open = null; round++; say(); rounds(); });
  }
  function stones() { const got = new Set(answer.flat()); box.innerHTML = `<div class="pz-grid is-${g.stones.length}">${g.stones.map((s, i) => `<button type="button" data-i="${i}" class="pz-stone ${got.has(i) ? 'up ok' : ''}">${sign(s)}</button>`).join('')}</div>`; }
  function turn(i, b) {
    if (b.classList.contains('up') || open?.wait) return; b.classList.add('up'); sound('tap', { vol: .5 }); if (!open) { open = { i, b }; return; }
    const a = open; if (g.stones[a.i] === g.stones[i]) { answer.push([a.i, i]); a.b.classList.add('ok'); b.classList.add('ok'); open = null; sound('note', { n: answer.length, vol: .6 }); end(); return; }
    open = { wait: true }; later(750, () => { a.b.classList.remove('up'); b.classList.remove('up'); open = null; });
  }
  function field() { box.innerHTML = `<div class="pz-field" style="--w:${g.w}">${Array.from({ length: g.w * g.h }, (_, c) => (g.stones.includes(c) ? `<button type="button" data-i="${c}">${c === g.start ? sign(5) : ''}</button>` : '<span></span>')).join('')}</div><button type="button" class="pz-again">${esc(t.of(['Start again', '重新开始']))}</button>`; answer = [g.start]; walked(); }
  function walked() { const last = answer[answer.length - 1]; for (const b of box.querySelectorAll('[data-i]')) { const c = +b.dataset.i, k = answer.indexOf(c); b.classList.toggle('ok', k >= 0); b.classList.toggle('at', c === last); b.classList.toggle('may', k < 0 && beside(last, g.w, g.h).includes(c)); } }
  function step(c) {
    const k = answer.indexOf(c), last = answer[answer.length - 1]; if (c === last || open) return;
    if (k >= 0) { answer.length = k + 1; say(); sound('tap', { vol: .4 }); return walked(); } // back over your own way: no need to begin again
    if (!beside(last, g.w, g.h).includes(c)) return; answer.push(c); sound('note', { n: answer.length % 8, vol: .45 }); walked(); if (end()) { open = true; return; }
    if (!beside(c, g.w, g.h).some(q => g.stones.includes(q) && !answer.includes(q))) miss(['No way on. Tap a stone further back.', '走不通了，点前面的石头退回去。']); else say();
  }
  // a finger that slides over the field walks too
  el.addEventListener('pointermove', e => { if (g.kind !== 'path' || !e.buttons && e.pointerType === 'mouse') return; const b = doc.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pz-field [data-i]'); if (b && !answer.includes(+b.dataset.i)) step(+b.dataset.i); });
  el.addEventListener('click', e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b || over) return; if (b.classList.contains('pz-x')) return el.classList.contains('is-done') ? finish() : close(); if (el.classList.contains('is-done')) return; if (b.classList.contains('pz-again')) { say(); return field(); }
    const i = +b.dataset.i; if (g.rounds) pick(i, b); else if (g.kind === 'match') turn(i, b); else step(i);
  });
  for (const k of ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'wheel']) el.addEventListener(k, e => e.stopPropagation(), { passive: true });
  if (g.rounds) rounds(); else if (g.kind === 'match') stones(); else field();
  root.classList.add('pz-on'); root.append(el); return { close, el };
}

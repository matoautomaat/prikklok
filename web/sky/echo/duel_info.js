// ECHO ISLES: the small card that tells what an ability does. Everything on it is worked out from the data of the move
// (rules/moves.js), so a new move explains itself: write the line there and the card is ready, in the fight and in the book.
//
//   infoOf(id, t, { p, style, left }) -> { name, fam, color, sign, text, strength, lines, now }     only words and numbers, for the card and the tests
//       p: F.preview(id, style) in a fight: then it also says how it works on who stands there now. left: breaths left
//   const info = createInfo({ host, t, say, about })
//       about(id) -> { p, style, left }      asked again each time it opens
//   info.show(button, id, pin = true)  close()  open: the id  pinned: true = it stays until the next tap
//   chipsOf(list, t)  -> a row of abilities to tap, for the book. host then opens the card by itself (data-info)
import { FAMILIES } from './rules/species.js';
import { STATUSES, STYLES } from './rules/field.js';
import { MOVES } from './rules/moves.js';
import { SIGNS as GREAT } from './rules/giants.js';
import { SIGNS } from './duel_signs.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), pct = k => Math.round(k * 100);
const PLAIN = '#cdbb8c', STEPS = [1, 35, 55, 70, 88]; // the five drops of strength

// one line for each effect of a move; the names are those of the rules
const SAYS = {
  status: (v, t, f) => { const S = STATUSES[v]; return t((f.chance ?? 1) >= 1 ? 'duel.i.status1' : 'duel.i.status', { k: pct(f.chance ?? 1), n: t.of(S.name), s: t.of(S.text) }); }, chance: null,
  hits: (v, t) => t('duel.i.hits', { n: v }), push: (v, t) => t('duel.i.push'), drain: (v, t) => t('duel.i.drain', { k: pct(v) }), heal: (v, t) => t('duel.i.heal', { k: pct(v) }), shield: (v, t) => t('duel.i.shield', { k: pct(v) }),
  healAll: (v, t) => t('duel.i.healAll', { k: pct(v) }), free: (v, t) => t('duel.i.free'), guard: (v, t) => t('duel.i.guard', { k: pct(1 - v) }), thorns: (v, t) => t('duel.i.thorns', { k: pct(v) }), dodge: (v, t) => t('duel.i.dodge'),
  up: (v, t) => t('duel.i.up', { n: t('duel.' + v) }), down: (v, t) => t('duel.i.down', { n: t('duel.' + v) }), breath: (v, t) => t('duel.i.breath', { n: v }),
  combo: ([s, k], t) => t('duel.i.combo', { k: String(k).replace('.', t.lang === 'zh' ? '.' : ','), n: t.of(STATUSES[s].name) }), last: (v, t) => t('duel.i.last'), pierce: (v, t) => t('duel.i.pierce'), counter: (v, t) => t('duel.i.counter'), swift: (v, t) => t('duel.i.swift'),
};
export const KNOWN = Object.keys(SAYS);

export function infoOf(id, t, { p = null, style = 'normal', left = null } = {}) {
  const M = MOVES[id]; if (!M) return null; const f = M.effect || {}, F = FAMILIES[M.family], S = STYLES[style] || STYLES.normal, w = M.wait * S.wait, power = M.power * S.power, now = [];
  const lines = Object.keys(f).map(k => SAYS[k]?.(f[k], t, f)).filter(Boolean); if (M.great) lines.push(t.of(GREAT[M.great].text));
  const strength = power > 0 ? STEPS.filter(q => power >= q).length : 0, weakTo = M.family && Object.keys(FAMILIES).find(k => FAMILIES[k].beats === M.family), hit = p && p.hit != null && M.power ? pct(p.hit) : 100;
  if (p && M.power > 0 && p.hi > 0) now.push({ k: p.eff > 0 ? 'good' : p.eff < 0 ? 'bad' : 'even', s: t(p.eff > 0 ? 'duel.i.good' : p.eff < 0 ? 'duel.i.bad' : 'duel.i.even') + ' ' + t('duel.i.takes', { a: Math.max(1, Math.round(p.lo)), b: Math.max(1, Math.round(p.hi)) }) });
  if (!p && M.power > 0 && F) { const o = [F.beats && t('duel.i.vs', { n: t.of(FAMILIES[F.beats].name) }), weakTo && t('duel.i.not', { n: t.of(FAMILIES[weakTo].name) })].filter(Boolean); now.push({ k: 'even', s: o.length ? o.join(' ') : t('duel.i.even') }); }
  return {
    id, name: t.of(M.name), fam: F ? t.of(F.name) : '', color: F?.color || PLAIN, sign: SIGNS[M.family || 'none'], text: t.of(M.text), strength, lines, now,
    sure: M.power > 0 ? (hit >= 100 ? t('duel.i.sure') : t('duel.i.hit', { k: hit })) : '', wait: t(w <= 82 ? 'duel.i.soon' : w <= 112 ? 'duel.i.usual' : 'duel.i.late'),
    cost: id === 'breathe' || M.uses > 90 ? t('duel.i.free0') : t(left == null ? 'duel.i.uses' : 'duel.i.cost', { n: S.breath, k: left ?? M.uses, m: M.uses }),
  };
}

export function cardOf(o, t) {
  const row = (name, v) => (v ? `<dt>${esc(name)}</dt><dd>${v}</dd>` : ''), drops = [0, 1, 2, 3, 4].map(i => `<i class="${i < o.strength ? 'is-on' : ''}"></i>`).join('');
  return `<header><i class="du-sg">${o.sign}</i><span><b>${esc(o.name)}</b><small>${esc(o.fam)}</small></span></header><p>${esc(o.text)}</p>${o.now.map(q => `<p class="di-now is-${q.k}">${esc(q.s)}</p>`).join('')}${o.lines.length ? `<ul>${o.lines.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}<dl>${row(t('duel.power'), o.strength ? `<span class="di-drops" role="img" aria-label="${o.strength}/5">${drops}</span>${esc(o.sure)}` : '')}${row(t('duel.i.breath0'), esc(o.cost))}${row(t('duel.i.turn'), esc(o.wait))}</dl>`;
}

// a row of abilities to tap: [{ id, level }]; level: only learned then
export const chipsOf = (list, t) => `<div class="di-chips">${list.filter(q => MOVES[q.id]).map(q => { const M = MOVES[q.id]; return `<button type="button" data-info="${q.id}" style="--c:${FAMILIES[M.family]?.color || PLAIN}" ${q.level ? 'class="is-later"' : ''}><i class="du-sg">${SIGNS[M.family || 'none']}</i><span>${esc(t.of(M.name))}</span>${q.level ? `<small>${esc(t('duel.lv', { n: q.level }))}</small>` : ''}</button>`; }).join('')}</div>`;

export function createInfo({ host, t, say = () => {}, about = () => ({}) }) {
  const doc = host.ownerDocument, win = doc.defaultView, el = doc.createElement('aside'); el.className = 'di'; el.setAttribute('role', 'dialog'); el.hidden = true; host.append(el); let on = null, pin = false, by = null;
  function close() { if (!on) return; on = by = null; pin = false; el.classList.remove('is-on'); el.hidden = true; }
  function show(b, id, stay = true, near = b) {
    const o = infoOf(id, t, about(id) || {}); if (!o) return; if (stay && !(on === id && pin)) say('ui_tap', { vol: 0.3, pitch: 1.2 }); on = id; by = b; pin = stay; el.style.setProperty('--c', o.color); el.innerHTML = cardOf(o, t); el.setAttribute('aria-label', o.name); el.hidden = false; el.classList.toggle('is-pin', pin);
    // near what you hold, never under your finger, always whole in the picture: above it, or beside it when there is no room
    if (!el.isConnected) host.append(el); /* the book draws itself anew */ const H = host.getBoundingClientRect(), B = b.getBoundingClientRect(), N = near.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, m = 10, fit = (v, a, z) => Math.max(a, Math.min(z, v)); let x = B.left - H.left + B.width / 2 - w / 2, y = N.top - H.top - h - 8;
    if (y < m) { const below = B.bottom - H.top + 8; if (N.left - H.left > w + m + 8) { x = N.left - H.left - w - 10; y = B.bottom - H.top - h; } else if (below + h < H.height - m) y = below; else if (H.right - N.right > w + m + 8) { x = N.right - H.left + 10; y = B.bottom - H.top - h; } }
    el.style.left = `${Math.round(fit(x, m, H.width - w - m))}px`; el.style.top = `${Math.round(fit(y, m, H.height - h - m))}px`; el.classList.add('is-on');
  }
  // for the book: a tap on an ability opens it, every other tap closes it and does nothing else
  const click = e => { const b = e.target.closest?.('[data-info]'); if (b && host.contains(b)) { e.stopPropagation(); e.preventDefault(); if (on === b.dataset.info && pin) close(); else show(b, b.dataset.info); } else if (on && pin && host.contains(e.target)) { close(); e.stopPropagation(); e.preventDefault(); } };
  return { el, show, close, click, get open() { return on; }, get pinned() { return pin; }, get by() { return by; }, listen() { host.addEventListener('click', click, true); return () => host.removeEventListener('click', click, true); }, dispose() { close(); el.remove(); } };
}

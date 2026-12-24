// ECHO ISLES: everything on the glass during a turn-based fight (duel.js shows the fight itself). Small and calm, all of it
// within reach of one thumb: at the top the next six turns on a cord, above each creature its life, below your four moves.
//
//   const ui = createDuelUi({ root, t, faces, camera, say, pick, odds })
//       pick(choice): you chose something. odds(kind) -> { line: [nl, zh] } | null: how good a lantern would be now
//   ui.start(F) row(order, done) turn(s, i)      the row of turns; done: the first one has had its turn
//   ui.life(actor) dropLife(actor) hide(actor, v)   ui.pop(actor, text, kind, lucky)   ui.word(name, colour, style)
//   ui.talk(name, line)                          what a trainer says
//   ui.offer(F, bag)                            one lantern for a tired wild one, or let it go
//   ui.ask(F, bag) rest() no()                   your turn, and when it is over
//   ui.learnt({ how, xp, levels, learned }, F) end() close()   ui.update(dt, actors) once a picture
//
// A finger on a move shows at once what it would do: the row moves along and a part of the other's life pales.
// Lift your finger and it happens; slide off and nothing does.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { BY_ID, FAMILIES } from './rules/species.js';
import { STATUSES, STYLES } from './rules/field.js';
import { MOVES } from './rules/moves.js';
import { SIGNS as GREAT } from './rules/giants.js';
import { LANTERNS } from './rules/catch.js';
import { faceOf } from './faces.js';
import { icon } from '../icons.js';
import { SIGNS, svg } from './duel_signs.js';
import { createInfo } from './duel_info.js';
export { SIGNS };

export const OMENS = { // the sign of a great blow, the same shape as on the ground: one in a ring, everybody, something heavy from above
  aim: svg('M12 9.200a2.800 2.800 0 1 0 0 5.600a2.800 2.800 0 0 0 0-5.600Z', 'M12 5.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13ZM12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4'),
  wide: svg('M12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5Z', 'M12 6a6 6 0 1 0 0 12a6 6 0 0 0 0-12ZM12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20Z'),
  heavy: svg('M4.500 2.500h15v8h-15Z', 'M12 12.500v5M8.500 15l3.500 3.500L15.500 15M3 22h18'),
};
const SWAP = svg('', 'M4 8.500h14.500M14.500 4.500l4 4-4 4M20 15.500H5.500M9.500 11.500l-4 4 4 4'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const HOLD = 360; // ms on an ability before its card opens
export function createDuelUi({ root, t, faces = null, camera, say = () => {}, pick = () => {}, odds = null, save = null }) {
  const doc = root.ownerDocument || document, el = doc.createElement('div'), v = new THREE.Vector3(), box = { w: 390, h: 844 }; el.className = 'du'; root.append(el); root.classList.add('is-duel');
  el.innerHTML = `<div class="du-row"></div><div class="du-world"></div><p class="du-word" aria-live="polite"></p><p class="du-talk"></p><button type="button" class="du-swift" aria-pressed="false" aria-label="${t('duel.swift')}">2×</button><section class="du-pan" inert><p class="du-tip"></p><div class="du-top"><span class="du-styles">${['quick', 'strong'].map(k => `<button type="button" data-style="${k}" aria-pressed="false">${t.of(STYLES[k].name)}</button>`).join('')}</span><span class="du-three"><button type="button" class="sky-round" data-tray="lantern" aria-label="${t('duel.lantern')}">${icon('lantern')}<i></i></button><button type="button" class="sky-round" data-tray="change" aria-label="${t('duel.change')}">${SWAP}</button><button type="button" class="sky-round" data-tray="leave" aria-label="${t('duel.leave')}">${icon('back')}</button></span></div><div class="du-grid"></div></section>`;
  const $ = s => el.querySelector(s), ROW = $('.du-row'), W = $('.du-world'), WORD = $('.du-word'), TALK = $('.du-talk'), PAN = $('.du-pan'), TIP = $('.du-tip'), GRID = $('.du-grid');
  const lifes = new Map(); let big = null, F = null, bag = null, open = false, style = 'normal', tray = null, row = [], lead = null, held = null, heldStyle = 0;
  const nameOf = c => t.of(BY_ID[c.species].stages[c.stage ? 1 : 0].name), kids = (tag, cls, html, to) => { const e = doc.createElement(tag); e.className = cls; e.innerHTML = html; to.append(e); return e; };
  const at = (a, up = 0.2 + a.h * 0.14) => { const k = a.up > 1.2 ? 0 : 1; v.set(a.x + a.kx * k, a.y + a.up * 0.5 + a.h + up, a.z + a.kz * k).project(camera); return { x: (v.x + 1) / 2 * box.w, y: (1 - v.y) / 2 * box.h, ok: v.z < 1 }; };

  // ---- the row of turns: beads on a cord, yours round, theirs with corners
  const bead = o => { const e = kids('span', `du-bead ${o.s ? 'is-foe' : 'is-me'}`, faceOf(F.sides[o.s][o.i]), ROW); faces?.fill(e); return { s: o.s, i: o.i, el: e }; };
  const put = (b, i) => { b.el.style.transform = `translateX(${i ? 52 + (i - 1) * 40 : 0}px) scale(${i ? 0.76 : 1})`; b.el.style.zIndex = 9 - i; b.el.classList.toggle('is-now', !i); };
  const off = b => { b.el.classList.add('is-off'); setTimeout(() => b.el.remove(), 420); };
  function setRow(order, done = false) {
    if (done && row.length) off(row.shift()); const old = row; row = order.slice(0, 6).map(o => { const i = old.findIndex(b => b.s === o.s && b.i === o.i), b = i >= 0 ? old.splice(i, 1)[0] : { ...o, el: null }; b.great = o.great; return b; });
    old.forEach(off); row.forEach((b, i) => { if (!b.el) { Object.assign(b, bead(b)); b.el.classList.add('is-new'); put(b, i + 0.6); b.el.offsetWidth; b.el.classList.remove('is-new'); } put(b, i); if (b.shown !== b.great) { b.shown = b.great; b.el.querySelector('.du-omen')?.remove(); b.el.dataset.great = b.great || ''; if (b.great) kids('i', 'du-omen', OMENS[b.great], b.el); } });
  }
  const now = () => F.order, soon = p => (p?.order ? [now()[0], ...p.order] : now());

  // ---- life above the creatures
  function life(a) { const f = a.f, e = kids('div', `du-life ${a.side ? 'is-foe' : 'is-me'} ${a.giant ? 'is-giant' : ''}`, `<b>${esc(nameOf(f))}</b><small>${t('duel.lv', { n: f.level })}</small><i class="du-bar"><u></u><s></s><em></em>${a.giant ? '<q></q><q></q>' : ''}</i><span class="du-st"></span>`, W); if (a.giant) { el.classList.add('has-giant'); big = e; } e.style.setProperty('--c', FAMILIES[f.family].color); lifes.set(a, { e, bar: e.querySelector('u'), sh: e.querySelector('s'), lose: e.querySelector('em'), st: e.querySelector('.du-st'), k: -1, s: -1, id: 0, x: null }); }
  function fill(a, l) {
      const k = Math.round(a.seen * 200) / 2, s = Math.round(Math.min(1, a.u.shield / a.u.max) * 100); if (k !== l.k) { l.k = k; l.bar.style.width = `${Math.max(a.left > 0 ? 3 : 0, k)}%`; l.e.classList.toggle('is-low', k < 30); l.e.classList.toggle('is-half', k < 60 && k >= 30); } if (s !== l.s) { l.s = s; l.sh.style.width = `${s}%`; }
      if (a.status !== l.id) { l.id = a.status; l.st.textContent = a.status ? t.of(STATUSES[a.status].name) : ''; l.st.dataset.st = a.status || ''; }
  }
  function update(dt, list) {
    box.w = el.clientWidth || box.w; box.h = el.clientHeight || box.h; let mineAt = null; const top = ROW.offsetTop + 66, low = open ? PAN.offsetTop - 34 : box.h - 40;
    for (let side = 0; side < 2; side++) for (const a of list) {
      const l = a.side === side && lifes.get(a); if (!l) continue; if (a.giant) { if (l.x === null) { l.x = 0; l.y = 0; } fill(a, l); l.e.style.setProperty('--c', a.fam.c); continue; } const q = at(a), far = Math.hypot(a.x - a.hx, a.z - a.hz) > 0.9 || !q.ok || q.x < -12 || q.x > box.w + 12; if (far !== l.far) { l.far = far; l.e.classList.toggle('is-far', far); } let x = Math.max(68, Math.min(box.w - 68, q.x)); let y = Math.max(top + 24, Math.min(low, q.y)); if (a.side && mineAt && Math.abs(mineAt.x - x) < 128 && Math.abs(mineAt.y - y) < 38) { y = Math.max(top + 24, mineAt.y - 38); if (mineAt.y - y < 34) x = mineAt.x + 134 <= box.w - 68 ? mineAt.x + 134 : mineAt.x - 134; } /* two names never lie on each other: above it, or beside it when there is no room */ if (!a.side && !a.out) mineAt = { x, y }; const e = l.x === null ? 1 : 1 - Math.exp(-14 * dt); l.x = l.x === null ? x : l.x + (x - l.x) * e; l.y = l.y === undefined ? y : l.y + (y - l.y) * e; l.e.style.transform = `translate3d(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px,0) translate(-50%,-100%)`;
      fill(a, l);
    }
  }
  const lose = p => { for (const [a, l] of lifes) { const on = p && a.side === 1 && p.hi > 0 && !a.out, b = a.f.max; l.lose.style.width = on ? `${Math.min(a.left, (p.lo + p.hi) / 2 / b) * 100}%` : 0; l.lose.style.left = on ? `${Math.max(0, a.left - (p.lo + p.hi) / 2 / b) * 100}%` : 0; } }; // what a move would take, on their bar
  let pops = 0; function pop(a, text, kind = '', lucky = false) { const q = at(a, -a.h * 0.25), e = kids('span', `du-pop ${kind ? 'is-' + kind : ''} ${lucky ? 'is-lucky' : ''}`, esc(text), W), n = pops++ % 3; e.style.left = `${Math.max(46, Math.min(box.w - 46, q.x + (n - 1) * 17))}px`; e.style.top = `${Math.max(120, q.y - n * 24)}px`; /* two at once never lie on each other */ setTimeout(() => e.remove(), 1300); }
  function word(name, color = '#ffe39a', how = 'normal') { if (!name) { WORD.classList.remove('is-on'); return; } WORD.innerHTML = `<b>${esc(name)}</b>${how !== 'normal' && STYLES[how] ? `<small>${t.of(STYLES[how].name)}</small>` : ''}`; WORD.style.setProperty('--c', color); WORD.classList.remove('is-on'); WORD.offsetWidth; WORD.classList.add('is-on'); }

  function talk(name, line) { TALK.innerHTML = `<small>${esc(name)}</small>${esc(line)}`; TALK.classList.remove('is-on'); TALK.offsetWidth; TALK.classList.add('is-on'); } // what a trainer says

  // ---- your moves, or what lies under one of the three round buttons
  const cell = (data, color, sign, name, small, on = true, cls = '', more = '') => `<button type="button" class="du-mv ${cls}${name.length > 15 ? ' is-long' : ''}" ${data} style="--c:${color}" aria-disabled="${!on}"><i class="du-sg">${sign}</i><b>${esc(name)}</b><small>${small}</small>${more}</button>`;
  function moves() {
    const u = F.me, l = u.moves.some(m => m.left > 0) ? u.moves : [...u.moves.slice(0, 3), { id: 'breathe', left: 1, uses: 1 }];
    GRID.className = 'du-grid'; GRID.innerHTML = l.map(m => { const M = MOVES[m.id], p = F.preview(m.id, style), c = M.family ? FAMILIES[M.family].color : '#cdbb8c', cost = STYLES[style].breath; return cell(`data-move="${m.id}"`, c, SIGNS[M.family || 'none'], t.of(M.name), `<span class="du-use" data-low="${m.left <= 2}">${m.id === 'breathe' ? '' : `${m.left}<s>/${m.uses}</s>${style !== 'normal' && m.left >= cost ? `<em>−${cost}</em>` : ''}`}</span>${p.eff ? `<span class="du-eff ${p.eff > 0 ? 'is-up' : 'is-down'}">${t(p.eff > 0 ? 'duel.strong' : 'duel.weak')}</span>` : ''}`, p.ok, '', '<span class="du-i" data-i aria-hidden="true">i</span>'); }).join(''); if (!l.some(m => m.id === lead && m.left > 0)) lead = l.find(m => m.left > 0)?.id || null;
  }
  function lanterns(once) { GRID.className = 'du-grid'; GRID.innerHTML = Object.keys(LANTERNS).filter(k => !once || bag?.[k] > 0).map(k => { const n = bag?.[k] || 0, o = n ? odds?.(k) : null; return cell(`data-lantern="${k}"`, LANTERNS[k].color, icon('lantern'), t.of(LANTERNS[k].name), `<span class="du-use">${n}×</span>${o ? `<span class="du-odds">${t.of(o.word)}</span>` : ''}`, n > 0); }).join('') + (once ? cell('data-leave', '#5fae98', icon('back'), t('duel.letgo'), '', true, 'is-calm') : ''); }
  function party() { GRID.className = 'du-grid is-party'; GRID.innerHTML = F.sides[0].map((u, i) => { const p = F.previewChange(i); return `<button type="button" class="du-who" data-change="${i}" aria-disabled="${!p.ok}">${faceOf(u)}<b>${esc(nameOf(u))}</b><i class="du-bar" style="--c:${FAMILIES[u.family].color}"><u style="width:${Math.round(u.left * 100)}%"></u></i></button>`; }).join(''); faces?.fill(GRID); }
  function show(k) {
    tray = k; for (const b of el.querySelectorAll('[data-tray]')) b.setAttribute('aria-expanded', b.dataset.tray === k); PAN.classList.toggle('has-tray', !!k);
    if (!k) moves(); else if (k === 'lantern') lanterns(); else if (k === 'change') party(); else { GRID.className = 'du-grid'; GRID.innerHTML = cell('data-stay', '#5fae98', icon('check'), t('duel.stay'), '') + cell('data-leave', '#c9a86a', icon('back'), t('duel.go'), ''); }
    tip(k === 'change' ? t(F.need === 'change' ? 'duel.next' : 'duel.who') : k === 'leave' ? t('duel.bye') : k === 'lantern' ? t('duel.throw') : null); hint();
  }
  const tip = s => { TIP.textContent = s || ''; TIP.classList.toggle('is-on', !!s); };
  function hint(p) { // what the row does with the move and the style you have in hand
    if (!F || !open) return; if (!p && !tray && style !== 'normal' && lead) p = F.preview(lead, style); if (F.need !== 'change') setRow(soon(p)); else if (p) setRow(p.order); ROW.classList.toggle('is-ask', !!p); lose(p);
  }
  function setStyle(k) { style = k; for (const b of el.querySelectorAll('[data-style]')) b.setAttribute('aria-pressed', b.dataset.style === k); if (tray) show(null); else moves(); tip(k === 'normal' ? null : t.of(STYLES[k].text)); hint(); }
  function ask(f, lamps) { F = f; bag = lamps; TALK.classList.remove('is-on'); open = true; style = 'normal'; for (const b of el.querySelectorAll('[data-style]')) b.setAttribute('aria-pressed', false); const n = Object.values(lamps || {}).reduce((a, b) => a + b, 0), lb = $('[data-tray=lantern]'); lb.hidden = f.kind !== 'wild' || !lamps; lb.classList.toggle('is-none', !n); lb.querySelector('i').textContent = n || ''; $('[data-tray=change]').hidden = f.sides[0].length < 2; PAN.classList.toggle('must-change', f.need === 'change'); PAN.inert = false; PAN.classList.add('is-on'); show(f.need === 'change' ? 'change' : null); if (!f.log.length && f.need === 'choice' && f.me.level < 7) tip(t('duel.first', { name: nameOf(f.me) })); const g = f.sides[1].find(u => u.giant?.sign); if (g && f.need !== 'change') tip(t.of(GREAT[g.giant.sign.shape].text)); /* what helps against what comes, every time */ }
  function offer(f, lamps) { F = f; bag = lamps; open = true; style = 'normal'; PAN.classList.add('is-offer'); PAN.classList.remove('must-change'); lanterns(true); PAN.inert = false; PAN.classList.add('is-on'); tip(t('duel.once', { name: nameOf(f.foe) })); } // it is tired and stays for a moment: one lantern, or let it go
  function rest() { open = false; held = null; drop(); mouse = null; info.close(); PAN.inert = true; PAN.classList.remove('is-on'); ROW.classList.remove('is-ask'); lose(null); tip(null); el.querySelector('.du-end')?.classList.remove('is-on'); }
  function no() { say('ui_tap', { vol: 0.3, pitch: 0.55 }); PAN.classList.remove('is-no'); PAN.offsetWidth; PAN.classList.add('is-no'); }

  // ---- the thumb: down shows it, up does it, sliding off leaves it
  // hold an ability, tap its small i, point at it (PC) or press I: the card (duel_info.js). Held or tapped it stays, and the next tap only closes it
  const info = createInfo({ host: el, t, say, about: id => { const m = F?.me?.moves.find(q => q.id === id); return F ? { p: F.preview(id, style), style: id === 'breathe' ? 'normal' : style, left: m ? m.left : null } : {}; } }); let timer = 0, shut = false, mouse = null;
  const drop = () => { clearTimeout(timer); timer = 0; }, tell = (b, stay) => { drop(); if (!open || !b.isConnected) return; if (stay && held) { held.classList.remove('is-down'); held = null; } info.show(b, b.dataset.move, stay, GRID); };
  const swift = $('.du-swift'), quick = () => !!save?.settings?.swift, paint = () => { swift.setAttribute('aria-pressed', quick()); }; paint(); swift.hidden = !save; swift.addEventListener('click', () => { save.set({ swift: !quick() }); paint(); say('ui_tap', { vol: 0.3, pitch: quick() ? 1.25 : 0.9 }); });
  const over = e => doc.elementFromPoint(e.clientX, e.clientY)?.closest?.('.du button') || null;
  function down(e) {
    drop(); if (info.pinned) { const i = e.target.closest('[data-i]'); if (!i) return; } const b = e.target.closest('button'); if (!b || !open) return; if (e.target.closest('[data-i]')) { shut = true; hint(F.preview(b.dataset.move, style)); if (info.open === b.dataset.move && info.pinned) info.close(); else tell(b, true); return; } if (b.dataset.move) timer = setTimeout(() => tell(b, true), HOLD); held = b; b.classList.add('is-down'); const d = b.dataset; say('ui_tap', { vol: 0.25 });
    if (d.style) { heldStyle = style === d.style ? 0 : performance.now(); setStyle(style === d.style ? 'normal' : d.style); }
    else if (d.move) { lead = d.move; const p = F.preview(d.move, style); tip(p.ok ? t.of(MOVES[d.move].text) : t('duel.' + (p.why === 'breath' ? 'nobreath' : 'cannot'))); hint(p); }
    else if (d.change) { const p = F.previewChange(+d.change); if (p.why) tip(t('duel.' + ({ tired: 'istired', front: 'isfront', root: 'isroot' }[p.why] || 'cannot'))); else hint(p); }
    else if (d.lantern) { const o = bag?.[d.lantern] ? odds?.(d.lantern) : null; tip(o ? t.of(o.line) : t.of(LANTERNS[d.lantern].note || LANTERNS[d.lantern].name)); }
  }
  function move(e) { if (held && !held.dataset.style && over(e) !== held) { drop(); held.classList.remove('is-down'); held = null; tip(null); hint(); } }
  function up(e) { drop(); const b = held; if (!b) return; held = null; b.classList.remove('is-down'); if (b.dataset.style) { if (heldStyle && performance.now() - heldStyle > 600) setStyle('normal'); return; } if (e.type === 'pointerup' && over(e) === b) press(b); else { tip(null); hint(); } }
  function press(b) {
    const d = b.dataset; if (!open) return; if (b.getAttribute('aria-disabled') === 'true') return no();
    if (d.tray) return F.need === 'change' ? no() : show(tray === d.tray ? null : d.tray); if (d.stay !== undefined) return show(null);
    const c = d.move ? { move: d.move, style: d.move === 'breathe' ? 'normal' : style } : d.change ? { change: +d.change } : d.lantern ? { lantern: d.lantern } : d.leave !== undefined ? { leave: true } : null; if (c) { say('pick', { vol: 0.35 }); pick(c); }
  }
  // a card that stays: the next tap anywhere closes it and does nothing else, so nobody chooses while reading
  const away = e => { if (!info.pinned || e.target.closest?.('[data-i]')) return; if (info.el.contains(e.target)) { e.stopPropagation(); return; } if (!el.contains(e.target) && !root.contains(e.target)) return; info.close(); tip(null); hint(); shut = true; e.stopPropagation(); e.preventDefault(); };
  const point = e => { if (e.pointerType !== 'mouse' || held || info.pinned || !open) return; const b = e.target.closest?.('.du-mv[data-move]') || null; if (b === mouse) return; mouse = b; drop(); info.close(); if (b) timer = setTimeout(() => tell(b, false), 260); };
  const key = e => { if (e.code !== 'KeyI' || !open || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target?.closest?.('input,textarea,.ch')) return; if (info.pinned) return info.close(); const f = doc.activeElement?.closest?.('.du-mv[data-move]'), b = f || (mouse?.isConnected && mouse) || GRID.querySelector(`[data-move="${lead}"]`) || GRID.querySelector('[data-move]'); if (b) { e.preventDefault(); tell(b, true); } };
  root.addEventListener('pointerdown', away, true); el.addEventListener('pointerover', point); PAN.addEventListener('contextmenu', e => e.preventDefault()); doc.addEventListener('keydown', key);
  PAN.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); PAN.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); const click = e => { const b = e.target.closest('button'); if (shut) { shut = false; if (e.detail) return; } if (b && !e.detail && open) { if (b.dataset.style) setStyle(style === b.dataset.style ? 'normal' : b.dataset.style); else press(b); } }; PAN.addEventListener('click', click); // a keyboard has no finger

  // a giant: the shape of what comes stands beside its life; the bar glows while the weak place is open
  const omen = k => { if (!big) return; big.querySelector('.du-omen')?.remove(); big.dataset.omen = k || ''; if (k) kids('i', 'du-omen', OMENS[k], big); }, weak = v => big?.classList.toggle('is-open', v);

  return {
    el, omen, weak, life, update, pop, word, talk, ask, offer, rest, no, get style() { return style; },
    start(f) { F = f; el.classList.add('is-on'); setRow(f.opening?.[0]?.order || f.order); },
    row(order, done) { setRow(order, done); }, turn(s, i) { for (const [a, l] of lifes) l.e.classList.toggle('is-up', a.side === s && a.i === i); },
    dropLife(a) { const l = lifes.get(a); if (l) { l.e.classList.add('is-off'); setTimeout(() => l.e.remove(), 300); lifes.delete(a); } }, hide(a, h) { lifes.get(a)?.e.classList.toggle('is-off', h); },
    // after it: one line, no window. xp: what everybody learned; levels, learned: what the server says about it, if it was quick enough
    learnt({ how, xp = [], learned = [] }, f) { el.querySelector('.du-end')?.remove();
      const l = xp.map(q => ({ ...q, u: f.sides[0].find(u => u.id === q.id) })).filter(q => q.u && q.n > 0), foe = f.foe, title = how === 'caught' ? t('duel.caught', { name: nameOf(foe) }) : how === 'lost' ? t('duel.lost') : t('duel.won', { name: nameOf(f.me) });
      const e = kids('div', 'du-end', `<b>${esc(title)}</b><span>${l.map(q => `<i class="${q.ups ? 'is-up' : ''}">${faceOf(q.u)}<em>${q.ups ? t('duel.lv', { n: q.level }) : '+' + q.n}</em></i>`).join('')}</span>${learned.slice(0, 1).map(q => { const u = f.sides[0].find(a => a.id === q.id); return u && MOVES[q.move] ? `<small>${esc(t('duel.learns', { name: nameOf(u), move: t.of(MOVES[q.move].name) }))}</small>` : ''; }).join('')}`, el); faces?.fill(e); requestAnimationFrame(() => e.classList.add('is-on'));
    },
    end() { rest(); ROW.classList.add('is-off'); for (const [, l] of lifes) l.e.classList.add('is-off'); word(null); }, close() { root.removeEventListener('pointerdown', away, true); doc.removeEventListener('keydown', key); info.dispose(); root.classList.remove('is-duel'); el.classList.add('is-gone'); setTimeout(() => el.remove(), 400); },
  };
}

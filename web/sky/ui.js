// CLOUD GARDEN: what lies over the picture. As little as possible: what you carry
// (only when it changes), one small wish, one round button to jump, and one quiet
// button that is only there when there is something to do. Everything else lives in
// the book (echo/book.js), and nothing ever pops up over the walk.
//
// For the parts that play a scene of their own (befriending, the echo stone, growing up):
//   ui.root, ui.t(key, values), ui.icon(name)
//   ui.layer(cls)      an empty sheet over the picture for your own things; .remove() it when you are done
//   ui.quiet(true)     all of mine goes away while you play, quiet(false) brings it back
//   ui.say(text, { icon, ms })   one line low on the screen that goes away by itself
//   ui.each(f)         f(dt, t) before every picture, after everybody moved: the place to move the camera; -> stop()
//   ui.button(label, { main, icon })  a button in our style (an element, not placed yet)
import { icon } from './icons.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// the level as a ring that fills; k 0..1
export const ring = (level, k, color = 'var(--jade)', label = '') => `<span class="sky-ring" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="17" class="v" pathLength="100" style="stroke:${color};stroke-dasharray:${Math.max(0, Math.min(1, k)) * 100} 100"/></svg><b>${esc(level)}</b></span>`;
export const hearts = n => `<span class="sky-hearts">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'is-on' : ''}">${icon('heart')}</i>`).join('')}</span>`;

export function createUI(root, t) {
  const doc = root.ownerDocument, win = doc.defaultView, on = new Proxy({}, { get: (o, k) => o[k] || (() => {}) }), mk = (cls, html = '', tag = 'div') => { const e = doc.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const btn = (k, ic, label, cls = '') => `<button type="button" class="sky-round ${cls}" data-do="${k}" aria-label="${esc(label)}">${icon(ic)}</button>`;
  const wide = (k, label, cls = '') => `<button type="button" class="sky-bar ${cls}" data-do="${k}"><span>${esc(label)}</span></button>`;

  // ------------------------------------------------------------ over the walk
  const BAG = [['crystals', 'crystal'], ['dumplings', 'dumpling'], ['shards', 'shard']];
  const hud = mk('sky-hud', `<div class="sky-bag" data-do="make" aria-live="off">${BAG.map(([k, ic]) => `<span data-n="${k}" title="${esc(t(k))}">${icon(ic)}<b>0</b></span>`).join('')}</div>
    <div class="sky-wish" role="status"><span></span><b></b></div>
    <div class="sky-tools"><span class="sky-off" title="${esc(t('say.offline'))}">${icon('offline')}</span>${btn('book', 'book', t('book'))}</div>
    <div class="sky-place" aria-hidden="true"><b></b><small></small></div>
    <div class="sky-say" role="status"><span></span><b></b></div>
    <div class="sky-act"><p class="sky-tag"><i></i><b></b><span></span></p><button type="button" class="sky-do" data-do="act"><span class="ic"></span><b></b><kbd>${esc(t('key.do'))}</kbd></button></div><i class="sky-mark" aria-hidden="true"></i>`);
  const $ = q => hud.querySelector(q), bagEl = $('.sky-bag'), wishEl = $('.sky-wish'), sayEl = $('.sky-say'), placeEl = $('.sky-place'), actEl = $('.sky-act'), mark = $('.sky-mark'), num = {}, was = {}; for (const [k] of BAG) num[k] = $(`[data-n=${k}]`);
  const flash = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const timers = {}, soon = (k, ms, f) => { clearTimeout(timers[k]); timers[k] = ms ? setTimeout(f, ms) : 0; };
  // what you carry: shown when it changes, or when you ask for it
  function bag(o, ms = 0) {
    let news = false;
    for (const [k] of BAG) { const v = o[k] | 0; if (was[k] === v) continue; num[k].querySelector('b').textContent = v; if (was[k] != null) { news = true; flash(num[k], v > was[k] ? 'is-new' : 'is-less'); num[k].classList.add('is-on'); } was[k] = v; num[k].classList.toggle('is-zero', !v); }
    if (news || ms) { if (ms) for (const [k] of BAG) num[k].classList.toggle('is-on', k !== 'shards' || was.shards > 0); bagEl.classList.add('is-on'); soon('bag', Math.max(ms, 3600), () => { bagEl.classList.remove('is-on'); soon('bag2', 500, () => { for (const k in num) num[k].classList.remove('is-on'); }); }); }
  }
  let wishNow = '';
  function wish(text, ic = 'paw', ms = 9000) { // null: nothing to wish for
    if (text === wishNow) return; wishNow = text; if (!text) { wishEl.classList.remove('is-on'); return; }
    wishEl.firstChild.innerHTML = icon(ic); wishEl.lastChild.textContent = text; wishEl.classList.remove('is-soft'); wishEl.classList.add('is-on'); soon('wish', ms, () => wishEl.classList.add('is-soft'));
  }
  function say(text, { icon: ic = '', ms = 3200 } = {}) { sayEl.firstChild.innerHTML = ic ? icon(ic) : ''; sayEl.lastChild.textContent = text || ''; sayEl.classList.toggle('is-on', !!text); if (text) soon('say', ms, () => sayEl.classList.remove('is-on')); }
  function place(text, more = '') { placeEl.firstChild.textContent = text; placeEl.lastChild.innerHTML = more; /* its level band, our own words (echo/bands_show.js) */ placeEl.classList.add('is-on'); soon('place', 3400, () => placeEl.classList.remove('is-on')); }
  // the button that is only there when there is something to do. key: what it does (so it changes only when that changes)
  const tag = actEl.firstChild, doEl = actEl.lastElementChild; let actKey = null; actEl.addEventListener('pointerdown', () => on.press?.(true)); const lifted = () => setTimeout(() => on.press?.(false), 60), LIFT = ['pointerup', 'pointercancel']; for (const k of LIFT) win.addEventListener(k, lifted); // the click comes just after
  function act(key, o = null) {
    if (key === actKey) { const b = key && doEl.querySelector('b'); if (b && b.textContent !== o.label) b.textContent = o.label; return; } /* the same button with other words, as at the DJ */ actKey = key; actEl.classList.toggle('is-on', !!key); root.classList.toggle('has-act', !!key); if (!key) return;
    doEl.querySelector('.ic').innerHTML = icon(o.icon || 'hand'); doEl.querySelector('b').textContent = o.label; doEl.classList.toggle('is-dim', !!o.dim); flash(doEl, 'is-in');
    tag.style.display = o.name ? '' : 'none'; tag.querySelector('b').textContent = o.name || ''; tag.querySelector('i').style.background = o.color || 'transparent'; tag.querySelector('i').style.display = o.color ? '' : 'none'; tag.querySelector('span').textContent = o.sub || '';
  }
  let markOn = false;
  const setMark = (v, x = 0, y = 0, turn = 0) => { if (v !== markOn) { markOn = v; mark.classList.toggle('is-on', v); } if (v) mark.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(2)}rad)`; };

  // ------------------------------------------------------------ on the way in, and when it cannot be drawn
  const paw = i => `<i style="--i:${i}">${icon('paw')}</i>`;
  const load = mk('sky-view sky-load', `<div><p class="sky-paws" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map(paw).join('')}</p><p data-line>${esc(t('loading'))}</p><p class="sky-retry" hidden><button type="button" class="sky-link" data-do="retry">${esc(t('retry'))}</button></p></div>`), loadLine = load.querySelector('[data-line]'), retry = load.querySelector('.sky-retry'), paws = [...load.querySelectorAll('.sky-paws i')];
  const wrong = mk('sky-view sky-wrong', `<section class="sky-paper"><h1>${esc(t('errTitle'))}</h1><p>${esc(t('errText'))}</p>${wide('retry', t('retry'), 'is-main')}${wide('exit', t('back'))}</section>`);
  const turn = mk('sky-turn', `<button type="button" data-do="stay">${icon('turn')}<span>${esc(t('turnText'))}</span></button>`); root.classList.add('is-upright'); // upright is a way to play as well
  let turned = false; function tip() { // once on this device, for a moment, when you play upright on a small screen
    if (turned) return; turned = true; soon('tip', 2500, () => { try { if (win.localStorage.getItem('sky.turn')) return; } catch { /* private window */ } if (at !== null || !root.classList.contains('is-touch') || !win.matchMedia?.('(orientation: portrait) and (max-width: 620px)').matches) { turned = false; return; } try { win.localStorage.setItem('sky.turn', '1'); } catch { /* only now, then */ } turn.classList.add('is-on'); soon('tip', 6500, () => turn.classList.remove('is-on')); });
  }

  // ------------------------------------------------------------ help: next to a button
  const hint = mk('sky-hint', '<div class="sky-hint-in"></div>'), hintIn = hint.firstChild; let hintNow = null, hintTouch = null;
  const PLACE = { move: 'stick', look: 'look', rope: 'jump', jump: 'jump', jump2: 'jump', glide: 'jump', wall: 'jump', long: 'jump', slide: 'act', dive: 'act', smash: 'act', sprint: 'act' };
  function showHint(k, touch, where, sign) { // where(name): the button itself
    if (hintNow === k && hintTouch === touch) return; hintTouch = touch; if (hintNow) where(PLACE[hintNow])?.classList.remove('is-hint', 'is-hold'); hintNow = k; hint.classList.toggle('is-on', !!k); if (!k) return;
    const p = PLACE[k], ic = { move: 'paw', look: 'hand', glide: sign || 'glide', wall: 'wall', rope: 'rope', jump: 'jump', jump2: 'jump2', long: 'jump', slide: 'slide', smash: 'slide', dive: 'dive', sprint: 'sprint' }[k], key = t('key.' + (p === 'stick' ? 'move' : p));
    hint.dataset.at = touch ? p : 'keys'; hint.dataset.k = k; hintIn.innerHTML = touch ? (p === 'stick' || p === 'look' ? `<span class="sky-swipe">${icon('hand')}</span>` : '') + `<b>${esc(t('hint.' + k))}</b>` : `<kbd>${esc(key)}</kbd>${icon(ic)}<b>${esc(t('hint.' + k))}</b>`;
    const e = touch && where(p); if (e) { e.classList.add('is-hint'); if (k === 'glide') e.classList.add('is-hold'); }
  }

  const cloud = mk('sky-cloud'), views = { load, wrong }, layers = mk('sky-layers'); root.append(hud, hint, layers, cloud, load, wrong, turn); let at = null;

  // ------------------------------------------------------------ taps
  const click = e => { const b = e.target.closest?.('[data-do]'); if (!b || !root.contains(b)) return; on.tap(); on[b.dataset.do]?.(b.dataset.v, b); };
  root.addEventListener('click', click);

  const api = {
    root, t, icon, on, bag, wish, say, place, act, mark: setMark, hint: showHint,
    layer(cls = '') { const e = mk('sky-layer ' + cls); layers.append(e); return e; },
    button(label, { main = false, icon: ic = '' } = {}) { return mk('sky-bar' + (main ? ' is-main' : ''), `<span>${ic ? icon(ic) : ''}${esc(label)}</span>`, 'button'); },
    frames: [], each(f) { api.frames.push(f); return () => { const i = api.frames.indexOf(f); if (i >= 0) api.frames.splice(i, 1); }; },
    news(v) { hud.querySelector('[data-do=book]').classList.toggle('has-news', v); },
    quiet(v) { root.classList.toggle('is-quiet', !!v); },
    // a screen of its own: the element, and what gets the focus on a keyboard
    view(name, cls, html) { const e = mk('sky-view ' + cls, html); views[name] = e; root.insertBefore(e, cloud); return e; },
    show(name) { if (at === name) return; at = name; for (const k in views) views[k].classList.toggle('is-on', k === name); root.dataset.view = name || 'play'; if (!name) tip(); if (name && name !== 'load' && !root.classList.contains('is-touch')) views[name]?.querySelector('.is-main, [data-do=close]')?.focus({ preventScroll: true }); else doc.activeElement?.blur?.(); },
    get at() { return at; }, get acting() { return actKey; },
    loading(k) { const n = Math.min(1, k) * paws.length; paws.forEach((p, i) => p.classList.toggle('is-on', i < n)); },
    again(why) { loadLine.textContent = t(why ? 'again' : 'loading'); retry.hidden = true; }, slow() { if (!retry.hidden) return; loadLine.textContent = t('slow'); retry.hidden = false; },
    offline(v) { root.classList.toggle('is-offline', !!v); },
    cloud(v, quick = false) { cloud.classList.toggle('is-quick', quick); cloud.classList.toggle('is-on', v); },
    destroy() { for (const k in timers) clearTimeout(timers[k]); root.removeEventListener('click', click); for (const k of LIFT) win.removeEventListener(k, lifted); /* or every land you left stays in memory */ for (const e of [hud, hint, layers, cloud, turn, ...Object.values(views)]) e.remove(); },
  };
  on.stay = () => turn.classList.remove('is-on');
  return api;
}

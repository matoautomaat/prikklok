// CLOUD GARDEN: what lies over the picture. As little as possible: one first
// view, two sheets (who you are, settings), a pause and one card at the gong.
// While you play there are only a few numbers. Help is a small picture next to
// the button it is about, at the place where you need it, once.
import { icon } from './icons.js';
import { clock } from './profile.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// colours of the choices when the makers of the people do not give their own
const CLOTH = { lan: [['#EFE6D2', '#3F9C8A'], ['#F3D9D2', '#B9483E'], ['#DCE6F2', '#3E5F9A'], ['#F4E3B4', '#C98A2B'], ['#DDEBD6', '#5E8C4A'], ['#E6DCEC', '#7A5A98']], bo: [['#2F5576', '#D8B25A'], ['#7E3A34', '#EAD9BE'], ['#3F6A54', '#E6D6A8'], ['#51496E', '#C9B6DA'], ['#8A6236', '#F0E2C4'], ['#3A444C', '#7FB5A8']] };
const SILK = [['#C8432F', '#F2D59A'], ['#2F8C7C', '#F4EBCB'], ['#E8B23C', '#A9471F'], ['#3C64A8', '#DCE8F4'], ['#D98AA0', '#FFF2EC'], ['#5B4A7E', '#E3C77A']];

export function createUI(root, t, { look = { who: 'lan', palette: 0, umbrella: 0 }, people = {} } = {}) {
  const doc = root.ownerDocument, on = new Proxy({}, { get: (o, k) => o[k] || (() => {}) }), mk = (cls, html = '', tag = 'div') => { const e = doc.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const btn = (k, ic, label, cls = '') => `<button type="button" class="sky-round ${cls}" data-do="${k}" aria-label="${esc(label)}">${icon(ic)}</button>`;
  const wide = (k, label, cls = '') => `<button type="button" class="sky-bar ${cls}" data-do="${k}"><span>${esc(label)}</span></button>`;
  const seal = '<span class="sky-seal" aria-hidden="true">云</span>';

  // ------------------------------------------------------------ the few numbers
  const hud = mk('sky-hud', `<div class="sky-nums"><span data-n="lanterns" title="${esc(t('lanterns'))}">${icon('lantern')}<b></b></span><span data-n="gems" title="${esc(t('dumplings'))}">${icon('dumpling')}<b></b></span></div><div class="sky-time"><b></b><i></i></div><div class="sky-tools">${btn('again', 'again', t('again'), 'only-timed')}${btn('pause', 'pause', t('pause'))}</div>`);
  const nl = hud.querySelector('[data-n=lanterns] b'), ng = hud.querySelector('[data-n=gems] b'), tm = hud.querySelector('.sky-time b'), dl = hud.querySelector('.sky-time i'), was = {};
  const put = (e, k, v) => { if (was[k] !== v) { was[k] = v; e.textContent = v; return true; } return false; };
  const pop = e => { e.classList.remove('is-new'); void e.offsetWidth; e.classList.add('is-new'); };

  // ------------------------------------------------------------ the first view
  const home = mk('sky-view sky-home', `<div class="sky-top">${btn('exit', 'back', t('back'), 'is-plain')}</div>
    <header class="sky-title"><h1>${esc(t('name'))}</h1><p>${seal}${esc(t('sub'))}</p></header>
    <div class="sky-go"><div class="sky-modes" role="radiogroup"><button type="button" role="radio" data-mode="explore">${esc(t('explore'))}</button><button type="button" role="radio" data-mode="timed">${esc(t('timed'))}</button><i></i></div><p class="sky-say"></p>
      <div class="sky-row"><button type="button" class="sky-small" data-do="who">${icon('person')}<span>${esc(t('character'))}</span></button>${wide('play', t('play'), 'is-main')}<button type="button" class="sky-small" data-do="settings">${icon('gear')}<span>${esc(t('settings'))}</span></button></div></div>`);
  const say = home.querySelector('.sky-say'), modes = [...home.querySelectorAll('[data-mode]')], modeBox = home.querySelector('.sky-modes');
  function setMode(m, best) { for (const b of modes) b.setAttribute('aria-checked', String(b.dataset.mode === m)); modeBox.dataset.at = m; say.textContent = m === 'timed' ? best ? `${t('best')} ${clock(best, true)}` : t('timedFirst') : t('exploreSub'); }

  // ------------------------------------------------------------ who you are
  const who = mk('sky-view sky-who', `<section class="sky-paper"><div class="sky-two" role="radiogroup">${['lan', 'bo'].map(k => `<button type="button" role="radio" data-who="${k}">${esc(t('who.' + k))}</button>`).join('')}</div>
    <div class="sky-pick"><h2>${esc(t('clothes'))}</h2><div class="sky-dots" data-pick="palette"></div></div><div class="sky-pick"><h2>${esc(t('umbrella'))}</h2><div class="sky-dots" data-pick="umbrella"></div></div>${wide('done', t('done'))}</section>`);
  function showLook(l) {
    look = { ...l }; for (const b of who.querySelectorAll('[data-who]')) b.setAttribute('aria-checked', String(b.dataset.who === l.who));
    const cl = people[l.who]?.colors || CLOTH[l.who] || CLOTH.lan, um = people.umbrellas || SILK, dots = (list, k, cls) => list.slice(0, 6).map(([a, b], i) => `<button type="button" role="radio" class="${cls}" data-${k}="${i}" aria-checked="${l[k] === i}" aria-label="${esc(t(k === 'palette' ? 'colour' : 'umbrella'))} ${i + 1}" style="--a:${a};--b:${b}"><i></i></button>`).join('');
    who.querySelector('[data-pick=palette]').innerHTML = dots(cl, 'palette', 'sky-dot'); who.querySelector('[data-pick=umbrella]').innerHTML = dots(um, 'umbrella', 'sky-dot is-silk');
  }

  // ------------------------------------------------------------ settings
  const sets = mk('sky-view sky-sets', `<section class="sky-paper"><h1>${esc(t('settings'))}</h1><div class="sky-lines"></div>${wide('done', t('done'))}</section>`), lines = sets.querySelector('.sky-lines');
  const slider = (k, label, min, max, v) => `<label class="sky-line"><span>${esc(label)}</span><input type="range" data-set="${k}" min="${min}" max="${max}" step="0.05" value="${v}" style="--v:${(v - min) / (max - min) * 100}%"></label>`;
  const flip = (k, label, v) => `<label class="sky-line"><span>${esc(label)}</span><input type="checkbox" role="switch" data-set="${k}" ${v ? 'checked' : ''}><i class="sky-switch"></i></label>`;
  function showSettings(s, touch) {
    lines.innerHTML = slider('sfx', t('sound'), 0, 1, s.sfx) + slider('music', t('music'), 0, 1, s.music) + slider('sens', t('sens'), 0.4, 2, s.sens)
      + `<div class="sky-line"><span>${esc(t('picture'))}</span><div class="sky-seg" role="radiogroup">${['auto', 'low', 'medium', 'high'].map(q => `<button type="button" role="radio" data-quality="${q}" aria-checked="${s.quality === q}">${esc(t('picture.' + q))}</button>`).join('')}</div></div>`
      + (touch && 'vibrate' in navigator ? flip('haptics', t('haptics'), s.haptics) : '') + flip('shake', t('shake'), s.shake);
  }

  // ------------------------------------------------------------ the pause, the gong
  const pause = mk('sky-view sky-pause', `<section class="sky-paper"><h1>${esc(t('pause'))}</h1>${wide('resume', t('resume'), 'is-main')}${wide('again', t('again'))}${wide('settings', t('settings'))}${wide('stop', t('stop'))}</section>`);
  const end = mk('sky-view sky-end', `<section class="sky-paper"><div class="sky-end-in"></div><div class="sky-pair">${wide('onward', t('onward'))}${wide('again', t('again'), 'is-main')}</div></section>`), endIn = end.querySelector('.sky-end-in');
  // an old coin with a square hole, on a red cord
  const coin = k => `<svg class="sky-medal is-${k}" viewBox="0 0 80 104" aria-hidden="true"><path d="M40 4v26M34 86c-2 8-2 11 0 16M40 86v18M46 86c2 8 2 11 0 16" class="cord"/><circle cx="40" cy="56" r="30" class="body"/><circle cx="40" cy="56" r="25.500" class="ring"/><path d="M31.500 47.500h17v17h-17z" class="hole"/><path d="M40 34.500c-4 0-5 5-1.500 5.500 3 .3 3-3.500 1-3.500M40 77.500c4 0 5-5 1.500-5.500-3-.3-3 3.500-1 3.500M18.500 56c0 4 5 5 5.500 1.500.3-3-3.500-3-3.500-1M61.500 56c0-4-5-5-5.500-1.500-.3 3 3.500 3 3.500 1" class="sign"/><path d="M17 45a25.500 25.500 0 0 1 20-14.500" class="shine"/></svg>`;
  function showEnd(o) {
    const n = (ic, label, a, b) => `<span title="${esc(label)}">${icon(ic)}<b>${a}</b><i>/ ${b}</i></span>`;
    endIn.innerHTML = o.time ? `<div class="sky-score">${o.medal ? coin(o.medal) : ''}<div><h1>${esc(o.medal ? t('medal.' + o.medal) : t('end'))}</h1><p class="sky-big">${clock(o.time, true)}</p><p class="sky-note">${[o.newBest ? t('newBest') : o.best ? `${t('best')} ${clock(o.best, true)}` : '', o.next && t('toMedal', { s: String(o.next.s).replace('.', t.lang === 'nl' ? ',' : '.'), m: t('medal.' + o.next.medal) })].filter(Boolean).map(esc).join('<br>')}</p></div></div>` : `<h1>${esc(t('end'))}</h1>`;
    endIn.innerHTML += `<div class="sky-found">${n('lantern', t('lanterns'), o.lanterns, o.allLanterns)}${n('dumpling', t('dumplings'), o.gems, o.allGems)}</div>`;
  }
  const load = mk('sky-view sky-load', `<div><span class="sky-seal is-big" aria-hidden="true">云</span><p>${esc(t('loading'))}</p><div class="sky-line-load"><i></i></div></div>`), bar = load.querySelector('.sky-line-load i');
  const wrong = mk('sky-view sky-wrong', `<section class="sky-paper"><h1>${esc(t('errTitle'))}</h1><p>${esc(t('errText'))}</p>${wide('exit', t('back'), 'is-main')}</section>`);

  // ------------------------------------------------------------ help: next to a button
  const hint = mk('sky-hint', '<div class="sky-hint-in"></div>'), hintIn = hint.firstChild; let hintNow = null;
  const PLACE = { move: 'stick', look: 'look', rope: 'jump', jump: 'jump', jump2: 'jump', glide: 'jump', wall: 'jump', long: 'jump', slide: 'act', dive: 'act', smash: 'act' };
  function showHint(k, touch, where) { // where(name): the button itself
    if (hintNow === k) return; if (hintNow) { const e = where(PLACE[hintNow]); e?.classList.remove('is-hint', 'is-hold'); } hintNow = k; hint.classList.toggle('is-on', !!k); if (!k) return;
    const p = PLACE[k], ic = { move: 'hand', look: 'hand', glide: 'glide', wall: 'wall', rope: 'rope', jump: 'jump', jump2: 'jump2', long: 'jump', slide: 'slide', smash: 'slide', dive: 'dive' }[k], key = t('key.' + (p === 'stick' ? 'move' : p));
    hint.dataset.at = touch ? p : 'keys'; hint.dataset.k = k; hintIn.innerHTML = touch ? (p === 'stick' || p === 'look' ? `<span class="sky-swipe">${icon('hand')}</span>` : '') + `<b>${esc(t('hint.' + k))}</b>` : `<kbd>${esc(key)}</kbd>${icon(ic)}<b>${esc(t('hint.' + k))}</b>`;
    const e = touch && where(p); if (e) { e.classList.add('is-hint'); if (k === 'glide') e.classList.add('is-hold'); const r = e.getBoundingClientRect(), q = root.getBoundingClientRect(); hint.style.setProperty('--x', `${q.right - r.left + 12}px`); hint.style.setProperty('--y', `${q.bottom - r.bottom + r.height / 2}px`); }
  }

  const cloud = mk('sky-cloud'), views = { load, home, who, sets, pause, end, wrong };
  root.append(hud, hint, cloud, ...Object.values(views)); let at = null;

  // ------------------------------------------------------------ taps
  const click = e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return; const d = b.dataset; on.tap();
    if (d.do) on[d.do](); else if (d.mode) on.mode(d.mode); else if (d.who) on.look({ who: d.who }, 'who'); else if (d.palette) on.look({ palette: +d.palette }, 'palette'); else if (d.umbrella) on.look({ umbrella: +d.umbrella }, 'umbrella');
    else if (d.quality) { for (const q of b.parentNode.children) q.setAttribute('aria-checked', String(q === b)); on.set({ quality: d.quality }); }
  };
  const slide = e => { const i = e.target; if (!i.dataset?.set) return; if (i.type === 'range') { i.style.setProperty('--v', `${(i.value - i.min) / (i.max - i.min) * 100}%`); on.set({ [i.dataset.set]: +i.value }); } else on.set({ [i.dataset.set]: i.checked }); };
  root.addEventListener('click', click); root.addEventListener('input', slide);

  return {
    on, setMode, showLook, showSettings, showEnd,
    show(name) { if (at === name) return; at = name; for (const k in views) views[k].classList.toggle('is-on', k === name); root.dataset.view = name || 'play'; if (name && name !== 'load' && !root.classList.contains('is-touch')) views[name]?.querySelector('.is-main, [data-do=done]')?.focus({ preventScroll: true }); else doc.activeElement?.blur?.(); },
    get view() { return at; },
    loading(k) { bar.style.transform = `scaleX(${Math.min(1, k).toFixed(3)})`; },
    timed(v) { root.classList.toggle('is-timed', v); },
    hud(l, al, g, ag, time, delta) { // time: seconds, or null without a clock; delta: how far you are before (-) or behind (+) your ghost
      const a = put(nl, 'l', `${l}/${al}`), b = put(ng, 'g', `${g}/${ag}`); if (a && was.n) pop(nl.parentNode); if (b && was.n) pop(ng.parentNode); was.n = 1;
      if (time != null) { put(tm, 't', clock(time)); const d = delta == null ? '' : `${delta <= 0 ? '−' : '+'}${Math.abs(delta).toFixed(1).replace('.', t.lang === 'nl' ? ',' : '.')}`; if (put(dl, 'd', d)) dl.className = delta <= 0 ? 'is-good' : ''; }
    },
    hint: showHint, cloud(v, quick = false) { cloud.classList.toggle('is-quick', quick); cloud.classList.toggle('is-on', v); },
    destroy() { root.removeEventListener('click', click); root.removeEventListener('input', slide); for (const e of [hud, hint, cloud, ...Object.values(views)]) e.remove(); },
  };
}

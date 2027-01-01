// WOLKENTUIN: the settings. One page in the book: the game itself, fighting, the controller. In a fight the same rows lie on a small
// sheet of their own, with the way out of the fight.
//   createSettings(ctx) -> { html(), after(sheet), tap(data), input(target), open(), leave(), frame() }   ctx: echo/book.js
//   createPause({ root, t, settings, back, leave, touch }) -> { show(), hide(), open, dispose() }          for combat/integration.js
import { esc } from '../ui.js';
import { icon } from '../icons.js';
import { PAD } from '../combat/controller.js';
import { loadPrefs, savePrefs } from '../combat/preferences.js';
import { statsOf } from './rules/hero.js';
import { say as words } from './words_you.js';

// How the book looks. A fight needs it as well (the small sheet, the line after a new level), so it comes with whichever is first
export const styles = typeof document === 'undefined' || !document.head ? null : Promise.all(['you.css', 'skills.css', 'pals.css'].map(n => new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./' + n, import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); setTimeout(ok, 2500); })));

const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'], CHOICE = { assist: [[0, 'set.off'], [0.5, 'set.half'], [1, 'set.on']], signs: [['calm', 'set.calm'], ['strong', 'set.strong']], particles: [['auto', 'set.auto'], ['low', 'set.few'], ['high', 'set.many']] };

// The rows about fighting, for both places. P: the choices of this device (combat/preferences.js)
function rows(P, say) {
  const seg = (k, name) => `<div class="sky-line"><span>${esc(say(name))}</span><div class="sky-two sky-seg" role="radiogroup" aria-label="${esc(say(name))}">${CHOICE[k].map(([v, q]) => `<button type="button" role="radio" data-pref="${k}" data-v="${v}" aria-checked="${P[k] === v}">${esc(say(q))}</button>`).join('')}</div></div>`;
  return {
    fight: () => seg('assist', 'set.assist') + seg('signs', 'set.signs') + seg('particles', 'set.bits') + `<label class="sky-line"><span>${esc(say('set.flash'))}</span><input type="checkbox" role="switch" data-pref="reduced" ${P.reduced ? 'checked' : ''}><i class="sky-switch"></i></label>`,
    pad: () => Object.keys(PAD).filter(k => k !== 'mate').map(k => `<label class="sky-line"><span>${esc(say('pad.' + k))}</span><select data-pad="${k}">${NAMES.map((n, i) => (i === 8 || i === 9 ? '' : `<option value="${i}" ${P.pad[k] === i ? 'selected' : ''}>${n}</option>`)).join('')}</select></label>`).join(''),
    how: touch => (touch ? ['how.touch1', 'how.touch2'] : ['how.keys1', 'how.keys2']).map(k => `<p class="st-how">${esc(say(k))}</p>`).join(''),
    // a choice was made -> draw again?
    set(e) { const { pref, pad, v } = e.dataset; if (pad) { const n = +e.value, other = Object.keys(PAD).find(k => P.pad[k] === n); if (other) P.pad[other] = P.pad[pad]; P.pad[pad] = n; } else if (pref) P[pref] = e.type === 'checkbox' ? e.checked : pref === 'assist' ? +v : v; else return false; savePrefs(P); return true; },
  };
}

export function createSettings(ctx) {
  const { t, save, hooks, say, audio } = ctx, P = () => hooks.fight?.()?.settings || (own ||= loadPrefs()); let own = null, open = '';
  const part = () => rows(P(), say), slide = (k, a, b, v) => `<label class="sky-line"><span>${esc(t(k === 'sfx' ? 'sound' : k))}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="0.05" value="${v}" style="--v:${(v - a) / (b - a) * 100}%"></label>`, flip = (k, v) => `<label class="sky-line"><span>${esc(t(k))}</span><input type="checkbox" role="switch" data-set="${k}" ${v ? 'checked' : ''}><i class="sky-switch"></i></label>`;
  const mates = () => { const F = save.settings.together && hooks.friends?.(), n = F?.names || []; return !F ? t('together.what') : n.length ? t('together.with', { n: n.join(ctx.zh ? '、' : ', ') }) : t(F.state === 'on' ? 'together.alone' : F.state === 'none' ? 'together.none' : 'together.wait'); }; // who is here now, or what the switch does
  const fold = (k, title, inner) => `<button type="button" class="st-fold" data-fold="${k}" aria-expanded="${open === k}"><span>${esc(say(title))}</span>${icon('back')}</button>${open === k ? `<div class="st-in">${inner()}</div>` : ''}`; let sheet = null;
  // GUESTS: inviting people from outside, for the owner only (the service decides that again at every question)
  let guests = null, asked = false; const invite = v => { if (guests) { if (guests.node.parentNode !== v) { v.append(guests.node); guests.load(); } } else if (!asked) { asked = true; import('./invite.js').then(m => { guests = m.createInvite({ zh: ctx.zh, host: hooks.host, audio }); }, () => { asked = false; }); } };
  return {
    html() {
      const s = save.settings, q = part();
      return `<div class="st sky-roll"><h1>${esc(say('tab.set'))}</h1>${ctx.hero()?.tester ? `<label class="sky-line"><span>${esc(say('set.open'))}</span><input type="checkbox" role="switch" data-open-all ${ctx.hero().open ? 'checked' : ''}><i class="sky-switch"></i></label>` : ''}${slide('sfx', 0, 1, s.sfx)}${slide('music', 0, 1, s.music)}<div class="sky-line"><span>${esc(t('picture'))}</span><div class="sky-two sky-seg" role="radiogroup">${['auto', 'low', 'medium', 'high'].map(k => `<button type="button" role="radio" data-quality="${k}" aria-checked="${s.quality === k}">${esc(t('picture.' + k))}</button>`).join('')}</div></div>${slide('sens', 0.4, 2, s.sens)}${flip('shake', s.shake)}${flip('haptics', s.haptics)}${flip('minimap', s.minimap !== false)}${flip('helmet', s.helmet !== false)}${flip('saver', s.saver)}
        ${hooks.together ? `${flip('together', s.together)}<p class="sky-line sky-mates" data-mates>${esc(mates())}</p>` : ''}
        ${ctx.hero()?.tester && hooks.host ? fold('invite', 'set.invite', () => '<div data-invite></div>') : ''}${fold('fight', 'set.fight', q.fight)}${fold('how', 'set.how', () => q.how(ctx.touch()))}${fold('pad', 'set.pad', q.pad)}
        <p class="sky-line sky-runs"><span>${esc(t('runs'))}</span><b>${esc(hooks.runs?.() || '')}</b></p><button type="button" class="sky-link sky-leave" data-leave>${esc(t('leave'))}</button></div>`;
    },
    after(s) { sheet = s; }, view: () => '', open(f) { if (f === 'fight') open = 'fight'; ctx.figure({ stats: statsOf(ctx.hero()), focus: null, hold: false }); }, leave() {}, changed() {},
    tap(d, e) {
      if (d.fold) { open = open === d.fold ? '' : d.fold; audio.play?.('tap'); return true; }
      if (d.quality) { hooks.set({ quality: d.quality }); audio.play?.('tap'); return true; }
      if (d.pref) { audio.play?.('tap'); return part().set(e.target.closest('button')); }
      if ('leave' in d) hooks.leave(); return false;
    },
    input(i) { // a slider, a switch or a button of the controller -> draw again
      if ('openAll' in i.dataset) { ctx.send({ open: i.checked }).then(ok => { if (!ok) i.checked = !i.checked; else audio.play?.('check'); }); return false; }
      const k = i.dataset.set; if (!k) return part().set(i) && !!i.dataset.pad;
      if (i.type === 'range') { i.style.setProperty('--v', `${(i.value - i.min) / (i.max - i.min) * 100}%`); hooks.set({ [k]: +i.value }); return false; }
      hooks.set({ [k]: i.checked }); if (k === 'shake') { const p = P(); p.shake = i.checked; savePrefs(p); } return false;
    },
    frame() { const e = sheet?.querySelector('[data-mates]'), m = e && mates(); if (e && e.textContent !== m) e.textContent = m; const v = sheet?.querySelector('[data-invite]'); if (v) invite(v); },
  };
}

// In a fight there is no book: one small sheet over the field, and behind it you still see where you stand.
export function createPause({ root, t, settings, back, leave }) {
  const box = document.createElement('div'), zh = t.lang === 'zh', say = (k, o) => words(zh, k, o); box.className = 'st-pause'; box.hidden = true; root.append(box);
  const draw = () => {
    const q = rows(settings, say), y = box.querySelector('.sky-roll')?.scrollTop || 0;
    box.innerHTML = `<section class="sky-paper" role="dialog" aria-modal="true" aria-label="${esc(say('set.fight'))}"><div class="sky-roll">${q.fight()}${q.how(root.classList.contains('is-touch'))}${root.classList.contains('is-pad') ? `<h2>${esc(say('set.pad'))}</h2>${q.pad()}` : ''}</div>
      <div class="st-two"><button type="button" class="sky-bar is-main" data-p="back"><span>${esc(say('set.back'))}</span></button><button type="button" class="sky-bar is-red" data-p="leave"><span>${esc(say('set.leave'))}</span></button></div></section>`; box.querySelector('.sky-roll').scrollTop = y;
  };
  box.onclick = e => { if (e.target === box) return back(); const b = e.target.closest('button'), d = b?.dataset; if (!d) return; if (d.p === 'back') back(); else if (d.p === 'leave') leave(); else if (d.pref && rows(settings, say).set(b)) draw(); };
  box.onchange = e => { if (rows(settings, say).set(e.target) && e.target.dataset.pad) draw(); };
  return { show() { box.hidden = false; draw(); if (!root.classList.contains('is-touch')) box.querySelector('[data-p=back]').focus({ preventScroll: true }); }, hide() { box.hidden = true; box.replaceChildren(); }, get open() { return !box.hidden; }, dispose() { box.remove(); } };
}

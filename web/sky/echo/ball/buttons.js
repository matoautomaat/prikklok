// TABLE TENNIS under the right thumb: HIT, SMASH with a ring that fills while it cools, and the bar of the serve. The glass itself is felt by swing.js: these are only
// pictures, and spot(x, y) says on which of them a finger came down. Each explains itself once, and then never again.
//   const B = createButtons(bar, t, document)      B.spot(x, y) -> 'hit' | 'smash' | ''      B.show({ cool, on, bar, held })  every picture      B.press(kind)      B.done(kind)  you did it: its hint is over      B.word(k)
import { COOL, GREEN, MID, YELLOW } from './special.js';
import { createRest } from '../../combat/glass_rest.js';
export const KEY = 'sky.pong.hints2', pct = v => `${Math.round(v * 1000) / 10}%`;
const FLAME = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 2c1 6 8 9 8 17a9 9 0 0 1-18 0c0-4 2-6 4-9 0 3 1 4 3 5 1-5 0-9 3-13z" fill="#ff7a1a"/><path d="M16 15c1 3 4 4 4 8a4 4 0 0 1-8 0c0-3 3-4 4-8z" fill="#ffe27a"/></svg>', BAT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 4a9.500 9.500 0 0 1 9 16l-2 2-11-11 2-6z" fill="#e2543f"/><path d="M9 11l11 11-3 1-8-8z" fill="#f4d9a4"/><path d="M12 19l3 3-7 7-3-3z" fill="#c98d4b"/><circle cx="26" cy="8" r="3" fill="#fff7e8"/></svg>';
const CSS = `.pb{position:absolute;right:calc(env(safe-area-inset-right,0px) + 18px);bottom:calc(env(safe-area-inset-bottom,0px) + 16px);width:190px;height:236px;pointer-events:none;color:#fff;font:700 12px/1 system-ui,"PingFang SC","Noto Sans SC",sans-serif}
.pb-b{position:absolute;border-radius:50%;display:grid;place-items:center;align-content:center;gap:2px;background:rgba(28,34,38,.62);box-shadow:inset 0 0 0 2px rgba(255,255,255,.4);transition:transform .08s}.pb-b.is-in{transform:scale(.9)}.pb-b svg{width:46%;display:block}
.pb-hit{right:0;bottom:0;width:88px;height:88px}.pb-smash{right:6px;bottom:104px;width:72px;height:72px;box-shadow:none;background:radial-gradient(circle,rgba(110,34,16,.92) 0 60%,transparent 61%),conic-gradient(#ffb52e calc(var(--k)*360deg),rgba(28,34,38,.6) 0)}
.pb-hit.is-now{background:rgba(214,84,18,.9);box-shadow:inset 0 0 0 3px #ffe27a,0 0 18px 4px rgba(255,140,40,.75)}
.pb-hit.is-busy{opacity:.42;transform:scale(.88)}
.pb-smash.is-cool svg{filter:grayscale(1) brightness(.75)}.pb-smash{isolation:isolate}.pb-smash::before{content:'';position:absolute;inset:0;z-index:-1;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle,#983917 0 60%,transparent 61%),#ffe23a;box-shadow:0 0 14px rgba(255,140,40,.8)}.pb-smash:not(.is-cool)::before{animation:pb-r 1.6s ease-in-out infinite}.is-saving .pb-smash::before{animation-play-state:paused!important}@keyframes pb-r{50%{opacity:1}}
.pb-bar{position:absolute;right:112px;bottom:0;width:36px;height:204px;border-radius:18px;overflow:hidden;box-shadow:0 0 0 3px rgba(28,34,38,.7);background:linear-gradient(0deg,#d8432f ${pct(MID - YELLOW)},#f6c33a 0 ${pct(MID - GREEN)},#35c26b 0 ${pct(MID + GREEN)},#f6c33a 0 ${pct(MID + YELLOW)},#d8432f 0)}
.pb-m{position:absolute;right:104px;bottom:0;width:52px;height:8px;margin-bottom:-4px;border-radius:4px;background:#fff;box-shadow:0 0 0 2px #20262a;will-change:transform}.pb-bar[hidden],.pb-m[hidden]{display:none}.pb-m.is-green{box-shadow:0 0 0 2px #20262a,0 0 14px 5px #7dffad}
.pb-w{position:absolute;right:164px;bottom:92px;font-size:20px;white-space:nowrap;text-shadow:0 1px 5px rgba(0,0,0,.7);opacity:0}
.pb-t{position:absolute;padding:8px 11px;border-radius:14px;background:rgba(28,34,38,.86);font-weight:600;font-size:13px;line-height:1.25;width:max-content;max-width:184px;text-align:left}.pb-t[hidden]{display:none}.pb-t[data-k=hit]{right:98px;bottom:22px}.pb-t[data-k=smash]{right:88px;bottom:118px}.pb-t[data-k=bar]{right:168px;bottom:126px;max-width:150px}
.is-pong .sky-act{right:auto!important;left:50%!important;bottom:auto!important;top:calc(env(safe-area-inset-top,0px) + 10px)!important;transform:translateX(-50%)!important;max-width:none!important}.is-pong .sky-act .sky-do{min-height:36px;padding-top:0;padding-bottom:0}.is-pong .sky-act kbd,.is-pong .sky-act .sky-tag{display:none!important}
@media (orientation:portrait){.pb-t[data-k=bar]{right:160px;bottom:64px}.pb{bottom:calc(env(safe-area-inset-bottom,0px) + 26px)}.is-pong .sky-act{left:calc(env(safe-area-inset-left,0px) + 10px)!important;top:calc(env(safe-area-inset-top,0px) + 54px)!important;transform:none!important}}`;
export function createButtons(host, t, doc = host.ownerDocument) {
  const win = globalThis; if (!doc.getElementById('pb-css')) { const e = doc.createElement('style'); e.id = 'pb-css'; e.textContent = CSS; doc.head.append(e); }
  const box = doc.createElement('div'); box.className = 'pb'; box.innerHTML = `<div class="pb-bar" hidden></div><div class="pb-m" hidden></div><div class="pb-w"></div><div class="pb-b pb-smash">${FLAME}<span>${t('pp.b.smash')}</span></div><div class="pb-b pb-hit">${BAT}<span>${t('pp.b.hit')}</span></div><div class="pb-t" hidden></div>`; host.append(box);
  const q = k => box.querySelector('.pb-' + k), hit = q('hit'), smash = q('smash'), rail = q('bar'), mark = q('m'), word = q('w'), tip = q('t'), was = {}; let tall = 204; const put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  let known; try { known = JSON.parse(win.localStorage.getItem(KEY)) || {}; } catch { known = {}; } const keep = () => { try { win.localStorage.setItem(KEY, JSON.stringify(known)); } catch { /* closed */ } };
  const rest = createRest(host.closest?.('.sky') || host, box, ['pb-r']); // the glow lies ready in a layer of its own and only comes and goes: a filter is worked out again for every picture of the glass
  return {
    el: box, known,
    spot(x, y) { for (const [k, e, more] of [['smash', smash, 6], ['hit', hit, 10]]) { const r = e.getBoundingClientRect(); if (Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2) < r.width / 2 + more) return k; } return ''; },
    press(k) { hit.classList.toggle('is-in', k === 'hit'); smash.classList.toggle('is-in', k === 'smash'); },
    show({ cool = 0, bar = null, hint = '', alarm = false, busy = false }) {
      rest.step();
      put('u', busy, v => hit.classList.toggle('is-busy', v));
      put('a', alarm, v => hit.classList.toggle('is-now', v));
      put('k', Math.round((1 - cool / COOL) * 60) / 60, v => smash.style.setProperty('--k', v)); put('c', cool > 0, v => smash.classList.toggle('is-cool', v)); put('b', !bar, v => { rail.hidden = mark.hidden = v; if (!v) tall = rail.offsetHeight; }); // asking how tall it is lays out the whole page: once, when it comes
      if (bar) { mark.style.transform = `translateY(${(-bar.p * tall).toFixed(1)}px)`; put('g', bar.grade === 'green', v => mark.classList.toggle('is-green', v)); }
      const k = hint && !known[hint] ? hint : ''; put('t', k, v => { tip.hidden = !v; if (v) { tip.dataset.k = v; tip.textContent = t('pp.tip.' + v); } });
    },
    done(k) { if (!known[k]) { known[k] = 1; keep(); } },
    word(k) { word.textContent = t('pp.' + k); word.style.color = k === 'green' || k === 'exact' ? '#8dffb4' : k === 'early' || k === 'late' ? '#ffe08a' : '#ffb3a6'; word.animate?.([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.2 }, { opacity: 1, transform: 'scale(1)', offset: 0.75 }, { opacity: 0 }], { duration: 900 }); },
    dispose() { box.remove(); },
  };
}

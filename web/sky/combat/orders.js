// Who walks with you helps by itself (rt_assist.js). The order is still there on E or on a controller: a tap is help now,
// held it is wait, or go on. On the glass there is no button for it; here is the small sign, and a button if there is one.
import { BY_ID, FAMILIES } from '../echo/rules/species.js';
import { nameOf } from '../echo/rules/grow.js';
import { icon } from '../icons.js';

// Who can help, and how long until the first one can. c.next is the moment (F.t) at which somebody is ready.
// spans: how long that wait was when it began, so the ring runs evenly for every kind.
export function readiness(F, spans = new WeakMap()) {
  let left = Infinity, part = 0, first = null, ready = 0;
  for (const c of F.companions) {
    const wait = Math.max(0, c.next - F.t), was = spans.get(c);
    if (!was || was.next !== c.next) spans.set(c, { next: c.next, span: Math.max(wait, .001) });
    if (wait <= 0) ready++;
    if (wait < left) { left = wait; first = c; part = wait / spans.get(c).span; }
  }
  return { count: F.companions.length, ready, first, hold: !!F.hold, left: first ? left : 0, part: first ? Math.min(1, part) : 0 };
}

// What the sign says when nobody can help, and when they start or stop waiting.
export function signOf(ev, word) {
  if (ev.type === 'hold') return ev.on ? word('Ze wachten op jouw tik', '伙伴待命，点一下才帮忙') : word('Ze helpen weer vanzelf', '伙伴会自动帮忙');
  if (ev.type !== 'nohelp') return '';
  if (ev.wait == null) return word('Er loopt niemand mee', '没有伙伴同行');
  if (ev.wait <= 0) return word('Nog te ver weg', '离得太远了');
  const n = Math.ceil(ev.wait);
  return n === 1 ? word('Nog 1 tel', '还要 1 秒') : word(`Nog ${n} tellen`, `还要 ${n} 秒`);
}

export const HINT = word => word('Tik: help nu · Vasthouden: wachten', '点一下：帮忙 · 长按：待命');
const KEY = 'sky.combat.orders'; // the hint goes away for good once you used the button

export function createOrders({ button, sign, word, zh, memory = globalThis.localStorage, settings = {} }) {
  const face = button?.querySelector('.rt-face-of'), dots = button?.querySelector('.rt-dots');
  let spans = new WeakMap(), timer = 0, shown = null, count = -1, known = true, hinted = 0;
  try { known = !!memory?.getItem(KEY); } catch { /* private window */ }
  const learn = () => { if (known) return; known = true; try { memory?.setItem(KEY, '1'); } catch { /* then it is said once more */ } };
  function say(text, time = 1.5, no = false) {
    if (sign.textContent !== text) sign.textContent = text;
    sign.classList.add('on'); timer = time;
    if (no && !settings.reduced) button?.animate?.([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], 240);
  }
  return {
    begin(F) {
      spans = new WeakMap(); shown = null; count = -1; timer = 0; sign.classList.remove('on');
      if (button) button.hidden = !F.companions.length;
      hinted = known || !button || button.hidden ? 0 : .8; // not before the first look at the animal
    },
    update(F, events, dt) {
      for (const ev of events) {
        if (ev.type === 'help') { learn(); button?.animate?.([{ filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }], 340); }
        const text = signOf(ev, word); if (!text) continue;
        if (ev.type === 'hold') learn();
        say(text, ev.type === 'hold' ? 2 : 1.5, ev.type === 'nohelp');
      }
      if (hinted > 0 && !known && (hinted -= dt) <= 0) say(HINT(word), 5);
      if (timer > 0 && (timer -= dt) <= 0) sign.classList.remove('on');
      if (!button || button.hidden) return;
      const s = readiness(F, spans);
      if (s.first !== shown) { // whose turn it is: the colour of its family, and its name for who listens to the screen
        shown = s.first; const kind = BY_ID[shown.species], name = kind ? nameOf({ species: shown.species, stage: 0 }, zh) : '';
        button.style.setProperty('--tone', FAMILIES[shown.family || kind?.family]?.color || '#3c7581');
        button.setAttribute('aria-label', word('Hulp van ', '请伙伴帮忙：') + name);
      }
      if (s.count !== count) { count = s.count; dots.replaceChildren(...Array.from({ length: count > 1 ? count : 0 }, () => document.createElement('b'))); }
      for (let i = 0; i < dots.children.length; i++) dots.children[i].classList.toggle('on', i < s.ready);
      const ring = Math.round((1 - s.part) * 100) + '%';
      if (button.dataset.ring !== ring) { button.dataset.ring = ring; button.style.setProperty('--ring', ring); }
      button.classList.toggle('is-ready', s.ready > 0);
      if (button.classList.contains('is-waiting') !== s.hold) {
        button.classList.toggle('is-waiting', s.hold); button.setAttribute('aria-pressed', String(s.hold));
        face.innerHTML = icon('paw') + (s.hold ? '<em></em>' : '');
      }
    },
    end() { sign.classList.remove('on'); timer = 0; },
  };
}

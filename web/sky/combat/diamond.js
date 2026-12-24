// The four buttons of a fight: the weapon below, three spells left, up and right. Outside a fight only the weapon stays,
// in the same place, and only as long as there is something to fight around you (armed.js). What a button shows comes from the fight itself; it never decides anything.
import { SPELLS, priceOf } from '../echo/rules/spells.js';
import { SKILLS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';

export const FOLD = 90; // ticks after the last foe before the spells go back into the weapon
const PLACES = ['left', 'up', 'right'];
const PADS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '', '', 'L3', 'R3', '↑', '↓', '←', '→'];

// Sizes for a glass of w x h. Touch grows with the screen, a mouse needs no big target.
export function sizes(w, h, touch = true) {
  const s = touch ? Math.round(Math.min(64, Math.max(56, Math.min(.16 * w, .18 * h)))) : 50;
  return { s, a: Math.round(s * 1.18) };
}

// What the button of this spell has to tell, from the state of the fight alone.
//   full 0..1: how much of the price is there · ring 0..1 or -1: something runs · held: under your finger now
//   dots / most: extra cuts or releases that still come
export function stateOf(F, id) {
  const h = F.hero, sp = SPELLS[id] || {}, out = { full: 1, ring: -1, held: false, on: false, dots: 0, most: 0 };
  const price = priceOf(id, F.stats.cdr), a = h.action, left = o => Math.max(0, Math.min(1, (o.until - F.t) / (o.most || 1)));
  if (Number.isFinite(h.breath)) out.full = price > 0 ? Math.max(0, Math.min(1, h.breath / price)) : 1;
  else if (h.cd?.[id] > 0) out.full = Math.max(0, 1 - h.cd[id] / (SKILLS[id]?.cd || 1)); // a fight without Adem
  if (a?.kind === 'channel' && a.skill === id) {
    out.held = true;
    out.ring = Number.isFinite(a.charge) ? a.charge : Math.max(0, 1 - a.t / (a.duration || sp.busy / 60 || 1));
  } else if (id === 23 && h.ward) { out.on = true; out.ring = 1; }
  else if (id === 40 && h.rage) { out.on = true; out.ring = left(h.rage); }
  else if (id === 44 && h.still) { out.on = true; out.ring = left(h.still); }
  else if (id === 41 || id === 45) {
    const kind = id === 41 ? 'blade' : 'fox', mine = (F.aids || []).filter(q => q.kind === kind);
    if (mine.length) {
      out.on = true; out.ring = Math.max(...mine.map(q => left({ until: q.until, most: q.until - q.born })));
      if (id === 41) out.dots = mine.length;
    }
  }
  const p = h.prime?.[id]; if (p?.left > 0) { out.dots = p.left; out.most = p.most; out.on = true; out.ring = Math.max(0, out.ring); }
  return out;
}

// root: the whole game (sizes and which hand plays); parent: where the buttons go
export function createDiamond({ root, parent = root, word, zh = false, settings = {}, touch = () => root.classList.contains('is-touch') }) {
  const box = document.createElement('div');
  const ring = '<svg class="rt-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29.500" pathLength="100"/></svg>';
  box.className = 'rt-diamond';
  box.innerHTML = PLACES.map((p, i) => `<button type="button" data-rt-key="skill${i}" class="rt-spell is-${p}"><span class="rt-dull"></span><span class="rt-lit"></span>${ring}<em></em><kbd></kbd></button>`).join('')
    + `<button type="button" data-rt-key="attack" class="rt-weapon" aria-label="${word('Aanvallen', '攻击')}">${glyph('blade')}<kbd></kbd></button>`;
  parent.append(box);
  const spells = [0, 1, 2].map(i => box.querySelector(`[data-rt-key=skill${i}]`)), weapon = box.querySelector('.rt-weapon');
  const last = spells.map(() => ({})), tags = [weapon, ...spells].map(b => b.querySelector('kbd'));
  let ids = [], calm = 0, hand = '', wide = '';
  const set = (i, k, v, fn) => { if (last[i][k] !== v) { last[i][k] = v; fn(v); } };

  function size(w, h) {
    const t = touch(), { s, a } = sizes(w, h, t), key = s + '/' + a;
    if (key !== wide) { wide = key; root.style.setProperty('--rs', s + 'px'); root.style.setProperty('--ra', a + 'px'); }
    // The real key in the corner: of the keyboard, or of the controller that was used last. Nothing on glass.
    const pad = root.classList.contains('is-pad'), now = t && !pad ? 't' : pad ? 'p' + Object.values(settings.pad || {}).join() : 'k';
    if (now === hand) return;
    hand = now; box.classList.toggle('has-keys', now !== 't');
    ['attack', 'skill0', 'skill1', 'skill2'].forEach((k, i) => { tags[i].textContent = now === 't' ? '' : pad ? PADS[settings.pad[k]] || '' : i ? String(i) : 'J'; });
  }
  function begin(F) {
    calm = 0; ids = F.stats.skills.slice(0, 3);
    spells.forEach((b, i) => {
      const s = SKILLS[ids[i]], art = s ? skillArt(s) : ''; last[i] = {};
      b.hidden = !s; if (!s) return;
      b.children[0].innerHTML = b.children[1].innerHTML = art; b.dataset.element = s.element;
      b.setAttribute('aria-label', (zh ? s.zh : s.name) + (SPELLS[ids[i]]?.how === 'hold' ? word(' · vasthouden', ' · 长按') : ''));
      b.className = 'rt-spell is-' + PLACES[i];
    });
    box.classList.add('is-open');
  }
  const shake = b => { if (!settings.reduced) b.animate?.([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], 110); };
  function update(F, events) {
    ids.forEach((id, i) => {
      const b = spells[i], q = stateOf(F, id), full = q.full >= 1 || q.held;
      set(i, 'p', Math.round(q.full * 100), v => b.style.setProperty('--p', v + '%'));
      set(i, 'full', full, v => {
        b.classList.toggle('is-full', v);
        if (v && F.frame > 2) b.animate?.([{ filter: 'brightness(1.7)', scale: '1.09' }, { filter: 'brightness(1)', scale: '1' }], 300);
      });
      set(i, 'held', q.held, v => b.classList.toggle('is-held', v));
      set(i, 'on', q.on, v => b.classList.toggle('is-on', v));
      set(i, 'ring', q.ring < 0 ? -1 : Math.round(q.ring * 100), v => { b.classList.toggle('has-ring', v >= 0); b.style.setProperty('--ring', Math.max(0, v)); });
      set(i, 'dots', q.dots, v => { b.querySelector('em').innerHTML = '<u></u>'.repeat(Math.min(6, v)); });
    });
    for (const e of events) if (e.type === 'short') { const i = ids.indexOf(e.skill); if (i >= 0) shake(spells[i]); }
    // Nobody left to fight: a moment later the spells go back.
    calm = F.enemies.some(q => q.hp > 0 && q.side !== 'friend') ? 0 : calm + 1;
    box.classList.toggle('is-open', calm < FOLD);
  }
  return {
    el: box, size, begin, update, shake: i => shake(spells[i]),
    // on: the open field; calm: nothing to fight here, or something peaceful to do and no wild animal within your blow
    rest(on, calmNow = false) { box.classList.remove('is-open'); box.classList.toggle('is-ready', on && !calmNow); },
    end() { box.classList.remove('is-open'); },
    dispose() { root.style.removeProperty('--rs'); root.style.removeProperty('--ra'); box.remove(); },
  };
}

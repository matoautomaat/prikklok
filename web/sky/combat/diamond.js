// The five buttons of a fight: the weapon big in the corner, dodge beside it, three spells round it. Outside a fight weapon and
// dodge come in the place of jump and slide as long as there is something to fight around you (armed.js). What a button shows comes from the fight itself; it never decides anything.
import { fullOf } from './rt_chain.js'; // CHAIN
import { SPELLS, classOf, needOf, storeOf, isUltimate, chargesIn } from '../echo/rules/spells.js';
import { SKILLS } from './rt_skills.js';
import { TIMING } from './rt_hero.js';
import { glyph, skillArt, toneOf } from './glyph.js';
import { hueOf } from './own_colour.js';
import { frameArt, classSign } from './class_art.js'; // BAG
import { createRest } from './glass_rest.js';
import { arcsArt, createArcs } from './diamond_charges.js'; // CHARGES

export const FOLD = 90; // ticks after the last foe before the spells go back into the weapon
const PLACES = ['left', 'up', 'right'];
const PADS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '', '', 'L3', 'R3', '↑', '↓', '←', '→'];

// Sizes for a glass of w x h. Touch grows with the screen, a mouse needs no big target.
export function sizes(w, h, touch = true) {
  const s = touch ? Math.round(Math.min(64, Math.max(56, Math.min(.16 * w, .18 * h)))) : 50;
  return { s, a: Math.round(s * 1.4) };
}

// What the button of this spell has to tell, from the state of the fight alone.
//   full 0..1: how far the first use is charged · uses: how many wait · store: how many can · ring 0..1 or -1: something runs · held: under your finger now
//   charges: whole ultimates that wait, 0..3 · whole: the same with what is on its way (1.4)
//   dots / most: extra cuts or releases that still come
const ring01 = v => Math.max(0, Math.min(1, v));
// The pause after a dodge, 1 to 0.
export const pauseOf = F => ring01(F.hero.dodgeCd / (F.hero.cloud?.left ? F.hero.cloud.s.ready : TIMING.dodgeCd));
export function stateOf(F, id) {
  const h = F.hero, sp = SPELLS[id] || {}, out = { full: 1, uses: 1, store: storeOf(id, F.stats.up?.[id]), shut: !!h.rage && id !== 40, ring: -1, held: false, on: false, dots: 0, most: 0, charges: 0, whole: 0 };
  const need = needOf(id, F.stats.cdr, F.stats.up?.[id]), a = h.action, left = o => Math.max(0, Math.min(1, (o.until - F.t) / (o.most || 1)));
  if (h.charge) { out.charges = chargesIn(id, h.charge[id] || 0, need); /* CHARGES */ const n = (h.charge[id] || 0) / need; out.whole = n; out.uses = Math.min(out.store, Math.floor(n + 1e-6)); out.full = Math.max(0, Math.min(1, n)); if (out.uses) out.full = 1; }
  if (a?.kind === 'channel' && a.skill === id) {
    out.held = true;
    out.ring = Number.isFinite(a.charge) ? a.charge : Math.max(0, 1 - a.t / (a.duration || sp.busy / 60 || 1));
  } else if (id === 23 && h.ward) { out.on = true; out.ring = h.ward.left / h.ward.most; }
  else if (id === 1 && h.storm) { out.on = true; out.ring = left(h.storm); }
  else if (id === 19 && h.cloud) { out.on = true; out.ring = left(h.cloud); out.dots = h.cloud.left; }
  else if (id === 40 && h.rage) { out.on = true; out.ring = left(h.rage); }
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

export const put = (e, name, v) => { if (e.classList.contains(name) !== v) e.classList.toggle(name, v); }; // only when it changes: a class written again counts as a change of the page, and this is asked for every picture
// root: the whole game (sizes and which hand plays); parent: where the buttons go
export function createDiamond({ root, parent = root, word, zh = false, settings = {}, touch = () => root.classList.contains('is-touch') }) {
  const box = document.createElement('div');
  const ring = '<svg class="rt-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29.500" pathLength="100"/></svg>';
  box.className = 'rt-diamond';
  box.innerHTML = PLACES.map((p, i) => `<button type="button" data-rt-key="skill${i}" class="rt-spell is-${p}"><span class="rt-dull"></span><span class="rt-lit"></span>${ring}<i></i><em></em><b class="rt-n"></b><s class="rt-class"></s><kbd></kbd></button>`).join('')
    + `<button type="button" data-rt-key="dodge" class="rt-dodge" aria-label="${word('Dodge', '闪避')}">${glyph('dodge', '#9fe6d2')}${ring}<kbd></kbd></button>`
    + `<button type="button" data-rt-key="attack" class="rt-weapon" aria-label="${word('Attack', '攻击')}">${glyph('blade')}<kbd></kbd></button>`;
  parent.append(box);
  const spells = [0, 1, 2].map(i => box.querySelector(`[data-rt-key=skill${i}]`)), weapon = box.querySelector('.rt-weapon'), dodge = box.querySelector('.rt-dodge');
  const last = spells.map(() => ({})), arcs = [], /* CHARGES */ tags = [weapon, ...spells, dodge].map(b => b.querySelector('kbd'));
  let pause = -1, ids = [], calm = 0, hand = '', wide = '';
  const set = (i, k, v, fn) => { if (last[i][k] !== v) { last[i][k] = v; fn(v); } };

  function size(w, h) {
    const t = touch(), { s, a } = sizes(w, h, t), key = s + '/' + a;
    if (key !== wide) { wide = key; root.style.setProperty('--rs', s + 'px'); root.style.setProperty('--ra', a + 'px'); }
    // The real key in the corner: of the keyboard, or of the controller that was used last. Nothing on glass.
    const pad = root.classList.contains('is-pad'), now = t && !pad ? 't' : pad ? 'p' + Object.values(settings.pad || {}).join() : 'k';
    if (now === hand) return;
    hand = now; box.classList.toggle('has-keys', now !== 't');
    ['attack', 'skill0', 'skill1', 'skill2', 'dodge'].forEach((k, i) => { tags[i].textContent = now === 't' ? '' : pad ? PADS[settings.pad[k]] || '' : ['J', '1', '2', '3', '⇧'][i]; });
  }
  let held = 'sword'; const hold = (kind = 'sword') => { if (kind === held) return; held = kind; weapon.dataset.kind = kind; weapon.querySelector('.rt-art').outerHTML = glyph(kind); }; // the button shows what you hold
  function begin(F) {
    hold(F.stats.family);
    calm = 0; ids = F.stats.skills.slice(0, 3);
    spells.forEach((b, i) => {
      const s = SKILLS[ids[i]], art = s ? skillArt(s, F.stats.who) : '', glow = s && hueOf(F.stats.who, ids[i]); last[i] = {};
      b.hidden = !s; if (!s) return;
      b.children[0].innerHTML = b.children[1].innerHTML = art; b.dataset.element = toneOf(s); if (glow) b.style.setProperty('--glow', glow); else b.style.removeProperty('--glow'); b.dataset.class = classOf(ids[i]); b.querySelector('.rt-class').innerHTML = frameArt(classOf(ids[i])) + classSign(classOf(ids[i])); // BAG: the frame and sign of its class, as on the page of your skills
      arcs[i]?.end(); arcs[i] = null; if (isUltimate(ids[i])) { b.querySelector('.rt-class').insertAdjacentHTML('afterbegin', arcsArt()); arcs[i] = createArcs(b, word, () => settings.reduced); } // CHARGES
      b.setAttribute('aria-label', (zh ? s.zh : s.name));
      b.className = 'rt-spell is-' + PLACES[i];
    });
    box.classList.add('is-open');
  }
  const shake = b => { if (!settings.reduced) b.animate?.([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], 110); };
  // now: 1 just dodged, 0 ready again
  function rests(now) {
    const v = Math.round(ring01(now) * 100); if (v === pause) return;
    if (!v && pause > 0) dodge.animate?.([{ filter: 'brightness(1.9)', scale: settings.reduced ? '1' : '1.12' }, { filter: 'brightness(1)', scale: '1' }], 260); // you can again
    pause = v; dodge.classList.toggle('is-wait', v > 0); dodge.classList.toggle('has-ring', v > 0); dodge.style.setProperty('--ring', 100 - v);
  }
  // CHAIN: the weapon kept pressed fills a ring round its button; full: let go
  let got = 0; function gathers(F) { const g = F.hero.gather || 0, v = g > .07 ? Math.round(Math.min(1, g / fullOf(F)) * 50) : 0; if (v === got) return; got = v; weapon.classList.toggle('is-gather', v > 0); weapon.classList.toggle('is-whole', v === 50); weapon.style.setProperty('--gather', v * 2 + '%'); }
  const rest = createRest(root, parent, ['rt-walk', 'rt-burn3', 'rt-told']); // saving the battery
  function update(F, events) {
    rest.step();
    rests(pauseOf(F)); gathers(F);
    ids.forEach((id, i) => {
      const b = spells[i], q = stateOf(F, id), full = !q.shut && (q.full >= 1 || q.held);
      set(i, 'p', Math.round(q.full * 100), v => b.style.setProperty('--fill', v + '%'));
      arcs[i]?.draw(q.whole, q.charges, F.frame > 2); // CHARGES
      set(i, 'full', full, v => {
        b.classList.toggle('is-full', v);
        if (v && F.frame > 2) b.animate?.([{ filter: 'brightness(1.7)', scale: '1.09' }, { filter: 'brightness(1)', scale: '1' }], 300);
      });
      set(i, 'uses', q.store > 1 ? q.uses : 0, v => { b.querySelector('.rt-n').textContent = v || ''; if (v && F.frame > 2) b.querySelector('.rt-n').animate?.([{ scale: '1.6' }, { scale: '1' }], 220); });
      set(i, 'shut', q.shut, v => b.classList.toggle('is-shut', v));
      set(i, 'held', q.held, v => b.classList.toggle('is-held', v));
      set(i, 'on', q.on, v => b.classList.toggle('is-on', v));
      set(i, 'ring', q.ring < 0 ? -1 : Math.round(q.ring * 100), v => { b.classList.toggle('has-ring', v >= 0); b.style.setProperty('--ring', Math.max(0, v)); });
      set(i, 'dots', q.dots, v => { b.querySelector('em').innerHTML = '<u></u>'.repeat(Math.min(6, v)); });
    });
    for (const e of events) if (e.type === 'spent') shake(dodge); else if (e.type === 'short') { const i = ids.indexOf(e.skill); if (i >= 0) { shake(spells[i]); if (e.why === 'short') arcs[i]?.missing(); } }
    // Nobody left to fight: a moment later the spells go back.
    calm = F.enemies.some(q => q.hp > 0 && q.side !== 'friend') ? 0 : calm + 1;
    put(box, 'is-open', calm < FOLD);
  }
  return {
    el: box, size, begin, hold, update, shake: i => shake(spells[i]),
    // on: the open field; calm: nothing to fight here, or something peaceful to do and no wild animal within your blow
    rest(on, calmNow = false, pauseNow = 0) { const foe = !!on && !calmNow; rest.free(); put(box, 'is-open', false); put(box, 'is-ready', foe); put(root, 'rt-foe', foe); if (foe) rests(pauseNow); },
    end() { rest.free(); gathers({ hero: {} }); box.classList.remove('is-open'); },
    dispose() { root.classList.remove('rt-foe'); root.style.removeProperty('--rs'); root.style.removeProperty('--ra'); box.remove(); },
  };
}

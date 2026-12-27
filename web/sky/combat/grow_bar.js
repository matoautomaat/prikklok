// The thin bar under your name (level and points) and the big number when you go up. It hangs in the page of the game itself, so it
// is still there when the bars of the fight have gone. When: grow.js. Looks: grow.css.
import { createGrowth, between } from './grow.js';
import { nextXP } from '../echo/rules/hero.js';
import { shownOf } from '../echo/rules/mood.js'; // LEVELS
import { SKILLS } from './rt_skills.js';
import { safe } from './reward_parts.js';
import { skillArt } from './glyph.js';

export function createGrowBar({ root, plate, word, settings, name, hero }) {
  const el = document.createElement('div'), big = document.createElement('div'), growth = createGrowth();
  el.className = 'rt-grow'; el.hidden = true; el.innerHTML = '<p><b></b><span></span></p><u><i></i></u>';
  big.className = 'rt-up'; big.hidden = true; big.setAttribute('role', 'status'); root.append(el, big);
  const line = document.createElement('div'); line.className = 'rt-xp'; line.innerHTML = '<i></i>'; plate?.after(line); // in a fight: under your name
  const who = el.querySelector('b'), said = el.querySelector('span'), fill = el.querySelector('i'), thin = line.firstChild;
  let shown = null, stood = -1, last = hero();
  const text = b => `${word('Level', '等级')} ${shownOf(last, b.level)} · ${b.full ? 'MAX' : `${b.xp} / ${b.next}`}`; // without the word 'points': your name has to fit beside it
  function step(dt, s) {
    // Points come from a win, a scan, a task: whatever the service said, the hero himself shows it.
    const h = hero(); if (h !== last) { growth.tell(between(last, h)); last = h; }
    const now = growth.step(dt, s), b = s.fight ? null : now.bar, n = nextXP(h.level), k = now.bar ? now.bar.k : n ? Math.min(1, h.xp / n) : 1;
    if (s.fight && k !== stood) { stood = k; thin.style.transform = `scaleX(${k.toFixed(4)})`; }
    if (el.hidden === !!b) { el.hidden = !b; if (b) who.textContent = name(); }
    if (b) { const t = text(b); if (said.textContent !== t) said.textContent = t; fill.style.transform = `scaleX(${b.k.toFixed(4)})`; el.style.opacity = b.fade; }
    if (now.rang) {
      big.innerHTML = `<b>${shownOf(h, now.up.level)}</b><i></i><small>${now.up.full ? 'MAX' : word('Level up', '升级')}</small>${now.up.opened.length ? `<p>${now.up.opened.slice(0, 6).map(id => SKILLS[id] ? `<em>${skillArt(SKILLS[id], h.who)}<span>${safe(word(SKILLS[id].name, SKILLS[id].zh))}</span></em>` : '').join('')}</p>` : ''}`;
      big.classList.toggle('is-calm', !!settings.reduced); big.hidden = false;
    }
    if (now.up) big.style.opacity = now.up.fade; else if (shown) big.hidden = true;
    shown = now.up; return now.rang;
  }
  return { step, get waiting() { return growth.waiting; }, dispose() { el.remove(); big.remove(); line.remove(); } };
}

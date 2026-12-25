// WOLKENTUIN: what a new level brought, right after the fight. One small line at the top, that goes by itself: the level, the point, and the pictures
// of what opened. Tap it and the page of your skills opens, at the new one when there is one. Nothing to close, nothing to choose.
//   const L = createLevelUp({ box, zh, audio, open }); L.show(from, to)   open(focus): opens the page    L.hide(), L.dispose()
import { skillArt } from '../combat/glyph.js';
import { SKILLS } from '../combat/rt_skills.js';
import { esc } from '../ui.js';
import { SPELLS, opensAt } from './rules/spells.js';
import { say } from './words_you.js';

const ALL = Object.keys(SPELLS).map(Number), order = (a, b) => opensAt(a) - opensAt(b);
export const brings = (from, to) => ({ level: to, points: Math.max(0, to - from), spells: ALL.filter(id => opensAt(id) > from && opensAt(id) <= to).sort(order) });
export const nextUp = level => { const at = Math.min(...ALL.map(opensAt).filter(n => n > level && n <= 60)); return Number.isFinite(at) ? { level: at, spells: brings(at - 1, at).spells } : null; }; // the next level at which something opens

export const STAYS = 6200, LATER = 900; // it waits until the card with your reward stands
export function lineOf(from, to, zh) { // what it says, apart from the page: { level, points, spells, text }
  const b = brings(from, to), pts = say(zh, b.points === 1 ? 'sk.point' : 'sk.points', { n: b.points });
  return { ...b, text: say(zh, 'sk.level', { n: to }), pts, names: b.spells.map(id => (zh ? SKILLS[id].zh : SKILLS[id].name)) };
}
export function createLevelUp({ box, zh, audio, open, later = LATER }) {
  const el = document.createElement('button'); el.type = 'button'; el.className = 'lv-up'; el.hidden = true; box.append(el); let timer = 0, focus = null;
  const hide = () => { clearTimeout(timer); el.classList.remove('is-on'); el.hidden = true; };
  el.addEventListener('click', () => { hide(); open?.(focus); });
  return {
    show(from, to) {
      if (!(to > from)) return false; hide(); const l = lineOf(from, to, zh); focus = l.spells.length ? { skill: l.spells[0] } : null;
      el.innerHTML = `<span>${esc(l.text)}</span><b>+${esc(l.pts)}</b>${l.spells.slice(0, 2).map(id => `<i>${skillArt(SKILLS[id])}</i>`).join('')}`; el.setAttribute('aria-label', [l.text, l.pts, ...l.names].join(', '));
      timer = setTimeout(() => { el.hidden = false; void el.offsetWidth; el.classList.add('is-on'); audio?.play?.('gem'); timer = setTimeout(() => { el.classList.remove('is-on'); timer = setTimeout(hide, 400); }, STAYS); }, later);
      return true;
    }, hide, dispose() { hide(); el.remove(); }, el,
  };
}

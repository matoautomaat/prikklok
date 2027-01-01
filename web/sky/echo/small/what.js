// WOLKENTUIN, small talk: which words are true now (lines.js), and which line comes next. Nothing is kept: what you did and what was said is forgotten when the page closes.
import { LINES, BYES, WORK } from './lines.js';
const LONG = 600; // seconds in which something you did is still worth a word
const EVER = { fair: 'dusk', haunt: 'dusk' };
export const timeOf = hour => (hour < 7 / 24 ? 'morning' : hour < 13 / 24 ? 'noon' : hour < 18 / 24 ? 'dusk' : 'night'); // rules/clock.js
export const linesFor = guest => (guest ? LINES.filter(r => !WORK.has(r)) : LINES); // GUESTS: nothing about a shift or colleagues
export function createWords({ rand = Math.random, guest = false, lines = linesFor(guest) } = {}) {
  const did = new Map(), used = []; let T = 0;
  const fits = (row, true_) => (true_.has('kid') ? row[0] === 'kid' : !row[0]) || !true_.has('kid') && row[0].split(' ').every(k => true_.has(k));
  return {
    tick(dt) { T += dt; }, did(k) { did.set(k, T); },
    now({ hour = 0.4, weather = 'clear', land = '', area = '' }, tags = '') { const own = EVER[land], s = new Set([own || timeOf(hour), own ? '' : weather, land, area, ...tags.split(' ')]); /* a land with a light of its own has no blue sky to talk about */ for (const [k, at] of did) if (T - at < LONG) s.add(k); s.delete(''); return s; },
    // one that fits exactly (the person, the weather, what you did) comes a little more often than one for everybody; the same one only after all others that fit
    pick(true_) {
      let l = lines.filter(r => fits(r, true_) && !used.includes(r)); if (!l.length) { const all = lines.filter(r => fits(r, true_)); for (const r of all) { const i = used.indexOf(r); if (i >= 0) used.splice(i, 1); } const last = used.at(-1); l = all.filter(r => r !== last); }
      const own = l.filter(r => r[0]), any = l.filter(r => !r[0]), from = own.length && (!any.length || rand() < 0.45) ? own : any.length ? any : own, r = from[Math.floor(rand() * from.length) % from.length]; if (r) used.push(r); return r || null;
    },
    bye: () => BYES[Math.floor(rand() * BYES.length) % BYES.length],
  };
}

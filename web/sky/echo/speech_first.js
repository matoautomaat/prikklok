// WOLKENTUIN: what somebody says, and the line of the quest, win over names, signs and what you picked up. One rule for all: where a label lies over speech it steps back until the place is free again.
// Nothing moves and nothing is lost: the label only fades, and it is there again as soon as the balloon is gone. Looked at five times a second, and only while something is said or a quest is in the line.
//   under(label, strong, edge) -> does it lie over one of these?     Pure.     createSpeechFirst({ root, ui }) -> { look(), dispose() }
// A new label that may lie over speech: one word in WEAK. A new kind of speech: one word in STRONG.
import { SPEAKS } from './tales/clear.js'; // every balloon over a head
export const STRONG = SPEAKS + ', .tl-q, .qu-line:not([hidden]), .qu-card > div, .sky-wish.is-on';
export const WEAK = '.rt-packs i:not([hidden]), .rt-moods i:not([hidden]):not(.is-arrow):not(.is-hot), .sky-place.is-on b, .sky-place.is-on .sky-lv, .sky-act.is-on .sky-tag, .cr-got span';
const HINT = '.sky-hint.is-on', KEY = '.sky-act.is-on .sky-do', EVERY = .2; // a word about the buttons does not lie behind the button of what you can do here
export const under = (a, strong, edge = 2) => strong.some(b => a.left < b.right - edge && a.right > b.left + edge && a.top < b.bottom - edge && a.bottom > b.top + edge);
const CSS = `.sky .sf-under{opacity:0!important;transition:opacity .15s!important}.sky .sky-tag.sf-under{pointer-events:none}`;

export function createSpeechFirst({ root, ui }) {
  const doc = root.ownerDocument, css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css); let back = new Set(), wait = 0;
  const box = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; }, all = q => [...root.querySelectorAll(q)];
  function look() {
    const strong = all(STRONG).map(box).filter(Boolean), keys = all(KEY).map(box).filter(Boolean), now = new Set(), say = (q, s) => { if (s.length) for (const e of all(q)) { const r = box(e); if (r && under(r, s)) now.add(e); } };
    say(WEAK, strong); say(HINT, keys); // first everything is measured, then it is written: the phone puts the page together once
    for (const e of back) if (!now.has(e)) e.classList.remove('sf-under'); for (const e of now) if (!back.has(e)) e.classList.add('sf-under'); back = now;
  }
  const stop = ui.each(dt => { if ((wait -= dt) > 0) return; wait = EVERY; look(); });
  return { look, get hidden() { return back.size; }, dispose() { stop(); for (const e of back) e.classList.remove('sf-under'); back.clear(); css.remove(); } };
}

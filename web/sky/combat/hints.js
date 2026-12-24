// What a new player reads in a fight: one line at a time, beside the thing it is about, and never again once it was done.
// Kept with the other things the guide has said (profile.js: told). `next` only decides, so it can be tested without a page.
import { SPELLS } from '../echo/rules/spells.js';

export const LINES = {
  tap: { at: 'weapon', glass: ['Tik of houd vast: slaan', '点击或长按：攻击'], keys: ['Linkermuisknop of J: slaan', '左键或 J：攻击'], pad: ['X: slaan', 'X：攻击'] },
  swipe: { at: 'free', glass: ['Veeg om te ontwijken', '滑动闪避'], keys: ['Shift + richting, of rechts klikken: ontwijken', 'Shift + 方向，或单击右键：闪避'], pad: ['RB + richting: ontwijken', 'RB + 方向：闪避'] },
  back: { at: 'weapon', glass: ['Nu slaan!', '现在反击！'], keys: ['Nu slaan: linkermuisknop of J', '现在反击：左键或 J'], pad: ['Nu slaan: {a}', '现在反击：{a}'] },
  full: { at: 'spell', glass: ['Vol? Tik voor een spreuk', '亮起时点击施法'], keys: ['Vol? Druk {k} voor een spreuk', '亮起时按 {k} 施法'], pad: ['Vol? Druk {k} voor een spreuk', '亮起时按 {k} 施法'] },
  hold: { at: 'spell', glass: ['Houd vast', '按住'], keys: ['Houd {k} vast', '按住 {k}'], pad: ['Houd {k} vast', '按住 {k}'] },
};
const KEY = 'rt.', STAY = 5, REST = 1.2; // seconds: how long a line stays, and how long it is quiet after one
export const MOST = 3; // different lines in one fight; what was shown once is over when the fight is over

// memory: { told(key), tell(key) }
export function createLessons(memory = { told: () => false, tell() {} }) {
  let now = null, left = 0, quiet = 0, hits = 0, shown = 0, dodged = false, first = false;
  const said = new Map(); // the lines of this fight, and how often each came
  const knows = k => memory.told(KEY + k), learn = k => { if (!knows(k)) memory.tell(KEY + k); if (now?.k === k) { now = null; quiet = REST; } };
  const show = (k, i = 0) => { if (!now && quiet <= 0 && !knows(k) && (k === 'tap' || (said.get(k) || 0) < 2 && (said.has(k) || said.size < MOST))) { if (k !== 'tap') said.set(k, (said.get(k) || 0) + 1); now = { k, i }; left = STAY; return true; } return false; };
  return {
    get now() { return now; }, learn,
    get first() { return first; }, // this is the fight in which you learn to dodge: nobody else gives advice in it (interface.js)
    end() { for (const k of said.keys()) learn(k); said.clear(); now = null; first = false; }, // read or not, it does not come back
    // near: an animal your weapon would reach, no fight yet
    open(near, dt) {
      quiet -= dt;
      if (now && (left -= dt) <= 0 || now && (!near || now.k !== 'tap')) { now = null; quiet = near ? 4 : 0; }
      if (near) show('tap');
      return now;
    },
    begin() { this.end(); learn('tap'); first = !knows('swipe'); now = null; quiet = .62; hits = 0; shown = 0; dodged = false; },
    fight(F, events, dt) {
      quiet -= dt;
      const ids = F.stats.skills.slice(0, 3), a = F.hero.action;
      for (const e of events) {
        if (e.type === 'dodge') { dodged = true; hits = 0; learn('swipe'); }
        if (e.type === 'hurt' && !dodged) hits++;
        if (e.type === 'hit' && e.answer) learn('back');
        if (e.type === 'cast' || e.type === 'spell' && e.stage === 'start') { learn('full'); if (SPELLS[e.skill]?.how === 'hold') learn('hold'); }
      }
      if (now && (left -= dt) <= 0) { now = null; quiet = REST; }
      if (F.result) return now = null;
      // A sign of a blow is on: that is the moment to get away. Again after two that hit, twice at most.
      const cue = F.enemies.some(e => e.hp > 0 && e.cue), again = shown === 0 || hits >= 2;
      if (cue && again && shown < 2 && !knows('swipe')) { if (now?.k !== 'swipe') now = null; quiet = 0; if (show('swipe')) { shown++; hits = 0; } }
      // You were gone at the last moment: the next blow is worth twice as much. Said while it counts, not a moment longer.
      else if (F.hero.answer > 0 && !F.hero.hasty && !knows('back')) { if (now?.k !== 'back') now = null; quiet = 0; if (show('back')) left = F.hero.answer; }
      else if (now?.k === 'back') { now = null; quiet = REST; }
      else if (!cue && !now && Number.isFinite(F.hero.breath) && !a) {
        const i = ids.findIndex(id => F.hero.breath >= (SPELLS[id]?.need ?? SPELLS[id]?.price ?? 999));
        if (i >= 0) { const held = ids.findIndex(id => SPELLS[id]?.how === 'hold' && F.hero.breath >= (SPELLS[id].need ?? SPELLS[id].price)); if (!show('full', i) && held >= 0) show('hold', held); }
      }
      return now;
    },
  };
}
export function createHints({ root, parent = root, diamond, word, save, settings }) {
  const el = document.createElement('div'); el.className = 'rt-hint'; el.setAttribute('role', 'status'); el.innerHTML = '<i></i><b></b>'; parent.append(el);
  const lessons = createLessons(save?.told ? { told: k => save.told(k), tell: k => save.tell(k) } : undefined);
  let was = '', lit = null;
  const names = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '', '', 'L3', 'R3', '↑', '↓', '←', '→'];
  function draw(now) {
    const hand = root.classList.contains('is-pad') ? 'pad' : root.classList.contains('is-touch') ? 'glass' : 'keys', key = now ? now.k + now.i + hand : '';
    if (key === was) return; was = key;
    lit?.classList.remove('is-told'); lit = null; el.classList.toggle('on', !!now); if (!now) return;
    const line = LINES[now.k], k = hand === 'pad' ? names[settings.pad['skill' + now.i]] : String(now.i + 1);
    el.dataset.at = line.at === 'spell' ? 'spell' + now.i : line.at; el.classList.toggle('is-glass', hand === 'glass');
    el.lastChild.textContent = word(...line[hand]).replace('{k}', k).replace('{a}', names[settings.pad?.attack] || 'A');
    lit = line.at === 'free' ? null : diamond.querySelector(line.at === 'weapon' ? '.rt-weapon' : `[data-rt-key=skill${now.i}]`); lit?.classList.add('is-told');
  }
  return {
    open: (near, dt) => draw(lessons.open(near, dt)), begin() { lessons.begin(); draw(null); }, fight: (F, ev, dt) => draw(lessons.fight(F, ev, dt)),
    end() { lessons.end(); draw(null); }, get first() { return lessons.first; }, dispose() { draw(null); el.remove(); },
  };
}

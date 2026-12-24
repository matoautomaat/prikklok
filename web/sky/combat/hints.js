// What a new player reads in a fight: one line at a time, beside the thing it is about, and never again once it was done.
// Kept with the other things the guide has said (profile.js: told). `next` only decides, so it can be tested without a page.
import { SPELLS } from '../echo/rules/spells.js';

export const LINES = {
  tap: { at: 'weapon', glass: ['Tik of houd vast: slaan', '点击或长按：攻击'], keys: ['Linkermuisknop of J: slaan', '左键或 J：攻击'], pad: ['X: slaan', 'X：攻击'] },
  swipe: { at: 'free', glass: ['Veeg om te ontwijken', '滑动闪避'], keys: ['Shift + richting, of rechts klikken: ontwijken', 'Shift + 方向，或单击右键：闪避'], pad: ['RB + richting: ontwijken', 'RB + 方向：闪避'] },
  full: { at: 'spell', glass: ['Vol? Tik voor een spreuk', '亮起时点击施法'], keys: ['Vol? Druk {k} voor een spreuk', '亮起时按 {k} 施法'], pad: ['Vol? Druk {k} voor een spreuk', '亮起时按 {k} 施法'] },
  hold: { at: 'spell', glass: ['Houd vast', '按住'], keys: ['Houd {k} vast', '按住 {k}'], pad: ['Houd {k} vast', '按住 {k}'] },
};
const KEY = 'rt.', STAY = 5, REST = 1.2; // seconds: how long a line stays, and how long it is quiet after one

// memory: { told(key), tell(key) }
export function createLessons(memory = { told: () => false, tell() {} }) {
  let now = null, left = 0, quiet = 0, hits = 0, shown = 0, dodged = false;
  const knows = k => memory.told(KEY + k), learn = k => { if (!knows(k)) memory.tell(KEY + k); if (now?.k === k) { now = null; quiet = REST; } };
  const show = (k, i = 0) => { if (!now && quiet <= 0 && !knows(k)) { now = { k, i }; left = STAY; return true; } return false; };
  return {
    get now() { return now; }, learn,
    // near: an animal your weapon would reach, no fight yet
    open(near, dt) {
      quiet -= dt;
      if (now && (left -= dt) <= 0 || now && (!near || now.k !== 'tap')) { now = null; quiet = near ? 4 : 0; }
      if (near) show('tap');
      return now;
    },
    begin() { learn('tap'); now = null; quiet = .4; hits = 0; shown = 0; dodged = false; },
    fight(F, events, dt) {
      quiet -= dt;
      const ids = F.stats.skills.slice(0, 3), a = F.hero.action;
      for (const e of events) {
        if (e.type === 'dodge') { dodged = true; hits = 0; learn('swipe'); }
        if (e.type === 'hurt' && !dodged) hits++;
        if (e.type === 'cast' || e.type === 'spell' && e.stage === 'start') { learn('full'); if (SPELLS[e.skill]?.how === 'hold') learn('hold'); }
      }
      if (now && (left -= dt) <= 0) { now = null; quiet = REST; }
      if (F.result) return now = null;
      // A sign of a blow is on: that is the moment to get away. Again after two that hit, three times at most.
      const cue = F.enemies.some(e => e.hp > 0 && e.cue), again = shown === 0 || hits >= 2;
      if (cue && again && shown < 3 && !knows('swipe')) { if (now?.k !== 'swipe') now = null; quiet = 0; if (show('swipe')) { shown++; hits = 0; } }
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
    el.lastChild.textContent = word(...line[hand]).replace('{k}', k);
    lit = line.at === 'free' ? null : diamond.querySelector(line.at === 'weapon' ? '.rt-weapon' : `[data-rt-key=skill${now.i}]`); lit?.classList.add('is-told');
  }
  return {
    open: (near, dt) => draw(lessons.open(near, dt)), begin() { lessons.begin(); draw(null); }, fight: (F, ev, dt) => draw(lessons.fight(F, ev, dt)),
    end() { draw(null); }, dispose() { draw(null); el.remove(); },
  };
}

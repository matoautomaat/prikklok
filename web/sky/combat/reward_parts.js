// Loose pieces of a page about what you own: a thing with its rarity, what gets better or worse, dust, your goal, a spell that grew.
// Strings of html, so the card after a fight (view_win.js), the journal and the bag can all use the same ones. Looks: reward.css.
import { ITEMS, SLOTS, JEWEL, LABELS, amount, signed, plusOf, nearestSkill, trickOf } from './reward_words.js';
import { RARITY } from '../echo/rules/hero.js';
import { GIANT } from '../echo/rules/giants.js';
import { shownOf } from '../echo/rules/mood.js'; // LEVELS
import { SKILLS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';

export const safe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const dustArt = '<svg class="rw-dust" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/><path d="M18 13q.6 3.400 4 4-3.400.6-4 4-.6-3.400-4-4 3.400-.6 4-4Z"/></svg>';

export function createParts({ word, t = { lang: 'en', of: p => (Array.isArray(p) ? p[0] : p ?? '') } }) {
  const zh = t.lang === 'zh', nameOf = id => safe(t.of(ITEMS[id].name)), plus = (h, id) => { const n = h ? plusOf(h, id) : 0; return n ? ` <span class="rw-plus">+${n}</span>` : ''; };
  const VERDICT = {
    up: ['Better than what you wear', '比现在的更好'], down: ['Weaker than what you wear', '不如现在的'], same: ['As strong as what you wear', '与现在的相同'],
    more: ['Stronger overall', '总体更强'], fewer: ['Weaker overall', '总体稍弱'],
    mixed: ['Different from what you wear', '与现在的各有长处'], empty: ['You wore nothing here yet', '这个位置还空着'], worn: ['You are wearing this now', '正在使用'],
  };
  const parts = {
    gem: (item, cls = '') => `<i class="rw-gem r${item.rarity} ${cls}" style="--jewel:${JEWEL[item.rarity] || JEWEL[0]}">${glyph(item.family, item.tint)}</i>`,
    rarity: item => `<span style="color:${JEWEL[item.rarity] || JEWEL[0]}">${safe(t.of(RARITY[item.rarity]))}</span>`,
    name: (id, h) => nameOf(id) + plus(h, id),
    // Never only a colour: an arrow says it too.
    diffs: (c, most = 9) => !c?.diffs.length ? '' : `<span class="rw-diffs">${c.diffs.slice(0, most).map(q => `<span class="${q.d > 0 ? 'is-more' : 'is-less'}">${q.d > 0 ? '▲' : '▼'} ${safe(t.of(LABELS[q.k]))} ${signed(q.k, q.d, zh)}</span>`).join('')}</span>`,
    verdict: c => !c ? '' : `<span class="rw-verdict is-${c.verdict}">${word(...(c.kind ? ['Another kind of weapon', '不同类型的武器'] : VERDICT[c.verdict]))}</span>`,
    effects: o => Object.entries(o).filter(([, v]) => v).map(([k, v]) => safe(t.of(LABELS[k])) + ' ' + signed(k, v, zh)).join(' · '),
    dustUse: () => word('With dust you improve your things or make something new', '星屑可以强化装备，也可以打造新装备'),
    trick: (id, awake) => { const q = trickOf(id); return q ? `<p class="rw-trick ${awake ? 'is-on' : ''}"><b>${safe(t.of(q.name))}</b> ${safe(t.of(q.text))}${awake ? '' : ` <small>${word('From step 1', '强化一次后生效')}</small>`}</p>` : ''; },
    dust: n => `<span class="rw-has">${dustArt}<b>${n | 0}</b> ${word('dust', '星屑')}</span>`,
    // How far your goal is. g: goalOf(hero)
    goal(g) {
      if (!g) return '';
      const n = nameOf(g.id), done = g.kind !== 'win' && g.have >= g.need;
      const what = g.kind === 'win' ? word(`Goal: ${n}. Defeat ${safe(t.of(GIANT[g.boss]?.name || ['', '']))}`, `目标：${n}，需击败${safe(t.of(GIANT[g.boss]?.name || ['', '']))}`)
        : done ? { restore: word(`You can restore ${n}`, `可以重铸${n}了`), make: word(`You can make ${n}`, `可以打造${n}了`), improve: word(`You can improve ${n}`, `可以强化${n}了`) }[g.kind]
        : { restore: word(`Goal: restore ${n}`, `目标：重铸${n}`), make: word(`Goal: make ${n}`, `目标：打造${n}`), improve: word(`Goal: improve ${n}`, `目标：强化${n}`) }[g.kind];
      return `<span class="rw-goal ${done ? 'is-done' : ''}" style="--k:${g.kind === 'win' ? 0 : (g.have / g.need).toFixed(3)}"><span>${what}</span>${g.kind === 'win' ? '' : `<b>${g.have} / ${g.need} ${dustArt}</b><u></u>`}</span>`;
    },
    // The one line that says what now. Possible at once: a button to that very thing. Else how far it is.
    next(g, near = null) {
      const close = near ? `<small class="rw-near">${word(`Nearby: ${safe(near.name)}, level ${near.level}`, `附近：${near.level} 级${safe(near.name)}`)}</small>` : '';
      if (!g) return close && `<div class="rw-next">${close}</div>`;
      const n = nameOf(g.id), can = g.kind !== 'win' && g.have >= g.need, short = Math.max(0, g.need - g.have);
      const line = can ? { restore: word(`You can restore ${n}`, `可以重铸${n}了`), make: word(`You can make ${n}`, `可以打造${n}了`), improve: word(`You can improve ${n}`, `可以强化${n}了`) }[g.kind]
        : g.kind === 'win' ? word(`Defeat ${safe(t.of(GIANT[g.boss]?.name || ['', '']))} for ${n}`, `击败${safe(t.of(GIANT[g.boss]?.name || ['', '']))}可得${n}`) : word(`${short} more dust for ${n}`, `再得 ${short} 星屑可用于${n}`);
      if (can) return `<div class="rw-next is-can"><span>${line}</span><button type="button" class="rt-won-go" data-go="${g.id}">${word('View', '查看')}</button></div>`;
      return `<div class="rw-next"${g.kind === 'win' ? '' : ` style="--k:${(g.have / g.need).toFixed(3)}"`}><span>${line}</span>${close}${g.kind === 'win' ? '' : '<u></u>'}</div>`;
    },
    skill(list, who) {
      const q = nearestSkill(list); if (!q) return '';
      const s = SKILLS[q.id], name = safe(zh ? s.zh : s.name), next = s.ranks?.[q.up ? q.rank - 1 : q.rank], gives = next ? safe(t.of(next)) : '';
      return `<span class="rw-skill ${q.up ? 'is-up' : ''}">${skillArt(s, who)}<span>${q.up ? `<b>${name} · ${word('rank', '等阶')} ${q.rank}</b>${gives ? ' ' + gives : ''}` : `<b>${name}</b> ${word(`win ${q.left} more times for rank ${q.rank + 1}`, `再赢 ${q.left} 场升到等阶 ${q.rank + 1}`)}`}</span></span>`;
    },
    // Your level as a thin line; the bright end is what just came in.
    level(h, xp = 0) {
      if (!h) return '';
      const full = !h.next, k = full ? 1 : Math.min(1, h.xp / h.next), was = full ? 1 : Math.max(0, (h.xp - xp) / h.next);
      return `<span class="rw-level" style="--k:${k.toFixed(3)};--was:${was.toFixed(3)}"><b>${word('Level', '等级')} ${shownOf(h)}</b><u><i></i><i></i></u></span>`;
    },
    slot: id => safe(t.of(SLOTS[ITEMS[id].slot])), amount: (k, n) => amount(k, n, zh),
  };
  return parts;
}

// Loose pieces of a page about what you own: a thing with its rarity, what gets better or worse, dust, your goal, a spell that grew.
// Strings of html, so the card after a fight (view_win.js), the journal and the bag can all use the same ones. Looks: reward.css.
import { ITEMS, SLOTS, JEWEL, LABELS, amount, signed, plusOf, nearestSkill, trickOf } from './reward_words.js';
import { RARITY } from '../echo/rules/hero.js';
import { GIANT } from '../echo/rules/giants.js';
import { SKILLS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';

export const safe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const dustArt = '<svg class="rw-dust" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/><path d="M18 13q.6 3.400 4 4-3.400.6-4 4-.6-3.400-4-4 3.400-.6 4-4Z"/></svg>';

export function createParts({ word, t = { lang: 'nl', of: p => (Array.isArray(p) ? p[0] : p ?? '') } }) {
  const zh = t.lang === 'zh', nameOf = id => safe(t.of(ITEMS[id].name)), plus = (h, id) => { const n = h ? plusOf(h, id) : 0; return n ? ` <span class="rw-plus">+${n}</span>` : ''; };
  const VERDICT = {
    up: ['Beter dan wat je draagt', '比现在的更好'], down: ['Minder dan wat je draagt', '不如现在的'], same: ['Even sterk als wat je draagt', '与现在的相同'],
    more: ['Al met al sterker', '总体更强'], fewer: ['Al met al zwakker', '总体稍弱'],
    mixed: ['Anders dan wat je draagt', '与现在的各有长处'], empty: ['Hier droeg je nog niets', '这个位置还空着'], worn: ['Dit draag je nu', '正在使用'],
  };
  const parts = {
    gem: (item, cls = '') => `<i class="rw-gem r${item.rarity} ${cls}" style="--jewel:${JEWEL[item.rarity] || JEWEL[0]}">${glyph(item.family, item.tint)}</i>`,
    rarity: item => `<span style="color:${JEWEL[item.rarity] || JEWEL[0]}">${safe(t.of(RARITY[item.rarity]))}</span>`,
    name: (id, h) => nameOf(id) + plus(h, id),
    // Never only a colour: an arrow says it too.
    diffs: (c, most = 9) => !c?.diffs.length ? '' : `<span class="rw-diffs">${c.diffs.slice(0, most).map(q => `<span class="${q.d > 0 ? 'is-more' : 'is-less'}">${q.d > 0 ? '▲' : '▼'} ${safe(t.of(LABELS[q.k]))} ${signed(q.k, q.d, zh)}</span>`).join('')}</span>`,
    verdict: c => !c ? '' : `<span class="rw-verdict is-${c.verdict}">${word(...(c.kind ? ['Ander soort wapen', '不同类型的武器'] : VERDICT[c.verdict]))}</span>`,
    effects: o => Object.entries(o).filter(([, v]) => v).map(([k, v]) => safe(t.of(LABELS[k])) + ' ' + signed(k, v, zh)).join(' · '),
    dustUse: () => word('Met stof maak je spullen beter, of maak je iets nieuws', '星屑可以强化装备，也可以打造新装备'),
    trick: (id, awake) => { const q = trickOf(id); return q ? `<p class="rw-trick ${awake ? 'is-on' : ''}"><b>${safe(t.of(q.name))}</b> ${safe(t.of(q.text))}${awake ? '' : ` <small>${word('Vanaf stap 1', '强化一次后生效')}</small>`}</p>` : ''; },
    dust: n => `<span class="rw-has">${dustArt}<b>${n | 0}</b> ${word('stof', '星屑')}</span>`,
    // How far your goal is. g: goalOf(hero)
    goal(g) {
      if (!g) return '';
      const n = nameOf(g.id), done = g.kind !== 'win' && g.have >= g.need;
      const what = g.kind === 'win' ? word(`Doel: ${n}. Versla ${safe(t.of(GIANT[g.boss]?.name || ['', '']))}`, `目标：${n}，需击败${safe(t.of(GIANT[g.boss]?.name || ['', '']))}`)
        : done ? { restore: word(`Je kunt ${n} herstellen`, `可以重铸${n}了`), make: word(`Je kunt ${n} maken`, `可以打造${n}了`), improve: word(`Je kunt ${n} beter maken`, `可以强化${n}了`) }[g.kind]
        : { restore: word(`Doel: ${n} herstellen`, `目标：重铸${n}`), make: word(`Doel: ${n} maken`, `目标：打造${n}`), improve: word(`Doel: ${n} beter maken`, `目标：强化${n}`) }[g.kind];
      return `<span class="rw-goal ${done ? 'is-done' : ''}" style="--k:${g.kind === 'win' ? 0 : (g.have / g.need).toFixed(3)}"><span>${what}</span>${g.kind === 'win' ? '' : `<b>${g.have} / ${g.need} ${dustArt}</b><u></u>`}</span>`;
    },
    // The one line that says what now. Possible at once: a button to that very thing. Else how far it is.
    next(g, near = null) {
      const close = near ? `<small class="rw-near">${word(`Vlakbij: ${safe(near.name)}, niveau ${near.level}`, `附近：${near.level} 级${safe(near.name)}`)}</small>` : '';
      if (!g) return close && `<div class="rw-next">${close}</div>`;
      const n = nameOf(g.id), can = g.kind !== 'win' && g.have >= g.need, short = Math.max(0, g.need - g.have);
      const line = can ? { restore: word(`Je kunt ${n} herstellen`, `可以重铸${n}了`), make: word(`Je kunt ${n} maken`, `可以打造${n}了`), improve: word(`Je kunt ${n} beter maken`, `可以强化${n}了`) }[g.kind]
        : g.kind === 'win' ? word(`Versla ${safe(t.of(GIANT[g.boss]?.name || ['', '']))} voor ${n}`, `击败${safe(t.of(GIANT[g.boss]?.name || ['', '']))}可得${n}`) : word(`Nog ${short} stof voor ${n}`, `再得 ${short} 星屑可用于${n}`);
      if (can) return `<div class="rw-next is-can"><span>${line}</span><button type="button" class="rt-won-go" data-go="${g.id}">${word('Bekijk', '查看')}</button></div>`;
      return `<div class="rw-next"${g.kind === 'win' ? '' : ` style="--k:${(g.have / g.need).toFixed(3)}"`}><span>${line}</span>${close}${g.kind === 'win' ? '' : '<u></u>'}</div>`;
    },
    skill(list) {
      const q = nearestSkill(list); if (!q) return '';
      const s = SKILLS[q.id], name = safe(zh ? s.zh : s.name), next = s.ranks?.[q.up ? q.rank - 1 : q.rank], gives = next ? safe(t.of(next)) : '';
      return `<span class="rw-skill ${q.up ? 'is-up' : ''}">${skillArt(s)}<span>${q.up ? `<b>${name} · ${word('rang', '等阶')} ${q.rank}</b>${gives ? ' ' + gives : ''}` : `<b>${name}</b> ${word(`nog ${q.left} keer winnen tot rang ${q.rank + 1}`, `再赢 ${q.left} 场升到等阶 ${q.rank + 1}`)}`}</span></span>`;
    },
    // Your level as a thin line; the bright end is what just came in.
    level(h, xp = 0) {
      if (!h) return '';
      const full = !h.next, k = full ? 1 : Math.min(1, h.xp / h.next), was = full ? 1 : Math.max(0, (h.xp - xp) / h.next);
      return `<span class="rw-level" style="--k:${k.toFixed(3)};--was:${was.toFixed(3)}"><b>${word('Niveau', '等级')} ${h.level}</b><u><i></i><i></i></u></span>`;
    },
    slot: id => safe(t.of(SLOTS[ITEMS[id].slot])), amount: (k, n) => amount(k, n, zh),
  };
  return parts;
}

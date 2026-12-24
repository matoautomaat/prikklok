// Loose pieces of a page about what you own: a thing with its rarity, what gets better or worse, dust, your goal, a spell that grew.
// Strings of html, so the card after a fight (view_win.js), the journal and the bag can all use the same ones. Looks: reward.css.
import { ITEMS, SLOTS, JEWEL, LABELS, amount, signed, canImprove, plusOf, nearestSkill } from './reward_words.js';
import { RARITY } from '../echo/rules/hero.js';
import { SKILLS } from './rt_skills.js';
import { glyph, skillArt } from './glyph.js';

export const safe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const dustArt = '<svg class="rw-dust" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/><path d="M18 13q.6 3.400 4 4-3.400.6-4 4-.6-3.400-4-4 3.400-.6 4-4Z"/></svg>';

export function createParts({ word, t }) {
  const zh = t.lang === 'zh', nameOf = id => safe(t.of(ITEMS[id].name)), plus = (h, id) => { const n = h ? plusOf(h, id) : 0; return n ? ` <span class="rw-plus">+${n}</span>` : ''; };
  const VERDICT = {
    up: ['Beter dan wat je draagt', '比现在的更好'], down: ['Minder dan wat je draagt', '不如现在的'], same: ['Even sterk als wat je draagt', '与现在的相同'],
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
    dustUse: () => canImprove() ? word('Met stof maak je spullen beter of herstel je ze', '星屑可以强化或重铸装备') : word('Met stof herstel je ontmantelde spullen', '星屑可以重铸已分解的装备'),
    dust: n => `<span class="rw-has">${dustArt}<b>${n | 0}</b> ${word('stof', '星屑')}</span>`,
    // How far your goal is. g: { id, kind, have, need }
    goal(g, h) {
      if (!g) return '';
      const counted = g.need > 0, have = Math.min(g.have | 0, g.need | 0), done = counted && have >= g.need, n = nameOf(g.id);
      const what = done ? g.kind === 'restore' ? word(`Klaar om te herstellen: ${n}`, `可以重铸：${n}`) : word(`Klaar om te verbeteren: ${n}`, `可以强化：${n}`)
        : g.kind === 'find' ? word(`Doel: ${n} vinden`, `目标：找到${n}`) : g.kind === 'restore' ? word(`Doel: ${n} herstellen`, `目标：重铸${n}`) : word(`Doel: ${n} beter maken`, `目标：强化${n}`);
      return `<span class="rw-goal ${done ? 'is-done' : ''}" style="--k:${counted ? have / g.need : 0}"><span>${what}</span>${counted ? `<b>${have} / ${g.need} ${g.kind === 'find' && g.of !== 'dust' ? '' : dustArt}</b><u></u>` : ''}</span>`;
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

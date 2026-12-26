// ECHO ISLES: the second page of the monster book: what you found once and what is still out there. Lucky cats per area, treasure
// chests, clothes and people. All numbers are counted from the save every time; what is missing is a dark shape with one hint.
//   createFinds({ store, t, icon, faces, save? }) -> { html(), tap(e), count() }     tap: true = draw again
import { TROPHIES } from './rules/wear.js';
import { GIANT } from './rules/giants.js';
import { CATS, TREASURES, PEOPLE_FOUND, PERSON, found, milestones, nextStone, wearName } from './rules/treasures.js';
import { HINTS, CHEST, MEET, shapeOf, bustOf } from './finds_hints.js';
import { TEMPLES, TRAINER } from './rules/temples.js';
import { whoIs, whyNot, lit } from './temples.js';
import { TRIALS } from './rules/trials.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const AREAS = [...new Set(CATS.map(c => c.area))];
// everything of one area: how many cats, which one to look for first, its chests
export function areaOf(s, area) { const f = found(s), l = CATS.filter(c => c.area === area), i = l.findIndex(c => !f.cats.includes(c.id)); return { area, n: l.filter(c => f.cats.includes(c.id)).length, of: l.length, first: i, hint: i < 0 ? null : HINTS[area]?.[i] ?? null, chests: TREASURES.filter(c => c.area === area).map(c => ({ ...c, got: f.treasures.includes(c.id), hint: CHEST[c.id] })) }; }
// what can be worn from all this, and where it is: the chests, the milestones, the people. Only what is there now
export const trophyNote = (t, q) => t('find.trophy', { name: t.of?.(GIANT[q.trophy.giant].name) ?? GIANT[q.trophy.giant].name[0], p: Math.round(q.trophy.odds * 100), of: q.trophy.sure, n: q.wins });
export function wearList(s) { const f = found(s); return [...milestones().map(m => ({ id: m.gives, cats: m.n })), ...TREASURES.map(c => ({ id: c.gives, chest: c.id, area: c.area })), ...PEOPLE_FOUND.filter(q => q.live && q.gives).map(q => ({ id: q.gives, who: q.id })), ...TROPHIES.map(q => ({ id: q.id, trophy: q, wins: s?.giants?.[q.giant]?.n | 0 }))].map(q => ({ ...q, got: f.owned.wear.includes(q.id) })); }
export function peopleList(s) { const f = found(s); return PEOPLE_FOUND.filter(q => q.live).map(q => ({ id: q.id, got: f.owned.people.includes(q.id), secret: !!q.secret, told: !q.secret || Object.values(s?.giants || {}).some(g => g?.n > 0 || g?.bowed) })); }
export const countFinds = s => { const f = found(s); return { cats: CATS.filter(c => f.cats.includes(c.id)).length, of: CATS.length, chests: TREASURES.filter(c => f.treasures.includes(c.id)).length, chestsOf: TREASURES.length }; };

// the six temples that stand in the world, how many of their three you have played with, and whether the lanterns burn
export function templeList(s, now) { return TEMPLES.filter(q => q.id !== 'crown').map(q => { const who = whoIs(s, now, q.id); return { id: q.id, name: q.name, who, n: who.filter(x => x.beaten).length, lit: lit(s, q.id) }; }); }

// the trials that stand in the world (the crown waits): per zone the board and the road, how many you have done, and your best time in ms
export function trialList(s) { const m = s?.trials || {}; return [...new Set(TRIALS.map(q => q.area))].filter(a => a !== 'crown').map(a => ({ area: a, push: !!m['push_' + a], run: !!m['run_' + a], best: m['run_' + a]?.best || 0 })); }

export function createFinds({ store, t, icon, save }) {
  const S = () => store.state, of = p => (Array.isArray(p) ? t.of(p) : p ?? ''); let sel = null; // what is tapped: 'a.meadow', 'w.fox', 'p.asami'
  const known = (a, o) => a !== 'moon' || o.n > 0 || o.chests.some(c => c.got) || !save?.areas || save.areas.includes('moon');
  const cell = (key, on, shape, name, cls = '') => `<button type="button" class="fd-c ${on ? 'is-on' : ''} ${cls}" data-fd="${key}" aria-pressed="${sel === key}"><i>${shape}</i><b>${esc(name)}</b></button>`;
  const note = (text, cls = '') => `<p class="fd-note ${cls}">${esc(text)}</p>`;
  function row(a) {
    const o = areaOf(S(), a), see = known(a, o), key = 'a.' + a, full = o.n === o.of && o.chests.every(c => c.got), left = o.chests.find(c => !c.got);
    return `<button type="button" class="fd-row ${full ? 'is-full' : ''}" data-fd="${key}" aria-expanded="${sel === key}"><b>${esc(see ? t('area.' + a) : t('hidden'))}</b><span class="fd-bar"><i style="width:${o.n / o.of * 100}%"></i></span><em>${o.n}/${o.of}</em><span class="fd-ch">${o.chests.map(c => `<i class="${c.got ? 'is-on' : ''}">${icon('chest')}</i>`).join('')}</span></button>`
      + (sel !== key ? '' : full ? note(t('find.full')) : !see ? note(t('find.moon')) : `${o.hint ? `<p class="fd-note">${icon('luck')}<span>${esc(of(o.hint))}</span></p>` : ''}${left ? `<p class="fd-note">${icon('chest')}<span>${esc(of(left.hint))}</span></p>` : ''}`);
  }
  const say = x => { const T = TRAINER[x.id], n = t.of(T.name); return n + ': ' + (x.is.there ? t('temple.now') : x.is.why === 'hour' ? t('time.' + T.hour) : x.is.why === 'rest' ? t('temple.later') : whyNot(t, x.id, x.is)); };
  function temple(q) {
    const see = q.id !== 'moon' || !save?.areas || save.areas.includes(q.id) || q.n > 0, key = 'm.' + q.id;
    return `<button type="button" class="fd-row fd-tm ${q.n === 3 ? 'is-full' : ''}" data-fd="${key}" aria-expanded="${sel === key}"><b>${esc(see ? of(q.name) : t('hidden'))}</b><em>${q.n}/3</em><span class="fd-ch"><i class="${q.lit ? 'is-on' : ''}">${icon('lantern')}</i></span></button>${sel === key && see ? q.who.map(x => `<p class="fd-note">${icon(x.beaten ? 'check' : 'ask')}<span>${esc(say(x))}</span></p>`).join('') : ''}`;
  }
  const time = ms => (ms / 1000).toFixed(1);
  function trial(q) { // the hand is the board, the flag the road
    const see = q.area !== 'moon' || !save?.areas || save.areas.includes(q.area) || q.push || q.run, key = 't.' + q.area, n = q.push + q.run;
    return `<button type="button" class="fd-row ${n === 2 ? 'is-full' : ''}" data-fd="${key}" aria-expanded="${sel === key}"><b>${esc(see ? t('area.' + q.area) : t('hidden'))}</b><span class="fd-bar"><i style="width:${n * 50}%"></i></span><em>${n}/2</em><span class="fd-ch"><i class="${q.push ? 'is-on' : ''}">${icon('hand')}</i><i class="${q.run ? 'is-on' : ''}">${icon('flag')}</i></span></button>${sel === key && see ? `<p class="fd-note">${icon(q.push ? 'check' : 'hand')}<span>${esc(t('trial.boards') + ': ' + t(q.push ? 'trial.done' : 'trial.wait'))}</span></p><p class="fd-note">${icon(q.run ? 'check' : 'flag')}<span>${esc(t('trial.runs') + ': ' + (q.best ? t('trial.mine', { s: time(q.best) }) : t('trial.wait')))}</span></p>` : ''}`;
  }
  // the castle: how deep you came in The Hundred Wicks, and before that in the Lantern Deep
  function castle(s) {
    const d = s.wicks?.best?.depth | 0, old = s.depths?.best | 0, zh = t.lang === 'zh', line = (a, b) => `<p class="fd-note">${icon('lantern')}<span>${esc(a)}: ${esc(b)}</span></p>`; if (!d && !old) return '';
    return `<h2 class="dx-h">${zh ? '百烛城' : 'The Hundred Wicks'}</h2>${d ? line(zh ? '最佳' : 'Best', zh ? `第${Math.floor(d / 4) + 1}层第${d % 4 + 1}厅` : `stage ${Math.floor(d / 4) + 1}, hall ${d % 4 + 1}`) : ''}${old ? line(zh ? '从前，灯笼深境' : 'Before, Lantern Deep', zh ? `第${old}层` : `floor ${old}`) : ''}`;
  }
  function wearNote(q) { return q.got ? t('find.mine') : q.trophy ? trophyNote(t, q) : q.cats ? t('find.at', { n: q.cats }) : q.who ? t('find.of', { name: of(PERSON[q.who].name) }) : t('find.in', { area: known(q.area, areaOf(S(), q.area)) ? t('area.' + q.area) : t('hidden') }); }
  return {
    count: () => countFinds(S()),
    html() {
      const TM = templeList(S(), store.now?.() ?? Date.now()), TR = trialList(S()), s = S(), n = countFinds(s), next = nextStone(s), stones = milestones(), W = wearList(s), P = peopleList(s).filter(x => x.got || x.told), pick = sel?.slice(2);
      const w = sel?.[0] === 'w' && W.find(q => q.id === pick), q = sel?.[0] === 'p' && P.find(x => x.id === pick);
      return `<div class="sky-roll dx-roll fd"><div class="dx-head"><h1>${esc(t('find.cats'))}</h1><span>${esc(t('find.some', { a: n.cats, b: n.of }))}</span></div>
        <div class="fd-way" style="--k:${n.cats / n.of * 100}%"><i></i>${stones.map(m => `<span class="${n.cats >= m.n ? 'is-on' : ''}" style="left:${m.n / n.of * 100}%">${shapeOf(m.gives)}<small>${m.n}</small></span>`).join('')}</div>
        <p class="fd-next">${esc(next ? t('find.next', { n: next.n - n.cats, name: of(wearName(next.gives)) }) : t('find.all'))}</p>
        ${AREAS.map(row).join('')}
        <h2 class="dx-h">${esc(t('clothes'))}<small>${W.filter(x => x.got).length}/${W.length}</small></h2><div class="fd-grid">${W.map(x => cell('w.' + x.id, x.got, shapeOf(x.id), x.got ? of(wearName(x.id)) : '?')).join('')}</div>${w ? note((w.got ? of(wearName(w.id)) + '. ' : '') + wearNote(w), 'is-pick') : ''}
        ${P.length ? `<h2 class="dx-h">${esc(t('find.people'))}<small>${P.filter(x => x.got).length}/${P.length}</small></h2><div class="fd-grid">${P.map(x => cell('p.' + x.id, x.got, x.secret && !x.got ? '' : bustOf(x.id), x.got ? of(PERSON[x.id].name) : x.secret ? '???' : '?')).join('')}</div>${q ? note(q.got ? t('find.play', { name: of(PERSON[q.id].name) }) : q.secret ? '???' : of(MEET[q.id]) || of(CHEST[TREASURES.find(c => c.people === q.id)?.id]), 'is-pick') : ''}` : ''}
        <h2 class="dx-h">${esc(t('temples'))}<small>${TM.filter(x => x.lit).length}/${TM.length}</small></h2>${TM.map(temple).join('')}
        <h2 class="dx-h">${esc(t('trial.list'))}<small>${TR.reduce((k, q) => k + q.push + q.run, 0)}/${TR.length * 2}</small></h2>${TR.map(trial).join('')}${castle(s)}</div>`;
    },
    tap(e) { const k = (e?.target ?? e)?.closest?.('[data-fd]')?.dataset.fd ?? e?.fd; if (!k) return false; sel = sel === k ? null : k; return true; },
  };
}

// ECHO ISLES: the echo stone. Who do you want to play against, and what came of it. Two calm sheets, nothing more:
//   ask(stone)      -> Promise of the keeper or colleague you chose, or null
//   result(answer)  -> Promise, when you have seen it. answer: what the server said (rules/core.js, duelEnd)
import { KEEPERS, KEEPER } from './rules/keepers.js';
import { nameOf, xpFor } from './rules/grow.js';
import { esc, ring } from '../ui.js';
import { faceOf } from './faces.js';

export const foesAt = (area, beaten) => { // three keepers at every stone; at home whoever is next, from easy to hard
  const open = k => k.n < 2 || beaten[`${k.area}${k.n - 1}`]; if (area !== 'camp') return KEEPERS.filter(k => k.area === area).map(k => ({ k, open: !!open(k) }));
  const l = KEEPERS.filter(k => open(k) && !beaten[k.id] && k.area !== 'moon').sort((a, b) => a.team[0][2] - b.team[0][2]).slice(0, 2); return (l.length ? l : KEEPERS.filter(k => k.n === 3).slice(0, 2)).map(k => ({ k, open: true }));
};

export function createStone({ ui, t, store, faces, audio, hooks }) {
  const icon = ui.icon, ask_ = ui.view('duel', 'sky-duel', '<section class="sky-paper"></section>'), end = ui.view('result', 'sky-result', '<section class="sky-paper"></section>'), sheet = ask_.firstChild, card = end.firstChild; let say = null, shut = null;
  const row = (id, name, sub, team, o) => `<button type="button" class="sky-foe" data-vs="${esc(id)}" ${o.off ? 'disabled' : ''}><b>${esc(name)}<small>${esc(sub)}</small></b><span>${team.map(c => faceOf(c)).join('')}</span>${o.done ? icon('check') : ''}</button>`;
  ask_.addEventListener('click', e => { const b = e.target.closest('[data-vs]'); if (b) answer(b.dataset.vs); else if (e.target === ask_ || e.target.closest('[data-no]')) answer(null); });
  ask_.addEventListener('change', e => { if (e.target.dataset.share != null) store.do('share', { on: e.target.checked }).catch(() => {}); });
  end.addEventListener('click', e => { if (e.target === end || e.target.closest('[data-on]')) { const f = shut; shut = null; f?.(); } });
  function answer(v) { const f = say; say = null; if (f) { if (v) audio.play?.('check'); f(v); } }
  function foes(stone, rivals) {
    const s = store.state, l = foesAt(stone.area, s.keepers); sheet.innerHTML = `<button type="button" class="sky-round is-plain sky-x" data-no aria-label="${esc(t('close'))}">${icon('close')}</button><h1>${esc(t('duel.title'))}</h1><p>${esc(t('duel.sub'))}</p><div class="sky-roll">`
      + l.map(({ k, open }) => row(k.id, t.of(k.name), open ? `${t.of(k.line)}` : t('duel.locked'), k.team.map(([species, stage]) => ({ species, stage })), { off: !open, done: s.keepers[k.id] })).join('')
      + (rivals || []).map(r => row(r.id, r.name, t('duel.friendly'), r.team, { done: r.done })).join('')
      + `<label class="sky-line"><span>${esc(t('duel.share'))}</span><input type="checkbox" role="switch" data-share ${s.share ? 'checked' : ''}><i class="sky-switch"></i></label></div>`; faces.fill(sheet);
  }
  return {
    ask(stone) { return new Promise(r => { say = v => { r(v); hooks.shut(); }; hooks.show('duel'); foes(stone); store.do('rivals').then(a => { if (say && a.rivals?.length) foes(stone, a.rivals); }).catch(() => {}); }); },
    cancel() { answer(null); const f = shut; shut = null; f?.(); },
    result(a) {
      const s = store.state, k = KEEPER[a.vs], g = a.got || {}, n = o => (typeof o === 'object' && o ? Object.values(o).reduce((x, v) => x + v, 0) : o | 0), loot = [['crystal', n(g.crystals)], ['dumpling', n(g.dumplings)], ['shard', n(g.shards)]].filter(q => q[1] > 0), up = Object.fromEntries((a.xp || []).map(q => [q.id, q]));
      card.innerHTML = `<h1>${esc(t(a.won ? 'won' : 'lost'))}</h1>${k && a.won ? `<p class="sky-word">${esc(t.of(k.won))}</p>` : ''}<div class="sky-gains">${s.team.fight.map(i => s.creatures.find(c => c.id === i)).filter(Boolean).map(c => `<span title="${esc(nameOf(c, t.lang === 'zh'))}">${faceOf(c, up[c.id]?.ups ? 'is-up' : '')}${ring(c.level, c.level >= 30 ? 1 : c.xp / xpFor(c.level))}</span>`).join('')}</div>`
        + (loot.length || g.thing ? `<div class="sky-loot">${loot.map(([ic, v]) => `<span>${icon(ic)}${v}</span>`).join('')}${g.thing ? `<span>${icon('home')}${esc(t('t_' + g.thing))}</span>` : ''}</div>` : '') + `<button type="button" class="sky-bar is-main" data-on><span>${esc(t('onward'))}</span></button>`;
      faces.fill(card); return new Promise(r => { shut = () => { r(); hooks.shut(); }; hooks.show('result'); });
    },
    dispose() { answer(null); ask_.remove(); end.remove(); },
  };
}

// WOLKENTUIN: who goes with you. One small round button with its face at the left; tap it and the ones you keep at hand stand beside it,
// tap one and it comes. Which ones are at hand you say in the book (page()). What may be: rules/grow.js.
import { faceOf } from './faces.js';
import { esc } from '../ui.js';
import { icon } from '../icons.js';
import { BY_ID, FAMILIES, MAX_LEVEL } from './rules/species.js';
import { nameOf, xpFor, canGrow } from './rules/grow.js';
import { FAVOURITES, SKILL_NOTE, palOf, skillOf } from './rules/grow.js';

const L = zh => (en, cn) => zh ? cn : en;
export function createPals({ root, store, faces, ui, t, audio }) {
  const zh = t.lang === 'zh', say = L(zh), css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./pals.css', import.meta.url).href; document.head.append(css);
  const el = document.createElement('div'); el.className = 'pl'; el.innerHTML = '<div class="pl-main"></div><div class="pl-row"></div>'; root.append(el);
  const main = el.firstChild, row = el.lastChild; let key = '', open = false, shut = 0;
  const show = v => { open = v; el.classList.toggle('open', v); clearTimeout(shut); if (v) shut = setTimeout(() => show(false), 6000); };
  function draw() {
    const s = store.state, own = id => s.creatures.find(c => c.id === id), now = own(s.team.walk[0]), l = [...new Set([...(s.favs || []), ...s.team.walk])].map(own).filter(Boolean);
    const k = JSON.stringify([now?.id, l.map(c => [c.id, c.stage, c.hue]), s.started]); if (k === key) return; key = k;
    el.classList.toggle('on', !!s.started && !!s.creatures.length);
    main.innerHTML = `<button type="button" data-open aria-label="${esc(now ? nameOf(now, zh) : say('Who comes along?', '谁跟着你？'))}">${now ? faceOf(now) : icon('paw')}</button>`;
    row.innerHTML = l.map(c => `<button type="button" data-go="${esc(c.id)}" aria-pressed="${c === now}" aria-label="${esc(nameOf(c, zh))}">${faceOf(c)}</button>`).join('') + (now ? `<button type="button" data-go="" aria-label="${esc(say('Walk alone', '自己走'))}">${icon('close')}</button>` : '');
    faces.fill(el);
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!d) return; audio.play?.('tap');
    if ('open' in d) return show(!open);
    show(false); if (!('go' in d) || d.go === (store.state.team.walk[0] ?? '')) return;
    store.do('follow', { id: d.go || null }).catch(() => {});
    const c = store.state.creatures.find(q => q.id === d.go); if (c) ui.say(say(`${nameOf(c, false)} comes with you`, `${nameOf(c, true)}跟你一起走`), { icon: 'paw', ms: 1800 });
  });
  const off = store.on(draw); draw();
  return { get open() { return open; }, el, main, dispose() { off(); clearTimeout(shut); css.remove(); el.remove(); } };
}

// ---- its page in the book: who follows, what it does, and what exactly the next step needs
const line = (ok, name, have, need) => `<p class="${ok ? 'ok' : ''}"><span>${ok ? '✓' : '○'}</span><span>${esc(name)}</span><b>${Math.min(have, need)} / ${need}</b><i class="bar" style="--v:${Math.round(Math.min(1, have / need) * 100)}%"></i></p>`;
export function page(c, s, t) {
  const zh = t.lang === 'zh', say = L(zh), k = BY_ID[c.species], a = skillOf(c.species), p = palOf(c), on = s.team.walk[0] === c.id, fav = (s.favs || []).includes(c.id), full = !fav && (s.favs || []).length >= FAVOURITES;
  const fam = FAMILIES[k.family], left = Math.max(1, Math.ceil((xpFor(c.level) - c.xp) / 26)), shards = s.bag.shards[k.family] | 0, famName = { ember: 'Fire', bloom: 'Bloom', stone: 'Stone', storm: 'Storm', tide: 'Water', dusk: 'Dusk' }[k.family];
  const go = `<div class="pp"><button type="button" class="sky-bar ${on ? '' : 'is-main'}" data-pal="${on ? 'home' : 'go'}"><span>${esc(on ? say('Follows you · send home', '正在跟随 · 让它回家') : say('Come with me', '跟我走'))}</span></button><button type="button" class="sky-bar" data-pal="${fav ? 'unfav' : 'fav'}" ${full ? 'disabled' : ''} aria-pressed="${fav}"><span>${fav ? '★' : '☆'} ${esc(say('Favourite', '常用'))}</span></button></div>`;
  const next = c.level >= MAX_LEVEL && c.stage ? `<p>${esc(say('Fully grown.', '已经完全长大。'))}</p>`
    : c.stage ? line(false, say(`Level ${c.level + 1}: food or fights`, `${c.level + 1}级：喂食或战斗`), c.xp, xpFor(c.level))
    : line(c.level >= k.grows.level, say('Level', '等级'), c.level, k.grows.level) + line(shards >= k.grows.shards, say(`${famName} shards, found in the world`, `${fam.name[1]}碎片，在世界里找`), shards, k.grows.shards);
  const tip = canGrow(c, s.bag.shards) ? say('Everything is ready.', '全都准备好了。') : c.level < MAX_LEVEL ? say(`Next level: ${left} dumpling${left > 1 ? 's' : ''}, or fight together.`, `下一级：${left}个饺子，或一起战斗。`) : '';
  return { go, skill: `<p class="sky-skill"><b>${esc(t.of(a.name))}.</b> ${esc(t.of(SKILL_NOTE[a.kind]))} <small>${esc(say(`Life ${p.hp} · bite ${Math.round(p.power)}`, `生命 ${p.hp} · 攻击 ${Math.round(p.power)}`))}</small></p>`,
    next: `<div class="pp-next"><h2>${esc(c.stage ? say('Next step', '下一步') : say('Next step: ', '下一步：') + t.of(k.stages[1].name))}</h2>${next}${tip ? `<small>${esc(tip)}</small>` : ''}</div>` };
}
export function tapPage(d, c, store) {
  const a = { go: { id: c.id }, home: { id: null }, fav: { id: c.id, fav: true }, unfav: { id: c.id, fav: false } }[d.pal];
  if (a) store.do('follow', a).catch(() => {});
}

// THE HUNDRED WICKS: the choice. Three big cards; the fight stands still behind them (F.wait). -> the number of the card you tapped.
import { GIFTS, CAST, otherOf, partOf } from '../rules/wicks_gifts.js';
import { QUALITY, TABLE } from '../rules/wicks_loot.js';
import { SKILLS } from '../../combat/rt_skills.js';
import { glyph, skillArt } from '../../combat/glyph.js';

const HUE = { fire: '#e8622c', thunder: '#7a63e8', frost: '#2c93c8', rot: '#5b8f3a', bone: '#8a7a68', free: '#d0703a' }, ROMAN = ['', 'I', 'II', 'III', 'IV'];
export const CSS = `.wk-pick{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(12,7,12,.5);pointer-events:auto;animation:wkin .14s ease}@keyframes wkin{from{opacity:0}}
.wk-pick h2{margin:0!important;font:600 22px/1 var(--serif)!important;color:#ffe2ac!important;text-shadow:0 2px 8px #000c}.wk-tip{margin:-4px 0 0!important;font:500 14px/1.3 var(--sans);color:#ffeccb;text-shadow:0 1px 5px #000}.wk-cards{display:grid;gap:8px;width:min(100%,358px)}
.wk-card{position:relative;display:grid!important;grid-template-columns:52px 1fr;column-gap:12px;align-items:center;align-content:center;min-height:96px;padding:10px 14px!important;border-radius:16px;text-align:left!important;background:linear-gradient(#fff6e2,#f3dfb8)!important;color:#2b1c18!important;box-shadow:0 0 0 2px var(--hue),0 4px 0 #6b3b22,0 10px 24px #000a;pointer-events:auto}.wk-card:active{transform:translateY(2px)}
.wk-card i{grid-row:1/3;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#4a3440,#1c1118);box-shadow:0 0 0 2.5px var(--hue),0 0 12px var(--hue)}.wk-card i svg{width:40px;height:40px}.wk-card b{font:700 17px/1.15 var(--serif)}.wk-card span{font:500 13.5px/1.3 var(--sans);color:#5b4a42}.wk-card small{display:block;margin-top:3px;font:700 12px/1.2 var(--sans);color:#a06a10}
.wk-card em{position:absolute;right:10px;top:8px;font:700 11px/1 var(--sans);font-style:normal;color:#fff;background:var(--hue);border-radius:9px;padding:4px 7px}
  .wk-more{display:flex;gap:10px}.wk-more button{min-height:40px!important;padding:0 18px!important;border-radius:20px!important;background:#2a1a20e6!important;color:#ffe2ac!important;font:600 14px/1 var(--sans)!important;box-shadow:0 0 0 1.5px #c99a55!important;pointer-events:auto}
@media (min-aspect-ratio:1/1){.wk-cards{display:flex;justify-content:center;gap:12px;width:auto}.wk-card{width:220px;height:190px;grid-template-columns:1fr;justify-items:center;text-align:center!important;row-gap:7px;padding:14px 12px!important}.wk-card i{grid-row:auto}}`;
const TINT = ['#8d8a92', '#3f86d8', '#9a55d6', '#e0a01c'], MARK = ['●', '◆', '★', '♛'];
// The game's own pictures: a spell as on its button, the rest by what it is
const PIC = { wickblade: 'blade', cinder: 'fire', ring: 'light', drum: 'lightning', rime: 'ice', hook: 'shadow', hotstep: 'dodge', furnace: 'helm', coldring: 'ring', skin: 'shield', boltstep: 'dodge', lamp: 'light', quick: 'dual', blight: 'katana', pool: 'water', shards: 'spear', heavy: 'gauntlets', second: 'wind', last: 'wand', crown: 'light', swamp: 'fire', storm: 'lightning', grinder: 'gravity', stick: 'staff', snuffer: 'hammer', cleaver: 'greatsword', shears: 'dual', lighter: 'wand' };
export const artOf = c => c.kind === 'spell' ? skillArt(SKILLS[c.id]) : glyph(PIC[c.id] || (c.kind === 'charm' ? 'ring' : 'shield'), c.kind === 'gift' ? HUE[GIFTS[c.id].family] : TINT[c.q]);
export const faceOf = (c, zh, held = {}) => { // held: the gifts you have, for the word about a union
  const l = zh ? 1 : 0; if (TABLE[c.kind]) { const o = TABLE[c.kind][c.id]; return { name: o.name[l], text: o.text[l], hue: TINT[c.q], tag: MARK[c.q] + (c.kind === 'weapon' ? ' +' + Math.round(QUALITY[c.q] * 160 - 100) + '%' : '') }; } if (c.kind === 'gift') { const G = GIFTS[c.id]; return { name: G.name[l], text: G.text[c.rank - 1][l], hue: G.union ? '#d99a1c' : HUE[G.family], tag: G.union ? (zh ? '合烛' : 'Two in one') : '', half: held[otherOf(c.id)] ? (zh ? '可合成：' : 'Becomes ') + GIFTS[partOf(c.id)].name[l] : '' }; }
  const S = SKILLS[c.id]; return { name: zh ? S.zh : S.name, text: c.rank > 1 ? (zh ? '威力更强。' : 'It hits harder.') : CAST[c.id].text[l], hue: HUE[CAST[c.id].family] };
};
export function cards({ layer, t, zh, wait, over, tap, held = {}, rolls = 0, low = false, tip = '' }) {
  const el = document.createElement('div'); el.className = 'wk-pick'; const h = document.createElement('h2'), box = document.createElement('div'); h.textContent = wait.kind === 'chest' ? t('wk.chest') : t('wk.level', { n: wait.level }); box.className = 'wk-cards'; el.append(h); if (tip) { const q = document.createElement('p'); q.className = 'wk-tip'; q.textContent = tip; el.append(q); } el.append(box);
  wait.cards.forEach((c, i) => { const f = faceOf(c, zh, held), b = document.createElement('button'); b.type = 'button'; b.className = 'wk-card'; b.dataset.i = i; b.style.setProperty('--hue', f.hue); for (const [tag, s] of [['i', ''], ['b', f.name], ['span', f.text], ['em', f.tag ? f.tag : c.rank > 1 ? ROMAN[c.rank] : t('wk.new')]]) { const o = document.createElement(tag); o.textContent = s; b.append(o); } if (f.half) { const o = document.createElement('small'); o.textContent = f.half; b.children[2].append(o); } b.firstChild.innerHTML = artOf(c); box.append(b); });
  const more = document.createElement('div'); more.className = 'wk-more'; for (const [i, key, on] of [[7, 'wk.roll', rolls > 0], [8, 'wk.broth', low]]) if (on && wait.kind === 'level') { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = t(key); more.append(b); } if (more.children.length) el.append(more);
  layer.append(el); const born = performance.now();
  return new Promise(ok => {
    const end = i => { win.removeEventListener('keydown', key, true); el.remove(); ok(i); }, win = el.ownerDocument.defaultView, soon = () => performance.now() - born < 260; // the thumb that was still hitting
    const key = e => { const i = '123'.indexOf(e.key); if (i < 0 || i >= wait.cards.length || soon()) return; e.preventDefault(); e.stopImmediatePropagation(); tap(); end(i); };
    win.addEventListener('keydown', key, true); over.then(() => end(null));
    el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b || soon()) return; tap(); end(+b.dataset.i); });
  });
}

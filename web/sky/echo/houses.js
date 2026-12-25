// WOLKENTUIN, the houses: the corner "Houses" on the map of the boat, and the short line that tells what a fight brought for your house.
//   addHouses(el, { store, lang, here, visit, go })   el: the open map; go({ visit }) sails: visit null is your own house, else { id, name }. Of somebody else you see the first name, nothing more
//   houseNews(answer, ui, lang)                       coins and rare things that came with an answer of the service
import { icon } from '../icons.js';
import { GOODS } from './rules/house.js';

export const COIN = '<svg class="hs-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e9b94a" stroke="#a87420" stroke-width="1.6"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#a87420" stroke-width="1.1"/><path d="M12 8.4l1.1 2.4 2.5.3-1.9 1.8.5 2.6-2.2-1.3-2.2 1.3.5-2.6-1.9-1.8 2.5-.3z" fill="#a87420"/></svg>';
const T = { houses: ['Houses', '小屋'], mine: ['My house', '我的小屋'], none: ['No other houses yet', '还没有别人的小屋'], here: ['You are here', '你在这里'], coins: ['+{n} coins for your house', '小屋金币 +{n}'], rare: ['New for your house: {n}', '小屋新物件：{n}'], close: ['Close', '关闭'] };
const word = (k, lang) => T[k][lang === 'zh' ? 1 : 0];
const CSS = `.sky-map .hs{position:absolute;inset:0;pointer-events:none;z-index:3}.sky-map .hs>*{pointer-events:auto}
.sky .sky-map .hs button{position:static;transform:none;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;width:auto;min-height:48px;padding:0 14px;border-radius:14px;background:#f1e9d2;color:#24383b;font:500 16px var(--sans);text-align:left}.sky .sky-map .hs button span{margin:0;padding:0;background:none;color:inherit;font:inherit}.sky .sky-map .hs svg{position:static;width:23px;height:23px;flex:none;inset:auto}
.sky .sky-map .hs .hs-open{position:absolute;left:var(--l);bottom:var(--b);gap:7px;padding:0 17px 0 13px;border-radius:24px;background:#fffaea;font-weight:600;box-shadow:0 6px 20px rgba(16,34,60,.32)}.sky .sky-map .hs .hs-open svg{color:#b5402f}
.hs-list{position:absolute;left:var(--l);bottom:calc(var(--b) + 58px);width:min(290px,calc(100vw - 28px));max-height:min(56vh,400px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:8px;border-radius:20px;background:#fffaea;box-shadow:0 14px 44px rgba(16,34,60,.4);display:grid;gap:5px}.hs-list[hidden]{display:none}
.sky .sky-map .hs-list button:first-child{background:#2c6e66;color:#fffaea}.sky .sky-map .hs-list button:disabled{opacity:.7}.hs-list p{margin:6px 8px;font:400 14px var(--sans);color:#5f7370}.hs-list small{margin-left:auto;font-size:12px;opacity:.8}
@media (orientation:landscape) and (max-height:540px){.sky .sky-map .hs .hs-open{flex-direction:column;justify-content:center;gap:1px;min-height:58px;padding:4px 10px;border-radius:18px;font-size:13px}.hs-list{left:calc(var(--l) + 84px);bottom:var(--b);max-height:calc(100vh - 28px)}}`;

export function addHouses(el, { store, lang, here, visit = null, go }) {
  const doc = el.ownerDocument, box = doc.createElement('aside'), open = doc.createElement('button'), list = doc.createElement('div'), css = doc.createElement('style'), mine = here === 'house' && !visit; let asked = false;
  css.textContent = CSS; box.className = 'hs'; open.type = 'button'; open.className = 'hs-open'; open.innerHTML = `${icon('home')}<span></span>`; open.lastChild.textContent = word('houses', lang); open.setAttribute('aria-expanded', 'false'); list.className = 'hs-list'; list.hidden = true;
  const row = (name, o, off) => { const b = doc.createElement('button'); b.type = 'button'; b.innerHTML = `${icon(o ? 'person' : 'home')}<span></span>`; b.children[1].textContent = name; if (off) { b.disabled = true; const s = doc.createElement('small'); s.textContent = word('here', lang); b.append(s); } b.onclick = () => go({ visit: o }); list.append(b); };
  const note = k => { const p = doc.createElement('p'); p.textContent = k; list.append(p); return p; };
  row(word('mine', lang), null, mine);
  box.addEventListener('click', e => e.stopPropagation()); box.addEventListener('pointerdown', e => e.stopPropagation()); // these are not lands: the map itself has nothing to do with them
  open.onclick = () => {
    list.hidden = !list.hidden; open.setAttribute('aria-expanded', String(!list.hidden)); if (asked || list.hidden) return; asked = true; const wait = note('…');
    Promise.resolve(store?.do?.('houses')).then(a => { wait.remove(); const l = a?.houses ?? []; for (const { id, name } of l) row(name, { id, name }, visit?.id === id); if (!l.length) note(word('none', lang)); }).catch(() => { asked = false; wait.textContent = word('none', lang); });
  };
  box.append(css, list, open); el.append(box); return box;
}
export function houseNews(a, ui, lang) {
  if (!a || a.again) return; const zh = lang === 'zh' ? 1 : 0;
  if (a.coinsWon) ui.say(word('coins', lang).replace('{n}', a.coinsWon), { icon: 'home', ms: 2600 });
  (a.rareWon ?? []).forEach((k, i) => setTimeout(() => ui.say(word('rare', lang).replace('{n}', GOODS[k]?.name[zh] ?? ''), { icon: 'home', ms: 4200 }), 2700 + i * 4300));
}

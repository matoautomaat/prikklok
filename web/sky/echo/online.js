// WOLKENTUIN, playing together: the small round button at the top right that says how many friends are in the game now, in whatever land. A tap opens a short list:
// a face, a first name, the land, and "Go there": the boat that is there already (travel.js), or, in your own land, a hop to where he stands.
// Who is there comes from mates_list.js (one quiet channel for all lands) and, for your own land, from friends.js. Nobody is called.
// Under them: when the others were last here (last_seen.js). Only that time is kept, only of who has "Play together" on.
//   createOnline({ root, ui, save, t, call, line, here, C, p, audio, mates, may, hop, sail, turn, doing })
//     crew() the party (crew.js) or null: it stands at the top of the list, and whoever is not in it can be invited
//     mates() friends.js or null     may() you can leave now     hop(place) in this land     sail(land) to another     turn() puts "play together" on     doing() a word or ''
import { createList } from './mates_list.js';
import { createSeen, away } from './last_seen.js';
import { createLine } from './together.js';
import { floorAt } from '../sim.js';

export const LAND = { isles: ['Cloud Isles', '云上群岛'], castle: ['Sky Castle', '天空城堡'], haunt: ['Haunted House', '幽灵古宅'], fair: ['Cloud Fair', '云上游乐园'], peak: ['Giant Mountain', '巨兽山'], park: ['Disney Park', '迪士尼乐园'], bellwater: ['Bellwater Reach', '钟水湾'], skerry: ['Ebbstone Coast', '退潮石岸'] };
const WORDS = { title: ['Friends online', '在线好友'], none: ['Nobody else is playing right now', '现在没有别人在玩'], wait: ['Looking who is here…', '正在看谁在线…'], soon: ['On your way…', '马上就到…'], here: ['here with you', '和你在一起'], now: ['online now', '在线'], past: ['Last online', '上次在线'], go: ['Go there', '去那里'], off: ['Play together is off. Turn it on to see friends and be seen: your first name, where you walk and when you were last online.', '一起玩还没打开。打开后你能看到朋友，朋友也能看到你：名字、位置和上次在线时间。'], on: ['Turn on', '打开'], busy: ['Not right now', '现在不行'], count: ['{n} friends online', '{n} 位好友在线'] };
const FACES = ['lan', 'bo', 'xin', 'asami', 'masker'], CSS = `
.sky .on-btn,.sky .da-btn{position:absolute;width:40px;height:40px;font-size:22px !important;right:var(--r);pointer-events:auto;transition:opacity .25s ease}
.sky .on-btn{top:calc(var(--t) + 46px)}.sky .da-btn{top:calc(var(--t) + 138px)}.on-btn::after,.da-btn::after{content:"";position:absolute;inset:-3px -5px}
.on-btn em{position:absolute;right:-3px;top:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#fff3d2;color:var(--ink);font:700 12px/18px var(--sans);font-style:normal;text-align:center;text-shadow:none}.on-btn em:empty{display:none}
.is-quiet .on-btn,.is-quiet .da-btn,.rt-live .on-btn,.rt-live .da-btn,.is-cook .on-btn,.is-cook .da-btn,.is-ride .on-btn,.is-ride .da-btn,.sky:not([data-view=play]) .on-btn,.sky:not([data-view=play]) .da-btn,.on-btn[hidden],.da-btn[hidden]{display:none !important}
.on-pop{position:absolute;right:calc(var(--r) + 48px);top:calc(var(--t) + 46px);width:min(268px,calc(100% - var(--r) - 62px));max-height:min(300px,calc(100% - var(--t) - 66px));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:9px;border-radius:18px;background:rgba(20,44,50,.96);color:var(--ivory);pointer-events:auto;box-shadow:0 4px 18px rgba(10,30,36,.3)}.on-pop[hidden]{display:none}.sky:not([data-view=play]) .on-pop{display:none}.sky-layer:has(>.on-pop:not([hidden])){z-index:7} /* an open list wins from bubbles, marks and buttons beside it */
@media (orientation:landscape) and (max-height:389px){.sky .da-btn{top:calc(var(--t) + 92px);right:calc(var(--r) + 48px)}.sky .da-layer .on-pop{right:calc(var(--r) + 96px);width:min(268px,calc(100% - var(--r) - 110px))}} /* a low phone lying down: under each other they stood on the big button (Carry) and its name, so dancing stands beside the chat */
@media (orientation:landscape) and (max-height:335px){.sky:has(.da-btn:not([hidden])) .sky-act .sky-tag{margin-right:104px}} /* lower still: the name above it goes beside those two */
.sky .on-pop p{font:500 14px/1.35 var(--sans);margin:2px 5px 6px}.sky .on-pop p b{font-weight:600}
.on-row{display:flex;align-items:center;gap:8px;min-height:46px}.on-row>i{flex:none;width:32px;height:32px;border-radius:50%;background:#cfe6dc url(${new URL('../assets/people/minimap.webp', import.meta.url).href}) 0 0/500% 100% no-repeat}.on-row>span{flex:1;min-width:0}.on-row b,.on-row small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.on-row b{font:600 15px/1.2 var(--sans)}.on-row small{font:500 12.5px/1.25 var(--sans);opacity:.8;white-space:normal;text-wrap:balance}
.on-row.on-past{min-height:30px;justify-content:space-between;padding:0 5px}.on-row.on-past small{flex:none;white-space:nowrap}
.sky .on-go{flex:none;min-height:44px;padding:0 12px;border-radius:22px;background:var(--jade2);color:var(--ivory);font:600 13.5px/1 var(--sans)}.sky .on-go:active{transform:scale(.95)}
.sky .da-row{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;padding:0 10px;border-radius:14px;color:var(--ivory);font:600 15px/1.15 var(--sans);text-align:left}.sky .da-row:active,.sky .da-row.is-on{background:rgba(255,243,210,.18)}.da-row .sky-i{flex:none;font-size:24px;color:var(--gold2)}`;
export function sheet(doc) { if (doc.getElementById('sky-online')) return; const e = doc.createElement('style'); e.id = 'sky-online'; e.textContent = CSS; doc.head.append(e); }
// a small list beside the buttons: one at a time, and a touch of the world closes it
export function popOf(root, layer, btn) {
  const doc = root.ownerDocument, e = doc.createElement('div'); e.className = 'on-pop'; e.hidden = true; layer.append(e);
  const shut = q => { if (!e.hidden && !e.contains(q.target) && !btn.contains(q.target)) show(false); }, show = v => { e.hidden = !v; btn.setAttribute('aria-expanded', String(v)); }; root.addEventListener('pointerdown', shut, true); show(false);
  return { e, show, get open() { return !e.hidden; }, dispose() { root.removeEventListener('pointerdown', shut, true); e.remove(); } };
}

// Who stands in the list: everybody of the big channel, and who is here but not on it (an older page). A person is one line, also when both know him.
export function rowsOf(list, figs, here) {
  const left = [...figs], rows = [];
  for (const P of list) { let f = null; if (P.here === here) { const i = left.findIndex(F => F.P.name === P.name); if (i >= 0) [f] = left.splice(i, 1); } rows.push({ id: P.id, name: P.name, who: P.who, here: P.here, doing: P.doing, F: f, mark: P.mark ?? f?.P.mark ?? null }); }
  for (const F of left) if (!rows.some(r => r.name === F.P.name && r.here !== here)) rows.push({ id: F.P.id, name: F.P.name, who: F.P.look?.who || 'lan', here, doing: '', F, mark: F.P.mark ?? null }); // just sailed away: he is still seen here for a moment, that is not a second person
  return rows.sort((a, b) => (b.here === here) - (a.here === here) || a.name.localeCompare(b.name));
}
// a place beside him with a floor under it, or his own. foes: the animals he fights: then on his other side, never in one of them
const CLEAR = 2.6;
export function beside(o, floor, foes = []) {
  const far = (x, z) => Math.min(...foes.map(f => Math.hypot(f.x - x, f.z - z))), first = foes.length && foes.reduce((a, f) => (Math.hypot(f.x - o.x, f.z - o.z) < Math.hypot(a.x - o.x, a.z - o.z) ? f : a)), from = first ? Math.atan2(o.x - first.x, o.z - first.z) : o.yaw; let best = null, most = -1;
  for (let i = 0; i < 8; i++) {
    const a = from + Math.PI / 4 * (i % 2 ? (i + 1) / 2 : -i / 2), x = o.x + Math.sin(a) * 1.6, z = o.z + Math.cos(a) * 1.6, y = floor(x, z, o.y + 0.7); if (!(y > -1e8 && Math.abs(y - o.y) < 0.6)) continue;
    const q = { x, y, z, yaw: Math.atan2(o.x - x, o.z - z) }, d = foes.length ? far(x, z) : CLEAR; if (d >= CLEAR) return q; if (d > most) { most = d; best = q; }
  }
  return best || { x: o.x, y: o.y, z: o.z, yaw: o.yaw };
}
// where the animals of his fight stand, and whether he and they are there to see (main.js: hop keeps the cloud that long, and never longer than it did for the land)
export const foesOf = (F, id) => [...(F?.foes?.all?.values() || [])].filter(S => S.P?.id === id && !S.over).flatMap(S => S.L.filter(q => q.seen && !q.dead).map(q => q.E));
export function there(F, id) { const f = F?.figs?.get(id); return !f || !!f.c && !!f.seen; }

export function createOnline({ root, ui, save, t, call = null, line = null, seen = null, here, C, audio, mates = () => null, may = () => true, hop, sail, turn, doing = () => '', crew = () => null }) {
  const doc = root.ownerDocument, win = doc.defaultView, conf = win.STAFF_CONFIG || {}, talk = line || (conf.url && conf.key ? o => createLine({ url: conf.url, key: conf.key, ...o }) : null), zh = t.lang === 'zh' ? 1 : 0, w = (k, n) => WORDS[k][zh].replace('{n}', n); sheet(doc);
  const layer = ui.layer('on-layer'), btn = doc.createElement('button'); btn.type = 'button'; btn.className = 'sky-round on-btn'; btn.innerHTML = ui.icon('person') + '<em></em>'; layer.append(btn);
  const pop = popOf(root, layer, btn), num = btn.lastChild; let L = null, shown = null, wait = 0, last = '', dead = false; const S = seen && createSeen({ ask: seen, on: () => paint(), was: !!save.told?.('seen.on'), keep: v => (v ? save.tell : save.untell)?.('seen.on') });
  const rows = () => (L ? rowsOf(L.list, mates()?.figs?.values() || [], here) : []), on = () => !!save.settings.together;
  const mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const nap = ms => new Promise(f => setTimeout(f, ms));
  async function go(r) { pop.show(false); if (!may()) return ui.say(w('busy'), { icon: 'person' }); audio.play?.('tap'); if (r.here !== here) return sail(r.here); const o = r.F?.o; if (o?.x == null || !o.ground) return ui.say(w('busy'), { icon: 'person' }); const id = r.F.P.id, firm = () => o.y - floorAt(C, o.x, o.z, o.y + .7) < 3; r.F.goes = performance.now(); for (let i = 0; i < 60 && !firm() && !dead; i++) { if (i === 4) ui.say(w('soon'), { icon: 'person' }); await nap(200); } /* they stand on something that only comes now (the dream of Elowen, a palace of ice) */ if (!firm() || dead || !may()) return ui.say(w('busy'), { icon: 'person' }); hop({ ...beside(o, (x, z, y) => floorAt(C, x, z, y), foesOf(mates(), id)), ready: () => there(mates(), id) }); }
  function paint() { // only when something in it is new: a list that is made again under a thumb eats the tap
    const R = rows(), n = R.length, past = on() && S ? away(S.list, R.map(r => r.name), !!zh) : [], key = JSON.stringify([past, crew()?.key, on(), mates()?.state, R.map(r => [r.id, r.name, r.here, r.who, !!r.F])]); if (key === last) return; last = key; const word = w('count', n); num.textContent = on() && n ? n : ''; btn.setAttribute('aria-label', word); btn.title = word;
    const E = crew()?.panel(mk, on() ? go : null) ?? [] /* also with Play together off: you can always leave */, all = on() && R.length > 0 && R.every(r => crew()?.has(r.mark)) /* they are all in your party */, head = mk('p'); head.append(mk('b', '', w('title') + (n ? ' · ' + n : ''))); if (!all) E.push(head);
    if (!on()) { const b = mk('button', 'on-go', w('on')); b.onclick = () => { turn(); pop.show(false); }; E.push(mk('p', '', w('off')), b); } else if (!n) E.push(mk('p', '', w(mates()?.state === 'on' ? 'none' : 'wait')));
    for (const r of R) { if (crew()?.has(r.mark)) continue; /* at the top already */ const e = mk('div', 'on-row'), f = mk('i'), s = mk('span'), land = LAND[r.here]; f.style.backgroundPositionX = Math.max(0, FACES.indexOf(r.who)) * 25 + '%'; s.append(mk('b', '', r.name), mk('small', '', (land ? land[zh] : r.here) + ' · ' + w(r.here === here ? 'here' : 'now'))); e.append(f, s); const I = crew()?.invite(r.mark, r.name); if (I) { const b = mk('button', 'on-go cr-in', I.label); b.disabled = I.off; b.onclick = I.use; e.append(b); } if (land && (r.here !== here || r.F)) { const b = mk('button', 'on-go', w('go')); b.onclick = () => go(r); e.append(b); } E.push(e); }
    if (past.length) { const h = mk('p'); h.append(mk('b', '', w('past'))); E.push(h); for (const q of past) { const e = mk('div', 'on-row on-past'); e.append(mk('b', '', q.name), mk('small', '', q.text)); E.push(e); } } // LAST SEEN
    pop.e.replaceChildren(...E);
  }
  function see() { // the channel is only open while you play together and look at the picture
    const v = !dead && on() && !!talk && !doc.hidden; if (v && !L) L = createList({ ask: () => call('together'), line: talk, me: () => ({ look: save.look, doing: doing() }), here, on: paint, nudge: () => crew()?.heard() }); else if (!v && L) { L.close(); L = null; }
    paint();
  }
  btn.addEventListener('click', () => { audio.play?.('tap', { vol: 0.5 }); last = ''; S?.look(); paint(); pop.show(!pop.open); }); doc.addEventListener('visibilitychange', see); win.addEventListener('pagehide', bye); win.addEventListener('pageshow', see); function bye() { L?.close(); L = null; }
  const stop = ui.each(dt => { if ((wait -= dt) > 0) return; wait = 0.5; if (!doc.hidden) S?.tell(on()); if (!!L !== (on() && !!talk && !doc.hidden)) see(); else paint(); const h = root.classList.contains('rt-live') || root.classList.contains('is-quiet') || root.dataset.view !== 'play'; if (h !== shown) { shown = h; if (h) pop.show(false); } }); see();
  return { btn, pop, rows, open() { last = ''; paint(); pop.show(true); }, nudge: l => L?.nudge(l), get list() { return L; }, dispose() { if (dead) return; dead = true; S?.dispose(); stop(); bye(); doc.removeEventListener('visibilitychange', see); win.removeEventListener('pagehide', bye); win.removeEventListener('pageshow', see); pop.dispose(); layer.remove(); } };
}

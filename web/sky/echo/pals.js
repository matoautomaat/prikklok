// WOLKENTUIN: who goes with you. On the screen of a fight (the owner, 25-12: not where you walk about) one small round button with its face
// at the left; tap it and the ones you keep at hand stand beside it, tap one and it comes after the fight. Walking about there is only Ride.
// The one thing it can do for you (find, light, lift, dig or warm) is on its page in the book. It never fights: when you do, it steps
// aside (pack.js). Which ones are at hand you say in the book (page()). What may be: rules/grow.js.
//   lead({ x, y, z }): the little light flies there · still(): you walk about freely · shining(): it is dark enough for a lamp · lamp: for echo/night.js
import { faceOf } from './faces.js';
import { esc } from '../ui.js';
import { icon } from '../icons.js';
import { BY_ID, MAX_LEVEL } from './rules/species.js';
import { nameOf, xpFor } from './rules/grow.js';
import { FAVOURITES, SKILL_NOTE, skillOf, RIDES, rideOf, growthOf, helpRest, nextStep } from './rules/grow.js';

const L = zh => (en, cn) => zh ? cn : en;
const ICON = { find: 'luck', light: 'lantern', lift: 'jump', dig: 'crystal', warm: 'dumpling' }, NEAR = 70, REST = 8000;
export function createPals({ root, store, faces, ui, t, audio, p, C, fx, pack = () => null, lead = () => {}, still = () => true, shining = () => true, ride = () => null }) {
  const zh = t.lang === 'zh', say = L(zh), css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./pals.css', import.meta.url).href; document.head.append(css);
  const el = document.createElement('div'); el.className = 'pl'; el.innerHTML = '<div class="pl-main"></div><div class="pl-row"></div>'; root.append(el);
  const main = el.firstChild, row = el.lastChild; let key = '', open = false, shut = 0, again = 0, bright = 0;
  const lamp = { on: true, site: p }; // hangs above you as long as `bright` says
  const show = v => { open = v; el.classList.toggle('open', v); clearTimeout(shut); if (v) shut = setTimeout(() => show(false), 6000); };
  function draw() {
    beside();
    const s = store.state, own = id => s.creatures.find(c => c.id === id), now = own(s.team.walk[0]), l = [...new Set([...(s.favs || []), ...s.team.walk])].map(own).filter(Boolean);
    const up = !!ride()?.on, may = !!ride()?.free /* not in a game, at a table or indoors: a button that does nothing only puzzles you */, k = JSON.stringify([now?.id, up, may, now?.stage, l.map(c => [c.id, c.stage, c.hue]), s.started]); if (k === key) return; key = k;
    el.classList.toggle('on', !!s.started && !!s.creatures.length);
    main.innerHTML = `<button type="button" data-open aria-label="${esc(now ? nameOf(now, zh) : say('Who comes along?', '谁跟着你？'))}">${now ? faceOf(now) : icon('paw')}</button>${rideOf(now) && may ? `<button type="button" class="pl-ride" data-ride aria-pressed="${up}">${esc(up ? say('Get off', '下来') : say('Ride', '骑'))}</button>` : ''}`;
    row.innerHTML = l.map(c => `<button type="button" data-go="${esc(c.id)}" aria-pressed="${c === now}" aria-label="${esc(nameOf(c, zh))}">${faceOf(c)}</button>`).join('') + (now ? `<button type="button" data-go="" aria-label="${esc(say('Walk alone', '自己走'))}">${icon('close')}</button>` : '');
    faces.fill(el);
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!d) return; audio.play?.('tap');
    if ('open' in d) return show(!open);
    if ('ride' in d) { const r = ride(), up = r?.on; if (!r?.toggle()) ui.say(say('Let it come beside you first.', '先等它走到你身边。'), { icon: 'paw', ms: 1800 }); else if (!up) ui.say(say('Off you go!', '出发！'), { icon: 'paw', ms: 1200 }); return draw(); }
    show(false); if (!('go' in d) || d.go === (store.state.team.walk[0] ?? '')) return;
    store.do('follow', { id: d.go || null }).catch(() => {});
    const c = store.state.creatures.find(q => q.id === d.go); if (c) ui.say(say(`${nameOf(c, false)} comes with you after the fight`, `打完后${nameOf(c, true)}跟你一起走`), { icon: 'paw', ms: 1800 });
  });
  function help() {
    const c = store.state.creatures.find(q => q.id === store.state.team.walk[0]), a = c && skillOf(c.species), B = c && pack()?.at(c.id), n = Date.now(); if (!c || !still()) return;
    const far = growthOf(c).far; const no = (en, cn) => ui.say(say(en, cn), { icon: 'paw', ms: 2200 }), yes = more => { B?.do?.('happy'); again = n + REST; ui.say(t.of(a.name) + (more ? ': ' + more : ''), { icon: ICON[a.kind], ms: 2600 }); };
    if (n < again) return no('Give it a moment.', '让它歇一下。');
    if (a.kind === 'find') {
      const back = store.state.back || {}, now = store.now?.() ?? n; let best = null, m = NEAR + far * 25; for (const f of C?.finds || []) { const d = Math.hypot(f.x - p.x, f.z - p.z) + Math.abs(f.y - p.y); if (d > 3 && d < m && !(back[f.id] > now)) { m = d; best = f; } }
      if (!best) return no('It finds nothing here.', '附近什么也没有。'); lead(best); return yes(say('follow the light', '跟着小光走'));
    }
    if (a.kind === 'light') { if (!shining()) return no('It is light enough here.', '这里已经够亮了。'); bright = n + 90000 + far * 45000; return yes(); }
    if (a.kind === 'lift') { if (!p.ground) return no('Stand still for a moment.', '先站稳。'); p.vy = 14 + far * 1.2; p.ground = null; p.jumps = 1; p.cut = false; fx?.burst?.('puff', p.x, p.y + 0.1, p.z, { n: 6 }); audio.play?.('bounce'); return yes(); }
    const left = (store.state.helped || 0) + helpRest(c) - (store.now?.() ?? n); if (left > 0) return no(`Again in ${Math.ceil(left / 60000)} min.`, `${Math.ceil(left / 60000)}分钟后再来。`);
    store.do('help').then(r => { const g = r.got || {}; audio.play?.('gem'); yes(g.dumplings ? say('a dumpling', '一个饺子') : g.crystals ? say('a crystal', '一颗水晶') : say('a stone', '一块石头')); }).catch(() => no('Not now.', '现在不行。'));
  }
  // the quest line may come, go and get a second line of text: the button for riding makes room for it at once
  let line = null, sizes = null; const room = () => { const w = line?.offsetWidth || 0; el.classList.toggle('by-line', w > 0); el.style.setProperty('--quw', w + 'px'); el.style.setProperty('--quh', (line?.offsetHeight || 0) + 'px'); };
  const beside = () => { if (line?.isConnected) return; line = root.querySelector('.qu-line'); sizes?.disconnect(); if (line && globalThis.ResizeObserver) { sizes = new ResizeObserver(room); sizes.observe(line); } room(); };
  const off = store.on(draw), look = setInterval(draw, 400); draw(); // it may set you down by itself: then the button says so
  return { get open() { return open; }, get lamp() { return Date.now() < bright ? lamp : null; }, help, el, main, dispose() { off(); sizes?.disconnect(); clearTimeout(shut); clearInterval(look); css.remove(); el.remove(); } };
}

// ---- its page in the book: who follows, what it does, and what exactly the next step needs
const line = (ok, name, have, need) => `<p class="${ok ? 'ok' : ''}"><span>${ok ? '✓' : '○'}</span><span>${esc(name)}</span><b>${Math.min(have, need)} / ${need}</b><i class="bar" style="--v:${Math.round(Math.min(1, have / need) * 100)}%"></i></p>`;
export function page(c, s, t) {
  const zh = t.lang === 'zh', say = L(zh), k = BY_ID[c.species], a = skillOf(c.species), on = s.team.walk[0] === c.id, fav = (s.favs || []).includes(c.id), full = !fav && (s.favs || []).length >= FAVOURITES;
  const more = nextStep(c);
  const go = `<div class="pp"><button type="button" class="sky-bar ${on ? '' : 'is-main'}" data-pal="${on ? 'home' : 'go'}"><span>${esc(on ? say('Follows you · send home', '正在跟随 · 让它回家') : say('Come with me', '跟我走'))}</span></button><button type="button" class="sky-bar" data-pal="${fav ? 'unfav' : 'fav'}" ${full ? 'disabled' : ''} aria-pressed="${fav}"><span>${fav ? '★' : '☆'} ${esc(say('Favourite', '常用'))}</span></button></div>`;
  const next = c.level >= MAX_LEVEL && c.stage ? `<p>${esc(say('Fully grown.', '已经完全长大。'))}</p>`
    : c.stage ? line(false, say(`To level ${c.level + 1}`, `离${c.level + 1}级`), c.xp, xpFor(c.level))
    : line(c.level >= k.grows.level, say('Level', '等级'), c.level, k.grows.level);
  const tip = more ? say(`Level ${more.level}: `, `${more.level}级：`) + t.of(more.name) + say('.', '。') : ''; // what feeding works towards. What it eats: food.js
  return { go, skill: `<p class="sky-skill"><b>${esc(t.of(a.name))}.</b> ${esc(t.of(SKILL_NOTE[a.kind]))}</p>${on ? `<div class="pp"><button type="button" class="sky-bar" data-pal="help"><span>${esc(say('Do it now', '现在就做'))}</span></button></div>` : ''}`,
    next: `<div class="pp-next"><h2>${esc(c.stage ? say('Next step', '下一步') : say('Next step: ', '下一步：') + t.of(k.stages[1].name))}</h2>${next}${tip ? `<small>${esc(tip)}</small>` : ''}${RIDES[c.species] ? `<small>${esc(rideOf(c) ? say('It can carry you: tap Ride.', '它能驮着你走：点“骑”。') : say('Once fully grown, it can carry you.', '完全长大以后，它能驮着你走。'))}</small>` : ''}</div>` };
}
export function tapPage(d, c, store) {
  const a = { go: { id: c.id }, home: { id: null }, fav: { id: c.id, fav: true }, unfav: { id: c.id, fav: false } }[d.pal];
  if (a) store.do('follow', a).catch(() => {});
}

// VESPER: the moment after you beat Pale Vesper. One calm screen with two large pictures: a tap looks, "Choose" is sure, "Later" may too. Then its
// film at once, and then the skill, which one button puts on your bar. The service counts and gives (rules/hero.js); this only asks.
//   const P = createPrize(X)    X: main.js need_ and { show(f, sec): the game waits, rest(on), quiet(): is this a calm moment }
//   P.look(dt)     now and then: is there a choice? The two men wait in his hall (hall.js) and one line says so, once. This screen comes by itself only
//                  when the people of the hall could not be fetched
//   P.learn(id)    from the hall, IN the tap: the film, the skill, its place on the bar. Over when all of it is closed
//   P.open()       from the skill page          P.watch(id)   the film of a skill you have, IN the tap          P.on   P.dispose()
import { esc } from '../../ui.js';
import { SKILLS } from '../../combat/rt_skills.js';
import { skillArt } from '../../combat/glyph.js';
import { ITEMS, leftOf, waiting } from '../rules/hero.js';
import { keep, playKit, canShield, setFor } from '../rules/spells.js';
import { SHORT } from '../skill_says.js';
import { fill, setOf } from '../skills.js';
import { createFilm, stillOf } from './film.js';
import { wordsOf } from './words.js';
import { SAYS } from './men.js';
const CALM = 1.6; // so many seconds of quiet first
const CSS = `.vp{--vh:100vh;position:absolute;inset:0;z-index:92;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:radial-gradient(ellipse at 50% 40%,#2a2146f5,#0e0b1cfa);color:#fffaea;opacity:0;transition:opacity .35s;pointer-events:auto;touch-action:none}.vp.is-on{opacity:1}@supports(height:100dvh){.vp{--vh:100dvh}}
.sky .vp h1{font:600 17px/1.3 var(--sans);text-align:center;text-wrap:balance}
.vp-two{display:flex;gap:12px;justify-content:center;width:100%;min-height:0}
.sky .vp-c{position:relative;display:block;flex:0 1 min(46vw,calc((var(--vh) - 172px)*16/9));min-width:0;text-align:left;border-radius:14px;overflow:hidden;background:#17122a;box-shadow:0 0 0 1.5px #ffffff2e;transition:box-shadow .2s,opacity .2s}
.vp-c img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#1d1735}
.vp-c span{display:block;padding:7px 12px 9px}.vp-c b{display:block;font:600 16px/1.25 var(--sans)}.vp-c small{display:block;font:500 13px/1.3 var(--sans);opacity:.82}
.vp-c[aria-pressed=true]{box-shadow:0 0 0 3px #e9cf8f,0 0 26px #b48cff66}.vp-two.is-one .vp-c[aria-pressed=false]{opacity:.6}
.vp-do{display:flex;gap:12px;align-items:center;justify-content:center;min-height:48px;width:min(460px,100%)}.sky .vp-do button{min-height:46px;border-radius:23px;padding:8px 20px;font:600 15px/1.2 var(--sans);color:#fffaea;background:#ffffff1f}
.sky .vp-do .is-main{flex:0 1 auto;min-width:210px;background:#2c6e66}.sky .vp-do .is-main:disabled{background:#ffffff14;color:#fffaeaa8}
.vp-note{min-height:19px;font:500 13px/1.4 var(--sans);text-align:center;color:#f3dfae}
.vp-new{position:relative;width:112px;height:112px;margin:12px;border-radius:50%;display:grid;place-items:center;background:#17122a;box-shadow:0 0 0 2px #e9cf8f,0 0 46px 10px #b48cff80;animation:vp-in .9s cubic-bezier(.2,.9,.3,1.1) both}.vp-new svg{width:78px;height:78px}
.vp.is-calm .vp-new{animation:none}@keyframes vp-in{from{transform:scale(.55);opacity:0;box-shadow:0 0 0 2px #e9cf8f00,0 0 0 0 #b48cff00}60%{box-shadow:0 0 0 2px #fff,0 0 80px 30px #cdb2ffc0}to{transform:none;opacity:1}}
@media (orientation:portrait){.vp{gap:14px}.vp-two{flex-direction:column;align-items:center}.sky .vp-c{flex:0 0 auto;width:min(100%,calc((var(--vh) - 330px)*.5*16/9))}.vp-two.has-one .vp-c{width:100%}}
@media (orientation:landscape){.vp-two.has-one .vp-c{flex-basis:min(62vw,calc((var(--vh) - 172px)*16/9))}}`;
let sheet = null; const styled = () => { if (sheet?.isConnected) return; sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); };
const asked = new Map(); // who chose "Later" after how many wins: not again by itself before the next win or the next time the game opens (another land is no new time)

export function createPrize(X) {
  const { store, root, lang, show, rest, quiet } = X, audio = { play: (...a) => X.audio.play(...a) }, zh = lang === 'zh', word = wordsOf(zh), nameOf = id => (zh ? SKILLS[id].zh : SKILLS[id].name), H = () => store.state.hero;
  const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; styled();
  const film = createFilm({ root, zh, get audio() { return X.audio; }, rest }); let box = null, one = false /* from the hall: no choice screen after it */, still = 0, gone = false, on = false, finish = null, news = '', pick = 0, busy = false;
  const wins = h => h?.bosses?.vesper | 0, who = X.save?.who || '';

  function look(dt) { still = quiet() ? still + dt : 0; if (on || gone || film.on || still < CALM || !waiting(H())) return false; const K = X.parts?.resto?.keep; if (K?.hallLost) { if (asked.get(who) === wins(H())) return false; open(); return true; } if (K?.hall || asked.get('line ' + who) === wins(H())) return false; asked.set('line ' + who, wins(H())); X.ui?.say?.(X.t.of(SAYS.wait), { icon: 'person', ms: 5200 }); return false; }
  function learn(id) { if (on || gone || film.on || !leftOf(H()).includes(id) || !waiting(H())) return Promise.resolve(false); on = one = true; return show(() => new Promise(r => { finish = () => { finish = null; r(true); }; news = ''; busy = false; pick = id; take(id); }), 1e9).finally(() => { on = one = false; still = 0; clear(); film.drop(); }); }
  function open() { if (on || gone || film.on || !waiting(H())) return Promise.resolve(false); on = true; return show(run, 1e9).finally(() => { on = false; still = 0; clear(); film.drop(); }); }
  const clear = () => { const b = box; box = null; if (b) { b.style.pointerEvents = 'none'; b.classList.remove('is-on'); setTimeout(() => b.remove(), 380); } window.removeEventListener('keydown', key, true); };
  function page(html, tap) {
    if (!box) { box = document.createElement('div'); box.setAttribute('role', 'dialog'); box.className = 'vp' + (calm ? ' is-calm' : ''); for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) box.addEventListener(k, e => e.stopPropagation(), { passive: true }); root.append(box); const b = box; requestAnimationFrame(() => b.classList.add('is-on')); window.addEventListener('keydown', key, true); }
    box.innerHTML = html; const from = performance.now(); box.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (b && !b.disabled && (performance.now() - from > 450 || b.dataset.id)) tap(b.dataset, b); }; // a thumb still busy with the fight chooses nothing
  }
  const key = e => { if (film.on) return; e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); box?.querySelector('[data-later]')?.click(); } }; // no key walks behind it; Tab, Enter and Space do what they do

  function run() { return new Promise(r => { finish = () => { finish = null; r(true); }; news = ''; busy = false; const l = leftOf(H()); pick = l.length === 1 ? l[0] : 0; if (pick) film.fetch(pick); choice(); audio.play('gem'); }); }
  const title = l => word(l.length > 1 ? 'won' : 'left');
  function choice() {
    if (one) { if (busy) return page(`<h1 role="status">${esc(word('wait'))}</h1>`, () => {}); if (news) X.ui?.say?.(news, { icon: 'offline', ms: 5200 }); return finish?.(); } // the choice is still there, and so are the two men
    const l = leftOf(H()); if (!waiting(H())) return finish?.();
    page(`<h1 role="status">${esc(news || title(l))}</h1><div class="vp-two${pick ? ' is-one' : ''}${l.length > 1 ? '' : ' has-one'}">${l.map(id => `<button type="button" class="vp-c" data-id="${id}" aria-pressed="${id === pick}"><img src="${stillOf(id)}" alt="" draggable="false"><span><b>${esc(nameOf(id))}</b><small>${esc(SHORT[id][zh ? 1 : 0])}</small></span></button>`).join('')}</div>
      <div class="vp-do"><button type="button" data-later>${esc(word('later'))}</button><button type="button" class="is-main" data-sure ${pick && !busy ? '' : 'disabled'}>${esc(busy ? word('wait') : pick ? word('choose', { w: nameOf(pick) }) : word('tap'))}</button></div>`,
    (d, b) => {
      if (busy) return;
      if (d.id) { news = ''; pick = +d.id; audio.play('tap'); film.fetch(pick); box.querySelector('.vp-two').classList.add('is-one'); for (const c of box.querySelectorAll('.vp-c')) c.setAttribute('aria-pressed', String(+c.dataset.id === pick)); const s = box.querySelector('[data-sure]'); s.disabled = false; s.textContent = word('choose', { w: nameOf(pick) }); box.querySelector('h1').textContent = title(leftOf(H())); return; }
      if ('later' in d) { asked.set(who, wins(H())); audio.play('fold'); return finish?.(); }
      if ('sure' in d) take(pick);
    });
  }
  const has = id => !!H()?.won?.includes(id);
  // The film begins in the tap itself; meanwhile the service writes it down. No answer, no skill: then the film stops and the choice is still here.
  async function take(id) {
    if (store.offline) { news = word('offline'); return choice(); }
    busy = true; let ok = null; const seen = film.open(id), given = store.do('hero', { prize: id }).then(() => true, async e => { await store.do('hello').catch(() => {}); return has(id) || (console.warn('sky: the choice was not kept', e?.code), false); }).then(v => { ok = v; if (!v) film.stop(); return v; });
    await seen; if (gone) return; if (ok === null) choice(); /* one moment */ await given; busy = false; if (gone || !finish) return; if (!ok) { news = word(store.offline ? 'offline' : 'failed'); return choice(); }
    gift(id);
  }
  const bar = h => { const kind = ITEMS[h.gear.weapon]?.family || 'sword'; return playKit(setOf(h, kind), h, { kind, shield: canShield(kind) && !!h.gear.offhand }); };
  function gift(id) {
    const h = H(), now = bar(h), there = now.includes(id), next = fill(now, id), old = now.find(k => !next.includes(k)) /* the ultimate, or what stood in for it */;
    page(`<div class="vp-new">${skillArt(SKILLS[id], h.who)}</div><h1>${esc(nameOf(id))} · ${esc(word('yours'))}</h1><p class="vp-note" role="status">${esc(there ? word('on') : old ? word('over', { w: nameOf(old) }) : word('free'))}</p>
      <div class="vp-do">${there ? '' : `<button type="button" data-later>${esc(word('not'))}</button>`}<button type="button" class="is-main" ${there ? 'data-done' : 'data-put'}>${esc(word(there ? 'done' : 'put'))}</button></div>`,
    async (d, b) => {
      if ('put' in d) {
        b.disabled = true; const n = H(), kind = ITEMS[n.gear.weapon]?.family || 'sword', set = keep(fill(bar(n), id), setFor(n, setOf(n, kind)));
        try { await store.do('hero', n.v >= 2 ? { kit: kind, skills: set } : { skills: set }); audio.play('check'); } catch { if (box) { b.disabled = false; box.querySelector('.vp-note').textContent = word('notput'); } return; }
        if (box) { box.querySelector('.vp-note').textContent = word('on'); box.querySelector('[data-later]')?.remove(); b.textContent = word('done'); b.disabled = false; delete b.dataset.put; b.dataset.done = ''; } return;
      }
      audio.play('fold'); if (waiting(H()) && !one) { pick = 0; news = ''; const l = leftOf(H()); if (l.length === 1) film.fetch(pick = l[0]); return choice(); } finish?.();
    }); audio.play('finish');
  }
  return { look, open, learn, watch: id => film.open(id), film, get on() { return on || film.on; }, dispose() { gone = true; finish?.(); clear(); film.dispose(); } };
}

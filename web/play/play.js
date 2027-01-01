// GUESTS: the page for people from outside, /play/#<code of an invitation> or /play/#<your own key>. It knows the game and nothing of the staff app around it.
// What comes after the # never goes to the web server, and it is taken out of the address at once. A play name, and the service gives a key
// (supabase/functions/echo/guests.js); that key stays on this phone. A page on the home screen of an iPhone has a memory of its own: for that, and for
// another device, there is the personal link.
import './config.js';
import { script, start } from '../sky/open.js';
import { WORDS, GAME } from './words.js';

const CODE = /^[A-Za-z0-9_-]{22}$/, KEY = /^echoguest_[0-9a-f]{64}$/, conf = window.STAFF_CONFIG, mem = {};
const shelf = (box, k) => ({ get() { try { return JSON.parse(box().getItem(k)) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }, set(v) { mem[k] = v; try { if (v == null) box().removeItem(k); else box().setItem(k, JSON.stringify(v)); } catch { /* a private window: as long as the page lasts */ } } });
const mine = shelf(() => localStorage, 'play.guest'), asks = shelf(() => localStorage, 'play.ask'), tongue = shelf(() => localStorage, 'play.lang'), on = shelf(() => sessionStorage, 'play.on');
// mine: { key, id, name, by }, by: the code it came with     asks: { code, once }: an invitation that is not answered yet; asked again with the same number it does not take a second place     on: the game was open when the page was loaded again
let zh = tongue.get() ? tongue.get() === 'zh' : /^zh/i.test(navigator.language || ''), game = null, playing = false;
const w = (k, o = {}) => WORDS[k][zh ? 1 : 0].replace(/\{(\w)\}/g, (_, q) => o[q]);

// One question to the service, and errors the game understands (echo/store.js): no line, trouble over there, signed out, or the word of a refusal
async function ask(token, action, args = {}) {
  let r, a = null; try { r = await fetch(conf.url + '/functions/v1/echo', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: conf.key }, body: JSON.stringify({ ...(token && { token }), action, args }) }); } catch { throw Object.assign(new Error('network'), { code: 'network' }); }
  try { a = await r.json(); } catch { /* not ours */ } if (r.ok && a) return a;
  if (a?.code === '28000') throw Object.assign(new Error('auth'), { code: 'auth' });
  throw Object.assign(new Error(r.status >= 500 || !a?.message ? 'error ' + r.status : a.message), r.status >= 500 ? { code: 'busy' } : {});
}
const said = e => (WORDS[e?.message] ? e.message : 'network');

// ------------------------------------------------------------ the sheet of paper
const box = document.createElement('main'); box.className = 'playpage'; let show = () => {};
const mk = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const button = (text, run, cls) => { const b = mk('button', text, cls); b.type = 'button'; b.onclick = () => run(b); return b; };
function paper(again, title, ...rest) {
  show = again; document.documentElement.lang = zh ? 'zh-Hans' : 'en'; const p = mk('div', null, 'playpage-paper'); p.append(mk('h1', title), ...rest.filter(Boolean), button(w('lang'), () => { zh = !zh; tongue.set(zh ? 'zh' : 'en'); show(); }, 'is-link')); box.replaceChildren(p); document.body.append(box);
}
const note = k => k && Object.assign(mk('p', w(k), 'playpage-no'), { role: 'alert' });
const field = (label, o) => { const l = mk('label', label), i = Object.assign(document.createElement('input'), { type: 'text', autocomplete: 'off', spellcheck: false, ...o }); l.htmlFor = i.id = 'playpage-field'; return [l, i]; };

const kept = () => { const d = mk('details'); d.append(mk('summary', w('kept')), mk('p', w('keptWhat'))); return d; }; // what we keep of a guest, and how long: LIMITS in supabase/functions/echo/guests.js

function invited(no = null, typed = '') { // an invitation: a name, and you are in
  const [l, i] = field(w('name'), { value: typed, maxLength: 24, enterKeyHint: 'go' }), b = button(w('go'), enter, 'is-main'); i.setAttribute('autocapitalize', 'words');
  async function enter() {
    const name = i.value.trim(), a = asks.get(); if (b.disabled) return; if ([...name].length < 2) return invited('bad_name', name); b.disabled = true; b.textContent = w('wait');
    try { const g = await ask(null, 'join', { ...a, name }); mine.set({ key: g.key, id: g.id, name: g.name, by: a.code }); asks.set(null); play(); } catch (e) { const k = said(e); if (k === 'no_invite') { asks.set(null); return mine.get() ? home(k) : need(k); } invited(k, name); }
  }
  i.onkeydown = e => { if (e.key === 'Enter') enter(); }; paper(() => invited(no, i.value), w('hello'), mk('p', w('lead')), note(no), l, i, mk('small', w('nameWhat')), b, kept(), mine.get() && button(w('keepOn', { n: mine.get().name }), () => { asks.set(null); home(); }));
}
function home(no = null) { // you have been here before
  const m = mine.get(); if (asks.get()) return second(); paper(() => home(no), w('back', { n: m.name }), note(no), mk('p', w('lead')), button(w('play'), play, 'is-main'), button(w('more'), mineToo), kept(), button(w('forget'), forget, 'is-link'));
}
function second() { // somebody who plays already opened a new invitation: never by itself
  const o = { n: mine.get().name }; paper(second, w('second'), mk('p', w('secondWhat', o)), button(w('keepOn', o), () => { asks.set(null); home(); }, 'is-main'), button(w('use'), () => invited()), copier('is-link'));
}
function forget() { // a borrowed phone: the key goes. Stopping the game does not do that, or nobody could come back
  paper(forget, w('forget'), mk('p', w('forgetWhat')), copier(), button(w('forgetYes'), () => { mine.set(null); asks.set(null); on.set(null); need(); }), button(w('keep'), () => home()));
}
const own = () => `${location.origin}/play/#${mine.get().key}`;
function copier(cls = 'is-main') {
  const link = own(), b = button(w('copy'), async () => { try { await navigator.clipboard.writeText(link); } catch { const i = document.createElement('input'); i.value = link; b.before(i); i.select(); document.execCommand?.('copy'); } b.textContent = w('copied'); }, cls); return b;
}
function mineToo() { // your own link: also for the page on the home screen of an iPhone
  const link = own(), two = mk('div', null, 'playpage-two'); two.append(copier());
  if (navigator.share) two.append(button(w('share'), () => navigator.share({ title: 'Echo Isles', url: link }).catch(() => { /* closed again */ })));
  paper(mineToo, w('more'), mk('p', w('moreWhat')), two, button(w('play'), play));
}
function need(no = null, typed = '') { // no link, or one that does not work
  const [l, i] = field(w('paste'), { maxLength: 300, value: typed }); paper(() => need(no, i.value), w('need'), note(no), mk('p', w('needWhat')), l, i, button(w('open'), () => { const h = i.value.trim().split('#').pop(); CODE.test(h) || KEY.test(h) ? arrive(h) : need('no_invite'); }, 'is-main'));
}
function swap(next) { // another guest's link on a phone where somebody plays already: never by itself
  const m = mine.get(), o = { n: m.name, m: next.name }; paper(() => swap(next), w('back', { n: m.name }), mk('p', w('other', o)), button(w('stay', o), () => home(), 'is-main'), button(w('swap', o), () => { mine.set(next); home(); }));
}
async function arrive(h) {
  if (KEY.test(h)) {
    const m = mine.get(); if (m?.key === h) return home(); paper(() => arrive(h), w('wait'));
    try { const g = await ask(h, 'me'), next = { key: h, id: g.id, name: g.name }; if (m) return swap(next); mine.set(next); return home(); } catch (e) { return e.code === 'auth' ? need('no_invite') : need(said(e), h); }
  }
  if (mine.get()?.by === h) return home(); // her own invitation again
  keep(h); mine.get() ? second() : invited();
}
function keep(h) { // the same link again before it is answered: the same number, so it stays one place
  if (asks.get()?.code !== h) asks.set({ code: h, once: [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('') });
}

// ------------------------------------------------------------ the game
let gone = false; // taken out: the key does nothing any more, and this phone forgets it. closed: all guests have to wait, and it stays
function out(closed) { if (gone) return; gone = true; playing = false; on.set(null); if (!closed) mine.set(null); const g = game; game = null; g?.close(); closed ? home('closed') : asks.get() ? invited() : need('out'); }
const call = async (action, args) => { const { key } = mine.get() || {}; try { const a = await ask(key, action, args); if (action === 'together' && a.with !== 'guests') throw Error('none'); return a; } catch (e) { const shut = e.message === 'closed'; if ((shut || e.code === 'auth') && mine.get()?.key === key) setTimeout(() => out(shut)); throw shut ? Object.assign(Error('auth'), { code: 'auth' }) : e; } };
async function play() {
  if (playing) return; playing = true; gone = false; on.set(1); box.remove(); const { id } = mine.get(), q = new URLSearchParams(location.search), tier = ['low', 'medium', 'high'].includes(q.get('tier')) ? q.get('tier') : null, opts = { combat: 'wild', words: GAME, tier };
  script(() => import('../sky/early.js')).then(m => m.early({ id, opts })).catch(() => {});
  const exit = () => { playing = false; game = null; on.set(null); home(); };
  try { const g = await start({ root: document.body, lang: zh ? 'zh' : 'en', me: { id, guest: true }, onExit: exit, call, opts }); if (!playing) return g.close(); game = g; } catch (e) { console.error(e); if (playing) { playing = false; on.set(null); home(); } }
}
Object.defineProperty(window, '__sky', { configurable: true, get: () => game?.debug }); // for the tests

const hash = () => { const h = location.hash.slice(1); if (h) history.replaceState(null, '', location.pathname + location.search); return h; }, go = h => (CODE.test(h) || KEY.test(h) ? arrive(h) : need('no_invite'));
addEventListener('hashchange', () => { const h = hash(); if (h && !playing) go(h); else if (CODE.test(h) && mine.get()?.by !== h) keep(h); /* asked when the game is closed */ });
const first = hash(); if (first) go(first); else if (mine.get()) on.get() ? play() : home(); else if (asks.get()) invited(); else need();

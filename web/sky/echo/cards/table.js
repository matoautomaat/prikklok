// CARD CASTLE: everything you touch and read. The rules (rules.js) know what happens, the stage (stage.js) shows it, and here
// lie the cards, the road and the rooms. It leads: you choose, the rules answer with a list of events, the stage plays them one
// after the other and the numbers here follow.
//
//   const T = createTable({ X, stage, leave })     X: what every part gets (main.js), leave(): out of the door
//   await T.play()      until you go       T.stop()   everything gone at once
//
// A card: tap it and it lifts, tap it again and it is played. Or drag it up, or to the one you mean. The lantern on the left keeps
// one card for later (its Echo) and lets it go again without cost. Keys: 1 to 9, arrows, Enter or space, E, R, Tab, Esc.
import { icon } from '../../icons.js';
import { esc } from '../../ui.js';
import { faceOf } from '../faces.js';
import { hasPic, pic, warm } from './art.js';
import * as D from './data.js';
import * as R from './rules.js';

const svg = (d, line = '') => `<svg class="sky-i" viewBox="0 0 24 24" aria-hidden="true">${d ? `<path fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" d="${d}"/>` : ''}${line ? `<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" d="${line}"/>` : ''}</svg>`;
// what a card does, as little signs. Each has its own shape: nobody needs the colour
export const SIGN = {
  hit: svg('M21 2.500 20 8 9.500 18.200 6 14.700 16 4Z', 'M4 12.800l7.500 7.500M7 17.200l-4 4'), armour: svg('M12 2l8.500 2.800C21 13 18 18.800 12 22 6 18.800 3 13 3.500 4.800Z'),
  burn: svg('M12.500 1.500c.6 4.300 6.800 6.400 6.800 12.800a7.300 7.300 0 0 1-14.600 0c0-2.500 1.100-4.300 2.500-5.500.2 1.700.8 2.700 1.900 3.100C9.200 8 9.900 4.300 12.500 1.500Z'), heal: svg('M12 21C-1 11 5 2.500 12 7.500 19 2.500 25 11 12 21Z'),
  pay: svg('', 'M12 20.500C0 11.500 5 3.500 11 7.200L9.500 11l4 2-1.500 7.500c12-9 7-17 2-13.300'), draw: svg('M9 3.500h11v15H9Z', 'M5.500 6.500 4 7l3.500 14 9-1.500'), energy: svg('M8 5h8c5 3 5 11 0 14H8C3 16 3 8 8 5Z', 'M9 2h6M9 22h6'),
  power: svg('M12 2l7.500 9H15v4H9v-4H4.500Z', 'M9 19h6'), mirror: svg('', 'M20 5v14M3 8h9a4 4 0 0 1 0 8H4M7 12.500 3.500 16 7 19.500'), pal: svg('M12 11.500c4 0 7 3.500 7 6.500s-3.500 3-7 3-7 0-7-3 3-6.500 7-6.500ZM4.500 7.500a1.500 2.200 0 1 0 .01 0ZM9.300 3.500a1.600 2.300 0 1 0 .01 0ZM14.700 3.500a1.600 2.300 0 1 0 .01 0ZM19.500 7.500a1.500 2.200 0 1 0 .01 0Z'),
};
const COIN = svg('', 'M12 3a9 9 0 1 0 .01 0ZM9.200 9.200h5.600v5.600H9.200Z'), CROSS = svg('', 'M6 6l12 12M18 6 6 18'), GLASS = svg('', 'M6 3h12M6 21h12M7.500 3c0 6 4 6.500 4 9s-4 3-4 9M16.500 3c0 6-4 6.500-4 9s4 3 4 9');
// the edge of a card: an attack ends in a point, a shield card is round below, a spell has hollow corners
const EDGE = { attack: 'M6 1H94L99 7V128L50 143 1 128V7Z', skill: 'M10 1H90Q99 1 99 10V112C99 132 74 143 50 143S1 132 1 112V10Q1 1 10 1Z', spell: 'M12 1H88Q88 12 99 12V130Q86 130 86 143H14Q14 130 1 130V12Q12 12 12 1Z' };
const edge = type => `<svg class="cc-edge" viewBox="0 0 100 144" preserveAspectRatio="none" aria-hidden="true"><path d="${EDGE[type] || EDGE.skill}"/></svg>`;
const LOOK = { twin: 'slash', moon: 'moon', dance: 'moon', silent: 'moon', petals: 'petals', flame: 'fire', ember: 'fire', solar: 'fire', wild: 'fire', pact: 'fire', meteor: 'fire', crimson: 'heart', price: 'heart', stand: 'heart', vow: 'heart', pack: 'beast', fang: 'beast' };
const COUNT = n => (n ? '+'.repeat(n) : '');
const SOFT = s => s.replace(/^(Spiegel|Groei|Dumpling|Ranken|Vuur|Sterren|Maan|Zonne|Zwaard)(?=[a-z]{4})/, '$1\u00ad'); // where a long name may break on a narrow card

export function createTable({ X, stage, leave = () => {} }) {
  const { ui, t } = X, el = ui.layer('cc'), doc = el.ownerDocument, win = doc.defaultView, tx = p => t.of(p), G = R.openCards({ who: X.save?.who, box: safe(), creatures: X.store?.state?.creatures || [] });
  const calm = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches, touch = () => ui.root.classList.contains('is-touch'), lying = () => el.clientWidth > el.clientHeight, say = (k, o) => { try { X.audio?.play?.(k, o); } catch { /* it is only a sound */ } };
  let over = false, done = null, busy = false, doing = '', kept = 0, next = null, held = null, drag = null, shown = null, raf = null, room = '', pops = 0, warmed = null; const undo = [], timers = new Set();
  function safe() { try { return win.localStorage; } catch { return null; } }
  const on = (o, k, f, how) => { o.addEventListener(k, f, how); undo.push(() => o.removeEventListener(k, f, how)); }, later = (f, ms) => { const id = win.setTimeout(() => { timers.delete(id); if (!over) f(); }, ms); timers.add(id); return id; }, wait = ms => new Promise(r => later(r, ms));
  const make = (cls, html, to, tag = 'div') => { const e = doc.createElement(tag); e.className = cls; e.innerHTML = html; to?.append(e); return e; };
  const foot = (...l) => `<div class="cc-foot">${l.join('')}</div>`, low = (act, label) => `<p class="cc-low"><button type="button" class="sky-link" data-cc="${act}">${esc(label)}</button></p>`; // the main button and the small way out: under each other, or side by side when the phone lies
  const btn = (act, label, cls = '', extra = '') => `<button type="button" class="sky-bar ${cls}" data-cc="${act}" ${extra}><span>${label}</span></button>`;

  el.innerHTML = `<div class="cc-world"></div><button type="button" class="sky-round cc-out" data-cc="out" aria-label="${esc(t('cc.out'))}">${icon('back')}</button><button type="button" class="sky-round cc-mine" data-cc="mine" aria-label="${esc(t('cc.mine'))}">${SIGN.draw}</button><button type="button" class="sky-round cc-again" data-cc="again1" aria-label="${esc(t('cc.once'))}" hidden>${GLASS}</button>
    <section class="cc-fight" inert><div class="cc-row"><button type="button" class="cc-echo" data-cc="echo"></button><div class="cc-me"></div><button type="button" class="cc-end" data-cc="end"><b>${esc(t('cc.end'))}</b><kbd>${esc(t('cc.enter'))}</kbd></button></div><div class="cc-hand" role="group" aria-label="${esc(t('cc.hand'))}"></div></section>
    <div class="cc-big" aria-live="polite"></div><p class="cc-hint" role="status"></p><p class="cc-note" role="status"></p><section class="cc-sheet sky-paper" inert></section><section class="cc-sheet cc-over sky-paper" inert></section>`;
  const $ = q => el.querySelector(q), WORLD = $('.cc-world'), FIGHT = $('.cc-fight'), HAND = $('.cc-hand'), ME = $('.cc-me'), ECHO = $('.cc-echo'), END = $('.cc-end'), BIG = $('.cc-big'), HINT = $('.cc-hint'), NOTE = $('.cc-note'), SHEET = $('.cc-sheet'), OVER = $('.cc-over');

  // ------------------------------------------------------------ one card
  // now: what the rules say it would do at this moment (its numbers can be higher than on the paper)
  function signs(id, plus, now, full) { // full: the big card also reads the plain rule under it, so a changed number says that it is for now
    return R.cardSigns(id, plus).map(({ s, n, times, grow }) => {
      let v = n, up = ''; const hit = now?.ok && !grow && (s === 'hit' || s === 'pal') ? now.hits?.find(h => (h.from === 'pal') === (s === 'pal')) : null; if (hit) { v = hit.n; up = v > n ? 'is-up' : v < n ? 'is-down' : ''; } else if (now?.ok && s === 'armour' && now.armour > n) { v = now.armour; up = 'is-up'; }
      return `<i class="cc-sg is-${s} ${up}">${full && up ? `<small>${esc(t('cc.now'))}</small>` : ''}${SIGN[s] || ''}${v == null || s === 'mirror' ? '' : `<em>${v}${times > 1 ? `<s>×${times}</s>` : ''}</em>`}</i>`;
    }).join('');
  }
  function card(q, { full = false, now = null, extra = '', cls = '', tag = 'button', cost = null } = {}) { // q: { id, plus, uid }
    const c = R.cardOf(q.id); if (!c) return '';
    return `<${tag} ${tag === 'button' ? 'type="button"' : ''} class="cc-card is-${c.type} ${full ? 'is-full' : ''} ${q.plus ? 'is-plus' : ''} ${cls}" ${q.uid ? `data-uid="${esc(q.uid)}"` : ''} data-id="${c.id}" ${extra} ${full || tag !== 'button' ? '' : `aria-label="${esc(`${tx(R.cardName(q.id, q.plus))}. ${tx(R.cardText(q.id, q.plus))}`)}"`}>${edge(c.type)}<span class="cc-pw">${pic(hasPic(c.id) ? c.id : c.type)}</span><i class="cc-cost">${cost ?? c.cost}</i>${q.plus ? `<i class="cc-plus" aria-hidden="true">${COUNT(q.plus)}</i>` : ''}<b class="cc-nm">${esc(SOFT(tx(c.name)))}</b><span class="cc-sgs">${signs(q.id, q.plus, now, full)}</span>${full ? `<span class="cc-tx">${esc(tx(R.cardText(q.id, q.plus)))}</span>` : ''}</${tag}>`;
  }

  // ------------------------------------------------------------ the fight: what is on the glass follows `shown`, that runs behind the rules by one event
  const B = () => G.run?.battle, mine = () => G.run?.phase === 'battle' && B() && !B().over;
  const copy = b => ({ me: { hp: b.hp, max: b.maxHp, armour: b.armour, burn: b.burn, power: b.power, mirror: b.mirror, energy: b.energy }, pal: { power: b.pal }, foes: b.foes.map(f => ({ hp: f.hp, max: f.maxHp, armour: f.armour, burn: f.burn, out: f.hp <= 0 })) });
  const bar = (o, big) => `<i class="cc-bar ${o.hp / o.max < .3 ? 'is-low' : ''}"><u style="width:${Math.max(o.hp > 0 ? 3 : 0, o.hp / o.max * 100)}%"></u><s></s><em>${o.hp}${big ? `<small>/${o.max}</small>` : ''}</em></i>`;
  const chip = (s, n) => (n ? `<i class="cc-sg is-${s}">${SIGN[s]}<em>${n === true ? '' : n}</em></i>` : '');
  function drawMe() {
    if (!shown) return; const m = shown.me, n = Math.max(3, m.energy), h = `<span class="cc-en" role="img" aria-label="${esc(t('cc.energy', { n: m.energy }))}">${Array.from({ length: n }, (_, i) => `<i class="${i < m.energy ? 'is-on' : ''}">${SIGN.energy}</i>`).join('')}</span><span class="cc-has">${chip('armour', m.armour)}${chip('power', m.power)}${chip('burn', m.burn)}${chip('mirror', m.mirror)}</span><span class="cc-life">${SIGN.heal}${bar(m, true)}</span>`;
    if (ME.dataset.h !== h) { ME.dataset.h = h; ME.innerHTML = h; }
  }
  let foes = [];
  function drawFoes() {
    const b = B(); if (!b || !shown) { for (const f of foes) f.el.remove(); foes = []; return; }
    while (foes.length > b.foes.length) foes.pop().el.remove(); while (foes.length < b.foes.length) { const e = make('cc-foe', '<button type="button" class="cc-next"></button><b></b><span class="cc-fb"></span>', WORLD); e.dataset.i = foes.length; e.querySelector('button').dataset.foe = foes.length; foes.push({ el: e }); }
    let left = shown.me.armour, glass = shown.me.mirror; // your armour goes to the first blow, what is left of it to the next
    foes.forEach((o, i) => {
      const f = b.foes[i], s = shown.foes[i], hide = s.out || s.hp <= 0; o.el.classList.toggle('is-out', hide); o.el.classList.toggle('is-at', !hide && b.at === i && b.foes.filter(q => q.hp > 0).length > 1); o.el.classList.toggle('is-boss', !!f.boss); if (hide) return;
      const it = o.busy ? null : R.intent(b, i), times = it?.times || 1, all = it && it.k !== 'armour' ? it.n * (times - (glass ? 1 : 0)) : 0, safe = it && it.k !== 'armour' && it.n > 0 && left >= all, k = it ? `${it.k}.${it.n}.${it.times || 1}.${it.burn || 0}.${safe}` : '';
      if (it && it.k !== 'armour') { left = Math.max(0, left - all); glass = false; }
      if (o.k !== k) { o.k = k; const e = o.el.firstChild; e.className = `cc-next ${it ? 'is-on is-' + it.k : ''} ${safe ? 'is-safe' : ''}`; if (it) { e.innerHTML = `${SIGN[it.k === 'armour' ? 'armour' : 'hit']}<em class="is-n">${it.n}${it.times > 1 ? `<s>×${it.times}</s>` : ''}</em>${it.burn ? `${SIGN.burn}<em>${it.burn}</em>` : ''}`; e.setAttribute('aria-label', tx(R.intentText(it))); } }
      const n = tx(f.name); if (o.n !== n) o.el.children[1].textContent = o.n = n; const h = bar(s) + chip('armour', s.armour) + chip('burn', s.burn); if (o.h !== h) { o.h = h; o.el.lastChild.innerHTML = h; }
    });
    lose();
  }
  // what the card in your hand would take, as stripes on their bar, and what you would get
  function lose() {
    const b = B(), q = held && mine() && !busy ? G.look(held, b.at) : null, take = {}; if (q?.ok) for (const h of q.hits || []) take[h.to] = (take[h.to] || 0) + h.hp;
    foes.forEach((o, i) => { const s = o.el.querySelector('.cc-bar s'), f = shown?.foes[i], n = Math.min(f?.hp || 0, take[i] || 0); if (s) { s.style.width = `${n / (f?.max || 1) * 100}%`; s.style.left = `${((f?.hp || 0) - n) / (f?.max || 1) * 100}%`; } o.el.classList.toggle('is-kill', !!q?.kills?.includes(i)); });
    ME.classList.toggle('is-more', !!(q?.ok && q.armour > 0)); const lit = ME.querySelectorAll('.cc-en .is-on'); lit.forEach((e, i) => e.classList.toggle('is-ask', !!q?.ok && i >= lit.length - q.cost));
  }
  function drawHand(fresh) {
    const b = B(), l = b && !b.over ? b.hand : []; HAND.style.setProperty('--n', Math.max(2, l.length));
    const old = new Map([...HAND.children].map(e => [e.dataset.uid, e])); let i = 0;
    for (const q of l) {
      const no = R.canPlay(G.run, q.uid), now = G.look(q.uid, b.at), key = `${q.id}${q.plus}${signs(q.id, q.plus, now)}`; let e = old.get(q.uid); old.delete(q.uid);
      if (!e || e.dataset.key !== key) { const f = make('', card(q, { now }), null).firstChild; if (e) { f.className = e.className; e.replaceWith(f); } else { f.classList.add('is-new'); f.style.setProperty('--d', `${(fresh ? i : 0) * 55}ms`); } e = f; e.dataset.key = key; }
      e.classList.toggle('is-dim', !!no); e.classList.remove('is-down'); e.classList.toggle('is-away', next?.uid === q.uid); e.classList.toggle('is-held', q.uid === held); e.setAttribute('aria-pressed', q.uid === held); e.style.setProperty('--i', i - (l.length - 1) / 2); e.style.zIndex = i; if (HAND.children[i] !== e) HAND.insertBefore(e, HAND.children[i] || null); i++;
    }
    for (const e of old.values()) e.remove(); if (held && !l.some(q => q.uid === held)) lift(null);
    const can = mine() && l.some(q => !R.canPlay(G.run, q.uid)); END.classList.toggle('is-ready', !!mine() && !can && !b.echo); END.disabled = !mine(); $('.cc-again').hidden = !(mine() && b.again && b.last); drawEcho();
  }
  function drawEcho() {
    const b = B(), e = b?.echo, keep = !e && held && mine() && !R.canKeep(G.run, held), k = `${e?.id}.${e?.plus}.${keep}`; ECHO.classList.toggle('is-full', !!e); ECHO.classList.toggle('is-ask', !!keep); if (ECHO.dataset.k === k) return; ECHO.dataset.k = k;
    ECHO.innerHTML = `<span class="cc-lamp">${e ? pic(e.id) : SIGN.draw}</span><b>${esc(t(e ? 'cc.let' : keep ? 'cc.keep' : 'cc.echo'))}</b>`; ECHO.setAttribute('aria-label', e ? `${t('cc.let')}: ${tx(R.cardName(e.id, e.plus))}` : t(keep ? 'cc.keep' : 'cc.echo'));
  }
  const draw = fresh => { drawMe(); drawFoes(); drawHand(fresh); };

  // ------------------------------------------------------------ a card in your fingers
  function lift(uid) {
    if (uid === held && uid) return; if (uid && ![...HAND.children].some(e => e.dataset.uid === uid && !e.classList.contains('is-away'))) return; /* by key, while the others move: that card is not on the table yet */ const was = held; held = uid; for (const e of HAND.children) { const y = e.dataset.uid === uid; e.classList.toggle('is-held', y); e.setAttribute('aria-pressed', y); }
    const q = uid && B()?.hand.find(c => c.uid === uid); BIG.classList.toggle('is-on', !!q); BIG.style.translate = ''; BIG.classList.remove('is-drag', 'is-go');
    if (q) { const e = [...HAND.children].find(c => c.dataset.uid === uid), a = e.getBoundingClientRect(), o = el.getBoundingClientRect(), now = G.look(uid, B().at), no = R.canPlay(G.run, uid); BIG.innerHTML = card(q, { full: true, now, tag: 'div', cls: no ? 'is-dim' : '' }) + (no ? `<small>${esc(tx(no.text))}</small>` : ''); const w = BIG.offsetWidth, x = Math.max(8 + w / 2, Math.min(o.width - 8 - w / 2, a.left - o.left + a.width / 2)); BIG.style.left = `${x}px`; if (!was && !calm) { BIG.classList.remove('is-up'); void BIG.offsetWidth; } BIG.classList.add('is-up'); say('ui_tap', { vol: .22 }); }
    if (B() && shown) { drawEcho(); lose(); stage.aim?.(q && R.cardOf(q.id)?.aim !== false && mine() ? B().at : null); }
  }
  function no(why) { say('ui_tap', { vol: .3, pitch: .55 }); const e = held ? BIG : FIGHT; e.classList.remove('is-no'); void e.offsetWidth; e.classList.add('is-no'); if (why?.text) note(tx(why.text)); }
  function playIt(at) {
    if (!held || !mine()) return; const why = R.canPlay(G.run, held); if (why) return no(why); const uid = held, b = B(), foe = at != null && b.foes[at]?.hp > 0 ? at : b.at; BIG.classList.add('is-go'); const e = [...HAND.children].find(c => c.dataset.uid === uid); held = null; e?.classList.add('is-away'); later(() => { if (!held) BIG.classList.remove('is-on', 'is-up', 'is-go', 'is-drag'); BIG.style.translate = ''; }, calm ? 0 : 200); act({ do: 'play', uid, at: foe }); hintDone('play');
  }
  function keepIt() { if (!held) return; const why = R.canKeep(G.run, held); if (why) return no(why); const uid = held; lift(null); kept = Date.now(); act({ do: 'keep', uid }); hintDone('echo'); }
  function echo() { if (!mine() || Date.now() - kept < 700) return; /* a tap too many must not let it go at once */ if (held && !B().echo) return keepIt(); if (B().echo) { lift(null); hintDone('echo'); return act({ do: 'echo', at: B().at }); } note(t('cc.echo.how')); }
  function end() { if (!mine()) return; lift(null); hintDone('end'); act({ do: 'end' }); }
  function aim(i) { const b = B(); if (!mine() || !(b.foes[i]?.hp > 0)) return; if (held) return playIt(i); if (b.at !== i) act({ do: 'aim', at: i }); const it = R.intent(b, i); if (it) note(`${tx(b.foes[i].name)}: ${tx(R.intentText(it))}`); hintDone('next'); }

  on(HAND, 'pointerdown', e => { const c = e.target.closest('.cc-card'); if (!c || !mine() || drag) return; e.preventDefault(); drag = { id: e.pointerId, uid: c.dataset.uid, was: held === c.dataset.uid, x: e.clientX, y: e.clientY, up: false }; try { HAND.setPointerCapture(e.pointerId); } catch { /* it moves on without */ } lift(c.dataset.uid); });
  on(HAND, 'pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.up && held && (dy < -26 || (Math.abs(dx) > 14 && inEcho(e, 0)))) { drag.up = true; if (dy >= -26 && held !== drag.uid) lift(drag.uid); BIG.classList.add('is-drag'); } // up, or straight to the lamp when it stands beside your hand: then it is the card you began with
    if (drag.up) { BIG.style.translate = `${dx * .9}px ${Math.min(0, dy + 26) * .8}px`; const i = stage.pick?.(e.clientX, e.clientY); if (i != null && i !== drag.at && B()?.foes[i]?.hp > 0) { drag.at = i; stage.aim?.(i); } ECHO.classList.toggle('is-over', inEcho(e)); BIG.classList.toggle('is-far', dy < -90 && !inEcho(e)); }
    else if (Math.abs(dx) > 14) { const c = doc.elementsFromPoint(e.clientX, e.clientY).find(q => q.closest?.('.cc-hand .cc-card'))?.closest('.cc-card'); if (c && c.dataset.uid !== held) { drag.was = false; lift(c.dataset.uid); } } // your thumb goes along the cards
  });
  const inEcho = (e, m = 14) => { const r = ECHO.getBoundingClientRect(); return e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; };
  const dropIt = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; ECHO.classList.remove('is-over'); BIG.classList.remove('is-drag', 'is-far'); if (e.type === 'pointercancel') { BIG.style.translate = ''; return; } if (d.up && inEcho(e)) { BIG.style.translate = ''; return keepIt(); } if (d.up && d.y - e.clientY > 90) return playIt(d.at); BIG.style.translate = ''; if (!d.up && d.was) playIt(); };
  on(HAND, 'pointerup', dropIt); on(HAND, 'pointercancel', dropIt);
  on(HAND, 'click', e => { const c = e.target.closest('.cc-card'); if (!c || e.detail || !mine()) return; if (held === c.dataset.uid) playIt(); else lift(c.dataset.uid); }); // a keyboard or a reading voice has no finger
  on(ui.root, 'pointerdown', e => { // on the room itself: the one you point at, or put the card down
    if (!mine() || e.target.closest('.cc-hand, .cc-row, button, .cc-sheet.is-on, .cc-big.is-on')) return; if (busy) return stage.fast?.(true); const i = stage.pick?.(e.clientX, e.clientY); if (i != null) aim(i); else if (held) lift(null);
  });
  on(BIG, 'click', () => playIt());

  // ------------------------------------------------------------ doing something, and seeing it happen
  async function act(a) {
    if (over) return; if (busy) { stage.fast?.(true); if (doing !== 'end') next = a; return; } /* while the others move nothing waits: a second tap on Klaar would cost you a whole turn */ const before = G.run?.phase, b0 = B(), r = G.act(a); if (r.no) { no(r.no); if (B()) draw(); return; }
    if (b0 && r.ev?.length) { busy = true; doing = a.do; if (doing === 'end') END.disabled = true; el.classList.add('is-busy'); if (a.do !== 'aim') await tell(r.ev, a); busy = false; doing = ''; el.classList.remove('is-busy'); stage.fast?.(false); if (over) return; }
    if (B() && G.run.phase === 'battle') { shown = copy(B()); draw(); hints(); if (a.do === 'aim') stage.aim?.(B().at); }
    if (G.run?.phase !== before || !B()) { next = null; return view(); } if (next) { const n = next; next = null; if (n.do !== 'play' && n.do !== 'keep' || B()?.hand.some(q => q.uid === n.uid)) return act(n); }
  }
  const who = w => (w === 'pal' ? 'friend' : w), of = w => (w === 'me' || w === 'pal' ? shown.me : shown.foes[w]);
  function pop(w, text, kind) { const q = stage.at?.(who(w), 'mid'); if (!q || q.on === false) return; const n = pops++ % 3, e = make(`cc-pop is-${kind}`, text, WORLD, 'span'); e.style.left = `${Math.max(34, Math.min(el.clientWidth - 34, q.x + (n - 1) * 20))}px`; e.style.top = `${Math.max(70, q.y - n * 16)}px`; later(() => e.remove(), 1100); }
  const see = e => Promise.race([Promise.resolve(stage.show(e)).catch(() => {}), wait(2600)]); // the stage never keeps you waiting for ever
  async function tell(l, a) {
    let look = 'slash', said = ''; if (a.do === 'end') { for (const e of HAND.children) e.classList.add('is-down'); }
    for (let i = 0; i < l.length && !over; i++) {
      const e = l[i];
      if (e.t === 'card') { look = LOOK[e.id] || 'slash'; shown.me.energy = e.energy ?? shown.me.energy; drawMe(); if (e.mode !== 'play') { if (e.mode === 'echo') { ECHO.classList.remove('is-flash'); void ECHO.offsetWidth; ECHO.classList.add('is-flash'); } await see({ k: 'echo', on: e.mode === 'keep' }); } else if (e.uid) drawHandOnly(e.uid); }
      else if (e.t === 'act') { const f = foes[e.who]; if (f) { shown.foes[e.who].armour = 0; drawFoes(); f.el.classList.add('is-act'); f.busy = true; later(() => f.el.classList.remove('is-act'), 500); } await wait(calm ? 60 : 140); }
      else if (e.t === 'hit') { // blows of one move go as one
        const m = [e]; while (e.of > 1 && l[i + 1]?.t === 'hit' && l[i + 1].from === e.from && l[i + 1].to === e.to && m.length < e.of) m.push(l[++i]); const z = m[m.length - 1], w = of(e.to); let told = false;
        const land = () => { if (told || over) return; told = true; m.forEach((h, k) => later(() => { if (!shown) return; const o = of(h.to); o.hp = h.left; o.armour = h.armour ?? o.armour; if (h.to === 'me') drawMe(); else drawFoes(); if (h.shut) pop(h.to, `${SIGN.armour}${h.shut}`, 'shut'); if (h.hp || !h.shut) pop(h.to, h.hp, h.big ? 'big' : h.to === 'me' ? 'me' : 'hit'); }, k * 130)); };
        later(land, calm ? 60 : 260); await see({ k: 'hit', by: who(e.from), to: who(e.to), n: m.reduce((s, h) => s + h.hp, 0), blocked: m.reduce((s, h) => s + (h.shut || 0), 0), times: m.length, look: e.from === 'pal' ? 'beast' : e.from === 'bell' ? 'bolt' : e.from === 'mirror' ? 'moon' : e.from === 'me' ? look : 'slash', big: m.some(h => h.big), left: z.left / (w.max || 1), hit: land }); land();
      }
      else if (e.t === 'armour') { of(e.who).armour = e.now; drawMe(); drawFoes(); pop(e.who, `${SIGN.armour}+${e.n}`, 'armour'); await see({ k: 'block', who: who(e.who), n: e.n }); }
      else if (e.t === 'burn') { of(e.who).burn = e.now; drawMe(); drawFoes(); pop(e.who, `${SIGN.burn}+${e.n}`, 'burn'); await see({ k: 'burn', who: who(e.who), n: e.n }); }
      else if (e.t === 'scorch') { const o = of(e.who); o.hp = e.left; o.burn = e.now; drawMe(); drawFoes(); pop(e.who, `${SIGN.burn}${e.n}`, 'burn'); await see({ k: 'burn', who: who(e.who), n: e.n, hurt: true, left: e.left / o.max }); }
      else if (e.t === 'heal') { of(e.who).hp = e.left; drawMe(); drawFoes(); pop(e.who, `+${e.n}`, 'heal'); await see({ k: 'heal', who: who(e.who), n: e.n }); }
      else if (e.t === 'pay') { shown.me.hp = e.left; drawMe(); pop('me', e.n, 'me'); await wait(160); }
      else if (e.t === 'power') { if (e.who === 'me') shown.me.power = e.now; drawMe(); pop(e.who, `${SIGN.power}+${e.n}`, 'up'); await see(e.who === 'pal' ? { k: 'evolve' } : { k: 'power', who: who(e.who) }); }
      else if (e.t === 'energy') { shown.me.energy = e.now; drawMe(); pop('me', `${SIGN.energy}+${e.n}`, 'up'); await wait(120); }
      else if (e.t === 'mirror') { shown.me.mirror = e.on; drawMe(); if (e.on) await see({ k: 'mirror', who: 'me' }); }
      else if (e.t === 'rise') { const o = of(e.who); o.hp = e.left; o.out = false; drawFoes(); note(t('cc.rise')); await see({ k: 'phase', who: e.who }); }
      else if (e.t === 'saved') { shown.me.hp = e.left; drawMe(); note(t('cc.saved')); await see({ k: 'heal', who: 'me', n: e.left }); }
      else if (e.t === 'down') { if (e.who !== 'me') { of(e.who).hp = 0; of(e.who).out = true; drawFoes(); } await see({ k: 'out', who: who(e.who) }); }
      else if (e.t === 'draw') { if (B() && !B().over) { HAND.classList.remove('is-gone'); drawHand(true); } see({ k: 'draw', n: e.uids?.length || 0 }); await wait(calm ? 0 : 120); }
      else if (e.t === 'away') { for (const c of HAND.children) c.classList.add('is-away'); await wait(calm ? 0 : 110); }
      else if (e.t === 'turn') { shown.me.energy = e.energy; shown.me.armour = 0; for (const f of foes) f.busy = false; drawMe(); drawFoes(); }
      else if (e.t === 'talent') { if (e.id !== said) pop('pal', esc(tx(D.TALENTS[e.id].name)), 'up'); said = e.id; }
      else if (e.t === 'relic') { const q = D.RELICS.find(r => r.id === e.id); if (q) flashRelic(q); }
      else if (e.t === 'won') { lift(null); await see({ k: 'win' }); } else if (e.t === 'lost') { lift(null); await see({ k: 'lose' }); }
    }
    for (const f of foes) f.busy = false;
  }
  const drawHandOnly = uid => { const e = [...HAND.children].find(c => c.dataset.uid === uid); if (e) { e.classList.add('is-away'); later(() => e.remove(), 220); } };
  function flashRelic(q) { const e = make('cc-relic', `${pic(q.id)}<b>${esc(tx(q.name))}</b>`, WORLD); later(() => e.remove(), 1500); }
  let noteT = 0; function note(s, ms = 2400) { NOTE.textContent = s || ''; NOTE.classList.toggle('is-on', !!s); win.clearTimeout(noteT); if (s) noteT = later(() => NOTE.classList.remove('is-on'), ms); }

  // ------------------------------------------------------------ the first fight explains itself: three short lines, one at a time, never again
  const KEY = 'cc.', told = k => X.save?.told?.(KEY + k); let hint = null, hintAt = null, hinted = new Set(), fight_ = '';
  function hints() {
    if (!mine()) return showHint(null); const b = B(), can = b.hand.some(q => !R.canPlay(G.run, q.uid)); if (fight_ !== G.run.at) { fight_ = G.run.at; hinted.clear(); }
    const k = !told('play') ? 'play' : !told('next') && b.turn <= 2 ? 'next' : !told('end') && !can ? 'end' : told('end') && !told('echo') && !b.echo && b.turn > 1 && !hinted.has('end') ? 'echo' : null; if (k) hinted.add(k); showHint(k); // the Echo waits for the next fight: never more than three in one
  }
  function showHint(k) { hint = k; HINT.classList.toggle('is-on', !!k); if (!k) return; HINT.textContent = t('cc.hint.' + k + (k === 'play' && !touch() ? '.pc' : '')); HINT.dataset.k = k; hintAt = null; if (k === 'next') later(() => { if (hint === 'next') hintDone('next'); }, 7000); }
  function hintDone(k) { if (hint !== k) return; X.save?.tell?.(KEY + k); hint = null; HINT.classList.remove('is-on'); later(() => { if (!busy) hints(); }, 500); }

  // ------------------------------------------------------------ once a picture: what hangs above them moves along
  let boxes = null; const measure = () => { boxes = { w: el.clientWidth, h: el.clientHeight }; };
  function frame() {
    if (over) return; if (!boxes) measure(); const { w } = boxes;
    if (foes.length) { const at = foes.map((o, i) => stage.at?.(i, 'head')), half = Math.min(62, w / 2 / foes.length - 6); const xs = at.map(q => (q ? Math.max(half + 6, Math.min(w - half - 6, q.x)) : null)); for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + half * 2 + 6); for (let i = xs.length - 1, m = w - half - 6; i >= 0; m = Math.min(m, xs[i--]) - half * 2 - 6) xs[i] = Math.min(xs[i], m); /* side by side, and all of them in the picture */ foes.forEach((o, i) => { const q = at[i]; if (!q) return; const x = xs[i], y = Math.max(boxes.top || 118, q.y - 8), k = `${x.toFixed(1)},${y.toFixed(1)}`; if (o.p !== k) { o.p = k; o.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } o.el.classList.toggle('is-far', q.on === false); }); }
    if (hint) { const e = hint === 'next' ? foes[B()?.at || 0]?.el.firstChild : hint === 'end' ? END : hint === 'echo' ? ECHO : HAND; if (e) { const r = e.getBoundingClientRect(), o = el.getBoundingClientRect(), hw = HINT.offsetWidth / 2, x = Math.max(hw + 10, Math.min(w - hw - 10, r.left - o.left + r.width / 2)), side = hint === 'next' && lying() && r.left - o.left > hw * 2 + 80, under = hint === 'next' && !side && r.top - o.top - HINT.offsetHeight < 80 /* above him when there is room, else under his label */, y = side ? r.top - o.top + r.height / 2 : under ? r.top - o.top + 96 : r.top - o.top - (hint === 'play' && !lying() ? 74 : 12), k = `${x | 0},${y | 0}${side}`; if (hintAt !== k) { hintAt = k; HINT.style.left = `${side ? r.left - o.left - 14 : x}px`; HINT.style.top = `${y}px`; HINT.classList.toggle('is-under', under); HINT.classList.toggle('is-beside', side); HINT.style.setProperty('--at', `${Math.max(14, Math.min(hw * 2 - 14, r.left - o.left + r.width / 2 - x + hw))}px`); } HINT.classList.toggle('is-hid', !!held || busy); } }
  }
  function free() { // which part of the picture is left for the figures
    measure(); const { w, h } = boxes, S = SHEET.classList.contains('is-on'), side = S && lying() && SHEET.offsetWidth < w * .75; // offset..: where it will be, also while it still slides in
    stage.free?.(S ? (side ? { top: 0, bottom: 0, left: 0, right: Math.max(0, w - SHEET.offsetLeft) } : { top: 0, bottom: lying() ? 0 : Math.max(0, h - SHEET.offsetTop), left: 0, right: 0 }) : { top: lying() ? 78 : 118, bottom: Math.max(0, h - FIGHT.offsetTop), left: 0, right: 0 });
    boxes.top = lying() ? 92 : 126;
  }

  // ------------------------------------------------------------ the rooms: a sheet of paper, the room itself stays in the picture
  let pickd = null, kind = ''; const faces = root => X.faces?.fill?.(root), nice = k => (D.KINDS?.[k] ? tx(D.KINDS[k].name || D.KINDS[k]) : '');
  function sheet(k, html, cls = '') { const came = kind !== k; kind = k; SHEET.className = `cc-sheet sky-paper is-on is-${k} ${cls}`; SHEET.innerHTML = html; SHEET.inert = false; SHEET.scrollTop = 0; faces(SHEET); if (!touch()) ((k === 'shop' && came ? null : SHEET.querySelector('.is-main:not([disabled])')) || SHEET.querySelector('.cc-node.is-open, button:not([disabled])'))?.focus({ preventScroll: true }); /* Enter goes on: first you choose, then the big button */ free(); }
  function noSheet() { kind = ''; SHEET.classList.remove('is-on'); SHEET.inert = true; }
  const purse = r => `<p class="cc-purse"><span>${SIGN.heal}<b>${r.hp}</b>/${r.maxHp}</span><span>${COIN}<b>${r.gold}</b> ${esc(t('cc.gold'))}</span></p>`;
  const head = (title, line = '', r = null) => `<h1>${esc(title)}</h1>${r ? purse(r) : ''}${line ? `<p class="cc-line">${esc(line)}</p>` : ''}`;
  const set = k => { if (room !== k) { room = k; stage.room?.(k); } };

  let choice = null;
  function start() { // how you play and who goes along: one look, and the big button is always ready
    const F = G.friends, C = choice ||= { d: Object.entries(G.book.won || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || 'ronin', f: 0 }, d = D.DISCIPLINES.find(q => q.id === C.d) || D.DISCIPLINES[0], f = F[C.f] || F[0]; set('class'); stage.friend?.(f);
    sheet('start', `${head(t('cc.start'))}<div class="cc-ways">${D.DISCIPLINES.map(q => `<button type="button" data-cc="way" data-v="${q.id}" aria-pressed="${q.id === d.id}">${pic('d.' + q.id)}<b>${esc(tx(q.name))}</b></button>`).join('')}</div><p class="cc-line">${esc(G.book.runs ? tx(R.disciplineText(d.id)) : t('cc.d.' + d.id))}</p>
      <h2>${esc(t('cc.friend'))}</h2><div class="cc-pals">${F.map((q, i) => `<button type="button" data-cc="pal" data-v="${i}" aria-pressed="${q === f}" aria-label="${esc(tx(q.name))}">${faceOf(q)}</button>`).join('')}</div><p class="cc-line"><b>${esc(tx(f.name))}</b> ${esc(tx(f.talent.text))}</p>${btn('begin', esc(t('cc.begin')), 'is-main')}${G.book.wins ? `<p class="cc-case"><span>${esc(t('cc.case', { n: G.book.wins }))}</span>${G.book.trophies.map(id => pic(id)).join('')}</p>` : ''}`);
    const on_ = SHEET.querySelector('.cc-pals [aria-pressed=true]'); if (on_) on_.parentNode.scrollLeft = on_.offsetLeft - 90;
  }
  function road() { // two roads from the gate to the top: you see everything that waits
    const r = G.run, open = R.openNodes(r).map(n => n.id), side = lying(), steps = Math.max(...r.map.map(n => n.step)) || 1, P = n => { const a = (n.step + .5) / (steps + 1) * 100, b = [50, 24, 76][n.road || 0]; return side ? [a, b] : [b, 100 - a]; }, by = Object.fromEntries(r.map.map(n => [n.id, n])), past = n => n.done || n.id === r.at;
    set('map'); stage.friend?.(r.friend); const first = !r.stats.rooms;
    sheet('map', `${head(t('cc.road'), first ? t('cc.road.how') : r.note ? tx(r.note) : '', r)}<div class="cc-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${r.map.flatMap(n => n.next.map(k => { const a = P(n), b = P(by[k]); return `<path class="${past(n) && (past(by[k]) || open.includes(k)) ? 'is-on' : ''}" d="${side ? `M${a}C${(a[0] + b[0]) / 2} ${a[1]} ${(a[0] + b[0]) / 2} ${b[1]} ${b}` : `M${a}C${a[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${(a[1] + b[1]) / 2} ${b}`}"/>`; })).join('')}</svg>
      ${r.map.map(n => { const [x, y] = P(n), go = open.includes(n.id); return `<button type="button" class="cc-node ${go ? 'is-open' : ''} ${n.done ? 'is-done' : ''} ${n.id === r.at ? 'is-here' : ''} is-${n.kind}" style="left:${x}%;top:${y}%" data-cc="go" data-v="${n.id}" ${go ? '' : 'disabled'}><span>${pic('r.' + n.kind)}</span><b>${esc(nice(n.kind))}</b></button>`; }).join('')}
      ${first ? `<em class="cc-way is-l">${esc(t('cc.quiet'))}</em><em class="cc-way is-r">${esc(t('cc.brave'))}</em>` : ''}</div>`, side ? 'is-side' : '');
  }
  const grid = (l, extra = q => '') => `<div class="cc-deck">${l.map(q => card(q, { extra: `data-cc="pick" data-v="${esc(q.uid)}" aria-pressed="${pickd === q.uid}" ${extra(q)}` })).join('')}</div>`;
  const three = (ids, price) => `<div class="cc-three">${ids.map(q => { const o = typeof q === 'string' ? { id: q } : q; return `<div>${card({ id: o.id, plus: 0 }, { full: true, extra: `data-cc="pick" data-v="${o.id}" aria-pressed="${pickd === o.id}"`, cls: o.ok === false ? 'is-dim' : '' })}${price ? `<small class="cc-price">${COIN}${o.price}</small>` : ''}</div>`; }).join('')}</div>`;
  const things = ids => `<div class="cc-things">${ids.map(id => { const q = D.RELICS.find(o => o.id === id); return `<button type="button" data-cc="pick" data-v="${id}" aria-pressed="${pickd === id}">${pic(id)}<span><b>${esc(tx(q.name))}</b><small>${esc(tx(q.text))}</small></span></button>`; }).join('')}</div>`;
  function reward() { const r = G.run, q = r.reward, c = q.kind !== 'relic'; sheet('reward', `${head(t(c ? 'cc.pick' : 'cc.pick.thing'), q.gold ? t('cc.found', { n: q.gold }) : r.note ? tx(r.note) : '', null)}${c ? three(q.ids) : things(q.ids)}${foot(btn('take', esc(t('cc.take')), 'is-main', pickd ? '' : 'disabled'), low('skip', t('cc.skip')))}`); }
  const grow = (a, b) => { const x = a.split(/(\d+)/), y = b.split(/(\d+)/); return x.length === y.length && x.every((v, i) => i % 2 || v === y[i]) ? x.map((v, i) => (v === y[i] ? v : `${v} → ${y[i]}`)).join('') : b; }; // "8 → 11 schade.": one line, only what changes
  function temper(free_) { // one card becomes stronger: first see what it will be
    const r = G.run, can = R.temperable(r), l = r.deck.filter(q => can.includes(q.uid)), q = l.find(o => o.uid === pickd);
    sheet('temper', `${head(t('cc.temper'), q ? grow(...[q.plus, q.plus + 1].map(n => tx(R.cardText(q.id, n)))) : t('cc.temper.how'))}${grid(l)}${foot(btn('temper', esc(t('cc.temper.do')), 'is-main', q ? '' : 'disabled'), low(free_ ? 'leave' : 'back', t(free_ ? 'cc.on' : 'cc.back')))}`);
  }
  let sub = '';
  function fire() { const r = G.run; set('fire'); if (sub === 'temper') return temper(false); const n = Math.min(r.maxHp - r.hp, Math.round(r.maxHp * D.PRICE.rest)); sheet('fire', `${head(nice('fire'), t('cc.fire'), r)}${btn('rest', `${SIGN.heal}${esc(n > 0 ? t('cc.rest', { n }) : t('cc.rested'))}`, n > 7 ? 'is-main' : '', n > 0 ? '' : 'disabled')}${btn('totemper', `${SIGN.power}${esc(t('cc.temper'))}`, n > 7 ? '' : 'is-main', R.temperable(r).length ? '' : 'disabled')}<p class="cc-low"><button type="button" class="sky-link" data-cc="leave">${esc(t('cc.on'))}</button></p>`); }
  function shop() {
    const r = G.run, s = R.shopOf(r); set('shop'); if (sub === 'cut') { const l = r.deck.filter(q => s.cut.uids.includes(q.uid)); return sheet('cut', `${head(t('cc.cut'), t('cc.cut.how'), r)}${grid(l)}${foot(btn('cut', `${esc(t('cc.cut.do'))} · ${s.cut.price}`, 'is-main', l.some(q => q.uid === pickd) && s.cut.ok ? '' : 'disabled'), low('back', t('cc.back')))}`); }
    const c = s.cards.find(q => q.id === pickd), rq = s.relic && D.RELICS.find(o => o.id === s.relic.id), g = n => `<em>${COIN}${n}</em>`;
    sheet('shop', `${head(nice('shop'), '', r)}<div class="cc-two"><div>${s.cards.length ? three(s.cards, true) : ''}</div><div class="cc-things">${rq ? `<button type="button" data-cc="relic" ${s.relic.ok ? '' : 'aria-disabled="true"'}>${pic(rq.id)}<span><b>${esc(tx(rq.name))}</b><small>${esc(tx(rq.text))}</small></span>${g(s.relic.price)}</button>` : ''}
      <button type="button" data-cc="heal" ${s.heal.ok ? '' : 'aria-disabled="true"'}>${pic('dumpling')}<span><b>${esc(t('cc.eat'))}</b><small>${esc(s.heal.n > 0 ? t('cc.eat.n', { n: s.heal.n }) : t('cc.eat.full'))}</small></span>${g(s.heal.price)}</button><button type="button" data-cc="tocut" ${s.cut.ok ? '' : 'aria-disabled="true"'}>${pic('execute')}<span><b>${esc(t('cc.cut'))}</b><small>${esc(t('cc.cut.how'))}</small></span>${g(s.cut.price)}</button></div></div>${foot(c ? btn('buy', `${esc(t('cc.buy'))} · ${c.price}`, 'is-main', c.ok ? '' : 'disabled') : '', btn('leave', esc(t('cc.on')), c ? '' : 'is-main'))}`);
  }
  function event() { const r = G.run, e = R.eventOf(r); set('event'); const l = (r.event?.cards || []).map(u => r.deck.find(q => q.uid === u)).filter(Boolean); sheet('event', `${head(tx(e.title), tx(e.text), r)}${l.length ? `<div class="cc-deck is-few">${l.map(q => card(q, { tag: 'div' })).join('')}</div>` : ''}<div class="cc-things">${e.choices.map(q => `<button type="button" data-cc="choose" data-v="${q.id}" ${q.ok === false ? 'aria-disabled="true"' : ''}><span><b>${esc(tx(q.title))}</b>${q.text ? `<small>${esc(tx(q.text))}</small>` : ''}</span></button>`).join('')}</div>`); }
  function finish() {
    const r = G.run, w = r.result === 'win', best = Object.entries(r.stats.cards || {}).sort((a, b) => b[1] - a[1])[0]?.[0], pickIt = w && r.reward?.ids?.length;
    sheet('end', `${head(t(w ? 'cc.win' : 'cc.lose'), t(w ? 'cc.win.how' : 'cc.lose.how'))}<dl class="cc-stats"><div><dt>${esc(t('cc.st.rooms'))}</dt><dd>${r.stats.rooms}</dd></div><div><dt>${esc(t('cc.st.hit'))}</dt><dd>${r.stats.biggest}</dd></div>${best ? `<div><dt>${esc(t('cc.st.card'))}</dt><dd>${esc(tx(R.cardOf(best).name))}</dd></div>` : ''}</dl>${pickIt ? `<h2>${esc(t('cc.trophy'))}</h2>${things(r.reward.ids)}${btn('take', esc(t('cc.take')), 'is-main', pickd ? '' : 'disabled')}` : btn('again', esc(t('cc.again')), 'is-main') + btn('home', esc(t('cc.home')))}`);
  }
  function bag() { // what you carry: your cards and the old things you found
    if (OVER.classList.contains('is-on')) return shut(); const r = G.run; if (!r) return; lift(null); const b = r.phase === 'battle' ? r.battle : null, l = [...r.deck].sort((a, c) => a.id.localeCompare(c.id));
    OVER.innerHTML = `<button type="button" class="sky-x cc-x" data-cc="shut" aria-label="${esc(t('cc.close'))}">${CROSS}</button><h1>${esc(t('cc.mine'))}</h1><div class="cc-things is-read">${[['d.' + r.discipline, D.DISCIPLINES.find(o => o.id === r.discipline).name, R.disciplineText(r.discipline)], ...r.relics.map(id => { const q = D.RELICS.find(o => o.id === id); return [id, q.name, q.text]; })].map(([id, a, b]) => `<div>${pic(id)}<span><b>${esc(tx(a))}</b><small>${esc(tx(b))}</small></span></div>`).join('')}</div><h2>${esc(b ? t('cc.piles', { a: b.draw.length, b: b.discard.length }) : t('cc.cards', { n: l.length }))}</h2><div class="cc-deck">${l.map(q => card(q, { extra: `data-cc="read" data-v="${esc(q.uid)}"` })).join('')}</div><p class="cc-read" aria-live="polite"></p><p class="cc-low"><button type="button" class="sky-link" data-cc="drop">${esc(t('cc.drop'))}</button></p>`; OVER.classList.add('is-on'); el.classList.add('is-bag'); OVER.inert = false; OVER.scrollTop = 0;
  }
  function shut() { OVER.classList.remove('is-on'); el.classList.remove('is-bag'); OVER.inert = true; }

  function view() { // where you are now
    if (over) return; const r = G.run, p = r?.phase || 'start'; if (el.dataset.at !== p) { pickd = null; sub = ''; } el.dataset.at = p; $('.cc-mine').hidden = !r || p === 'end'; if (p !== 'battle') $('.cc-again').hidden = true; const f = p === 'battle'; FIGHT.inert = !f; FIGHT.classList.toggle('is-on', f); shut();
    if (!f) { lift(null); showHint(null); for (const o of foes) o.el.remove(); foes = []; HAND.innerHTML = ''; }
    if (f) { noSheet(); const b = r.battle, n = r.map.find(q => q.id === r.at); set(n?.kind === 'boss' ? 'boss' : n?.kind === 'elite' ? 'elite' : 'battle'); stage.friend?.(r.friend); stage.foes?.(b.foes.map(q => ({ id: q.id, out: q.hp <= 0, risen: q.risen }))); shown = copy(b); warm(b.hand.concat(b.draw).map(q => q.id), doc); draw(true); free(); hints(); return; }
    shown = null; if (!r) return start(); if (p === 'map') return road(); if (p === 'reward') { const k = r.map.find(q => q.id === r.at)?.kind; if (k === 'library') set('library'); return reward(); } if (p === 'fire') return fire(); if (p === 'smith') { set('smith'); return temper(true); } if (p === 'shop') return shop(); if (p === 'event') return event(); return finish();
  }

  let sure = 0; const DO = {
    out: () => leave(), again1: () => act({ do: 'again', at: B().at }), mine: bag, shut, end, echo, way: v => { choice.d = v; start(); }, pal: v => { choice.f = +v; start(); }, begin: () => { const f = G.friends[choice.f] || G.friends[0]; G.start({ discipline: choice.d, species: f.species, id: f.id }); say('go', { vol: .4 }); view(); },
    go: v => act({ do: 'go', to: v }), pick: v => { pickd = v; /* a double tap must not put it back */ const y = SHEET.scrollTop; view(); SHEET.scrollTop = y; if (pickd) SHEET.querySelector('.cc-deck [aria-pressed=true]')?.scrollIntoView?.({ block: 'nearest' }); /* a card of the last row not half under the button */ }, take: () => pickd && act({ do: 'take', id: pickd }).then(() => { pickd = null; if (G.run?.phase === 'end') view(); }), skip: () => act({ do: 'take', id: null }),
    rest: () => act({ do: 'rest' }), totemper: () => { sub = 'temper'; pickd = null; fire(); }, temper: () => pickd && act({ do: 'temper', uid: pickd }), back: () => { sub = ''; pickd = null; view(); }, leave: () => act({ do: 'leave' }),
    buy: () => act({ do: 'buy', id: pickd }).then(() => { pickd = null; view(); }), relic: () => act({ do: 'relic' }).then(view), heal: () => act({ do: 'heal' }).then(view), tocut: () => { const c = R.shopOf(G.run).cut; if (!c.ok) { say('ui_tap', { vol: .3, pitch: .55 }); return note(tx(D.NO[G.run.gold < c.price ? 'gold' : 'few'])); } sub = 'cut'; pickd = null; shop(); }, cut: () => act({ do: 'cut', uid: pickd }).then(() => { pickd = null; sub = ''; view(); }), choose: v => act({ do: 'choose', id: v }),
    again: async () => { await act({ do: 'done' }); view(); }, home: async () => { await act({ do: 'done' }); leave(); }, read: v => { const q = G.run.deck.find(c => c.uid === v); OVER.querySelector('.cc-read').textContent = `${tx(R.cardName(q.id, q.plus))}: ${tx(R.cardText(q.id, q.plus))}`; }, drop: (v, b) => { const since = Date.now() - sure; if (since < 700) return; /* a double tap is not yet a yes */ if (since > 4000) { sure = Date.now(); b.textContent = t('cc.drop.sure'); return; } sure = 0; G.drop(); view(); },
  };
  let term = 0; const terms = () => { if (!shown) return; const m = shown.me, l = ['armour', 'power', 'burn'].filter(k => m[k] > 0).concat('energy'), q = D.TERMS[l[term++ % l.length]]; note(`${tx(q.name)}: ${tx(q.text)}`, 3600); }; // what a sign above your hand means: tap there
  let paid = 0; const PAYS = new Set(['buy', 'heal', 'relic', 'cut', 'leave', 'take', 'skip', 'temper', 'rest', 'again', 'home']); // a double tap does one of these once: not two plates, and not out of the shop with the second tap
  on(el, 'click', e => { if (e.target.closest('.cc-me')) return terms(); const f = e.target.closest('[data-foe]'); if (f) return aim(+f.dataset.foe); const b = e.target.closest('[data-cc]'); if (!b || !el.contains(b) || b.disabled) return; if (PAYS.has(b.dataset.cc)) { const now = Date.now(); if (now - paid < 450) return; paid = now; } if (!['end', 'echo', 'begin'].includes(b.dataset.cc)) say('ui_tap', { vol: .28 }); DO[b.dataset.cc]?.(b.dataset.v, b); });
  on(win, 'keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, L = k.toLowerCase(), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); }; if (e.repeat && k !== 'ArrowLeft' && k !== 'ArrowRight') return eat();
    if (k === 'Escape') { eat(); if (OVER.classList.contains('is-on')) shut(); else if (held) lift(null); else if (sub) DO.back(); else leave(); return; } if (OVER.classList.contains('is-on')) return;
    if (mine()) {
      const h = B().hand, i = h.findIndex(q => q.uid === held); if (/^[0-9]$/.test(k)) { eat(); const q = h[(+k + 9) % 10]; if (q) { if (held === q.uid) playIt(); else lift(q.uid); } } else if (k === 'ArrowLeft' || k === 'ArrowRight') { eat(); if (h.length) lift(h[i < 0 ? (k === 'ArrowLeft' ? h.length - 1 : 0) : (i + (k === 'ArrowLeft' ? -1 : 1) + h.length) % h.length].uid); }
      else if (k === 'Enter' || k === ' ' || k === 'ArrowUp') { eat(); if (busy) stage.fast?.(true); else if (held) playIt(); else if (k !== 'ArrowUp') end(); } else if (k === 'ArrowDown') { eat(); lift(null); } else if (L === 'e') { eat(); echo(); } else if (k === 'Tab') { const l = B().foes.map((f, n) => n).filter(n => B().foes[n].hp > 0); if (l.length > 1) { eat(); act({ do: 'aim', at: l[(l.indexOf(B().at) + 1) % l.length] }); } } else if (L === 'r' && B().again && B().last) { eat(); act({ do: 'again', at: B().at }); }
      return;
    }
    if (busy) { if (k === 'Enter' || k === ' ') { eat(); stage.fast?.(true); } return; } if (/^[1-9]$/.test(k)) { const l = [...SHEET.querySelectorAll('[data-cc=go]:not([disabled]), [data-cc=pick], [data-cc=choose], [data-cc=way]')]; if (l[k - 1]) { eat(); l[k - 1].click(); } }
    else if (k === 'Enter' && !doc.activeElement?.closest?.('.cc-sheet')) { const b = SHEET.querySelector('.sky-bar.is-main:not([disabled]), .cc-node.is-open'); if (b) { eat(); b.click(); } }
  }, true);
  let turnT = 0; on(win, 'resize', () => { win.clearTimeout(turnT); turnT = later(() => { boxes = null; lift(null); if (G.run?.phase === 'map') road(); free(); hintAt = null; for (const o of foes) o.p = ''; }, 120); });

  function stop() { if (over) return; over = true; for (const id of timers) win.clearTimeout(id); timers.clear(); win.clearTimeout(turnT); for (const f of undo.splice(0)) f(); raf?.(); G.close?.(); ui.root.classList.remove('is-cards'); el.remove(); done?.(); }
  return {
    el, get run() { return G.run; }, keeper: G, act, stop, view,
    play() { ui.root.classList.add('is-cards'); raf = ui.each(frame); view(); el.classList.add('is-on'); return new Promise(r => { done = r; if (over) r(); }); },
  };
}

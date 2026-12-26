// WOK TOGETHER: everything that lies over the kitchen. The cards, the clock and the coins, the thumbs, one short line of help, and the sheets before and after.
// It decides nothing: it shows S (rules.js), hands over what the thumbs do, and tells index.js which button was pressed (hud.on).
//   const hud = createHud(X)      X: { root, ui, input, lang, save, colors, inset(), touch }
//   sheet({ shift, stars, people, line })      lobby({ host, shift, people: [{ id, name, ready, me, host }], others: [{ id, name, asked }] })      asked({ name, shift } | null)
//   update(S, c, lens, dt)  c: the cook you steer      event(ev, S)      read() -> { sx, sy, take, work, dash, toss, aim, swap }  sx right, sy up on the glass
//   result(r, { shift, names, mine, best, next, friends, host })      said(name): he left      waits({ name, shift } | null): on the result, a friend already sits at the next table      coinAt() -> [x, y]      count(n)  0: go      hide()      dispose()
//   finds(): my phone slept and waits for the picture of the others
//   on: shift(i) alone() friends() ask(id) ready(v) start() join(v) again() next() stop() sound(name, n)
import * as icons from './pictures.js';
import { CSS } from './hud_look.js';
import { one } from './sound.js';
import { word, help, HELPS } from './words.js';
import { T, HZ, FOODS, DISHES, SHIFTS, SPOTS, cardOf, opens, seen, say } from './plan.js';
import { HOT, target, wants, job, nextOf, isReady, isBurnt, canThrow, dishOf } from './rules.js';

const { svg, RINGS } = icons, esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const SHOW = ['dumplings', 'wok', 'plate', 'cart', 'duckroll'], WHAT = { take: 'hand', put: 'put', plate: 'plate', serve: 'bell', bin: 'bin', throw: 'toss' }, JOB = { cut: 'cut', wash: 'wash', spray: 'spray' };
const DEAD = 0.12, FULL = 46, EARLY = 0.24, BUTTONS = ['take', 'work', 'dash', 'toss', 'swap'];
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'take', KeyE: 'work', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'toss', Tab: 'swap', KeyC: 'swap' };
const KIND = { knife: 'w_cut', plates: 'w_washed', fire: 'w_fires', server: 'w_served', thrower: 'w_threw', steady: 'w_steady' }, SIGN = { knife: 'cut', plates: 'plate', fire: 'fire', server: 'bell', thrower: 'toss', steady: 'hat' };

// Where everything lies, from the safe edges: middle and radius of the buttons, [x, y, w] of the rest
export function places(W, H, e, touch) {
  const wide = W >= H, l = Math.max(e.l, 8), t = e.t, c = cardOf(W, H), o = { cards: [l, (wide ? 0 : t) + 6], card: c };
  if (wide) {
    const r = touch ? Math.max(e.r, 40) : Math.max(e.r, 14), b = Math.max(e.b, touch ? 6 : 16), cw = touch ? 98 : 136, y = H - b; o.top = [W - Math.max(e.r, touch ? 8 : 14) - cw, Math.max(6, t), cw];
    o.take = [W - r - 42, y - 43, 42]; o.work = [W - r - 42, y - 137, 30]; o.toss = [W - r - 42, y - 203, 23]; o.dash = [W - r - 113, y - 19 + (b > 6 ? 0 : -8), 27]; o.swap = [W - r - 108, y - 103, 22];
    o.x = [o.top[0] + cw - 32, o.top[1] + (touch ? 52 : 74)]; const x0 = o.cards[0] + 5 * (c.w + c.gap) + 8; o.tip = touch ? [l, o.cards[1] + c.h + 12, 172] : [x0, Math.max(6, t), o.top[0] - 8 - x0]; o.rest = [l + 62, y - 82];
  } else {
    const r = Math.max(e.r, 0), y = H - e.b, x = W - r; o.take = [x - 64, y - 72, 46]; o.work = [x - 64, y - 166, 31]; o.dash = [x - 138, y - 42, 28]; o.toss = [x - 138, y - 120, 24]; o.swap = [x - 210, y - 42, 26];
    o.top = [x - 92, t + 6, 84]; o.x = [x - 40, t + 75]; o.tip = [8, t + 6 + c.h + 6, W - 56]; o.rest = [Math.max(e.l, 0) + 78, y - 92];
  }
  return o;
}

export function createHud(X) {
  const { ui, root } = X, doc = root.ownerDocument, win = doc.defaultView, lang = X.lang === 'zh' ? 'zh' : 'en', w = (k, v) => word(k, lang, v), name = l => esc(say(l, lang)), colors = X.colors || RINGS, on = {}, tell = (k, ...a) => (k === 'sound' ? (on.sound || ((n, v) => one(X.audio, n, v)))(...a) : on[k]?.(...a)), calm = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!doc.getElementById('kt-css')) { const s = doc.createElement('style'); s.id = 'kt-css'; s.textContent = CSS; doc.head.append(s); }
  const make = (cls, html = '', tag = 'div') => { const e = doc.createElement(tag); e.className = cls; e.innerHTML = html; return e; }, put = (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; }, again_ = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const layer = ui.layer('kt'), play = make('kt-play'), probe = make('kt-probe'); layer.dataset.mode = 'none'; layer.append(probe, play);
  let mode = 'none', dead = false, back = null, sheetKey = '';

  // ---------------------------------------------------------------- what lies there during a round
  const cards = make('kt-cards'), top = make('kt-top', `<div class="kt-time" aria-label="${w('clock')}">${svg('clock')}<b>0:00</b></div><div class="kt-pts" aria-label="${w('points')}">${svg('coin')}<b>0</b><span class="kt-combo" hidden><i style="font-style:normal"></i>${svg('fire')}</span></div>`), tip = make('kt-tip', '<span role="status"></span>'), stick = make('kt-stick', '<i></i>'), knob = stick.firstChild, cross = make('kt-x', '', 'button'), count_ = make('kt-count'), keys = make('kt-keys', esc(w('keys'))), pops = [0, 1, 2, 3].map(() => make('kt-pop'));
  cross.type = 'button'; cross.setAttribute('aria-label', w('stop')); count_.hidden = true; const timeEl = top.querySelector('.kt-time b'), ptsEl = top.querySelector('.kt-pts'), ptsN = ptsEl.querySelector('b'), combo = top.querySelector('.kt-combo'), comboN = combo.firstChild;
  const B = {}; for (const k of BUTTONS) { const e = make('kt-b ' + k, `<span class="pic" style="display:contents"></span><span class="what"></span>${k === 'dash' || k === 'work' ? '<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" pathLength="100" stroke-dasharray="0 200"/></svg>' : ''}<kbd hidden>${{ take: esc(w('k_take')), work: 'E', dash: 'Shift', toss: 'Q', swap: 'Tab' }[k]}</kbd>`); e.setAttribute('role', 'button'); e.setAttribute('aria-label', w('b_' + k)); B[k] = { e, pic: e.querySelector('.pic'), what: e.querySelector('.what'), ring: e.querySelector('circle'), kbd: e.querySelector('kbd'), at: [0, 0, 1], shown: '', part: -1, state: '', food: '' }; }
  play.append(cards, stick, ...BUTTONS.map(k => B[k].e), keys, tip, top, cross, ...pops, count_);

  // ---------------------------------------------------------------- the size of the screen
  let W = 0, H = 0, edge = { t: 0, r: 0, b: 0, l: 0 }, touch = true, P = null, two = false, small = false;
  const inset = () => { if (X.inset) return X.inset(); const s = win.getComputedStyle(probe), g = k => parseFloat(s['padding' + k]) || 0; return { t: g('Top'), r: g('Right'), b: g('Bottom'), l: g('Left') }; };
  const finger = () => X.touch ?? (!!win.matchMedia?.('(pointer: coarse)').matches || root.classList.contains('is-touch'));
  function place() {
    W = layer.clientWidth || win.innerWidth; H = layer.clientHeight || win.innerHeight; edge = inset(); touch = finger(); P = places(W, H, edge, touch); small = !touch && W < H; // a narrow window of a PC: no room for buttons, one line with the keys
    layer.classList.toggle('is-pc', !touch); layer.classList.toggle('is-tall', W < H); tip.classList.toggle('is-side', touch && W >= H); put(cards, ...P.cards); cards.style.fontSize = P.card.h / 6 + 'px'; put(top, P.top[0], P.top[1]); top.style.width = P.top[2] + 'px'; put(cross, ...P.x); put(tip, P.tip[0], P.tip[1]); tip.style.width = P.tip[2] + 'px';
    for (const k of BUTTONS) { const [x, y, r] = P[k], e = B[k].e; B[k].at = P[k]; put(e, x - r, y - r); e.style.width = e.style.height = 2 * r + 'px'; e.style.fontSize = r + 'px'; e.hidden = small; B[k].kbd.hidden = touch; } keys.hidden = !small; put(keys, 0, H - 24 - edge.b); rest();
    for (const q of deck.values()) seat(q);
  }
  const rest = () => { if (!st && P) { stick.classList.remove('is-on'); stick.style.transform = `translate(${P.rest[0]}px,${P.rest[1]}px)`; knob.style.transform = ''; } };
  const sized = () => { if (dead) return; free(); place(); };

  // ---------------------------------------------------------------- the thumbs and the keys
  const fingers = new Map(), held = new Set(), queue = { take: 0, work: 0, dash: 0, toss: 0, swap: 0 }, dir = { x: 0, y: 0 }, out = { sx: 0, sy: 0, take: 0, work: 0, dash: 0, toss: 0, aim: 0, swap: 0 }; let st = null, aim = null, early = null, walked = 0, S0 = null, c0 = 0;
  const press = k => { if (queue[k] < 2) queue[k]++; };
  function down_(k, id) { // id: the finger or the key
    const b = B[k]; again_(b.e, 'is-down'); b.e.classList.remove('is-hit'); X.input?.tick?.(8);
    if (k === 'toss') { if (!aim && S0?.cooks[c0] && canThrow(S0.cooks[c0].hold)) aim = { id, k }; return; }
    if (k === 'take' && !aim && S0?.cooks[c0] && S0.ph === 'play') { const q = wants(S0, c0); if (!q || q === 'throw') { early = { id, t: 0, held: true }; return; } }
    press(k);
  }
  // Pressed a step before the counter was lit: the press waits for it a moment. Only who keeps holding raw food in the open floor aims, and throws by letting go
  function wait_(S, c, dt) { if (!early) return; const q = wants(S, c); early.t += dt; if (q && q !== 'throw') { early = null; press('take'); } else if (early.t > EARLY) { const { id, held: on_ } = early; early = null; if (q !== 'throw') press('take'); else if (on_) aim = { id, k: 'take' }; } }
  function up_(k, id, lost) { const b = B[k]; b.e.classList.remove('is-down'); if (!lost) again_(b.e, 'is-hit'); if (early?.id === id) { early.held = false; if (lost) early = null; } if (aim?.id === id) { aim = null; if (!lost) press('toss'); } }
  function free() { for (const [id, q] of fingers) if (q.b) up_(q.b, id, true); for (const c of held) if (B[KEYS[c]]) up_(KEYS[c], c, true); fingers.clear(); held.clear(); aim = early = null; st = null; dir.x = dir.y = 0; for (const k in queue) queue[k] = 0; rest(); }
  function lean(x, y) { let dx = x - st.x, dy = y - st.y; const l = Math.hypot(dx, dy); if (l > FULL) { const k = 1 - FULL / l; st.x += dx * k; st.y += dy * k; dx *= FULL / l; dy *= FULL / l; } const m = Math.min(l, FULL) / FULL, v = m <= DEAD ? 0 : (m - DEAD) / (1 - DEAD); dir.x = m ? dx / FULL / m * v : 0; dir.y = m ? -dy / FULL / m * v : 0; stick.style.transform = `translate(${st.x}px,${st.y}px)`; knob.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; }
  const where = e => { const r = layer.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function pointerdown(e) {
    if (mode !== 'play' || e.target.closest?.('button, .kt-stopq')) return; e.preventDefault(); if (e.button > 0) return; const [x, y] = where(e); let best = null, near = 1e9;
    if (!small) for (const k of BUTTONS) { const b = B[k], d = Math.hypot(x - b.at[0], y - b.at[1]) - b.at[2]; if (d < 13 && d < near && b.state !== 'none') { near = d; best = k; } }
    try { layer.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (best) { fingers.set(e.pointerId, { b: best }); down_(best, e.pointerId); return; }
    if (st || e.pointerType === 'mouse' || x > W * (W < H ? 0.52 : 0.46) || W < H && y < H * 0.3) return; st = { id: e.pointerId, x, y }; fingers.set(e.pointerId, {}); stick.classList.add('is-on'); lean(x, y);
  }
  function pointermove(e) { if (st?.id === e.pointerId) lean(...where(e)); }
  function pointerup(e) { const q = fingers.get(e.pointerId); if (!q) return; fingers.delete(e.pointerId); if (q.b) up_(q.b, e.pointerId, e.type !== 'pointerup'); if (st?.id === e.pointerId) { st = null; dir.x = dir.y = 0; rest(); } }
  function key(e) { // before the game hears it
    if (dead || mode === 'none') return; const c = e.code, k = KEYS[c], stop = () => { e.stopPropagation(); };
    if (e.type === 'keyup') { if (held.delete(c)) { stop(); if (B[k]) up_(k, c); } return; } if (e.metaKey || e.ctrlKey || e.altKey) return; stop();
    if (c === 'Escape') { e.preventDefault(); if (!e.repeat) leave(); return; } if (mode !== 'play' || !k) return; if (stopQ && (c === 'Space' || c === 'Tab')) return; e.preventDefault(); if (e.repeat || held.has(c)) return; held.add(c); if (B[k]) down_(k, c);
  }
  const any = k => { for (const c of held) if (KEYS[c] === k) return 1; return 0; };
  function read() {
    const x = any('right') - any('left'), y = any('up') - any('down'), l = Math.hypot(x, y) || 1; out.sx = st ? dir.x : x / l; out.sy = st ? dir.y : y / l; for (const k in queue) { out[k] = queue[k] > 0 ? 1 : 0; if (queue[k]) queue[k]--; } out.aim = aim ? 1 : 0; return out;
  }

  // ---------------------------------------------------------------- the cards
  const deck = new Map(), ends = new Map(); // id -> { e, i, bar, cls }; how a card went
  const face = d => { const l = DISHES[d].parts; return `<div><div class="bar"><i></i></div>${svg(d, 'dish')}<div class="foods">${l.map(f => { const s = FOODS[f].steps; return `<span>${svg(f)}<em>${(l.length > 2 ? s.slice(-1) : s).map(q => svg(q)).join('')}</em></span>`; }).join('')}</div></div>`; };
  const seat = q => { q.e.style.width = P.card.w + 'px'; q.e.style.height = P.card.h + 'px'; q.e.style.transform = `translateX(${q.i * (P.card.w + P.card.gap)}px)`; };
  function lay(S) {
    S.cards.forEach((c, i) => {
      let q = deck.get(c.id); if (!q) { q = { e: make('kt-o is-new' + (DISHES[c.d].parts.length > 2 ? ' is-3' : ''), face(c.d)), i, k: -1, cls: '' }; q.bar = q.e.querySelector('.bar i'); q.e.setAttribute('role', 'img'); q.e.setAttribute('aria-label', say(DISHES[c.d].name, lang)); deck.set(c.id, q); seat(q); cards.append(q.e); }
      if (q.i !== i) { q.i = i; seat(q); } const k = clamp(c.left / c.wait), n = Math.round(k * 100); if (n !== q.k) { q.k = n; q.bar.style.transform = `scaleX(${n / 100})`; }
      const cls = (k <= 0.25 ? 'is-late' : k <= 0.5 ? 'is-mid' : '') + (i === 0 && S.cards.length > 1 ? ' is-first' : ''); if (cls !== q.cls) { for (const x of ['is-late', 'is-mid', 'is-first']) q.e.classList.toggle(x, cls.includes(x)); q.cls = cls; }
    });
    if (deck.size !== S.cards.length) for (const [id, q] of deck) if (!S.cards.some(c => c.id === id)) { deck.delete(id); const sad = ends.get(id) === 'missed'; ends.delete(id); q.e.classList.remove('is-new', 'is-late', 'is-first'); q.e.classList.add(sad ? 'is-gone' : 'is-served'); setTimeout(() => q.e.remove(), calm ? 60 : 600); }
  }
  const clearDeck = () => { deck.clear(); ends.clear(); cards.innerHTML = ''; };

  // ---------------------------------------------------------------- one line at the top: news first, else the help of the first time
  const LEARN = 'sky.kitchen.help.' + (X.save?.who || 'me'); let known = new Set(); try { const l = JSON.parse(win.localStorage.getItem(LEARN)); if (Array.isArray(l)) known = new Set(l.filter(k => HELPS.includes(k))); } catch { /* begin afresh */ }
  const learn = k => { if (known.has(k)) return; known.add(k); try { win.localStorage.setItem(LEARN, JSON.stringify([...known])); } catch { /* full or private */ } };
  let news = null, now = null, line = '', secs = 0; const HOTS = ['fire', 'spray', 'warn', 'burnt'];
  function write(text, pic = '', hot = false) { const k = text && text + pic; if (k === line) return; line = k; tip.classList.toggle('is-on', !!text); tip.classList.toggle('is-hot', hot); if (text) tip.firstChild.innerHTML = (pic ? svg(pic) : '') + `<b>${esc(text)}</b>`; }
  const tellAll = (text, pic, sec = 2.6, hot = true) => { news = { text, pic, t: sec, hot }; };
  function moment(S, c) { // which help fits now
    const C = S.cooks[c], h = C.hold, st_ = S.st, next = nextOf(h), any_ = f => st_.some((o, i) => f(o, S.pl[i].kind)), mine = S.cooks.filter(q => q.by === C.by).length > 1, cooks = (o, k) => HOT[k] && o.it?.k === 'food' && !isReady(o.it) && !isBurnt(o.it), done = (o, k) => o.it && isReady(o.it) && (HOT[k] || k === 'board');
    const is = {
      fire: () => any_(o => o.f > 0) && h?.k !== 'spray', spray: () => h?.k === 'spray' && any_(o => o.f > 0), warn: () => SHIFTS[S.shift].burns && any_((o, k) => (k === 'wok' || k === 'pot') && o.it && isReady(o.it) && o.h > FOODS[o.it.f].time + T.warn - 0.6), burnt: () => isBurnt(h),
      walk: () => walked < 0.5, take: () => !h && !any_(o => o.it) && !S.floor.length, board: () => next === 'cut', cut: () => C.busy && S.pl[C.s]?.kind === 'board', steam: () => next === 'steam', wok: () => next === 'wok', pot: () => next === 'pot',
      swap: () => mine && !!C.busy, while: () => !h && any_(cooks) && !any_(done), dirty: () => !h && any_((o, k) => k === 'back' && o.n > 0), wash: () => h?.k === 'dirty' || C.busy && S.pl[C.s]?.kind === 'sink', dish: () => !h && any_(done), fill: () => h?.k === 'plate' && !h.in.length && any_(done), serve: () => h?.k === 'plate' && !!dishOf(h.in),
      toss: () => S.shift > 2 && canThrow(h), dash: () => S.shift > 0 && walked > 14, order: () => S.served > 0 && S.cards.length > 1 && h?.k === 'plate',
    };
    return HELPS.find(k => !known.has(k) && is[k]()) || null;
  }
  const PIC = { fire: 'fire', spray: 'spray', warn: 'warn', burnt: 'bin', walk: '', take: 'hand', board: 'cut', cut: 'cut', steam: 'steam', wok: 'wok', pot: 'pot', swap: 'swap', while: 'clock', dirty: 'dirty', wash: 'wash', dish: 'plate', fill: 'plate', serve: 'bell', toss: 'toss', dash: 'dash', order: 'coin' }, POINT = { spray: 'work', take: 'take', swap: 'swap', toss: 'toss', dash: 'dash', serve: 'take' };
  function guide(S, c, dt) {
    if (news && (news.t -= dt) <= 0) news = null; const k = S.ph === 'play' ? moment(S, c) : null;
    if (k !== now) { const urgent = HOTS.includes(k); if (now && secs < 1.3 && !urgent) secs += dt; else { if (now && secs > 1.2) learn(now); if (now) B[POINT[now]]?.e.classList.remove('is-tip'); now = k && known.has(k) ? null : k; secs = 0; if (now) B[POINT[now]]?.e.classList.add('is-tip'); } }
    else if (now && !news && (secs += dt) > (now === 'walk' ? 40 : 13)) learn(now); // said often enough
    if (news) write(news.text, news.pic, news.hot); else if (S.ph === 'count') write(say(SHIFTS[S.shift].tip, lang), 'hat'); else if (now) write(help(now, lang, touch), PIC[now] || '', HOTS.includes(now)); else write('');
  }

  // ---------------------------------------------------------------- every picture
  let L0 = null, sec = -1, points = 0, ptsShown = -1, comboNow = 0, pop = 0;
  const thing = it => (!it ? '' : it.k === 'food' ? (isBurnt(it) ? 'burnt' : it.f) : it.k === 'plate' ? (it.in.length ? dishOf(it.in) || it.in[0] : 'plate') : it.k === 'dirty' ? 'dirty' : 'spray');
  function lies(S, s) { if (s <= -2) return thing(S.floor.find(q => q.id === -2 - s)?.it); const q = S.pl[s]; return !q ? '' : q.kind === 'crate' ? q.food : q.kind === 'rack' ? 'plate' : q.kind === 'back' ? 'dirty' : thing(S.st[s].it); }
  function button(k, pic, state, food = '') { const b = B[k]; if (b.shown !== pic) { b.shown = pic; b.pic.innerHTML = svg(pic); } if (b.food !== food) { b.food = food; b.what.innerHTML = food ? svg(food) : ''; } if (b.state !== state) { b.state = state; b.e.classList.toggle('is-off', state === 'off'); b.e.classList.toggle('is-none', state === 'none'); } }
  function part(k, v) { const b = B[k], n = Math.round(clamp(v) * 50) * 2; if (n !== b.part) { b.part = n; b.ring.setAttribute('stroke-dasharray', n ? `${n} 200` : '0 200'); b.ring.style.opacity = n ? 1 : 0; } }
  function update(S, c, lens, dt = 0.016) {
    if (dead) return; if (mode !== 'play') { enter(S); } S0 = S; c0 = c; L0 = lens; const C = S.cooks[c]; if (!C) return; const n2 = S.cooks.filter(q => q.by === C.by).length > 1; if (n2 !== two) { two = n2; place(); }
    if (Math.hypot(C.vx, C.vz) > 0.5) walked += dt; lay(S);
    const left = Math.ceil(S.left / HZ); if (left !== sec) { sec = left; timeEl.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; top.classList.toggle('is-last', left <= T.last && S.ph !== 'count'); }
    if (points !== S.pts) { const d = S.pts - points, step = Math.max(1, Math.abs(d) * Math.min(1, dt * 7)); points = Math.abs(d) <= step ? S.pts : points + Math.sign(d) * step; } const p = Math.round(points); if (p !== ptsShown) { ptsShown = p; ptsN.textContent = p; }
    if (comboNow !== S.combo) { comboNow = S.combo; combo.hidden = S.combo < 2; comboN.textContent = 'x' + S.combo; combo.classList.toggle('is-hot', S.combo > 3); }
    const h = C.hold, live = S.ph === 'play', w_ = live ? wants(S, c) : '', j = live ? job(S, c) : '', s = w_ === 'take' ? target(S, c) : -1, raw = canThrow(h);
    if (aim && !raw) aim = null; // it has already gone
    if (live) wait_(S, c, dt); else early = null;
    button('take', aim ? 'toss' : w_ === 'throw' ? 'put' : WHAT[w_] || 'hand', aim || w_ && w_ !== 'throw' ? '' : 'off', w_ === 'take' ? lies(S, s) : w_ === 'throw' || w_ === 'put' || w_ === 'plate' || w_ === 'serve' ? thing(h) : ''); button('work', JOB[j] || 'cut', j ? '' : 'none'); part('work', C.busy && S.pl[C.s] ? (j === 'cut' ? S.st[C.s].it?.t || 0 : j === 'wash' ? S.st[C.s].h / T.wash : 0) : 0);
    button('toss', 'toss', raw ? '' : 'none'); button('dash', 'dash', C.rest > 0 ? 'off' : ''); part('dash', C.rest > 0 ? 1 - C.rest / T.dashRest : 0); button('swap', 'swap', two ? '' : 'none'); guide(S, c, dt);
  }
  function float(html, at, sad) { if (!L0?.scale) return; const [x, y] = seen(L0, W, H, at), e = pops[pop++ % pops.length]; e.innerHTML = html; e.classList.toggle('is-sad', !!sad); const n = e.offsetWidth; put(e, clamp(x - n / 2, 6, W - Math.max(edge.r, 6) - n), clamp(y - 34, 40, H - 40)); again_(e, 'is-on'); }
  const HATCH = [SPOTS.hatch.at[0], 1.5, SPOTS.hatch.at[1]];
  // who has done it needs no line about it any more
  const DID = { cutDone: ['cut'], plated: ['fill', 'dish'], serve: ['serve'], swap: ['swap'], dash: ['dash'], throw: ['toss'], washDone: ['wash'], bin: ['burnt'], out: ['fire', 'spray'] };
  function did(e, S) { const k = S.pl[e.s]?.kind; if (e.e === 'take' && k === 'crate') learn('take'); else if (e.e === 'put' && k === 'board') learn('board'); else if (e.e === 'cook' && HOT[k]) learn(HOT[k]); else for (const q of DID[e.e] || []) learn(q); }
  function event(ev, S) {
    for (const e of Array.isArray(ev) ? ev : [ev]) {
      if (!e || dead) continue; if (S && e.c >= 0 && S.cooks[e.c]?.by === S.cooks[c0]?.by) did(e, S);
      if (e.e === 'count') count(e.n); else if (e.e === 'go') count(0); else if (e.e === 'missed') { ends.set(e.id, 'missed'); again_(ptsEl, 'is-up'); if (!news) tellAll(w('missed'), 'clock', 2, false); }
      else if (e.e === 'serve') { again_(ptsEl, 'is-up'); float(`+${e.pay}${e.tip ? `<small>+${e.tip}</small>` : ''}`, HATCH); } else if (e.e === 'wrong') { if (e.c === c0) tellAll(w('wrong'), 'bell', 2.2); }
      else if (e.e === 'last') tellAll(w('last'), 'clock'); else if (e.e === 'rollSoon') tellAll(w('rollsoon'), 'cart', T.rollWarn + T.roll); else if (e.e === 'rolled') tellAll(w('rolled'), 'cart', 2.6); else if (e.e === 'over') { free(); word_(w('over'), 1.6); }
    }
  }
  let countT = 0; const word_ = (text, sec_ = 0.8) => { clearTimeout(countT); count_.textContent = text; count_.hidden = false; count_.classList.toggle('is-word', String(text).length > 1); again_(count_, 'is-on'); countT = setTimeout(() => { count_.hidden = true; }, sec_ * 1000); };
  function count(n) { if (mode !== 'play') enter(null); if (n === 3) for (const k in queue) queue[k] = 0; word_(n > 0 ? n : w('go'), n > 0 ? 0.92 : 0.8); }

  // ---------------------------------------------------------------- going in and out
  function mode_(m) { if (mode === m) return; if (mode === 'play') { free(); shutQ(); } mode = m; layer.dataset.mode = m; if (m !== 'result') stopResult(); }
  function enter(S) { shut(); mode_('play'); clearDeck(); points = ptsShown = 0; ptsN.textContent = '0'; sec = -1; comboNow = 0; news = null; if (now) B[POINT[now]]?.e.classList.remove('is-tip'); now = null; walked = 0; write(''); two = !!S && S.cooks.filter(q => q.by === S.cooks[0].by).length > 1 && S.people === 1; for (const k of BUTTONS) for (const c of ['is-down', 'is-hit', 'is-tip']) B[k].e.classList.remove(c); place(); }
  const shut = () => { back?.remove(); back = null; sheetKey = ''; };
  let stopQ = null; const shutQ = () => { stopQ?.remove(); stopQ = null; };
  function leave() { // the cross and Escape: one question comes first, a thumb slips easily
    if (mode === 'play' && S0?.ph !== 'over') { if (stopQ) return shutQ(); stopQ = make('kt-stopq', `<b>${w('stopq')}</b><button type="button" class="kt-small is-soft" data-k="on">${w('stopno')}</button><button type="button" class="kt-small" data-k="stop">${w('stopyes')}</button>`); stopQ.style.right = W - P.x[0] - 32 + 'px'; stopQ.style.top = P.x[1] + 'px'; play.append(stopQ); return; }
    tell('sound', 'tap'); tell('stop');
  }
  function sheet_(m, cls, html, key_) { // a sheet that is drawn again keeps what was scrolled and what had the focus
    if (back && mode === m && sheetKey === key_) return false; const old = back && mode === m ? back.querySelector('.kt-card') : null, f = old?.contains(doc.activeElement) ? doc.activeElement : null, fk = f?.dataset.k, fv = f?.dataset.v, y = old?.scrollTop || 0, y2 = old?.querySelector('.kt-ask')?.scrollTop || 0; back?.remove(); mode_(m); back = make('kt-back', `<section class="kt-card ${cls}" role="dialog" aria-modal="true">${html}</section>`); const card = back.firstChild; if (old) card.style.animation = 'none'; layer.append(back); sheetKey = key_; card.scrollTop = y; const a = card.querySelector('.kt-ask'); if (a) a.scrollTop = y2;
    if (fk) card.querySelector(`[data-k="${fk}"]${fv ? `[data-v="${win.CSS.escape(fv)}"]` : ''}`)?.focus({ preventScroll: true }); else if (!old && !finger()) card.querySelector('[data-main]')?.focus({ preventScroll: true }); return true;
  }
  const btn = (k, label, cls = '', more = '') => `<button type="button" class="${cls}" data-k="${k}" ${more}>${label}</button>`, stars_ = n => `<span class="kt-row">${[1, 2, 3].map(i => svg(i <= n ? 'star' : 'star0')).join('')}</span>`, dishes = i => `<div class="kt-dishes">${Object.keys(SHIFTS[i].dishes).map(d => `<span>${svg(d)}${name(DISHES[d].name)}</span>`).join('')}</div>`, head = (text, pic) => `<header>${svg(pic)}<h2>${text}</h2>${btn('close', '', 'kt-shut', `aria-label="${w('close')}"`)}</header>`;

  // ---------------------------------------------------------------- before the round
  let O = null, looking = -1; // looking: a closed shift you asked about
  function sheet(o) {
    if (!o) { if (mode === 'sheet') hide(); return; } if (o !== O) looking = -1; O = o; const st_ = o.stars || {}, i = looking >= 0 ? looking : o.shift, ok = opens(i, st_), s = SHIFTS[i];
    sheet_('sheet', 'kt-sheet', head(w('title'), 'hat') + `<div class="kt-shifts">${SHIFTS.map((q, k) => { const open = opens(k, st_); return `<button type="button" data-k="shift" data-v="${k}" class="${k === i ? 'is-on ' : ''}${open ? '' : 'is-shut'}" aria-pressed="${k === i}" aria-label="${k + 1}. ${name(q.name)}"><span class="kt-pl">${svg(open ? SHOW[k] : 'lock')}</span>${stars_(st_[q.id] | 0)}</button>`; }).join('')}</div>
      <div class="kt-about">${o.note ? `<p class="kt-note" role="status">${esc(o.note)}</p>` : ''}<h3>${i + 1}. ${name(s.name)}</h3><p>${ok ? name(s.tip) : w('locked')}</p>${dishes(i)}</div>
      <div class="kt-two">${btn('friends', `${w('friends')}<small>${o.wait ? esc(w('waits', { n: o.wait.name, s: say(SHIFTS[o.wait.shift]?.name || s.name, lang) })) : w('friends2')}</small>`, 'kt-go', (ok || o.wait) && o.line !== false ? '' : 'disabled')}${btn('alone', `${w('alone')}<small>${w('alone2')}</small>`, 'kt-go is-hot', ok ? 'data-main' : 'disabled')}</div>`, JSON.stringify([o, looking]));
  }
  function lobby(o) {
    if (!o) { if (mode === 'lobby') hide(); return; } const l = o.people || [], me = l.find(q => q.me), all = l.length > 1 && l.every(q => !q.away && (q.ready || q.host)), host = l.find(q => q.host)?.name || '…', s = SHIFTS[o.shift] || SHIFTS[0], seats = Array.from({ length: Math.max(l.length, 4) }, (_, i) => l[i]);
    const row = (q, i) => (q ? `<div class="kt-line" style="--c:${colors[i]}"><i></i><b>${esc(q.me ? w('you') : q.name)}</b><small>${q.away ? w('isaway') : q.ready || q.host ? '' : w('isnot')}</small>${!q.away && (q.ready || q.host) ? svg('tick') : svg('clock')}</div>` : `<div class="kt-line is-free"><i></i><b>${w('free')}</b></div>`);
    const others = l.length < 4 ? (o.others || []) : [], ask = others.length ? others.map(q => `<div class="kt-line"><b>${esc(q.name)}</b>${q.say ? `<small>${w('a_' + q.say)}</small>` : ''}${btn('ask', q.asked ? w('asked') : w('ask'), 'kt-small' + (q.asked ? ' is-soft' : ''), `data-v="${esc(q.id)}" ${q.asked ? 'disabled' : ''}`)}</div>`).join('') : l.length < 2 ? `<p style="padding-top:9px">${w('nobody')}</p>` : '';
    sheet_('lobby', 'kt-lobby', head(w('friends'), 'hat') + `<div class="kt-turn">${o.host ? btn('shift', '', '', `data-v="${o.shift - 1}" aria-label="${o.shift}" ${o.shift > 0 ? '' : 'disabled'}`) : ''}<div><h3>${o.shift + 1}. ${name(s.name)}</h3><p>${name(s.tip)}</p></div>${o.host ? btn('shift', '', '', `data-v="${o.shift + 1}" aria-label="${o.shift + 2}" ${SHIFTS[o.shift + 1] && opens(o.shift + 1, o.stars || O?.stars || {}) ? '' : 'disabled'}`) : ''}</div>
      <div class="kt-cols"><div>${seats.map(row).join('')}</div><div class="kt-ask">${ask}</div></div><p style="text-align:center;margin-top:8px">${o.host ? (l.length > 1 ? w('waitall') : w('waitmore')) : esc(w('waithost', { n: host }))}</p>
      <div class="kt-two">${o.host ? btn('start', w('start'), 'kt-go is-hot', all ? 'data-main' : 'disabled') : btn('ready', w(me?.ready ? 'notready' : 'ready'), 'kt-go ' + (me?.ready ? 'is-soft' : 'is-hot'), `data-v="${me?.ready ? 0 : 1}" data-main`)}</div>`, JSON.stringify(o));
  }

  // ---------------------------------------------------------------- after it: the coins are counted, the stars land one by one. No minus, nobody was worse
  let ended = 0; const stopResult = () => { if (ended) { win.cancelAnimationFrame(ended); ended = 0; } };
  function result(r, o = {}) {
    const n = clamp(r.stars | 0, 0, 3), s = SHIFTS[o.shift] || SHIFTS[0], goal = s.stars[clamp((r.people?.length || 1) - 1, 0, 3)][n], fresh = n > (o.best | 0), names = o.names || [];
    const people = (r.people || []).map((q, i) => `<div class="kt-line" style="--c:${colors[i]}"><i></i>${svg(SIGN[q.word] || 'hat')}<b>${esc(i === (o.mine | 0) || !names[i] ? w('you') : names[i])}</b><span>${w(KIND[q.word] || 'w_steady')}</span></div>`).join('');
    sheet_('result', 'kt-end', `<header style="justify-content:center"><h2>${w('head' + n)}</h2></header><div class="kt-cols"><div><div class="kt-stars" role="img" aria-label="${n} / 3">${[1, 2, 3].map(() => `<span>${svg('star0')}${svg('star', 'on')}</span>`).join('')}</div><div class="kt-sum">${svg('coin')}<b>0</b></div><p>${fresh ? `<b class="kt-new">${w('newbest')}</b> ` : ''}${n < 3 && goal > r.points ? w('nextstar', { n: goal - r.points }) : ''}</p></div>
      <div>${people}<p style="margin-top:8px" data-w aria-live="polite">${servedAs = r.served === 1 ? w('served1') : w('served', { n: r.served | 0 })}</p></div></div>
      <div class="kt-two">${btn('close', w('done'), 'kt-go is-soft')}${o.next ? btn('next', w('next'), 'kt-go') : ''}${btn('again', w('again'), 'kt-go is-hot', 'data-main')}</div>`, 'result' + ++rounds);
    const num = back.querySelector('.kt-sum b'), l = [...back.querySelectorAll('.kt-stars span')], t0 = win.performance.now(), LONG = calm ? 0.01 : 1.2; let lit = 0, tick = 0;
    const run = () => { if (mode !== 'result' || dead) return; const t = (win.performance.now() - t0) / 1000 - 0.35, k = clamp(t / LONG), v = Math.round(r.points * (1 - (1 - k) ** 2)); num.textContent = v; if (k > 0 && k < 1 && t > tick) { tick = t + 0.075; tell('sound', 'tick', k); } while (lit < n && t > LONG + 0.15 + lit * 0.42) { l[lit].classList.add('is-on'); lit++; tell('sound', 'star', lit); } ended = k < 1 || lit < n ? win.requestAnimationFrame(run) : 0; }; ended = win.requestAnimationFrame(run);
  }
  let rounds = 0, servedAs = '';
  function waits(o) { const e = mode === 'result' && back.querySelector('[data-w]'); if (!e) return; const s = o ? `<b class="kt-new">${esc(w('waits', { n: o.name, s: say((SHIFTS[o.shift] || SHIFTS[0]).name, lang) }))}</b>` : servedAs; if (e.dataset.w !== s) { e.dataset.w = s; e.innerHTML = s; if (o) tell('sound', 'tap'); } }

  // ---------------------------------------------------------------- somebody asks you, while you walk about in the garden
  let asks = null;
  function asked(o) { asks?.remove(); asks = null; if (!o || dead) return; asks = ui.layer('kt-asks'); asks.innerHTML = `<div class="kt-asked" role="alertdialog">${svg('hat')}<div><b>${esc(w('asks', { n: o.name }))}</b><small>${name((SHIFTS[o.shift] || SHIFTS[0]).name)}</small></div>${btn('no', w('no'), 'is-soft')}${btn('yes', w('yes'))}</div>`; asks.onclick = e => { const k = e.target.closest?.('[data-k]')?.dataset.k; if (k) { e.stopPropagation(); tell('join', k === 'yes'); } }; }

  function click(e) {
    const b = e.target.closest?.('[data-k], .kt-x'); if (!b) { if (e.target === back && mode === 'sheet') leave(); return; } e.stopPropagation(); const k = b.dataset.k, v = b.dataset.v; if (b === cross || k === 'close') return leave(); tell('sound', 'tap');
    if (k === 'shift') { const i = +v; if (mode === 'sheet' && O && !opens(i, O.stars || {})) { looking = i; const o = O; sheet(o); } else { looking = -1; tell('shift', i); if (mode === 'sheet' && O) sheet(O); } } else if (k === 'ask') tell('ask', v); else if (k === 'ready') tell('ready', v === '1'); else if (k === 'on') shutQ(); else if (k === 'stop') { shutQ(); tell('stop'); } else tell(k);
  }
  const quiet = e => { if (mode !== 'none') e.preventDefault(); }, blur = () => free();
  layer.addEventListener('pointerdown', pointerdown); layer.addEventListener('pointermove', pointermove); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) layer.addEventListener(k, pointerup); layer.addEventListener('click', click); layer.addEventListener('contextmenu', quiet);
  for (const k of ['keydown', 'keyup']) win.addEventListener(k, key, true); win.addEventListener('blur', blur); win.addEventListener('resize', sized); doc.addEventListener('visibilitychange', blur); place();

  function hide() { stopResult(); shut(); shutQ(); mode_('none'); clearTimeout(countT); count_.hidden = true; clearDeck(); write(''); news = now = null; for (const e of pops) e.classList.remove('is-on'); S0 = L0 = null; }
  return {
    root: layer, icons, on, sheet, lobby, asked, count, update, event, read, result, waits, hide, said: n => tellAll(w('left', { n }), 'hat', 3, false), finds: () => tellAll(w('again_'), 'clock', 0.4, false), coinAt: () => (P ? [P.top[0] + 16, P.top[1] + (touch ? 34 : 45)] : [W - 60, 30]),
    get mode() { return mode; }, get screen() { return { W, H, inset: edge, touch }; }, get known() { return known; }, get aiming() { return !!aim; },
    dispose() { if (dead) return; hide(); asked(null); dead = true; for (const k of ['keydown', 'keyup']) win.removeEventListener(k, key, true); win.removeEventListener('blur', blur); win.removeEventListener('resize', sized); doc.removeEventListener('visibilitychange', blur); layer.remove(); for (const k in on) delete on[k]; },
  };
}

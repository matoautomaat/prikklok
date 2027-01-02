// BOARD GAMES at the stone tables of a park: sitting down, who you play with, the game itself, and what the others see of it. The service keeps a game between two
// players and looks at every move (rules/boards.js); the others here only hear "something changed" (games/word.js, k: 'u') with a picture of the board to look at.
//   const T = createTables(o, H, say)      T.update(dt, d)      T.offer()      T.join(door)      T.close()      T.on  the game that is open
// Another game: a view file with rules, createView, paint (what others may see), note, ahead (or null) and one line in GAMES; its table stands in PARK (kit.js).
import { PARK } from '../../places/discover.js';
import { icon } from '../../icons.js';
import { createBoard3d, EMPTY } from './board3d.js';
import { createThinker } from './think.js';
import { CSS } from './style.js';
export const GAMES = { chess: () => import('./chess.js'), four: () => import('./four.js'), cards: () => import('./cards.js'), moon: () => import('./moon.js') }, ROUND = ['cards', 'moon'], MOST = { cards: 4, moon: 5 }; // ROUND: what is played at the round table
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; }, esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), LV = ['calm', 'clever', 'strong'], FRESH = 14;

export function createTables(o, H, say) {
  const { ui, X, input, store, audio, w, save } = H.kit, root = ui.root, tables = PARK.tables.map((t, i) => ({ ...t, i, stools: PARK.stools(t), board: createBoard3d(H, o, { ...t, stools: PARK.stools(t) }) })), T3 = createThinker(), heard = new Map(); // heard: who of the others sits where
  if (!document.getElementById('bt-css')) { const s = document.createElement('style'); s.id = 'bt-css'; s.textContent = CSS; document.head.append(s); }
  const KEY = 'sky.tables.' + (save?.who || 'me'), old = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }, keep = (g, v) => { const k = old(); if (v) k[g] = v; else delete k[g]; try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* full or private */ } };
  let cur = null, layer = null, V = null, door = null, hush = null, T = 0, lions = [], dead = false, blink = 0;

  // ---------------------------------------------------------------- the others
  function hear(P, m) { if (m?.k !== 'u') return; if (m.o === 3) { heard.delete(P.id); } else heard.set(P.id, { ...m, name: P.name || '…', at: T }); if (cur?.mode === 'net' && m.id === cur.id && (m.n !== cur.S?.n || m.o === 3 || !cur.S)) look(.05); else if (cur?.mode === 'net' && m.id !== cur.id && cur.o && m.o === 1 && m.s === cur.t.i) look(.05); if (cur?.mode === 'watch' && cur.pid === P.id) seen(m); }
  const join = d => { hush?.(); hush = null; door = d; heard.clear(); if (d) hush = d.hear(hear); };
  const folk = i => [...heard].map(([pid, m]) => ({ pid, ...m })).filter(m => m.s === i && T - m.at < FRESH && (!door?.list || door.list().some(q => q.id === m.pid)));
  function tell() { if (!door || !cur || cur.mode === 'ask' || cur.mode === 'watch') return; cur.told = T; const S = cur.S; door.send({ k: 'u', id: cur.id || 'nobodyxx', g: cur.g, s: cur.t.i, c: cur.c, i: cur.me ?? -1, n: S?.n ?? 0, o: cur.mode === 'solo' ? 2 : S ? 0 : 1, b: S ? cur.M.paint(S) : '' }); }
  const flip = (g, me, c) => g !== 'four' && me >= 0 && (me ^ c) === 1, turned = m => flip(m.g, m.i, m.c), sizeOf = (g, b) => (MOST[g] ? Math.min(5, +b?.[0] || 2) : 2), lionName = k => say('lion' + k);
  const lionAt = i => lionName((i + 4) % 5); // named after its seat: the same for everybody, and it stays when somebody else leaves
  // who sits where, for every player of the game: on which stool, and whether it is one of the stone lions. l: what the others told, mine: my own game
  function seats(t, l, mine) {
    const n = mine ? (MOST[cur.g] && cur.S?.c) || 2 : sizeOf(l[0]?.g, l.find(m => m.b)?.b), id = mine ? cur.id : l[0]?.id, r = Array.from({ length: n }, () => null), used = new Set(); if (mine && cur.me >= 0) { r[cur.me] = { c: cur.c, me: true }; used.add(cur.c); }
    for (const m of l) { used.add(m.c); if (m.id === id && m.i >= 0 && m.i < n && !r[m.i]) r[m.i] = { c: m.c, name: m.name }; } const free = t.stools.map((_, i) => i).filter(i => !used.has(i)), wide = free.length > 2 && n > 2; // the lions: on what is free
    for (let i = 0; i < n; i++) if (!r[i]) { const lion = mine ? cur.mode === 'solo' || cur.seats?.[i]?.bot !== undefined : l.some(m => m.o === 2) || n > 2, c = free.splice(wide && i % 2 ? free.length - 1 : 0, 1)[0] ?? -1; r[i] = { c, lion, name: lion ? lionAt(i) : '' }; } return r;
  } // white sits on the second stool

  // ---------------------------------------------------------------- sitting down
  const view = t => { const orbit = { x: 0, y: 0, z: 0, yaw: 0, pitch: .44, dist: 4.1, fov: 40, side: 0, up: 0, look: 0, shift: 0, gaze: 0, room: 0 }; return { ease: 5, turn() {}, get orbit() { // the board lies over one side of the picture: the table comes in the middle of what is left
    const a = H.at(o, t.x, .9, t.z), W = root.clientWidth || 844, h = root.clientHeight || 390, up = h > W, half = Math.tan(20 * Math.PI / 180), s = Math.min(h - 8, W * .56); orbit.x = a[0]; orbit.y = a[1]; orbit.z = a[2]; orbit.yaw = o.yaw + Math.PI + (t.g === 'round' ? 0 : t.g === 'four' ? -.95 : t.x < 0 ? -.12 : .12); /* the rack stands up: seen from the first stool, where no tree is in the way */ orbit.dist = up ? 7.4 : 4.1; orbit.side = up ? 0 : s / h * half * orbit.dist; orbit.shift = up ? (t.g === 'round' ? .25 : .31) : 0; return orbit; } }; };
  const sit = (t, c) => { const q = t.stools[c]; H.sit(o, { x: q.x, y: .48, z: q.z, yaw: q.yaw, view: view(t), hold: true }); };
  async function sheet(t, c, more = {}) { // the layer, and the game behind it
    cur = { t, c, mode: 'ask', g: t.g === 'round' ? null : t.g, many: 3, S: null, M: null, l: [], ...more }; const mine = cur; root.classList.add('is-quiet'); input?.surface?.('modal'); layer = ui.layer('bt'); layer.innerHTML = `<div class="bt-side"><div class="bt-who"></div><div class="bt-note"></div></div><div class="bt-board" hidden></div><div class="bt-foot"><button data-out aria-label="${say('leave')}">${icon('back')}</button><button data-draw hidden>${say('draw')}</button></div>`; layer.addEventListener('click', click); addEventListener('keydown', esc_, true); audio?.play?.('pick');
    return cur.g ? bring() : true;
  }
  async function bring() { // the game behind it
    const mine = cur; layer.dataset.g = cur.g; try { const M = await GAMES[cur.g](); if (cur !== mine) return false; cur.M = M; V?.stop(); V = M.createView(layer.querySelector('.bt-board'), { say, act }); return true; } catch (e) { console.warn('sky: no board', e); if (cur === mine) { ui.say(say('failed')); close(); } return false; }
  }
  const esc_ = e => { if (e.code === 'Escape' && layer) { e.preventDefault(); e.stopPropagation(); close(); } };
  function close() { // getting up: a game against the computer stays as it is, a friend is told
    if (!cur) return; const c = cur; const d = door, bye = c.mode !== 'ask' && c.mode !== 'watch' && { k: 'u', id: c.id || 'nobodyxx', g: c.g || 'chess', s: c.t.i, c: c.c, i: c.me ?? -1, n: c.S?.n ?? 0, o: 3, b: '' }, gone = () => { if (bye) d?.send(bye); }; if (c.mode === 'net' && c.id && !c.o) store.do('board', { do: 'leave', id: c.id }).then(gone, gone); /* first the service, then the word: who hears it looks there at once */ else gone(); cur = null; V?.stop(); V = null; removeEventListener('keydown', esc_, true); layer?.remove(); layer = null; root.classList.remove('is-quiet'); input?.surface?.(); audio?.play?.('fold'); if (c.mode !== 'watch') H.up(o);
  }
  const click = e => { const q = k => e.target.closest(`[data-${k}]`); if (q('out')) close(); else if (q('game')) choose(q('game').dataset.game); else if (q('many')) { cur.many = +q('many').dataset.many; menu(); } else if (q('go')) begin(); else if (q('lv')) solo(+q('lv').dataset.lv); else if (q('friend')) open(); else if (q('resume')) solo(null, old()[cur.g]); else if (q('draw')) act(cur.M.DRAW); else if (q('again')) again(); };
  function card(html, more = '') { layer?.querySelector('.bt-card')?.remove(); if (html) layer.append(el('bt-card' + more, html)); }

  async function play(t, c) { sit(t, c); if (!await sheet(t, c)) return; if (cur.g || ROUND.length > 1) menu(); else if (!await choose(ROUND[0])) return; const mine = cur; if (store.state?.started) store.do('board', { do: 'look' }).then(r => { const q = r.table; if (cur === mine && cur.mode === 'ask' && q && (t.g === 'round' ? MOST[q.g] : q.g === t.g) && !q.open && !q.o && q.me >= 0) { if (q.g !== cur.g) { cur.g = q.g; bring().then(ok => { if (ok && cur === mine) net(q); }); } else net(q); } }, () => {}); } // a game you were still in goes on
  function menu() {
    cur.mode = 'ask'; if (!cur.g) return card(`<h2>${say('round')}</h2>${ROUND.map(g => `<button class="is-wide is-game" data-game="${g}"><b>${say(g)}</b><small>${say(g + 'tip')}</small></button>`).join('')}`);
    const k = old()[cur.g], top = MOST[cur.g]; card(`<h2>${say(cur.g)}</h2><p>${say(top ? cur.g + 'tip' : 'who')}</p>${top ? `<p class="is-ask">${say('howmany')}</p><div class="bt-row is-many">${Array.from({ length: top - 1 }, (_, i) => `<button class="${cur.many === i + 2 ? '' : 'is-soft'}" data-many="${i + 2}">${i + 2}</button>`).join('')}</div>` : ''}${k ? `<button class="is-wide" data-resume>${say('resume')}</button>` : ''}<p class="is-ask">${say(top ? 'lions' : 'withpebble')}</p><div class="bt-row">${LV.map((n, i) => `<button data-lv="${i}">${say(n)}</button>`).join('')}</div>${door ? `<button class="is-wide" data-friend>${icon('friend')}${say('friend')}</button>` : `<p>${say('alone')}</p>`}`);
  }

  // ---------------------------------------------------------------- against the computer
  async function solo(lv, was) {
    const mine = cur, G = cur.M.rules; if (cur.busy) return; cur.busy = true; card(''); let q = was?.q, l = was?.l || []; if (!q) { try { q = (await store.do('board', { do: 'solo', g: cur.g, lv, n: size() })).solo; } catch { q = { id: null, lv, n: size(), seed: Math.floor(Math.random() * 4294967296), me: size() > 2 || Math.random() < .5 ? 0 : 1 }; } } // without a line you can play too, only the experience stays away
    if (cur !== mine) return; let S = G.start(q.seed, q.n); for (const m of l) if (!G.play(S, G.turnOf(S), m)) { S = G.start(q.seed, q.n); l = []; break; } Object.assign(cur, { mode: 'solo', busy: false, q, id: q.id, me: q.me, S, l: l.slice(), o: null, names: i => (i === q.me ? say('you') : (MOST[cur.g] ? lionAt(i) : lionName(0))) }); show(); tell(); robot();
  }
  const size = () => (MOST[cur.g] ? cur.many : 2);
  async function choose(g) { if (!ROUND.includes(g)) return false; const mine = cur; cur.g = g; if (!await bring() || cur !== mine) return false; menu(); return true; }
  async function robot() { const c = cur, G = c.M.rules; while (cur === c && !c.S.o && G.turnOf(c.S) !== c.me) { const s = G.turnOf(c.S), t0 = performance.now(), n = c.S.n; let m; try { m = await T3.ask(c.g, structuredClone(c.S), s, c.q.lv, c.q.seed); } catch { return; } await new Promise(r => setTimeout(r, Math.max(0, 650 + (n * 137) % 450 - (performance.now() - t0)))); if (cur !== c || c.S.n !== n) return; if (!G.play(c.S, s, m)) return; c.l.push(m); moved(); } }
  function moved() { audio?.play?.('tap'); input?.tick?.(8); if (cur.mode === 'solo') { keep(cur.g, cur.S.o ? null : { q: cur.q, l: cur.l }); if (cur.S.o) settle(); } show(); tell(); }
  function settle() { const c = cur; c.o = c.S.o; if (c.q.id) store.do('board', { do: 'done', id: c.q.id, l: c.l }).then(r => { if (r.heroXP && cur === c) { c.xp = r.heroXP; end(); } }, () => {}); }

  // ---------------------------------------------------------------- with a friend
  async function open() { const mine = cur; if (cur.busy) return; cur.busy = true; try { const r = await store.do('board', { do: 'open', g: cur.g, n: size() }); if (cur === mine) net(r.table); } catch (e) { if (cur === mine) word(say(e?.code === 'refused' ? 'notyet' : 'noline')); } finally { mine.busy = false; } } // refused: the service has no place for shared tables yet (supabase/echo3.sql)
  async function take(t, c, m) { sit(t, c); if (!await sheet(t, c, { g: m.g })) return; const mine = cur; try { const r = await store.do('board', { do: 'join', id: m.id }); if (cur === mine) net(r.table); } catch (e) { if (cur === mine) { ui.say(say(e?.code === 'network' ? 'noline' : 'late')); close(); } } }
  async function begin() { const c = cur; if (c.busy || c.mode !== 'net') return; c.busy = true; try { const r = await store.do('board', { do: 'go', id: c.id }); if (cur === c) net(r.table); } catch { if (cur === c) word(say('noline')); } finally { c.busy = false; } }
  const other = () => { const f = folk(cur.t.i).find(m => m.id === cur.id || m.id === cur.was); if (f) cur.pal = f.name; return cur.pal || say('friend'); };
  function net(q, r = {}) { // how the service says it stands
    const c = cur; if (!c) return; const fresh = c.mode !== 'net' || c.id !== q.id, n = c.S?.n; if (fresh) { c.was = c.id; c.o = null; c.xp = 0; } Object.assign(c, { mode: 'net', id: q.id, me: q.me, next: q.next, seats: q.seats, want: q.want, names: i => { if (i === q.me) return say('you'); if (!MOST[q.g]) return other(); const s = seats(c.t, folk(c.t.i), true)[i]; return s?.name || say('friend'); } }); if (q.s && (fresh || !c.sent || q.n >= c.sent)) { c.S = q.s; if (q.n >= (c.sent || 0)) c.sent = 0; } else if (!q.s) c.S = null; c.look = T + 15;
    if (r.heroXP) c.xp = r.heroXP; if (q.o && !c.o) { c.o = q.o; } if (fresh || n !== c.S?.n) { if (!fresh && n !== undefined) audio?.play?.('tap'); tell(); } show();
  }
  const look = s => { if (cur) cur.look = Math.min(cur.look ?? 1e9, T + s); };
  async function peek() { const c = cur; c.look = T + 15; if (c.asks) return; c.asks = true; try { const r = await store.do('board', { do: 'look', id: c.id }); c.bad = false; if (cur === c && c.mode === 'net') { if (!r.table) { ui.say(say('gone')); close(); } else if (!c.sent || r.table.n >= c.sent) net(r.table, r); } } catch { c.bad = true; if (cur === c) { word(say('noline')); c.look = T + 5; } } finally { c.asks = false; } }
  async function act(m) {
    const c = cur, G = c?.M.rules; if (!c || c.o || c.S?.o) return; if (c.mode === 'solo') { if (!G.play(c.S, c.me, m)) return; c.l.push(m); moved(); return void robot(); }
    if (c.mode !== 'net' || c.sent) return; const n = c.S.n, a = c.M.ahead?.(c.S, c.me, m); if (a) { c.S = a; audio?.play?.('tap'); } c.sent = n + 1; show();
    for (let i = 0; cur === c && c.sent; i++) { try { const r = await store.do('board', { do: 'move', id: c.id, n, m }); c.sent = 0; if (cur === c) { net(r.table, r); tell(); } } catch (e) { if (cur !== c) return; word(say('noline')); if (e?.code !== 'network' && i > 1) { c.sent = 0; look(0); return; } await new Promise(r => setTimeout(r, 2500)); } } // the same move with the same number: twice does nothing
  }
  async function again() { const c = cur; if (c.mode === 'solo') { c.S = null; return solo(c.q.lv); } if (c.busy) return; c.busy = true; try { const r = await store.do('board', { do: 'again', id: c.id }); if (cur === c) { card(''); net(r.table); } } catch { if (cur === c) word(say('noline')); } finally { c.busy = false; } }

  // ---------------------------------------------------------------- looking on
  async function watch(t, m) { if (!await sheet(t, -1, { pid: m.pid, g: m.g, mode: 'watch' /* from the first moment: who watches does not sit */, pal: m.name })) return; seen(heard.get(m.pid)); }
  function seen(m) { if (!m || !cur?.M) return; const S = cur.M.unpaint?.(m.b, m); if (S) { cur.S = S; cur.me = m.i; cur.id = m.id; cur.names = i => (MOST[m.g] ? seats(cur.t, folk(cur.t.i))[i]?.name || say('friend') : i === m.i ? cur.pal : m.o === 2 ? say('pebble') : folk(cur.t.i).find(q => q.id === m.id && q.pid !== cur.pid)?.name || say('friend')); show(); } }

  // ---------------------------------------------------------------- what you see
  const word = s => { const e = layer?.querySelector('.bt-note'); if (e) e.textContent = s; };
  function show() {
    if (!layer || !cur?.M) return; const c = cur, G = c.M.rules, S = c.S && c.M.HIDDEN ? G.seen(c.S, c.mode === 'watch' ? -1 : c.me) : c.S, b = layer.querySelector('.bt-board'), who = layer.querySelector('.bt-who'); b.hidden = !S; layer.querySelector('[data-draw]').hidden = !S || !!S.o || !!c.o || c.mode === 'watch' || !c.M.DRAW || S.n < 8 && S.d !== 1 - c.me || S.d === c.me;
    if (!S) { who.innerHTML = ''; word(''); card(c.mode === 'net' ? `<h2>${say(c.g)}</h2><p>${MOST[c.g] ? say('waitmore', { n: c.seats.length, m: c.want }) : say('waiting')}</p>${MOST[c.g] ? `<button class="is-wide" data-go>${say('begin')}</button>` : ''}` : ''); return; }
    const turn = G.turnOf(S), done = S.o || c.o; if (!done) card(''); who.innerHTML = (MOST[c.g] ? Array.from({ length: S.c }, (_, i) => (Math.max(0, c.me) + i) % S.c) : [c.me, 1 - c.me]).map(i => `<i class="${!done && turn === i ? 'is-on' : ''}"><u style="background:${c.M.COLOR?.[i] || (i ? '#1f5a55' : '#fffaf0')}"></u>${esc(c.names(i))}${c.M.chip?.(S, i) || ''}</i>`).join('');
    layer.querySelector('[data-draw]').textContent = say(S.d === 1 - c.me ? 'take' : 'draw'); word(done ? '' : S.d === 1 - c.me ? say('offered', { n: c.names(1 - c.me) }) : S.d === c.me ? say('asked') : c.M.note(S, c.mode === 'watch' ? -1 : c.me, say, c.names) || (turn === c.me && c.mode !== 'watch' ? say('yours') : c.mode === 'watch' ? '' : say('theirs', { n: c.names(turn) })));
    V.show(S, c.me, { mine: c.mode !== 'watch' && turn === c.me && !done && !c.sent, names: c.names }); if (done) { if (!c.ended) { c.ended = T + 1.1; if (c.mode !== 'watch' && done.win === c.me) audio?.play?.('win'); } } else c.ended = 0;
  }
  function end() { // the result, a moment later: first you see the last move
    const c = cur, d = c.o || c.S?.o; if (!d || !layer) return; const n = c.names(1 - c.me), head = ['left', 'away', 'stuck'].includes(d.why) ? say('over') : d.why === 'riddle' ? say('nobody') : d.win < 0 ? say('even') : d.win === c.me && c.mode !== 'watch' ? say('won') : say('lost', { n: c.names(d.win) }); c.shown = true;
    card(`<h2>${esc(head)}</h2><p>${esc(say(d.why === 'four' ? 'four4' : d.why, { n }))}${c.S && c.M.told && d === c.S.o ? ' ' + esc(c.M.told(c.M.rules.seen(c.S, c.me), say)) : ''}</p>${c.xp ? `<strong>${say('xp', { n: c.xp })}</strong>` : ''}${c.next && !c.o?.quiet ? `<p>${esc(say('wantsagain', { n }))}</p>` : ''}${c.mode === 'watch' ? '' : `<div class="bt-row"><button data-again>${say('again')}</button><button class="is-soft" data-out>${say('leave')}</button></div>`}`, ' is-result');
  }

  return {
    join, close, act, get on() { return cur ? cur.g : null; }, get cur() { return cur; }, get heard() { return heard; }, tables,
    offer() {
      if (cur) return null; let best = null; const take_ = q => { if (q && (!best || q.d < best.d)) best = q; };
      for (const t of tables) { const l = folk(t.i), open_ = l.find(m => m.o === 1), name = say(l[0]?.g || t.g); t.stools.forEach((s, c) => { if (l.some(m => m.c === c)) return; if (!l.length) take_(H.spot(o, s.x, .8, s.z, 1.35, { id: t.g + c, icon: 'sit', label: 'sit', use: () => play(t, c) })); else if (open_) { const q = H.spot(o, s.x, .8, s.z, 1.7, { id: t.g + c, icon: 'sit', label: 'sit', use: () => take(t, c, open_) }); if (q) take_({ ...q, label: say('join', { n: open_.name }) }); } }); if (l.length && !open_) { const q = H.spot(o, t.x, .8, t.z, t.g === 'round' ? 3.6 : 3.1, { id: t.g + 'w', icon: 'look', label: 'look', use: () => watch(t, l[0]) }); if (q) take_({ ...q, label: say('watch') }); } if (best && !best.name) best.name = name; }
      return best;
    },
    update(dt, d) {
      T += dt; if (cur && cur.mode !== 'watch' && !H.held(o)) close(); if (cur?.mode === 'watch' && H.flat(o, cur.t.x, cur.t.z) > 7) close();
      if (cur) { if (cur.ended && T > cur.ended && !cur.shown) end(); if (!cur.ended) cur.shown = false; if (cur.mode === 'net') { if (T > (cur.look ?? 0) && !cur.sent) peek(); } if (T - (cur.told || 0) > 4.5) tell(); if (cur.mode === 'watch' && T - (heard.get(cur.pid)?.at ?? -99) > FRESH) close(); }
      const near = H.low ? 17 : 34, guests = []; for (const t of tables) {
        if (d < near + 6 && H.seen(o)) {
          const l = folk(t.i), mine = cur?.t === t && cur.mode !== 'watch' && !!cur.S, f = mine ? null : l.find(m => m.b), g = mine ? cur.g : f ? f.g : t.g, who = mine || f ? seats(t, l, mine) : []; // the lions sit on the stools of whoever is played by the computer
          t.board.show(g, mine ? cur.M.paint(cur.S) : f ? f.b : EMPTY[g] || '', mine ? flip(g, cur.me, cur.c) : f ? turned(f) : false, who.map(q => q.c)); who.forEach((q, i) => { if (q.lion && q.c >= 0) guests.push({ t, c: q.c, on: mine && cur.M.rules.turnOf(cur.S) === i }); });
        } t.board.visible = d < near && H.seen(o);
      }
      if (d < 40) blink += dt; while (lions.length < Math.min(5, guests.length)) lions.push(H.make(o, 'd_pebble', 0, 0, 0));
      lions.forEach((lion, k) => { const p = d < 40 && guests[k]; lion.visible = !!p; if (!p) return; const s = p.t.stools[p.c], a = H.at(o, s.x, .47, s.z), b = blink + k * 1.7; lion.position.set(a[0], a[1] + (p.on ? Math.abs(Math.sin(b * 2.6)) * .012 : 0), a[2]); lion.rotation.set(p.on ? .07 + Math.sin(b * 1.3) * .05 : .02, o.yaw + s.yaw, p.on ? Math.sin(b * .9) * .05 : 0, 'YXZ'); lion.scale.setScalar(o.size * (1 - .06 * (k % 3))); lion.updateMatrix(); lion.updateMatrixWorld(true); });
    },
    dispose() { dead = true; close(); join(null); T3.stop(); },
  };
}

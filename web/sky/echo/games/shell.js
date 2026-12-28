// SMALL GAMES: the one shell round all of them. The picture changes to the game at once; Out and Again are one tap; a friend who is here can be asked along;
// without anybody it plays against a simple opponent. It gives nothing but your own best and, in the park, the stamp of that place.
//   const G = createShell(X, { door(), stamp(gate) })     G.open({ game, v, gate })   G.update(dt)   G.paint() -> true: the world is not drawn   G.on   G.stop()
import { icon } from '../../icons.js';
import { CSS } from './style.js';
import { GAMES, NAMES, say as words } from './list.js';
import { PARTY } from '../party/list.js';
import { createRoom, SEATS } from './room.js';
import { createTable, THINK } from './table.js';
import { createNotes } from './sound.js';
import { scene } from './low.js';
import * as memory from './rules/memory.js';
import * as four from './rules/four.js';
import * as cards from './rules/cards.js';

const RULES = { memory, four, cards }, esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
export function createShell(X, { door = () => null, stamp = () => false, moved = () => {} } = {}) {
  const { ui, w, me } = X, say = words(X.lang), zh = X.lang === 'zh', gameName = g => say(GAMES[g].name), notes = createNotes(X), common = () => X.store?.now?.() ?? Date.now(), plain = scene('#1d5257');
  if (!document.getElementById('gm-css')) { const s = document.createElement('style'); s.id = 'gm-css'; s.textContent = CSS; document.head.append(s); }
  // your own bests stay on this phone, beside the saved game and not in it
  const KEY = 'sky.games.' + (X.save?.who || 'me'); let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* begin afresh */ } if (typeof kept !== 'object' || Array.isArray(kept)) kept = {}; const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* full or private */ } };
  let on = null, layer = null, top, body, tip, view = null, table = null, round = null, ended = 0, sheet = null, chip = null, room = null, roomDoor = null, dead = false, tipT = 0, wait = null; const other = (i, bots) => say(NAMES[bots % 3]);

  // ---------------------------------------------------------------- friends
  function rooms() { // the door is there while "playing together" is on and somebody can hear us
    const d = door(); if (d === roomDoor) return room; room?.close(); room = null; roomDoor = d; if (!d) return null;
    room = createRoom({ door: d, now: common, mine: g => !!RULES[g] && !PARTY[g], on: { asked, free: () => !!ended, gone: id => { if (chip?.id === id) drop(); }, no: () => menu(), late: () => { note(say('late')); if (wait) { wait = null; close(); } menu(); }, go: m => { wait = null; drop(); if (sheet) shut(); open({ game: m.g, v: m.v, gate: on?.game === m.g && on.v === m.v ? on.gate : null }, m); }, word } }); return room;
  }
  const drop = () => { chip?.e.remove(); chip = null; };
  function asked(o) { drop(); const e = el('gm-chip', `<span>${esc(say('asks', { n: o.name || '…', g: gameName(o.g) }))}</span><button data-yes>${say('join')}</button><button class="is-soft" data-no aria-label="${say('no')}">${icon('close')}</button>`), host = layer || ui.layer('gm-asks'); if (!layer) host.style.zIndex = 20; host.append(e); chip = { id: o.id, e: layer ? e : host }; X.audio?.play?.('pick'); e.onclick = q => { if (q.target.closest('[data-yes]')) { drop(); if (room.yes(o)) { if (!layer) make(o.g); wait = o; note(say('wait')); } else note(say('late')); } else if (q.target.closest('[data-no]')) { drop(); room.no(o); } }; }
  function word(seat, m) {
    if (!round || round.solo) return; const q = round.seats[seat]; if (m.k === 'x') { if (!q.gone) { q.gone = true; table?.left(seat); if (!ended) note(say('left', { n: q.name })); } return; }
    if (m.k === 'l' && table) { if (table.heard(seat, m.n, m.l)) show(); }
  }
  const note = s => { if (!tip) return void ui.say(s, { ms: 2600 }); tip.textContent = s; tip.classList.remove('is-off'); tipT = 3; };

  // ---------------------------------------------------------------- the picture
  function make(g) {
    if (!layer) { X.root.classList.add('is-quiet'); X.input?.surface?.('modal'); layer = ui.layer('gm'); layer.innerHTML = `<div class="gm-body"></div><div class="gm-top"><button data-out aria-label="${say('out')}">${icon('back')}</button><div class="gm-mid"></div><button data-friends aria-label="${say('invite')}">${icon('person')}${say('invite')}</button></div><div class="gm-tip is-off"></div>`; [body, top, tip] = ['body', 'mid', 'tip'].map(k => layer.querySelector('.gm-' + k)); layer.addEventListener('click', click); addEventListener('keydown', esc_, true); moved(true); }
    on ||= { game: g, v: 0 };
  }
  const esc_ = e => { if (e.code !== 'Escape' || !layer) return; e.preventDefault(); e.stopPropagation(); if (sheet && !sheet.end) shut(); else close(); };
  const click = e => { const q = k => e.target.closest(`[data-${k}]`); if (q('out')) close(); else if (q('again')) again(); else if (q('friends')) menu(true); else if (q('shut')) shut(); else if (q('ask')) { const id = q('ask').dataset.ask; if (rooms()?.ask(id, on.game, on.v)) X.audio?.play?.('pick'); menu(); } };
  async function open(spot, go = null) {
    if (dead || !RULES[spot.game]) return; make(spot.game); on = { game: spot.game, v: spot.v || 0, gate: spot.gate || null }; const mine = on; shut(); layer.classList.add('is-flat');
    view?.stop(); view = table = round = null; body.innerHTML = ''; top.innerHTML = `<b>${gameName(on.game)}</b>`;
    try { const M = await import('./board.js'); if (dead || on !== mine || !layer) return; view = M.createBoard(on.game, body, { X, say, notes, act: m => { if (table?.act(m)) show(); } }); } catch (e) { console.warn('sky: no game', e); ui.say(say('failed')); close(); return; }
    begin(go);
  }
  function begin(go) {
    ended = 0; shut(); const g = on.game, me_ = { name: say('you'), me: true }; let seats, mine = 0, seed;
    if (go) { seats = go.ids.map((id, i) => (i === go.mine ? me_ : { id, name: go.names[i] || '…' })); mine = go.mine; seed = go.seed; } else { seats = [me_]; seed = Math.floor(Math.random() * 4294967295); } const full = { memory: 2, four: 2, cards: 3 }[g]; let bots = 0; if (!go || g === 'cards') while (seats.length < full) seats.push({ bot: true, name: other(seats.length, bots++) });
    round = { seed, seats, mine, solo: !go };
    table = createTable({ rules: RULES[g], seed, seats, mine, now: common, think: THINK[g], send: go ? (n, l) => room?.send({ k: 'l', n, l }) : null }); show();
    tip.textContent = say(GAMES[g].tip); tip.classList.remove('is-off'); tipT = 5; notes.tick();
  }
  function again() { X.audio?.play?.('tap'); if (round && !round.solo) { const l = round.seats.filter(q => q.id && !q.gone).map(q => q.id); room?.leave(); const R = rooms(); let n = 0; for (const id of l) if (R?.people().some(p => p.id === id) && R.ask(id, on.game, on.v)) n++; if (n) { note(say('asked')); } } begin(null); } // with friends: they are asked again, and until they say yes you play on by yourself
  function heads() {
    const s = table.state, k = on.game === 'cards' ? i => s.hands[i].length : i => s.score[i], who = s.turn === table.mine ? say('yourturn') : say('turn', { n: table.seats[s.turn].name });
    top.innerHTML = `<b>${esc(s.over ? gameName(on.game) : who)}</b><div class="gm-seats">${table.seats.map((q, i) => `<i class="${!s.over && i === s.turn ? 'is-on' : ''}">${on.game === 'four' ? (i === table.mine ? '☀ ' : '☾ ') : ''}${esc(q.name)}${on.game === 'four' ? '' : ` <strong>${k(i)}</strong>`}</i>`).join('')}</div>`;
  }
  function show() { view.draw(table); heads(); if (table.state.over && !ended) ended = 0.001; }

  // ---------------------------------------------------------------- the end of a round, and asking somebody
  const shut = () => { sheet?.remove(); sheet = null; };
  function finish() {
    const g = on.game, id = g + '.' + on.v; const first = !round.booked; round.booked = true;
    const b = RULES[g].best(table.state); if (first && b === table.mine) { kept[id] = (kept[id] || 0) + 1; keep(); } const head = b < 0 ? say('draw') : b === table.mine ? say('won') : say('lost', { n: table.seats[b].name }); let line = g === 'memory' ? table.state.score.join(' : ') : zh ? `赢过 ${kept[id] || 0} 次` : `Your wins: ${kept[id] || 0}`; if (first && b === table.mine) notes.win();
    if (first && on.gate && stamp(on.gate)) line += `<br>${say('stamp')}`; const many = rooms()?.people().length; shut(); sheet = el('gm-end', `<div><h2>${esc(head)}</h2><p>${line}</p><div class="gm-two"><button data-again>${icon('again')}${say('again')}</button><button class="is-soft" data-out>${say('out')}</button></div>${many ? `<button class="gm-more" data-friends>${icon('person')}${say('invite')}</button>` : ''}</div>`); sheet.end = true; layer.append(sheet);
  }
  function menu(first = false) { // who is here now
    if (!layer || !first && !sheet?.ask) return; const R = rooms(), l = R?.people() || [], busy = R?.waiting || [], was = sheet?.end || sheet?.back; shut(); sheet = el('gm-ask', `<div><h2>${say('invite')}</h2>${l.length ? l.slice(0, 6).map(p => `<button data-ask="${esc(p.id)}" ${busy.includes(p.id) || busy.length + 1 >= SEATS[on.game] ? 'disabled' : ''}>${esc(p.name)}${busy.includes(p.id) ? ' · ' + say('asked') : ''}</button>`).join('') : `<p>${say('nobody')}</p>`}<button class="is-soft" data-back>${icon('back')}</button></div>`); sheet.ask = true; sheet.back = was; layer.append(sheet); sheet.onclick = e => { if (e.target === sheet || e.target.closest('[data-back]')) { const b = sheet.back; shut(); if (b && round) finish(); } };
  }
  function close() { if (!layer) return; room?.leave(); drop(); shut(); view?.stop(); view = table = round = null; wait = null; removeEventListener('keydown', esc_, true); layer.remove(); layer = tip = null; on = null; ended = 0; X.root.classList.remove('is-quiet'); X.input?.surface?.(); X.audio?.play?.('fold'); moved(false); }

  function update(dt) {
    rooms()?.tick(); if (!layer) return; if ((tipT -= dt) < 0) tip.classList.add('is-off'); const btn = layer.querySelector('[data-friends]'), some = !!room?.people().length; if (btn && !btn.closest('.gm-end')) btn.style.visibility = some ? '' : 'hidden'; if (!view || !table) return;
    if ((view.free() || table.seats[table.state.turn]?.me) && table.tick()) show();
    if (ended && !sheet) { ended += dt; if (ended > (table.state.line ? 2.6 : 1.2)) finish(); /* four in a row: first see the row */ }
  }
  function paint() { // instead of the world: one quiet colour behind the cards
    if (!layer || X.faces?.busy) return false; /* a portrait still to be painted needs the world's own picture */ w.renderer.setRenderTarget(null); w.renderer.render(plain, w.camera); return true;
  }
  return { open, update, paint, pose() {}, stop: close, get on() { return on && layer ? on.game : null; }, get view() { return view; }, get table() { return table; }, get round() { return round; }, get room() { return room; }, get best() { return kept; }, dispose() { dead = true; close(); room?.close(); room = null; drop(); } };
}

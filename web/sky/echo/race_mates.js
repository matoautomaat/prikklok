// WOLKENTUIN, the sky castle: the race to the top WITH A FRIEND. At the gong you ask somebody who is in this land now; both stand at the foot, hear the same
// 3-2-1 and climb. You see each other (a light figure when he is far), who is first, and how far everybody is. Nobody can push anybody. A fall is the
// one of the climb alone: all the way down, and climb again (race_way.js); everybody sees it on the little road, and that is when you pass him. At the gate: the winner in the middle, both on the picture, and Again. Asking and the clock are those of the small
// games (games/room.js), the times go over the door of race.js. All of it is only shown and nothing of it is kept: no prize hangs on it, and your best time is that of the climb alone.
//   const M = createMates(X, { R, S, time })      R: the race (race.js)    S: where (race_look.js placeOf)    time(s): how a time is written
//     M.join(door)  friends.js      M.update(dt)    M.busy  you stand still for the winner    M.view  the lens    M.open  something of ours is on the screen
//     M.over()  you are there       M.told()  somebody is there, or stopped      M.stopped()   M.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createRoom } from './games/room.js';
import { createWay, placeOf } from './race_way.js';
import { icon } from '../icons.js';

const { sin, cos, max, min, exp, hypot, atan2, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2));
export const GAME = 'climb', SCENE = 4.2, SILENT = 9000, TELL = 500, KEEP = 2000, LIGHT = 26, SHOWN = 1700, SLEPT = 2000; // s that the winner stands there; ms without a word: he is gone; ms between two words when you move, and when you do not; m from where a friend is a light; ms that a dot shows a fall at least; ms without a picture: my own phone slept
const TEXTS = {
  'rm.with': ['Race a friend', '和朋友比赛'], 'rm.who': ['Who climbs along?', '和谁一起爬？'], 'rm.none': ['Nobody else is here now', '现在这里没有别人'], 'rm.asked': ['asked…', '已邀请…'], 'rm.ask': ['{n} asks: race to the castle?', '{n}：比赛爬上城堡吗？'], 'rm.join': ['Race', '比赛'], 'rm.no': ['Not now', '先不了'],
  'rm.wait': ['It begins in a moment', '马上开始'], 'rm.late': ['No answer this time', '这次没有回应'], 'rm.nope': ['{n} cannot come now', '{n}现在不方便'], 'rm.win': ['You win!', '你赢了！'], 'rm.wins': ['{n} wins!', '{n}赢了！'], 'rm.both': ['Together at the top!', '同时到顶！'], 'rm.first': ['First to the top!', '第一个到顶！'],
  'rm.again': ['Again', '再来'], 'rm.out': ['Done', '结束'], 'rm.more': ['{n} wants to go again', '{n}想再来一次'], 'rm.left': ['{n} stopped. You can climb on', '{n}停下了，你可以继续爬'], 'rm.you': ['You', '你'], 'rm.gone': ['stopped', '停下了'], 'rm.place': ['Place {a} of {b}', '第{a}名，共{b}人'],
};
const CSS = `.sky.is-racing .rt-grow{top:calc(var(--t) + 78px);left:50%;right:auto;transform:translateX(-50%)}/* your points: under the clock and the road, not on them */.rm{color:var(--ivory)}.rm>*{position:absolute;left:50%;transform:translateX(-50%)}.rm [hidden]{display:none!important}.is-quiet .rm,.sky:not([data-view=play]) .rm{visibility:hidden}
.sky .rm button{pointer-events:auto;font:600 15px/1 var(--sans);color:var(--ivory);min-height:44px;padding:0 16px;border-radius:22px;background:rgba(20,44,50,.72);box-shadow:inset 0 0 0 1px rgba(255,246,220,.34);display:inline-flex;align-items:center;justify-content:center;gap:7px;touch-action:manipulation}.rm button .sky-i{font-size:20px}.rm button[disabled]{opacity:.6}.sky .rm button.is-main{background:#2c6e66}
.rm-ask{top:calc(var(--t) + 38px);display:flex;flex-direction:column;align-items:center;gap:6px}.rm-list{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:20px;background:rgba(20,44,50,.78);box-shadow:inset 0 0 0 1px rgba(255,246,220,.28);min-width:190px;text-align:center;font:500 14px/1.3 var(--sans)}
.rm-chip{top:calc(var(--t) + 38px);display:flex;align-items:center;gap:7px;padding:6px 6px 6px 16px;border-radius:28px;background:#fbf5e6;color:#24383b;box-shadow:0 3px 14px rgba(11,35,41,.27);font:500 15px/1.25 var(--sans);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box}.sky .rm-chip button{flex:none}.sky .rm-chip button:not(.is-main){background:#e8dcbc;color:#24383b;padding:0;width:44px}
.rm-run{top:calc(var(--t) + 42px);display:flex;align-items:center;gap:10px;height:30px;padding:0 14px 0 12px;border-radius:15px;background:rgba(20,44,50,.5);font:500 13px/1 var(--sans)}.rm-run b{font:700 19px/1 var(--sans);font-variant-numeric:tabular-nums}.rm-run.is-first b{color:var(--gold2)}.rm-road{position:relative;width:118px;height:4px;border-radius:2px;background:rgba(255,246,220,.4)}.rm-road::after{content:"";position:absolute;right:-3px;top:-4px;width:3px;height:12px;background:var(--gold2)}
.rm-road i{position:absolute;top:50%;width:12px;height:12px;margin:-6px;border-radius:50%;background:var(--c);box-shadow:0 0 0 2px rgba(20,44,50,.8);transition:left .4s linear}.rm-road i.is-me{width:14px;height:14px;margin:-7px;z-index:2}.rm-road i.is-out{opacity:.35}.rm-road i::after{content:"";position:absolute;left:50%;top:15px;border:6px solid transparent;border-bottom:0;border-top:8px solid var(--c);margin-left:-6px;opacity:0;filter:drop-shadow(0 0 1.5px #10282d)}.rm-road i.is-fall{animation:rm-fall .5s ease-in-out infinite}.rm-road i.is-fall::after{opacity:1}@keyframes rm-fall{50%{transform:translateY(5px)}}@media (prefers-reduced-motion:reduce){.rm-road i.is-fall{animation:none}}
.rm-end{top:calc(var(--t) + 2px);width:min(300px,calc(100vw - 134px));box-sizing:border-box;padding:12px 16px 13px;border-radius:22px;background:rgba(20,44,50,.74);box-shadow:inset 0 0 0 1px rgba(255,246,220,.3),0 6px 22px rgba(18,44,52,.22);text-align:center;font:500 15px/1.5 var(--sans)}.rm-end h2{font:600 24px/1.2 var(--serif);margin:0 0 5px;color:var(--gold2)}.rm-end ol{list-style:none;margin:0;padding:0;text-align:left}.rm-end li{display:grid;grid-template-columns:18px 1fr auto;gap:8px;font-variant-numeric:tabular-nums}.rm-end li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rm-end li.is-me{color:var(--gold2)}.rm-end li.is-out{opacity:.65}.rm-end p{margin:4px 0 0;font-size:14px}.rm-end div{display:flex;gap:8px;margin-top:9px}.rm-end div button{flex:1}
@media (orientation:portrait) and (max-width:620px){.rm-ask,.rm-chip{top:calc(var(--t) + 108px)}.rm-chip{max-width:calc(100% - 116px)}.rm>.rm-end{left:var(--l,12px);transform:none}}
@media (orientation:landscape) and (max-height:480px){.rm>.rm-end{left:auto;right:calc(var(--r) + 98px);transform:none;width:250px}}`;
const TINT = ['#ffe08a', '#8fe3e0', '#ffb7a6', '#c9b8ff'];
// where you stand at the start: on a bow round the first stone, everybody just as far from it, on the open side of the gong
export const standAt = (S, seat, ground) => { const f = S.first, a = atan2(S.start.x - f.x, S.start.z - f.z) + [0.34, 0.6, 0.86, 1.12][seat], r = 8, x = f.x + r * sin(a), z = f.z + r * cos(a); return { x, z, y: ground?.(x, z) ?? S.start.y, yaw: atan2(f.x - x, f.z - z) }; };
// and at the gate: who was first in the middle, the others beside and a little behind
export const podium = (F, j) => ({ x: F.x + [0, 1.3, -1.3, 2.6][j], y: F.y, z: F.z + (j ? -0.35 : 0.35), yaw: 0 });

export function createMates(X, { R, S, time }) {
  const { C, w, p, cam, t, ui, save } = X, doc = document, note = (k, o) => t('rm.' + k, o), common = () => X.store?.now?.() ?? Date.now(), Y = createWay(C, S.finish), root = ui.root; t.add?.(TEXTS);
  const el = (tag, cls = '', text = '') => { const e = doc.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }, btn = (text, use, cls = '', ic = '') => { const b = el('button', cls); b.type = 'button'; if (ic) b.innerHTML = icon(ic); const s = el('span', '', text); b.append(s); b.ariaLabel = text; b.onclick = () => { X.audio?.play?.('tap'); use(); }; return b; };
  const play = (n, o) => { if (X.sound?.has?.(n)) X.sound.play(n, o); else X.audio?.play?.(o?.or || 'tap', o); };
  const css = el('style'); css.textContent = CSS; doc.head.append(css); const layer = ui.layer('rm'), askEl = el('div', 'rm-ask'), chipEl = el('div', 'rm-chip'), runEl = el('div', 'rm-run'), endEl = el('section', 'rm-end'); layer.append(askEl, chipEl, runEl, endEl); for (const e of [askEl, chipEl, runEl, endEl]) e.hidden = true;
  const place = el('b'), road = el('div', 'rm-road'); runEl.append(place, road);
  let door = null, deaf = null, room = null, mute = false, leave = false, list = false, chip = null, wait = false, shown = '', drawn = ''; // the room asks and is asked; as soon as a race begins it is left without a word, because race.js goes on by itself
  const dots = new Map(); let mine_ = 0; // who -> his dot; until when mine shows a fall
  let Q = null, sent = '', sentAt = 0, awake = 0, end = null, scene = 0, soon = 0; const asks = []; // Q: this race { id, who: Map id -> { id, name, at, heard, tint } }
  const free = () => X.play?.() !== false && !R_busy(), R_busy = () => R.phase === 'run' || R.phase === 'count' || scene > 0, here = id => !!door?.list().some(q => q.id === id), others = () => (Q ? [...Q.who.values()].map(q => { const m = R.mates.get(q.id); return { ...q, s: m?.s ?? null, out: !!m?.out }; }) : []);

  // ------------------------------------------------------------ asking
  function join(d) {
    deaf?.(); deaf = null; if (room) { mute = true; room.close(); mute = false; } room = null; chip = null; asks.length = 0; door = d || null; list = false; if (!door) return;
    room = createRoom({ door: { get me() { return door.me; }, list: () => door.list(), send: m => (mute ? true : door.send(m)), hear: f => door.hear(f) }, now: common, mine: g => g === GAME, on: {
      asked(o) {
        if (R_busy() || X.play?.() === false) return room.no(o); asks.push(o); if (end) { if (wait && (!room.waiting || o.from < door.me)) return yes(o); return card(); } // both want it again: who comes first in the row of names asks, the other says yes
        chip = o; play('pick', { or: 'pick' }); draw();
      },
      gone(id) { const i = asks.findIndex(o => o.id === id); if (i >= 0) asks.splice(i, 1); if (chip?.id === id) chip = null; if (end) card(); draw(); },
      no(P) { ui.say(note('nope', { n: P.name || '' }), { icon: 'person', ms: 3000 }); wait = false; if (end) card(); draw(); }, late() { wait = false; ui.say(note('late'), { icon: 'person', ms: 3000 }); if (end) card(); draw(); }, go: begin,
    } });
    deaf = door.hear((P, m) => { if (m.k !== 'p' || m.id !== Q?.id) return; const q = Q.who.get(P.id); if (!q) return; const at = min(m.s, Y.n); if (m.h > 0 || at < q.at - 1.5) q.fell = common() + SHOWN; /* also when the word that he falls was lost */ q.at = at; q.heard = common(); if (at < Y.n - 1.5) R.climbs(P.id); if (R.mates.get(q.id)?.out && !q.stopped) R.lost(q.id, false); });
  }
  const yes = o => { asks.length = 0; chip = null; if (free() && room.yes(o)) ui.say(note('wait'), { icon: 'flag', ms: 2400 }); else ui.say(note('late'), { icon: 'flag', ms: 2400 }); draw(); };
  const ask = q => { if (room?.ask(q.id, GAME, 0)) X.audio?.play?.('pick'); draw(true); };
  function again() { const o = asks.sort((a, b) => (a.from < b.from ? -1 : 1))[0]; wait = true; if (o) { yes(o); card(); return; } let n = 0; for (const q of others()) if (here(q.id) && room?.ask(q.id, GAME, 0)) n++; if (!n) { wait = false; ui.say(note('none'), { icon: 'person', ms: 2600 }); } card(); }

  // ------------------------------------------------------------ the race
  function begin(m) { // everybody has the same message: the same moment, the same row of people
    leave = true; wait = false; list = false; chip = null; asks.length = 0; end = null; endEl.hidden = true; let mine = m.mine; if (X.play?.() === false) return; // a fight or a film: he does not come, and is silent
    if (X.parts?.ride?.on) X.parts.ride.stop(true); scene = 0; X.anim = null; const now = common(), who = new Map(); m.ids.forEach((id, i) => { if (i !== mine) who.set(id, { id, name: m.names[i] || '…', at: 0, heard: now, tint: TINT[i] }); });
    Q = { id: m.id, who, mine, tint: TINT[mine] }; Y.reset(); mine_ = 0; sent = ''; dots.clear(); road.textContent = ''; sentAt = 0; soon = 0; const g = standAt(S, mine, (x, z) => C.solids[0].top?.(x, z)); X.hop?.({ ...g, quick: true }); R.lift(); R.meet(m.id, m.at, [...who.values()]); draw();
  }
  function telling() { const t_ = common(), s = Math.round(Y.at * 100) / 100, h = Y.falling ? 1 : 0, now = s + '|' + h, drop = h && !sent.endsWith('1'); if (!drop && t_ - sentAt < (now !== sent ? TELL : KEEP) && t_ >= sentAt) return; sent = now; sentAt = door?.send({ k: 'p', id: Q.id, s, u: 0, h }) ? t_ : t_ - KEEP + 300; /* nobody heard it: soon again */ } // h: he falls, said at once
  function race(dt) {
    if (R.phase === 'run' && (Y.update(p, dt) || Y.falling)) mine_ = common() + SHOWN;
    const now = common(); for (const q of Q.who.values()) if (now - q.heard > SILENT && !(R.mates.get(q.id)?.s != null)) R.lost(q.id); // his phone is away: you climb on, and when he speaks again he is back
    telling();
  }
  // ------------------------------------------------------------ at the gate
  const settled = () => others().every(q => q.s != null || q.out), rows = () => [{ me: true, name: note('you'), s: R.s, at: Y.n, tint: Q.tint, seat: Q.mine }, ...others().map(q => ({ ...q, seat: TINT.indexOf(q.tint) }))].sort((a, b) => (a.s ?? 1e9) - (b.s ?? 1e9) || a.out - b.out || a.seat - b.seat);
  function card() {
    if (!end || !Q) return; const l = rows(), top = l[0], same = l.filter(q => q.s === top.s).length > 1, all = settled(); endEl.textContent = ''; endEl.hidden = false;
    endEl.append(el('h2', '', !all && top.me ? note('first') : same ? note('both') : top.me ? note('win') : note('wins', { n: top.name }))); const o = el('ol'); let n = 0;
    for (const q of l) { const i = el('li', (q.me ? 'is-me ' : '') + (q.out ? 'is-out' : '')); if (q.s != null) n = 1 + l.filter(v => v.s != null && v.s < q.s).length; i.append(el('i', '', q.s != null ? String(n) : '–'), el('span', '', q.name), el('b', '', q.s != null ? time(q.s) : q.out ? note('gone') : Math.floor(q.at / Y.n * 100) + ' %')); o.append(i); } endEl.append(o);
    const who = asks.find(a => Q.who.has(a.from)), some = others().some(q => here(q.id)); if (who && !wait) endEl.append(el('p', '', note('more', { n: who.name }))); const two = el('div'); if (all && some) { const b = btn(wait ? note('asked') : note('again'), again, 'is-main', 'again'); b.disabled = wait; two.append(b); } two.append(btn(note('out'), close)); endEl.append(two);
  }
  function close() { if (wait) room?.leave(); for (const o of asks.splice(0)) room?.no(o); wait = false; end = null; endEl.hidden = true; if (scene > 0) finish(); Q = null; R.close(); draw(); }
  function winner() { // both stand at the gate: the winner in the middle, and the lens in front of them. Who walked away already keeps his own way and only sees the card
    end.seen = true; const l = rows().filter(q => q.s != null), j = l.findIndex(q => q.me), F = S.finish; if (hypot(p.x - F.x, p.z - F.z) > 22 || Math.abs(p.y - F.y) > 4 || X.play?.() === false) return; const o = podium(F, j);
    X.hop?.({ ...o, quick: true }); scene = SCENE; X.anim = l[j].s === l[0].s ? 'cheer' : 'wave'; if (cam.hands <= 0) cam.yaw = PI; const g = podium(F, 0); w.fx.burst?.('finish', g.x, g.y + 0.4, g.z); play('fanfare', { vol: 0.7, or: 'finish' }); X.input?.tick?.(24);
  }
  const finish = () => { scene = 0; if (X.anim === 'cheer' || X.anim === 'wave') X.anim = null; };

  // ------------------------------------------------------------ on the screen
  function draw(force) {
    const idle = !R_busy() && !end, near = idle && !chip && !room?.joining && hypot(p.x - S.start.x, p.z - S.start.z) < 14 && Math.abs(p.y - S.start.y) < 2.5 && X.play?.() !== false, l = near ? door?.list() || [] : [], busy = room?.waiting || [], k = near && l.length ? [list, ...l.map(q => q.id + q.name), '|', ...busy].join() : '';
    if (k !== drawn || force) { drawn = k; askEl.hidden = !k; askEl.textContent = ''; if (k) { askEl.append(btn(note('with'), () => { list = !list; draw(true); }, '', 'person')); if (list) { const e = el('div', 'rm-list', note('who')); for (const q of l.slice(0, 5)) { const b = btn(q.name + (busy.includes(q.id) ? ' · ' + note('asked') : ''), () => ask(q), 'is-main'); b.disabled = busy.includes(q.id) || busy.length > 2; e.append(b); } askEl.append(e); } } else list = false; }
    const c = chip && idle ? chip.id : ''; if (c !== chipEl.dataset_) { chipEl.dataset_ = c; chipEl.textContent = ''; chipEl.hidden = !c; if (c) { const o = chip; chipEl.append(el('span', '', note('ask', { n: o.name || '…' })), btn(note('join'), () => yes(o), 'is-main')); const x = btn('', () => { chip = null; asks.length = 0; room?.no(o); draw(); }, '', 'close'); x.ariaLabel = note('no'); chipEl.append(x); } }
    const on = R.met && Q && (R.phase === 'run' || R.phase === 'count'); if (runEl.hidden === !!on) runEl.hidden = !on; if (!on) return; const all = others(), me = placeOf({ s: null, at: Y.at }, all), many = 1 + all.filter(q => !q.out).length, now = common(), row = [...all.map(q => ({ ...q, fall: q.s == null && !q.out && q.fell > now })), { me: true, id: 'me', at: Y.at, tint: Q.tint, fall: mine_ > now }], line = [me, many, ...row.map(q => q.at.toFixed(1) + q.out + q.s + q.fall)].join(); if (line === shown) return; shown = line;
    place.textContent = `${me}/${many}`; place.ariaLabel = note('place', { a: me, b: many }); runEl.classList.toggle('is-first', me === 1); for (const q of row) { let i = dots.get(q.id); if (!i) { dots.set(q.id, i = el('i')); road.append(i); } i.className = (q.me ? 'is-me' : q.out ? 'is-out' : '') + (q.fall ? ' is-fall' : ''); i.style.setProperty?.('--c', q.tint); i.style.left = (q.s != null ? 100 : q.at / Y.n * 100).toFixed(1) + '%'; }
  }
  // ------------------------------------------------------------ a friend who is far away: a light figure that shows through the towers, one thing to draw for each
  const lights = new Map(); let shape = null; const form = () => shape ||= new THREE.LatheGeometry([[0, 0], [0.3, 0.06], [0.2, 0.5], [0.34, 1.02], [0.3, 1.24], [0.1, 1.34], [0.2, 1.42], [0.27, 1.6], [0.2, 1.78], [0, 1.86]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  function shine() {
    const on = R.met && Q && (R.phase === 'run' || R.phase === 'done' && !!end); for (const [id, m] of lights) if (!on || !Q.who.has(id)) { m.removeFromParent(); m.material.dispose(); lights.delete(id); } if (!on) return;
    for (const q of Q.who.values()) {
      const F = door?.who?.(q.id), o = F?.o; let m = lights.get(q.id); if (!o || o.x == null || R.mates.get(q.id)?.out) { if (m) m.visible = false; continue; } const d = hypot(o.x - p.x, o.y - p.y, o.z - p.z), far = d > LIGHT || !F.c?.root?.visible && d > 3;
      if (!far) { if (m) m.visible = false; continue; } if (!m) { m = new THREE.Mesh(form(), new THREE.MeshBasicMaterial({ color: q.tint, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); m.name = 'race_light'; m.renderOrder = 6; w.scene.add(m); lights.set(q.id, m); }
      m.visible = true; m.position.set(o.x, o.y, o.z); m.rotation.y = o.yaw || 0; m.scale.setScalar(max(1.15, min(3.2, d / 22)));
    }
  }
  return {
    way: Y, join, get busy() { return scene > 0; }, get view() { return scene > 0 ? { dist: 5.4, up: 1.5 } : null; }, get open() { return !!end; }, get race() { return Q; }, get room() { return room; }, get others() { return others(); }, get end() { return end; },
    over() { if (!R.met || !Q) return false; telling(); end = { seen: false }; soon = 0.5; card(); draw(); return true; },
    told(m) { if (!Q || !R.met) return; const q = Q.who.get(m?.id); if (m?.out && q && R.phase === 'run') ui.say(note('left', { n: m.name }), { icon: 'person', ms: 3600 }); if (end) { soon = max(soon, 0.3); card(); } draw(); },
    stopped() { if (R.met && !end) { Q = null; draw(); } },
    update(dt) {
      const now = common(); if (Q && awake && now - awake > SLEPT) { sentAt = 0; for (const q of Q.who.values()) q.heard = now; } awake = now; /* it was my phone that was away, not theirs */
      if (leave) { leave = false; mute = true; room?.leave(); mute = false; } room?.tick(); if (Q && R.met && (R.phase === 'run' || R.phase === 'count')) race(dt);
      if (end) { if (R.phase === 'done' && Q) telling(); if (R.phase !== 'done') { end = null; endEl.hidden = true; finish(); Q = null; } else { const s = others().map(q => q.s == null && !q.out ? Math.floor(q.at / Y.n * 100) : '').join() + others().map(q => here(q.id)).join(); if (s !== end.line) { end.line = s; card(); } for (const q of Q.who.values()) if (common() - q.heard > SILENT) R.lost(q.id); if (!end.seen && settled() && (soon -= dt) <= 0) winner(); } }
      if (scene > 0) { p.vx = p.vz = 0; p.yaw = wrap(p.yaw + wrap(0 - p.yaw) * (1 - exp(-9 * dt))); if ((scene -= dt) <= 0) finish(); }
      draw(); shine();
    },
    dispose() { join(null); finish(); for (const m of lights.values()) { m.removeFromParent(); m.material.dispose(); } lights.clear(); shape?.dispose(); layer.remove(); css.remove(); },
  };
}

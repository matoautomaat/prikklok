// WOLKENTUIN, the sky castle: what you see and hear of the race to the top (the rules are in race.js). The gong at the foot of the climb,
// 3-2-1 in the middle, a small clock at the top with a cross to stop, and at the gate your time and who was first. echo/castle.js calls this.
//   const G = createGong(X)     X: what every part of a land gets (main.js need_)
//   G.near  the button at the gong      G.busy  during 3-2-1 you stand still      G.wish  where to go      G.update(dt)
//   G.join(mates)  friends run along: see race.js      G.run  the race itself      G.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createRace, words, COUNT } from './race.js';
import { maker } from './finds_shapes.js';
import { createMates } from './race_mates.js'; // with a friend: asking, who is first, who falls, the winner

const { sin, cos, exp, hypot, atan2, max, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), calm = (a, b, dt, w) => a + (b - a) * (1 - exp(-w * dt));
const TEXTS = {
  'race.go': ['Race', '比赛'], 'race.again': ['Again', '重新开始'], 'race.stop': ['Stop', '停止'], 'race.climb': ['Climb', '出发'], 'race.goal': ['To the gate', '到城堡门口'],
  'race.best': ['Best {s}', '最好 {s}'], 'race.new': ['Your best time', '你的最好成绩'], 'race.top': ['At the top', '到顶了'], 'race.first': ['First to the top', '第一个到顶'], 'race.place': ['Number {n} to the top', '第{n}个到顶'],
  'race.you': ['You', '你'], 'race.up': ['still climbing', '还在爬'], 'race.out': ['stopped', '停下了'], 'race.mate': ['{n} reached the top: {s}', '{n}到顶了：{s}'],
};
const CSS = `.rc{color:var(--ivory);text-shadow:0 1px 2px rgba(18,44,52,.6)}.rc>*{position:absolute;left:50%;transform:translateX(-50%);opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s .3s}.rc>.is-on{opacity:1;visibility:visible;transition-delay:0s}.is-quiet .rc,.sky:not([data-view=play]) .rc{visibility:hidden}.is-quiet .rc>*,.sky:not([data-view=play]) .rc>*{visibility:hidden}
.rc-clock{top:calc(var(--t) - 2px);display:flex;align-items:center;height:40px;padding-left:16px;border-radius:20px;background:rgba(20,44,50,.5);box-shadow:inset 0 0 0 1px rgba(255,246,220,.28)}.rc-clock b{font:600 20px/1 var(--sans);font-variant-numeric:tabular-nums;min-width:62px;text-align:center}.rc-clock small{font:500 12px/1 var(--sans);opacity:.82;margin-left:10px;white-space:nowrap;font-variant-numeric:tabular-nums}
.sky .rc-clock button{pointer-events:auto;position:relative;width:38px;height:40px;display:grid;place-items:center;opacity:.85}.rc-clock button::after{content:"";position:absolute;inset:-6px -8px -8px -2px}.rc-clock svg{width:15px;height:15px;stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none}
.rc-mates{top:calc(var(--t) + 44px);font:500 13px/18px var(--sans);text-align:center;white-space:nowrap;max-width:70vw;overflow:hidden;text-overflow:ellipsis}
.rc-count{top:27%;font:500 92px/1 var(--serif);text-shadow:0 2px 6px rgba(18,44,52,.5),0 0 34px rgba(18,44,52,.45)}.rc-count.is-word{font-size:52px}.rc-count.is-in{animation:rc-in .3s cubic-bezier(.2,.9,.3,1.2)}@keyframes rc-in{0%{transform:translateX(-50%) scale(1.35);opacity:.2}}
.rc-end{top:calc(var(--t) + 2px);min-width:212px;max-width:min(78vw,330px);padding:13px 24px 14px;border-radius:22px;text-align:center;background:rgba(20,44,50,.66);box-shadow:inset 0 0 0 1px rgba(255,246,220,.3),0 6px 22px rgba(18,44,52,.22)}.rc-end p{font:500 17px/1.25 var(--serif)}.rc-end>b{display:block;font:600 34px/1.2 var(--sans);font-variant-numeric:tabular-nums}.rc-end>small{display:block;font:500 13.500px/1.3 var(--sans);opacity:.9}.rc-end>small.is-new{color:var(--gold2);opacity:1}
.rc-end ol{list-style:none;margin:9px 0 0;padding:8px 0 0;border-top:1px solid rgba(255,246,220,.24);font:500 15px/1.5 var(--sans);text-align:left}.rc-end li{display:grid;grid-template-columns:20px 1fr auto;gap:8px;font-variant-numeric:tabular-nums}.rc-end li i{font-style:normal;opacity:.7}.rc-end li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rc-end li.is-me{color:var(--gold2)}.rc-end li:not(.is-there){opacity:.66}
.sky .rc-end button{pointer-events:auto;position:absolute;right:0;top:0;width:44px;height:44px;display:grid;place-items:center;opacity:.8}.rc-end svg{width:14px;height:14px;stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none}
.is-racing .sky-wish,.is-racing .sky-near,.is-racing .sky-mark,.is-racing .sky-place{opacity:0!important}/* the name of the part of the land would lie on what is said in the race */
@media (orientation:landscape){.rc-count{top:20%;font-size:76px}.rc-end{display:grid;grid-template-columns:auto auto;column-gap:18px;align-items:center;max-width:min(64vw,460px);padding:9px 44px 10px 22px;text-align:left}.rc-end>b{grid-column:2;grid-row:1/3;font-size:30px}.rc-end ol{grid-column:1/3;margin-top:6px;padding-top:6px;font-size:14px}}
@media (orientation:portrait) and (max-width:620px){.rc>.rc-end{left:var(--l,12px);transform:none;max-width:calc(100vw - 134px)}}
@media (prefers-reduced-motion:reduce){.rc-count.is-in{animation:none}}`;
const CROSS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';

// ------------------------------------------------------------ the gong: two red posts with a beam, and a bronze disc that hangs in it and swings. It looks to +z
function shapes() {
  const T = THREE, red = '#b8402f', dark = '#7d2a22', gold = '#e0b04a', wood = '#5b3a2a', pole = (r, R, h) => new T.CylinderGeometry(r, R, h, 9), F = maker(), D = maker();
  for (const s of [-1, 1]) {
    F.add(new T.CylinderGeometry(0.2, 0.26, 0.24, 9), '#8f8a80', { at: [s * 1.12, 0.12, 0] }).add(pole(0.105, 0.125, 2.35), red, { at: [s * 1.12, 1.4, 0] }).add(pole(0.128, 0.128, 0.1), gold, { at: [s * 1.12, 0.34, 0] }).add(pole(0.122, 0.122, 0.08), gold, { at: [s * 1.12, 2.2, 0] });
    F.add(new T.BoxGeometry(0.72, 0.17, 0.26), dark, { at: [s * 1.38, 2.64, 0], turn: [0, 0, s * 0.2] }).add(new T.SphereGeometry(0.095, 9, 6), gold, { at: [s * 1.76, 2.73, 0] });
    F.add(new T.BoxGeometry(0.1, 0.42, 0.1), dark, { at: [s * 0.93, 0.5, 0], turn: [0, 0, s * 0.75] }).add(pole(0.018, 0.018, 0.34), '#d9b878', { at: [s * 0.36, 2.0, 0] });
  }
  F.add(new T.BoxGeometry(2.3, 0.17, 0.26), dark, { at: [0, 2.58, 0] }).add(new T.BoxGeometry(2.14, 0.12, 0.16), red, { at: [0, 2.2, 0] }).add(new T.BoxGeometry(0.34, 0.24, 0.2), gold, { at: [0, 2.39, 0] });
  F.add(pole(0.026, 0.03, 0.86), wood, { at: [1.33, 0.98, 0.12], turn: [0.1, 0, 0.09] }).add(new T.SphereGeometry(0.115, 10, 8), '#f3e6c8', { at: [1.29, 1.42, 0.165] }); // the stick leans on the post
  const face = [[0, 0.075], [0.13, 0.07], [0.19, 0.035], [0.44, 0.03], [0.47, 0.045], [0.52, 0.03], [0.68, 0.02], [0.75, 0], [0.74, -0.1], [0.66, -0.06], [0, -0.05]].map(([r, z]) => new T.Vector2(r, z)), A = new T.Color('#c98a35'), B = new T.Color('#f3cf78'), E = new T.Color('#8c5a22');
  D.add(new T.LatheGeometry(face.reverse(), 30), (x, y, z) => { const r = hypot(x, y + 0.98), q = A.clone(); return r < 0.19 || r > 0.45 && r < 0.53 ? q.lerp(B, 0.85) : r > 0.7 ? q.lerp(E, 0.6) : q.lerp(B, 0.32 + 0.2 * sin(r * 46)); }, { at: [0, -0.98, 0], turn: [PI / 2, 0, 0] }); // its hinge is the beam at 2.14
  return [F.done(), D.done()];
}

export function createGong(X, { gaze } = {}) { // gaze(s): the land makes the lens look up at the castle so long; without it that is done here
  const { C, w, p, cam, t, save, ui } = X, doc = document, zh = t.lang === 'zh', K = 'castle', S = placeOf(C), root = ui.root, tell = (k, o) => t(k, o), time = s => words(s, zh); t.add?.(TEXTS);
  const play = (n, o) => { if (X.sound?.has?.(n)) X.sound.play(n, o); else X.audio?.play?.(o?.or || 'tap', o); }, el = (tag, cls = '', html = '') => { const e = doc.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  const css = el('style'); css.textContent = CSS; doc.head.append(css);
  const layer = ui.layer('rc'), clockEl = el('div', 'rc-clock'), num = el('b'), had = el('small'), cross = el('button', '', CROSS), matesEl = el('div', 'rc-mates'), count = el('div', 'rc-count'), end = el('section', 'rc-end'); cross.type = 'button'; cross.ariaLabel = tell('race.stop'); clockEl.append(num, had, cross); layer.append(clockEl, matesEl, count, end);
  let struck = 9, word = 0, card = 0, shown = '', near = null, open = false; const on = (e, v) => e.classList.toggle('is-on', !!v), racing = () => R.phase === 'count' || R.phase === 'run';
  const marks = () => { on(clockEl, racing()); on(count, R.phase === 'count' || word > 0); on(end, card > 0); root?.classList.toggle('is-racing', racing() || card > 0 || M?.open); };
  const pop = (text, isWord) => { count.textContent = text; count.className = 'rc-count is-on' + (isWord ? ' is-word' : ''); void count.offsetWidth; count.classList.add('is-in'); };

  const R = createRace({
    start: S.start, finish: S.finish, me: p, wait: 0.5, common: () => X.store?.now?.() ?? Date.now(), free: () => X.play?.() !== false, best: () => save.best?.(K) ?? null, keep: s => save.beat?.(K, s),
    on: {
      beat(n) { if (n === 3) { struck = 0; card = 0; word = 0; gaze?.(COUNT - 0.8); play('gong', { at: [S.start.x, S.start.y + 1.2, S.start.z], or: 'check' }); X.input?.tick?.(16); num.textContent = time(0); had.textContent = R.had == null || R.met ? '' : tell('race.best', { s: time(R.had) }); had.style.display = R.had == null || R.met ? 'none' : ''; people(); } else { play('beat'); X.input?.tick?.(8); } pop(String(n)); marks(); },
      go() { play('beat', { pitch: 1.5 }); X.input?.tick?.(20); pop(tell('race.climb'), true); word = 0.8; people(); marks(); },
      done() { X.input?.tick?.(30); play('fanfare', { vol: 0.8, or: 'finish' }); w.fx.burst?.('finish', S.finish.x, S.finish.y, S.finish.z); card = M.over() ? 0 : 11; people(); marks(); },
      stop() { word = 0; people(); marks(); M.stopped(); },
      mate(q) { people(); M.told(q); if (R.met && (q.out || R.phase === 'done')) return; if (q.s != null && R.phase !== 'done') ui.say(tell('race.mate', { n: q.name, s: time(q.s) }), { icon: 'flag', ms: 4200 }); else if (q.s != null && card <= 0) ui.say(tell('race.mate', { n: q.name, s: time(q.s) }), { icon: 'flag', ms: 4200 }); },
    },
  });
  const M = createMates(X, { R, S, time });
  // who runs along: one line under the clock, and at the top a list
  function people() {
    const l = R.list(), others = l.filter(q => !q.me); on(matesEl, racing() && others.length && !R.met); matesEl.textContent = others.map(q => q.name + (q.s != null ? ' ' + time(q.s) : q.out ? ' (' + tell('race.out') + ')' : '')).join(' · '); if (R.phase !== 'done') return;
    const add = (e, text, cls = '') => { const q = el(e, cls); q.textContent = text; end.append(q); return q; }; end.textContent = ''; add('p', others.length ? R.place === 1 ? tell('race.first') : tell('race.place', { n: R.place }) : tell('race.top')); add('b', time(R.s)); add('small', R.better ? tell('race.new') : tell('race.best', { s: time(R.had) }), R.better ? 'is-new' : '');
    if (others.length) { const o = el('ol'); let n = 0; for (const q of l.slice(0, 5)) { const i = el('li', (q.me ? 'is-me ' : '') + (q.s != null ? 'is-there' : '')); for (const [e, v] of [['i', q.s != null ? String(++n) : '–'], ['span', q.me ? tell('race.you') : q.name], ['b', q.s != null ? time(q.s) : tell(q.out ? 'race.out' : 'race.up')]]) { const c = el(e); c.textContent = v; i.append(c); } o.append(i); } end.append(o); }
    const b = el('button', '', CROSS); b.type = 'button'; b.ariaLabel = tell('race.stop'); b.onclick = () => { card = 0; R.close(); marks(); }; end.append(b);
  }
  cross.onclick = () => { X.audio?.play?.('tap'); R.stop(); };

  // ------------------------------------------------------------ the gong itself
  const group = new THREE.Group(), disc = new THREE.Group(), own = []; group.name = 'gong'; group.position.set(S.start.x, S.start.y, S.start.z); group.rotation.y = S.start.yaw || 0; disc.position.set(0, 2.14, 0);
  try { const [a, b] = shapes(), look = w.look; own.push(a, b); const f = new THREE.Mesh(a, look.toon({ kind: 'plain', vertexColors: true })), d = new THREE.Mesh(b, look.toon({ kind: 'metal', vertexColors: true, glow: 0.08 })); f.castShadow = d.castShadow = f.receiveShadow = true; disc.add(d); group.add(f, disc); w.scene.add(group); } catch (e) { console.warn('sky: the gong without a picture', e?.message); }
  const c = cos(S.start.yaw || 0), s_ = sin(S.start.yaw || 0); for (const q of [-1.12, -0.56, 0, 0.56, 1.12]) C.more({ kind: 'cyl', look: 'none', x: S.start.x + q * c, z: S.start.z - q * s_, r: 0.24, y: S.start.y + 2.3, h: 2.3 });

  // during 3-2-1 you turn to the climb and look up at the castle; when you may go the lens is down again
  function ready(dt) {
    const a = atan2(S.first.x - p.x, S.first.z - p.z), up = R.left > COUNT * 0.4; p.vx = p.vz = 0; p.yaw = wrap(p.yaw + wrap(a - p.yaw) * (1 - exp(-7 * dt))); if (!cam || !(cam.hands <= 0)) return;
    cam.yaw = wrap(cam.yaw + wrap(a - cam.yaw) * (1 - exp(-4 * dt))); if (!gaze) cam.pitch = calm(cam.pitch, up ? -0.3 : 0.24, dt, up ? 3.2 : 5);
  }
  const G = {
    run: R, join: m => R.join(m), get near() { return near; }, get busy() { return R.phase === 'count' || M.busy; }, mates: M, games: { join: d => M.join(d) }, get view() { return M.view; }, get on() { return racing(); }, get along() { return R.met && racing(); }, place: S,
    get wish() { return R.phase === 'run' ? { key: 'cs.race', text: ['race.goal'], icon: 'flag', x: S.finish.x, y: S.finish.y, z: S.finish.z } : null; },
    // for friends.js of "Samen spelen", which already tells what road somebody runs: the race as such a road
    get now() { return R.phase === 'run' ? { id: 'castle_race' } : null; },
    update(dt) {
      R.update(); M.update(dt); if (M.open !== open) { open = M.open; marks(); } if (R.phase === 'count') ready(dt); if (word > 0 && (word -= dt) <= 0) marks(); if (card > 0 && (card -= dt) <= 0) { R.close(); marks(); }
      if (R.phase === 'run') { const q = time(R.s); if (q !== shown) num.textContent = shown = q; }
      struck += dt; const far = hypot(p.x - S.start.x, p.z - S.start.z), see = far < 140 && Math.abs(p.y - S.start.y) < 130; group.visible = see; if (see) { disc.rotation.x = struck < 7 ? 0.42 * sin(struck * 5.2) * exp(-struck * 0.62) : 0; if (group.children[0]) group.children[0].castShadow = far < 40; }
      const d = hypot(p.x - S.start.x, p.z - S.start.z), b = save.best?.(K); near = R.near && p.ground && !M.open && R.phase !== 'count' && !(R.phase === 'run' && R.s < 6) ? /* just away: no button under your thumb */ { id: 'gong' + (R.phase === 'run' ? 2 : ''), d: max(0.4, d - 1), x: S.start.x, z: S.start.z, at: null, icon: 'flag', label: tell(R.phase === 'run' ? 'race.again' : 'race.go'), name: b && R.phase !== 'run' ? tell('race.best', { s: time(b) }) : undefined, use: () => R.press() } : null;
    },
    where: () => ({ x: S.start.x + sin(S.start.yaw || 0) * 2, y: S.start.y, z: S.start.z + cos(S.start.yaw || 0) * 2, yaw: PI + (S.start.yaw || 0) }), // for the tests: ?at=gong
    dispose() { M.dispose(); R.dispose(); root?.classList.remove('is-racing'); layer.remove(); css.remove(); group.removeFromParent(); for (const g of own) g.dispose?.(); },
  };
  return G;
}

// where it begins and ends: C.race of places/castle.js. first: the first stone, to look at
export function placeOf(C) {
  const Q = C.plan, r = C.race || {}, first = r.first || (a => { const s = [].concat(C.way?.[0]?.s || [])[0]; return s ? { x: s.x, y: s.y, z: s.z } : a; })({ x: 0, y: 0, z: 0 }), g = { x: 0, y: Q.F0, z: 2.6 };
  const start = r.start || { x: -2.9, z: 13.2, y: C.solids[0].top(-2.9, 13.2), yaw: 0.5 }; return { start, finish: { r: 3, ...(r.finish || { x: g.x, y: g.y, z: g.z }) }, first };
}

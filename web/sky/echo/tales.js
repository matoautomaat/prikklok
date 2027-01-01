// WOLKENTUIN: the hidden princesses. Who they are and what you do for them: rules/tales.js (the server decides). What a corner looks like: tales/<id>.js.
// Nothing here is announced: no mark on the map, no light, no list. A corner is only fetched when you are near, and it is one small group in the scene.
//   createTales(X) -> { near, update(dt), all, story(id), dispose() }     near: { id, d, x, z, y, icon, label, name, use } for the button (main.js)
//   tales/<id>.js: build({ row, look, U, C, fx, low, ground(x, z), solid(o), bench }) -> { group,
//     kinds: ['sable'], cast(F, A, stage)     who lives here: put them down; stage: how many steps are done, or 'done'
//     things: { place: [mesh], repeat: [...], turn: [...], light: [...] }, keep: { name(k 0..1) }     what a step changed, softly
//     update(T, dt, { d, step, done, A, me })  }
import { TALES, isDone, stepOf } from './rules/tales.js';
import { REACH, createPlay as playOf } from './rules/habitat.js';
import { allFell, foesOf, HOMES } from './rules/tale_foes.js';
import { HIGH, tideAt } from './tales/path.js';
import { createTalk, lasts } from './tales/talk.js';
import { bench } from './habitat/shapes_a.js';
import { firm } from './firm.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const { hypot, sin, cos, min, max, abs, PI } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), NEAR = 46, GONE = 70, ICON = { turn: 'turn', repeat: 'note', light: 'hand', place: 'hand', hole: 'put' };
const createPlay = s => (s.kind === 'fight' ? { state: [], touch: () => 'no', answer: () => null } : playOf(s));

export function createTales(X) {
  const { C, w, me, p, ui, fx, look, store, save, t, land = 'isles', busy = () => false } = X, low = look.tier === 'low', told = k => save.told(k), rows = TALES.filter(q => q.land === land && q.steps.length && !q.closed);
  const all = rows.map(row => ({ id: row.id, row, places: [row.at, ...(row.far ?? [])], art: null, F: null, A: {}, coming: false, out: [], wait: 0, k: {}, held: -1, talk: 0, hi: 0, solids: [], shown: false })); let near = null, closed = false, T = 0, story_ = null; const talk = createTalk({ ui, t, w, me }), guest = () => X.parts?.guest ?? null, walks = o => guest()?.out === o.id || o.id === 'thorn' && !!X.parts?.rose?.her /* the Hundred-Year Night has her */;
  const bare = (x, z) => { if (C.ground) return C.ground(x, z); let y = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && s.sd(x, z) < 0) { const h = s.top(x, z); if (h < 9 && h > y) y = h; } return y > -50 ? y : 0; }; // the bare ground: what stands on it does not count
  const ground = (x, z) => { const y = bare(x, z); for (const r of rows) if (r.lift && hypot(x - r.at[0], z - r.at[1]) < r.lift.r) return y + r.lift.h; return y; };
  const sound = (n, o, x, z) => { const d = hypot(x - me.x, z - me.z); if (d < 40) X.audio?.play?.(n, { ...o, vol: (o?.vol ?? .7) * clamp(1.1 - d / 40, 0, 1) }); };
  const tales = () => store.state.tales ?? {}, done = o => o.i >= o.row.steps.length;
  function sync(o) { // what the save says; what is still on its way to the server stays as you see it
    const n = stepOf(tales(), o.id); if (o.out.length || o.i === n && o.play !== undefined) return; o.i = n; o.step = o.row.steps[n] ?? null; o.play = o.step ? createPlay(o.step) : null; o.held = -1; if (o.art) { lay(o); o.art.cast?.(o.F, o.A, done(o) ? 'done' : o.i); }
  }
  const kept = (o, name) => o.row.steps.some((s, i) => s.keeps === name && i < o.i);
  function lay(o) { for (const s of o.row.steps) if (s.kind === 'place') { const l = o.art.things?.place ?? [], now = o.step === s, over = o.row.steps.indexOf(s) < o.i; l.forEach((m, i) => { m.visible = true; const at = now ? o.play.state.indexOf(i) : over ? s.holes.findIndex((h, k) => (s.any ? k === i : h.takes === i)) : -1; put(o, s, m, i, at); }); } }
  function put(o, s, m, i, hole) { const q = hole >= 0 ? s.holes[hole].at : s.things[i].at, y = hole >= 0 ? o.art.holeY?.(hole) : o.art.thingY?.(i); m.position.set(q[0], y ?? ground(...q), q[1]); m.rotation.set(0, i * 1.7, 0); if (hole >= 0 && o.art.gone) m.visible = false; }
  // ------------------------------------------------------------ to the server, in order; without a connection it waits
  function send(o) {
    if (!o.out.length || o.sending || o.wait > 0) return; const q = o.out[0]; o.sending = true;
    store.do('tale', q).then(a => { o.sending = false; o.out.shift(); if (closed) return; if (a?.page) o.page = true; sync(o); send(o); }, e => { o.sending = false; if (closed) return; if (['network', 'slow', 'refused'].includes(e.code)) { o.wait = 4; return; } o.out.length = 0; o.play = undefined; sync(o); });
  }
  function over(o, at) { // a step is done
    const s = o.step, last = o.i === o.row.steps.length - 1; o.out.push({ id: o.id, step: o.i, at: [+me.x.toFixed(2), +me.z.toFixed(2)], answer: o.play.answer() }); send(o); o.i++; o.step = o.row.steps[o.i] ?? null; o.play = o.step ? createPlay(o.step) : null; X.feel?.tick?.(20); fx?.burst?.(last ? 'glow' : 'sparkle', at[0], (at[2] ?? ground(at[0], at[1])) + .8, at[1]); sound('pick', { vol: .7 }, at[0], at[1]);
    if (s.say) say(o, o.A[s.by] ?? lead(o), s.say, 4.8); if (last) finish(o); else o.art.cast?.(o.F, o.A, o.i);
  }
  const lead = o => o.A[o.art?.speaker ?? ''] ?? Object.values(o.A)[0], nap = s => new Promise(r => setTimeout(r, s * 1000));
  async function finish(o) {
    o.ending = true; await o.art.end?.(o.F, o.A, { nap, sound, fx, gone: () => closed }); if (closed) return; for (const l of o.row.say) { if (closed) return; await say(o, o.A[l[2]] ?? lead(o), l, lasts(t, l)); }
    for (let i = 0; i < 40 && !closed && !o.page && o.out.length; i++) await nap(.5); // the page comes from the server
    o.ending = false; if (closed || hypot(o.at[0] - me.x, o.at[1] - me.z) > 30) return; sound('find', { vol: .8 }, me.x, me.z); ui.say(t('tl.page'), { icon: 'book', ms: 4200 }); visit(o, lead(o), null);
  }
  async function visit(o, a, line) { // a word, the first time a kiss, and then you may ask her along (guest.js)
    if (o.still || !a) return; o.still = true; try { const G = guest(); if (G) await G.visit({ id: o.id, a, line, talk, gone: () => closed || o.d > 40 }); else if (line) await say(o, a, line, lasts(t, line)); } finally { o.still = false; }
  }
  const say = (o, who, line, sec) => talk.say(who, line, sec);
  async function story(id) { try { story_ ??= (await import('./tales/book.js')).createStory({ ui, t, store, told, audio: X.audio, save, rest: X.rest }); if (!closed) story_.open(id); } catch { /* the page is in the book; it opens another time */ } }
  // ------------------------------------------------------------ what you can do here
  const N = {}; function offer(o, id, x, z, y, r, icon, label, name, use) { const d = hypot(x - me.x, z - me.z); if (d > r || abs(y - me.y) > 1.7 || near && near.d <= d) return; near = Object.assign(N, { id: o.id + '.' + id, d, x, y, z, icon, label, name, use }); }
  const L = (s, k, d) => t.of(s[k] ?? d);
  function touch(o, i, what) {
    const s = o.step, r = o.play.touch(i, what); if (r === 'no') return; const q = s.kind === 'place' ? (what === 'hole' ? s.holes[i] : s.things[i]) : s.kind === 'turn' ? s.parts[i] : s.spots[i], [x, z] = q.at;
    if (s.kind === 'place') { const m = o.art.things.place; if (what === 'hole') { if (r !== 'wrong') { put(o, s, m[o.held], o.held, i); o.held = -1; sound('check', { vol: .7 }, x, z); fx?.burst?.('puff', x, m[0].position.y + .1, z); } } else { if (o.held >= 0) put(o, s, m[o.held], o.held, -1); o.held = i; sound('pick', { vol: .6 }, x, z); } }
    else if (s.kind === 'repeat') { sound('note', { n: q.note, on: 'bl', vol: .8 }, x, z); (o.bump ??= {})[i] = 1; if (r === 'wrong') { o.demo = 1.1; } }
    else if (s.kind === 'turn') sound('note', { n: 3 + i * 2 + (o.play.state[i] === s.parts[i].goal ? 7 : 0), on: 'gz', vol: .6 }, x, z);
    if (r === 'done') over(o, [x, z]);
  }
  function offers(o) {
    const s = o.step; if (o.ending || !o.F) return; const y = q => o.art.floorY?.(q[0], q[1]) ?? ground(...q);
    if (!s) { const a = lead(o); if (a?.on && !talk.asks && !o.still && !walks(o) && !a.taken) offer(o, 'talk', a.x, a.z, a.y, 2.6, 'person', t('tl.talk'), t.of(o.row.who), () => { const W = o.row.away && o.at !== o.row.at ? o.row.away : o.row.later, l = W[o.talk++ % W.length]; a.play('wave', { once: true }); visit(o, a, l); }); return; }
    const r = min(s.r ?? 2, 2 + REACH);
    if (s.kind === 'turn') s.parts.forEach((q, i) => { if (o.play.state[i] !== q.goal) offer(o, 't' + i, ...[q.at[0], q.at[1]], y(q.at), r, ICON.turn, L(s, 'label'), '', () => touch(o, i)); });
    else if (s.kind === 'repeat' || s.kind === 'light') s.spots.forEach((q, i) => offer(o, 's' + i, q.at[0], q.at[1], y(q.at), r, ICON[s.kind], L(s, 'label'), '', () => touch(o, i)));
    if (s.kind === 'repeat' && !(o.demo > 0) && near?.id.startsWith(o.id + '.s')) { const i = +near.id.split('.s').pop(); (o.bump ??= {})[i] = max(o.bump[i] ?? 0, .32); } // the one your hand is at glows a little: the rosebuds stand so close together that you rang the one beside it
    if (s.kind === 'place') { if (o.held < 0) s.things.forEach((q, i) => { if (!o.play.state.includes(i)) offer(o, 'p' + i, q.at[0], q.at[1], y(q.at), r, ICON.place, L(s, 'label'), '', () => touch(o, i)); }); else s.holes.forEach((q, i) => { if (o.play.state[i] === null) offer(o, 'h' + i, q.at[0], q.at[1], y(q.at), r + .3, ICON.hole, L(s, 'put'), '', () => touch(o, i, 'hole')); }); }
  }
  function asks(o) { // what she says before you did anything: once when you come close, and again when you were away
    const s = o.step; if (!s?.ask || o.ending || talk.on) return; const at = s.at ?? o.row.at, e = hypot(at[0] - me.x, at[1] - me.z) + (s.at && abs(ground(...at) - me.y) > 3 ? 99 : 0) /* under the rock is not on it */, q = (o.said ??= {})[o.i] ??= { t: -99, gone: true }; if (e > 14) q.gone = true; if (e < 6 && q.gone && T - q.t > 20) { q.t = T; q.gone = false; say(o, o.art.voice?.() ?? lead(o), s.ask, 4.6); }
  }
  function washed(o) { // the sea comes in: who stands low goes back to the last dry stone, or to the beach
    const s = o.step, P = o.art.path; if (!s.tide || !P || !o.play.state.length || !(tideAt(T) > .8) || !P.inSea(me.x, me.z) || me.y > bare(me.x, me.z) + HIGH + .05) return; let i = o.play.state.length - 1; while (i > 0 && s.tops[i] < HIGH) i--; const q = s.points[i];
    fx?.burst?.('splash', me.x, me.y + .4, me.z); sound('splash', { vol: .7 }, me.x, me.z); Object.assign(p, { x: q[0], y: P.y[i] + .1, z: q[1], vx: 0, vy: 0, vz: 0, ground: null }); X.feel?.tick?.(12); o.play = createPlay(s); for (let k = 0; k <= i; k++) o.play.touch(k);
  }
  function late(o) { // against the clock: from the first stone on
    const s = o.step; if (!s.clock || !o.play.state.length) return void (o.t0 = null); o.t0 ??= T; if (T - o.t0 < s.clock) return; o.play = createPlay(s); o.t0 = null; sound('splash', { vol: .5 }, ...s.points[0]); say(o, o.art.voice?.() ?? lead(o), s.late ?? ['Ribbit! (Too slow. Once more, from the first leaf.)', '呱！（太慢了。从第一片荷叶再来一次。）'], 2.6);
  }
  function route(o) { washed(o); late(o); const s = o.step, i = o.play.state.length, q = s.points[i]; if (!q || !p.ground || hypot(q[0] - me.x, q[1] - me.z) > s.r || s.tops && me.y < (o.art.path?.y[i] ?? ground(...q) + s.tops[i]) - .25) return; const r = o.play.touch(i); if (r === 'no') return; sound('note', { n: i * 2, on: 'gz', vol: .7 }, ...q); fx?.burst?.('dust', q[0], me.y + .05, q[1]); (o.bump ??= {})[i] = 1; if (r === 'done') over(o, [q[0], q[1], me.y]); }
  function demo(o, dt) { // she shows the tune: by itself when you come near, and again after a wrong one
    const s = o.step; if (o.demo === undefined && hypot(o.at[0] - me.x, o.at[1] - me.z) < 6.5) o.demo = .8; if (o.demo === undefined || o.demo === null) return; const was = o.demo; o.demo -= dt; if (o.play.state.length) { o.demo = null; o.again = 14; return; } if (was > 0 && o.demo <= 0) { o.tune ??= 0; const i = s.tune[o.tune]; if (i === undefined) { o.tune = 0; o.demo = null; o.again = 9; return; } sound('note', { n: s.spots[i].note, on: 'bl', vol: .75 }, ...s.spots[i].at); (o.bump ??= {})[i] = 1; const a = lead(o); a?.play?.('point', { once: true, speed: 1.6 }); o.tune++; o.demo = .85; }
  }
  // ------------------------------------------------------------ a corner comes when you are near
  async function load(o) {
    o.coming = true; try {
      const [m, f, l] = await Promise.all([import(`./tales/${o.id}.js`), import('./folk.js'), import('./tales/looks.js')]); if (closed) return; const A = await m.build({ row: o.row, look, U: look.U, C, w, fx, low, ground, solid: q => { const s = C.more({ kind: 'cyl', look: 'none', turns: !!q.yaw || undefined /* without it the body lies along x and z, whatever the yaw: you walked through the shelves of the reader */, lens: q.h > 2.7 && q.r > .4 || undefined /* a row of these is a wall to the lens too: it stood outside the shell while you were in it */, ...q }); o.solids.push(s); return s; }, B: bench({ row: o.row, look, ground }), THREE });
      const hold = firm(look, A.group, o.solids), F = await l.people({ createFolk: f.createFolk, w, look, kinds: A.kinds }); if (closed) { F.dispose(); A.dispose?.(); return; } o.F = F; for (const k of A.kinds) { o.A[k] = F.make(k); o.A[k].show(false); } o.art = A; for (const s of o.row.steps) if (s.keeps) { o.k[s.keeps] = kept(o, s.keeps) ? 1 : 0; A.keep?.[s.keeps]?.(o.k[s.keeps]); } w.scene.add(A.group); o.firm = hold; lay(o); A.cast(F, o.A, done(o) ? 'done' : o.i);
    } catch (e) { console.warn('sky: without the tale of ' + o.id, e?.message); o.sad = T + 30; } o.coming = false;
  }
  for (const o of all) sync(o); const off = store.on(() => { if (!closed) for (const o of all) sync(o); });
  return {
    get near() { return near; }, get talks() { return talk.on || talk.asks; } /* echo/small */, all, story, get run() { return !busy() && all.some(o => o.art && (o.still || o.ending || done(o) && o.d < 7 && !walks(o)) /* with her it is peaceful: nobody starts a fight there */) || all.some(o => o.art && o.step?.kind === 'route' && o.step === o.art.way && (o.play?.state.length || hypot(o.step.points[0][0] - me.x, o.step.points[0][1] - me.z) < 3.2)); }, get foes() { return foesOf(land, tales()).filter(w => all.some(o => o.id === w.place.tale && o.i === w.place.step && o.art)); },
    update(dt) {
      T += dt; near = null; const free = !busy();
      for (const o of all) {
        let d = 1e9; for (const q of o.places) { const e = hypot(q[0] - me.x, q[1] - me.z); if (e < d) { d = e; o.at = q; } } o.d = d; if (!o.art) { if (d < NEAR && !o.coming && !(o.sad > T)) load(o); continue; }
        if (o.firm?.(dt, me)) o.firm = null; /* solid once you see it */ const on = d < GONE; if (o.art.group.visible !== on) o.art.group.visible = on; if (o.seen_ !== (on || !!o.taken)) o.F.show(o.seen_ = on || !!o.taken); /* carried away from here (carry.js) */ if (!on) { if (o.taken) o.F.update(dt); continue; } if (o.wait > 0 && (o.wait -= dt) <= 0) send(o);
        for (const k in o.k) { const to = kept(o, k) ? 1 : 0; if (o.k[k] !== to) { o.k[k] = to ? min(1, o.k[k] + dt / (o.art.time?.[k] ?? 1.2)) : 0; o.art.keep?.[k]?.(o.k[k]); } }
        if (o.held >= 0) { const m = o.art.things.place[o.held]; m.position.set(me.x + sin(me.yaw) * .42, me.y + .95, me.z + cos(me.yaw) * .42); m.rotation.y = me.yaw; if (d > o.row.r + 16) { put(o, o.step, m, o.held, -1); o.play.held = null; o.held = -1; } }
        if (o.step?.kind === 'route') route(o); if (o.step?.kind === 'fight' && allFell(tales(), o.id, o.i)) { const h = HOMES[`t_${o.id}${o.i}`]; over(o, [h.x, h.z, h.y]); } o.art.path?.update(T, dt, { on: o.step?.kind === 'route' && d < 30 && o.step === o.art.way, i: o.play?.state.length ?? 0, left: o.t0 && o.step?.clock ? 1 - (T - o.t0) / o.step.clock : 1 }); if (o.step?.kind === 'repeat') { demo(o, dt); if (o.again > 0 && (o.again -= dt) <= 0 && !o.play.state.length) { o.demo = undefined; } }
        if (o.bump) for (const i in o.bump) o.bump[i] = max(0, o.bump[i] - dt * 2.2);
        const a = lead(o); if (a?.on && !a.lie && !o.still && !a.taken) { const e = hypot(a.x - me.x, a.z - me.z); if (e < 9) a.look(me.x, me.y + 1.45, me.z); else a.look(null); if (e < 5.5 && e > .6) { const g = Math.atan2(me.x - a.x, me.z - a.z) - a.yaw, h = Math.atan2(sin(g), cos(g)); if (abs(h) > .5) o.turning = 1; if (o.turning) { a.set(a.x, a.y, a.z, a.yaw + h * min(1, dt * 3.5)); if (abs(h) < .08) o.turning = 0; } } if (done(o) && !o.ending) { if (e < 6 && !o.hi) { o.hi = 1; a.play('wave', { once: true }); } else if (e > 14) o.hi = 0; } }
        if (o.art && done(o)) { const g = walks(o); if (g !== !!o.out_) { o.out_ = g; lead(o)?.show(!g); } }
        o.art.update?.(T, dt, { d, step: o.step, i: o.i, done: done(o), A: o.A, F: o.F, me, bump: o.bump ?? {}, play: o.play, hint: o.demo > 0 || o.ending ? -1 : o.play?.next ?? -1 /* what comes next may show itself, but not while she plays the tune */, ending: o.ending, sound }); o.F.update(dt); if (free) { offers(o); asks(o); }
      }
      talk.update(dt);
    },
    stop() {}, dispose() { closed = true; off(); talk.dispose(); story_?.close(); for (const o of all) { for (const s of o.solids) s.away?.(); if (o.art) { w.scene.remove(o.art.group); o.art.dispose?.(); } o.F?.dispose(); } },
  };
}

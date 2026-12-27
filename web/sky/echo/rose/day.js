// WOLKENTUIN, The Hundred-Year Night: the one awake day. The ghosts are out on the lawn in the sun and dance a waltz; you may join in for as long as you like.
// Elowen stands beside it: talk to her, and she tells both films again. Nobody fights here, nothing is earned, nothing is missed.
//   const D = createRoseDay(X, { step: () => 'day' | ..., films: { wings: async () => {}, forest: async () => {} }, waltz: on => bool })     D.update(dt)   D.dispose()
//     waltz: the real music of the land, when it is there: true when it plays. Without it our own small tune sounds.
import { createVoice } from './voice.js';
import { floorAt } from '../../sim.js';
import { hold } from '../dance_body.js';
import { createHats } from './hats.js';
import { MOVES, G } from '../folk_moves.js';
import { BAR, BASS, COUPLES, ELOWEN, LAMPS, LAWN, TUNE, WAITS, WORDS, couple, rise, thin } from './house_plan.js';
const { sin, cos, hypot, atan2, PI, min, max, exp } = Math, ease = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); }, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), FAR = 46, FARTHER = 58, BEAT = BAR / 3;
export const OUT = 0.55; // how far you push the stick before you step out of the dance
MOVES.any.waltz = (P, g, t, { hand }) => { hand(g, 0, -.34, 1.24, .30, 'open'); hand(g, 1, -.10, 1.16, .34, 'open'); g[G.sit] = 0; g[G.lean] = -.04; g[G.swing] = 0; g[G.roll] = sin(t / BAR * PI) * .06; P.face = t % 9 < 6 ? 'happy' : 'open'; };

export function createRoseDay(X, { step = () => 0, films = {}, waltz = null } = {}) {
  const { store, w, C, me, p, ui, t, parts = {} } = X, talk = createVoice({ ui, t, w, me }), word = k => t.of(WORDS[k]), fig = X.X; let H = null, hats = null, T = 0, gone = false, near = null, doing = false, E = null, eComing = false, k = 0, on = false, note = 0, noteT = 0, bass = 0, bassT = 0, music = false, said = 6, line = 0, eSaid = false; const from = { x: 0, z: 0, yaw: 0 }, o = {}, mine = { x: 0, y: 0, z: 0, yaw: 0, up: 0 }, y = {};
  const dist = q => hypot(me.x - q.x, me.z - q.z), ground = (x, z) => { const v = floorAt(C, x, z, 3); return Number.isFinite(v) ? v : 0; }, yL = ground(LAWN.x, LAWN.z);
  // ------------------------------------------------------------ the music: soft, and only near the floor
  function tune(dt) {
    const d = dist(LAWN); if (waltz) { const want = d < 26; if (want !== music) music = !!waltz(want) && want; if (music) return; } if (d > 18) { note = bass = 0; noteT = bassT = 0; return; } const v = .34 * (1 - d / 20), at = [LAWN.x, yL + 1, LAWN.z];
    if ((noteT -= dt) <= 0) { const [n, b] = TUNE[note]; H.play('note', { at, pitch: 2 ** (n / 12), vol: v }); noteT += b * BEAT; note = (note + 1) % TUNE.length; } if ((bassT -= dt) <= 0) { const b = bass % 3, n = BASS[Math.floor(bass / 3) % BASS.length]; H.play('note', { at, pitch: 2 ** ((b ? n + (b === 1 ? 7 : 12) : n) / 12), vol: v * (b ? .32 : .6) }); bassT += BEAT; bass++; }
  }
  // ------------------------------------------------------------ who is where
  const who = q => (q === 'butler' ? H.butler : H.guests[q]);
  const set = (a, x, z, yaw, up, lift = 0) => { const u = a.kind === 'lady' || a.kind === 'butler' ? 0 : lift; a.set(x, ground(x, z) + up + u, z, yaw); };
  let half = 0; const slot = () => couple(T + half * BAR * 6, 2, o); // the couple you are in: does a friend dance already, then across the floor from them
  const friend = () => { for (const q of parts.friends?.dots || []) if (hypot(q.x - LAWN.x, q.z - LAWN.z) < LAWN.r + .4) return q; return null; };
  function enter() { const L = parts.resto; if (!L?.host || !L.house || !L.folk || L.busy || parts.combat?.on) return; const h = L.host(Q); if (!h) return; H = h; for (const a of [...H.guests, H.butler]) { a.fade(1); a.show(true); a.mood('happy'); a.born = true; a.look(null); } COUPLES.flat().forEach(q => who(q).play('waltz')); LAMPS.forEach(i => H.guests[i].play('float')); H.guests[WAITS].play('float');
    hats = createHats({ w }); for (let i = 0; i < 8; i++) { const a = i * .785 + .3 * sin(i * 3), r = LAWN.r + 2.5 + .5 * sin(i * 5), x = LAWN.x + sin(a) * r, z = LAWN.z + cos(a) * r; hats.lie(i, { x, y: ground(x, z), z, yaw: i * 2.3 }); } hats.update(0, w.camera.position); } // eight hats in the grass, and nobody looks at them
  function leave() { if (!H) return; step_out(true); talk.stop(); if (music) { waltz?.(false); music = false; } E?.end(); E = null; near = null; hats?.dispose(); hats = null; const L = parts.resto; if (L?.hosted === Q) L.host(null); H = null; }
  const all = () => [...H.guests, H.butler];
  function ghosts(dt) {
    for (const a of all()) a.fade(thin(a, w.camera.position));
    COUPLES.forEach(([a, b], i) => { couple(T, i, o); const A = who(a), Z = who(b), up = .05 + o.up; set(A, o.ax, o.az, o.ay, up, .3); set(Z, o.bx, o.bz, o.by, up, .3); });
    LAMPS.forEach((g, i) => { const a = i * 2.09 + T * .05, r = LAWN.r + 1.9, A = H.guests[g], x = LAWN.x + sin(a) * r, z = LAWN.z + cos(a) * r; set(A, x, z, a + PI, .9 + .16 * sin(T * PI / BAR + i * 2), 0); });
    const A = H.guests[WAITS]; if (!on && k <= 0) { const x = LAWN.x + LAWN.r + 1.7, z = LAWN.z + 1.6, d = hypot(me.x - x, me.z - z); y.x = calm(y.x ?? x, x, dt); y.z = calm(y.z ?? z, z, dt); const to = d < 7 ? atan2(me.x - y.x, me.z - y.z) : atan2(LAWN.x - x, LAWN.z - z); y.yaw = (y.yaw ?? to) + wrap(to - (y.yaw ?? to)) * (1 - exp(-4 * dt)); set(A, y.x, y.z, y.yaw, .06 + rise(T)); A.look(d < 7 ? me.x : null, me.y + 1.5, me.z); if (d < 4.5 && !y.hi) { y.hi = true; A.play('wave', { once: true }); } if (d > 9) y.hi = false; }
    if ((said -= dt) < 0 && !talk.on && !talk.asks && !doing && dist(LAWN) < 9) { said = 15; const L = on ? ['d_3', 'd_2'] : ['d_6', 'd_5', 'd_0', 'd_4', 'd_1', 'd_2'], l = L[line++ % L.length]; talk.say(l === 'd_0' ? H.butler : l === 'd_4' ? H.guests[LAMPS[0]] : l === 'd_1' ? H.guests[COUPLES[1][0]] : A, WORDS[l]); }
  }
  const calm = (a, b, dt) => a + (b - a) * (1 - exp(-3 * dt));
  // ------------------------------------------------------------ you
  const body = c => { const u = ease(k), h = max(.7, (c.bones.hips.position.y || .9) / .9); hold(c, 'l', [.36 * h, 1.22 * h, .32 * h], u); hold(c, 'r', [-.12 * h, 1.12 * h, .36 * h], u); };
  function step_in() { if (on || !p.ground) return; on = true; k = 0; const f = friend(); half = 0; if (f) { slot(); if (hypot(o.ax - f.x, o.az - f.z) < LAWN.r) half = 1; } from.x = me.x; from.z = me.z; from.yaw = me.yaw; const A = H.guests[WAITS]; y.fx = A.x; y.fz = A.z; y.fyaw = A.yaw; A.look(null); A.play('waltz'); H.play('fold'); }
  function step_out(quick) { if (!on) return; on = false; k = 0; if (fig?.body === body) fig.body = null; if (fig?.face === 'happy') fig.face = undefined; const A = H?.guests[WAITS]; if (A) { y.x = A.x; y.z = A.z; y.yaw = A.yaw; A.play(quick ? 'float' : 'bow', { once: !quick }); } p.x = mine.x; p.z = mine.z; p.y = mine.y; p.vx = p.vy = p.vz = 0; p.yaw = mine.yaw; if (!quick && A) talk.say(A, WORDS.d_3); said = 14; }
  function dancing(dt) { if (!on) return; k = min(1, k + dt / 1.1); const u = ease(k), A = H.guests[WAITS], up = rise(T); slot(); mine.x = from.x + (o.ax - from.x) * u; mine.z = from.z + (o.az - from.z) * u; mine.yaw = from.yaw + wrap(o.ay - from.yaw) * u; mine.y = ground(mine.x, mine.z); mine.up = max(0, up) * u; set(A, y.fx + (o.bx - y.fx) * u, y.fz + (o.bz - y.fz) * u, y.fyaw + wrap(o.by - y.fyaw) * u, .05 + up); p.x = mine.x; p.z = mine.z; p.y = mine.y; p.vx = p.vy = p.vz = 0; p.yaw = mine.yaw; }
  // ------------------------------------------------------------ Elowen. She walks with you? Then she stays with you, and you ask her there
  const asGuest = () => (parts.guest?.id === 'thorn' ? parts.guest.figure?.P : null);
  function elowen(dt) {
    if (asGuest()) { if (E) { E.end(); E = null; } return; } if (!E) { if (!eComing) { eComing = true; import('../tales/figure.js').then(m => m.createFigure({ w, id: 'thorn' })).then(B => { if (!H || gone || asGuest()) return B.end(); E = B; E.place(ELOWEN.x, ground(ELOWEN.x, ELOWEN.z), ELOWEN.z, ELOWEN.yaw).fade(1); }).catch(e => console.warn('sky: rose', e?.message)).finally(() => { eComing = false; }); } return; }
    for (const q of parts.tales?.all || []) if (q.id === 'thorn' && !q.run) for (const n in q.A || {}) if (q.A[n].on) q.A[n].show(false); // she is here today, not in her bed
    const d = dist(ELOWEN), P = E.P, to = d < 6 ? atan2(me.x - ELOWEN.x, me.z - ELOWEN.z) : atan2(LAWN.x - ELOWEN.x, LAWN.z - ELOWEN.z); E.place(ELOWEN.x, ground(ELOWEN.x, ELOWEN.z), ELOWEN.z, E.yaw + wrap(to - E.yaw) * (1 - exp(-3 * dt))); if (d < 6) E.lookAt(me.x, me.y + 1.5, me.z); else { E.lookAt(null); if (T > (y.clap ?? 5)) { y.clap = T + 11; P.play('clap', { once: true }); } } E.update(dt);
  }
  async function chat() { const P = asGuest() || E?.P; if (!P) return; if (!eSaid) { eSaid = true; await talk.say(P, WORDS.e_1); if (!H) return; } const has = [films.wings && 'wings', films.forest && 'forest', films.truth && 'truth'].filter(Boolean); if (!has.length) return void await talk.say(P, WORDS.e_1); const v = await talk.ask(P, WORDS.e_2, [...has.map(k => WORDS[{ wings: 'f_1', forest: 'f_2', truth: 'f_3' }[k]]), WORDS.f_0]); if (!H) return; await films[has[v]]?.(); }
  const first = () => { if (near && near.d > -1) near.d -= 1.5; }; // before your own animal, that stands close by
  const N = {}, put = (id, q, r, icon, label, name, use) => { const d = dist(q); if (d < r && (!near || d < near.d)) near = Object.assign(N, { id, d, x: q.x, y: q.y ?? me.y, z: q.z, icon, label: word(label), name: name && word(name), use: () => { if (doing) return; doing = true; Promise.resolve(use()).catch(e => console.warn('sky: rose', e?.message)).finally(() => { doing = false; }); } }); };
  function offers() { near = null; if (!H || doing || talk.asks) return; if (on) { near = Object.assign(N, { id: 'rose.stop', d: 0, x: me.x, y: me.y, z: me.z, icon: 'hand', label: word('stop'), name: '', use: () => step_out() }); return; } if (Math.abs(me.y - yL) > 2) return; put('rose.dance', H.guests[WAITS], 2.6, 'heart', 'dance', 'lady', step_in); const g = asGuest(); if (g ? dist(LAWN) < 9 : E) put('rose.elowen', g || ELOWEN, 2.4, 'person', 'talk', 'elowen', chat); first(); }
  const Q = {
    get near() { return near; }, get busy() { return on; }, get holds() { return false; }, get wish() { return null; }, get state() { return { step: 'day', on, k: +k.toFixed(2), elowen: !!E, music, asks: talk.asks }; }, warm: () => 1,
    hands(r) { if (on && k >= 1 && hypot(r?.x || 0, r?.z || 0) > OUT) step_out(); }, stop() { step_out(true); }, dispose() { leave(); },
    pose(at, x) { if (!on) return false; at.x = mine.x; at.y = mine.y + mine.up; at.z = mine.z; at.yaw = mine.yaw; at.vx = at.vy = at.vz = 0; at.moving = false; if (x) { x.x = at.x; x.y = at.y; x.z = at.z; x.yaw = at.yaw; x.anim = 'idle'; x.body = body; x.face = 'happy'; } return true; },
    update(dt) { if (!H) return; T = store ? store.now() / 1000 % 36000 : T + dt; /* by the clock: a friend sees the same dance */ if (on && (parts.combat?.on || p.dead > 0)) step_out(true); dancing(dt); ghosts(dt); elowen(dt); tune(dt); offers(); },
  };
  return { get her() { return E; }, get on() { return !!H; }, get state() { return Q.state; }, get talk() { return talk; }, update(dt) { if (gone) return; const d = dist(LAWN), want = step() === 'day' && d < (H ? FARTHER : FAR); if (want !== !!H && !doing) want ? enter() : leave(); talk.update(dt); }, dispose() { gone = true; leave(); talk.dispose(); } };
}

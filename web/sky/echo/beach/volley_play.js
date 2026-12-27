// Coral Beach, the match: puts the rules (volley.js), the picture (volley_view.js), the bodies (volley_body.js), your finger (../ball/swing.js) and the friends (volley_net.js) together.
//   const M = createMatch({ X, L, crowd })    M.offer(add) the little "Play" sign    M.busy M.live    M.update(dt) M.pose(at, x) M.hands(r) M.stop()    M.team(team, ball, t) the figures    M.mate(F, V) a friend    M.join(table) the words
import { createVolley } from './volley.js';
import { createView } from './volley_view.js';
import { createRoster, ID } from './volley_net.js';
import { heroOf, moveOf, tipOf } from './volley_body.js';
import { SOUNDS } from './volley_sound.js';
import { sayer } from './volley_texts.js';
import { createSwing, windowOf } from '../ball/swing.js';
import { heading } from '../../camera.js';
import { fresh } from '../dances.js';
import { pose } from '../dance_body.js';
import { COURT as K } from '../../places/skerry_beach.js';
const { sin, cos, min, max, hypot, PI, abs, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const BUSY = 'beach.volley'; const KEY = 'sky.volley'; // how good the other side is: kept on this phone
export function createMatch({ X, L, crowd }) {
  const { C, w, p, ui, me, cam } = X, t = sayer(X.t), g = C.ground, F = X.X, V = createVolley({ court: K, ground: g, seed: 1 + (Date.now() % 1e6) }), W = createView({ X, L, court: K }), S = createSwing({ root: X.root }), P = fresh(), clock = () => X.same?.now?.() ?? Date.now(); let table = null, off = null, mine = -1, live = false, out = 0, cool = 0, balls = 0, hits = 0, body = null, thin = 1, k = 0, dir = { x: 0, z: 0 }, stick = null, told = {}, sand = [0, 0, 0, 0], air = [0, 0, 0, 0], T = 0, stopped = 0;
  const N = createRoster({ V, id: () => table?.me || '', send: m => table?.send(m), now: clock, seen: () => !!table?.list?.().some(q => { const F = table.who?.(q.id); return F?.x != null && hypot(F.x - K.x, F.z - K.z) < 45; }), moved(i) { mine = i; if (i < 0) leave(true); } });
  const sound = (n, o) => X.sound?.has?.(n) && X.sound.play(n, o), at = (n, x, z, vol = 1, pitch = 1) => { const d = hypot(x - me.x, z - me.z); if (d < 34) sound(n, { vol, pitch: pitch * (.96 + .08 * sin(T * 31)), at: [x, g(x, z) + 1, z] }); }, dust = (x, z, n = 5, s = .8) => w.fx?.burst?.('dust', x, g(x, z) + .06, z, { n, scale: s });
  const inside = () => abs(me.x - K.x) < K.hx + .4 && abs(me.z - K.z) < K.hz + .5 && abs(me.y - g(me.x, me.z)) < 1.4, once = (n, key, icon = 'hand') => { if (told[n]) return; told[n] = 1; ui.say(t(key), { icon, ms: 3000 }); };
  // ---- what happens
  const ball = { n: -1, to: -1, off: 0, say: '', wall: -9 }; // the last ball: whose it was, how far you stood from it, what you did wrong. A lost point says why
  function why(e) { // '' or the reason, in one short line
    const l = e.last, my = l?.i === mine; if (e.why === 'net') return my ? t('vb.f_net') : ''; if (e.why === 'out') return my ? t('vb.f_out') : ''; if (l?.kind === 'block' && V.seats[l.i].side === e.win && ball.hit === mine) return t('vb.f_block');
    if (V.n - ball.wall < 2) return t('vb.f_past'); if (ball.to === mine) return ball.say === 'far' || !ball.say && ball.off > .85 ? t('vb.f_far', { n: max(1, ball.off).toFixed(1) }) : t(ball.say ? 'vb.f_' + ball.say : 'vb.f_none'); return ball.to === (mine ^ 1) ? t('vb.f_pal') : '';
  }
  V.on.touch = e => { if (e.kind !== 'block') ball.hit = e.i; const d = e.kind === 'smash' ? 'vb_smash' : e.kind === 'block' ? 'vb_block' : e.kind === 'set' ? 'vb_set' : 'vb_dig'; at(d, e.x, e.z, e.i === mine ? 1 : .7, e.kind === 'smash' ? .9 + .2 * (e.hard || 0) : 1); if (e.i === mine) { X.input?.tick?.(e.kind === 'smash' ? 26 : 12); hits++; } if (e.kind === 'smash') { if (e.hard > .5) { if (e.i === mine && !N.claims.size) stopped = .12; const s = V.seats[e.i]; dust(s.x, s.z, 7, 1); if (e.fire) { X.fx?.burst?.('sparks', e.x, e.y, e.z, { n: 16 }); at('vb_cheer', K.x, K.z, .5); } X.fx?.burst?.('sparks', e.x, e.y, e.z, { n: 8 }); if (mine >= 0) W.shake(e.i === mine && e.q > .9 ? 1 : .5); } } if (e.kind === 'block' && mine >= 0) W.shake(.6); };
  V.on.point = e => {
    const b = V.ball; if (e.why === 'net') at('vb_net', b.x, b.z); else { at('vb_sand', b.x, b.z); dust(b.x, b.z, e.last?.kind === 'smash' ? 16 : 9, 1.2); } if (e.replay) cheer(); at('vb_clap', K.x, K.z, e.replay ? 1 : .6); if (mine < 0) return; const won = V.seats[mine].side === e.win; sound(won ? 'vb_point' : 'vb_lost', { vol: .8 }); const m = e.last?.kind, own = e.last && V.seats[e.last.i].side === e.win;
    const us = V.seats[mine].side < 0 ? 0 : 1; W.sign(t(e.why === 'out' ? 'vb.out' : e.why === 'net' ? 'vb.net' : m === 'smash' && own && e.last.fire ? 'vb.p_fire' : m === 'smash' && own ? 'vb.p_smash' : m === 'block' && own ? 'vb.p_block' : e.strokes > 12 ? 'vb.p_long' : won ? 'vb.p_us' : 'vb.p_them', { n: e.strokes }), [e.score[us], e.score[1 - us]], won ? '' : why(e));
  };
  function cheer() { at('vb_cheer', K.x, K.z, .9); for (const q of crowd()?.list || []) if (!q.play && !q.tip && ['talk', 'idle', 'bcone', 'mnod'].includes(q.a.move) && hypot(q.x - K.x, q.z - K.z) < 24) q.a.play('cheer', { once: true }); }
  V.on.over = e => { if (mine < 0) return; keep(); W.sign(t(V.seats[mine].side === e.win ? 'vb.win' : 'vb.lose', { a: max(...e.score), b: min(...e.score) }), null, alone() ? t('vb.rank', { n: V.rank }) : ''); };
  const store = X.root.ownerDocument.defaultView, keep = () => { try { store.localStorage.setItem(KEY, V.level.toFixed(2)); } catch { /* closed */ } }, kept = () => { try { return +store.localStorage.getItem(KEY) || .3; } catch { return .3; } }, alone = () => V.seats.every(s => s.who === 'bot' || s.side === V.seats[mine].side); // nobody of us on the other side
  V.on.judge = (h, i, k) => { if (i === mine) { if (k === 'block') ball.wall = V.n; else ball.say = h === 'miss' ? V.left(i) > 0 ? 'early' : 'late' : h === 'far' ? 'far' : ''; ball.n = V.n; W.judge(t('vb.' + h), h === 'perfect' ? '#ffd34d' : h === 'good' ? '#c8f7c0' : '#ffc2b0'); } };
  // ---- coming and going
  const swap = i => { const q = crowd()?.team?.[i]; if (q) q.waits = true; };
  function go(on) { if (on === live) return; live = on; const Q = crowd()?.game; if (on) { if (Q) V.seats.forEach((s, i) => { const o = Q.players[i]; s.x = o.x; s.z = o.z; s.yaw = o.yaw; }); W.reset(); V.start(mine >= 0 ? mine : 0); } else { if (Q) V.seats.forEach((s, i) => { const o = Q.players[i]; o.x = s.x; o.z = s.z; o.yaw = s.yaw; }); W.hide(); } }
  const pet = on => { const o = X.pack?.(); o?.calm?.(on); if (on) o?.aside?.(); }; // your animal is not in the way on the court; it is back beside you when you leave
  function play() {
    if (mine >= 0) return; const side = me.x < K.x ? -1 : 1, two = V.seats.filter(s => s.side === side && s.who === 'bot').sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z)), i = two[0]?.i ?? N.free(side); if (i < 0) return ui.say(t('vb.full'), { icon: 'person', ms: 2200 }); if (X.dance?.()?.dance) X.dance().stop?.();
    const first = !N.live; mine = i; if (first) { go(true); V.level = kept(); V.start(i); } Object.assign(V.seats[i], { x: me.x, z: me.z, vx: 0, vz: 0, yaw: p.yaw }); if (first && V.server === i) { const q = V.spot(i); if (q) [V.seats[i].x, V.seats[i].z] = q; } /* the first serve is yours: on the line, as between two points */ N.sit(i); swap(i); pet(true); S.on({ from: .42, quick: true }); W.show(true); if (first) W.sign(t('vb.rank', { n: V.rank })); hits = 0; out = 0; X.input?.reset?.(); once('go', 'vb.how');
  }
  function leave(silent) {
    if (mine < 0 && !silent) return; if (mine >= 0 && !X.quiet?.()) pet(false); /* a fight has sent it aside itself */ const s = mine >= 0 ? V.seats[mine] : null; if (s) { p.x = s.x; p.z = s.z; p.y = g(p.x, p.z); p.vx = p.vz = p.vy = 0; p.yaw = s.yaw; cam.yaw = -s.side * PI / 2; cam.pitch = .22; cam.glide?.(.5); } if (!silent) N.stand(); mine = -1; stick = null; S.off(); W.show(false); cool = 1.2; F.face = undefined; F.anim = null; if (!N.live) go(false);
  }
  W.x.onclick = () => leave(); W.end.firstChild.onclick = () => { S.clear(); V.again(); };
  // the legs of the beast that carries the land lie out of sight under the shore, but are always drawn: 7000 triangles you do not see from the court (in the look back you do)
  let beast = null; const hide = on => { if (on === !!beast) return; if (!on) { for (const o of beast) o.visible = true; beast = null; return; } beast = ['lt_limbs'].map(n => w.scene.getObjectByName?.('turtle')?.getObjectByName(n)).filter(o => o?.visible); for (const o of beast) o.visible = false; };
  // what hangs on your back and at your belt waits beside the court: you play with free hands
  const laid = new Set(), lay = on => { const c = X.you; if (!on) { for (const o of laid) o.visible = true; laid.clear(); return; } const off = o => { if (o && o.visible) { laid.add(o); o.visible = false; } }; off(c.umb); for (const b of ['chest', 'spine', 'hips', 'hand_l', 'hand_r']) for (const o of c.bones?.[b]?.children || []) if (!o.isBone) off(o); };
  const end = ui.each(dt => { hide(mine >= 0 && !(W.back > 0)); if (mine >= 0) lay(true); else if (laid.size) lay(false); if (mine >= 0 || W.on > 0) W.lens(V, mine, dt, mine >= 0); });
  // one finger, one stroke: it counts when the finger comes down; does it go on into a swipe, then that says where to. Only a serve waits for the finger to go up, so it can be aimed
  let heard = null, wound = false; function finger(s) {
    const n = V.need(mine), W_ = turned(s, n); if (s.after) { if (wound) { wound = false; if (n === 'serve') V.swing(W_, mine); } else if (!s.tap) V.aim(W_, mine); return; } wound = false;
    if (W.back > 0 || V.phase === 'point' && V.T > .7) return V.skip(); if (s.down && n === 'serve') { wound = true; V.lift(mine); return; }
    const us = V.seats[mine].side < 0 ? 0 : 1; if (V.swing(W_, mine, { ago: clamp((performance.now() - s.at) / 1000, 0, .25), wide: min(1.4, windowOf({ balls: hits, behind: V.score[1 - us] - V.score[us] - 1 })) })) { balls++; sound('vb_tap', { vol: .5 }); }
  }
  function gesture() { const n = V.need(mine), l = n === 'serve' ? 0 : V.left(mine); return !n || V.seats[mine].whiff || W.back > 0 || n === 'block' && (V.off(mine) > 1.6 || l > .9) ? ['', '', 9] : ['tap', t('vb.' + n), max(0, l)]; }
  // a swipe points on the glass; the court lies turned under it
  const turned = (s, n) => { if (!['dig', 'dive', 'set'].includes(n)) return s; const q = W.turn * -V.seats[mine].side, c = cos(q), v = sin(q); return { ...s, dir: s.dir * c + s.lift * v, lift: s.lift * c - s.dir * v }; };
  return {
    V, N, W, S, get mine() { return mine; }, get live() { return live; }, get busy() { return mine >= 0 ? BUSY : ''; }, get hits() { return hits; }, play, leave,
    offer() { if (mine >= 0 || cool > 0 || !inside() || !p.ground) return null; return { id: 'play', d: .1, at: null, icon: 'hand', label: t('vb.play'), use: play }; },
    update(dt) {
      if (heard !== X.sound && X.sound?.soon) { heard = X.sound; heard.soon(Object.keys(SOUNDS)); } T += dt; if (cool > 0) cool -= dt; N.update(dt); if (N.live !== live) go(N.live); if (!live) return; if (mine >= 0 && X.quiet?.()) { leave(); if (!live) return; }
      if (mine >= 0) { for (let s; (s = S.read());) finger(s);
        const q = V.seats[mine], push = stick ? hypot(stick.x, stick.z) : 0, away = push > .6 && (V.dOf(q.side, q.x) > 7.9 && stick.x * q.side > .5 || abs(q.z - K.z) > 4.3 && stick.z * sign(q.z - K.z) > .5); out = away && V.phase !== 'rally' ? out + dt : 0; if (out > .9) { leave(); if (!live) return; } }
      { const f = V.flight; if (mine >= 0 && f) { if (ball.n !== V.n) { ball.n = V.n; ball.say = ''; } ball.to = f.to; if (f.to === mine) ball.off = V.off(mine); } } if (stopped > 0) stopped -= dt; else V.update(dt, stick); if (V.phase === 'over' && mine < 0 && V.host && V.T > 6) V.again();
      const o = W.frame(V, dt, mine); V.seats.forEach((s, i) => { if (s.act === 'dive' && s.at > .16 && sand[i] !== V.n) { sand[i] = V.n; at('vb_sand', s.x, s.z, .7); dust(s.x + sin(s.yaw) * .9, s.z + cos(s.yaw) * .9, 12, 1.2); } if (air[i] && !s.air) dust(s.x, s.z, 5, .7); air[i] = s.air; });
      if (mine >= 0) { const [q, n, l] = gesture(), next = V.next(mine); W.hud(V, mine, q, n, l, next, next && V.rank < 3 ? t('vb.h_' + next) : ''); thin = W.partner(V, mine); const s = o.s[mine]; Object.assign(p, { x: s.x, z: s.z, y: g(s.x, s.z), vx: 0, vy: 0, vz: 0, yaw: s.yaw }); }
    },
    hands(r) { if (mine < 0) return; const s = V.seats[mine]; if (hypot(r.x, r.z) < .2) { stick = null; return; } heading(W.on > .5 ? W.yaw : -s.side * PI / 2, r.x, r.z, dir); stick = dir; },
    // your own body, after its clip
    pose(a, x) {
      if (mine < 0) { if (body && x.body === body) x.body = null; k = 0; return; } const s = W.now.s[mine]; a.x = s.x; a.z = s.z; a.y = g(s.x, s.z) + s.y; a.yaw = x.yaw = s.yaw; p.vx = s.vx; p.vz = s.vz; const run = s.act === 'ready' ? clamp((hypot(s.vx, s.vz) - .8) / 1.2) : 0; k += (1 - run - k) * min(1, X.dt ? X.dt * 12 : .25); x.anim = null; x.face = { smash: 'effort', dive: 'wow', joy: 'happy', joy2: 'happy', sad: 'sad', sad2: 'sad', whiff: 'wow' }[s.act]; x.look = [W.now.b[0], W.now.b[1], W.now.b[2]];
      x.body = body ||= c => { const q = W.now.s[mine]; if (q) pose(c, '', 0, soft(k), heroOf(P, q.act, q.at)); };
    },
    late() { if (mine >= 0) { p.vx = p.vz = 0; } else if (F.look && live === false && k === 0 && F.body == null && told.look) F.look = undefined; },
    // the figures: on the court, or beside it as long as somebody has their place
    team(team, ball, dt) {
      const o = W.now; ball.position.set(...o.b); ball.scale.setScalar(1.95); ball.rotation.set(o.spin, o.spin * .6, 0);
      team.forEach((q, i) => { const s = o.s[i], seat = V.seats[i], bot = seat.who === 'bot'; q.away = clamp((q.away || 0) + (bot ? -dt * 3 : dt * 3)); q.a.show(bot || !(W.back > 0)); q.see = (q.see ?? 1) + ((mine >= 0 && i === (mine ^ 1) && bot ? thin : 1) - (q.see ?? 1)) * min(1, dt * 9); q.a.fade?.(q.see); /* not in front of the lens of the look back */ if (!bot) { const side = seat.side, x = K.x + side * (1.6 + (i & 1) * 1.1), z = K.z + side * (K.hz + 3.2); q.x = x; q.z = z; q.y = undefined; q.yaw = side < 0 ? 0 : PI; /* three metres from the line, on the side of your left thumb */ q.tip = q.lift = 0; q.a.aloft = false; const n = V.phase === 'point' ? 'vclap' : 'idle'; if (q.a.move !== n) q.a.play(n); return; }
        q.x = s.x; q.z = s.z; q.y = s.y > .01 ? g(s.x, s.z) + s.y : undefined; q.yaw = s.yaw; q.a.aloft = s.y > .06; const d = tipOf(s.act, s.at); q.tip = d * 1.38; q.lift = d * .14; const m = moveOf(s.act); if (q.a.move !== m) q.a.play(m); q.a.t = s.at; });
    },
    free(team, ball) { ball.scale.setScalar(1); for (const q of team) { q.a.show(true); q.a.fade?.(1); q.y = undefined; q.a.aloft = false; q.tip = q.lift = 0; if (q.a.move !== 'bready' && !q.a.end) q.a.play('bready'); } },
    // a friend who plays: he is drawn where the ball needs him, not where his last word said
    mate(E, U) {
      const i = live ? V.seats.findIndex(s => s.who === E.P?.id) : -1, B = E.volley ||= { P: fresh(), k: 0, body: null }; E.clear = i >= 0; /* his animal waits elsewhere (mates_walk.js) */ if (i < 0) { if (E.spot) { E.spot = null; if (U.body === B.body) U.body = undefined; } return false; } const s = W.now.s[i]; E.spot = { x: s.x, y: g(s.x, s.z) + s.y, z: s.z, yaw: s.yaw }; U.anim = null; U.look = W.now.b; U.wave = 0; const q = E.p; if (q) { q.vx = s.vx; q.vz = s.vz; q.vy = 0; } B.s = s; const run = s.act === 'ready' ? clamp((hypot(s.vx, s.vz) - .8) / 1.2) : 0; B.k += (1 - run - B.k) * .25; U.face = { smash: 'effort', dive: 'wow', joy: 'happy', joy2: 'happy', sad: 'sad', sad2: 'sad' }[s.act]; U.body = B.body ||= c => pose(c, '', 0, soft(B.k), heroOf(B.P, B.s.act, B.s.at)); return true;
    },
    join(o) { off?.(); off = null; table = o; N.clear(); if (o) { off = o.hear((q, m, again) => { if (m.k === 'v' && m.id === ID && !again) N.hear(q.id, m.w); }); N.lead(); } },
    stop() { leave(); }, dispose() { leave(); lay(false); hide(false); off?.(); end?.(); S.dispose(); W.dispose(); },
  };
}

// WOLKENTUIN: you take a princess or a prince in your arms. The one who walks with you (guest.js), who lives in a corner of the land and has your help behind
// them (tales.js), and the princess of the castle. You walk, run, jump and glide as always. Somebody gets down by themselves at once when a fight begins, and
// for everything your hands are needed for. Who lives here walks home afterwards. How it looks: carry_pose.js. Nothing is kept, nothing is sent but a word.
//   const Y = createCarry(X)    Y.near  for the button    Y.on    Y.toggle()    Y.pose(dt) before and Y.place(dt) after your figure is drawn    Y.calm(on)  a fight begins or is over
//   Y.word  for friends    Y.lens  a little further back    Y.second(o)  the small button to talk
import { floorAt } from '../sim.js';
import { createNav } from './nav.js';
import { createHold } from './carry_pose.js';
import { icon } from '../icons.js';
import { TALE } from './rules/tales.js';
import { hides } from './seat_clear.js';
import { createLifts } from './carry_folk.js'; // and everybody else who is grown up

export const NOD = 0.42, LIFT = 0.8, DOWN = 0.5, SLIP = 0.32, REACH = 2.3, AWAY = 4.5, HOLD = 0.4; // seconds: a nod, up, down, down at once; metres: near enough, and so far off they walk home; seconds down a wall before you need your hands: past the side of a stair you only brush it
const SISTERS = { eira: ['Eira', '霜澜'], tove: ['Tove', '春禾'] }; // two people in one tale
const TURNS = [0, 0.5, -0.5, 1, -1, 1.5, -1.5];
const { hypot, sin, cos, atan2, min, max, abs, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2));

export function createCarry({ C, w, p, X, me, you, parts, root, ui, t, store, audio, fx = null, look = null, free = () => true }) {
  const nav = createNav(C), lifts = createLifts({ parts, me, ui, t, w }), hold = createHold(), N = {}, back = [], safe = { x: p.x, y: p.y, z: p.z }, body = hold.body; let S = null, near = null, fighting = false, still = 0, T = 0, lens = 1, closed = false, slip = 0;
  // S: { id, a: the figure, kind: 'guest' | 'tale' | 'castle', o, step: 'nod' | 'arms' | 'down', t, home }
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./carry.css', import.meta.url).href; document.head.append(css);
  const talk = document.createElement('button'); talk.type = 'button'; talk.className = 'sky-do cy-talk'; talk.innerHTML = `<span class="ic">${icon('person')}</span><b>${t('tl.talk')}</b>`; let also = null; talk.addEventListener('click', e => { e.stopPropagation(); const o = also; also = null; talk.remove(); o?.use(); }); // in the page only while it is offered
  const sound = (n, o) => audio?.play?.(n, o), guest = () => parts.guest;

  // ------------------------------------------------------------ who may be carried
  function* all() {
    const G = guest(); if (G?.id && G.figure && G.ready) yield { id: G.id, kind: 'guest', a: G.figure.P, name: t.of(TALE[G.id]?.who || G.figure.words?.who || '') }; /* the men of the demon castle have no tale */
    for (const o of parts.tales?.all || []) if (o.art && o.step === null && !o.ending && !o.still && !o.taken) for (const k in o.A) { const a = o.A[k]; if (a.on && !a.lie && G?.out !== o.id) yield { id: k === 'tove' ? 'tove' : o.id, kind: 'tale', o, a, name: t.of(SISTERS[k] ?? o.row.who) }; }
    const ice = parts.snow?.free; if (ice) yield ice; const rose = parts.rose?.free; if (rose) yield rose; /* Elowen asleep (rose/night.js) */ // the princess of the ice, in her own story: { id, a, B, name, still, hold(on) } (snow/arms.js)
    const c = G?.castle; if (c?.on && !c.taken) yield { id: 'braid', kind: 'castle', a: c, name: t.of(TALE.braid.who) };
    for (const q of parts.resto?.keep?.hall?.free || []) if (q.a.on && !q.a.taken && G?.out !== q.id) yield { id: q.id, kind: 'hall', a: q.a, name: q.name }; // who stands in the hall of the demon castle: [{ id, a, name }]; it leaves him alone while a.taken
    for (const b of back) if (b.a.on) yield b; yield* lifts.list();
  }
  const drawn = P => !P.stage || !w?.look?.isWaiting?.(P.stage); // on a slow phone somebody stands there before the picture is ready: no empty arms
  function find() {
    near = null; if (S || fighting || !free() || !p.ground || guest()?.busy) return; let best = REACH, soon = null, dn = 5;
    for (const q of all()) { if (!drawn(q.a)) continue; const d = hypot(q.a.x - me.x, q.a.z - me.z); if (d < dn) { dn = d; soon = q.a; } if (d < best && abs(q.a.y - me.y) < 1.3 && (q.kind !== 'guest' && !q.still || still > 0.5 || q.lend && still > 0.25)) { best = d; near = Object.assign(N, { id: q.id, d, x: q.a.x, y: q.a.y, z: q.a.z, icon: 'hand', label: t('do.carry'), name: q.name, q, use: () => Y.take(q) }); } } if (soon) hold.ready(soon);
  }
  // ------------------------------------------------------------ up
  function take(q) {
    if (S || !q || closed || fighting || p.sinking || !free()) return false; if (q.kind === 'guest' && !guest()?.hold(true) || q.hold && !q.hold(true)) return false;
    const i = back.findIndex(b => b.a === q.a), a = q.a, home = i >= 0 ? back.splice(i, 1)[0].home : q.lend ? q.lend() : { x: a.x, y: a.y, z: a.z, yaw: a.yaw };
    S = { id: q.id, kind: q.kind, o: q.o, B: q.B, hold: q.hold, label: q.label, a, name: q.name, asleep: !!q.asleep, home, step: 'nod', t: 0, tags: q.tags, place: q.place, lend: q.lend, free: q.free }; a.taken = true; if (q.o) q.o.taken = a; if (!q.asleep) { a.play('nod'); a.mood('happy'); } near = null; second(null); X.face = 'happy'; sound('tap', { vol: 0.5 }); return true;
  }
  function side(a) { // a place beside you where somebody can stand; over nothing: where you last stood yourself
    const y0 = p.ground ? me.y : floorAt(C, me.x, me.z, me.y + 0.4), base = y0 > me.y - 3 ? { x: me.x, y: y0, z: me.z } : safe;
    for (const r of [0.85, 1.15]) for (const h of [0.5, -0.9, 1.5, -2, PI]) { const x = base.x + sin(me.yaw + h) * r, z = base.z + cos(me.yaw + h) * r; if (nav.free(x, base.y + 0.3, z, 0.28, null) && abs(nav.F - base.y) < 0.8) return { x, y: nav.F, z }; } return base;
  }
  // ------------------------------------------------------------ down. quick: your arms are your own from this very moment
  function drop(quick = false) {
    if (!S || S.step === 'down' && (!quick || S.quick)) return; const q = side(S.a); if (S.step === 'nod') { if (X.body === body) X.body = null; return end(); }
    S.at = { x: q.x, y: q.y, z: q.z, yaw: atan2(me.x - q.x, me.z - q.z) }; if (quick) { hold.loose(S.at); if (X.body === body) X.body = null; S.quick = true; } else hold.down(S.at); S.step = 'down'; S.t = 0; S.k0 = hold.k; S.a.play('idle'); if (!quick) sound('tap', { vol: 0.4 });
  }
  function end() {
    if (!S) return; const s = S, a = s.a; S = null; hold.off(); if (X.body === body) X.body = null; if (X.face === 'happy') X.face = undefined; a.taken = false; if (s.at) { a.fresh = true; a.hy = undefined; a.born = true; a.set(s.at.x, s.at.y, s.at.z, s.at.yaw); } a.play('idle');
    if (s.kind === 'guest') guest()?.hold(false); else if (s.hold) s.hold(false); else { a.taken = true; back.push({ id: s.id, kind: s.kind, o: s.o, a, name: s.name, home: s.home, t: 0, k: 1, still: !!s.lend, tags: s.tags, place: s.place, lend: s.lend, free: s.free }); if (s.lend && s.at) lifts.said(s, s.quick && fighting ? 'fight' : s.far ? 'home' : 'off'); }
  }
  // who lives here walks home when you go on, by the ground; far off, or with something between, they are simply there again
  const veil_ = a => (w.seated && w.camera ? hides(w.seated, w.camera.position, { x: a.x, y: a.y, z: a.z, r: 0.3, h: 1.62 }) : 0); // you sit at a table: nobody stands before you
  function homeward(dt) {
    for (let i = back.length - 1; i >= 0; i--) {
      const b = back[i], a = b.a, h = b.home; b.t += dt; if (h.gone) { a.taken = false; b.free(); back.splice(i, 1); continue; } /* their land put them away meanwhile: a game at the stall, an evening */ const d = hypot(h.x - a.x, h.z - a.z), you_ = hypot(me.x - a.x, me.z - a.z); if (!b.go) { a.look(me.x, me.y + 1.45, me.z); b.go = you_ > AWAY || b.t > 14 || veil_(a) > 0.1; if (!b.go && !b.out) continue; }
      if (d < (b.free ? 0.3 : 0.12) && abs(h.y - a.y) < 0.6) { b.at = (b.at || 0) + dt; b.stuck = 0; a.set(h.x, h.y, h.z, a.yaw + wrap(h.yaw - a.yaw) * min(1, dt * 5)); if (abs(wrap(h.yaw - a.yaw)) < (b.free ? 0.2 : 0.05) || b.free && b.at > 0.8 /* their place walks on meanwhile */) { a.fade(1); a.taken = false; if (b.o) b.o.taken = null; b.free?.(); back.splice(i, 1); } continue; }
      a.look(null); const v = min(d, (b.free ? min(3.4, max(2.1, d * 0.5)) : 2.1) * dt), to = atan2(h.x - a.x, h.z - a.z); let ok = false, yaw = to, x = a.x, z = a.z, floor = 0; if (b.free && d < 1.15) { ok = true; x += sin(to) * v; z += cos(to) * v; floor = h.y; } /* the last step: onto a chair, behind a stall */ else for (const q of TURNS) { yaw = to + q * (b.side || 1); x = a.x + sin(yaw) * v; z = a.z + cos(yaw) * v; ok = nav.free(x + sin(yaw) * 0.2, a.y + 0.3, z + cos(yaw) * 0.2, 0.24, null) && abs(nav.F - a.y) < 0.7; if (ok) { floor = nav.F; if (q < 0) b.side = -(b.side || 1); break; } } /* round what stands there */ b.stuck = ok && d < (b.d ?? 1e9) - 0.02 ? 0 : (b.stuck || 0) + dt; if (!b.stuck) b.d = d; if (b.stuck > (b.free ? 3 : 1.6) || d > 24 && b.t > 5 || you_ > 34) b.out = true;
      if (b.out) { b.k = max(0, b.k - dt * 1.6); a.fade(b.k); if (b.k <= 0) { a.born = true; a.set(h.x, h.y, h.z, h.yaw); b.out = false; b.go = true; b.in = true; } continue; } if (ok) a.set(x, a.y + (floor - a.y) * min(1, dt * 10), z, a.yaw + wrap(yaw - a.yaw) * min(1, dt * 7));
      if (b.k < 1) a.fade(b.k = min(1, b.k + dt * 1.6));
    }
    for (const b of back) { if (b.k < 1 && !b.out) b.a.fade(b.k = min(1, b.k + dt * 1.6)); const h = veil_(b.a); if (h || b.thin) { b.thin = h > 0; b.a.fade(b.k * (1 - 0.94 * h)); } }
  }
  function second(o) { if (o === also) return; also = o; talk.classList.toggle('is-on', !!o); if (o) { const b = talk.querySelector('b'), l = o.label || t('tl.talk'); if (b && b.textContent !== l) { b.textContent = l; talk.firstChild.innerHTML = icon(o.icon || 'person'); } } /* the men in their hall: "Come with me?" */ if (o) { const box = root?.querySelector('.sky-act'); if (box && talk.parentNode !== box) box.append(talk); /* once: moved about under a finger it would not hear the tap */ } else talk.remove(); }
  const Y = {
    get near() { return near; }, get on() { return !!S; }, let() { if (S) { if (S.step !== 'nod') S.at ??= { ...side(S.a), yaw: S.a.yaw }; end(); } }, get arms() { return S?.step === 'arms'; }, get id() { return S?.id ?? null; }, get figure() { return S?.a ?? null; }, get back() { return back; }, get word() { return S && S.step !== 'nod' && !S.quick ? 'carry.' + S.id : ''; }, get lens() { return lens; }, hold, second,
    toggle: () => (S ? (drop(), true) : take(near?.q)), take, drop,
    offer: () => (S && S.step === 'arms' ? { icon: 'hand', label: S.label?.() || t('do.down'), do: () => drop() } : null),
    calm(on) { fighting = on; if (on) { near = null; second(null); drop(true); } },
    pose(dt) { // before your figure is drawn
      T += dt; still = hypot(p.vx, p.vz) < 0.6 && p.ground ? still + dt : 0; if (p.ground && !(p.dead > 0) && !p.ground.move) { safe.x = p.x; safe.y = p.y; safe.z = p.z; } const to = S && S.step !== 'down' ? 1.13 : 1; lens += (to - lens) * min(1, dt * 3); if (!S) return;
      if (!S.a.on && S.kind !== 'castle' || S.kind === 'guest' && guest()?.figure?.P !== S.a) { S.at = null; hold.off(); S.a.taken = false; S.hold?.(false); S.free?.(); if (X.body === body) X.body = null; S = null; return; }
      slip = p.sinking ? slip + dt : 0; if (S.lend && S.step === 'arms' && lifts.far(S)) { S.far = true; drop(); } if (!free() || slip > (S.asleep ? 1.6 : HOLD) /* who sleeps in your arms stays there when you only hop against a wall */ || p.dead > 0) drop(true); if (!S) return; S.t += dt; hold.glide += ((p.glide && !you.wings /* PRINCESS WINGS: no stick to hold */ ? 1 : 0) - hold.glide) * min(1, dt * 7);
      if (S.step === 'nod') { // a friendly nod, half a step towards you
        const a = S.a, yaw = atan2(me.x - a.x, me.z - a.z), d = hypot(me.x - a.x, me.z - a.z); a.look(me.x, me.y + 1.45, me.z); const m = d > 0.72 ? min(d - 0.72, dt * 2.6) : 0; a.set(a.x + sin(yaw) * m, a.y + (me.y - a.y) * min(1, dt * 6), a.z + cos(yaw) * m, a.yaw + wrap(yaw - a.yaw) * min(1, dt * 9));
        if (d > 5) return end(); hold.ready(a, 4); if (S.t >= NOD) { if (S.lend) lifts.said(S, 'up'); S.step = 'arms'; S.t = 0; a.look(null); hold.take(you, a); sound('bounce', { vol: 0.4 }); }
      } else if (S.step === 'arms') hold.k = min(1, hold.k + dt / LIFT); else { hold.k = max(0, S.k0 * (1 - S.t / (S.quick ? SLIP : DOWN))); if (hold.k <= 0) return end(); }
      if (S.step !== 'nod' && !S.quick) { X.body = body; X.face = 'happy'; }
    },
    place(dt) { // your figure stands now
      if (S && S.step !== 'nod') { hold.place(dt); if (S.kind === 'guest' || S.B) { const B = S.B ?? guest()?.figure; if (B) { B.root.position.set(S.a.x, S.a.y, S.a.z); B.root.rotation.y = B.yaw = S.a.yaw; } } else if (S.kind === 'castle') S.a.again(dt); else if (S.lend) lifts.again(S.a, dt); }
    },
    update(dt) { if (back.length) homeward(dt); find(); lifts.update(dt); },
    // a friend has somebody of this land in his arms (mates_lift.js): yours go there, and home again afterwards like the ones you put down
    lendTo(id) { if (closed || S?.id === id) return null; const i = back.findIndex(b => b.id === id && b.lend); if (i >= 0) { const [b] = back.splice(i, 1); b.a.fade(1); return b; } const q = lifts.find(id); if (!q) return null; const home = q.lend(); q.a.taken = true; return { id, kind: q.kind, a: q.a, name: '', home, tags: q.tags, place: q.place, lend: q.lend, free: q.free }; },
    giveBack(s) { if (closed) return; s.a.taken = true; back.push({ id: s.id, kind: s.kind, a: s.a, name: s.name, home: s.home, t: 0, k: 1, go: true, still: true, tags: s.tags, place: s.place, lend: s.lend, free: s.free }); },
    dispose() { closed = true; if (w.carry === Y) w.carry = null; if (X.body === body) X.body = null; hold.off(); S = null; talk.remove(); css.remove(); lifts.dispose(); }, lifts,
  }; for (const k of ['toggle', 'take', 'drop', 'let', 'calm', 'pose', 'place', 'update', 'lendTo', 'giveBack']) Y[k] = lifts.mine(Y[k]); w.carry = Y; return Y;
}

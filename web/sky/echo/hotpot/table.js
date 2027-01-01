// YOU AT THE TABLE of The Dancing Ladle: sit down, a warm towel and an apron, choose the broths and the dishes, cook every piece yourself and fish it out in time; mix a sauce at the
// bar; games while you wait. Each friend cooks for himself; who sits with you hears your broths and sees you eat (one word: seat.t1.0.hpac.7, food.js: codeOf).
//   createTable({ X, staff(), speak(id, key, seconds), zh, clock, band }) -> { offer(), give(), busy, view, word, hands(r), pose(o, x), mate(F, V, dt), update(dt, night), dispose() }
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createTablemates, heardOf, sayOf } from '../table_me.js';
import { createRestoSound } from '../resto_sound.js';
import { BAR, COUNTER, FLOOR, SNACKS, TABLE, TABLES, YAW, at } from '../../places/hotpot_plan.js';
import { DISHES, PLATES, codeOf, colorOf, createMeal, doneOf, readCode } from './food.js';
import { bowlAt, createThings, seats } from './things.js';
import { createPanel } from './panel.js';
import { createView } from './seat_view.js';
import { createShow } from './show.js';
import { createCompany } from './company.js';
import { createCart } from './cart.js';
import { DO, MARKS } from './words.js';
const { hypot, sin, cos, min, max, PI, sign, abs } = Math, HOUSE = ['sesame', 'soy', 'garlic', 'onion'], tableOf = id => TABLES.find(t => t.id === id);
export function createTable({ X, staff, speak, zh, clock, band }) {
  const { w, p, ui, save, cam } = X, me = X.me, SEATS = seats(), world = (x, y, z, o = {}) => { o.x = x; o.y = y; o.z = z; return o; }; world.yaw = 0;
  const M = createTablemates({ scene: w.scene, mat: () => w.look.toon({ kind: 'plain', color: '#ffffff', vertexColors: true }), plan: { SEAT_H: .46, TABLE_H: TABLE.h, upright: true }, world, site: (x, z, yaw) => [x, z, yaw], spotOf: s => { const t = tableOf(s.table), inner = s.id.endsWith('.1') || s.id.endsWith('.3'), room = -sign(t.a), left = s.yaw > 0 ? 1 : -1; /* to the left of who sits there: north for who looks east */ return { a: room * left * (inner ? 1.72 : .95), f: .2, side: room * left, p: 0, tight: false, f0: .2 }; }, pull: () => false, morsel: () => null, plate: bowlAt, seats: () => SEATS, food() {}, hold() {}, folk: () => [] });
  const D = M.me, K = createThings({ w }), A = createRestoSound(() => X.audio, { plan: { SEATS: [] }, yard: {} }), L = createView({ cam, aspect: () => w.camera.aspect }), V = new T.Vector3(), body = (c, dt) => { apron(c); D.body(c, dt); }, best = id => !!save.told('hp.' + id);
  let seat = null, step = '', t = 0, meal = null, sauce = [], carry = -1, here = false, panel = '', bites = 9, idle = 0, mode = '', dead = false, house = false, near = null, over = 0; const friends = new Map();
  const U = createPanel({ ui, zh, on: { tap: h => { if (h !== 'take' && h !== 'put') A.play('tock', null, { vol: .5 }); }, pour, order, put, take, sauce: bowl, do: act, snack, game: (ok, r) => A.play(ok ? r === 'up' ? 'tock' : 'good' : 'soft', null, { n: 4 }) } });
  // ---- an apron in the colours of the house, tied on by who serves you
  let cloth = null, wears = false; function apron(c) {
    if (!wears || !c.bones?.chest) return; if (!cloth) { const part = (r0, r1, h, y, c) => { const q = new T.CylinderGeometry(r0, r1, h, 12, 1, true, -.95, 1.9).translate(0, y, 0).scale(1, 1, .96).toNonIndexed(), k = new T.Color(c), n = q.attributes.position.count, l = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(l, i * 3); q.setAttribute('color', new T.BufferAttribute(l, 3)); return q; }, g = T.mergeGeometries([part(.119, .168, .32, 0, 0x1f5f63), part(.1185, .122, .022, .165, 0xd9a24a), part(.1705, .173, .018, -.155, 0xd9a24a), part(.1415, .1475, .035, .02, 0xf3e2bd)]); const m = w.look.toon({ kind: 'plain', vertexColors: true, glow: .15 }); m.side = T.DoubleSide; cloth = new T.Mesh(g, m); cloth.name = 'hotpot apron'; cloth.position.set(0, -.03, .012); }
    if (cloth.parent !== c.bones.chest) c.bones.chest.add(cloth); cloth.visible = true;
  }
  // ---- the ring on the floor before the table that is kept for you
  let ring = null, kept = ''; const free = s => !M.taken(s.id); function give() { const l = TABLES.filter(q => !q.guests && SEATS.some(s => s.table === q.id && free(s))), [q] = l; if (!q) return; kept = q.id; if (!ring) { ring = new T.Mesh(new T.RingGeometry(.52, .66, 36).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffcf6b, transparent: true, depthWrite: false })); ring.name = 'hotpot this way'; w.scene.add(ring); } const [x, z] = at(q.a - sign(q.a) * 1.75, q.b); ring.position.set(x, FLOOR + .03, z); ring.visible = true; }
  // ---- what you can do here while you walk
  const gap = (a, b, ha, hb) => { const [x, z] = at(a, b); return hypot(max(0, abs(me.z - z) - ha), max(0, abs(me.x - x) - hb)); }; // to the edge of a thing of the house
  function offer() {
    if (step || dead) return near = null; near = null; const take = o => { if (!near || o.d < near.d) near = o; };
    for (const s of SEATS) { if (!free(s)) continue; const q = tableOf(s.table), d = hypot(me.x - s.x, me.z - s.z); if (d < 2.1) take({ id: 'hp.sit', d: d * .7 + (q.id === kept ? -.3 : 0), x: s.x, z: s.z, icon: 'sit', label: DO.sit[zh], name: DO.seat[zh], use: () => sit(s) }); }
    const b = gap(BAR.a, BAR.b, BAR.ha, BAR.hb); if (b < 1) take({ id: 'hp.sauce', d: b + .3, x: at(BAR.a, BAR.b)[0], z: me.z, icon: 'bowl', label: DO.sauce[zh], name: DO.bar[zh], use: () => stand('bar') }); const n = gap(SNACKS.a, SNACKS.b, SNACKS.ha, SNACKS.hb); if (n < 1) take({ id: 'hp.snack', d: n + .3, x: me.x, z: me.z, icon: 'heart', label: DO.snack[zh], name: DO.corner[zh], use: () => stand('snack') }); return near;
  }
  function stand(k) { step = k; t = 0; U.exit('shut'); const [x, z] = k === 'bar' ? at(BAR.a, BAR.b) : at(SNACKS.a, SNACKS.b), u = Math.atan2(x - me.x, z - me.z), m = k === 'bar' ? .3 : .5; if (k === 'bar') p.yaw = u; L.at({ x: me.x + sin(u) * m, y: FLOOR + .55, z: me.z + cos(u) * m, yaw: u + .45 }); if (k === 'bar') U.show('sauce', { pick: sauce }); else U.show('snack'); }
  const close = () => { step = ''; U.hide(); U.exit(null); L.stop(); };
  const EYE = [0, 0, 0], gaze = t => { if (t % 9 > 5.5) return null; const e = w.camera.position; EYE[0] = e.x; EYE[1] = min(e.y, FLOOR + 1.75); EYE[2] = e.z; return EYE; }; // nobody beside you: you look up at who looks at you, and then round the room
  const roomy = () => { if (guests.spots.length) w.camera.aspect < .85 ? L.look(1.25, -.2, .6) : L.look(1.3, -.35, 1); }; // your animals sit at the open end: a little further off, so you see them
  const again = () => { const q = tableOf(seat.table); L.start(seat.table, sign(seat.x - at(q.a, q.b)[0]), seat.z); roomy(); };
  const word = () => (seat && meal?.broths.length ? sayOf(seat.id, codeOf(meal.broths, mode), bites) : seat ? sayOf(seat.id, D.state === 'out' ? 'up' : '') : '');
  // ---- who serves you: to the table, to the kitchen and back
  const post = () => { const q = tableOf(seat.table), s = sign(q.a), e = seat.z === undefined ? 1 : sign(seat.x - at(q.a, q.b)[0]); return [q.a - s * 1.34, q.b + e * 1.32, Math.atan2(-e, -s)] /* at the end of your bench */; };
  const come = (n, then) => { const H = staff(); carry = n; here = false; if (!H) { over = 1.5; then && (come.then = then); return; } const [a, b, yaw] = post(); H.go(a, b, yaw, () => { here = true; then?.(); }); }, fetch = then => { const H = staff(); K.tray(-1); carry = -1; if (!H) return then(); H.go(2.2, COUNTER.b - 1, YAW, then); }, off = () => { carry = -1; K.tray(-1); staff()?.back(); };
  function sit(s) {
    if (step) return; seat = s; step = 'in'; t = 0; here = false; near = null; kept = ''; if (ring) ring.visible = false; meal = createMeal(); meal.sauce = [...sauce]; mode = ''; bites = 9; house = false; D.start(s, { x: me.x, z: me.z, yaw: me.yaw }); K.seat(s.table); K.bowl(s, sauce.length ? colorOf(sauce) : null); A.play('chair'); U.exit('up');
    const q = tableOf(s.table); L.start(s.table, sign(s.x - at(q.a, q.b)[0]), s.z); w.seated = { x: s.x, y: s.y, z: s.z, px: bowlAt(s)[0], pz: bowlAt(s)[2], cushions: true }; come(0); guests.sit(s, friends); roomy();
  }
  const shared = () => { for (const f of friends.values()) if (f.table === seat.table && f.broths.length) return f.broths; return null; };
  function pour(l) { if (!meal.pour(l)) return; K.pour(seat.table, meal.broths); A.play('splash'); D.serve(codeOf(meal.broths), bites); menu(); speak('h2', 'menu', 3.2); }
  function menu(back = false) { step = 'menu'; panel = ''; U.show('menu', { room: PLATES - meal.plates.filter(q => q.left > 0).length, best, back }); }
  function order(l) {
    speak('h2', 'go', 2); step = 'wait'; t = 0; panel = ''; U.show('wait', { sauce: meal.sauce.length ? colorOf(meal.sauce) : 0 }); const ids = [...l];
    fetch(() => { const s = seat; setTimeout(() => { if (!seat || seat !== s || dead) return; come(ids.length, () => { if (!seat) return; meal.order(ids); K.lay(seat.table, meal.plates); A.play('plate'); speak('h2', 'plates', 3.4); carry = -1; K.tray(-1); step = 'cook'; t = 0; if (!panel) cook(); }); }, 900); });
  }
  function cook() { panel = ''; U.show('cook', { shows: show.list, plates: meal.plates, sauce: meal.sauce.length ? colorOf(meal.sauce) : 0 }); }
  function put(id) { const from = K.plateAt(id), i = meal.put(id); if (i < 0) { A.play('soft'); return; } meal.pot[i].s = -.42; idle = 0; K.lay(seat.table, meal.plates); cook(); U.name(i, id); A.play('clink'); K.fly(id, from, K.spot(i), () => { if (dead || !meal?.pot[i]) return; K.slot(i, id); A.play('plop'); }); }
  function take(i) {
    if (!meal?.pot[i] || meal.pot[i].s < 0) return; const from = K.spot(i), r = meal.take(i), at_ = screen(from), ok = r.mark === 'right'; idle = 0; U.pop(at_[0], at_[1], MARKS[r.mark][zh], ok); if (r.mark === 'raw') { A.play('soft'); return; }
    K.slot(i, null); U.ring(i, null); const k = doneOf(r.id, r.mark === 'right' ? DISHES[r.id].good : DISHES[r.id].gone).at; bites = bites > 1 ? bites - 1 : 9; const n = bites, s = seat; if (n === 9) D.serve(D.kind, 9);
    K.fly(r.id, from, [bowlAt(s)[0], bowlAt(s)[1] + .05, bowlAt(s)[2]], () => { if (seat !== s) return; D.bite(n); A.play('bite'); if (ok) { A.play('good', null, { n: 1 + meal.best % 8 }); w.fx?.burst?.('glow', from[0], from[1] + .1, from[2], { scale: .3 }); if (!best(r.id)) save.tell('hp.' + r.id); } }, k);
  }
  function bowl(l) { sauce = l; if (meal) meal.sauce = [...l]; A.play('clink'); if (seat) K.bowl(seat, colorOf(l)); if (step === 'bar') close(); else back(); }
  function back() { panel = ''; if (step === 'snack') return U.show('snack'); if (step === 'bar') return close(); if (step === 'wait') return U.show('wait', { sauce: meal.sauce.length ? colorOf(meal.sauce) : 0 }); if (meal) { step = 'cook'; cook(); } }
  function snack(k) { A.play('bite'); w.fx?.burst?.('sparkle', me.x, me.y + 1.5, me.z, { n: 4, scale: .4 }); if (k) X.feel?.('happy'); }
  function act(k) {
    if (k === 'up') return step === 'bar' || step === 'snack' ? close() : leave(); if (k === 'back') return back(); if (k === 'more') return menu(true); if (k === 'bowl') { panel = 'sauce'; return U.show('sauce', { pick: meal?.sauce || sauce }); } if (k === 'pairs' || k === 'cups') { panel = k; return U.show(k, {}); }
    if (k === 'fruit') return fruit(); if (k.startsWith('eat')) { D.bite(bites = max(1, bites - 1)); A.play('bite'); w.fx?.burst?.('sparkle', bowlAt(seat)[0], FLOOR + 1.15, bowlAt(seat)[2], { n: 5, scale: .3 }); return; } if (k === 'stop') return show.stop(); show[k]?.();
  }
  function fruit() { step = 'fruit'; t = 0; for (let i = 0; i < 6; i++) { U.ring(i, null); K.slot(i, null); } if (meal) meal.pot.fill(null); U.show('fruit'); speak('h2', 'fruit', 3); }
  function leave(fast = false) { if (!seat || step === 'out') return; show.stop(); guests.go(); step = 'out'; t = 0; off(); U.hide(); U.exit(null); for (let i = 0; i < 6; i++) U.ring(i, null); wears = false; if (cloth) cloth.visible = false; speak('h2', 'bye', 3); D.leave(fast); A.play('chair'); L.stop(); }
  function end() { show.stop(); guests.go(); if (seat) { p.yaw = D.root.yaw; K.bowl(seat, null); const s = seat; seat = null; if (!shared_(s.table)) K.pour(s.table, []); } K.clear(); D.stop(); L.stop(); step = ''; meal = null; w.seated = null; U.hide(); U.exit(null); }
  let lined = ''; const cart = createCart({ w }), beat = () => show.beat;
  const shared_ = id => [...friends.values()].some(f => f.table === id && f.broths.length);
  const size = () => [ui.root.clientWidth || innerWidth, ui.root.clientHeight || innerHeight], screen = q => { V.set(...q).project(w.camera); const [W, H] = size(); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H, V.z]; };
  const api = {
    D, K, U, L, M, sound: A, offer, give, sit, leave, get near() { return near; }, get step() { return step; }, get seat() { return seat; }, get meal() { return meal; }, get busy() { return !!step; }, get view() { return L.view; }, get word() { return word(); }, get mode() { return mode; }, set mode(v) { mode = v; }, get friends() { return friends; }, cook, back, menu, speak, hands() {}, act, again, free() { carry = -1; K.tray(-1); } /* her hands are empty */, cheer: () => guests.cheer(), show: () => show, company: () => guests, sink(id) { const i = meal ? meal.pot.indexOf(null) : -1; if (i < 0) return; meal.pot[i] = { id, s: 0 }; K.slot(i, id); U.name(i, id); } /* what somebody else puts in your pot */,
    pose(o, x) { if (!seat || !D.state) { if (x.body === body) { x.body = null; x.anim = null; x.face = undefined; } return; } o.x = D.root.x; o.y = D.root.y; o.z = D.root.z; o.yaw = D.root.yaw; o.vx = o.vy = o.vz = 0; o.moving = false; x.x = o.x; x.y = o.y; x.z = o.z; x.yaw = o.yaw; x.anim = 'idle'; x.face = D.face; x.body = body; },
    mate(F, V, dt) { M.mate(F, V, dt); const H = heardOf(F.P?.doing?.what || ''), C = H && readCode(H.kind), id = F.P.id, was = friends.get(id); if (!H || H.up) { if (was) { friends.delete(id); if (!shared_(was.table) && seat?.table !== was.table) K.pour(was.table, []); } return; } const table = H.id.split('.')[0], f = was || { table, broths: [], more: '' }; f.table = table; f.at = clock(); if (C) { if (C.broths.length) { f.broths = C.broths; if (seat?.table !== table) K.pour(table, C.broths); } if (C.more && C.more !== f.more) show.heard(C.more, table); f.more = C.more; } friends.set(id, f); },
    update(dt, T_, night) {
      M.update(); K.thin = !!guests.her || [...friends.values()].some(f => f.table === seat?.table); K.update(dt, T_, night); show.update(dt); guests.update(dt); if (ring?.visible) ring.material.opacity = .55 + .3 * sin(T_ * 3); for (const [id, f] of friends) if (clock() - f.at > 9000) { friends.delete(id); if (!shared_(f.table) && seat?.table !== f.table) K.pour(f.table, []); }
      const H = staff(); if (carry >= 0 && H) { const a = H.palm(H.P.h2, 'L', A1), b = H.palm(H.P.h2, 'R', B1); K.tray(carry, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .03, (a[2] + b[2]) / 2], H.P.h2.yaw); } if (!H && come.then && (over -= dt) <= 0) { const f = come.then; come.then = null; f(); }
      if (H) { const sits = seat && step !== 'in' && step !== 'towel' && step !== 'broth' && step !== 'out' ? seat.table : ''; if (sits !== lined) { lined = sits; const q = sits && tableOf(sits); H.line = q ? { s: sign(q.a), b: q.b } : null; } H.step = show.on === 'noodle' || show.on === 'cake' ? beat : null; cart.update(dt, H.P.h2, carry > 0 ? carry : 0, H.group.visible && H.P.h2.on && !H.P.h2.hidden); } // the crew dances in your aisle, the cart rolls behind her
      if (!step) return; t += dt; if (X.parts?.combat?.on || p.dead > 0 || hypot(p.x - (seat?.x ?? p.x), p.z - (seat?.z ?? p.z)) > 9) return end(); if (!seat) return L.update(dt);
      if (!D.doing && step !== 'cook') M.idle(D); D.step(dt, M.who(D) || gaze(T_)); L.update(dt); if (D.state === 'done') return end(); if (step === 'out') return;
      if (step === 'in' && D.state === 'sits') { step = 'towel'; t = 0; } if (step === 'towel') { if (!wears && t > .3 && (here || t > 7)) { D.act('wipe'); wears = true; carry = -1; K.tray(-1); speak('h2', 'towel', 3.4); t = 8; } if (wears && t > 11) { t = 0; const l = shared(); if (l) { speak('h2', 'shared', 3); pour(l); } else { step = 'broth'; U.show('broth'); speak('h2', 'broths', 3.4); } } }
      if (step === 'cook' && !show.on && !house && t > 3.6 && !meal.sauce.length) { house = true; meal.sauce = [...HOUSE]; K.bowl(seat, colorOf(HOUSE)); speak('h2', 'sauce', 3.4); A.play('clink'); if (!panel) cook(); } if (step === 'cook' && t > 8 && here && !show.on) { here = false; staff()?.back(); }
      if (show.mine) { for (let i = 0; i < 6; i++) U.ring(i, null); return; } /* the pot waits while you watch */ if (meal && (step === 'cook' || step === 'menu' || step === 'wait')) { for (const i of meal.step(dt)) { K.slot(i, null); U.ring(i, null); } meal.pot.forEach((q, i) => { if (!q || q.s < 0) return U.ring(i, null); const c = DISHES[q.id], m = doneOf(q.id, q.s); K.cook(i, m.at); const s = screen(K.spot(i)); U.ring(i, s[0], s[1], m.mark === 'right' ? 1 - (q.s - c.good) / (c.over - c.good) * .999 : m.mark === 'raw' || m.mark === 'near' ? q.s / c.good : 1, m.mark); }); if (!D.doing && (idle += dt) > 6) { M.idle(D); } }
    },
    dispose() { dead = true; if (seat) end(); show.dispose(); guests.dispose(); ring?.geometry.dispose(); ring?.material.dispose(); ring?.removeFromParent(); cart.dispose(); { const H = staff(); if (H) H.line = H.step = null; } cloth?.removeFromParent(); cloth?.geometry.dispose(); U.dispose(); K.dispose(); M.dispose(); A.dispose(); },
  }, A1 = [0, 0, 0], B1 = [0, 0, 0]; const show = createShow({ X, staff, table: api, band, zh }), guests = createCompany({ X, D }); return api;
}

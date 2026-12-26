// WOK TOGETHER: the round. It puts the rules, the picture, the buttons, the sound and the friends together, takes the kitchen over for as long as you play,
// and gives everything back afterwards. Fetched by door.js when somebody presses the button (or is asked by a friend).
//   const G = await createRound(X, link)      X: what every part of the restaurant gets (see door.js)      link: the line to the friends, always the same object
//   G.open(tableId)     the sheet; with the name of a table: sit down there      G.update(dt)   in every picture      G.stop()   away, now, everything back
//   G.busy  'cook' while the kitchen is ours      G.menuOpen  a sheet or a round is on the screen      G.line()   the line came or went      G.dispose()
// Taking over and giving back are take_() and back(). Everything that take_() changes writes down how to undo it, right there; back() does that list, once.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { VERSION, DT, T, CUT, SHIFTS, COOKS, lensOf, opens, starsOf } from './plan.js';
import { create, step, result } from './rules.js';
import { nextStep } from './bots.js';
import { createStage } from './stage.js';
import { createCooks } from './cooks.js';
import { createHud } from './hud.js';
import { RINGS as COLORS } from './pictures.js';
import { createSound, one } from './sound.js';
import { createNet } from './net.js';
import { word } from './words.js';

const LAYER = 5;
const GLIDE = 0.8, TURN = 0.4, READY = 4, GONE = 60, ASKED = 24, CATCH = 4; // seconds: the lens goes up, the phone turns, how long the graphics card may take, how long the phone may sleep, how long a question stays; ticks at most in one picture
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), real = () => performance.now() / 1000;
const DARK = new THREE.Color('#2b1a12'); // around the kitchen: a warm evening instead of black
const NONE = { mx: 0, mz: 0, take: 0, work: 0, dash: 0, toss: 0, aim: 0, swap: 0 }, PRESS = ['take', 'work', 'dash', 'toss', 'swap'];

// Where the cooks are drawn: between and just past the ticks, so that a thumb is answered in the same picture. A tick may come a little early (a press does not
// wait for the next one): then `acc` is below zero and we are still on the way to it. What a tick changes in the forecast fades away instead of jumping.
export function createDrawn() {
  const L = []; let n = 0;
  const raw = (q, a, o) => { o.x = q.x + (q.x - q.px) * a; o.z = q.z + (q.z - q.pz) * a; o.yaw = q.yaw + wrap(q.yaw - q.pyaw) * Math.min(a, 0); return o; }, A = {}, B = {};
  return {
    list: L,
    reset(S) { n = S.cooks.length; L.length = n; for (let i = 0; i < n; i++) { const c = S.cooks[i]; L[i] = { x: c.x, z: c.z, yaw: c.yaw }; L[i].q = { x: c.x, z: c.z, yaw: c.yaw, px: c.x, pz: c.z, pyaw: c.yaw, ex: 0, ez: 0, ey: 0 }; } },
    before(S) { for (let i = 0; i < n; i++) { const c = S.cooks[i], q = L[i].q; q.nx = c.x; q.nz = c.z; q.nyaw = c.yaw; } }, // where it stands before the tick
    after(S, acc) { for (let i = 0; i < n; i++) { const c = S.cooks[i], q = L[i].q; raw(q, acc / DT, A); q.px = q.nx; q.pz = q.nz; q.pyaw = q.nyaw; q.x = c.x; q.z = c.z; q.yaw = c.yaw; raw(q, acc / DT - 1, B); q.ex += A.x - B.x; q.ez += A.z - B.z; q.ey = wrap(q.ey + A.yaw - B.yaw); if (Math.hypot(q.ex, q.ez) > 1.2) q.ex = q.ez = q.ey = 0; } }, // acc: as it was before the tick
    draw(dt, acc, other) { const f = Math.exp(-dt * 20); for (let i = 0; i < n; i++) { const o = L[i], q = o.q; q.ex *= f; q.ez *= f; q.ey *= f; const d = other?.(i); if (d) { o.x = d.x; o.z = d.z; o.yaw = d.yaw; continue; } raw(q, clamp(acc / DT, -1, 1), o); o.x += q.ex; o.z += q.ez; o.yaw = wrap(o.yaw + q.ey); } return L; },
  };
}

export async function createRound(X, link) {
  const { w, ui, root, p, me, cam, at: site, place, input, look, plan } = X, doc = root.ownerDocument, win = doc.defaultView, canvas = w.renderer.domElement, calm = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches, now = () => X.store?.now?.() ?? Date.now();
  // the safe edges of the phone, in px: css knows them (env), a small unseen box measures them
  const probe = doc.createElement('i'); probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; root.append(probe);
  const edges = () => { const s = win.getComputedStyle(probe), g = k => parseFloat(s['padding' + k]) || 0; return { t: g('Top'), r: g('Right'), b: g('Bottom'), l: g('Left') }; };
  const env = Object.defineProperties({ THREE, w, at: site, kitchen: null, tier: w.tier, reduced: calm, lang: X.lang, ui, root, input, save: X.save, look, colors: COLORS, inset: () => edges(), world: (x, y, z, o = {}) => { const q = plan.toWorld(x, y, z); o.x = q.x; o.y = q.y; o.z = q.z; return o; } }, { audio: { get: () => X.audio }, touch: { get: () => win.matchMedia?.('(pointer: coarse)').matches || root.classList.contains('is-touch') } });

  // ---------------------------------------------------------------- your best stars: only in this browser
  const KEY = 'sky.kitchen.' + (X.save?.who || 'me'), stars = {}; try { const o = JSON.parse(win.localStorage.getItem(KEY))?.stars; for (const s of SHIFTS) if (Number.isInteger(o?.[s.id])) stars[s.id] = clamp(o[s.id], 0, 3); } catch { /* begin afresh */ }
  const keep = (shift, n) => { const id = SHIFTS[shift].id; if (n <= (stars[id] | 0)) return; stars[id] = n; try { win.localStorage.setItem(KEY, JSON.stringify({ stars })); } catch { /* full or private: only now, then */ } };

  // mode: '' | 'sheet' | 'lobby' | 'start' (the lens goes up, the paint gets ready) | 'round' | 'result'
  let mode = '', shift = 0, dead = false, stage = null, cooks = null, built = -1, sound = null, R = null, lens = null, undo = [], ask = null, slept = 0, visit = 0, shown = '', tick_ = 0, away = 0, team = null; // team: who cooked together just now
  const newest = () => SHIFTS.reduce((a, s, i) => (opens(i, stars) ? i : a), 0); shift = newest();
  const hud = createHud(env), guard = (what, f) => { try { return f(); } catch (e) { if ((faults[what] = (faults[what] || 0) + 1) < 3) console.error('sky: cook ' + what, e); return undefined; } }, faults = {};
  // The table knows you by the name you have on the line. Another name (you were not online yet, or signed in again): a new one, never in the middle of a round
  const say = {}, nobody = { table: null, tables: [] }; let net_ = null, called = ''; const net = () => net_ || nobody;
  function wire() { const m = link.me; if (!m || m === called || mode && net_?.table) return; net_?.dispose(); called = m; net_ = createNet({ door: link, now, me: m, on: say }); }

  // ---------------------------------------------------------------- taking the screen, taking the kitchen, and giving it all back
  function screen_() { // the buttons of the walk go away, the thumbs are ours
    if (undo.length) return; const quiet = root.classList.contains('is-quiet'), was = { x: p.x, y: p.y, z: p.z, yaw: p.yaw }; root.classList.add('is-quiet'); input?.surface?.('modal'); p.vx = p.vz = 0; ui.act?.(null);
    undo.push(() => { if (!quiet) root.classList.remove('is-quiet'); }, () => input?.surface?.(), () => { p.vx = p.vz = 0; if (Math.hypot(p.x - was.x, p.z - was.z) < 4 && Math.abs(p.y - was.y) < 2) { p.x = was.x; p.z = was.z; p.yaw = was.yaw; } });
  }
  let ours = false;
  function take_() {
    if (ours) return; ours = true; const c = w.camera, K = env.kitchen, mask = c.layers.mask, near = c.near, far = c.far, sun = [look.sun, look.hemi].filter(o => o?.layers).map(o => [o, o.layers.mask]), follow = cam.follow, audio = X.audio, tune = audio && !audio.quiet;
    undo.push(() => { c.layers.mask = mask; }, () => { c.clearViewOffset?.(); c.near = near; c.far = far; if (cam.now?.fov) c.fov = cam.now.fov; c.updateProjectionMatrix(); }, () => { for (const [o, m] of sun) o.layers.mask = m; }, () => K.layers(LAYER, false), () => K.cut(null), () => { if (tune) audio.music?.('walk'); });
    for (const [o] of sun) o.layers.enable(LAYER); K.cut(CUT); K.layers(LAYER, true);
    const mine = cam.follow = function (...a) { const r = follow.apply(this, a); if (lens) guard('lens', () => aim_(a[1] || 0.016)); return r; }; undo.push(() => { lens = null; if (cam.follow === mine) cam.follow = follow; });
    const sky = w.scene.background; w.scene.background = DARK; undo.push(() => { if (w.scene.background === DARK) w.scene.background = sky; });
    seat_(true); c.layers.set(LAYER);
  }
  function back() { // may be called at any moment, and twice
    const l = undo; undo = []; const was = mode; mode = ''; ours = false; lens = null; R = team = null; visit++; for (const f of l.reverse()) guard('back', f); guard('sound', () => { sound?.stop(); sound?.dispose?.(); }); sound = null;
    guard('hud', () => hud.hide()); shown = ''; guard('cooks', () => cooks?.remove()); guard('stage', () => { stage?.dispose(); }); cooks = stage = null; built = -1; if (was) { cam.glide?.(0.6); X.audio?.play?.('fold'); }
  }
  function stop() { ask = null; guard('hud', () => hud.asked(null)); if (!mode) return; guard('net', () => net().leave?.()); back(); }

  // ---------------------------------------------------------------- the lens: it glides up from where you look now, then it stands still
  const A = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, x: 0, y: 0 }, B = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, M = new THREE.Matrix4(), V = new THREE.Vector3(), O = {};
  function seat_(first) { // the lens for this screen
    const W = canvas.clientWidth || win.innerWidth, H = canvas.clientHeight || win.innerHeight, e = edges(), key = [W, H, e.t, e.r, e.b, e.l].join(); if (lens?.key === key) return; const c = w.camera;
    A.p.copy(c.position); A.q.copy(c.quaternion); A.fov = c.fov; A.x = c.view?.enabled ? c.view.offsetX / c.view.fullWidth * W : 0; A.y = c.view?.enabled ? c.view.offsetY / c.view.fullHeight * H : 0;
    const L = lensOf(W, H, e, env.touch); lens = { ...L, key, W, H, inset: e, k: calm ? 1 : 0, sec: first ? GLIDE : TURN, shake: 0 }; B.p.copy(env.world(...L.from, O)); B.q.setFromRotationMatrix(M.lookAt(B.p, V.copy(env.world(...L.to, O)), c.up)); // the site stands straight
    guard('stage', () => stage?.lens(W, H, e, env.touch));
  }
  function aim_(dt) {
    seat_(false); const c = w.camera, l = lens; l.k = Math.min(1, l.k + dt / l.sec); const k = ease(l.k); c.position.lerpVectors(A.p, B.p, k); c.quaternion.slerpQuaternions(A.q, B.q, k); c.fov = mix(A.fov, l.fov, k); let x = mix(A.x, l.offset[0], k), y = mix(A.y, l.offset[1], k);
    if (l.shake > 0) { l.shake -= dt; x += (Math.random() - 0.5) * 4; y += (Math.random() - 0.5) * 4; } c.setViewOffset(l.W, l.H, x, y, l.W, l.H); c.updateMatrixWorld();
  }

  // ---------------------------------------------------------------- the picture is built while you choose
  function build(i) {
    if (!stage) { env.kitchen = place.part('kitchen'); env.tier = w.tier; stage = createStage(env); if (!stage.group.parent) { stage.group.position.set(site.x, site.y, site.z); stage.group.rotation.y = site.yaw || 0; w.scene.add(stage.group); } stage.coinAt = () => hud.coinAt(); cooks = createCooks(env, stage); built = -1; stage.group.visible = false; }
    if (built !== i) { stage.build(i); built = i; }
  }
  const later = () => { const v = visit; win.requestAnimationFrame(() => { if (!dead && v === visit && (mode === 'sheet' || mode === 'lobby') && place.part('kitchen')) guard('build', () => build(shift)); }); };

  // ---------------------------------------------------------------- the sheet, and sitting down together
  const known = () => link.list().filter(q => q.id !== link.me).map(q => ({ id: q.id, name: q.name }));
  let note = null; const facts = () => ({ shift, stars: { ...stars }, line: link.on, people: known(), wait: (q => q && { name: q.name || '…', shift: q.shift })(net().tables.find(q => q.n < 4)) || null, note: note && real() < note.till ? note.text : '' });
  function sheet() { mode = 'sheet'; if (!opens(shift, stars)) shift = newest(); const o = facts(); shown = 'sheet' + JSON.stringify(o); hud.sheet(o); }
  function lobby(force) {
    const q = net().table; if (!q) { if (mode === 'lobby') sheet(); return; } mode = 'lobby'; if (q.shift !== shift) { shift = q.shift; later(); }
    const l = known(), t = real(), ids = q.people.map(k => k.id), said_ = k => { const a = answers.get(k.id), i = invited.get(k.id) ?? -99; return t - i > ASKED ? '' : a ? a : t - i > 9 ? 'none' : ''; }, o = { host: q.mine, shift, stars: { ...stars }, people: q.people.map(k => ({ id: k.id, name: k.id === called ? X.store?.name || '' : k.name || '…', ready: k.ready, away: k.away, me: k.id === called, host: k.id === q.host })), others: q.mine ? l.filter(k => !ids.includes(k.id)).map(k => ({ ...k, asked: t - (invited.get(k.id) ?? -99) < (said_(k) ? 5 : ASKED), say: said_(k) })) : [] };
    const u = 'lobby' + JSON.stringify(o); if (u === shown && !force) return; shown = u; hud.lobby(o);
  }
  const invited = new Map(), answers = new Map(), invite = id => { if (net().ask?.(id)) { invited.set(id, real()); answers.delete(id); } }; // answers: 'no' | 'busy'
  async function open(table = null) {
    if (dead || mode || !place.part('kitchen')) return; ask = null; guard('hud', () => hud.asked(null)); screen_(); mode = 'sheet'; wire(); if (!table || !sit(table)) sheet(); later();
  }
  const free = () => !mode && place.play() && !place.parts.combat?.on && !place.parts.combat?.paused && !root.classList.contains('is-chat') && !root.classList.contains('pz-on') && !(p.dead > 0);
  const lone = () => { const q = net().table; return !!q?.mine && q.state === 'open' && q.people.length === 1; }, may = () => (mode ? mode === 'sheet' || mode === 'lobby' && lone() : free()); // a question may be asked now
  const sit = id => { if (!net().join?.(id)) return false; net().ready(true); lobby(true); return true; };
  async function yes(o) { // wherever you are in this land: a cloud brings you to the kitchen
    if (mode) { if (may()) sit(o.table); return; } const v = ++visit; if (!place.part('kitchen') || place.room !== 'kitchen') { const h = plan.toWorld(-16.6, plan.FLOOR, 0.3); await place.hop?.({ ...h, yaw: -1.571 + (site.yaw || 0) }); for (let i = 0; i < 80 && !dead && !(place.part('kitchen') && place.room === 'kitchen'); i++) { await new Promise(r => setTimeout(r, 150)); if (place.part('kitchen') === null) place.come(); } }
    if (dead || v !== visit) return; if (!free() || !place.part('kitchen')) return; open(o.table);
  }

  Object.assign(hud.on, {
    shift(i) { if (!SHIFTS[i] || !opens(i, stars)) return; if (mode === 'lobby' && !net().table?.mine) return; shift = i; if (mode === 'lobby') net().set(i); later(); if (mode === 'sheet') sheet(); else lobby(); },
    alone() { if (mode === 'sheet' || mode === 'lobby') { net().leave?.(); solo(); } },
    friends() { if (mode !== 'sheet') return; wire(); if (!link.on) return; const o = net().tables.find(q => q.n < 4); if (o ? sit(o.id) : net().open?.(shift)) lobby(true); }, ask(id) { if (mode === 'lobby') { invite(id); lobby(); } }, ready(v = true) { net().ready?.(v); lobby(); }, start() { if (mode === 'lobby') net().start?.(); },
    join(v = true) { const o = ask; ask = null; hud.asked(null); if (!o) return; if (v === false) net().no?.(o.table); else yes(o); },
    sound(name, n) { guard('sound', () => one(X.audio, name, n)); },
    again() { if (mode !== 'result') return; again(shift); }, next() { if (mode === 'result' && SHIFTS[shift + 1] && opens(shift + 1, stars)) again(shift + 1); }, stop,
  });
  const solo = () => begin({ shift, people: 1, seat: 0, seed: (Math.random() * 4294967296) >>> 0 });
  // Once more. Alone: at once. With friends everybody who presses comes to one new table: whoever is first opens it, and when two did, the one with the lowest name on the line stays (net.js does the same)
  
  function again(i) {
    const mates = R?.net && link.on ? R.ids.filter(id => id !== called && known().some(q => q.id === id)) : []; shift = i; if (!mates.length) { net().leave?.(); solo(); return; }
    R = null; guard('sound', () => sound?.music(false)); net().leave(); wire(); team = { mates }; mode = 'lobby'; if (!gather()) { net().open(i); for (const id of mates) invite(id); } lobby(true);
  }
  function gather() { // true: we sit at the table of a friend of the last round
    const q = net().table; if (q && !(q.mine && q.people.length === 1 && q.state === 'open')) return false; const o = net().tables.filter(k => team.mates.includes(k.host) && k.n < 4 && (!q || k.host < called))[0]; if (!o) return false; net().join(o.id); net().ready(true); return true;
  }

  Object.assign(say, {
    asked(who, i, table) { if (!SHIFTS[i] || !may() && mode) return; ask = { table, name: who.name || '…', shift: i, till: real() + ASKED, on: false }; }, lobby(q, why, name) { if (why && mode === 'lobby') note = { text: word(why === 'closed' ? 'closed' : 'lostq', X.lang, { n: name || '…' }), till: real() + 7 }; if (mode === 'lobby' || mode === 'sheet') lobby(); }, no(who, k) { answers.set(who.id, k); if (mode === 'lobby') lobby(); },
    go(o) { if (mode === 'lobby' || mode === 'sheet') begin({ ...o, ids: net().table.people.map(q => q.id) }, true); else net().leave(); }, left(name) { if (R?.net && name && mode !== 'result') guard('hud', () => hud.said?.(name)); }, 
  });

  // ---------------------------------------------------------------- a round
  function begin(o, friends = false) {
    if (dead || !place.part('kitchen')) return stop(); screen_(); shift = o.shift; const n = COOKS(o.people); hud.hide(); shown = '';
    build(shift); const looks = Array.from({ length: n }, (_, c) => { const seat = o.people === 1 ? 0 : c, id = o.ids?.[seat], F = seat === o.seat ? null : place.parts.friends?.figs?.get(id); return { look: seat === o.seat ? { ...X.save.look } : F ? { ...F.P.look } : { who: ['lan', 'bo', 'xin', 'asami'][seat % 4] }, color: COLORS[o.people === 1 ? c : seat], me: seat === o.seat }; });
    cooks.set(looks); stage.group.visible = true; take_(); if (!sound) { const old = X.audio; if (old) sound = guard('sound', () => createSound(old)) || null; } X.audio?.music?.('off');
    const S = create({ shift, people: o.people, seed: o.seed }), play = friends ? net().play(S) : { S, seat: 0, leads: true, step: q => step(S, [q]), drawn: null };
    R = { ...o, net: friends, play, drawn: createDrawn(), acc: 0, last: real(), t: 0, since: real(), going: false, held: { ...NONE }, sent: [0, 0], names: o.names || [''], over: 0, told: false, hint: -1, hintT: 0, wasted: 0 }; R.drawn.reset(S); mode = 'start'; hud.update(S, mine(), lens, 0);
  }
  const mine = () => { const S = R.play.S; return S.at?.[R.play.seat ?? R.seat] ?? 0; };
  function happen(ev, S) {
    for (const e of ev || []) { guard('stage event', () => stage.event(e, S)); guard('hud event', () => hud.event(e, S)); guard('sound event', () => sound?.event(e, S)); const c = mine(); if (e.e === 'fire') { input?.tick?.(24); if (!calm && lens) lens.shake = 0.15; } else if (e.c === c && (e.e === 'serve' || e.e === 'caught')) input?.tick?.(16); else if (e.c === c && (e.e === 'no' || e.e === 'wrong')) input?.tick?.(5); }
  }
  function hands() { // from the thumb (sx right, sy up on the glass) to the kitchen. A press stays until a tick has had it
    const h = guard('hands', () => hud.read()) || {}, H = R.held, x = clamp(+h.sx || 0, -1, 1), y = clamp(+h.sy || 0, -1, 1), m = Math.max(1, Math.hypot(x, y)); H.mx = (x * lens.right[0] + y * lens.up[0]) / m; H.mz = (x * lens.right[1] + y * lens.up[1]) / m; H.aim = h.aim ? 1 : 0; let now_ = false; for (const k of PRESS) if (h[k]) { H[k] = 1; now_ = true; } return now_ || Math.hypot(H.mx - R.sent[0], H.mz - R.sent[1]) > 0.6;
  }
  function tick() { // one tick of the rules
    const P = R.play, H = R.held; R.drawn.before(P.S); const q = { ...H }; R.sent = [H.mx, H.mz]; for (const k of PRESS) H[k] = 0; const n = P.S.cooks.length, ev = P.step(q); if (!R) return; if (P.S.cooks.length !== n) R.drawn.reset(P.S); R.drawn.after(P.S, R.acc); R.acc -= DT; happen(ev, P.S);
  }
  function frame(dt) {
    const t = real(), S0 = R.play.S, el = Math.max(0, t - R.last); R.last = t; R.t += dt;
    if (!R.going) { const ready = (look.waiting || 0) === 0 && t - R.since > 0.25 || t - R.since > READY, due = !R.net || now() >= R.at; if (ready && due && lens.k >= 1) { R.going = true; mode = 'round'; R.acc = 0; hands(); for (const k of PRESS) R.held[k] = 0; guard('sound', () => sound?.music(true)); } }
    else { R.acc += Math.min(el, CATCH * DT); if (hands() && R.acc > 0 && R.acc < DT && S0.ph === 'play') tick(); let n = 0; while (R && R.acc >= DT && n++ < CATCH) tick(); if (!R) return; if (R.acc > DT) R.acc = DT; }
    const P = R.play, S = P.S, c = mine(), other = R.net && P.drawn ? i => (i === c ? null : P.drawn(i)) : null, L = R.drawn.draw(dt, R.going ? R.acc : 0, other);
    if (S.shift === 0 && S.served < 2 && S.ph === 'play') { if ((R.hintT -= dt) < 0) { R.hintT = 0.3; R.hint = guard('hint', () => nextStep(S, c)?.s) ?? -1; } } else R.hint = -1;
    stage.me = c; stage.hint = R.hint; stage.aim = !!R.held.aim; guard('cooks', () => cooks.pose(S, L, dt, R.t)); guard('stage', () => stage.update(S, dt, R.t, lens)); guard('sound', () => { if (sound) { sound.me = c; sound.update(S, dt); } }); if (mode !== 'result') guard('hud', () => hud.update(S, c, lens, dt));
    if (R.net && P.waking) guard('hud', () => hud.finds?.());
    if (S.ph === 'over' && !R.told && (R.over += dt) > (R.net ? 1.1 : 0.7)) end(S);
  }
  function end(S) { // also with friends the ticks go on a little: who is behind hears the last points
    R.told = true; mode = 'result'; const r = result(S), was = stars[SHIFTS[shift].id] | 0, n = r.stars ?? starsOf(shift, R.people, r.points); keep(shift, n); hud.result(r, { shift, names: R.names, mine: R.play.seat ?? R.seat, best: was, next: !!SHIFTS[shift + 1] && opens(shift + 1, stars), friends: R.net, host: !!net().table?.mine });
  }

  // ---------------------------------------------------------------- every picture, and the world around it
  function update(dt) {
    if (dead) return; if (!mode && link.me !== called) wire(); guard('net', () => net_?.update(dt)); if (ours) env.kitchen?.layers(LAYER, true); // a part of the room that was out of the picture comes back with its old mask
    if (mode) { if (place.parts.combat?.on || p.dead > 0 || !place.play() || !place.part('kitchen')) return stop(); }
    if (ask) { const t = real(); if (t > ask.till) { ask = null; hud.asked(null); } else { const f = may(); if (f !== ask.on) { ask.on = f; hud.asked(f ? { name: ask.name, shift: ask.shift } : null); if (f) X.audio?.play?.('pick'); } } }
    if (mode === 'lobby' && !link.on && (away += dt) > 6) { away = 0; net().leave?.(); sheet(); } // a phone that slept for a moment gets its line back
    if ((mode === 'sheet' || mode === 'lobby') && (tick_ -= dt) < 0) { tick_ = 0.5; if (mode === 'lobby') { if (team) gather(); lobby(); } else { const o = facts(); if (shown !== 'sheet' + JSON.stringify(o)) sheet(); } }
    if (mode === 'result' && R?.net && (tick_ -= dt) < 0) { tick_ = 0.5; const o = net().tables.find(q => R.ids.includes(q.host) && q.n < 4); guard('hud', () => hud.waits(o ? { name: R.names?.[R.ids.indexOf(o.host)] || o.name || '…', shift: o.shift } : null)); } // he pressed first: say so, and "Again" brings you to him
    if (R) { try { frame(dt); bad = 0; } catch (e) { if (bad++ < 3) console.error('sky: cook', e); if (bad > 20) stop(); } } // a picture that fails is no more than that, twenty in a row and you stand in the kitchen again
  }
  wire(); let bad = 0; const seen = () => { if (doc.hidden) slept = Date.now(); else { if (slept && mode && Date.now() - slept > GONE * 1000) stop(); slept = 0; if (R) { R.last = real(); for (const k of PRESS) R.held[k] = 0; } } }, lost = () => stop();
  doc.addEventListener('visibilitychange', seen); win.addEventListener('pagehide', lost); canvas.addEventListener('webglcontextlost', lost);

  return {
    open, update, stop, get busy() { return ours ? 'cook' : ''; }, get menuOpen() { return !!mode; }, get mode() { return mode; }, get round() { return R; }, get lens() { return lens; }, get stage() { return stage; }, hud, stars, get net() { return net_; }, version: VERSION,
    line() { away = 0; },
    dispose() { if (dead) return; stop(); dead = true; doc.removeEventListener('visibilitychange', seen); win.removeEventListener('pagehide', lost); canvas.removeEventListener('webglcontextlost', lost); guard('net', () => net_?.dispose()); guard('hud', () => hud.dispose()); probe.remove(); },
  };
}

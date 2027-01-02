// WOLKENTUIN: the animal, the group or the giant that a friend is fighting, as you see it. It leaves its peaceful life on your screen, moves, winds up,
// strikes, is hit, loses health in a small bar with the name of your friend, and dies the way it dies for him.
// A picture and nothing else: what comes in (mates_say.js, fightOf) goes to bodies, light and a bar. No damage, no reward, no save, and nothing of it can hit you.
// The rules of the fight are not imported here, and combat/ is only asked for how a body moves.
//   const M = createFoes({ w, C, me, crowd, wild, lair, same, tagged, low, reduced })     tagged(P) his own name stands above his head right now: then the bar beside him does not say it again     crowd() the bodies (beasts.js) · wild() your own animals (wild.js) · lair() the giants of the dark mountain (peak.js)
//   M.see(P, F, o)     once a picture for everybody with a fight: F = fightOf(P, now) or null, o = where he stands. Whoever asks for fightOf passes it on: its events come only once
//   M.draw(dt, show, own)   after all of them. own: you fight yourself, then of each friend there is one thin bar. show false: a film, a game of cards; everything stays as it is, only out of the picture
//   M.hit(p, reach) -> { S, q } the living animal of a friend within reach: what you may join (combat/along.js)      M.where(F) -> where a friend's animal stands for you (friends.js: gather)
//   M.fell(key)   TOGETHER: you beat it: nobody's picture of it stands there any more, also when his page hears it a moment later (echo/mates_along.js)     M.again(id)  the service did not count a friend's win: yours comes back
//   One animal has one body, also when several friends fight it: the first of them has it, and it falls for all of them when the first one has beaten it.
//   M.near(p, reach)   the name of the friend who fights the animal within your blow, or null     M.leave(P) he has gone     M.clear()     M.dispose()
//   M.ink, M.kit       the brush, for whoever draws the friend himself: use it between see() and draw()
//
// YOUR OWN COPY of the animal is lent out (wild.lend): out of the picture and out of reach while the friend is busy with it. Does he win, then it stays away as long as it is
// away for him: until its visit is over (six minutes at most), or until he leaves. In every other case you get it back on the spot where his was. Nothing of this is
// written down: what you have beaten yourself is not changed by it, so the next visitor, and this one after his fight, is yours to fight.
import { thinFor } from '../combat/view_inside.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { BY_ID } from './rules/species.js';
import { wildById, WINDOW } from './rules/wilds.js';
import { createInk, INK } from '../combat/view_ink.js';
import { createDeaths } from '../combat/view_death.js';
import { createLook } from '../combat/view_look.js';
import { createGiants, giantOf } from '../combat/view_giant.js';
import { express, fall } from '../combat/view_beast.js';
import { clipOf } from '../combat/view_tells.js';
import { createStrikes, lungeAt, stepOf, strikeOf } from '../combat/view_strike.js'; // STRIKES
import { matterOf } from '../combat/view_impact.js';
import { keyOf } from './mates_along.js';
import { createBrood, dress, undress } from './mates_wild.js'; // WILD TOGETHER

export const MOST = 8, FAR = 60, FARGIANT = 130, HAND = 40, REST = 12; // bodies at once, metres from where there is no animal of a friend, and no giant; metres that he can be from what he fights (else it is not true, and yours stays yours); animals that stay away for you because friends won, at most: then the one of longest ago comes back
const { sin, cos, PI, min, max, hypot, exp, atan2 } = Math, TAU = PI * 2, V = () => new THREE.Vector3(), wrap = a => atan2(sin(a), cos(a)), clamp = (x, a = 0, b = 1) => min(b, max(a, x));

// ------------------------------------------------------------ small things that fly off: the same brush as a fight of your own
export function createKit(ink, camera, ground) {
  const bits = Array.from({ length: 72 }, () => ({ left: 0, at: V(), v: V() })), puffs = Array.from({ length: 18 }, () => ({ left: 0, at: V(), v: V() })), rings = Array.from({ length: 8 }, () => ({ left: 0, at: V() })), rays = Array.from({ length: 6 }, () => ({ left: 0, a: V(), b: V() }));
  const ax = V(), ay = V(), p = V(), q = V(), r = V(), s = V(); let a = 0, b = 0, c = 0, d = 0, n = 0;
  const face = (o, at, x, y) => o.copy(at).addScaledVector(ax, x).addScaledVector(ay, y);
  return {
    bit(kind, at, v, col, edge, size, life, g) { const m = bits[a++ % bits.length]; m.at.copy(at); m.v.copy(v); Object.assign(m, { col, edge, size, left: life, life, g, turn: a * 2.4, spin: (a % 2 ? 1 : -1) * (5 + a % 7), long: kind === 'water' || kind === 'fork' ? 1.5 : 1, y: ground(at.x, at.y, at.z) }); },
    puff(at, v, col, size, life) { const m = puffs[b++ % puffs.length]; m.at.copy(at); m.v.copy(v); Object.assign(m, { col, size, left: life, life, turn: b * 1.7 }); },
    ring(e, col, from, to, life, y = 0.06) { const m = rings[c++ % rings.length]; m.at.set(e.x, ground(e.x, e.y || 0, e.z) + y, e.z); Object.assign(m, { col, from, to, left: life, life }); },
    ray(from, to, col, wide, life = 0.32) { const m = rays[d++ % rays.length]; m.a.copy(from); m.b.copy(to); Object.assign(m, { col, wide, left: life, life }); },
    get busy() { return n > 0; },
    draw(dt) {
      ax.setFromMatrixColumn(camera.matrixWorld, 0); ay.setFromMatrixColumn(camera.matrixWorld, 1); n = 0;
      for (const m of puffs) { if (m.left <= 0) continue; n++; const k = m.left / m.life, R = m.size * (1.2 - 0.7 * k * k); for (let i = 0; i < 8; i++) { const h = m.turn + i * TAU / 8; ink.quad(m.at, m.at, face(p, m.at, cos(h) * R, sin(h) * R), face(q, m.at, cos(h + TAU / 8) * R, sin(h + TAU / 8) * R), m.col, 0.6 * min(1, k * 1.8), 0); } m.left -= dt; m.at.addScaledVector(m.v, dt); m.v.multiplyScalar(exp(-dt * 5)); }
      for (const m of rings) { if (m.left <= 0) continue; n++; const k = m.left / m.life; ink.loop(m.at, 0, m.from + (m.to - m.from) * (1 - k * k), 0.05 + 0.2 * k, m.col, 0.7 * k); m.left -= dt; }
      for (const m of rays) { if (m.left <= 0) continue; n++; const k = m.left / m.life; ink.stroke(m.a, m.b, m.wide * k, m.col, 0.75 * k, 1.5); ink.stroke(m.a, m.b, m.wide * k * 0.4, 0xffffff, 0.8 * k, 1.5); m.left -= dt; }
      for (const m of bits) {
        if (m.left <= 0) continue; n++; const k = m.left / m.life, z = m.size * min(1, k * 3), l = z * m.long, u = cos(m.turn), w = sin(m.turn), o = min(1, k * 2.4);
        ink.quad(face(p, m.at, -u * l, -w * l), face(q, m.at, w * z * 0.45, -u * z * 0.45), face(r, m.at, u * l, w * l), face(s, m.at, -w * z * 0.45, u * z * 0.45), m.col, o, o, m.edge);
        m.left -= dt; m.turn += m.spin * dt; m.v.y -= m.g * dt; m.at.addScaledVector(m.v, dt); if (m.g < 4) m.v.multiplyScalar(exp(-dt * 2.6)); if (m.at.y < m.y + 0.03) { m.at.y = m.y + 0.03; m.v.set(0, 0, 0); m.spin = 0; }
      }
    },
    clear() { for (const l of [bits, puffs, rings, rays]) for (const m of l) m.left = 0; },
  };
}

// ------------------------------------------------------------ the bar over its head: whose fight it is, and how far it is. Small, no numbers
const WIDE = 256, HIGH = 76, FONT = '600 34px system-ui, "PingFang SC", "Noto Sans SC", sans-serif';
function createBar(doc, name) {
  const k = doc.createElement('canvas'), g = k.getContext('2d'); k.width = WIDE; k.height = HIGH; const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); s.renderOrder = 7; s.visible = false; s.name = 'mate-bar'; let was = -1, said = null;
  return { s, get life() { return was; }, get named() { return !!said; },
    set(life, named = true) { // painted again only when a step of it has gone
      const n = life <= 0 ? 0 : Math.max(1, Math.ceil(life * 40)); if (n === was && named === said) return; was = n; said = named; g.clearRect(0, 0, WIDE, HIGH); g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = 'rgba(30,42,46,.85)'; g.fillStyle = '#fff3d6'; if (named) { g.strokeText(name, WIDE / 2, 22, WIDE - 20); g.fillText(name, WIDE / 2, 22, WIDE - 20); }
      g.fillStyle = 'rgba(30,42,46,.82)'; g.beginPath(); g.roundRect(18, 46, WIDE - 36, 22, 11); g.fill(); if (n) { g.fillStyle = n > 12 ? '#e8b04a' : '#dd6b4d'; g.beginPath(); g.roundRect(22, 50, max(14, (WIDE - 44) * n / 40), 14, 7); g.fill(); } map.needsUpdate = true;
    },
    dispose() { s.removeFromParent(); map.dispose(); s.material.dispose(); } };
}

export function createFoes({ w, C, me, crowd = () => null, wild = () => null, lair = () => null, same = null, ours = () => null, along = null, tagged = () => false, low = () => w.tier === 'low', reduced = false }) {
  const scene = w.scene, camera = w.camera, doc = w.renderer.domElement.ownerDocument, all = new Map(), away = new Map(), fallen = new Map() /* key -> [when somebody beat it, who, his fight] */, bodies = new Map(), a = V(), b = V(), last = V(); // all: P.id -> { P, n, L: [one], o }; away: what a friend has beaten: id -> { P, until }; bodies: E -> B, for the giants
  let ink = null, kit = null, deaths = null, giants = null, look = null, tick = 0, shown = true, still = false; const bars = [], ux = V(), uy = V(), uz = V();
  const ground = (x, y, z) => { const g = floorAt(C, x, z, y + 0.7); return g > -1e8 && Math.abs(g - y) < 1.2 ? g : y; }, floor = (x, z, y) => ground(x, y, z), LAND = { floor, visible: () => true };
  const clock = () => same?.now?.() ?? null;
  function brush() { if (ink) return; ink = createInk(scene, camera); kit = createKit(ink, camera, ground); deaths = createDeaths({ ink, floor, camera, kit }); } // made with the first fight that you see
  const great = () => giants ||= createGiants({ ink, look: look ||= createLook({ scene, camera, floor }), camera, cam: null, floor, beast: E => bodies.get(E), audio: null });

  // -------------------------------------------------- yours is lent out, and comes back
  const mine = id => wild()?.find?.(id) || wild()?.list?.get(id) || null; // BUSY: also when it has its next id
  function lend(q) { // -> your own body, when it stood there in the picture
    if (q.giant) { lair()?.lend?.(q.id, true); return null; }
    const W = wild(), o = mine(q.id); if (!o || o.inCombat || o.lent) return null; const from = o.B?.body && o.fade > 0.3 ? { x: o.B.root.position.x, y: o.B.root.position.y, z: o.B.root.position.z, yaw: o.B.root.rotation.y } : null; if (!W.lend(q.id, true)) return null; o.anger = null; if (from) { o.fade = 0; o.B.fade(0); } return from;
  }
  function back(q) { // it goes on from where his stood
    if (q.giant) { lair()?.lend?.(q.id, false); return; }
    const W = wild(), o = mine(q.id); if (!o?.lent) return; W.lend(q.id, false); if (!o.B?.body || !o.b || o.inCombat || !q.B?.body || q.dead) return; const y = ground(q.E.x, q.E.y, q.E.z); if (Math.abs(y - q.E.y) > 1) return; W.nav?.put?.(o.b, q.E.x, y, q.E.z, q.E.yaw); o.B.place(q.E.x, y, q.E.z, q.E.yaw); o.fade = q.fade; o.B.fade(q.fade);
  }
  const taken = id => { for (const S of all.values()) for (const q of S.L) if (q.id === id && q.B && !q.over) return true; return false; };

  // -------------------------------------------------- one animal, several people
  const mineAt = q => (q.giant ? null : along ? along.mine(q.key) || null : mine(q.id)?.inCombat || null), alive = q => q.seen && !q.dead && !q.over; // your own part of it is still going on
  const host = (k, not = null) => { for (const S of all.values()) if (!S.over) for (const q of S.L) if (q !== not && q.key === k && alive(q)) return q; return null; }; // whose body stands there for everybody
  function pass(q, to) { // q is done with it, another friend is not: the same body goes on
    const B = q.B; if (!B || to.B) return; const r = B.root.position; q.B = null; bodies.delete(q.E); to.B = B; to.grow = q.grow; bodies.set(to.E, B); to.fade = q.fade; to.lent = q.lent || to.lent; q.lent = false; to.off = { x: r.x - to.E.x, y: r.y - to.E.y - to.E.lift, z: r.z - to.E.z, yaw: wrap(B.root.rotation.y - to.E.yaw) };
  }
  // Somebody beat it, and so it is beaten for everybody: who still fights it here hears it a moment later, and until then nothing of it stands there. not: the one that falls in the picture
  const LATE = 8000, gone = (k, S) => { const f = fallen.get(k); return !!f && performance.now() - f[0] < LATE && !(f[1] === S.P.id && f[2] !== S.n) /* he fights it again: his win did not count */; };
  function fell(k, not = null, by = null) { fallen.set(k, [performance.now(), by?.P.id, by?.n]); if (fallen.size > 40) fallen.delete(fallen.keys().next().value); for (const S of all.values()) for (const q of S.L) if (q !== not && q.key === k && !q.giant && !q.dead) hush(q); }
  function hush(q) { q.dead = true; q.E.hp = 0; q.E.cue = null; q.bar.s.visible = false; if (q.B) strip(q); }

  const again = id => { const o = mine(id); away.delete(id); if (!taken(id) && !(o?.wild.life != null && o.wild.id !== id)) wild()?.lend?.(id, false); };

  // -------------------------------------------------- one animal of his
  function add(S, f) {
    const giant = S.kind === 'giant' && !!BY_ID[f.id], q = { f, id: f.id, key: keyOf(f, S.F?.foes[0]), giant, lord: S.kind === 'giant' && !giant ? S.L[0]?.id || null : null /* who came to help a giant */, big: giant && (!!giantOf({ boss: f.id }) || f.id === 'sivarre' /* DUEL: combat/duel/far.js draws it */), /* big: view_giant.js draws it; a lord of the demon castle is drawn like any other one */ B: null, bar: createBar(doc, S.P.name), fade: 1, dead: false, over: false, hit: null, off: null, lent: false, d: 1e3, n: 0, stretch: 0 };
    q.E = { id: f.id, species: f.species, level: f.level, boss: giant ? f.id : f.boss ? 'raijin' : null, leads: f.leads, x: 0, y: 0, z: 0, yaw: 0, lift: 0, hp: 100, max: 100, windup: 0, cue: null, move: '', sequence: 0, phase: 1, stun: 0, broken: 0, open: 0, weak: 0, stuck: 0, shock: 0, home: null };
    scene.add(q.bar.s); S.L.push(q); return q;
  }
  function body(q) { // a body of its own, in the colour and the age of the one you know
    if (q.id === 'sivarre') { const B = lair()?.guest?.(q.id); if (!B) return; brush(); q.B = B; bodies.set(q.E, B); q.fade = B.veil; const r = B.root.position; if (q.fade > .3 && hypot(r.x - q.E.x, r.z - q.E.z) < 9) q.off = { x: r.x - q.E.x, y: 0, z: r.z - q.E.z, yaw: wrap(B.root.rotation.y - q.E.yaw) }; return; } // DUEL: its own body, lent by its home
    const c = crowd(); if (!c || q.wait > tick) return; let n = 0; for (const S of all.values()) for (const o of S.L) if (o.B) n++; if (n >= MOST) return;
    if (!c.ready(q.f.species)) { if (!q.asked) { q.asked = true; Promise.resolve(c.load(q.f.species)).catch(() => { q.asked = false; q.wait = tick + 300; }); } return; }
    const t = clock(), known = mine(q.id)?.wild || (t && C.homes?.length && !q.giant && !q.f.boss ? wildById(q.id, t, C.homes) : null); brush(); const B = q.B = c.make(q.f.species, BY_ID[q.f.species]?.demon ? 1 : q.f.stage || q.f.echo && BY_ID[q.f.species]?.wild || 0 /* as in integration.js: a demon has one form only, an Echo is as grown as the animal itself */, { hue: known?.hue || 'plain' }); q.grow = q.f.boss && !q.giant ? 1.75 : q.f.echo ? 0.84 : q.f.leads ? 1.12 : 1; if (q.grow !== 1) B.scale(q.grow); B.root.userData.first = true; scene.add(B.root); bodies.set(q.E, B); if (q.giant) dress(B, q.id, w); B.fade(0); q.fade = 0;
  }
  function strip(q, keep = false) { // the body goes back; one that is dying first finishes that
    const B = q.B; q.B = null; bodies.delete(q.E); if (B?.duel) return B.home(q.dead); /* DUEL */ if (B) { undress(B); const c = crowd(); if (!keep || !deaths?.keep(B, () => c?.free(B))) c?.free(B); }
  }
  const awayTill = id => (clock() ?? 0) + (String(id).startsWith('t_') ? 5000 /* who holds a princess's door has no next life and stands before each of you: you still have your own to beat */ : WINDOW + 60000);
  const yard = o => !!o?.wild.yard && !!o.wild.place, fallen_ = (P, id) => { away.delete(id); away.set(id, { P, until: (clock() ?? 0) + WINDOW + 60000 }); };
  // LOST: a mark never outlives its fight. Yours is out of the picture for a friend's fight, and for ten seconds nobody fights it: beaten if somebody said so, else it is yours again
  const ALONE = 10000, alone = new Map(); function loose() {
    const l = wild()?.list; if (!l) return; const t = clock() ?? performance.now(), held = new Set(); for (const S of all.values()) for (const q of S.L) if (!q.over && !q.dead) held.add(q.id); for (const id of alone.keys()) if (!l.get(id)?.lent) alone.delete(id);
    for (const [id, o] of l) if (o.lent && !o.won) { if (held.has(id) || o.inCombat) alone.delete(id); else if (!alone.has(id)) alone.set(id, t); else if (t - alone.get(id) > ALONE) { alone.delete(id); if (away.has(id)) wild().lend(id, true, true); else { wild().lend(id, false); o.held = false; } } }
  }
  function drop(q) { if (q.lent && !away.has(q.id)) { q.lent = false; back(q); } strip(q, true); q.bar.dispose(); }
  const aided = q => !!q.lord && !!ours(q.lord); // you fight the same giant: his helpers in the friend's part are no more drawn than that giant itself; you would see six cows where three are yours
  const lies = q => q.big && q.dead && q.B?.body && q.fade > 0; // a giant takes longer to go down than the fight is told
  const down = q => { for (const S of all.values()) for (const o of S.L) if (o !== q && o.id === q.id && lies(o)) return true; return false; }; // the same giant is still lying down from the fight before
  let seenFilm = false; // FINALE: whose film you are watching. He left or came back meanwhile and his fight is gone: his giant is beaten, it stays for the picture and then lies down
  function end(S, now = false) { if (!now && seenFilm === S.P.id) for (const q of S.L) if (q.big && q.B?.body && !q.dead) { q.dead = true; q.E.hp = 0; } S.brood?.dispose(); S.brood = null; const L = S.L; S.L = now ? [] : L.filter(lies); for (const q of L) if (!S.L.includes(q)) drop(q); for (const [k, v] of all) if (v === S) all.delete(k); if (S.L.length) { S.over ||= 'win'; all.set('end.' + S.P.id + '.' + S.n, S); } }

  // -------------------------------------------------- what happened
  const spill = (q, el, n, hard) => { const E = q.E, [kind, col, edge] = matterOf(E), h = high(q), tint = INK[el] || INK.physical; a.set(E.x, E.y + E.lift + h * 0.55, E.z); last.set(S_.x ?? E.x, a.y, S_.z ?? E.z).sub(a); const l = hypot(last.x, last.z) || 1; a.x += last.x / l * h * 0.3; a.z += last.z / l * h * 0.3;
    for (let i = 0; i < n * (low() || reduced ? 0.5 : 1); i++) { const g = (q.n++ * 2.4) % TAU, v = 1.3 + (q.n % 5) * 0.35; b.set(sin(g) * v, 1.2 + (q.n % 3) * 0.7, cos(g) * v); kit.bit(kind, a, b, i % 3 ? col : tint, edge, 0.07 + 0.05 * min(2, h), 0.45, kind === 'fur' || kind === 'feather' ? 2 : 9); } kit.ring(E, tint, h * 0.2, h * (hard ? 0.9 : 0.6), 0.22, h * 0.5); };
  const high = q => q.B ? q.B.h * q.B.size / q.B.tall : 0.8; let S_ = { x: 0, z: 0 };
  function happen(q, e) {
    if (e.type === 'death' && !q.giant && !q.dead) { if (!q.B) for (const S of all.values()) for (const o of S.L) if (o !== q && o.key === q.key && o.B?.body && !o.dead) pass(o, q); /* the body that stood there for both falls */ fell(q.key, q, [...all.values()].find(S => S.L.includes(q))); }
    const E = q.E, B = q.B;
    if (e.type === 'warn') { E.sequence++; E.move = e.move; }
    if (!B?.body) { const G = e.type === 'hit' && q.giant && ours(q.id); if (G?.at || !q.giant && e.type === 'hit' && mineAt(q)) { brush(); if (!q.giant) { const o = mineAt(q), h = clamp(o.size || 0.8, 0.5, 2); if (e.tier !== 'tick') kit.ring(o, INK[e.element] || INK.physical, 0.25, h * (e.tier === 'heavy' || e.crit ? 1.5 : 1), 0.26, h * 0.5); } else kit.ring(G.at, INK[e.element] || INK.physical, 0.5, e.tier === 'heavy' || e.crit ? 3 : 2.1, 0.3, 1.5); } /* TOGETHER: his blow on the giant that you see */ if (e.type === 'death') { q.dead = true; E.hp = 0; } return; }
    if (e.type === 'hit') { q.hit = e; if (!q.big || !E.cue) B.do('hit'); if (q.giant) B.flash = 0.28; /* it fills the picture: at full strength it is one flat grey shape at every blow, see view_impact.js */ spill(q, e.element, e.tier === 'heavy' || e.crit ? 7 : 4, e.tier === 'heavy' || e.crit); }
    else if (e.type === 'break' || e.type === 'down') kit.ring(E, 0xffe98a, 0.2, high(q) * 1.4, 0.35, 0.08);
    else if (e.type === 'react') kit.ring(E, 0xffffff, 0.2, high(q) * 1.7, 0.4, high(q) * 0.4);
    else if (e.type === 'phase') { E.phase = e.phase; if (q.big) great().cue({ type: 'phase', to: E }); }
    else if (e.type === 'go') strike(q);
    else if (e.type === 'strike' && !q.big) E.strike = { kind: e.kind, side: e.side, wind: max(.05, e.wind / 1000), back: e.back / 1000, t: 0 }; // STRIKES
    else if (e.type === 'grip') { if (q.big && e.on !== 1) great().cue({ type: 'loose', from: E, who: S_, how: e.on === 2 ? 'dodge' : 'thrown' }); else if (q.big) great().cue({ type: 'caught', from: E }); }
    else if (e.type === 'death' && !q.dead) {
      q.dead = true; E.hp = 0; E.cue = null; E.windup = 0; const h = q.hit; if (q.big) { great().cue({ type: 'death', to: E }); return; }
      const tall = high(q); fall(B); if (!deaths.start({ to: E, element: h?.element || 'physical', yaw: e.yaw, force: e.force, combo: h?.combo || 0, skill: h?.skill || 0, heavy: h?.tier === 'heavy', leads: E.leads }, { B, shown: B.root.position, F: LAND, h: tall, small: clamp(0.75 / tall, 0.4, 1) })) q.fade = 0;
    }
  }
  // Its blow lands. Where it lands is seen from its body; on the ground only a breath of dust, because none of it is meant for you.
  function strike(q) {
    const E = q.E, m = E.cue?.marks?.[0]; if (!m || E.cue.light) return; const col = INK[E.cue.element] || INK.physical; if (E.cue.set) return; /* each of them at its own moment: sets */ if (q.big) for (const s of E.cue.marks) great().cue({ type: 'impact', from: E, shape: s });
    const h = high(q), far = m.kind === 'lane' || m.kind === 'cone'; if (far && ['beam', 'breath', 'bolt', 'blast', 'wave'].includes(E.cue.move)) { a.set(E.x + sin(E.yaw) * h * 0.4, E.y + E.lift + h * 0.6, E.z + cos(E.yaw) * h * 0.4); b.set(m.x + sin(m.yaw) * m.range, 0, m.z + cos(m.yaw) * m.range); b.y = ground(b.x, E.y, b.z) + 0.4; kit.ray(a, b, col, E.cue.move === 'beam' ? 0.5 : 0.8, E.cue.move === 'bolt' ? 0.2 : 0.4); }
    else { last.set(m.x, ground(m.x, m.y, m.z) + 0.1, m.z); for (let i = 0; i < (reduced ? 2 : 5); i++) { const g = i * TAU / 5; kit.puff(last, b.set(sin(g) * 1.6, 0.4, cos(g) * 1.6), 0xd9ccb4, 0.18 + 0.1 * h, 0.45); } kit.ring(last, col, 0.2, min(3, (m.range || 1) * 0.7), 0.32); }
  }

  // STRIKES: his animal steps in, touches him and steps back, with the same small mark as on you (combat/view_strike.js). Gives how far it stands forward now, in metres.
  let marks = null; const boneOf = (out, B, ...names) => { const by = B.body?.form.rig.by, i = by && names.map(k => by[k]).find(k => k !== undefined); return i === undefined ? out.copy(B.root.position) : B.body.mesh.localToWorld(out.fromArray(B.body.move.gp, i * 3)); };
  function plain(q, you, dt) {
    const E = q.E, s = strikeOf(E); if (!s || E.cue || q.over || !you) { E.strike = null; return 0; } const k = E.strike, was = k.t; k.t += dt; if (k.t > k.wind + max(k.back, (k.fly || 0) + .05)) { E.strike = null; return 0; }
    brush(); marks ||= createStrikes({ ink, lens: camera, bone: boneOf, right: () => ux.setFromMatrixColumn(camera.matrixWorld, 0), up: () => uy.setFromMatrixColumn(camera.matrixWorld, 1) });
    const far = hypot(you.x - E.x, you.z - E.z); if (was < k.wind && k.t >= k.wind && far < 30 && q.d < 40) s.kind === 'shot' ? (marks.shot(E, q.B, you, k.fly = min(.4, far / 22)), k.hit = k.wind + k.fly) : k.hit = k.wind;
    if (k.hit && !k.done && k.t >= k.hit) { k.done = true; if (far < 30) marks.land(q.B, E, s.kind, you, s.side < 0); } return s.kind === 'shot' ? 0 : Math.min(.4, stepOf(q.B, s.kind, far)) * lungeAt({ ...s, t: k.t }); // little: the rules bring it close already
  }

  // WILD TOGETHER: a set of blows: every mark lands at its own moment. old: another one has begun, so what was still to land has landed, unless it was broken off
  function sets(q, c, old = false) {
    if (!c?.set || !q.big && q.giant || !q.B?.body || old && c.over !== 'calm') return; for (const m of c.marks) if (!m.hit && Number.isFinite(m.at) && (c.t >= m.at || old && c.t >= m.at - 0.2)) { m.hit = true; great().cue({ type: 'impact', from: q.E, shape: m }); }
    if (c.id === 'burrow' && !c.sunk && c.t >= 0.5) { c.sunk = true; great().cue({ type: 'under', from: q.E }); }
  }

  // PERIL: the floor that burns in his fight and the great blow of his giant, as he sees them; nothing of it is meant for you.
  function perils() { const o = { warnings: [], enemies: [] }; for (const S of all.values()) for (const q of S.L) if (q.big && q.seen && !q.dead && !q.over && q.B?.body) { if (q.E.lies) for (const s of q.E.lies) { s.who = q.id; /* MOUNTAIN: whose floor */ o.warnings.push(s); } o.enemies.push(q.E); } return o; }

  // Two bars on one spot of the screen say nothing: the one further away goes up, until both can be read.
  function apart(dt) {
    const m = camera.matrixWorld; ux.setFromMatrixColumn(m, 0); uy.setFromMatrixColumn(m, 1); uz.setFromMatrixColumn(m, 2);
    for (const q of bars) { a.copy(q.bar.s.position).sub(camera.position); q.z = max(0.1, -a.dot(uz)); q.sx = a.dot(ux) / q.z; q.sy = a.dot(uy) / q.z; q.sw = q.bar.s.scale.x / q.z * 0.86; q.sh = q.bar.s.scale.y / q.z; } bars.sort((p, q) => p.z - q.z);
    for (let i = 0; i < bars.length; i++) { const q = bars[i]; let up = 0; for (let n = 0; n < i; n++) for (let j = 0; j < i; j++) { const o = bars[j], room = (q.sh + o.sh) * (o.bar.named ? 0.48 : 0.23), y = q.sy + up - o.sy; if (Math.abs(q.sx - o.sx) < (q.sw + o.sw) / 2 && Math.abs(y) < room - 1e-6) up += room - y; } q.sy += up; q.up = (q.up || 0) + (up * q.z - (q.up || 0)) * min(1, dt * 9); q.bar.s.position.addScaledVector(uy, q.up); }
  }

  return {
    body(P, i) { const q = all.get(P.id)?.L[i]; return q && { e: q.E, get B() { return q.B; }, giant: q.giant }; }, // FINALE: the one that his great spell ends
    get ink() { brush(); return ink; }, get kit() { brush(); return kit; }, get deaths() { return deaths; }, all, away,
    get count() { let n = 0; for (const S of all.values()) for (const q of S.L) if (q.B) n++; return n; },
    see(P, F, o) {
      let S = all.get(P.id); if (S && (!F || F.n !== S.n)) { end(S); S = null; } if (!F || !F.foes.length || F.kind === 'air' || F.kind === 'yard') return; // straw stands at the same place for you, and has nothing to tell
      if (!S) { if (F.over) return; all.set(P.id, S = { P, n: F.n, kind: F.kind, L: [], o, F }); } S.o = o; S.F = F; S_ = o || S_; while (S.L.length < F.foes.length) add(S, F.foes[S.L.length]);
      for (const f of F.foes) { const q = S.L[f.i], E = q.E; if (!f.seen || o?.x != null && !q.seen && hypot(f.x - o.x, f.z - o.z) > (q.giant ? 2.5 : 1) * HAND) continue; if (!q.dead && !q.giant && gone(q.key, S)) hush(q); /* TOGETHER */ if (!q.seen && !q.dead && !F.over && away.delete(q.id)) q.lent = !!mine(q.id)?.lent; /* he fights it again: his win did not count, and what comes now decides. Yours is still lent, now to this fight: also when you never see it, far away */ q.seen = true; if (!q.dead) { E.x = f.x; E.z = f.z; E.lift = f.lift; E.y = f.lift > 0.05 ? f.y : ground(f.x, f.y, f.z); E.yaw = f.yaw; E.hp = max(1, f.life * 100); E.home ||= { x: E.x, y: E.y, z: E.z }; }
        if (E.cue && E.cue !== f.cue && !q.dead) sets(q, E.cue, true); E.cue = q.dead ? null : f.cue; sets(q, E.cue); E.holds = q.dead || F.over || !f.holds ? null : f.holds; if (E.holds) E.holds.who = o; E.lies = q.dead || F.over ? null : f.lies; E.windup = E.cue ? clamp(E.cue.t / max(0.05, E.cue.duration)) : 0; E.stun = f.stun ? 1 : 0; E.broken = f.broken ? 1 : 0; E.open = f.open ? 1 : 0; E.weak = q.giant && f.open ? 1 : 0; E.shock = f.shock ? 1 : 0; }
      for (const e of F.events) if (e.foe) { const q = S.L[e.foe.i]; happen(q, e); if (e.type === 'death' && q.seen && S.kind === 'wild' && !q.f.boss && !q.f.echo) /* not the sparks of Raijin: they live nowhere */ { away.delete(q.id); away.set(q.id, { P, until: awayTill(q.id) }); if (!mineAt(q)) /* yours falls in your own fight */ wild()?.lend?.(q.id, true, true); if (away.size > REST) again(away.keys().next().value); } }
      if (F.over === 'win' && !S.over && S.kind === 'wild') for (const q of S.L) if (q.seen && !q.dead && !q.f.boss && !q.f.echo) { fallen_(P, q.id); if (!mineAt(q)) wild()?.lend?.(q.id, true, true); fell(q.key); if (away.size > REST) again(away.keys().next().value); } // LOST: he won, so all of them are beaten, also the one whose fall you never heard of
      if (F.over && !S.over) { S.over = F.over; for (const q of S.L) { const go = alive(q); q.over = true; if (!go || q.giant || mineAt(q)) continue; const next = host(q.key, q); if (next) pass(q, next); } }
    },
    draw(dt, show = true, own = false, movie = false) {
      seenFilm = movie; tick++; if (tick % 30 === 0) loose(); if (!all.size && !away.size && !still) { if (ink && kit.busy) { ink.start(low()); kit.draw(dt); ink.finish(dt); } return; }
      const t = clock(); if (tick % 30 === 0) for (const [id, v] of away) { if (t && t > v.until) again(id); else { const o = mine(id); if (o && !o.lent && !o.inCombat && (o.wild.life == null || o.wild.id === id)) /* its next life is a new one, for everybody */ wild().lend(id, true, true); /* beaten, also when your own fight with it only ended after his: else the Horned Gate waits for guards that nobody sees (peak_gate.js) */ } } // also when it was put away and came again
      if (show !== shown) { shown = show; for (const S of all.values()) for (const q of S.L) { if (q.B) q.B.root.visible = show; q.bar.s.visible = false; } }
      const set = [ink, look]; ink?.start(low()); look?.start(dt, { low: low(), reduced }); // before the bodies: a giant draws its own blows while it moves
      deaths?.settle(dt); let top = 0; const cam = camera.position, dot = 2 * Math.tan((camera.fov || 50) * PI / 360) / (w.tall || w.renderer.domElement.clientHeight || 800);
      for (const S of all.values()) { const first = S.L.find(q => q.B?.body && !q.dead) /* of a group only one carries the name, or it stands there three times */; for (const q of S.L) {
        const E = q.E; if (!q.seen) continue; q.d = hypot(E.x - me.x, E.y - me.y, E.z - me.z); const far = q.giant ? FARGIANT : FAR;
        if (!q.B) { const own = (q.giant ? down(q) || !!ours(q.id) : mineAt(q) || aided(q)) || !q.dead && !q.over && host(q.key) !== q; if (!q.dead && !q.over && q.d < far && !own) body(q); if (!q.B) continue; } // the one that you are fighting yourself is not drawn twice
        const B = q.B; if (q.giant && ours(q.id) || aided(q) || !q.dead && (q.d > far + 8 || mineAt(q))) { if (q.lent) { q.lent = false; back(q); } strip(q); q.bar.s.visible = false; continue; } if (!B.body) continue;
        if (!q.lent && !away.has(q.id)) { const from = lend(q); q.lent = true; if (from && hypot(from.x - E.x, from.z - E.z) < 4) { q.off = { x: from.x - E.x, y: from.y - E.y - E.lift, z: from.z - E.z, yaw: wrap(from.yaw - E.yaw) }; q.fade = 1; } } // it steps out of its own life, from where it stood for you
        else if (q.lent && !q.over && tick % 15 === 0) lend(q); // yours was put away because you were far, and has come again
        const dying = q.dead && !q.big; if (!dying) {
          if (q.off) { const k = exp(-dt * 5), O = q.off; O.x *= k; O.y *= k; O.z *= k; O.yaw *= k; if (hypot(O.x, O.z) < 0.01 && Math.abs(O.yaw) < 0.01) q.off = null; } const O = q.off || ZERO, L = E.strike ? plain(q, S.o, dt) : 0; /* STRIKES */
          B.root.visible = show; B.place(E.x + O.x + sin(E.yaw) * L, E.y + E.lift + O.y, E.z + O.z + cos(E.yaw) * L, E.yaw + O.yaw); B.walk(0); B.bored = 9; const leave = q.dead ? q.gone > (B.duel ? 32 : giantOf(E)?.endTime || 3) : S.over && !['win', 'lose'].includes(S.over) && q.f.echo, to = leave ? 0 : q.f.echo ? 0.74 : 1; q.fade += clamp(to - q.fade, -dt * 2.5, dt * 5); 
          if (q.big) { if (q.dead && !movie) q.gone = (q.gone || 0) + dt; /* FINALE: in a film it waits with going down: its body is still needed */ if (B.duel) B.far(E, q, S.o, dt); else great().creature({ player: S.o || me }, E, dt); if (q.fade < 1) B.fade(min(B.veil, q.fade)); }
          else { const veil = q.fade * (E.hp > 0 ? thinFor(B.root.position, B, cam, me) : 1); /* a friend's animal before your lens */ if (B.veil !== veil) B.fade(veil); if (E.stun || E.broken || !S.o) B.lookAt(null); else B.lookAt(S.o.x, S.o.y + 1.05, S.o.z); if (q.over) { E.cue = null; E.windup = E.open = 0; } express(B, E, null, dt, clipOf(B, E)); if (q.f.echo) B.glow(max(B.gl, 0.35)); }
        }
        const s = q.bar.s, h = high(q), at = E.y + E.lift + (q.giant ? min(giantOf(E)?.tall || h, 1.8 + 0.17 * hypot(cam.x - E.x, cam.z - E.z)) /* from close by its head is out of the picture: then before its body */ : h), k = hypot(cam.x - E.x, cam.y - at, cam.z - E.z) * dot * (q.d < 14 ? 30 : 26); top = q.dead ? 0 : !q.giant && along?.left(q.key) || E.hp / 100; s.visible = show && !movie && !q.dead && !q.over && q.fade > 0.5 && (own ? q === first : S.L.length < 4 || q.f.leads || q.d < 25) && q.d < far; if (s.visible) { bars.push(q); q.bar.set(top, q === first && !(S.o && q.d < 60 && hypot(E.x - S.o.x, E.z - S.o.z) < 9 && tagged(S.P))); s.position.set(E.x, at + 0.15 + k * 0.5, E.z); s.scale.set(k * WIDE / HIGH, k, 1); s.material.opacity = own ? 0.45 : q.d > 25 ? 0.8 : 1; }
      } }
      if (bars.length > 1) apart(dt); else if (bars.length) bars[0].up = 0; bars.length = 0;
      for (const [k, S] of all) if (k.startsWith('end.')) { S.L = S.L.filter(q => lies(q) || drop(q)); if (!S.L.length) all.delete(k); }
      for (const S of all.values()) { if (S.brood || S.kind === 'giant' && S.F?.small?.length) (S.brood ||= createBrood(w)).see(S.over || !S.L.some(q => q.B?.body) ? null : S.F.small); S.brood?.draw(dt, show); }
      const active = kit?.busy || deaths?.active || all.size > 0; if (ink && (active || still)) { if (!set[0] || !show) ink.start(low()); if (look && (!set[1] || !show)) look.start(dt, { low: low(), reduced }); if (show) { giants?.frame({ enemies: [] }, dt, { low: low(), reduced, others: perils() }); deaths.draw(dt, { low: low(), reduced }); kit.draw(dt); marks?.draw(dt); /* STRIKES */ } look?.finish(); ink.finish(show ? dt : 0); still = !!(deaths.active || kit.busy || marks?.busy); }
    },
    hit(p, reach, kind = 'wild') { let best = null, d = 1e9; for (const S of all.values()) if (S.kind === kind && !S.over) for (const q of S.L) { if (!q.B?.body || !alive(q) || Math.abs(q.E.y - p.y) > 3.5) continue; const l = hypot(q.E.x - p.x, q.E.z - p.z); if (l < reach + q.B.r * q.B.size / q.B.tall && l < d) { d = l; best = { S, q, d: l }; } } return best; },
    where(P, F) { // one place for one animal: yours when you fight it, else that of the friend whose body it has
      const S = all.get(P.id); if (!S || !F || F.over) return null; const l = [F.foes[F.hero.target], ...F.foes]; for (const f of l) { const q = f && S.L[f.i]; if (!q || q.giant && ours(q.id) || !alive(q) || !f.seen) continue; const e = mineAt(q); if (e) return { f, at: e }; const h = host(q.key); if (h && h !== q) return { f, at: h.E }; } return null;
    },
    fell, again(id) { if (away.has(id)) again(id); },
    beaten(P, id) { if (away.has(id) || !mine(id) || mine(id).inCombat || taken(id)) return; away.set(id, { P, until: awayTill(id) }); wild().lend(id, true, true); if (away.size > REST) again(away.keys().next().value); }, // he had beaten it before you came
    near(p, reach) { let best = null, d = 1e9; for (const S of all.values()) for (const q of S.L) { if (!q.B?.body || q.dead || q.over || Math.abs(q.E.y - p.y) > 3.5) continue; const l = hypot(q.E.x - p.x, q.E.z - p.z), r = reach + (q.giant ? 2.8 : q.f.boss ? 7 : q.B.r * q.B.size / q.B.tall); if (l < r && l < d) { d = l; best = S.P.name; } } return best; },
    leave(P) { // LOST: he goes right after his win: what his page had already said counts first. A yard of the demon castle stays empty also when he is gone; elsewhere they are yours again
      const S = all.get(P.id); for (const q of P.tale?.felled || []) if (q.kind === 'wild' && yard(mine(q.foe.id)) && !mine(q.foe.id).inCombat && !away.has(q.foe.id) && S?.L.some(o => o.id === q.foe.id && o.seen)) { fallen_(P, q.foe.id); wild().lend(q.foe.id, true, true); }
      if (S) end(S); for (const [id, v] of away) if (v.P.id === P.id && !yard(mine(id))) again(id); },
    clear() { for (const S of [...all.values()]) end(S, true); for (const id of away.keys()) if (!yard(mine(id))) wild()?.lend?.(id, false); away.clear(); alone.clear(); fallen.clear(); kit?.clear(); marks?.clear(); deaths?.clear(true); giants?.clear(); look?.clear(); bodies.clear(); if (ink) { ink.start(true); ink.finish(0); } still = false; },
    dispose() { this.clear(); ink?.dispose(); look?.dispose(); ink = kit = deaths = giants = look = marks = null; },
  };
}
const ZERO = { x: 0, y: 0, z: 0, yaw: 0 };

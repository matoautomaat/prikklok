// WOLKENTUIN, the sanctuary at the camp: whoever is not walking with you lives here. They sleep in their nests, swim, sit on a
// branch, run after each other and after butterflies, and use what you put down for them: one swings, two sit down to tea, one
// beats the drum. When you come home they come to you. Pet one, feed one.
//
//   const home = createHome({ W, C, w, beasts, me, pieces, sky, say })
//   home.set(creatures, things)   who lives here now, and what stands on C.spots: { p1: 'swing', ... } (rules/core.js THINGS)
//   home.update(dt, t)            every picture
//   home.near                     { creature, B, d } the one you could pet now, or null (one object, used again and again)
//   home.pet(id), home.feed(id)   home.at(id) -> B or null
// At most as many are awake in the picture as a phone can carry; the others take turns when nobody looks. A thing you put down
// gets its solids in the world (nav.solid), so you walk round it too.
import { createNav, actor, plan, drop, idle, gaze, feel, live, show, dice, clamp, wrap, TAU } from './nav.js';
import { bodyOf, voice, heaven, sight } from './wild.js';
import { charms } from './befriend.js';
import { BY_ID } from './rules/species.js';
import { PIECES } from '../pieces.js';

const COME = 18, GONE = 30, MOST = { high: 8, medium: 6, low: 4 }, ALL = { high: 14, medium: 12, low: 9 }; // metres from the edge of the camp; how many at once, and with the wild ones and your companions together
const LIKES = { flyer: { branch: 4, rock: 2, nest: 1, grass: 0.6 }, float: { water: 4, rock: 1, grass: 1 }, serpent: { water: 4, grass: 1 }, crab: { water: 3, rock: 2, nest: 1, grass: 1 }, hopper: { nest: 3, grass: 2, rock: 1.4 }, bird: { nest: 3, grass: 2 }, quad: { nest: 2.4, grass: 2.2 } };
const CALM = 1.5; // how long you stand before somebody comes to you

export function createHome({ W, C, w, beasts, me, pieces = w?.pieces, sky = null, say = null }) {
  const nav = createNav(C), R = dice(4321), tell = voice(W, say), now = heaven(sky), seen = sight(w), charm = charms(w, nav), cid = charm.join();
  const camp = (C.areas || []).find(a => a.key === 'camp') || C.start || { x: 0, y: 0, z: 0, r: 20 }, list = [], spots = new Map(), perches = (C.perches || []).map(p => ({ ...p, by: null })), Y = { creature: null, B: null, d: 0 };
  let T = 0, still = 0, speed = 0, away = 99, awake = 0, near = null, turn = 0, hello = 0, food = null, meal = null;
  const sound = (o, kind, vol = 0.6) => tell(kind, { species: o.c.species, stage: o.c.stage || 0, x: o.b.x, y: o.b.y, z: o.b.z, vol });
  const dist = o => Math.hypot(o.b.x - me.x, o.b.z - me.z);

  // ------------------------------------------------------------ who lives here
  function set(creatures, things = {}) {
    for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (creatures.some(c => c.id === o.id)) continue; list.splice(i, 1); if (o.perch) o.perch.by = null; if (!o.B) continue; if (!o.taken) quit(o);
      (nav.hand ||= new Map()).set(o.id, { x: o.b.x, y: o.b.y, z: o.b.z, yaw: o.b.yaw }); if (seen(o.b.x, o.b.y, o.b.z)) w.fx?.burst('glow', o.b.x, o.b.y + 0.4, o.b.z, { scale: 0.7 }); free(o); } // it goes with you now: pack.js begins where it stood
    for (const c of creatures) {
      const o = list.find(q => q.id === c.id); if (o) { const other = (o.c.stage || 0) !== (c.stage || 0) || o.c.hue !== c.hue; o.c = c; if (other && o.B) swap(o); continue; }
      list.push(actor({ id: c.id, c, B: null, b: null, kind: BY_ID[c.species]?.rig || 'quad', perch: null, mode: '', mt: 0, next: R() * 4, use: null, seat: 0, mate: null, lead: false, bug: -1, ba: 0, up: false, taken: false, wait: 0, turn: list.length, last: '', px: 0, py: 0, pz: 0, met: 0, asked: false, step: 0 }));
    }
    settle(); furnish(things || {});
  }
  // everybody a place of its own, who swims in the pond first
  function settle() {
    for (const o of list) { if (o.perch) continue; const f = bodyOf(o.c.species, o.c.stage || 0), like = LIKES[o.kind] || LIKES.quad; let best = null, m = 0;
      for (const p of perches) { if (p.by) continue; if (p.kind === 'water' && !f.wet || p.kind === 'branch' && !f.wing || p.kind === 'nest' && f.r > 0.62) continue; const v = (like[p.kind] || 0) + R() * 0.5; if (v > m) { m = v; best = p; } } if (best) { best.by = o; o.perch = best; } }
  }
  function figure(o, x, y, z, yaw) {
    const c = o.c, B = beasts.make(c.species, c.stage || 0, { hue: c.hue || 'plain' }); if (!B) return false; const f = bodyOf(c.species, c.stage || 0); f.r = B.r || f.r; f.h = B.h || f.h;
    o.B = B; o.b = nav.join({ ...f, tag: 'home', x, y, z, yaw }); o.b.o = o; nav.put(o.b, x, y, z, yaw); o.shown = -1; o.fade = 0; o.want = 1; o.pose = ''; o.mood = ''; o.mode = ''; o.up = o.taken = false; drop(o); o.next = R() * 3; w.scene?.add(B.root); if (B.root) B.root.visible = false; awake++; return true;
  }
  function appear(o) {
    const h = nav.hand?.get(o.id), f = bodyOf(o.c.species, o.c.stage || 0);
    if (h) { nav.hand.delete(o.id); if (figure(o, h.x, h.y, h.z, h.yaw)) { o.fade = 1; feel(o, 'happy'); plan(o, 'turn', me.x, 0, me.z, 0.8); plan(o, 'do', 'call', 0); } return; }
    const p = o.perch; if (p && !near_(p.x, p.z, f.r)) { if (!figure(o, p.x, p.y, p.z, p.yaw || 0)) return; if (p.kind === 'branch' || p.kind === 'rock') lift(o, p.x, p.y, p.z); if (p.kind !== 'water' && R() < 0.6) { plan(o, 'do', R() < 0.5 ? 'sleep' : 'sit', 6 + R() * 8); } return; }
    const P = nav.find(camp.x, camp.y, camp.z, f.r, 3, 13, R, null, 20); if (P) figure(o, P.x, P.y, P.z, R() * TAU); else o.wait = 3;
  }
  const near_ = (x, z, r) => { for (const b of nav.bodies) if (Math.hypot(b.x - x, b.z - z) < b.r + r) return true; return false; };
  function free(o) { if (!o.B) return; nav.leave(o.b); w.scene?.remove(o.B.root); beasts.free(o.B); o.B = o.b = null; awake--; if (near === o) near = null; }
  function swap(o) { const p = o.B.root?.position || o.b, x = p.x, y = p.y, z = p.z, yaw = o.b.yaw; quit(o); free(o); if (figure(o, x, y, z, yaw)) { o.fade = 1; feel(o, 'happy'); plan(o, 'do', 'happy', 0); } }

  // ------------------------------------------------------------ what stands there
  const put = (th, dx, dz, o = th.p) => { const s = Math.sin(th.yaw), c = Math.cos(th.yaw); o.x = th.x + dx * c + dz * s; o.z = th.z - dx * s + dz * c; return o; };
  function furnish(things) {
    for (const p of C.spots || []) { const item = things[p.id] || null, was = spots.get(p.id); if ((was?.item || null) === item) continue; if (was) clear(was); if (item) spots.set(p.id, build(p, item)); }
  }
  let ids = 0;
  function build(p, item) {
    const name = 't_' + item, Q = PIECES[name] || {}, th = { id: p.id, item, x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, p: { x: 0, z: 0 }, root: null, parts: [], solids: [], users: 0, kick: 0, wind: 1, fresh: T > 2 ? 1 : 0, born: T > 2 ? 0 : 1, seat: 0.62 };
    for (const q of Q.solids || []) { const s = {}; for (const k in C.solids[0]) s[k] = undefined; const o = put(th, q.x, q.z, { x: 0, z: 0 }), a = Math.abs(Math.cos(th.yaw)), b = Math.abs(Math.sin(th.yaw)); // the solids of a course stand straight: a turned box takes the room it needs
      Object.assign(s, { id: 90000 + ids++, kind: q.kind, x: o.x, y: p.y + q.y, z: o.z, yaw: 0, h: q.h, look: 'none', surf: 'normal', zone: 0, gone: false, trod: null, ragged: 0 }); if (q.kind === 'cyl') s.r = q.r; else { s.hx = s.lhx = q.hx * a + q.hz * b; s.hz = s.lhz = q.hz * a + q.hx * b; }
      s.cx = s.px = s.x; s.cy = s.py = s.y; s.cz = s.pz = s.z; s.cyaw = s.pyaw = 0; nav.solid(s, true); th.solids.push(s); }
    if (pieces?.make && (!pieces.has || pieces.has(name))) {
      const g = pieces.make(name); g.position.set(p.x, p.y, p.z); g.rotation.y = th.yaw; g.name = name; w.scene?.add(g); th.root = g;
      for (const m of Q.moves || []) { if (pieces.has && !pieces.has(m.name)) continue; const q = pieces.make(m.name); q.position.set(m.at[0], m.at[1], m.at[2]); g.add(q); th.parts.push({ g: q, m, a: 0, t: R() * 6 }); }
      if (item === 'swing' && th.parts[0]) { let low = 0; th.parts[0].g.traverse?.(q => { if (!q.geometry) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); low = Math.min(low, q.geometry.boundingBox.min.y); }); if (low) th.seat = Math.max(0.25, 2.05 + low + 0.07); }
      if (th.fresh) { g.scale.setScalar(0.01); w.fx?.burst('puff', p.x, p.y + 0.2, p.z, { n: 6, scale: 1 }); w.fx?.burst('stars', p.x, p.y + 1, p.z, { n: 10 }); }
    }
    if (th.fresh) { // something new: who is awake comes to look
      let n = 0; for (const o of list) if (o.B && !o.taken && n < 3 && o.pose !== 'sleep' && Math.hypot(o.b.x - p.x, o.b.z - p.z) < 16) { n++; quit(o); plan(o, 'look', p.x, p.y + 1, p.z, 0.5 + n * 0.3); const P = nav.find(p.x, p.y, p.z, o.b.r, 2.1, 3.4, R, o.b); if (P) plan(o, 'go', P.x, o.b.walk * 2, P.z); plan(o, 'turn', p.x, 0, p.z, 0.8); plan(o, 'do', n === 1 ? 'happy' : 'look', 0); plan(o, 'run', q => sound(q, 'happy')); }
    }
    return th;
  }
  function clear(th) { for (const o of list) if (o.use === th) quit(o); for (const s of th.solids) { s.gone = true; nav.solid(s, false); } if (th.root) { w.scene?.remove(th.root); w.fx?.burst('puff', th.x, th.y + 0.3, th.z, { n: 6, scale: 1 }); } spots.delete(th.id); }
  function turnings(dt) { // sails, pinwheels, the swing
    for (const th of spots.values()) { const g = th.root; if (!g) continue; if (th.born < 1) { th.born = Math.min(1, th.born + dt * 1.7); const u = th.born - 1; g.scale.setScalar(Math.max(0.01, 1 + 2.4 * u * u * u + 1.4 * u * u)); }
      th.wind += (1 - th.wind) * Math.min(1, dt * 0.5); th.kick = Math.max(0, th.kick - dt * 4); if (th.item === 'drum' && th.born >= 1) g.scale.set(1 + th.kick * 0.03, 1 + th.kick * 0.05, 1 + th.kick * 0.03);
      for (const q of th.parts) { const m = q.m; if (m.amp) { const amp = th.item === 'swing' ? (q.big = (q.big ?? m.amp * 0.4) + ((th.users ? 0.5 : m.amp * 0.35) - (q.big ?? 0)) * Math.min(1, dt * 0.6)) : m.amp; q.t += dt; q.a = amp * Math.sin(q.t * m.w); } else q.a += m.w * dt * th.wind; q.g.rotation[m.axis] = q.a; } }
  }

  // what each thing is good for. n: how many at once; at: where they stand, in metres from its middle; go(o, th): what they do there
  const round = (r, n = 6) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * TAU) * r, Math.cos(i / n * TAU) * r]);
  const DOES = {
    swing: { n: 1, at: [[0, 1.0]], go(o, th) { plan(o, 'run', q => { q.mode = 'ride'; q.mt = 11 + R() * 7; q.up = true; q.step = 0; drop(q); q.B.do('hop'); th.users = 1; }); } },
    teatable: { n: 2, at: [[-1.02, 0], [1.02, 0]], go(o) { plan(o, 'do', 'sit', 3 + R() * 2); plan(o, 'do', 'eat', 0); plan(o, 'do', 'sit', 5 + R() * 4); plan(o, 'do', 'happy', 0); } },
    drum: { n: 1, at: [[0, 1.32], [0, -1.32]], go(o, th) { for (let i = 0; i < 4 + R() * 3; i++) { plan(o, 'run', q => { q.B.do('hop'); th.beat = 0.36; }); plan(o, 'wait', 0.72 + (i % 3 === 2 ? 0.4 : 0)); } plan(o, 'do', 'happy', 0); } },
    fountain: { n: 3, at: round(2.25, 7), go(o, th) { plan(o, 'do', 'eat', 0); plan(o, 'run', q => { const s = Math.sin(q.b.yaw) * 0.5, c = Math.cos(q.b.yaw) * 0.5; w.fx?.burst('water', q.b.x + s, q.b.y + 0.5, q.b.z + c, { scale: 0.4 }); sound(q, 'splash', 0.4); }); plan(o, 'do', R() < 0.5 ? 'play' : 'happy', 0); plan(o, 'do', 'sit', 4 + R() * 4); } },
    koi: { n: 3, at: round(2.3, 7), fish: true, go(o) { plan(o, 'do', 'look', 0); plan(o, 'do', 'sit', 7 + R() * 6); plan(o, 'do', 'hop', 0); } },
    lanterntree: { n: 3, at: round(1.5, 5), night: 2.5, go(o, th) { plan(o, 'look', th.x, th.y + 2, th.z, 1.6); plan(o, 'do', R() < 0.4 ? 'sleep' : 'sit', 9 + R() * 8); } },
    crystallamp: { n: 2, at: round(0.95, 5), night: 2, go(o, th) { plan(o, 'look', th.x, th.y + 1, th.z, 1.4); plan(o, 'do', 'sit', 7 + R() * 6); } },
    ...Object.fromEntries(['nianbell', 'tiledrum', 'deeplamp', 'thundervane', 'moonhelm'].map((k, i) => [k, { n: 2, at: round(1.1, 5), night: i === 2 || i === 4 ? 2.5 : 1, go(o, th) { plan(o, 'look', th.x, th.y + 1.2, th.z, 1.6); plan(o, 'do', i < 2 ? 'hop' : 'sit', i < 2 ? 0 : 7 + R() * 6); plan(o, 'do', 'happy', 0); } }])), // what the giants gave you (giant_gifts.js)
    moonlamp: { n: 2, at: round(0.95, 5), night: 3, go(o, th) { plan(o, 'look', th.x, th.y + 1.3, th.z, 1.4); plan(o, 'do', 'sleep', 11 + R() * 8); } },
    mill: { n: 2, at: [[-0.7, 2.7], [0.8, 2.9]], go(o, th) { plan(o, 'look', th.x, th.y + 2.6, th.z, 1); plan(o, 'do', 'sit', 6 + R() * 5); plan(o, 'do', 'happy', 0); } },
    tent: { n: 1, at: [[0, 2.1]], night: 2, go(o, th) { put(th, 0, 0.1); plan(o, 'go', th.p.x, o.b.walk, th.p.z); put(th, 0, 3); plan(o, 'turn', th.p.x, 0, th.p.z, 0.8); plan(o, 'do', 'sleep', 14 + R() * 10); put(th, 0, 2.4); plan(o, 'go', th.p.x, o.b.walk, th.p.z); } },
    pinwheels: { n: 2, at: [[-0.55, 1.35], [0.6, 1.4]], go(o, th) { for (let i = 0; i < 2; i++) { plan(o, 'do', 'call', 0.7); plan(o, 'run', q => { th.wind = 7; w.fx?.burst('petals', th.x, th.y + 1.2, th.z, { n: 3 }); sound(q, 'call', 0.4); }); plan(o, 'wait', 1.6); } plan(o, 'do', 'happy', 0); } },
    kite: { n: 1, at: [[0, 1.4]], go(o, th) { for (let i = 1; i < 6; i++) { put(th, Math.sin(i * 1.25) * 2.2, Math.cos(i * 1.25) * 2.2); plan(o, 'go', th.p.x, o.b.run * 0.55, th.p.z); } plan(o, 'look', th.x, th.y + 4.2, th.z, 1.5); plan(o, 'do', 'happy', 0); } },
  };
  function using(o, s) { // goes to one of your things, when there is room
    let best = null, m = 0; for (const th of spots.values()) { const d = DOES[th.item]; if (!d || th.users >= d.n || th.born < 1) continue; const v = (0.4 + R()) * (s.phase === 'night' || s.phase === 'dusk' ? d.night || 1 : 1) * (th.fresh ? 3 : 1) * (o.last === th.item ? 0.2 : 1) / (1 + Math.hypot(th.x - o.b.x, th.z - o.b.z) * 0.05); if (v > m) { m = v; best = th; } }
    if (!best) return false; const d = DOES[best.item], b = o.b; let at = null, l = 1e9; for (const q of d.at) { const k = 1 + Math.max(0, b.r - 0.32) / Math.hypot(q[0], q[1]); put(best, q[0] * k, q[1] * k); const e = Math.hypot(best.p.x - b.x, best.p.z - b.z) + (best.item === 'teatable' ? R() * 9 : 0); if (e >= l || !nav.free(best.p.x, best.y + 0.3, best.p.z, b.r, b) || nav.bodies.some(k => k !== b && Math.hypot(k.x - best.p.x, k.z - best.p.z) < k.r + b.r)) continue; l = e; at = { x: best.p.x, z: best.p.z }; }
    if (!at) return false; best.fresh = 0; best.users++; o.use = best; o.last = best.item; o.mode = 'use'; o.mt = 45; plan(o, 'go', at.x, b.walk * 1.5, at.z);
    plan(o, 'run', q => { if (Math.hypot(at.x - b.x, at.z - b.z) > 0.8) { quit(q); return; } plan(q, 'turn', best.x, 0, best.z, 0.9); d.go(q, best); }); return true;
  }

  // ------------------------------------------------------------ up on a branch, a stone or a swing: no ground to walk on
  function lift(o, x, y, z) { const b = o.b; o.up = true; b.x = x; b.y = b.base = y; b.z = z; b.v = b.w = b.vx = b.vz = 0; b.going = false; b.pitch = 0; }
  function down(o) { const b = o.b; o.up = false; const P = nav.find(b.x, Math.min(b.y, camp.y + 0.4), b.z, b.r, 0.9, 2.8, R, b, 24); if (P) { nav.leap(b, P.x, P.y, P.z); o.B.do?.('hop'); } else { const f = nav.floor(b.x, b.z, b.y); if (f > -1e9) nav.put(b, b.x, f, b.z); } }
  function quit(o) {
    if (o.bug >= 0) { charm.flit(o.bug, false); o.bug = -1; } if (o.use) { o.use.users = Math.max(0, o.use.users - 1); o.use = null; } if (o.mate) { const m = o.mate; o.mate = m.mate = null; m.mode = ''; drop(m); } if (meal === o) meal = null;
    drop(o); o.mode = ''; if (o.up) { if (o.pose) { o.pose = ''; o.B.do?.('idle'); } down(o); }
  }

  // ------------------------------------------------------------ what it does by itself
  function nest(o, name, sec) { // to its own place
    const p = o.perch, b = o.b; if (!p) { plan(o, 'do', name, sec); return; }
    if (p.kind === 'branch' || p.kind === 'rock') { const a = Math.atan2(b.x - p.x, b.z - p.z), x = p.x + Math.sin(a) * 1.7, z = p.z + Math.cos(a) * 1.7; if (Math.hypot(b.x - p.x, b.z - p.z) > 2.3) plan(o, 'go', x, b.walk * 1.4, z);
      plan(o, 'run', q => { if (Math.hypot(b.x - p.x, b.z - p.z) > 4) return; nav.leap(b, p.x, p.y, p.z, 0.7, 0.5 + Math.max(0, p.y - b.y) * 0.16); q.B.do('hop'); q.mode = 'perch'; q.mt = sec + 3; q.step = 0; q.wish = name; }); return; }
    if (Math.hypot(p.x - b.x, p.z - b.z) > 0.4) plan(o, 'go', p.x, b.walk * 1.3, p.z, 0.25); plan(o, 'turn', p.x + Math.sin(p.yaw || 0) * 3, 0, p.z + Math.cos(p.yaw || 0) * 3, 0.8); plan(o, 'do', name, sec);
  }
  function choose(o, s) {
    const b = o.b, night = s.phase === 'night', wet = s.weather === 'rain' || s.weather === 'storm', kid = o.c.temper === 'playful' ? 1.6 : o.c.temper === 'calm' ? 0.6 : 1; let asleep = 0, all = 0; for (const q of list) if (q.B) { all++; if (q.pose === 'sleep' || q.wish === 'sleep' && q.mode === 'perch') asleep++; }
    const P = [ // one after the other: how gladly, and what
      night ? 4 : (s.phase === 'noon' ? 0.9 : 0.35) + (all > 1 && !asleep ? 2.5 : 0), 1.2, o.kind === 'float' || o.kind === 'serpent' ? 0.3 : 1.7, 1.3, all > 1 && !night ? 1.1 * kid : 0, night || wet ? 0 : 0.8 * kid, spots.size ? 2.8 : 0,
    ]; let sum = 0; for (const p of P) sum += p; let r = R() * sum, i = 0; while (i < P.length - 1 && (r -= P[i]) > 0) i++;
    if (i === 0) nest(o, 'sleep', night ? 25 + R() * 20 : 12 + R() * 10); else if (i === 1) nest(o, 'sit', 7 + R() * 7);
    else if (i === 2) { for (let k = 0; k < 2; k++) { const Q = nav.find(b.x, b.y, b.z, b.r, 0.8, 2.6, R, b); if (Q) plan(o, 'go', Q.x, b.walk * 0.8, Q.z); plan(o, 'do', 'eat', 0); } }
    else if (i === 3) { const Q = nav.find(camp.x, camp.y, camp.z, b.r, 2, 12, R, b, 8); if (Q) { plan(o, 'look', Q.x, Q.y + 0.5, Q.z, 0.4); plan(o, 'go', Q.x, b.walk, Q.z); } plan(o, 'do', 'look', 0); }
    else if (i === 4) { let m = null, d = 11; for (const q of list) if (q !== o && q.B && !q.mode && !q.taken && !q.up && q.pose !== 'sleep' && Math.abs(q.b.y - b.y) < 1) { const l = Math.hypot(q.b.x - b.x, q.b.z - b.z); if (l < d) { d = l; m = q; } } if (m) { drop(m); o.mode = m.mode = 'tag'; o.mt = m.mt = 9 + R() * 6; o.mate = m; m.mate = o; o.lead = true; m.lead = false; sound(o, 'happy'); plan(o, 'do', 'play', 1); } }
    else if (i === 5) { o.mode = 'bug'; o.mt = 7 + R() * 5; o.ba = R() * TAU; } else if (!using(o, s)) plan(o, 'do', 'look', 0);
    o.next = 0.5 + R() * 2;
  }
  // games that go on from picture to picture
  function playing(o, dt) {
    const b = o.b; o.mt -= dt;
    if (o.mode === 'tag') {
      const m = o.mate; if (!m || !m.B || o.mt <= 0) { quit(o); if (m?.B) { for (const [q, k] of [[o, m], [m, o]]) { plan(q, 'turn', k.b.x, 0, k.b.z, 0.6); plan(q, 'do', 'happy', 0); } charm.hearts((b.x + m.b.x) / 2, Math.max(b.y + b.h, m.b.y + m.b.h), (b.z + m.b.z) / 2, 2, 0.2); } return; }
      if (o.pose) { plan(o, 'turn', m.b.x, 0, m.b.z, 0.2); } if (!idle(o)) return; const d = Math.hypot(m.b.x - b.x, m.b.z - b.z);
      if (o.lead) { if (!b.going || b.stuck > 0.5) { const P = nav.find(camp.x + (b.x - camp.x) * 0.5, camp.y, camp.z + (b.z - camp.z) * 0.5, b.r, 1.5, 7, R, b); if (P) nav.go(b, P.x, P.z, b.run * 0.6); } }
      else { nav.go(b, m.b.x, m.b.z, d < b.r + m.b.r + 0.7 ? b.walk : b.run * 0.66); if (d < b.r + m.b.r + 0.55 && o.mt > 1.5) { o.lead = true; m.lead = false; nav.stop(m.b); nav.stop(b); plan(m, 'do', 'hop', 0); plan(o, 'do', 'happy', 0.5); sound(m, 'happy', 0.5); } }
      gaze(o, m.b.x, m.b.y + m.b.h * 0.6, m.b.z);
    } else if (o.mode === 'bug') {
      if (o.pose) { plan(o, 'turn', b.x + 1, 0, b.z, 0.2); return; } if (o.bug < 0) { o.bug = charm.flit(-1, true); if (o.bug < 0) { o.mode = ''; return; } o.hx = b.x; o.hz = b.z; }
      o.ba += dt * (0.6 + 0.35 * Math.sin(T * 1.3 + o.ba)); const r = 2.4 + Math.sin(o.ba * 1.7), x = o.hx + Math.sin(o.ba) * r, z = o.hz + Math.cos(o.ba) * r, y = b.y + b.h + 0.35 + 0.25 * Math.sin(T * 2.6), d = Math.hypot(x - b.x, z - b.z); charm.flit(o.bug, true, x, y, z); gaze(o, x, y, z, 0.3);
      if (o.mt <= 0) { quit(o); plan(o, 'look', x, y + 2, z, 1); plan(o, 'do', 'sit', 2); return; }
      if ((o.step -= dt) <= 0 && d < b.r + 0.8 && !o.B.busy) { o.step = 1.7 + R(); nav.stop(b); o.B.do('hop'); } else if (!o.B.busy) { if (d > b.r + 0.35 && nav.free(x, b.y + 0.3, z, b.r, b)) nav.go(b, x, z, b.walk * 2.2); else { nav.stop(b); nav.turn(b, x, z); } }
    } else if (o.mode === 'perch') { // first the jump, then it stays up there
      const p = o.perch; if (!o.step) { if (b.J.on) return; o.step = 1; lift(o, p.x, p.y, p.z); plan(o, 'do', o.wish, 0.5); } b.yaw += clamp(wrap((p.yaw || 0) - b.yaw), -2 * dt, 2 * dt); if (o.mt <= 0) quit(o);
    } else if (o.mode === 'ride') { // on the swing: it moves with the seat
      const th = o.use, q = th?.parts[0]; if (!th || !q || o.mt <= 0 && Math.abs(q.a) < 0.2) { quit(o); if (o.B) { plan(o, 'do', 'happy', 0); sound(o, 'happy'); } return; }
      const l = 2.05 - th.seat, a = q.a, up = 2.05 - Math.cos(a) * l, back = -Math.sin(a) * l; put(th, 0, back); o.step = Math.min(1, o.step + dt * 2.6); const k = o.step, h = k < 1 ? Math.sin(k * Math.PI) * 0.4 : 0; b.x += (th.p.x - b.x) * (k < 1 ? k * 0.35 : 1); b.z += (th.p.z - b.z) * (k < 1 ? k * 0.35 : 1); b.y = k < 1 ? Math.max(b.y, th.y + up * k) + h * 0.1 : th.y + up; b.base = th.y; b.yaw = wrap(th.yaw); b.pitch = -a * 0.8;
      if (k >= 1 && o.pose !== 'sit' && !o.B.busy) { plan(o, 'do', 'sit', 1); feel(o, 'happy'); } if ((o.next -= dt) < 0) { o.next = 4 + R() * 3; sound(o, 'happy', 0.5); charm.hearts(b.x, b.y + b.h, b.z, 1, 0.1); }
    } else if (o.mode === 'use') { const th = o.use; if (th && DOES[th.item].fish && o.pose === 'sit') { const a = th.parts[0]?.a || 0; gaze(o, th.x + Math.sin(a) * 0.9, th.y + 0.3, th.z + Math.cos(a) * 0.9, 0.4); } if (th?.beat > 0 && (th.beat -= dt) <= 0) { th.kick = 1; tell('drum', { species: o.c.species, x: th.x, y: th.y + 1, z: th.z, vol: 0.8 }); w.fx?.burst('ring', th.x, th.y + 0.05, th.z, { scale: 0.5 }); } if (o.mt <= 0 || idle(o)) quit(o);
    } else if (o.mode === 'come') { if (idle(o) || o.mt <= 0) { o.mode = ''; o.next = 2 + R() * 3; } else if (Math.hypot(o.gx - me.x, o.gz - me.z) > 3.4) { quit(o); } }
    else if (o.mode === 'pet' && (idle(o) || o.mt <= 0)) { o.mode = ''; o.next = 1.5 + R() * 2; if (meal === o) meal = null; }
  }

  // ------------------------------------------------------------ with you
  function come(o, wait, l = 1.7) { // to you, never between you and the camera
    const b = o.b, e = w.camera?.matrixWorld?.elements, back = e ? Math.atan2(e[12] - me.x, e[14] - me.z) + Math.PI : Math.atan2(b.x - me.x, b.z - me.z); for (let i = 0; i < 7; i++) { const a = back + (R() - 0.5) * (2 + i * 0.4), d = l + b.r + R() * 0.8, x = me.x + Math.sin(a) * d, z = me.z + Math.cos(a) * d; if (!nav.free(x, me.y + 0.3, z, b.r, b) || Math.abs(nav.F - me.y) > 1 || nav.bodies.some(k => k !== b && Math.hypot(k.x - x, k.z - z) < k.r + b.r + 0.1)) continue;
      quit(o); o.mode = 'come'; o.mt = 14; o.gx = x; o.gz = z; o.met = T; if (wait) plan(o, 'wait', wait); plan(o, 'look', me.x, me.y + 1.1, me.z, 0.3); plan(o, 'go', x, Math.max(b.walk * 2, b.run * 0.6), z); plan(o, 'turn', me.x, 0, me.z, 0.9); return true; } return false;
  }
  function welcome() { // you are home again
    const l = list.filter(o => o.B && !o.taken && o.pose !== 'sleep' && dist(o) < 24 && Math.abs(o.b.y - me.y) < 3).sort((a, b) => dist(a) - dist(b)).slice(0, 4);
    l.forEach((o, i) => { if (!come(o, i * 0.35)) return; feel(o, 'happy'); if (i < 2) sound(o, 'call', 0.8); plan(o, 'do', i % 2 ? 'happy' : 'play', 0); plan(o, 'run', q => { sound(q, 'happy'); charm.hearts(q.b.x, q.b.y + q.b.h, q.b.z, 3, 0.22); }); plan(o, 'do', 'sit', 4 + R() * 4); });
  }
  function notice(o, dt, d) { // you are close: a look, and who is curious comes nearer
    if (o.pose === 'sleep') return; if (d < 4.2 && !o.mate && o.bug < 0) gaze(o, me.x, me.y + 1.1, me.z, 0.3);
    if (o.mode || nav.quiet || still < CALM || d > 7 || T - o.met < 22 || turn % 20) return; if (d < 2.4) { o.met = T; drop(o); plan(o, 'turn', me.x, 0, me.z, 0.9); plan(o, 'do', R() < 0.5 ? 'happy' : 'sit', 2.5); feel(o, 'happy'); } else if (R() < 0.3 && come(o, 0)) { plan(o, 'do', 'look', 0); plan(o, 'do', 'sit', 5); }
  }
  const face = o => { if (o.up) { if (o.mode !== 'ride') o.b.yaw = Math.atan2(me.x - o.b.x, me.z - o.b.z); } else plan(o, 'turn', me.x, 0, me.z, 0.7); };
  function pet(id) {
    const o = list.find(q => q.id === id); if (!o?.B || o.taken) return; const b = o.b, k = o.c.hearts | 0, top = b.y + b.h; o.met = T; charm.hearts(b.x, top, b.z, 3 + k, 0.24 + b.r * 0.3); if (o.pose === 'sleep') { sound(o, 'yawn', 0.5); return; } // it smiles in its sleep
    if (o.up) { o.B.do('happy'); o.pose = ''; sound(o, 'happy', 0.8); if (o.mode === 'perch') plan(o, 'do', 'sit', 1); return; } quit(o); o.mode = 'pet'; o.mt = 5; feel(o, 'happy'); face(o); if (k >= 3) plan(o, 'do', 'play', 0); if (k >= 5) { plan(o, 'do', 'hop', 0); plan(o, 'run', q => charm.hearts(b.x, b.y + b.h, b.z, 5, 0.4)); } if (k < 3 || k >= 5) plan(o, 'do', 'happy', 0); sound(o, 'happy', 0.9);
  }
  function feed(id) { // a dumpling, from your hand
    const o = list.find(q => q.id === id); if (!o?.B || o.taken) return; const b = o.b; if (o.up) { quit(o); } else quit(o); o.mode = 'pet'; o.mt = 7; o.met = T; feel(o, 'keen'); face(o); plan(o, 'run', () => { if (food) food.t = 0.0001; }); plan(o, 'wait', 0.55); plan(o, 'do', 'eat', 0); plan(o, 'run', q => { feel(q, 'happy'); sound(q, 'eat', 0.8); charm.hearts(b.x, b.y + b.h, b.z, 4, 0.3); }); plan(o, 'do', 'happy', 0);
    if (!food) { const g = pieces?.has?.('f_dumpling') ? pieces.make('f_dumpling') : null; food = { g, t: 0 }; if (g) { g.visible = false; w.scene?.add(g); } } food.t = 0; meal = o;
  }
  function eating(dt) {
    if (!food || !food.t) return; food.t += dt; const g = food.g, o = meal; if (!g || !o?.B || food.t > 2.1) { food.t = 0; if (g) g.visible = false; return; }
    const b = o.b, u = clamp(food.t / 0.5), s = Math.sin(b.yaw) * (b.r + 0.12), c = Math.cos(b.yaw) * (b.r + 0.12); g.visible = true; g.position.set(me.x + (b.x + s - me.x) * u, me.y + 1.05 + (b.y + 0.14 - me.y - 1.05) * u + Math.sin(u * Math.PI) * 0.45, me.z + (b.z + c - me.z) * u); g.rotation.y = food.t * 3; g.scale.setScalar(0.5 * (food.t < 1 ? 1 : Math.max(0.01, 1 - (food.t - 1) / 0.9)));
  }

  // ------------------------------------------------------------ every picture
  function update(dt, t) {
    T += dt; turn++; const s = now(t ?? T), far = Math.max(0, Math.hypot(me.x - camp.x, me.z - camp.z) - (camp.r || 20)), max = MOST[w.tier] || 6; speed += (Math.hypot(me.vx || 0, me.vz || 0) - speed) * Math.min(1, dt * 6); still = speed < 0.4 ? still + dt : 0;
    if (far > 12) away += dt; else if (far <= 0 && away > 20 && me.y < camp.y + 4 && !nav.quiet) { away = 0; hello = 0.9; } if (hello > 0 && (hello -= dt) <= 0) welcome();
    nav.guests = far < COME ? Math.min(max, list.length) : 0; // the wild ones round the camp make room
    if (far < 70) turnings(dt); for (const th of spots.values()) if (th.root) th.root.visible = far < 70;
    let best = null, bd = 2.3, wait = null; const e = w.camera?.matrixWorld?.elements;
    for (let i = 0; i < list.length; i++) { const o = list[i];
      if (!o.B) { if (far < COME + 16 && !o.asked) { o.asked = true; Promise.resolve(beasts.load(o.c.species)).catch(() => { o.asked = false; }); } if ((o.wait -= dt) <= 0 && far < COME && beasts.ready(o.c.species) && (!wait || nav.hand?.has(o.id) || o.turn < wait.turn && !nav.hand?.has(wait.id))) wait = o; continue; }
      const b = o.b, p = o.B.root?.position; if (nav.quiet && p && !o.taken && Math.abs(p.x - o.px) + Math.abs(p.y - o.py) + Math.abs(p.z - o.pz) > 0.02) { quit(o); o.taken = true; b.off = true; } // growing up: somebody else moves it now
      if (o.taken) { if (nav.quiet) continue; o.taken = b.off = false; nav.put(b, p.x, p.y, p.z, o.B.root.rotation?.y ?? b.yaw); o.shown = -1; o.fade = o.want = 1; o.pose = o.mood = ''; }
      const d = dist(o); if (far > GONE) { free(o); continue; } if (far > 26 && (turn + i) % 2) continue; const st = far > 26 ? dt * 2 : dt; // far away: half the steps
      if (o.want === 0 && o.fade <= 0) { free(o); o.turn = turn + 1e6; o.wait = 8; continue; }
      notice(o, st, d); if (o.mode) playing(o, st); if (!o.B) continue; if (!o.mode && idle(o) && !b.J.on && (o.next -= st) <= 0) choose(o, s);
      live(nav, o, st, me); if (!o.up) { if (o.kind === 'flyer') b.up = o.pose || !b.going ? 0 : b.pace > b.walk * 1.4 ? 0.9 : 0.3; nav.move(b, st, me); if (b.landed) w.fx?.burst('puff', b.x, b.y + 0.05, b.z, { n: 3, scale: 0.5 }); }
      if (e) { const l = Math.hypot(b.x - e[12], b.y + b.h * 0.5 - e[13], b.z - e[14]); o.shy += (clamp((2 + b.r - l) / 0.9) - o.shy) * Math.min(1, st * 8); if (o.shy < 0.01) o.shy = 0; }
      show(o, st); if (p) { o.px = p.x; o.py = p.y; o.pz = p.z; } const l = d - b.r; if (l < bd && b.y - me.y < 2 && me.y - b.y < 1.4 && !(o.mode === 'tag' && speed > 1)) { bd = l; best = o; }
    }
    if (near?.B && best && best !== near) { const l = dist(near) - near.b.r; if (l < 2.6 && l < bd + 0.5) { best = near; bd = l; } } near = best; if (best) { Y.creature = best.c; Y.B = best.B; Y.d = bd; }
    if (wait && awake < max && nav.bodies.length < (ALL[w.tier] || 12)) { appear(wait); wait.turn = turn; } else if (wait && turn % 600 === 0) { for (const o of list) if (o.B && !o.mode && o.want && !o.taken && !o.up && dist(o) > 14 && !seen(o.b.x, o.b.y, o.b.z)) { o.want = 0; o.fade = 0; break; } } // the others take turns, out of sight
    eating(dt); charm.update(dt, cid);
  }
  return {
    set, update, pet, feed, get near() { return near && !nav.quiet ? Y : null; }, at(id) { return list.find(q => q.id === id)?.B || null; }, has: id => list.some(o => o.id === id), get list() { return list; }, spots, nav,
    dispose() { for (const o of list) { if (o.bug >= 0) charm.flit(o.bug, false); free(o); } list.length = 0; nav.guests = 0; for (const th of [...spots.values()]) { for (const s of th.solids) nav.solid(s, false); if (th.root) w.scene?.remove(th.root); } spots.clear(); if (food?.g) w.scene?.remove(food.g); charm.dispose(); },
  };
}

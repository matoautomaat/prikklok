// WOLKENTUIN, the wild ones: they graze, nap under a tree, chase a butterfly, play tag, look for a dry place when it rains
// and notice you. What they do when you come near depends on their temper: a curious one comes to look when you stand still,
// a proud one stays where it is, a shy one only lets you come if you walk slowly.
//
//   const wild = createWild({ W, C, w, beasts, me, sky, say })
//   wild.set(wildsAt(now, C.homes))   as often as you like; who is new comes, who has left walks off
//   wild.update(dt, t)                every picture
//   wild.near                         { wild, B, d } the one you could sing to now, or null (one object, used again and again)
//   wild.take(id)                     it became a friend: it goes to your companions (pack.js) or in a trail of light to the camp
//   wild.fell(id)                     beaten in a fight: it is gone, at once
//   wild.scare(id)                    it did not want to (yet): it hops away, turns round and says goodbye
//   wild.hop(id)                      a lantern did not hold it: it shakes its head and hops off a little, but it stays
//   wild.lift(id, y, tilt)            it hangs in a lantern, so high above its place; nobody else moves it. free(id) puts it down
//   o.seen 0..1, o.side               how much it has noticed of you (noticeOf in rules/catch.js) and where you are: 1 before it, -1 behind it
//   help(key)                         a word of help for the player ('say.shy'), a key of texts.js
//   sky() -> { phase, weather }       skyAt() of rules/clock.js; without it I look at the clock myself
//   say(kind, o)                      sounds: 'notice' 'call' 'happy' 'eat' 'yawn' 'hop' 'splash' with { species, x, y, z }; without it they go into W.ev as { type: 'echo', kind }
import { createNav, actor, plan, drop, idle, gaze, feel, act, live, show, dice, clamp, wrap, TAU } from './nav.js';
import { charms } from './befriend.js';
import { BY_ID, TEMPERS } from './rules/species.js';
import { skyAt } from './rules/clock.js';
import { noticeOf, noticing, EYE } from './rules/catch.js';

const SOON = 86, COME = 60, GONE = 74, FAR = 30, MOST = { high: 10, medium: 8, low: 6 }; // metres: get the model, appear, disappear; how many at once
const HIDE = /^(bush|reeds|flowers|bamboo|shroom_m|fern|corn|wheat|hedge)/; // between these you are hard to see
const NIGHT = { lampio: 1, oeli: 1, trommo: 0.5, lumi: 1, inkra: 1, vonkel: 0.5, dakko: 0.5 }, WETTISH = { lampio: 0.5, lotil: 1, zegella: 1, kwaki: 1, porsela: 1, zijdra: 1, inkra: 1, dakko: 1 }; // who likes the night, who likes rain
const PACE = { quad: [1, 4.6], hopper: [1.3, 5.4], bird: [0.85, 3.8], crab: [0.6, 2.7], slide: [0.55, 2.3], float: [1, 4], flyer: [1.6, 6], serpent: [1.2, 5] }; // walk and run of a small one
export const bodyOf = (id, stage = 0) => { const s = BY_ID[id], f = s?.stages[stage] || s?.stages[0] || { size: 0.5, r: 0.35 }, p = PACE[s?.rig] || PACE.quad, k = 0.75 + f.size * 0.45, wing = s?.rig === 'flyer' || s?.rig === 'float' || s?.rig === 'serpent'; return { r: f.r, h: f.size, walk: p[0] * k, run: p[1] * k, wing, wet: s?.rig === 'crab' || s?.rig === 'float' || s?.rig === 'serpent', draft: s?.rig === 'crab' ? 0.22 : -0.04 }; };
export const voice = (W, say) => say || ((kind, o) => { W.ev?.push({ type: 'echo', kind, id: null, ...o }); });
export const heaven = sky => { let s = null, t = -9; return at => { if (at - t > 1 || at < t) { t = at; s = (typeof sky === 'function' ? sky() : sky) || skyAt(Date.now()); } return s; }; };
// is this place in the picture? With a wide edge, so nobody sees the moment itself
export function sight(w) {
  const c = w?.camera; return (x, y, z, r = 1.5) => { const e = c?.matrixWorld?.elements; if (!e) return false; const dx = x - e[12], dy = y - e[13], dz = z - e[14], f = -(dx * e[8] + dy * e[9] + dz * e[10]); if (f < -r) return false; const s = Math.abs(dx * e[0] + dy * e[1] + dz * e[2]), u = Math.abs(dx * e[4] + dy * e[5] + dz * e[6]), k = Math.tan((c.fov || 50) * Math.PI / 360); return s < f * k * (c.aspect || 1) * 1.1 + r && u < f * k * 1.1 + r; };
}

export function createWild({ W, C, w, beasts, me, sky = null, say = null, help = null }) {
  const nav = createNav(C), list = new Map(), homes = new Map((C.homes || []).map(h => [h.id, h])), tell = voice(W, say), now = heaven(sky), seen = sight(w), charm = charms(w, nav), cid = charm.join(), Y = { wild: null, B: null, d: 0 }; // Y: the answer of `near`
  const tall = (C.decor || []).filter(d => HIDE.test(d.name)); let hidden = false, hideT = 0;
  let close = null, still = 0, pace = 0, turn = 0, T = 0, alive = 0;
  const sound = (o, kind, vol = 1) => tell(kind, { species: o.wild.species, stage: o.wild.stage || 0, x: o.b.x, y: o.b.y, z: o.b.z, vol });

  function set(l) {
    for (const o of list.values()) o.here = false;
    for (const q of l) { const o = list.get(q.id); if (o) { o.here = true; o.wild = q; continue; } const home = homes.get(q.home); if (!home || !BY_ID[q.species]) continue;
      list.set(q.id, actor({ wild: q, home, here: true, B: null, b: null, R: dice(q.seed ^ 0x51ab), aware: 0, seen: 0, side: 1, up: null, trust: 0, calm: 0, next: 0, mode: '', mt: 0, mate: null, bug: -1, run: 0, met: false, dt: 0, tick: 0, wait: 0, bye: false, told: 0, temper: TEMPERS[q.temper] || TEMPERS.calm })); }
    for (const [id, o] of list) if (!o.here && !o.bye && !o.held) { if (!o.B) list.delete(id); else leave(o); }
  }
  function appear(o) {
    const h = o.home, q = o.wild, B = beasts.make(q.species, q.stage || 0, { hue: q.hue || 'plain' }); if (!B) return; const f = bodyOf(q.species, q.stage); f.r = B.r || f.r; f.h = B.h || f.h;
    const b = nav.join({ ...f, tag: 'wild', x: h.x, y: h.y, z: h.z, yaw: o.R() * TAU }), a = (q.slot || 0) * 2.3 + o.R(), P = nav.find(h.x + Math.sin(a) * h.r * 0.5, h.y, h.z + Math.cos(a) * h.r * 0.5, b.r, 0, h.r, o.R, b, 24) || nav.find(h.x, h.y, h.z, b.r, 0, h.r * 2.4, o.R, b, 40);
    if (!P) { nav.leave(b); beasts.free(B); o.wait = 5; return; }
    nav.put(b, P.x, P.y, P.z); o.b = b; o.B = B; b.o = o; o.fade = 0; o.want = 1; o.shown = -1; o.pose = ''; o.mood = ''; w.scene?.add(B.root); alive++; if (B.root) B.root.visible = false; drop(o); o.next = 0; o.mode = '';
    if (h.kind === 'air' && b.wing) { b.up = 1.2; b.lift = 1.2; }
  }
  function vanish(o) { if (!o.B) return; if (o.bug >= 0) { charm.flit(o.bug, false); o.bug = -1; } nav.leave(o.b); w.scene?.remove(o.B.root); beasts.free(o.B); o.B = o.b = null; alive--; if (o.mate) { o.mate.mate = null; o.mate = null; } if (close === o) close = null; }

  // ---------------------------------------------------------- by itself
  const roam = o => o.home.r * 1.7 + 1.5;
  function wander(o, far = 1, k = 1) { const h = o.home, P = nav.find(h.x, h.y, h.z, o.b.r, 0, roam(o) * far, o.R, o.b); if (!P) return false; plan(o, 'look', P.x, P.y + o.b.h * 0.5, P.z, 0.35 + o.R() * 0.5); plan(o, 'go', P.x, o.b.walk * k * (0.85 + o.R() * 0.3), P.z); return true; }
  const DOES = { // what it may do when nobody disturbs it, and how gladly
    graze: { p: (o, s) => (o.kind === 'float' || o.kind === 'serpent' ? 0.3 : 3) * (s.phase === 'morning' ? 1.6 : 1), go(o) { const b = o.b; for (let i = 0; i < 2 + o.R() * 2; i++) { const P = nav.find(b.x, b.y, b.z, b.r, 0.5, 1.8, o.R, b); if (P && Math.hypot(P.x - o.home.x, P.z - o.home.z) < roam(o)) plan(o, 'go', P.x, b.walk * 0.7, P.z); plan(o, 'do', 'eat', 1.8 + o.R() * 2); plan(o, 'run', q => { if (q.near2 < 14) sound(q, 'eat', 0.5); }); plan(o, 'wait', 0.3 + o.R() * 0.8); } } },
    stroll: { p: () => 2, go(o) { wander(o); plan(o, 'do', 'look', 0); } },
    gaze: { p: () => 1, go(o) { const a = o.R() * TAU; plan(o, 'look', o.b.x + Math.sin(a) * 6, o.b.y + 0.4 + o.R() * 2, o.b.z + Math.cos(a) * 6, 1.4 + o.R()); plan(o, 'do', 'look', 0); } },
    sit: { p: (o, s) => (s.phase === 'dusk' ? 1.6 : 0.8), go(o) { plan(o, 'do', 'sit', 5 + o.R() * 7); } },
    nap: { p: (o, s) => { const n = NIGHT[o.wild.species] || 0; return s.phase === 'night' ? 5 * (1 - n) + 0.05 : s.phase === 'noon' ? 0.9 + n * 5 : s.phase === 'morning' ? 0.3 + n * 5 : n * 1.5; }, go(o) { const h = o.home, c = nav.cover(h.x, h.z, h.r * 2 + 4); if (c) { const a = Math.atan2(h.x - c.x, h.z - c.z) + (o.R() - 0.5), P = nav.find(c.x + Math.sin(a) * 1.7, h.y, c.z + Math.cos(a) * 1.7, o.b.r, 0, 1, o.R, o.b); if (P) plan(o, 'go', P.x, o.b.walk * 0.8, P.z); } plan(o, 'do', 'sit', 1.6); plan(o, 'run', q => { if (q.near2 < 14) sound(q, 'yawn', 0.5); }); plan(o, 'do', 'sleep', 22 + o.R() * 30); plan(o, 'do', 'wake', 1.4); plan(o, 'do', 'look', 0); } },
    bug: { p: (o, s) => (s.phase === 'night' || s.weather === 'rain' || s.weather === 'storm' || o.near2 > 34 ? 0 : o.wild.temper === 'playful' ? 2.4 : 0.9), go(o) { o.mode = 'bug'; o.mt = 7 + o.R() * 5; } },
    tag: { p: (o, s) => (o.near2 > 40 || s.phase === 'night' ? 0 : 2.6), go(o) { const m = mateOf(o); if (!m) return; for (const q of [o, m]) { drop(q); q.mode = 'tag'; q.mt = 9 + o.R() * 5; } o.mate = m; m.mate = o; o.lead = true; m.lead = false; plan(o, 'do', 'play', 0.9); plan(m, 'do', 'play', 0.9); } },
    soar: { p: o => (o.kind === 'flyer' && o.home.kind !== 'wood' ? 4 : 0), go(o) { o.mode = 'soar'; o.mt = 14 + o.R() * 12; o.turn = o.R() < 0.5 ? 1 : -1; } },
    swim: { p: o => (o.b.wet && o.home.kind === 'water' ? 3 : 0), go(o) { wander(o, 0.7, 0.8); wander(o, 0.7, 0.8); plan(o, 'do', 'happy', 0); plan(o, 'run', q => splash(q)); } },
    joy: { p: (o, s) => (WETTISH[o.wild.species] && (s.weather === 'rain' || s.weather === 'storm') ? 3 : 0.4), go(o) { plan(o, 'do', 'happy', 0); plan(o, 'run', q => sound(q, 'happy', 0.6)); wander(o, 0.6, 1.3); } },
  };
  const NAMES = Object.keys(DOES), weigh = new Float64Array(NAMES.length);
  const splash = o => { if (nav.deep(o.b.x, o.b.z, nav.floor(o.b.x, o.b.z, o.b.y + 0.3)) > 0.05) { w.fx?.burst('water', o.b.x, o.b.y + 0.05, o.b.z, { scale: 0.45 }); sound(o, 'splash', 0.5); } };
  function mateOf(o) { for (const q of list.values()) if (q !== o && q.B && q.home === o.home && !q.mode && !q.mate && q.aware < 0.3 && q.pose !== 'sleep' && q.want === 1) return q; return null; }
  function choose(o, s) {
    const wet = s.weather === 'rain' || s.weather === 'storm';
    if (wet && !WETTISH[o.wild.species] && !o.b.wet) { shelter(o); return; }
    let sum = 0; for (let i = 0; i < NAMES.length; i++) sum += weigh[i] = Math.max(0, DOES[NAMES[i]].p(o, s)) * (o.last === i ? 0.35 : 1); let r = o.R() * sum, i = 0; while (i < NAMES.length - 1 && (r -= weigh[i]) > 0) i++; o.last = i; DOES[NAMES[i]].go(o);
  }
  function shelter(o) {
    const b = o.b, h = o.home, c = nav.cover(h.x, h.z, h.r * 2 + 9); if (c && Math.hypot(c.x - b.x, c.z - b.z) > 2.6) { const P = nav.find(c.x, h.y, c.z, b.r, 0.7, 2.3, o.R, b, 20); if (P && nav.straight(b, P.x, P.z, 22)) { plan(o, 'go', P.x, b.run * 0.6, P.z); plan(o, 'do', 'happy', 0); plan(o, 'do', 'sit', 8 + o.R() * 8); return; } }
    plan(o, 'do', 'sit', 6 + o.R() * 8); plan(o, 'do', 'look', 0);
  }
  // games that go on from picture to picture
  function playing(o, dt) {
    const b = o.b, h = o.home; o.mt -= dt;
    if (o.mode === 'tag') {
      const m = o.mate; if (!m || !m.B || o.mt <= 0) { if (m) { m.mode = ''; m.mate = null; drop(m); nav.turn(m.b, b.x, b.z); plan(m, 'do', 'happy', 0); } o.mode = ''; o.mate = null; drop(o); if (m) { plan(o, 'turn', m.b.x, 0, m.b.z, 0.8); plan(o, 'do', 'happy', 0); plan(o, 'do', 'sit', 3); sound(o, 'happy', 0.6); } return; }
      if (!idle(o)) { live(nav, o, dt, me); return; }
      if (o.lead) { if (!b.going || b.stuck > 0.5) { const P = nav.find(h.x, h.y, h.z, b.r, h.r * 0.4, roam(o), o.R, b); if (P) nav.go(b, P.x, P.z, b.run * 0.62); } }
      else { const d = Math.hypot(m.b.x - b.x, m.b.z - b.z); nav.go(b, m.b.x, m.b.z, d < b.r + m.b.r + 0.7 ? b.walk : b.run * 0.68); if (d < b.r + m.b.r + 0.55 && o.mt > 1.5) { o.lead = true; m.lead = false; nav.stop(m.b); nav.stop(b); plan(m, 'do', 'hop', 0.7); w.fx?.burst('puff', (b.x + m.b.x) / 2, b.y + 0.2, (b.z + m.b.z) / 2, { n: 3, scale: 0.6 }); } }
      gaze(o, m.b.x, m.b.y + m.b.h * 0.6, m.b.z);
    } else if (o.mode === 'bug') {
      if (o.bug < 0) { o.bug = charm.flit(-1, true); if (o.bug < 0) { o.mode = ''; return; } o.ba = o.R() * TAU; }
      o.ba += dt * (0.55 + 0.35 * Math.sin(T * 1.3 + o.ba)); const r = h.r * (0.7 + 0.35 * Math.sin(o.ba * 1.7)), x = h.x + Math.sin(o.ba) * r, z = h.z + Math.cos(o.ba) * r, y = Math.max(h.y, b.y) + b.h + 0.35 + 0.25 * Math.sin(T * 2.7); charm.flit(o.bug, true, x, y, z); gaze(o, x, y, z); const d = Math.hypot(x - b.x, z - b.z);
      if (o.mt <= 0) { charm.flit(o.bug, false); o.bug = -1; o.mode = ''; nav.stop(b); drop(o); plan(o, 'look', x, y + 2, z, 1); plan(o, 'do', o.R() < 0.5 ? 'happy' : 'sit', 2); return; }
      if ((o.hopT = (o.hopT || 0) - dt) <= 0 && d < b.r + 0.75 && !o.B.busy) { o.hopT = 1.6 + o.R(); nav.stop(b); o.B.do('hop'); if (o.near2 < 16) sound(o, 'hop', 0.4); } else if (!o.B.busy) { if (d > b.r + 0.35 && nav.free(x, h.y + 0.5, z, b.r, b)) nav.go(b, x, z, d > 2 ? b.run * 0.5 : b.walk); else nav.stop(b); }
    } else if (o.mode === 'soar') { // a round in the air, and then down again
      const far = o.home.r + 3.4, a = Math.atan2(b.x - h.x, b.z - h.z) + 0.75 * o.turn; b.up = o.mt > 2.5 ? 2.2 + 1.1 * Math.sin(T * 0.4 + b.id) : 0.35; nav.go(b, h.x + Math.sin(a) * (o.mt > 2.5 ? far : 1), h.z + Math.cos(a) * (o.mt > 2.5 ? far : 1), o.mt > 2.5 ? b.run * 0.62 : b.walk);
      if (o.mt <= 0) { const ok = nav.floor(b.x, b.z, b.y) > -1e9 && (b.wing = false, nav.free(b.x, b.y, b.z, b.r, b)); b.wing = true; if (ok || o.mt < -9) { b.up = 0; o.mode = ''; nav.stop(b); drop(o); plan(o, 'wait', 1.4); plan(o, 'do', 'look', 0); } else if (nav.floor(h.x, h.z, h.y + 0.4) > -1e9) nav.go(b, h.x, h.z, b.walk); }
    }
  }
  const quit = o => { if (o.bug >= 0) { charm.flit(o.bug, false); o.bug = -1; } if (o.mate) { const m = o.mate; m.mate = null; m.mode = ''; o.mate = null; } if (o.mode === 'soar') o.b.up = 0.0; o.mode = ''; drop(o); };

  // ---------------------------------------------------------- and with you
  function meet(o, dt, d) {
    const b = o.b, e = o.temper, near = e.near, dx = b.x - me.x, dz = b.z - me.z, quick = pace > 3.4, sleeping = o.pose === 'sleep';
    // asleep it hears you late; awake it looks where it looks: from behind, slowly or between the bushes you come much closer
    const l = Math.sqrt(dx * dx + dz * dz) || 1; o.side = -(dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw)) / l;
    const open = still > 2 && d < near * 0.9 && o.side > -0.2 && !hidden && !sleeping, goal = open ? 1 : noticeOf({ distance: d, speed: pace, grass: hidden, side: sleeping ? -1 : o.side, temper: o.wild.temper }) * (sleeping && !quick ? 0.7 : 1); o.seen = noticing(o.seen, goal, dt); o.aware = o.seen; o.met = o.seen > 0.12 && (o.met || o.seen >= EYE[2]);
    // who stands still in the open is seen as well, and that is how you make friends without a lantern in your hand
    if (!o.met) { if (o.seen >= EYE[1] && !sleeping && (o.peek = (o.peek || 0) - dt) <= 0) { o.peek = 2.2; gaze(o, b.x + Math.sin(b.yaw + 0.9 * (o.R() < 0.5 ? 1 : -1)) * 4, b.y + b.h, b.z + Math.cos(b.yaw) * 4, 0.8); } return false; } // it heard something and looks round
    const eye = me.y + 1.1;
    if (!o.told) { // the moment it sees you: ears up, still for a second
      o.told = 1; quit(o); if (sleeping) { plan(o, 'do', 'wake', 1.1); } plan(o, 'look', me.x, eye, me.z, 0.9); plan(o, 'do', 'look', 0.8); sound(o, 'notice', 0.8); feel(o, e.bold < 0 ? 'worried' : e.bold > 0.5 ? 'keen' : 'calm'); o.next = 1.5;
      if (e.bold < 0 && !sleeping && pace > 0.6 && d < near * 0.9 && !o.glad) { flee(o, near); help?.('say.shy'); } // a shy one hops off when it sees you coming
      return true;
    }
    if (d < near * 1.6 && !sleeping) gaze(o, me.x, eye, me.z);
    if (e.bold < 0) { // shy: slow and still make it trust you, a run makes it go
      if (quick && d < near * 0.9) { o.trust = Math.max(0, o.trust - dt * (o.glad ? 0.22 : 1.5)); if (!o.glad && o.run <= 0 && d < near * 0.75) { flee(o, near + 3); help?.('say.shy'); } } // once it likes you, a few quick steps are fine
      else if (d < near * 1.2) o.trust = clamp(o.trust + dt * (pace < 0.5 ? 0.3 : 0.17)); o.run -= dt;
      const room = near * (0.95 - 0.8 * o.trust);
      if (o.trust > 0.85 && !o.glad) { o.glad = true; drop(o); feel(o, 'happy'); plan(o, 'turn', me.x, 0, me.z, 0.9); plan(o, 'do', 'happy', 0); sound(o, 'happy', 0.7); o.next = 1.2; }
      if (o.glad && still > 0.7 && d > 2.2 && idle(o) && (o.next -= dt) <= 0 && leash(o, me.x, me.z)) { const go = d > 4.5 ? d * 0.45 : d - 1.7; plan(o, 'go', b.x - dx / d * go, b.walk * 1.2, b.z - dz / d * go); plan(o, 'do', 'look', 0.7); o.next = 0.4 + o.R() * 0.6; } // you stood still: now it comes to you
      if (o.trust < 0.4) { if (o.glad) feel(o, 'worried'); o.glad = false; }
      if (d < room - 0.5 && !b.going && o.run <= 0) { const a = Math.atan2(dx, dz) + (o.R() - 0.5) * 0.9, l = 1.6 + o.R(), x = b.x + Math.sin(a) * l, z = b.z + Math.cos(a) * l; drop(o); if (leash(o, x, z) && nav.straight(b, x, z)) { plan(o, 'go', x, b.walk * 1.15, z); plan(o, 'turn', me.x, 0, me.z, 0.7); } else flee(o, near); }
    } else if (e.bold > 0.3) { // curious: stands, looks, comes closer in two goes, sniffs
      if (quick && d < 2.6 && o.run <= 0) { o.run = 1.4; const a = Math.atan2(dx, dz), x = b.x + Math.sin(a) * 1.8, z = b.z + Math.cos(a) * 1.8; if (nav.straight(b, x, z)) { drop(o); plan(o, 'go', x, b.run * 0.6, z); plan(o, 'turn', me.x, 0, me.z, 0.6); } } o.run -= dt;
      if (idle(o) && (o.next -= dt) <= 0) {
        if (still > 0.7 && d > 2.3 && leash(o, me.x, me.z)) { const go = d > 4.2 ? d * 0.5 : d - 1.75, x = b.x - dx / d * go, z = b.z - dz / d * go; plan(o, 'go', x, b.walk * (e.bold > 0.8 ? 1.7 : 1.2), z); plan(o, 'do', 'look', 0.8); o.next = 0.3 + o.R() * 0.6; }
        else if (d < 2.6 && still > 0.7) { plan(o, 'turn', me.x, 0, me.z, 0.7); if (e.bold > 0.8 && o.R() < 0.45) { const a = Math.atan2(dx, dz) + (o.R() < 0.5 ? 1 : -1) * 1.5, x = me.x + Math.sin(a) * 2.1, z = me.z + Math.cos(a) * 2.1; plan(o, 'go', x, b.run * 0.45, z); plan(o, 'turn', me.x, 0, me.z, 0.7); plan(o, 'do', 'play', 0); } else plan(o, 'do', o.R() < 0.6 ? 'happy' : 'sit', o.R() < 0.6 ? 0 : 3); if (o.R() < 0.6) sound(o, 'happy', 0.6); feel(o, 'happy'); o.next = 1 + o.R() * 1.6; }
        else { plan(o, 'turn', me.x, 0, me.z, 0.8); o.next = 0.8 + o.R(); }
      }
    } else if (o.wild.temper === 'proud') { // does not give way, and lets you know it
      if (idle(o) && (o.next -= dt) <= 0) { plan(o, 'turn', me.x, 0, me.z, 1); if (d < 3.6 && o.R() < 0.6) { plan(o, 'do', 'call', 0); sound(o, 'call', 0.8); feel(o, 'keen'); } else plan(o, 'do', 'idle', 0.8); o.next = 1.6 + o.R() * 2; }
    } else if (idle(o) && (o.next -= dt) <= 0) { if (d < 2.4) { plan(o, 'turn', me.x, 0, me.z, 0.9); plan(o, 'do', o.R() < 0.5 ? 'happy' : 'sit', 2); feel(o, 'happy'); o.next = 2 + o.R() * 2; } else { DOES[o.R() < 0.7 ? 'graze' : 'gaze'].go(o); o.next = 0.5; } } // calm: goes on with its meal
    return true;
  }
  const leash = (o, x, z) => Math.hypot(x - o.home.x, z - o.home.z) < o.home.r * 2 + 7;
  function flee(o, far) { // to the place round its home that is best away from you
    const b = o.b, h = o.home; let best = null, m = -9; for (let i = 0; i < 9; i++) { const P = nav.find(h.x, h.y, h.z, b.r, h.r * 0.5, h.r * 2 + 4, o.R, b, 3); if (!P) continue; const l = Math.hypot(P.x - me.x, P.z - me.z), v = Math.min(l, far + 3) - (Math.abs(wrap(Math.atan2(P.x - b.x, P.z - b.z) - Math.atan2(b.x - me.x, b.z - me.z))) > 1.8 ? 5 : 0); if (v > m) { m = v; best = { x: P.x, z: P.z }; } }
    o.run = 1.8; quit(o); if (!best) return; plan(o, 'go', best.x, b.run * 0.9, best.z); plan(o, 'turn', me.x, 0, me.z, 0.7); plan(o, 'do', 'look', 0.8); sound(o, 'notice', 0.7); feel(o, 'worried'); w.fx?.burst('puff', b.x, b.y + 0.1, b.z, { n: 3, scale: 0.6 });
  }
  function leave(o) { // its time is over: a last look, and off it goes
    o.bye = true; o.byeT = 0; quit(o); if (o.near2 < 12) { plan(o, 'look', me.x, me.y + 1.1, me.z, 0.8); plan(o, 'do', 'call', 0); } away(o);
  }
  function away(o) { const b = o.b; let best = null, m = -1; for (let i = 0; i < 12; i++) { const P = nav.find(b.x, b.y, b.z, b.r, 5, 13, o.R, b, 2); if (!P) continue; const l = Math.hypot(P.x - me.x, P.z - me.z); if (l > m && (l > 6 || i > 6)) { m = l; best = { x: P.x, z: P.z }; } } if (best) plan(o, 'go', best.x, b.walk * 1.6, best.z); else plan(o, 'wait', 1); }

  const inTall = () => { for (const q of tall) { const m = 1.1 + 0.5 * (q.s ?? 1), dx = q.x - me.x, dz = q.z - me.z; if (dx * dx + dz * dz < m * m && Math.abs(q.y - me.y) < 1.5) return true; } return false; };

  // ---------------------------------------------------------- every picture
  function update(dt, t) {
    T += dt; pace += (Math.hypot(me.vx || 0, me.vz || 0) - pace) * Math.min(1, dt * 9); still = pace < 0.4 ? still + dt : 0; if ((hideT -= dt) < 0) { hideT = 0.2; hidden = inTall(); } const s = now(t ?? T), max = Math.max(3, (MOST[w.tier] || 7) - Math.max(0, (nav.guests || 0) - 1)); turn++; // near the camp your own creatures come first
    let best = null, bd = 3.6, wait = null, wd = COME, last = null, ld = 0;
    for (const [id, o] of list) {
      const b = o.b, dx = (b ? b.x : o.home.x) - me.x, dz = (b ? b.z : o.home.z) - me.z, dy = (b ? b.y : o.home.y) - me.y, d = Math.sqrt(dx * dx + dz * dz + dy * dy); o.near2 = d; o.kind ||= BY_ID[o.wild.species].rig;
      if (!o.B) { if (o.bye) { list.delete(id); continue; } if (d < SOON && !beasts.ready(o.wild.species)) { if (!o.asked) { o.asked = true; Promise.resolve(beasts.load(o.wild.species)).catch(() => { o.asked = false; }); } } else if (d < wd && (o.wait -= dt) <= 0 && (d > FAR || !seen(o.home.x, o.home.y + 0.4, o.home.z, o.home.r + 1.5))) { wait = o; wd = d; } continue; }
      if (o.up != null) { const J = b.J; J.on = false; b.y = o.y0 + o.up; b.v = b.w = b.vx = b.vz = 0; b.pitch = o.tilt || 0; show(o, dt); continue; } // in a lantern
      if (o.inCombat) continue; // the field encounter owns this rig, including its capture animation
      if (d > ld) { ld = d; last = o; }
      o.dt += dt; if (d > 34 && (turn + b.id) % (d > 50 ? 3 : 2)) continue; const st = Math.min(0.1, o.dt); o.dt = 0; // far away: fewer steps
      if (o.gift) { gift(o, st); if (!o.B) list.delete(id); continue; }
      if (o.bye) { o.byeT += st; if ((!seen(b.x, b.y + 0.3, b.z, 1) || d > 26 || o.byeT > 30) && o.byeT > 0.4) o.want = 0; else if (idle(o)) away(o); live(nav, o, st, me); if (o.fade <= 0) { vanish(o); list.delete(id); continue; } }
      else if (d > GONE) { o.want = 0; if (o.fade <= 0 || !seen(b.x, b.y, b.z)) { vanish(o); continue; } }
      else {
        if (nav.song?.r && !o.held && !o.out && Math.hypot(b.x - nav.song.x, b.z - nav.song.z) < nav.song.r) { quit(o); o.out = true; away(o); } // two are playing here: it trots off and leaves them the room
        if (o.out && o.fade <= 0) { vanish(o); o.out = false; o.wait = 6; continue; } o.want = o.out ? 0 : 1; const busy = o.held || meet(o, st, d); if (o.held) { live(nav, o, st, me); } else if (!busy) { if (o.told) { o.told = 0; o.glad = false; feel(o, 'calm'); } if (o.mode) playing(o, st); else { live(nav, o, st, me); if (idle(o) && (o.next -= st) <= 0) { o.next = 0.4 + o.R() * 1.4; choose(o, s); } } } else live(nav, o, st, me);
        const level = Math.abs(dy) < 2.6, l = Math.sqrt(dx * dx + dz * dz) - b.r; if (level && l < bd && !(o.run > 0.3 && o.temper.bold < 0) && !o.held) { bd = l; best = o; }
      }
      nav.move(b, st, me); if (b.landed) w.fx?.burst('puff', b.x, b.y + 0.05, b.z, { n: 3, scale: 0.5 }); show(o, st);
    }
    if (wait && alive < max) appear(wait); else if (last && last !== close && !last.bye && !last.gift && (wait && ld > wd + 14 || alive > max && ld > 24)) last.out = true; // too many: the one farthest away makes room, softly
    if (best && close && best !== close && close.B && close.up == null && !(close.run > 0.3)) { const l = Math.hypot(close.b.x - me.x, close.b.z - me.z) - close.b.r; if (l < 4 && l < bd + 0.6) { best = close; bd = l; } } close = best; if (best) { Y.wild = best.wild; Y.B = best.B; Y.d = Math.max(0, bd); }
    charm.update(dt, cid);
  }
  // it became a friend. When it walks with you now, pack.js takes over from this very place; else it flies to the camp as a trail of light
  function take(id) { const o = list.get(id); if (!o || !o.B) { list.delete(id); return null; } quit(o); if (o.up != null) { o.b.y = o.b.base = o.y0; o.b.pitch = 0; o.up = null; o.held = false; } const b = o.b; nav.born = { species: o.wild.species, hue: o.wild.hue || 'plain', x: b.x, y: b.y, z: b.z, yaw: b.yaw, used: false }; o.gift = nav.born; o.gt = 0; o.want = 1; if (close === o) close = null; return nav.born; }
  function gift(o, dt) { const g = o.gift, b = o.b; o.gt += dt; if (g.used) { vanish(o); return; } if (o.gt < 0.5) { show(o, dt); return; } const u = clamp((o.gt - 0.5) / 1.1); o.B.glow?.(u); o.want = u < 0.5 ? 1 : 0; b.y += dt * u * 2.2; if ((o.sp = (o.sp || 0) - dt) <= 0) { o.sp = 0.08; w.fx?.burst('fireflies', b.x, b.y + b.h * 0.5, b.z, { n: 2 }); } show(o, dt); if (u >= 1 && o.fade <= 0) { if (nav.born === g) nav.born = null; vanish(o); } }
  function scare(id) { const o = list.get(id); if (!o || !o.B) return; o.held = false; o.told = 1; quit(o); const b = o.b, a = Math.atan2(b.x - me.x, b.z - me.z); let P = null; for (let i = 0; i < 7 && !P; i++) { const c = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.45, x = b.x + Math.sin(c) * 2, z = b.z + Math.cos(c) * 2; if (nav.free(x, b.y + 0.3, z, b.r, b) && nav.F > b.y - 0.6) P = { x, y: nav.F, z }; } if (P) plan(o, 'leap', P.x, P.y, P.z); plan(o, 'turn', me.x, 0, me.z, 0.9); plan(o, 'do', 'call', 0); feel(o, 'calm'); sound(o, 'call', 0.8); o.bye = true; o.byeT = -2.5; away(o); }
  function fell(id) { const o = list.get(id); if (!o) return; o.held = false; o.up = null; vanish(o); list.delete(id); }
  function hop(id) { const o = list.get(id); if (!o || !o.B) return; free(id); if (o.bye) return; quit(o); o.seen = o.aware = 1; o.met = true; o.told = 1; o.trust *= 0.5; const b = o.b; b.pitch = 0; o.B.do('look'); o.hold = 0.9; flee(o, 5); o.run = 2.6; sound(o, 'call', 0.7); }
  function lift(id, y, tilt = 0) { const o = list.get(id); if (!o?.B) return false; if (o.up == null) { if (o.bye || o.out || o.gift || o.inCombat) return false; quit(o); o.pose = ''; o.y0 = o.b.J.on ? Math.max(o.b.J.y0, o.b.J.y1) : o.b.y; o.held = true; } o.up = y; o.tilt = tilt; return true; }
  function free(id) { const o = list.get(id); if (!o) return; if (o.up != null && o.b) { o.b.y = o.b.base = o.y0; o.b.lift = 0; o.b.pitch = 0; } o.up = null; o.held = false; if (!o.here && !o.bye) { if (o.B) leave(o); else list.delete(id); } }
  return {
    set, update, take, scare, fell, hop, lift, free, get hidden() { return hidden; }, get pace() { return pace; },
    // Practice arrives beside an actual visitor. Bring it into view even if the camera is already on it.
    async greet(id) { const o = list.get(id); if (!o) return; await beasts.load(o.wild.species); if (list.get(id) !== o) return; if (!o.B) appear(o); return o; },
    get near() { return close && close.up == null ? Y : null; },
    hold(id, on = true) { const o = list.get(id); if (o?.B) { o.held = on; if (on) quit(o); } }, // while you sing to it nobody else moves it
    at(id) { return list.get(id)?.B || null; }, get list() { return list; }, nav,
    dispose() { for (const o of list.values()) vanish(o); list.clear(); charm.dispose(); },
  };
}

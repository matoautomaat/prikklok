// WOLKENTUIN, the snow quest: the wood. The frost flowers lead to the singing stones, her song lets Tuantuan out of the ice, and he brings you to her. A part of the conductor (run.js), which gives it R.
//   const W = createWood(K, R)      W.update(s, dt, still)   W.view  W.on (you play, or he comes free: nobody fights, nobody asks)   W.stop()   W.dispose()
import { PLACES } from './places.js';
import { STAND, ROOM, ring } from './stones.js';
import { ROUNDS } from './stones_tune.js';
import { createGuide, WAYS } from './guide.js';
import { teachHug } from './hug.js';
const { hypot, min, PI } = Math, nap = s => new Promise(r => setTimeout(r, s * 1000)), ID = 'snstones', KEEP = 45; // the name of this game between two phones (games/word.js); seconds that the stones of a friend stay after his last word
// she listens behind the ring, in the gap beside the middle stone: whole in the picture, lying and upright, and in front of nothing you touch
export const LISTEN = { x: STAND[0] + 1.15, z: STAND[1] - 4.9 };
export function createWood(K, R) {
  const { me, X, C } = K, F = R.F, L = PLACES.trail, HE = ring()[2], away = R.away; let S = null, told = false, freed = false, busy = false, meets = false, goal = null, guest = null, guide = null, off = null, door = null, dead = false, T = 0, calm = false, homes = null, sheet = null;
  const mark = (s, r) => `${s.n}.song${r}`, have = s => { let r = 0; while (r < ROUNDS && R.told(mark(s, r + 1))) r++; return r; };
  // quiet while you play: no wild animal comes here, the ones that are here go home, and who walks with you stands beside you and listens
  function quiet(on) {
    if (on === calm) return; calm = on; X.ui?.root?.classList?.toggle('is-song', on); if (on && !sheet && globalThis.document?.head) { sheet = document.createElement('style'); sheet.textContent = '.is-song .qu-line,.is-song .sky-wish,.is-song .qm{visibility:hidden}'; document.head.append(sheet); } /* nothing lies over the stones */ const P = X.parts || {}; if (on) { P.pack?.calm?.(true); P.pack?.aside?.(); if (!homes) { homes = (C.homes || []).filter(h => hypot(h.x - STAND[0], h.z - STAND[1]) < ROOM + (h.r || 0)); for (const h of homes) { const was = h.closed; h.closed = o => calm || !!was?.(o); } } for (const [id, o] of P.wild?.list || []) if (o.B && hypot(o.b.x - STAND[0], o.b.z - STAND[1]) < ROOM) P.wild.flee?.(id, 18); }
    else P.pack?.calm?.(false);
    const f = F.e; if (on && f.arms) P.carry?.drop?.(true); /* you need your hands */ if (!on && !meets && f.B && f.mode === 'follow' && !f.arms && !f.held && !f.bye) f.follow.start();
  }
  // she goes to her place as soon as she can: whoever lay in your arms stands on her feet a moment later
  function listens() { const f = F.e; if (calm && !meets && f.B && f.mode === 'follow' && !f.L?.F && !f.arms && !f.held && !f.bye && f.follow.state === 'follow') f.follow.hold({ ...LISTEN, y: me.y }, 5); }
  // you walk the last step to your place by yourself: nothing jumps
  K.stand = (q, yaw) => { goal = { ...q, yaw, t: 2.4 }; }; /* from every side where the song is offered: who stayed behind stood behind the lens */ K.back = () => { const c = X.cam; if (c?.now) c.yaw = c.now.yaw; c?.glide?.(.9); }; K.busy = () => !!S?.on;
  function step(dt) { const p = X.p; if (!goal || !p) return; const dx = goal.x - p.x, dz = goal.z - p.z, d = hypot(dx, dz); if ((goal.t -= dt) < 0 || d < .06) { p.vx = p.vz = 0; p.yaw = goal.yaw; goal = null; return; } const v = min(d / dt, 3.4) * dt; if (d > 7.5) { goal = null; return; } p.x += dx / d * v; p.z += dz / d * v; p.px = p.x; p.pz = p.z; }
  // ------------------------------------------------------------ with a friend: every stone he touches sounds here too, and yours there. Who has the quest gets Tuantuan
  function link() { const d = X.parts?.friends?.play || null; if (d === door) return; off?.(); off = null; door = d; if (d) off = d.hear((P, m) => { if (dead || m?.k !== 'y' || m.id !== ID || hypot(me.x - STAND[0], me.z - STAND[1]) > 46) return; guest = { n: m.n, r: m.r, T, m: S ? null : m }; if (S) S.hear(m); }); }
  const tell = m => door?.send({ k: 'y', id: ID, ...m });
  async function all() { // the third line is played: the service hears it, the ice breaks
    const s = K.state(), mine = s.b === 0; if (freed || busy) return false; busy = true; R.doing(true); try {
      if (!mine) { await S.free(null); return; } for (let i = 0; i < 60 && F.b.mode !== 'hide' && !dead; i++) { R.body(F.b); await nap(.1); }
      const r = await K.call('pal', { at: [+HE[0].toFixed(2), +HE[1].toFixed(2)] }); if (dead) return false; if (!r.ok) { R.sorry(r); return false; } freed = true; R.fast(); await S.free(F.b.B); if (dead || !F.b.B) return; S.open(); await out(s);
    } finally { busy = false; meets = false; R.doing(false); }
  }
  async function out(s) { // he is free. She is with you: they run to each other. She is somewhere else: he knows the way
    const f = F.b, e = F.e, q = { x: HE[0], y: me.y, z: HE[1], yaw: 0 }; f.held = false; R.put(f, 'follow', q); f.follow.start(q); f.follow.hold(q); X.feel?.tick?.(20);
    if (K.state().e === 1 && e.B && e.mode === 'follow') {
      meets = true; e.held = false; const z = STAND[1] - .75, x = STAND[0] + .45; e.B.lookAt?.(HE[0], me.y + .6, HE[1]); e.B.P?.play?.('cheer', { once: true }); await nap(.7); if (dead) return; const a = { x: x + .33, y: me.y, z }, c = { x: x - .33, y: me.y, z }; teachHug(); e.follow.hold({ ...a, look: c }, 4.4); f.follow.hold({ ...c, look: a }, 5.5); // side by side for the lens
      for (let i = 0; i < 40 && !dead && e.follow.b && f.follow.b && hypot(e.follow.b.x - f.follow.b.x, e.follow.b.z - f.follow.b.z) > .8 && (i < 6 || e.follow.b.going || f.follow.b.going); i++) await nap(.1); await nap(.25); if (dead || !e.B || !f.B) return; e.B.lookAt?.(null); e.B.P?.play?.('hug', { once: true }); f.B.do?.('happy'); f.B.voice?.('happy'); K.w.fx?.burst?.('petals', x, me.y + 1.1, z, { n: 6 });
      R.tell(s.n + '.both'); await Promise.all([K.say(e.B, 'both_1'), nap(3.8)]); if (dead) return; meets = false; if (e.B && e.follow.b) e.follow.start(); if (f.B && f.follow.b) f.follow.start(); return;
    }
    f.B.offer?.('feather'); await K.say(f.B, 'pal_lead'); if (!dead && f.B && f.follow.b) f.follow.start();
  }
  // the way to her: only while she waits at home
  function leads(s, dt) {
    const f = F.b; if (s.b !== 1 || s.e === 1 || f.mode !== 'follow' || !f.B || f.held || f.bye || f.L?.F) { guide = null; return; } if (hypot(me.x - STAND[0], me.z - STAND[1]) > 95 && !guide) return; guide ||= createGuide(me, f.follow, WAYS.isles); if (guide.update(dt)) { f.B.do?.('wave'); f.B.voice?.('hello'); K.say(f.B, s.e === 2 ? 'pal_ship' : 'pal_feather'); }
  }
  return {
    get on() { return !!S?.on || meets; }, get still() { return !!S && hypot(me.x - STAND[0], me.z - STAND[1]) < 5; }, /* here the lens does not turn by itself to who stands beside you: it would look into the wood, with a stone right before it (120 draws instead of 85) */ get view() { return S?.view || (meets && S ? S.sees() : null); }, get stones() { return S; }, get guide() { return guide; },
    update(s, dt, still) {
      T += dt; link(); step(dt); const d = min(...L.map(away), away(PLACES.stones)), up = R.stands(s), mine = s.b === 0 && !up, f = F.b, hear = guest && T - guest.T < KEEP ? guest : null;
      const trail = R.part('trail', mine && R.hold(d, 46, 'trail')); S = R.part('stones', (mine || busy || hear || S?.broken > 0) && !(up && !busy) && R.hold(away(PLACES.stones), 46, 'stones')); if (still && S?.on) S.stop(); quiet(!!S?.on || meets); listens();
      if (trail) { trail.set({ on: true, pal: f.mode === 'hide' ? f.B : null, all: have(s) > 0 }); if (!still) trail.update(dt); if (!told && !still && away(L[2]) < 3.5) { told = true; R.tell('pal'); } }
      if (!S) { if (f.mode === 'hide' && !busy) R.drop(f); if (!still && !busy) leads(s, dt); return; }
      if (mine && away(PLACES.stones) < 22 && R.body(f) && f.mode === '') { f.mode = 'hide'; f.B.place(HE[0], me.y, HE[1], 0).fade(0); }
      if (mine) freed = false; S.set(mine || busy ? { n: s.n, done: have(s), onRound: r => { for (let i = 1; i <= r; i++) R.tell(mark(s, i)); }, onAll: all, tell } : { n: hear ? hear.n : s.n, done: hear ? hear.r : ROUNDS, onRound: null, onAll: all, tell }); if (guest?.m && T - guest.T < KEEP) { const m = guest.m; guest.m = null; S.hear(m); } /* his last note came while the stones were still being fetched */
      if (!still) { S.update(dt); if (mine && away(PLACES.stones) < 9) R.tell('stones'); } const q = K.up?.() ? null : S.near; /* not from an animal, not out of the air */ if (q && !still && (q.id === 'hear' || f.mode === 'hide' || !mine)) R.offer(q.id, q.at, 9, q.icon, q.label, q.use, q.d); if (!still && !busy) leads(s, dt);
    },
    stop() { S?.stop(); }, dispose() { quiet(false); dead = true; off?.(); off = null; S = null; sheet?.remove(); sheet = null; },
  };
}

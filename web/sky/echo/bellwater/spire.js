// The Bell Spire comes to life (plan: places/bellspire.js, picture: spire_build.js). Every bell you pass rings and is yours: who falls gets one small
// button back to it. The wind blows you back to the rock, the old cannon knows a short cut, and at the top something small has stolen a clapper.
// Kept in save.told: bw.sb0 .. bw.sb8 (the bells), bw.sf (the first word), bw.st (the top), bw.sc (the thief), bw.sh, bw.ss (heard once). echo/bellwater.js asks all of it.
import * as S from '../../places/bellspire.js';
import { createPicture } from './spire_build.js';
const { PI, sin, cos, hypot, abs, max, min, atan2 } = Math, NOTE = [0, 2, 4, 7, 9, 12, 14, 16, 19], ZONE = 40, WHO = 'tingel';
export function createSpire(X, { L, busy, play }) {
  const { C, w, p, ui, t, save } = X, me = X.me, told = k => !!save.told('bw.' + k), tell = k => save.tell('bw.' + k), P = createPicture({ C, w }), B = C.spire.bells, once = (k, text, icon, ms = 4200) => { if (told(k)) return false; tell(k); ui.say(t(text), { icon, ms }); return true; };
  let last = -1, rung = -1, fell = false, near = null, T = 0, fly = null, chime = [], top = false, Z = null, zt = 0, zs = 0, hop = null, gone = false; const swing = B.map(() => 0); for (let i = 0; i < B.length; i++) if (told('sb' + i)) last = i; const best = () => { for (let i = B.length - 1; i >= 0; i--) if (told('sb' + i)) return i; return -1; };
  const ringing = (i, vol = .5) => { swing[i] = 1; play('bigbell', { vol, pitch: 1.5 * 2 ** (NOTE[i] / 12), at: [B[i].x, B[i].y + 2, B[i].z], reach: 40 }); };
  const back = i => { const b = B[i]; fell = false; X.hooks?.go?.({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, quick: true }); last = rung = i; ringing(i, .35); };
  function bells() { if (!p.ground) return; for (const b of B) { if (hypot(p.x - b.x, p.z - b.z) > 3.1 || abs(p.y - b.y) > 1.4) continue; if (b.i === rung && !fell) return; const fresh = !told('sb' + b.i), low = b.i < last; if (low && b.i === rung) return; rung = b.i; if (!low) { last = b.i; fell = false; } ringing(b.i, fresh ? .6 : .4); if (!fresh) return; tell('sb' + b.i); w.fx?.burst?.('sparkle', b.x, b.y + 2, b.z); if (!once('sf', 'sp.first', 'bell', 5200)) ui.say(t('sp.bell', { n: b.i + 1 }), { icon: 'bell', ms: 1800 }); return; } }
  // the thief: it sits by the last bell, hops up the road before you, and has nowhere to go at the end
  const crowd = () => X.crowd?.() || X.beasts || null;
  function thief(dt, d) {
    const K = crowd(); if (told('sc') && !Z) return; if (!Z && K && d < 30 && me.y > 28) { Z = K.make(WHO, 0, {}); w.scene.add(Z.root); zs = told('sc') ? -1 : 0; const q = S.THIEF[0]; Z.place(q.x, q.y, q.z, S.A(q.t) - PI / 2); } if (!Z) return; if (d > 60 || me.y < 20) { Z.root.removeFromParent(); K?.free?.(Z); Z = null; hop = null; return; }
    if (zs < 0) return; zt += dt; const q = S.THIEF[zs];
    if (hop) { hop.k = min(1, hop.k + dt / hop.s); const a = S.THIEF[zs - 1], u = a.t + (q.t - a.t) * hop.k, l = S.lane(u, .5), n = abs(sin(hop.k * PI * hop.n)); Z.place(l.x, l.y + n * .9, l.z, S.A(u) + PI / 2); Z.walk?.(4, 0); if (hop.k >= 1) { hop = null; Z.walk?.(0, 0); zt = 0; } return; }
    const e = hypot(me.x - q.x, me.z - q.z); Z.lookAt?.(me.x, me.y + 1, me.z); if (abs(me.y - q.y) > 3) return;
    if (zs < S.THIEF.length - 1) { if (e < 4.6) { if (!zs) ui.say(t('sp.thief'), { icon: 'paw', ms: 3400 }); zs++; hop = { k: 0, s: (S.THIEF[zs].t - q.t) / 34, n: 5 }; Z.do?.('hop'); play('rustle', { vol: .4, pitch: 1.5 }); } } else if (e < 1.9) { zs = -1; tell('sc'); Z.do?.('happy'); w.fx?.burst?.('sparkle', q.x, q.y + .7, q.z); ui.say(t('sp.caught'), { icon: 'bell', ms: 2800 }); song(); }
  }
  const song = () => { chime = [0, 2, 4, 5, 7, 8].map((i, j) => ({ at: T + .5 + j * .28, i })); };
  function offers() {
    near = null; if (busy() || fly || !p.ground) return; const q = S.CANNON, d = hypot(me.x - q.x, me.z - q.z), z = S.SIGN, e = hypot(me.x - z.x, me.z - z.z), n = best();
    if (d < 2.7 && abs(me.y - q.y) < 1.4) near = { id: 'cannon', d: max(.4, d - 1), x: q.x, z: q.z, icon: 'cannon', label: t('sp.cannon'), name: t('sp.cannonname'), use() { if (!told('sb' + q.bell)) return ui.say(t('sp.cold'), { icon: 'cannon', ms: 3600 }); fire(); } };
    else if (e < 2.2 && abs(me.y) < 1.5) near = { id: 'spiresign', d: e, x: z.x, z: z.z, icon: n > 0 ? 'bell' : 'book', label: t(n > 0 ? 'sp.back' : 'sp.read'), name: t('sp.signname'), use() { if (n > 0) back(n); else ui.say(t('sp.sign'), { icon: 'bell', ms: 3600 }); } };
    else if (fell && last >= 0 && hypot(me.x - S.MID.x, me.z - S.MID.z) < ZONE) near = { id: 'spireback', d: 3.4, x: me.x + sin(me.yaw), z: me.z + cos(me.yaw), at: null, icon: 'bell', label: t('sp.back'), use() { back(last); } };
    if (near?.id === 'spireback') delete near.at;
  }
  // the cannon: along one bow that is known beforehand (places/bellspire.js: flight), so it never hits the rock
  function fire() { const q = S.CANNON; fly = { t: 0 }; near = null; play('boom', { at: [q.x, q.y + 2.6, q.z] }); if (!X.sound?.has?.('boom')) X.audio?.play?.('smash'); w.fx?.burst?.('puff', q.x, q.y + 2.8, q.z, { n: 12, scale: 2 }); w.fx?.burst?.('confetti', q.x, q.y + 2.8, q.z, { n: 30 }); const f = S.flight(0); Object.assign(p, { x: f.x, y: f.y, z: f.z, ground: null, jumps: 2, air: 1, dive: 0, dived: false, slide: 0 }); X.input?.tick?.(20); }
  const DT = 1 / 60; let T0 = 0;
  return {
    P, get near() { return near; }, get busy() { return fly ? 'spire' : false; }, get view() { return fly ? { dist: w.camera?.aspect > 1 ? 12 : 10, up: 1.6 } : null; }, get last() { return last; }, get thief() { return Z; }, back,
    hands() { if (!fly) return; if (S.guide(p, fly.t += DT, DT)) { fly = null; p.slip = 0; } },
    pose(x) { if (fly) { x.anim = 'glide'; T0 = 1; } else if (T0) { x.anim = null; T0 = 0; } },
    update(dt, now) {
      T += dt; const d = hypot(me.x - S.MID.x, me.z - S.MID.z); P.update(dt, me, now ?? T); if (d > ZONE + 30 && !fly) { near = null; offersFar(); return; }
      S.wind(p, min(dt, .05), busy() || !!fly); if (!fly) bells(); const b = B[last]; if (b && d < ZONE && !p.ground && p.y < b.y - 2.5) fell = true; if (fell && (d > ZONE + 6 || b && p.ground && p.y > b.y + 1)) fell = false;
      if (b && d < ZONE && p.y < -4 && p.last) { p.last.x = b.x; p.last.y = b.y; p.last.z = b.z; fell = false; }
      for (let i = 0; i < B.length; i++) if (swing[i] > 0) { swing[i] = max(0, swing[i] - dt * .4); P.hang(i, .5 * swing[i] * sin(T * 7)); }
      if (chime.length && T > chime[0].at) ringing(chime.shift().i, .4);
      if (!top && p.ground && p.y > S.TOPY - .5 && d < S.TOPR) { top = true; if (once('st', 'sp.top', 'eye', 4600)) { w.fx?.burst?.('confetti', me.x, me.y + 2, me.z, { n: 46 }); song(); } } if (top && p.y < S.TOPY - 6) top = false;
      if (p.ground && me.y > S.TOPY - 1 && hypot(me.x - S.CHUTE.x, me.z - S.CHUTE.pts[0][0]) < 3.4) once('ss', 'sp.slide', 'breeze'); if (p.ground && d < 16 && me.y > 26 && me.y < 30.4 && hypot(me.x - S.TUNNEL.x, me.z - S.TUNNEL.z0) < 5) once('sh', 'sp.hidden', 'breeze');
      thief(dt, d); offers();
    },
    dispose() { gone = true; P.dispose(); if (Z) { Z.root.removeFromParent(); crowd()?.free?.(Z); Z = null; } },
  };
  function offersFar() { const z = S.SIGN; if (hypot(me.x - z.x, me.z - z.z) < 3) offers(); }
}

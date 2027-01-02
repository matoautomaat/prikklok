// WOLKENTUIN, playing together: a friend as his own page draws him: weapon and shield in the hand or on the hip and the back, the other shape of his armour, his blows,
// his dodge, his spells in a light form (mates_magic.js), being hit, falling and getting up, his companions (mates_walk.js) and the sound of it (mates_sound.js).
// It draws with the hands of your own fight (combat/view_pose.js, view_carry.js, view_blade.js), on a PUPPET: a small pretend fight, filled in from what
// mates_say.js heard. Nothing here ever sees your own fight, the rules or a save. friends.js fetches this file when the first friend has a body.
//   const V = createShow({ w, C, me, audio, beasts, arms, calm })
//   V.before(F, dt)   when F.p and F.X are filled in, before people.pose      V.after(F, dt)   right after it
//   V.frame(dt, list, own)   once a picture, list: the friends, nearest first; own: null, or your own fight      V.hide()   V.drop(F)   V.dispose()
//   aside(...)        where a friend goes who stands before your own fight
// F.fight is fightOf(P) of this picture (friends.js), and nobody else may ask for it: what happened is told only once.
import { FORMS } from '../combat/view_chain.js'; // CHAIN
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { TIMING } from '../combat/rt_hero.js';
import { bladeTrail } from '../combat/view_blade.js';
import { armory } from '../combat/view_carry.js';
import { createWyrms } from './mates_wyrm.js';
import { createJades } from './mates_jade.js'; // JADE
import { createPalms } from './mates_palms.js';
import { inkOf } from '../combat/own_colour.js';
import { createInk } from '../combat/view_ink.js';
import { createPose } from '../combat/view_pose.js';
import { regalia } from '../combat/view_regalia.js';
import { wornOn } from '../combat/view_worn.js'; // WORN
import { createMagic, elementOf } from './mates_magic.js';
import { createBright } from './mates_bright.js'; // BRIGHT
import { createVast } from './mates_vast.js';
import { createGreat, MOST } from './mates_great.js'; // GREAT: 8, 37, 47, 48, 49, 53
import { clear } from '../camera.js';
import { floorAt } from '../sim.js';
import { createHounds } from './mates_hound.js';
import { createMirrors } from './mates_mirror.js';
import { createCouriers } from './mates_courier.js';
import { statsFor, threeOf } from './mates_say.js';
import { createMateSound } from './mates_sound.js';
import { createWalk } from './mates_walk.js';
import { createSpirit } from '../combat/spirit_bear.js';
import { createLong } from '../combat/view_long.js'; // LONG
import { hueOf, dyeOf } from '../combat/own_colour.js';
import { SPELLS } from './rules/spells.js';
import { createPhoenix, RISE, DIVE } from '../combat/spirit_phoenix.js';
import { rose } from '../combat/view_more_air.js';

export const HELD = 45, FULL = 30, KNEEL = 0.65, LIE = 2.9, WALKS = { low: [1, 0], medium: [2, 1], high: [3, 2] }, MOUNTS = { low: 2, medium: 3, high: 5 } /* animals with a friend on their back at once, the nearest first; who has none runs */, SHARP = { low: [5, 0], medium: [10, 0], high: [14, 9] }, SOFT = 3.5; // metres you still see a weapon, metres you see spells and strokes; s on one knee, s until he stands again; companions of the nearest friend and of the next; metres from the lens to where the nearest and the next keep their fine figure (13,500 triangles, the light one 2,300), and everybody else
export const most = tier => (tier === 'low' ? 1 : 2); // friends with everything; the others have weapon, blows and dodge, without ribbons, spells, companions and sound
const STAYS = new Set([40, 55, 59]); // what they leave in the field is there after the film too (combat/rt_full.js: STAYING)

// Out of the way of your own fight: beside the line from the lens to you, and beside the line from you to your animal. -> [dx, dz], at most 1.7 m
export function aside(at, eye, me, foe, room = 1.35) {
  let best = 0, ox = 0, oz = 0; const line = (a, b, lo, hi) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 0.3) return; const u = ((at.x - a.x) * dx + (at.z - a.z) * dz) / l; if (u < lo || u > l + hi) return; const s = ((at.x - a.x) * dz - (at.z - a.z) * dx) / l, k = room - Math.abs(s); if (k > best) { best = k; const m = Math.min(1.7, k) * (s < 0 ? -1 : 1); ox = dz / l * m; oz = -dx / l * m; } };
  line(eye, me, 0, 0.5); if (foe && Number.isFinite(foe.x)) line(me, foe, -0.4, 1); return [ox, oz];
}

export function createShow({ w, C, me, audio, beasts = () => null, arms = () => true, calm = false }) {
  const all = new Map(), a = new Vector3(), b = new Vector3(), hand = new Vector3(), from = new Vector3(), walk = createWalk({ C, w, beasts }), guests = { p: null, o: null }, ears = createMateSound(audio, w), list = []; let ink = null, magic = null, mirrors = null, hounds = null, wyrms = null, jades = null, golden = null, bright = null, couriers = null, vast = null, great = null, time = 0, own = false, broken = 0, lifts = null, lifting = false, gone_ = false;
  const real = F => !!F.c?.bones?.hand_r && !!F.c.motion;
  function of(F) {
    let S = all.get(F); if (S) return S; const hero = { action: null, dodge: 0, direction: 0, hover: 0, flight: '', hidden: 0, rage: 0, ward: 0, cloud: 0, still: 0, hp: 1, max: 1 };
    S = { F, f: { hero, player: F.p, target: null, primary: null, result: null, enemies: [], fields: [], companions: [], events: [] }, pose: null, gear: null, suit: null, trail: null, spells: [], worn: undefined, stats: null, begun: 0, dodged: -1e9, fell: null, full: false, rank: 9, yaw: 0, n: 0 }; all.set(F, S); return S;
  }
  const when = F => F.P.track?.when ?? 0, tools = () => { if (!ink) { ink = createInk(w.scene, w.camera); magic = createMagic(ink); bright = createBright(ink, w.camera); mirrors = createMirrors(w, ink, F => all.get(F)?.stats, C); hounds = createHounds(w, ink); wyrms = createWyrms(w, ink); jades = createJades(w, (x, z, y) => floorAt(C, x, z, y + .15)); golden = createPalms(w, ink); couriers = createCouriers(w, ink); vast = createVast(w, (x, z, y) => floorAt(C, x, z, y + .15), (a, b) => clear(C, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1, F => ears.hush(F.P?.id)); great = createGreat(w, (x, z, y) => floorAt(C, x, z, y + .15), (a, b) => clear(C, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1, F => { const S = all.get(F); return S?.gear ? S.blade : null; }, () => MOST - (vast?.on ? 1 : 0)); } };
  function spirit(S, F, dt, seen) { // 40 Bear heart: the bear of light behind a friend; thinner than your own, thinnest while you fight yourself
    const h = S.f.hero, on = seen && !!h.rage && !h.hidden; if (!on && !S.bear?.on) return; const B = S.bear ||= createSpirit(w.scene, { low: true }), foe = S.f.target; if (!seen) return B.clear(); S.roar = on ? (S.raged ? Math.max(0, S.roar - dt) : 0.75) : 0; S.raged = on;
    B.step(dt, { x: F.x, y: F.y, z: F.z, yaw: S.yaw }, { on, act: h.action, roar: Math.min(1, S.roar / 0.3) }); B.look(w.camera, foe ? { x: foe.x, y: foe.y, z: foe.z, tall: 1.2, broad: 0.6 } : null, own ? 0.5 : 0.8);
  }
  function bird(S, F, dt, seen, now) { // 9 Phoenix Dive: while he flies he is the bird, the same one as yours
    if (rose.has(S.f)) rose.set(S.f, rose.get(S.f) + dt); if (seen && F.fight && !F.fight.over) S.bird ||= createPhoenix(w.scene); /* painted before he needs it */ if (S.flew === undefined || !S.bird) return;
    const up = !!F.fight?.hero.hover, t = (now - S.flew) / 1000; if (S.sky === undefined && up && t >= 0) S.sky = now; if (!seen || t > 3) { S.flew = S.sky = S.down = undefined; return S.bird.clear(); } if (S.sky === undefined) return;
    const fly = (now - S.sky) / 1000, at = { x: F.x, y: F.y, z: F.z, yaw: S.yaw }; if (S.down === undefined && (up || fly < .3) && fly < 1.6) { S.bird.step(dt, at, { age: fly, left: Math.max(.02, RISE + DIVE + .03 - fly) }); if (!w.look.isWaiting?.(S.bird.mesh)) F.c.root.visible = false; return; } // until he is down: his own clock may be slower than yours
    const land = S.down === undefined; if (land) { S.down = now; rose.set(S.f, 0); } const gone = (now - S.down) / 260; S.bird.step(dt, at, { age: 1, left: 0, gone: Math.min(1, gone) }); if (gone >= 1) S.flew = S.sky = S.down = undefined; if (!land) return;
    magic?.event(S, { type: 'spell', skill: 9, stage: 'peak', rank: 3, x: F.x, y: F.y, z: F.z, yaw: S.yaw }, now, from.set(F.x, F.y + 1, F.z));
  }
  // 52 Long Blue Light: what a friend holds is long and blue too, in the shape of his own weapon. As long as he says, and never longer than the spell can last
  function grown(S, F, m, dt, now) {
    const on = S.blue > now && S.full && S.busy && !!m; if (!on && !(S.long > 0)) { S.light?.hide(); return 0; }
    if (on) { S.long = Math.min(1, (S.long || 0) + dt / 0.32); S.gone = 0; } else if ((S.gone = (S.gone || 0) + dt / 0.55) >= 1 || !m || !S.full) { S.long = 0; S.light?.hide(); return 0; }
    const u = S.long * S.long * (3 - 2 * S.long); return (S.light ||= createLong(w.scene)).show(m, { grow: u, melt: S.gone, time, ramp: dyeOf(S.who, 52) }) ? parseInt((hueOf(S.who, 52) || '#1c6cf0').slice(1), 16) : 0;
  }
  function put(S) { S.light?.dispose(); S.light = null; S.gear?.dispose(); S.suit?.dispose(); S.armour?.dispose(); S.gear = S.suit = S.armour = null; }
  function drop(F) { const S = all.get(F); if (!S) return; put(S); S.bear?.dispose(); S.bird?.dispose(); if (F.X) F.X.body = null; ears.drop(F.P.id); mirrors?.drop(F); hounds?.drop(F); wyrms?.drop(F); jades?.drop(F); golden?.drop(F); couriers?.drop(F); vast?.drop(F); great?.drop(F); all.delete(F); }

  // ------------------------------------------------------------ what happened since the last picture
  function hear(S, F, f, now) {
    const h = S.f.hero, foe = f.foes[f.hero.target] || null; for (const e of f.events) {
      const t = e.type; if (t === 'spell' && e.skill === F.film?.id && !STAYS.has(e.skill)) continue; /* you watch the film of it */ from.set(F.o.x, F.o.y + 1.05, F.o.z);
      if (t === 'swing' || t === 'cast') { S.begun = e.t; h.action = { kind: t === 'swing' ? 'swing' : f.hero.channel ? 'channel' : 'cast', combo: e.combo || 0, form: FORMS[e.form] || '', skill: e.skill || 0, rank: e.rank || 1, yaw: e.yaw, t: 0, ...(t === 'swing' && S.stats?.family === 'wand' && { bolt: e.combo === 3 ? 4 : e.combo || 1 }), contact: Math.max(0.03, e.contact / 1000), duration: Math.max(0.08, e.duration / 1000, e.contact / 1000 + 0.05), pulses: 0, charge: 0 }; }
      else if (t === 'stop') { if (h.action?.kind !== 'swing') h.action = null; } else if (t === 'dodge') { S.dodged = e.t; h.direction = e.yaw; h.action = null; }
      else if (t === 'hurt') S.pose?.hurt(foe ? { from: foe } : null); else if (t === 'fallen') S.fell ??= e.t; else if (t === 'hit' && e.combo) S.pose?.hit(e.tier === 'light' ? 0.05 : 0.09);
      if (t === 'spell' && e.skill === 52) S.blue = e.stage === 'start' ? e.t + Math.max(...[SPELLS[52].lasts].flat()) * 1000 / 60 + 400 : e.stage === 'end' ? e.t : S.blue; // LONG
      if (t === 'spell' && e.skill === 19) S.ride = e.stage === 'start' ? e.t + 8000 : e.stage === 'peak' || e.stage === 'end' ? 0 : S.ride; // he rides a cloud
      if (t === 'spell' && e.stage === 'start') bright?.comes(S, e.skill, now);
      if (t === 'spell' && e.skill === 55) mirrors?.event(F, e, foe); /* MIRROR: his reflection */ if (t === 'spell' && e.skill === 57) hounds?.event(F, e, f.foes); /* his lava hound */ if (t === 'spell' && e.skill === 59) couriers?.event(F, e, foe); /* COURIER */ if (!S.full) continue; if (t === 'spell' && e.skill === 58) wyrms?.event(F, e, foe); /* THUNDER: his dragon */ if (t === 'spell' && e.skill === 51) jades?.event(F, e, foe, dyeOf(S.who, 51)); /* JADE */ if (t === 'spell' && e.skill === 61) golden?.event(F, e); /* PALMS: his golden figure */ if (t === 'spell' && !(e.stage === 'start' && great?.count >= MOST) && vast?.event(F, e, f.foes, S.who)) { ears.spell(F.P.id, e); continue; } /* VAST: 64 and 65, the whole field */ if (t === 'cast' && e.skill === 9) S.flew = e.t, S.sky = S.down = undefined; const shown = t === 'spell' && great?.event(F, e, f.foes, S.who); /* GREAT */ if (magic && !shown && !(t === 'spell' && (e.skill === 9 || e.skill === 55 || e.skill === 57 || e.skill === 59 || e.skill === 61))) { magic.event(S, e, now, from); if (!own) bright.event(S, e, now, from); /* BRIGHT: you only look on */ }
      if (t === 'swing' || t === 'dodge' || t === 'perfect' || t === 'heal') ears.cue(F.P.id, { type: t, combo: e.combo }); else if (t === 'block') ears.cue(F.P.id, { type: 'shield' }); else if (t === 'cast') ears.cue(F.P.id, { type: 'cast', skill: 0, element: elementOf(e.skill) });
      else if (t === 'hit' || t === 'hurt') ears.cue(F.P.id, { type: t, element: e.element, combo: e.combo, heavy: e.tier === 'third' || e.tier === 'heavy' }); else if (t === 'spell' && !(e.skill === 55 && e.rank > 1) /* MIRROR: one sound for his three */ && (e.stage === 'land' || e.stage === 'peak')) ears.cue(F.P.id, { type: 'impact', element: elementOf(e.skill), heavy: true }); else if (t === 'death') ears.cue(F.P.id, { type: 'death' });
    }
  }
  function fill(S, F, f, now) { // the puppet, as he was at the moment you see him
    const h = S.f.hero, H = f?.hero, A = h.action; if (A) { A.t = (now - S.begun) / 1000; if (H?.channel && A.kind === 'cast') A.kind = 'channel'; if (!f || A.t < 0 || (A.t >= A.duration && !(A.kind === 'channel' && H?.channel)) || A.t > 12) h.action = null; }
    h.dodge = Math.max(0, TIMING.dodge - Math.max(0, now - S.dodged) / 1000); h.hover = H?.hover ? 1 : 0; h.hidden = H?.hidden ? 1 : 0; h.rage = H?.rage ? 1 : 0; h.ward = H?.ward ? 1 : 0; h.cloud = f && !f.over && S.ride > now ? 1 : 0; h.still = H?.still ? 1 : 0;
    const q = f && !f.over ? f.foes[f.hero.target] : null; S.f.target = q?.seen && q.life > 0 ? Object.assign(S.foe ||= {}, q, { hp: q.life }) : null; S.f.primary = S.f.target;
    if (f?.over === 'lose' && S.lost !== f.n) { S.lost = f.n; S.fell ??= now; } const t = S.fell == null ? -1 : (now - S.fell) / 1000; if (t > LIE || t > 1.2 && Math.hypot(F.o.vx, F.o.vz) > 2.5) S.fell = null; // walking again: never somebody who slides along on his back
    S.f.result = t >= 0 && t < KNEEL ? 'lose' : null; F.p.stun = S.fell != null && t >= KNEEL ? LIE - t : 0;
    if (F.film && !S.film) { S.spells.length = 0; bright?.clear(S); for (const M of [hounds, wyrms, jades, golden, vast, great]) M?.drop(F); } S.film = !!F.film; // what had begun before the film was there makes room for it
    if (F.film) { h.action = F.film.act; h.dodge = h.hover = h.hidden = 0; S.f.result = null; F.p.stun = 0; S.fell = null; } // FINALE: the long film of his great spell
  }

  function guard(f) { if (broken > 4) return; try { f(); } catch (e) { if (broken++ < 2) console.error('sky: a friend', e); } } // a friend may be left out, your own picture goes on
  const busy = F => !!F.fight && !F.fight.over; // from its back nobody fights; a fight that is over lingers here for a moment
  return {
    get ink() { return ink; }, all, walk, ears,
    before(F, dt) { guard(() => {
      const S = of(F), f = F.fight || null, now = when(F); S.who = F.P.look?.own && F.P.look.who !== 'masker' ? 'own' : F.P.look?.who || null; if ((f || threeOf(F.P)) && !ink && real(F)) tools(); if (f) hear(S, F, f, now); fill(S, F, f, now); if (S.worn !== F.P.gear) { S.worn = F.P.gear; S.stats = F.P.gear ? statsFor(F.P.gear) : null; }
      if (!real(F)) return; const busy = S.fell != null ? !!S.f.result : !!f && !f.over || !!S.f.hero.action; S.yaw = F.X.yaw; S.busy = busy; if (busy) S.pose ||= createPose(); S.pose?.pose(busy ? S.f : null, F.X, dt, { stats: S.stats || {}, alpha: 1, reduced: calm });
    }); if (broken > 4 && F.X.body) F.X.body = null; guard(() => guests.o?.before(F, dt)); guard(() => lifts?.before(F, dt)); },
    after(F, dt) { guard(() => guests.o?.after(F, dt)); guard(() => lifts?.after(F, dt)); guard(() => {
      const S = of(F); if (!real(F)) return; const s = S.stats, near = F.d < (S.gear || S.suit || S.armour ? HELD + 5 : HELD) && arms(); if (!s || !near) { if (S.gear || S.suit || S.armour) put(S); return; } if (s.gear) (S.armour ||= wornOn(F.c)).show(s, false); /* WORN */
      if (s.form) (S.suit ||= regalia(w, F.c, () => null)).show(null, time, s); else if (S.suit) { S.suit.dispose(); S.suit = null; } if (!s.armed) { S.gear?.dispose(); S.gear = null; } else { const m = (S.gear ||= armory(F.c)).update(S.busy ? S.f : null, { stats: s }, time); S.blade = m; }
      
    }); },
    mount(F, at, dt) { let on = false; guard(() => { on = !busy(F) && walk.mount(F, at, dt); }); return on; }, // he rides: at is where his animal stands, and after it where he sits
    frame(dt, L, fight = null, more = 0) { guard(() => {
      time += dt; own = !!fight; list.length = 0; const tier = w.look?.tier || 'medium', low = tier === 'low', n = Math.max(more, most(tier)), W = WALKS[tier] || WALKS.medium; let i = 0, up = MOUNTS[tier] || MOUNTS.medium; if (ink) ink.start(low);
      for (const F of L) {
        const S = all.get(F); if (!S) continue; const seen = !!F.c?.root.visible; S.rank = seen ? i++ : 9; S.full = seen && S.rank < n && F.d < FULL; if (F.c) F.c.lightAt = Math.max(SOFT, own ? 0 : (SHARP[tier] || SHARP.medium)[S.rank] || 0); F.ride = !!F.c && !busy(F) && F.riding && up-- > 0; if (F.ride) list.push({ F, n: 1 }); else if (F.c && S.rank < 2 && F.d < FULL + 6 && W[S.rank] && F.P.mates?.length && F.fight?.kind !== 'giant' /* against a giant only people fight: his animals are not shown */) list.push({ F, n: W[S.rank] });
        if (S.full) ears.place(F.P.id, F, me, own); else ears.drop(F.P.id); spirit(S, F, dt, S.full && real(F)); bird(S, F, dt, S.full && real(F), when(F)); if (!ink || !S.full || !real(F)) { S.spells.length = 0; bright?.clear(S); S.trail?.reset(); if (S.long) grown(S, F, null, dt, 0); continue; }
        const h = S.f.hero, A = h.action, m = S.gear && S.blade, fam = S.stats?.family, now = when(F), thin = own ? 0.4 : 0.85; F.c.bones.hand_l.getWorldPosition(hand); const blue = S.blue || S.long ? grown(S, F, S.gear && S.blade, dt, now) : 0;
        if (m && S.busy && fam !== 'bow' && fam !== 'book' && fam !== 'staff' && fam !== 'wand') { const m2 = m.userData.cuts === 2 && m.userData.twin || m; /* ARMS: the left of two swords */ m2.updateWorldMatrix(true, false); a.set(0, 0.13, 0).applyMatrix4(m2.matrixWorld); b.set(0, m2.userData.length || 1, 0).applyMatrix4(m2.matrixWorld); if (blue) S.light.tip(b, m2 !== m); (S.trail ||= bladeTrail(ink)).draw(a, b, F.c.root.position, h, now / 1000, S.stats.perk === 'infernal', low || calm || own); }
        else if (m && S.busy) magic.ranged(m, fam, A, hand, S.f.target, thin, low || own, F.P.look?.who, blue);
        const f = F.fight; if (f || S.spells.length || S.glow?.length) { magic.draw(S, now, { x: F.x, y: F.y, z: F.z, yaw: S.yaw, hero: f && !f.over ? { ...f.hero, dodge: h.dodge > 0, cloud: h.cloud,  channel: (f.hero.channel || A?.kind === 'channel') && !(A?.t < A?.contact) } : {}, hand, foe: S.f.target, skill: A?.skill || 0, load: A?.skill && A.t < A.contact ? Math.min(1, A.t / A.contact) : 0, thin, low: low || own }); if (own) bright.clear(S); else bright.draw(S, now, { x: F.x, y: F.y, z: F.z, hero: h, skill: A?.skill || 0, load: A?.skill && A.t < A.contact ? Math.min(1, A.t / A.contact) : 0, k: .9, low, dt, dark: w.look?.U?.dark?.value }); }
      }
      mirrors?.draw(dt, F => !!all.get(F)?.full && real(F), low || own, L); hounds?.draw(dt, F => !!all.get(F)?.full && real(F), low || own); wyrms?.draw(dt, F => !!all.get(F)?.full && real(F)); jades?.draw(dt, F => !!all.get(F)?.full && real(F), low || own); golden?.draw(dt, F => !!all.get(F)?.full && real(F), F => inkOf(all.get(F)?.who, 61)); couriers?.draw(dt, F => !!all.get(F)?.full && real(F), low || own); vast?.draw(dt, F => !!all.get(F)?.full && real(F), low || own); great?.draw(dt, F => !!all.get(F)?.full && real(F), low || own); if (ink) ink.finish(dt); walk.update(list, dt, own); if (!guests.p && L.some(F => F.P.guest || F.P.doing?.what.startsWith('carry.'))) guests.p = import('./mates_guest.js').then(m => { guests.o = guests.p === 0 ? null : m.createMatesGuest({ C, w, seat: walk.seat }); }).catch(() => {}); guests.o?.update(L, dt, own); if (!lifts && !lifting && L.some(F => /^carry\.[a-z]+\./i.test(F.P.doing?.what || ''))) { lifting = true; import('./mates_lift.js').then(m => { if (!gone_) lifts = m.createMatesLift({ w }); }).catch(() => {}); } lifts?.update(L, dt); // LIFT: somebody of this land in his arms
    }); },
    hide() { ink?.clear(); for (const S of all.values()) S.bear?.clear(), S.bird?.clear(), S.light?.hide(); mirrors?.hide(); hounds?.hide(); wyrms?.hide(); jades?.hide(); golden?.hide(); couriers?.hide(); vast?.hide(); great?.hide(); walk.hide(); guests.o?.hide(); lifts?.hide(); for (const F of all.keys()) ears.drop(F.P.id); }, drop, dispose() { for (const F of [...all.keys()]) drop(F); walk.dispose(); guests.o?.dispose(); guests.o = null; gone_ = true; lifts?.dispose(); lifts = null; ears.dispose(); mirrors?.dispose(); hounds?.dispose(); wyrms?.dispose(); jades?.dispose(); golden?.dispose(); couriers?.dispose(); vast?.dispose(); great?.dispose(); ink?.dispose(); ink = magic = bright = mirrors = hounds = wyrms = jades = golden = couriers = vast = great = null; },
  };
}

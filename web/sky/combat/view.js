// The presentation reads the fixed-step state and the events collected since the previous
// picture. It never advances an attack, collision volume, movement or reward.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createDrop } from './view_drop.js';
import { magicView } from './view_magic.js';
import { bladeTrail } from './view_blade.js';
import { createPose } from './view_pose.js';
import { regalia } from './view_regalia.js';
import { armory } from './view_carry.js';
import { wornOn } from './view_worn.js'; // WORN
import { createInk, INK } from './view_ink.js';
import { createMarks } from './view_marks.js';
import { createGround, signsOf } from './view_ground.js'; // MARKS
import { createWand } from './view_wand.js';
import { sound } from './view_sound.js';
import { express } from './view_beast.js';
import { createImpact } from './view_impact.js';
import { hits } from './sound_hits.js';
import { clipOf, createTells } from './view_tells.js';
import { strikeOf } from './view_strike.js';
import { createFarewell } from './view_win.js';
import { SKILLS } from './rt_skills.js';
import { createGiants } from './view_giant.js'; // GIANT
import { withDuel } from './duel/view.js'; // DUEL
import { createSpells, OWN } from './view_spells.js'; // SPELLS-1
import { createSpellSound, HEARD } from './sound_spells.js'; // SPELLS-1
import { createDodge } from './view_dodge.js'; // DODGE
import { createCharges } from './view_charges.js'; // CHARGES
import { createTricks } from './view_tricks.js'; // HIT
import { createReader } from './dodge_read.js'; // DODGE
import { nextOf } from './rt_target.js'; // CAMERA
import { createLook, elementOf, WAYS, waysOf } from './view_look.js'; // LOOK
import { inkOf, rampOf } from './own_colour.js';

const { sin, cos, PI, min, max, random } = Math, TAU = PI * 2;
const V = () => new T.Vector3(), a = V(), b = V(), c = V(), d = V(), end = V(), start = V();
const to = (out, p, y = 0) => out.set(p.x, (p.y || 0) + y, p.z);
const heat = 0xff5415, ice = 0xa2e7ff, sun = 0xfff8ba;
const STRIKES = [1, .62, .78, .56, .86]; // held lightning: the crack, then every strike its own size
export function createCombatView({ w, you, audio, cam, input, beast = () => null, floor = (x, z, y) => y, t: words = null }) {
  const ink = createInk(w.scene, w.camera), marks = createMarks(w.scene, floor);
  const player = createPose(), gear = armory(you), music = sound(audio, side), costume = regalia(w, you, beast), worn = wornOn(you);
  const drop = createDrop(w.scene, music), magic = magicView(w.scene, you, ink);
  const muzzle = V(), wand = createWand(ink, w.camera, floor);
  // Which side of the picture somebody is on. Behind: outside your half of the world, and not in the picture either.
  function side(e) {
    if (!e || !w.camera || !Number.isFinite(e.x)) return null;
    d.set(e.x, (e.y || 0) + .5, e.z).sub(w.camera.position); const l = d.length() || 1, x = d.dot(c.setFromMatrixColumn(w.camera.matrixWorld, 0)) / l, far = -d.dot(c.setFromMatrixColumn(w.camera.matrixWorld, 2)) / l;
    const p = prev?.player, off = p ? Math.abs(Math.atan2(sin(Math.atan2(e.x - p.x, e.z - p.z) - p.yaw), cos(Math.atan2(e.x - p.x, e.z - p.z) - p.yaw))) : 0;
    return { x: max(-1, min(1, x * 1.6)), back: far < .35 || off > 1.75 && Math.abs(x) > .3 };
  }
  const trail = bladeTrail(ink), tells = createTells(ink, music, floor, w.camera), ground = createGround({ marks, ink, camera: w.camera, floor }) /* MARKS */, farewell = createFarewell(ink);
  const look = createLook({ scene: w.scene, camera: w.camera, floor }); let cutting = null, charged = null; const glow = { el: 'physical', k: 0 }; // LOOK: the kit; the blow that has its cut; the element of the spell you cast just before
  let whose = null; const inkFor = e => (e.skill && (!e.from || e.from === prev?.player) ? inkOf(whose, e.skill) : null) ?? INK[e.element]; // whose spell it is: his colour
  const impact = createImpact({ ink, art: look, beast, floor, you, cam, input, camera: w.camera, ramp: e => rampOf(whose, e.skill) }), knock = hits(audio);
  const giants = withDuel(createGiants({ ink, look, camera: w.camera, cam, floor, beast, audio }), { ink, light: look, scene: w.scene, you, floor, beast, camera: w.camera, cam, audio, zh: words?.lang === 'zh' }); /* DUEL */ // GIANT: the five of the dark mountain have their own bodies, signs and end
  const spells = createSpells({ w, look: w.look, art: look, scene: w.scene, camera: w.camera, you, beast, floor, ink, cam, input }), voices = createSpellSound(audio); spells.kit.hear = (...q) => voices.S.play(...q); // SPELLS-1, MIRROR
  const steps = createDodge({ ink, you, floor, camera: w.camera }), judge = createReader(), gems = createCharges({ ink, you, camera: w.camera }) /* CHARGES */; let countered = -1; // DODGE
  const tricks = createTricks({ ink, camera: w.camera }); // HIT
  let wicks = null; const dark = () => wicks ||= w.hall ? w.hall.paint({ hall: w.hall, beast, floor, camera: w.camera, cam, audio, ink }) : null; dark(); // WICKS: only for the demons; echo/wicks/enter.js and echo/keep/foes.js bring combat/view_wicks.js, the last one when you come near
  const flashes = Array.from({ length: 48 }, () => ({ time: 0, event: null }));
  let age = 0, prev = null, risen = false, next = 0, extra, low, reduced, signs = 'b';
  function pose(fight, X, dt, options = {}) {
    extra = X;
    player.pose(fight, X, dt, options);
  }
  const height = e => {
    if (!e || e === prev?.player) return .96;
    const B = beast(e);
    return (e.lift || 0) + (e.boss ? 1.61 : B?.h && B.tall ? B.h * B.size / B.tall * .81 : .57);
  };
  function torso(v, e) {
    if (e && giants.is(e)) return giants.spot(v, e, prev.player); // GIANT
    const body = e && e !== prev.player ? beast(e)?.body : null;
    const i = body?.form.rig.by.chest ?? body?.form.rig.by.hips;
    if (i == null || !e.id || e.boss === 'sovereign') return to(v, e, height(e));
    return body.mesh.localToWorld(v.fromArray(body.move.gp, i * 3));
  }
  // A companion that is really there. One that is still far behind, or not loaded, helps from where you are.
  function helper(who, near) {
    const B = who && beast(who), p = B?.body && B.root.visible ? B.root.position : null;
    return p && Math.hypot(p.x - near.x, p.y - near.y, p.z - near.z) < 9 ? B : null;
  }
  function spark(e, life) {
    const f = flashes[next++ % flashes.length];
    f.event = e; f.time = f.duration = life;
    f.strike = 1; if (e.type === 'hit' && e.from) f.yaw = Math.atan2(e.x - e.from.x, e.z - e.from.z);
    return f;
  }
  // LOOK: a dodge leaves wind behind, an exact one a silver moment (only light and shade, nothing slows down), a shield answers with a star and a ring on the side the blow came from.
  const lookDodge = e => {
    const h = e.yaw ?? prev.player.yaw, p = prev.player, n = low || reduced ? 3 : 5; look.fog(p, .55, 'wind', .34); d.set(sin(h) * 7, .1, cos(h) * 7);
    for (let i = 0; i < n; i++) { const s = (i / (n - 1) - .5) * .9; look.throw('streak', a.set(p.x - sin(h) * .9 + cos(h) * s, p.y + .35 + .32 * (i % 3), p.z - cos(h) * .9 - sin(h) * s), d, 'wind', 1.5, .07, .24, { along: true, drag: 5, wait: i * .012 }); }
    look.burst('wind', to(a, p, .5), { n: 5, r: .4, dir: b.set(-sin(h), 0, -cos(h)), size: .9 }); shine('wind', .4);
  };
  const lookPerfect = e => { look.dim(reduced ? .15 : .3, to(b, prev.player, 1), .32); look.release(to(a, prev.player, 1.05), null, 'physical', .9); shine('physical', .9); };
  const lookShield = e => {
    if (e.type === 'heal') { look.burst('light', to(a, e, .7), { n: 5, r: .5, size: .8 }); return; }
    const p = Number.isFinite(e.x) ? e : prev.player, f = e.from && e.from !== p && Number.isFinite(e.from.x) ? Math.atan2(e.from.x - p.x, e.from.z - p.z) : prev.player.yaw; b.set(sin(f), 0, cos(f)); look.hit(to(a, p, 1.05).addScaledVector(b, .5), b, 2, 'light', { scale: .8 }); shine('light', .6);
  };
  const QUIET = new Set(['cast', 'arc', 'impact', 'shield', 'heal', 'dodge', 'spell']); // SPELLS-1: of a spell with its own picture (view_spells.js) the general flash is not shown
  // STRIKES: a plain blow. Only the thing that touches you, a small flinch, a dull sound (view_strike.js, sound_strike.js); no ring, no slash, no burst.
  function plain(e) {
    const E = e.from, you = prev?.player; if (e.type === 'strike') return true; if (e.type === 'hurt' && e.normal) { player.hurt(e); impact.hurt(e); return true; }
    if (e.type !== 'struck' && !(e.type === 'shot' && e.fly > 0) || !you || !E) return false;
    const B = beast(E), s = strikeOf(E); if (e.type === 'shot') tells.strikes.shot(E, B, you, e.fly || .3, E.strike?.q?.range); else if (e.landed !== false) tells.strikes.land(B, E, e.kind || s?.kind || 'bite', you, (e.side || s?.side || 1) < 0); if (e.landed !== false) knock.cue(e, prev); return true;
  }
  function cue(e) {
    if (e.type === 'cast' && e.skill && (!e.from || e.from === prev.player)) { const r = rampOf(whose, e.skill); if (r) look.own(r, SKILLS[e.skill]?.element); charged = { el: r ? 'own' : elementOf(e.element || SKILLS[e.skill]?.element), until: age + 3.2 }; } // LOOK
    if (plain(e)) return; // STRIKES
    if (dark()?.cue(e, prev)) return; // WICKS
    if (giants.cue(e)) { knock.cue(e, prev); if (e.type === 'impact') { spark(e, .22); } return; } // GIANT: it answers this itself
    if (e.type === 'charged') { gems.cue(e); music.cue(e); return; } /* CHARGES */ steps.cue(e, prev, low, reduced); if (e.type === 'spent') { music.cue(e); return; } // DODGE
    if (tells.heard(e, prev, beast)) return; // MOVES: a quick blow has its own small sign and sound (view_signs.js)
    // The sound of the blow itself comes from sound_hits.js; until that is ready the simple tones do it.
    const own = e.skill && !e.by && OWN.has(e.skill) && QUIET.has(e.type); // SPELLS-1
    const heard = knock.cue(e, prev); if (!heard && !(own && e.type !== 'arc' && (HEARD.has(e.skill) || e.skill === 1))) music.cue(e);
    if (own || e.type === 'spell') return; // SPELLS-1
    if (e.type === 'dodge' && e.to === prev.player && !giants.dueling /* DUEL: glass, no wind */) lookDodge(e); // LOOK
    const enemy = e.to && e.to !== prev.player ? beast(e.to) : null;
    const col = inkFor(e) || sun;
    if (enemy) torso(a, e.to); else to(a, e, height(e.to));
    switch (e.type) {
      case 'hit': {
        const blow = impact.hit(e, a);
        if (e.answer) { steps.aim(a.y); if (countered !== prev.frame) { countered = prev.frame; if (!heard) music.cue({ type: 'counter' }); } } // DODGE, HIT: sound_hits.js has its own sound for it
        if (e.combo) { player.hit(blow.still); look.hold(blow.still); /* LOOK */ if (enemy && !e.braced) music.cue({ type: 'answer', species: e.to.species }); }
        const third = e.tier === 'third', small = e.combo && !e.answer && (third || !e.heavy); // HIT: a light cut is a line and a few bits, the third has a star, only a heavy one a ring over the ground
        if (blow.bits && !e.to?.duel /* DUEL */ && !(e.combo && !e.answer)) /* LOOK: a cut has its own sparks */ ink.burst(a, e.answer ? sun : col, reduced ? 2 : e.answer ? 12 : third ? 4 : e.heavy ? 9 : small ? 1 : 5, e.answer ? 1.5 : e.heavy ? 1.36 : .81);
        if (!small && !e.to?.duel) spark(e, .134);
        break;
      }
      case 'trick': tricks.cue(e, a); break; // HIT
      case 'interrupt': impact.interrupt(e, a); break;
      case 'guard': case 'seam': case 'shaken': case 'bonk': if (enemy?.body) tells.answer(e, enemy, a); if (e.type === 'bonk') impact.daze(e.to, 1.45); break;
      case 'warn': { const who = e.shape?.source || e.to || e.from; if (signs === 'strong' && who && who !== prev.player && side(who)?.back) /* MARKS: else the small bow at the edge of the picture, view_ground.js */ spark(e, .9).who = who; break; } // from behind: a crescent at your feet on that side
      case 'glance': impact.glance(e.to, prev.enemies.find(q => q.index === 1) || prev.player); break; // its Echo is gone: it looks there, and forgets you for half a second
      case 'help': { const B = helper(e.by, prev.player); if (B) { if (!B.busy) B.do('call'); spark(e, .5); } break; } // whom you asked, and for which animal
      case 'hold': spark(e, .45); break;
      case 'hurt': player.hurt(e); if (!e.plain) impact.hurt(e); ink.burst(a, 0xff613a, e.plain ? 4 : reduced ? 4 : 12); break; // PLAIN: a normal attack is a tap, not a shock
      case 'swing': if (e.echo) spark(e, .213); break;
      case 'splash':
        ink.burst(a, INK.water, e.lead ? 24 : 17, e.lead ? 1.3 : 1);
        if (e.lead) spark(e, .4); // through the crescent: now lightning runs
        break;
      case 'pour': tells.pour(e, helper(e.from, e)); break;
      case 'dash': ink.burst(to(a, e, .12), 0xe9c69a, 10, 1.1, 5); break;
      case 'stagger': impact.stagger(e, a); ink.burst(a, sun, 6); break;
      case 'death':
        if (enemy) { impact.death(e, a, prev); if (e.to.slag) { ink.burst(a, 0xff5a14, low ? 6 : 14, 1.5, 5); ink.burst(a, 0x4a3f3c, low ? 6 : 14, 1.7, 3); } } // DEATHS; one of his herd falls apart into slag
        else ink.burst(a, col, reduced ? 5 : 16, 1.32, 4);
        break;
      case 'cast': case 'reaction': case 'phase': ink.burst(a, col, 13, .77, 2); spark(e, .33); break;
      case 'perfect': lookPerfect(e); ink.burst(a, ice, reduced || low ? 4 : 9, .94, 1); spark(e, e.left > 0 ? .7 : .41); break;
      case 'shield': case 'heal': case 'protected': lookShield(e); ink.burst(a, ice, 16, .94, 1); spark(e, .41); break;
      case 'arc':
        { const B = helper(e.by, prev.player); if (B && !B.busy) B.do('call'); } // you see who it was
        if (e.bolt) { wand.land(e, a); if (e.bolt === 4) ink.burst(a, col, reduced ? 4 : 10, 1.3, 5); break; } // WAND
        if (e.element === 'lightning') {
          ink.burst(a, 0xcbf9ff, 11, 1.14, 2);
          if (!e.combo && e.from === prev.player && you.bones) ink.burst(you.bones.hand_l.getWorldPosition(a), ice, 6, .59, 2);
        }
        spark(e, e.combo ? .136 : .213).strike = e.skill === 1 && !e.combo && prev.hero.action?.skill === 1 ? min(5, prev.hero.action.pulses || 1) : 1;
        break;
      case 'impact':
        ink.burst(to(a, e, .09), col, 12); if (signs !== 'strong' && e.from?.max) ground.land(e); // MARKS
        spark(e, .22);
        break;
    }
  }
  function corona(v, energy, size) {
    for (let i = 0; i < (low ? 5 : 8); i++) {
      const t = i * 2.396 + age * 4, reach = (.38 + .29 * energy + .21 * cos(i * 35 + age * 28)) * size;
      c.set(cos(t), sin(t), cos(t * 2.37)).multiplyScalar(reach).add(v);
      ink.stroke(v, c, .167 * size, 0x126bff, .89, .04);
      ink.stroke(v, c, .086 * size, 0xffffff, .98, .012);
    }
    ink.loop(v, .067, size * (.19 + energy * .41), .134, ice, .84, age * 6, 5.52, .12);
  }
  function after(f, dt) {
    if (!f.event) return;
    const e = f.event, k = f.time / f.duration, u = 1 - k, col = inkFor(e) || sun;
    magic.strike(e, age, k);
    switch (e.type) {
      case 'arc':
        if (!e.by && e.combo && prev.hero?.edge && e.element === 'physical') { f.time = 0; break; } // LONG: its long arrow is there already (view_more_long.js)
        if (e.by && helper(e.by, prev.player)) torso(start, e.by);
        else if (e.combo && you.bones) start.copy(muzzle);
        else if (e.from === prev.player && you.bones) you.bones.hand_l.getWorldPosition(start);
        else torso(start, e.from || prev.player);
        torso(end, e.to || e);
        if (e.combo && e.element !== 'lightning') {
          // A ranged basic attack resolves on its contact tick. Retract its trail toward that hit.
          start.lerp(end, u * u);
          ink.stroke(start, end, .052, e.element === 'physical' ? 0xb47324 : col, k, 1.72);
          ink.stroke(start, end, .026, 0xfffce9, k, 1.62);
          a.copy(start).lerp(end, .88);
          ink.stroke(a, end, .149, col, k, .02);
          break;
        }
        { const S = STRIKES[f.strike - 1];
          if (f.strike === 5) { // the last one breaks: half of it jumps to the ground beside the animal
            b.copy(end); d.copy(start).lerp(end, .72); ink.bolt(start, d, age, col, .81 + .19 * k, reduced ? .9 : 1.2);
            for (const m of [-1, 1]) { c.copy(b).sub(start).setY(0).normalize(); a.set(d.x - c.z * m * .9 + c.x * .5, (e.y || 0) + .08, d.z + c.x * m * .9 + c.z * .5); ink.bolt(d, a, age + m, col, k, .55); }
            ink.bolt(d, b, age + 3, col, k * k, .75);
          } else ink.bolt(start, end, age, col, .81 + .19 * k, (reduced ? .98 : 1.29) * S);
          if (e.element === 'lightning') {
            if (e.from === prev.player) corona(start, k, (reduced ? .31 : .66) * S);
            corona(end, k, (reduced ? .47 : 1.08) * S);
          } }
        break;
      case 'impact':
        if (e.shape) {
          const s = e.shape;
          if (!s.duel && (signs === 'strong' || !e.from?.max)) marks.paint(s, age, 3, col, u); // MARKS
          if (giants.is(e.from)) break; // GIANT
          if (s.kind === 'lane') {
            to(start, s, .57); end.set(start.x + sin(s.yaw) * s.range, start.y, start.z + cos(s.yaw) * s.range);
            if (s.move === 'beam' && e.element === 'physical') { // MOOGUARD: a blade that came down: the ground is open along its line
              const y = (s.y || 0) + .12, sx = cos(s.yaw), sz = -sin(s.yaw), N = low ? 5 : 8; for (let i = 0; i < N; i++) { const p0 = i / N, p1 = (i + 1) / N, j = v => ((v * 7) % 2 - 1) * (v ? .16 : 0); a.set(s.x + sin(s.yaw) * s.range * p0 + sx * j(i), y, s.z + cos(s.yaw) * s.range * p0 + sz * j(i)); b.set(s.x + sin(s.yaw) * s.range * p1 + sx * j(i + 1), y, s.z + cos(s.yaw) * s.range * p1 + sz * j(i + 1)); ink.stroke(a, b, .3 * k * (1 - p0 * .6), 0x2a2018, .8 * k, .7); ink.stroke(a, b, .1 * k * (1 - p0 * .5), 0xffd9a0, k, .7); }
            }
            else if (s.move === 'beam' || s.move === 'bolt') ink.bolt(start, end, age, col, k, 1.75);
            else if (s.range > 1.4) { start.y = end.y = (s.y || 0) + .15; ink.stroke(start, end, .16 * k, col, k, .05); } // the draught it leaves, low over the ground
          }
          if (s.kind === 'cone') { if (e.element === 'fire' || s.move === 'breath') breathe(s, col, k, e.element === 'fire'); else sweep(s, col, k, u); }
        }
        break;
      case 'warn': { const p = prev.player, q = f.who, yaw = Math.atan2(q.x - p.x, q.z - p.z), o = .95 * min(1, k * 3) * min(1, u * 12); for (let i = 0; i < 2; i++) ink.loop(p, .07, .95 + i * .3 + .06 * sin(age * 16), .15 - i * .05, i ? 0xffd764 : 0xff7a45, o * (1 - i * .3), yaw - .55 + i * .12, 1.1 - i * .24); break; }
      case 'help': { // a light runs from the companion to the animal
        const s = min(1, u * 1.7); a.set(e.from.x, (e.from.y || 0) + .45, e.from.z); torso(b, e.to); b.lerp(a, 1 - s); a.lerp(b, max(0, s - .45)); ink.stroke(a, b, .1, sun, .85 * min(1, k * 2.5), .05);
        ink.loop(e.from, .08, .3 + .5 * u, .1 * k + .02, sun, .9 * k); break; }
      case 'hold': for (const q of prev.companions || []) if (Number.isFinite(q.x)) ink.loop(q, .08, e.on ? .75 - .35 * u : .4 + .35 * u, .07, e.on ? ice : sun, .85 * k); break;
      case 'perfect':
        ink.loop(e, .16 + u * .35, .39 + min(1, u * 1.6) * 1.48, .055 + .23 * u, col, .96 * max(0, 1 - u * 1.6));
        if (e.left > 0) for (let i = 0, n = min(5, e.part + e.left); i < n; i++) { // above your head: the ones behind you full, what still comes open
          const p = prev.player, x = (i - (n - 1) / 2) * .3, done = i < e.part, r = done ? .1 : .085; a.set(p.x, p.y + 2.15, p.z).addScaledVector(c.setFromMatrixColumn(w.camera.matrixWorld, 0), x); d.setFromMatrixColumn(w.camera.matrixWorld, 1);
          pip(a, r, done, min(1, k * 4));
        }
        break;
      default:
        ink.loop(e, e.type === 'shield' ? .92 : .16 + u * .35, .39 + u * 1.48, .055 + .23 * u, col, .96 * k);
        break;
    }
    if ((f.time -= dt) <= 0) f.event = null;
  }

  // A small round light towards the lens: full, or only its edge.
  const p1 = V(), p2 = V(), p3 = V(), p4 = V();
  function pip(at, r, full, o) {
    const x = c, y = d, rim = (t, q, out) => out.copy(at).addScaledVector(x, cos(t) * q).addScaledVector(y, sin(t) * q);
    for (let i = 0; i < 10; i++) { const t = i * PI / 5, t2 = t + PI / 5; ink.quad(rim(t, r * 1.3, p1), rim(t2, r * 1.3, p2), rim(t2, r * (full ? 0 : .72), p3), rim(t, r * (full ? 0 : .72), p4), full ? ice : 0xffffff, o, o); }
  }
  // A claw or a tail: three curved lines that run through its slice of the ground, from one side to the other.
  function sweep(s, col, k, u) {
    for (let i = 0; i < 3; i++) for (let j = 0, n = low ? 5 : 9; j < n; j++) {
      const r = s.range * (.45 + i * .2), at = q => s.yaw + s.angle * (min(1, u * 1.9 + .12) * q - .5), t = j / n, t2 = (j + 1) / n;
      a.set(s.x + r * sin(at(t)), s.y + .42 + i * .08, s.z + r * cos(at(t))); b.set(s.x + r * sin(at(t2)), s.y + .42 + i * .08, s.z + r * cos(at(t2)));
      ink.stroke(a, b, .15 * t * k, i === 2 ? 0xffffff : col, .85 * k, (j + 1) / max(.5, j));
    }
  }
  function breathe(s, col, k, sparks = true) {
    const count = low ? 5 : 10;
    for (let i = 0; i < count; i++) {
      const t = (age * 3.2 + i * .618) % 1;
      const theta = s.yaw + s.angle * (.5 - i / (count - 1)), r = s.range * (.14 + t * .86);
      a.set(s.x + r * sin(theta), s.y + .97 + sin(t * PI) * .19, s.z + r * cos(theta));
      b.set(s.x + .55 * r * sin(theta), s.y + .88, s.z + .55 * r * cos(theta));
      ink.stroke(b, a, .14 + t * .37, col, .76 * (1 - t) * k, .24);
      if (sparks && i % 3 === 0) ink.speck(a, d.set(sin(theta), 2.4, cos(theta)), 0xffb028, .31, .12);
    }
  }
  function ranged(F, m, family) {
    const A = F.hero.action, shooting = A?.kind === 'swing';
    m.updateWorldMatrix(true, false);
    muzzle.set(0, m.userData.far /* LONG */ || (family === 'staff' ? 1.02 : 0), 0).applyMatrix4(m.matrixWorld);
    if (family === 'bow') {
      if (m.parent !== you.bones.hand_r) return;
      const horn = m.userData.horn /* LONG */ || [.71, -.71, -.19]; c.set(0, 0, horn[2]).applyMatrix4(m.matrixWorld);
      if (shooting) {
        you.bones.hand_l.getWorldPosition(d);
        const draw = min(1, A.t / A.contact * 1.51) * max(0, 1 - (A.t - A.contact) / .037);
        c.lerp(d, min(1, draw));
        if (A.t < A.contact && !m.userData.horn) {
          b.copy(muzzle).lerp(c, -.41);
          ink.stroke(c, b, .033, 0xfff5ac);
          ink.stroke(muzzle, b, .089, 0xf9fcff, 1, .02);
        }
      }
      for (let side = -1; side <= 1; side += 2) {
        a.set(0, horn[side > 0 ? 0 : 1], horn[2]).applyMatrix4(m.matrixWorld);
        ink.stroke(a, c, m.userData.horn ? .03 : .014, m.userData.horn ? 0xa8dcff : 0xffecb5);
      }
    } else if (shooting) {
      const hue = family === 'staff' ? ice : INK.shadow;
      ink.loop(muzzle, .02, .25, .099, hue, 1, age * 10, 4.85, .09);
      ink.loop(muzzle, .02, .31, .068, sun, .86, -age * 9, 3.61, -.08);
    }
  }
  // LOOK: one cut of light for every blow of the chain, whole at the moment the rules let it land. The colour: your weapon, gold for the answer, or the spell you cast just before.
  const tinted = (F, fire) => F.hero.action?.answer ? 'light' : fire ? 'fire' : charged && charged.until > age ? charged.el : 'physical';
  function cutting_(F, stats) {
    const A = F.hero.action, way = A?.kind === 'swing' && !F.hero.rage && waysOf(stats)?.[A.combo]; if (!way) return !!WAYS[stats?.family] && !F.hero.rage;
    if (cutting !== A && A.t >= A.contact - way.lead) { cutting = A; blow(A, way.big); look.tint = tinted(F, stats.perk === 'infernal'); if (A.answer) /* CLEAN: an ordinary blow draws no light in the air (the owner: "i dont need to see it"); only the gold of the answer after a perfect dodge stays */ giants.dueling || (shine(look.tint, way.big ? .8 : .42), look.strike({ at: you.root.position, yaw: A.yaw, way, el: look.tint, age: min(way.lead, A.t - A.contact + way.lead) })); }
    return true;
  }
  // LOOK: hair, sleeves and cloth go after the blade: to the side it went, up and forward for the great one (people.js swing).
  function blow(A, big) {
    const q = you.whip ||= { x: 0, y: 0, z: 0, k: 0 }, s = A.combo === 2 ? -1 : 1, on = big ? .45 : 1, f = big ? .8 : .15; if (reduced) return;
    q.x = cos(A.yaw) * s * on + sin(A.yaw) * f; q.z = -sin(A.yaw) * s * on + cos(A.yaw) * f; q.y = big ? .7 : .25; q.k = big ? 2.4 : 1.3;
  }
  const shine = (el, k) => { glow.el = el; glow.k = max(glow.k, k); }; // LOOK: your own light on you, a moment
  // LOOK: a shot leaves the string, the staff or the page on the same moment it lands.
  function shot(F, stats) {
    const A = F.hero.action; if (A?.kind !== 'swing' || cutting === A || A.t < A.contact - .03 || F.hero.rage) return;
    cutting = A; const own = tinted(F, stats?.perk === 'infernal'), big = A.combo === 3; look.tint = own !== 'physical' ? own : stats?.family === 'staff' ? 'lightning' : stats?.family === 'book' ? 'shadow' : 'physical';
    look.release(muzzle, d.set(sin(A.yaw), 0, cos(A.yaw)), look.tint, big ? .95 : A.combo === 2 ? .6 : .5); shine(look.tint, big ? .7 : .35); if (big) blow(A, true);
  }
  function sword(F, m, stats) {
    const H = F.hero, fire = stats?.perk === 'infernal';
    m.updateWorldMatrix(true, false);
    const len = m.userData.length;
    a.set(0, .13, 0).applyMatrix4(m.matrixWorld);
    b.set(0, len, 0).applyMatrix4(m.matrixWorld);
    if (fire) {
      ink.stroke(a, b, .16 + .038 * sin(age * 20), heat, .72);
      ink.stroke(a, b, .05, sun);
      ink.speck(c.lerpVectors(a, b, random()), d.set(random() - .5, 1.63, random() - .5), 0xffb827, .32, .114);
    }
    if (H.rage || cutting_(F, stats)) return; // a bear has no blade
    if (H.action?.answer && !giants.dueling) trail.draw(a, b, you.root.position, H, age, fire, reduced, stats?.family === 'spear' || stats?.family === 'gauntlets' ? stats.family : null); // DODGE
  }
  function courier(F, m, options) {
    giants.arm(F, m, options); // DUEL: the way of your own blade, only in that fight
    const h = F.hero, p = F.player, A = h.action;
    const family = options.stats?.family;
    if (m && family === 'wand') { m.updateWorldMatrix(true, false); const e = F.target?.hp ? F.target : null; if (!h.rage) wand.draw(F, m, muzzle, e ? torso(end, e) : null, options.stats, low); }
    else if (m && (family === 'staff' || family === 'book' || family === 'bow')) { ranged(F, m, family); if (family !== 'bow' || m.parent === you.bones?.hand_r) shot(F, options.stats); }
    else if (m) sword(F, m, options.stats);
    if (h.dodge) {
      for (let j = 0; j < 5; j++) {
        const u = (age * 8 + j * .236) % 1;
        a.set(p.x + sin(j * 7) * .47, p.y + .11 + j * .217, p.z + cos(j * 7) * .47);
        b.set(a.x - sin(h.direction ?? p.yaw) * 1.53, a.y + .06, a.z - cos(h.direction ?? p.yaw) * 1.53);
        ink.stroke(a, b, .11 * (1 - u), j % 2 ? ice : 0xffffff, .83, 0);
      }
    }
    if (A?.skill && !OWN.has(A.skill)) { // SPELLS-1
      const col = inkOf(whose, A.skill) || INK[SKILLS[A.skill]?.element] || sun;
      if (you.bones) you.bones.hand_l.getWorldPosition(a); else to(a, p, 1);
      ink.loop(a, .04, .173, .073, col, 1, age * 10, 4.5, .091);
    }
  }
  let upNext = null; // SCREEN: who comes next if you choose another
  function creature(F, e, dt) {
    const B = beast(e);
    if (giants.is(e)) giants.creature(F, e, dt); // GIANT
    if (!B || !e.hp) return;
    if (!giants.is(e)) {
    if (e.boss && B.body) giants.open(B, F.player); // VANISH
    express(B, e, F.warnings.find(s => s.source === e), dt, clipOf(B, e));
    tells.show(B, e, low, F, dt, { strong: signs === 'strong', reduced }); // MOVES
    }
    if (F.target === e && !e.duel /* DUEL: there is only one */) {
      const color = 0xffef93, r = max(.56, min(2, (B.r || .5) * 1.26));
      const at = { x: B.root.position.x, y: e.y || 0, z: B.root.position.z }; // MOVES: under the body as you see it
      for (let i = 0; i < 3; i++) ink.loop(at, .091, r, signs === 'strong' ? .113 : .06, color, signs === 'strong' ? 1 : .6, i * TAU / 3 + age * .51, 1.66); // MARKS: quieter
    }
    else if (upNext === e) ink.loop({ x: B.root.position.x, y: e.y || 0, z: B.root.position.z }, .07, max(.5, (B.r || .5) * 1.1), .045, 0xdfe8ff, .42, -age * .4, 2.5); // CAMERA: who comes next if you choose another
    if (e.wet || e.burn || e.shock) {
      const u = age * 5 + e.x;
      a.set(e.x + sin(u) * .34, e.y + height(e), e.z + cos(u) * .34);
      ink.speck(a, b.set(0, e.burn ? 1.72 : -1.22, 0), e.burn ? heat : e.shock ? ice : INK.water, .32, .076);
    }
  }
  function frame(F, dt, events = [], options = {}) {
    const dying = impact.deaths.active; // DEATHS: they finish their fall, also when nobody fights any more
    if (!dt && F === prev && !events.length && !drop.active) { music.update(F, true); return; }
    const air = !F && !!options.rising; /* ENTRANCE */ whose = (F?.stats || options.stats)?.who || null; age += dt; low = !!options.low; reduced = !!options.reduced; signs = options.signs || 'b';
    const m = you.bones && gear.update(F, options, age);
    music.update(F, !dt); costume.show(F, age, options.stats); worn.show(options.stats);
    if (prev !== F) {
      for (const f of flashes) f.event = null;
      steps.reset(); judge.reset(); gems.reset(); // DODGE
      trail.reset(); ground.clear(); tells.clear(); tells.rest(); ink.clear(); look.clear(); cutting = charged = look.tint = null; glow.k = 0; impact.clear(); giants.clear(risen); tricks.clear(); prev = F; knock.ready(F);
    }
    risen = air; marks.start();
    if (F || drop.active || dying || air) { ink.start(low); look.start(dt, { low, reduced }); }
    magic.show(F, age, dt, events, low, reduced);
    if (F) {
      giants.frame(F, dt, { low, reduced }); // GIANT
      for (const e of events) cue(e);
      if (judge.read(F, events, dt) === 'clear') { steps.clear(F.player); music.cue({ type: 'clear' }); } // DODGE
      impact.settle(F, dt);
      ground.show(F, age, dt, signs, giants.is); // MARKS: what a blow shows on the ground
      for (const s of F.fields) if (s.range > .35 && !s.kind2 && !s.gift && !OWN.has(s.skill)) marks.paint(s, age, 2, INK[s.element] || ice, undefined, signs === 'strong' ? null : s.move === 'pool' ? { look: 'water' } : s.kind === 'moon' ? { look: 'water', power: .62, edge: .35 } : null); // MARKS, PLAY: a companion's water lies on the grass as water, it was a big drawn shape over half the picture
      if (options.aim && !(F.hero.action?.kind === 'channel' && F.hero.action.pulses)) marks.paint(options.aim, age, 1, 0x1af1dd);
      courier(F, m, options);
      steps.draw(F, dt, { low, reduced, weapon: m, height: F.player.y + .7 }); gems.draw(F, dt, { low, reduced, weapon: m }); /* CHARGES */ // DODGE
      upNext = F.target && F.enemies.length > 1 ? nextOf(F) : null; // SCREEN: once a picture, not once an animal
      for (const e of F.enemies) creature(F, e, dt);
      for (const f of flashes) after(f, dt);
      dark()?.draw(F, dt, { low, reduced }); // WICKS
      tells.draw(dt); tricks.draw(F, dt, { low, reduced }); // HIT
      impact.draw(F, dt, options);
      if (!giants.ending(F.primary)) farewell.draw(F, dt, { low, reduced, height, chest: to(end, F.player, .96), leaves: e => !giants.is(e) && impact.deaths.leaving(e) });
    } else if (dying) impact.linger(dt, options); if (air) giants.air(dt, { low, reduced });
    if (!F) dark()?.draw(null, dt || 1 / 60, { low, reduced }); // WICKS: its music fades out when nobody fights any more
    if (F || drop.active || dying || air) {
      drop.draw(dt || (!F ? 1 / 60 : 0), ink, { low, reduced, calm: !!F && !F.result && F.enemies.some(e => !e.dummy && e.hp > 0) }); /* FINDS */ wand.step(dt, low); ink.finish(dt);
      if (!F && !air && !drop.active && !impact.deaths.active) { ink.clear(); look.clear(); }
    }
    marks.finish(); knock.update(F, !dt);
    if (F) impact.look();
    spells.draw(F, dt, events, { low, reduced, weapon: m || null, stats: options.stats, glow }); if (F || drop.active || dying || air) look.finish(); /* after the spells: they draw with it too */ glow.k = glow.k > .03 ? glow.k * Math.exp(-dt * 11) : 0; voices.update(F, dt, events, !dt); // SPELLS-1
  }
  return { pose, frame, impact, giants, mine: spells.mine, walk(W) { spells.kit.walk = W; } /* MIRROR */, warm: k => { spells.warm(); return knock.warm(k); }, /* SCREEN */ waiting: () => ink.waiting(w.look) || look.waiting(w.look) || spells.waiting(w.look) || marks.waiting(w.look), fading: e => wicks?.mine(e) ? !wicks.busy(e) : e.hp <= 0 && !giants.is(e) && impact.over(e), drop: drop.show, sound: e => music.cue(e), // GROW
   
    keep: impact.deaths.keep, get lasting() { return impact.deaths.left; }, // DEATHS: a body that is still dying stays until it is done; seconds still to go
    dispose() {
    if (extra?.body) player.pose(null, extra, 0, {});
    giants.dispose(); /* DUEL */ spells.dispose(); voices.stop(); wicks?.dispose(); // SPELLS-1
    drop.clear(); tells.rest(); impact.clear(true); knock.stop(); magic.dispose(); gear.dispose(); costume.dispose(); marks.dispose(); ink.dispose(); look.dispose(); music.update(null);
  } };
}
const UP = new T.Vector3(0, 1, 0);

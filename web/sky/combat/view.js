// The presentation reads the fixed-step state and the events collected since the previous
// picture. It never advances an attack, collision volume, movement or reward.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createDrop } from './view_drop.js';
import { magicView } from './view_magic.js';
import { bladeTrail } from './view_blade.js';
import { createPose } from './view_pose.js';
import { regalia } from './view_regalia.js';
import { armory } from './view_gear.js';
import { createInk, INK } from './view_ink.js';
import { createMarks } from './view_marks.js';
import { sound } from './view_sound.js';
import { express } from './view_beast.js';
import { clipOf, createTells } from './view_tells.js';
import { createFarewell } from './view_win.js';
import { SKILLS } from './rt_skills.js';

const { sin, cos, PI, min, max, random } = Math, TAU = PI * 2;
const V = () => new T.Vector3(), a = V(), b = V(), c = V(), d = V(), end = V(), start = V();
const to = (out, p, y = 0) => out.set(p.x, (p.y || 0) + y, p.z);
const heat = 0xff5415, ice = 0xa2e7ff, sun = 0xfff8ba;
export function createCombatView({ w, you, audio, beast = () => null, floor = (x, z, y) => y }) {
  const ink = createInk(w.scene, w.camera), marks = createMarks(w.scene, floor);
  const player = createPose(), gear = armory(you), music = sound(audio), costume = regalia(w, you, beast);
  const drop = createDrop(w.scene, music), magic = magicView(w.scene, you, ink);
  const muzzle = V();
  const trail = bladeTrail(ink), tells = createTells(ink, music, floor), farewell = createFarewell(ink);
  const flashes = Array.from({ length: 48 }, () => ({ time: 0, event: null }));
  let age = 0, prev = null, next = 0, extra, low, reduced;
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
    const body = e && e !== prev.player ? beast(e)?.body : null;
    const i = body?.form.rig.by.chest ?? body?.form.rig.by.hips;
    if (i == null || !e.id || e.boss === 'sovereign') return to(v, e, height(e));
    return body.mesh.localToWorld(v.fromArray(body.move.gp, i * 3));
  }
  function spark(e, life) {
    const f = flashes[next++ % flashes.length];
    f.event = e; f.time = f.duration = life;
    if (e.type === 'hit' && e.from) f.yaw = Math.atan2(e.x - e.from.x, e.z - e.from.z);
  }
  function cue(e) {
    music.cue(e);
    const enemy = e.to && e.to !== prev.player ? beast(e.to) : null;
    const col = INK[e.element] || sun;
    if (enemy) torso(a, e.to); else to(a, e, height(e.to));
    switch (e.type) {
      case 'hit':
        if (enemy) {
          enemy.do('hit');
          // Keep the creature's colour and facial details through a combo.
          enemy.flash = reduced ? .18 : e.heavy ? .68 : .43;
        }
        if (e.combo) {
          player.hit();
          // Skating sparks follow the cutting edge. The finisher digs down
          // and sends two shorter fans out to either side of the impact.
          const yaw = e.from ? Math.atan2(e.x - e.from.x, e.z - e.from.z) : prev.player.yaw;
          const side = e.combo === 2 ? -1 : 1;
          for (let i = 0; i < (reduced ? 1 : low ? 4 : 7); i++) {
            const z = yaw + (e.heavy && i % 2 ? -1 : side) * (1.18 + .77 * random());
            const speed = 3.2 + random() * (e.heavy ? 6.2 : 3.6);
            d.set(sin(z) * speed, (e.heavy ? 1.7 : -side * .97) + random() * 1.6, cos(z) * speed);
            ink.speck(a, d, i % 3 ? col : 0xfffce5, .12 + .12 * random(), i % 3 ? .041 : .073, 11);
          }
        }
        ink.burst(a, col, reduced ? 3 : e.heavy ? 12 : 6, e.heavy ? 1.36 : .81);
        spark(e, .134);
        break;
      case 'hurt': player.hurt(); ink.burst(a, 0xff613a, 12); break;
      case 'swing': if (e.echo) spark(e, .213); break;
      case 'splash':
        ink.burst(a, INK.water, e.lead ? 24 : 17, e.lead ? 1.3 : 1);
        if (e.lead) spark(e, .4); // through the crescent: now lightning runs
        break;
      case 'pour': tells.pour(e, beast(e.from)); break;
      case 'dash': ink.burst(to(a, e, .12), 0xe9c69a, 10, 1.1, 5); break;
      case 'stagger': ink.burst(a, sun); break;
      case 'death': enemy?.do('faint'); ink.burst(a, col, 27, 1.32, 4); spark(e, .58); break;
      case 'cast': case 'reaction': case 'phase': ink.burst(a, col, 13, .77, 2); spark(e, .33); break;
      case 'shield': case 'heal': case 'perfect': case 'protected': ink.burst(a, ice, 16, .94, 1); spark(e, .41); break;
      case 'arc':
        if (e.element === 'lightning') {
          ink.burst(a, 0xcbf9ff, 11, 1.14, 2);
          if (!e.combo && e.from === prev.player && you.bones) ink.burst(you.bones.hand_l.getWorldPosition(a), ice, 6, .59, 2);
        }
        spark(e, e.combo ? .136 : .213);
        break;
      case 'impact':
        ink.burst(to(a, e, .09), col, 12);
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
    const e = f.event, k = f.time / f.duration, u = 1 - k, col = INK[e.element] || sun;
    magic.strike(e, age, k);
    switch (e.type) {
      case 'arc':
        if (e.combo && you.bones) start.copy(muzzle);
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
        ink.bolt(start, end, age, col, .81 + .19 * k, reduced ? .98 : 1.29);
        if (e.element === 'lightning') {
          if (e.from === prev.player) corona(start, k, reduced ? .31 : .66);
          corona(end, k, reduced ? .47 : 1.08);
        }
        break;
      case 'hit': {
        const s = (e.heavy ? 1.15 : .64) * (reduced ? .31 : 1);
        to(c, e, height(e.to));
        if (e.combo && e.from && !reduced) {
          // A short bright cut on the contacted surface. Contract from the
          // back edge so the mark reads in the direction of the stroke.
          const yaw = f.yaw;
          c.x -= sin(yaw) * .32; c.z -= cos(yaw) * .32;
          const sign = e.combo === 2 ? -1 : 1;
          const across = e.heavy ? .31 : sign * .85;
          d.set(cos(yaw) * across, e.heavy ? -1.32 : sign * -.41, -sin(yaw) * across);
          a.copy(c).addScaledVector(d, 1 - 1.85 * k);
          b.copy(c).addScaledVector(d, 1 + .26 * u);
          ink.stroke(a, b, k * .23, col, .62 * k, .015);
          ink.stroke(a, b, k * .09, 0xfffff4, k, .04);
          if (e.heavy) ink.loop(e, .083, .32 + 1.26 * (1 - k*k), .031 + k * .087, col, .7 * k, yaw - 1.8, 3.6);
        }
        for (let i = 0; i < 5; i++) {
          const angle = i * TAU / 5 + .21;
          a.set(sin(angle), cos(angle), cos(2 * angle)).multiplyScalar(s * (.23 + u)).add(c);
          ink.stroke(c, a, .115 * k, col, k, .01);
        }
        if (e.element === 'lightning' && [3, 5, 36, 37].includes(e.skill)) ink.bolt(a.copy(c).addScaledVector(UP, 7), c, age, col, k);
        break;
      }
      case 'impact':
        if (e.shape) {
          const s = e.shape;
          marks.paint(s, age, 3, col, u);
          if (s.kind === 'lane') {
            to(start, s, .57); end.set(start.x + sin(s.yaw) * s.range, start.y, start.z + cos(s.yaw) * s.range);
            if (s.move === 'beam' || s.move === 'bolt') ink.bolt(start, end, age, col, k, 1.75);
            else ink.stroke(start, end, .18, col, k);
          }
          if (s.kind === 'cone') breathe(s, col, k);
        }
        break;
      default:
        ink.loop(e, e.type === 'shield' ? .92 : .16 + u * .35, .39 + u * 1.48, .055 + .23 * u, col, .96 * k);
        break;
    }
    if ((f.time -= dt) <= 0) f.event = null;
  }

  function breathe(s, col, k) {
    const count = low ? 5 : 10;
    for (let i = 0; i < count; i++) {
      const t = (age * 3.2 + i * .618) % 1;
      const theta = s.yaw + s.angle * (.5 - i / (count - 1)), r = s.range * (.14 + t * .86);
      a.set(s.x + r * sin(theta), s.y + .97 + sin(t * PI) * .19, s.z + r * cos(theta));
      b.set(s.x + .55 * r * sin(theta), s.y + .88, s.z + .55 * r * cos(theta));
      ink.stroke(b, a, .14 + t * .37, col, .76 * (1 - t) * k, .24);
      if (i % 3 === 0) ink.speck(a, d.set(sin(theta), 2.4, cos(theta)), 0xffb028, .31, .12);
    }
  }
  function ranged(F, m, family) {
    const A = F.hero.action, shooting = A?.kind === 'swing';
    m.updateWorldMatrix(true, false);
    muzzle.set(0, family === 'staff' ? 1.02 : 0, 0).applyMatrix4(m.matrixWorld);
    if (family === 'bow') {
      if (m.parent !== you.bones.hand_r) return;
      c.set(0, 0, -.19).applyMatrix4(m.matrixWorld);
      if (shooting) {
        you.bones.hand_l.getWorldPosition(d);
        const draw = min(1, A.t / A.contact * 1.51) * max(0, 1 - (A.t - A.contact) / .037);
        c.lerp(d, min(1, draw));
        if (A.t < A.contact) {
          b.copy(muzzle).lerp(c, -.41);
          ink.stroke(c, b, .033, 0xfff5ac);
          ink.stroke(muzzle, b, .089, 0xf9fcff, 1, .02);
        }
      }
      for (let side = -1; side <= 1; side += 2) {
        a.set(0, .71 * side, -.19).applyMatrix4(m.matrixWorld);
        ink.stroke(a, c, .014, 0xffecb5);
      }
    } else if (shooting) {
      const hue = family === 'staff' ? ice : INK.shadow;
      ink.loop(muzzle, .02, .25, .099, hue, 1, age * 10, 4.85, .09);
      ink.loop(muzzle, .02, .31, .068, sun, .86, -age * 9, 3.61, -.08);
    }
  }
  function sword(F, m, stats) {
    const H = F.hero, fire = H.fire > 0 || stats?.perk === 'infernal';
    m.updateWorldMatrix(true, false);
    const len = m.userData.length;
    a.set(0, .13, 0).applyMatrix4(m.matrixWorld);
    b.set(0, len, 0).applyMatrix4(m.matrixWorld);
    if (fire) {
      ink.stroke(a, b, .16 + .038 * sin(age * 20), heat, .72);
      ink.stroke(a, b, .05, sun);
      ink.speck(c.lerpVectors(a, b, random()), d.set(random() - .5, 1.63, random() - .5), 0xffb827, .32, .114);
    }
    trail.draw(a, b, you.root.position, H, age, fire, reduced);
  }
  function courier(F, m, options) {
    const h = F.hero, p = F.player, A = h.action;
    const family = options.stats?.family;
    if (m && (family === 'staff' || family === 'book' || family === 'bow')) ranged(F, m, family);
    else if (m) sword(F, m, options.stats);
    if (h.hover || h.dodge > 0 || h.overcharge) {
      const col = h.overcharge ? INK.lightning : INK.wind;
      ink.loop(p, .16, .68, .18, col, .78, age * 6, 4.77, .05);
      ink.loop(p, .29, .72, .071, 0xe7fff9, .88, -age * 4, 3.72, .17);
      if (h.hover) {
        const ground = floor(p.x, p.z, p.y);
        if (Number.isFinite(ground)) ink.loop(p, ground - p.y + .11, .65, .25, INK.wind, .98);
      }
    }
    if (h.dodge) {
      for (let j = 0; j < 5; j++) {
        const u = (age * 8 + j * .236) % 1;
        a.set(p.x + sin(j * 7) * .47, p.y + .11 + j * .217, p.z + cos(j * 7) * .47);
        b.set(a.x - sin(h.direction ?? p.yaw) * 1.53, a.y + .06, a.z - cos(h.direction ?? p.yaw) * 1.53);
        ink.stroke(a, b, .11 * (1 - u), j % 2 ? ice : 0xffffff, .83, 0);
      }
    }
    if (A?.skill) {
      const col = INK[SKILLS[A.skill]?.element] || sun;
      if (you.bones) you.bones.hand_l.getWorldPosition(a); else to(a, p, 1);
      ink.loop(a, .04, .173, .073, col, 1, age * 10, 4.5, .091);
      if (A.skill === 6 && A.kind === 'channel') breathe(F.preview(6, A.yaw), col, 1);
      if (A.skill === 1 || A.skill === 27) {
        b.set(a.x + .17 * sin(age * 11), a.y + .21, a.z + .13 * cos(age * 15));
        ink.bolt(a, b, age, col, .91, .35);
      }
    }
  }
  function creature(F, e, dt) {
    const B = beast(e);
    if (!B || !e.hp) return;
    express(B, e, F.warnings.find(s => s.source === e), dt, clipOf(B, e));
    tells.show(B, e, low);
    if (F.target === e) {
      const color = 0xffef93, r = max(.56, min(2, (B.r || .5) * 1.26));
      for (let i = 0; i < 3; i++) ink.loop(e, .091, r, .113, color, 1, i * TAU / 3 + age * .51, 1.66);
    }
    if (e.wet || e.burn || e.shock) {
      const u = age * 5 + e.x;
      a.set(e.x + sin(u) * .34, e.y + height(e), e.z + cos(u) * .34);
      ink.speck(a, b.set(0, e.burn ? 1.72 : -1.22, 0), e.burn ? heat : e.shock ? ice : INK.water, .32, .076);
    }
    if (e.stun) ink.loop(e, height(e) * 1.83, .4, .116, sun, .89, age * 5, 4.61, .082);
  }
  function frame(F, dt, events = [], options = {}) {
    if (!dt && F === prev && !events.length && !drop.active) { music.update(F, true); return; }
    age += dt; low = !!options.low; reduced = !!options.reduced;
    const m = you.bones && gear.update(F, options, age);
    music.update(F, !dt); costume.show(F, age, options.stats);
    if (prev !== F) {
      for (const f of flashes) f.event = null;
      trail.reset(); tells.clear(); ink.clear(); prev = F;
    }
    marks.start();
    if (F || drop.active) ink.start(low);
    magic.show(F, age, dt, events, low, reduced);
    if (F) {
      for (const e of events) cue(e);
      for (const s of F.warnings) marks.paint(s, age);
      for (const s of F.fields) if (s.range > .35) marks.paint(s, age, 2, INK[s.element] || ice);
      if (options.aim && !(F.hero.action?.kind === 'channel' && F.hero.action.pulses)) marks.paint(options.aim, age, 1, 0x1af1dd);
      courier(F, m, options);
      for (const e of F.enemies) creature(F, e, dt);
      for (const f of flashes) after(f, dt);
      tells.draw(dt);
      farewell.draw(F, dt, { low, reduced, height, chest: to(end, F.player, .96) });
    }
    if (F || drop.active) {
      drop.draw(dt || (!F ? 1 / 60 : 0), ink); ink.finish(dt);
      if (!F && !drop.active) ink.clear();
    }
    marks.finish();
  }
  return { pose, frame, drop: drop.show, dispose() {
    if (extra?.body) player.pose(null, extra, 0, {});
    drop.clear(); magic.dispose(); gear.dispose(); costume.dispose(); marks.dispose(); ink.dispose(); music.update(null);
  } };
}
const UP = new T.Vector3(0, 1, 0);

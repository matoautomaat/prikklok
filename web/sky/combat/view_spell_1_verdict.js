// 37 Vorstenvonnis: arms to the sky, a tide of old wave patterns runs out over the floor as far as it will reach; a thin line
// waits above everybody it has chosen; then one narrow shaft of light comes down on each of them, all in the same beat.
import { noise, smooth, clamp, mix } from './spell_kit.js';
const { sin, cos, min, max, PI, random } = Math, TAU = PI * 2, DEEP = 0x3f8fe8, PALE = 0x9fdcff, WHITE = 0xffffff, HIGH = 9;
export default kit => {
  const { V } = kit, a = V(), b = V(), c = V(), d = V(); let cast = null; const shafts = [];
  function tide(o, k, grown) { // rings of waves, one behind the other; each runs a little outwards all the time
    const gap = .95, rows = Math.ceil(o.r / gap);
    for (let i = 0; i < rows; i++) {
      const base = (i + .55 + (o.t * .55) % 1) * gap, r = min(o.r, base); if (r > grown * o.r + .1 || r < .5) continue; const edge = r > o.r - gap * .8, front = clamp(1 - (grown * o.r - r) / 1.4), fade = clamp((r - .5) / .6) * clamp((o.r + .02 - base + gap * .2) / .5);
      kit.style(DEEP, front > .3 ? WHITE : PALE, k * fade * (.62 + .4 * front + (edge ? .2 : 0) + .16 * sin(o.t * 6 - r * 1.6)), .2).hoop('scallop', o.x, o.y, o.z, max(.05, r - .62), r, { h0: .05, h1: .06, times: max(4, Math.round(r * TAU / .92)), from: (i % 2) * .5 / max(4, Math.round(r * TAU / .92)) * TAU, fine: kit.low ? .5 : .9 });
    }
    kit.style(PALE, WHITE, k * smooth((grown - .8) / .2) * (.7 + .2 * sin(o.t * 8)), .35).hoop('line', o.x, o.y, o.z, o.r - .1, o.r + .1, { times: 1, fine: .8 }); // so far, for everybody to see
  }
  return {
    ids: [37],
    event(ev) {
      if (ev.stage === 'wind') cast = { t: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.reach, rank: ev.rank, on: true, off: 0, marked: [] };
      if (!cast) return;
      if (ev.stage === 'pulse') cast.marked = ev.targets.map(kit.byId).filter(Boolean);
      if (ev.stage === 'peak') { cast.marked = []; cast.hit = 0;
        for (const id of ev.targets) { const e = kit.byId(id); if (!e) continue; const y = kit.ground(e.x, e.z, e.y || 0); shafts.push({ e, t: 0, x: e.x, y, z: e.z, w: .8 + kit.broad(e) * .7 + ev.rank * .07, rank: ev.rank }); a.set(e.x, y + .1, e.z);
          for (let i = 0; i < (kit.low ? 7 : 16); i++) { const h = random() * TAU, v = 1.6 + random() * 2.4; kit.fly({ at: a, v: b.set(sin(h) * v, 2 + random() * 3.4, cos(h) * v), life: .45 + random() * .3, size: .07, edge: DEEP, core: WHITE, add: .4, g: 9, long: .045 }); }
          for (let i = 0; i < 5; i++) { const h = i / 5 * TAU; kit.fly({ cell: 'puff', at: a, v: b.set(sin(h) * 2.2, .4, cos(h) * 2.2), life: .5, size: .3, to: .85, drag: 3, edge: PALE, core: WHITE, alpha: .5, add: .1, cut: .6 }); } } }
      if (ev.stage === 'end' || ev.stage === 'break') cast.on = false;
    },
    step(F, dt, H) {
      if (cast) {
        const o = cast; o.t += dt; if (!o.on) o.off += dt / .3; if (o.hit !== undefined) o.hit += dt; const k = max(0, 1 - o.off) * smooth(o.t / .12) * (o.hit === undefined ? 1 : max(0, 1 - o.hit / .4)); if (k <= 0 && (!o.on || o.hit > .5)) cast = null;
        const up = smooth(o.t / 1); if (k > 0) {
          kit.style(DEEP, PALE, (.16 + .5 * up) * k, .35).flat('glow', o.x, o.y, o.z, 1.2 + o.r * .75 * up); tide(o, k, min(1, o.t / .95));
          a.set(o.x, o.y + .1, o.z); a.addScaledVector(kit.back, .5); kit.light(0x8fd0ff, (.35 + .9 * up) * k, a);
          if (o.on && o.hit === undefined) for (const s of ['l', 'r']) { kit.palm(a, s); kit.style(DEEP, PALE, .75 * up, .55).board('glow', a, .2 + .5 * up); kit.style(PALE, WHITE, up, .4).board('star', a, .1 + .32 * up, undefined, o.t * (s === 'l' ? 3 : -3)); if (random() < dt * 30) kit.fly({ at: a, v: b.set((random() - .5) * .3, 1.2 + random(), (random() - .5) * .3), life: .5, size: .045, edge: DEEP, core: WHITE, add: .4 }); }
          if (o.on && o.hit === undefined && random() < dt * (kit.low ? 14 : 34) * up) { const h = random() * TAU, r = random() * o.r * up; a.set(o.x + sin(h) * r, o.y + .1, o.z + cos(h) * r); kit.fly({ at: a, v: b.set(0, .8 + random() * 1.2, 0), life: .7, size: .05, edge: DEEP, core: WHITE, add: .4, long: .1 }); }
          const w = clamp((o.t - 1) / .2); for (const e of o.marked) { // the waiting line: it comes down from the sky and sharpens
            a.set(e.x, (e.y || 0) + kit.tall(e) + .3 + (1 - w) * 3, e.z); b.set(e.x, (e.y || 0) + HIGH, e.z); kit.style(PALE, WHITE, .35 + .6 * w, .4).beam('line', a, b, .1 - .05 * w, .16 - .08 * w, 0, 1, 1, .15); kit.style(DEEP, WHITE, w, .4).board('star', a, .3 * w); kit.style(DEEP, PALE, .5 * w, .4).flat('glow', e.x, e.y || 0, e.z, .8);
          }
          if (o.rank > 3 && o.hit !== undefined) { const u = min(1, o.hit / .1), v = 1 - smooth((o.hit - .08) / .3); kit.style(DEEP, WHITE, v, .4).hoop('wave', o.x, o.y, o.z, o.r * .62 * u, o.r * .62 * u + .5, { h0: .05, h1: .55 * v, times: 9 }); } // all shafts become one ring
        }
      }
      for (let i = shafts.length - 1; i >= 0; i--) {
        const o = shafts[i]; o.t += dt; const t = o.t, u = t / .5; if (u >= 1) { shafts.splice(i, 1); continue; } const down = min(1, t / .034), white = t < .1 ? 1 : 1 - smooth((t - .1) / .4), w = o.w * (t < .1 ? 1 : .35 + .65 * white), y = mix(HIGH, 0, down);
        a.set(o.x, o.y + y, o.z); b.set(o.x + .25, o.y + HIGH + 1.5, o.z - .15); // foot, far end
        kit.style(DEEP, 0x6fb8ff, .85 * white, .25).beam('shaft', b, a, w * 1.5, w * 2.5); kit.style(PALE, WHITE, .95 * white, .3, .25 * (1 - white)).beam('shaft', b, a, w * .8, w * 1.25); if (t < .16) kit.style(WHITE, WHITE, 1 - t / .16, .3).beam('line', b, a, w * .5, w * .75);
        if (down >= 1) { kit.style(DEEP, WHITE, .85 * white, .45).flat('glow', o.x, o.y, o.z, w * 1.9); kit.style(PALE, WHITE, white, .4).flat('dot', o.x, o.y, o.z, w * .95); a.set(o.x, o.y - .02, o.z); kit.style(PALE, WHITE, white, .3, (1 - white) * .6).stand('spray', a, w * 2.6, w * (1.1 + u)); const r = w * (.6 + 1.5 * (1 - (1 - min(1, t / .3)) ** 2)); kit.style(PALE, WHITE, white * .9, .35).hoop('wave', o.x, o.y, o.z, max(.05, r - .45), r, { h0: .05, h1: .16, times: 3 }); }
        kit.tint(o.e, 0xe6f7ff, t < .07 ? .8 : .45 * white); if (cast) kit.light(0xbfe8ff, 1.3 * white, a.set(o.x, o.y + 1.5, o.z));
      }
    },
    clear() { cast = null; shafts.length = 0; },
  };
};

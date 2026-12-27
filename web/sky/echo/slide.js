// WOLKENTUIN: a slide is there to slide down. On every floor with surf 'slide' (the ice slide of the palace, the way down from the bell tower and
// the hole through its rock, the two water slides in the mountain) you sit down by yourself, pick up speed, and stay down until you have glided out.
//   const S = createSlide(C, { start })     start(p): you just sat down (a sound)
//   S.before(p, I, { ride, off })           before every step of the rules: p the runner, I what the hands ask. ride: on an animal; off: a fight, a scene
//   S.after(p)                               and after it: over a kink in the slide you stay on it
//   S.on: on a slide · S.view, S.tip: the lens a little further off and lower (camera.js), or null and 0
// The stick bends you a little aside, leans you forward or back; you never run, and never come up. Jump gets you off, as out of every slide.
// Only for the page: sim.js is also played by the service and in the races, and stays as it is. So here only the speed and the hands are set;
// the pose, the low body, the dust, the scraping and the wind already come from p.slide and from how fast you go, also for who sees you from afar.
import { DT, P, floorAt } from '../sim.js';
import { SHAPE } from '../camera.js';

export const RIDE = { top: 9, steep: 7, most: 14, aside: 4.2, least: 5, bend: 8.5, out: 0.6, run: 0.4 }; // m/s; out, run: seconds you glide on, and then still run
const { min, max, abs, hypot } = Math, clamp = (x, a, b) => max(a, min(b, x)), slides = s => !!s && !s.gone && s.surf === 'slide';

// The way down over this floor: [x, z] of length 1. On a flat piece between two slides: to the middle of the next one, and along it.
export function wayDown(C, s, p) {
  if (s.kind === 'ramp') { const k = s.y1 > s.y0 ? -1 : 1; return [s.ux * k, s.uz * k]; }
  for (const r of C.near(p.x, p.z)) { if (!slides(r) || r === s || r.kind !== 'ramp' || max(r.y0, r.y1) < s.cy - .6 || max(r.y0, r.y1) > s.cy + .6) continue; const [x, z] = wayDown(C, r, p), a = (p.x - r.cx) * -z + (p.z - r.cz) * x, u = x + z * a * .9, v = z - x * a * .9, l = hypot(u, v); return [u / l, v / l]; }
  return null;
}

export function createSlide(C, { start = () => {} } = {}) {
  const S = { on: false, out: 0, air: 0, sl: 0, view: null, tip: 0 }; let shown = 0, turned = false, steep = 0, hands = null, hx = 0, hz = 0, hs = false;
  const stop = p => { S.on = false; S.out = S.air = S.sl = 0; if (p) p.chute = false; };
  // the hands go where you go already, so the rules neither push nor brake
  const along = (p, I, v, x, z) => { I.x = x; I.z = z; I.runScale = max(.05, v / P.RUN); I.slide = false; };
  function go(p, I, s, ride) {
    const sl = s.kind === 'ramp' ? abs(s.y1 - s.y0) / (2 * s.lhz) : 0, d = wayDown(C, s, p) || (hypot(p.vx, p.vz) > .5 ? [p.vx / hypot(p.vx, p.vz), p.vz / hypot(p.vx, p.vz)] : [Math.sin(p.yaw), Math.cos(p.yaw)]);
    const f = clamp(I.x * d[0] + I.z * d[1], -1, 1), a = clamp(I.x * -d[1] + I.z * d[0], -1, 1); S.sl = sl || S.sl * .97; let v = p.vx * d[0] + p.vz * d[1], w = p.vx * -d[1] + p.vz * d[0];
    if (sl) { // sim.js itself pulls you down by 26 times the slope: what is added here makes it one calm rise to the highest speed
      const top = min(RIDE.most, RIDE.top + RIDE.steep * sl) * (1 + .12 * f), pull = v < 0 ? 22 : v < top ? RIDE.least + 9 * sl : -4; v = v < top && v + pull * DT > top ? top : v + pull * DT; w += clamp(a * RIDE.aside - w, -16 * DT, 16 * DT);
    } else { const sp = hypot(v, w), all = max(RIDE.least, sp - (sp > RIDE.bend ? 13 : .8) * DT), k = 1 - Math.exp(-13 * DT); /* a bend: a little slower, or you would go straight on over its rail */ v += (all - v) * k; w -= w * k; const l = hypot(v, w) || 1; v *= all / l; w *= all / l; }
    const x = d[0] * v - d[1] * w, z = d[1] * v + d[0] * w, l = hypot(x, z); along(p, I, l, l > .05 ? x / l : d[0], l > .05 ? z / l : d[1]);
    p.vx = x + (sl ? d[0] * -26 * sl * DT : 0); p.vz = z + (sl ? d[1] * -26 * sl * DT : 0); if (sl) I.runScale = max(.05, hypot(p.vx, p.vz) / P.RUN); if (sl && hypot(p.vx, p.vz) > .05) { const q = hypot(p.vx, p.vz); I.x = p.vx / q; I.z = p.vz / q; }
    p.act = 0; if (!ride) p.slide = max(p.slide || 0, .3); // an animal keeps its feet under it and slides on them (ride_move.js)
  }
  const deep = (p, t) => p.y - floorAt(C, p.x + p.vx * t, p.z + p.vz * t, p.y + .4); // how far down it is, where you will be
  return Object.assign(S, {
    before(p, I, { ride = false, off = false } = {}) {
      if (off || p.dead > 0 || p.stun > 0 || p.vine || p.rail) { if (S.on || S.out) stop(p); return; }
      hands = I; hx = I.x; hz = I.z; hs = I.slide;
      const g = p.ground, v = hypot(p.vx, p.vz);
      if (slides(g)) { if (!S.on) { S.on = true; if (!ride) start(p); } S.air = S.out = 0; go(p, I, g, ride); }
      else if (S.on && !g) { // over a gap or off the end: on through the air as you came. Whoever jumps is off it
        if (p.jumps > 0 || (S.air += DT) > 1.5) stop(p); else if (v > 1 && !I.jump && deep(p, .45) < 9) along(p, I, v, p.vx / v, p.vz / v); // over nothing the rules let you slow down, so you come down close by
      } else if (S.on) { S.on = false; S.air = 0; S.out = RIDE.out + RIDE.run; }
      if (S.out > 0 && !S.on) { // you glide out, and stand up in a run
        S.out -= DT; const low = S.out > RIDE.run, ask = hypot(I.x, I.z), back = ask > .2 && v > .1 && (I.x * p.vx + I.z * p.vz) / (ask * v) < -.2;
        if (g && v > 4 && deep(p, .4) > 3) { S.out = 0; p.slide = 0; } /* not over the edge: up on your feet at once */ else if (!g || v < 2 || !low && ask > .2) S.out = 0; else { if (low && !ride) p.slide = max(p.slide || 0, .1); if (low && back || ask <= .2) { I.x = p.vx / v; I.z = p.vz / v; } if (low) I.slide = false; }
      }
      p.chute = S.on || S.out > RIDE.run;
    },
    after(p) {
      if (hands) { hands.x = hx; hands.z = hz; hands.slide = hs; hands = null; } // the hands are yours again: on a slow phone two steps go by in one picture
      if (!S.on || p.ground || p.jumps > 0 || p.dead > 0 || p.vy > 0) return;
      for (const s of C.near(p.x, p.z)) { if (!slides(s)) continue; let y = s.cy; if (s.kind === 'ramp') { const k = ((p.x - s.cx) * s.ux + (p.z - s.cz) * s.uz) / s.lhz; if (abs(k) > 1.02 || abs((p.x - s.cx) * s.uz - (p.z - s.cz) * s.ux) > s.lhx) continue; y = (s.y0 + s.y1) / 2 + (s.y1 - s.y0) / 2 * clamp(k, -1, 1); } else if (abs(p.x - s.cx) > s.hx || abs(p.z - s.cz) > s.hz) continue; if (p.y >= y - .1 && p.y < y + .8) { p.y = y; p.vy = 0; p.ground = s; p.air = 0; return; } }
    },
    // once a picture
    lens(cam, aspect, dt, p) {
      shown = clamp(shown + (S.on || S.out > 0 ? dt / .35 : -dt / .7), 0, 1); const k = shown * (1 - clamp((cam.indoors || 0) * 2, 0, 1));
      S.view = k > .02 ? { dist: (aspect < .85 ? SHAPE.tall : SHAPE.wide).dist * cam.zoom + .9 + 1.3 * k, room: 1.5 } : null; /* room: it goes down as fast as you do */ if (S.on) turned = cam.round = true; else if (turned) turned = cam.round = false; /* in a bend it comes round behind you soon */ if (S.on || !k) steep = S.on ? S.sl : 0; S.tip = k * clamp(cam.pitch + .36 - Math.atan(steep) - .12, -.75, .07); /* a little lower, but on a steep one above it: never with the lens under the slide (.36: how far it already looks after you when you go down) */
      if (S.on && k && !(cam.hands > 0) && hypot(p.vx, p.vz) > 3) { const d = Math.atan2(p.vx, p.vz) - cam.yaw; cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-1.5 * k * dt)); } // or it looks at the slide's outside after the last bend, with you behind it
    },
    stop,
  });
}

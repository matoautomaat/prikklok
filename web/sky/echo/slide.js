// WOLKENTUIN: a slide is there to slide down. On every floor with surf 'slide' (the ice slide of the palace, the way down from the bell tower and
// the hole through its rock, the two water slides in the mountain) you sit down by yourself, pick up speed, and stay down until you have glided out.
//   const S = createSlide(C, { start })     start(p): you just sat down (a sound)
//   S.before(p, I, { ride, off })           before every step of the rules: p the runner, I what the hands ask. ride: on an animal; off: a fight, a scene; wide: somebody in your arms: you keep to the middle, or a skirt goes through the rail
//   S.after(p)                               and after it: over a kink in the slide you stay on it
//   S.frame(camera, at, dt)                  after the lens is placed: it nods so far that you see all of yourself
//   S.on: on a slide · S.view, S.tip: the lens a little further off and lower (camera.js), or null and 0
// The stick bends you a little aside, leans you forward or back; you never run, and never come up. Jump gets you off, as out of every slide.
// Only for the page: sim.js is also played by the service and in the races, and stays as it is. So here only the speed and the hands are set;
// the pose, the low body, the dust, the scraping and the wind already come from p.slide and from how fast you go, also for who sees you from afar.
import { DT, P, floorAt } from '../sim.js';
import { SHAPE } from '../camera.js';
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

const { atan2, tan, PI } = Math, LOW = .17, CLIP = 2; // how much of the picture stays free below your body
export const RIDE = { top: 9, steep: 7, most: 14, aside: 4.2, least: 5, bend: 8.5, out: 0.6, run: 0.4 }; // m/s; out, run: seconds you glide on, and then still run
const { min, max, abs, hypot } = Math, clamp = (x, a, b) => max(a, min(b, x)), slides = s => !!s && !s.gone && s.surf === 'slide';

// The way down over this floor: [x, z] of length 1. On a flat piece between two slides: to the middle of the next one, and along it.
export function wayDown(C, s, p) {
  if (s.kind === 'ramp') { const k = s.y1 > s.y0 ? -1 : 1; return [s.ux * k, s.uz * k]; }
  for (const r of C.near(p.x, p.z)) { if (!slides(r) || r === s || r.kind !== 'ramp' || max(r.y0, r.y1) < s.cy - .6 || max(r.y0, r.y1) > s.cy + .6) continue; const [x, z] = wayDown(C, r, p), a = (p.x - r.cx) * -z + (p.z - r.cz) * x, u = x + z * a * .9, v = z - x * a * .9, l = hypot(u, v); return [u / l, v / l]; }
  return null;
}

export function createSlide(C, { start = () => {}, wet = false } = {}) { // wet: the slides of this land are streams, so drops fly up and no dust (fx.js: spray)
  if (wet) for (const s of C.solids || []) if (slides(s)) s.spray ??= 'water';
  const S = { on: false, out: 0, air: 0, sl: 0, view: null, tip: 0 }; let shown = 0, turned = false, steep = 0, hands = null, hx = 0, hz = 0, hs = false, nod = 0, lift = 0; const look = new Vector3(); let clip = 0, p_ = null;
  const stop = p => { S.on = false; S.out = S.air = S.sl = 0; if (p) p.chute = false; };
  // the hands go where you go already, so the rules neither push nor brake
  const along = (p, I, v, x, z) => { I.x = x; I.z = z; I.runScale = max(.05, v / P.RUN); I.slide = false; };
  function go(p, I, s, ride, wide) {
    const sl = s.kind === 'ramp' ? abs(s.y1 - s.y0) / (2 * s.lhz) : 0, d = wayDown(C, s, p) || (hypot(p.vx, p.vz) > .5 ? [p.vx / hypot(p.vx, p.vz), p.vz / hypot(p.vx, p.vz)] : [Math.sin(p.yaw), Math.cos(p.yaw)]);
    const f = clamp(I.x * d[0] + I.z * d[1], -1, 1), a = clamp(I.x * -d[1] + I.z * d[0], -1, 1); S.sl = sl || S.sl * .97; let v = p.vx * d[0] + p.vz * d[1], w = p.vx * -d[1] + p.vz * d[0];
    if (sl) { // sim.js itself pulls you down by 26 times the slope: what is added here makes it one calm rise to the highest speed
      const top = min(RIDE.most, RIDE.top + RIDE.steep * sl) * (1 + .12 * f), pull = v < 0 ? 22 : v < top ? RIDE.least + 9 * sl : -4; v = v < top && v + pull * DT > top ? top : v + pull * DT; const mid = wide ? clamp(((p.x - s.cx) * d[1] - (p.z - s.cz) * d[0]) * 4, -5, 5) : 0; w += clamp(a * RIDE.aside * (wide ? .3 : 1) + mid - w, -(wide ? 30 : 16) * DT, (wide ? 30 : 16) * DT);
    } else { const sp = hypot(v, w), all = max(RIDE.least, sp - (sp > RIDE.bend ? 13 : .8) * DT), k = 1 - Math.exp(-13 * DT); /* a bend: a little slower, or you would go straight on over its rail */ v += (all - v) * k; w -= w * k; const l = hypot(v, w) || 1; v *= all / l; w *= all / l; }
    const x = d[0] * v - d[1] * w, z = d[1] * v + d[0] * w, l = hypot(x, z); along(p, I, l, l > .05 ? x / l : d[0], l > .05 ? z / l : d[1]);
    p.vx = x + (sl ? d[0] * -26 * sl * DT : 0); p.vz = z + (sl ? d[1] * -26 * sl * DT : 0); if (sl) I.runScale = max(.05, hypot(p.vx, p.vz) / P.RUN); if (sl && hypot(p.vx, p.vz) > .05) { const q = hypot(p.vx, p.vz); I.x = p.vx / q; I.z = p.vz / q; }
    p.act = 0; if (!ride) p.slide = max(p.slide || 0, .3); // an animal keeps its feet under it and slides on them (ride_move.js)
  }
  const deep = (p, t) => p.y - floorAt(C, p.x + p.vx * t, p.z + p.vz * t, p.y + .4); // how far down it is, where you will be
  const onward = (p, g, t) => { const x = p.x + p.vx * t, z = p.z + p.vz * t; return g.kind === 'land' && !!g.top && (!g.sd || g.sd(x, z, p.y) < 0) && g.top(x, z) > p.y - 3; }; // the land you stand on goes on there, also up a hill: then it is no edge
  // the slide you are on or just above; floor: how high it is there
  let floor = 0; function below(p) {
    for (const s of C.near(p.x, p.z)) { if (!slides(s)) continue; let y = s.cy; if (s.kind === 'ramp') { const k = ((p.x - s.cx) * s.ux + (p.z - s.cz) * s.uz) / s.lhz; if (abs(k) > 1.02 || abs((p.x - s.cx) * s.uz - (p.z - s.cz) * s.ux) > s.lhx) continue; y = (s.y0 + s.y1) / 2 + (s.y1 - s.y0) / 2 * clamp(k, -1, 1); } else if (abs(p.x - s.cx) > s.hx || abs(p.z - s.cz) > s.hz) continue; if (p.y >= y - .1 && p.y < y + 1) { floor = y; return s; } }
    return null;
  }
  return Object.assign(S, {
    before(p, I, { ride = false, off = false, wide = false } = {}) {
      if (off || p.dead > 0 || p.stun > 0 || p.vine || p.rail) { if (S.on || S.out) stop(p); return; }
      hands = I; hx = I.x; hz = I.z; hs = I.slide;
      let g = p.ground; const v = hypot(p.vx, p.vz); if (S.on && g && !slides(g)) { const s = below(p), d = s && wayDown(C, s, p); if (d && s.kind === 'ramp' && p.vx * d[0] + p.vz * d[1] > 2) g = s; } // rock or earth lies over the first bit of a slide: you sit already, and stay so
      if (slides(g)) { if (!S.on) { S.on = true; if (!ride) start(p); } S.air = S.out = 0; go(p, I, g, ride, wide); }
      else if (S.on && !g) { // over a gap or off the end: on through the air as you came. Whoever jumps is off it
        if (p.jumps > 0 || (S.air += DT) > 1.5) stop(p); else if (v > 1 && !I.jump && deep(p, .45) < 9) along(p, I, v, p.vx / v, p.vz / v); // over nothing the rules let you slow down, so you come down close by
      } else if (S.on) { S.on = false; S.air = 0; S.out = RIDE.out + RIDE.run; }
      if (S.out > 0 && !S.on) { // you glide out, and stand up in a run
        S.out -= DT; const low = S.out > RIDE.run, ask = hypot(I.x, I.z), back = ask > .2 && v > .1 && (I.x * p.vx + I.z * p.vz) / (ask * v) < -.2;
        if (g && v > 4 && deep(p, .4) > 3 && !onward(p, g, .4)) { S.out = 0; p.slide = 0; } /* not over the edge: up on your feet at once */ else if (!g || v < 2 || !low && ask > .2) S.out = 0; else { if (low && !ride) p.slide = max(p.slide || 0, .1); if (low && back || ask <= .2) { I.x = p.vx / v; I.z = p.vz / v; } if (low) I.slide = false; }
      }
      p.chute = S.on || S.out > RIDE.run;
    },
    after(p) {
      if (hands) { hands.x = hx; hands.z = hz; hands.slide = hs; hands = null; } // the hands are yours again: on a slow phone two steps go by in one picture
      if (!S.on || p.ground || p.jumps > 0 || p.dead > 0 || p.vy > 0) return; const s = below(p); if (!s) return;
      if (p.y < floor + .15) { p.y = floor; p.vy = 0; p.ground = s; p.air = 0; } else p.vy = min(p.vy, -hypot(p.vx, p.vz) * S.sl - 5); // softly down onto it
    },
    // once a picture
    lens(cam, aspect, dt, p) { p_ = p;
      shown = clamp(shown + (S.on || S.out > 0 ? dt / .35 : -dt / .7), 0, 1); const k = shown * (1 - clamp((cam.indoors || 0) * 2, 0, 1));
      S.view = k > .02 ? { dist: (aspect < .85 ? SHAPE.tall : SHAPE.wide).dist * cam.zoom + .4 + .7 * k, room: 1.5 } : null; /* room: it goes down as fast as you do */ if (S.on) turned = cam.round = true; else if (turned) turned = cam.round = false; /* in a bend it comes round behind you soon */ if (S.on || !k) steep = S.on ? S.sl : 0; S.tip = k * clamp(cam.pitch + .36 - Math.atan(steep) - .26, -.85, .07); /* a little lower, but on a steep one above it: never with the lens under the slide (.36: how far it already looks after you when you go down) */
      if (S.on && k && !(cam.hands > 0) && hypot(p.vx, p.vz) > 3) { // it turns before the bend does, or it looks at the slide's outside after it, with you behind its rail
        const g = slides(p.ground) ? p.ground : null, l = hypot(p.vx, p.vz); let x = p.vx / l, z = p.vz / l; if (g) for (const r of C.near(p.x + x * 4, p.z + z * 4)) { if (!slides(r) || r === g || r.cy > g.cy) continue; const [u, v] = wayDown(C, r, p) || [x, z]; if (u * x + v * z < .8) { const near = 1 - clamp((hypot(r.cx - p.x, r.cz - p.z) - (r.lhz || 0)) / (g.view ? 2 : 5), 0, 1); x += u * near * 2; z += v * near * 2; break; } }
        const d = Math.atan2(x, z) + (g?.view || 0) - cam.yaw; /* view: this piece is looked at a little from aside, and until close to the bend: something high stands on its other side */ cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-3.4 * k * dt)); }
    },
    // Down a slope the lens comes a moment behind and above you, and you hang at the lower edge of the picture, your legs under it.
    frame(camera, at, dt) {
      { // in the open the lens flies past eaves and corners: what is closer than two metres is not drawn meanwhile, or it covers you. Not in a cave: there it would open the rock
        const open = S.on && p_ && (p_.ground?.name === 'chute' || !p_.ground && clip); clip = clamp(clip + (open ? dt / .2 : -dt / .4), 0, 1); if (clip) { camera.near += (CLIP - camera.near) * clip; camera.updateProjectionMatrix(); } } // camera.js sets it back every picture
      if (!shown && !nod && !lift) return; const e = camera.position, d = max(.5, hypot(at.x - e.x, at.z - e.z)); let up = 0, turn = 0;
      if (S.on && steep) for (let i = 1; i <= 8; i++) { const u = i / 8, y = floorAt(C, at.x + (e.x - at.x) * u, at.z + (e.z - at.z) * u, at.y + d * u * steep + .5); if (y > at.y - 3) up = max(up, (y + .3 - (at.y + .15 + (e.y - at.y - .15) * u)) / u); } // the edge you went over, and the steep slide itself: the lens goes above them at once
      lift += (min(7, up) * shown - lift) * (1 - Math.exp(-(up > lift ? 16 : 4) * dt)); if (lift < .002) lift = 0; if (lift) { turn = atan2(e.y + lift - at.y, d) - atan2(e.y - at.y, d); e.y += lift; camera.rotateX(-turn); }
      const h = e.y - at.y + .1, half = camera.fov * PI / 360; camera.getWorldDirection(look);
      const feet = atan2(h, max(.5, d - .75)), mid = -Math.asin(clamp(look.y, -1, 1)), need = feet - mid - Math.atan(tan(half) * (1 - 2 * LOW)), to = need > .08 ? need : need > -.08 ? (need + .08) ** 2 / .32 : 0; // with a round corner
      nod += (min(.7, to) * shown - nod) * (1 - Math.exp(-(to > nod ? 9 : 4) * dt)); if (!shown && nod < .001) nod = 0; if (nod) camera.rotateX(-nod); if (nod || lift) camera.updateMatrixWorld();
    },
    stop,
  });
}

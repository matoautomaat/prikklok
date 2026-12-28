// WOLKENTUIN, the snow quest: the flight round her finished palace, in the game itself, after her song (also when the films were skipped). Three shots of one bar each over the last
// three bars of the song: over the water, up past the towers, and through the gate into the hall. One tap anywhere ends it. The light and the weather are those of the game.
//   const F = createFlight(K, { castle, far, song })     await F.play() -> 'end' | 'skip'     F.update(dt)   F.late() after the game moved its own lens   F.skip()   F.dispose()     F.on   F.T   F.shot
// Behind a dark curtain first: the whole palace stands and is painted before the first picture (READY s at most), so nothing appears while you look.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { END, BAR } from './cues.js';
import { H } from './places.js';
import { painted } from './curtain.js';
const { min, max } = Math, clamp = v => min(1, max(0, v)), soft = k => (k = clamp(k)) * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
export const LONG = 3 * BAR, FROM = END - LONG, READY = 7, CALM = 5, DIP = .16, OPEN = .5, CLOSE = .45, DEAF = .5; // s: the flight, where the song begins again, a phone that is still busy, the one still picture with less movement, the dark at a cut, at the start, at the end, and so long no tap counts (it was meant for the film)
// metres from the middle of the palace. e: the eye, l: what it looks at, f: the lens in degrees, view: what of the palace is drawn, ease: how it moves (0 even, 1 it begins and ends still)
const AROUND = [
  // from the shore over the water, along the long bridge (bridge_plan.js) that lies to the left
  { e: [[7, 6, 116], [9, 12, 84], [4, 15, 56]], l: [[-7, 14, 30], [-5, 17, 10], [0, 20, 0]], f: [54, 52], view: 'out', ease: .35 },
  // the whole of it, from the water to the light on the highest tower
  { e: [[-60, 11, 48], [-51, 29, 64]], l: [[0, 27, 0], [0, 29.5, 0]], f: [50, 50], view: 'out', ease: .35 },
  { e: [[0, 7, 21], [0, 7.4, 9], [0, 8, 4]], l: [[0, 8, 0], [0, 9, -7], [0, 9.5, -12]], f: [56, 66], view: 'door', ease: .6 },
];
export const SHOTS = AROUND.map(s => ({ ...s, e: s.e.map(p => [p[0] + H.x, p[1], p[2] + H.z]), l: s.l.map(p => [p[0] + H.x, p[1], p[2] + H.z]) })); // it goes along with the palace
// through three points in one bend (the middle one is really touched); two points are a line
export function along(p, k) { if (p.length < 3) return p[0].map((v, i) => mix(v, p[1][i], k)); return p[0].map((a, i) => { const b = p[1][i], c = p[2][i], m = 2 * b - (a + c) / 2; return (1 - k) * (1 - k) * a + 2 * k * (1 - k) * m + k * k * c; }); }
export function eyeAt(t, still = false) { // seconds of the flight -> { n, e, l, f, dark }
  if (still) { const s = SHOTS[0]; return { n: 0, e: along(s.e, .5), l: along(s.l, .5), f: 51, dark: max(1 - soft(t / OPEN), soft((t - CALM + CLOSE) / CLOSE)) }; }
  t = min(LONG, max(0, t)); const one = LONG / SHOTS.length, n = min(SHOTS.length - 1, Math.floor(t / one)), s = SHOTS[n], u = t / one - n, k = mix(u, soft(u), s.ease), from = t - n * one, left = one - from;
  return { n, e: along(s.e, k), l: along(s.l, k), f: mix(s.f[0], s.f[1], k), dark: max(1 - soft(from / (n ? DIP : OPEN)), 1 - soft(left / (n < SHOTS.length - 1 ? DIP : CLOSE))) };
}
const CSS = '.snowfly{position:absolute;inset:0;z-index:61;background:#050c1800;pointer-events:auto;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}.snowfly s{position:absolute;inset:0;background:#050c18;pointer-events:none}.snowfly i{position:absolute;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));min-width:44px;height:34px;padding:0 12px;box-sizing:border-box;border:1px solid #ffffff55;border-radius:17px;background:#0c203c88;color:#eef6ff;font:500 13px/32px system-ui,sans-serif;text-align:center;pointer-events:none}';

export function createFlight(K, { castle, far, song }) {
  const w = K.w, cam = w.camera, still = !!K.still, seat = { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 50 }, own = {}; let on = false, leaving = false, held = false, going = false, done = null, box = null, t = 0, waited = 0, clear = 0, off = 0, shot = -1, born = 0;
  const long = still ? CALM : LONG;
  function sit() { cam.position.copy(seat.p); cam.quaternion.copy(seat.q); if (cam.fov !== seat.f) { cam.fov = seat.f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
  function hold() { if (held) return; held = true; own.fov = cam.fov; own.p = cam.position.clone(); own.q = cam.quaternion.clone(); own.render = w.renderer.render; w.renderer.render = function (...a) { if (a[0] === w.scene && a[1] === cam && !cam.position.equals(seat.p)) sit(); return own.render.apply(this, a); }; } // whatever moves the lens in between: the picture is ours
  function release() { if (!held) return; held = false; w.renderer.render = own.render; cam.position.copy(own.p); cam.quaternion.copy(own.q); cam.fov = own.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); castle.view('out'); }
  function pose(T, all = false) { // all: every piece of it, to have it painted
    const s = eyeAt(T, still), tall = cam.aspect < .85; hold(); castle.time(END); castle.lit(1); castle.view(all ? 'film' : SHOTS[s.n].view); far?.show(0);
    seat.p.set(...s.e); seat.f = s.f * (tall ? 1.25 : 1); cam.position.copy(seat.p); cam.up.set(0, 1, 0); cam.lookAt(...s.l); seat.q.copy(cam.quaternion); sit();
    if (s.n !== shot) { shot = s.n; for (let i = 0; i < 6; i++) castle.update?.(0); } // a new place: what looks away from you is sorted out at once, in the dark of the cut, not one piece a picture
    if (box) box.s.style.opacity = s.dark; return s;
  }
  const key = e => { if (e.code !== 'Escape' && e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault(); e.stopImmediatePropagation(); tap(); }, tap = () => { if (performance.now() - born > DEAF * 1000) F.skip(); };
  function curtain() { const el = n => document.createElement(n), d = el('div'), css = el('style'), s = el('s'), i = el('i'); d.className = 'snowfly'; css.textContent = CSS; i.textContent = K.t('skip'); d.append(css, s, i); box = { d, s, i }; born = performance.now(); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) d.addEventListener(n, e => e.stopPropagation(), { passive: true }); d.addEventListener('click', e => { e.stopPropagation(); tap(); }); globalThis.addEventListener?.('keydown', key, true); (K.X.root || document.body).append(d); }
  function leave(how) { if (leaving) return; leaving = true; const b = box; b.s.style.opacity = 1; painted(b.s).then(() => { if (box === b) end(how); }); } // first black in the picture, then the lens goes back
  function end(how) { // the curtain is dark now; behind it the game has its lens back, and then it opens
    if (!on) return; on = leaving = false; going = false; globalThis.removeEventListener?.('keydown', key, true); song?.stop?.(how === 'skip' ? .3 : .6); release(); K.hush(false, 'film'); const b = box, f = done; box = done = null; if (b) { b.s.style.opacity = 1; b.d.style.pointerEvents = 'none'; b.i.remove(); b.s.style.transition = `opacity ${CLOSE}s .12s`; const open = () => { b.s.style.opacity = 0; setTimeout(() => b.d.remove(), CLOSE * 1000 + 300); }, raf = globalThis.requestAnimationFrame; raf ? raf(() => raf(() => raf(open))) : setTimeout(open, 60); } /* it opens when the game has drawn its own picture again */ f?.(how);
  }
  const F = {
    get on() { return on; }, get T() { return going ? t : 0; }, get shot() { return going ? shot : -1; }, flight: true,
    play() { if (on) return Promise.resolve('skip'); on = true; leaving = false; going = false; t = waited = clear = off = 0; shot = -1; K.hush(true, 'film'); curtain(); pose(0, true); box.s.style.opacity = 1; const over = new Promise(r => { done = r; }); Promise.resolve(song?.load?.()).catch(() => {}); return over; },
    skip() { if (on && !off) off = 1e-6; },
    update(dt) {
      if (!on) return; if (leaving) { pose(min(t, long)); box.s.style.opacity = 1; return; } if (!going) { // dark: is it all there?
        pose(0, true); box.s.style.opacity = 1; waited += dt; clear = waited < .15 || !castle.root || K.look?.isWaiting?.(castle.root) ? 0 : clear + 1; if (off) return leave('skip'); if (clear < 4 && waited < READY) return; going = true; shot = -1; song?.play?.({ from: FROM });
      } else t += min(dt, .1);
      const s = song && !still ? song.T - FROM : t; if (s > t && s - t < 3) t = s; // the song leads; without it the clock of the game
      const q = pose(t); if (off) { off += dt; box.s.style.opacity = max(q.dark, clamp(off / .25)); if (off > .27) leave('skip'); return; } if (t >= long) leave('end');
    },
    late(dt = 0) { if (!on) return; sit(); for (let i = min(4, Math.round(dt * 40)); i > 0; i--) castle.update?.(0); } /* a slow phone moves further between two pictures: more pieces are sorted again */, pose, release, dispose() { end('skip'); release(); },
  }; return F;
}

// Coral Beach: the princess is home. As long as her palace stands, the people of the beach are glad about it: they jump, wave and clap when you come, and talk of it now and then.
// The figures are those of people.js, nobody extra. What they say and when: joy_plan.js. The sound: joy_sound.js.
//   const J = createJoy({ X, crowd, busy })     busy(): you play, eat or lie here     J.update(dt, { fighting, on })     J.state J.said (the balloons now) J.dispose()
import { isStanding } from '../rules/snow.js';
import { TIME, createPlan, stateOf } from './joy_plan.js';
import { H } from '../snow/places.js';
import './joy_sound.js';
const { hypot, atan2, sin, min, max, abs, PI, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), wrap = a => a - 2 * PI * round(a / (2 * PI)), STAY = 2.7, NEAR = 17, GAP = 6;
const HAPPY = [['cheer', 'wave', 'cheer', 'clap'], ['clap', 'cheer', 'wave', 'cheer'], ['wave', 'cheer', 'clap', 'cheer']], WALKS = q => q.way?.length || q.board || q.swim, HANGS = q => ['mpull', 'mpush', 'mboard', 'bdive'].includes(q.a.move) || q.a.move === 'bdance' && q.job;

export function createJoy({ X, crowd, busy = () => false }) {
  const { w, me, ui, t, C, store, save } = X, g = C.ground, parts = X.parts || {}, now = () => store?.now?.() ?? Date.now(), seen = new Set(), sound = (n, o) => X.sound?.has?.(n) && X.sound.play(n, o);
  const plan = createPlan({ told: k => (k[0] === 'f' ? seen.has(k) : !!save?.told?.(k)), tell: k => { if (k[0] === 'f') seen.add(k); else save?.tell?.(k); } }); // yours is kept, once for each time she sings; a friend's only as long as the game is open
  let state = '', name = '', key = '', act = null, T = 0, look = 0, primed = 0, met = 0, talks = [], root = ui?.root ?? X.root ?? null, rects = [], fresh = 0, sees = false;
  // ---- whose palace stands
  function read() {
    const s = store?.state?.tales?.snow, own = isStanding(s, now()); let f = null; if (!own) for (const [, q] of parts.friends?.figs || []) { const z = q.P?.castle; if (z && z[0] > now() && (!f || z[0] > f.z[0])) f = { z, name: q.P.name }; }
    state = stateOf({ own, friend: !!f, her: own && parts.guest?.id === 'ice' }); name = f?.name || ''; key = own ? 'sn.' + s.n + '.beach' : f ? 'f' + f.z[0] : '';
  }
  // ---- two balloons
  const doc = root?.ownerDocument, bub = root ? [0, 1].map(() => { const e = doc.createElement('div'); e.className = 'bc-line'; root.append(e); return { e, q: null, left: 0 }; }) : [], say_ = l => (t?.of ? t.of(l) : l[0]).replace('{name}', name), P = [0, 0, 0];
  function at(q) { const h = q.a.at('head'), x = h.x, y = h.y + .52, z = h.z, m = w.camera.matrixWorldInverse.elements, p = w.camera.projectionMatrix.elements, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], d = -(m[2] * x + m[6] * y + m[10] * z + m[14]); P[0] = (p[0] * cx / d + 1) / 2; P[1] = (1 - p[5] * cy / d) / 2; P[2] = d; return P; }
  function inPicture() { let n = 0; for (const q of crowd().list) { if (!q.a.seen) continue; const [u, v, d] = at(q); if (d > 2 && d < 26 && u > .06 && u < .94 && v > 0 && v < 1) n++; } return n; }
  function buttons() { rects = [...root.querySelectorAll('button,.sky-wish.is-on,.qu-line,.bc-line.on')].filter(e => !bub.some(b => b.e === e)).map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.width < 420); }
  const hits = (x, y, W, Hh) => rects.some(r => x - W < r.right + GAP && x + W > r.left - GAP && y - Hh < r.bottom + GAP && y > r.top - GAP);
  function place(b, i) {
    const win = doc.defaultView, [u, v, d] = at(b.q), W = b.e.offsetWidth / 2, h = b.e.offsetHeight + 6, X_ = clamp(u * win.innerWidth, W + 8, win.innerWidth - W - 8); let Y = clamp(v * win.innerHeight, h + 8, win.innerHeight * .74), ok = d > .5 && d < 26 && u > -.05 && u < 1.05, o = bub[1 - i];
    if (i && o.left > 0 && abs(o.x - X_) < o.w + W + 8 && Y > o.y - o.h - 6 && Y - h < o.y + 6) Y = o.y - o.h - 8; if (Y - h < 4 || hits(X_, Y, W, h)) ok = false; /* never over a button: rather not to be seen */ b.x = X_; b.y = Y; b.w = W; b.h = h; b.e.classList.toggle('on', ok); if (ok) b.e.style.transform = `translate(${X_.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`;
  }
  function shut() { for (const b of bub) { b.left = 0; b.q = null; b.e.classList.remove('on'); } talks = []; }
  function balloons(dt) { if (!bub.some(b => b.q)) return; if ((look -= dt) < 0) { look = .3; buttons(); } bub.forEach((b, i) => { if (!b.q) return; if ((b.left -= dt) <= 0) { b.e.classList.remove('on'); if (b.left < -.3) b.q = null; return; } place(b, i); }); }
  // who can say something: in the picture, not too far, not under a button, and somebody else than just now
  let last = null; function speaker(far, not) { let best = null, m = 1e9; buttons(); for (const q of crowd().list) { if (q === last || q === not || q.swim || !q.a.seen || bub.some(b => b.q === q)) continue; const [u, v, d] = at(q); if (d < 2.2 || d > far || u < .07 || u > .93 || v < .1 || v > .8) continue; const x = clamp(u * doc.defaultView.innerWidth, 88, doc.defaultView.innerWidth - 88), y = v * doc.defaultView.innerHeight; if (hits(x, y, 80, 34)) continue; const k = d + abs(u - .5) * 8 + Math.random() * 5; if (k < m) { m = k; best = q; } } return best; }
  function say(sort, far = NEAR) {
    const b = bub.find(b => !b.q); if (!b || crowd().says) return null; const q = speaker(far); if (!q) return null; const l = plan.line(state, sort); if (!l) return null; b.q = last = q; b.left = STAY; b.e.textContent = say_(l.say); if (doc.defaultView) place(b, bub.indexOf(b)); q.a.mood?.('open');
    if (l.point && free(q) && !(q.tip < -.1)) { q.joy = { yaw: atan2(H.x - q.x, H.z - q.z), left: STAY }; if (!HANGS(q)) q.a.play('point', { once: true }); } else if (sort !== 'cheer' && !HANGS(q) && !WALKS(q) && !q.tip) q.a.play(sort === 'greet' ? 'wave' : 'cheer', { once: true }); return q;
  }
  // ---- they turn, jump, wave and clap. Who lies in the sun stands up for it
  const free = q => !q.play && !q.stroll && q.stroll !== 0 && !q.job && !q.dance && !q.tool && q !== crowd().vendor && q !== crowd().dj && !WALKS(q) && !q.a.seated;
  function turn(dt) { for (const q of crowd().list) { const j = q.joy; if (!j) continue; j.left -= dt; const to = j.left > 0 ? j.yaw : q.home[2], d = wrap(to - q.yaw); q.yaw += d * min(1, dt * 5); if (j.left <= 0 && abs(d) < .02) { q.yaw = q.home[2]; q.joy = null; } } }
  function cheer(big) {
    const K = crowd(), long = big ? TIME.big : TIME.small; act = { t: 0, long, big, l: [], next: .35, n: big ? 5 : 2, glad: 0 }; K.hush = true; let n = 0;
    for (const q of K.list) { const i = n++; if (q.swim || !big && i % 2) continue; const lies = q.tip < -1 && !q.job; act.l.push({ q, at: .12 + .55 * ((i * .37) % 1), i: 0, way: HAPPY[i % 3], lies, tip: q.tip, lift: q.lift }); if (free(q) && !lies) q.joy = { yaw: atan2(me.x - q.x, me.z - q.z), left: long }; } /* who lies down gets up first and turns then: during() */
    sound(big ? 'joy_big' : 'joy_small', { vol: 1, at: middle(), reach: 26 });
  }
  function middle() { let x = 0, z = 0, k = 0; for (const q of crowd().list) { const d = hypot(q.x - me.x, q.z - me.z), v = 1 / (4 + d); x += q.x * v; z += q.z * v; k += v; } x /= k || 1; z /= k || 1; return [x, g(x, z) + 1.5, z]; }
  function glitter() { const l = crowd().list.map(q => [hypot(q.x - me.x, q.z - me.z), q]).filter(q => q[1].a.seen && q[0] < 22).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => [q[1].x, q[1].a.y, q[1].z]); for (const [x, y, z] of [[me.x, me.y, me.z], ...l]) { w.fx?.burst?.('confetti', x, y + 2.4, z, { n: 26 }); w.fx?.burst?.('stars', x, y + 3, z, { n: 8, scale: .3 }); w.fx?.burst?.('puff', x, y + 3.2, z, { n: 5, scale: .28 }); } } // paper in the air, gold and a little snow
  function during(dt) {
    const A = act; A.t += dt; const end = A.t >= A.long; for (const o of A.l) {
      const q = o.q; if (o.lies) { const up = clamp(min(A.t - .1, A.long - A.t) / .7, 0, 1), k = up * up * (3 - 2 * up); q.tip = o.tip * (1 - k); q.lift = o.lift * (1 - k); if (k < .9) { if (o.i && !q.a.end) q.a.play('blie'); continue; } if (A.t > A.long - 1.5) { if (q.joy) q.joy.left = 0; } else if (!q.joy && free(q)) q.joy = { yaw: atan2(me.x - q.x, me.z - q.z), left: A.long }; } /* up, and down again */
      if (end || A.t < o.at || q.a.end || HANGS(q) || q.a.move === 'mboard' || A.t > A.long - 1.2) continue; if (WALKS(q)) { if (!q.board) q.a.play('wave', { once: true }); continue; } if (q.play && crowd().match?.live) continue; q.a.play(o.way[o.i++ % o.way.length], { once: true });
    }
    if ((A.next -= dt) < 0 && A.n > 0) { if (say('cheer', 24)) { A.next = 1.35; A.n--; } else A.next = .4; } if ((A.glad -= dt) < 0 && A.t < A.long - 2) { A.glad = A.big ? 1.6 : 9; glitter(); } if (A.big && !A.again && A.t > 4) { A.again = true; sound('joy_small', { vol: .85, at: middle(), reach: 26 }); } /* a second wave, until they stop */ if (end) stop();
  }
  function stop() { if (!act) return; for (const o of act.l) { if (o.lies) { o.q.tip = o.tip; o.q.lift = o.lift; if (o.q.joy) o.q.yaw = o.q.home[2]; o.q.a.play('blie'); } if (o.q.joy) o.q.joy.left = 0; } act = null; if (crowd()) crowd().hush = false; }
  // ---- she walks beside you: who is near waves to her, and she waves back
  function greet() { const F = parts.guest?.figure, r = F?.root?.position; if (!r || T < met) return false; if (!crowd().list.some(q => hypot(q.x - r.x, q.z - r.z) < 7)) return false; const q = say('greet', 14); if (!q) { met = T + 1; return false; } met = T + 13; sound('joy_hey', { vol: .8, at: [q.x, q.a.y + 1.5, q.z] }); talks.push({ at: T + .8, f: () => { const P_ = parts.guest?.figure?.P; if (P_ && parts.guest.id === 'ice') P_.play('wave', { once: true }); } }); return true; }
  return {
    get state() { return state; }, get sees() { return sees; }, get said() { return bub.filter(b => b.left > 0 && b.e.classList.contains('on')).map(b => b.e.textContent); }, get cheering() { return act ? act.big ? 'big' : 'small' : ''; }, plan,
    update(dt, { fighting = false, on = true } = {}) {
      T += dt; const K = crowd(); if (!K) return; if ((fresh -= dt) <= 0) { fresh = .25; read(); sees = !!state && inPicture() > (w.camera.aspect < 1 ? 1 : 2); } if (state && !(primed > 2) && (T > primed * 4)) { primed++; for (const n of ['joy_big', 'joy_small', 'joy_hey']) sound(n, { vol: 0 }); } // made before it is needed
      const quiet = fighting || !!parts.combat?.on || !!busy() || !!X.sit || !!K.match?.live || !!K.game?.inside, d = min(...[[-60, 52], [-72, 50], [-46, 50]].map(([x, z]) => hypot(me.x - x, me.z - z))), near = on && d < 24 && K.ready !== false;
      const what = plan.step(dt, { state, key, near, quiet, sees }); if (what === 'end' || quiet && (act || bub.some(b => b.q))) { stop(); shut(); } if (what === 'big' || what === 'small') cheer(what === 'big');
      if (act) during(dt); else if (state && near && !quiet) { if (!(state === 'her' && greet()) && what === 'chat') { const q = say('chat'); if (q) { sound('joy_hey', { vol: .7, at: [q.x, q.a.y + 1.5, q.z] }); if (Math.random() < .5) talks.push({ at: T + 1.3, f: () => { if (state && !act) say('chat'); } }); } } }
      talks = talks.filter(q => { if (T < q.at) return true; q.f(); return false; }); turn(dt); balloons(dt); K.hush = !!act || bub.some(b => b.q);
    },
    dispose() { stop(); shut(); for (const b of bub) b.e.remove(); },
  };
}

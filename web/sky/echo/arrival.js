// THE ARRIVAL: you walk into a land and see where you are. A flight over the place with its name, pieces of it, everyone who waits there, and back behind your own shoulder.
// The real world, no video: what it shows and from where stands in arrival_shots.js. Only picture and sound; while it is on you can do nothing and nobody can touch you
// (main.js: show, so play() is false and no fight begins).
//   const A = await createArrival({ ...what need_() gives, land, L, calm, free })     free(): may a film begin now?      calm: prefers-reduced-motion
//   A.update(dt)   every picture, after the camera and before drawing      A.on   A.steer() (the two steps)   A.play(first)   A.stop()   A.dispose()
// The first time in a land it is long, later short; never within REST of the last one, and only for who walked in from outside: not for who starts there, falls back in or is
// put down there by a friend. What it needs is fetched while you walk up; a boss that is not there yet is waited for, not shown as an empty place.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { clear } from '../camera.js';
import { floorAt } from '../sim.js';
import { GIANT } from './rules/giants.js';
import { createTrack } from '../combat/finale_track.js';
import { LANDS, at, long } from './arrival_shots.js';

export const REST = 600000, WAIT = 3.5, TAP = .35, STILL = 3.2, TALL = 1.22, FELL = 20; // ms between two; seconds one shot waits for its boss; upright stands further off; seconds without a film after a fall
const { min, max, exp, abs } = Math, clamp = k => min(1, max(0, k)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
// it never stands still at a cut: half of the way even, half soft
export const pace = u => .55 * u + .45 * soft(u);
export const curve = (p, u) => { const n = p.length - 1; if (!n) return p[0]; const x = min(n - 1e-6, max(0, u * n)), i = x | 0, t = x - i, g = j => p[max(0, min(n, j))], a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); return b.map((_, c) => .5 * (2 * b[c] + (d[c] - a[c]) * t + (2 * a[c] - 5 * b[c] + 4 * d[c] - e[c]) * t * t + (3 * b[c] - a[c] - 3 * d[c] + e[c]) * t * t * t)); };
export const due = (last, now, rest = REST) => !last || abs(now - last) >= rest; // a clock that was set back counts as well
export const wideFor = (fov, aspect) => (aspect < .85 ? min(78, fov * 1.24) : fov);
// where the lens is at u of a shot: { e, l, f }. Upright it stands further from a boss; never in a wall, never under the floor
export function lensOf(shot, P, u, aspect, C = null) {
  const k = pace(clamp(u)) + max(0, u - 1) * .55, q = shot.keys, e = curve(q.map(v => at(P, v[0])), k), l = curve(q.map(v => at(P, v[1])), k), f = wideFor(curve(q.map(v => [v[2]]), k)[0], aspect);
  if (shot.boss && aspect < .85) { const o = P[shot.boss]; l[0] += (o.x - l[0]) * .8; l[2] += (o.z - l[2]) * .8; /* no room beside it: it stands in the middle */ for (const i of [0, 2]) e[i] = l[i] + (e[i] - l[i]) * TALL; }
  if (C && shot.boss) { const g = clear(C, l[0], l[1], l[2], e[0], e[1], e[2]); if (g < 1) for (let i = 0; i < 3; i++) e[i] = l[i] + (e[i] - l[i]) * max(.2, g - .04); const y = floorAt(C, e[0], e[2], e[1] + 1); if (Number.isFinite(y) && y > -1e5 && e[1] < y + .3) e[1] = y + .3; }
  return { e, l, f };
}

// is there ground to walk on, a step and a half ahead?
export const firm = (C, me, yaw, far = 1.4) => { const y = floorAt(C, me.x + Math.sin(yaw) * far, me.z + Math.cos(yaw) * far, me.y + .8); return Number.isFinite(y) && Math.abs(y - me.y) < 1; };

const CSS = `.ar{position:absolute;inset:0;z-index:7;overflow:hidden;color:#fff6e4;pointer-events:none;font-family:var(--serif,serif)}
.ar::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 75% 80% at 50% 48%,#0000 55%,#0a040a8c 100%);opacity:0;transition:opacity .6s}.ar.is-on::before{opacity:1}
.ar>s{position:absolute;inset:0;background:#05040a;opacity:0}.ar.is-on>s{animation:ar-open .55s ease-out}@keyframes ar-open{0%{opacity:1}25%{opacity:1}100%{opacity:0}}
.ar>i{position:absolute;left:0;right:0;height:9.5%;background:#05040a;transition:transform .5s cubic-bezier(.3,0,.2,1)}.ar>i:nth-of-type(1){top:0;transform:translateY(-101%)}.ar>i:nth-of-type(2){bottom:0;transform:translateY(101%)}.ar.is-on>i{transform:none}
.ar-t{position:absolute;left:5%;right:5%;bottom:calc(9.5% + 16px);text-align:center;opacity:0;transition:opacity .7s}.ar-t.is-on{opacity:1}.ar-t::before{content:'';position:absolute;inset:-34px 4% -16px;z-index:-1;background:radial-gradient(closest-side,#0b050cc4,#0b050c00)}
.ar-t b{display:block;font-weight:700;font-size:clamp(34px,6.6vmax,64px);line-height:1.05;letter-spacing:.05em;text-wrap:balance;text-shadow:0 2px 6px #000c,0 0 34px #ff6a2470}.ar-t em{display:block;margin-top:4px;font-style:normal;font-weight:600;font-size:clamp(18px,3vmax,29px);letter-spacing:.34em;text-indent:.34em;color:#ffd9a0;text-shadow:0 1px 5px #000d}
.ar-t u{display:block;height:1px;width:min(62%,430px);margin:9px auto 8px;background:linear-gradient(90deg,#ffcf8a00,#ffcf8a,#ffcf8a00);transform:scaleX(0);transition:transform 1.3s cubic-bezier(.2,.7,.2,1) .25s}.ar-t.is-on u{transform:none}.ar-t span{display:block;font-size:clamp(15px,2vmax,19px);line-height:1.25;letter-spacing:.03em;text-shadow:0 1px 4px #000e}
.ar.is-zh .ar-t b{font-size:clamp(50px,8.4vmax,78px);letter-spacing:.24em;text-indent:.24em}.ar.is-zh .ar-t em{letter-spacing:.14em;text-indent:.14em}
.ar-n{position:absolute;left:max(6%,calc(env(safe-area-inset-left) + 14px));right:max(6%,calc(env(safe-area-inset-right) + 14px));bottom:calc(9.5% + 14px);opacity:0;transform:translateX(-14px);text-shadow:0 1px 4px #000e,0 0 16px #000b}.ar-n.is-r{text-align:right;transform:translateX(14px)}.ar-n.is-on{opacity:1;transform:none;transition:opacity .3s .12s,transform .6s cubic-bezier(.1,.8,.2,1) .12s}
.ar-n b{display:block;font-weight:700;font-size:clamp(20px,3vmax,28px);line-height:1.15;text-wrap:balance}.ar-n span{display:block;margin-top:2px;font-weight:600;font-size:clamp(14px,1.8vmax,16px);color:#ffd98f}
.sky .ar-s{position:absolute;right:max(14px,calc(env(safe-area-inset-right) + 8px));top:calc(9.5% + 8px);min-width:44px;min-height:44px;padding:0 14px;border:0;background:none;pointer-events:auto;color:#fff6e4;opacity:.82;font:600 14px/1 var(--sans,system-ui);text-shadow:0 1px 4px #000e;visibility:hidden}.ar.is-on .ar-s{visibility:visible}
@media (orientation:portrait){.ar>i{height:8%}.ar-t{bottom:calc(8% + 7vh)}.ar-n{bottom:calc(8% + 26px)}.sky .ar-s{top:calc(8% + 6px)}.ar-t b{font-size:clamp(34px,10.4vw,60px)}}
.sky.is-arrival>:not(canvas):not(.ar):not(.sky-world):not(.sky-load):not(.sky-wrong){opacity:0!important;pointer-events:none!important}`;
// a soft voice for each of them, from what the lands already have (lands_sound.js): [sound, how loud, how high]
const VOICE = { knell: [['bigbell', .8, .62], ['growl', .5, 1]], ozmarel: [['whisper', 1, .8], ['breath', .6, 1.15]], vhorrak: [['roar', .55, .62], ['growl', .6, .8]], vesper: [['ghost', .8, .72], ['whisper', .7, 1.1]] }, ANY = [['growl', .6, .9]];

export async function createArrival(X) {
  const D = LANDS[X.land]; if (!D) return { update() {}, dispose() {} };
  const { C, w, cam, me, p, ui, save, audio, root, L, calm = false, free } = X, zh = X.lang === 'zh', camera = w.camera, E = D.enter(C), P = D.places(C), win = globalThis.window, clock = () => Date.now(), beat = () => performance.now();
  const bodies = new Map(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), m4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), eye = new THREE.Vector3(), aim = new THREE.Vector3(); for (const id of D.bosses) if (P[id]) P[id].h = GIANT[id].h || P[id].h;
  const track = createTrack(audio, { name: id => `arrival/${id}.mp3` }); // the sound of the whole film in one file; without it (not come yet) the small sounds of the land
  let armed = false, asked = 0, S = null, fell = 0, gone = false, was = null, el = null, $ = {};
  const wanted = () => save.settings.arrival !== false && due(save.filmed(D.key), clock()), sound = (n, o) => (X.sound?.has?.(n) ? X.sound.play(n, o) : null), beasts = () => X.parts.beasts;

  // ---- what it needs: the shapes one after another while you walk up, the bodies one a third of a second, unseen; look.js lays them ready for the card before they are drawn
  async function fetch_(first) { if (asked >= (first ? 2 : 1)) return; asked = first ? 2 : 1; for (const n of ['gong', ...(first ? Object.values(VOICE).flat().map(v => v[0]) : [])]) sound(n, { vol: 0 }); if (first) for (const id of D.bosses) { if (gone) return; try { await beasts()?.load(id); } catch { /* then its shot falls out */ } } }
  const lord = id => D.lord?.(X, id), real = id => { const B = lord(id)?.body; return B?.body && B.root.visible ? B : null; };
  function make(id) { if (bodies.has(id) || !beasts()) return; const B = beasts().make(id, 1, {}), q = P[id]; B.place(q.x, q.y, q.z, q.yaw); B.root.userData.first = 2; B.fade(0); w.scene.add(B.root); B.bored = 1e9; /* only its breath: no bow and no look round in the middle of its picture */ if (!real(id)) q.h = B.h; bodies.set(id, B); }
  const there = s => !s.boss || !!real(s.boss) || !!bodies.get(s.boss)?.body && !w.look.isWaiting?.(bodies.get(s.boss).root);
  const sweep = () => { for (const B of bodies.values()) { rim(B); B.shade(0); B.fade(1); B.lookAt(null); B.root.removeFromParent(); beasts()?.free(B); } bodies.clear(); };

  // ---- the sheet: bars, title, a name, one word to go on
  function build() {
    if (el) return; const css = document.createElement('style'); css.textContent = CSS; el = document.createElement('div'); el.className = 'ar'; root.append(el); el.classList.toggle('is-zh', zh); const [a, b] = zh ? [1, 0] : [0, 1];
    el.innerHTML = '<s></s><i></i><i></i><div class="ar-t" aria-live="polite"><b></b><em></em><u></u><span></span></div><div class="ar-n"><b></b><span></span></div><button type="button" class="ar-s">Skip / 跳过</button>'; el.append(css);
    $ = { t: el.querySelector('.ar-t'), n: el.querySelector('.ar-n') }; $.t.children[0].textContent = D.title[a]; $.t.children[1].textContent = D.title[b]; $.t.children[1].lang = zh ? 'en' : 'zh'; $.t.children[3].textContent = D.line[a];
  }
  // what is the darkest thing in the land still has to be read: the fire of the place lies along its edge (the same light as in combat/finale_stage.js)
  const rim = (B, q) => B?.body?.mat?.eb?.ebSoak?.value.set(...(q ? [q[0], q[1], q[2], -q[3]] : [1, 1, 1, 0]));
  const lit = (e, on) => e?.classList.toggle('is-on', !!on);
  function named(s) { lit($.n, 0); if (!s.boss) return; const G = GIANT[s.boss], out = !!lord(s.boss)?.away, n = G.team?.[0]?.[1] ?? C.guards.find(g => g.id === s.boss)?.team?.[0]?.[1]; $.n.classList.toggle('is-r', s.side === 'r'); $.n.children[0].textContent = G.name[zh ? 1 : 0]; $.n.children[1].textContent = (n ? (zh ? `${n} 级` : `Level ${n}`) : '') + (out ? (zh ? ' · 暂时离开' : ' · away for now') : ''); void $.n.offsetWidth; lit($.n, 1); }

  const tap = e => { if (!S || S.age < TAP) return; e?.preventDefault?.(); e?.stopPropagation?.(); S.skip = true; }, key = e => { if (!e.repeat && ['Space', 'Enter', 'Escape', 'NumpadEnter'].includes(e.code)) tap(e); };
  const pad = () => { for (const q of win?.navigator?.getGamepads?.() || []) if (q?.buttons.slice(0, 4).some(b => b.pressed)) return true; return false; };
  function play(first = !save.filmed(D.key)) {
    if (S || gone) return false; build(); save.film(D.key, clock());
    S = { shots: first && !calm ? D.first.slice() : calm ? [{ ...D.first[0], s: STILL, keys: [D.first[0].keys.at(-1)] }] : D.later, i: -1, t: 0, age: 0, hold: 0, make: 0, skip: false, pad: pad(), way: D.way(X), far: [], from: new Map(), at: beat(), seen: 0 };
    { let n = 0; for (const s of S.shots) { S.from.set(s, n); n += s.s; } } S.track = !!D.sound && track.start(D.sound[first && !calm ? 0 : 1], 0, true);
    root.classList.add('is-arrival'); lit(el, 1); root.addEventListener('pointerdown', tap, true); win?.addEventListener('keydown', key, true); audio?.hush?.(.5, .5); if (!S.track) X.sound?.loop?.('arrival', 'wind_high', { vol: .9 });
    for (const o of w.scene.children) if (/^far_/.test(o.name) && o.visible) { o.visible = false; S.far.push(o); } // the friendly lands at the horizon rest: the lens goes places they were not hung for
    { const q = P[S.shots[0].keys.at(-1)[1][0]]; w.look.settle?.(q); } /* the light of the place itself from the first picture on, not of the grass you stand on */
    X.show(() => new Promise(ok => { S.end = ok; }), 60)?.finally(() => { if (S) off(); }); return true;
  }
  function off() {
    const s = S; if (!s) return; S = null; if (s.over) track.end(); else track.stop(); root.classList.remove('is-arrival'); root.removeEventListener('pointerdown', tap, true); win?.removeEventListener('keydown', key, true); lit(el, 0); lit($.t, 0); lit($.n, 0); $.n?.style.removeProperty('transition');
    rim(real(s.shots[s.i]?.boss)); for (const o of s.far) o.visible = true; if (s.way) s.way.lens = null; w.look.torch?.(0, -999, 0, 0); w.look.settle?.(null); sweep(); audio?.hush?.(); X.sound?.loop?.('arrival', null); s.end?.();
  }
  const follow = (dt, snap) => { const far = X.parts.ride?.lens || 1; cam.near = null; cam.view = null; cam.zoom *= far; cam.follow(me, dt, { ...L, lookX: 0, lookY: 0, snap }); cam.zoom /= far; }; // on an animal a little further back, as main.js does
  // the friendly lands come back one by one, each while it is outside the picture: nothing ever appears before your eyes
  const seen = new THREE.Frustum(), box = new THREE.Box3();
  function back() { if (!S.far.length) return; seen.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); S.far = S.far.filter(o => { if (seen.intersectsBox(box.setFromObject(o))) return true; o.visible = true; return false; }); }
  function next() {
    const old = S.shots[S.i]; if (old?.boss) { const B = bodies.get(old.boss); rim(B || real(old.boss)); B?.fade(0); }
    S.i++; S.t = S.hold = 0; const s = S.shots[S.i]; if (!s) return null; lit($.t, 0); named(s);
    if (s.boss) { const B = real(s.boss) || bodies.get(s.boss); if (B && B === bodies.get(s.boss)) { B.fade(1); const out = !!lord(s.boss)?.away; B.shade(out ? 1 : 0); if (out) B.body?.mat?.eb?.ebFlash.value.set(.006, .003, .007, .97); /* darker than in the book: here it stands against a red sky */ B.mood(s.gaze ? 'keen' : 'calm'); B.glow(out ? 0 : s.glow || 0); } if (s.rim && !lord(s.boss)?.away) rim(B, s.rim); if (!S.track && !lord(s.boss)?.away) for (const [n, vol, pitch] of VOICE[s.boss] || ANY) sound(n, { vol, pitch }); }
    if (s.home) { w.look.settle?.(null); S.yaw = D.inward ? D.inward(C, me) : p.yaw; cam.yaw = p.yaw = S.yaw; S.snap = true; } // whoever came in slantwise is turned to the way in, while nobody sees it
    return s;
  }
  function frame(dt) {
    S.age += dt; const g = pad(); if (g && !S.pad) tap(); S.pad = g; let s = S.shots[S.i] || next();
    // the bodies of who comes, one after another
    if ((S.make -= dt) < 0) { const q = S.shots.find((o, i) => i > S.i && o.boss && !bodies.has(o.boss) && !real(o.boss)); if (q) { S.make = .3; make(q.boss); } }
    if (S.skip) { follow(dt, true); return off(); }
    { const n = beat(), k = (n - S.at) / 1000; S.at = n; S.t += !S.track ? dt : S.seen++ < 2 ? 0 : min(S.seen < 4 ? .03 : 1.2, max(0, k)); } /* with sound the clock on the wall counts, not the one that slows down on a slow phone: otherwise the sound would be cut at every picture. The first two pictures are the heavy ones and still dark: they stand, and the sound waits with them */ if (S.t >= s.s) { let q = S.shots[S.i + 1]; if (!q) { if (calm) follow(dt, true); else S.over = true; return off(); } if (!there(q)) { if ((S.hold += dt) > WAIT) { S.shots = S.shots.filter(o => o !== q); S.hold = 0; } } else { const over = min(S.t - s.s, S.track && !S.hold ? 1 : .05); s = next(); S.t = over; } }
    if (s.title) { if (S.t > .3) lit($.t, 1); if (S.t > s.s - .55) lit($.t, 0); if (!S.rung && S.t > .3) { S.rung = true; S.track || (sound('gong', { vol: 1, pitch: .6 }) ?? audio?.play?.('gong', { vol: .8, pitch: .6 })); } }
    if (S.track) track.follow(S.from.get(s) + min(S.t, s.s), S.hold > .1 || S.seen < 3); // a shot that falls out: the sound goes on where the picture is
    const over = S.t > s.s ? .12 * (1 - exp(-(S.t - s.s) * 2)) : 0, u = min(1, S.t / s.s) + over, { e, l, f } = lensOf(s, P, u, camera.aspect, C); // a shot that waits drifts on, slower and slower
    if (s.home) { follow(dt, S.snap); S.snap = false; pos.copy(camera.position); quat.copy(camera.quaternion); }
    const f1 = camera.fov, k = s.home ? soft((u - .42) / .56) : 0; eye.set(...e); aim.set(...l); camera.up.copy(UP); camera.quaternion.setFromRotationMatrix(m4.lookAt(eye, aim, UP)); camera.position.copy(eye); camera.fov = f;
    if (s.home) { camera.position.lerp(pos, k); camera.quaternion.slerp(quat, k); camera.fov = f + (f1 - f) * k; if (u > .8) { root.classList.contains('is-arrival') && lit(el, 0); } }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); if (s.home) back(); if (s.home) camera.fov = f1; // the camera of every day goes on from its own number
    if (s.gaze) (real(s.boss) || bodies.get(s.boss))?.lookAt(eye.x, eye.y, eye.z);
    if (s.lamp && !lord(s.boss)?.away) { const [x, y, z] = at(P, [s.boss, ...s.lamp]); w.look.torch?.(x, y, z, s.lamp[3]); } else w.look.torch?.(0, -999, 0, 0);
    if (S.way) { const q = S.way.lens ||= {}; q.x = camera.position.x; q.y = camera.position.y; q.z = camera.position.z; q.home = !!s.home && u > .35; } S.walk = !!s.walk && S.t > s.walk;
  }
  return {
    get on() { return !!S; }, get now() { return S && { i: S.i, t: S.t, n: S.shots.length, s: S.shots[S.i], hold: S.hold }; }, land: D, bodies, play, long: f => long(f ? D.first : D.later),
    steer() { const a = S?.yaw ?? p.yaw, v = S?.walk && firm(C, me, a) ? .62 / max(1, X.parts.ride?.speed || 1) : 0; return { x: Math.sin(a) * v, z: Math.cos(a) * v }; }, // never off an edge; // an animal walks in as calmly as you do
    update(dt) {
      if (gone) return; if (S) return frame(dt); const q = was; was = { x: me.x, y: me.y, z: me.z }; fell = p.dead > 0 ? FELL : max(0, fell - dt); if (p.dead > 0 || q && Math.hypot(me.x - q.x, me.z - q.z) > 4) armed = false; // thrown, carried or put down: that is not walking in
      if (E.armed(me)) armed = true; if (!armed || !E.near(me)) return; if (!wanted()) { if (E.here(me)) armed = false; return; } { const f = !save.filmed(D.key) && !calm; fetch_(f); if (D.sound) track.unpack(D.sound[f ? 0 : 1]); }
      if (!E.here(me) || fell || !free?.()) return; const W = D.way(X); if (!W?.ready || w.look.isWaiting?.(W.root)) return; armed = false; if (play()) frame(dt); // the cut is in this very picture
    },
    stop() { if (S) off(); }, dispose() { gone = true; if (S) off(); track.stop(); sweep(); el?.remove(); },
  };
}

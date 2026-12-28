// WOLKENTUIN, the Hundred-Year Night, a part: FILM 2, the forest transforms (75 s), a sung song. Owner: the film session. The pictures: wood.js (the stage, the list of shots) and wood_*.js.
//   create(K) -> { play(done), stop(), update(dt), late(dt), dispose(), ready, T, pose(T) }
//   play(done): done('end') or done('skip') exactly once     stop(): over at once -> done('skip')     dispose(): everything given back, also in the middle     pose(T): one moment without the clock, for a picture
// Up to second TURN the film draws its own stage in the place of the land: one shot at a time, the land itself rests. In the white moment the stage goes and the real land is there, awake,
// and the lens comes down to you on PLACES.you. The clock is that of the waltz (K.part('sound').song), the cuts and the words stand in wood_cuts.js; it also runs without a sound.
import { THREE, V, clamp, ease, mix } from './wood_paint.js';
import { createWood } from './wood.js';
import { loadLand } from './wood_land.js';
import { loadWings } from './wood_wings.js';
import { createLight } from './wood_light.js';
import { lady } from './wood_lady.js';
import { createFolk } from '../folk.js';
import { MOVES } from '../folk_moves.js';
import '../tales/looks.js';
import { createSong } from './song.js';
import { TURN, END, CUTS } from './wood_cuts.js';
import { lineAt } from './words.js'; // the words as they are sung in the recording
import { WORDS } from './texts.js';
export const SAID = [70.4, 74.2]; // the last words, when the song has ended
export { TURN, END };
const CSS = `.rosefilm{position:absolute;inset:0;pointer-events:none;z-index:60;color:#fffdf4;user-select:none;-webkit-user-select:none}.rosefilm s{position:absolute;inset:0;background:#000;opacity:0}.rosefilm s+s{background:#fffdf2}.rosefilm p{position:absolute;left:3%;right:3%;bottom:max(3.2%,env(safe-area-inset-bottom));margin:0;text-align:center;opacity:0;text-shadow:0 1px 3px #23401c,0 0 14px #23401ccc}.rosefilm b{display:block;white-space:nowrap;font:600 clamp(22px,8.4vmin,54px)/1.2 "PingFang SC","Noto Sans SC","Microsoft YaHei",serif;letter-spacing:.12em}.rosefilm i{display:block;font:500 clamp(15px,5.1vmin,38px)/1.35 system-ui,-apple-system,'Segoe UI',sans-serif}.rosefilm button{position:absolute;pointer-events:auto;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));min-width:44px;height:36px;padding:0 13px;border:1px solid #ffffff55;border-radius:18px;background:#1a162a88;color:#fbf7ff;font:500 13px/1 inherit}`;
export function create(K) {
  const w = K.w, low = K.low, cam = w.camera, lens = new THREE.PerspectiveCamera(40, 2, .05, 400), kit = {}; let F = null, L = null, light = null, gone = false, on = false, T = 0, done = null, box = null, own = null, out = 0, stage = false, song = null, mine = false, queue = [], made = null, fail = null, awake = -1;
  const ready = new Promise((yes, no) => { made = yes; fail = no; }); ready.catch(() => {});
  (async () => {
    F = createWood({ low, kit, still: K.still }); light = createLight(K.look, F.scene); const sd = K.part('sound'); mine = !sd?.song; song = mine ? createSong(K) : sd.song; const [land, wings, her] = await Promise.all([loadLand(K.look), loadWings({ low }), lady({ createFolk, MOVES, look: K.look, w: { scene: F.scene, look: K.look, camera: lens, renderer: w.renderer } }), song.load()]);
    if (gone) { her.F.dispose(); return; } kit.land = land; kit.wings = wings; L = her; kit.glide = L.glide; kit.sing = L.sing; L.hide(); queue = CUTS.filter((c, i) => c[0] < TURN && CUTS.findIndex(q => q[1] === c[1]) === i); // one shot a picture is built, so that nothing stands still while you read or walk
  })().catch(e => { console.warn('sky: rose film 2', e?.message); fail(e); });
  function build() { const s = queue.shift(); if (!s) return; F.pose(s[0] + .4, lens); L?.hide(); if (queue.length) return; F.whole(true); light.on(); Promise.resolve(w.renderer.compileAsync ? w.renderer.compileAsync(F.scene, lens) : null).catch(() => {}).then(() => { made(); }); light.off(); F.whole(false); }
  // ---- the screen: words, a way out, black and white
  function curtain() { const d = document.createElement('div'); d.className = 'rosefilm'; d.innerHTML = `<style>${CSS}</style><s></s><s></s><p><b lang="zh"></b><i lang="en"></i></p><button type="button"></button>`; const [k, h] = d.querySelectorAll('s'), b = d.querySelector('button'); box = { d, k, h, p: d.querySelector('p'), b }; box.zh = d.querySelector('b'); box.en = d.querySelector('i'); box.said = ''; b.textContent = K.X.t('skip'); b.addEventListener('click', skip); (K.X.root || document.body).append(d); }
  function raise(black) { const q = box; box = null; if (!q) return; q.b.remove(); q.p.remove(); q.h.remove(); if (!black) return q.d.remove(); q.k.style.transition = 'opacity .6s'; requestAnimationFrame(() => requestAnimationFrame(() => { q.k.style.opacity = 0; })); setTimeout(() => q.d.remove(), 800); } // the black goes away by itself, over the land as it is then
  // ---- the picture: while the stage is on, the game draws that and not the land
  function draw() { const R = w.renderer; R.setRenderTarget(null); light.on(); try { R.render(F.scene, lens); } finally { light.off(); } }
  function hold() { if (own) return; own = { render: w.render, fov: cam.fov, near: cam.near }; w.render = function (dt) { return stage ? draw() : own.render.call(w, dt); }; }
  function release() { if (!own) return; w.render = own.render; cam.fov = own.fov; cam.near = own.near; cam.updateProjectionMatrix(); own = null; stage = false; L?.hide(); }
  const you = K.places.you, HOME = { e: V(you.x, 0, you.z + 6.75), l: V(you.x, 0, you.z - 3) }, FROM = { e: V(-1.6, 4.9, 33.2), l: V(.3, 4.8, -8) }, a = V(), b = V();
  function real(T) { const y = K.ground(you.x, you.z), g = ease(clamp((T - TURN) / 8.4)), h = 1 - (1 - g) ** 1.4; HOME.e.y = y + 2.86; HOME.l.y = y + 1.35; a.lerpVectors(FROM.e, HOME.e, g); a.y += 1.6 * Math.sin(g * Math.PI); b.lerpVectors(FROM.l, HOME.l, h); cam.position.copy(a); cam.fov = mix(50, own?.fov || 50, g); cam.near = own?.near || .1; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(b); cam.updateMatrixWorld(true); }
  function wake(k) { const f = K.part('forest'); if (f && k !== awake) { awake = k; f?.setAwake(k); } }
  function pose(t) { T = clamp(t, 0, END); if (!F || !kit.land) return; hold(); stage = T < TURN; wake(T < .3 ? 0 : T < TURN - .15 ? .0001 : 1); /* planted while the picture is still black, awake in the white moment: nobody sees the land in between, and it costs nothing in the shots */ if (stage) { lens.aspect = cam.aspect; L?.hide(); F.pose(T, lens); } else real(T); if (!box) return;
    const h = K.still ? 0 : 1 - ease((T - TURN) / .75), k = Math.max(1 - clamp(T / 1.1), K.still ? F.dip(T) : 0); box.h.style.opacity = stage ? (K.still ? 0 : ease((T - TURN + .2) / .2)) : h; /* small dark things vanish in the white too */ box.k.style.opacity = Math.max(k, out ? clamp(out / .35) : 0); const l = T > SAID[0] ? [SAID[0], SAID[1], WORDS.awake[1], '', WORDS.awake[0]] : lineAt(T); if (l && box.said !== l[2]) { box.said = l[2]; box.zh.textContent = l[2]; box.en.textContent = l[4]; } box.p.style.opacity = l ? clamp((T - l[0] + .1) / .4) * clamp((l[1] - T) / .4) : 0; }
  function skip() { if (on && !out) out = 1e-6; }
  function finish(how) { if (!on) return; on = false; if (how === 'skip') mine ? song?.stop(.5) : K.part('sound')?.waltz(false); raise(how === 'skip'); wake(1); release(); const f = done; done = null; f?.(how); }
  return {
    ready, pose, F, get T() { return T; }, get on() { return on; },
    play(f, { from = 0 } = {}) { if (on) return; if (!kit.land) return f?.('end'); /* the pictures did not come: the story goes on */ on = true; done = f; T = from; out = 0; awake = -1; curtain(); wake(0); mine ? song.play({ from }) : K.part('sound').waltz(true, { from }); },
    stop() { finish('skip'); },
    update(dt) { if (queue.length && !gone) return build(); if (!on) return; const n = Math.min(dt, .1), s = song.T; T += n; T += Math.abs(s - T) > .3 ? s - T : (s - T) * .12; /* smooth between two readings of the sound clock */ if (out) { out += n; if (out > .42) return finish('skip'); } if (T >= END) finish('end'); },
    late() { if (on) pose(T); },
    dispose() { if (gone) return; gone = true; finish('skip'); { const s = song; song = null; if (mine && s) setTimeout(() => s.dispose(), 2800); } /* the last tone rings on over the land */ release(); queue = []; light?.dispose(); L?.F.dispose(); F?.dispose(); F = L = null; },
  };
}

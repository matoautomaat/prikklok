// WOLKENTUIN, the Hundred-Year Night, a part: FILM 1, Elowen changes into who she really is (33 s). Owner: the castle art session. The shots: film1_shots.js, the stage: ../change/, how it was made: docs/style/change-method.md
//   create(K) -> { play(done), stop(), update(dt), dispose(), ready, T (its second, or null) }
//   play(done): done('end') or done('skip') exactly once. It has a place and a lens of its own and draws the whole picture itself, so the land behind it stands unseen; w.camera is not touched.
//   Its last picture (a drop hangs at the curl of her wing) is the first one of film 2: it stays for two more pictures after done('end'), so that nothing of the land shows in between.
//   dress(K, her) -> { update(dt), open(k), pose(open, beat), spot(x, y, low, side), tip(side), mesh, ready, dispose() }: her real wings on her figure in the land, for film 2 and the whole awake day
import { openStage } from '../change/stage.js';
import { wings } from '../change/wings.js';
import { createTrack } from '../../combat/finale_track.js';
import { createCurtain } from '../snow/curtain.js';
import { bytes } from '../../fetch.js';
import elowen from './film1_shots.js';
export const LONG = elowen.shots.at(-1).to, CHEST = [2, [0, 1.2519, .0129]]; // her chest: which bone, and where it is while she stands still
const SONG = { files: { 'ult/felowen.mp3': 1 }, get: () => bytes(new URL('../../assets/change/elowen.mp3', import.meta.url).href, { more: { priority: 'low' } }) };
const CSS = '.rosefilm.rosefilm.rosefilm{position:absolute;z-index:95;pointer-events:auto;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));min-width:44px;height:44px;padding:0 14px;border:0;background:none;color:#fff;font:600 14px/44px var(--sans,system-ui,sans-serif);opacity:.8;text-shadow:0 0 6px #1a0a2a,0 0 2px #1a0a2a}';

export function create(K, { stage = openStage } = {}) { // stage: another one, for a test
  const { w, X } = K, root = X.root || document.body, track = createTrack(X.audio, SONG), dark = createCurtain({ root, audio: () => X.audio }); let S = null, gone = false, on = null, own = null, left = 0, button = null;
  const ready = stage({ w, princess: elowen }).then(async s => { if (gone) return s.dispose(); await s.warm(); if (gone) return s.dispose(); S = s; }); ready.catch(e => console.warn('sky: rose film 1', e?.message)); track.unpack('elowen');
  let land = null, ended = 0; // land: the picture of the land itself. The next film may have put its own over ours in the meantime and gives ours back at its end: then the land has to be there, not nothing
  const back = () => { if (own) { if (w.render === picture) w.render = own; own = null; } button?.remove(); button = null; };
  function picture(dt) { // instead of the picture of the land
    if (!on) { if (!own || left-- <= 0 || performance.now() - ended > 400) { back(); if (w.render === picture) w.render = land; land?.call(w, dt); return; } S.draw(); return; }
    if (on.t > 0 || on.sound === undefined) { if (on.sound === undefined) on.sound = track.start('elowen', 0); }
    on.t += Math.min(dt, .1); track.follow(on.t); S.run(Math.min(on.t, LONG - 1e-3)); S.draw(); if (on.t >= LONG) over('end');
  }
  function over(how) { const o = on; if (!o) return; on = null; track.stop(); left = 2; ended = performance.now(); button?.remove(); button = null; if (how === 'skip') back(); if (dark.on || how === 'skip') dark.open(.3); o.done?.(how); }
  function skip() { const b = document.createElement('button'), s = document.createElement('style'); b.type = 'button'; b.className = 'rosefilm'; b.textContent = X.t?.lang === 'zh' ? '跳过' : 'Skip'; s.textContent = CSS; b.append(s); for (const k of ['pointerdown', 'touchstart']) b.addEventListener(k, e => e.stopPropagation(), { passive: true }); b.addEventListener('click', () => over('skip')); root.append(b); return b; }
  return {
    ready, get T() { return on ? on.t : null; }, get S() { return S; },
    play(done) {
      if (on || gone) return done?.('skip'); if (!S) return done?.('end'); /* it did not come: the story goes on without it */ track.unpack('elowen'); const o = on = { done, t: 0 }; button = skip();
      dark.close(.9).then(() => { if (on !== o) return; if (w.render !== picture) own = land = w.render; else own = land; w.render = picture; S.run(1e-4); dark.open(1.3); });
    },
    stop() { over('skip'); }, update() {},
    dispose() { if (gone) return; gone = true; over('skip'); back(); dark.dispose(); track.stop(); S?.dispose(); S = null; },
  };
}

// Her wings in the land. She stands; they breathe slowly, and now and then they beat once, softly
export function dress(K, her, { id = 'thorn' } = {}) {
  const { THREE: T, w, look } = K, a = new T.Vector3(); let W = null, gone = false, open = 0, want = .92, t = 0, set = null;
  const bone = (n, x = 0, y = 0, z = 0) => { const r = her.P.row(), o = CHEST[0] * 16, [p, q, s] = CHEST[1], b = p + x, c = q + y, d = s + z; return new T.Vector3(r[o] * b + r[o + 4] * c + r[o + 8] * d + r[o + 12], r[o + 1] * b + r[o + 5] * c + r[o + 9] * d + r[o + 13], r[o + 2] * b + r[o + 6] * c + r[o + 10] * d + r[o + 14]); };
  const ready = wings({ look, bone, own(o) { w.scene.add(o); o.visible = false; return o; } }, id, { fine: K.low ? 6 : 8 }).then(q => { W = q; if (gone) end(); }); ready.catch(e => console.warn('sky: rose wings', e?.message));
  function end() { if (!W) return; W.mesh.removeFromParent(); W.mesh.userData.end(); W = null; }
  return {
    ready, get mesh() { return W?.mesh ?? null; }, open(k) { want = k; return this; }, pose(o, beat = 0) { set = o === null ? null : [o, beat]; return this; }, // pose: exactly so, for a film; pose(null): by themselves again
    spot: (...q) => W?.spot(...q) ?? a.clone(), tip: side => W?.tip(side) ?? a.clone(),
    update(dt) { if (!W) return; t += dt; const there = her.P.on !== false && (her.P.shown ?? 1) > .02; open += (want - open) * (1 - Math.exp(-dt * 3)); const s = t % 7.3, one = s < 1.3 ? Math.sin(s / 1.3 * Math.PI) ** 2 * .34 : 0, o = set?.[0] ?? open; W.put(o, set?.[1] ?? (K.still ? -.1 : -.14 + .05 * Math.sin(t * 1.3) + one), t, { on: there ? her.P.shown ?? 1 : 0 }); },
    dispose() { gone = true; end(); },
  };
}

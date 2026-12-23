// ECHO ISLES: the last secret. When the fifth giant has bowed, De Maskerkoning steps out of the dark: first only two embers, then the lens
// sinks back and there he stands, his cloak falls still, and he bows to you. The lens is lent as in joinfilm.js, so it starts and ends in the
// picture you had. He is yours from the server already (core.js, owned.people); this only shows it, so nothing is lost when it is missed.
//   hold(): something else has the picture (a giant's scene), he waits for it
//   kingJoins({ w, C, me, fx, audio, ui, t, lens, from, hold }) -> Promise<boolean>      from: { x, z } of the giant: he does not come from inside it
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { createJoinFilm } from './joinfilm.js';

export const KING = 8.2, BOW = 3.7; // seconds: all of the picture, and when he bows
const ease = k => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * k * (k * (k * 6 - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k;
// where the lens hangs, t seconds on, seen along the line from him to you: close and low before his eyes, then back and a little round him
export function way(t, to, who, at, eye) {
  const k = ease((t - 1.5) / 2.0), a = to + mix(0.16, 0.52, k) - 0.03 * t, d = mix(0.95, 3.15, k) - 0.03 * t; at.set(who.x, who.y + mix(1.33, 0.90, k), who.z); eye.set(who.x + Math.sin(a) * d, who.y + mix(1.22, 0.62, k), who.z + Math.cos(a) * d); return 40;
}
// a flat place about three metres from you, as far as can be from the giant
export function placeFor(C, me, from) {
  let best = null; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = me.x + Math.sin(a) * 2.9, z = me.z + Math.cos(a) * 2.9; let flat = true; for (const k of [0.35, 0.7, 1, 1.25]) { const y = floorAt(C, mix(me.x, x, k), mix(me.z, z, k), me.y + 0.8); if (!(Math.abs(y - me.y) < 0.35)) flat = false; } if (!flat) continue; const far = from ? Math.hypot(x - from.x, z - from.z) : 0; if (!best || far > best.far) best = { x, z, y: floorAt(C, x, z, me.y + 0.8), far }; }
  return best;
}
export async function kingJoins({ w, C, me, fx, audio, ui, t, lens, from = null, hold = () => false, stopped = () => false }) {
  const at = placeFor(C, me, from), rest = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, ground: { look: 'stone' }, jumps: 0 }, say = () => { ui.say(t('find.masker'), { icon: 'crown', ms: 6500 }); };
  if (!at || !w.people?.make) { say(); return false; }
  const c = w.people.make('masker', { who: 'masker' }), film = createJoinFilm(lens), K = { x: at.x, y: at.y, z: at.z, yaw: Math.atan2(me.x - at.x, me.z - at.z), gx: 0, gz: 0 }; let T = -1, clock = 0, wait = 0, bowed = false, quiet = false, done = null; const end = new Promise(r => { done = r; });
  const whole = () => { let all = !!(c.model?.visible && c.look?.who === 'masker'); if (all) c.root?.traverse(o => { if (o.isMesh && !o.layers.mask) all = false; }); return all; }; // look.js keeps a part unseen until the graphics card is ready for it
  const stop = ui.each(dt => {
    clock += dt; if (stopped()) return done(false); let off = 0;
    if (T < 0) { off = 1; if (hold()) { wait = 0; clock = Math.min(clock, 8); } else if (whole() && ++wait > 3) { T = 0; film.play(K, me, { long: KING, way }); ui.quiet?.(quiet = true); audio?.play?.('gong', { vol: 0.5, pitch: 0.55 }); } else if (clock > 9) return done(false); }
    else { T += dt; if (!bowed && T > BOW) { bowed = true; ui.quiet?.(quiet = false); /* his line is in the same layer as the buttons */ w.people.play(c, 'wave', 0.35); audio?.play?.('finish'); say(); } if (T > BOW + 2.6) w.people.play(c, null); if (T > KING + 3) return done(true); }
    w.people.pose(c, off ? { ...rest, dead: 1 } : rest, K.x, K.y, K.z, K.yaw, dt, clock, K);
  });
  const ok = await end; stop(); film.stop(); if (quiet) ui.quiet?.(false); if (T > 0) fx?.burst?.('puff', K.x, K.y + 0.9, K.z, { n: 12, scale: 1.4 }); w.people.remove('masker'); if (stopped()) return false; if (!bowed) say(); return ok;
}

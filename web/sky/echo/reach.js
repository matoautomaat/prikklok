// CLOUD GARDEN: how far a simple phone sees. (web only; it knows nothing of the rules)
// The low picture left out whatever was small in the distance: a lamp or a bush of two metres was gone beyond forty-five. Most of the time there is room for it: so it is
// drawn further off as long as the picture stays light, and steps back softly before it costs a frame. Nothing to load, nothing to choose.
//   const R = createReach()
//   R.step(dt, { calls, triangles, on }) -> k    once a picture, with what the last one took. on: may it reach (you walk about: no fight, no film)     k: 0 as it was .. 1 as far as it goes
//   R.strain(sharp)   the pace had to draw less sharp: give the room back at once, and leave it for a while    R.clear()   another land
//   R.thrift          0..1: the other way round. The picture is heavy and there is nothing left to give back: what is far may be that much coarser (world.js, unseen.js, folk_draw.js), nothing is left out
//   far(T, k)         what the herds go by (world.js), a bit further
import { turn } from '../camera.js';

export const ROOM = { calls: [84, 90], triangles: [108000, 126000] }; // measured: all of it costs at most 5 calls and 17 thousand triangles, so it does not chase itself. Below the first number there is room, over the second it is too much; in between it stays as it is, so it never sways
export const HEAVY = [102000, 118000]; // triangles: over the second what is far gets coarser, under the first finer again. It saves at most 11 thousand (measured), less than there is between the two, so it does not chase itself either
const UP = .16, DOWN = .7, FIGHT = 1.2, REST = [6, 15, 40], TIRED = 60, KEEN = .8; // of the whole way in a second; seconds it stays put after a step back, longer each time; after strain; less sharp than this and the phone has no room at all
export function createReach() {
  let k = 0, thrift = 0, wait = 0, times = 0, good = 0, back = false, weak = false;
  return {
    hold: null, get k() { return k; }, get thrift() { return thrift; },
    step(dt, { calls = 0, triangles = 0, on = true } = {}) {
      if (this.hold != null) return k = this.hold; dt = Math.min(dt, .1); wait = Math.max(0, wait - dt); if (triangles > HEAVY[1]) thrift = Math.min(1, thrift + .5 * dt); else if (triangles < HEAVY[0]) thrift = Math.max(0, thrift - .1 * dt); const over = calls > ROOM.calls[1] || triangles > ROOM.triangles[1], room = calls < ROOM.calls[0] && triangles < ROOM.triangles[0];
      if (!on) { k = Math.max(0, k - FIGHT * dt); back = false; return k; }
      if (over || weak) { good = 0; if (k > 0 && over && !back) { back = true; wait = REST[Math.min(times++, REST.length - 1)]; } k = Math.max(0, k - DOWN * dt); return k; }
      back = false; if ((good += dt) > 90) times = 0; if (room && !wait) k = Math.min(1, k + UP * dt); return k;
    },
    strain(sharp) { weak = sharp < KEEN; if (!k) return; wait = TIRED; back = true; k *= .5; },
    ease(sharp) { weak = sharp < KEEN; }, // sharper again
    clear() { k = thrift = 0; wait = times = good = 0; back = false; },
  };
}
// tiny: how small a thing may be for its distance, sees: metres for what is not big. At k = 1 what medium has
const TINY = .012, SEES = 200, out = {};
export function far(T, k) { if (!k) return T; for (const n in T) out[n] = T[n]; out.tiny = T.tiny + (Math.min(T.tiny, TINY) - T.tiny) * k; out.sees = T.sees + (Math.max(T.sees, SEES) - T.sees) * k; return out; }
export const HERDS = 16; // so many metres further off the wild animals come and go

// ---- somebody is beside you: your own animal, a wild one, a guest, a friend. The lens steps aside a little, so you see the two of you next to each other, and stays as far off
// as ever: with cam.near of camera.js it also came one and a half metres closer, and with an animal always at your side you saw less all the time (the owner, 27-12).
// Stroking and talking bring a lens of their own. camera.js itself is part of the rules of a hunt (profile_version.js), so this stands beside it.
//   beside(cam, p, dt, near, L)   just before cam.follow(p, dt, L). near: { x, z } or nothing
const { atan2, hypot, max, min, exp, abs } = Math, clamp = (x, a, b) => min(b, max(a, x));
const speed = new WeakMap(); // how fast this lens turns now (cam.aside is taken: camera.js)
export function beside(cam, p, dt, near, { lookX = 0, lookY = 0, C = null, still = false, snap = false } = {}) {
  cam.near = null; if (!near || !C?.open || C.cow?.calm(p) || still || snap || lookX || lookY || cam.hands > 0 || !(p.ground || p.rail) || hypot(p.vx || 0, p.vz || 0) > 1.5) { speed.delete(cam); return; } // your own finger goes first; who walks has it behind him; and on the long road (calm) you stand still to time a jump: there it never turns by itself
  const b = turn(atan2(near.x - p.x, near.z - p.z) - cam.yaw), a = abs(b), s = b < 0 ? -1 : 1, d = a < .75 ? (a - .75) * s : a > 1.5 ? (a - 1.5) * s : 0; // not right behind you, where you would hide them, and never behind the lens
  let v = speed.get(cam) || 0; v += (clamp(d * 1.9, -.8, .8) - v) * (1 - exp(-4 * dt)); speed.set(cam, v); cam.yaw = turn(cam.yaw + v * dt);
}

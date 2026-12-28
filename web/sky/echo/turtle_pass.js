// WOLKENTUIN, the lands: on the way to a land the ship passes in front of the face of the great lion turtle that carries it. It hangs beside the way,
// turns its head and its eyes slowly after the ship, blinks, breathes. It fills the time in which the land is fetched; only the first time it lasts a little longer.
//   const P = passBy({ T, look, scene, key, veil, from, out, far, own })   from: where the ship lies { x, y, z }; out: the way out over the rim; far: the small one in the sky, hidden meanwhile; own: the one that carries the land you leave
//   P.bear   the way the ship goes      P.step(dt, u, ship) -> what the lens does (travel.js lens)      P.dispose()   the small one hangs there again
export const PASSES = { bellwater: 5.4 }; // s: how long the ship flies at least the first time
const AHEAD = 112, BESIDE = 44, UP = 66, BEND = 0.95, NECK = 92, LIFT = 11.5; // metres: its face from the berth, out and beside the way; how high the land on its back lies above the ship; from its middle to its face; how far the lens rises, to look over the sails into its eyes
const mists = new WeakMap(); // one mist for all passages of the same T: its skins are kept by the name of the mist, so a second one would never reach them
const soft = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

export function passBy({ T, look, scene, key, veil, from, out, far, own = null }) {
  if (!mists.has(T)) mists.set(T, { ...veil, own: true, id: veil.id + 'pass', value: { value: veil.value.value.clone() } });
  const veil_ = mists.get(T); veil_.value.value.set(5, 60, -58, -104); const G = T.whole(key, veil_), dx = Math.sin(out), dz = Math.cos(out), sx = -dz, sz = dx; // d: the way out, s: beside it, where the lens looks past the sails. The way bends a little from its face
  const face = { x: from.x + dx * AHEAD + sx * BESIDE, y: from.y + UP - 30, z: from.z + dz * AHEAD + sz * BESIDE }; let fx = -sx - dx * 0.62, fz = -sz - dz * 0.62; const l = Math.hypot(fx, fz); fx /= l; fz /= l; // it looks across the way, a little towards you
  G.group.position.set(face.x - fx * NECK, from.y + UP, face.z - fz * NECK); G.group.rotation.y = Math.atan2(-fz, fx); scene.add(G.group); far.group.visible = false;
  const eye = { x: from.x, y: from.y, z: from.z }; let seen = false, shut = false, clear = 0, legs; G.eye = eye;
  const w = Math.hypot(1, BEND), bx = (dx - sx * BEND) / w, bz = (dz - sz * BEND) / w; // the bent way
  return { bear: Math.atan2(-bx, -bz), group: G.group, live: G.live, face,
    step(dt, u, ship) {
      if (!look.isWaiting?.(G.group)) clear = Math.min(1, clear + dt / 1.3); const c = clear * clear, F = veil_.value.value; F.x = 5 + 255 * c; F.y = 60 + 3340 * c * c; // it comes out of the mist
      eye.x = ship.x; eye.y = ship.y + 2; eye.z = ship.z; if (!seen && u > 0.6) { seen = true; G.group.updateMatrixWorld(true); const [a, b] = G.live.glance({ x: from.x + bx * 80, y: ship.y + 12, z: from.z + bz * 80 }); G.live.look(a, b, 5.5, 20); } if (legs === undefined && u > 1.7) { legs = null; own?.traverse(o => { if (o.name === 'lt_limbs' && o.visible) { legs = o; o.visible = false; if (o.userData) o.userData.away = true; } }); } /* the legs under the land you leave: behind you now */ if (!shut && u > 2.6) { shut = true; G.live.close(0.35); }
      return { see: face, share: 0.62 * soft((u - 0.4) / 1.6), wide: 10 * soft((u - 1.4) / 2.4), up: 3.6 + LIFT * soft((u - 0.9) / 1.3) };
    },
    dispose() { if (legs) { legs.visible = true; if (legs.userData) legs.userData.away = false; } far.group.visible = true; G.dispose(); } };
}

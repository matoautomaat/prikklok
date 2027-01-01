// WOLKENTUIN, the great ship at its berth: loads it after the first picture, with its harbour and its captain, says what the one button does there and moves all of it.
// travel.js leads the trip itself and knows nothing of how the ship is made.
//   const D = createBerth({ ...what travel.js gets, word, fly, choose })
//   D.spot   where you stand when you arrive (x, y, z, face), before the gate with your back to the ship     D.sky   the way the others in the sky are counted from
//   D.notch  for the shell of the turtle     D.berth  where the ship lies     D.ready()  there and drawn: only then you can board
//   D.put(B)  D.seat(v)  D.aboard()  D.near()  D.steer(turn)  D.home()  D.update(dt, t, sailing)  D.dispose()     beat, open, calm: the wings and the rocking
import { createShip, berth as lies, onShip, outline, SEAT, floorOf, MASTS } from './ship.js';
import { createHarbour, harbourWood, plates, arrive } from './harbour.js';
import { harbour } from '../places/harbour.js';

const { sin, cos, abs, hypot, exp } = Math, SAILS = [[-5.7, 2.4, 3.2, 2.6, 10], [-0.6, 2.8, 5, 2.8, 13.4], [8.95, 1.7, 2.6, 3, 7.4]]; // where the paper hangs: z, how far to the sides, how far along, from y to y
// Is the picture of it made? Ask look.js itself: an empty layer mask does not say so, gather.js empties it as well (pieces it draws in one go), and then the ship was never ready and nobody could travel
export const shown = (look, g) => !look.isWaiting?.(g);
export const BOARD = 1.1; // this near a small sign the button goes straight to its land. It was 1.5: then the two beside the gangway took it from who walks up to the ship
// the ship from the side, for the veil of clouds
export const SHIP = `<svg viewBox="-4 0 108 97" width="180%" style="display:block;margin:-10% 0 0 -40%"><g stroke="#4b2f2a" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M34 62V18M56 62V3M80 58V25" stroke-width="2.4"/><path d="M36 55C28 45 27 32 35 21 47 26 51 37 50 55ZM58 57C48 41 48 22 57 5 74 14 80 35 76 57ZM81 55C78 45 78 36 81 27 90 32 93 42 92 55Z" fill="#fff1d6"/><path d="M31 35C36 30 43 32 49 40 47 31 42 25 35 21ZM51 27C60 20 71 25 78 36 75 21 67 10 57 5ZM79 36C83 33 88 35 91.500 41 90 34 86 30 81 27Z" fill="#f2a184"/><path d="M29 45Q40 42 50.500 48M50.500 41Q65 37 78 46M79 45Q86 43 92.500 48" fill="none" stroke-width=".9"/><path d="M12 60C24 66 78 68 97 56 95 74 84 84 58 84 34 84 20 78 12 60Z" fill="#a8693f"/><path d="M12 60C24 66 78 68 97 56L96 62C78 73 26 72 14.500 65Z" fill="#3f8f8c"/><path d="M13.500 63C4 58 2 48 6.500 40L0 38.500C5 31 14 32 15 39 15 46 14 50 21 63Z" fill="#fdf6e4"/><path d="M88 58V50M85.500 50H90.500" fill="none"/><path d="M86.300 57.500V53.200Q88.300 51 90.300 53.200V57.500Z" fill="#2f7476"/><circle cx="88.300" cy="50.300" r="1.900" fill="#d9a074" stroke-width=".8"/><path d="M85.900 49.400H90.700L90 47.700H86.700Z" fill="#2f6e70" stroke-width=".7"/></g><g fill="#ffd877"><circle cx="30" cy="75" r="2.200"/><circle cx="44" cy="78" r="2.200"/><circle cx="58" cy="78.500" r="2.200"/><circle cx="72" cy="76" r="2.200"/><circle cx="1.500" cy="45" r="3"/><circle cx="99" cy="51" r="3"/></g><g fill="#ffd877" opacity=".3"><circle cx="1.500" cy="45" r="6.500"/><circle cx="99" cy="51" r="6.500"/></g></svg>`;

export function createBerth({ C, w, me, look, pieces, root, lang, here, from, word, fly, choose }) {
  const H = C.harbour || harbour(C, here), L = lies(H), scene = w.scene, camera = w.camera, tier = look.tier?.name || look.tier || 'medium', far = tier === 'low' ? 26 : tier === 'high' ? 80 : 38, ox = sin(H.yaw), oz = cos(H.yaw);
  const spot = arrive({ ...C, harbour: H }), wood = C.harbour?.wood ? [] : harbourWood({ ...C, harbour: H }).map(q => C.more?.(q)) /* the game puts it there itself, the service too: places/wharf.js */, signs = plates(H, here); // you walk up the gangway and stand on the deck from the first moment, also while the picture still comes in
  let ship = null, port = null, captain = null, gone = false, seen = false, tries = 0, whole = 0, wait = 0.9, on = 0, still = 0, B = { ...L, tilt: 0, bank: 0 };
  const put = q => { if (q) B = q; if (ship) { ship.group.position.set(B.x, B.y, B.z); ship.group.rotation.set(B.tilt || 0, B.yaw, B.bank || 0, 'YXZ'); } };
  async function build() {
    wait = 1e9; try {
      const s = await createShip({ look, pieces, tier, far }); if (gone) return s.dispose(); ship = s; put(); port = createHarbour({ C, here, lang, ship: s, look }); w.opens?.(port.group, port.signs); /* CLEAR: signs and posts */ s.group.userData.first = port.group.userData.first = true; scene.add(s.group, port.group); look.meet?.();
      const m = await import('./captain.js'); if (gone) return; const k = await m.createCaptain({ look, ship: s, root, camera, lang, me }); if (gone) k.dispose(); else captain = k;
    } catch (e) { console.warn('sky: the ship', e?.message); if (!ship && ++tries < 4) wait = 6 * tries; }
  }
  if (from) build(); // you came with it: it is there when the clouds open. Else it comes after the first picture
  const drawn = g => shown(look, g);
  const aboard = () => { const [a, b] = onShip(L, me.x, me.z); return outline(a, b) < 0.3 && abs(me.y - L.y - floorOf(b)) < 1.6; };
  return {
    H, spot, sky: here === 'isles' ? -0.2 : H.yaw, notch: { yaw: H.yaw, x: L.x, z: H.z, wide: 15 }, berth: { x: L.x, y: L.y, z: L.z, yaw: L.yaw }, put, aboard,
    get group() { return ship?.group; }, get ship() { return ship; }, get captain() { return captain; }, get port() { return port; }, set beat(v) { if (ship) ship.beat = v; }, set open(v) { if (ship) ship.open = v; }, set calm(v) { still = v; },
    ready: () => seen,
    seat(v) { if (ship) v.copy(ship.at(SEAT)); }, steer(v) { if (ship) ship.steer = v; }, leave() { if (ship) ship.reach = 1e9; captain?.tell('go'); },
    home() { still = 0; if (ship) { ship.beat = ship.open = ship.steer = 0; ship.reach = far; } },
    near() { // what the button does: before the sign of a land straight to it, anywhere else on the quay or on board the map with all of them
      let best = BOARD, n = null; for (const q of signs) { const d = hypot(me.x - q.fx, me.z - q.fz); if (d < best && abs(me.y - q.y) < 1.2) { best = d; n = { id: 'boat.' + q.key, d: Math.max(0.3, d * 0.5), icon: 'ship', label: word('to', lang) + word(q.key, lang), x: q.x, z: q.z, use: () => fly(q.key) }; } } if (n) return n;
      const a = (me.x - H.x) * oz - (me.z - H.z) * ox, b = (me.x - H.x) * ox + (me.z - H.z) * oz; return a > -2.4 && a < 5.2 && b > -1.7 && b < 4.2 && abs(me.y - H.y) < 1.7 || aboard() ? { id: 'boat', d: 1.1, icon: 'ship', label: word('board', lang), at: null, x: L.x, z: L.z, use: choose } : null;
    },
    update(dt, t, sailing) {
      if ((wait -= dt) < 0) build(); if (!ship) return; seen ||= (whole = port && drawn(ship.group) && drawn(port.group) ? whole + dt : 0) > 0.5; on += ((!sailing && aboard() ? 1 : 0) - on) * (1 - exp(-dt * 5)); ship.calm = sailing ? still : on; if (!sailing) ship.steer = 0.35 * sin(t * 0.33) + 0.12 * sin(t * 0.9); ship.night = look.U?.night?.value || 0; ship.update(dt, t, camera.position); captain?.update(dt, t, sailing);
      const c = camera.position, [x, z] = onShip(B, c.x, c.z), y = c.y - B.y; ship.sails.visible = sailing || on < 0.3 || !SAILS.some(([m, wide, long, y0, y1]) => abs(z - m) < long && abs(x) < wide && y > y0 && y < y1); // the lens hangs in a sail: then you see yourself, not the cloth
      { const [a, b] = onShip(B, me.x, me.z), dx = a - x, dz = b - z, l = dx * dx + dz * dz || 1; ship.mast = sailing ? 0 : MASTS.reduce((s, [m, r], i) => { const u = (-x * dx + (m - z) * dz) / l; return u > -0.1 && u < 0.97 && hypot(x, z - m) < 14 && hypot(x + dx * u, z + dz * u - m) < r + 0.4 ? s | 1 << i : s; }, 0); } // and a mast between you and the lens steps aside
    },
    dispose() { gone = true; wood.forEach(q => q?.away?.()); captain?.dispose(); port?.dispose(); ship?.dispose(); import('../look.js').then(m => m.forgetPacks?.(/^(?!.*\/ship\.pack)/)).catch(() => {}); },
  };
}

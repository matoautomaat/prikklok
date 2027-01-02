// WOLKENTUIN, the captain of the great ship: stands at the wheel, holds it with both hands and really steers it, looks at who comes near, nods and says one short thing.
//   const K = await createCaptain({ look, ship, root, camera, lang, me })     ship: ship.js createShip; K.tell('go')     K.update(dt, t, sailing)     K.dispose()
// The body: art/sky/captain.py, assets/captain.pack, moved by village_body.js. It hangs in the ship, so all its numbers are metres of the ship and it sails along by itself.
import { balloonRoom } from './tales/clear.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createBodies, G } from './village_body.js';
import { breather } from './crowd_pack.js';
import { CAPTAIN, WHEEL } from './ship.js';

const { sin, cos, PI, max, min, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v)), saw = (v, p) => v - p * Math.round(v / p);
export const LINES = {
  hello: [['Welcome aboard!', '欢迎上船！'], ['Where shall we go?', '想去哪儿？'], ['Nice wind today.', '今天的风真好。'], ['Come on, there is plenty of room.', '上来吧，地方大着呢。']],
  go: [['Off we go!', '出发啦！'], ['Anchors up!', '起锚！']], there: [['We are here. See you soon!', '到啦，回头见！']], wind: [['Too much wind. Try again later.', '风太大了，等会儿再走。']],
};
export function balloonCss(doc) { if (doc.getElementById('sky-cap-css')) return; const s = doc.createElement('style'); s.id = 'sky-cap-css'; s.textContent = '.sky[data-view=book] .sky-cap{visibility:hidden}' /* never over a page of the book */ + '.sky-cap{position:absolute;left:0;top:0;z-index:4;max-width:min(60vw,260px);padding:7px 13px 8px;border-radius:17px;background:rgba(255,252,243,.95);color:#3b3344;font:500 16px/1.35 var(--serif,serif);text-align:center;box-shadow:0 3px 14px rgba(40,40,80,.22);opacity:0;transition:opacity .25s;pointer-events:none;will-change:transform}.sky-cap.on{opacity:1}.sky-cap::after{content:"";position:absolute;left:calc(50% + var(--tail,0px));bottom:-6px;width:13px;height:13px;margin-left:-6.5px;background:inherit;transform:rotate(45deg);border-radius:3px}'; doc.head.append(s); }

export async function createCaptain({ look, ship, root, camera, lang, me }) {
  const B = await createBodies(look, [{ id: 'c1', with: [], gait: {} }], { pack: 'captain', breath: breather() }), P = B.all[0], zh = lang === 'zh' ? 1 : 0, eye = new THREE.Vector3(), you = new THREE.Vector3(), V = new THREE.Vector3(), doc = root.ownerDocument;
  [P.x, P.y, P.z] = CAPTAIN; P.yaw = PI; P.on = true; P.hidden = false; P.goals(); P.snap(); ship.near.add(B.group); balloonCss(doc); const hang = balloonRoom(doc);
  const e = doc.createElement('div'); e.className = 'sky-cap'; root.append(e); let shown = false, whole = 0, T = 0, talk = 0, left = 0, nod = 0, met = 0, n = 0, looks = 2, lx = 0, dead = false;
  const R = 0.5 / P.size, wy = (WHEEL[1] - CAPTAIN[1]) / P.size, wz = (CAPTAIN[2] - WHEEL[2]) / P.size - 0.05;
  function tell(k) { const l = LINES[k]; if (!l || dead || !shown) return; e.textContent = l[n++ % l.length][zh]; left = 2.8; talk = 1.5; }
  function pose(dt, sailing) {
    const g = P.g, d = hypot(you.x - P.x, you.z - P.z), turn = ship.turn; P.goals(); P.toes = 0.3; g[G.lean] = 0.10; g[G.brow] = 0.5; g[G.sx] = 1.25; g[G.sy] = 1.1;
    for (const [side, off] of [['R', 0.2], ['L', -0.2]]) { const r = saw(turn + off, PI / 4) * (side === 'R' ? 1 : -1), a = 0.42 + r; P.hand(side, R * cos(a), wy + R * sin(a), wz, 'fist'); } // the hands go along with the spokes, and one after the other take the next one
    g[G.twist] = clamp(-turn * 0.10, -0.16, 0.16); g[G.side] = clamp(turn * 0.05, -0.08, 0.08);
    if ((looks -= dt) < 0) { const r = (sin(T * 91.7) * 43758.5) % 1; looks = 2.2 + Math.abs(r) * 3; lx = r * 0.7; } g[G.yaw] = sailing ? lx * 0.35 : lx; g[G.down] = 0.02; // over the bow, and round the sky
    if (d < 9 && (!sailing || talk > 0)) { const dx = you.x - P.x, dz = you.z - P.z, a = atan2(-dx, -dz), b = you.y + 1.4 - P.y - 1.5; g[G.yaw] = clamp(a, -1.25, 1.25); g[G.down] = clamp(-atan2(b, hypot(dx, dz)), -0.4, 0.5); g[G.twist] += clamp(a, -1, 1) * 0.12; g[G.sx] = 1.4; }
    if (!sailing && d < 6.5 && shown) { if (met <= 0) { nod = 1.3; tell('hello'); } met = 30; } else met -= dt; // one hello, and again when you have been away for a while
    if (nod > 0) { nod -= dt; g[G.down] += 0.26 * max(0, sin((1.3 - nod) * 9)); g[G.joy] = 0.7; }
    if (talk > 0) { talk -= dt; g[G.tx] = 0.8; g[G.ty] = max(0, 0.45 + 0.4 * sin(T * 13)) * (sin(T * 4.1) > -0.6 ? 1 : 0); }
  }
  const drawn = () => !look.isWaiting?.(ship.group); // as in berth.js: never by the layers, gather.js empties those too when it joins the pieces, and then he never greeted. Nobody speaks before you see them and the ship (half a second long, for it takes them a frame later)
  return {
    B, P, tell, get speaks() { return left > 0; },
    update(dt, t, sailing = false) {
      T = t; left -= dt; shown ||= (whole = drawn() ? whole + dt : 0) > 0.5; if (!ship.far) { ship.near.updateWorldMatrix(true, false); ship.near.worldToLocal(eye.copy(camera.position)); ship.near.worldToLocal(you.set(me.x, me.y, me.z)); pose(dt, sailing); B.light?.(look.U?.night?.value || 0); B.update(dt, eye, () => true, true); }
      V.copy(ship.at([CAPTAIN[0], CAPTAIN[1] + 2.05, CAPTAIN[2]])); const near = V.distanceTo(camera.position) < 26; V.project(camera); const on = left > 0 && near && V.z < 1 && Math.abs(V.x) < 1.1 && V.y < 1.3; if (e.classList.contains('on') !== on) e.classList.toggle('on', on);
      if (on) { const W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight, h = e.offsetWidth / 2 + 8; hang(e, clamp((V.x + 1) / 2 * W, h, W - h), clamp((1 - V.y) / 2 * H - 10, e.offsetHeight + 56, H - 150), (1 - V.y) / 2 * H, W); }
    },
    dispose() { dead = true; e.remove(); B.dispose(); },
  };
}

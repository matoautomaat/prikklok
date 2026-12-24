// Display the confirmed item only. No inventory or roll takes place here.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { forge, weapon, disposeMesh } from './view_gear.js';

const colors = [0xffffff, 0x66ee8d, 0x49b8ff, 0xd887ff, 0xffc447, 0xff244d, 0x91fff5, 0xc07dff];
function jewel(col) {
  const { gem, loft, build } = forge();
  gem(0, .13, 0, .19, .32, col);
  loft([[.1,.19],[.138,.22],[.163,.19]], [0xf8c575, 0xfffbc3]);
  gem(0, .43, 0, .042, .076, 0xffffff);
  return build('combat-treasure');
}

export function createDrop(scene, music) {
  const rise = new T.Vector3(), dir = new T.Vector3(), spot = new T.Vector3();
  let time = 0, item, color, bright;
  function clear() { if (item) disposeMesh(item); item = null; }
  function show(x, y, z, loot) {
    if (!loot || !Number.isFinite(x + y + z)) return;
    clear(); spot.set(x, y, z); time = 0;
    bright = loot.rarity >= 4; color = colors[loot.rarity] ?? 0xffffff;
    item = loot.slot === 'weapon' || loot.family === 'shield' ? weapon(loot.family, loot.tint) : jewel(color);
    item.visible = false; scene.add(item);
    music.cue({ type: 'drop', bright });
  }
  function draw(dt, ink) {
    if (!item) return;
    time += dt;
    if (time >= 2.2) { clear(); return; }
    const k = Math.min(1, time * 4.5, (2.2-time)*3), turn = time * 4.5;
    item.visible = true; item.position.copy(spot);
    item.position.y += k * (.87 + .112 * Math.sin(turn));
    item.rotation.set(.24, turn, -.36); item.scale.setScalar(k);
    ink.loop(spot, .13, k * (.64 + Math.sin(turn) * .083), .213, color, .99);
    for (let i = 0; i < (bright ? 7 : 2); i++) {
      const t = turn + i * 4.09, u = (time * .94 + i * .357) % 1;
      rise.set(spot.x + Math.sin(t) * .33, spot.y + 1.77 * u, spot.z + Math.cos(t) * .33);
      ink.speck(rise, dir.set(0, 1.45, 0), i % 2 ? color : 0xffffff, .21, .051);
    }
    if (!bright) return;
    rise.copy(spot); rise.y += k * 5.47;
    ink.stroke(spot, rise, .65 * k, color, .21 * k, .078);
    ink.stroke(spot, rise, .21 * k, color, .91 * k, .031);
    ink.stroke(spot, rise, .07 * k, 0xffffff, k, .02);
    ink.loop(spot, .29, k * .8, .073, 0xffedcc, .8, turn, 4.83, .16);
  }
  return { show, draw, clear, get active() { return !!item; } };
}

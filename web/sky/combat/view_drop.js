// What the service has confirmed lies on the ground for a moment. Display only: no inventory, no roll, nothing to pick up, it is yours already.
//   0 - 180 ms it falls and lands in a glow · 180 - 900 ms a shaft of light rises · after 2.2 s the thing itself is in your bag · its mark stays up to 6 s
// Every tier also has its own shape on the ground, so it reads without colour or sound. 5 to 7 keep the look they had.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { forge, weapon, disposeMesh } from './view_gear.js';

const { sin, cos, PI, min, max } = Math;
const colors = [0xffffff, 0x66ee8d, 0x49b8ff, 0xd887ff, 0xffc447, 0xff244d, 0x91fff5, 0xc07dff];
export const LAND = .18, RISEN = .9, THING = 2.2, STAY = 6, GAP = .24, MOST = 3;
// h: metres of light. n, step: the corners of its shape and how they are joined (4,1 a diamond; 6,2 two triangles; 8,3 a star).
export const TIER = [{ h: 0 }, { h: 0 }, { h: .8, n: 4, step: 1 }, { h: 1.4, n: 6, step: 2 }, { h: 2.1, n: 8, step: 3 }, { h: 5.47, n: 10, step: 3 }, { h: 5.47, n: 12, step: 5 }, { h: 5.47, n: 7, step: 3 }];
function jewel(col) {
  const { gem, loft, build } = forge();
  gem(0, .13, 0, .19, .32, col);
  loft([[.1,.19],[.138,.22],[.163,.19]], [0xf8c575, 0xfffbc3]);
  gem(0, .43, 0, .042, .076, 0xffffff);
  return build('combat-treasure');
}

export function createDrop(scene, music) {
  const rise = new T.Vector3(), dir = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), finds = [];
  let rest = 0; // so long the next sound waits
  const away = f => { if (f.item) disposeMesh(f.item); f.item = null; };
  function clear() { for (const f of finds) away(f); finds.length = rest = 0; }
  // loot: a row of ITEMS. double: you had it, it became dust: only a quiet glint, the card says what you got.
  function show(x, y, z, loot, { double = false } = {}) {
    if (!loot || !Number.isFinite(x + y + z)) return;
    while (finds.length >= MOST) away(finds.shift());
    const tier = double ? 0 : TIER[loot.rarity] ? loot.rarity : 0, color = double ? 0xffe7ae : colors[loot.rarity] ?? 0xffffff;
    const arms = loot.slot === 'weapon' || loot.family === 'shield', item = double ? null : arms ? weapon(loot.family, loot.tint) : jewel(color);
    if (item) { item.visible = false; scene.add(item); }
    finds.push({ spot: new T.Vector3(x, y, z), tier, color, item, arms, t: 0, told: tier < 2 });
  }
  // One sound at a time: of what has just landed the best goes first, the others a little later.
  function speak(dt) {
    rest = max(0, rest - dt); if (rest > 0 || !finds.some(f => !f.told && f.t >= LAND)) return;
    const best = finds.filter(f => !f.told).reduce((p, q) => q.tier > p.tier ? q : p);
    best.told = true; rest = GAP; music.cue({ type: 'drop', tier: best.tier, bright: best.tier >= 5 });
  }
  function shape(f, ink, r, alpha) {
    const { n, step } = TIER[f.tier]; ink.loop(f.spot, .07, r * (n ? 1.12 : .6), n ? .05 : .035, f.color, alpha * (n ? .8 : .55));
    if (!n) return;
    for (let i = 0; i < n; i++) {
      const p = i * 2 * PI / n, q = (i + step) * 2 * PI / n;
      a.set(f.spot.x + r * sin(p), f.spot.y + .08, f.spot.z + r * cos(p)); b.set(f.spot.x + r * sin(q), f.spot.y + .08, f.spot.z + r * cos(q));
      ink.stroke(a, b, .04, f.color, alpha); ink.stroke(a, b, .014, 0xffffff, alpha * .8);
    }
  }
  // The look of 5 to 7, as it was.
  function royal(f, ink, { reduced }) {
    const { spot, color, t } = f; if (t >= THING) return;
    const k = min(1, t * 4.5, (THING - t) * 3), turn = t * 4.5;
    f.item.position.copy(spot); f.item.position.y += k * (.87 + .112 * sin(turn));
    f.item.rotation.set(.24, turn, -.36); f.item.scale.setScalar(k);
    ink.loop(spot, .13, k * (.64 + sin(turn) * .083), .213, color, .99);
    if (!reduced) for (let i = 0; i < 7; i++) {
      const q = turn + i * 4.09, u = (t * .94 + i * .357) % 1;
      rise.set(spot.x + sin(q) * .33, spot.y + 1.77 * u, spot.z + cos(q) * .33);
      ink.speck(rise, dir.set(0, 1.45, 0), i % 2 ? color : 0xffffff, .21, .051);
    }
  }
  function beam(f, ink, k, fade) {
    const { spot, color } = f, royal = f.tier >= 5, w = royal ? 1 : .3 + f.tier * .08; if (!(k > 0) || !(fade > 0)) return;
    rise.copy(spot); rise.y += k * TIER[f.tier].h;
    ink.stroke(spot, rise, .65 * w, color, .21 * fade, .078);
    ink.stroke(spot, rise, .21 * w, color, .91 * fade, .031);
    ink.stroke(spot, rise, .07 * w, 0xffffff, fade, .02);
    if (royal) ink.loop(spot, .29, k * .8, .073, 0xffedcc, .8 * fade, f.t * 4.5, 4.83, .16);
  }
  // calm: you are in a fight again. Then no light stands in the picture, only the mark on the ground.
  function draw(dt, ink, { low = false, reduced = false, calm = false } = {}) {
    if (!finds.length) return;
    for (const f of finds) f.t += dt;
    speak(dt);
    for (let i = finds.length - 1; i >= 0; i--) {
      const f = finds[i], { t, spot, item, tier } = f, stay = tier < 2 ? THING : STAY;
      if (t >= stay) { away(f); finds.splice(i, 1); continue; }
      if (t >= THING) away(f);
      const down = min(1, t / LAND), end = min(1, (stay - t) / (tier < 2 ? .5 : 1.2));
      if (f.item) {
        item.visible = true;
        if (tier >= 5) royal(f, ink, { reduced: reduced || calm });
        else {
          const k = min(1, .4 + down * .6, (THING - t) * 4), lift = (1 - down * down) * 1.1; // it falls, lies still, and shrinks into its light
          item.position.set(spot.x, spot.y + lift + (f.arms ? .13 : .02), spot.z); item.scale.setScalar(max(.001, k));
          if (f.arms) item.rotation.set(PI / 2 - .12, (i + 1) * 1.9 + (1 - down) * 3, 0); else item.rotation.set(0, t * .9, 0);
        }
      }
      if (down >= 1 || tier >= 5) shape(f, ink, min(1, .5 + (t - LAND) * 4) * .46, end * (t > THING ? .75 : 1));
      if (t > LAND && t < LAND + .3 && !reduced) { // the glow of landing
        const u = (t - LAND) / .3; ink.loop(spot, .1, .2 + u * (.4 + tier * .12), .16 * (1 - u) + .01, tier ? f.color : 0xffffff, .8 * (1 - u));
        if (!f.lit && !calm) { f.lit = true; ink.burst(rise.copy(spot).setY(spot.y + .15), f.color, tier < 2 ? 2 : low ? 4 : 4 + tier * 2, .5, 4); }
      }
      if (TIER[tier].h && !calm) { const u = tier >= 5 ? min(1, t * 4.5) : min(1, max(0, t - LAND) / (RISEN - LAND)); beam(f, ink, 1 - (1 - u) ** 2, tier >= 5 ? min(1, max(0, (THING - t) * 3)) : t < THING ? 1 : max(0, 1 - (t - THING) / 1.4)); }
    }
  }
  return { show, draw, clear, get active() { return finds.length > 0; } };
}

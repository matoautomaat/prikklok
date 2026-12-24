// Plays a crowded stretch on the stand-in island with the test player, in pieces, and can play every piece again.
import { makeGround, BEACONS, PATHS, WAYS } from './_storm_ground.mjs';
import { createBot } from './_storm_bot.mjs';
import { stormPath } from '../../web/sky/storm/rules/path.js';
import { checkPiece } from '../../web/sky/storm/rules/check.js';
import { spawn, living, scatter } from '../../web/sky/storm/rules/crowd.js';
import { addLine, route } from '../../web/sky/storm/rules/lines.js';
import { cut } from '../../web/sky/storm/rules/cut.js';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
const KINDS = ['vonkel', 'dakko', 'tingel', 'vliero', 'theepo', 'geodor'];

// Always twelve, new ones along the paths of the beacon of the moment. All of it hangs on the run itself, so it can be played again.
export function rules(F, tell = {}) {
  F.hooks.push({ id: 'test', step() {
    const at = Math.floor(F.frame / 2400) % 5, b = BEACONS[at];
    if (F.frame % 20 === 0 && living(F) < 12) {
      const near = PATHS.slice().sort((a, c) => Math.hypot(a[1][0] - b.x, a[1][1] - b.z) - Math.hypot(c[1][0] - b.x, c[1][1] - b.z)), w = near[F.born % 2], k = F.born;
      spawn(F, { species: KINDS[k % 6], x: w[0][0] + k % 3, y: 3, z: w[0][1], way: [{ x: w[1][0], z: w[1][1] }, { x: b.x + k % 4, z: b.z + 3 }], max: 70, pack: k >> 2, level: 4 });
    }
    if (F.hero.hp < 25) F.hero.hp = F.hero.max; // the test goes on
  }, event(_, ev) { tell[ev.type] = (tell[ev.type] || 0) + 1; } });
}
const mark = F => [F.frame, F.t, F.player.x, F.player.y, F.player.z, F.player.yaw, F.hero.hp, ...F.enemies.flatMap(e => [e.id, e.x, e.y, e.z, e.hp, e.stagger])];
export function play({ seed = 1, minutes = 2, piece = 3600 * 2.5, look = null, late = 15 } = {}) {
  const C = makeGround(), stats = statsOf(heroOf({})), tell = {}, pieces = [];
  const P = stormPath({ C, start: { x: -40, y: C.solids[0].top(-40, 8), z: 8, yaw: 1.5 }, seed, stats }), { F, W } = P;
  rules(F, tell);
  addLine(F, 0, 2, route(BEACONS, WAYS, 0, 2)); addLine(F, 2, 4, route(BEACONS, WAYS, 2, 4));
  const bot = createBot(F, { seed, late }), N = minutes * 3600;
  let state = cut(F, W), from = 0;
  for (let n = 1; n <= N && !F.result; n++) {
    P.advance(bot(BEACONS[Math.floor(F.frame / 2400) % 5]));
    look?.(F, P, n);
    if (n - from >= piece || n === N) { const end = mark(F); pieces.push({ state, tape: P.piece(), steps: n - from, end }); state = cut(F, W); from = n; }
  }
  return { pieces, info: { frame: F.frame, result: F.result, ...tell } };
}
export function replay(one, C = makeGround()) { return checkPiece({ C, state: one.state, tape: one.tape, attach: P => { rules(P.F); return { end: null }; } }); }

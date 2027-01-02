// 67 Heart of the Gale in a fight, the short film of 2.6 seconds (the long one, at three charges or for the last blow: finale_67.js). Leaves, dust and drops come in round you and turn, a glow grows in the body; for a moment all of it
// hangs still round a small bubble of wind; then you open both arms, the bubble swells into a dome that runs out over the ground, and everybody it reaches is thrown high. From a giant pieces break off, in the colours of its own stone.
// All of it on the beats of the rules (rt_does_gale.js) and painted by gale_look.js. The lens: spell_scene.js · the sound: sound_more_gale.js · friends see it too: echo/mates_vast.js.
import { clamp, smooth, mix } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
import { dome, wall, ribbons, drift, CRUST, JADE, PALE } from './gale_look.js';
const { sin, min, max, hypot } = Math, K = 1 / 60, W = SPELLS[67], GONE = W.burst + 150, span = (n, a, b) => smooth((n - a) / (b - a)), soft = x => smooth(clamp(x));
const set = (row, l, k = 1) => { k = clamp(k); for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); };
//            blade       right arm        chest          weight        left arm
export const STILL = [-.55, -.85, -.35, -1.15, .75, 0, -.03, 0, 0, .01, 0, .35, -1.15, .75], HEART = [.25, 1.05, .30, -.22, .30, 0, .17, 0, 0, .11, 0, -.32, -.24, .30], DEEP = [.30, .95, .34, -.34, .22, 0, .30, 0, 0, .22, -.02, -.36, -.36, .22],
  WIDE = [-1.60, .55, -1.48, .22, 1, 0, -.24, 0, 0, .10, .05, 1.48, .22, 1], AFTER = [-1.25, -.15, -1.15, -.25, .9, 0, -.08, 0, 0, .05, 0, 1.15, -.25, .9], HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26];
POSE[67] = (row, a, t) => {
  const n = t / K; set(row, STILL, span(n, 0, 12)); set(row, HEART, span(n, W.wind + 4, 40)); set(row, DEEP, span(n, W.hush - 14, W.hush + 4)); set(row, WIDE, span(n, W.burst - 7, W.burst + 2)); if (n > W.burst && n < W.free) row[7] += .012 * sin(t * 39) * (1 - span(n, W.burst, W.burst + 40)); set(row, AFTER, span(n, W.burst + 24, W.free - 4)); set(row, HOME, span(n, W.free - 8, W.busy));
};
export default { ids: [67], make(kit) {
  const V = kit.V, a = V(), b = V(); let on = null, M = null; // on: { n, reach, x, y, z, yaw, hit: [{ id, d, done }], burst }
  function build() { const L = kit.look?.U, low = kit.low; M = { shell: dome(low), heart: dome(true, true), dust: wall(low, L), air: ribbons(low ? 12 : 20), leaf: drift('leaf', low ? 38 : 76, L), drop: drift('drop', low ? 14 : 30, L), stone: drift('stone', low ? 16 : 32, L), chip: drift('chip', low ? 16 : 26, L) }; for (const o of Object.values(M)) kit.scene.add(o.mesh); }
  const hide = () => { if (M) for (const o of Object.values(M)) o.mesh.visible = false; };
  function begin(q, reach) {
    on = { n: W.wind, reach, x: q.x, y: kit.ground(q.x, q.z, q.y), z: q.z, yaw: q.yaw || 0, hit: [], burst: false }; if (!M) build(); const floor = (x, z) => kit.ground(on.x + x, on.z + z, on.y) - on.y;
    for (const k of ['leaf', 'drop', 'stone']) M[k].lay(floor, reach * .8); for (const k of ['leaf', 'drop', 'stone', 'air']) M[k].U.at.value.set(on.x, on.y, on.z); M.air.U.far.value = reach * .8;
  }
  function giant(e) { const tall = kit.tall?.(e) || 3.4; M.chip.dye(CRUST[e.boss]); M.chip.near(max(.8, tall * .42), tall, clamp(tall / 3.6, .7, 1.7)); M.chip.U.at.value.set(e.x, e.y, e.z); const d = hypot(e.x - on.x, e.z - on.z) || 1; M.chip.U.way.value.set((e.x - on.x) / d, 0, (e.z - on.z) / d); }
  function draw(n) {
    const t = kit.age, burst = on.burst ? (n - W.burst) * K : -1, g = span(n, W.wind + 2, W.hush - 4), end = 1 - span(n, GONE - 40, GONE), still = span(n, W.hush - 6, W.hush) * (on.burst ? 0 : 1), clock = t * (1 - still) + on.held * still; if (still < .5) on.held = t; // the hush: what turns stands still
    kit.chest(a, null); kit.as(67);
    for (const k of ['leaf', 'drop', 'stone']) { const q = M[k]; q.mesh.visible = end > .01; q.U.t.value = clock; q.U.g.value = g; q.U.b.value = burst; q.U.k.value = end * span(n, W.wind, W.wind + 10); }
    M.air.mesh.visible = burst < 1.1; M.air.U.t.value = clock; M.air.U.g.value = g * (1 - .8 * still); M.air.U.b.value = burst; M.air.U.k.value = .9;
    const glow = span(n, W.wind, W.hush) * (1 - span(n, W.burst, W.burst + 16)); if (glow > .01) { kit.light(JADE, .9 * glow, a, .1 * glow); kit.style(JADE, PALE, .75 * glow, .8).board('glow', a, .5 + .5 * glow + .05 * sin(t * 9)); kit.style(PALE, 0xffffff, glow, .9).board('dot', a, .2 + .14 * glow); }
    const small = span(n, W.hush - 8, W.hush + 2) * (1 - span(n, W.burst, W.burst + 4)); M.heart.set(a.x, a.y, a.z, mix(.25, .95, span(n, W.hush - 8, W.burst - 2)) * (1 + .03 * sin(t * 30) * span(n, W.hush + 6, W.burst)), .85 * small, t);
    const R = burst < 0 ? 0 : min(on.reach + .6, .9 + burst * W.front * 60), gone = burst < 0 ? 0 : 1 - soft((burst - on.reach / (W.front * 60) - .04) / .34); M.shell.set(on.x, mix(a.y, on.y, soft(burst / .12)), on.z, R * (1 + .10 * max(0, burst - .25)), gone * .95, t);
    M.dust.set(on.x, on.y, on.z, min(on.reach * 1.15, .6 + burst * W.front * 52), mix(.5, 1.7, soft(burst / .3)), burst < 0 ? 0 : soft(burst / .06) * (1 - soft((burst - .25) / .9)), t);
    M.chip.mesh.visible = on.rock !== undefined && burst > on.rock && burst < 2.4; if (M.chip.mesh.visible) { M.chip.U.b.value = burst - on.rock; M.chip.U.k.value = 1 - soft((burst - 1.9) / .5); }
    if (burst >= 0) for (const h of on.hit) if (!h.done && burst * W.front * 60 >= h.d) { h.done = true; const e = kit.byId(h.id); if (!e) continue; kit.chest(b, e); kit.style(JADE, PALE, 1, .7); kit.fly({ cell: 'star', at: b, life: .2, size: e.boss ? 1.8 : .9, to: e.boss ? 3.2 : 1.7, edge: JADE, core: 0xffffff, add: .6 }); if (e.boss && on.rock === undefined) { giant(e); on.rock = burst; } if (!kit.reduced) kit.cam?.kick?.(e.boss ? 15 : 7); }
  }
  return {
    event(ev, F) {
      if (ev.skill !== 67) return; const z = ev.stage; if (z === 'break') { on = null; hide(); return; }
      if (z === 'start') { begin(F.player, ev.reach || 9); on.held = kit.age; }
      if (!on || z !== 'peak') return; on.burst = true; on.n = max(on.n, W.burst); on.hit = (ev.targets || []).map(id => { const e = kit.byId(id); return { id, d: e ? max(0, hypot(e.x - on.x, e.z - on.z) - (e.boss ? 1.4 : 0)) : 0, done: false }; }); if (!kit.reduced) kit.cam?.kick?.(11);
    },
    step(F, dt, H) {
      if (F.finale) { on = null; hide(); return; } /* a long film has begun */ if (!M && F.stats?.skills?.includes(67)) build(); if (!on) return;
      const act = H.action?.skill === 67 ? H.action : null; on.n = act ? act.t / K : on.n + dt / K; if (!on.burst) { if (!act && on.n > W.burst + 12) { on = null; hide(); return; } on.n = min(on.n, W.burst); } if (on.n > GONE) { on = null; hide(); return; }
      kit.look?.eclipse?.(.16 * span(on.n, W.wind, W.hush) * (1 - span(on.n, W.burst, W.burst + 20)), 0); draw(on.n); },
    clear() { on = null; hide(); }, dispose() { on = null; if (M) for (const o of Object.values(M)) o.dispose(); M = null; }, get on() { return on; },
  };
} };

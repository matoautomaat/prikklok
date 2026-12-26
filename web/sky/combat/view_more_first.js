// A clear look for three early spells that showed almost nothing until something was hit:
// 16 Shadow Twins: they stand beside you from the first moment, move as you do and step in when it is their turn.
// 23 Heaven's Shield: plates of glass that go round you. 42 Swallow Arrows: the swallows circle you until one becomes an arrow.
// The cuts, the glass that breaks and the arrows themselves: view_spell_2_blades.js, view_spell_3_still.js. Doubles: spell_doubles.js.
import { clamp, smooth, mix } from './spell_kit.js';
import { createDoubles } from './spell_doubles.js';
const { sin, cos, PI, min, max, atan2, abs } = Math, TAU = PI * 2;
const AMBER = 0xffb43c, SKY = 0x2f86c8, SNOW = 0xf2fbff, BLUE = 0x2f95ff, GLASS = 0xe6f7ff;
export const BESIDE = .74, PLATES = [3, 4, 5, 6]; // metres from you; how many at each rank

export default { ids: [16, 23, 42], make(kit) {
  const { V, style } = kit, a = V(), b = V(), c = V(), d = V(), line = Array.from({ length: 9 }, V);
  const twins = [-1, 1].map(side => ({ side, D: createDoubles(kit, 1), out: 0, go: 0, yaw: 0, far: 0 })); let shut = 0, open = 0, turn = 0;
  function pair(F, dt) {
    const on = F.hero.prime?.[16], p = kit.p, act = F.hero.action, left = on ? on.left : 0, soon = on ? on.until - F.t : 0;
    for (const [i, w] of twins.entries()) {
      const want = kit.hidden <= 0 && (left > i || act?.skill === 16) ? 1 : 0; w.out += (want - w.out) * (1 - Math.exp(-dt * 14)); w.go = max(0, w.go - dt);
      if (w.out > .03 || w.go > 0) {
        const yaw = p.yaw || 0, r = w.side * BESIDE * smooth(w.out), k = w.go > 0 ? sin(clamp(1 - w.go / .3) * PI) : 0, back = -.22 * w.out; // a step in, and back again
        const x = cos(yaw) * r + sin(yaw) * back, z = -sin(yaw) * r + cos(yaw) * back, blink = soon < 1 && left ? .5 + .5 * abs(sin(kit.age * 12)) : 1;
        w.D.beside(mix(x, sin(w.yaw) * w.far, k), .015, mix(z, cos(w.yaw) * w.far, k), AMBER, max(k, .8 * w.out * blink));
        style(AMBER, 0xfff0c4, .4 * w.out, .4).flat('glow', p.x + x, kit.ground(p.x + x, p.z + z, p.y), p.z + z, .6);
      } else w.D.warm();
      w.D.step(dt);
    }
  }
  function plates(F, dt) {
    const on = F.hero.ward, act = F.hero.action, p = kit.p, rank = clamp(F.stats?.ranks?.[23] || 1, 1, 4), n = PLATES[rank - 1]; shut = on && kit.hidden <= 0 ? min(1, shut + dt * 5) : max(0, shut - dt * 6); if (shut <= 0 && act?.skill !== 23) return;
    turn += dt * (1.1 + 5 * (1 - shut)); const u = smooth(shut), left = on ? clamp(on.left / on.most) : 1, soon = on && on.until - F.t < 1 ? .55 + .45 * abs(sin(kit.age * 12)) : 1, r = .78 + 1.1 * (1 - u);
    for (let i = 0; i < n; i++) { // it stands upright, its face outward, and goes round
      const h = turn + i / n * TAU, w = .3, y = p.y + .42 + .05 * sin(kit.age * 2 + i * 2), tall = 1.02 * u, s = (q, up, out) => out.set(p.x + sin(h + q) * r, y + up, p.z + cos(h + q) * r);
      const face = sin(h) * kit.back.x + cos(h) * kit.back.z, k = u * soon * (face > .2 ? .62 : .95); // the ones between you and the lens let you through
      style(BLUE, GLASS, k * (.45 + .55 * left), .3).quad('pane', s(-w, 0, a), s(w, 0, b), s(w, tall, c), s(-w, tall, d));
      for (let j = 0; j < 9; j++) { const q = (j / 8 - .5) * 2 * w; s(q, tall + .1 * cos(q / w * PI / 2), line[j]); } style(BLUE, 0xffffff, k, .5).ribbon('line', line, 9, () => .07);
      for (let j = 0; j < 9; j++) { const q = (j / 8 - .5) * 2 * w; s(q, -.12 * cos(q / w * PI / 2), line[j]); } style(BLUE, 0xffffff, k, .5).ribbon('line', line, 9, () => .07);
      if (face < .2) for (const q of [-w, w]) { s(q, 0, a); s(q, tall, b); kit.beam('line', a, b, .06, .06); }
    }
  }
  function swallows(F, dt) {
    const on = F.hero.prime?.[42], p = kit.p; open = on && kit.hidden <= 0 ? min(1, open + dt * 4) : max(0, open - dt * 8); if (!on || open <= 0) return;
    const n = on.left, soon = on.until - F.t < 1 ? .5 + .5 * abs(sin(kit.age * 12)) : 1, at = (h, i, out) => out.set(p.x + sin(h) * (.2 + .72 * open), p.y + 1.25 + .28 * sin(h * 2 + i) + .1 * i, p.z + cos(h) * (.2 + .72 * open));
    for (let i = 0; i < n; i++) {
      const h = kit.age * 3 + i / n * TAU; for (let j = 0; j < 9; j++) at(h - j * .11, i, line[j]); style(SKY, SNOW, .8 * open * soon, .25).ribbon('line', line, 9, x => .11 * (1 - x), x => 1 - x);
      at(h, i, a); b.copy(line[0]).sub(line[1]); const flat = b.x * kit.right.x + b.y * kit.right.y + b.z * kit.right.z, wing = sin(kit.age * 26 + i * 2) > 0 ? 'b_bird1' : 'b_bird2', w = .52 * (flat < 0 ? -1 : 1);
      style(SKY, SKY, .9 * open * soon, 0).board(wing, a, w * 1.16, .52 * 1.16); style(0x9fd0f0, 0xffffff, open * soon, .08).board(wing, c.copy(a).addScaledVector(kit.back, .02), w, .52);
    }
  }
  return {
    event(ev) {
      if (ev.skill !== 16 || ev.stage !== 'pulse') return; const e = kit.byId(ev.targets?.[0]) || ev.at, p = kit.p; if (!e) return;
      const w = twins[(ev.n || 1) % 2 ? 0 : 1], x = e.x - p.x, z = e.z - p.z, l = Math.hypot(x, z); w.go = .3; w.yaw = atan2(x, z) + w.side * .5; w.far = min(1.7, max(.7, l - .7));
    },
    step(F, dt) { kit.as(16); pair(F, dt); kit.as(23); plates(F, dt); kit.as(42); swallows(F, dt); },
    clear() { for (const w of twins) { w.D.clear(); w.out = w.go = 0; } shut = open = 0; }, dispose() { for (const w of twins) w.D.dispose(); },
  };
} };

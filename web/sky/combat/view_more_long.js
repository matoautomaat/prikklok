// 52 Long Blue Light in the picture: whatever you hold grows long and blue (view_long.js), and every kind strikes in its own way. A hammer comes down
// with a shock over the ground, a spear thrusts far, fists fly out and come back, a bow shoots an arrow as long as you are, a staff and a wand
// throw a stroke, a book lets its pages go. When a blow counts, how far and how hard: rt_does_two.js and rt_hero.js; nothing here changes that.
import { createBurst } from './spell_burst.js';
import { smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
import { createLong } from './view_long.js';
const { sin, cos, PI, min, max, exp } = Math, TAU = PI * 2, K = 1 / 60, G = SPELLS[52];
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t / K - a) / (b - a));
const DEEP = 0x1c6cf0, BLUE = 0x3a9cff, PALE = 0xc8f0ff, WHITE = 0xffffff, CUTS = new Set(['sword', 'greatsword', 'katana', 'dual', 'hammer', 'spear']), FAR = { bow: 11.5, staff: 9.5, book: 8.5, wand: 8.5 };
POSE[52] = (row, a, t) => {
  set(row, [-.25, .1, -.3, -.3, .6, -.2, .26, 0, .01, .14, -.02, .1, -.3, .7], span(t, 0, 8));
  set(row, [-.1, 1.05, -.2, .1, .9, 0, .02, 0, 0, .08, .02, .1, .08, .9], span(t, 9, G.wind + 3)); row[2] += .02 * sin(t * 45) * span(t, 10, 18);
};

export default { ids: [52], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), show = createBurst(kit), L = createLong(kit.scene), pool = [], sweep = [[], []], path = Array.from({ length: 17 }, V), push = [0, 0]; let long = 0, melt = 0, struck = null, cut = 0, marks = [], shots = [];
  const put = (l, p, most) => { l.unshift((pool.pop() || V()).copy(p)); while (l.length > most) pool.push(l.pop()); }, empty = l => { while (l.length) pool.push(l.pop()); }, wipe = () => sweep.forEach(empty);
  const sparks = (p, n, v, up = 1, size = .13) => { for (let i = 0; i < n; i++) { const q = i * 2.399 + n; kit.fly({ cell: 'dot', at: p, v: d.set(sin(q) * v, up + noise(i) * v, cos(q) * v), life: .4 + .2 * noise(i + 2), size, to: .02, edge: BLUE, core: WHITE, add: .7, g: 6, long: .05 }); } };

  // ---- a blow lands: what that kind does
  function strike(F, A, kind) {
    const p = F.player, big = A.combo === 3 || A.bolt === 4, x = sin(A.yaw), z = cos(A.yaw), e = F.target?.hp > 0 ? F.target : null;
    if (kind === 'hammer') { const r = 2.7, at = { x: p.x + x * r, z: p.z + z * r }, y = kit.ground(at.x, at.z, p.y); marks.push({ kind: 'shock', x: at.x, y, z: at.z, r: big ? 2.7 : 1.7, t: 0, life: big ? .6 : .42, yaw: A.yaw }); sparks(b.set(at.x, y + .15, at.z), kit.low ? 6 : 11, big ? 3.6 : 2.4, big ? 3 : 1.8, .16); if (big && !kit.reduced) kit.cam?.kick?.(8); }
    if (kind === 'spear') marks.push({ kind: 'thrust', x: p.x, y: p.y + 1.05, z: p.z, yaw: A.yaw, t: 0, life: big ? .3 : .22, r: big ? 5.6 : 5.1 });
    if (kind === 'gauntlets') { const l = L.two && A.combo === 2; L.tip(b, l); marks.push({ kind: 'fist', x: b.x, y: b.y, z: b.z, yaw: A.yaw, t: 0, life: .24, r: big ? 1.5 : 1.05 }); sparks(b, kit.low ? 4 : 7, 2.4); }
    if (FAR[kind]) {
      if (kind === 'bow') L.at(b, .25); else L.tip(b); const far = FAR[kind], end = V(), y = e ? kit.chest(c, e).y : p.y + 1; if (kind === 'bow' || !e || Math.hypot(e.x - p.x, e.z - p.z) > far) end.set(p.x + x * far, y, p.z + z * far); else end.set(e.x, y, e.z);
      shots.push({ kind, from: b.clone(), end, yaw: A.yaw, big, way: A.combo === 2 || A.bolt === 2 ? -1 : 1, t: 0, life: kind === 'bow' ? .2 : .3 }); while (shots.length > 4) shots.shift();
    }
  }
  const along = (q, u, out, off = 0) => { const w = sin(u * PI), s = (.9 + off) * w * q.way, X = cos(q.yaw), Z = -sin(q.yaw); return out.lerpVectors(q.from, q.end, u).add(d.set(X * s, w * (.35 + off * .5), Z * s)); };
  function flying(dt) {
    for (let i = shots.length; i--;) {
      const q = shots[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { shots.splice(i, 1); continue; } const fade = 1 - smooth((u - .7) / .3);
      if (q.kind === 'bow') { // an arrow of light, longer than you are; it goes through everybody on its line
        const l = q.from.distanceTo(q.end), s = q.big ? 3.4 : 2.6, h = min(1, u * 1.35), g = max(0, h - s / l); a.lerpVectors(q.from, q.end, g); b.lerpVectors(q.from, q.end, h); c.lerpVectors(q.from, q.end, max(0, g - .22));
        kit.style(DEEP, PALE, .8 * fade, .6).beam('glow', a, b, .5, .9); kit.style(DEEP, 0xe8fbff, .95 * fade, .4).beam('streak', c, b, .5, .16); kit.style(BLUE, WHITE, fade, .5).beam('streak', a, b, .2, .2);
        c.copy(b).sub(a).normalize(); b.addScaledVector(c, .3); a.copy(b).addScaledVector(c, -.75); kit.style(DEEP, WHITE, fade, .45).beam('dot', a, b, .52, .06); // its head
        for (const v of [0, .1, .2]) { a.lerpVectors(q.from, q.end, min(1, g + v / l * 2)); for (const w of [-1, 1]) { d.copy(a).addScaledVector(c, -.42).addScaledVector(kit.up, w * .24); kit.style(BLUE, PALE, .85 * fade, .4).beam('line', a, d, .1, .03); } } // feathers
        continue;
      }
      if (q.kind === 'book') { for (let j = 0; j < (q.big ? 5 : 3); j++) { const v = min(1, u * 1.3 - j * .07); if (v <= 0) continue; along(q, v, a, (j - 1.5) * .45); const s = (.42 + .1 * sin(j * 3)) * fade, w = kit.age * 13 + j * 2; b.copy(kit.right).multiplyScalar(cos(w) * s * .7).addScaledVector(kit.back, sin(w) * s * .7); c.copy(kit.up).multiplyScalar(s).addScaledVector(kit.right, .2 * s * sin(w * .7)); page(a, b, c, fade); } }
      const n = kit.low ? 9 : 15, head = min(1, u * 1.5), tail = max(0, u * 1.5 - .62); for (let j = 0; j < n; j++) along(q, head + (tail - head) * j / (n - 1), path[j]); const wide = (q.kind === 'book' ? .35 : q.kind === 'staff' ? .95 : .7) * (q.big ? 1.5 : 1);
      kit.style(DEEP, PALE, .9 * fade, .45).ribbon('silk', path, n, v => wide * (1 - v * .8), v => 1 - v); kit.style(BLUE, WHITE, fade, .6).ribbon('line', path, n, v => wide * .3 * (1 - v), v => 1 - v); kit.style(BLUE, WHITE, fade, .7).board('star', path[0], wide * (u < .67 ? 1 : 1.9 * fade), undefined, kit.age * 6);
    }
  }
  const P = [V(), V(), V(), V()], page = (at, x, y, k) => { P[0].copy(at).sub(x).sub(y); P[1].copy(at).add(x).sub(y); P[2].copy(at).add(x).add(y); P[3].copy(at).sub(x).add(y); kit.style(DEEP, 0xe8fbff, .95 * k, .25).quad('dot', P[0], P[1], P[2], P[3], .42, .58, 1, 1, .42, .58); for (let i = 0; i < 4; i++) kit.style(BLUE, WHITE, k, .5).beam('line', P[i], P[(i + 1) % 4], .05); };
  function landed(dt) {
    for (let i = marks.length; i--;) {
      const m = marks[i]; m.t += dt; const u = m.t / m.life; if (u >= 1) { marks.splice(i, 1); continue; } const f = 1 - u * u, x = sin(m.yaw), z = cos(m.yaw);
      if (m.kind === 'shock') { const r = m.r * (1 - exp(-m.t * 13)); kit.style(DEEP, PALE, .95 * f, .45, .4 * u).hoop('wave', m.x, m.y, m.z, r * .62, r, { times: 5, h1: .3 * f }); kit.style(BLUE, WHITE, .7 * (1 - u) ** 2, .6).flat('glow', m.x, m.y, m.z, m.r * .8); for (let j = 0; j < 6; j++) { const w = j * TAU / 6 + m.yaw; a.set(m.x + sin(w) * r * .3, m.y + .06, m.z + cos(w) * r * .3); b.set(m.x + sin(w) * r * 1.1, m.y + .06 + .5 * u, m.z + cos(w) * r * 1.1); kit.style(BLUE, WHITE, f, .55).beam('streak', a, b, .22 * f, .05); } }
      if (m.kind === 'thrust') { const h = m.r * min(1, .45 + u * 2.4); a.set(m.x + x * (1 + 2.4 * u), m.y, m.z + z * (1 + 2.4 * u)); b.set(m.x + x * h, m.y, m.z + z * h); kit.style(DEEP, PALE, .9 * f, .5).beam('streak', a, b, .85 * f, .3); kit.style(BLUE, WHITE, f, .6).beam('streak', a, b, .3 * f, .1); for (let j = 0; j < 2; j++) { const w = m.r * (.62 + .24 * j), s = (.25 + .5 * u) * (1.2 - j * .4), n = 11; for (let i = 0; i < n; i++) { const o = i / (n - 1) * TAU; path[i].set(m.x + x * w + z * cos(o) * s, m.y + sin(o) * s, m.z + z * w - x * cos(o) * s); } kit.style(BLUE, PALE, .8 * f, .5).ribbon('line', path, n, () => .12 * f); } }
      if (m.kind === 'fist') { const s = m.r * (.6 + .9 * smooth(u * 2)); a.set(m.x, m.y, m.z); kit.style(DEEP, PALE, .7 * f, .6).board('glow', a, s * 1.5); kit.style(BLUE, WHITE, f, .55).board('star', a, s * 1.5, undefined, m.yaw + u); }
    }
  }

  function edge(F, act, dt) {
    const on = F.hero.edge; if (on) { long = min(1, long + dt / .32); melt = 0; } else if (long > 0) { melt += dt / .55; if (melt >= 1) { long = 0; melt = 0; } }
    const swing = act?.kind === 'swing' ? act : null, kind0 = L.kind; push[0] = push[1] = 0;
    if (swing && kind0 === 'gauntlets') { const k = smooth((act.t - act.contact + .09) / .09) * (1 - smooth((act.t - act.contact - .03) / .2)) * long * 1.35; if (act.combo !== 2) push[0] = k; if (act.combo !== 1) push[1] = k; } // the fist flies out and comes back
    const shown = long > 0 && kit.hidden <= 0 && !F.hero.rage && L.show(kit.weapon, { grow: smooth(long) * (1 + .05 * sin(min(1, long) * PI)), melt, time: kit.age, ramp: kit.ramp, push });
    if (!shown) { L.hide(); wipe(); struck = act; return; }
    const kind = L.kind, k = 1 - melt; L.at(a, .15); L.tip(b); if (kind === 'bow') { L.at(a, -1.1); L.at(b, 1.8); }
    if (kind === 'book') { kit.style(DEEP, PALE, .3 * k, .8).board('glow', b, 2.6); for (let j = 0; j < 3; j++) { const u = (kit.age * .5 + j / 3) % 1, w = kit.age * 1.7 + j * 2.1, s = .3 * smooth(long) * sin(u * PI); L.at(a, .7 + u * 1.1); a.x += sin(w) * .45; a.z += cos(w) * .45; d.copy(kit.right).multiplyScalar(cos(w) * s * .75).addScaledVector(kit.back, sin(w) * s * .75); c.copy(kit.up).multiplyScalar(s).addScaledVector(kit.right, .3 * s * sin(w * 1.3)); page(a, d, c, k); } } else for (let i = 0; i < (L.two ? 2 : 1); i++) { if (i) { L.at(a, .15, true); L.tip(b, true); } kit.style(DEEP, PALE, .4 * k, .8).beam('glow', a, b, kind === 'gauntlets' ? 1.1 : .8, kind === 'hammer' || kind === 'gauntlets' ? 1.5 : .7); if (push[i]) { kit.hand(c, i ? 'l' : 'r'); kit.style(DEEP, PALE, .8, .5).beam('streak', c, b, .16, .6); } }
    if (long < 1 || melt > 0) { L.at(b, kind === 'book' ? .3 : kind === 'bow' ? 1.2 : 1.6 * smooth(long) * k + .4); kit.style(BLUE, WHITE, .9, .6).board('star', b, .8, undefined, kit.age * 3); if (noise(kit.age * 71) > .4) kit.fly({ cell: 'dot', at: b, v: c.set(noise(kit.age) - .5, 1.2, noise(kit.age * 3) - .5), life: .6, size: .13, to: .02, edge: BLUE, core: WHITE, add: .7 }); }
    if (kind === 'bow' && swing && act.t < act.contact) { const n = smooth(act.t / (act.contact * .8)); kit.hand(c, 'l'); L.at(a, 0); d.set(sin(act.yaw), 0, cos(act.yaw)); b.copy(a).addScaledVector(d, 1.5); kit.style(DEEP, PALE, .9 * n, .5).beam('streak', c, b, .28, .2); kit.style(BLUE, WHITE, n, .7).beam('line', c, b, .1, .1); kit.style(BLUE, WHITE, n, .7).board('star', b, .7 * n, undefined, kit.age * 5); }
    if (swing && struck !== act && act.t >= act.contact - (FAR[kind] ? .05 : 0)) { struck = act; if (!kit.reduced || kind !== 'hammer') strike(F, act, kind); }
    if (swing && CUTS.has(kind)) for (let i = 0; i < (L.two ? 2 : 1); i++) { // the light it leaves in the air
      const l = sweep[i]; L.tip(b, !!i); put(l, b, 13); const w = kind === 'spear' ? .9 : kind === 'dual' ? 1.4 : 2; kit.style(DEEP, 0xe8fbff, .9 * k, .5).ribbon('silk', l, l.length, v => w * (1 - v * .7), v => 1 - v);
      cut += dt; if (kit.art && cut > .03 && l.length > 2) { cut = 0; const m = c.copy(l[0]).sub(l[2]).multiplyScalar(5).clampLength(0, 6); kit.art.throw('drop', b, { x: m.x + noise(kit.age) - .5, y: m.y + 1.4, z: m.z + noise(kit.age * 7) - .5 }, show.el(52), .06, .17, .42, { g: 9, drag: 1.4 }); }
    } else wipe();
  }
  return {
    event(ev) {
      if (ev.stage !== 'start') return; const y = kit.ground(ev.at.x, ev.at.z, ev.at.y); show.open(52, ev.at, 2.3, { h: 2.7, life: 2.2, bits: 8 }); long = .001; melt = 0;
      if (kit.art) for (let i = 0; i < 12; i++) { const q = i * TAU / 12; kit.art.throw('drop', { x: ev.at.x + sin(q) * .8, y: y + .15, z: ev.at.z + cos(q) * .8 }, { x: sin(q) * 2.6, y: 3.2 + noise(i) * 1.6, z: cos(q) * 2.6 }, show.el(52), .075, .24, .6, { g: 8, drag: .6, wait: .05 }); }
    },
    step(F, dt, H) { show.step(dt); edge(F, H.action, dt); flying(dt); landed(dt); },
    clear() { show.clear(); L.hide(); long = melt = 0; marks = []; shots = []; struck = null; wipe(); },
    dispose() { L.dispose(); },
  };
} };

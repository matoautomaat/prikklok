// THE HUNDRED WICKS: how your gifts look. Yours is never red: gold, ice blue, violet, green and bone, and always weaker than a warning of theirs.
// What happens once comes in as an event (gift, union), what lasts is read from the fight in every picture. All of it goes into the two batches
// of the hall (light.js): not one more stroke for the graphics card.
//   const G = createGifts({ hall, floor, beast })   G.cue(event) -> was it one of ours?   G.draw(F, dt, { low, reduced })   G.clear()
// READS: F.gifts.candles [{ x, y, z }] · F.gifts.lamps [{ x, y, z }] · F.gifts.storm { x, y, z } · F.fields with `gift` (wickblade, hotstep, pool,
// swamp) · F.run.gifts for what shines on yourself (furnace, last)
import { SPRITE, FLAT } from './light.js';
import { LOOKS_TWO, bodiesTwo, lastingTwo } from './gifts_two.js';

const { sin, cos, PI, min, max, random, hypot, floor: whole } = Math, TAU = PI * 2, MOST = 90;
export const FAMILY = { fire: ['#ffb02e', '#fff0b8'], frost: ['#4fb4ff', '#d8f4ff'], thunder: ['#8a66ff', '#e6dcff'], rot: ['#7fd06a', '#d8ffb0'], bone: ['#d8b878', '#fff0d0'], free: ['#ffb070', '#ffe8c8'] };
// ring: a front on the floor, `in` runs to the middle · style 0 flame, 1 crystals, 2 claws · bits: what flies · rise: they go up instead of out
// size: as wide as the rule says, times this · star: a spark at the place · head: that high above the floor
export const LOOKS = {
  wickblade: { of: 'fire', bits: 5, kind: 'spark', star: .8 }, cinder: { of: 'fire', ring: 1, style: 0, bits: 7, kind: 'spark', star: 1 }, ring: { of: 'fire' },
  hotstep: { of: 'fire', ring: 1, style: 0, bits: 6, kind: 'spark' }, furnace: { of: 'fire', ring: 1, style: 0, bits: 10, kind: 'spark', rise: true },
  rime: { of: 'frost', ring: 1.5, style: 1, bits: 5, kind: 'ice', star: .9 }, coldring: { of: 'frost', ring: 1, style: 1, bits: 12, kind: 'ice' }, skin: { of: 'frost', ring: 1.2, style: 1, bits: 8, kind: 'ice', star: 1.1 },
  drum: { of: 'thunder', ring: 1.3, style: 2, bits: 5, kind: 'spark', star: 1.1, fall: true }, boltstep: { of: 'thunder', line: true, bits: 6, kind: 'spark', star: 1 }, lamp: { of: 'thunder', bits: 4, kind: 'spark', star: 1, fall: true }, quick: { of: 'thunder', bits: 3, kind: 'slit', star: .8 },
  blight: { of: 'rot', ring: .8, style: 0, bits: 6, kind: 'spark', rise: true, star: .5 }, pool: { of: 'rot', bits: 5, kind: 'drop', rise: true },
  shards: { of: 'bone', shots: 3, bits: 0 }, hook: { of: 'bone', ring: 1, style: 2, in: true, bits: 6, kind: 'slit' }, heavy: { of: 'bone', ring: 1, style: 2, bits: 8, kind: 'slit', star: 1.2 }, second: { of: 'bone', ring: .8, style: 2, bits: 4, kind: 'slit' }, last: { of: 'free', bits: 8, kind: 'spark', rise: true },
  // two that became one
  crown: { of: 'fire', ring: 1, style: 0, bits: 8, kind: 'spark', star: 1.4 }, swamp: { of: 'rot', ring: 1, style: 0, bits: 9, kind: 'spark', star: 1.3 }, storm: { of: 'thunder', bits: 5, kind: 'spark', star: 1.2, fall: true }, grinder: { of: 'bone', ring: 1, style: 2, in: true, again: .28, bits: 14, kind: 'slit', star: 1.5 },
  ...LOOKS_TWO,
};
export function createGifts({ hall, floor = () => 0, beast = () => null }) {
  const bodies = bodiesTwo(hall.scene), { sprites, flats } = hall, bits = Array.from({ length: MOST }, () => ({ left: 0 })), fronts = [], stars = [], lines = [], unions = []; let next = 0, age = 0, few = false;
  const ground = p => { const y = floor(p.x, p.z, p.y || 0); return Number.isFinite(y) ? y : p.y || 0; }, inkOf = id => FAMILY[LOOKS[id]?.of] || FAMILY.free;
  function bit(x, y, z, vx, vy, vz, size, color, life, kind, base) { Object.assign(bits[next++ % MOST], { x, y, z, vx, vy, vz, size, color, left: life, life, kind, base, turn: random() * TAU }); }
  function spray(L, ink, x, y, z, n, wide, base) {
    for (let i = 0; i < n; i++) {
      const a = random() * TAU, s = L.rise ? .4 : 1.6 + random() * 2.8, d = L.rise ? wide * random() : wide * .25;
      bit(x + sin(a) * d, y, z + cos(a) * d, sin(a) * s, L.rise ? 1 + random() * 1.4 : 1.2 + random() * 2.6, cos(a) * s, L.kind === 'slit' ? .1 + random() * .07 : .07 + random() * .06, i % 3 ? ink[0] : ink[1], .4 + random() * .35, L.kind, base);
    }
  }
  function cue(e) {
    if (e.type === 'union') { unions.push({ t: 0, x: e.x, y: ground(e), z: e.z, id: e.id }); spray({ kind: 'spark', rise: true }, inkOf(e.id), e.x, ground(e) + .3, e.z, few ? 10 : 20, 1.2, ground(e)); return true; }
    if (e.type === 'burst' && (e.gift || e.to?.gift)) { const id = e.gift || e.to.gift; return show(id === 'pool' ? 'swamp' : id, e, { kind: 'disc', x: e.x, z: e.z, range: e.range }); }
    return e.type === 'gift' ? show(e.id, e, e.shape || null) : false;
  }
  function show(id, e, s) {
    const L = LOOKS[id]; if (!L) return true; const ink = inkOf(id), at = s && s.x !== undefined ? s : e, y = ground(at), yaw = s?.yaw || 0, body = e.to && e.to !== e.from && e.to.species ? e.to : null, chest = y + ((body && beast(body)?.h) || 1.5) * .55;
    if (L.ring && s) { const half = s.kind === 'cone' || s.angle && s.kind !== 'disc' ? min(PI, (s.angle || TAU) / 2) : PI, f = { x: at.x, y, z: at.z, r: (s.range || 1) * L.ring, t: 0, life: L.in ? .26 : .3, in: !!L.in, yaw, half, style: L.style, color: ink[0] }; fronts.push(f); if (L.again) fronts.push({ ...f, t: -L.again, in: false, life: .4 }); }
    if (L.line && s) lines.push({ x: s.x, y: y + .8, z: s.z, yaw, far: s.range || 4, t: 0, life: .22, ink });
    if (L.fall) lines.push({ x: e.x, y: y + 4.2, z: e.z, down: y + .2, t: 0, life: .24, ink });
    if (L.shots && s) for (let i = 0; i < L.shots; i++) { const a = yaw + (i - (L.shots - 1) / 2) * .24, v = 17; bit(at.x + sin(a) * .8, y + .95, at.z + cos(a) * .8, sin(a) * v, 0, cos(a) * v, .3, i % 2 ? ink[1] : ink[0], min(.5, (s.range || 7) / v), 'shot', y); }
    const from = body || at; if (L.star) stars.push({ x: from.x, y: body ? chest : y + .8, z: from.z, r: L.star, t: 0, ink });
    if (L.bits) spray(L, ink, from.x, L.rise ? y + .1 : body ? chest : y + .5, from.z, few ? (L.bits + 1) >> 1 : L.bits, L.ring && s ? (s.range || 1) * .7 : .4, y);
    return true;
  }
  // a crooked line of light between two points; another one eight times a second
  function bolt(x, y, z, X, Y, Z, ink, k, wide = .3) {
    const d = hypot(X - x, Y - y, Z - z), n = max(5, min(few ? 18 : 30, whole(d / .13))), s = whole(age * 8);
    for (let i = 0; i <= n; i++) { const u = i / n, b = sin(u * PI) * .34, j = sin(i * 12.99 + s * 7.7) * b, h = cos(i * 7.23 + s * 3.1) * b; sprites.put(SPRITE.soft, x + (X - x) * u + j, y + (Y - y) * u + h, z + (Z - z) * u - j, wide * (i % 2 ? 1.5 : .7), i % 2 ? ink[0] : ink[1], i % 2 ? k * .7 : k * 1.3); }
  }
  function lasting(F, dt) {
    const G = F.gifts || {}, own = F.run?.gifts || {}, p = F.player, C = G.candles || [];
    for (const c of C) { const y = ground(c); sprites.put(SPRITE.wax, c.x, y + .72, c.z, .075, '#e8d8b8', 1); sprites.put(SPRITE.wax, c.x, y + .82, c.z, .07, '#f4e8cc', 1); sprites.put(SPRITE.flame, c.x, y + .98, c.z, .19, '#ffc04a', 1); sprites.put(SPRITE.soft, c.x, y + 1.05, c.z, .5, '#ffb040', .42); flats.put(FLAT.light, c.x, y, c.z, .8, '#ffb040', .32); }
    for (const c of G.lamps || []) { const y = (c.y ?? ground(c)) + (c.y > ground(c) + .5 ? 0 : 2.1) + .08 * sin(age * 3 + c.x), k = .8 + .2 * sin(age * 9); sprites.put(SPRITE.mark, c.x, y, c.z, .3, FAMILY.thunder[0], 1, 2); sprites.put(SPRITE.soft, c.x, y, c.z, .75, FAMILY.thunder[0], .5 * k); }
    if (G.storm) { const c = G.storm, y = ground(c) + 3.1; for (let i = 0; i < 9; i++) { const a = i * 2.4 + age * .3, d = .28 * Math.sqrt(i) * 1.5; sprites.put(SPRITE.soft, c.x + sin(a) * d, y + .16 * sin(i * 1.7 + age), c.z + cos(a) * d, .85, i % 3 ? '#4a3a7a' : FAMILY.thunder[0], .55); } flats.put(FLAT.light, c.x, ground(c), c.z, 2.2, FAMILY.thunder[0], .2); }
    for (const s of F.fields || []) { if (!s.gift) continue; const y = ground(s), ink = inkOf(s.gift), k = min(1, (s.remaining ?? 1) * 4);
      if (s.gift === 'wickblade') { const n = few ? 7 : 11, r = s.range || 1; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2, x = s.x + cos(s.yaw) * a * r + sin(s.yaw) * (1 - a * a) * r * .7, z = s.z - sin(s.yaw) * a * r + cos(s.yaw) * (1 - a * a) * r * .7; sprites.put(SPRITE.flame, x, y + .2, z, .5 * (1 - .5 * a * a), i % 2 ? '#ffb43a' : '#ffd46a', k); } flats.put(FLAT.light, s.x, y, s.z, r * 1.7, '#ffb040', .6 * k); }
      else if (s.gift === 'cinder') sprites.put(SPRITE.soft, s.x, y + .5, s.z, .5, '#ffe0a0', .8); // the breath before it goes off
      else { flats.put(FLAT.pool, s.x, y, s.z, s.range || 1, ink[0], .62 * k); const n = few ? 2 : 4; for (let i = 0; i < n; i++) { const u = (age * .7 + i / n + s.x) % 1, a = i * 2.4 + s.z; if (s.gift === 'hotstep') sprites.put(SPRITE.flame, s.x + sin(a) * s.range * .5, y + .12, s.z + cos(a) * s.range * .5, .3, ink[0], .85 * k); else sprites.put(SPRITE.soft, s.x + sin(a) * s.range * .6, y + .1 + u * .6, s.z + cos(a) * s.range * .6, .14 * (1 - u), ink[1], .9 * k); } }
    }
    if (own.furnace) { let n = 0; for (const e of F.enemies) if (e.hp > 0 && hypot(e.x - p.x, e.z - p.z) < 4) n++; n = min(6, n); if (n) { flats.put(FLAT.light, p.x, ground(p), p.z, 1 + .16 * n, FAMILY.fire[0], .07 * n); for (let i = 0; i < n; i++) { const a = i * TAU / 6 + age * .8; sprites.put(SPRITE.soft, p.x + sin(a) * .62, ground(p) + .12, p.z + cos(a) * .62, .16, FAMILY.fire[1], .9); } } }
    if (own.last && F.hero.hp > 0 && F.hero.hp < F.hero.max * .35) { sprites.put(SPRITE.flame, p.x, ground(p) + 2.05, p.z, .2 + .02 * sin(age * 7), FAMILY.free[0], 1); sprites.put(SPRITE.soft, p.x, ground(p) + 2.15, p.z, .55, FAMILY.free[0], .4); }
    for (const e of F.enemies) if (e.hp > 0 && e.frost > 0 && !e.boss) { const h = (beast(e)?.h || 1) * .5, y = ground(e); for (let i = 0; i < 3; i++) { const a = i * 2.09 + (e.index || 0); sprites.put(SPRITE.mark, e.x + sin(a) * .34, y + h * (.7 + .35 * i), e.z + cos(a) * .34, .24, FAMILY.frost[0], .9, 2); } flats.put(FLAT.light, e.x, y, e.z, .8, FAMILY.frost[0], .5); }
  }
  function draw(F, dt, { low = false, reduced = false } = {}) {
    age += dt; few = low; if (!F) return; lasting(F, dt); lastingTwo(F, { sprites, flats, ground, beast, age, few, family: FAMILY, bodies }); const calm = reduced ? .6 : 1;
    for (let i = fronts.length - 1; i >= 0; i--) { const f = fronts[i]; f.t += dt; if (f.t < 0) continue; const u = f.t / f.life; if (u >= 1) { fronts.splice(i, 1); continue; } const k = f.in ? 1 - u * .8 : 1 - (1 - u) ** 2; flats.put(FLAT.front, f.x, f.y, f.z, f.r, f.color, (f.in ? .5 + .5 * u : 1 - u * u) * .9 * calm, min(.98, k) + 2 * whole(f.half * 10) + 100 * f.style, f.yaw); }
    for (let i = stars.length - 1; i >= 0; i--) { const s = stars[i]; s.t += dt; const u = s.t / .2; if (u > 1) { stars.splice(i, 1); continue; } sprites.put(SPRITE.star, s.x, s.y, s.z, s.r * (.5 + .5 * u), s.ink[1], (1 - u) * calm); sprites.put(SPRITE.soft, s.x, s.y, s.z, s.r * .8, s.ink[0], (1 - u) * .6 * calm); }
    for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i]; l.t += dt; const u = l.t / l.life; if (u > 1) { lines.splice(i, 1); continue; } if (l.down !== undefined) sprites.put(SPRITE.bolt, l.x, l.down, l.z, (l.y - l.down) / 5, l.ink[0], (1 - u * u) * calm, whole(l.t * 16) + whole(l.x * 3 + 50)); else bolt(l.x, l.y, l.z, l.x + sin(l.yaw) * l.far, l.y, l.z + cos(l.yaw) * l.far, l.ink, (1 - u * u) * calm, .34); }
    for (let i = unions.length - 1; i >= 0; i--) { const q = unions[i]; q.t += dt; const u = q.t / 1.1; if (u > 1) { unions.splice(i, 1); continue; } const ink = inkOf(q.id), d = 1.1 * (1 - u) ** 1.5, a = q.t * 7, k = u < .8 ? 1 : (1 - u) * 5; // two flames wind into one
      for (const w of [0, PI]) sprites.put(SPRITE.flame, q.x + sin(a + w) * d, q.y + .6 + 1.3 * u, q.z + cos(a + w) * d, .28 + .12 * u, w ? '#ffd46a' : ink[0], k); if (u > .55) { const s = (u - .55) / .45; sprites.put(SPRITE.star, q.x, q.y + 1.8, q.z, 1.9 * s, ink[1], (1 - s) * 1.2 * calm); flats.put(FLAT.front, q.x, q.y, q.z, 3, ink[0], (1 - s) * calm, s * .98 + 62, 0); } sprites.put(SPRITE.column, q.x, q.y, q.z, .5, ink[0], .5 * k); }
    for (const b of bits) { if (!(b.left > 0)) continue; b.left -= dt; const k = min(1, b.left * 5); if (b.kind !== 'shot' && b.kind !== 'spark') b.vy -= 9 * dt; else if (b.kind === 'spark') b.vy -= 3 * dt; b.x += b.vx * dt; b.y = max(b.base + .05, b.y + b.vy * dt); b.z += b.vz * dt;
      if (b.kind === 'shot') { for (let i = 0; i < 3; i++) sprites.put(i ? SPRITE.soft : SPRITE.wax, b.x - b.vx * .014 * i, b.y, b.z - b.vz * .014 * i, i ? .15 : .1, i ? b.color : '#fffaf0', i ? .7 : 1); }
      else if (b.kind === 'ice') sprites.put(SPRITE.mark, b.x, b.y, b.z, b.size * 1.5, b.color, k, 2); else if (b.kind === 'slit') sprites.put(SPRITE.eye, b.x, b.y, b.z, b.size, b.color, k, b.turn + age * 6); else if (b.kind === 'drop') sprites.put(SPRITE.wax, b.x, b.y, b.z, b.size * .7, b.color, k); else sprites.put(SPRITE.soft, b.x, b.y, b.z, b.size * 1.9, b.color, k); }
  }
  return { cue, draw, clear() { bodies.clear(); fronts.length = stars.length = lines.length = unions.length = 0; for (const b of bits) b.left = 0; } };
}

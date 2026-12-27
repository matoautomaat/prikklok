// THE HUNDRED WICKS: what your gifts do while you fight. They read what the fight itself said in this step (F.events), as bless() of Lantern Deep
// does, and strike after everybody has moved. Numbers and words: echo/rules/wicks_gifts.js. No clock, no chance: the service plays it again.
// What a gift does wakes no other gift (a hit of a gift carries `gift`), except the last rank of Cinder Burst, once.
import { Math } from './rt_exact.js';
import { GIFTS } from '../echo/rules/wicks_gifts.js';
import { FIELDS } from './rt_horde.js';
import { cone, contains, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { field, hit, hold } from './rt_hits.js';
import { giftsTwo } from './rt_gifts_two.js';

const N = 16.5; // the middle blow of the stick; your attack comes on top in hit()
const WAVE = { far: 6, speed: 15, r: 1.05, fan: .5 }, BURST = { r: 2.4, wait: .09 }, RING = { r: 2, r2: 3.4, turn: 2.7, touch: .5, again: .8, n: 3 }, DRUM = { jump: 5.5, n: 3 }, RIME = { need: [3, 2, 2], time: 1.2, near: 2 }, HOOK = { far: 5, angle: 1.7, to: 1.55, time: .2 };
const STEP = { n: 3, gap: .12, r: .9, lasts: 1.6, beat: .4 }, HEART = { r: 4, each: [.08, .12, .12], most: 6, ring: 3, wait: 3 }, COLD = { every: 6, r: 4, away: 1.8 }, SKIN = { time: 1, near: 3 }, BOLT = { r: 1.1, end: 1.6 }, LAMP = { every: 1.2, far: 7 }, SHARD = { far: 7, w: .7, fan: .24, through: 3 };
const ROT = { most: 5, lasts: 4, beat: .5, jump: 5 }, POOL = { r: 1.5, lasts: 3, beat: .5, most: 5, pull: .5 }, WIDE = { r: 3.4, angle: 2.6, wave: 3 }, TWICE = { within: 1.3 }, LOW = { life: .35, more: 1.4 };
const CROWN = { n: 6, r: 2, far: 6, time: 1.1, touch: .75 }, SWAMP = { wait: .35, r: 3, most: 8 }, CLOUD = { every: 1 / 3, far: 7.5 }, MILL = { far: 5.5, to: 1.2, wait: .28, r: 3.2 };

export function gifts(F) {
  const p = F.player, run = F.run, H = F.horde, own = id => run.gifts[id] || 0, power = (id, r) => N * GIFTS[id].power[r - 1];
  const strike = (e, id, r, element, more = {}) => H.may('hit') && hit(F, e, power(id, r), element, 0, { secondary: true, gift: id, ...more });
  const say = (id, r, at, shape, to = null) => emit(F, 'gift', at, { id, rank: r, shape, to });
  const around = (s, fn) => { for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && contains(s, e)) fn(e); };

  function wave(r, yaw) {
    if (F.fields.length >= FIELDS) return; const seen = new Set(), s = field(F, { ...disc(p, WAVE.r), yaw, gift: 'wickblade' }, 'fire', 0, 0, q => around(q, e => { if (!seen.has(e)) { seen.add(e); strike(e, 'wickblade', r, 'fire', { state: 'burn' }); } }), WAVE.far / WAVE.speed, .05, WAVE.speed);
    say('wickblade', r, p, lane(p, yaw, WAVE.far, WAVE.r * 2)); return s;
  }
  function burst(at, r, again) {
    if (F.fields.length >= FIELDS || !H.may('burst')) return;
    field(F, { ...disc(at, BURST.r), gift: 'cinder' }, 'fire', 0, BURST.wait, q => { emit(F, 'burst', q, { range: BURST.r, element: 'fire', power: power('cinder', r) }); around(q, e => strike(e, 'cinder', r, 'fire', { again, from: q })); });
  }
  function drum(first, r) {
    if (!H.may('chain')) return; const way = [first]; let from = first;
    for (let n = 0; n < DRUM.n; n++) { let best = null, least = DRUM.jump; for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && !way.includes(e)) { const d = dist(from, e); if (d < least && F.visible(from, e)) { least = d; best = e; } } if (!best) break; way.push(best); from = best; }
    if (r === 3) for (let i = way.length - 2; i >= 0; i--) way.push(way[i]);
    from = p; for (const e of way) { emit(F, 'arc', e, { from, element: 'lightning' }); if (e.hp > 0) strike(e, 'drum', r, 'lightning', { from }); from = e; }
    say('drum', r, first, disc(first, 1), first);
  }
  function chill(e, r) {
    e.chills++; const cold = e.chills >= RIME.need[r - 1]; say('rime', r, e, disc(e, cold ? 1 : .6), e); strike(e, 'rime', r, 'ice', { state: 'chill' });
    if (!cold) return; e.chills = 0; const freeze = q => { if (q.hp > 0 && !q.boss) { q.frost = RIME.time; hold(q, q.role === 'elite' ? .5 : RIME.time); } };
    freeze(e); if (r === 3) around(disc(e, RIME.near), q => { if (q !== e) freeze(q); });
  }
  function hook(r, yaw) {
    const s = r === 3 ? disc(p, HOOK.far) : cone(p, yaw, HOOK.far, HOOK.angle); say('hook', r, p, s);
    around(s, e => { const d = dist(e, p); strike(e, 'hook', r, 'physical', { still: true }); if (e.hp > 0 && !e.boss && d > HOOK.to + .2) e.shove = { yaw: yawTo(e, p), left: Math.min(d - HOOK.to, 3.6), time: HOOK.time }; });
  }
  const G = F.gifts = { candles: [], late: [] };
  function candles(r) {
    G.candles.length = 0; const h = F.hero; if (!h.hp) return;
    for (let k = 0; k < (r === 3 ? 2 : 1); k++) for (let i = 0; i < RING.n; i++) {
      const a = (k ? -1 : 1) * (F.t * RING.turn / (k ? 1.4 : 1)) % (2 * Math.PI) + i * 2 * Math.PI / RING.n, q = spot(p, a, k ? RING.r2 : RING.r), c = { x: q.x, y: p.y, z: q.z }; G.candles.push(c);
      for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && dist(e, c) < RING.touch + (e.wide || .35) && (k ? e.touch2 : e.touch) <= F.t) { if (k) e.touch2 = F.t + RING.again; else e.touch = F.t + RING.again; strike(e, 'ring', r, 'fire', { state: 'burn', from: c }); }
    }
  }
  // ---- the further ones. G keeps what lasts; all of it is counted from F.t, so the service gets the same.
  Object.assign(G, { lamps: [], storm: null, heat: 1, trail: 0, laid: 0, through: null, steps: 0, stepped: -9, double: -9, blows: 0, cold: COLD.every, again: 0, ring: 0, lamp: 0, cloud: 0, fly: -9, low: false });
  const full = () => F.fields.length >= FIELDS, near = r => { let n = 0; for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && dist(e, p) < r) n++; return n; }, count = id => { let n = 0; for (const s of F.fields) if (s.gift === id) n++; return n; };
  const closest = (from, far, not = []) => { let best = null, least = far; for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && !not.includes(e)) { const d = dist(from, e); if (d < least) { least = d; best = e; } } return best; };
  const push = (e, yaw, left, time = .2) => { if (e.hp > 0 && !e.boss && left > .1) e.shove = { yaw, left, time }; }, ice = (e, time) => { if (e.hp > 0 && !e.boss) { e.frost = Math.max(e.frost || 0, time); hold(e, e.role === 'elite' ? .5 : time); } };
  function fire(r, last) { if (full()) return; field(F, { ...disc(p, STEP.r), gift: 'hotstep' }, 'fire', 0, .05, q => around(q, e => strike(e, 'hotstep', r, 'fire', { state: 'burn', from: q })), STEP.lasts, STEP.beat); if (last && r === 3 && !full()) { const at = disc(p, 2); field(F, { ...at, gift: 'cinder' }, 'fire', 0, .12, q => { say('hotstep', 3, q, at); around(q, e => hit(F, e, N, 'fire', 0, { secondary: true, gift: 'hotstep', from: q })); }); } }
  function dodging(r1, r2) {
    const h = F.hero, on = h.dodge > 0;
    if (r1 && G.laid > 0 && F.t >= G.trail) { G.laid--; G.trail = F.t + STEP.gap; fire(r1, !G.laid); }
    if (r2 && G.through) { around(disc(p, BOLT.r), e => { if (!G.through.seen.has(e)) { G.through.seen.add(e); strike(e, 'boltstep', r2, 'lightning', { from: p }); } }); if (!on) { const a = G.through.at, d = dist(a, p); if (d > .3) say('boltstep', r2, a, lane(a, yawTo(a, p), d, 1)); if (r2 === 3) for (const q of [a, p]) around(disc(q, BOLT.end), e => hit(F, e, N, 'lightning', 0, { secondary: true, gift: 'boltstep', from: q })); G.through = null; } }
  }
  function heat(heart, last) {
    let k = 1; if (heart) { const n = Math.min(HEART.most, near(HEART.r)); k += n * HEART.each[heart - 1]; if (heart === 3 && n === HEART.most && F.t >= G.ring) { G.ring = F.t + HEART.wait; const s = disc(p, HEART.ring); say('furnace', 3, p, s); around(s, e => strike(e, 'furnace', 3, 'fire', { state: 'burn' })); } }
    const low = F.hero.hp > 0 && F.hero.hp < F.hero.max * LOW.life; if (last && low) { k *= LOW.more; if (!G.low) { say('last', last, p, null); if (last > 1) F.hero.dodgeCd = 0; } } G.low = low; if (F.t < G.double) k *= 2; G.heat = k;
  }
  function frost(r) { const s = disc(p, COLD.r); say('coldring', r, p, s); around(s, e => { strike(e, 'coldring', r, 'ice', { state: 'chill' }); push(e, yawTo(p, e), COLD.away); }); }
  function shards(r, yaw) { if (F.frame === G.shot) return; G.shot = F.frame; say('shards', r, p, lane(p, yaw, SHARD.far, SHARD.w)); for (const a of [-SHARD.fan, 0, SHARD.fan]) { const s = lane(p, yaw + a, SHARD.far, SHARD.w), l = []; around(s, e => l.push(e)); l.sort((a, b) => dist(a, p) - dist(b, p) || (a.index || 0) - (b.index || 0)); for (const e of l.slice(0, r === 3 ? SHARD.through : 1)) { strike(e, 'shards', r, 'physical', { still: true }); if (own('needle')) two.needle(e, l); } } }
  function wide(r, yaw) { const s = cone(p, yaw, WIDE.r, WIDE.angle); say('heavy', r, p, s); around(s, e => { strike(e, 'heavy', r, 'physical'); push(e, yawTo(p, e), 1); }); if (r === 3) { const q = disc(p, WIDE.wave); say('heavy', 3, p, q); around(q, e => hit(F, e, N, 'physical', 0, { secondary: true, gift: 'heavy' })); } }
  function rot(e, n, r) { if (!(e.hp > 0)) return; const b = e.blight; if (b) { b.n = Math.min(ROT.most, b.n + n); b.end = F.t + ROT.lasts; } else { e.blight = { n: Math.min(ROT.most, n), end: F.t + ROT.lasts, next: F.t + ROT.beat }; say('blight', r, e, disc(e, .6), e); } }
  function rotting(r) { for (const e of F.enemies) { const b = e.blight; if (!b || !(e.hp > 0)) continue; if (F.t > b.end) { e.blight = null; continue; } if (F.t >= b.next) { b.next += ROT.beat; if (H.may('hit')) hit(F, e, N * GIFTS.blight.power[r - 1] * b.n * ROT.beat, 'physical', 0, { secondary: true, gift: 'blight', still: true }); } } }
  function spread(e, r) { const not = [e], n = e.blight.n; e.blight = null; for (let i = 0; i < (r === 3 ? 3 : 1); i++) { const q = closest(e, ROT.jump, not); if (!q) break; not.push(q); rot(q, n, r); } }
  function pool(at, r) {
    if (full() || count('pool') >= POOL.most) return; say('pool', r, at, disc(at, POOL.r));
    field(F, { ...disc(at, POOL.r), gift: 'pool' }, 'physical', 0, .1, q => around(disc(q, r === 3 ? POOL.r * 1.8 : POOL.r), e => { if (contains(q, e)) strike(e, 'pool', r, 'physical', { still: true, from: q }); if (r === 3) push(e, yawTo(e, q), Math.min(POOL.pull, dist(e, q)), .3); }), POOL.lasts, POOL.beat);
  }
  function swamp(at) {
    if (full() || count('swamp') >= SWAMP.most) return;
    field(F, { ...disc(at, POOL.r), gift: 'swamp' }, 'fire', 0, SWAMP.wait, q => { if (!H.may('burst')) return; const s = disc(q, SWAMP.r); emit(F, 'burst', s, { range: SWAMP.r, element: 'fire', gift: 'swamp', power: power('swamp', 1) }); around(s, e => strike(e, 'swamp', 1, 'fire', { state: 'burn', from: q })); });
  }
  function lamps(r) {
    while (G.lamps.length < (r === 3 ? 2 : 1)) G.lamps.push({ x: p.x, y: p.y, z: p.z }); G.lamps.forEach((l, i) => { const q = spot(p, F.t * .8 + i * Math.PI, 1.5), k = .06; l.x += (q.x - l.x) * k; l.z += (q.z - l.z) * k; l.y = p.y; });
    if (F.t < G.lamp) return; const hitten = []; for (const l of G.lamps) { const e = closest(l, LAMP.far, hitten); if (e) { hitten.push(e); say('lamp', r, e, null, e); emit(F, 'arc', e, { from: { x: l.x, y: l.y + 1.6, z: l.z }, element: 'lightning' }); strike(e, 'lamp', r, 'lightning', { from: l }); } } if (hitten.length) G.lamp = F.t + LAMP.every;
  }
  function storm() {
    const c = G.storm ||= { x: p.x, y: p.y, z: p.z, n: 0 }; c.x += (p.x - c.x) * .04; c.z += (p.z - c.z) * .04; c.y = p.y; if (F.t < G.cloud) return;
    const l = []; for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && dist(e, c) < CLOUD.far) l.push(e); if (!l.length) return; G.cloud = F.t + CLOUD.every; const e = l[c.n++ % l.length]; say('storm', 1, e, disc(e, 1), e); strike(e, 'storm', 1, 'lightning', { from: c }); // each in turn
  }
  function crown() {
    G.candles.length = 0; if (!F.hero.hp) return; const u = (F.t - G.fly) / CROWN.time, out = u >= 0 && u < 1, r = CROWN.r + (out ? CROWN.far * (1 - (2 * u - 1) * (2 * u - 1)) : 0), way = out ? 1 + (u >= .5) : 0;
    for (let i = 0; i < CROWN.n; i++) { const q = spot(p, F.t * RING.turn % (2 * Math.PI) + i * 2 * Math.PI / CROWN.n, r), c = { x: q.x, y: p.y, z: q.z }; G.candles.push(c);
      for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && dist(e, c) < CROWN.touch + (e.wide || .35)) { if (out) { const k = G.fly * 4 + way; if (e.crown === k) continue; e.crown = k; } else { if (e.touch > F.t) continue; e.touch = F.t + RING.again; } strike(e, 'crown', 1, 'fire', { state: 'burn', from: c }); } }
  }
  function mill() {
    const s = disc(p, MILL.far); say('grinder', 1, p, s); around(s, e => push(e, yawTo(e, p), Math.min(dist(e, p) - MILL.to, 4), MILL.wait)); if (full()) return;
    field(F, { ...disc(p, MILL.r), gift: 'grinder' }, 'physical', 0, MILL.wait, q => around(q, e => strike(e, 'grinder', 1, 'physical', { from: q })));
  }
  const two = giftsTwo(F, G, { own, power, strike, say, around, closest, push, ice, rot, full }), or = (id, u, r) => own(id) || (own(u) ? r : 0); // a union keeps what its halves did
  return () => {
    if (F.result === 'lose') return;
    const heard = F.events.length, list = [...G.late, ...F.events], // late: what the gifts themselves struck and felled a step ago, or nobody would hear of it
      blade = own('wickblade'), cinder = own('cinder'), ring = own('ring'), third = own('drum'), rime = or('rime', 'winterbell', 2), pull = own('hook'); let drummed = false;
    const hot = own('hotstep'), bolt = own('boltstep'), step = own('second'), quick = own('quick'), blight = or('blight', 'plague', 2), bone = or('shards', 'needle', 2), hand = own('heavy'), skin = own('skin'), last = own('last'), cold = or('coldring', 'still', 2), lamp = own('lamp'), rotten = own('pool'), marsh = own('swamp'), king = own('crown'), grind = own('grinder');
    for (const v of list) {
      two.event(v);
      if (v.type === 'swing' && v.to === p && !v.echo) {
        if (v.combo === 3 && blade) { const yaw = v.shape?.yaw ?? p.yaw; wave(blade, yaw); if (blade === 3) { wave(3, yaw + WAVE.fan); wave(3, yaw - WAVE.fan); } }
        const yaw = v.shape?.yaw ?? p.yaw; G.twice = false; if (quick && ++G.blows % (quick === 3 ? 2 : 4) === 0) G.twice = true; if (bone) shards(bone, yaw);
        if (v.combo === 3) { if (hand) wide(hand, yaw); if (king) G.fly = F.t; if (grind) mill(); }
        if (v.combo === 1 && pull) hook(pull, v.shape?.yaw ?? p.yaw);
      } else if (v.type === 'dodge' && v.to === p && !v.skill) {
        if (hot) { G.laid = STEP.n; G.trail = F.t; } if (bolt) G.through = { at: { x: p.x, y: p.y, z: p.z }, seen: new Set() };
        if (step) { G.steps = F.t - G.stepped < TWICE.within ? G.steps + 1 : 1; G.stepped = F.t; if (G.steps <= (step === 3 ? 2 : 1)) { F.hero.dodgeCd = Math.min(F.hero.dodgeCd, F.hero.dodge); say('second', step, p, disc(p, 1)); } if (step > 1) G.double = F.t + TWICE.within; }
      } else if (v.type === 'hurt' && skin && v.from?.demon && v.from.hp > 0) {
        say('skin', skin, v.from, disc(v.from, 1), v.from); strike(v.from, 'skin', skin, 'ice', { state: 'chill' }); ice(v.from, SKIN.time); if (skin === 3) around(disc(p, SKIN.near), e => ice(e, SKIN.time));
      } else if (v.type === 'hit' && v.combo > 0 && v.from === p && !v.skill && !v.gift && v.tier !== 'tick' && (blight && rot(v.to, 1, blight), G.twice && v.to.hp > 0 && (say('quick', quick, v.to, null, v.to), strike(v.to, 'quick', quick, 'lightning')), G.double = -9, v.combo === 3)) {
        if (third && !drummed) { drummed = true; drum(v.to, third); }
        if (rime && v.to.hp > 0) chill(v.to, rime);
      } else if (v.type === 'death' && v.to !== p && (rotten && pool({ x: v.to.x, y: v.to.y, z: v.to.z }, rotten), marsh && swamp({ x: v.to.x, y: v.to.y, z: v.to.z }), last === 3 && G.low && F.hero.hp > 0 && (F.hero.hp = Math.min(F.hero.max, F.hero.hp + Math.max(1, Math.round(F.hero.max * .01)))), blight && v.to.blight && spread(v.to, blight), cinder) && (!v.gift || cinder === 3 && v.gift === 'cinder' && !v.again)) burst({ x: v.to.x, y: v.to.y, z: v.to.z }, cinder, v.gift === 'cinder');
    }
    if (king) crown(); else if (ring) candles(ring); else G.candles.length = 0;
    two.step(); dodging(hot, bolt); heat(own('furnace'), last); if (blight) rotting(blight); if (lamp) lamps(lamp); else G.lamps.length = 0; if (own('storm')) storm(); else G.storm = null;
    if (cold) { if (G.again && F.t >= G.again) { G.again = 0; frost(cold); } if (F.t >= G.cold && near(COLD.r)) { G.cold = F.t + COLD.every; frost(cold); if (cold === 3) G.again = F.t + .45; } }
    G.late = F.events.slice(heard).filter(v => (v.type === 'hit' || v.type === 'death') && v.gift);
  };
}

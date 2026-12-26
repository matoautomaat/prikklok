// THE HUNDRED WICKS: what your gifts do while you fight. They read what the fight itself said in this step (F.events), as bless() of Lantern Deep
// does, and strike after everybody has moved. Numbers and words: echo/rules/wicks_gifts.js. No clock, no chance: the service plays it again.
// What a gift does wakes no other gift (a hit of a gift carries `gift`), except the last rank of Cinder Burst, once.
import { Math } from './rt_exact.js';
import { GIFTS } from '../echo/rules/wicks_gifts.js';
import { FIELDS } from './rt_horde.js';
import { cone, contains, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { field, hit, hold } from './rt_hits.js';

const N = 16.5; // the middle blow of the stick; your attack comes on top in hit()
const WAVE = { far: 6, speed: 15, r: 1.05, fan: .5 }, BURST = { r: 2.4, wait: .09 }, RING = { r: 2, r2: 3.4, turn: 2.7, touch: .5, again: .8, n: 3 }, DRUM = { jump: 5.5, n: 3 }, RIME = { need: [3, 2, 2], time: 1.2, near: 2 }, HOOK = { far: 5, angle: 1.7, to: 1.55, time: .2 };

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
  const G = F.gifts = { candles: [] };
  function candles(r) {
    G.candles.length = 0; const h = F.hero; if (!h.hp) return;
    for (let k = 0; k < (r === 3 ? 2 : 1); k++) for (let i = 0; i < RING.n; i++) {
      const a = (k ? -1 : 1) * (F.t * RING.turn / (k ? 1.4 : 1)) % (2 * Math.PI) + i * 2 * Math.PI / RING.n, q = spot(p, a, k ? RING.r2 : RING.r), c = { x: q.x, y: p.y, z: q.z }; G.candles.push(c);
      for (const e of F.enemies) if (e.hp > 0 && !(e.born > 0) && dist(e, c) < RING.touch + (e.wide || .35) && (k ? e.touch2 : e.touch) <= F.t) { if (k) e.touch2 = F.t + RING.again; else e.touch = F.t + RING.again; strike(e, 'ring', r, 'fire', { state: 'burn', from: c }); }
    }
  }
  return () => {
    if (F.result === 'lose') return;
    const list = F.events.slice(), blade = own('wickblade'), cinder = own('cinder'), ring = own('ring'), third = own('drum'), rime = own('rime'), pull = own('hook'); let drummed = false;
    for (const v of list) {
      if (v.type === 'swing' && v.to === p && !v.echo) {
        if (v.combo === 3 && blade) { const yaw = v.shape?.yaw ?? p.yaw; wave(blade, yaw); if (blade === 3) { wave(3, yaw + WAVE.fan); wave(3, yaw - WAVE.fan); } }
        if (v.combo === 1 && pull) hook(pull, v.shape?.yaw ?? p.yaw);
      } else if (v.type === 'hit' && v.combo === 3 && v.from === p && !v.skill && v.tier !== 'tick') {
        if (third && !drummed) { drummed = true; drum(v.to, third); }
        if (rime && v.to.hp > 0) chill(v.to, rime);
      } else if (v.type === 'death' && v.to !== p && cinder && (!v.gift || cinder === 3 && v.gift === 'cinder' && !v.again)) burst({ x: v.to.x, y: v.to.y, z: v.to.z }, cinder, v.gift === 'cinder');
    }
    if (ring) candles(ring); else G.candles.length = 0;
  };
}

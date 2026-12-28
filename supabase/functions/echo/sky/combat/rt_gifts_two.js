// THE HUNDRED WICKS, the second half of the gifts: slowburn, shatter, mirror, fork, over, pull, cloud, vine, rattle, and the unions winterbell,
// plague, needle, still. rt_gifts.js calls it: T.event(v) for everything the fight said in this step, T.step() after that. The same rules as
// there: no clock, no chance, and what a gift does wakes no other gift (it carries `gift`); unions may go on, held back by F.horde.may().
//   K = { own, power, strike, say, around, closest, push, ice, rot, full }     what they share, from rt_gifts.js
import { Math } from './rt_exact.js';
import { DT, disc, dist, emit, spot, yawTo } from './rt_space.js';
import { flinch } from './rt_flinch.js';
import { field, hit } from './rt_hits.js';
import { charge } from './rt_spells.js';

const SEAR = { lasts: 3, beat: .5, touch: 1.5, burst: 2 }, SPLINTER = { far: 5.5, n: 6 }, DOUBLE = { lasts: 2.5, r: 3, lure: 6.5 }, FORK = { far: 5.5, n: [2, 2, 5], again: .25 }, OVER = { more: [1, 2, 2], most: 3, near: 3.2 };
const PULL = { far: 6, to: 1.1, hold: .8 }, CLOUD = { r: 2.6, lasts: 3, beat: .5 }, VINE = { every: [6, 4, 4], most: 2, shield: 20 }, MASK = { kills: 12, blow: .3, lasts: 12, bite: .8, far: 9, speed: 7, reach: 1.1, r: 2.4 }, BELL = 3, NEEDLE = { far: 4.5, n: 3 };
const ROTS = ['blight', 'pool', 'cloud', 'plague', 'swamp'];
export function giftsTwo(F, G, K) {
  const p = F.player, H = F.horde, { own, power, strike, say, around, closest, push, ice, rot, full } = K; let ids = 0;
  Object.assign(G, { doubles: [], imps: [], bones: 0, ticks: 0, healed: 0, over: 0, second: 0, forked: -9, veil: null });
  const alive = e => e.hp > 0 && !(e.born > 0), small = e => !e.boss && e.role !== 'elite';
  const sear = e => { if (!alive(e)) return; if (e.sear) e.sear.end = F.t + SEAR.lasts; else e.sear = { end: F.t + SEAR.lasts, next: F.t + SEAR.beat }; };
  function searing(r) {
    for (const e of F.enemies) { const s = e.sear; if (!s || !(e.hp > 0)) continue; if (F.t > s.end) { e.sear = null; continue; } if (F.t < s.next) continue; s.next += SEAR.beat; strike(e, 'slowburn', r, 'fire', { state: 'burn', still: true }); for (const q of F.enemies) if (q !== e && alive(q) && !q.sear && dist(q, e) < SEAR.touch) { sear(q); say('slowburn', r, q, disc(q, .7), q); break; } }
  }
  // a cloud of blows round a place, once
  const burst = (id, at, range, r, element, more = {}, then = null) => { const s = disc(at, range); say(id, r, at, s); around(s, e => { strike(e, id, r, element, { from: s, ...more }); then?.(e); }); };
  function splinters(e, r) { say('shatter', r, e, disc(e, 2)); const not = [e]; for (let i = 0; i < SPLINTER.n; i++) { const q = closest(e, SPLINTER.far, not); if (!q) break; not.push(q); strike(q, 'shatter', r, 'ice', { from: e, ...(r === 3 && { state: 'chill' }) }); } }
  function double(r) { const at = F.hero.left || p, yaw = at.yaw || 0; for (const k of r === 3 ? [-1, 1] : [0]) { const q = spot(at, yaw + 1.5708, k * 1.4), d = { id: 'd' + ++ids, x: q.x, y: p.y, z: q.z, yaw: p.yaw, end: F.t + DOUBLE.lasts }; G.doubles.push(d); say('mirror', r, d, disc(d, 1)); } while (G.doubles.length > 4) G.doubles.shift(); }
  function doubles(r) {
    for (let i = G.doubles.length - 1; i >= 0; i--) if (F.t >= G.doubles[i].end) { const d = G.doubles.splice(i, 1)[0]; burst('mirror', d, DOUBLE.r, r, 'ice', { state: 'chill' }); }
    for (const e of F.enemies) { e.lure = null; if (!alive(e) || !small(e)) continue; let least = DOUBLE.lure; for (const d of G.doubles) { const n = dist(e, d); if (n < least) { least = n; e.lure = d; } } if (e.lure && !e.cue) e.rest = Math.max(e.rest || 0, .2); } // it runs to the figure and does not strike you
  }
  function fork(v, r) { if (F.t < G.forked + FORK.again || !H.may('chain')) return; G.forked = F.t; const not = [v.to]; for (let i = 0; i < FORK.n[r - 1]; i++) { const q = closest(v.to, FORK.far, not); if (!q) break; not.push(q); emit(F, 'arc', q, { from: v.to, element: 'lightning' }); strike(q, 'fork', r, 'lightning', { from: v.to }); } if (not.length > 1) say('fork', r, v.to, null, v.to); }
  function over(v, r) { if (F.t >= G.second) { G.second = F.t + 1; G.over = 0; } if (G.over >= OVER.most) return; const n = Math.min(OVER.more[r - 1], OVER.most - G.over); G.over += n; charge(F, n); say('over', r, p, null); if (r === 3) { const q = closest(v.to, OVER.near, [v.to]); if (q) { emit(F, 'arc', q, { from: v.to, element: 'lightning' }); strike(q, 'over', 3, 'lightning', { from: v.to }); } } }
  function pull(id, r, seconds, cold) { const t = F.target?.hp > 0 && dist(F.target, p) < PULL.far ? F.target : p, s = disc(t, PULL.far); say(id, r, t, s); around(s, e => { strike(e, id, r, cold ? 'ice' : 'physical', { still: true, from: s }); if (e !== t) push(e, yawTo(e, t), Math.min(dist(e, t) - PULL.to, 4)); if (cold) ice(e, seconds); else if (seconds) flinch(F, e, seconds); }); }
  function veil(r) { if (full()) return; if (G.veil) G.veil.remaining = 0; G.veil = field(F, { ...disc(p, CLOUD.r), gift: 'cloud' }, 'physical', 0, .1, q => around(q, e => { if (small(e) && !e.cue) e.rest = Math.max(e.rest || 0, .7); strike(e, 'cloud', r, 'physical', { still: true, from: q }); }), CLOUD.lasts, CLOUD.beat); say('cloud', r, p, disc(p, CLOUD.r)); }
  function vine(r) { if (++G.ticks < VINE.every[r - 1]) return; G.ticks = 0; if (F.t >= G.healed + 1) { G.healed = F.t; G.given = 0; } if (G.given >= VINE.most) return; G.given++; const h = F.hero; if (!(h.hp > 0)) return; if (h.hp < h.max) h.hp = Math.min(h.max, h.hp + 1); else if (r === 3) { h.shield = Math.max(h.shield || 0, Math.min(VINE.shield, (h.shield || 0) + 1)); h.shieldMax = Math.max(h.shieldMax || 0, h.shield); } say('vine', r, p, null); }
  function mask(most) { if (G.imps.length >= most) { G.bones = Math.min(G.bones, MASK.kills); return; } G.bones -= MASK.kills; const q = spot(p, p.yaw + 2 + ids * 1.3, 1.3), m = { id: 'm' + ++ids, x: q.x, y: p.y, z: q.z, yaw: p.yaw, end: F.t + MASK.lasts, next: F.t + .3 }; G.imps.push(m); say('rattle', 1, m, disc(m, 1)); }
  function masks(r, court) {
    for (let i = G.imps.length - 1; i >= 0; i--) {
      const m = G.imps[i]; if (F.t >= m.end) { G.imps.splice(i, 1); if (court) burst('plague', m, MASK.r, 1, 'physical', {}, e => rot(e, 2, 2)); continue; }
      const taken = G.imps.filter(q => q !== m && q.to).map(q => q.to), e = closest(m, MASK.far, taken) || closest(m, MASK.far); m.to = e; const home = e || spot(p, F.t * 1.2 + i * 1.6, 1.4), d = dist(m, home), yaw = d > .05 ? yawTo(m, home) : m.yaw, go = Math.min(MASK.speed * DT, Math.max(0, d - (e ? .8 : 0))); const q = spot(m, yaw, go); m.x = q.x; m.z = q.z; m.y = p.y; m.yaw = yaw;
      if (e && d < MASK.reach + (e.wide || .35) && F.t >= m.next) { m.next = F.t + MASK.bite; if (court) { hit(F, e, power('rattle', 1), 'physical', 0, { secondary: true, gift: 'plague', from: m }); rot(e, 1, 2); } else strike(e, 'rattle', r, 'physical', { from: m }); m.bit = F.t; }
    }
  }
  return {
    // a splinter of Needle Storm flies on
    needle(e, hitten) { const not = [e, ...hitten]; for (let i = 0; i < NEEDLE.n; i++) { const q = closest(e, NEEDLE.far, not); if (!q) break; not.push(q); if (!i) say('needle', 1, e, disc(e, 1), e); strike(q, 'needle', 1, 'physical', { still: true, from: e }); } },
    event(v) {
      const mine = v.type === 'hit' && v.from === p && !v.gift && v.tier !== 'tick';
      if (mine) { if (own('slowburn') && v.to.hp > 0) sear(v.to); if (v.skill && own('fork')) fork(v, own('fork')); if (v.crit && own('over')) over(v, own('over')); if (v.combo > 0 && !v.skill) G.bones += MASK.blow; }
      if (v.type === 'hit' && ROTS.includes(v.gift) && own('vine')) vine(own('vine'));
      if (own('mirror') && (v.type === 'perfect' || v.type === 'hurt' && v.plain && F.hero.protection && !(F.t < G.iced))) { G.iced = F.t + 1; double(own('mirror')); } // PLAIN: also when a normal attack falls into your dodge (it still hurts), once a dodge
      if (v.type === 'cast' && v.to === p) { if (own('still')) pull('still', 1, 1, true); else if (own('pull')) pull('pull', own('pull'), own('pull') === 3 ? PULL.hold : 0, false); if (own('cloud')) veil(own('cloud')); }
      if (v.type === 'death' && v.to !== p) {
        G.bones++; const e = v.to, cold = e.frost > 0 || v.combo === 3 && v.from === p && (own('rime') || own('winterbell')); // your third blow is the cold one, also when it fells at once
        if (cold && own('winterbell') && H.may('burst')) burst('winterbell', { x: e.x, y: e.y, z: e.z }, BELL, 1, 'ice', { state: 'chill' }, q => ice(q, 1.2)); else if (cold && own('shatter') && v.gift !== 'shatter') splinters(e, own('shatter'));
        if (e.sear && own('slowburn') === 3 && v.gift !== 'slowburst' && H.may('burst')) { const s = disc(e, SEAR.burst); say('slowburn', 3, e, s); around(s, q => hit(F, q, 16.5 * .8, 'fire', 0, { secondary: true, gift: 'slowburst', state: 'burn', from: s })); }
      }
    },
    step() {
      if (own('slowburn')) searing(own('slowburn')); if (G.doubles.length || own('mirror')) doubles(own('mirror') || 1);
      const court = own('plague'), r = own('rattle'); if (court || r) { if (G.bones >= MASK.kills * (court ? .5 : 1)) { if (court) G.bones += MASK.kills * .5; mask(court ? 4 : r === 3 ? 3 : 1); } masks(r || 2, court); } else G.imps.length = 0;
      if (G.veil) { if (!F.fields.includes(G.veil)) G.veil = null; else if (own('cloud') === 3) { G.veil.x += (p.x - G.veil.x) * .08; G.veil.z += (p.z - G.veil.z) * .08; } }
    },
  };
}

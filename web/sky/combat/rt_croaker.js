// Pearl Croaker, the old frog of the Pearl Marsh: what is only true of it. Its blows stand in rt_threats.js, its strings in rt_kits.js, its body in view_giant_toad.js.
//   beads   its throat swells twice; then it spits three slow beads, each to where it last saw you at that moment. Who keeps walking is never there any more
//   gulp    a heavy blow (the third cut, a spell that lands well) while it swells or spits makes it swallow one bead, once each time
//   slack   after the last bead its throat hangs slack: the weak place
//   pondfall  a leap onto you, out of the water onto the bank; whatever it hit, it then lies there for 1,1 s
// Part of what the service plays again: no clock, no chance of its own.
//   keeps   it never leaps further from its pool than 8,5 m: who stands beyond that is out of its reach, and is not driven off its ground
//   events: spit { shape, n } a bead is on its way · gulp { left } · impact { shape.bead } it came down
import { Math } from './rt_exact.js';
import { DT, disc, dist, emit, spot, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { shown } from './rt_autumn.js';
import { home, lay } from './rt_waters.js'; // WATERS: pearls, chorus

export const ID = 'croaker', BEADS = 3, GULPS = 1;
export const BEAD = { range: 1.7, speed: 7, least: .85, every: .42, mouth: 1.2 }; // metres; metres a second; seconds in the air at least; seconds between two; metres before its middle
export const REST = 1.1, SLACK = 1.5, HARD = .035; // seconds on the bank; seconds slack; the share of its life that makes a spell a heavy blow
const drop = (F, s) => { const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); };
const strong = (F, e) => F.events.find(v => v.type === 'hit' && v.to === e && (v.tier === 'third' || v.tier === 'heavy' || v.tier === 'spell' && v.amount >= e.max * HARD));

function hush(F, e) { for (const s of e.beads || []) drop(F, s); e.beads = []; e.spit = null; e.gulps = 0; }
function fly(F, e, damage) {
  const p = e.eyed || F.player, from = spot(e, e.yaw = yawTo(e, p), BEAD.mouth), y = F.floor(p.x, p.z, p.y);
  const s = { source: e, element: 'water', move: 'blast', damage, progress: 0, locked: true, projectile: true, bead: BEADS - e.spit.left + 1, t: 0, at: Math.max(BEAD.least, dist(from, p) / BEAD.speed), x0: from.x, z0: from.z, ...disc({ x: p.x, y: Number.isFinite(y) ? y : p.y, z: p.z }, BEAD.range) };
  e.beads.push(s); F.warnings.push(s); emit(F, 'spit', e, { from: e, shape: s, n: s.bead });
}
export const croaker = {
  place: 'throat', parts: [.68, .4], life: 1, might: 2.3, ground: 20, keeps: 8.5,
  // the swelling itself hurts nobody
  begin(F, e, q) { if (q.id === 'beads') { q.marks[0].tagged = -1; e.gulps = 0; } },
  // a blow is over. -> true: its opening is settled here
  ended(F, e, q, whole, bare) {
    if (q.id === 'beads') { e.beads ||= []; e.spit = { left: BEADS - (e.gulps || 0), next: 0, damage: q.damage, whole }; if (whole) e.open = Math.max(e.open, BEADS * BEAD.every + SLACK); return true; }
    if (q.id === 'pondfall') { e.open = Math.max(e.open, whole ? REST : 0); e.rest = Math.max(e.rest, whole ? REST : 0); bare(F, e, whole ? REST : .6); return true; }
    return false;
  },
  lay, track() {},
  step(F, e, bare) {
    shown(e); home(F, e);
    if (!e.hp || F.result) { hush(F, e); return; }
    const p = F.player; if (F.visible(e, p)) { const o = e.eyed ||= { x: 0, y: 0, z: 0 }; o.x = p.x; o.y = p.y; o.z = p.z; }
    if ((e.cue?.id === 'beads' || e.spit?.left > 0) && (e.gulps || 0) < GULPS && strong(F, e)) {
      e.gulps = (e.gulps || 0) + 1; if (e.spit) e.spit.left--; emit(F, 'gulp', e, { from: e, left: e.spit ? e.spit.left : BEADS - e.gulps });
    }
    const s = e.spit;
    if (s) {
      if (s.left > 0 && (s.next -= DT) < 1e-8) { fly(F, e, s.damage); s.left--; s.next = BEAD.every; }
      if (s.left <= 0) { e.spit = null; bare(F, e, s.whole ? SLACK : .9); }
    }
    if (!e.beads?.length) return;
    for (const b of e.beads) {
      b.t += DT; b.progress = Math.min(1, b.t / b.at); if (b.t + 1e-8 < b.at) continue;
      b.started = b.done = true; emit(F, 'impact', b, { shape: { ...b }, element: b.element, from: e }); hurt(F, b); drop(F, b);
    }
    e.beads = e.beads.filter(b => !b.done);
  },
  hush,
};

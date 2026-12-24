// The five that carry only yourself: rise, glide, dive and the short jump. What the other spells do: rt_spells.js.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { DT, clamp, disc, dist, emit, spot, trace, yawTo } from './rt_space.js';
import { strikeArea } from './rt_hits.js';

const FALL = 26; // power of a landing
export function flight(F, input) {
  const h = F.hero, p = F.player;
  if (!h.hover) return;
  h.hover = Math.max(0, h.hover - DT);
  const base = h.land, ground = F.floor(p.x, p.z, base);
  if (Number.isFinite(ground) && Math.abs(ground - base) <= .42) {
    h.land = ground;
    h.landing = { x: p.x, y: ground, z: p.z };
  } else {
    p.x = h.landing.x; p.z = h.landing.z;
    p.vx = p.vz = 0;
  }
  if (h.flight === 'glide' && input.attack) { h.hover = Math.min(.25, h.hover); h.slam = true; }
  h.height = clamp(h.height + DT * (input.up ? 2 : input.down ? -2.6 : 0), .7, 3.6);
  if (h.flight === 'dive') {
    const goal = h.diveTarget, yaw = yawTo(p, goal);
    const q = trace(F, p, yaw, Math.min(dist(p, goal), DT * 15), h.land);
    p.x = q.x; p.z = q.z; h.land = q.y;
  }
  const altitude = h.height * Math.min(1, h.hover / (h.flight === 'dive' ? .22 : .45));
  p.ground = null; p.vy = 0;
  p.y += clamp(h.land + altitude - p.y, -.32, .14);
  if (h.hover < 1e-8) {
    p.y = h.land;
    if (h.slam || h.flight === 'dive') {
      const element = h.slam ? 'wind' : 'fire', s = disc(p, 2.8), skill = h.slam ? 20 : 9;
      emit(F, 'impact', p, { element, shape: s, skill });
      strikeArea(F, s, FALL, element, skill, { heavy: true });
    }
    h.flight = h.land = null; h.slam = false; h.hover = 0;
  }
}

// -> whether you left the ground
export function takeOff(F, id, goal) {
  const h = F.hero, p = F.player, floor = F.floor(p.x, p.z, h.land ?? p.y);
  if (!Number.isFinite(floor) || p.y - floor > 4) return false;
  h.flight = id === 9 ? 'dive' : id === 20 ? 'glide' : 'hover';
  h.hover = ({ 19: 6, 20: 4, 9: .62, 28: 7 })[id];
  h.diveTarget = goal; h.land = floor; h.height = id === 9 ? 2.9 : 1.65;
  h.landing = { x: p.x, y: floor, z: p.z };
  if (id === 28) h.shield = h.shieldMax = Math.round(h.max * .2);
  return true;
}

// -> whether there was room to jump
export function blink(F, yaw, reach) {
  const p = F.player, h = F.hero, end = trace(F, p, yaw, reach, h.land ?? p.y);
  if (dist(p, end) < .6) return false;
  emit(F, 'dodge', p, { element: 'shadow', skill: 33, yaw });
  p.x = end.x; p.z = end.z; p.vx = p.vz = 0;
  if (p.ground) p.y = end.y;
  h.safe = Math.max(.19, h.safe);
  return true;
}

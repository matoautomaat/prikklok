// What a blow of an animal shows on the ground. The body tells that it comes (view_moves.js, view_own.js, view_beast.js), the ground only
// what no body can tell: how far a large blow reaches, where something falls, which floor stays dangerous. It never says more than the
// rules (rt_threats.js) really do, and nothing here is read back by them.
//   quick bites, claws, shoves and short runs   nothing at all
//   a run          the lane is never filled: only the body hurts, there where it is. a: a small arrow before its feet, just before it goes
//                  b: the first metres of both edges, from the moment it can no longer turn
//   breath, tail, beam, bolt      light gathers at the body (view_omens.js).    b: a thin edge from that same moment
//   a large blow round itself     cracks that grow to where it ends, and there a thin edge
//   what falls                    its shadow       water, poison       the floor itself, with a clear edge as long as it is dangerous
//   a front over the ground       the front itself, exactly as wide as it hurts
//   anything a giant does         its whole place, in one warm colour, filling up until it comes down
// Who chose clear signs in the options gets the big coloured shapes (strong).
// RED: the owner wants to see of EVERY blow of an animal where it lands: its whole place in red, filling up until it comes down (version c, what
// everybody gets). It is still exactly the shape of the rules. The quieter a and b above stay to lay next to it: ?signs=a, ?signs=b.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from './view_ink.js';
import { BY_ID } from '../echo/rules/species.js';

export const VERSION = 'c';
const LAST = .24, EARTH = 0xffe2b0, DANGER = 0xff2414; // seconds before it goes in which a shows its small sign
const { min, max, hypot, sin, cos } = Math, clamp = x => min(1, max(0, x));
// ?signs=a, ?signs=b in the address: to lay the two next to each other.
export function signsOf(settings, query = globalThis.location?.search || '') {
  return settings?.signs === 'strong' ? 'strong' : /[?&]signs=([abc])\b/.exec(query)?.[1] || VERSION;
}

// s: one of F.warnings. -> null: nothing on the ground. big: the coloured shape. Else what view_marks.js draws.
export function groundOf(s, version = VERSION, own = false) {
  const q = s.source?.cue, quick = !!q?.light, move = s.move;
  if (s.duel) return q?.id === 'still' && !s.started ? { look: 'front', power: 0, edge: .3 + .4 * s.progress } : null; // DUEL: you read its body and its blade, not the floor; only the widest blow has a thin edge
  if (move === 'wave' && s.started) return version === 'strong' ? { big: true } : { look: 'front', power: 1, edge: .8 };
  if (s.lies) return s.started ? { look: 'burn', power: min(1, (s.at + s.life - s.t) * 1.4), edge: .9 } : { look: 'zone', power: 1, edge: .8, grown: s.progress }; // PERIL: it stays there, whatever the giant does meanwhile
  if (version === 'strong') { if (!quick || own) return { big: true }; version = 'c'; } // RED: a quick blow too
  if (s.bead) return { look: 'shadow', power: .55 + .45 * s.progress, edge: .35 + .65 * s.progress }; // PEARL CROAKER: a bead on its way
  if (s.toll) return { look: 'cracks', power: .5 + .5 * s.progress, edge: .7 + .3 * s.progress, grown: 1, glow: true }; // BELLHART: the ring of a bell, whatever it does meanwhile
  if (s.move === 'tide') return null; // SKERROK: its own sea shows where it is (view_giant_sker.js)
  if (!q) return null;
  if (q.id === 'lash') return { look: 'front', power: .3 + .6 * s.progress, edge: .3 + .6 * s.progress }; // SKERROK: a ring, free in its middle
  // A giant is too large to read by its body alone: you stand under it. Everything it does shows where it lands, from the first moment on; the
  // light grows from the middle to the edge, and the edge is brightest once it can no longer turn. Its own blow in full, a quick one thinner.
  if (s.dark || s.gaps || s.slices || s.cross || s.star || s.round && !s.beam) return null; // WICKS: view_wicks.js draws the rings of the bell, the slices of the Verdict and the cross
  if (BY_ID[s.source?.species]?.demon) { const small = s.source.species === 'wickimp', on = s.started && move !== 'pool' && !s.beam; return on ? null : { look: 'zone', power: small ? .9 : 1, edge: s.locked || s.started ? 1.05 : 1.02, grown: s.started ? 1 : clamp(q.t / Math.max(.05, s.at)) }; } // WICKS: in the dark every blow shows its whole place in red; a small bite softer
  if (move === 'star' && s.started) return { look: 'burn', power: .8, edge: 1 }; // PERIL: it is lit now
  if (s.source?.boss) return s.started && move !== 'pool' && move !== 'star' ? null : { look: 'zone', power: s.started ? 1 : quick ? .72 : 1, edge: s.locked || s.started ? 1 : .6, grown: s.started ? 1 : clamp((q.t - (s.wait || 0)) / Math.max(.05, s.at - (s.wait || 0))) };
  if (version === 'c' && s.source?.side !== 'friend') { // RED
    if (s.started) { if (move === 'pool') return { look: 'water', power: 1, edge: 1, grown: 1 }; if (move !== 'charge') return null; }
    return { look: 'zone', power: quick ? .85 : 1, edge: s.locked || s.started ? 1 : .75, grown: s.started ? 1 : clamp(q.t / max(.05, s.at)) };
  }
  const t = q.t, left = s.at - t, stands = q.duration * q.lock, since = t - stands, b = version === 'b', grown = clamp(t / stands);
  // The edge comes when the line stands still, within a tenth of a second, and is brightest just before the blow.
  const edge = clamp(since / .1) * (.55 + .45 * clamp(1.6 - left / LAST));
  switch (move) {
    case 'dive': case 'meteor': return own ? null : { look: 'shadow', power: quick ? .85 : 1, edge: quick ? edge * .55 : b ? edge : edge * .6 };
    case 'pool': return s.started ? { look: 'water', power: 1, edge: 1, grown: 1 } : { look: 'water', power: .45 + .4 * grown, edge: b ? edge : edge * .6, grown: .3 + .7 * grown };
    case 'slam': case 'blast': return quick ? null : { look: 'cracks', power: .55 + .45 * clamp(1 - left / .5), edge: b ? edge : edge * .55, grown: .25 + .75 * grown, glow: s.element !== 'physical' };
    case 'wave': return quick ? null : { look: 'cracks', power: .8 * grown, edge: 0, grown, glow: s.element !== 'physical' };
    case 'charge':
      if (quick || s.started) return null;
      return b ? edge > 0 ? { look: 'edge', power: edge, fade: 3.4 } : null : left < LAST ? { arrow: clamp((LAST - left) / .08) } : null;
    case 'tail': case 'breath': return !quick && b && edge > 0 ? { look: 'edge', power: edge * .9 } : null;
    case 'beam': case 'bolt': return !quick && b && edge > 0 ? { look: 'edge', power: edge * .9, fade: max(6, s.range * 1.25) } : null;
  }
  return null;
}

const V = () => new T.Vector3();
export function createGround({ marks, ink, camera, floor }) {
  const scars = Array.from({ length: 5 }, () => ({ left: 0, s: null })), p = V(), q = V(), r = V(), x = V(), y = V(), z = V(), shown = new Map();
  let next = 0;
  const colorOf = (s, red = false) => red && s.source?.cue && s.source.side !== 'friend' && !(s.started && s.move !== 'charge') && !s.lies && !s.toll && s.move !== 'tide' ? DANGER /* RED */ : BY_ID[s.source?.species]?.demon ? DANGER /* WICKS: in the dark halls every warning is red, the brightest thing there is */ : (s.lies || s.move === 'star') && s.started ? INK[s.element] : s.source?.boss && !s.toll && s.move !== 'tide' ? DANGER : s.element === 'physical' || !INK[s.element] ? EARTH : INK[s.element];
  function under(v) { const h = floor(v.x, v.z, v.y + .3); if (Number.isFinite(h) && Math.abs(h - v.y) < 1.2) v.y = h; v.y += .08; return v; }
  // One small arrow of dust before its feet: this way, now.
  function arrow(s, o) {
    const u = sin(s.yaw), w = cos(s.yaw), at = (v, along, side) => under(v.set(s.x + u * along + w * side, s.y || 0, s.z + w * along - u * side));
    for (const [wide, color, a] of [[.17, 0x2a1a12, .5], [.075, 0xfff3d6, .95]]) for (const side of [-1, 1]) { at(p, 1.45, 0); at(q, 1.05, side * .34); ink.quad(p, q, at(r, 1.05 - wide * 1.6, side * .34), at(x, 1.45 - wide * 1.6, 0), color, o * a); }
  }
  // Whoever strikes from outside the picture: a small bow with a point at that side of the glass, nearest to where it stands.
  function outside(e, o, t) {
    p.set(e.x, (e.y || 0) + (e.lift || 0) + .5, e.z).sub(camera.position);
    x.setFromMatrixColumn(camera.matrixWorld, 0); y.setFromMatrixColumn(camera.matrixWorld, 1); z.setFromMatrixColumn(camera.matrixWorld, 2);
    const far = -p.dot(z), tall = Math.tan((camera.fov || 50) * Math.PI / 360) / (camera.zoom || 1), wide = tall * camera.aspect, X = p.dot(x), Y = p.dot(y);
    if (far > .1 && Math.abs(X) < far * wide * .97 && Math.abs(Y) < far * tall * .97) return false;
    // Behind the lens: it stands below you in the picture, as it does on the ground.
    let h = far > .1 ? X / far : X, v = far > .1 ? Y / far : -hypot(far, .4 * Math.abs(X)); const l = hypot(h / wide, v / tall) || 1; h /= l; v /= l;
    const D = 1.1, big = .034 * min(tall, wide * 1.6), n = hypot(h, v) || 1, ux = h / n, uy = v / n, R = big / .466 * D; // smaller on a narrow screen, and never cut off by its side
    const cx = h * min(.84, 1 - 3 * R / D / wide) * D, cy = v * .7 * D;
    const at = (out, along, side) => out.copy(camera.position).addScaledVector(z, -D).addScaledVector(x, cx + ux * along * R - uy * side * R).addScaledVector(y, cy + uy * along * R + ux * side * R);
    const now = clamp((t - .5) * 2.2), a = min(1, o * 5);
    for (const [grow, color, alpha] of [[.3, 0x1c0d14, .7], [0, now > .9 ? 0xffffff : 0xffb13d, .97]]) {
      ink.quad(at(p, 2 + now * .4 + grow * 1.6, 0), at(q, -.35 - grow, .85 + grow), at(r, .35 - grow, 0), at(r, .35 - grow, 0), color, a * alpha);
      ink.quad(at(p, 2 + now * .4 + grow * 1.6, 0), at(q, -.35 - grow, -.85 - grow), at(r, .35 - grow, 0), at(r, .35 - grow, 0), color, a * alpha);
    }
    return true;
  }
  return {
    // own(e): somebody who draws its own shadow (the giants).
    show(F, age, dt, version, own = () => false) {
      shown.clear();
      for (const s of F.warnings) {
        const o = groundOf(s, version, own(s.source)), c = s.source?.cue;
        if (c && !s.started) shown.set(s.source, max(shown.get(s.source) || 0, c.t / c.duration));
        if (!o) continue;
        if (o.big) marks.paint(s, age); else if (o.arrow) arrow(s, o.arrow);
        else marks.paint(s, age, 0, colorOf(s, (version === 'c' || version === 'strong') && o.look === 'zone'), s.progress || 0, o);
      }
      for (const k of scars) { if (k.left <= 0) continue; const u = k.left / k.life; marks.paint(k.s, age, 3, colorOf(k.s), u, { look: 'cracks', power: .9 * u, edge: 0, grown: .8 + .2 * (1 - u), glow: k.s.element !== 'physical' }); k.left -= dt; }
      for (const [e, t] of shown) if (e.hp > 0) outside(e, t, t);
    },
    // Where it came down the ground stays broken for a moment.
    land(e) {
      const s = e.shape; if (!s || !['slam', 'blast', 'dive', 'meteor'].includes(s.move)) return;
      const k = scars[next++ % scars.length]; k.s = { ...s, kind: 'disc', range: s.range }; k.left = k.life = .55;
    },
    clear() { for (const k of scars) k.left = 0; },
  };
}

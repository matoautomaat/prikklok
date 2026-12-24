// The same map queries for targeting, movement and the replay of a fight. A fight asks thousands of times a second whether there is
// floor and whether somebody can be seen, so here is a quick way to the very same answers as floorAt (sim.js) and clear (camera.js):
// what can never block is left out beforehand, heights are asked before outlines, and nothing is worked out that is not used.
import { big, clear } from '../camera.js';
import { P } from '../sim.js';

const PAD = 0.32, { sqrt, abs, ceil, max, cos, sin } = Math, STEP = P.STEP;
const put = [0, 0]; // a point seen from a beam that turns
function local(s, x, z) { const dx = x - s.cx, dz = z - s.cz; if (s.turns && s.cyaw) { const co = cos(s.cyaw), si = sin(s.cyaw); put[0] = dx * co - dz * si; put[1] = dx * si + dz * co; } else { put[0] = dx; put[1] = dz; } }
const slope = s => { const u = (put[0] * s.ux + put[1] * s.uz) / (2 * s.lhz) + 0.5; return s.y0 + (s.y1 - s.y0) * (u < 0 ? 0 : u > 1 ? 1 : u); };

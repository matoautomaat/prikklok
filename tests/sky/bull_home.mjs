// The bull's gate, road and yard lie east of his kingdom since 2027, turned half round (web/sky/places/peak_turn.js). Their own tests go on in the numbers they were made in:
//   homeCourse(C) -> the same course, every thing and every person read and written "as at home". Who walks on it with sim.js walks over the real ground of the real land.
//   YARD as at home; inside(q) for a q as at home (echo/peak_gate.js)
import { view, out, outAt } from '../../web/sky/places/peak_turn.js';
import { YARD as FAR } from '../../web/sky/places/peak.js'; import { inside as within } from '../../web/sky/echo/peak_gate.js';
export const YARD = outAt(FAR), inside = q => within(outAt({ x: q.x, y: q.y, z: q.z }));
const LISTS = new Set(['solids', 'guards', 'hazards', 'homes', 'finds', 'crumbles', 'checkpoints', 'vines', 'lifts', 'nodes', 'gems', 'coins', 'items', 'cracks', 'winds']), seen = new WeakMap();
const eyes = l => l.map(o => (o && typeof o === 'object' && !Array.isArray(o) ? view(o) : o)), flat = f => (x, z, ...r) => f(...out(x, z), ...r), person = f => (p, ...r) => { const w = { ...view(p) }, out = f(w, ...r); Object.assign(view(p), w); if (p.ground) p.ground = view(p.ground); return out; }; // a person of the world, and back
export function homeCourse(C) {
  const cache = new Map(), list = l => { let h = cache.get(l); if (!h || h.n !== l.length) cache.set(l, h = { n: l.length, v: eyes(l) }); return h.v; };
  const H = new Proxy(C, { get(o, k) {
    const v = o[k]; if (k === 'raw') return o; if (!v) return v;
    if (LISTS.has(k) && Array.isArray(v)) return list(v);
    if (k === 'near') return (x, z) => o.near(...out(x, z)).map(view);
    if (k === 'start') return view(v);
    if (k === 'horn') { let h = seen.get(v); if (!h) seen.set(v, h = { ...v, gate: outAt(v.gate), leaves: v.leaves.map(view), wicket: view(v.wicket) }); return h; }
    if (k === 'tend' || k === 'fall') return typeof v === 'function' ? person(v.bind(o)) : v;
    if (k === 'areaAt' || k === 'zoneAt') return flat(v.bind(o));
    if (k === 'hazardsAt') return z => list(v(out(0, z)[1]));
    return v;
  } });
  return H;
}

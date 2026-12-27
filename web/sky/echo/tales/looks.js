// WOLKENTUIN: how the hidden princesses look and move (folk.js leads them; shapes: art/sky/tales.py, already painted in their own colours).
import { LOOKS, MOVES, LONG, G } from '../folk_moves.js';
const W = '#FFFFFF', sets = [Array(8).fill(W)], who = (tall, more = {}) => ({ face: 'person', tall, elbow: 0.26, lap: [-1.05, 0.05, -0.8, 0.9, 0.62, 0.85], sets, ...more });
export const WHO = { sable: who(1.65), neris: who(1.7), shuo: who(1.71, { elbow: 0.34 }), shuo1: who(1.71, { elbow: 0.34 }), juno: who(1.69), eira: who(1.78, { elbow: 0.2, heavy: 0.8 }), tove: who(1.65, { elbow: 0.36 }), elowen: who(1.68), maud: who(1.66, { elbow: 0.34 }), samira: who(1.69, { elbow: 0.36 }), una: who(1.73, { elbow: 0.30 }) };
// VESPER: Orin, Kael and the man who was Vesper. STAND: who stands in for each until his own box is there; then only this line and OWN change
for (const k of ['orin', 'kael', 'vesperman']) WHO[k] = who(1.84, { elbow: 0.3 });
export const STAND = { orin: ['visitor', 1], kael: ['visitor', 5], vesperman: ['visitor', 9] };
Object.assign(LOOKS, WHO); for (const k in WHO) MOVES[k] = { ...MOVES.any, ...({ eira: { touched: MOVES.princess.touched }, sable: { touched: MOVES.princess.touched }, neris: { touched: MOVES.princess.touched }, tove: { touched: MOVES.princess.touched }, elowen: { touched: MOVES.princess.touched }, samira: { touched: MOVES.princess.touched } })[k] };
// Two things only they do: a kiss on the cheek, and coming down under an umbrella (figure.js holds it in her right hand)
const rise = (t, ...p) => { let i = 1; while (i < p.length - 1 && t > p[i][0]) i++; const [a, b] = [p[i - 1], p[i]], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u); };
const OURS = {
  kiss(P, g, t, { hand }) { const k = rise(t, [0, 0], [0.55, 1], [1.15, 1], [1.7, 0]); hand(g, 0, 0.05, 0.93, -0.11, 'hip'); hand(g, 1, 0.05, 0.93, -0.11, 'hip'); g[G.lean] = k * 0.27; g[G.up] = k * 0.03; g[G.hp] = -k * 0.12; g[G.hr] = k * 0.10; P.face = k > 0.4 ? 'shut' : 'happy'; },
  float(P, g, t, { hand }) { hand(g, 0, -0.17, 1.50, 0.17, 'fist'); hand(g, 1, -0.36, 0.98 + Math.sin(t * 1.3) * 0.03, 0.06, 'open'); g[G.roll] = Math.sin(t * 1.1) * 0.06; g[G.lean] = -0.04; g[G.fR] = 0.22 + Math.sin(t * 1.6) * 0.05; g[G.fL] = 0.12 - Math.sin(t * 1.6) * 0.05; P.face = 'happy'; },
}; LONG.kiss = 1.9; for (const k of [...Object.keys(WHO), 'princess']) Object.assign(MOVES[k], OURS);

// Who is made as a whole (art/sky/tales3d.py) has a box of her own; the braid princess lives in the box of the castle.
const OWN = new Set(['sable', 'neris', 'shuo', 'juno', 'eira', 'elowen', 'maud', 'samira', 'una', 'tove']); export const packOf = k => (OWN.has(k) ? 'tales_' + k : LOOKS[k] && !WHO[k] ? 'folk' : 'tales');
export async function people({ createFolk, w, look, kinds: who_, along }) { // people out of several boxes, led as one. along: who walks with you or lives in the keep: the demon castle does not draw the people of the island far behind you, but these it does (demon/way.js)
  const kinds = [...new Set(who_.map(k => STAND[k]?.[0] || k))];
  const by = new Map(); for (const k of kinds) by.set(packOf(k), [...(by.get(packOf(k)) || []), k]); const l = await Promise.all([...by].map(([pack, ks]) => createFolk({ w, look, kinds: ks, pack }))), of = Object.fromEntries([...by.values()].flatMap((ks, i) => ks.map(k => [k, l[i]]))); if (along) for (const F of l) F.group.userData.along = true;
  return { all: l, make: (k, o) => (STAND[k] ? of[STAND[k][0]].make(STAND[k][0], { size: WHO[k].tall / 1.72, variant: STAND[k][1], ...o }) : of[k].make(k, o)), show(on) { for (const F of l) F.group.visible = on; }, update(dt) { for (const F of l) F.update(dt); }, dispose() { for (const F of l) F.dispose(); } };
}

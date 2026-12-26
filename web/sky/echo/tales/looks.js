// WOLKENTUIN: how the hidden princesses look and move (folk.js leads them; shapes: art/sky/tales.py, already painted in their own colours).
import { LOOKS, MOVES } from '../folk_moves.js';
const W = '#FFFFFF', sets = [Array(8).fill(W)], who = (tall, more = {}) => ({ face: 'person', tall, elbow: 0.26, lap: [-1.05, 0.05, -0.8, 0.9, 0.62, 0.85], sets, ...more });
export const WHO = { sable: who(1.65), neris: who(1.7), shuo: who(1.71, { elbow: 0.34 }), shuo1: who(1.71, { elbow: 0.34 }), juno: who(1.69), eira: who(1.78, { elbow: 0.2, heavy: 0.8 }), tove: who(1.66) };
Object.assign(LOOKS, WHO); for (const k in WHO) MOVES[k] = { ...MOVES.any, ...({ eira: { touched: MOVES.princess.touched }, sable: { touched: MOVES.princess.touched }, neris: { touched: MOVES.princess.touched }, tove: { touched: MOVES.princess.touched } })[k] };

// Who is made as a whole (art/sky/tales3d.py) has a box of her own; the braid princess lives in the box of the castle.
const OWN = new Set(['sable', 'neris', 'shuo', 'juno', 'eira']); export const packOf = k => (OWN.has(k) ? 'tales_' + k : LOOKS[k] && !WHO[k] ? 'folk' : 'tales');
export async function people({ createFolk, w, look, kinds }) { // people out of several boxes, led as one
  const by = new Map(); for (const k of kinds) by.set(packOf(k), [...(by.get(packOf(k)) || []), k]); const l = await Promise.all([...by].map(([pack, ks]) => createFolk({ w, look, kinds: ks, pack }))), of = Object.fromEntries([...by.values()].flatMap((ks, i) => ks.map(k => [k, l[i]])));
  return { all: l, make: (k, o) => of[k].make(k, o), show(on) { for (const F of l) F.group.visible = on; }, update(dt) { for (const F of l) F.update(dt); }, dispose() { for (const F of l) F.dispose(); } };
}

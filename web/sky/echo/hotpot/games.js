// Two small games while you wait in The Dancing Ladle, in the panel: pairs of dishes, and the dumpling under one of three cups. No score is kept, nothing is lost.
//   newPairs(random) -> cards: [{ id, up, got }]   flip(cards, i) -> 'up' | 'pair' | 'miss' | 'won' | null      newCups(random, round) -> { at, swaps: [[i, j]] }   after(cups) -> where the dumpling is
export const PAIRS = ['beef', 'shrimp', 'dumpling', 'corn', 'tofu', 'enoki'];
const mix = (l, R) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export const newPairs = (R = Math.random) => mix([...PAIRS, ...PAIRS], R).map(id => ({ id, up: false, got: false }));
export function flip(C, i) { const c = C[i], open = C.filter(q => q.up && !q.got); if (!c || c.up || c.got || open.length > 1) return null; c.up = true; if (!open.length) return 'up'; if (open[0].id !== c.id) return 'miss'; open[0].got = c.got = true; return C.every(q => q.got) ? 'won' : 'pair'; }
export const close = C => { for (const c of C) if (!c.got) c.up = false; };
export function newCups(R = Math.random, round = 0) { const swaps = [], n = Math.min(4 + round, 9); let last = ''; while (swaps.length < n) { const s = [[0, 1], [1, 2], [0, 2]][Math.floor(R() * 3)]; if (s.join() !== last) swaps.push(s); last = s.join(); } return { at: Math.floor(R() * 3), swaps }; }
export const after = c => c.swaps.reduce((a, [i, j]) => (a === i ? j : a === j ? i : a), c.at); // places: the cups that stand on i and j change

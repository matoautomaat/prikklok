const B = a.batch, R = {}, drawn = () => { let n = 0; for (let i = 0; i < B._multiDrawCount; i++) n += B._multiDrawCounts[i] / 3; return n; };
for (const [k, x, z] of [['door', 6, 1.2], ['terrace', -16, 14], ['lawn', -30, 10], ['far lawn', -42, 13], ['car park', -5, -15]]) { let m = 0, c = 0; S(x, z); await nap(3500); for (let q = 0; q < 8; q++) { S(x, z, q * Math.PI / 4); await nap(450); m = Math.max(m, drawn()); c = Math.max(c, B._multiDrawCount); } R[k] = { awake: a.body.on, most: m, bodies: c }; }
R.bad = a.parts.filter(p => p.bad).map(p => p.name); return R;

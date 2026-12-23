// a fight of my own anywhere, through the button of the game: X0, Y0, Z0, YAW where I stand; MINE, THEIRS: [species, stage, level, more]; F0: more for the answer of 'fight'
for (let i = 0; i < 80 && !g.parts.wild; i++) { await run(0.1); await nap(50); }
if (D?.on) { D.stop(); await run(0.2); } for (let i = 0; i < 30 && g.scene; i++) { await run(0.1); await nap(20); }
g.store.state.bag && (g.store.state.bag.lanterns = { paper: 5, jade: 2, gold: 1, sky: 3 }); if (!g.store.state.started) { await g.store.do('start', { species: 'vonkel' }); g.sync(); g.around(); await run(0.5); }
if (D && globalThis.__o) await __again();
const mk = (id, [species, stage = 0, level = 8, o = {}]) => ({ id, species, stage, level, xp: 0, temper: 'calm', hue: 'plain', ...o });
const m = MINE.map((q, i) => mk('z' + i, q)), h = THEIRS.map((q, i) => mk('y' + i, q)); await Promise.all([...m, ...h].map(c => g.parts.beasts.load(c.species)));
window.__do ||= g.store.do; const real = window.__do; g.store.do = async (n, a) => n === 'fight' ? { fight: 'f', seed: SEED, kind: 'wild', skill: 'easy', mine: m, theirs: h, luck: {}, vs: 'x', ...F0 } : n === 'fightEnd' ? (window.__log = a.choices, { won: true, xp: m.map((c, i) => ({ id: c.id, n: i ? 12 : 31, ups: i ? 0 : 1, level: c.level + 1 })), learned: [] }) : real.call(g.store, n, a);
g.set(X0, Y0 + 1, Z0, YAW); await run(0.4); const f = { id: 'fake', species: h[0].species, level: h[0].level, area: 'meadow', x: X0 + Math.sin(YAW) * 3, y: g.p.y, z: Z0 + Math.cos(YAW) * 3 };
Object.defineProperty(g.parts.wild, 'near', { configurable: true, get: () => ({ wild: f, B: null, d: -2 }) }); g.look(); const o = g.offer; if (!o || !/^wild/.test(o.key)) return 'no offer ' + o?.key; o.do(); await nap(30);
for (let i = 0; i < 150 && !g.parts.duel?.site; i++) { await run(0.034); await nap(30); } delete g.parts.wild.near; Object.defineProperty(g.parts.wild, 'near', { configurable: true, get: () => null }); await __calm(); const s = g.parts.duel?.site; return [o.label, g.p.x.toFixed(1), g.p.y.toFixed(1), g.p.z.toFixed(1), 'cost', s?.cost?.toFixed(1), 'gap', s?.gap?.toFixed(1), g.parts.duel?.phase].join(' ');

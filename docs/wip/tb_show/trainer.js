// the same as stage.js but at a trainer: needs TRAINER id too; no place for trainers in the world yet, so meet() is called straight
for (let i = 0; i < 80 && !g.parts.wild; i++) { await run(0.1); await nap(50); }
if (D?.on) { D.stop(); await run(0.2); } for (let i = 0; i < 30 && g.scene; i++) { await run(0.1); await nap(20); }
if (!D && !globalThis.__o) { /* the button loads it */ } else await __again();
const mk = (id, [species, stage = 0, level = 8, o = {}]) => ({ id, species, stage, level, xp: 0, temper: 'calm', hue: 'plain', ...o });
const m = MINE.map((q, i) => mk('z' + i, q)), h = THEIRS.map((q, i) => mk('y' + i, q)); await Promise.all([...m, ...h].map(c => g.parts.beasts.load(c.species)));
window.__do ||= g.store.do; const real = window.__do; g.store.do = async (n, a) => n === 'fight' ? { fight: 'f', seed: SEED, kind: 'trainer', skill: 'hard', mine: m, theirs: h, vs: a.trainer, ...F0 } : n === 'fightEnd' ? (window.__log = a.choices, { won: true, xp: m.map((c, i) => ({ id: c.id, n: 24 - i * 6, ups: i ? 0 : 1, level: c.level + 1 })), learned: [] }) : real.call(g.store, n, a);
g.set(X0, Y0 + 1, Z0, YAW); await run(0.4); (globalThis.__fight || (n => g.parts.duel.meet(n)))({ trainer: TR, x: X0 + Math.sin(YAW) * 3, y: g.p.y, z: Z0 + Math.cos(YAW) * 3 }).then(r => window.__res = r, e => window.__res = 'ERR ' + e.message); await nap(30);
for (let i = 0; i < 150 && !g.parts.duel?.site; i++) { await run(0.034); await nap(30); } await __calm(); const s = g.parts.duel?.site; return [TR, 'cost', s?.cost?.toFixed(1), 'gap', s?.gap?.toFixed(1), g.parts.duel?.phase, window.__res?.how ?? ''].join(' ');

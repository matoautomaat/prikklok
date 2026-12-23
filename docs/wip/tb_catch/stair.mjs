// every trainer against parties of six different kinds, played clever or half-asleep: how often do you win?
const R0 = '/home/user/prikklok-turtle/web/sky/echo/rules/'; const [T, { createField }, { SPECIES }, { rng, shuffle }] = await Promise.all(['temples', 'field', 'species', 'rand'].map(f => import(R0 + f + '.js')));
const party = (R, l, n = 6) => shuffle(R, SPECIES.filter(s => s.rarity !== 'mythic')).slice(0, n).map((s, i) => ({ id: 'm' + i, species: s.id, stage: l >= s.grows.level + 1 ? 1 : 0, level: Math.max(1, l), temper: 'calm', hue: 'plain' }));
export function rate(t, dl, { n = 6, clever = 0.6, ease = 0, N = 60 } = {}) {
  const R = rng(7), top = Math.round(t.team.reduce((a, c) => a + c[2], 0) / t.team.length); let w = 0, turns = 0;
  for (let k = 0; k < N; k++) { const F = createField({ seed: Math.floor(R() * 4e9), mine: party(R, top + dl, n), theirs: T.trainerTeam(t, ease), kind: 'trainer', skill: t.skill }); while (!F.done) { const m = F.choices().filter(c => c.style === 'normal'); F.act(F.need === 'change' || !m.length || R() < clever ? F.advice() : m[Math.floor(R() * m.length)]); } w += F.result.won; turns += F.log.length; }
  return [Math.round(w / N * 100), Math.round(turns / N)];
}
if (process.argv[1].endsWith('stair.mjs')) for (const t of T.TRAINERS) { const n = { easy: 4, hard: 6, rare: 6 }[t.rank]; console.log(t.id.padEnd(13), `L${t.team.map(c => c[2]).join()}`.padEnd(13), [-6, -3, -1, 0, 2].map(d => `${d}: ${rate(t, d, { n }).join('% ')}t`).join('  '), ' eased 3:', rate(t, 0, { n, ease: 3 })[0] + '%', ' asleep:', rate(t, 0, { n, clever: 0.1 })[0] + '%'); }

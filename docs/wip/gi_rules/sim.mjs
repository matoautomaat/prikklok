// node sim.mjs [n] [giant]: thousands of fights against each giant, by several kinds of players
const G = process.env.RULES || '/home/user/prikklok-giants/web/sky/echo/rules/';
const { SPECIES, BY_ID, TEMPERS } = await import(G + 'species.js'), { MOVES, learnt } = await import(G + 'moves.js'), { createField } = await import(G + 'field.js'), { GIANTS, giantTeam, SIGNS, opensBy } = await import(G + 'giants.js'), { rng, shuffle } = await import(G + 'rand.js');
const N = +(process.argv[2] || 400), only = process.argv[3], IDS = SPECIES.map(s => s.id), T = Object.keys(TEMPERS), of = (R, l) => l[Math.floor(R() * l.length)], beats = f => ({ bloom: 'ember', stone: 'bloom', storm: 'stone', tide: 'storm', ember: 'tide' })[f];
export const mk = (R, species, level, more) => ({ id: species, species, stage: level >= 12 ? 1 : 0, level, temper: of(R, T), hue: 'plain', ...more });
// how somebody who knows the giant picks the four moves of one of his: something for the signs, something that opens, something hard
export function kit(species, level, g) {
  const may = learnt({ species, level }), want = new Set(g.parts.map(p => beats(p.family))), score = id => { const m = MOVES[id], f = m.effect ?? {}; let v = 0;
    if (m.power >= 40) v += m.power / 100 + (want.has(m.family) ? 0.5 : 0) + (m.uses < 6 ? -0.2 : 0); if (f.guard || f.shield || f.dodge) v += 1; if (f.push || ['stone', 'sleepy'].includes(f.status)) v += 0.8; if (f.status === 'dazzle' && f.chance > 0.5) v += 0.6; if (f.heal) v += 0.5;
    for (const p of g.parts) if ((p.opens.status && p.opens.status === f.status && f.chance > 0.5) || (p.opens.push && f.push) || (p.opens.down && f.down) || (p.opens.pierce && f.pierce) || (p.opens.song && m.look === 'song')) v += 0.5; return v; };
  const l = may.slice().sort((a, b) => score(b) - score(a)), hit = l.filter(m => MOVES[m].power >= 40), out = [hit[0]]; for (const m of l) if (out.length < 4 && !out.includes(m)) out.push(m); return out;
}
// a well built team: six different kinds, with somebody for every sign and for every weak side
export function built(R, g, level, n = 6) {
  for (let t = 0; ; t++) { const l = shuffle(R, IDS).slice(0, n).map(s => mk(R, s, level, { moves: kit(s, level, g) })), all = l.flatMap(c => c.moves).map(m => MOVES[m]);
    const ok = all.filter(m => m.effect?.guard || m.effect?.shield).length >= 2 && all.some(m => m.effect?.push || m.effect?.status === 'stone' || m.effect?.status === 'sleepy') && g.parts.every(p => !beats(p.family) || l.some(c => BY_ID[c.species].family === beats(p.family))); if (ok || t > 300) return l; }
}
export const random = (R, level, n = 6) => shuffle(R, IDS).slice(0, n).map(s => mk(R, s, level));
export const clever = F => F.advice();
export const hits = F => { const l = F.choices(); if (F.need === 'change') return l[0]; const m = l.filter(c => c.move), w = c => { const p = F.preview(c.move, c.style); return (p.lo + p.hi) * p.hit; }; return m.reduce((a, b) => (w(b) > w(a) ? b : a)); };
export const fair = (F, R) => (R() < 0.3 ? of(R, F.choices()) : F.advice()); // somebody who thinks, but slips now and then
export function run(R, g, team, player) { const F = createField({ seed: Math.floor(R() * 4294967296), mine: team, theirs: giantTeam(g.id), kind: 'trainer', skill: 'master' }); let n = 0; F.turns = 0; while (!F.done) { if (F.need !== 'change') F.turns++; if (!F.act(player(F, R))) throw new Error('refused'); if (++n > 200) throw new Error('endless'); } return F; }
if (process.argv[1].endsWith('sim.mjs')) {
  const cols = { 'advised clever': (R, g) => [built(R, g, Math.min(g.level, 29)), clever], 'advised slips': (R, g) => [built(R, g, g.level), fair], 'random team clever': (R, g) => [random(R, g.level), clever], 'only hits': (R, g) => [built(R, g, g.level), hits], 'only hits rnd': (R, g) => [random(R, g.level), hits], '-10 clever': (R, g) => [built(R, g, g.level - 10), clever], '30 clever': (R, g) => [built(R, g, 30), clever], '30 hits': (R, g) => [built(R, g, 30), hits],
    'one kind x6': (R, g) => { const s = of(R, IDS); return [Array.from({ length: 6 }, (_, i) => ({ ...mk(R, s, g.level, { moves: kit(s, g.level, g) }), id: s + i })), clever]; }, 'one 30 + five -12': (R, g) => [built(R, g, g.level - 12).map((c, i) => (i ? c : { ...c, level: 30, stage: 1, moves: kit(c.species, 30, g) })), clever], 'three clever': (R, g) => [built(R, g, g.level, 3), clever] };
  for (const g of GIANTS) if (!only || only === g.id) { console.log(`\n${g.id} ${g.level}`); for (const k in cols) { const R = rng(7), t = [], p = [0, 0, 0, 0]; let w = 0, tired = 0; for (let n = 0; n < N; n++) { const [team, pl] = cols[k](R, g), F = run(R, g, team, pl); w += F.result.won; t.push(F.turns); p[F.result.won ? 3 : F.foe.giant.part]++; tired += F.sides[0].filter(u => u.tired).length; } t.sort((a, b) => a - b); console.log(k.padEnd(20), (100 * w / N).toFixed(0).padStart(4) + '%', ` turns ${t[N * 0.1 | 0]}/${t[N >> 1]}/${t[N * 0.9 | 0]} max ${t[N - 1]}`, ` stops in part ${p.slice(0, 3).join(' ')}`, ` tired ${(tired / N).toFixed(1)}`); } }
}

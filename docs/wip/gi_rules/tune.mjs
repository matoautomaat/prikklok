// node tune.mjs giant n life,life power,power : a table of what the two numbers do
import { built, clever, hits, run } from './sim.mjs';
const G = process.env.RULES || '/home/user/prikklok-giants/web/sky/echo/rules/', { GIANT } = await import(G + 'giants.js'), { rng } = await import(G + 'rand.js');
const [, , id, n, lifes, powers] = process.argv, g = GIANT[id], N = +n;
for (const life of lifes.split(',').map(Number)) for (const pw of powers.split(',').map(Number)) { g.life = life; g.base.power = pw; const o = []; for (const [k, lv, pl] of [['clever', g.level, clever], ['30', 30, clever], ['-10', g.level - 10, clever], ['hits', g.level, hits]]) { const R = rng(11), t = []; let w = 0; for (let i = 0; i < N; i++) { const F = run(R, g, built(R, g, lv), pl); w += F.result.won; t.push(F.log.length); } t.sort((a, b) => a - b); o.push(`${k} ${(100 * w / N).toFixed(0)}% (${t[N * 0.1 | 0]}/${t[N >> 1]}/${t[N * 0.9 | 0]})`); } console.log(id, 'life', life, 'power', pw, ' ', o.join('  ')); }

// the whole score card:  node card.mjs '{"HARD":0.9}' 400
import { load, kit, mean, pc, med, pickOf } from './load.mjs';
const sub = JSON.parse(process.argv[2] || '{}'), N = +process.argv[3] || 400, L = await load(sub), { IDS, mk, P, fight } = kit(L), R = L.rng(11), seed = () => Math.floor(R() * 4e9);
const LV = [3, 5, 8, 12, 17, 23], any = (lv, more) => mk(R, pickOf(R, IDS), lv, more), team = (n, lv) => L.shuffle(R, IDS).slice(0, n).map(s => mk(R, s, lv));
const same = lv => { const id = pickOf(R, IDS); return id; };
function run(name, make, player, n = N) { const w = [], t = []; for (let k = 0; k < n; k++) { const o = make(LV[k % LV.length], k), F = fight({ seed: seed(), ...o }, player, R); w.push(+F.result.won); t.push(F.log.length); } console.log(name.padEnd(44), pc(mean(w)).padStart(5), ' choices', med(t)); return mean(w); }
const duel = (skill, d = 0) => lv => ({ mine: [any(lv)], theirs: [any(Math.max(1, lv + d))], kind: 'trainer', skill });
run('1v1 think - easy', duel('easy'), P.think); run('1v1 think - hard', duel('hard'), P.think); run('1v1 think - master', duel('master'), P.think);
run('1v1 random - easy (wild)', duel('easy'), P.random); run('1v1 random - hard', duel('hard'), P.random); run('1v1 random - master', duel('master'), P.random);
run('1v1 hardest hit - easy', duel('easy'), P.hits); run('1v1 hardest hit - hard', duel('hard'), P.hits);
for (const s of ['normal', 'quick', 'strong']) run('1v1 always ' + s + ' - hard', duel('hard'), P.style(s));
for (const d of [-5, -2, -1, 1, 2, 5]) run(`1v1 think - master, other ${d > 0 ? '+' : ''}${d}`, duel('master', d), P.think);
const start = ['bambas', 'vonkel', 'porsela'], near = L.SPECIES.filter(s => s.rarity === 'common').map(s => s.id);
for (const lvl of [2, 3]) for (const p of ['random', 'hits', 'think']) run(`first friend (3) - common wild ${lvl}, ${p}`, () => ({ mine: [mk(R, pickOf(R, start), 3)], theirs: [mk(R, pickOf(R, near), lvl)], kind: 'wild' }), P[p]);
for (const s of start) run(`  ${s} (3) - common wild 2-3, hits`, k => ({ mine: [mk(R, s, 3)], theirs: [mk(R, pickOf(R, near), 2 + Math.floor(R() * 2))], kind: 'wild' }), P.hits, 200);
for (const n of [1, 2, 3, 4]) run(`elder: ${n} of the same level, think`, lv => ({ mine: team(n, lv), theirs: [any(lv, { elder: true })], kind: 'wild', skill: 'hard' }), P.think);
run('elder: 3 of the same level, hits', lv => ({ mine: team(3, lv), theirs: [any(lv, { elder: true })], kind: 'wild', skill: 'hard' }), P.hits);
run('3v3 think - hard', lv => ({ mine: team(3, lv), theirs: team(3, lv), kind: 'trainer', skill: 'hard' }), P.think); run('3v3 think - master', lv => ({ mine: team(3, lv), theirs: team(3, lv), kind: 'trainer', skill: 'master' }), P.think);
run('3v3 hits - hard', lv => ({ mine: team(3, lv), theirs: team(3, lv), kind: 'trainer', skill: 'hard' }), P.hits); run('3v3 random - hard', lv => ({ mine: team(3, lv), theirs: team(3, lv), kind: 'trainer', skill: 'hard' }), P.random); run('3v3 random - easy', lv => ({ mine: team(3, lv), theirs: team(3, lv), kind: 'trainer', skill: 'easy' }), P.random);
run('4v4 think - master', lv => ({ mine: team(4, lv), theirs: team(4, lv), kind: 'trainer', skill: 'master' }), P.think);
// families
const fam = {}; for (let k = 0; k < N * 5; k++) { const lv = LV[k % 6], a = any(lv), b = any(lv), F = fight({ seed: seed(), mine: [a], theirs: [b], kind: 'trainer', skill: 'master' }, P.think, R), w = +F.result.won; (fam[L.BY_ID[a.species].family] ??= []).push(w); (fam[L.BY_ID[b.species].family] ??= []).push(1 - w); }
console.log('families', Object.entries(fam).map(([k, v]) => `${k} ${pc(mean(v))}`).join(' '));

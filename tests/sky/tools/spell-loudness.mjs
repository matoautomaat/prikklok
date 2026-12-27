// Every basic and medium spell, cast in the rules: which of its sounds are asked for, how often, recorded or worked out, and how loud each one leaves the desk (K-weighted, loudest tenth of a second, LUFS).
//   node tests/sky/tools/spell-loudness.mjs [all]      all: the ultimates too. A recording is measured with ffmpeg from web/sky/assets
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createCombat } from '../../../web/sky/combat/rules.js';
import { SPELLS } from '../../../web/sky/echo/rules/spells.js';
import '../../../web/sky/combat/sound_spells.js';
import { SOUNDS } from '../../../web/sky/combat/sound_spells_more.js';
import { RECORDS } from '../../../web/sky/combat/spell_records.js';
import { SMALL } from '../../../web/sky/combat/sound_small.js';
import { LEVEL, WHOLE } from '../../../web/sky/combat/sound_level.js';
const one = await Promise.all([1, 2, 3, 4].map(n => import(`../../../web/sky/combat/sound_spell_${n}.js`))), SETS = [...one.map(m => m.default), ...SOUNDS], RATE = 32000, A = new URL('../../../web/sky/assets/', import.meta.url), names = await import('../../../web/sky/echo/say_lines.js').catch(() => ({}));
const biquad = (d, [b0, b1, b2, a1, a2]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return d.map(x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }); };
const shelf = f => { const g = 10 ** (4 / 40), w = 2 * Math.PI * 1682 / f, c = Math.cos(w), al = Math.sin(w) / 2 / .707, r = 2 * Math.sqrt(g) * al, a0 = g + 1 - (g - 1) * c + r; return [g * (g + 1 + (g - 1) * c + r) / a0, -2 * g * (g - 1 + (g + 1) * c) / a0, g * (g + 1 + (g - 1) * c - r) / a0, 2 * (g - 1 - (g + 1) * c) / a0, (g + 1 - (g - 1) * c - r) / a0]; };
const high = f => { const w = 2 * Math.PI * 38 / f, c = Math.cos(w), al = Math.sin(w) / 2 / .5, a0 = 1 + al; return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0]; };
export const lufs = d => { const k = biquad(biquad(Float64Array.from(d), shelf(RATE)), high(RATE)), n = Math.min(k.length, RATE / 10); let best = 0; for (let i = 0; i + n <= k.length; i += RATE / 100) { let e = 0; for (let j = 0; j < n; j++) e += k[i + j] ** 2; best = Math.max(best, e / n); } return -.691 + 10 * Math.log10(best + 1e-12); };
const file = f => { const u = f.startsWith('file:') ? fileURLToPath(f) : fileURLToPath(new URL('spell/' + f + '.mp3', A)), b = execFileSync('ffmpeg', ['-v', 'error', '-i', u, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1e8 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
for (const id of Object.keys(SPELLS).map(Number)) {
  const s = SPELLS[id]; if (s.class === 'ultimate' && process.argv[2] !== 'all') continue; const sets = SETS.filter(q => q.ids.includes(id)), told = new Map();
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [[0, 2.2], [1.6, 3], [-1.5, 3]].map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: 2 }, family: 'sword' } }); for (const e of F.enemies) { e.hp = e.max = 9e5; e.rest = 9999; }
  const find = name => SMALL[id]?.[name]?.[0] || sets.map(q => q.files?.[id]?.[name]).find(Boolean) || RECORDS[id]?.[name]?.[0], note = (n, name, vol) => { if (n !== id || !find(name) && !sets.some(q => q.make[id]?.[name])) return false; const t = told.get(name) || { n: 0, vol: 0 }; t.n++; t.vol = Math.max(t.vol, vol ?? .5); told.set(name, t); return true; };
  const P = { play: note, loop: (n, name, vol) => note(n, name, vol) ? { vol(v) { told.get(name).vol = Math.max(told.get(name).vol, v); }, rate() {}, stop() {} } : null }; let casts = 0;
  for (let i = 0; i < 420; i++) { F.hero.charge[id] = 400; if (i === 300) F.hero.hp = 400; F.step({ skill: i === 0 ? id : 0, attack: i > 60 && i % 30 === 0 }); for (const e of F.events) { if (e.type === 'cast' && e.skill === id) casts++; if (e.type === 'spell' && e.skill === id) for (const q of sets) q.cue(e, F, P); } for (const q of sets) q.step?.(F, 1 / 60, P); }
  const row = [...told].map(([name, t]) => { const f = find(name), d = f ? file(f) : sets.map(q => q.make[id]?.[name]).find(Boolean)(); return `${name}${f ? '*' : ''} ×${t.n} ${(lufs(d) + 20 * Math.log10(t.vol * LEVEL.small * WHOLE)).toFixed(0)} (${(d.length / RATE).toFixed(1)}s)`; });
  const never = [...new Set(sets.flatMap(q => Object.keys(q.make[id] || {})))].filter(n => !told.has(n)); console.log(`${String(id).padStart(2)} ${s.class.padEnd(8)} casts ${casts} | ${row.join(' · ') || (id === 1 ? 'four recordings of its own (view_arc.js)' : 'nothing heard')}${never.length ? ' | not in this try, at .5: ' + never.map(n => { const f = find(n); return `${n}${f ? '*' : ''} ${(lufs(f ? file(f) : sets.map(q => q.make[id]?.[n]).find(Boolean)()) + 20 * Math.log10(.5 * LEVEL.small * WHOLE)).toFixed(0)}`; }).join(' · ') : ''}`);
}
console.log('* a recording');

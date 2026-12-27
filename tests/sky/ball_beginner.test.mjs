// Somebody who plays for the first time: late and unsure (170 ms round 60 ms too late), sometimes asleep, swiping anywhere. Against the easiest side he wins about half and is hardly ever beaten to nothing.
// How a real person does was not measured: these are robots, a good deal worse than the 'normal' one of the other tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, robot } from '../../web/sky/echo/ball/pong.js';
import { windowOf } from '../../web/sky/echo/ball/swing.js';
import { createVolley } from '../../web/sky/echo/beach/volley.js';
const DT = 1 / 60, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bell = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());

const newcomer = (r, [sd, late, sleep]) => { let n = -1, when = 0; return m => {
  if (m.phase === 'serve' && m.server === 0 && m.ph > 1) return m.swing({ dir: (r() - 0.5) * 1.6, power: 0.3 + 0.5 * r(), lift: 0 }); if (m.phase !== 'fly' || m.to !== 0 || !m.L.meet) return;
  if (n !== m.n) { n = m.n; when = r() < sleep ? 99 : m.L.meet + late + bell(r) * sd; } if (m.ph < when) return; when = 99; m.swing({ dir: (r() - 0.5) * 1.8, power: 0.25 + 0.65 * r(), lift: r() < 0.2 ? 0.6 : 0, tap: r() < 0.25 }); }; };
const table = (foe, who, N = 200) => { let won = 0, nil = 0, most = 0; for (let i = 0; i < N; i++) { const r = rng(i * 13 + 3), m = createMatch({ foe, roll: r, first: i & 1 }), b = who(r); for (let k = 0; k < 60 * 600 && m.phase !== 'end'; k++) { b(m, DT); m.step(DT); } assert.equal(m.phase, 'end'); won += m.score[0] > m.score[1]; nil += !m.score[0]; most = Math.max(most, ...m.score); } return { won: won / N, nil: nil / N, most }; };

test('table tennis: a beginner wins about half against the waiter and is hardly ever beaten to nothing', () => {
  const a = table('easy', r => newcomer(r, [0.17, 0.06, 0.08])), b = table('easy', r => newcomer(r, [0.23, 0.09, 0.12]));
  assert.ok(a.won > 0.42 && a.won < 0.68, `beginner ${a.won}`); assert.ok(b.won > 0.3 && b.won < 0.62, `very weak ${b.won}`); assert.ok(a.nil < 0.05 && b.nil < 0.07, `${a.nil} ${b.nil}`); assert.ok(a.most <= 20 && b.most <= 20, 'a match comes to its end');
});
test('the help is only for who needs it: not against the others, not for blind tapping, not for who plays well', () => {
  assert.ok(table('good', r => newcomer(r, [0.17, 0.06, 0.08]), 80).won < 0.2); assert.ok(table('easy', r => robot('careless', r), 120).won <= 0.05);
  const r = rng(4), m = createMatch({ foe: 'easy', roll: r }), b = robot('good', r); for (let i = 0; i < 60 * 300 && m.phase !== 'end'; i++) { b(m, DT); m.step(DT); } assert.ok(m.score[0] > m.score[1]); assert.ok(m.ease < 0.35, `${m.ease}`);
});

function beach(seed, { sd, late, sleep, lost }) { // on the sand: often he does not know that he has to jump or dive
  const V = createVolley({ court: { x: -60, z: 52, hx: 7, hz: 3.6 }, seed: seed * 97 + 3 }), r = rng(seed * 31 + 7); let key = '', at = 0, no = false, balls = 0; V.sit(0, 'me'); V.start(seed % 4);
  const hit = w => { if (V.swing(w, 0, { wide: windowOf({ balls, behind: V.score[1] - V.score[0] - 1 }) })) balls++; };
  const play = () => { const k = V.need(0); if (!k) { key = ''; return; } const id = V.n + k.replace('jump', 'smash'); if (id !== key) { key = id; at = r() < sleep ? 9 : late + bell(r) * sd; no = r() < lost; } if (k === 'serve') { if (V.T > 1) hit({ dir: r() - 0.5, power: 0.5, lift: 1 }); return; }
    const l = V.left(0), s = V.seats[0]; if (k === 'jump' && !no) { if (l < 0.36) hit({ dir: 0, power: 0.7, lift: 1 }); return; } if (l > -at || no && (k === 'block' || k === 'dive')) return; const x = (r() - 0.5) * 1.6;
    hit(k === 'block' ? { dir: 0, power: 0.7, lift: 1 } : k === 'dive' ? { dir: Math.sign(V.uOf(s.side, V.flight.b[2]) - V.uOf(s.side, s.z)) * 0.8, power: 0.7, lift: 0 } : { dir: x, power: 0.4 + 0.4 * r(), lift: k === 'smash' ? -1 : 0 }); };
  for (let t = 0; t < 1500 && V.phase !== 'over'; t += DT) { play(); V.update(DT); } assert.equal(V.phase, 'over'); return V.score;
}
test('beach volleyball: a beginner wins nearly half and is hardly ever beaten to nothing', () => {
  const l = Array.from({ length: 160 }, (_, i) => beach(i + 1, { sd: 0.16, late: 0.06, sleep: 0.1, lost: 0.3 })), won = l.filter(q => q[0] > q[1]).length / l.length, nil = l.filter(q => !q[0]).length / l.length; assert.ok(won > 0.36 && won < 0.68, `won ${won}`); assert.ok(nil < 0.06, `nil ${nil}`);
});

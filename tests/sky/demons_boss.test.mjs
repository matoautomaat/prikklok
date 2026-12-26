// The bosses of the Hundred Wicks: the order, the borders of a phase, the openings, a safe place from everywhere, the same dice the same end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hall, trail } from './demons_hall.mjs';
import { BLOWS, BOSSES, GAP, border, worth } from '../../web/sky/combat/rt_demon_boss.js';
import { DT, contains, dist, turn } from '../../web/sky/combat/rt_space.js';

const boss = (species, o = {}) => hall([{ species, z: 7 }], { half: 14, ...o }), hits = F => F.seen.filter(v => v.type === 'hurt'), warns = F => F.seen.filter(v => v.type === 'warn').map(v => v.blow);
const to = (F, species, phase) => { const e = F.enemies[0]; while ((e.reign?.phase || 0) < phase) { e.hp -= border(F, e, e.max); F.step(); F.run(2.3); } return e; };

for (const id of Object.keys(BOSSES)) {
  const D = BOSSES[id];
  test(id + ': every sign lasts, two blows of one move are far enough apart, the second move is the signature', () => {
    for (const P of D.phases) { const all = P.row.flatMap(m => m[2] === '?' ? [m[0], m[1]] : [m]); assert.ok(BLOWS[P.row[1][0]].signature, 'signature second');
      for (const m of all) m.forEach((k, i) => { const B = BLOWS[k]; assert.ok(B && B.tell >= .5, k); if (i) assert.ok(B.tell >= .95, k + ' after ' + m[i - 1]); }); assert.ok(all.some(m => BLOWS[m.at(-1)].rest >= 1.6), 'an opening'); }
  });
  test(id + ': a border cannot be skipped; while it changes nothing counts; then it calls', () => {
    const F = boss(id), e = F.enemies[0]; F.run(2); const max = e.max; let last = 0;
    for (let k = 1; k < D.phases.length; k++) { const off = border(F, e, max * 5); e.hp -= off; assert.equal(e.hp, Math.ceil(max * D.phases[k - 1].until)); assert.equal(border(F, e, 50), 0); F.step(); assert.equal(e.reign.phase, k); assert.equal(worth(e), 0); const n = F.enemies.length; F.run(2.3); assert.ok(worth(e) >= 1); assert.ok(F.enemies.length >= n + 4, 'helpers'); last = k; }
    assert.equal(border(F, e, max * 5), max * 5); assert.equal(F.seen.filter(v => v.type === 'phase').length, last);
  });
  test(id + ': open a fifth to a third of the time, and all its moves come round', () => {
    for (let k = 0; k < D.phases.length; k++) { const F = boss(id, { seed: 3 }), e = to(F, id, k); let open = 0, n = 0; const from = F.seen.length; F.run(60, f => { f.hero.hp = f.hero.max; f.player.x = 4 * Math.sin(f.t * .5); f.player.z = 4 * Math.cos(f.t * .5); n++; if (worth(e) === 1.5) open++; });
      const seen = new Set(F.seen.slice(from).filter(v => v.type === 'warn' && v.from === e).map(v => v.blow)); for (const m of D.phases[k].row) assert.ok((m[2] === '?' ? [...m[0], ...m[1]] : m).some(b => seen.has(b)), 'phase ' + k + ' ' + m); assert.ok(open / n > .12 && open / n < .4, 'phase ' + k + ' open ' + (open / n).toFixed(2)); assert.ok(Number.isFinite(e.x + e.z + e.yaw)); }
  });
  test(id + ': the same dice, the same end; nothing red stays when it falls', () => {
    const walk = f => { f.player.x = 6 * Math.sin(f.t * .4); f.player.z = 6 * Math.cos(f.t * .6); if (f.frame % 30 === 0) { const e = f.enemies[0]; e.hp -= Math.min(e.hp - 1, border(f, e, 60 * worth(e))); } };
    const a = boss(id, { seed: 5 }).run(50, walk), b = boss(id, { seed: 5 }).run(50, walk); assert.equal(trail(a), trail(b)); for (const e of a.enemies) e.hp = 0; a.run(.1); assert.equal(a.warnings.length, 0); assert.equal(a.horde.pools?.length || 0, 0);
  });
}
test('Death Knell: from a thousand places there is a gap you can walk to in time', () => {
  let worst = 0; for (let i = 0; i < 1000; i++) {
    const phase = i % 2, F = boss('knell', { seed: i + 1 }), e = F.enemies[0]; F.player.x = 26 * ((i * .618) % 1) - 13; F.player.z = 26 * ((i * .414) % 1) - 13; e.reign = { phase, i: 1, move: null, step: 0, enter: 0, change: 0, far: 0, wide: 0, bells: 0 }; e.x = 5 * Math.sin(i); e.z = 5 * Math.cos(i); e.rest = 0; F.step();
    const rings = F.warnings.filter(s => s.gaps); assert.equal(rings.length, phase + 1);
    F.run(6, f => { const l = f.warnings.filter(s => s.gaps && !s.tagged && (s.t < s.at || s.range - 1 < dist(s, f.player))).sort((a, b) => a.at - b.at)[0]; if (!l) return; // walks to the middle of the next gap, at 5 m a second
      const p = f.player, r = Math.max(2.2, dist(l, p)), y = l.gap.yaw, x = l.x + Math.sin(y) * r, z = l.z + Math.cos(y) * r, d = Math.hypot(x - p.x, z - p.z), k = Math.min(1, 5 * DT / Math.max(1e-6, d)); let nx = p.x + (x - p.x) * k, nz = p.z + (z - p.z) * k; p.x = Math.max(-13.6, Math.min(13.6, nx)); p.z = Math.max(-13.6, Math.min(13.6, nz)); });
    if (F.seen.some(v => v.type === 'hurt' && v.shape?.gaps)) worst++;
  }
  assert.equal(worst, 0, 'caught ' + worst);
});
test('Old Knell: who runs away is followed; who stands still is hit for what the table says', () => {
  const F = boss('knell', { at: { x: 0, y: 0, z: -12 } }); F.run(5, f => { f.enemies[0].x = Math.max(-1, Math.min(1, f.enemies[0].x)); }); assert.ok(warns(F).includes('rush'));
  const G = boss('knell', { expect: 1000 }); G.run(30); const l = new Set(hits(G).map(v => v.amount)); assert.ok(l.size > 2 && [...l].every(a => [100, 150, 160, 180, 220].includes(a)), [...l].join());
  assert.ok(G.seen.some(v => v.type === 'bell')); assert.ok(Math.abs(turn(GAP) - Math.PI / 4) < 1e-3);
});

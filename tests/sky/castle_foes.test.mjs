// The three demons that live only in the castle: mostly normal blows, at most two red ones with a cooldown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../../web/sky/combat/rt_castle.js';
import { BLOWS } from '../../web/sky/combat/rt_demons.js';
import { hall } from './demons_hall.mjs';

const KIT = { halberdier: ['thrust', 'hew', 'reap'], wickcrawl: ['claw', 'pounce', 'spit'], wickstilt: ['stab', 'swing', 'drip'] };
const near = (f, e, far) => { const p = f.player, d = Math.hypot(p.x - e.x, p.z - e.z) || 1; if (d > far) { p.x += (e.x - p.x) / d * .1; p.z += (e.z - p.z) / d * .1; } };
const blows = (F, id) => { const n = {}; let was = null; return { n, look(f) { const q = f.enemies.find(e => e.species === id)?.blow; if (q && q !== was) (n[q.id] ||= []).push({ t: f.t, marks: q.marks.length }); was = q; } }; };

test('one normal blow each and two red ones, and the red ones wait', () => {
  for (const [id, [plain, ...red]] of Object.entries(KIT)) {
    assert.ok(BLOWS[plain].normal && red.length === 2 && red.every(k => !BLOWS[k].normal && BLOWS[k].cool >= 8), id);
    const F = hall([{ species: id, z: 5 }]), B = blows(F, id); F.run(60, f => { f.hero.hp = f.hero.max || 1e6; near(f, f.enemies[0], 2.2); B.look(f); });
    const all = Object.values(B.n).flat().length, plains = B.n[plain]?.length || 0; assert.ok(plains / all > .6, `${id}: ${JSON.stringify(Object.fromEntries(Object.entries(B.n).map(([k, v]) => [k, v.length])))}`);
    assert.ok(B.n[plain].every(q => q.marks === 0), id + ' no mark on a normal blow');
    for (const k of red) for (let i = 1; i < (B.n[k]?.length || 0); i++) assert.ok(B.n[k][i].t - B.n[k][i - 1].t >= BLOWS[k].cool * .88, `${id} ${k}`);
  }
});
test('a normal blow lands on who stays in its reach, a dodge does not stop it, walking away does', () => {
  for (const id in KIT) { const plain = KIT[id][0];
    const run = act => { const F = hall([{ species: id, z: 2 }]); let got = 0; F.run(14, f => { const e = f.enemies[0]; act(f, e); }); for (const v of F.seen) if (v.type === 'hurt' && v.from?.species === id) got++; return { got, F }; };
    assert.ok(run(() => {}).got > 2, id); assert.ok(run(f => { f.hero.protection = f.enemies[0].blow?.id === plain ? 1 : 0; }).got > 1, id + ' dodged');
    const G = hall([{ species: id, z: 2 }]); let hurt = 0; G.run(6, f => { const e = f.enemies[0]; if (e.blow?.id === plain) { f.player.z = -11; f.player.x = 0; } else if (!e.blow) { f.player.z = 0; } }); for (const v of G.seen) if (v.type === 'hurt' && v.source?.blow?.id === plain) hurt++; assert.equal(hurt, 0, id);
  }
});
test('played twice it is the same, and the rule files are safe for the service', () => {
  const run = () => { const F = hall([{ species: 'halberdier', z: 4 }, { species: 'wickcrawl', z: 7 }, { species: 'wickstilt', x: 5 }]); F.run(20); return JSON.stringify(F.enemies.map(e => [e.x, e.y, e.z, e.yaw, e.hp])); }; const a = run(); assert.equal(a, run()); assert.ok(!/null/.test(a));
  for (const f of ['rt_castle', 'rt_late']) { const s = readFileSync(new URL(`../../web/sky/combat/${f}.js`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.ok(!/\*\*|Math\.random|Date|performance|Math\.pow/.test(s), f); assert.match(s, /import \{ Math \} from '.\/rt_exact.js'/); }
});

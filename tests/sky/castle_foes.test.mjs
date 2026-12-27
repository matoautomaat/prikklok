// The three demons that live only in the castle: mostly normal blows, at most two red ones with a cooldown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../../web/sky/combat/rt_castle.js';
import { BLOWS } from '../../web/sky/combat/rt_demons.js';
import { YARDS } from '../../web/sky/echo/rules/keep_places.js';
import { hall } from './demons_hall.mjs';

const KIT = { halberdier: ['thrust', 'hew', 'reap'], wickcrawl: ['rake', 'pounce', 'gob'], wickstilt: ['stab', 'swing', 'drip'] };
const near = (f, e, far) => { const p = f.player, d = Math.hypot(p.x - e.x, p.z - e.z) || 1; if (d > far) { p.x += (e.x - p.x) / d * .1; p.z += (e.z - p.z) / d * .1; } };
const blows = (F, id) => { const n = {}; let was = null; return { n, look(f) { const q = f.enemies.find(e => e.species === id)?.blow; if (q && q !== was) (n[q.id] ||= []).push({ t: f.t, marks: f.warnings.filter(s => q.marks.includes(s)).length }); was = q; } }; };

test('one normal blow each and two red ones, and the red ones wait', () => {
  for (const [id, [plain, ...red]] of Object.entries(KIT)) {
    assert.ok(BLOWS[plain].plain && red.length === 2 && red.every(k => !BLOWS[k].plain && BLOWS[k].again >= 8), id);
    const F = hall([{ species: id, z: 5 }]), B = blows(F, id); F.run(60, f => { f.hero.hp = f.hero.max || 1e6; near(f, f.enemies[0], 2.2); B.look(f); });
    const all = Object.values(B.n).flat().length, plains = B.n[plain]?.length || 0; assert.ok(plains / all > .6, `${id}: ${JSON.stringify(Object.fromEntries(Object.entries(B.n).map(([k, v]) => [k, v.length])))}`);
    assert.ok(B.n[plain].every(q => q.marks === 0), id + ' no mark on a normal blow');
    for (const k of red) for (let i = 1; i < (B.n[k]?.length || 0); i++) assert.ok(B.n[k][i].t - B.n[k][i - 1].t >= BLOWS[k].again * .88, `${id} ${k}`);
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

test('every way in is really there: its door or perch stands on a side where no road goes, and never on the ground you walk on', async () => {
  const { WAYS } = await import('../../web/sky/echo/rules/keep_groups.js'), { makeCourse } = await import('../../web/sky/places/castle.js'), D = makeCourse().demon;
  for (const y of YARDS) {
    const w = WAYS[y.id]; assert.ok(w?.how.length, y.id + ' has no way in'); if (w.how.includes('gate')) assert.ok(w.door, y.id + ' opens a door that is not there');
    for (const d of [w.door, w.perch]) { if (!d) continue; const x = y.x + d[0] * (y.half + 2), z = y.z + d[1] * (y.half + 2); for (const { what, s } of D.parts) { if (Math.hypot(s.x - y.x, s.z - y.z) < 1 || Math.abs(s.y - y.y) > 4) continue; const hx = s.hx ?? s.r, hz = s.hz ?? s.r; assert.ok(Math.abs(s.x - x) > hx + 1.2 || Math.abs(s.z - z) > hz + 1.2, `${y.id}: ${what} is in the way of its ${d === w.door ? 'door' : 'perch'}`); } }
  }
});

test('the bodies of the two made for the castle are light enough for a phone, and have every movement their blows ask for', async () => {
  const { gunzipSync } = await import('node:zlib'), at = f => new URL('../../web/sky/' + f, import.meta.url);
  for (const id of ['wickcrawl', 'wickstilt']) {
    const raw = readFileSync(at(`assets/beasts/${id}.pack`)); assert.ok(raw.length < 100 * 1024, id + ' ' + raw.length); const b = gunzipSync(raw), f = JSON.parse(b.toString('utf8', 8, 8 + b.readUInt32LE(4))).forms[1]; assert.ok(f.bones.length > 8, id + ' has no bones');
    const code = readFileSync(at(`echo/beasts/${id}.js`), 'utf8'); for (const k of KIT[id]) assert.ok(code.includes(`blow_${k}`) || code.includes(k), `${id} has no movement for ${k}`);
  }
});

test('no door or perch stands in the scenery beside the way', async () => {
  const { listOf } = await import('../../web/sky/echo/demon/way.js'), { extras } = await import('../../web/sky/echo/demon/scenery.js'), { makeCourse } = await import('../../web/sky/places/castle.js'), D = makeCourse().demon, l = listOf(D), mine = l.filter(q => /_(den|perch)$/.test(q.look)); assert.ok(mine.length > 8);
  for (const m of mine) for (const o of [...l, ...extras(D)]) if (!mine.includes(o) && /^dk_|candles|brazier|spike/.test(o.look)) assert.ok(Math.hypot(m.x - o.x, m.z - o.z) > 2.5, `${m.look} ${m.x} ${m.z} in ${o.look} ${o.x} ${o.z}`);
});

test('nobody comes before the castle stands there, and then they stay', async () => {
  const { createFoes } = await import('../../web/sky/echo/keep/foes.js'), { YARDS } = await import('../../web/sky/echo/rules/keep_places.js'), y = YARDS[0]; let up = false;
  const K = createFoes({ C: { key: 'castle', guards: [] }, w: { tier: 'low', scene: { add() {}, remove() {} }, hall: null }, me: { x: y.x, y: y.y, z: y.z }, t: { lang: 'en' }, ui: {}, store: { now: () => 1.8e12 }, parts: {} }, () => up);
  K.update(1); for (let i = 0; i < 200 && !K.ready; i++) await new Promise(r => setTimeout(r, 20)); assert.ok(K.ready); assert.equal(K.foes.length, 0); up = true; assert.ok(K.foes.length > 0); up = false; assert.ok(K.foes.length > 0, 'the castle out of sight for a moment changes nothing');
});

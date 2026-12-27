// FULL, the picture and the friends: the film of who lives on is cut on the blow, and what a friend is told of a film with all three saved (combat/finale_alive.js, echo/mates_say.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CUT, LASTS, cutOf, alive } from '../../web/sky/combat/finale_alive.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { newRunner } from '../../web/sky/sim.js';
import { SPELLS, isUltimate } from '../../web/sky/echo/rules/spells.js';
import { createTeller, fightOf, meet, hear } from '../../web/sky/echo/mates_say.js';

const GREAT = Object.keys(SPELLS).map(Number).filter(isUltimate), of = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('every ultimate has its own second at which the film of a survivor stops, before its end, and one last look follows', async () => {
  globalThis.self ??= globalThis; globalThis.fetch = async uri => new Response(readFileSync(new URL(uri))); globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
  for (const id of GREAT) {
    assert.ok(CUT[id] > 4, id + ' has a second'); const def = (await import(`../../web/sky/combat/finale_${id}.js`)).default; assert.equal(cutOf(def), CUT[id]); assert.ok(CUT[id] < def.long, `${id}: ${CUT[id]} of ${def.long}`);
    const S = { def, kit: { right: { clone: () => ({}) } } }, A = alive(S, CUT[id]); assert.ok(Math.abs(A.long - CUT[id] - LASTS) < 1e-9); assert.equal(A.shots[0].from, CUT[id]); assert.equal(A.shots.at(-1).to, A.long); for (const s of A.shots) assert.equal(s.on, 'foe');
  }
  assert.equal(cutOf({ id: 999, long: 5 }), 4.5, 'a film that is not in the list');
});

test('the last look: he is struck, moves back a little and stands where he stood when it is over; nothing says that he falls', () => {
  let push = 0, mood = '', most = 0, sparks = 0; const none = () => {}, from = 8, S = { def: { id: 53 }, was: 0, t: 0, low: true, kit: { right: { clone: () => ({}) } }, at: s => S.was < s && S.t >= s, flash: none, shake: none, dust: none, glow: none, dark: none, sparks: () => sparks++, foe: { k: 1, p: {}, chest: none, tint: none, push: v => { push = v; most = Math.max(most, v); }, mood: m => { mood = m; assert.ok(['hit', 'stand'].includes(m)); } } }, A = alive(S, from);
  S.was = from - 1e-6; for (S.t = from; S.t < A.long; S.t += 1 / 60) { A.step(S.t, 1 / 60); S.was = S.t; } assert.ok(most > .5 && most < 1); assert.ok(push < .01, 'back at ' + push); assert.equal(mood, 'stand'); assert.ok(sparks); assert.ok(!('gone' in S.foe));
  const src = of('combat/finale.js'); assert.match(src, /cut: o\.live \? cutOf\(def\) : Infinity/, 'only for who lives on'); assert.match(src, /addEventListener\('pointerup', tap\)/, 'a tap anywhere');
});

// a real fight told to a friend, with a clock that goes on while the film stands
function told({ id = 53, boss, hp = 1e5 }) {
  const F = createCombat({ player: Object.assign(newRunner('me'), { x: 0, y: 0, z: 0, yaw: 0, ground: true }), floor: () => 0, seed: 3, stats: { hp: 1e6, skills: [id, 1, 23], level: 30 }, charge: { [id]: 3 }, enemies: [boss ? { id: 'g', species: 'nian', boss: 'nian', level: 30, x: 0, y: 0, z: 4, hp } : { id: 'a', species: 'mosso', level: 30, x: 0, y: 0, z: 3, max: 1e5, hp }] });
  const S = createTeller(), P = { track: { when: 0 } }, seen = []; let now = 5000, said = -1e9, begun = 0; S.start(() => now); meet(P, S.hi());
  const turn = step => { if (step) { F.step(step); S.watch({ F, on: true, kind: boss ? 'giant' : 'wild' }); if (F.finale) begun ||= now; } now += 1000 / 60; S.tick(250); if (S.waits && now - said > 240) { said = now; const m = JSON.parse(JSON.stringify(S.show())); S.sent(); hear(P, m, now, 250); } P.track.when = now - 450; for (const e of fightOf(P, now)?.events || []) if (['finale', 'epic', 'spell', 'cast'].includes(e.type)) seen.push([e.type, e.skill, e.stage, now - begun]); };
  turn({}); turn({ skill: id }); for (let i = 0; i < 700; i++) turn(null); /* the film stands */ for (let i = 0; i < 90; i++) turn({}); return seen;
}
test('on a giant your friend sees the same film: the one of who lives on, or the one of the last blow', () => {
  const live = told({ boss: true, hp: 1e6 }).map(q => q[0]), dead = told({ boss: true, hp: 20 }).map(q => q[0]); assert.equal(live.filter(t => t === 'epic').length, 1); assert.ok(!live.includes('finale')); assert.equal(dead.filter(t => t === 'finale').length, 1); assert.ok(!dead.includes('epic'));
});
test('a giant that your friend does not fight himself: with the film he is told the ultimate itself, so that he sees it from where he stands', () => {
  for (const id of [8, 53, 48, 64, 65]) { const l = told({ id, boss: true, hp: 1e6 }).filter(q => q[0] === 'spell' && q[1] === id && q[2] !== 'wind' /* that is told before the film */); assert.ok(l.length > 0, id + ' the spell'); assert.ok(l[0][3] < 5000, id + ' at once and not after the film: ' + Math.round(l[0][3])); }
});
test('on small animals your friend plays on: no film, but the ultimate itself, while you see yours', () => {
  for (const id of [8, 53, 48, 60]) { const seen = told({ id, boss: false }); assert.ok(!seen.some(q => q[0] === 'finale' || q[0] === 'epic'), id + ' no film'); const l = seen.filter(q => q[0] === 'spell' && q[1] === id); assert.ok(l.length > 0, id + ' the spell'); assert.ok(l[0][3] < 5000, id + ' at once and not after the film: ' + Math.round(l[0][3])); }
});
test('a film that does not end the fight lays no victory ready, and closing the page in it settles nothing', () => {
  assert.match(of('combat/profile_record.js'), /function hold\(\) \{ if \(F\.finale\?\.full && !F\.finale\.ends\) return;/); const body = of('combat/integration.js').match(/const parting = e => \{(.*?)\n?\}, page = /s)[1];
  const run = finale => { const did = []; new Function('e', 'root', 'active', 'F', 'duel', 'struck', body)({ type: 'pagehide' }, { ownerDocument: { hidden: true } }, true, { finale }, { finish: () => Promise.resolve() }, () => did.push('struck')); return did.length; }; assert.equal(run({ full: true, ends: false }), 0); assert.equal(run({ full: true, ends: true }), 1); assert.equal(run({}), 1);
});

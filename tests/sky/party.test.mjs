// Party Plaza: the rules of every game for four, and several phones that play one game over a bad line.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PARTY, ORDER, READY, wheel } from '../../web/sky/echo/party/list.js';
import { createMatch, advance, write, read, fits } from '../../web/sky/echo/party/match.js';
import { HZ, places } from '../../web/sky/echo/party/rules/kit.js';
import { gameWord, KEYS } from '../../web/sky/echo/games/word.js';
import { SEATS } from '../../web/sky/echo/games/room.js';
import { spots, gates } from '../../web/sky/echo/party/plaza.js';
const NO = { x: 0, y: 0, h: 0, c: -1, tap: false }, games = await Promise.all(READY.map(async g => [g, await import(`../../web/sky/echo/party/rules/${g}.js`)]));
const whole = (G, seed, n = 4, I = () => NO, bots = [1, 1, 1, 1], see = () => {}) => { const s = G.start(seed, n); let k = 0; while (!s.over && k++ < 120 * HZ) { advance(G, s, i => I(s, i), bots); see(s); } return s; };

test('fifteen games, each with a name and one sentence in English and Chinese; the ones that are there have rules and a picture', () => {
  assert.equal(ORDER.length, 15); for (const g of ORDER) { const q = PARTY[g]; for (const t of [q.name, q.line, ...(q.act ? [q.act] : [])]) { assert.equal(t.length, 2); assert.match(t[1], /[一-龥]/); } assert.ok(q.line[0].length < 62, g); assert.ok(KEYS.includes(g)); assert.equal(SEATS[g], 4); if (q.on) for (const f of [`rules/${g}`, `view_${g}`]) assert.ok(fs.existsSync(new URL(`../../web/sky/echo/party/${f}.js`, import.meta.url))); }
  assert.equal(gates.length, 15); assert.ok(spots.some(s => s.game === 'party')); assert.equal(spots.length, READY.length + 1);
});
test('the wheel gives three games, the same on every phone, no game twice when there are three', () => { for (let k = 0; k < 40; k++) { const l = wheel(k * 991); assert.equal(l.length, 3); assert.deepEqual(l, wheel(k * 991)); assert.equal(new Set(wheel(k, 3, ORDER)).size, 3); } });
for (const [g, G] of games) {
  test(`${g}: ends by itself within its time, stays small enough to send, and is the same twice`, () => {
    for (const n of [2, 4]) for (let k = 0; k < 12; k++) { let most = 0; const a = whole(G, k * 77 + 1, n, () => NO, [1, 1, 1, 1], s => { const w = write(s); most = Math.max(most, w.length); if (s.t % 40 === 0) assert.ok(read(w, s), 'its own state is read back'); }); assert.ok(a.over); assert.ok(a.t <= G.secs * HZ + 1, `${a.t}`); assert.ok(a.t > 8 * HZ, 'not over at once'); assert.ok(most < 1500, `${most} characters`); assert.equal(a.pts.length, n); assert.ok(a.pts.every(Number.isFinite)); assert.deepEqual(a, whole(G, k * 77 + 1, n)); }
  });
  test(`${g}: the computer players are about as good as each other, and not always first`, () => { const won = [0, 0, 0, 0], N = 80; for (let k = 0; k < N; k++) places(whole(G, k * 1237 + 5).pts).forEach((p, i) => { if (p === 1) won[i]++; }); for (const w of won) assert.ok(w > N * 0.08 && w < N * 0.72, won.join()); });
  test(`${g}: who only stands there does not win from the computer`, () => { let first = 0; const N = 40; for (let k = 0; k < N; k++) { const s = whole(G, k * 313 + 9, 4, () => NO, [0, 1, 1, 1]), p = places(s.pts); if (p[0] === 1 && p.filter(v => v === 1).length === 1) first++; } assert.ok(first < N * 0.3, `${first} of ${N}`); });
}
// ---------------------------------------------------------------- phones
const letters = seed => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 1 | 0) >>> 0) / 4294967296;
function phones(G, n, { lag = 4, lose = 0, seed = 7 } = {}) { // steps late, and how much gets lost
  const r = letters(seed), l = [], air = []; let t = 0; const seats = Array.from({ length: 4 }, (_, i) => (i < n ? { id: 'p' + i } : { bot: true })), off = new Set(); for (let i = 0; i < n; i++) l.push(createMatch({ G, seed: 99, seats, mine: i, send: m => { const w = gameWord({ ...m, id: 'abcdefgh', r: 1 }); assert.ok(w, 'a word that is let through: ' + m.k + ' ' + (m.d?.length || '')); if (!off.has(i)) for (let j = 0; j < n; j++) if (j !== i && r() >= lose) air.push([t + lag + Math.floor(r() * 3), j, i, JSON.parse(JSON.stringify(w))]); } }));
  return { l, off, step(k = 1, each = () => {}) { while (k--) { t++; for (let q = air.length - 1; q >= 0; q--) if (air[q][0] <= t) { const [, j, i, m] = air.splice(q, 1)[0]; if (!off.has(j)) l[j].hear(i, m); } l.forEach((M, i) => { if (!off.has(i)) { each(M, i, t); M.run(t); M.ease(1 / HZ); } }); } } };
}
for (const [g, G] of games) {
  test(`${g}: three phones and a slow line that loses words end the same`, () => { const F = phones(G, 3, { lose: 0.25 }); F.step(G.secs * HZ + 60, (M, i, t) => { M.input.x = Math.sin(t / 20 + i * 2); M.input.y = Math.cos(t / 27 + i); if (t % (31 + i * 7) === 0) M.tap(); }); for (const M of F.l) { assert.ok(M.s.over); assert.equal(M.bad, null); assert.deepEqual(M.s.pts, F.l[0].s.pts); } });
  test(`${g}: somebody leaves and the computer plays on; the one who decides goes quiet and the next takes over`, () => { const F = phones(G, 3); F.step(60); F.l[0].hear(2, { k: 'x' }); F.l[1].hear(2, { k: 'x' }); F.off.add(2); assert.equal(F.l[0].bots[2], true); F.step(30); F.off.add(0); F.step(110); assert.equal(F.l[1].lead, true); assert.equal(F.l[1].bots[0], true); const t = F.l[1].s.t; F.step(20); assert.ok(F.l[1].s.over || F.l[1].s.t > t); F.off.delete(0); F.step(40); if (!F.l[1].s.over) { assert.equal(F.l[0].boss, 1, 'who comes back follows'); assert.equal(F.l[1].bots[0], false, 'and plays again'); } });
}
test('a state of somebody else is only taken when it is built like ours', () => {
  const G = games[0][1], s = G.start(3, 4), ok = write(s); assert.ok(read(ok, s)); for (const bad of ['{}', 'null', '[', ok.replace('"over":0', '"over":"<b>"'), ok.replace('"over":0', '"over":0,"__proto__":{"a":1}'), ok.replace('"n":4', '"n":3'), ok.replace('"pts":[0,0,0,0]', '"pts":[0,0]'), ok.replace('"over":0', '"over":1e99'), ok.replace('"ev":[]', '"ev":[[1,"x",9,0,0]]')]) assert.equal(read(bad, s), null, bad.slice(0, 60)); assert.equal(fits([], Array(99).fill(1)), false);
});
test('the words for a party: nothing strange gets through', () => { const id = 'abcdefgh', i = { k: 'i', id, r: 1, t: 4, x: 0.5, y: -1, h: 1, n: 3, c: -1 }, s = { k: 's', id, r: 1, b: 0, t: 9, m: 8, n: [0, 1, 2, 3], d: '{"a":1}' }, n = { k: 'n', id, r: 2, g: 'steamer', q: 1, seed: 5, at: 1000, c: [1, 0, 0, 0] }; for (const m of [i, s, n]) assert.deepEqual(gameWord({ ...m, extra: 1 }), m); for (const m of [{ ...i, x: 9 }, { ...i, n: 1.5 }, { ...s, d: '<\n>' }, { ...s, d: 'x'.repeat(1601) }, { ...s, m: 99 }, { ...n, g: 'constructor' }, { ...n, c: [1, 2, 3, 4, 5] }]) assert.equal(gameWord(m), null); });
// ---------------------------------------------------------------- what is special in one game
const only = i => k => (k === i ? { ...NO, tap: true } : NO), had = (s, k) => s.ev.filter(e => e[1] === k && e[0] === s.t), G = Object.fromEntries(games);
test('Dumpling Rain: the shadow is where it lands, a bump takes three at most and they fall on the floor of the round', () => {
  const s = G.steamer.start(5, 2); for (let k = 0; k < 400 && !s.d.length; k++) advance(G.steamer, s, () => NO, [0, 0]); const q = s.d[0].slice(); while (s.t < q[2]) { s.p[0].x = q[0]; s.p[0].z = q[1]; s.p[1].x = -q[0]; s.p[1].z = -q[1]; advance(G.steamer, s, () => NO, [0, 0]); } assert.ok(s.pts[0] >= 1, 'who stands on the shadow has it');
  s.pts = [0, 5]; Object.assign(s.p[0], { x: -1, z: 0, vx: 0, vz: 0, a: Math.PI / 2, c: 0, h: 0, d: 0 }); Object.assign(s.p[1], { x: 1, z: 0, vx: 0, vz: 0, h: 0, d: 0 }); let got = 0; for (let k = 0; k < 12 && !got; k++) { advance(G.steamer, s, only(0), [0, 0]); got = had(s, 'bonk').length; } assert.equal(got, 1); assert.equal(s.pts[1], 2); const out = s.d.filter(d => d[6]); assert.equal(out.length, 3); for (const d of out) assert.ok(Math.hypot(d[0], d[1]) < 6.2);
});
test('Lotus Bump: three lives, in the water you come back in the middle and cannot be pushed at once, out of lives you stay out', () => {
  const s = G.pond.start(5, 2), P = G.pond; s.p[0].x = 20; advance(P, s, () => NO, [0, 0]); assert.equal(s.pts[0], 2); assert.ok(s.p[0].w > 0); for (let k = 0; k < 60 && s.p[0].w; k++) advance(P, s, () => NO, [0, 0]); assert.ok(Math.hypot(s.p[0].x, s.p[0].z) < 1.2); assert.ok(s.p[0].g > 0); for (let l = 0; l < 2; l++) { s.p[0].w = 0; s.p[0].x = 20; advance(P, s, () => NO, [0, 0]); } assert.equal(s.pts[0], 0); assert.equal(s.p[0].w, -1); assert.equal(s.over, 1); assert.deepEqual(P.places([0, 1, 0, 0], { p: [{ e: -4 }, { e: 0 }, { e: -2 }, { e: -3 }] }), [4, 1, 2, 3], 'who held on longer stands higher');
});
test('Hot Lantern: a touch gives it away and it cannot come straight back; the boom costs who has it; every fuse is shorter', () => {
  const F = G.fizz, s = F.start(5, 2); while (s.w < 0) advance(F, s, () => NO, [0, 0]); const a = s.w, b = 1 - a; while (s.q) advance(F, s, () => NO, [0, 0]); s.p[b].x = s.p[a].x + 1.2; s.p[b].z = s.p[a].z; advance(F, s, () => NO, [0, 0]); assert.equal(s.w, b); advance(F, s, () => NO, [0, 0]); assert.equal(s.w, b, 'not straight back'); Object.assign(s.p[a], { x: 5, z: 0 }); Object.assign(s.p[b], { x: -5, z: 0 }); s.f = 1; advance(F, s, () => NO, [0, 0]); assert.equal(s.w, -1); assert.equal(s.pts[b], 4); assert.equal(s.pts[a], 5);
  const long = []; const t = whole(F, 3, 4, () => NO, [1, 1, 1, 1], q => { if (had(q, 'yours').length) long.push(q.l); }); assert.ok(long.length >= 3); assert.ok(long.at(-1) < long[0]); assert.ok(t.k >= 3); assert.deepEqual(F.places([4, 4, 5], { z: [9, 3, 50] }), [3, 2, 1], 'the same hearts: who carried it less');
});
test('Sleeping Nian: who wakes it loses this round and only this round, the others keep theirs, and patience lets it sleep on', () => {
  const S = G.sleep, s = S.start(5, 2); s.pts = [7, 7]; s.l = 99; s.g = [4, 6]; s.m = 98.5; advance(S, s, only(1), [0, 0]); assert.equal(s.x, 1); assert.deepEqual(s.pts, [11, 7]); const g = s.pts.slice(); while (s.f) { advance(S, s, only(0), [0, 0]); if (s.f) assert.deepEqual(s.pts, g, 'no buns while it is awake'); } assert.equal(s.k, 1); assert.deepEqual(s.g, [0, 0]);
  s.m = 50; for (let k = 0; k < 60; k++) advance(S, s, () => NO, [0, 0]); assert.ok(s.m < 45); const quiet = whole(S, 8, 2, (q, i) => ({ ...NO, tap: i === 0 && q.t % 70 === 0 }), [0, 0]); assert.ok(quiet.pts[0] >= 9, 'slowly is safe'); assert.equal(quiet.x, -1);
});
test('the still camera stands as near as it can: a slightly bigger stage never throws it far away', async () => {
  const { PerspectiveCamera } = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { frame } = await import('../../web/sky/echo/party/show.js'), far = (a, box, tilt) => { const c = new PerspectiveCamera(34, a, 0.3, 400); frame(c, box, tilt); return c.position.length(); };
  for (const a of [844 / 390, 390 / 844, 1.33]) { let last = 0; for (let k = 0; k < 8; k++) { const d = far(a, { x: 6 + k * 0.3, back: -5.5 - k * 0.3, front: 6 + k * 0.3, high: 1.6 }, 0.86); assert.ok(d > last - 0.3 && (!last || d < last * 1.15), `${a} ${k}: ${last} ${d}`); last = d; } }
});
test('the square, the wheel and the gates stand where the artist made them, also in the picture inside a party', async () => {
  const { readFileSync } = await import('node:fs'), M = JSON.parse(readFileSync(new URL('../../docs/party/places.json', import.meta.url))).plaza, { AT, STAGE, HUB, HALL, gates } = await import('../../web/sky/echo/party/plaza.js');
  assert.deepEqual([AT[0], 0, AT[1]], M.pt_plaza); assert.deepEqual(STAGE, [M.stage.x, M.stage.z]); assert.deepEqual(HUB, M.pt_wheel); assert.deepEqual(gates.map(g => ({ game: g.id, x: g.x, z: g.z, yaw: g.yaw })), M.gates);
  assert.deepEqual([M.stage.x - M.pt_plaza[0] + HALL.square[0], M.stage.z - M.pt_plaza[2] + HALL.square[2]], [0, 0], 'you stand in the middle of the stage'); assert.deepEqual(HALL.hub, [M.pt_wheel[0] - M.stage.x, M.pt_wheel[1], M.pt_wheel[2] - M.stage.z]);
  assert.match(readFileSync(new URL('../../web/sky/echo/party/show.js', import.meta.url), 'utf8'), /HALL\.square[^]*HALL\.hub/);
});

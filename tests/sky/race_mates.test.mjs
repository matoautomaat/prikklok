// WOLKENTUIN, the race to the sky castle with a friend (echo/race_mates.js): asking, the same start, who is first, a fall, one who leaves or falls
// silent, the winner for both, and Again; over a line that is 150 ms late and loses words.
//   node tests/sky/race_mates.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const el = () => { const e = { style: { setProperty() {} }, kids: [], hidden: false, className: '', _t: '', classList: { toggle() {} }, append(...l) { e.kids.push(...l); }, remove() {}, get textContent() { return e._t + e.kids.map(k => k.textContent).join(' '); }, set textContent(v) { e._t = v; e.kids = []; }, set innerHTML(v) {} }; return e; };
globalThis.document = { createElement: el, head: el() };
const A = '../../web/sky/', { makeCourse } = await import(A + 'places/castle.js'), { createRace, words, COUNT } = await import(A + 'echo/race.js'), { createMates, standAt, podium, GAME, SCENE } = await import(A + 'echo/race_mates.js'), { placeOf: whereOf } = await import(A + 'echo/race_look.js'), { gameWord, KEYS } = await import(A + 'echo/games/word.js'), { SEATS } = await import(A + 'echo/games/room.js'), { raceWord } = await import(A + 'echo/together.js'), THREE = await import(A + '../vendor/three-0.188.0/three-wok.min.js');
const C = makeCourse({ level: 1 }); C.late?.(); const S = whereOf(C);

function world(names, { lag = 150, lose = () => false, skew = [] } = {}) {
  const T = { ms: 5e6, line: [], phones: [] };
  names.forEach((name, i) => {
    const q = { name, id: name + '00', said: [], best: null, up: true, free: true, hops: 0, ears: [], runs: [] }, p = q.p = { x: S.start.x, y: S.start.y, z: S.start.z + 2, vx: 0, vz: 0, yaw: 0, ground: { kind: 'land' } };
    const send = (list, clean) => m => { const c = clean(m); assert.ok(c, 'every word goes through: ' + JSON.stringify(m)); if (!q.up) return false; for (const o of T.phones) if (o !== q && !lose(q, c)) T.line.push([T.ms + lag, o, list, { id: q.id, name }, JSON.parse(JSON.stringify(c))]); return true; };
    const t = Object.assign((k, o = {}) => t.all[k][0].replace(/\{(\w+)\}/g, (_, v) => o[v]), { all: {}, add: o => Object.assign(t.all, o), lang: 'nl' });
    q.X = { C, p, me: p, cam: { yaw: 0, hands: 0 }, t, save: {}, anim: null, store: { now: () => T.ms + (skew[i] || 0) }, play: () => q.free, w: { scene: new THREE.Group(), fx: {} }, ui: { layer: () => (q.layer = el()), say: s => q.said.push(s) }, hop: h => { Object.assign(p, { x: h.x, y: h.y, z: h.z, yaw: h.yaw, ground: { kind: 'land' } }); q.hops++; } };
    q.R = createRace({ start: S.start, finish: S.finish, me: p, clock: () => T.ms + i * 77, common: () => T.ms + (skew[i] || 0), free: () => q.free, best: () => q.best, keep: s => { q.best = s; }, wait: 0.5, on: { done() { q.M.over(); }, stop() { q.M.stopped(); }, mate(m) { q.M.told(m); } } });
    q.M = createMates(q.X, { R: q.R, S, time: words }); q.R.join({ send: send('runs', raceWord), hear: f => { q.runs.push(f); return () => { q.runs = []; }; } });
    q.door = { me: q.id, list: () => (q.up ? T.phones.filter(o => o !== q && o.up).map(o => ({ id: o.id, name: o.name })) : []), who: id => ({ o: T.phones.find(o => o.id === id).p }), send: send('ears', gameWord), hear: f => { q.ears.push(f); return () => { q.ears = q.ears.filter(e => e !== f); }; } }; q.M.join(q.door); T.phones.push(q);
    // the thumb: a button with this text
    q.tap = text => { const all = []; const walk = e => { if (e.hidden) return; if (e.onclick) all.push(e); e.kids?.forEach(walk); }; q.layer.kids.forEach(walk); const b = all.find(e => e.textContent.includes(text) || e.ariaLabel === text); assert.ok(b && !b.disabled, `${name}: a button "${text}" in ${all.map(e => e.textContent).join(' / ')}`); b.onclick(); };
  });
  T.run = (sec, each) => { for (let i = 0; i < Math.round(sec * 30); i++) { T.ms += 1000 / 30; each?.(); for (const m of T.line.filter(m => m[0] <= T.ms)) { T.line.splice(T.line.indexOf(m), 1); if (m[1].up) for (const f of [...m[1][m[2]]]) f(m[3], m[4]); } for (const q of T.phones) if (!q.dead) { q.R.update(); q.M.update(1 / 30); } } };
  return T;
}
// climbs along the ledges, `sec` seconds for all of it, and stands at the gate
const climb = (T, q, sec, to = 1) => { const l = q.M.way.steps.slice(0, -1).filter(s => s.l[0] && !s.air), t0 = T.ms; return () => { const k = (T.ms - t0) / 1000 / sec * l.length; if (q.R.phase !== 'run') return; if (k >= l.length * to) { if (to < 1) return; Object.assign(q.p, { x: S.finish.x, y: S.finish.y, z: S.finish.z, ground: { kind: 'land' } }); return; } const s = l[Math.floor(k)].l[0]; q.R.lift(); Object.assign(q.p, { x: s.cx, y: s.cy, z: s.cz, ground: s }); }; };
const both = (o, n = ['an', 'bo']) => { const T = world(n, o), P = T.phones; T.run(0.5); P[0].tap('Race a friend'); for (const q of P.slice(1)) P[0].tap(q.name); T.run(0.5); for (const q of P.slice(1)) q.tap('Race'); T.run(0.5); return [T, ...P]; };

test('the words and the seats: four at most, in English and Chinese', () => {
  assert.ok(KEYS.includes(GAME)); assert.equal(SEATS[GAME], 4); assert.ok(gameWord({ k: 'ask', id: 'abcdefgh', to: 'bo00', g: GAME, v: 0 })); assert.equal(gameWord({ k: 'p', id: 'abcdefgh', s: 'x', u: 0, h: 0 }), null); const T = world(['an']), all = T.phones[0].X.t.all; for (const k in all) { assert.equal(all[k].length, 2, k); assert.match(all[k][1], /[\u4e00-\u9fff]/, k); assert.doesNotMatch(all[k][0], /[\u4e00-\u9fff]/, k); }
});
test('where they stand: everybody as far from the first stone, not in each other, on grass, not in the gong', () => {
  const at = [0, 1, 2, 3].map(i => standAt(S, i, (x, z) => C.solids[0].top(x, z))), d = at.map(a => Math.hypot(a.x - S.first.x, a.z - S.first.z)); for (const v of d) assert.ok(Math.abs(v - d[0]) < 0.01);
  at.forEach((a, i) => { assert.ok(a.y > -0.2 && a.y < 0.6, `dry: ${a.y}`); assert.ok(Math.hypot(a.x - S.start.x, a.z - S.start.z) > 2); at.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.4)); }); for (const j of [0, 1, 2, 3]) assert.ok(Math.hypot(podium(S.finish, j).x - S.finish.x, podium(S.finish, j).z - S.finish.z) < S.finish.r);
});
test('asked, yes, and both hear the same 3-2-1; the winner is the same on both phones and both see him; your best time alone stays what it was', () => {
  const [T, a, b] = both(); T.run(1); for (const q of [a, b]) assert.equal(q.R.phase, 'count'); assert.equal(a.R.id, b.R.id); T.run(2.6); assert.equal(a.R.phase, 'run'); assert.ok(Math.abs(a.R.s - b.R.s) < 0.05, `${a.R.s} ${b.R.s}`); assert.ok(Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > 1.4);
  const ca = climb(T, a, 30), cb = climb(T, b, 40), go = () => { ca(); cb(); }; T.run(15, go); assert.ok(b.M.others[0].at > b.M.way.at, 'he is higher'); assert.ok(Math.abs(b.M.others[0].at - a.M.way.at) < 2.5); assert.match(b.layer.textContent, /2\/2/); assert.match(a.layer.textContent, /1\/2/);
  T.run(16, go); assert.equal(a.R.phase, 'done'); assert.equal(b.R.phase, 'run'); assert.match(a.layer.textContent, /First to the top!/); assert.match(a.layer.textContent, /\d+ %/); assert.ok(!a.M.busy, 'he waits free'); T.run(10.2, go); assert.equal(b.R.phase, 'done');
  T.run(1); for (const q of [a, b]) { assert.ok(q.M.busy, q.name + ' stands on the picture'); assert.ok(q.M.view); } assert.equal(a.X.anim, 'cheer'); assert.equal(b.X.anim, 'wave'); assert.ok(Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > 1); assert.match(a.layer.textContent, /You win!/); assert.match(b.layer.textContent, /an wins!/); T.run(SCENE); assert.ok(!a.M.busy); assert.equal(a.X.anim, null);
  assert.deepEqual(a.R.list().map(q => q.s), b.R.list().map(q => q.s)); assert.equal(a.best, null); assert.equal(b.best, null);
});
test('a phone whose clock is seconds wrong still gets its 3-2-1, together with the others', () => {
  for (const ms of [5000, 2500, -5000, -2000, 30000, -30000]) { const [T, a, b] = both({ skew: [0, ms] }); assert.equal(b.R.phase, 'count', String(ms)); T.run(4); for (const q of [a, b]) assert.equal(q.R.phase, 'run'); assert.ok(Math.abs(a.R.s - b.R.s) < 0.6, `${ms}: ${a.R.s} ${b.R.s}`); }
});
test('Again: one asks, the other says yes with the same button; both press at once and it is still one race', () => {
  for (const together of [false, true]) { const [T, a, b] = both(); T.run(4); const go = [climb(T, a, 10), climb(T, b, 11)]; T.run(12, () => go.forEach(f => f())); T.run(6); const id = a.R.id; b.tap('Again'); if (!together) { T.run(1); assert.match(a.layer.textContent, /bo wants to go again/); } a.tap('Again'); T.run(3); assert.notEqual(a.R.id, id); assert.equal(a.R.id, b.R.id); T.run(2); for (const q of [a, b]) { assert.equal(q.R.phase, 'run'); assert.equal(Math.floor(q.M.way.at), 0); assert.ok(q.p.y < 2, 'at the foot'); assert.ok(!q.M.open); } }
});
test('a fall is the one of the climb alone: nobody is put back, the clock runs on, and both see it on the little road; then the other is first', () => {
  const dots = q => { const l = []; const walk = e => { if (e.className?.includes('is-fall')) l.push(e); e.kids?.forEach(walk); }; q.layer.kids.forEach(walk); return l.length; };
  for (const lose of [undefined, (q, m) => m.h > 0]) { // also when the word that he falls does not come
    const [T, a, b] = both({ lose }); T.run(4); const go = climb(T, a, 30, 0.5), low = climb(T, b, 60, 0.2); T.run(16, () => { go(); low(); }); assert.match(a.layer.textContent, /1\/2/); assert.equal(dots(a) + dots(b), 0); const n = a.hops, h = a.p.y; assert.ok(h > 15);
    a.p.ground = null; T.run(0.6, () => { a.p.y -= 0.5; }); assert.equal(dots(a), 1); assert.equal(dots(b), lose ? 0 : 1, 'at once'); T.run(5, () => { a.p.y = Math.max(0, a.p.y - 0.5); if (a.p.y === 0) a.p.ground ||= { kind: 'land' }; }); assert.equal(a.p.y, 0); assert.equal(a.hops, n, 'nobody puts him anywhere'); assert.equal(a.R.phase, 'run'); assert.ok(a.M.way.at < 1); assert.ok(b.M.others[0].at < 1); assert.match(a.layer.textContent, /2\/2/); assert.match(b.layer.textContent, /1\/2/); if (lose) assert.ok(b.M.others[0].fell, 'seen by the drop'); T.run(3); assert.equal(dots(a) + dots(b), 0, 'and it is over'); assert.equal(b.said.length + a.said.length <= 2, true, 'no pop-up for it');
  }
});
test('one stops, or his phone goes dark: the other climbs on, wins and sees it; who comes back is there again', () => {
  { const [T, a, b] = both(); T.run(4); b.R.stop(); T.run(1); assert.equal(b.R.phase, 'idle'); assert.ok(a.M.others[0].out); assert.match(a.said.join(), /bo stopped/); assert.equal(a.R.phase, 'run'); T.run(11, climb(T, a, 10)); assert.equal(a.R.phase, 'done'); T.run(1); assert.match(a.layer.textContent, /You win!/); assert.ok(a.M.busy); a.tap('Done'); assert.ok(!a.M.open); assert.equal(a.R.phase, 'idle'); }
  { const [T, a, b] = both(); T.run(4); b.up = false; b.dead = true; T.run(8); assert.ok(!a.M.others[0].out); T.run(3); assert.ok(a.M.others[0].out); assert.match(a.layer.textContent, /1\/1/); b.up = true; b.dead = false; T.run(3); assert.ok(!a.M.others[0].out, 'he speaks again'); assert.match(a.layer.textContent, /\d\/2/); }
  { const [T, a, b] = both(); T.run(4); a.M.join(null); T.run(2); assert.equal(a.R.phase, 'run', 'without a line you climb on'); T.run(11, climb(T, a, 10)); assert.equal(a.R.phase, 'done'); void b; }
});
test('a phone that sleeps for 20 seconds: nobody is called stopped when it wakes, it sees the right place, and hears the time of who came first meanwhile', () => {
  for (const closed of [false, true]) { // also when the winner has put his card away long before
    const [T, a, b, c] = both({}, ['an', 'bo', 'cy']); T.run(4); const ca = climb(T, a, 20), cc = climb(T, c, 60), cb = climb(T, b, 70); T.run(8, () => { ca(); cb(); cc(); });
    const said = b.said.length; b.up = false; b.dead = true; T.run(20, () => { ca(); cc(); }); assert.equal(a.R.phase, 'done'); assert.equal(c.R.phase, 'run'); assert.ok(a.M.others.find(q => q.name === 'bo').out); assert.match(c.layer.textContent, /2\/2/); if (closed) a.tap('Done');
    b.up = true; b.dead = false; T.run(0.1); assert.deepEqual(b.said.slice(said), [], 'nobody stopped'); assert.ok(b.M.others.every(q => !q.out)); assert.ok(b.R.s > 27, 'the clock ran on'); T.run(6, () => { cc(); cb(); }); assert.deepEqual(b.said.slice(said), []); assert.match(b.layer.textContent, /3\/3/); assert.match(c.layer.textContent, /2\/3/);
    const A = b.M.others.find(q => q.name === 'an'); assert.ok(Math.abs(A.s - a.R.s) < 0.02, `his own time: ${A.s} ${a.R.s}`); T.run(45, () => { cc(); cb(); }); for (const q of [b, c]) { assert.equal(q.R.phase, 'done'); assert.match(q.layer.textContent, /an wins!/); }
  }
});
test('lost words: one in three does not come, and both still know who won', () => {
  let n = 0; const [T, a, b] = both({ lose: (q, m) => (m.k === 'p' || m.done) && ++n % 3 === 0 }); T.run(4); const go = [climb(T, a, 14), climb(T, b, 12)]; T.run(16, () => go.forEach(f => f())); T.run(8); assert.match(a.layer.textContent, /bo wins!/); assert.match(b.layer.textContent, /You win!/);
});
test('a time that cannot be is not believed, and nobody else can start or end our race', () => {
  const [T, a, b] = both(), say = m => { for (const f of [...a.runs]) f({ id: b.id, name: 'bo' }, m); }; T.run(1.2); const id = a.R.id; say({ done: 1, id, s: 5 }); assert.equal(a.M.others[0].s, null, 'not before it began'); say({ start: 1, id: 'zzzzzzzz', at: T.ms + 100 }); assert.equal(a.R.id, id); T.run(43); say({ done: 1, id, s: 1.5 }); assert.ok(a.M.others[0].s > 38, String(a.M.others[0].s)); assert.equal(a.best, null);
});
test('no; no answer; and who is busy is not asked twice', () => {
  { const T = world(['an', 'bo']), [a, b] = T.phones; T.run(0.5); a.tap('Race a friend'); a.tap('bo'); T.run(0.5); b.tap('Not now'); T.run(0.5); assert.match(a.said.join(), /bo cannot come now/); assert.equal(a.R.phase, 'idle'); b.free = false; a.tap('bo'); T.run(1); assert.equal(a.said.length, 2); assert.ok(!/asks/.test(b.layer.textContent)); }
  { const T = world(['an', 'bo']), [a, b] = T.phones; T.run(0.5); a.tap('Race a friend'); a.tap('bo'); T.run(36); assert.match(a.said.join(), /No answer/); assert.ok(!/asks/.test(b.layer.textContent), 'the question went away by itself'); }
});
test('three together', () => {
  const [T, a, b, c] = both({}, ['an', 'bo', 'cy']); T.run(5); assert.equal(new Set([a, b, c].map(q => q.R.id)).size, 1); const go = [climb(T, a, 14), climb(T, b, 12), climb(T, c, 16)]; T.run(18, () => go.forEach(f => f())); T.run(1); for (const q of [a, b, c]) { assert.equal(q.R.list().length, 3); assert.ok(q.M.busy); } assert.match(c.layer.textContent, /bo wins!/); for (const q of [a, b, c]) q.M.dispose();
});

// The singing stones of the snow quest: the notes and the game (stones_tune.js), the ring itself (stones.js), the way to her (guide.js), and what goes between two phones.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js'; import { createNav } from '../../web/sky/echo/nav.js';
import { TONES, LINES, ROUNDS, SLOW, songOf, beats, createTune } from '../../web/sky/echo/snow/stones_tune.js';
import { createStones, frame, ring, STAND, ROOM, TALL } from '../../web/sky/echo/snow/stones.js'; import { SOUNDS } from '../../web/sky/echo/snow/stones_sounds.js';
import { LISTEN } from '../../web/sky/echo/snow/wood.js'; import { WAYS, along, point, createGuide } from '../../web/sky/echo/snow/guide.js'; import { createFollow } from '../../web/sky/echo/snow/follow.js';
import { gameWord } from '../../web/sky/echo/games/word.js'; import { AT, NEAR, goSnow, fresh } from '../../web/sky/echo/rules/snow.js'; import { PLACES } from '../../web/sky/echo/snow/places.js';
const C = makeCourse({ level: 2 }), nav = createNav(C), DT = 1 / 30, look = { toon: () => new THREE.MeshLambertMaterial() };

test('the lines: 4, 5 and 7 notes, five stones, her own rhythm; after the ice has melted three others', () => {
  assert.equal(TONES.length, 5); for (let i = 1; i < 5; i++) assert.ok(TONES[i] > TONES[i - 1]); assert.equal(ROUNDS, 3); assert.deepEqual(songOf(0), songOf(2)); assert.notDeepEqual(songOf(0), songOf(1));
  for (const n of [0, 1]) { const l = songOf(n).map(i => LINES[i].notes.length); assert.deepEqual(l, [4, 5, 7]); assert.equal(new Set(songOf(n).map(i => LINES[i].notes.map(q => q[1]).join())).size, 3, 'three different melodies'); }
  for (const [i, L] of LINES.entries()) { const [a, b] = L.cut; let t = a; for (const [s, k] of L.notes) { assert.ok(s >= t && s < b && Number.isInteger(k) && k >= 0 && k < 5); t = s; } assert.ok(Math.abs(SOUNDS['line' + i][1] - (b - a)) < .3, 'her voice is that line'); const m = beats(i, 1.4); assert.equal(m[0], 0); assert.ok(m.at(-1) < 7); }
  assert.equal(new Set(songOf(0).flatMap(i => LINES[i].notes.map(q => q[1]))).size, 5, 'every stone is needed'); assert.ok(SLOW.every(k => k > 1 && k < 1.6)); assert.ok(readFileSync(new URL('../../web/sky/assets/say/stones.mp3', import.meta.url)).length < 420000);
});
test('the game: only the order counts; a wrong stone costs nothing but this line, after two the right one glimmers, and what you have stays', () => {
  const T = createTune({ lines: songOf(0) }), play = () => { for (const [, k] of LINES[T.line].notes.slice(0)) { var r = T.press(k); } return r; };
  assert.equal(T.press((T.next + 1) % 5), 'wrong'); assert.equal(T.got, 0); assert.equal(T.hint, false); T.press(T.next); T.press(4); assert.equal(T.hint, true); assert.equal(T.got, 0); assert.equal(play(), 'round'); assert.equal(T.round, 1); assert.equal(T.hint, false);
  T.press(T.next); T.press((T.next + 1) % 5); assert.equal(T.round, 1, 'a round you have stays'); assert.equal(play(), 'round'); assert.equal(play(), 'all'); assert.ok(T.all); assert.equal(T.press(0), ''); assert.equal(T.next, -1);
  assert.equal(createTune({ lines: songOf(1), done: 2 }).line, songOf(1)[2]); T.sync(1, 3); assert.equal(T.round, 1); assert.equal(T.got, 3);
});
test('the place: flat ground, room for you, five stones you can see, and the service takes it as his old hiding place', () => {
  const at = ring(); assert.equal(at.length, 5); for (const [x, z] of [...at, STAND]) { assert.ok(nav.free(x, -2.3, z, .4), [x, z].join()); assert.ok(Math.abs(nav.F + 2.4) < .12); assert.ok(Math.hypot(x - AT.hide[0], z - AT.hide[1]) < NEAR); }
  for (let i = 1; i < 5; i++) { const d = Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]); assert.ok(d > 1.5 && d < 2.2, d); } assert.deepEqual([PLACES.stones.x, PLACES.stones.z], STAND); assert.deepEqual(PLACES.trail.map(q => [q.x, q.z]).at(-1), STAND);
  const p = { tales: {} }, x = at => ({ p, now: 1e12, args: { do: 'pal', at }, part() {}, give: g => g }), no = c => { throw new Error(c); }; assert.equal(goSnow(x(at[2]), no).snow.b, 1); assert.equal(fresh(p.tales.snow, 1e12).b, 1);
});

function stand(more = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 844 / 390, .1, 100), me = { x: STAND[0], y: -2.4, z: STAND[1], yaw: Math.PI, vx: 0, vz: 0 }, heard = [], solids = new Set(), rounds = [], sent = []; let ids = 0; const voice = { load() {}, play(n) { heard.push(n); return true; }, hum(k) { voice.k = k; }, quiet() {}, dispose() { voice.gone = true; } };
  const S = createStones({ THREE, C, w: { scene, camera, fx: { burst() {} } }, look, me, low: true, still: false, t: k => k, say() {}, hush(on) { voice.hush = on; }, solids: { add(l) { ids++; solids.add(ids); voice.n = l.length; return ids; }, drop(i) { solids.delete(i); } }, X: {} }, { voice });
  const run = (sec, stop) => { for (let t = 0; t < sec; t += DT) { S.update(DT); if (stop?.()) return true; } return !stop; }, line = () => { for (const [, k] of LINES[S.tune.line].notes) S.press(k); }; S.set({ n: 0, done: 0, onRound: r => rounds.push(r), tell: m => sent.push(m), ...more }); return { S, me, heard, rounds, sent, solids, scene, voice, run, line };
}
test('the ring: the stones sing the line, you play it, she answers; five things are drawn at most', () => {
  const W = stand(), { S } = W; W.run(1); assert.equal(S.near.id, 'song'); assert.equal(S.on, false); assert.ok(W.voice.k > .1, 'they hum'); assert.ok(S.calls <= 5 && S.tris < 14000, [S.calls, S.tris].join()); S.near.use(); assert.ok(S.on && W.voice.hush && S.view.orbit); assert.equal(S.press(2), '', 'first you listen');
  assert.ok(W.run(12, () => S.mode === 'play')); assert.deepEqual(W.heard, LINES[0].notes.map(q => 'tone' + q[1]), 'the melody, in its order'); W.heard.length = 0; assert.equal(S.press(4), 'wrong'); assert.deepEqual(W.heard, ['dull']); assert.ok(W.run(12, () => S.mode === 'play'), 'they show it again'); assert.equal(S.stones[2].hint, 0);
  S.press(0); W.run(12, () => S.mode === 'play'); W.run(.2); assert.ok(S.stones[2].hint > .5, 'after two mistakes the next one glimmers'); W.run(2); assert.equal(S.near.id, 'hear'); W.line(); assert.deepEqual(W.rounds, [1]); const white = S.white; assert.ok(W.run(4, () => W.heard.at(-1) === 'line0')); assert.ok(W.run(12, () => S.mode === 'hear')); W.run(2); assert.ok(S.white > white, 'a little more snow'); assert.equal(S.tune.round, 1);
  W.me.z += 9; W.run(.2); assert.equal(S.on, false, 'you walked away'); assert.equal(W.voice.hush, false); W.me.z -= 9; W.run(.2); S.near.use(); assert.equal(S.tune.round, 1, 'what you had stays'); S.dispose(); assert.equal(W.scene.children.length, 0); assert.equal(W.solids.size, 0); assert.ok(W.voice.gone);
});
test('by foot: a stone sounds once when you come to it, and again only when you have been away', () => {
  const W = stand(), { S, me } = W; S.start(); W.run(12, () => S.mode === 'play'); const go = i => { me.x = S.stones[i].x + .3; me.z = S.stones[i].z + .7; W.run(.5); }, off = () => { me.x = STAND[0]; me.z = STAND[1]; W.run(.1); }; go(2); assert.equal(S.tune.got, 1); W.run(1); assert.equal(S.tune.got, 1, 'standing there is one time'); off(); go(1); off(); go(2); off(); go(0); assert.deepEqual(W.rounds, [1]); S.dispose();
});
test('the end: refused, and everything waits; taken, and the ice opens for him while she sings', async () => {
  let ok = false, tries = 0; const did = [], pal = { place(...a) { did.push('place'); pal.at = a; return pal; }, fade(k) { pal.k = k; return pal; }, pop() { did.push('pop'); }, lookAt() {}, do(k) { did.push(k); }, voice(k) { did.push('sings ' + k); } }, W = stand({ done: 2, onAll: async () => { tries++; if (!ok) return false; await W.S.free(pal); } }), { S } = W, wait = () => new Promise(r => setTimeout(r, 2));
  S.start(); W.run(20, () => S.mode === 'play'); W.line(); assert.deepEqual(W.rounds, [3]); W.run(2); await wait(); assert.equal(tries, 1); assert.equal(S.on, false); W.run(.3); assert.equal(S.near.id, 'song', 'one press and it tries again'); ok = true; S.near.use(); await wait(); assert.equal(S.mode, 'free'); W.run(1); assert.ok(W.heard.includes('line2')); assert.ok(!did.length && S.broken === 0);
  W.run(2.5); assert.deepEqual(did, ['place', 'pop']); assert.ok(S.broken > .9); assert.equal(pal.k, 1); W.run(6); await wait(); assert.deepEqual(did.slice(2), ['happy', 'sings la']); assert.equal(S.on, false); assert.equal(S.near, null); S.open(); S.set({ n: 0, done: 3 }); assert.equal(W.voice.n, 4, 'where he came out you can walk'); S.dispose();
  const Q = stand({ done: 2 }); Q.S.free(pal); pal.k = 0; Q.run(.2); Q.S.over(); assert.equal(pal.k, 1, 'skipped: he is there'); assert.equal(Q.S.on, false); Q.S.dispose();
});
test('together: what you touch he hears, and either plays the next note', () => {
  const A = stand(), B = stand({ onRound: null }); let on = true; const over = () => { for (const [P, R] of [[A, B], [B, A]]) while (P.sent.length) { const m = P.sent.shift(), g = gameWord({ k: 'y', id: 'snstones', ...m }); assert.ok(g, JSON.stringify(m)); if (on) R.S.hear(g); } }, both = s => { A.run(s); B.run(s); };
  A.S.start(); over(); assert.ok(B.S.on, 'he listens too'); both(9); over(); assert.equal(A.S.mode, 'play'); assert.equal(B.S.mode, 'play'); A.S.press(2); over(); B.S.press(1); over(); A.S.press(2); over(); B.S.press(0); over(); assert.equal(A.S.tune.round, 1); assert.equal(B.S.tune.round, 1); assert.deepEqual(A.rounds, [1]); both(12); over(); assert.equal(B.S.tune.round, 1);
  A.S.press(0); on = false; over(); on = true; A.S.press(1); over(); assert.equal(B.S.tune.got, 2, 'a word was lost: his next one puts it right'); for (const bad of [{ n: 2, r: 0, g: 0, s: 0 }, { n: 0, r: 3, g: 0, s: 0 }, { n: 0, r: 0, g: 0, s: 5 }, { n: 0, r: 0, g: 0, s: 1.5 }]) assert.equal(gameWord({ k: 'y', id: 'snstones', ...bad }), null); assert.equal(gameWord({ k: 'y', id: 'abcdefgh', n: 0, r: 0, g: 0, s: 0 }), null); A.S.dispose(); B.S.dispose();
});
test('both see the right stone: his touch a blink before yours, or the two crossing on the way, is never a wrong note', () => {
  const A = stand(), B = stand({ onRound: null }), word = m => gameWord({ k: 'y', id: 'snstones', ...m }), to = (P, R) => { while (P.sent.length) R.S.hear(word(P.sent.shift())); }, got = () => [A.S.tune.got, B.S.tune.got].join(); A.S.start(); to(A, B); A.run(9); B.run(9); assert.equal(A.S.mode + B.S.mode, 'playplay');
  A.S.press(2); to(A, B); B.run(.2); assert.equal(B.S.press(2), 'echo', 'you touch what he has just played'); assert.equal(B.sent.length, 0, 'he hears nothing of it'); assert.equal(got(), '1,1'); assert.equal(B.S.mode, 'play');
  A.S.press(1); B.S.press(1); to(A, B); to(B, A); assert.equal(got(), '2,2', 'crossing words'); assert.equal(A.S.press(1), 'echo');
  B.run(.7); assert.equal(B.S.press(1), 'wrong', 'later the same stone is a mistake again'); A.S.dispose(); B.S.dispose();
  const C_ = stand({ done: 1 }); C_.S.start(); C_.run(20, () => C_.S.mode === 'play'); C_.S.press(C_.S.tune.next); assert.equal(C_.S.press(LINES[C_.S.tune.line].notes[0][1] === C_.S.tune.next ? 4 : LINES[C_.S.tune.line].notes[0][1]), 'wrong', 'alone nothing is forgiven'); C_.S.dispose();
});
test('he leads: ahead of you the whole way to the ship, waits when you wait, and comes when you go elsewhere', () => {
  const W = WAYS.isles, long = along(W, 0, 0).long; const me = { x: W[0][0], y: -2.4, z: W[0][1], yaw: 0, vx: 0, vz: 0, ground: true }, f = { root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, r: .3, h: .9, place(x, y, z, a) { Object.assign(f.root.position, { x, y, z }); f.root.rotation.y = a; return f; }, fade() { return f; }, lookAt() { return f; } };
  const F = createFollow({ C, me, w: null, say() {} }, f, { side: 1 }); F.start({ x: me.x + 1, y: me.y, z: me.z }); const G = createGuide(me, F, W); let s = 0, end = false, before = 0, all = 0, far = 0;
  const tick = v => { s = Math.min(long, s + v * DT); const [x, z] = point(W, s); me.vx = (x - me.x) / DT; me.vz = (z - me.z) / DT; if (v) me.yaw = Math.atan2(me.vx, me.vz); me.x = x; me.z = z; me.y = nav.floor(x, z, me.y + .8); assert.ok(Number.isFinite(me.y), `no ground at ${x.toFixed(1)}, ${z.toFixed(1)}`); if (G.update(DT)) end = true; F.update(DT); };
  for (let i = 0; i < 64 / DT && !end; i++) { tick(i * DT > 14 && i * DT < 24 ? 0 : 4.2); if (!v0(i) && F.b) { const h = along(W, F.b.x, F.b.z); all++; if (h.s > s) before++; far = Math.max(far, Math.hypot(F.b.x - me.x, F.b.z - me.z)); } if (Math.abs(i * DT - 23.5) < DT) assert.ok(Math.hypot(F.b.x - me.x, F.b.z - me.z) < 2.6, 'you go on standing there: he comes back to you, for a word'); if (Math.abs(i * DT - 17.6) < DT) { assert.ok(Math.hypot(me.vx, me.vz) < .1); assert.ok(Math.hypot(F.b.vx || 0, F.b.vz || 0) < .3, 'he waits'); assert.ok(Math.hypot(F.b.x - me.x, F.b.z - me.z) < 9); } }
  function v0(i) { return i * DT < 4; } assert.ok(before / all > .8, `ahead of you ${(before / all * 100).toFixed(0)} %`); assert.ok(far < 17, far); assert.ok(end, 'both at the ship'); assert.ok(Math.hypot(me.x - W.at(-1)[0], me.z - W.at(-1)[1]) < 8);
  assert.equal(F.state, 'hold'); me.x = 0; me.z = -14; me.y = 2.2; G.update(1); assert.equal(F.state, 'follow', 'you leave the ship: he comes along');
  F.start(); const at = q => { me.x = q[0]; me.z = q[1]; me.y = nav.floor(q[0], q[1], 3); F.b.x = me.x + 1; F.b.z = me.z; F.b.y = me.y; }, G2 = createGuide(me, F, W); at([1.5, 0]); G2.update(1); assert.equal(G2.on, true); at([16, 0]); G2.update(1); assert.equal(G2.on, false, 'you go another way'); assert.equal(F.state, 'follow'); F.dispose();
});
test('no wild home is so near that an animal can walk in while its home is closed for the song', () => { const l = C.homes.filter(h => Math.hypot(h.x - STAND[0], h.z - STAND[1]) < ROOM + (h.r || 0)); assert.ok(l.length > 0 && l.length < 6, l.map(h => h.id).join()); });
test('the lens: every stone is whole in the picture, lying and upright', () => {
  for (const [W, H] of [[844, 390], [932, 430], [667, 375], [1024, 768], [390, 844], [360, 800], [768, 1024]]) { const a = W / H, o = frame(a), t = Math.tan(o.fov * Math.PI / 360) * a; ring().forEach((q, i) => { const far = o.dist * Math.cos(o.pitch) + STAND[1] - 2.55 - q[1], x = (q[0] - o.x) / far / t, half = TALL[i] * .42 / far / t; assert.ok(Math.abs(x) + half < 1.01, `${W}x${H}: stone ${i} at ${x.toFixed(2)}, half ${half.toFixed(2)}`); assert.ok(half * W > 34, `${W}x${H}: stone ${i} is ${(half * W).toFixed(0)} wide`); }); }
});
test('who listens stands whole in the picture, not behind a stone, not under the round buttons, and can walk to the hug', () => {
  for (const [w, h] of [[844, 390], [932, 430], [667, 375], [390, 844], [430, 932]]) { const f = frame(w / h), t = Math.tan(f.fov * Math.PI / 360), s = Math.sin(f.pitch), c = Math.cos(f.pitch), X = f.x, Y = f.y + f.dist * s, Z = STAND[1] - 2.55 + f.dist * c;
    const at = (x, y, z) => { const dz = Z - z, dy = y - Y, d = dz * c - dy * s; return [(x - X) / (d * t * w / h), (dz * s + dy * c) / (d * t)]; }, m = at(LISTEN.x, .9, LISTEN.z)[0], left = at(LISTEN.x - .3, .9, LISTEN.z)[0], right = at(LISTEN.x + .3, .9, LISTEN.z)[0], head = at(LISTEN.x, 1.75, LISTEN.z)[1], feet = at(LISTEN.x, 0, LISTEN.z)[1];
    assert.ok(left > -.9 && right < .5 && head < .9 && feet > -.6, `${w}x${h}: ${[left, right, head, feet].map(v => v.toFixed(2))}`); const q = ring().map(([x, z]) => at(x, 1, z)[0]); assert.ok(m > q[2] + .05 && m < q[3] - .05, `${w}x${h}: between the stones ${m.toFixed(2)} of ${q.map(v => v.toFixed(2))}`); }
  assert.ok(nav.free(LISTEN.x, nav.floor(LISTEN.x, LISTEN.z, -1.5) + .3, LISTEN.z, .4), 'there is room');
});

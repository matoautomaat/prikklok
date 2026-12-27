// WOLKENTUIN: the friend himself on your screen while he fights (echo/mates_show.js and what belongs to it): weapon and shield, strokes, dodge, spells, falling and getting
// up, his companions, the sound from his side. The real figures and animals, real fights of combat/rules.js told by mates_say.js, a pretend clock, no graphics card.
// How it looks is not judged here, and nothing online is touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createTeller, fightOf, meet, hear, packEvent } from '../../web/sky/echo/mates_say.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { statsOf } from '../../web/sky/echo/rules/hero.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createPeople } = await import('../../web/sky/people.js'), { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createShow, aside, most, LIE } = await import('../../web/sky/echo/mates_show.js');
const { heard, LOUD, EAR } = await import('../../web/sky/echo/mates_sound.js'), { createMagic, MOST } = await import('../../web/sky/echo/mates_magic.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const HERO = { level: 12, xp: 0, gear: { weapon: 'katana3', offhand: 'offhand2', chest: 'chest1' }, skills: [1, 16, 38, 23], spec: 0, form: false, mastery: {}, uses: {}, sovereign: false };
const STATE = { hero: HERO, creatures: [{ id: 'c1', species: 'vonkel', stage: 1, hue: 'jade' }, { id: 'c2', species: 'theepo', stage: 0 }], team: { walk: ['c1', 'c2'] } };
const C = { near: () => [], homes: [] }; const { floorAt } = await import('../../web/sky/sim.js'); assert.ok(floorAt(C, 0, 0, 1) < -1e8, 'no ground here: everybody stays at the height he says');

// a pretend player of sounds: it only writes down what was asked
function deaf() { const made = [], node = () => { const n = new Proxy({}, { get: (o, k) => o[k] ??= k === 'connect' ? to => to : k === 'disconnect' ? () => {} : k === 'getChannelData' ? () => new Float32Array(8) : typeof k === 'string' && /^(gain|frequency|pan|Q|detune|playbackRate|delayTime|threshold|knee|ratio|attack|release|offset)$/.test(k) ? { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} } : () => {} }); made.push(n); return n; }; const ctx = new Proxy({ currentTime: 0, sampleRate: 8000 }, { get: (o, k) => k in o ? o[k] : () => node(), set: (o, k, v) => { o[k] = v; return true; } }); return { made, tap: { ctx, sfx: node(), wet: node(), mus: node(), musWet: node(), loud: 1, music: 1 } }; }

async function rig({ tier = 'medium', state = STATE, friends = 1 } = {}) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1.8, 0.1, 500), look = { toon, tier, U: { wind: { value: new T.Vector3() } } }, people = await createPeople(scene, look), beasts = await createBeasts({ toon, tier }), audio = deaf();
  await Promise.all(['vonkel', 'theepo'].map(s => beasts.load(s))); camera.position.set(-5, 3, -8); camera.lookAt(3, 1, 0); camera.updateMatrixWorld(true);
  const me = { x: -5, y: 1, z: -3 }, w = { scene, camera, look, people }, R = { t: 0, w, me, own: null, L: [], audio, on: true, beasts }; R.V = createShow({ w, C, me, audio, beasts: () => beasts });
  for (let i = 0; i < friends; i++) {
    const S = createTeller(), P = { id: 'p' + i, name: 'An' + i, track: { when: 0 } }, c = people.make('m' + i, { who: i ? 'bo' : 'lan' }); for (let k = 0; k < 3; k++) await Promise.all(c.pics.map(p => p.ready)); S.wear(state); S.start(() => R.t * 1000); meet(P, S.hi());
    R.L.push({ S, F: { P, c, p: { ground: {}, vx: 0, vy: 0, vz: 0, stun: 0, dead: 0 }, o: { x: i * 4, y: 1, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 }, X: {}, d: 6 + i, fight: null }, p: { x: i * 4, y: 1, z: 0, yaw: 0, vx: 0, vz: 0, ground: {} }, G: null, n: 0 });
  }
  R.fight = (q, stats = {}, input = null) => { q.G = createCombat({ player: q.p, enemies: [{ id: 'home.1.77', species: 'geodor', level: 12, x: q.p.x + 1.6, y: 1, z: 1, yaw: 0 }], stats: { ...statsOf(state.hero), hp: 1e6, attack: 0.01, crit: 0, ...stats }, seed: 5, floor: () => 1 }); q.input = input; q.n = 0; };
  R.step = (dt = 1 / 30) => {
    R.t += dt; const l = []; for (const q of R.L) {
      const { S, F } = q, G = q.G; if (G && !G.result) for (let k = 0; k < 2 && !G.result; k++) { q.n++; const aim = G.target ? Math.atan2(G.target.x - q.p.x, G.target.z - q.p.z) : 0; G.step({ attack: q.n % 26 === 0, aim, ...q.input?.(q.n, G) }); S.watch({ F: G, kind: 'wild', on: true }); } else if (!G) S.watch(null);
      S.tick(250); if (S.waits && R.t - (q.said || 0) > 0.24) { q.said = R.t; const m = JSON.parse(JSON.stringify(S.show())); S.sent(); if (R.on) hear(F.P, m, R.t * 1000, 250); }
      F.P.track.when = R.t * 1000 - 450; F.fight = fightOf(F.P, R.t * 1000); Object.assign(F.o, { x: q.p.x, z: q.p.z }); F.x = F.o.x; F.y = F.o.y; F.z = F.o.z; Object.assign(F.p, { x: F.x, y: F.y, z: F.z, yaw: F.o.yaw }); Object.assign(F.X, { yaw: F.o.yaw, still: true, look: undefined, anim: null }); F.d = Math.hypot(F.x - me.x, F.z - me.z);
      R.V.before(F, dt); people.pose(F.c, F.p, F.x, F.y, F.z, F.X.yaw, dt, R.t, F.X); R.V.after(F, dt); l.push(F);
    }
    R.V.frame(dt, l.sort((a, b) => a.d - b.d), R.own); audio.tap.ctx.currentTime = R.t; scene.updateMatrixWorld(); for (const F of l) for (const b of Object.values(F.c.bones)) assert.ok(b.matrixWorld.elements.every(Number.isFinite), b.name);
  };
  R.go = (s, look = () => {}) => { for (let i = 0; i < s * 30; i++) { R.step(); if (look(R) === true) return i / 30; } return null; };
  R.named = n => { const out = []; scene.traverse(o => { if (o.name === 'combat-' + n && o.visible) out.push(o); }); return out; }; return R;
}

test('he carries his own weapon and shield: at rest on hip and arm, in a fight in the hand, and another one when he changes', async () => {
  const R = await rig({ state: { ...STATE, hero: { ...HERO, gear: { ...HERO.gear, weapon: 'sword3' } } } }), q = R.L[0], B = q.F.c.bones; R.go(0.5); assert.equal(R.named('scabbard')[0].parent, B.hips); assert.equal(R.named('shield')[0].parent.name, 'chest', 'on the back'); assert.equal(R.named('sword')[0].parent, B.hips);
  R.fight(q); R.go(1.5); assert.equal(R.named('sword')[0].parent, B.hand_r); assert.equal(R.named('shield')[0].parent.name, 'forearm_l'); q.G = null; R.go(5); assert.equal(R.named('sword')[0].parent, B.hips, 'and back again');
  q.S.wear(STATE); meet(q.F.P, q.S.hi()); R.go(0.5); assert.equal(R.named('katana')[0].parent, B.hips); assert.equal(R.named('shield').length, 0, 'BAG: a katana needs both hands, his shield rests in his bag');
  q.S.wear({ ...STATE, hero: { ...HERO, gear: { weapon: 'bow2' } } }); meet(q.F.P, q.S.hi()); R.go(0.5); assert.equal(R.named('katana').length + R.named('shield').length, 0); assert.equal(R.named('bow')[0].parent, B.chest); q.F.P.gear = null; R.go(0.1); assert.equal(R.named('bow').length, 0, 'an old page says nothing: empty hands');
  R.V.dispose();
});

test('every stroke, the dodge and his spells are seen, his hand moves with them, and afterwards nothing stays behind', async () => {
  const R = await rig(), q = R.L[0], did = new Set(), hand = new T.Vector3(), seen = { trail: 0, move: 0 }; let was = null; R.fight(q, {}, (n, G) => ({ dodge: n % 200 === 100, skill: n % 160 === 20 ? 1 : 0 })); R.go(12, () => {
    const S = R.V.all.get(q.F), h = S.f.hero; if (h.action) did.add(h.action.kind + (h.action.combo || h.action.skill)); if (h.dodge > 0) did.add('dodge'); for (const s of S.spells) did.add(s.form); if (R.V.ink && R.w.scene.getObjectByName('combat-ribbons')?.visible) seen.trail++; q.F.c.bones.hand_r.getWorldPosition(hand); if (was) seen.move = Math.max(seen.move, hand.distanceTo(was)); was = hand.clone(); assert.ok(S.spells.length <= MOST);
  });
  for (const k of ['swing1', 'dodge', 'burst']) assert.ok(did.has(k), k + ' of ' + [...did]); assert.ok([...did].some(k => /^(cast|channel)1$/.test(k)), [...did].join()); assert.ok(seen.trail > 60); assert.ok(seen.move > 0.1, 'the arm strikes: ' + seen.move);
  q.G = null; R.go(6); const S = R.V.all.get(q.F); assert.equal(S.f.hero.action, null); assert.equal(S.spells.length, 0); assert.ok(!R.w.scene.getObjectByName('combat-ribbons').visible); assert.ok(!q.F.X.body);
  R.V.drop(q.F); R.V.dispose(); assert.equal(R.named('katana').length, 0); assert.ok(!R.w.scene.getObjectByName('combat-ribbons'));
});

test('he loses: on one knee, lying down, and up again; who walks on does not slide on his back', async () => {
  const R = await rig(), q = R.L[0]; R.fight(q, { hp: 1, defence: 0 }, () => ({ attack: false })); const head = new T.Vector3(); let knee = 0, down = 0, low = 9, end = null; R.go(60, () => { const S = R.V.all.get(q.F); if (S.f.result === 'lose') knee++; if (q.F.p.stun > 0) down++; q.F.c.bones.head.getWorldPosition(head); low = Math.min(low, head.y - 1); if (down && !q.F.p.stun) end ??= R.t; return end && R.t > end + 1; });
  assert.equal(q.G.result, 'lose'); assert.ok(knee > 10 && down > 30, knee + ' ' + down); assert.ok(low < 0.9, 'his head goes down: ' + low); q.F.c.bones.head.getWorldPosition(head); assert.ok(head.y - 1 > 1.1, 'and up: ' + (head.y - 1)); assert.ok(down / 30 < LIE);
  R.V.dispose();
});

test('his companions walk behind him, stand beside the fight, and are gone with him', async () => {
  const R = await rig(), q = R.L[0]; R.go(1); const L = [...R.V.walk.all.values()]; assert.equal(L.length, 2); assert.ok(L.every(o => o.B?.body && o.B.root.visible)); assert.deepEqual([L[0].B.id, L[0].B.hue], ['vonkel', 'jade']);
  for (let i = 0; i < 120; i++) { q.p.z += 5 / 30; R.step(); } for (const o of L) { const d = Math.hypot(o.x - q.F.x, o.z - q.F.z); assert.ok(d > 0.8 && d < 5, 'follows: ' + d); assert.ok(o.z < q.F.z, 'behind'); } R.go(5); assert.ok(L.some(o => o.say === 'sit')); R.V.drop(q.F); q.F.P.mates = []; R.go(0.1); assert.equal(R.V.walk.all.size, 0); R.V.dispose();
});

test('a phone: at most two in full, the others light; a low one only one', async () => {
  assert.deepEqual(['low', 'medium', 'high'].map(most), [1, 2, 2]); for (const [tier, n, walk] of [['low', 1, 1], ['medium', 2, 3]]) { const R = await rig({ tier, friends: 4 }); R.L.forEach(q => R.fight(q)); R.go(3); const all = R.L.map(q => R.V.all.get(q.F)); assert.equal(all.filter(S => S.full).length, n, tier); assert.equal(R.V.walk.all.size, walk); assert.equal(R.named('katana').length, 4, 'everybody has his weapon'); assert.ok(all.slice(n).every(S => !S.spells.length)); assert.equal(R.L.filter(q => q.F.c.lightAt > 3.5).length, 1, 'one fine figure at most'); let ribbons = 0; R.w.scene.traverse(o => { if (o.name === 'combat-ribbons') ribbons++; }); assert.equal(ribbons, 1, 'one batch for all'); R.V.dispose(); }
});

test('while you fight yourself he stands aside, is thinner and softer', async () => {
  const eye = { x: 0, z: -6 }, me = { x: 0, z: 0 }, foe = { x: 0, z: 4 }; for (const at of [{ x: 0.2, z: -3 }, { x: -0.3, z: 2 }]) { const [x, z] = aside(at, eye, me, foe); assert.ok(Math.abs(at.x + x) >= 1.3, 'out of the line: ' + (at.x + x)); assert.ok(Math.hypot(x, z) <= 1.71); } assert.deepEqual(aside({ x: 4, z: 2 }, eye, me, foe).map(Math.abs), [0, 0]); assert.deepEqual(aside({ x: 0, z: 9 }, eye, me, foe).map(Math.abs), [0, 0], 'behind your animal he may stay');
  const m = new T.Matrix4().elements, near = heard({ x: 4, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, m), own = heard({ x: 4, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, m, true), left = heard({ x: -4, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, m); assert.ok(near.vol < LOUD && near.vol > own.vol && own.vol > 0); assert.ok(near.pan > 0.5 && left.pan < -0.5); assert.equal(heard({ x: EAR + 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, m).vol, 0);
  const R = await rig(), q = R.L[0]; R.fight(q); const n = R.audio.made.length; R.go(3); assert.ok(R.audio.made.length > n, 'you hear him'); R.own = foe; R.go(3); assert.ok([...R.V.walk.all.values()].every(o => o.k < 0.5), 'his companions are thin'); R.V.dispose();
});

test('every spell there is, every weapon, and one that nobody knows yet: always something to see, never a fault', async () => {
  const fam = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book', 'wand'], R = await rig(), q = R.L[0], bad = []; const err = console.error; console.error = (...a) => bad.push(a.map(String).join(' ')); try {
    R.fight(q); R.go(1); for (const f of fam) { const S = R.V.all.get(q.F); S.stats = { ...S.stats, family: f }; R.go(1.2); }
    let calls = 0; const ink = Object.fromEntries(['stroke', 'loop', 'bolt', 'quad'].map(k => [k, () => { calls++; }])), M = createMagic(ink); for (const id of [...Object.keys(SPELLS).map(Number), 99]) for (const stage of ['start', 'pulse', 'peak', 'land', 'break', 'end']) { const S = { spells: [], yaw: 0 }; M.event(S, { type: 'spell', skill: id, rank: 4, stage, yaw: 1, x: 3, y: 1, z: 2 }, 1000, { x: 0, y: 1, z: 0 }); calls = 0; M.draw(S, 1100, { x: 0, y: 1, z: 0, hero: { channel: true }, hand: null, foe: { x: 3, y: 1, z: 2 }, skill: id, load: 0.5, thin: 1, low: false }); assert.ok(calls > 0, id + ' ' + stage); }
  } finally { console.error = err; } assert.deepEqual(bad, []); R.V.dispose(); assert.ok(packEvent);
});

test('it can touch no fight, no save and no line', () => {
  for (const f of ['show', 'magic', 'walk', 'sound']) { const s = readFileSync(new URL(`../../web/sky/echo/mates_${f}.js`, import.meta.url), 'utf8'), im = s.split('\n').filter(l => /^import/.test(l)).join(); for (const k of ['rules.js', 'store', 'save', 'integration', 'together.js', 'rt_hits']) assert.ok(!im.includes(k), f + ' ' + k); assert.ok(!/localStorage|\bfetch\(|W\.ev\b/.test(s), f); }
});

test('Bear heart: a friend has the same bear of light behind him as long as it lasts, one figure, and it goes with him', async () => {
  const R = await rig({ tier: 'low' }), q = R.L[0], bear = () => R.w.scene.getObjectByName('spirit-bear'); R.go(0.3); assert.ok(!bear(), 'nothing is made before it is needed');
  R.fight(q, { skills: [40], ranks: { 40: 1 } }, (n, G) => { if (n === 1) G.hero.charge[40] = 999; return { skill: n === 20 ? 40 : 0 }; }); let up = 0; R.go(6, () => { if (bear()?.visible && q.F.fight?.hero.rage) up++; }); assert.ok(up > 90, 'seen ' + up);
  R.V.hide(); assert.ok(!bear().visible); R.go(0.5); assert.ok(bear().visible); R.V.drop(q.F); assert.ok(!bear(), 'gone with him'); R.V.dispose();
});

// 55 Mirror Self: the copy looks exactly like the one it is a copy of, solid, beside you and beside a friend. (The mirror itself, and the light at the end, are not looked at here.)
const same = (one, two, say) => { for (const k of ['body', 'hair', 'head', 'away']) { const a = one[k], b = two[k]; assert.equal(a.geometry, b.geometry, say + ' ' + k); assert.equal(a.visible, b.visible, say + ' ' + k); assert.ok(!b.material.transparent && b.material.opacity === 1, say + ' ' + k + ' is solid'); if (k !== 'head') assert.equal(a.material, b.material, say + ' ' + k + ': the same paint'); } assert.deepEqual(two.look, one.look, say); };
test('the three copies of a friend have his own body, clothes and weapon, solid, and go when the fight is over', async () => {
  const R = await rig({ state: { ...STATE, hero: { ...HERO, level: 60, sovereign: true, skills: [55, 16, 38, 23] } } }), q = R.L[0]; let seen = 0, both = 0, near = 9, close = 0; R.fight(q, { skills: [55, 16, 38, 23], level: 12, attack: 4 }, (n, G) => { G.hero.charge[55] = 999; for (const e of G.enemies) e.hp = e.max; return { skill: n === 20 ? 55 : 0 }; }); // (attack .01 would spend their light at once: a hit is at least 1)
  R.go(8, () => { const l = [...R.w.people.list.values()].filter(c => String(c.id).startsWith('mirror-')); assert.ok(l.length <= 3); if (l.length < 3 || !l.every(m => m.root.visible)) return; seen++; for (const m of l) same(q.F.c, m, 'friend'); for (const a of l) for (const b of l) if (a !== b) { const gap = a.root.position.distanceTo(b.root.position); near = Math.min(near, gap); if (gap <= .5) close++; } both = Math.max(both, R.named('katana').length); }); assert.ok(seen > 90, 'seen ' + seen); assert.equal(both, 4, 'all hold it'); assert.ok(near > .2 && close <= 6, `not in each other: ${near}, ${close / 2} pictures`); /* PLAIN: the monster steps in, two of them pass each other for a twentieth of a second and step apart again (rt_does_mirror.js apart) */
  q.G = null; R.go(7); assert.ok(![...R.w.people.list.keys()].some(k => String(k).startsWith('mirror-'))); assert.equal(R.named('katana').length, 1); R.V.dispose();
});
test('your own three copies: the same body, clothes and weapon, solid while it fights', async () => {
  const { createSpells } = await import('../../web/sky/combat/view_spells.js'), { createInk } = await import('../../web/sky/combat/view_ink.js'), R = await rig({ friends: 0 }), { people, scene, camera } = R.w, you = people.make('me', { who: 'bo' }, { me: true }); for (let k = 0; k < 3; k++) await Promise.all(you.pics.map(p => p.ready));
  const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: { look: 'grass' }, dead: 0, stun: 0 }, stats = { ...statsOf({ ...HERO, level: 60, sovereign: true, skills: [55, 38, 16, 23] }), hp: 1e6, crit: 0, skills: [55, 38, 16, 23] }, F = createCombat({ player: p, floor: () => 0, enemies: [{ id: 'home.1.77', species: 'geodor', level: 60, x: 0, y: 0, z: 3 }], stats, seed: 4 });
  const ink = createInk(scene, camera), S = createSpells({ w: R.w, look: { ...R.w.look, camera }, scene, camera, you, floor: () => 0, ink }); F.hero.charge[55] = 999; let seen = 0;
  for (let i = 0; i < 700; i++) {
    F.enemies[0].hp = F.enemies[0].max; F.step({ skill: i === 60 ? 55 : i === 300 ? 38 : 0, attack: i > 120 && i % 20 === 0 }); people.pose(you, p, p.x, p.y, p.z, p.yaw, 1 / 60, i / 60, { still: true }); ink.start?.(true); S.draw(F, 1 / 60, F.events, { low: true, reduced: false, weapon: null, stats }); ink.finish?.(1 / 60);
    const l = ['mirror', 'mirror2', 'mirror3'].map(k => people.list.get(k)); if (i === 58) for (let k = 0; k < 3; k++) await Promise.all(l.flatMap(m => m.pics.map(p => p.ready))); if (!F.hero.mirror || !l.every(m => m?.root.visible)) continue; seen++; for (const m of l) same(you, m, 'you'); if (i > 200 && F.hero.mirror) assert.ok(!scene.getObjectByName('mirror-glass')?.visible, 'nothing over it in the fight');
  }
  assert.ok(seen > 400, 'seen ' + seen); assert.equal(R.named('katana').length, 3, 'they hold what you hold'); S.dispose();
});

test('Phoenix Dive: a friend is the same bird while he flies, himself again when he is down, and it goes with him', async () => {
  const R = await rig({ tier: 'low' }), q = R.L[0], bird = () => R.w.scene.getObjectByName('spirit-phoenix'); let up = 0, both = 0; R.fight(q, { skills: [9], ranks: { 9: 1 } }, (n, G) => { if (n === 1) G.hero.charge[9] = 999; return { skill: n === 20 ? 9 : 0 }; });
  R.go(4, () => { if (!bird()?.visible) return; if (!q.F.c.root.visible) up++; else both++; }); assert.ok(up > 10, 'seen ' + up); assert.ok(both < up, 'it is gone soon: ' + both); assert.ok(q.F.c.root.visible && !bird().visible);
  R.V.drop(q.F); assert.ok(!bird(), 'gone with him'); R.V.dispose();
});

test('LONG: his 52 is the weapon he really holds, long and of light: every kind, another one when he changes, and gone when it is over or he is not there', async () => {
  const wear = weapon => ({ ...STATE, hero: { ...HERO, skills: [52, 16, 38], gear: { ...HERO.gear, weapon } } });
  for (const weapon of ['hammer3', 'bow3', 'dual2', 'book1']) {
    const R = await rig({ state: wear(weapon) }), q = R.L[0], kind = weapon.slice(0, -1), light = () => { const out = []; R.w.scene.traverse(o => { if (/^spell-long/.test(o.name) && o.visible) out.push(o); }); return out; };
    R.fight(q, {}, (n, G) => { G.hero.charge[52] = 99; return { skill: n === 20 ? 52 : 0 }; }); assert.equal(q.G.stats.family, kind); R.go(2.5); assert.equal(light().length, kind === 'dual' ? 2 : 1, weapon); assert.equal(R.named(kind).length, 0, 'the light stands in its place');
    const g = light()[0].geometry; g.computeBoundingBox(); const b = g.boundingBox; assert.ok(Math.max(b.max.y - b.min.y, b.max.x - b.min.x) > 1.2, weapon + ' is large'); if (kind === 'hammer') assert.ok(b.max.x - b.min.x > 1.3, 'with its own head');
    if (kind === 'hammer') { q.S.wear(wear('spear3')); meet(q.F.P, q.S.hi()); R.go(.3); const n = light()[0].geometry; assert.notEqual(n, g); n.computeBoundingBox(); assert.ok(n.boundingBox.max.y > 4, 'a spear now'); }
    if (kind === 'bow') { q.F.c.root.visible = false; R.step(); R.V.hide(); assert.equal(light().length, 0); q.F.c.root.visible = true; }
    R.go(10); assert.equal(light().length, 0, weapon + ' is itself again'); assert.ok(R.named(kind === 'hammer' ? 'spear' : kind).length > 0); R.V.dispose(); assert.equal(light().length, 0);
  }
});

test('whoever watches the film of his ultimate does not see the same spell again in the field; whoever sees no film does', async () => {
  for (const film of [false, true]) {
    const R = await rig(), q = R.L[0]; R.fight(q, {}, n => ({ skill: n === 20 ? 38 : 0 })); if (film) q.F.film = { id: 38, act: { kind: 'cast', skill: 38, t: 1, contact: .3, duration: 99, yaw: 0 } };
    let most = 0; R.go(4, () => { most = Math.max(most, R.V.all.get(q.F).spells.filter(s => s.form === 'petals').length); }); assert.equal(most > 0, !film, 'film ' + film + ': ' + most); R.V.dispose();
  }
});

test('a spell that had begun before the film was there makes room for it', async () => {
  const R = await rig(), q = R.L[0]; R.fight(q, {}, n => ({ skill: n === 20 ? 38 : 0 })); assert.notEqual(R.go(4, () => R.V.all.get(q.F).spells.some(s => s.form === 'petals')), null); q.F.film = { id: 38, act: { kind: 'cast', skill: 38, t: 1, contact: .3, duration: 99, yaw: 0 } }; R.go(0.1); assert.ok(!R.V.all.get(q.F).spells.some(s => s.form === 'petals')); R.V.dispose();
});

test('BRIGHT: while you only look on his spells stand up in the field; in your own fight they do not', async () => {
  for (const own of [null, {}]) { const R = await rig(), q = R.L[0]; R.own = own; R.fight(q, {}, n => ({ skill: n === 20 ? 38 : 0 })); let most = 0; R.go(4, () => { most = Math.max(most, R.V.all.get(q.F).glow?.length || 0); }); assert.equal(most > 0, !own, own + ': ' + most); R.V.dispose(); }
});

test('BRIGHT: the cloud of 19 is under him in the picture', async () => {
  const R = await rig(), q = R.L[0]; R.fight(q, { skills: [1, 16, 38, 19] }, (n, G) => { G.hero.charge[19] = 999; return { skill: n === 20 ? 19 : 0 }; }); assert.notEqual(R.go(5, () => R.V.all.get(q.F).puff > .9), null); R.V.dispose();
});

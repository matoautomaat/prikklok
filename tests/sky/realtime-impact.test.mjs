// What a blow does: rules (push, break off, stagger) and picture (standing still, giving way, bits). No GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { FLINCH } from '../../web/sky/combat/rt_flinch.js';
import { DT } from '../../web/sky/combat/rt_space.js';
import { createCombatView } from '../../web/sky/combat/view.js';
import { WEIGH, LONGEST, LEAVES, MATTER, SPILL, weigh } from '../../web/sky/combat/view_impact.js';
import { INK } from '../../web/sky/combat/view_ink.js';
import { classOf, pop, createNumbers } from '../../web/sky/combat/view_numbers.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }

const dice = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const make = (o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true }, enemies: [{ id: 'one', species: 'vonkel', x: 0, y: 0, z: 1.9, max: 4000, drill: true }], floor: () => 0, seed: 5, ...o });
const inputs = (seed, n) => { const r = dice(seed), out = []; let yaw = 0; for (let i = 0; i < n; i++) { if (r() < .03) yaw = r() * 6.28; out.push({ attack: r() < .16, dodge: r() < .02, skill: r() < .03 ? 1 + Math.floor(r() * 4) : 0, held: 0, move: yaw, x: Math.sin(yaw) * .4, z: Math.cos(yaw) * .4 }); } return out; };
const state = F => JSON.stringify([F.frame, F.result, F.hero.hp, F.player.x, F.player.z, ...F.enemies.flatMap(e => [e.hp, e.x, e.y, e.z, e.yaw, e.stagger, e.broken, e.stun, e.nerve || 0, e.shove?.left || 0])]);

test('200 fights play back exactly the same', () => {
  let pushed = 0, off = 0, down = 0, won = 0;
  for (let k = 0; k < 200; k++) {
    const kind = SPECIES[k % SPECIES.length].id, set = { seed: 100 + k, stats: { crit: .2, attack: 2.4, skills: [1, 6, 4, 9] }, enemies: [{ id: 'one', species: kind, stage: k % 3 === 0 ? 1 : 0, x: .4, y: 0, z: 2, max: 760 }, { id: 'two', species: kind, x: -1.6, y: 0, z: 2.6, max: 420 }] };
    const tape = inputs(k + 1, 480), a = make(set), b = make(structuredClone(set));
    for (let i = 0; i < tape.length; i++) {
      a.step({ ...tape[i] }); for (const e of a.events) { if (e.type === 'interrupt') off++; if (e.type === 'stagger') down++; } if (a.enemies.some(e => e.shove)) pushed++;
      b.step({ ...tape[i] });
      if (i % 12 === 0 || a.result) assert.equal(state(b), state(a), 'fight ' + k + ', step ' + i);
      if (a.result) { if (a.result === 'win') won++; break; }
    }
  }
  assert.ok(pushed > 500 && off > 5 && down > 20 && won > 5, `the fights really had it all: ${[pushed, off, down, won]}`);
});

test('a press in the moment of standing still is never lost: the rules do not know that moment', () => {
  for (let d = 0; d <= 9; d++) {
    const F = make(); F.primary.rest = 99; let at = -1, second = -1;
    for (let i = 0; i < 60; i++) { F.step({ attack: i === 0 || i === at + d && at >= 0 }); if (at < 0 && F.events.some(e => e.type === 'hit')) { at = i; if (!d) { F.step({ attack: true }); i++; } } else if (F.events.some(e => e.type === 'swing' && e.combo === 2)) second = i; }
    assert.ok(second > 0, 'press ' + d + ' ticks after the contact starts the next cut');
  }
});

test('a strong blow pushes, a small one does not, a big animal less; never over an edge or through a wall', () => {
  const far = (tierFlags, o) => { const F = make(o); F.primary.rest = 99; const z = F.primary.z; hit(F, F.primary, 10, 'physical', 0, tierFlags); for (let i = 0; i < 30; i++) { F.step({}); } return F.primary.z - z; };
  const big = { enemies: [{ id: 'one', species: 'mosso', stage: 1, x: 0, y: 0, z: 1.9, max: 4000, drill: true }] };
  assert.ok(Math.abs(far({ combo: 1 })) < 2e-5); // the fine grid animals stand on
  const third = far({ combo: 3, heavy: true }), heavy = far({ heavy: true }), large = far({ heavy: true }, big);
  assert.ok(third > .1 && heavy > third && heavy <= .5 && large > .1 && large < heavy * .6, [third, heavy, large].join());
  // The ground ends half a metre behind it, or there is a wall.
  for (const o of [{ floor: (x, z) => z > 2.4 || Math.abs(x) > 3 ? NaN : 0 }, { floor: (x, z) => z > 2.4 ? -30 : 0 }, { visible: (a, b) => b.z < 2.4 && a.z < 2.4 }]) {
    const F = make(o); F.primary.rest = 99;
    for (let k = 0; k < 25; k++) { hit(F, F.primary, 10, 'physical', 0, { heavy: true }); for (let i = 0; i < 14; i++) { F.primary.rest = 99; F.step({}); assert.ok(F.primary.z < 2.4 && F.primary.y === 0 && Number.isFinite(F.primary.x), 'stays on its ground'); } }
    F.primary.hp = 1; hit(F, F.primary, 500, 'physical', 0, { heavy: true }); assert.equal(F.primary.hp, 0); assert.ok(F.primary.z < 2.4 && F.primary.y === 0, 'also the last blow');
  }
});

test('a light cut does not break off its attack, a strong one in the second half does, and then it holds on for a while', () => {
  const upTo = share => { const F = make(); for (let i = 0; i < 600; i++) { F.step({}); const q = F.primary.cue; if (q && q.t / q.duration >= share && q.t < q.duration) return F; } assert.fail('no attack came'); };
  let F = upTo(.7); hit(F, F.primary, 5, 'physical', 0, { combo: 1 });
  assert.ok(F.events.some(e => e.type === 'hit' && e.braced && !e.broke) && !F.events.some(e => e.type === 'interrupt') && !F.primary.stun);
  F = upTo(.2); hit(F, F.primary, 5, 'physical', 0, { combo: 3, heavy: true }); assert.ok(!F.events.some(e => e.type === 'interrupt'), 'too early');
  F = upTo(.7); hit(F, F.primary, 5, 'physical', 0, { combo: 3, heavy: true }); assert.ok(F.events.some(e => e.type === 'hit' && e.braced) && !F.events.some(e => e.type === 'interrupt'), 'its own first move stands firm from the front');
  const side = ({ primary: e }) => ({ x: e.x + Math.cos(e.yaw) * 2, y: 0, z: e.z - Math.sin(e.yaw) * 2 }); // it has walked round you: seen from its nose
  F = upTo(.7); hit(F, F.primary, 5, 'physical', 0, { combo: 3, heavy: true, from: side(F) });
  assert.ok(F.events.some(e => e.type === 'hit' && e.broke) && F.events.some(e => e.type === 'interrupt') && F.primary.stun > .2 && F.primary.stun <= FLINCH.time && F.primary.nerve > 0); // 28-12: a weapon stops it only for a moment (flinch.test.mjs)
  F.step({}); assert.ok(!F.primary.cue, 'the attack is gone'); assert.equal(F.hero.hp, F.hero.max);
  F.primary.cue = { t: .8, duration: 1, lock: .7, marks: [] }; F.primary.stun = 0; F.events.length = 0;
  hit(F, F.primary, 5, 'physical', 0, { heavy: true }); assert.ok(!F.events.some(e => e.type === 'interrupt'), 'not twice in a row');
});

test('a full bar: a short flinch, and then for some seconds every blow counts for more while it goes on (the owner, 28-12: only a small stun)', () => {
  const F = make(); F.primary.stagger = 95; hit(F, F.primary, 5, 'physical', 0, { heavy: true });
  assert.ok(F.events.some(e => e.type === 'stagger')); const e = F.primary, once = (a, b) => a - b; let still = 0, n = 0; for (; e.bared > 0 && n < 400; n++) { if (e.stun > 0) { still++; assert.ok(!e.cue); } F.step({}); }
  assert.ok(still * DT > .2 && still * DT <= FLINCH.time + DT, 'still for ' + still * DT); assert.ok(Math.abs(n * DT - FLINCH.bare) < .05, 'its guard is open for ' + n * DT);
  const plain = make(), open = make(); open.primary.bared = 1; for (const G of [plain, open]) hit(G, G.primary, 10, 'physical', 0, {}); assert.ok(once(open.primary.max, open.primary.hp) > 1.2 * once(plain.primary.max, plain.primary.hp));
});

test('light < third < heavy < full bar < last blow; nothing stands still longer than 110 ms', () => {
  const row = ['light', 'third', 'heavy', 'break', 'last'].map(k => WEIGH[k]);
  for (let i = 1; i < row.length; i++) for (const k of ['still', 'amp']) assert.ok(row[i][k] >= row[i - 1][k], k);
  for (const k in WEIGH) assert.ok(weigh(k, true).still <= LONGEST && WEIGH[k].still * 1000 <= 110);
  for (const s of SPECIES) assert.ok(MATTER[s.id], s.id + ' has something that comes off');
  for (const k in INK) assert.ok(k === 'physical' || SPILL[k], k + ' looks like itself');
  for (const id in MATTER) assert.ok(LEAVES[id]?.[0] && LEAVES[id][1] > 0, id + ' leaves one small thing');
  assert.equal(classOf({ type: 'hit', crit: true, tier: 'light' }), 'crit'); assert.equal(classOf({ type: 'hit', tier: 'heavy' }), 'heavy'); assert.ok(pop(.07) > 1.3 && pop(.5) === 1 && pop(0) < .5);
});

test('the picture of a whole fight: nobody but the two who touch stands still, the rules stay untouched, all is given back', async () => {
  const beasts = await createBeasts({ toon, tier: 'high' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1, .05, 700); camera.position.set(3, 2, -2); camera.lookAt(0, 0, 1);
  const you = { root: new T.Object3D(), bones: null }; scene.add(you.root);
  for (const [species, reduced] of [['vonkel', false], ['porsela', false], ['vliero', true]]) {
    await beasts.load(species); const buzz = [], F = make({ enemies: [{ id: 'one', species, x: 0, y: 0, z: 1.8, max: 210 }, { id: 'two', species, x: -2, y: 0, z: 3, max: 4000 }], stats: { attack: 2.3 } }); // FORCE: a stronger hand, so a plain cut takes as much here as before
    const models = new Map(F.enemies.map(e => { const B = beasts.make(species, 0); scene.add(B.root); return [e.id, B]; })), B = models.get('one'), other = models.get('two'), own = B.tick;
    const view = createCombatView({ w: { scene, camera }, you, cam: { shake: true }, input: { tick: ms => buzz.push(ms) }, floor: () => 0, beast: e => models.get(e.id) });
    let touched = -99, time = 0, still = 0, held = 0, most = 0; const bare = make({ enemies: [{ id: 'one', species, x: 0, y: 0, z: 1.8, max: 210 }, { id: 'two', species, x: -2, y: 0, z: 3, max: 4000 }], stats: { attack: 2.3 } });
    const picture = events => { for (const e of F.enemies) models.get(e.id).place(e.x, e.y + (e.lift || 0), e.z, e.yaw); view.frame(F, DT, events, { stats: F.stats, reduced }); beasts.update(DT, time += DT, camera); scene.updateMatrixWorld(true); };
    for (let i = 0; i < 900 && !F.result; i++) {
      const press = { attack: i % 16 === 0 }; for (const f of [F, bare]) { f.hero.hp = f.hero.max; f.step({ ...press }); }
      const before = state(F); picture(F.events.slice()); assert.equal(state(F), before); assert.equal(state(F), state(bare), 'with and without a picture the same');
      if (F.events.some(e => e.type === 'hit' && e.to.id === 'two')) touched = i; // one cut can reach both
      const s = view.impact.stateOf(B); if (s?.still > 0) { still += DT; held++; assert.ok(i - touched < 8 || !view.impact.stateOf(other)?.still, 'the other one goes on'); } most = Math.max(most, s?.still || 0);
      assert.ok(B.body.frame.boneMatrices.every(Number.isFinite));
    }
    assert.equal(F.result, 'win'); assert.ok(held > 3 && most <= LONGEST + 1e-9, 'stood still ' + still); assert.ok(buzz.length > 3);
    for (let i = 0; i < 120; i++) picture([]);
    assert.ok(Math.hypot(B.root.position.x - F.primary.x, B.root.position.z - F.primary.z) < .01, 'ends where the rules say');
    view.frame(null, DT, [], {}); assert.equal(view.impact.busy, false, 'pools are empty'); assert.equal(B.tick, own); assert.ok(!B.touch && !Object.hasOwn(B, 'tick'));
    view.dispose(); for (const b of models.values()) beasts.free(b);
  }
  assert.equal(scene.children.length, 1);
});

test('numbers never print over each other, also right under the top bar', () => {
  const was = globalThis.document; globalThis.document = { createElement: () => ({ style: {} }) };
  try {
    let now = 1000; const made = [], camera = new T.PerspectiveCamera(50, 844 / 390, .1, 100); camera.position.set(0, 0, 6); camera.updateMatrixWorld();
    const N = createNumbers({ field: { append: el => made.push(el) }, camera, settings: {}, clock: () => now });
    const blow = { type: 'hit', amount: 27, tier: 'light', x: 0, y: 2.2, z: 0, from: { x: -2, y: 0, z: 0 }, to: { id: 'one', species: 'geodor', stage: 1 } };
    for (let i = 0; i < 3; i++) { N.add({ ...blow }); for (let k = 0; k < 10; k++) { now += 17; N.draw(844, 390); } }
    const y = made.map(el => +/px,(-?\d+)px/.exec(el.style.transform)[1]).sort((a, b) => a - b);
    assert.equal(y.length, 3); assert.ok(y[0] >= 84 && y[1] - y[0] >= 18 && y[2] - y[1] >= 18, 'below each other: ' + y);
  } finally { globalThis.document = was; }
});

test('a number never sticks to the edge of the picture: gone with a body that is out of it, whole beside one that is half in it', () => {
  const was = globalThis.document; globalThis.document = { createElement: () => ({ style: {} }) };
  try {
    for (const [w, h] of [[390, 844], [844, 390]]) for (const back of [0, Math.PI]) {
      let now = 1000; const made = [], camera = new T.PerspectiveCamera(50, w / h, .1, 100); camera.position.set(0, 0, back ? -6 : 6); camera.rotation.y = back; camera.updateMatrixWorld(); const half = 6 * Math.tan(25 * Math.PI / 180) * w / h;
      const N = createNumbers({ field: { append: el => made.push(el) }, camera, settings: {}, clock: () => now }), at = x => { made.length = 0; N.clear?.(); now += 9000; N.draw(w, h); N.add({ type: 'hit', amount: 188, tier: 'heavy', heavy: true, crit: true, x, y: 0, z: 0, from: { x: 0, y: 0, z: 1 }, to: { id: 'b' + x, species: 'geodor', stage: 1 } }); now += 90; N.draw(w, h); return made[0] || last; };
      let last = null; const x = el => +/(-?\d+)px/.exec(el.style.transform)[1];
      last = at(0); assert.ok(!last.hidden, 'in the middle'); for (const s of [-1, 1]) { last = at(s * half * .97); assert.ok(!last.hidden); assert.ok(x(last) >= 28 && x(last) <= w - 28, 'inside: ' + x(last)); last = at(s * (half + 4)); assert.ok(last.hidden, 'out of the picture, so no number'); }
    }
  } finally { globalThis.document = was; }
});

test('an animal gives way under a blow and is painted in the element that struck it, and both pass', async () => {
  const beasts = await createBeasts({ toon, tier: 'high' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1, .05, 700), you = { root: new T.Object3D(), bones: null }; scene.add(you.root); await beasts.load('geodor');
  const B = beasts.make('geodor', 0); scene.add(B.root); const F = make({ enemies: [{ id: 'one', species: 'geodor', x: 0, y: 0, z: 1.8, max: 4000 }] }), view = createCombatView({ w: { scene, camera }, you, cam: { shake: true }, input: { tick() {} }, floor: () => 0, beast: () => B });
  const e = F.primary, soak = B.body.mat.eb.ebSoak.value; let time = 0, most = 0; const go = (n, events = []) => { for (let i = 0; i < n; i++) { view.frame(F, DT, i ? [] : events, { stats: F.stats }); beasts.update(DT, time += DT, camera); most = Math.max(most, soak.w); } };
  go(20); assert.equal(soak.w, 0); most = 0;
  go(3, [{ type: 'hit', to: e, from: F.player, amount: 30, element: 'ice', tier: 'heavy', x: e.x, y: e.y, z: e.z }]);
  const s = view.impact.of?.(B); if (s) assert.ok(s.t < .3 && s.amp > 0, 'the blow has begun in its body');
  assert.ok(most > .6, 'painted: ' + most); go(60); assert.equal(soak.w, 0); view.dispose(); beasts.free(B);
});

test('a giant that is struck glints, it does not turn into one flat shape', async () => {
  const beasts = await createBeasts({ toon, tier: 'high' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1, .05, 700), you = { root: new T.Object3D(), bones: null }; scene.add(you.root); await beasts.load('geodor');
  const most = boss => {
    const F = make({ enemies: [{ id: 'one', species: 'geodor', x: 0, y: 0, z: 1.8, max: 4000, ...(boss ? { boss: true } : {}) }] }), B = beasts.make('geodor', 0); scene.add(B.root);
    const view = createCombatView({ w: { scene, camera }, you, cam: { shake: true }, input: { tick() {} }, floor: () => 0, beast: () => B }); let top = 0, time = 0, hits = 0;
    for (let i = 0; i < 240; i++) { F.hero.hp = F.hero.max; F.step({ attack: i % 16 === 0 }); hits += F.events.filter(e => e.type === 'hit' && e.to === F.primary).length; view.frame(F, DT, F.events.slice(), { stats: F.stats }); beasts.update(DT, time += DT, camera); top = Math.max(top, B.body.mat.eb.ebFlash.value.w); }
    view.dispose(); beasts.free(B); assert.ok(hits > 2, 'it was struck'); return top;
  };
  const small = most(false), giant = most(true); assert.ok(small > .3, 'an ordinary animal lights up: ' + small); assert.ok(giant > .03 && giant < .25, 'a giant only glints: ' + giant);
});

test('a spell colours a wild animal fully and a giant only a little (it fills the picture, and became one flat pale shape)', async () => {
  const { createKit } = await import('../../web/sky/combat/spell_kit.js');
  const flash = [new T.Vector4(1, 1, 1, 0), new T.Vector4(1, 1, 1, 0)], wild = { n: 0 }, giant = { n: 1, boss: true }, camera = new T.PerspectiveCamera();
  const kit = createKit({ scene: new T.Scene(), camera, you: {}, beast: e => ({ body: { mat: { eb: { ebFlash: { value: flash[e.n] } } } } }) });
  kit.tint(wild, 0xffffff, .8); kit.tint(giant, 0xffffff, .8); kit.finish(1 / 60);
  assert.equal(flash[0].w, .8); assert.ok(flash[1].w > .1 && flash[1].w < .3, 'giant ' + flash[1].w);
});

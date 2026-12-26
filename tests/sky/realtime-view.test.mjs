// Exercise the shipping Blender rigs, locomotion clips and enemy rig without a GPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCombatView } from '../../web/sky/combat/view.js';
import { createCombat, SKILLS } from '../../web/sky/combat/rules.js';
import { createMarks } from '../../web/sky/combat/view_marks.js';
import { sound } from '../../web/sky/combat/view_sound.js';
import { FIST } from '../../web/sky/combat/view_carry.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createPeople, PEOPLE } = await import('../../web/sky/people.js');
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
function toon() {
  const m = new T.MeshBasicMaterial();
  m.sk = { u: { skQ: { value: new T.Vector4() } } };
  m.clone = toon;
  return m;
}
const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1, .05, 700);
const look = { toon, tier: 'high', U: { wind: { value: new T.Vector3(1, 0, .3) } } };
const actors = await createPeople(scene, look), beasts = await createBeasts(look);
camera.position.set(1, 4, -7); camera.lookAt(0, 1, 1); camera.updateMatrixWorld();
const x = new T.Vector3(), p = new T.Vector3(), goal = FIST;
const check = o => { if (!o.visible) return;
  assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name);
  if (o.name === 'combat-ribbons') {
    for (const attr of Object.values(o.geometry.attributes)) {
      const n = o.geometry.drawRange.count * attr.itemSize;
      assert.ok(attr.array.subarray(0, n).every(Number.isFinite), 'no invalid ribbon vertices');
    }
  }
};
const floor = (x, z) => .027 * z;
const families = ['sword','greatsword','dual','katana','spear','staff','bow','hammer','gauntlets','book','wand'];

test('the terrain mesh follows the lane, ring, cone or disc and reuses fixed terrain', () => {
  const s = new T.Scene();
  let calls = 0;
  const marks = createMarks(s, (x, z) => { calls++; return floor(x,z); });
  const a = { x: 2, z: 1, y: 0, range: 6, yaw: .82, width: 1.65, angle: 3.7, inner: .4 };
  for (const [mode, kind] of ['disc','lane','cone','ring'].entries()) {
    a.kind = kind; marks.start(); marks.paint(a, .3); marks.finish();
    const m = s.children[0], attr = m.geometry.attributes;
    assert.equal(m.material.uniforms.shape.value, mode);
    for (let i = 0; i < attr.position.count; i++) {
      const x = attr.position.getX(i), z = attr.position.getZ(i), u = attr.uv.getX(i), v = attr.uv.getY(i);
      assert.ok(Math.abs((x-a.x)*Math.cos(a.yaw)-(z-a.z)*Math.sin(a.yaw)-u) < 1e-5);
      assert.ok(Math.abs((z-a.z)*Math.cos(a.yaw)+(x-a.x)*Math.sin(a.yaw)-v) < 1e-5);
      assert.ok(Math.abs(attr.position.getY(i) - floor(x,z) - .073) < 1e-5);
    }
    const before = calls;
    marks.start(); marks.paint(a, .6); marks.finish();
    assert.equal(calls, before);
  }
  marks.dispose(); assert.equal(s.children.length, 0);
});

for (const who of Object.keys(PEOPLE)) test(who + ' · sword stays in hand and battlefield tears down cleanly', async () => {
  const you = actors.make('me', { who }, { me: true });
  for (let j = 0; j < 3; j++) await Promise.all(you.pics.map(q => q.ready));
  assert.equal(you.who, who);
  await beasts.load('inkra');
  const B = beasts.make('inkra', 1); scene.add(B.root); B.scale(1.75);
  const F = createCombat({ player: { x:0, y:0, z:0, yaw:0, ground:true, vx:0, vy:0, vz:0 },
    enemies: [{ species:'inkra', boss:'raijin', x:0, z:2, y:.05 }], floor });
  const v = createCombatView({ w: { scene, camera }, you, beast: () => B, floor });
  const X = {}, options = { stats: F.stats };
  let t = 0, count = 0;
  const draw = (f, dt = 1/60) => {
    v.pose(f, X, dt, options);
    actors.pose(you, F.player, 0, F.player.y, 0, F.player.yaw, dt, t += dt, X);
    B.place(F.primary.x, F.primary.y, F.primary.z, F.primary.yaw);
    v.frame(f, dt, f?.events || [], options);
    beasts.update(dt, t, camera); scene.updateMatrixWorld(true);
    scene.traverse(check);
  };
  draw(null);
  for (let tick = 0; tick < 194; tick++) {
    F.step({ attack: [0,20,40].includes(tick), skill: tick === 70 ? 1 : tick === 150 ? 19 : 0, held: 1, dodge: tick === 132 });
    count += F.events.filter(e => e.type === 'swing').length;
    draw(F);
    const blade = you.root.getObjectByName('combat-sword');
    assert.equal(blade.parent, you.bones.hand_r);
    blade.getWorldPosition(p); x.copy(goal).applyMatrix4(you.bones.hand_r.matrixWorld);
    assert.ok(p.distanceTo(x) < 1e-6);
  }
  assert.equal(count, 3);
  options.stats.form = true; F.primary.boss = 'sovereign'; F.hero.shield = F.hero.shieldMax = 37;
  for (let i = 0; i < families.length; i++) {
    options.stats.family = families[i]; draw(F, 1/30);
    assert.ok(you.root.getObjectByName('combat-' + families[i]));
  }
  Object.assign(options.stats, { family:'sword', wing:true, shield:true, wingTint:'#d83596', shieldTint:'#30e291' });
  draw(F);
  const colors = name => you.root.getObjectByName('combat-' + name).geometry.attributes.color.array;
  assert.ok(!you.root.getObjectByName('combat-pinions'), 'no wings on a hero any more');
  const shield = colors('shield'), blade = colors('sword');
  Object.assign(options.stats, { wingTint:'#30e291', shieldTint:'#d83596' });
  draw(F);
  assert.notDeepEqual(shield, colors('shield'));
  assert.deepEqual(blade, colors('sword'));
  draw(null);
  assert.ok(!X.body);
  v.dispose(); beasts.free(B); actors.remove('me');
  assert.equal(scene.children.length, 0);
});

test('all abilities at 30 Hz, with defensive swaps, delayed fields, reflections, cosmetic changes and confirmed loot', async () => {
  const you = actors.make('me', { who: 'bo' }, { me: true });
  await Promise.all(you.pics.map(q => q.ready));
  await beasts.load('vonkel');
  const B = beasts.make('vonkel', 1); scene.add(B.root);
  const v = createCombatView({ w: { scene, camera }, you, beast: () => B, floor });
  const X = {};
  const dt = 1/30;
  let t = 0;
  for (const id of Object.keys(SKILLS).map(Number)) {
    const F = createCombat({ player: { x:0, y:0, z:0, yaw:0, ground:true, vx:0, vy:0, vz:0 },
      enemies: [{ species:'vonkel', x:0, z:2, y:.05, level: 60 }], floor,
      stats: { hp: 9000, level: 60, shield: id === 50, skills:[id], wing: id === 2, form: id > 26 } });
    F.hero.hp = 4000; F.hero.charge[id] = 400; // 25 does nothing for somebody who is whole
    const options = { stats:F.stats, low:id%2===0, reduced:id%3===0, aim:F.preview(id) };
    let cast = false;
    for (let tick = 0; tick < (id === 46 ? 110 : 60); tick++) { // 46 asks for a long hold
      const events = [];
      for (let sub = 0; sub < 2; sub++) {
        F.step({ skill:tick===0 && sub===0 ? id : 0, held: id === 38 && tick > 40 ? 0 : id }); // 38 opens when you let go
        events.push(...F.events);
      }
      if (events.some(e=>e.type === 'cast')) cast = true;
      if (tick >= 5) options.aim = null;
      const snap = [F.frame, F.player.x, F.player.y, F.player.z, F.hero.hp, F.primary.hp, F.fields.length, F.warnings.length];
      v.pose(F, X, dt, options);
      actors.pose(you, F.player, F.player.x, F.player.y, F.player.z, F.player.yaw, dt, t += dt, X);
      B.place(F.primary.x, F.primary.y + (F.primary.lift || 0), F.primary.z, F.primary.yaw);
      v.frame(F, dt, events, options);
      beasts.update(dt, t, camera); scene.updateMatrixWorld(true);
      scene.traverse(check);
      assert.deepEqual([F.frame, F.player.x, F.player.y, F.player.z, F.hero.hp, F.primary.hp, F.fields.length, F.warnings.length], snap);
    }
    assert.ok(cast, 'skill ' + id + ' reached presentation');
  }
  v.drop(1, .05, 2, { slot:'weapon', family:'greatsword', tint:'#ef6310', rarity:4 });
  for (let i=0;i<80;i++) {
    v.frame(null, dt); scene.updateMatrixWorld(true); scene.traverse(check);
    if (i===10) assert.ok(scene.getObjectByName('combat-greatsword'));
  }
  assert.ok(!scene.getObjectByName('combat-greatsword'));
  v.dispose(); beasts.free(B); actors.remove('me');
  assert.equal(scene.children.length, 0);
});

test('Raijin beam knockout never invokes a beast action on the player', async () => {
  const you = actors.make('me', { who: 'lan' }, { me: true });
  await Promise.all(you.pics.map(q => q.ready));
  await beasts.load('inkra');
  const B = beasts.make('inkra', 1); scene.add(B.root);
  const F = createCombat({
    player: { x:0, y:0, z:0, yaw:0, ground:true, vx:0, vy:0, vz:0 },
    enemies: [{ id:'raijin', species:'inkra', boss:'raijin', x:0, z:3.3, y:.08 }], stats:{hp:1}, floor,
  });
  const v = createCombatView({ w: { scene, camera }, you, beast: e => e === F.primary ? B : null, floor });
  const X = {};
  for (let i=0; i<270 && !F.result; i++) {
    F.step();
    v.pose(F, X, 1/60);
    actors.pose(you, F.player, 0, 0, 0, 0, 1/60, i/60, X);
    B.place(F.primary.x, F.primary.y, F.primary.z, F.primary.yaw);
    v.frame(F, 1/60, F.events);
    beasts.update(1/60, i/60, camera); scene.updateMatrixWorld(true);
  }
  assert.equal(F.result, 'lose');
  assert.ok(F.events.some(e => e.type === 'death' && e.to === F.player));
  assert.notEqual(B.what, 'faint');
  v.pose(null, X, 1/60); v.frame(null, 1/60);
  assert.ok(!X.body);
  v.dispose(); beasts.free(B); actors.remove('me');
  assert.equal(scene.children.length, 0);
});

test('ranged basics draw a streak from the active weapon on its contact tick', async () => {
  const you = actors.make('me', { who: 'lan' }, { me: true });
  await Promise.all(you.pics.map(q => q.ready));
  const v = createCombatView({ w: { scene, camera }, you, floor });
  const X = {};
  for (const family of ['bow', 'book', 'staff']) {
    const F = createCombat({
      player: { x:0, y:0, z:0, yaw:0, ground:true, vx:0, vy:0, vz:0 },
      enemies: [{ species:'vonkel', x:0, z:5, y:.14 }], stats:{family}, floor,
    });
    const options = { stats:F.stats };
    let arcs = 0;
    for (let i=0; i<10; i++) {
      F.step({ attack: !i });
      v.pose(F, X, 1/60, options);
      actors.pose(you, F.player, 0, 0, 0, 0, 1/60, i/60, X);
      v.frame(F, 1/60, F.events, options);
      scene.updateMatrixWorld(true); scene.traverse(check);
      if (!F.events.some(e => e.type === 'arc' && e.combo === 1)) continue;
      arcs++;
      const m = you.root.getObjectByName('combat-' + family);
      const tip = new T.Vector3(0, family === 'staff' ? 1.02 : 0, 0).applyMatrix4(m.matrixWorld);
      const g = scene.getObjectByName('combat-ribbons').geometry;
      let found = false;
      for (let j = 0; j < g.drawRange.count; j += 6) {
        p.fromBufferAttribute(g.attributes.position, j);
        x.fromBufferAttribute(g.attributes.position, j + 5);
        if (p.lerp(x, .5).distanceTo(tip) < 1e-5) found = true;
      }
      assert.ok(found, family + ' effect is attached to weapon');
    }
    assert.equal(arcs, 1);
  }
  v.dispose(); actors.remove('me');
  assert.equal(scene.children.length, 0);
});

test('enemy tells survive the sound budget, stay distinct and respect mute', () => {
  const pitches = [];
  const node = () => {
    const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v,t) { pitches.push([v,t]); } };
    return { connect() {}, start() {}, stop() {}, Q:{}, gain:param, frequency:param };
  };
  const ctx = { currentTime:1, sampleRate:22050, createGain:node, createOscillator:node,
    createBufferSource:node, createBiquadFilter:node, createBuffer:() => ({ getChannelData:() => [] }) };
  const tap = { ctx, loud:1 }, s = sound({ tap });
  for (let i = 0; i < 10; i++) s.cue({ type:'hit', element:'physical' });
  function warning(move) {
    pitches.length = 0;
    s.cue({ type:'warn', shape:{move}, element:'physical' });
    return pitches.slice();
  }
  const charge = warning('charge');
  assert.ok(charge.length);
  assert.notDeepEqual(charge, warning('tail'));
  tap.loud = 0;
  assert.deepEqual(warning('charge'), []);
});

test('wind-up plays once per stroke, the return cut sounds different and weight requires contact', () => {
  const tones = [];
  const node = () => {
    const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
    return { connect() {}, start() {}, stop() {}, Q:{}, gain:param,
      frequency:{ ...param, exponentialRampToValueAtTime(to) { tones.push(to); } } };
  };
  const ctx = { currentTime: 1, sampleRate: 22050, createGain:node, createOscillator:node,
    createBufferSource:node, createBiquadFilter:node, createBuffer:() => ({ getChannelData:() => [] }) };
  const tap = { ctx, loud:1 }, s = sound({ tap });
  const f = { hero: { action: { kind:'swing', combo:1, contact:.083, t:.017, pulses:0 } } };
  for (let i = 0; i < 6; i++) s.update(f);
  f.hero.action = null; s.update(f);
  assert.deepEqual(tones.splice(0), [3200]);
  const cuts = [];
  for (const combo of [1, 2, 3]) {
    ctx.currentTime += .3;
    s.cue({ type:'swing', combo });
    cuts.push(tones.shift());
    assert.equal(tones.length, 0);
    s.cue({ type:'hit', element:'physical', combo, heavy:combo === 3 });
    assert.equal(tones.includes(109), combo === 3);
    tones.length = 0;
  }
  assert.equal(new Set(cuts).size, 3);
  tap.loud = 0;
  f.hero.action = { kind:'swing', combo:2, contact:.1, t:.017, pulses:0 };
  s.update(f);
  assert.deepEqual(tones, []);
});

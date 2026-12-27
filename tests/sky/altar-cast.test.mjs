// The short film of Altar of Still Water (65, view_altar.js) without a screen: on the beats of the rules, never longer, and the fire goes out by itself when the last enemy fell.
//   node --test tests/sky/altar-cast.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import altar, { plain } from '../../web/sky/combat/view_altar.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
const W = SPELLS[65], K = 1 / 60;

function play({ kill = 1e9, stop = 1e9, foe = true } = {}) {
  const e = { id: 'e1', hp: 9, x: 2, y: 0, z: 3 }, count = { beam: 0, flat: 0, stand: 0, hoop: 0 }, log = [], V = () => new T.Vector3(), camera = new T.PerspectiveCamera(); camera.position.set(0, 4, -9); camera.lookAt(0, 1, 0); camera.updateMatrixWorld();
  const kit = { V, camera, scene: new T.Scene(), p: { x: 0, y: 0, z: 0 }, age: 0, low: false, right: V().set(1, 0, 0), up: V().set(0, 1, 0), F: null, look: { eclipse() {} }, ground: () => 0, as: () => kit, light() {}, tint() {}, fly() {}, board: () => kit, tall: () => 1.2,
    byId: id => (id === e.id ? e : null), palm: (o, s) => o.set(s === 'l' ? .1 : -.1, 1.2, .3), chest: (o, q) => o.set(q.x, 1, q.z), style: () => kit };
  for (const n in count) kit[n] = (...a) => { count[n]++; for (const v of a) if (v?.isVector3) assert.ok(Number.isFinite(v.x + v.y + v.z), n + ' is nowhere'); else if (typeof v === 'number') assert.ok(Number.isFinite(v), n + ' has no size'); return kit; };
  const it = altar.make(kit), F = { player: kit.p, enemies: [e], stats: { skills: [] }, hero: {}, visible: () => true }, ids = () => (foe && e.hp > 0 ? [e.id] : []); kit.F = F; let over = false;
  for (let n = W.wind; n < W.fire + 200; n++) {
    kit.age += K; if (n === kill) e.hp = 0; for (const k in count) count[k] = 0;
    const cut = (n - W.first) / W.every, tell = (stage, q = {}) => it.event({ skill: 65, stage, targets: ids(), reach: W.reach?.[0] ?? W.reach ?? 8, ...q }, F);
    if (!over) { if (n === W.wind) tell('start'); if (n === W.open) tell('pulse', { n: 0 }); if (cut >= 0 && cut < W.beats && Number.isInteger(cut)) tell('pulse', { n: cut + 1 }); if (n === W.fire) tell('peak'); }
    if (n === stop) { it.clear(); over = true; } if (!over) it.step(F, K, { action: n <= W.busy ? { skill: 65, t: n * K } : null }); else if (it.busy) it.after(K);
    log.push({ n, on: !!it.on, busy: it.busy, ...count });
  }
  return { log, it, kit, at: n => log.find(q => q.n === n) };
}
test('a drop, the water, the cuts, a breath of nothing, all the lines at once, the fire; and then it is over', () => {
  const { at, log } = play(); assert.ok(at(30).beam, 'no drop'); assert.equal(at(30).flat, 0, 'water before the drop'); assert.ok(at(W.first + 3).beam >= 2, 'no cut'); assert.ok(at(100).flat, 'no water');
  assert.equal(at(W.fire - 12).beam, 0, 'no breath before the fire'); assert.ok(at(W.fire - 4).beam >= W.beats, 'not all of them came back'); assert.ok(at(W.fire + 12).stand, 'no fire'); assert.equal(at(W.fire - 1).stand, 0, 'fire before its beat');
  const last = log.findLast(q => q.on).n; assert.ok(last <= W.fire + 90, 'it lasts too long: ' + last); assert.equal(log.at(-1).flat, 0);
});
test('who falls at the first cut is still cut where it stood, and nobody there at all is no error', () => {
  assert.ok(play({ kill: W.first + 1 }).at(150).beam, 'nothing was cut any more'); assert.ok(play({ foe: false }).at(150).beam);
});
test('the fight ends during the fire: it burns out by itself; before the fire everything is gone at once', () => {
  const a = play({ stop: W.fire + 16 }); assert.ok(a.at(W.fire + 24).stand, 'the fire was cut off'); assert.equal(a.log.at(-1).busy, false, 'it never goes out'); assert.equal(a.log.at(-1).stand, 0);
  const b = play({ stop: 120 }); assert.equal(b.at(130).flat, 0); assert.equal(b.at(130).busy, false);
});
test('it is broken off, and a picture of somebody else is not ours', () => {
  const { it, kit } = play(); it.event({ skill: 65, stage: 'start', targets: [], reach: 8 }, kit.F); assert.ok(it.on); it.event({ skill: 64, stage: 'break', targets: [] }, kit.F); assert.ok(it.on); it.event({ skill: 65, stage: 'break', targets: [] }, kit.F); assert.equal(it.on, null);
});
test('on a small phone the tiniest faces stay out, and nearly all of the surface is still there', () => {
  const g = new T.SphereGeometry(1, 40, 40), area = o => { const P = o.attributes.position, I = o.index, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); let s = 0; for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)).sub(a); c.fromBufferAttribute(P, I.getX(i + 2)).sub(a); s += b.cross(c).length(); } return s; };
  const q = plain(g, .9); assert.ok(q.index.count < g.index.count * .85); assert.ok(area(q) >= area(g) * .899); assert.equal(q.attributes.position, g.attributes.position, 'no second copy of the points'); assert.ok(g.index.count, 'the whole one is not touched');
});

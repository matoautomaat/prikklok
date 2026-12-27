// WOLKENTUIN, the race to the sky castle: the name of the part of the land ("The Great Hall Lv 44-46") stays away as long as a race or its card is on the
// screen, because it lay on "The castle!" and on "… stopped. You can climb on". Before and after a race it is there as always.
//   node tests/sky/race_name.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const names = () => { const l = new Set(); return { l, add: (...k) => k.forEach(c => l.add(c)), remove: (...k) => k.forEach(c => l.delete(c)), contains: c => l.has(c), toggle(c, v = !l.has(c)) { if (v) l.add(c); else l.delete(c); } }; };
const el = () => { const e = { style: { setProperty() {} }, kids: [], hidden: false, className: '', _t: '', classList: names(), append(...l) { e.kids.push(...l); }, remove() {}, get textContent() { return e._t + e.kids.map(k => k.textContent).join(' '); }, set textContent(v) { e._t = v; e.kids = []; }, set innerHTML(v) {} }; return e; };
const head = el(); globalThis.document = { createElement: el, head };
const A = '../../web/sky/', { makeCourse } = await import(A + 'places/castle.js'), { createGong } = await import(A + 'echo/race_look.js'), { COUNT } = await import(A + 'echo/race.js'), THREE = await import(A + '../vendor/three-0.188.0/three-wok.min.js');
const C = makeCourse({ level: 1 }); C.late?.();

function land() { // one phone; the others are only what they say
  let ms = 5e6; const S0 = Date.now; Date.now = () => ms; const root = el(), said = [], p = { x: C.race.start.x, y: C.race.start.y, z: C.race.start.z + 2, vx: 0, vz: 0, yaw: 0, ground: { kind: 'land' } }, all = {}, t = Object.assign((k, o = {}) => (all[k]?.[0] || k).replace(/\{(\w+)\}/g, (_, v) => o[v]), { add: o => Object.assign(all, o), lang: 'nl' });
  const G = createGong({ C, w: { scene: new THREE.Group(), fx: {}, look: { toon: () => new THREE.MeshBasicMaterial() } }, p, me: p, cam: { yaw: 0, pitch: 0, hands: 0 }, t, save: {}, store: { now: () => ms }, play: () => true, ui: { root, layer: el, say: s => said.push(s) }, hop: h => Object.assign(p, { x: h.x, y: h.y, z: h.z }) });
  return { G, p, said, root, run(sec) { for (let i = 0; i < sec * 30; i++) { ms += 1000 / 30; G.update(1 / 30); } }, away: () => root.classList.contains('is-racing'), up() { G.run.lift(); const F = G.place.finish; Object.assign(p, { x: F.x, y: F.y, z: F.z }); }, end() { G.dispose(); Date.now = S0; } };
}
test('while the race is on, the name of the part is one of the things that stay away', () => {
  const L = land(), css = head.kids.map(k => k.textContent).join('\n'), rule = css.match(/([^{}]*)\{opacity:0!important\}/); assert.ok(rule); assert.ok(rule[1].split(',').includes('.is-racing .sky-place'), rule[1]); L.end();
});
test('alone: away from the first beat until the card is gone, and then back', () => {
  const L = land(); L.run(0.2); assert.ok(!L.away()); L.G.run.press(); L.run(0.1); assert.ok(L.away()); L.run(COUNT + 2); assert.equal(L.G.run.phase, 'run'); assert.ok(L.away()); L.up(); L.run(0.2); assert.equal(L.G.run.phase, 'done'); assert.ok(L.away(), 'the castle is said now'); L.run(12); assert.ok(!L.away()); L.end();
});
test('with a friend: also when he stops, at the gate, and as long as the list is there', () => {
  const L = land(), ears = [], runs = [], id = 'abcdefgh', bo = { id: 'bo00', name: 'Bo' }; L.G.join({ send: () => true, hear: f => { runs.push(f); return () => {}; } }); L.G.games.join({ me: 'an00', list: () => [bo], who: () => null, send: () => true, hear: f => { ears.push(f); return () => {}; } });
  const word = m => { for (const f of [...ears]) f(bo, m); }; word({ k: 'ask', id, to: 'an00', g: 'climb', v: 0 }); L.run(0.2); assert.ok(!L.away(), 'only asked'); L.G.mates.room.yes({ id, from: bo.id, name: bo.name, g: 'climb', v: 0, till: Date.now() + 9000 }); word({ k: 'go', id, g: 'climb', v: 0, seed: 1, ids: ['bo00', 'an00'], at: Date.now() + 2600 });
  L.run(4); assert.equal(L.G.run.phase, 'run'); for (const f of runs) f(bo, { stop: 1, id }); L.run(0.2); assert.match(L.said.join(), /Bo stopped\. You can climb on/); assert.ok(L.away()); L.up(); L.run(20); assert.equal(L.G.run.phase, 'done'); assert.ok(L.G.mates.open); assert.ok(L.away(), 'the list stands there'); L.G.run.stop(); L.end();
});

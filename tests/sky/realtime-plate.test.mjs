// The bar at the top of a fight: name and life always belong to the same animal, also when the first of a group has fallen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHud } from '../../web/sky/combat/interface.js';
import { createCombat } from '../../web/sky/combat/rules.js';

test('the next animal takes the place of the fallen one with its own name and level', t => {
  const plates = new Map(), node = () => { const kids = new Map(); return { style: { setProperty() {}, removeProperty() {} }, dataset: {}, firstChild: { style: {} }, lastChild: { style: {}, firstChild: { style: {} }, lastChild: { style: {} } }, children: [{ style: {} }, { style: {} }], textContent: '',
    classList: { toggle() {}, remove() {}, add() {}, contains: () => false }, querySelector(s) { if (!kids.has(s)) kids.set(s, node()); if (/rt-enemy/.test(s)) plates.set(s, kids.get(s)); return kids.get(s); }, querySelectorAll: () => [],
    setAttribute() {}, getAttribute: () => '', addEventListener() {}, removeEventListener() {}, insertAdjacentHTML() {}, append() {}, remove() {}, getContext: () => null, getBoundingClientRect: () => ({ left: 0, top: 0 }) }; };
  const doc = globalThis.document, resize = globalThis.ResizeObserver; t.after(() => { globalThis.document = doc; globalThis.ResizeObserver = resize; });
  globalThis.document = { createElement: node, createElementNS: node }; globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  const root = Object.assign(node(), { clientWidth: 390, clientHeight: 844 }), tr = Object.assign(k => k, { lang: 'nl', of: n => n?.nl ?? n?.[0] ?? '' });
  const hud = createHud({ root, w: { camera: new T.PerspectiveCamera() }, word: nl => nl, t: tr, name: 'Lan', store: { state: {} }, save: { look: {} }, settings: {} });
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, companions: [], stats: { skills: [1, 7, 6, 8] }, floor: () => 0,
    enemies: [{ id: 'a', species: 'porsela', level: 2, x: 0, y: 0, z: 2, max: 500 }, { id: 'b', species: 'mosso', level: 3, x: 1, y: 0, z: 3, max: 500 }] });
  hud.begin(F, { wild: true }); const title = () => [...plates.values()][0].querySelector('strong').textContent;
  assert.match(title(), /Porsela.*2/); hud.update(F, []); assert.match(title(), /Porsela.*2/);
  F.primary = F.enemies[1]; hud.update(F, []); assert.match(title(), /Mosso.*3/); hud.dispose();
});

test('upright, a line of news stands beside the button of what you can do here (measured at 360 and 390 px wide)', () => {
  const css = readFileSync(new URL('../../web/sky/combat/diamond.css', import.meta.url), 'utf8'), m = css.match(/\.has-act \.sky-say \{ left:(\d+)%; max-width:(\d+)%/);
  for (const w of [360, 390]) assert.ok(w * (+m[1] + m[2] / 2) / 100 + 16 < w - 12 - 107, `${w} px: the widest line ends before the button of 107 px`);
});

test('one line of help at a time: while you aim a spell, the hint makes room', () => {
  const css = readFileSync(new URL('../../web/sky/combat/diamond.css', import.meta.url), 'utf8');
  assert.ok(css.indexOf('.rt-aiming .rt-hint { opacity:0 }') > css.indexOf('.rt-hint.on { opacity:1 }')); // the later one wins, both weigh the same
});

test('the sword stays beside "Aaien" when a giant that bowed is in reach: only a button with nothing to strike hides it', () => {
  const code = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8');
  assert.match(code, /const near = [^;]*lair\?\.hand\(\)[^;]*;\s*hud\.explore\([^;]*!cursor && !near && root\.classList\.contains\('has-act'\)\)/);
});

// The skill page and the two skills that Pale Vesper gives: the closed row says how, a waiting choice has a button, an own one has its film.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkills } from '../../web/sky/echo/skills.js';
import { heroOf, changeHero } from '../../web/sky/echo/rules/hero.js';
import { WORDS, say } from '../../web/sky/echo/words_you.js';

function make({ zh = false, ...set } = {}) {
  const h = Object.assign(structuredClone(heroOf({})), { level: 60, v: 2 }, set), did = [], G = { ready: true, playing: null, rankNow: 0, show() { return true; }, stop() {}, warm() {}, shine() {}, again() {} };
  const ctx = { t: Object.assign(k => k, { of: q => (Array.isArray(q) ? q[zh ? 1 : 0] : q) }), zh, icon: () => '<svg></svg>', audio: { play() {} }, say: (k, o) => { assert.ok(WORDS[k]?.[1], k); return say(zh, k, o); }, hero: () => h, stage: G, again() {}, figure() {}, go() {}, hooks: { film: id => did.push(['film', id]), prize: () => did.push(['prize']) },
    async send(a) { const n = structuredClone(h); try { changeHero(n, a); } catch { return false; } Object.assign(h, n); return true; } };
  return { P: createSkills(ctx), h, did };
}
const text = s => s.replace(/<svg.*?<\/svg>/gs, '').replace(/(style|d)="[^"]*"/g, '');
const HOW = ['Defeat Pale Vesper at the top of the Demon Castle', '击败魔王城顶层的白面祭司'];
test('closed: the row and the page say who to beat, at every level, and there is nothing to press', () => {
  for (const zh of [false, true]) for (const level of [1, 47, 60]) for (const id of [64, 65]) { const { P, did } = make({ zh, level }); P.open({ skill: id }); const s = P.html(); assert.ok(s.includes(HOW[+zh]), `${id} ${zh} ${level}`); assert.doesNotMatch(s, /data-do="(film|prize|put|learn)"/); assert.doesNotMatch(text(s), /level 61|61 ?级/i); P.tap({ do: 'back' }); const row = P.html(); assert.doesNotMatch(text(row), /level 61|61 ?级/i); assert.deepEqual(did, []); }
});
test('a choice waits: one button that opens it', () => {
  const { P, did } = make({ bosses: { vesper: 1 } }); P.open({ skill: 64 }); assert.match(P.html(), /data-do="prize"/); P.tap({ do: 'prize' }); assert.deepEqual(did, [['prize']]);
  const Q = make({ bosses: { vesper: 1 }, won: [64] }); Q.P.open({ skill: 65 }); assert.doesNotMatch(Q.P.html(), /data-do="prize"/); assert.ok(Q.P.html().includes(HOW[0]));
});
test('yours: its film to see again, and it can go on your bar; no other skill has a film', () => {
  const { P, did } = make({ bosses: { vesper: 1 }, won: [65] }); P.open({ skill: 65 }); assert.match(P.html(), /data-do="film"/); assert.match(P.html(), /data-do="put"/); did.length = 0; P.tap({ do: 'film' }); assert.equal(did.filter(d => d[1] === 65).length, 1);
  for (const id of [64, 1, 16, 47]) { P.open({ skill: id }); assert.doesNotMatch(P.html(), /data-do="film"/, String(id)); }
});

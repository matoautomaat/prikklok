// With all three saved the film plays against anybody (rt_full.js), so also with a small animal as its star. The films that cut their star into pieces were made for giants: every body in the game has to survive the knife.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts } from '../../web/sky/echo/beasts.js'; import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { cutLord, createPieces } from '../../web/sky/combat/finale_pieces.js'; import { plan, cut, skin } from '../../web/sky/combat/finale_57_gore.js';
const dir = new URL('../../web/sky/assets/beasts/', import.meta.url), IDS = SPECIES.map(q => q.id).filter(id => fs.existsSync(new URL(id + '.pack', dir)));
globalThis.fetch = async u => new Response(fs.readFileSync(new URL(String(u.url || u).split('/').pop().split('?')[0], dir)));
globalThis.createImageBitmap ||= async () => ({ width: 1, height: 1, close() {} });
const look = { toon: () => { const m = new T.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look);

test('every animal, young and grown, can be the star of a film that takes it apart', async () => {
  assert.ok(IDS.length >= 20, `only ${IDS.length} found`); const bad = [];
  for (const id of IDS) for (const stage of [0, 1]) {
    await beasts.load(id); const B = beasts.make(id, stage), scene = new T.Scene(), tell = (what, f) => { try { const why = f(); if (why) bad.push(`${id} ${stage} ${what}: ${why}`); } catch (e) { bad.push(`${id} ${stage} ${what}: ${e.message}`); } }; scene.add(B.root); B.scale(1.4 / B.h); B.place(0, 0, 0, 0); B.tick(1 / 30, true, false); B.root.updateMatrixWorld(true);
    tell('57', () => { const G = cut(plan(B.body, 1), 1, skin(1, null)); const n = new Set(Object.values(G.parts).map(q => q.o)).size; if (!G.parts.front) return 'no front'; if (n !== Object.keys(G.parts).length) return 'one piece under two names'; if (!G.parts.front.at.toArray().every(Number.isFinite)) return 'nowhere'; });
    tell('lord', () => { const G = cutLord(B.body, 1); const no = ['front', 'back', 'head'].filter(k => !G.parts[k]); G.dispose(); if (no.length) return 'no ' + no; });
    tell('pieces', () => { const S = { t: 0, low: true, w: { scene, tier: 'low', look }, foe: { e: { id }, p: new T.Vector3(), tall: 1.4 }, kit: { beast: () => B }, ground: () => 0 }, P = createPieces(S, { seed: 5 }); P.cut(); for (let i = 1; i < 60; i++) { S.t = i / 30; P.step(S.t, 1 / 30); } const n = P.list.length; P.dispose(); if (!n) return 'no pieces'; });
    beasts.free(B);
  }
  assert.deepEqual(bad, []);
});

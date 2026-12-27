// The owner, 27-12: no more stars to find. No star piece in any land, no falling star, no words, counters or icons about them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { makeCourse as isles } from '../../web/sky/places/isles.js';
import { texts } from '../../web/sky/texts.js';
import { STUFF } from '../../web/sky/echo/bag.js';
import { page } from '../../web/sky/echo/pals.js';
import { foodPage } from '../../web/sky/echo/food.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const SKY = new URL('../../web/sky/', import.meta.url), read = f => readFileSync(new URL(f, SKY), 'utf8');
test('no land has a star piece or a falling star, and the numbers of the other finds are what they were', async () => {
  const ids = new Set(); for (const k of LANDS) { const C = k === 'isles' ? isles({}) : (await openPlace(placeOf(k))).makeCourse({}); assert.ok(C.finds, k); for (const f of C.finds) { assert.ok(['crystal', 'chest', 'dish', 'feast'].includes(f.kind), `${k} ${f.id} ${f.kind}`) /* no loose dumplings either: food is hidden, or earned */; ids.add(f.id); } assert.ok(!(C.wonders || []).some(w => w.kind === 'star'), k); }
  for (const id of ['f_meadow10', 'f_grove7', 'f_falls7', 'f_crags8', 'f_ember7', 'f_moon1', 'cs_f_castle4', 'cs_f_castle10', 'cs_f_castle15', 'cs_f_castle16', 'pk_f_peak3', 'pk_f_peak10', 'pk_f_peak13', 'bw_f2', 'bw_f6', 'bw_f11', 'sk_f2']) assert.ok(!ids.has(id), id + ' is never given to something else: who took it once has it in the saved game');
  for (const id of ['f_meadow11', 'f_meadow12', 'pk_f_peak14', 'bw_f3', 'bw_f12', 'sk_f3']) assert.ok(ids.has(id), id);
});
test('nothing on the screen tells about them', () => {
  for (const l of ['en', 'nl', 'zh']) { const t = texts(l); for (const k of ['shards', 'growNeed', 'do.star', 'star.turtle', 'star.wok', 'star.dragon']) assert.ok(!t.has(k), k); }
  for (const f of ['ui.js', 'main.js', 'texts.js', ...readdirSync(new URL('echo/', SKY)).filter(f => /^(bag|pals|book|book_dex|guide|ask|stone|lights|night|store|words_you)\.js$/.test(f)).map(f => 'echo/' + f)]) assert.ok(!/bag\.shards|\bshards\b|icon\('shard'\)|星片|碎片|f_shard/.test(read(f)), f);
  assert.ok(!STUFF.some(k => k.startsWith('f_')));
  const t = Object.assign(k => k, { lang: 'en', of: l => l[0] }); for (const s of SPECIES.slice(0, 6)) { const q = page({ id: 'a', species: s.id, level: s.grows.level, stage: 0, xp: 0 }, { team: { walk: ['a'] }, favs: [], bag: { shards: {} } }, t), c = { id: 'a', species: s.id, level: s.grows.level, stage: 0, xp: 0 }, f = foodPage(c, { creatures: [c], bag: { shards: {}, dumplings: 2 } }, t, { here: 'isles' }); assert.match(f, /Ready to grow up/); assert.ok(!/shard|star piece/i.test(q.next + q.skill + f), s.id); }
});

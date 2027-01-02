// The files of the nineteen spells: every id, a body movement, a picture and sounds that can be worked out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OWN } from '../../web/sky/combat/view_spells.js';
import { HEARD } from '../../web/sky/combat/sound_spells.js';
import one from '../../web/sky/combat/view_spell_1.js';
import two from '../../web/sky/combat/view_spell_2.js';
import four from '../../web/sky/combat/view_spell_4.js';
import three from '../../web/sky/combat/view_spell_3.js';
import s1 from '../../web/sky/combat/sound_spell_1.js';
import s2 from '../../web/sky/combat/sound_spell_2.js';
import s3 from '../../web/sky/combat/sound_spell_3.js';
import great from '../../web/sky/combat/view_more_great.js';
import five from '../../web/sky/combat/view_more_five.js';
import long from '../../web/sky/combat/view_more_long.js';
import s5 from '../../web/sky/combat/sound_more_five.js';
import s4 from '../../web/sky/combat/sound_spell_4.js';
import air from '../../web/sky/combat/view_more_air.js';
import first from '../../web/sky/combat/view_more_first.js';
import heart from '../../web/sky/combat/view_bear_heart.js';
import ride from '../../web/sky/combat/view_cloud_ride.js';
import s7 from '../../web/sky/combat/sound_more_air.js';
import mirror from '../../web/sky/combat/view_more_mirror.js';
import sky from '../../web/sky/combat/view_more_sky.js';
import s10 from '../../web/sky/combat/sound_more_sky.js';
import s9 from '../../web/sky/combat/sound_more_mirror.js';
import s6 from '../../web/sky/combat/sound_more_great.js';
import thunder from '../../web/sky/combat/view_more_thunder.js';
import river from '../../web/sky/combat/view_river.js';
import s8 from '../../web/sky/combat/sound_river.js';
import courier from '../../web/sky/combat/view_more_courier.js';
import hotlines from '../../web/sky/combat/view_more_hotlines.js';
import palms from '../../web/sky/combat/view_more_palms.js';
import starless from '../../web/sky/combat/view_more_starless.js';
import altar from '../../web/sky/combat/view_altar.js';
import s14 from '../../web/sky/combat/sound_more_starless.js';
import s13 from '../../web/sky/combat/sound_more_palms.js';
import s12 from '../../web/sky/combat/sound_more_hotlines.js';
import s11 from '../../web/sky/combat/sound_more_courier.js';
import firedragon from '../../web/sky/combat/view_firedragon.js';
import gale from '../../web/sky/combat/view_gale.js';
import s15 from '../../web/sky/combat/sound_more_firedragon.js';
import hound from '../../web/sky/combat/view_more_hound.js';
import { POSE, LASTING } from '../../web/sky/combat/spell_pose.js';

const LIST = [1, 8, 9, 15, 16, 19, 20, 21, 23, 25, 28, 29, 33, 37, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 64, 65, 66, 67];
test('each of the spells has a picture (some a second one), a sound and a movement of the body', () => {
  assert.deepEqual([...new Set([one, two, three, four, great, five, long, air, first, heart, ride, river, mirror, sky, hound, thunder, courier, hotlines, palms, starless, altar, firedragon, gale].flatMap(s => s.ids))].sort((a, b) => a - b), LIST);
  assert.equal(OWN.size, LIST.length);
  const bare = []; for (const id of LIST) { assert.ok(HEARD.has(id) || id === 1, 'sound ' + id); if (!POSE[id]) bare.push(id); }
  assert.ok(bare.length <= LASTING.length, 'no movement: ' + bare);
});
for (const [name, set] of Object.entries({ one: s1, two: s2, three: s3, four: s4, five: s5, great: s6, air: s7, river: s8, mirror: s9, sky: s10, courier: s11, hotlines: s12, palms: s13, starless: s14, firedragon: s15 })) test('the sounds of file ' + name + ' are whole, short enough and not too loud', () => {
  for (const id in set.make) for (const key in set.make[id]) {
    const d = set.make[id][key](); let top = 0, sum = 0; for (const v of d) { assert.ok(Number.isFinite(v), id + ' ' + key); top = Math.max(top, Math.abs(v)); sum += v; }
    assert.ok(top > .05 && top <= 1, `${id} ${key} peak ${top}`); assert.ok(d.length < 32000 * 6, `${id} ${key} ${d.length / 32000} s`); assert.ok(Math.abs(sum / d.length) < .05, `${id} ${key} leans ${sum / d.length}`);
  }
});

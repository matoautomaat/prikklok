// How long one visit takes from the tap to the end, in the game's own time, for every animal, young and grown, every temper, from near and from far, when your thumb is off the glass.
//   node tests/sky/tools/pet-time.mjs [id,id]
import { rig, run } from '../touch.test.mjs';
import { SPECIES } from '../../../web/sky/echo/rules/species.js';
const only = process.argv[2]?.split(','), s = await rig('lan'), all = [];
for (const q of SPECIES.filter(q => !only || only.includes(q.id))) for (const stage of [0, 1]) for (const [temper, from] of [['calm', 1.4], ['shy', 3], ['brave', 3], ['proud', 2.2]]) { const r = await run(s, q.id, stage, { temper, from, deep: false, every: 99 }); all.push([r.phases[''], q.id, stage, temper, from, JSON.stringify(r.phases)]); }
all.sort((a, b) => b[0] - a[0]); const t = all.map(q => q[0]); console.log('most', t[0], 'middle', t[t.length >> 1], 'least', t.at(-1), 'over 4 s:', t.filter(v => v > 4).length, 'of', t.length); for (const q of all.slice(0, 12)) console.log(...q); process.exit(0);

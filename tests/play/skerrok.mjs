// The fight with Skerrok on the big Ebbstone Coast, played with a thumb to its end: node tests/play/skerrok.mjs <game address> <pictures> root=<checkout the service runs from> [the same options as snow_play.mjs]
import path from 'node:path'; import * as G from './snow_play.mjs';
const { O, see, go, carry, S, api, wait } = G, root = path.resolve(O.root); await G.strong(root); console.log('open', await G.open('skerry'));
await carry(142, -177, 1.57); await see('stones'); const way = []; for (const [x, z] of [[158, -186], [166, -183]]) way.push(await go(x, z, 2.5, { most: 60 })); await see('before_him');
const r = await G.fight(1700, 'skerrok'); await see('end'); await wait(6000); await see('after'); const s = await api('/state?me=' + O.me), log = (await api('/log')).filter(q => q.who === O.me && /hunt/.test(q.action));
console.log(JSON.stringify({ way: way.map(q => [q.ok, q.why, q.s]), ...r, giants: s.giants, hunts: log.slice(-3) })); await G.close(); process.exit(r.last?.r === 'won' || log.some(q => q.won) ? 0 : 1);

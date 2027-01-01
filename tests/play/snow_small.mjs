// Saves from the small Ebbstone Coast opened on the great one, in the real page: node tests/play/snow_small.mjs <game address> <pictures> [the same options as snow_play.mjs]
// Each: what the quest had, and where the player stood. He must stand on firm ground at the same place of the new coast, with everything he had, and the service must pay nothing again.
import * as G from './snow_play.mjs'; const { O, see, api, me, wait, open } = G, BASE = process.argv[2], DAY = 86_400_000, bad = [];
const T = async () => (await api('/now')).now, old = q => ({ n: 0, key: 0, e: 0, b: 0, el: 0, bl: 0, ea: 0, ba: 0, t0: 0, until: 0, base: 0, ...q });
const CASES = {
  key: async () => [old({ key: 1 }), [0, 40]], girl: async () => [old({ e: 1, el: 300, ea: await T(), t0: await T() }), [-52.2, -18.5]], snowman: async () => [old({ key: 1, b: 1, bl: 300, ba: await T(), t0: await T() }), [-60, 55]],
  both: async () => [old({ e: 2, b: 2, t0: await T() - 300000 }), [-58.5, -22]], palace: async () => [old({ n: 1, e: 2, b: 2, t0: await T() - 900000, until: await T() + DAY / 2, base: await T() - DAY / 2 }), [-54, -22]], hall: async () => [old({ n: 1, e: 2, b: 2, t0: await T() - 900000, until: await T() + DAY / 2, base: await T() - DAY / 2 }), [-54, -43, 4.2]],
};
for (const [name, make] of Object.entries(CASES)) {
  if (O.steps && !O.steps.split(',').includes(name)) continue; O.me = 'old_' + name; await open('skerry'); const [snow, [x, z, y = 0]] = await make(); await api('/state?me=' + O.me, { tales: { snow } }); const crystals = (await api('/state?me=' + O.me)).crystals;
  await G.page.goto(BASE + '/now'); const key = await G.page.evaluate(([id, at]) => { const k = 'sky.save.' + id, s = JSON.parse(localStorage.getItem(k) || 'null'); if (!s) return Object.keys(localStorage).join(); s.at = at; localStorage.setItem(k, JSON.stringify(s)); return null; }, [O.me, { place: 'skerry', x, y, z, yaw: Math.PI }]); if (key) { bad.push(name + ': no save, only ' + key); continue; }
  await open('skerry'); await wait(5000); const m = await me(), s = await api('/state?me=' + O.me), n = s.tales.snow, by = [m.x - x, m.z - z].map(v => +v.toFixed(1)); await see(name);
  const lost = Object.entries(snow).filter(([k, v]) => ['n', 'key', 'e', 'b', 'until', 'base'].includes(k) && n[k] < v).map(q => q[0]); if (lost.length) bad.push(`${name}: lost ${lost}`); if (s.crystals !== crystals) bad.push(name + ': paid'); if (!m.ground || m.y < -1.2) bad.push(`${name}: stands at ${m.y.toFixed(1)}`);
  console.log(name, JSON.stringify({ at: [m.x, m.y, m.z].map(v => +v.toFixed(1)), by, ground: m.ground, snow: n }));
}
console.log(bad.length ? 'NO ' + bad.join(' | ') : 'OK'); await G.close(); process.exit(bad.length ? 1 : 0);

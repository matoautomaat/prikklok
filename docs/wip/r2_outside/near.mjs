import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return n(s, c); } export async function load(u, c, n) { return u.includes('three-wok') ? { format: 'module', shortCircuit: true, source: 'export default {}' } : n(u, c); }`));
const { SOLIDS } = await import('/home/user/prikklok-r2/web/sky/echo/resto_garden.js');
const [x, z, r] = process.argv.slice(2).map(Number);
for (const o of SOLIDS) { const R = o.r || Math.hypot(o.hx, o.hz); const d = Math.hypot(o.x - x, o.z - z) - R; if (d < r) console.log(JSON.stringify(o), d.toFixed(2)); }

import { make } from './sim.mjs'; const C = await make(), W = C.way, l = await import('/home/user/prikklok-r2/web/sky/places/life.js'), g = await import('/home/user/prikklok-r2/web/sky/echo/resto_garden.js'); const Y = l.YARD, S = (g.SOLIDS || []);
console.log('solids', S.length, JSON.stringify(S[0]));
for (const k of ['lamps', 'drums', 'gates', 'heaps', 'tortoise', 'hares']) for (const p of Y[k]) if (!W.free(p[0], p[1])) console.log('not free', k, JSON.stringify(p)); process.exit(0);

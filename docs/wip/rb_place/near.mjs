import { solidsOf } from '/home/user/prikklok/web/sky/echo/resto_solids.js'; import { readFileSync } from 'node:fs';
const src = readFileSync('/home/user/prikklok/web/sky/echo/resto_garden.js','utf8'); const i = src.indexOf('export const SOLIDS'); 
const yard = await import('/home/user/prikklok/web/sky/places/resto_yard.js'), plan = await import('/home/user/prikklok/web/sky/places/resto_plan.js');
console.log(src.slice(i, i+2600));

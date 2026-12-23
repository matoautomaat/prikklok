import { register } from 'node:module'; register('./hook.mjs', import.meta.url);
globalThis.self ??= globalThis; const W = 'file:///home/user/prikklok-r2/web/sky/';
const THREE = await import(W + '../vendor/three-0.188.0/three-wok.min.js'), plan = await import(W + 'places/resto_plan.js'), yard = await import(W + 'places/resto_yard.js'), { createCrowd } = await import(W + 'echo/crowd.js');
let kitchen = null; try { const k = await import(W + 'echo/resto_kitchen.js'); kitchen = { solids: k.SOLIDS, stations: plan.KITCHEN.stations }; } catch (e) { console.log('no kitchen', e.message); }
const look = { tier: 'medium', toon: () => new THREE.MeshBasicMaterial(), outline: null, glsl: { uniforms: {}, pars: '', end: '' }, shades: { add() {} }, U: {} };
export const make = () => createCrowd({ look, at: { ...plan.AT }, seats: plan.SEATS, plan, yard, kitchen, food() {} });
export { THREE, plan, yard };

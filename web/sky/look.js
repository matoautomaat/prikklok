// CLOUD GARDEN: the look. Light, sky, clouds, fog, the painted (cel) shading of
// every surface, the picture effects and the quality tiers.
//
// For the other files:
//   U.sunDir  points TO the sun (world), U.wind = (x, z direction, strength 0..1.5), U.me = the player.
//   toon({ kind, map, color, ... }) gives the material; outline(mesh, 1) hangs a line on a mesh.
//   mood(k) turns to light k, mood(k, a) stands between k - 1 and k, mood(k, 1, true) at once. lamps(list) = lanterns that
//   The open world (ECHO ISLES) has its own light: places(C) says where which area is, then the light follows from where you
//   walk, from the hour and from the weather. time(sky, at once) = what rules/clock.js says, now and then; it runs on by itself.
//   tint(name | null, share) lays one light over it (a battle, a memory). air = what is in the air now, 0..1 (see AIR).
//   press(x, y, z, r) in every picture for whoever walks in the grass or wades: grass bends for them, water ripples.
//   part(list) = groups far away that stay in sight: the drifting clouds bow down under them (the far turtles, echo/travel.js).
//   shine, rays(list) = places for shafts of light ({ x, y, z, w, h }), else they stand here and there by themselves.
//   ready = the painted sky is there; before that it is only air and light. compile() = all programs, before the first picture.
//   Dark: U.dark 0..1 = how dark it is here and now (the hour, the isle of the moon), U.eve 0..1 = the lamps count. lamps(list) and glows(list) = what gives
//   light: { x, y, z, power, lit, r, color }; torch(x, y, z, power) = the lantern in your hand. All of it is one small map and one lamp in the shader, no real lights.
//   Own shaders: put `glsl.pars` in the fragment shader, spread `glsl.uniforms` in the uniforms, end with
//   gl_FragColor.rgb = skFog(gl_FragColor.rgb, worldPosition); + glsl.end  - then the fog and the colours fit.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { bytes, picture as fetchPicture, once, sheet, squeeze } from './fetch.js';
import { createStars, moonSun, RIVER } from './stars.js';

const { Color, Vector2, Vector3, Vector4 } = THREE, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
let added = 0; { const O = THREE.Object3D.prototype, add = O.add; O.add = function (...l) { added++; return add.apply(this, l); }; } // counts whatever is put anywhere in a world: meet() below
const mod = (a, b) => ((a % b) + b) % b, dice = a => () => (a = (a * 16807) % 2147483647) / 2147483647; // the same row of chances every time
const here = p => new URL(p, import.meta.url).href, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;

// dpr: most pixels per point; view: metres with detail, draw: metres with simple shapes; shadow: size of the shadow
// picture, box: half the size of the square it covers; decor, fx: how much of the small things
export const TIERS = {
  high: { name: 'high', dpr: 2, shadow: 2048, box: 30, soft: 2.1, msaa: 4, post: true, rays: 2, outline: true, view: 120, draw: 260, decor: 1, fx: 1, sea: 1 },
  medium: { name: 'medium', dpr: 2.1, shadow: 1024, box: 21, soft: 1.5, msaa: 0, post: false, rays: 1, outline: true, view: 78, draw: 180, decor: 0.75, fx: 0.7, sea: 0.7 },
  low: { name: 'low', dpr: 1.6, shadow: 0, box: 0, soft: 0, msaa: 0, post: false, rays: 0, outline: false, view: 50, draw: 110, decor: 0.45, fx: 0.4, sea: 0.45 },
};

// ------------------------------------------------------------------ models
const packs = new Map();
// 'garden' or a path ending in .pack (a gzipped GLB); every file is fetched once
export function loadPack(name) {
  const url = /[/.]/.test(name) ? here(name) : here(`./assets/${name}.pack`);
  if (!packs.has(url)) packs.set(url, (async () => {
    let b = new Uint8Array(await bytes(url));
    if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(b);
    // The usual case is a complete decompressed buffer. Avoid copying
    // every model a second time on the way into the parser.
    const data = b.byteLength === b.buffer.byteLength ? b.buffer : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    return new THREE.GLTFLoader().parseAsync(data, '');
  })().catch(e => { packs.delete(url); throw e; }));
  return packs.get(url);
}
export const forgetPacks = keep => { for (const u of [...packs.keys()]) if (!keep?.test(u)) packs.delete(u); }; // what was needed is made: the files themselves leave the memory. Who asks again gets them from the browser's own shelf

// ------------------------------------------------------------------ the six kinds of light
// az: where the sun is, degrees from the way (-z) to the right; el: how high its disc, li: how high the light that
// makes the shadows (never too flat). The rest are colours as you see them.
const MOODS = [
  { az: -62, el: 27, li: 36, sun: '#FFE9C4', pow: 1.16, shade: '#8C9BE0', deep: 0.70, up: '#A9C8FF', down: '#B9C78E', rim: '#FFF3D6', top: '#2C78D2', mid: '#74BBEE', low: '#FBE6CC', fog: '#CFE3F2', glow: '#FFE2B0', near: 40, far: 620, cl: '#FFFAEE', cm: '#D3E2F6', cs: '#8FA6DA', ce: '#FFE7BE', sl: '#FDF6EE', ss: '#A9BEE6', rays: 0.9, stars: 0, expo: 1 },
  { az: 58, el: 46, li: 46, sun: '#FFF3DA', pow: 1.18, shade: '#8797DE', deep: 0.70, up: '#A4CBFF', down: '#A9C98C', rim: '#FFF8E4', top: '#1F6FD0', mid: '#5FB2F0', low: '#D8EDF6', fog: '#C4DFF4', glow: '#FFF0CF', near: 45, far: 680, cl: '#FFFFFA', cm: '#CFE1F8', cs: '#8AA4DE', ce: '#FFF3D8', sl: '#FFFFFF', ss: '#A6C0EC', rays: 0.55, stars: 0, expo: 1 },
  { az: 48, el: 62, li: 58, sun: '#FFF8E8', pow: 1.22, shade: '#7F92DE', deep: 0.68, up: '#9CCBFF', down: '#B7C98A', rim: '#FFFFFF', top: '#1561C6', mid: '#46A2EE', low: '#C6E8F6', fog: '#B8DBF6', glow: '#FFFBEA', near: 50, far: 740, cl: '#FFFFFF', cm: '#CBE1FB', cs: '#7F9FE0', ce: '#FFFFFF', sl: '#FFFFFF', ss: '#9DBCEE', rays: 0.35, stars: 0, expo: 1 },
  { az: 38, el: 7, li: 30, sun: '#FBD3BE', pow: 0.98, shade: '#7F7CD6', deep: 0.66, up: '#7F86E6', down: '#B47A8E', rim: '#FFC08A', top: '#20275F', mid: '#6A5CA8', low: '#FFA97C', fog: '#8E7FB8', glow: '#FFB27E', near: 30, far: 520, cl: '#FFB79A', cm: '#9C7FBE', cs: '#474C92', ce: '#FFD9A0', sl: '#E7A2B0', ss: '#5F5FA8', rays: 0.6, stars: 0.9, expo: 1 },
  { az: -40, el: 38, li: 42, sun: '#F4F0DA', pow: 1.02, shade: '#8094C2', deep: 0.64, up: '#93B4D8', down: '#7FA39A', rim: '#E9FBF6', top: '#3E5C86', mid: '#7C9CB8', low: '#DCE2D2', fog: '#A9BDCB', glow: '#F6F0CC', near: 26, far: 480, cl: '#F6F1E0', cm: '#A5B4CC', cs: '#56648F', ce: '#FFF6D2', sl: '#E4E8E6', ss: '#7588AE', rays: 1.25, stars: 0, expo: 1 },
  { az: 30, el: 15, li: 32, sun: '#FFDCA0', pow: 1.2, shade: '#A692DC', deep: 0.70, up: '#B9A6EE', down: '#D8B27A', rim: '#FFE7A8', top: '#6C6CC0', mid: '#C79ACB', low: '#FFE0A6', fog: '#E3BDB8', glow: '#FFE3A0', near: 36, far: 600, cl: '#FFE9A0', cm: '#E3AFC0', cs: '#9A7FC0', ce: '#FFF4C8', sl: '#FFE4B0', ss: '#B796C8', rays: 1.1, stars: 0.12, expo: 1.02 },
];
// The lights of the open world. Of the areas (as in the drawings docs/echo-isles/places): by name, C.areas[].mood ...
export const MORNING = [-76, 19, 12.5]; // where the sun of the awake garden stands, az, el and how high its disc is: low over the pond as in the painted film (echo/awake/ lays its shadows by it)
const AREA = {
  morning: { sun: '#FFE4B8', pow: 1.17, shade: '#9A9BD6', deep: 0.70, up: '#C4CDF2', down: '#C9BE8A', rim: '#FFF1CE', top: '#4F9AD8', mid: '#A5D2EA', low: '#FFE8C2', fog: '#E6DFD6', glow: '#FFE0A8', near: 40, far: 600, cl: '#FFF8E6', cm: '#ECDCD8', cs: '#AE9FCB', ce: '#FFE8BC', sl: '#FFF4E0', ss: '#CDBDD6', rays: 0.9 },
  clear: { sun: '#FFF3DA', pow: 1.18, shade: '#8797DE', deep: 0.70, up: '#A4CBFF', down: '#A9C98C', rim: '#FFF8E4', top: '#2273D2', mid: '#62B2F0', low: '#D8EDF6', fog: '#C4DFF4', glow: '#FFF0CF', near: 45, far: 680, cl: '#FFFFFA', cm: '#E2DFF0', cs: '#99A2D8', ce: '#FFF3D8', sl: '#FFFFFF', ss: '#B4C0EA', rays: 0.55 },
  dusk: { sun: '#E9C6F2', pow: 0.84, shade: '#6078C2', deep: 0.66, up: '#6F9ADC', down: '#4E8278', rim: '#BFF0F2', top: '#3B3A84', mid: '#8069BC', low: '#CDAAE0', fog: '#7F7ABC', glow: '#DDB6F4', near: 12, far: 250, cl: '#E3C4EE', cm: '#9C88CC', cs: '#4F4E9C', ce: '#F4D4F4', sl: '#BFA6DA', ss: '#6562AC', rays: 1.35, stars: 0, lamp: 1.15, disc: 0.2, dark: 0.22 },
  mist: { sun: '#FFF5DC', pow: 1.14, shade: '#8FA8D2', deep: 0.70, up: '#B2D6EE', down: '#A8C98E', rim: '#FFFCEC', top: '#5F9DC4', mid: '#A6CFDC', low: '#EDF3E4', fog: '#CBE0E0', glow: '#FFF2CE', near: 22, far: 380, cl: '#FDF8E8', cm: '#D0DEE2', cs: '#92A9C6', ce: '#FFF6D8', sl: '#F9F6EA', ss: '#ACC2D4', rays: 1.3 },
  golden: { sun: '#FFD48A', pow: 1.22, shade: '#B084B4', deep: 0.72, up: '#EFAE92', down: '#DE9C58', rim: '#FFE09C', top: '#D88874', mid: '#F4B07A', low: '#FFE198', fog: '#F0BC8E', glow: '#FFDC90', near: 32, far: 560, cl: '#FFE8AE', cm: '#F0B48C', cs: '#B47C8C', ce: '#FFF0B8', sl: '#FFDCA4', ss: '#DC9C84', rays: 1.05, lamp: 0.5 },
  windy: { sun: '#FBF7EA', pow: 1.16, shade: '#8A9CD0', deep: 0.70, up: '#AFCEF0', down: '#A3AFA6', rim: '#FFFFFF', top: '#2A72BA', mid: '#78B2DC', low: '#DEEAEE', fog: '#BCD0E0', glow: '#FFF9E8', near: 52, far: 780, cl: '#FFFFFF', cm: '#D4DEEA', cs: '#8EA0C0', ce: '#FFFFFF', sl: '#FBFCFD', ss: '#AEC0D8', rays: 0.5, wind: 1.35 },
  moon: { sun: '#A6BDF2', pow: 0.40, shade: '#222F60', deep: 0.66, up: '#2F4380', down: '#1C2A38', rim: '#A9C2FA', top: '#03071A', mid: '#0B1838', low: '#243C6C', fog: '#14224A', glow: '#4C6498', near: 24, far: 430, cl: '#4A5C8A', cm: '#22305A', cs: '#0D1532', ce: '#8CA4D8', sl: '#46609A', ss: '#14224A', rays: 0.4, stars: 1, moon: 1, lamp: 1.2, disc: 0, wind: 0.6, dark: 1 },
  // the lands on the other turtles: high and clear, always dusk with a green mist, and the evening of a fair
  high: { sun: '#FFF0D2', pow: 1.18, shade: '#8C96DC', deep: 0.70, up: '#A9C6FF', down: '#B9BFA0', rim: '#FFF6DC', top: '#2E6FCB', mid: '#7DB4EE', low: '#F6E4DC', fog: '#D2DCEE', glow: '#FFECC8', near: 60, far: 760, cl: '#FFFDF4', cm: '#E8DCEA', cs: '#9FA0D6', ce: '#FFEFD0', sl: '#FFFFFF', ss: '#BFC2EA', rays: 0.7, wind: 1.2 },
  haunted: { sun: '#9FBAE0', pow: 0.50, shade: '#404E88', deep: 0.66, up: '#46608F', down: '#324C4E', rim: '#BFE4E0', top: '#141C40', mid: '#37486F', low: '#7C8FA0', fog: '#56687E', glow: '#A9CFC6', near: 9, far: 170, cl: '#93A6BC', cm: '#566886', cs: '#2A3558', ce: '#BFD6D4', sl: '#8497AC', ss: '#364566', rays: 0.7, stars: 0.4, moon: 0.75, lamp: 1.2, disc: 0, wind: 0.7, night: 0.85, dark: 0.25, dim: 0.3 },
  // the haunted garden for one day awake (echo/awake/): a summer morning that never gets on to noon
  late: { sun: '#FFC870', pow: 1.22, shade: '#8E82B4', deep: 0.72, up: '#DDB9A0', down: '#C8B458', rim: '#FFE09C', top: '#8FA9C6', mid: '#F4CF94', low: '#FFE6A4', fog: '#F3D7A4', glow: '#FFDC90', near: 32, far: 560, cl: '#FFF0C2', cm: '#F8D49C', cs: '#CFAAA6', ce: '#FFF0B8', sl: '#FFDCA4', ss: '#D8B090', rays: 0.0, wind: 0.8, dim: 0 }, // the last ten minutes of the awake garden: gold, before the dusk comes back
  awake: { sun: '#FFD690', pow: 1.30, shade: '#6E86C8', deep: 0.78, up: '#8FB4E8', down: '#A8BE5A', rim: '#FFE9A8', top: '#5B97CE', mid: '#A9C9D8', low: '#FFE3AE', fog: '#D9DCBE', glow: '#FFD27A', near: 52, far: 660, cl: '#FFF0D2', cm: '#F2DCC4', cs: '#B9BCD4', ce: '#FFE09A', sl: '#D6E4F2', ss: '#8FB4E6', rays: 0.0, wind: 0.95, dim: 0 }, // dim 0: no night comes here. Its shafts of light: echo/awake/glow.js
  evening: { sun: '#FFC59A', pow: 0.88, shade: '#6C6BC0', deep: 0.66, up: '#8C82D4', down: '#8A7078', rim: '#FFD9B0', top: '#1E2A6C', mid: '#6A5BAA', low: '#F2A98E', fog: '#8F7FB4', glow: '#FFC79A', near: 34, far: 560, cl: '#F4C4B4', cm: '#A884B8', cs: '#4A4488', ce: '#FFDDB4', sl: '#E4B2B8', ss: '#6E62A6', rays: 0.7, stars: 0.55, lamp: 1.2, disc: 0.35, night: 0.7, dim: 0.45 },
  // the mountain of the giants: heavy clouds, cold light from one side; and deep under it, where only your lantern and what glows is
  storm: { sun: '#B9C6E2', pow: 0.74, shade: '#4A5688', deep: 0.66, up: '#5E719E', down: '#3C444E', rim: '#CFE0F6', top: '#0E1430', mid: '#2B3860', low: '#6C7A92', fog: '#4B587A', glow: '#A9B6CE', near: 20, far: 300, cl: '#8E9BB8', cm: '#4C5A7C', cs: '#1E2746', ce: '#C2CFE6', sl: '#74839F', ss: '#28324E', rays: 0.5, stars: 0.6, moon: 0.7, lamp: 1.25, disc: 0, wind: 1.6, night: 0.9, dim: 0.35 },
  cave: { sun: '#6E86B4', pow: 0.20, shade: '#2A3260', deep: 0.6, up: '#2E3C66', down: '#1C2434', rim: '#8FD8E0', top: '#05070F', mid: '#080C18', low: '#0C1220', fog: '#0A0F1C', glow: '#16283A', near: 6, far: 62, cl: '#1A2236', cm: '#121828', cs: '#0A0E1A', ce: '#22304A', sl: '#141C2E', ss: '#0A0E1A', rays: 0, stars: 0, moon: 0, lamp: 1.3, disc: 0, wind: 0.1, night: 1, dim: 0.1 },
  // the Demon Castle: always a red evening, dark above, burning low
  demon: { sun: '#CFCBF6', pow: 0.9, shade: '#444CA2', deep: 0.7, up: '#7C84DC', down: '#A8503A', rim: '#FF9A62', top: '#0C0514', mid: '#301028', low: '#B03A1C', fog: '#501C2A', glow: '#F0682C', near: 34, far: 330, cl: '#8C3A30', cm: '#4C1A2A', cs: '#160818', ce: '#F08A48', sl: '#7A3026', ss: '#260C20', rays: 0.5, stars: 0.15, lamp: 1.2, disc: 0.5, wind: 0.8, night: 0.75, dark: 0.2, dim: 0.2 },
};
// the regions of the great Ebbstone Coast: each a light of the open world with a turn of its own
Object.assign(AREA, {
  daybreak: { sun: '#FFD9AE', pow: 1.02, shade: '#6E7EC4', deep: 0.66, up: '#9DB4EC', down: '#8D94A2', rim: '#FFE6C4', top: '#2B4A93', mid: '#7F9BD2', low: '#F7D3BE', fog: '#A9B6D6', glow: '#FFD9B0', near: 45, far: 520, cl: '#FFE9DA', cm: '#C4B8D6', cs: '#6F78B0', ce: '#FFE2C2', sl: '#F0D6D2', ss: '#8E98C6', rays: 0.8, stars: 0.12, lamp: 1.1, disc: 0.5, wind: 1, night: 0.2 },
  hollow: { sun: '#FFE8CC', pow: .72, shade: '#8C9CC8', deep: .8, up: '#B6C4E2', down: '#98A4AC', rim: '#FFF2DE', top: '#8FA2C6', mid: '#B4C2DA', low: '#D9DCE8', fog: '#BCC7DC', glow: '#FFE9CC', near: 3, far: 62, cl: '#F2EEF2', cm: '#CDD2E2', cs: '#94A0C2', ce: '#FFF0DC', sl: '#E6E4EC', ss: '#AEB8D2', rays: .5, stars: 0, lamp: 1.3, disc: .2, wind: .3, night: .2 }, // the bottom of the fog, on the young turtle's back
  salt: { ...AREA.clear, sun: '#FFEFC4', top: '#4C96D4', mid: '#94CBE8', low: '#FBEFD2', fog: '#E6E6D2', near: 30, far: 430, rays: 0.8 },
  dune: { ...AREA.clear, sun: '#FFE3A8', pow: 1.2, down: '#DDBB7C', shade: '#A48FC0', top: '#3E8FC8', mid: '#8FCBDC', low: '#FFE9BE', fog: '#F1DDB6', glow: '#FFE6AE', near: 26, far: 400, wind: 1.25 },
  pine: { ...AREA.mist, sun: '#F6F0D2', pow: 1.06, down: '#6F8E64', shade: '#6F88B4', top: '#4E86A6', mid: '#93BCC4', low: '#D8E6D4', fog: '#B4CDC2', near: 12, far: 230, rays: 1.45 },
  snow: { ...AREA.windy, sun: '#FFF8EE', pow: 1.08, down: '#DCE6F2', shade: '#8FA4DC', up: '#BCD2F6', top: '#5B95D2', mid: '#A9CDEA', low: '#EEF3FA', fog: '#DCE7F4', near: 22, far: 330, wind: 0.9 },
  rime: { ...AREA.windy, sun: '#FFF1E2', pow: 1.08, down: '#C6DAE6', shade: '#8398D6', up: '#B4D0F4', top: '#3F7FC4', mid: '#96C0E2', low: '#F6E6E6', fog: '#D2E0F0', near: 30, far: 420, wind: 1.3 },
  basalt: { ...AREA.windy, sun: '#EFEAE0', pow: 1.02, down: '#7E8486', shade: '#7484B8', top: '#3C6796', mid: '#7F9FBE', low: '#CBD3D6', fog: '#A3B3C4', near: 18, far: 300, cl: '#EEF1F4', cm: '#B4C0D0', cs: '#6E7E9E', wind: 1.4 },
  heath: { ...AREA.clear, sun: '#FFEBD2', down: '#B39AB2', top: '#3D7CCB', mid: '#8AB8EA', low: '#F6E0E4', fog: '#DAD6EA', near: 50, far: 720, wind: 1.25 },
});
// ... of the hours of a day, 0..1 (rules/clock.js): morning till 0.29, noon till 0.54, dusk till 0.75, then night. In the morning the light is long and
// fresh, at noon it stands high. At dusk the colours go: first gold, then red, then the blue hour with the first star, and then it is really dark ...
const NIGHT = { sun: '#93AAEA', pow: 0.36, shade: '#1D2857', deep: 0.66, up: '#28386F', down: '#151E2E', rim: '#9AB2F2', top: '#02040C', mid: '#071028', low: '#1A2A54', fog: '#0D1734', glow: '#3E538A', near: 26, far: 470, cl: '#3A4972', cm: '#1A2546', cs: '#0A1026', ce: '#7C92C8', sl: '#3D5180', ss: '#101B3A', rays: 0.25, stars: 1, moon: 1, lamp: 1.25, disc: 0, dark: 1 };
// ---- the colours of a day. The owner, wish 19: "more variety, like morning, dawn, sunrise, sunset, dusk, all beautiful colours".
// Only numbers: lightOf mixes them into the sky, clouds, fog, sun, water and grass, all at once and always softly. Nothing here costs a drawing.
//   TURNS(clear, high, NIGHT) -> [[hour of the light, the light], ...]   clear, high: the bright day as it was; NIGHT: the dark night as it was
//   CURVE  [hour of the clock, hour of the light]: how long each moment lasts. A day is 24 minutes. In the clock:
//     dawn .94-.99 · sunrise .99-.06 · morning -.25 · midday -.50 · golden hour .55-.60 · sunset .62-.67 · dusk .68-.76 · starry night .775-.92
//   turn: 0..1 how much the sky itself is the show. Then an area keeps less of its own light (EASE) and its ACCENT comes in
export const CURVE = [[0, 0.01], [0.03, 0.035], [0.09, 0.10], [0.27, 0.27], [0.41, 0.41], [0.50, 0.50], [0.572, 0.605], [0.64, 0.668], [0.695, 0.712], [0.735, 0.755], [0.775, 0.81], [0.92, 0.925], [0.96, 0.974], [0.987, 1], [1, 1.01]];
const TURNS = (clear, high, NIGHT) => [
  // the sun comes up: rose at the edge, lilac above it
  [0.00, { sun: '#FFBFA6', pow: 0.98, shade: '#7C7FD0', deep: 0.70, up: '#9C9CEA', down: '#B98C92', rim: '#FFD6C0', top: '#3A5CBC', mid: '#B592D6', low: '#FFB49C', fog: '#CFA9CC', glow: '#FFB294', near: 27, far: 500, cl: '#FFC6BC', cm: '#D69CC6', cs: '#6C66B4', ce: '#FFDDB4', sl: '#F8C4C4', ss: '#9A86C6', rays: 1.15, stars: 0, lamp: 0.6, disc: 0.5, dark: 0.10, turn: 0.9 }],
  // sunrise: gold, long and soft
  [0.035, { sun: '#FFD08A', pow: 1.16, shade: '#8C86D6', deep: 0.70, up: '#AFB0F0', down: '#CDB27C', rim: '#FFE9B8', top: '#2E7ED6', mid: '#9CC4F0', low: '#FFCC98', fog: '#DCD2DA', glow: '#FFD07C', near: 36, far: 590, cl: '#FFDEC2', cm: '#EEC6D6', cs: '#8E90D4', ce: '#FFEBA8', sl: '#FFE2B8', ss: '#C8AED2', rays: 1.3, turn: 0.7 }],
  // a bright morning: fresh, a little warm at the edge
  [0.09, { sun: '#FFE4B6', pow: 1.18, shade: '#8895DE', deep: 0.70, up: '#A6C2FC', down: '#BECA88', rim: '#FFF2D2', top: '#2878D4', mid: '#74BAF0', low: '#FFEBCA', fog: '#D6E2EC', glow: '#FFE2AE', near: 43, far: 650, cl: '#FFF8E8', cm: '#DADFF4', cs: '#92A3DC', ce: '#FFE8BE', sl: '#FFF6E6', ss: '#B0C0E8', rays: 1.0, turn: 0.2 }],
  [0.15, { sun: '#FFECC8', pow: 1.19, shade: '#8A9BE2', deep: 0.70, up: '#A8CAFF', down: '#B7CB8E', rim: '#FFF5DC', top: '#2275D6', mid: '#69B6F0', low: '#EFEBDA', fog: '#CBE2F4', glow: '#FFE9C0', near: 46, far: 680, cl: '#FFFCF2', cm: '#D3E3F8', cs: '#8FA6DE', ce: '#FFEDCA', sl: '#FFFAF2', ss: '#A9C0EA', rays: 0.85 }],
  [0.28, clear], [0.41, high], [0.53, clear],
  // the golden hour: honey over everything, the blue goes soft
  [0.605, { sun: '#FFCF7E', pow: 1.22, shade: '#A488D2', deep: 0.70, up: '#C4A6E6', down: '#DEAE62', rim: '#FFE396', top: '#6676C2', mid: '#CDB2CC', low: '#FFD07A', fog: '#EEC298', glow: '#FFD884', near: 36, far: 600, cl: '#FFDC7C', cm: '#F6B888', cs: '#A484BC', ce: '#FFF2B8', sl: '#FFDC9C', ss: '#C89CBC', rays: 1.2, lamp: 0.5, turn: 0.4 }],
  // sunset: orange below, violet above, the clouds on fire
  [0.665, { sun: '#FFB47C', pow: 1.08, shade: '#7C68CC', deep: 0.66, up: '#9078E0', down: '#C87E62', rim: '#FFB070', top: '#33307E', mid: '#A85CA2', low: '#FF8A40', fog: '#B0749E', glow: '#FF9648', near: 30, far: 540, cl: '#FF9A58', cm: '#D46E8C', cs: '#5A44A0', ce: '#FFD488', sl: '#FA9458', ss: '#7C58A8', rays: 0.85, lamp: 0.85, dark: 0.12, turn: 1 }],
  [0.712, { sun: '#B492CC', pow: 0.6, shade: '#40509E', deep: 0.66, up: '#5064B8', down: '#443E62', rim: '#FFA48E', top: '#101E62', mid: '#383F98', low: '#DE6E62', fog: '#484C90', glow: '#F48668', near: 30, far: 510, cl: '#B8789E', cm: '#54509E', cs: '#222C6E', ce: '#FFB896', sl: '#846CA4', ss: '#34408A', rays: 0.5, stars: 0.16, moon: 0.12, lamp: 1.0, disc: 0.4, dark: 0.42, turn: 0.45 }],
  // dusk: the blue hour, first lights and first stars
  [0.755, { sun: '#8298EA', pow: 0.44, shade: '#283C8A', deep: 0.66, up: '#34509E', down: '#1F2C48', rim: '#A4BEFA', top: '#071238', mid: '#16306E', low: '#4460AC', fog: '#1C306A', glow: '#6A6CB0', near: 28, far: 485, cl: '#566CA8', cm: '#2A3E78', cs: '#111E4A', ce: '#98AAE2', sl: '#4E68A8', ss: '#1A2E60', rays: 0.3, stars: 0.62, moon: 0.66, lamp: 1.2, disc: 0, dark: 0.78, turn: 0.1 }],
  [0.81, NIGHT], [0.925, NIGHT],
  // dawn: blue above, rose at the edge, the mist lies low
  [0.974, { sun: '#C0A6DE', pow: 0.60, shade: '#4650A0', deep: 0.68, up: '#6478CC', down: '#54486A', rim: '#E6C4EE', top: '#16266A', mid: '#5668BC', low: '#EC98AE', fog: '#7478B4', glow: '#F4A2AA', near: 20, far: 440, cl: '#D096B6', cm: '#6C72BC', cs: '#28387E', ce: '#FFC4C4', sl: '#B488BE', ss: '#4C5494', rays: 0.6, stars: 0.18, moon: 0.34, lamp: 0.95, disc: 0, dark: 0.38, turn: 0.9 }],
  [1.00, null]];

// The colour a land brings to its dawn and evening: [clouds, edge of the sky]. Only its hue is used, never its brightness, so you see as much as before
export const ACCENT = {
  high: ['#FF86B0', '#FF9C9C'], // the castle: warm pink clouds
  haunted: ['#8A5CE0', '#A25CD8'], // the haunted garden: violet
  evening: ['#FF8A5C', '#FF6FA0'], // the fair: peach and raspberry
  storm: ['#FF6A3C', '#FF7A30'], basalt: ['#FF7448', '#FF6A4C'], // the mountain: ember under the clouds
  daybreak: ['#FF8C78', '#FF9A6C'], salt: ['#FF8A70', '#FF8C7C'], dune: ['#FF9462', '#FFA05C'], pine: ['#F08E8C', '#FF9A84'], snow: ['#FF9CB4', '#FFA6A0'], rime: ['#F490B8', '#FF9CA4'], heath: ['#F47CA8', '#FF8A84'], // the Ebbstone Coast: coral
  morning: ['#FFAC74', '#FFB07C'], clear: ['#FFA070', '#FFA064'], mist: ['#8CC8D0', '#F4C08C'], golden: ['#FF8A48', '#FFA040'], windy: ['#A0A0F0', '#FFA894'], dusk: ['#B07CE8', '#D08CE0'],
};
// a land that borrows the light of another keeps its own accent: [land, area] -> whose. The foot of the mountain has the light of the haunted garden, but embers in its clouds
const BORROWED = { peak: { haunted: 'storm' } };
// how much of its own light an area gives up when the sky turns. What is not here: 0.45. The cave, the castle of the Demon and the garden that is awake have their own hour
export const EASE = { cave: 0, demon: 0, awake: 0, late: 0, moon: 0.15, haunted: 0.28, hollow: 0.3, dusk: 0.35, storm: 0.38 };
export const WASH = { cl: [0, 0.6], ce: [0, 0.3], cm: [0, 0.45], sl: [0, 0.5], rim: [0, 0.25], low: [1, 0.5], mid: [0, 0.3], glow: [1, 0.35], fog: [0, 0.28] }; // which colour takes how much of it
const HOURS = TURNS(MOODS[1], MOODS[2], NIGHT);
HOURS[HOURS.length - 1][1] = HOURS[0][1];
// The light does not follow the clock evenly: every moment of the day gets its time (CURVE).
export const plainHour = h => { h -= Math.floor(h); let i = 1; while (h > CURVE[i][0]) i++; const [a, x] = CURVE[i - 1], [b, y] = CURVE[i], v = x + (y - x) * (h - a) / (b - a); return v - Math.floor(v); };
// ... and of the weather: it lays itself over both. A breeze is only wind.
const WEATHER = {
  rain: { sun: '#E6EEF2', pow: 0.86, shade: '#8296C6', deep: 0.70, up: '#9DB8DA', down: '#86A896', rim: '#E8F4FA', top: '#5F86AE', mid: '#93B2C8', low: '#C8D8DC', fog: '#AEC4D0', glow: '#E2ECEA', near: 18, far: 330, cl: '#EAF0F2', cm: '#AFC0CE', cs: '#6F82A4', ce: '#F4F8F4', sl: '#DDE6EA', ss: '#8FA4BE', rays: 0.2, disc: 0, wind: 0.8 },
  mist: { sun: '#FBF3E2', pow: 0.98, shade: '#9AACD2', deep: 0.74, up: '#C2D4EA', down: '#B2C2A8', rim: '#FFFFFF', top: '#9FBFD6', mid: '#C4D8E0', low: '#EDF0E8', fog: '#D6E1E4', glow: '#FFF6E0', near: 9, far: 170, cl: '#FAF8F0', cm: '#D8E0E8', cs: '#A8B6CC', ce: '#FFFCF0', sl: '#F4F4F0', ss: '#C0CCDA', rays: 1.1, disc: 0.35, wind: 0.5 },
  storm: { sun: '#DFE2E4', pow: 0.88, shade: '#7288BE', deep: 0.66, up: '#86A6D2', down: '#6E9690', rim: '#E4F6FA', top: '#35507C', mid: '#6C8CAC', low: '#C2CCC6', fog: '#8FA6BA', glow: '#E4E4C8', near: 16, far: 300, cl: '#D8DCDA', cm: '#8C9EB8', cs: '#465882', ce: '#F2EED6', sl: '#C8D2D6', ss: '#667CA2', rays: 0.4, disc: 0, wind: 1.7 },
};
// how much an area keeps its own light: by day, at night
const BYKEY = { camp: 'morning', meadow: 'clear', grove: 'dusk', falls: 'mist', ember: 'golden', crags: 'windy', moon: 'moon' };
const OWN = { daybreak: [0.80, 0.5], hollow: [0.85, 0.6], morning: [0.55, 0.15], clear: [0.30, 0.08], dusk: [0.80, 0.62], mist: [0.60, 0.25], golden: [0.76, 0.34], windy: [0.55, 0.25], moon: [0.94, 0.70], high: [0.45, 0.2], haunted: [0.97, 0.9], awake: [1, 1], late: [1, 1], evening: [0.95, 0.72], storm: [0.95, 0.82], cave: [1, 1], demon: [0.97, 0.94], salt: [0.6, 0.2], dune: [0.75, 0.25], pine: [0.75, 0.35], snow: [0.75, 0.35], rime: [0.7, 0.3], basalt: [0.78, 0.35], heath: [0.6, 0.2] };
// what is in the air of an area: fireflies, petals, seeds, steam, dust of crystal, ink. [by day, at night]
const AIR = ['fire', 'petal', 'seed', 'steam', 'dust', 'ink'];
const INAIR = { hollow: [[0, 0.1, 0.1, 0.5, 0.1, 0], [0.2, 0.1, 0, 0.5, 0.1, 0]], daybreak: [[0, 0.7, 0.3, 0, 0, 0], [0.5, 0.2, 0.1, 0, 0, 0]], morning: [[0, 0.7, 0.3, 0, 0, 0], [0.5, 0.2, 0.1, 0, 0, 0]], clear: [[0, 0.5, 0.9, 0, 0, 0], [0.8, 0.1, 0.4, 0, 0, 0]], dusk: [[1, 0.1, 0.25, 0, 0.1, 0], [1, 0.1, 0.2, 0, 0.1, 0]], mist: [[0, 0.3, 0.3, 0.45, 0.15, 0], [0.5, 0.1, 0.1, 0.5, 0.2, 0]], golden: [[0, 0.9, 0.3, 0.35, 0, 0], [0.4, 0.5, 0, 0.3, 0, 0]], windy: [[0, 0.25, 0.35, 0, 0.8, 0], [0, 0.1, 0.1, 0, 1, 0]], moon: [[0.15, 0, 0.1, 0.25, 0.4, 0.9], [0.2, 0, 0.1, 0.25, 0.45, 1]], high: [[0, 0.4, 0.5, 0, 0.3, 0], [0.3, 0.1, 0.2, 0, 0.4, 0]], haunted: [[0.35, 0, 0.1, 0.5, 0.1, 0.35], [0.35, 0, 0.1, 0.5, 0.1, 0.35]], awake: [[0, 0.8, 0.9, 0, 0, 0], [0, 0.8, 0.9, 0, 0, 0]], late: [[0, 0.9, 0.5, 0.2, 0, 0], [0, 0.9, 0.5, 0.2, 0, 0]], evening: [[0.7, 0.3, 0.1, 0, 0.1, 0], [0.8, 0.2, 0.1, 0, 0.1, 0]], storm: [[0, 0, 0, 0.35, 0.8, 0], [0, 0, 0, 0.35, 0.8, 0.1]], cave: [[0.5, 0, 0, 0.12, 0, 0], [0.5, 0, 0, 0.12, 0, 0]], demon: [[0.5, 0, 0, 0.2, 0.2, 0.1], [0.5, 0, 0, 0.2, 0.2, 0.1]], salt: [[0, 0.1, 1, 0, 0, 0], [0.8, 0, 0.4, 0, 0, 0]], dune: [[0, 0, 0.3, 0, 0.35, 0], [0.1, 0, 0.1, 0, 0.2, 0]], pine: [[0.2, 0, 0.7, 0.1, 0, 0], [1, 0, 0.3, 0.1, 0, 0]], snow: [[0, 0, 0, 0, 0.6, 0], [0, 0, 0, 0, 0.9, 0]], rime: [[0, 0, 0, 0.2, 1, 0], [0, 0, 0, 0.2, 1, 0]], basalt: [[0, 0, 0, 0.35, 0.1, 0], [0.1, 0, 0, 0.4, 0.1, 0]], heath: [[0, 0.8, 0.8, 0, 0, 0], [0.7, 0.2, 0.3, 0, 0, 0]] };
const PLUS = { stars: 0, expo: 1, moon: 0, disc: 1, wind: 1, dark: 0, dim: 1, turn: 0 }; // what a light does not say. dim: how much of the night comes to an area that has its own light
const HUES = ['sun', 'shade', 'up', 'down', 'rim', 'top', 'mid', 'low', 'fog', 'glow', 'cl', 'cm', 'cs', 'ce', 'sl', 'ss'];
for (const m of new Set([...MOODS, ...Object.values(AREA), ...HOURS.map(h => h[1]), ...Object.values(WEATHER)])) { for (const k of HUES) m[k] = new Color(m[k]); for (const k in PLUS) m[k] ??= PLUS[k]; m.az ??= 0; m.el ??= 30; m.li ??= 36; m.lamp ??= 0.26 + 0.9 * (m.stars || 0); }
// What the night does with a light of the day: every colour goes down as much as that of a clear day does. So a golden isle has a golden night, a dark one
const DIM = Object.fromEntries(HUES.map(q => { const a = NIGHT[q], b = AREA.clear[q]; return [q, new Color(a.r / b.r, a.g / b.g, a.b / b.b)]; })), DIMPOW = NIGHT.pow / AREA.clear.pow;
function nightly(m, k) { if (k <= 0) return m; for (const q of HUES) { const d = DIM[q]; m[q].r *= mix(1, d.r, k); m[q].g *= mix(1, d.g, k); m[q].b *= mix(1, d.b, k); } m.pow *= mix(1, DIMPOW, k); return m; }
const blend = (o, a, b, k) => { for (const q in o) if (o[q].isColor) o[q].copy(a[q]).lerp(b[q], k); else o[q] = mix(a[q], b[q], k); };
export const lightLike = () => { const m = {}; for (const q in MOODS[0]) m[q] = MOODS[0][q].isColor ? MOODS[0][q].clone() : MOODS[0][q]; return m; }; // an empty light, to be filled in
const HUE_OF = Object.fromEntries(Object.entries(ACCENT).map(([k, l]) => [k, l.map(c => new Color(c))])), TINT = { ...HUE_OF }, bright = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
const own_ = {}, tmp = {}; Object.assign(own_, lightLike()); Object.assign(tmp, lightLike());
// The light of one moment, worked out without drawing anything: out = what you see, day = that of the hour alone. share: { area: 0..1 } together 1; wet: { rain, mist, storm, breeze } 0..1
export function lightOf(out, day, hour, share, wet = {}, over = null, overK = 0) {
  let i = 0; while (i < HOURS.length - 2 && hour >= HOURS[i + 1][0]) i++; const [h0, a] = HOURS[i], [h1, b] = HOURS[i + 1]; let f = clamp((hour - h0) / (h1 - h0)); f = f * f * (3 - 2 * f); blend(day, a, b, f); blend(out, day, day, 1);
  let own = 0, n = 0; for (const k in share) if (share[k] > 0) { n += share[k]; blend(own_, n === share[k] ? AREA[k] : own_, AREA[k], share[k] / n); own += share[k] * mix(OWN[k][0], OWN[k][1], day.dark) * (1 - (EASE[k] ?? 0.45) * day.turn); }
  const isle = n > 0 ? own_.dark * (share.moon || 0) : 0; // the isle of the moon has its own night, whatever the hour and the weather
  if (n > 0) { if (day.dark > own_.dark) { nightly(own_, own_.dim * (day.dark - own_.dark) / (1 - own_.dark)); own_.dark = mix(own_.dark, day.dark, own_.dim); } const u = 1 - (share.awake || 0) - (share.late || 0); own_.stars = Math.max(own_.stars, day.stars * u); own_.moon = Math.max(own_.moon, day.moon * u); own_.disc = Math.min(own_.disc, mix(1, day.disc, u)); own_.lamp = Math.max(own_.lamp, day.lamp * u); /* awake: morning, whatever the hour */ blend(out, out, own_, own); if (day.turn > 0.01) for (const k in share) if (share[k] > 0 && TINT[k]) for (const q in WASH) { const c = out[q], t = TINT[k][WASH[q][0]], l = bright(c) / bright(t), w = WASH[q][1] * day.turn * share[k]; c.r += (Math.min(1, t.r * l) - c.r) * w; c.g += (Math.min(1, t.g * l) - c.g) * w; c.b += (Math.min(1, t.b * l) - c.b) * w; } } // the colours of the area, over those of the hour; at dawn and in the evening with the accent of its land
  const { rain = 0, mist = 0, storm = 0, breeze = 0 } = wet, dark = out.dark, veil = clamp(Math.max(mist * 0.9, rain, storm) * 1.25 * (1 - 0.5 * isle)); // no stars behind clouds, and of the moon only a glow
  const lay = (m, w, keep) => { for (const q in tmp) if (tmp[q].isColor) tmp[q].copy(m[q]); else tmp[q] = m[q]; if (dark > tmp.dark) { nightly(tmp, (dark - tmp.dark) * keep); tmp.dark = dark; } tmp.stars = out.stars; tmp.moon = out.moon; tmp.lamp = Math.max(out.lamp, tmp.lamp); tmp.disc = Math.min(tmp.disc, out.disc); blend(out, out, tmp, w); };
  for (const [k, v] of [['mist', mist], ['rain', rain], ['storm', storm]]) { const w = v * (k === 'mist' ? 0.72 : 0.68) * (1 - 0.5 * isle) * (1 - 0.8 * (share.haunted || 0)) * (1 - (share.demon || 0)); /* the haunted house has its own mist: always dusk there; over the lava it is always a red evening */ if (w > 0.004) lay(WEATHER[k], w, 1); }
  out.stars *= 1 - veil; out.moon *= 1 - veil * (0.88 - 0.38 * mist); out.wind = mix(out.wind, 1.45, breeze); if (over) lay(over, overK, 0.86); return out;
}

// ------------------------------------------------------------------ colours to the screen
// Straight as painted up to a light tone, then a soft shoulder: anime colours stay bright and clear. This is three's
// 'custom' tone curve, so sprites and other simple materials get it too.
const TONE = `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure; float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = max( mix( vec3( l ), color, 1.08 ), vec3( 0.0 ) ); vec3 x = max( color - 0.70, vec3( 0.0 ) );
  return min( color, vec3( 0.70 ) ) + 0.30 * ( 1.0 - exp( - x / 0.30 ) ); }`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE);

// a tiny painted picture: r = brush strokes, g = large soft spots, b = fine grain, a = strands
function brushPicture() {
  const n = 128, d = new Uint8Array(n * n * 4); let a = 7; const R = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const grid = (q, r) => Array.from({ length: q * r }, R), G = [[grid(6, 20), 6, 20], [grid(13, 44), 13, 44], [grid(4, 4), 4, 4], [grid(9, 9), 9, 9], [grid(42, 42), 42, 42], [grid(48, 3), 48, 3], [grid(20, 2), 20, 2]];
  const at = ([g, q, r], u, v) => { const x = u * q, y = v * r, i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, e = s * s * (3 - 2 * s), f = t * t * (3 - 2 * t), p = (b, c) => g[(c % r) * q + b % q]; return (p(i, j) * (1 - e) + p(i + 1, j) * e) * (1 - f) + (p(i, j + 1) * (1 - e) + p(i + 1, j + 1) * e) * f; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n, v = j / n, k = (j * n + i) * 4, w = at(G[2], u, v), s = at(G[0], u, (v + 0.06 * Math.sin(u * 6.283 * 2)) % 1 + (v + 0.06 * Math.sin(u * 6.283 * 2) < 0 ? 1 : 0));
    d[k] = clamp((s * 0.62 + at(G[1], u, v) * 0.38 - 0.5) * 1.8 + 0.5) * 255; d[k + 1] = clamp((w * 0.65 + at(G[3], u, v) * 0.35 - 0.5) * 1.6 + 0.5) * 255;
    d[k + 2] = at(G[4], u, v) * 255; d[k + 3] = clamp((at(G[5], u, v) * 0.6 + at(G[6], u, v) * 0.4 - 0.5) * 1.8 + 0.5) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ------------------------------------------------------------------ the painted shading
// gloss: a small stepped shine, sheen: a broad soft one, rim: light on the edge, edge: how soft light meets shade,
// brush: how much the brush moves that border, tint: colour of the shade
const KIND = {
  stone: { gloss: 0.10, sheen: 0.10, rim: 0.30, edge: 0.05, brush: 0.16, tint: [3.05, 2.36, 1.36], lean: 0.02 }, // pale stone stays pale in the shade: the lit ground shines back on it,
  wood: { gloss: 0.22, sheen: 0.12, rim: 0.30, edge: 0.05, brush: 0.12, tint: [1.62, 1.22, 0.98], lean: 0.10 },
  plain: { gloss: 0.06, sheen: 0.06, rim: 0.40, edge: 0.05, brush: 0.05, tint: [1, 1, 1] },
  cloth: { gloss: 0, sheen: 0.10, rim: 0.55, edge: 0.07, brush: 0, tint: [1.02, 0.98, 1] },
  roof: { gloss: 0.30, sheen: 0.42, rim: 0.30, edge: 0.05, brush: 0.08, tint: [0.98, 1, 1.05] },
  metal: { gloss: 1, sheen: 0.4, rim: 0.6, edge: 0.05, brush: 0.03, tint: [1.05, 0.98, 0.96], cls: 'METAL' },
  leaf: { gloss: 0.05, sheen: 0.08, rim: 0.25, edge: 0.10, brush: 0.10, tint: [0.90, 1.08, 1.02], cls: 'LEAF' },
  skin: { gloss: 0, sheen: 0, rim: 0.45, edge: 0.07, brush: 0, tint: [1.36, 1.02, 0.90], cls: 'SKIN' },
  hair: { gloss: 0.55, sheen: 0, rim: 0.60, edge: 0.05, brush: 0, tint: [1.08, 0.97, 1.02], cls: 'HAIR' },
};
const PARS = `
uniform vec3 skSun, skSunCol, skShade, skUp, skDown, skRim, skFogCol, skGlow; uniform vec4 skFogN; uniform float skTime, skNight;
// distance and height melt into the air; towards the sun that air is warm
vec3 skFog( vec3 c, vec3 w ) {
  vec3 d = w - cameraPosition; float l = length( d ); d /= max( l, 0.001 );
  float f = clamp( ( l - skFogN.x ) / ( skFogN.y - skFogN.x ), 0.0, 1.0 ); f = 1.0 - ( 1.0 - f ) * ( 1.0 - f ); f *= 0.94;
  float low = smoothstep( skFogN.z, skFogN.w, w.y ); f = 1.0 - ( 1.0 - f ) * ( 1.0 - low * 0.82 );
  float s = max( dot( d, skSun ), 0.0 ); s *= s; s *= s;
  return mix( c, mix( skFogCol, skGlow, s * 0.6 ), f );
}`;
const VERT_PARS = `
varying vec3 skW, skO; uniform float skTime, skSway; uniform vec3 skWind, skSun, skMe;
#ifdef SK_FACE
  varying vec3 skF, skS;
#endif
#ifdef SK_HAIR
  varying vec3 skHu;
#endif
`;
const VERT_SWAY = `
  skO = transformed;
  #ifdef SK_SWAY
  { // the wind: slow gusts that travel, and a small shiver; more at the top
    vec3 o = vec3( 0.0 ); mat3 im = mat3( modelMatrix );
    #ifdef USE_INSTANCING
      o = instanceMatrix[ 3 ].xyz; im = im * mat3( instanceMatrix );
    #endif
    vec3 w = ( modelMatrix * vec4( o, 1.0 ) ).xyz + transformed; float up = clamp( transformed.y * 0.22, 0.0, 1.0 );
    float g = sin( dot( w.xz, skWind.xy ) * -0.22 + skTime * 1.3 ) * 0.5 + 0.5, q = sin( skTime * 3.1 + w.x * 1.7 + w.z * 1.3 + w.y * 2.1 );
    vec3 k = vec3( skWind.x, -0.12, skWind.y ) * ( g * 0.42 + 0.06 ) + vec3( 0.5, 0.35, -0.4 ) * q * 0.09;
    transformed += ( k * im ) / max( dot( im[ 0 ], im[ 0 ] ), 0.01 ) * skSway * up * skWind.z;
  }
  #endif`;
const VERT_WORLD = `
  { vec4 w = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
      w = instanceMatrix * w;
    #endif
    skW = ( modelMatrix * w ).xyz; }
  #if defined( SK_FACE ) || defined( SK_HAIR )
  { mat3 m = mat3( modelMatrix ); // which way the head looks, found through the bones
    #ifdef USE_SKINNING
      m = m * mat3( skinMatrix );
    #endif
    #ifdef SK_FACE
      skF = m * skFwd; skS = m * vec3( skFwd.z, 0.0, - skFwd.x );
    #else
      skHu = m * vec3( 0.0, 1.0, 0.0 );
    #endif
  }
  #endif`;
// the light on one point of a surface
const FRAG_PARS = `${PARS}
varying vec3 skW, skO; uniform vec4 skP; uniform vec4 skQ; uniform vec3 skTint; uniform sampler2D skBrush, skGlows; uniform vec4 skLamps[ 3 ], skMine, skGlowBox; uniform float skEve;
#ifdef SK_FACE
  varying vec3 skF, skS;
#endif
#ifdef SK_HAIR
  varying vec3 skHu;
#endif
`;
const FRAG = `
  vec3 N = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz ), E = normalize( cameraPosition - skW ), L = skSun, alb = diffuseColor.rgb;
  float nv = clamp( dot( N, E ), 0.0, 1.0 ), sh = getShadowMask(), br = 0.0;
  vec4 bt = vec4( 0.5 );
  #ifdef SK_BRUSH
    bt = texture2D( skBrush, skO.xz * vec2( 0.31, 0.27 ) + skO.y * vec2( 0.19, 0.33 ) ); br = ( bt.r - 0.5 ) * skQ.y;
    alb *= mix( vec3( 1.0 ), mix( vec3( 0.93, 0.96, 1.05 ), vec3( 1.07, 1.03, 0.94 ), bt.g ), min( 1.0, skQ.y * 6.0 ) );
  #endif
  #ifdef SK_FACE // a clean face: a simple rounded shape decides the shadow, not every small bump
    vec3 F = normalize( skF ), S = normalize( skS ); N = normalize( mix( N, normalize( F * 0.85 + S * dot( N, S ) * 1.1 + vec3( 0.0, 0.22, 0.0 ) ), 0.82 ) );
  #endif
  float h = dot( N, L ) * 0.5 + 0.5 + br, e = skQ.x;
  float lit = smoothstep( 0.50 - e * 0.4, 0.50 + e, h ) * sh, half1 = smoothstep( 0.16, 0.52, h );
  // light: colour of the sun; shade: a colour too, sky from above and the ground's bounce from below
  float up = N.y * 0.5 + 0.5; vec3 amb = mix( skDown, skUp, smoothstep( 0.12, 0.85, up ) );
  vec3 shade = skShade * skTint * mix( vec3( 1.0 ), amb * 1.55, 0.55 ) * mix( skQ.z, 1.0, half1 * 0.75 + 0.25 * sh );
  #ifdef SK_SKIN // skin keeps its blood in the shade: peach and rose, never grey
    shade = mix( shade, vec3( 1.07, 0.91, 0.88 ) * dot( shade, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 ) * ( 1.0 - 0.85 * skNight );
  #endif
  vec3 sun = skSunCol * mix( 0.93, 1.05, smoothstep( 0.55, 1.0, h ) );
  float edge = smoothstep( 0.25, 0.75, lit ) * smoothstep( 1.0, 0.8, lit ); // the thin warm line where light meets shade
  float lum = dot( alb, vec3( 0.2126, 0.7152, 0.0722 ) ); vec3 deep = alb * mix( vec3( 1.0 ), alb / max( lum, 0.02 ), 0.16 ); // shade is richer, not greyer,
  { float hi = max( alb.r, max( alb.g, alb.b ) ), sat = 1.0 - min( alb.r, min( alb.g, alb.b ) ) / max( hi, 0.02 ); deep = mix( deep, skShade * lum * 1.55, skQ.w * sat ); } // and leans to the blue of the sky: grass turns to sea green, not to olive
  vec3 col = mix( deep * shade, alb * sun, lit ) + alb * skSunCol * vec3( 1.0, 0.72, 0.5 ) * edge * 0.30;
  vec3 H = normalize( L + E ); float nh = max( dot( N, H ), 0.0 );
  #ifdef SK_METAL
  { // bronze and jade: bands that glide over the shape when you or it moves
    vec3 r = reflect( - E, N ); float b = r.y + 0.10 * sin( r.x * 3.0 + r.z * 2.0 ), band = smoothstep( 0.02, 0.10, b ) * smoothstep( 0.62, 0.40, b ), low = smoothstep( -0.05, -0.22, b );
    vec3 c = alb * mix( vec3( 0.34 ), vec3( 0.86 ), smoothstep( -0.8, 0.9, b ) ); c = mix( c, c * skShade * 1.1, low * 0.65 );
    c += alb * skUp * band * 0.85; float s = smoothstep( 0.80, 0.86, pow( nh, 9.0 ) ) * lit;
    float gl = smoothstep( 0.965, 1.0, sin( dot( skW, vec3( 0.55, 0.8, 0.35 ) ) - skTime * 1.1 ) ) * band; // a gleam that passes
    col = mix( c * mix( shade * 1.35, sun, 0.35 + 0.65 * lit ), col, 0.18 ) + ( mix( alb, vec3( 1.0 ), 0.55 ) * s * 1.1 + alb * gl * 0.7 ) * skSunCol * skP.x;
  }
  #elif defined( SK_HAIR )
  { // the ring of light round the head, broken into strands
    vec3 u = normalize( skHu ), T = normalize( u - N * dot( u, N ) + 0.0001 ); float st = texture2D( skBrush, vec2( atan( N.x, N.z ) * 0.9, dot( N, u ) * 0.12 ) ).a - 0.5;
    T = normalize( T + N * ( st * 0.34 - 0.10 ) ); float th = dot( T, normalize( E + vec3( 0.0, 0.55, 0.0 ) ) ), ring = sqrt( max( 0.0, 1.0 - th * th ) );
    ring = smoothstep( 0.982, 0.994, ring + st * 0.006 ) * smoothstep( 0.05, 0.5, nv );
    col += ( alb * 1.75 + 0.06 ) * skSunCol * ring * skP.x * ( 0.40 + 0.60 * lit );
  }
  #else
  { float p = pow( nh, 22.0 ); p = smoothstep( 0.35, 0.62, p + ( bt.b - 0.5 ) * 0.22 ); // a stepped shine, like one brush stroke
    col += ( alb * 0.7 + 0.3 ) * skSunCol * p * lit * skP.x + mix( alb, skUp, 0.5 ) * skP.y * ( pow( nh, 5.0 ) * lit * 0.7 + pow( 1.0 - nv, 4.0 ) * 0.5 ); }
  #endif
  #ifdef SK_LEAF // the sun shines through
  { float thru = pow( max( dot( - E, L ), 0.0 ), 2.0 ) * 0.75 + max( dot( - N, L ), 0.0 ) * 0.35;
    col += alb * vec3( 1.15, 1.05, 0.45 ) * skSunCol * thru * ( 0.35 + 0.65 * sh ) * 0.85; }
  #endif
  #ifdef SK_SKIN // blood under the skin: the shade turns warm at its border
    col += alb * vec3( 1.0, 0.36, 0.24 ) * skSunCol * smoothstep( 0.0, 0.45, lit ) * smoothstep( 1.0, 0.45, lit ) * 0.16;
  #endif
  { // light from the sky along the edge
    float r = smoothstep( 0.58, 0.82, 1.0 - nv ) * smoothstep( 0.25, 0.8, up ) * ( 0.45 + 0.55 * smoothstep( -0.4, 0.5, dot( N, L ) ) );
    col += ( alb * 0.65 + 0.20 ) * skRim * r * skP.z * ( 0.55 + 0.45 * sh ); }
  if ( skNight > 0.004 ) { float l = dot( col, vec3( 0.24, 0.58, 0.18 ) ); col = mix( col, l * vec3( 0.74, 0.94, 1.36 ), skNight * 0.58 ); } // in the dark the colours go
  vec3 glim = vec3( 0.0 ); // all warm light together, before it falls on the colour
  #ifndef SK_LOW // the warm light of the nearest lanterns
  for ( int i = 0; i < 3; i ++ ) { vec3 d = skLamps[ i ].xyz - skW; float q = dot( d, d ), a = skLamps[ i ].w / ( 1.0 + q * 0.55 ) * smoothstep( 90.0, 20.0, q ); glim += vec3( 1.0, 0.56, 0.22 ) * a * ( 0.45 + 0.55 * max( dot( N, d * inversesqrt( q + 0.01 ) ), 0.0 ) ); }
  #endif
  if ( skEve > 0.004 ) { // every other light in the world, from one small map (look.js, glows): round, soft, only near its own height
    vec4 g = texture2D( skGlows, ( skW.xz - skGlowBox.xy ) * skGlowBox.zw ); float up2 = skW.y - g.a * 96.0 + 40.0; glim += g.rgb * g.rgb * 2.4 * skEve * smoothstep( 7.0, 2.2, abs( up2 - 0.8 ) ) * ( 0.72 + 0.28 * N.y );
    vec3 d = skMine.xyz - skW; float q = length( d ), a = smoothstep( 6.6, 0.0, q ); a *= a * skMine.w; glim += vec3( 1.0, 0.60, 0.27 ) * a * ( 0.42 + 0.58 * max( dot( N, d / max( q, 0.05 ) ), 0.0 ) ); } // and the lantern in your hand: a round of six metres
  { float q = max( glim.r, max( glim.g, glim.b ) ); col += alb * glim * mix( 1.0, 0.92 * ( 1.0 - exp( - q * 1.09 ) ) / max( q, 0.001 ), skNight ); } // many lamps together never burn out: a warm round, not a white one
  col += alb * skP.w * mix( 1.0, smoothstep( 0.06, 0.55, skP.w ) * 1.2, skNight ) + totalEmissiveRadiance; // what only shines a little to be seen by day is dark at night; paper with a flame behind it is not
  vec3 outgoingLight = skFog( col, skW );
  #include <opaque_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// One material class for everything: three's simplest lit material, with its light replaced by ours. So maps, vertex
// and instance colours, bones and shadows keep working, and a clone stays what it was.
let shared = null; // the uniforms of the look that is running
// which paints were really drawn, and on which kinds of mesh: only then the card has done all its work for them. One ear for each renderer, whatever land it shows
const inked = new WeakMap(), heard = new WeakSet();
function hear(renderer, kind) {
  const draw = renderer.renderBufferDirect; if (!draw || heard.has(renderer)) return; heard.add(renderer);
  renderer.renderBufferDirect = function (c, scene, g, m, o, group) { draw.call(this, c, scene, g, m, o, group); if (g.drawRange.count === 0 || o.count === 0 || g.instanceCount === 0) return; const was = inked.get(m) || 0, k = kind(o); if (!(was & k)) inked.set(m, was | k); };
}
class Toon extends THREE.MeshLambertMaterial {
  constructor(o = {}) {
    super(); this.sk = null; if (o.kind || o.map || o.color) this.setKind(o);
  }
  setKind(o) {
    const k = KIND[o.kind] || KIND.plain, rim = o.rim === undefined ? 1 : +o.rim, sway = +o.sway || 0;
    this.sk = { cls: k.cls || '', face: !!o.face, sway: sway > 0, brush: k.brush > 0,
      u: { skP: { value: new Vector4(k.gloss * (o.gloss ?? 1), k.sheen, k.rim * rim, +o.glow || 0) }, skQ: { value: new Vector4(k.edge, k.brush, 0.7, k.cls === 'SKIN' ? 0 : k.lean ?? 0.20) }, skTint: { value: V(...k.tint) }, skSway: { value: sway }, skFwd: { value: o.fwd ? V(...(o.fwd.toArray?.() || o.fwd)) : V(0, 0, 1) } } };
    return this;
  }
  get glow() { return this.sk.u.skP.value.w; }
  set glow(v) { if (this.sk) this.sk.u.skP.value.w = v; }
  copy(m) {
    super.copy(m); const s = m.sk; if (s) { this.sk = { ...s, u: {} }; for (const k in s.u) { const v = s.u[k].value; this.sk.u[k] = { value: v.clone ? v.clone() : v }; } } return this;
  }
  customProgramCacheKey() { const s = this.sk || {}; return `sk${s.cls || ''}${s.face ? 'f' : ''}${s.sway ? 's' : ''}${s.brush && !shared.low ? 'b' : ''}${shared.low ? 'l' : ''}${s.mix ? 'm' : ''}`; }
  onBeforeCompile(p) {
    const s = this.sk || this.setKind({}).sk, d = [s.cls && `SK_${s.cls}`, s.face && 'SK_FACE', s.sway && 'SK_SWAY', s.brush && !shared.low && 'SK_BRUSH', shared.low && 'SK_LOW', s.mix && 'SK_MIX'].filter(Boolean).map(x => `#define ${x}\n`).join('');
    Object.assign(p.uniforms, shared.u, s.u);
    p.vertexShader = d + p.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}${s.face ? 'uniform vec3 skFwd;' : ''}`)
      .replace('#include <project_vertex>', `${VERT_SWAY}\n#include <project_vertex>\n${VERT_WORLD}`)
      .replace('#include <shadowmap_vertex>', `#if defined( SK_SKIN ) && defined( USE_SHADOWMAP )\n worldPosition.xyz += skSun * 0.30; // the hair does not throw ragged shadows on the skin\n#endif\n#include <shadowmap_vertex>`).replace('#include <fog_vertex>', '').replace('#include <fog_pars_vertex>', '');
    const f = p.fragmentShader, a = f.indexOf('#include <lights_lambert_fragment>'), b = f.indexOf('#include <premultiplied_alpha_fragment>');
    p.fragmentShader = d + f.slice(0, a).replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\n${FRAG_PARS}`).replace('#include <fog_pars_fragment>', '') + FRAG + f.slice(b);
    if (s.mix) { const N = `${MIX}`; // which paint: a number of every corner. The rest is the same, the numbers of the paint come from a short list
      p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\nattribute float paint; flat varying vec4 skP, skQ; flat varying vec3 skTint, skDi; uniform vec4 skPs[ ${N} ], skQs[ ${N} ]; uniform vec3 skTs[ ${N} ], skCs[ ${N} ];`).replace('#include <project_vertex>', '#include <project_vertex>\n{ int i = int( paint + 0.5 ); skP = skPs[ i ]; skQ = skQs[ i ]; skTint = skTs[ i ]; skDi = skCs[ i ]; }');
      p.fragmentShader = p.fragmentShader.replace('uniform vec4 skP; uniform vec4 skQ; uniform vec3 skTint;', 'flat varying vec4 skP, skQ; flat varying vec3 skTint;').replace('uniform vec3 diffuse;', 'flat varying vec3 skDi;\n#define diffuse skDi').replace("alb *= mix( vec3( 1.0 ), mix( vec3( 0.93", "bt = mix( vec4( 0.5 ), bt, step( 0.001, skQ.y ) ); alb *= mix( vec3( 1.0 ), mix( vec3( 0.93"); }
  }
}
// SPEED: wood, stone, roof and cloth of one sheet of pictures are the same paint with a few other numbers (how it shines, how hard its shade is, its tint). So one stroke can draw them all.
//   kin(m): a word that is the same for all paints that may go together, or null       mixed([m, m, ...]): that one paint; every corner says by `paint` which of the list it is (at most MIX)
export const MIX = 16; const ALONE = new Set(['uuid', 'id', 'name', 'sk', 'color', 'userData', 'version', 'needsUpdate', '_listeners']), OPENS = /^sk[^|]*(\|home|\|hole1\|thin4\.6e?a)$/; // paints that open up round you, all in the same way: the loose things (world.js: holed) and the homes (habitat/shapes_a.js)
export function kin(m) {
  if (!m?.sk || m.sk.face || m.sk.sway || m.sk.mix) return null; let own = ''; if (Object.hasOwn(m, 'onBeforeCompile') || Object.hasOwn(m, 'customProgramCacheKey')) { own = m.customProgramCacheKey(); if (!OPENS.test(own)) return null; } const l = [m.sk.cls, own]; for (const k of Object.keys(m).sort()) { if (ALONE.has(k)) continue; const v = m[k]; if (v === null || v === undefined || typeof v === 'function') continue; l.push(k + (typeof v !== 'object' ? v : v.isTexture ? v.uuid : v.isColor ? v.getHexString() : v.isVector2 ? v.toArray().join() : Object.keys(v).length ? JSON.stringify(v) : '')); } return l.join('|');
}
export function mixed(list) {
  const m = list[0].clone(), u = m.sk.u; for (const k of ['onBeforeCompile', 'customProgramCacheKey']) if (Object.hasOwn(list[0], k)) m[k] = list[0][k]; const all = f => { const l = []; for (let i = 0; i < MIX; i++) l.push(f(list[i] || list[0])); return { value: l }; }; m.name = 'mixed'; m.color.set('#ffffff'); m.sk.mix = list.length; m.sk.brush = list.some(q => q.sk.brush);
  Object.assign(u, { skPs: all(q => q.sk.u.skP.value), skQs: all(q => q.sk.u.skQ.value), skTs: all(q => q.sk.u.skTint.value), skCs: all(q => q.color) }); return m; // the very numbers of the paints themselves: a lamp that is lit shines here too
}

// the coloured line round a shape: its back, a little larger, in a darker and richer tone of the surface itself
class Line extends THREE.MeshBasicMaterial {
  constructor(o = {}) { super({ side: THREE.BackSide, ...o }); this.wide = { value: 1 }; }
  copy(m) { super.copy(m); this.wide = { value: m.wide.value }; return this; }
  customProgramCacheKey() { return 'skline'; }
  onBeforeCompile(p) {
    Object.assign(p.uniforms, shared.u, { skWide: this.wide });
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 skN; uniform float skWide; varying vec3 skW;').replace('#include <project_vertex>', `
      vec4 mvPosition = vec4( transformed, 1.0 ); vec3 q = skN;
      #ifdef USE_SKINNING
        q = mat3( skinMatrix ) * q;
      #endif
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition; q = mat3( instanceMatrix ) * q;
      #endif
      skW = ( modelMatrix * mvPosition ).xyz; mvPosition = modelViewMatrix * mvPosition; q = normalize( mat3( modelViewMatrix ) * q );
      float l = length( mvPosition.xyz ), w = skWide * 0.00235 * l / projectionMatrix[ 1 ][ 1 ] * clamp( pow( 5.0 / l, 0.55 ), 0.0, 1.5 ) * smoothstep( 60.0, 30.0, l );
      mvPosition.xyz += q * w; gl_Position = projectionMatrix * mvPosition; gl_Position.z += 0.00025 * gl_Position.w;`).replace('#include <fog_vertex>', '').replace('#include <fog_pars_vertex>', '');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nvarying vec3 skW;`).replace('#include <fog_pars_fragment>', '').replace('#include <fog_fragment>', '').replace('#include <opaque_fragment>', `
      { vec3 c = outgoingLight; float l = dot( c, vec3( 0.3, 0.59, 0.11 ) ); c = max( mix( vec3( l ), c, 1.45 ), vec3( 0.0 ) ); outgoingLight = skFog( c * mix( vec3( 0.20, 0.15, 0.24 ), vec3( 0.42, 0.27, 0.32 ), clamp( l * 1.6, 0.0, 1.0 ) ) * ( 1.0 - 0.86 * skNight ), skW ); }
      #include <opaque_fragment>`);
  }
}
// The triangles of a thing itself. Behind them in the same list its simpler forms may lie (echo/lighter.js), the same thing once more: who makes something out of a drawn shape
// (gloves out of a hand, hair flat under a helmet) takes this list, or it wears itself several times
const cut = new WeakMap();
export function whole(g) { const I = g.index, n = g.userData?.lite?.full; if (!I || !(n > 0) || n >= I.count) return I; let q = cut.get(I); if (!q) cut.set(I, q = new THREE.BufferAttribute(I.array.slice(0, n), 1)); return q; }
// one normal per place, so the line has no gaps at hard edges
export function smoothNormals(g) {
  if (g.attributes.skN) return; const p = g.attributes.position, n = g.attributes.normal, m = new Map(), id = new Uint32Array(p.count), sum = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 4096)},${Math.round(p.getY(i) * 4096)},${Math.round(p.getZ(i) * 4096)}`; let q = m.get(k); if (q === undefined) { q = sum.length / 3; m.set(k, q); sum.push(0, 0, 0); } id[i] = q; sum[q * 3] += n.getX(i); sum[q * 3 + 1] += n.getY(i); sum[q * 3 + 2] += n.getZ(i); }
  const a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = id[i] * 3, l = Math.hypot(sum[q], sum[q + 1], sum[q + 2]) || 1; a[i * 3] = sum[q] / l; a[i * 3 + 1] = sum[q + 1] / l; a[i * 3 + 2] = sum[q + 2] / l; }
  g.setAttribute('skN', new THREE.BufferAttribute(a, 3));
}

// ================================================================== the sky
// Everything painted is in web/sky/assets/look (made by art/sky/look.py). The clouds hold only their shape; the light on
// them is worked out here, so the same clouds are fresh at noon and purple at dusk.
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// where the clouds are in clouds.webp and the far things in far.webp: x, y, w, h in the picture of 2048 x 1024
const CLOUD = [[0, 0, 1024, 560], [1024, 0, 1024, 560], [0, 560, 704, 464], [704, 560, 704, 464], [1408, 560, 640, 464]];
// [picture, degrees from the way to the right, height in degrees, width in degrees, speed, mirrored]
const HIGH = [[0, 150, 13, 60, 0.7, 0], [1, -150, 12, 56, 0.7, 1], [2, 100, 15, 44, 0.8, 0], [3, -98, 16, 46, 0.8, 1], [3, 14, 13, 26, 0.75, 1], [4, -14, 16, 24, 0.8, 0], [0, -47, 11, 58, 0.8, 0], [1, 52, 11, 56, 0.8, 0], [2, -72, 27, 34, 1.1, 1], [4, 24, 29, 30, 1.2, 1], [3, -24, 33, 34, 1.25, 0], [2, 70, 34, 40, 1.3, 0], [4, -5, 45, 34, 1.5, 1], [2, 170, 34, 44, 1.3, 0], [4, 125, 40, 36, 1.4, 1], [4, -125, 38, 36, 1.4, 0]];
// the far things of the old gardens. The open world has none: there you only see lands you can visit (the turtles of echo/travel.js). [x, y, z of the middle, width, picture x, y, w, h, haze, mirrored]
const FAR = [[34, 178, -1050, 570, 0, 0, 952, 752, 0.14, 0],
  [-420, 40, -820, 150, 1480, 632, 560, 384, 0.58, 0], [380, 66, -760, 130, 1480, 0, 560, 624, 0.56, 1], [-250, 78, -640, 74, 956, 510, 500, 500, 0.54, 0], [215, 30, -560, 80, 956, 0, 500, 500, 0.50, 0], [-330, 18, -430, 120, 1480, 0, 560, 624, 0.44, 0], [330, 54, -380, 92, 1480, 632, 560, 384, 0.42, 1],
  [-150, 46, -330, 44, 956, 0, 500, 500, 0.38, 1], [150, 12, -262, 46, 956, 510, 500, 500, 0.34, 1], [-168, 6, -170, 66, 1480, 632, 560, 384, 0.27, 1], [190, 44, -120, 60, 1480, 0, 560, 624, 0.26, 0], [-210, 40, -20, 70, 956, 0, 500, 500, 0.28, 0]];
// the light on a cloud: n = shape from the picture, s = the sun seen from the picture (right, up, towards you)
const CLOUDLIGHT = `uniform float pic; uniform vec3 cLit, cMid, cShade, cEdge, low;
vec3 skCloud( vec4 t, vec3 s, float flip, float toSun, float haze ) {
  vec2 q = t.xy * 2.0 - 1.0; q.x *= flip; vec3 n = vec3( q, sqrt( max( 0.0, 1.0 - dot( q, q ) ) ) );
  float l = ( dot( n, s ) * 0.5 + 0.5 ) * ( 0.42 + 0.58 * t.z ) + 0.02;
  vec3 c = mix( cShade, cMid, smoothstep( 0.24, 0.50, l ) ); c = mix( c, cLit, smoothstep( 0.49, 0.68, l ) );
  float thin = 1.0 - n.z * n.z; c += cEdge * ( thin * thin * 0.35 + ( 1.0 - t.a ) * 0.35 ) * toSun; // light round the edge when the sun is behind it
  return mix( c, low, haze );
}`;
const SMALL = ['clouds', 'far', 'bank', 'hills']; // these have a small one for phones
const picture = (name, o = {}) => { // a clear dot until the picture is there
  const t = new THREE.Texture(); t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = o.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = o.wrap === 2 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = o.aniso || 1; t.generateMipmaps = true;
  if (o.one) t.format = THREE.RedFormat;
  const url = here(`./assets/look/${name}.webp`), s = SMALL.includes(name) ? sheet(url, o.tier, o.lean) : { url, most: 0 }, p = fetchPicture(s.url).then(i => { t.image = squeeze(i, s.most); once(t).needsUpdate = true; return true; }, () => { console.warn('sky: no picture', name); return false; }); return [t, p];
};
function createSky(U, base, tier, lean) {
  const group = new THREE.Group(); group.name = 'sky';
  const $ = { tier: tier().name, lean }, [moon] = picture('moon', { srgb: true }), [clouds, p1] = picture('clouds', $), [bank, p2] = picture('bank', { wrap: 1, ...$ }), [sea, p3] = picture('sea', { wrap: 2, aniso: 4 }), [wisps, p4] = picture('wisps', { wrap: 2, one: true });
  const uni = { ...base, top: U.skyTop, mid: U.skyMid, low: U.skyLow, cLit: U.cloudLit, cMid: U.cloudMid, cShade: U.cloudShade, cEdge: U.cloudEdge, disc: U.disc, sun: U.sunDir, pic: { value: 0 } }; // pic: the painted things come in softly once they are there
  const flat = 'gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * p, 1.0 ); gl_Position.z = gl_Position.w * 0.99999;'; // endlessly far: only the direction counts
  const add = (g, o, order) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthWrite: false, ...o, uniforms: { ...uni, ...(o.uniforms || {}) } })); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; group.add(m); return m; };

  // the air: colour from the horizon up, thin high clouds, the sun, at dusk the stars. alpha 0 = open sky (for the rays, see below)
  add(new THREE.SphereGeometry(10, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5 + 0.18 /* from high up the edge of the sea lies lower than from the garden */), { side: THREE.BackSide, blending: THREE.NoBlending, uniforms: { wisps: { value: wisps }, stars: U.stars, open: U.open, brush: U.brush, moonPic: { value: moon }, moon: U.moon, moonAt: U.moonAt, moonSun: U.moonSun, sunny: U.sunny, spin: U.spin },
    vertexShader: `varying vec3 d; void main() { d = position; vec3 p = position; ${flat} }`,
    fragmentShader: `uniform vec3 top, mid, low, disc, skGlow, skSunCol, cLit, skFogCol; uniform sampler2D wisps, brush, moonPic; uniform vec3 moonAt, moonSun; uniform float stars, skTime, open, moon, sunny, spin; varying vec3 d;
      float hash( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }${RIVER}
      void main() { vec3 n = normalize( d ); float y = max( n.y, 0.0 ), s = max( dot( n, disc ), 0.0 ), h = max( dot( normalize( vec3( n.x, 0.0, n.z ) + 0.0001 ), normalize( vec3( disc.x, 0.0, disc.z ) ) ), 0.0 );
        vec2 uv = n.xz / ( y + 0.22 ); float b = texture2D( brush, uv * 0.35 ).g - 0.5, v = y + b * 0.05 * ( 0.3 + y );
        vec3 c = mix( mix( skFogCol, low, 0.45 + 0.55 * h * h ), mid, smoothstep( 0.015, 0.27, v ) ); c = mix( c, top, smoothstep( 0.16, 0.70, v ) ); 
        c = mix( c, low, 0.42 * pow( s, 5.0 ) ); // the side of the sun is lighter
        float w = texture2D( wisps, uv * vec2( 0.20, 0.26 ) + vec2( skTime * 0.0016, 0.13 ) ).r * smoothstep( 0.06, 0.26, y ); c = mix( c, mix( cLit, vec3( 1.0 ), 0.2 * ( 1.0 - stars ) ), w * 0.46 * ( 1.0 - 0.72 * stars ) );
        if ( stars > 0.01 ) { float cs = cos( spin ), sn = sin( spin ), hush = 1.0 - moon * moonSun.y * 0.55 * smoothstep( 0.35, 1.0, dot( n, moonAt ) ); // the stars themselves are points (stars.js); here is the river they lie in
          c += skRiver( vec3( n.x * cs + n.z * sn, n.y, n.z * cs - n.x * sn ), n.y ) * smoothstep( 0.45, 1.0, stars ) * hush;
          float turn = floor( skTime / 19.0 ), q1 = fract( skTime / 19.0 ) * 19.0; if ( stars > 0.6 && q1 < 1.1 ) { // now and then one falls
            float a = hash( vec3( turn, 1.0, 2.0 ) ) * 6.283; vec3 p0 = normalize( vec3( sin( a ), 0.42 + 0.4 * hash( vec3( turn, 5.0, 1.0 ) ), cos( a ) ) ), g = normalize( vec3( cos( a ), -0.42, - sin( a ) ) ); vec3 e = n - p0; float along = dot( e, g ), side = length( e - g * along ), head = q1 * 0.62;
            c += vec3( 0.9, 0.95, 1.0 ) * smoothstep( 0.0035, 0.0, side ) * smoothstep( head - 0.20, head, along ) * step( along, head ) * smoothstep( 1.1, 0.7, q1 ) * 1.3; } }
        if ( moon > 0.01 ) { float m = dot( n, moonAt ); vec3 r = normalize( vec3( - moonAt.z, 0.0, moonAt.x ) ), t = cross( moonAt, r ); vec2 q = vec2( - dot( n, r ), - dot( n, t ) ) / 0.150; float l = m > 0.0 ? length( q ) : 9.0;
          float full = 0.25 + 0.75 * moonSun.y; c += vec3( 0.55, 0.66, 0.95 ) * moon * full * ( exp( - max( l - 1.0, 0.0 ) * 2.2 ) * 0.30 + exp( - max( l - 1.0, 0.0 ) * 0.55 ) * 0.10 ) * smoothstep( 0.0, 0.55, m );
          float lit = l < 1.0 ? smoothstep( -0.06, 0.16, dot( vec3( - q.x, 0.0, sqrt( max( 0.0, 1.0 - l * l ) ) ), vec3( moonSun.x, 0.0, moonSun.z ) ) ) : 0.0; // the moon as it is tonight, and a little earthlight on the rest
          c = mix( c, textureLod( moonPic, clamp( q * 0.485 + 0.5, 0.0, 1.0 ), 0.0 ).rgb * vec3( 1.04, 1.03, 0.98 ) * ( 0.80 + 0.26 * sqrt( max( 0.0, 1.0 - l * l * 0.9 ) ) ) * mix( vec3( 0.030, 0.040, 0.070 ), vec3( 1.0 ), lit ), smoothstep( 1.0, 0.985, l ) * moon ); }
        c += skGlow * ( pow( s, 24.0 ) * 0.28 + pow( s, 180.0 ) * 0.45 ) * ( 0.3 + 0.7 * sunny ) + ( skGlow + 0.5 ) * smoothstep( 0.99925, 0.9996, s ) * 2.2 * sunny;
        gl_FragColor = vec4( c, 1.0 );${END} gl_FragColor.a = open; }` }, 790);

  const level = { value: -40 }; let lift = 0; // how high the sea of clouds lies, and how much higher than in the garden
  // the sea of clouds: real slow hills with the painted puffs on them, to the horizon
  const seaMesh = add(seaGrid(1), { uniforms: { sea: { value: sea }, lit: U.seaLit, dark: U.seaShade, level },
    vertexShader: `uniform sampler2D sea; uniform float skTime, level; varying vec3 w; varying float up;
      void main() { vec3 p = position; p.xz += cameraPosition.xz; float far = length( position.xz ); vec2 q = p.xz + vec2( 1.6, 1.0 ) * skTime;
        float a = textureLod( sea, q * 0.0042, 3.0 ).b, b = textureLod( sea, q.yx * 0.00135 + 0.3, 3.0 ).b; up = a * 0.55 + b * 0.45; float grow = 1.0 + smoothstep( 120.0, 900.0, far ) * 1.6;
        p.y = level + ( a - 0.5 ) * 12.0 * grow + ( b - 0.5 ) * 20.0 * grow; w = p; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9996 ); }`,
    fragmentShader: `${PARS} uniform sampler2D sea; uniform vec3 lit, dark, low, cEdge, cMid; varying vec3 w; varying float up;
      void main() { vec2 q = w.xz + vec2( 1.6, 1.0 ) * skTime; float l = distance( w, cameraPosition ); vec3 a = texture2D( sea, q * 0.0042, 1.6 ).xyz, b = texture2D( sea, q * 0.0131 + vec2( skTime * 0.004, 0.2 ), 1.4 ).xyz, e = texture2D( sea, q.yx * 0.00135 + 0.3, 1.5 ).xyz;
        vec2 g = ( a.xy - 0.5 ) * 0.9 + ( b.xy - 0.5 ) * 0.55 * smoothstep( 420.0, 40.0, l ) + ( e.yx - 0.5 ) * 0.7; vec3 n = normalize( vec3( g.x, 0.75, - g.y ) );
        float h = a.z * 0.42 + b.z * 0.22 + e.z * 0.36, k = dot( n, skSun ) * 0.5 + 0.5; vec3 c = mix( mix( dark, cMid, 0.35 ), lit, 0.10 + 0.30 * smoothstep( 0.60, 0.98, k ) + 0.28 * smoothstep( 0.35, 0.85, h ) );
        vec3 d = normalize( w - cameraPosition ); float s = max( dot( normalize( vec3( d.x, 0.0, d.z ) ), normalize( vec3( skSun.x, 0.0, skSun.z ) ) ), 0.0 ); c += cEdge * s * s * 0.10 * h;
        c = mix( c, mix( skFogCol, low, 0.45 + 0.55 * s * s ), 1.0 - exp( - l * l / 260000.0 - l / 1500.0 ) ); gl_FragColor = vec4( c, 1.0 );${END} }` }, 800);

  // the wall of clouds at the edge of the world, in two rows
  const ring = (n, y0, y1, rep) => { const g = new THREE.CylinderGeometry(10, 10, 1, n, 1, true), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = p.getY(i) > 0 ? 1 : 0; p.setY(i, 10 * Math.tan((k ? y1 : y0) * Math.PI / 180)); u.setXY(i, u.getX(i) * rep, k); } return g; };
  const round = `varying vec2 v; varying vec3 s, d; uniform vec3 disc, sun; uniform float turn; void main() { v = uv; v.x += turn; d = position; vec3 p = position, f = normalize( vec3( p.x, 0.0, p.z ) ); s = vec3( dot( sun, vec3( - f.z, 0.0, f.x ) ), sun.y, - dot( sun, f ) ); ${flat} }`;
  const see = { transparent: true, side: THREE.BackSide };
  const cards = (list, o, order) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const k in list) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list[k]), 4)); g.instanceCount = Object.values(list)[0].length / 4; return add(g, { transparent: true, ...o }, order); };
  const rect = ([x, y, w, h]) => [x / 2048, 1 - (y + h) / 1024, w / 2048, h / 1024];

  // All that is endlessly far and see-through is ONE draw. What is in it lies in the order in which it is painted: high towers of cloud, the back wall, far showers with the light of a low sun
  // through the gaps, the high clouds, the front wall. kind: 0 towers, 1 back wall, 2 front wall, 3 a high cloud, 4 the showers. In the old gardens there are no towers and showers (wide 0), and hills
  // and trees stand behind the front wall, so there that one is drawn by itself
  const turns = { value: V(0.11, 0, 0.4) }, wide = { value: 1 }; let front, wall;
  { const P = [], UV = [], B = [], K = [], I = []; let split = 0;
    const row = (y0, y1, rep, kind, haze) => { const g = ring(64, y0, y1, rep), p = g.attributes.position, u = g.attributes.uv, x = g.index.array, o = K.length; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); UV.push(u.getX(i), u.getY(i)); B.push(0, 0, -1, haze); K.push(kind); } for (let i = 0; i < x.length; i += 3) I.push(o + x[i], o + x[i + 2], o + x[i + 1]); /* seen from inside */ g.dispose(); };
    row(-2, 19, 3, 0, 0.52); row(-3.2, 10.5, 5, 1, 0.42); row(-1.5, 15, 1, 4, 0);
    for (const [k, az, el, wd, sp, fl] of HIGH) { const w = 2 * Math.tan(wd * Math.PI / 360), h = w * CLOUD[k][3] / CLOUD[k][2], r = rect(CLOUD[k]), o = K.length; for (const [x, y] of [[0, 1], [1, 1], [0, 0], [1, 0]]) { P.push(az * Math.PI / 180, el * Math.PI / 180, sp); UV.push(r[0] + (fl ? 1 - x : x) * r[2], r[1] + y * r[3]); B.push((x - 0.5) * w, (y - 0.5) * h, fl ? -1 : 1, clamp(0.34 - el * 0.011, 0, 0.3)); K.push(3); } I.push(o, o + 2, o + 1, o + 2, o + 3, o + 1); }
    split = I.length; row(-5, 8.5, 6, 2, 0.16);
    const g = new THREE.BufferGeometry(), g2 = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', P, 3], ['uv', UV, 2], ['cB', B, 4], ['kind', K, 1]]) { const a = new THREE.Float32BufferAttribute(l, k); g.setAttribute(n, a); g2.setAttribute(n, a); } g.setIndex(I); g2.setIndex(g.index); g2.setDrawRange(split, Infinity);
    wall = add(g, { transparent: true, uniforms: { wallPic: { value: bank }, map: { value: clouds }, stars: U.stars, rain: U.rain, sunny: U.sunny, turns, wide },
      vertexShader: `attribute vec4 cB; attribute float kind; uniform vec3 sun, turns; uniform float skTime, wide; varying vec2 v; varying vec3 s, d, k;
        void main() { vec3 p = position; v = uv; k = vec3( cB.zw, kind );
          if ( kind > 2.5 && kind < 3.5 ) { float a = p.x + skTime * 0.0011 * p.z, e = p.y; vec3 f = vec3( sin( a ) * cos( e ), sin( e ), - cos( a ) * cos( e ) ), r = vec3( cos( a ), 0.0, sin( a ) ), u = cross( r, f ); p = f + r * cB.x + u * cB.y; s = vec3( dot( sun, r ), dot( sun, u ), - dot( sun, f ) ); }
          else { vec3 f = normalize( vec3( p.x, 0.0, p.z ) ); s = vec3( dot( sun, vec3( - f.z, 0.0, f.x ) ), sun.y, - dot( sun, f ) ); v.x += kind < 0.5 ? turns.x : kind < 1.5 ? turns.y : kind < 2.5 ? turns.z : 0.0; }
          d = p; ${flat} if ( wide < 0.5 && ( kind < 0.5 || kind > 3.5 ) ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); }`,
      fragmentShader: `${CLOUDLIGHT} uniform sampler2D wallPic, map, skBrush; uniform vec3 disc, skFogCol, skGlow; uniform float skTime, stars, rain, sunny; varying vec2 v; varying vec3 s, d, k;
        void main() { vec3 n = normalize( d ), c; float o;
          if ( k.z > 3.5 ) { float a = ( v.x + skTime * 0.00025 ) * 6.28318, w = sin( a * 3.0 + 1.0 ) * 0.6 + sin( a * 5.0 + 2.2 ) * 0.4, m = smoothstep( 0.35 - 0.6 * rain, 0.95, w );
            float b = texture2D( skBrush, vec2( v.x * 7.0 + v.y * 0.22, v.y * 0.10 - skTime * 0.006 ) ).r, f = smoothstep( 0.02, 0.22, v.y ) * smoothstep( 0.98, 0.50, v.y ), h = m * f * ( 0.30 + 0.70 * smoothstep( 0.35, 0.75, b ) ) * ( 0.34 + 0.30 * rain );
            vec3 r = normalize( vec3( - disc.z, 0.0001, disc.x ) ); vec2 q = vec2( dot( n, r ), n.y - disc.y ); float l = length( q ), ray = texture2D( skBrush, vec2( atan( q.x, - q.y ) * 0.55, 0.2 + skTime * 0.0015 ) ).g; float g = max( 0.0, dot( n, disc ) ) * exp( - l * 2.6 ) * smoothstep( 0.42, 0.66, ray ) * smoothstep( 0.0, 0.3, v.y ) * smoothstep( 1.0, 0.7, v.y ) * smoothstep( 0.85, 0.35, disc.y ) * sunny * ( 1.0 - rain ) * 0.42;
            c = mix( mix( cShade, cMid, 0.45 ), skFogCol, 0.45 ); o = h + g - h * g; if ( o < 0.004 ) discard; c = mix( c, mix( low, skGlow, 0.5 ), g / o ); }
          else { bool high = k.z > 2.5; vec4 t; if ( high ) t = texture2D( map, v ); else t = texture2D( wallPic, v ); if ( t.a < 0.01 ) discard; float q = pow( max( dot( n, disc ), 0.0 ), 6.0 ); c = skCloud( t, normalize( s ), k.x, q, k.y );
            if ( high ) o = t.a * ( 1.0 - 0.80 * stars ); else { c = mix( c, mix( skFogCol, low, 0.45 + 0.55 * q ), smoothstep( 0.42, 0.02, v.y ) ); o = t.a * smoothstep( 0.0, 0.16, v.y ); } }
          gl_FragColor = vec4( c, o * pic );${END} }` }, -92);
    front = new THREE.Mesh(g2, wall.material); front.frustumCulled = false; front.renderOrder = -84; front.matrixAutoUpdate = false; front.visible = false; group.add(front); wall.userData.split = split; }

  // big clouds rising out of the sea; they stand in the world, and those you left behind come back in front of you
  // two sets: big ones over a wide field, small ones close by
  const FIELD = 1100, CLOSE = 420, N1 = 110, N2 = 70, NB = N1 + N2, B0 = [], bA = new Float32Array(NB * 4), bB = new Float32Array(NB * 4), bC = new Float32Array(NB * 4), dist = new Float32Array(NB), order = Array.from({ length: NB }, (_, i) => i);
  { const R = dice(41); for (let i = 0; i < NB; i++) { const big = i < N1, k = Math.floor(R() * 5), n = big ? 11 : 9, j = big ? i : i - N1, T = big ? FIELD : CLOSE, w = big ? 70 + R() * R() * 150 : 30 + R() * 44; B0.push({ T, x: (j % n + R() * 0.95) / n * T, z: (Math.floor(j / n) + R() * 0.95) / (big ? 10 : 8) * T, w, h: w * CLOUD[k][3] / CLOUD[k][2] * (0.72 + 0.3 * R()), y: (big ? -44 : -45) + R() * 8, r: rect(CLOUD[k]), fl: R() < 0.5 ? -1 : 1 }); } }
  const billow = cards({ cA: bA, cB: bB, cC: bC }, { uniforms: { map: { value: clouds }, lit: U.seaLit, dark: U.seaShade },
    vertexShader: `attribute vec4 cA, cB, cC; uniform vec3 sun; varying vec2 v; varying vec3 s, d; varying vec3 k;
      void main() { vec3 o = cA.xyz, f = o - cameraPosition; f.y = 0.0; f = normalize( f ); vec3 r = vec3( - f.z, 0.0, f.x ), w = o + r * position.x * cA.w; w.y += ( position.y + 0.28 ) * cB.x; v = cC.xy + vec2( cB.y > 0.0 ? uv.x : 1.0 - uv.x, uv.y ) * cC.zw;
        s = vec3( dot( sun, r ), sun.y, - dot( sun, f ) ); d = w - cameraPosition; k = vec3( cB.y, uv.y, cB.z ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9995 ); }`,
    fragmentShader: `${CLOUDLIGHT} uniform sampler2D map; uniform vec3 disc, skFogCol, lit, dark; varying vec2 v; varying vec3 s, d; varying vec3 k; void main() { vec4 t = texture2D( map, v ); float a = t.a * k.z; if ( a < 0.01 ) discard; float l = length( d ), q = pow( max( dot( d / l, disc ), 0.0 ), 6.0 );
      vec3 c = skCloud( t, normalize( s ), k.x, q, 0.0 ); c = mix( c, mix( mix( dark, cMid, 0.35 ), lit, 0.35 ), smoothstep( 0.58, 0.22, k.y ) * 0.9 ); c = mix( c, mix( skFogCol, low, 0.45 + 0.55 * q ), 1.0 - exp( - l * l / 420000.0 - l / 1900.0 ) ); gl_FragColor = vec4( c, a * smoothstep( 0.10, 0.42, k.y ) * pic );${END} }` }, -82);
  const bg = billow.geometry; for (const k of ['cA', 'cB', 'cC']) bg.attributes[k].setUsage(THREE.DynamicDrawUsage);
  // the lands far away (part(list): their groups): a cloud that comes before one bows down under it, so each stays in sight and seems to rest on the clouds.
  // They drift slowly: one in six is looked at again in every picture
  // and the wide land you are on (own: C.turtle, only from size 1.5 on, a small one has none under it): what drifts under its shell keeps its head below it
  let own = null; const beneath = (x, z, w) => { if (!own) return false; const c = Math.cos(own.yaw), s = Math.sin(own.yaw), a = x - own.x, b = z - own.z, m = w * 0.5 + 6; return Math.hypot((a * c - b * s) / (92 * own.size + m), (a * s + b * c) / (72 * own.size + m)) < 1; }, ROOF = -16;
  let lands = [], tick = 0; const WIDE = 105, UNDER = 30; // half a turtle with some air, and from its middle down to where the clouds begin, m
  const bow = (eye, px, pz, d, w, y, h) => { let out = h; for (const l of lands) { const x = l.position.x - eye.x, z = l.position.z - eye.z, D = Math.hypot(x, z); if (d > D + 40 || d < 1) continue; const c = (px * x + pz * z) / (d * D); if (c < 0.6) continue; const off = Math.acos(Math.min(1, c)) - Math.atan(WIDE * (l.scale?.x || 1) / D) - Math.atan(w * 0.5 / d); if (off > 0.09) continue; const top = eye.y + (l.position.y - UNDER - eye.y) / D * d, k = 1 - clamp(off / 0.09); out = Math.min(out, h + (Math.max(h * 0.16, Math.min(h, (top - y) / 0.78)) - h) * k * k * (3 - 2 * k)); } return out; };
  function drift(eye) { // farthest first, because they cover each other
    const t = U.time.value; tick++; for (let i = 0; i < NB; i++) { const b = B0[i], T = b.T, px = mod(b.x + t * 1.6 - eye.x + T / 2, T) - T / 2, pz = mod(b.z + t * 1.0 - eye.z + T / 2, T) - T / 2; b.px = px + eye.x; b.pz = pz + eye.z; dist[i] = Math.sqrt(px * px + pz * pz); }
    for (let i = 1; i < NB; i++) { const q = order[i]; let j = i - 1; while (j >= 0 && dist[order[j]] < dist[q]) { order[j + 1] = order[j]; j--; } order[j + 1] = q; }
    const A = bg.attributes.cA.array, B = bg.attributes.cB.array, C = bg.attributes.cC.array, few = tier().name === 'low';
    for (let i = 0; i < NB; i++) { const n = order[i], b = B0[n], q = i * 4, d = dist[n], big = b.T === FIELD ? 0.62 + d / 520 : few ? 0 : 1; A[q] = b.px; A[q + 1] = b.y + lift; A[q + 2] = b.pz; const h = Math.max(b.h * big, 0.001), low = h * (b.low = !lands.length ? 1 : b.low === undefined || (n + tick) % 6 === 0 ? bow(eye, b.px - eye.x, b.pz - eye.z, d, b.w * big, b.y + lift, h) / h : b.low) * (beneath(b.px, b.pz, b.w * big) ? clamp((own.y + ROOF - b.y - lift) / (0.78 * h), 0.02, 1) : 1); A[q + 3] = b.w * big * (0.55 + 0.45 * low / h); B[q] = low; B[q + 1] = b.fl; B[q + 2] = clamp((d - b.w * 0.42 - 8) / 30) * clamp((b.T / 2 - d) / 60); C[q] = b.r[0]; C[q + 1] = b.r[1]; C[q + 2] = b.r[2]; C[q + 3] = b.r[3]; }
    bg.attributes.cA.needsUpdate = bg.attributes.cB.needsUpdate = bg.attributes.cC.needsUpdate = true;
  }

  // the old gardens: hills like towers at the edge of the world, the golden tree and islands far away. They stand in the world itself, so they pass by as you go.
  // Made (and fetched) only when such a garden is built
  let old = null; function scenery() {
    const [far] = picture('far', { srgb: true, ...$ }), [hills] = picture('hills', { wrap: 1, ...$ }), made = [];
    made.push(add(ring(64, -2.5, 13, 3), { ...see, uniforms: { map: { value: hills }, turn: { value: 0.23 } }, vertexShader: round,
      fragmentShader: `uniform float pic; uniform sampler2D map; uniform vec3 mid, low, skShade, skFogCol, skSunCol; varying vec2 v; varying vec3 s, d; void main() { vec4 t = texture2D( map, v ); if ( t.a < 0.01 ) discard; float side = 1.0 - t.r, l = smoothstep( 0.38, 0.62, ( side - 0.5 ) * sign( s.x ) * min( 1.0, abs( s.x ) * 2.5 ) + 0.5 + ( t.g - 0.5 ) * 0.8 );
        vec3 c = mix( skShade * vec3( 0.42, 0.55, 0.66 ), skFogCol * vec3( 0.66, 0.78, 0.78 ), l * 0.75 ); c = mix( c, skFogCol, mix( 0.62, 0.36, t.b ) + 0.5 * smoothstep( 0.62, 0.12, v.y ) ); gl_FragColor = vec4( c, t.a * smoothstep( 0.02, 0.22, v.y ) * pic );${END} }` }, -88));
    const things = (list, order) => cards({ cA: list.flatMap(([x, y, z, w]) => [x, y, z, w]), cB: list.flatMap(([, , , w, , , pw, ph, hz, fl]) => [w * ph / pw, hz, fl ? -1 : 1, 0]), cC: list.flatMap(([, , , , x, y, w, h]) => rect([x, y, w, h])) }, { uniforms: { map: { value: far }, stars: U.stars },
      vertexShader: `attribute vec4 cA, cB, cC; uniform float skTime; varying vec2 v; varying vec3 w; varying vec3 k;
        void main() { vec3 o = cA.xyz, f = o - cameraPosition; f.y = 0.0; f = normalize( f ); vec3 r = vec3( - f.z, 0.0, f.x ); o.y += sin( skTime * 0.22 + o.x ) * 0.010 * cA.w * step( cA.w, 300.0 ); w = o + r * position.x * cA.w; w.y += position.y * cB.x;
          v = cC.xy + vec2( cB.z > 0.0 ? uv.x : 1.0 - uv.x, uv.y ) * cC.zw; k = vec3( cB.y, uv.y, step( 300.0, cA.w ) ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9998 ); }`,
      fragmentShader: `${PARS} uniform sampler2D map; uniform vec3 low; uniform float stars, pic; varying vec2 v; varying vec3 w; varying vec3 k; void main() { vec4 t = texture2D( map, v ); if ( t.a < 0.02 ) discard; float l = dot( t.rgb, vec3( 0.3, 0.59, 0.11 ) );
        vec3 day = mix( skShade * 1.5 + 0.10 * ( 1.0 - 0.94 * skNight ), skSunCol * 1.12, smoothstep( 0.02, 0.36, l ) ), c = pow( t.rgb, vec3( mix( 0.86, 1.12, k.z ) ) ) * day; // the painted light, in the colour of the hour
        c += t.rgb * vec3( 1.0, 0.72, 0.40 ) * stars * smoothstep( 0.45, 0.75, t.r - t.b * 0.6 ) * k.z * 0.55; // at dusk the crown glows from its own lanterns
        vec3 d = normalize( w - cameraPosition ); float s = pow( max( dot( normalize( vec3( d.x, 0.0, d.z ) ), normalize( vec3( skSun.x, 0.0, skSun.z ) ) ), 0.0 ), 4.0 ); vec3 air = mix( skFogCol, low, 0.35 + 0.5 * s );
        float hz = k.x + ( 1.0 - k.x ) * smoothstep( 0.46, 0.04, k.y ) * mix( 0.62, 0.85, k.z ); gl_FragColor = vec4( mix( c, air, hz ), t.a * pic );${END} }` }, order);
    made.push(things(FAR.slice(0, 1), -87), things(FAR.slice(1).sort((a, b) => a[2] - b[2]), -80)); return { made, dispose() { far.dispose(); hills.dispose(); } };
  }

  let grade = 1;
  // shafts of light: soft cards along the way the sun shines, standing in the world. They have their own places (rays(list)) or stand here and there round the player.
  const NR = 12; let spots = null; const rank = (a, b) => a.q - b.q;
  const shafts = cards({ cA: new Float32Array(NR * 4), cB: new Float32Array(NR * 4) }, { side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { rays: U.rays },
    vertexShader: `attribute vec4 cA, cB; uniform float skTime; uniform vec3 skSun; varying vec3 k; varying float n; void main() { vec3 o = cA.xyz, f = normalize( o - cameraPosition ), r = normalize( cross( skSun, f ) ); float t = uv.y; vec3 w = o + skSun * t * cB.x + r * position.x * cA.w * ( 1.25 - 0.5 * t ); k = vec3( uv, cB.y );
      n = smoothstep( 5.0, 16.0, distance( o + skSun * cB.x * 0.4, cameraPosition ) ) * ( 0.65 + 0.35 * sin( skTime * ( 0.23 + cB.y * 0.12 ) + cB.y * 40.0 ) ) * cB.z; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }`,
    fragmentShader: `uniform sampler2D skBrush; uniform vec3 skSunCol, skGlow; uniform float rays, skTime; varying vec3 k; varying float n; void main() { float x = abs( k.x * 2.0 - 1.0 ), a = 1.0 - x * x; a *= a; float s = texture2D( skBrush, vec2( k.x * 0.55 + k.z * 3.7 + skTime * 0.004, 0.31 + k.z ), 2.0 ).g; a *= smoothstep( 0.0, 0.22, k.y ) * smoothstep( 1.0, 0.15, k.y ) * ( 0.15 + 1.5 * s * s );
      gl_FragColor = vec4( ( skSunCol * 0.6 + skGlow * 0.4 ) * a * n * rays * 0.13, 1.0 );${END} }` }, 60); shafts.geometry.attributes.cA.setUsage(THREE.DynamicDrawUsage); shafts.geometry.attributes.cB.setUsage(THREE.DynamicDrawUsage);
  const chance = (a, b, c) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return q - Math.floor(q); };
  let vx = 0, vz = -1; // where the lens looks, over the ground
  function shine(me) {
    const on = tier().rays > 0; shafts.visible = on; if (!on) return; const a = shafts.geometry.attributes.cA.array, b = shafts.geometry.attributes.cB.array;
    if (spots) { for (const l of spots) l.q = (l.x - me.x) ** 2 + (l.z - me.z) ** 2; spots.sort(rank); }
    for (let i = 0; i < NR; i++) { const q = i * 4;
      if (spots) { const l = spots[i]; if (!l) { b[q + 2] = 0; continue; } a[q] = l.x; a[q + 1] = l.y; a[q + 2] = l.z; a[q + 3] = l.w || 3; b[q] = l.h || 24; b[q + 1] = chance(l.x, l.z, 1); b[q + 2] = (l.power ?? 1) * clamp(2 - Math.sqrt(l.q) / 32); continue; }
      const cx = Math.floor((me.x + vx * 20) / 17) + i % 3 - 1, cz = Math.floor((me.z + vz * 20) / 15) - (i / 3 | 0) + (vz > -0.5 ? 1 : 0) + (vz > 0.5 ? 1 : 0), u = chance(cx, cz, 1), v = chance(cx, cz, 2), w = chance(cx, cz, 3), x = (cx + u) * 17, z = (cz + v) * 15, d = Math.hypot(x - me.x - vx * 18, z - me.z - vz * 18) * 0.9; // a place that is always the same
      a[q] = x; a[q + 1] = me.y - 2.5; a[q + 2] = z; a[q + 3] = 0.9 + w * 2.2; b[q] = 26 + u * 12; b[q + 1] = w; b[q + 2] = clamp((40 - d) / 12) * clamp(w * 3 - 1.1); }
    shafts.geometry.attributes.cA.needsUpdate = shafts.geometry.attributes.cB.needsUpdate = true;
  }

  let there = 0; const ready = Promise.all([p1, p2, p3, p4]).then(() => { there = 1; return true; });
  return { group, ready, come() { uni.pic.value = 1; }, part(l) { lands = l || []; for (const b of B0) b.low = undefined; }, under(t) { own = t?.size > 1.5 ? t : null; }, rays(l) { spots = l && l.length ? l.map(q => ({ ...q, q: 0 })) : null; }, open(v, up = 0) { if (v) wide.value = 1; else old ||= scenery(), wide.value = 0; front.visible = !v; wall.geometry.setDrawRange(0, v ? Infinity : wall.userData.split); for (const m of old?.made || []) m.visible = !v; lift = up; level.value = -40 + up; }, sink(v) { lift = v; level.value = -40 + v; }, way(x, z) { vx = x; vz = z; },
    update(eye, me, dt) { const t = U.time.value; if (there) uni.pic.value = Math.min(1, uni.pic.value + dt * 1.4); shine(me); drift(eye); turns.value.y = t * 0.00035; turns.value.z = -t * 0.0006 + 0.4; const g = tier().sea; if (g !== grade) { grade = g; seaMesh.geometry.dispose(); seaMesh.geometry = seaGrid(g); } },
    dispose() { old?.dispose(); for (const t of [clouds, bank, sea, wisps]) t.dispose(); group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } };
}
// rings round the camera, each wider than the one before
function seaGrid(q) {
  const R = Math.round(46 * q), A = Math.round(84 * q), p = [], x = []; for (let i = 0; i <= R; i++) { const r = 8 * Math.pow(2600 / 8, i / R); for (let j = 0; j < A; j++) { const a = (j + (i % 2) * 0.5) / A * Math.PI * 2; p.push(Math.sin(a) * r, 0, Math.cos(a) * r); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, c = a + A, d = b + A; if (i % 2) x.push(a, c, d, a, d, b); else x.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(x); return g;
}

// ================================================================== the best quality: light that spills and rays behind things
// scene in full light -> a quarter of it: what is brighter than paper, and the open sky round the sun -> blurred -> all together
function createPost(renderer, scene, camera, U) {
  const F = THREE.HalfFloatType, opt = { type: F, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { ...opt, ...o });
  const full = target({ depthBuffer: true, samples: 4 }), a1 = target(), a2 = target(), b1 = target(), b2 = target(), r1 = target(), r2 = target();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(), stage = new THREE.Scene(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const quad = new THREE.Mesh(tri); quad.frustumCulled = false; stage.add(quad);
  const pass = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'varying vec2 v;\n' + fragmentShader, ...o });
  const T = t => ({ value: t }), px = { value: new THREE.Vector2() }, sun = { value: V() }, step = { value: new THREE.Vector2() };
  const bright = pass({ t: T(full.texture), px }, 'uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3( 0.0 ); for ( int i = 0; i < 4; i++ ) { vec3 q = min( texture2D( t, v + px * vec2( i < 2 ? -1.0 : 1.0, mod( float( i ), 2.0 ) * 2.0 - 1.0 ) ).rgb, vec3( 6.0 ) ); float l = max( q.r, max( q.g, q.b ) ); c += q * smoothstep( 0.92, 1.7, l ); } gl_FragColor = vec4( c * 0.25, 1.0 ); }');
  const blur = pass({ t: T(null), step }, 'uniform sampler2D t; uniform vec2 step; void main() { vec3 c = texture2D( t, v ).rgb * 0.227; c += ( texture2D( t, v + step * 1.385 ).rgb + texture2D( t, v - step * 1.385 ).rgb ) * 0.316; c += ( texture2D( t, v + step * 3.231 ).rgb + texture2D( t, v - step * 3.231 ).rgb ) * 0.0703; gl_FragColor = vec4( c, 1.0 ); }');
  const open = pass({ t: T(full.texture), sun, px, wide: T(1) }, 'uniform sampler2D t; uniform vec3 sun; uniform float wide; void main() { vec4 q = texture2D( t, v ); vec2 d = ( v - sun.xy ) * vec2( wide, 1.0 ); float n = exp( - dot( d, d ) * 5.0 ); gl_FragColor = vec4( vec3( ( 1.0 - clamp( q.a, 0.0, 1.0 ) ) * n * 0.8 + n * n * smoothstep( 0.8, 1.4, q.r ) * 0.35 ), 1.0 ); }');
  const reach = pass({ t: T(null), sun, len: T(0.12) }, 'uniform sampler2D t; uniform vec3 sun; uniform float len; void main() { vec2 d = ( sun.xy - v ) * len; float c = 0.0, w = 0.0; for ( int i = 0; i < 7; i++ ) { float k = 1.0 - float( i ) * 0.10; c += texture2D( t, v + d * float( i ) ).r * k; w += k; } gl_FragColor = vec4( vec3( c / w ), 1.0 ); }');
  const all = pass({ t: T(full.texture), a: T(a1.texture), b: T(b1.texture), r: T(r1.texture), sun, glow: U.glow, sc: U.sunCol, rays: U.rays, time: U.time },
    `uniform sampler2D t, a, b, r; uniform vec3 sun, glow, sc; uniform float rays, time; void main() { vec3 c = texture2D( t, v ).rgb; c += texture2D( a, v ).rgb * 0.16 + texture2D( b, v ).rgb * 0.20; float q = texture2D( r, v ).r * sun.z * rays; c += ( glow * 0.6 + sc * 0.4 ) * q * 0.55 * ( 1.0 - 0.5 * clamp( dot( c, vec3( 0.33 ) ), 0.0, 1.0 ) );
      gl_FragColor = vec4( c, 1.0 );${END} gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0; }`, { toneMapped: true }); // the last: a grain you cannot see, against steps in the sky
  const size = new THREE.Vector2(), p = V(), fwd = V();
  const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(stage, cam); };
  const soft = (x, y, k) => { blur.uniforms.t.value = x.texture; step.value.set(k / x.width, 0); draw(blur, y); blur.uniforms.t.value = y.texture; step.value.set(0, k / x.height); draw(blur, x); };
  return { full,
    resize() { renderer.getDrawingBufferSize(size); const w = Math.max(8, size.x), h = Math.max(8, size.y); full.setSize(w, h); for (const [n, l] of [[4, [a1, a2, r1, r2]], [10, [b1, b2]]]) for (const t of l) t.setSize(Math.ceil(w / n), Math.ceil(h / n)); px.value.set(1.2 / w, 1.2 / h); open.uniforms.wide.value = w / h; },
    render() {
      const info = renderer.info, was = info.autoReset; info.autoReset = false; if (was) info.reset(); U.open.value = 0;
      renderer.setRenderTarget(full); renderer.render(scene, camera); U.open.value = 1;
      draw(bright, a1); soft(a1, a2, 1); blur.uniforms.t.value = a1.texture; step.value.set(1.6 / a1.width, 0); draw(blur, b1); soft(b1, b2, 1.3); soft(b1, b2, 2.1);
      camera.getWorldDirection(fwd); const front = fwd.dot(U.disc.value); p.copy(U.disc.value).multiplyScalar(500).add(camera.getWorldPosition(sun.value)).project(camera); const x = p.x * 0.5 + 0.5, y = p.y * 0.5 + 0.5, k = front > 0.05 ? clamp((front - 0.05) * 3) * clamp((1.9 - Math.max(Math.abs(p.x), Math.abs(p.y))) / 0.8) : 0; sun.value.set(x, y, k);
      if (k > 0.01) { draw(open, r1); reach.uniforms.t.value = r1.texture; reach.uniforms.len.value = 0.024; draw(reach, r2); reach.uniforms.t.value = r2.texture; reach.uniforms.len.value = 0.10; draw(reach, r1); }
      draw(all, null); renderer.setRenderTarget(null); info.autoReset = was;
    },
    dispose() { for (const t of [full, a1, a2, b1, b2, r1, r2]) t.dispose(); for (const m of [bright, blur, open, reach, all]) m.dispose(); tri.dispose(); },
  };
}

// Scenery is what stood in the land when the fight began (land), and what says so itself (userData.scenery). Whatever comes after that belongs to the
// fight, marked or not, and an animal is never scenery during a fight: so nobody can stay unseen because somebody forgot a mark.
const SCENERY = /^(habitat|boat|lt_|practice)/;
export const isScenery = (root, fight, land = null) => !!root.userData.scenery || SCENERY.test(root.name) || !root.userData.first && (!fight || !/^beast/.test(root.name) && (!land || land.has(root)));

// ================================================================== the look
const BODIES = 6, GLOWS = 256;
export function createLook(renderer, scene, camera, { tier = 'medium', lean = 0 } = {}) {
  const of = t => { const q = TIERS[t]; return q && lean ? { ...q, dpr: Math.min(q.dpr, lean > 1 ? 1.5 : 1.8), shadow: Math.min(q.shadow, 768) } : q; }; // lean: this phone lost its graphics card before
  let T = of(tier) || of('medium'), W = 1, H = 1, D = 1, shown = false, post = null;
  const c = h => ({ value: new Color(h) }), own = [];
  const U = { time: { value: 0 }, sunDir: { value: V(0.4, 0.7, 0.4).normalize() }, sunCol: c('#fff'), shade: c('#889'), skyTop: c('#27c'), skyMid: c('#7be'), skyLow: c('#fed'), fogCol: c('#cde'), fogNear: { value: 40 }, fogFar: { value: 600 }, me: { value: V() }, wind: { value: V(0.8, -0.6, 1) },
    up: c('#acf'), down: c('#ab8'), rim: c('#fff'), glow: c('#fed'), cloudLit: c('#fff'), cloudMid: c('#cde'), cloudShade: c('#89d'), cloudEdge: c('#fed'), seaLit: c('#fff'), seaShade: c('#9be'), fogN: { value: new Vector4(40, 600, -14, -46) }, lamps: { value: [new Vector4(), new Vector4(), new Vector4()] }, brush: { value: brushPicture() }, rays: { value: 1 }, stars: { value: 0 }, disc: { value: V(0, 1, 0) }, open: { value: 1 },
    moonAt: { value: V(0, 0.4, -0.9).normalize() }, moon: { value: 0 }, sunny: { value: 1 }, way: { value: V(0, 0, -1) }, rain: { value: 0 }, night: { value: 0 }, dark: { value: 0 }, eve: { value: 0 }, spin: { value: 0 }, moonSun: { value: V(...moonSun(Date.now())) }, mine: { value: new Vector4(0, -999, 0, 0) }, glows: { value: null }, glowBox: { value: new Vector4(0, 0, 0, 0) }, bodies: { value: Array.from({ length: BODIES }, () => new Vector4(0, -999, 0, 0)) } }; // bodies: who bends the grass, x y z and how wide
  shared = { low: T.name === 'low', u: { skSun: U.sunDir, skSunCol: U.sunCol, skShade: U.shade, skUp: U.up, skDown: U.down, skRim: U.rim, skFogCol: U.fogCol, skGlow: U.glow, skFogN: U.fogN, skTime: U.time, skWind: U.wind, skMe: U.me, skBrush: U.brush, skLamps: U.lamps, skNight: U.dark, skEve: U.eve, skMine: U.mine, skGlows: U.glows, skGlowBox: U.glowBox } };
  { const n = GLOWS, t = U.glows.value = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (renderer.debug) renderer.debug.checkShaderErrors = /^(localhost|127\.|\[)/.test(globalThis.location?.hostname || 'localhost'); // to ask for the errors is to wait for the card, three times for every program: only where it is made and tested
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.fog = new THREE.Fog('#cde', 40, 600); // for simple materials of others; ours have a better one

  const sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#888', 1.2);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; scene.add(sun, sun.target, hemi);

  // ---------------------------------------------------------------- materials
  const mats = new Map(), lines = new Map();
  function toon(o = {}) {
    const col = o.color === undefined ? '#ffffff' : o.color, key = JSON.stringify([o.kind, o.map?.uuid, new Color(col).getHexString(), !!o.vertexColors, o.side ?? 0, o.alphaTest || 0, o.sway || 0, o.rim ?? 1, o.glow || 0, !!o.face, o.fwd, o.gloss ?? 1, !!o.transparent, o.opacity ?? 1]);
    if (mats.has(key)) return mats.get(key);
    const m = new Toon(o.kind ? o : { ...o, kind: 'plain' }); m.color.set(col); m.map = o.map || null; m.vertexColors = !!o.vertexColors; m.side = o.side ?? THREE.FrontSide; m.alphaTest = o.alphaTest || 0; m.transparent = !!o.transparent; m.opacity = o.opacity ?? 1; m.shadowSide = o.shadowSide ?? null; m.name = o.kind || 'plain';
    mats.set(key, m); return m;
  }
  // width 1 = a normal line; the line hangs on the mesh and moves with it
  function outline(mesh, width = 1) {
    const wide = width > 0 && width < 0.2 ? width / 0.012 : width, src = [].concat(mesh.material)[0], g = mesh.geometry; smoothNormals(g);
    const key = [src.map?.uuid, src.color?.getHexString(), src.vertexColors, src.alphaTest, wide].join(); let m = lines.get(key);
    if (!m) { m = new Line({ color: src.color?.clone() || '#fff', map: src.map || null, vertexColors: !!src.vertexColors, alphaTest: src.alphaTest || 0 }); m.wide.value = wide; lines.set(key, m); }
    let o;
    if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(g, m); o.bind(mesh.skeleton, mesh.bindMatrix); o.bindMode = mesh.bindMode; }
    else if (mesh.isInstancedMesh) { o = new THREE.InstancedMesh(g, m, 1); o.instanceMatrix = mesh.instanceMatrix; o.instanceColor = mesh.instanceColor; o.onBeforeRender = () => { o.count = mesh.count; o.instanceColor = mesh.instanceColor; }; }
    else o = new THREE.Mesh(g, m);
    if (mesh.morphTargetInfluences) { o.morphTargetInfluences = mesh.morphTargetInfluences; o.morphTargetDictionary = mesh.morphTargetDictionary; }
    o.frustumCulled = mesh.frustumCulled; o.castShadow = o.receiveShadow = false; o.name = 'line'; o.userData.line = true; o.raycast = () => {};
    const up = o.updateMatrixWorld; o.updateMatrixWorld = f => { up.call(o, f); o.matrixWorld.copy(mesh.matrixWorld); if (o.isSkinnedMesh) o.bindMatrixInverse.copy(o.matrixWorld).invert(); }; // also when somebody hangs it elsewhere
    o.visible = T.outline; own.push(o); mesh.add(o); return o;
  }

  // ---------------------------------------------------------------- sky
  const S = createSky(U, shared.u, () => T, lean), sky = S.group; scene.add(sky); const stars = createStars(U, { few: T.name === 'low' }); stars.few = T.name === 'low'; sky.add(stars.group); S.ready.then(() => { if (!shown) S.come(); });

  // ---------------------------------------------------------------- moods
  // mood(k): it becomes this light, softly. mood(k, a): between the light before it (k - 1) and this one, for walking from place to place.
  const now = {}, want = {}; let fresh = true;
  for (const m of [now, want]) { for (const k in MOODS[0]) m[k] = MOODS[0][k].isColor ? MOODS[0][k].clone() : MOODS[0][k]; }
  function mood(k = 0, amount = 1, instant = false) { if (open || typeof k === 'string') { if (!open && AREA[k]) blend(want, want, AREA[k], amount); if (instant && !open) { blend(now, want, want, 1); apply(); } return; } k = clamp(k, 0, MOODS.length - 1); let i = Math.floor(k), f = k - i; if (f === 0) { f = clamp(amount); i -= 1; if (i < 0) { i = 0; f = 0; } } blend(want, MOODS[i], MOODS[Math.min(MOODS.length - 1, i + 1)], f); if (instant || fresh) { blend(now, want, want, 1); fresh = false; apply(); } }

  // ---- the open world: the light of where you are, of the hour and of the weather, all at once and always softly
  let open = null, here = () => null, clockH = 0.12, hour = plainHour(clockH), late = 0, said = null, flash = 0, storm = 0, over = null, overK = 0, overTo = 0; const wet = { rain: 0, mist: 0, breeze: 0, storm: 0 }, aim = { rain: 0, mist: 0, breeze: 0, storm: 0 };
  const day = lightLike(), share = Object.fromEntries(Object.keys(AREA).map(k => [k, 0])), air = Object.fromEntries(AIR.map(k => [k, 0]));
  const sunL = V(), moonL = V(); let moonAz = 40;
  // the sea of clouds goes down (k 0..1), with the haze under the isles, so that you see what lies below them: the great turtle of the home world (echo/homeshell.js)
  function sink(k) { if (!open) return; S.sink(13 - 40 * k); U.fogN.value.z = -9 - 6 * k; U.fogN.value.w = -33 - 33 * k; }
  // C.areas; nothing: the garden, with a light for every part of the way. up: how much higher the sea of clouds lies
  function places(C, up = 13) {
    for (const k in ACCENT) TINT[k] = HUE_OF[BORROWED[C?.key]?.[k] || k];
    open = C?.open && C.areas?.length ? C.areas : null; here = C?.areaAt || (() => null); S.open(!!open, open ? up : 0); S.under(open && C.turtle); U.fogN.value.z = open ? -9 : -14; U.fogN.value.w = open ? -33 : -46; over = null; overK = overTo = 0; if (!open) { Object.assign(U.wind.value, { z: 1 }); U.rain.value = U.night.value = 0; U.glowBox.value.set(0, 0, 0, 0); return; }
    const m = open.find(a => moodOf(a) === 'moon'), a = m ? Math.atan2(m.x, -m.z) * 180 / Math.PI : 40, b = C.start || open[0]; dirOf(a, 21, U.moonAt.value); dirOf(a, 40, moonL); moonAz = a; { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of open) { x0 = Math.min(x0, q.x - q.r); x1 = Math.max(x1, q.x + q.r); z0 = Math.min(z0, q.z - q.r); z1 = Math.max(z1, q.z + q.r); } const w = Math.max(x1 - x0, z1 - z0) + 8; U.glowBox.value.set((x0 + x1 - w) / 2, (z0 + z1 - w) / 2, 1 / w, 1 / w); shineT = 0; } walk(b.x, b.z); air_(0, true); blend(now, want, want, 1); apply();
  }
  // what the clock says: { phase, k, weather, hour }. It may come now and then: in between it runs on by itself (a day is 24 minutes)
  const FROM = { morning: [0, 7 / 24], noon: [7 / 24, 6 / 24], dusk: [13 / 24, 5 / 24], night: [18 / 24, 6 / 24] };
  function time(q, instant = false) {
    if (!q) return; U.moonSun.value.set(...moonSun(Date.now())); const f = FROM[q.phase] || FROM.morning, h = q.hour ?? f[0] + f[1] * (q.k ?? 0.5); let d = h - clockH; d -= Math.round(d); instant ||= !said; if (instant || Math.abs(d) > 0.02) { clockH = h; hour = plainHour(h); late = 0; } else late = d; // a little behind or ahead: it is caught up unseen
    for (const k in aim) aim[k] = q.weather === k ? 1 : 0; said = q; if (instant) { Object.assign(wet, aim); if (open) { air_(0, true); blend(now, want, want, 1); apply(); } }
  }
  const goal = { ...share }; // how much of every area is here: asked at nineteen places round you, so it works for a land of any shape
  function walk(x, z) {
    for (const k in goal) goal[k] = 0; for (let i = 0; i < 19; i++) { const r = i ? 5 + ((i - 1) / 6 | 0) * 6 : 0, a = i * 1.047 + r, m = moodAt(x + Math.sin(a) * r, z + Math.cos(a) * r); goal[m] += 1 / 19; }
  }
  const moodAt = (x, z) => { const a = here(x, z); return a ? moodOf(a) : 'clear'; }, moodOf = a => (AREA[a.mood] ? a.mood : BYKEY[a.key] || 'clear');
  const calm = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt / s));
  let plain = null; const daylight = on => { plain = on && open ? { ...Object.fromEntries(Object.keys(share).map(k => [k, 0])), clear: 1 } : null; }; // for a portrait (echo/faces.js): the light of an open field, also when you stand in a cave. time(…, true) makes it so
  // AWAKE: how far the haunted land has turned into its summer morning (0..1); its share of the light goes over, whatever the hour and the weather
  let woken = 0; const dawn = { ...share }, dry = { ...wet }, DAWN = V(); const wake = k => { if (k === woken) return; woken = k; if (open) { air_(0, true); blend(now, want, want, 1); apply(); } };
  const day_ = () => { const q = clamp(woken / 0.42); return q * q * (3 - 2 * q); }; /* the light is there before the flowers, and stays longer than they do */ const lit_ = () => { if (!woken) return share; const w = day_(); Object.assign(dawn, share); { const q = clamp((1 - woken) / 0.22), g = q * q * (3 - 2 * q); dawn.late = share.haunted * w * g; dawn.awake = share.haunted * w * (1 - g); } dawn.haunted = share.haunted * (1 - w); return dawn; }, wet_ = () => { if (!woken) return wet; for (const k in wet) dry[k] = wet[k] * (1 - woken * share.haunted); return dry; };
  function air_(dt, instant) { // all of it together, ten times a second
    let lit = 0; for (const k in share) { share[k] = instant ? goal[k] : calm(share[k], goal[k], dt, 1.1); if (share[k] < 0.002 && !goal[k]) share[k] = 0; lit += share[k] * (AREA[k].night || 0) * (k === 'haunted' ? 1 - woken : 1); } for (const k in wet) wet[k] = instant ? aim[k] : calm(wet[k], aim[k], dt, 7);
    if (over) { overK = instant ? overTo : calm(overK, overTo, dt, 0.7); if (overK < 0.004 && !overTo) over = null; } lightOf(want, day, hour, plain || lit_(), wet_(), laid ?? over, laid ? laidK : overK); const night = day.moon * (1 - woken * share.haunted); U.night.value = Math.max(night, lit, laid === AREA.moon ? laidK : 0); // where it is always evening the lamps are on
    U.rain.value = Math.max(wet_().rain, wet_().storm) * (1 - 0.6 * (share.moon || 0)) * (1 - (share.demon || 0));
    for (let j = 0; j < AIR.length; j++) { let v = 0; const sh = lit_(); for (const k in sh) if (sh[k] > 0) v += sh[k] * mix(INAIR[k][0][j], INAIR[k][1][j], night); if (j < 3) v *= 1 - 0.8 * U.rain.value; if (j === 1 || j === 2) v *= 1 + 0.9 * wet.breeze; air[AIR[j]] = instant ? v : calm(air[AIR[j]], v, dt, 1.5); }
  }
  // the sun goes once round in a day; at night the light comes from the moon, that stands above its own isle. Its light goes over by way of the zenith: no shadow ever swings round
  function heavens() {
    const h = hour > 0.5 ? hour : hour + 1, n = h > 0.72 ? clamp((h - 0.72) / 0.055) * clamp((1.03 - h) / 0.06) : 0, k = n * n * (3 - 2 * n), u = hour > 0.96 ? hour - 1 : clamp(hour / 0.75), az = moonAz + 40 + 135 * u, x = hour > 0.96 ? hour - 0.97 : hour + 0.03; // it comes up at 0.97 and goes under at 0.725; it stands highest at 0.41
    const el = hour > 0.725 && hour < 0.97 ? Math.max(-25, hour > 0.85 ? (hour - 0.97) * 300 : (0.725 - hour) * 230) : 60 * Math.sin(clamp(x / 0.755) ** 1.272 * Math.PI), low = el * 0.95; dirOf(az, el, U.disc.value); dirOf(az, low > 40 ? low : 25 + 15 * clamp(low / 40) ** 2, sunL); if (woken) { const q = day_() * share.haunted; const down = 6 * (1 - woken); /* and it sinks a little in the last minutes */ dirOf(MORNING[0], MORNING[1] - down, DAWN); sunL.lerp(DAWN, q).normalize(); dirOf(MORNING[0], MORNING[2] - down, DAWN); U.disc.value.lerp(DAWN, q); } U.sunDir.value.copy(sunL).lerp(moonL, k * (1 - woken * share.haunted)).normalize(); U.spin.value = stars.uni.spin.value;
  }
  let airT = 0; const ox = { x: 1e9, z: 0 };
  function live(dt) { // once a picture
    clockH += dt / 1440; if (late) { const d = clamp(late, -dt * 0.004, dt * 0.004); clockH += d; late -= d; if (Math.abs(late) < 1e-6) late = 0; } clockH -= Math.floor(clockH); hour = plainHour(clockH);
    storm += dt; if (wet.storm > 0.5 && storm > 15 + (Math.floor(hour * 997) % 11)) { storm = 0; } flash = wet.storm * (storm < 0.5 ? storm * 2 : Math.exp(-(storm - 0.5) * 2.4)) * (storm < 4 ? 1 : 0);
    if ((airT -= dt) < 0) { const m = U.me.value; if (Math.abs(m.x - ox.x) + Math.abs(m.z - ox.z) > 0.4) { ox.x = m.x; ox.z = m.z; walk(m.x, m.z); } air_(0.1 - Math.min(airT, 0), false); airT = 0.1; }
  }
  let laid = null, laidK = 0; const lay_ = (name, k = 1) => { laid = k > 0 && AREA[name] || null; laidK = laid ? k : 0; air_(0, false); }; // a film: exactly this much of that light, at once and before any tint (echo/snow/film.js)
  function tint(name, k = 0.6) { if (name && AREA[name]) { over = AREA[name]; overTo = k; } else overTo = 0; }
  // ---- who walks in the grass: said again in every picture, the nearest count
  let pressed = 0; function press(x, y, z, r = 0.5) { const m = U.me.value, d = (x - m.x) ** 2 + (z - m.z) ** 2; if (d > 900) return; const l = U.bodies.value; let i = pressed; if (i < BODIES) pressed++; else { let far = d; i = -1; for (let j = 0; j < BODIES; j++) { const q = (l[j].x - m.x) ** 2 + (l[j].z - m.z) ** 2; if (q > far) { far = q; i = j; } } if (i < 0) return; } l[i].set(x, y, z, r); }
  const dirOf = (az, el, o) => { const a = az * Math.PI / 180, b = el * Math.PI / 180; return o.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)); };
  // THUNDER (spell 58): for as long as somebody says it, every picture anew: the sky and all daylight go black (k 0..1), hot: cold light from above (0..1). It stands on top of every mood and leaves nothing behind.
  const veil = { k: 0, hot: 0 }, NIGHT = new Color('#04060c'), eclipse = (k, hot = 0) => { veil.k = Math.max(veil.k, clamp(k)); veil.hot = Math.max(veil.hot, clamp(hot)); };
  function veiled() {
    const k = veil.k, d = 1 - k; for (const u of [U.skyTop, U.skyMid, U.skyLow, U.fogCol, U.cloudLit, U.cloudMid, U.cloudShade, U.cloudEdge, U.seaLit, U.seaShade]) u.value.lerp(NIGHT, k); for (const u of [U.glow, U.sunCol, U.rim]) u.value.multiplyScalar(1 - 0.94 * k); for (const u of [U.shade, U.up, U.down]) u.value.multiplyScalar(1 - 0.8 * k);
    U.sunny.value *= d; U.moon.value *= d; U.stars.value *= d; U.rays.value *= d; scene.fog.color.lerp(NIGHT, k); sun.intensity *= d; hemi.intensity *= 1 - 0.8 * k;
    if (veil.hot > 0.004) { const h = veil.hot; for (const [u, a] of [[U.skyTop, 0.16], [U.skyMid, 0.34], [U.cloudLit, 0.8], [U.cloudMid, 0.55], [U.cloudEdge, 0.7], [U.seaLit, 0.5], [U.up, 0.75], [U.shade, 0.35], [U.rim, 0.7]]) { u.value.r += h * a * 0.62; u.value.g += h * a * 0.86; u.value.b += h * a; } hemi.intensity += 1.2 * h; }
  }
  function apply() {
    const m = now; if (open) heavens(); else { dirOf(m.az, m.li, U.sunDir.value); dirOf(m.az, m.el, U.disc.value); }
    U.sunCol.value.copy(m.sun).multiplyScalar(m.pow); U.shade.value.copy(m.shade); U.up.value.copy(m.up); U.down.value.copy(m.down); U.rim.value.copy(m.rim);
    U.skyTop.value.copy(m.top); U.skyMid.value.copy(m.mid); U.skyLow.value.copy(m.low); U.fogCol.value.copy(m.fog); U.glow.value.copy(m.glow); U.fogNear.value = m.near; U.fogFar.value = m.far; U.fogN.value.x = m.near; U.fogN.value.y = m.far;
    U.cloudLit.value.copy(m.cl); U.cloudMid.value.copy(m.cm); U.cloudShade.value.copy(m.cs); U.cloudEdge.value.copy(m.ce); U.seaLit.value.copy(m.sl); U.seaShade.value.copy(m.ss); U.rays.value = m.rays; U.stars.value = m.stars; U.moon.value = m.moon; U.sunny.value = m.disc; U.wind.value.z = m.wind; U.dark.value = m.dark; U.eve.value = clamp((m.dark - 0.10) / 0.5) * m.lamp / 1.2;
    scene.fog.color.copy(m.fog); scene.fog.near = m.near; scene.fog.far = m.far; renderer.toneMappingExposure = m.expo;
    sun.color.copy(m.sun); if (flash > 0.004) { const k = flash * 0.55; U.cloudLit.value.multiplyScalar(1 + k); U.cloudMid.value.multiplyScalar(1 + k * 1.4); U.seaLit.value.multiplyScalar(1 + k); U.skyMid.value.multiplyScalar(1 + k * 0.8); if (m.dark > 0.02) { const d = m.dark * flash; for (const [u, a] of [[U.cloudMid, 0.17], [U.cloudLit, 0.22], [U.seaLit, 0.10], [U.skyMid, 0.05], [U.up, 0.10]]) { u.value.r += d * a * 0.72; u.value.g += d * a * 0.82; u.value.b += d * a; } } } // lightning far away: the clouds glow from inside, slowly, and never a hard flash
    sun.intensity = m.pow * 2.2; hemi.color.copy(m.up); hemi.groundColor.copy(m.down); hemi.intensity = 1.5; if (veil.k > 0 || veil.hot > 0) veiled();
  }

  // ---------------------------------------------------------------- shadows and lamps
  const eye = V(), rx = V(), ry = V(), UP = V(0, 1, 0), ahead = V(0, 0, -1);
  // the shadow box goes with the player in whole steps of its own picture, so shadows never crawl
  function follow(x, y, z) {
    U.me.value.set(x, y, z); if (!T.shadow) return;
    const d = U.sunDir.value, b = T.box, st = b * 2 / T.shadow; rx.crossVectors(UP, d).normalize(); ry.crossVectors(d, rx);
    if (open) { camera.getWorldDirection(ahead); ahead.y = 0; ahead.normalize(); } else ahead.set(0, 0, -1); S.way(ahead.x, ahead.z); U.way.value.copy(ahead); // most of it lies where you look
    const fx = x + ahead.x * b * 0.45, fz = z + ahead.z * b * 0.45, u = Math.round((fx * rx.x + y * rx.y + fz * rx.z) / st) * st, v = Math.round((fx * ry.x + y * ry.y + fz * ry.z) / st) * st, w = fx * d.x + y * d.y + fz * d.z;
    sun.target.position.set(rx.x * u + ry.x * v + d.x * w, rx.y * u + ry.y * v + d.y * w, rx.z * u + ry.z * v + d.z * w); sun.position.copy(sun.target.position).addScaledVector(d, 70); sun.target.updateMatrixWorld();
  }
  let lampList = [], lampT = 0, softList = [], shineT = 0, all = []; // lamps(C.lanterns): the three nearest that are lit shine on what is round them, all of them make a pool of light (the map)
  const known = new Map(), again = () => { lampT = shineT = 0; all = [...lampList, ...softList]; for (const l of known.keys()) if (!all.includes(l)) known.delete(l); fresh_ = true; }; let fresh_ = true;
  const lamps = l => { lampList = l || []; again(); }, glows = l => { softList = l || []; again(); }; // glows: what gives light by itself but is no lamp: a fire, mushrooms, windows
  const torch = (x, y, z, power = 1) => U.mine.value.set(x, y, z, power);
  function nearLamps() {
    const m = U.me.value, best = [null, null, null, null], q = [1e9, 1e9, 1e9, 1e9];
    for (const l of lampList) if (l.lit !== false) { const d = (l.x - m.x) ** 2 + (l.y - m.y) ** 2 + (l.z - m.z) ** 2; if (d > 1600) continue; for (let i = 0; i < 4; i++) if (d < q[i]) { for (let j = 3; j > i; j--) { q[j] = q[j - 1]; best[j] = best[j - 1]; } q[i] = d; best[i] = l; break; } }
    const end = Math.min(q[3], 1600); for (let i = 0; i < 3; i++) { const l = best[i], v = U.lamps.value[i]; if (l) v.set(l.x, l.y + (l.up ?? 0), l.z, (l.power ?? 1) * (known.get(l) ?? 1) * now.lamp * clamp((1 - Math.sqrt(q[i] / end)) * 6)); else v.w = 0; } // the one that is about to change places with the next is out by then: no light ever jumps
  }
  // the small map of light: seen from above, a metre a dot; colour in the root, and how high the light hangs. Only made again when a lamp goes on or off
  const heat = new Float32Array(GLOWS * GLOWS * 5), WARM = [1, 0.56, 0.22]; let painted_ = [];
  // The peak and the haunted house hand in their lamps three times a second. The same lamps, not a hand's breadth moved and only flickering a little (the near lamps show that by themselves): the map stays
  const lies = b => { const l = [[b.x, b.y, b.z]]; for (const q of all) { const k = known.get(q) * (q.power ?? 1); if (k >= 0.01) l.push([q.x, q.y, q.z, k, q.r, q.color]); } return l; };
  const alike = (a, b) => a.length === b.length && a.every((q, i) => { const o = b[i]; return i ? Math.abs(q[0] - o[0]) < 0.15 && Math.abs(q[1] - o[1]) < 0.15 && Math.abs(q[2] - o[2]) < 0.15 && Math.abs(q[3] - o[3]) <= 0.15 * o[3] && q[4] === o[4] && String(q[5]) === String(o[5]) : q.every((v, j) => v === o[j]); });
  function shineMap(dt) {
    const b = U.glowBox.value; if (!b.z) return; let moved = fresh_, fades = false; for (const l of all) { const w = l.lit === false ? 0 : 1, k = known.get(l) ?? (fresh_ ? w : 0); if (k !== w) { known.set(l, clamp(k + (w > k ? dt * 1.6 : -dt * 1.6))); moved = fades = true; } else if (!known.has(l)) known.set(l, k); }
    if (!moved) return; fresh_ = false; const list = lies(b); if (!fades && alike(list, painted_)) return; painted_ = list; heat.fill(0); const n = GLOWS, s = b.z * n;
    for (const l of all) { const k = known.get(l) * (l.power ?? 1); if (k < 0.01) continue; const r = l.r ?? 6.5, u = (l.x - b.x) * s - 0.5, v = (l.z - b.y) * s - 0.5, R = r * s, c = l.color || WARM; for (let j = Math.max(0, Math.ceil(v - R)); j <= Math.min(n - 1, v + R); j++) for (let i = Math.max(0, Math.ceil(u - R)); i <= Math.min(n - 1, u + R); i++) { const d = Math.hypot(i - u, j - v) / R; if (d >= 1) continue; const a = (1 - d) ** 2 * k, o = (j * n + i) * 5; heat[o] += a * c[0]; heat[o + 1] += a * c[1]; heat[o + 2] += a * c[2]; const h = a + 0.02; if (h > heat[o + 4]) { heat[o + 4] = h; heat[o + 3] = l.y; } } }
    const t = U.glows.value, o = t.image.data; for (let i = 0; i < n * n; i++) { for (let c = 0; c < 3; c++) o[i * 4 + c] = 255 * Math.sqrt(Math.min(1, heat[i * 5 + c])); o[i * 4 + 3] = clamp((heat[i * 5 + 3] - 1.6 + 40) / 96) * 255; } t.needsUpdate = true;
  }

  // ---------------------------------------------------------------- quality
  function shadows() {
    const n = T.shadow; sun.castShadow = n > 0; if (!n) return; const k = sun.shadow.camera, b = T.box; Object.assign(k, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 150 }); k.updateProjectionMatrix(); sun.shadow.radius = T.soft; sun.shadow.normalBias = b * 2 / n * 2.1; /* as wide as its dots, or cloth shades itself in a pattern */
    if (sun.shadow.mapSize.x !== n || !sun.shadow.map) { sun.shadow.mapSize.set(n, n); sun.shadow.map?.depthTexture?.dispose(); sun.shadow.map?.dispose(); sun.shadow.map = null;
      if (T.name !== 'high' && THREE.DepthTexture) { const m = sun.shadow.map = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, generateMipmaps: false }), d = m.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; d.name = 'shadow'; } } // a phone: what three makes by itself takes 8.4 MB, of which it only reads a quarter; 16 bits over 150 metres is 2 millimetres
  }
  // On a phone the light figure throws the shadow of a person: nobody sees the difference, and it is a quarter of the work. What the lens sees
  // is chosen before the shadows are drawn, so for the shadow the two may change places for a moment. figures: the people (people.list)
  let figures = null; const shades = new Set(), turned = [], plates = [], fit = sun.shadow.updateMatrices, back = () => { for (const c of turned) { for (const m of c.near) m.visible = true; c.away.visible = false; } turned.length = 0; for (const m of plates) m.geometry = m.userData.full; plates.length = 0; for (const m of shades) m.visible = false; };
  // shades: meshes that are only there for the shadow (nature.js: the light trees)
  sun.shadow.updateMatrices = function (l) { for (const m of shades) m.visible = m.count > 0; if (figures && T.name !== 'high') for (const c of figures.values()) { const a = c.armour, u = a?.userData; if (u?.light && a.geometry === u.full) { a.geometry = u.light; plates.push(a); } /* WORN */ if (!c.isFar && c.away && c.near[0]?.visible) { for (const m of c.near) m.visible = false; c.away.visible = true; turned.push(c); } } fit.call(this, l); };
  function setTier(t) {
    T = of(t) || T; const low = T.name === 'low', was = shared.low; shared.low = low; stars.few = low; shadows(); for (const o of own) o.visible = T.outline;
    if (was !== low) { for (const m of mats.values()) m.needsUpdate = true; scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m instanceof Toon) m.needsUpdate = true; }); }
    resize(W, H, D);
  }
  function resize(w, h, dpr = window.devicePixelRatio || 1) {
    W = Math.max(1, w); H = Math.max(1, h); D = dpr;
    // setPixelRatio also resizes the backing store. Change size and
    // resolution together to avoid reallocating twice per pace change.
    renderer.setDrawingBufferSize(W, H, Math.min(dpr, T.dpr));
    if (T.post && !post) post = createPost(renderer, scene, camera, U);
    else if (!T.post && post) { post.dispose(); post = null; }
    post?.resize();
  }

  function render(dt = 0.016) {
    U.time.value += dt; if (open) live(dt); for (let i = pressed; i < BODIES; i++) U.bodies.value[i].set(0, -999, 0, 0); pressed = 0; blend(now, now, want, 1 - Math.exp(-dt * 1.6)); apply(); veil.k = veil.hot = 0;
    S.update(camera.getWorldPosition(eye), U.me.value, dt); stars.update(dt, camera, H * renderer.getPixelRatio(), hour); if ((lampT -= dt) < 0) { lampT = 0.25; nearLamps(); } if ((shineT -= dt) < 0) { shineMap(0.2 - Math.min(0, shineT)); shineT = 0.2; }
    meet();
    if (T.shadow) { sun.shadow.autoUpdate = T.name === 'high'; sun.shadow.needsUpdate = true; } // every picture: taking turns made light and heavy pictures, and that you feel
    if (post) post.render(); else renderer.render(scene, camera); back(); if (dt > 0) shown = true;
  }
  // Something new in the world is not drawn before the graphics card is ready for it: its program is made in the background, its pictures go
  // over one at a time, and only then you see it. It also works for what stands there unseen: that is ready long before it is needed.
  // paints: which kinds of mesh a material has been drawn on (that makes another program). meet(true) once, when the curtain opens.
  let open_ = false, opened = Infinity, making = null; const paints = new WeakMap(), met = new WeakMap(), waits = [], sent = new WeakSet(), one = { l: [], traverse(f) { this.l.forEach(f); }, traverseVisible() {} };
  // QUIET: during a fight what is only scenery takes its turn in a quiet moment, one thing at a time; without such a moment after six seconds. What the fight itself needs (first) goes on
  let quiet = null, gave = 0, land = null; const pretty = r => isScenery(r, !!quiet, land), later = w => !!quiet && pretty(w.root) && !(performance.now() - gave > (quiet() ? 1200 : 6000));
  const kind = o => 1 << ((o.isSkinnedMesh ? 1 : o.isBatchedMesh ? 2 : o.isInstancedMesh ? (o.instanceColor ? 4 : 3) : o.isPoints ? 5 : 0) + (o.receiveShadow ? 6 : 0)), listOf = m => (Array.isArray(m) ? m : [m]);
  const knows = o => { const k = kind(o); if (!Array.isArray(o.material)) return !!((paints.get(o.material) || 0) & k); return o.material.every(m => (paints.get(m) || 0) & k); }, learn = o => { const k = kind(o); for (const m of listOf(o.material)) paints.set(m, (paints.get(m) || 0) | k); };
  const ALWAYS = new THREE.Sphere(new THREE.Vector3(), 1e5); // a crowd that is always drawn: three.js would else work out where every point of everybody stands, only to know how far off they are
  const look_ = o => { if (!o.material || met.get(o) === o.material) return; if (o.isSkinnedMesh && !o.frustumCulled && !o.boundingSphere) o.boundingSphere = ALWAYS; const first = !met.has(o); met.set(o, o.material); if (knows(o)) return; if (!open_ || !first) { learn(o); return; } let root = o; while (root.parent && root.parent !== scene) root = root.parent; waits.push({ o, root, mask: o.layers.mask || 1 /* SPEED: a fight may have hidden it just now (world.js) */, pics: null, ok: false }); o.layers.mask = 0; };
  let known_ = -1, round = 0; // walking past every thing in the world (650 to 1000) only when something was added since the last time; and once in 45 pictures for who got another paint
  function meet(start) { if (start) open_ = true; else if (!open_) return; if (start) { open_ = false; scene.traverse(look_); open_ = true; opened = performance.now(); behind = []; scene.traverse(o => { if (o.material) behind.push(o); }); known_ = added; return; } if (known_ !== added || ++round >= 45) { known_ = added; round = 0; scene.traverse(look_); } if (waits.length) { if (!making) ready_(); } else if (behind.length && !quiet && ++beat % 3 === 0) earlier(); }
  // What stood behind you when the curtain opened is ready, but was never drawn: you turn round, or a fight turns you, and it all has its first drawing in one picture. So it gets that before, a dot at a time, every third picture
  let behind = [], beat = 0; const long = o => listOf(o.material).some(m => m instanceof Toon), stays = o => { while (o.parent) o = o.parent; return o === scene; };
  function earlier() { while (behind.length) { const o = behind.pop(); if (stays(o) && !listOf(o.material).every(m => (inked.get(m) || 0) & kind(o)) && taste(o, true)) return; } }
  hear(renderer, kind);
  const pics_ = q => { q.pics = []; for (const m of listOf(q.o.material)) { for (const k in m) if (m[k]?.isTexture) q.pics.push(m[k]); for (const k in m.uniforms) { const t = m.uniforms[k]?.value; if (t?.isTexture) q.pics.push(t); } } };
  function ready_() { // a little of the work for the first that is not ready
    for (const w of waits) if (!w.ok && knows(w.o)) w.ok = true;
    let q = null, k = -1; for (const w of waits) { const f = (+w.root.userData.first || 0) * (pretty(w.root) ? .5 : 1); if (!w.ok && f > k && !later(w)) { q = w; k = f; } } if (!q) return show(); // yourself before anybody else (first: true), and before that who fights you (2)
    if (!q.pics) { // what a fight needs goes three at a time; a program that is there already (another thing uses it) needs no waiting at all
      one.l = [q.o]; pics_(q); if (!pretty(q.root)) for (const w of waits) { if (one.l.length >= 3) break; if (!w.ok && !w.pics && !pretty(w.root)) { one.l.push(w.o); pics_(w); } }
      const had = renderer.info?.programs?.length; let p; if (post) renderer.setRenderTarget(post.full); try { p = renderer.compileAsync(one, camera, scene).catch(() => {}); } catch { /* it is made when it is drawn */ } finally { renderer.setRenderTarget(null); }
      if (p && !(had >= 0 && renderer.info.programs.length === had)) { making = p.then(() => { making = null; }); return; } }
    while (q.pics.length) { const t = q.pics.pop(); if (sent.has(t) || t.isRenderTargetTexture || !t.image || !t.version) continue; sent.add(t); try { renderer.initTexture(t); } catch { /* it goes over when it is drawn */ } return; }
    learn(q.o); const drawn = quiet || performance.now() - opened > 15000 ? taste(q.o, true) : (long(q.o) || !pretty(q.root)) && taste(q.o, long(q.o)); /* a picture for each thing, or a whole house has its first drawing in one. In the first seconds only what has our own, long paint: five of those in one picture held a phone up right after it arrived. The rest may come at once */ show(); if (waits.length && !drawn) ready_(); // the next one starts in the same picture
  }
  function show() { // what belongs together appears together: never a creature without its eyes
    for (const w of waits) if (!w.ok && knows(w.o)) w.ok = true; const busy = new Set(); for (const w of waits) if (!w.ok) busy.add(w.root);
    let one = null; for (let i = waits.length - 1; i >= 0; i--) { const { o, root, mask } = waits[i]; if (busy.has(root)) continue; if (quiet && pretty(root) && root !== one) { if (one || later(waits[i])) continue; one = root; gave = performance.now(); } o.layers.mask = mask; waits.splice(i, 1); }
  }
  // The very first drawing of a thing costs a phone as much as making its program: a spell stood still at its first cast. So what lies ready unseen is
  // drawn once into a single dot, right before the real picture wipes it. Not with the after-work (high): that draws elsewhere, and those are fast.
  const TASTE = 30, lit = [sun, hemi]; let lent = null; // lent: bones for who has none yet. Without them three breaks off half way, and from then on it makes every shadow anew
  function taste(o, anyway = false) {
    if (post || !renderer.setScissorTest || o.isPoints && !o.geometry) return false; const chain = []; let seen = o.count !== 0; for (let q = o; q; q = q.parent) if (!q.visible) { seen = false; chain.push(q); } if (seen && !anyway) return false; // it is about to be drawn anyway
    const bare = o.isSkinnedMesh && !o.skeleton; if (bare) o.skeleton = lent ||= new THREE.Skeleton([new THREE.Bone()]);
    const g = o.geometry, range = g.drawRange.count, count = o.count, many = g.instanceCount, mask = o.layers.mask, cull = o.frustumCulled, cam = camera.layers.mask, auto = renderer.autoClear, turn = sun.shadow.autoUpdate, need = sun.shadow.needsUpdate, grow = scene.matrixWorldAutoUpdate;
    try { for (const q of chain) q.visible = true; if (!range) g.drawRange.count = 3; if (o.isInstancedMesh && !count) o.count = 1; if (many === 0) g.instanceCount = 1; o.frustumCulled = false; o.layers.set(TASTE); for (const l of lit) l.layers.enable(TASTE); camera.layers.set(TASTE); renderer.autoClear = sun.shadow.autoUpdate = sun.shadow.needsUpdate = scene.matrixWorldAutoUpdate = false; renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); renderer.render(scene, camera); } catch { /* then it is drawn when it is needed */ } finally {
      renderer.setScissorTest(false); renderer.autoClear = auto; sun.shadow.autoUpdate = turn; sun.shadow.needsUpdate = need; scene.matrixWorldAutoUpdate = grow; camera.layers.mask = cam; for (const l of lit) l.layers.disable(TASTE); o.layers.mask = mask; o.frustumCulled = cull; if (many === 0) g.instanceCount = 0; if (o.isInstancedMesh) o.count = count; g.drawRange.count = range; for (const q of chain) q.visible = false; if (bare) o.skeleton = undefined;
    } return true;
  }
  // every program for this quality, before the first picture; use it instead of renderer.compileAsync (high draws into its own picture and needs other programs)
  async function compile() { if (post) renderer.setRenderTarget(post.full); let p; try { p = renderer.compileAsync(scene, camera); } finally { renderer.setRenderTarget(null); } await p; }
  // One small picture made by the graphics card, once: what every dot of a land would else work out again and again (nature.js)
  function paint(fragmentShader, uniforms, w, h) {
    const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false }), m = new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', depthTest: false, depthWrite: false });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), was = renderer.getRenderTarget(); q.frustumCulled = false; s.add(q); renderer.setRenderTarget(t); renderer.render(s, camera); renderer.setRenderTarget(was); q.geometry.dispose(); m.dispose(); return t;
  }
  function dispose() {
    post?.dispose(); lent?.dispose();
    for (const m of [...mats.values(), ...lines.values()]) m.dispose(); mats.clear(); lines.clear(); U.brush.value.dispose(); U.glows.value.dispose(); stars.dispose();
    S.dispose(); scene.remove(sky, sun, sun.target, hemi); sun.shadow.map?.dispose(); sun.dispose();
  }
  shadows(); mood(0, 1, true);
  const glsl = { pars: PARS, uniforms: shared.u, end: '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n' };
  return { U, toon, kin, mixed, MIX, outline, sky, sun, hemi, places, time, tint, veil: lay_, press, air, share, get hour() { return hour; }, get weather() { return wet; }, get open() { return !!open; }, mood, daylight, wake, eclipse, sink, part: S.part, follow, setTier, resize, render, compile, isWaiting: root => waits.some(q => q.root === root), dispose, glsl, lamps, glows, torch, stars, get dusk() { return open ? day.dark ?? 0 : 0; }, rays: S.rays, ready: S.ready, shades, set figures(v) { figures = v; }, get fighting() { return !!land; }, get quiet() { return !!quiet; }, set quiet(f) { quiet = f; gave = performance.now(); land = f?.fight ? new WeakSet(scene.children) : null; }, meet, paint, get waiting() { return waits.length; }, get own() { let n = 0; for (const w of waits) if (!w.ok && !pretty(w.root)) n++; return n; }, get tier() { return T.name; }, get post() { return !!post; }, lean, get Q() { return T; } };
}

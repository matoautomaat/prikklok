// WOLKENTUIN: the own colour of a character. Everybody can cast every spell; the three that are a character's own (PERSONS in echo/rules/spells.js)
// get that character's colour when that character casts them, everybody else casts them in the plain colour.
// This is the one place for it. A picture keeps the colours it was drawn with; a ramp turns them by how light they are: dark stays dark, light stays light.
//   dyeOf(who, id) -> a ramp, or null: as it was drawn        dye(ramp, 0xrrggbb) -> the turned colour (remembered)
//   hueOf(who, id) -> '#rrggbb' for a button and a page       inkOf(who, id) -> 0xrrggbb for a blow, a number, a friend's light form
// The same turn inside a shader of its own: own_paint.js.
import { ownerOf } from '../echo/rules/spells.js';

const AT = [0, .35, .6, .85, 1]; // how light: the five steps of a ramp
export const OWN_COLOUR = {
  masker: [0x0b0318, 0x5c12cc, 0x9a3dff, 0xd2a2ff, 0xf3e6ff], // purple
  lan: [0x02140a, 0x058a44, 0x1fd47a, 0xa2ffb4, 0xf0fff0], // jade green
  asami: [0x1e2c50, 0x74a4ec, 0xbcd6ff, 0xf8ecfa, 0xffffff], // pearl, with ice blue in what is dark
  xin: [0x1a0206, 0xa80020, 0xe4102e, 0xff4a46, 0xffd976], // crimson, with gold in the hottest
  bo: [0x1a0b02, 0xa85812, 0xf0921c, 0xffcc66, 0xfff2d2], // amber with bronze
};
const STEEL = [0x0a0e16, 0x465e7c, 0x86a8cc, 0xd2e4f4, 0xffffff], CLOUD = [0x101820, 0x7393ac, 0xb9d3e6, 0xecf6fc, 0xffffff], SEA = [0x021428, 0x0a50b8, 0x1a88ea, 0x7cc8ff, 0xeafaff];
// These were drawn in (or close to) what is now the owner's own colour, so everybody else gets another plain one.
const PLAIN = { 15: STEEL, 40: STEEL, 50: STEEL, 20: CLOUD, 48: SEA };
const HUE = { masker: '#9a4dff', lan: '#22d67c', asami: '#f1ebfb', xin: '#ee2744', bo: '#f0921c' };
// The plain colour of these fifteen on a button: what the spell looks like in the air, and never close to its owner's.
const PLAIN_HUE = { 42: '#6cbcec', 20: '#cfe4f0', 47: '#ffcf63', 25: '#ff8088', 52: '#4a86ff', 48: '#2f8cf0', 38: '#ff9257', 39: '#ff9257', 8: '#ff9257', 50: '#9db8d4', 41: '#63b6e8', 40: '#9db8d4', 15: '#9db8d4', 43: '#e2486c', 37: '#ffc452', 64: '#5b35c8', 65: '#35a9cf', 66: '#ff5a2a', 67: '#5fc7a4' };

export const isOwn = (who, id) => !!who && ownerOf(id) === who;
const EVERYBODY = new Set([60, 64, 65]); // Hot Lines, Starless Hour, Altar of Still Water (its cuts; the fire stays violet, view_altar.js): nobody's own, and it burns in the colour of whoever casts it (the button and the page keep the plain one)
export const dyeOf = (who, id) => (isOwn(who, id) || EVERYBODY.has(id) ? OWN_COLOUR[who] : PLAIN[id]) || null;
export const hueOf = (who, id) => (isOwn(who, id) ? HUE[who] : PLAIN_HUE[id]) || null;
export const inkOf = (who, id) => { const h = id === 64 && HUE[who] || hueOf(who, id); return h ? parseInt(h.slice(1), 16) : null; };

// Five steps for whatever of these fifteen is not drawn by its own picture: the cut after it, the splash of the blow. null: go by the element.
const plain = {}, blend = (v, to, k) => [16, 8, 0].reduce((o, s) => o | Math.round((v >> s & 255) * (1 - k) + (to >> s & 255) * k) << s, 0);
export const rampOf = (who, id) => { const r = dyeOf(who, id), v = r ? 0 : inkOf(who, id); return r || (v === null ? null : plain[id] ||= [blend(v, 0, .88), blend(v, 0, .45), v, blend(v, 0xffffff, .6), blend(v, 0xffffff, .92)]); };

export const LIGHT = [.35, .5, .15];
const kept = new Map();
export function dye(ramp, v) {
  if (!ramp) return v; let known = kept.get(ramp); if (!known) kept.set(ramp, known = new Map()); const was = known.get(v); if (was !== undefined) return was;
  const r = v >> 16 & 255, g = v >> 8 & 255, b = v & 255, most = Math.max(r, g, b), l = (LIGHT[0] * r + LIGHT[1] * g + LIGHT[2] * b) / 255; let out = v;
  if (most - Math.min(r, g, b) >= (b === most ? .12 : .35) * most || l > .85) { // grey and brown dust stays dust; a pale blue is a colour
    let i = 1; while (i < 4 && l > AT[i]) i++; const k = Math.min(1, (l - AT[i - 1]) / (AT[i] - AT[i - 1])), p = ramp[i - 1], q = ramp[i], mix = s => Math.round((p >> s & 255) + ((q >> s & 255) - (p >> s & 255)) * k); out = mix(16) << 16 | mix(8) << 8 | mix(0);
  }
  if (known.size > 600) known.clear(); known.set(v, out); return out;
}

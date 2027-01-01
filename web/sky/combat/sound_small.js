// Real recordings for ordinary spells. The five you use most: 38 a ball of fire, 16 a blow that comes again, 19 a ride on a cloud, 23 a ring of light, 42 swallow arrows. And the one sound that carries 9, 39, 45, 51, 50 and 21. Made by art/sky/ult_sound/fight_small.py, sources in docs/SPELL-SOUND-SOURCES.md.
// The spells ask for their sounds by the old names; S.play() of sound_spells.js takes the recording instead as soon as it is there. Until then, or without a line, the worked-out sound plays.
// What you hear a hundred times a day is never twice the same: two takes in turn, and each a hair higher or lower.
const at = f => new URL(`../assets/spell/${f}.mp3`, import.meta.url).href;
export const SMALL = {
  38: { hiss: ['fire_charge'], full: ['fire_ready'], fup: ['fire_off'], burst: ['fire_burst_a', 'fire_burst_b'] },
  16: { glint: ['again_ready'], again: ['again_cut_a', 'again_cut_b'] },
  19: { puff: ['cloud_puff'], step: ['cloud_step'], burst: ['cloud_storm'], wave: ['cloud_land'] },
  23: { draw: ['ring_draw'], ping: ['ring_ping_a', 'ring_ping_b'], off: ['ring_off'], shatter: ['ring_shatter'] },
  42: { call: ['swallow_call'], snap: ['swallow_bow_a', 'swallow_bow_b'], wings: ['swallow_wings'], tick: ['swallow_tick'] },
  9: { cry: ['phoenix_cry'] }, 39: { gong: ['sun_gong'], roar: ['sun_flames'] }, 45: { bark: ['fox_yap_a', 'fox_yap_b'] }, 51: { whirl: ['jade_whirl'], turn: ['jade_snap_a', 'jade_snap_b'], low: ['jade_low'], spirit: ['jade_spirit'] }, 50: { clang: ['shield_clang_a', 'shield_clang_b'] }, 21: { thump: ['ram_thump_a', 'ram_thump_b'] },
};
const turn = new Map();
// has(name): is it there? -> { name, rate } or null
export function take(id, name, has, random = Math.random) {
  const l = SMALL[id]?.[name]; if (!l) return null; const k = id + name, n = turn.get(k) || 0;
  for (let i = 0; i < l.length; i++) { const j = (n + i) % l.length, q = 'r_' + l[j]; if (has(q)) { turn.set(k, j + 1); return { name: q, rate: .96 + .08 * random() }; } }
  return null;
}
export default { ids: [], make: {}, cue() {}, files: Object.fromEntries(Object.entries(SMALL).map(([id, set]) => [id, Object.fromEntries(Object.values(set).flat().map(f => ['r_' + f, at(f)]))])) };

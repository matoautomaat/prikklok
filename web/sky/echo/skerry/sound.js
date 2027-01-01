// The great Ebbstone Coast, what you hear: every region its own wind, waves and birds, that go over into each other while you walk; and the breath of the giant,
// long before you see it. Nothing of its own here: all sounds are recipes of lands_sound.js.
import { DEN } from '../../places/skerry.js';
const { hypot, min, max, random } = Math;
// region: [what lives there (audio.js LIFE), high wind, waves, gulls]
const MIX = { sk_wharf: ['camp', .05, .5, .5], sk_salt: ['meadow', .1, .15, .3], sk_beach: ['meadow', 0, 0, .15], sk_dunes: ['ember', .3, .35, .2], sk_pines: ['grove', .12, 0, 0], sk_snow: ['crags', .4, 0, 0], sk_rime: ['moon', .7, .15, 0],
  sk_stones: ['crags', .55, .15, 0], sk_shore: ['falls', .3, .45, .1], sk_cliffs: ['crags', .45, .6, 1], sk_pools: ['falls', .1, .5, .5], sk_lamp: ['meadow', .5, 0, .35], sk_ebb: ['falls', .25, .8, .7] };
export function createHear(X, asleep) {
  const { C, me } = X, now = [0, 0, 0]; let key = '', wave = 3, gull = 5, breath = 4;
  return {
    get key() { return key; }, now,
    update(dt) {
      const s = X.sound, a = C.areaAt(me.x, me.z), m = MIX[a?.key]; if (!m) return; if (a.key !== key) { key = a.key; X.audio?.zone?.(0, m[0]); }
      for (let i = 0; i < 3; i++) now[i] += (m[i + 1] - now[i]) * min(1, dt / 2.5); if (!s?.loop) return;
      s.loop('sk_wind', now[0] > .03 ? 'wind_high' : null, { vol: now[0] });
      if ((wave -= dt) < 0) { wave = 6 + random() * 3; if (now[1] > .08) s.play('surf', { vol: now[1] * .55, pan: random() - .5 }); }
      if ((gull -= dt) < 0) { gull = 5 + random() * 11 / max(.3, now[2]); if (now[2] > .1 && !(X.w.look.U.night.value > .6)) s.play('gull', { vol: (.25 + .3 * random()) * min(1, now[2] + .3), pan: random() * 1.6 - .8, pitch: .9 + random() * .25 }); }
      if ((breath -= dt) < 0) { breath = 6.4; const d = hypot(me.x - DEN.x, me.z - DEN.z); if (d > 34 && d < 105 && asleep()) s.play('shorebreath', { vol: .34 * (1 - (d - 34) / 80), pitch: .8 }); } // nearer by echo/skerry.js itself
    },
    dispose() { X.sound?.loop?.('sk_wind', null); },
  };
}

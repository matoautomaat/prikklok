// WOLKENTUIN, the Hundred-Year Night, a part: THE SOUND. This file joins three makers to the quest: sounds.js (short sounds), day_sound.js (the awake forest) and song.js (the waltz under film 2).
//   create(K) -> { load() -> Promise, waltz(on, { at }), song, T, forest(k, more), thirteen({ dist }), play(name, { at: [x, y, z], vol }), hold(name, vol, { at }), stop(), update(dt), dispose() }
//   waltz(on): the film's waltz; song.T is the clock of film 2 (cues.js), T the same or null. waltz(on, { at }): the dance on the lawn: the waltz of the day comes forward
//   stop(now): false lets the last tone ring on by itself
//   forest(0..1): birds, water, wind and the quiet waltz of the awake land, follows setAwake     thirteen: { times, long, stop() } all clocks     play: tick tock candle puff laugh giggle drop crown snap chime tower     hold: spin, murmur, called every picture
import { createSounds } from './sounds.js';
import { createDay } from './day_sound.js';
import { createSong } from './song.js';
import { POND, places } from './sound_places.js';
const { hypot, min, max } = Math;
export function create(K) {
  const { me } = K, S = createSounds(K); let D = null, G = null, dance = false, awake = 0, quiet = false, sings = false;
  const far = at => (at ? hypot(me.x - at[0], me.z - at[2]) : 0), song = () => (G ||= createSong(K)), hush = on => { if (on !== quiet) { quiet = on; K.audio?.hush?.(on, 'rose day'); } };
  S.load(); // small, and midnight comes soon
  return {
    load: () => Promise.all([S.load(), song().load()]), get song() { return song(); }, get T() { return sings ? song().T : null; }, get quiet() { return quiet; },
    waltz(on, { at, from = 0 } = {}) { if (at) { dance = !!on; return; } sings = !!on; if (on) song().play({ from }); else G?.stop(.6); },
    forest(k) { awake = k; }, thirteen: o => S.thirteen(o), play: (n, { at, vol = 1, ...o } = {}) => S.play(n, { vol, dist: far(at), ...o }), hold: (n, vol, { at, ...o } = {}) => S.hold(n, vol, { dist: far(at), ...o }),
    stop(now = true) { sings = false; if (now) { G?.stop(.3); G?.free?.(); } },
    update() {
      const inside = K.X.cam?.indoors > .5; hush(awake > .05); if (awake <= 0) return; D ||= createDay(K);
      D.update({ awake, pond: max(0, hypot(me.x - POND.x, me.z - POND.z) - POND.r), flowers: places(me), evening: min(1, max(0, 1 - awake)), music: dance ? 1 : inside ? .3 : .6 });
    },
    dispose() { hush(false); S.dispose(); D?.dispose(); G?.dispose(); },
  };
}

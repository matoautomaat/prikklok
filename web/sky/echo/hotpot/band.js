// The music of the house: the tune of the dance before the door, on the shared clock, so what you hear is what they dance. Softer inside. Other tunes of the house go through it as well.
//   const B = createBand({ audio, clock })     B.update(how loud 0..1)     B.stop()     B.tune('' | name)  one of SONGS instead
import { eighth } from '../dance.js';
import { TUNES } from '../music.js';
import { LADLE } from './dance.js';
const SONGS = { ladle: LADLE }; export const song = (k, d) => { SONGS[k] = d; };
TUNES.hotpot_beat ||= (note, key, o = {}) => { const d = SONGS[o.song]; if (d) eighth((w, m, v, l, q) => note(w, m, v, l, { ...q, at: (q?.at || 0) + (o.at || 0) }), d, o.i); };
export function createBand({ audio, clock }) {
  let beat = -1, hush = false, tune = 'ladle', from = 0; const quiet = v => { if (v === hush) return; hush = v; audio()?.music?.(v ? 'off' : 'walk'); };
  return {
    get on() { return hush; }, get song() { return tune; }, get at() { return (clock() - from) / 60000 * SONGS[tune].bpm; }, tune(k = 'ladle') { if (!SONGS[k]) k = 'ladle'; tune = k; beat = -1; from = k === 'ladle' ? 0 : clock(); },
    update(vol) { // an eighth is written a moment before it sounds
      quiet(vol > .02); if (vol <= .02) { beat = -1; return; } const d = SONGS[tune], len = 30000 / d.bpm, now = clock() - from, i = Math.floor((now + 160) / len); if (i === beat) return; const late = beat < 0 || i - beat > 2 || i < beat; beat = i; if (late) return;
      const n = d.beats * 2; if (d.once && i >= n) return; audio()?.play?.('hotpot_beat', { song: tune, i: ((i % n) + n) % n, at: Math.max(0, (i * len - now) / 1000), vol });
    },
    stop() { quiet(false); },
  };
}

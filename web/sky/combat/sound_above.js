// A great spell stands above everything: while your ultimate works the music steps back 8 dB, blows and other spells 5 dB, the giant's own voice 3 dB; quick down, soft back in half a second.
// What warns you (slider `warn`) goes 4 dB up meanwhile, so you can still dodge by ear under all that. The great spell has a slider of its own on the desk (sound_level.js: great).
import { desk, LEVEL } from './sound_level.js';
import { classOf } from '../echo/rules/spells.js';
export const DOWN = { music: 10 ** (-8 / 20), hit: 10 ** (-5 / 20), you: 10 ** (-5 / 20), small: 10 ** (-5 / 20), giant: 10 ** (-3 / 20), warn: 10 ** (4 / 20) };
export const OWN = .5; // the blows it deals itself: 6 dB softer still, its own sound is the blow (sound_hits.js)
export const great = id => classOf(id) === 'ultimate';
const LASTS = new Set([40, 55, 59]); // they stay with you for many seconds: only their beginning stands above the rest
const HOLD = { start: 1.2, pulse: 1.2, peak: 1.2, land: .6 }; // seconds that a moment of the spell still counts, after your own movement is over
export function createAbove(audio) {
  let left = 0, on = false, home = null;
  function put(v) { // the sliders, only when something changes
    const t = audio?.tap; if (!t?.ctx) { if (!v) audio?.dip?.(1); return; } // no sound now: asked again at the next picture
    const s = v ? .02 : .17, D = desk(t); on = v; home = t.ctx;
    for (const k in DOWN) if (k !== 'music') { const p = D[k]?.gain; p?.cancelScheduledValues?.(home.currentTime); p?.setTargetAtTime?.(LEVEL[k] * (v ? DOWN[k] : 1), home.currentTime, s); }
    audio.dip?.(v ? DOWN.music : 1, s);
  }
  return {
    get on() { return on; },
    update(F, dt, events, still) {
      if (!F || still) { left = 0; if (on) put(false); return; } left -= dt;
      const a = F.hero?.action; if (a?.skill && great(a.skill)) left = Math.max(left, .05);
      for (const e of events) if (e.type === 'spell' && HOLD[e.stage] && great(e.skill) && !(LASTS.has(e.skill) && (e.stage === 'pulse' || e.stage === 'land'))) left = Math.max(left, HOLD[e.stage]);
      if (left > 0 !== on) put(left > 0);
    },
  };
}

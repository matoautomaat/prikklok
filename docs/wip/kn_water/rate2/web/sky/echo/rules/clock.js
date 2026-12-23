// ECHO ISLES: the time of the isles, worked out from the clock of the server, so it is
// the same for everybody. A day lasts 24 minutes, the weather turns every 12. Nothing
// is ever only today: in every two hours there is a night with mist and a day with rain.
import { hash, rng, shuffle } from './rand.js';

export const MIN = 60000, DAY = 24 * MIN, WEATHER = 12 * MIN;
export const PHASES = [['morning', 7], ['noon', 6], ['dusk', 5], ['night', 6]]; // minutes
export const DAYS = 5; // so many days of the isles (two hours) go through one deck of weather
const LIGHT = ['clear', 'clear', 'breeze', 'rain'], DARK = ['clear', 'clear', 'breeze', 'mist']; // what always comes by; the fifth is a surprise

function deck(n) { // the weather of two hours: [first half, second half] of each day
  const R = rng(hash('weather', n));
  const a = shuffle(R, [...LIGHT, R() < 0.5 ? 'mist' : 'storm']), b = shuffle(R, [...DARK, R() < 0.6 ? 'storm' : 'rain']);
  return a.map((w, i) => [w, b[i]]);
}
let lastN = null, lastDeck = null;
function weatherAt(i) { // the i-th block of 12 minutes since the beginning of time
  const day = Math.floor(i / 2), n = Math.floor(day / DAYS);
  if (n !== lastN) { lastDeck = deck(n); lastN = n; }
  return lastDeck[day - n * DAYS][i - day * 2];
}

// phase 'morning' | 'noon' | 'dusk' | 'night' and k, 0..1 within it; weather and w, 0..1 within that;
// next: the weather after this one; hour: 0..1 through the whole day; day: which day it is (a number that only grows)
export function skyAt(ms) {
  const day = Math.floor(ms / DAY), at = ms - day * DAY;
  let from = 0, phase = 'night', k = 1, until = (day + 1) * DAY;
  for (const [name, min] of PHASES) {
    const len = min * MIN;
    if (at < from + len) { phase = name; k = (at - from) / len; until = day * DAY + from + len; break; }
    from += len;
  }
  const i = Math.floor(ms / WEATHER);
  return { phase, k, weather: weatherAt(i), w: (ms - i * WEATHER) / WEATHER, next: weatherAt(i + 1), day, hour: at / DAY, until };
}

// The next moment (ms) at which it is `phase` and/or `weather`; for the hints in the collection book.
export function nextTime(ms, { phase, weather } = {}) {
  for (let t = ms, n = 0; n < 720; n++, t += MIN) { const s = skyAt(t); if ((!phase || s.phase === phase) && (!weather || s.weather === weather)) return t; }
  return null;
}

// A star falls a minute into every night and glows for ten minutes. `pick`: 0..1, which of the places it chooses.
export const STAR = { after: 18 * MIN + MIN, glows: 10 * MIN };
export function starAt(ms) {
  const day = Math.floor((ms - STAR.after) / DAY), from = day * DAY + STAR.after;
  return { day, from, until: from + STAR.glows, on: ms < from + STAR.glows, k: Math.min(1, (ms - from) / STAR.glows), pick: hash('star', day) / 4294967296 };
}

// The little tunes: the sleeping hill always wants the same three notes, the singing stones another five every day.
// Notes are 0..4 (five stones, or five tones of one scale). Never the same note three times in a row.
export function tuneOf(kind, id, ms) {
  const R = rng(kind === 'sleeper' ? hash('sleeper', id) : hash('choir', id, Math.floor(ms / DAY))), n = kind === 'sleeper' ? 3 : 5, out = [];
  while (out.length < n) { const v = Math.floor(R() * 5), l = out.length; if (l && out[l - 1] === v && (kind === 'sleeper' || (l > 1 && out[l - 2] === v))) continue; out.push(v); }
  return out;
}

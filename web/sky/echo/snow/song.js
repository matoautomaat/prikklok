// WOLKENTUIN, the snow quest: the song and its clock. STUB: silent, on the clock of the machine; builder F replaces this file.
import { END } from './cues.js';
export function createSong(K) { let t0 = null, last = 0; const read = () => (t0 === null ? last : Math.min(END, (performance.now() - t0) / 1000)); return { async load() { return true; }, play({ from = 0 } = {}) { t0 = performance.now() - from * 1000; }, stop() { last = read(); t0 = null; }, get T() { return read(); }, get running() { return t0 !== null; }, far() {}, dispose() { t0 = null; } }; }

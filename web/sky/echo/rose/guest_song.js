// WOLKENTUIN, the Hundred-Year Night: the sound of "The Last Guest" and the clock of that film: film.T = song.T. The same player as the song of film 2 (song.js).
//   const S = createGuestSong(K)   await S.load()   S.play({ from })   S.T   S.running   S.stop(fade)   S.free()   S.dispose()
// Everything is in the one file (lamp, clock, music box, thread, chairs, breath, the hum): the film calls no sound of its own. The moments: guest_cues.js. Made by art/sky/rose_sound/guest.py.
// No sound card, sound off, file not there: T runs on the clock of the machine.
import { END } from './guest_cues.js';
import { createSong } from './song.js';
export const createGuestSong = (K, o = {}) => createSong(K, { ...o, file: 'guest', end: END });

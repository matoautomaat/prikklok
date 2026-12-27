// WOLKENTUIN, the Hundred-Year Night: the one table of times for the waltz and the film in which the forest wakes. T = seconds since the start of film AND music: film.T = song.T.
// The music is written to these numbers (art/sky/rose_sound/waltz.py). A waltz of 144 beats a minute, 60 bars: everything big falls on a bar.
export const BEAT = 1.25 / 3, BAR = 1.25, END = 75;
export const CUES = {
  leaf: 0,          // a dead leaf on black water: only wind
  fall: 3.75,       // the drop lets go of her wing: one tone
  touch: 7.5,       // it touches: the crown of water, the colour runs out, the music box begins
  pond: 10,         // black to clear blue            (fish 11.90)
  race: 15,         // low over the ground, wind; the harp comes in at 17.5
  thorn: 20, rose1: 21.8, rose2: 22.9, rose3: 25,  // a run on the harp for every rose
  bark: 27.5,       // bark, moss, lamps, squirrel: flute and soft strings
  cloth: 32.5,      // the dusk is pulled off the sky: everybody swells
  sun: 37.5,        // the first sunbeam over the roof: the violins take the tune, one tone higher
  hill: 40,         // flowers run up the hill
  life: 45,         // deer, butterflies, birds
  kingfisher: 48.9, splash: 50, out: 51.05,        // one wing beat, into the water, out again
  house: 52.5,      // roses, windows; the ghosts laugh at 53.1 and 54.7
  elowen: 57.5, lily1: 58.75, lily2: 60,           // low over the pond: harp and one violin
  breath: 61.25,    // everybody holds their breath
  all: 62.5, light: 65, clear: 67.5,               // everything; the light at its highest; clear again
  words: 68.75,     // "The forest is awake"
  home: 70, last: 73.75,                           // the music box alone, back to you; the last tone is the first one. It rings on for 2.5 s after END
};

// ECHO ISLES: Kolibij, a bumblebee with a coal briquette for a behind; grown up Gloeihommel, a small tin stove that flies.
// What is special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/kolibij.py
// A low lazy hum: quick small beats, no gliding, and a heavy behind that swings after it (young: tail1 = the coal; grown: the kettle, tail2 its lid).
const feel = { stiff: 3.4, drag: 0.2, g: 0.01, wind: 0.1, max: 16 }, leg = { stiff: 1.6, drag: 0.14, g: 0.1, wind: 0.15, max: 30 };
export default { glow: 0.9, idles: { roll: null }, young: { gait: { beat: 3, flap: 0.8, glide: 0, stand: 0.3 }, stance: { up: 0.75 }, loose: { ear_l: feel, ear_r: feel } }, grown: { gait: { beat: 2.6, flap: 0.6, glide: 0, stand: 0.1 }, stance: { up: 0.4 }, loose: { ear_l: feel, ear_r: feel } } };

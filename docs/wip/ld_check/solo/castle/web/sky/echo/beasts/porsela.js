// ECHO ISLES: Porsela, the crab with a vase on its back; grown up Porselon, who carries a tower. What is special about it; all
// numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/porsela.py
// arm: how much each arm follows (the right claw of Porselon is up already: it bows when the other one rises)
const eyes = { ear_l: { stiff: 4.5, drag: 0.22, wind: 0, g: 0.02, max: 16 }, ear_r: { stiff: 4.5, drag: 0.22, wind: 0, g: 0.02, max: 16 } };
export default {
  young: { arm: [0.72, 0.72], face: { gaze: 0.14, line: 0.08 }, loose: { ...eyes, x_vase: { stiff: 5, drag: 0.16, g: 0.02, wind: 0, max: 5 } },
    idles: { polish: { dur: 2.6, mood: 'happy', keys: [[0.4, { hy: 18, lean: 5, alp: 34, als: 26, ale: 26, y: -0.03 }], [0.7, { als: 40 }], [0.95, { als: 24 }], [1.2, { als: 40 }], [1.45, { als: 24 }], [1.7, { als: 40, lean: 6 }], [2.0, { als: 24, open: 0.4 }], [2.6, { hy: 0, lean: 0, alp: 0, als: 0, ale: 0, y: 0, open: 0 }]] } } },
  grown: { arm: [1, -0.45], face: { gaze: 0.14, line: 0.08 }, loose: { ...eyes, x_vase: { stiff: 6, drag: 0.14, g: 0.01, wind: 0, max: 3 } } },
};

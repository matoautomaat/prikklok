// WOLKENTUIN: where every line of a voice stands in assets/say/<who>.mp3: [from, how long] in seconds. Made together with those files.
// go: chosen. u57 (Hound of the Deep), u58 (Thunder Wyrm), u59 (Iron Courier) and u60 (Hot Lines) have no words of their own: there everybody calls his own slogan, copies of `go` at the end of the file.
// u<number>: that great spell (echo/rules/spells.js). Nothing else is spoken: shouts with blows hurt the ears (the owner).
export const LINES = {
  lan: { go: [0.1, 1.62], u37: [1.84, 2.06], u8: [4.02, 2.21], u40: [6.35, 2.05], u47: [8.52, 2.05], u48: [13.07, 1.492], u49: [14.682, 2.24], u53: [17.042, 3.802], u55: [20.964, 2.942], u57: [24.189, 1.62], u58: [26.096, 1.62], u59: [27.999, 1.62], u60: [29.853, 1.62] },
  asami: { go: [0.1, 0.862], u37: [1.082, 3.102], u8: [4.304, 2.682], u40: [7.106, 3.202], u47: [10.428, 2.37], u48: [14.538, 1.46], u49: [16.118, 3.15], u53: [19.388, 3.972], u55: [23.48, 3.762], u57: [27.532, 0.862], u58: [28.681, 0.862], u59: [29.827, 0.862], u60: [30.924, 0.862] },
  xin: { go: [0.1, 1.842], u37: [2.062, 2.912], u8: [5.094, 1.56], u40: [6.774, 1.86], u47: [8.754, 1.78], u48: [12.954, 2.02], u49: [15.094, 2.366], u53: [17.58, 3.023], u55: [20.723, 2.512], u57: [23.536, 1.842], u58: [25.678, 1.842], u59: [27.816, 1.842], u60: [29.88, 1.842] },
  bo: { go: [0.1, 3.922], u37: [4.142, 3.262], u8: [7.524, 2.512], u40: [10.156, 2.83], u47: [13.106, 2.17], u48: [18.446, 1.61], u49: [20.176, 1.81], go2: [22.106, 2.99], u53: [25.216, 3.312], u55: [28.648, 3.76], u57: [32.705, 3.922], u58: [36.911, 3.922], u59: [41.112, 3.922], u60: [45.251, 2.99] },
  masker: { go: [0.1, 2.08], u37: [2.3, 3.051], u8: [5.471, 4.819], u40: [10.41, 4.326], u47: [14.857, 2.411], u48: [19.607, 2.145], u49: [21.872, 3.905], go2: [25.897, 2.882], u53: [28.899, 5.453], u55: [34.472, 4.874], u57: [39.627, 2.08], u58: [42.004, 2.08], u59: [44.378, 2.08], u60: [46.622, 2.08] },
  blade: { b1: [0.1, 0.22], b2: [0.44, 0.38], b3: [0.94, 0.18], b4: [1.24, 0.18] }, // four strokes of a sword through the air
};
// u61 (Summon Enlightenment), u64 (Starless Hour) , u65 (Altar of Still Water), u66 (Dance of the Fire Dragon) and u67 (Heart of the Gale) have no words yet either, and the files of bo and masker are full: until their own lines are recorded they say `go` itself, without a copy. Take the number out of this line then.
for (const who in LINES) for (const u of ['u61', 'u64', 'u65', 'u66', 'u67']) if (LINES[who].go && !LINES[who][u]) Object.defineProperty(LINES[who], u, { get() { return this.go; }, enumerable: false });

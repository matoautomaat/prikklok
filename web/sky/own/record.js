// ECHO ISLES, your own hero: what can be chosen, and the record of it. No screen, no three.js: the game, the service and the tests read the same lists.
// The record lies beside the look there was already (look.own); without it everybody is one of the drawn figures, as before.
//   { v: 1, skin, hair, tone, brow, eye, iris, nose, jaw, mouth, dots, scar, beard, build }   every value a number: a place in its list
// Only that: no text, no picture, nothing that somebody else could have written. What is not known falls back to the first one; another v is not read at all.
// All of them are grown-ups, and all are equally tall, quick and strong: the build changes the shape, never a rule.
import { OWN_V, cleanOwn } from '../echo/rules/wear.js';
export { cleanOwn };
export const VERSION = OWN_V, OWN_FIT = 'xin'; // whose head it begins with: hats and masks sit as they do on that one
export const SKIN = ['#FBE3D2', '#F5D0B5', '#EDBE99', '#DFA87E', '#CD9163', '#B5784C', '#98603A', '#7A4A2D', '#5E3723', '#43281B'];
export const TONE = ['#17151A', '#2E211C', '#4A3023', '#6E4527', '#94602F', '#C08C45', '#E3BF7C', '#A5432A', '#C9C6C4', '#7B7A82', '#2E5F73', '#7C4F86']; // the colour of the hair
export const IRIS = ['#3B2417', '#6A4223', '#8E6A2E', '#5F7A3C', '#3E7F74', '#4378A8', '#7A8794', '#6B4E86'];
export const HAIR = [ // [name, what it is]: at least one of every kind of hair there is
  ['shaved', 'Shaved', '光头'], ['buzz', 'Buzz cut', '寸头'], ['crop', 'Short crop', '短发'], ['part', 'Side part', '侧分'], ['back', 'Swept back', '背头'], ['bob', 'Bob', '波波头'], ['long', 'Long straight', '长直发'], ['wave', 'Loose waves', '波浪发'],
  ['curl', 'Short curls', '短卷发'], ['coil', 'Round coils', '蓬松卷发'], ['locs', 'Locs', '脏辫'], ['rows', 'Braided rows', '玉米辫'], ['twin', 'Two braids', '双辫'], ['braid', 'One long braid', '长辫'], ['tail', 'High ponytail', '高马尾'], ['bun', 'Top bun', '丸子头'],
];
export const PARTS = { // key -> [how many, the word]
  skin: [SKIN.length, ['Skin', '肤色']], hair: [HAIR.length, ['Hair', '发型']], tone: [TONE.length, ['Hair colour', '发色']], brow: [4, ['Brows', '眉毛']], eye: [4, ['Eyes', '眼睛']], iris: [IRIS.length, ['Eye colour', '瞳色']],
  nose: [3, ['Nose', '鼻子']], jaw: [3, ['Jaw', '下巴']], mouth: [3, ['Mouth', '嘴巴']], dots: [3, ['Freckles', '雀斑']], scar: [4, ['Scar', '伤疤']], beard: [5, ['Beard', '胡子']], build: [4, ['Build', '体型']],
};
export const KEYS = Object.keys(PARTS);
export const WORDS = { // what one choice is called, for a button and for who cannot see the picture
  brow: [['Straight', '平'], ['Arched', '弯'], ['Bold', '浓'], ['Fine', '细']], eye: [['Almond', '杏眼'], ['Round', '圆眼'], ['Narrow', '细长'], ['Upturned', '上挑']], nose: [['Soft', '柔和'], ['Small', '小巧'], ['Strong', '高挺']],
  jaw: [['Oval', '鹅蛋'], ['Narrow', '尖'], ['Square', '方']], mouth: [['Even', '自然'], ['Full', '丰满'], ['Wide', '宽']], dots: [['None', '无'], ['A few', '少许'], ['Many', '很多']],
  scar: [['None', '无'], ['Brow', '眉'], ['Cheek', '脸颊'], ['Nose', '鼻梁']], beard: [['None', '无'], ['Stubble', '胡茬'], ['Moustache', '八字胡'], ['Goatee', '山羊胡'], ['Full', '络腮胡']], build: [['Lean', '修长'], ['Broad', '宽厚'], ['Athletic', '健壮'], ['Full', '丰满']],
};
const rec = (...l) => Object.fromEntries([['v', VERSION], ...KEYS.map((k, i) => [k, l[i]])]);
export const STARTS = [ // eight to begin with
  //  skin hair tone brow eye iris nose jaw mouth dots scar beard build
  rec(2, 6, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0), rec(8, 9, 0, 2, 1, 0, 2, 0, 1, 0, 0, 0, 3), rec(1, 7, 7, 1, 1, 4, 1, 1, 0, 2, 0, 0, 2), rec(4, 3, 1, 2, 2, 1, 2, 2, 0, 0, 0, 4, 1),
  rec(6, 13, 1, 1, 3, 2, 0, 0, 2, 0, 1, 0, 2), rec(9, 10, 0, 0, 0, 1, 2, 2, 1, 0, 0, 3, 2), rec(0, 4, 8, 0, 2, 6, 0, 2, 0, 0, 2, 1, 0), rec(3, 5, 2, 3, 0, 3, 1, 0, 2, 1, 0, 0, 3),
];
export const sameOwn = (a, b) => a === b || !!a && !!b && KEYS.every(k => a[k] === b[k]);
export const keyOf = (o, keys = KEYS) => keys.map(k => o[k]).join('.');

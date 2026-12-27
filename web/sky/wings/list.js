// PRINCESS WINGS: every tale of a princess gives a pair of wings to wear in place of the umbrella. Only a look: you glide exactly as fast and as long.
// A new story gives wings with one row here and one drawing in DRAWN (shape.js). Nothing is kept about them: whose they are follows from
// the story itself, and that the service keeps (rules/snow.js, rules/tales.js). look.wing = the id, '' = your umbrella (look.umbrella stays what it was,
// so a page that knows no wings simply shows that one).
import { TALES, isDone } from '../echo/rules/tales.js';

const done = id => s => !!s?.tales && isDone(s.tales, id) && TALES.some(q => q.id === id);
export const WINGS = [
  { id: 'ice', tale: 'ice', name: ['Ice Wings', '冰晶之翼'], from: ['Eira', '霜澜'], how: ['Sing her palace of ice awake with Eira', '和霜澜一起唱醒冰宫'], mine: s => (s?.tales?.snow?.n | 0) >= 1, dot: ['#EAF8FF', '#5FB6EC'] }, // her palace has risen at least once
];
export const mine = q => q.mine || done(q.tale);
export const WING_ID = Object.fromEntries(WINGS.map(q => [q.id, q]));
export const cleanWing = v => (typeof v === 'string' && Object.hasOwn(WING_ID, v) ? v : '');
export const wingsOf = s => WINGS.filter(q => mine(q)(s)).map(q => q.id);
export const allowedWing = (look, s) => (look?.wing && !wingsOf(s).includes(look.wing) ? { ...look, wing: '' } : look);

// ECHO ISLES: the stories that a party can do together, all described in one and the same way. Pure: reads and writes only `tales` of one player.
// A story is a row of MARKS: things that happen once in a round ("the cage is open"). crew.js compares them before and after an action and writes what is new for
// the others. A new quest that can be shared: one more entry here, nothing in crew.js, in core.js or on the phone (the line: ../crew/words.js).
//   STORIES = [{ id, marks: in order, the last one ends it
//     has(T, now) -> f(mark)             did that happen in this round (everything, while it is finished)
//     can(T, now, mark)                  is it the next thing for this player
//     set(T, now, mark) -> { gift, first, page } or nothing     writes it. gift: by the rules of the quest itself, for the caller to give
//     group?(mark)                       marks of one group may come in any order among themselves (five candles, the foes of one fight)
//     beats?: { giant: mark }            who wins from this giant helps the others to that mark, also when his own story is over
//     before?(p, now)                    catching up only: what has to be true first }]
//     back?: [marks]                     these can be undone (they walk along once more), so nobody has to have them before a later one: `can` guards the order
//     day?: true                         what the last mark brings stands for one day: a friend who is not playing now keeps it for when they are back, with a gift of their own
//     apart?: [[marks], [marks]]         branches that go on beside each other: a mark of one does not wait for the other
//     since?(T, his, now)                catching up only: when the friend began is when you began, or you would wait a second time
//     who?: { mark: figure }, walks?(T, now) -> [figures]     a mark that makes somebody walk along, and who walks along now: seen once in the world, beside one of the players (crew.js: with)
//   marksOf(T, now) -> { story: [marks] }     leftOf(story, T, now) -> the first mark still to come, or null     isOn(story, T, now): under way: something done and not finished
import { FOLLOW, DAY, FIRST, LATER, fresh, isStanding } from './snow.js';
import { ALL, DAY as NIGHT, FIRST as ROSE, FLAMES, LATER as ROSES, STEP, fresh as night, isAwake } from './rose.js';
import { TALES, isDone, stepOf } from './tales.js';
import { FOES } from './tale_foes.js';

const PAGE = 5; // as in snow.js: her page in the story book
const snow = {
  id: 'snow', marks: ['key', 'cage', 'pal', 'home_e', 'home_b', 'rise'], beats: { ashyoke: 'key' }, who: { cage: 'e', pal: 'b' }, back: ['home_e', 'home_b'], day: true, apart: [['key', 'cage', 'home_e'], ['pal', 'home_b']],
  walks(T, now) { const s = fresh(T?.snow, now); return ['e', 'b'].filter(k => s[k] === 1); },
  has(T, now) { const s = fresh(T?.snow, now), up = isStanding(s, now); return m => up || { key: s.key > 0 || s.e > 0, cage: s.e > 0, pal: s.b > 0, home_e: s.e === 2, home_b: s.b === 2 }[m] === true; },
  can(T, now, m) { const s = fresh(T?.snow, now); return !isStanding(s, now) && { key: !s.e && !s.key, cage: !s.e && s.key > 0, pal: !s.b, home_e: s.e === 1, home_b: s.b === 1, rise: s.e > 0 && s.b > 0 }[m] === true; },
  set(T, now, m) {
    const s = T.snow = fresh(T.snow, now), found = k => { s[k] = 1; s[k + 'l'] = FOLLOW; s[k + 'a'] = now; s.t0 ||= now; }; let out = null;
    if (m === 'key') s.key = 1; else if (m === 'cage') { s.key = 0; found('e'); } else if (m === 'pal') found('b'); else if (m === 'home_e' || m === 'home_b') { const k = m.slice(-1); s[k] = 2; s[k + 'l'] = 0; }
    else if (m === 'rise') { const first = s.n === 0, page = (T.ice | 0) < PAGE; Object.assign(s, { e: 2, b: 2, el: 0, bl: 0, key: 0, base: now, until: now + DAY, n: s.n + 1 }); if (page) T.ice = PAGE; out = { gift: first ? FIRST : LATER, first, ...(page && { page: 'ice' }) }; }
    if (!isStanding(s, now) && T.guest?.id === 'ice') T.guest = null; return out;
  },
  since(T, his, now) { const s = T.snow = fresh(T.snow, now); s.t0 = early(s.t0, fresh(his?.snow, now).t0); },
};
const early = (a, b) => (a && b ? Math.min(a, b) : a || b);
const CANDLE = FLAMES.map((_, i) => 'candle' + i);
const rose = {
  id: 'rose', day: true, marks: ['lift', 'beast', 'bed', ...CANDLE, 'dream', 'boss', 'wake'], beats: { uninvited: 'boss' }, group: m => (m.startsWith('candle') ? 'candle' : m),
  has(T, now) { const s = night(T?.rose, now), up = isAwake(s, now); return m => up || (m.startsWith('candle') ? s.s > STEP.candles || s.s === STEP.candles && !!(s.c & 1 << +m.slice(6)) : { lift: s.s > 0, beast: s.s > STEP.carry || s.s === STEP.carry && s.m > 0, bed: s.s > STEP.carry, dream: s.s > STEP.dream, boss: s.s > STEP.boss }[m] === true); },
  can(T, now, m) { const s = night(T?.rose, now); return !isAwake(s, now) && (m.startsWith('candle') ? s.s === STEP.candles && !(s.c & 1 << +m.slice(6)) : { lift: s.s === STEP.sleep && isDone(T, 'thorn'), beast: s.s === STEP.carry && !s.m, bed: s.s === STEP.carry && s.m > 0, dream: s.s === STEP.dream, boss: s.s === STEP.boss, wake: s.s === STEP.chair }[m] === true); },
  set(T, now, m) {
    const s = T.rose = night(T.rose, now);
    if (m === 'lift') { s.s = STEP.carry; s.m = 0; s.t0 = now; if (T.guest?.id === 'thorn') T.guest = null; } else if (m === 'beast') s.m = 1; else if (m === 'bed') { s.s = STEP.candles; s.c = 0; }
    else if (m.startsWith('candle')) { s.c |= 1 << +m.slice(6); if (s.c === ALL) { s.s = STEP.dream; s.d0 = now; } } else if (m === 'dream') s.s = STEP.boss; else if (m === 'boss') s.s = STEP.chair;
    else if (m === 'wake') { const first = s.n === 0; Object.assign(s, { n: s.n + 1, s: 0, c: 0, m: 0, t0: 0, d0: 0, base: now, until: now + NIGHT }); return { gift: first ? ROSE : ROSES, first }; }
    return null;
  },
  since(T, his, now) { const s = T.rose = night(T.rose, now), o = night(his?.rose, now); for (const k of ['t0', 'd0']) s[k] = early(s[k], o[k]); },
  before(p) { const T = p.tales ??= {}; if (isDone(T, 'thorn')) return; T.thorn = TALES.find(q => q.id === 'thorn').steps.length; const had = p.meals ??= []; if (!had.includes('tthorn')) had.push('tthorn'); }, // her small tale comes before this one. Skipped as well, so without its feast
};
// The hidden princesses: a mark for every step, and for every foe of a step that is a fight ("2.0", "2.1", then "2")
const tale = q => {
  const own = FOES[q.id] ?? {}, foes = i => own[i]?.who.length ?? 0, marks = q.steps.flatMap((_, i) => [...Array.from({ length: foes(i) }, (_, b) => `${i}.${b}`), String(i)]), cut = m => m.split('.').map(Number), bits = (T, i) => (Number.isInteger(T?.[`${q.id}.f${i}`]) ? T[`${q.id}.f${i}`] : 0);
  return {
    id: q.id, marks, group: m => (m.includes('.') ? cut(m)[0] + '.' : m),
    has: T => m => { const [i, b] = cut(m), n = stepOf(T, q.id); return n > i || b !== undefined && n === i && !!(bits(T, i) & 1 << b); },
    can(T, now, m) { const [i, b] = cut(m); return stepOf(T, q.id) === i && (b === undefined || !(bits(T, i) & 1 << b)); },
    set(T, now, m) { const [i, b] = cut(m), k = `${q.id}.f${i}`; if (b !== undefined) { T[k] = bits(T, i) | 1 << b; return null; } T[q.id] = i + 1; if (foes(i)) T[k] = (1 << foes(i)) - 1; return i + 1 === q.steps.length ? { page: q.id } : null; },
  };
};
export const STORIES = [snow, rose, ...TALES.filter(q => q.steps.length && !q.closed).map(tale)];
export const storyOf = id => STORIES.find(q => q.id === id) ?? null;
export const marksOf = (T, now) => Object.fromEntries(STORIES.map(q => { const has = q.has(T, now); return [q.id, q.marks.filter(has)]; }));
export const leftOf = (q, T, now) => { const has = q.has(T, now); return q.marks.find(m => !has(m)) ?? null; };
export const isOn = (q, T, now) => { const has = q.has(T, now); return q.marks.some(has) && !q.marks.every(has); };

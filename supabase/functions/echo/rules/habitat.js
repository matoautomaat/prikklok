// ECHO ISLES: the homes of the visitors. The only way an animal joins you: you find its home, you help, and then it asks YOU.
// No fight, no lantern, no cost, no clock and no luck. A visitor is not one of the animals in the wild (wilds.js): it has an id of its own
// ('visitor.porsela.0'), so nothing that fights can ever find it, and whoever was fought is never the one that comes along.
// Pure: the browser, the server and the tests run this same file. The picture of a home is in echo/habitat.js and echo/habitat/<id>.js.
//
// ONE ROW PER KIND (how to add one: read HABITATS below, then echo/habitat.js):
//   id        the species            land   'isles' or the key of a land (lands.js)       area   the zone, for where it says it comes from
//   at, r     [x, z] the middle of the home and how far it reaches: outside of it the server believes nothing
//   y         how high it lies, only when that is far from 0 (the windy crags: 15)      bare: [[x, z, r], ...]  more trodden earth (../habitat/ground.js)
//   isle      true: it waits on something that its own home builds (an island in the water), not on the ground of the land
//   wait      [x, z] where the visitor sits when it is at home (a step may have  stand: [x, z]  of its own)
//   name, line, find   [nl, zh]: the name of the place, the one line in the book afterwards, where to look before
//   steps     in order, each { kind, ... , say: [nl, zh] | null (one short line, once) }
//       follow { marks: [[x, z], ...], r }                      walk along the tracks; there when you are at the last one
//       turn   { parts: [{ at, n, from, goal }], r }            touch a thing and it turns one notch of n; done when all are right
//       repeat { spots: [{ at, note }], tune: [0, 1], r }       it shows them in order, you do the same, as slowly as you like
//       place  { things: [{ at }], holes: [{ at, takes }], r }  pick one up, lay it where it fits (takes: which thing; any: true on the step: all fit everywhere)
//       still  { at, r, s }                                     stand still for s seconds; moving is never punished
//       light  { spots: [{ at }], order: [2, 0, 1] | null, r }  touch them; with an order: the one it points at (not every spot has to be in it; look: true: it
//                                                               stays where it is and only turns its head to the right one)
//       route  { points: [[x, z], ...], order: true|false, r }  walk past all of them
//     every step but follow, still and route may have  label: [nl, zh]  for its button;  every step may have  stand: [x, z]  where the visitor waits
//     route may have  show: true  (it hops the way first; beats: [0, 1, ...] a longer rest after a stone);  turn may have  sound: { name, done }  instead of water
//     every step may have  keeps: 'name'  -> what changes in the world and stays (the picture asks `kept`)
//   art       the file in echo/habitat/ that draws it, when that is not the id;  tap: the movement it shows a thing with;  guests: another row than GUESTS
//   print     { kind: 'claw' | 'paw' | 'hoof' | 'leaf' | 'light', color, size }: what lies on the ground in a follow step (left out: wet claws)
//   call      { name: 'note', n, on, vol, pitch }: what you hear when it calls you (audio.js; left out: a hollow tap). You always see a ring as well
//   again     [[step, ...], ...]: what it asks when it visits another time (left out: the same steps with another tune, order or goal)
import { DAY } from './clock.js';
import { BY_ID } from './species.js';
import { HOMES_A } from './homes_a.js';
import { HOMES_B } from './homes_b.js';
import { rng, hash, shuffle } from './rand.js';
import { TRAINER, TRAINERS } from './temples.js';
import { GUARD, GUARDS } from './guards.js';
import { KEEPER, KEEPERS } from './keepers.js';

export const KINDS = ['follow', 'turn', 'repeat', 'place', 'still', 'light', 'route'];
export const REACH = 3; // so far beside the touching distance the server still believes you: a phone and a server never see exactly the same
// Who comes along at the first visit, the second, ...: no luck in it. Every colour, the grown form and the old one of a kind can be a friend this way.
export const GUESTS = [{}, { hue: 'dawn' }, { stage: 1 }, { hue: 'jade' }, { stage: 1, hue: 'dawn' }, { hue: 'moon' }, { stage: 1, elder: true }];
const TEMPER = ['calm', 'playful', 'brave'], YOUNG = 3;

export const HABITATS = [
  {
    id: 'porsela', land: 'isles', area: 'meadow', at: [-19.6, 39.6], r: 10, wait: [-20.9, 38.2],
    name: ['The Shell Room', '贝壳育室'],
    find: ['Wet paw prints lead from the camp to the quiet shore in the southwest.', '营地旁有一串湿湿的脚印，通向西南边安静的海岸。'],
    line: ['You let the stream run through her shell room again. After that she came with you.', '你让溪水重新流进贝壳育室，后来它就跟你走了。'],
    steps: [
      { kind: 'follow', marks: [[-4, 16.5], [-9.6, 20.6], [-15.8, 25.4], [-16.8, 30.2], [-20.2, 34.8]], r: 2.6, say: null },
      { kind: 'turn', parts: [{ at: [-16.5, 42.2], n: 4, from: 0, goal: 2 }], r: 2.1, stand: [-18.7, 40], keeps: 'water', say: ['The shell room is dry. The stream runs right past it.', '育室干了，溪水就从旁边流过。'] },
      { kind: 'repeat', spots: [{ at: [-19.3, 37.6], note: 0 }, { at: [-22.5, 37.7], note: 4 }], tune: [0, 1], r: 1.7, keeps: 'flower', say: ['She taps two shells. Do what she does.', '它敲了敲两枚贝壳，跟着敲敲看。'] },
    ],
    again: [
      [{ kind: 'repeat', spots: [{ at: [-19.3, 37.6], note: 0 }, { at: [-22.5, 37.7], note: 4 }], tune: [1, 0, 0], r: 1.7, say: null }],
      [{ kind: 'repeat', spots: [{ at: [-19.3, 37.6], note: 0 }, { at: [-22.5, 37.7], note: 4 }], tune: [0, 1, 1], r: 1.7, say: null }],
      [{ kind: 'repeat', spots: [{ at: [-19.3, 37.6], note: 0 }, { at: [-22.5, 37.7], note: 4 }], tune: [1, 0, 1], r: 1.7, say: null }],
    ],
  },
  ...HOMES_A, ...HOMES_B,
];
export const HABITAT = Object.fromEntries(HABITATS.map(h => [h.id, h]));

// ------------------------------------------------------------------------------------------------ one visit
const list = v => Array.isArray(v), int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const flat = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
export const spotsOf = s => (s.marks ?? s.points ?? (s.parts ?? s.spots ?? s.holes)?.map(p => p.at) ?? [s.at]); // every place where something of a step is
// the same step a little different for the n-th visit, when the row does not say how
function vary(s, n) {
  if (!n) return s;
  if (s.kind === 'repeat') { const k = s.spots.length, len = Math.min(5, s.tune.length + (n % 2)); return { ...s, tune: Array.from({ length: len }, (_, i) => (s.tune[i % s.tune.length] + n + (i >= s.tune.length ? 1 : 0)) % k) }; }
  if (s.kind === 'turn') return { ...s, parts: s.parts.map(p => { const goal = (p.goal + n) % p.n; return { ...p, goal, from: goal === p.from ? (p.from + 1) % p.n : p.from }; }) };
  if (s.kind === 'light' && s.order) { const k = n % s.order.length; return { ...s, order: [...s.order.slice(k), ...s.order.slice(0, k)] }; }
  return s;
}
export function stepsOf(row, n = 0, h = null) { // h: what is in the save. With it a kind that has a puzzle asks its puzzle; who was halfway the old way, goes on the old way
  if (h && PUZZLES[row.id] && (!h.s || h.q)) return [puzzleStep(row, n)];
  if (!n) return row.steps;
  return row.again?.length ? row.again[(n - 1) % row.again.length] : row.steps.map(s => vary(s, n));
}
// Is this what the step asks? answer: follow and still nothing; turn [where each part stands]; repeat [spots]; place [thing per hole]; light [spots]; route [points]
export function check(step, answer) {
  const same = (a, b) => list(a) && a.length === b.length && a.every((v, i) => v === b[i]), all = n => list(answer) && answer.length === n && answer.every(v => int(v, n)) && new Set(answer).size === n;
  switch (step.kind) {
    case 'think': return solved(step.game, answer);
    case 'follow': case 'still': return true; // being there is the answer; the server looks at where you are
    case 'turn': return same(answer, step.parts.map(p => p.goal));
    case 'repeat': return same(answer, step.tune);
    case 'place': return step.any ? all(step.holes.length) : same(answer, step.holes.map(h => h.takes));
    case 'light': return step.order ? same(answer, step.order) : all(step.spots.length);
    case 'route': return step.order ? same(answer, step.points.map((_, i) => i)) : all(step.points.length);
  }
  return false;
}
// Close enough to something of this step? at: [x, z]
export function nearStep(step, at) {
  if (!list(at) || at.length !== 2 || !at.every(Number.isFinite)) return false;
  const s = step.kind === 'follow' ? [step.marks[step.marks.length - 1]] : spotsOf(step), r = (step.r ?? 2) + REACH;
  return s.some(p => flat(p, at) <= r);
}

// The playing of one step, without a picture: touch what is there and it says what came of it.
//   p.touch(i) -> 'more' it was good | 'wrong' (nothing is lost: it only begins again, slower) | 'done' | 'no' (nothing happens)
//   p.answer() for the server; p.wrong how often; p.next what it would like now (an index), p.state what there is to see; p.held the thing in your hands
export function createPlay(step) {
  const p = { step, kind: step.kind, over: false, wrong: 0, state: step.kind === 'turn' ? step.parts.map(o => o.from) : step.kind === 'place' ? step.holes.map(() => null) : [], held: null };
  const end = () => { p.over = true; return 'done'; }, miss = () => { p.wrong++; return 'wrong'; };
  p.touch = (i, what) => {
    if (p.over) return 'no';
    switch (step.kind) {
      case 'think': if (!check(step, i)) return miss(); p.state = i; return end(); // i: the whole answer (puzzle_view.js)
      case 'turn': { const o = step.parts[i]; if (!o || p.state[i] === o.goal && step.parts.length > 1 && !step.free) return 'no'; p.state[i] = (p.state[i] + 1) % o.n; return check(step, p.state) ? end() : 'more'; }
      case 'repeat': if (!step.spots[i]) return 'no'; if (step.tune[p.state.length] !== i) { p.state = []; return miss(); } p.state.push(i); return p.state.length === step.tune.length ? end() : 'more';
      case 'place': // what: 'hole' when you touch a place, else a thing. A thing that does not fit stays in your hands
        if (what !== 'hole') { if (!step.things[i] || p.state.includes(i) || p.held === i) return 'no'; p.held = i; return 'more'; }
        if (!step.holes[i] || p.held === null || p.state[i] !== null) return 'no';
        if (!step.any && step.holes[i].takes !== p.held) return miss();
        p.state[i] = p.held; p.held = null; return p.state.every(v => v !== null) ? end() : 'more';
      case 'light': case 'route': {
        const n = (step.spots ?? step.points).length, order = step.kind === 'light' ? step.order : step.order ? step.points.map((_, k) => k) : null;
        if (!int(i, n) || p.state.includes(i)) return 'no';
        if (order && order[p.state.length] !== i) { if (step.kind === 'route') return 'no'; p.state = []; return miss(); }
        p.state.push(i); return p.state.length === (order ?? { length: n }).length ? end() : 'more';
      }
      default: return end(); // follow and still: whoever calls it saw that you were there
    }
  };
  Object.defineProperty(p, 'next', { get: () => (p.over ? -1 : step.kind === 'repeat' ? step.tune[p.state.length] : step.kind === 'light' && step.order ? step.order[p.state.length] : step.kind === 'turn' ? step.parts.findIndex((o, i) => p.state[i] !== o.goal) : p.state.length) });
  p.reset = () => { if (!p.over) { p.state = step.kind === 'turn' || step.kind === 'place' ? p.state : []; } };
  p.answer = () => (step.kind === 'follow' || step.kind === 'still' ? null : [...p.state]);
  return p;
}

// ------------------------------------------------------------------------------------------------ what is in a save
// p.homes = { porsela: { n: how many came along from here, s: steps done in this visit, c: the last one's id, at: when } }; nothing there: never been
export const homeOf = (homes, id) => { const h = homes?.[id]; return { n: h?.n | 0, s: h?.s | 0, c: h?.c ?? null, at: h?.at ?? 0, q: h?.q ? 1 : 0 }; }; // q: this visit goes by its puzzle
export const visitorId = (id, n) => `visitor.${id}.${n}`;
// Somebody is here at the first visit, and after that from the next day of the isles on (24 minutes). Whoever stays away misses nothing.
export const isHere = (homes, id, now) => { const h = homeOf(homes, id); return !h.n || h.s > 0 || Math.floor(now / DAY) > Math.floor(h.at / DAY); };
// What has changed for good: every `keeps` of a step that was done once. -> ['water', 'flower']
export const keptOf = (row, h) => row.steps.filter((s, i) => s.keeps && (h.n > 0 || h.q && h.s > 0 || i < h.s)).map(s => s.keeps);
export function guestOf(row, n) { // who visits: healthy, friendly, and always the same for the same visit
  const k = BY_ID[row.id], g = (row.guests ?? GUESTS)[n < GUESTS.length ? n : 1 + (n - 1) % (GUESTS.length - 1)], level = row.level ?? YOUNG;
  return { id: visitorId(row.id, n), species: row.id, stage: g.stage ?? 0, hue: g.hue ?? 'plain', temper: TEMPER[n % 3], level: g.stage ? Math.max(level, k.grows.level) + (g.elder ? 2 : 0) : level, ...(g.elder ? { elder: true } : {}) };
}

// ------------------------------------------------------------------------------------------------ the action (core.js: act.habitat)
// args: { id, do: 'step' | 'join', visit: n, step: i, answer, at: [x, z] }. x: as in core.js. `no(code)` refuses; a refusal changes nothing.
// 'bad' not a question | 'far' you are not there | 'not_ready' something comes before | 'tune' it is not this | 'gone' nobody visits now | 'full' the invitation waits
export async function helpHome(x, no, max) {
  const { p, now, args } = x, row = typeof args.id === 'string' && Object.prototype.hasOwnProperty.call(HABITAT, args.id) ? HABITAT[args.id] : no('bad'), h = homeOf(p.homes, row.id), visit = args.visit ?? 0;
  if (!Number.isInteger(visit) || visit < 0 || visit > 1e6 || !['step', 'join'].includes(args.do)) no('bad');
  if (visit > h.n) no('bad');
  if (visit < h.n) { // it came along already: pressed twice, another phone, or an answer that never arrived. The same one, never another
    if (args.do === 'join' && visit === h.n - 1) { const c = x.list.find(o => o.id === h.c); x.part('homes'); if (c) x.changed(c); return { again: true, home: row.id, ...(c ? { creature: c } : {}) }; }
    x.part('homes'); return { again: true, home: row.id };
  }
  if (!isHere(p.homes, row.id, now)) no('gone');
  const steps = stepsOf(row, h.n, h), q = steps[0].kind === 'think' ? { q: 1 } : {};
  if (args.do === 'step') {
    const i = args.step;
    if (!int(i, steps.length)) no('bad');
    if (i < h.s) { x.part('homes'); return { again: true, home: row.id, step: h.s }; }
    if (i > h.s) no('not_ready');
    if (!nearStep(steps[i], args.at)) no('far');
    if (!check(steps[i], args.answer)) no('tune');
    (p.homes ??= {})[row.id] = { n: h.n, s: i + 1, c: h.c, at: h.at, ...q };
    x.part('homes');
    return { home: row.id, step: i + 1, ...(steps[i].keeps && !h.n ? { keeps: steps[i].keeps } : {}) };
  }
  if (h.s < steps.length) no('not_ready');
  if (!list(args.at) || args.at.length !== 2 || !args.at.every(Number.isFinite) || flat(row.at, args.at) > row.r + REACH) no('far');
  if (x.list.length >= max) no('full');
  const { id: _, ...g } = guestOf(row, h.n), c = await x.add({ ...g, from: row.area, hearts: 1 });
  (p.homes ??= {})[row.id] = { n: h.n + 1, s: 0, c: c.id, at: now, ...q };
  x.part('homes');
  x.friend(row.id);
  return { home: row.id, creature: c, joined: true };
}

// ------------------------------------------------------------------------------------------------ the puzzles
// Small puzzles for a clever head: people who used to let their animals battle ask you one instead (the picture: echo/puzzle_view.js).
//   riddle  three little questions, four answers each              answer [which, which, which]
//   match   stones that lie face down, two of each                 answer [[a, b], ...] every pair once
//   next    three rows that go on: which stone comes now?          answer [which, which, which]
//   path    step on every stone once, side by side, from the paw   answer [cell, cell, ...]
// The puzzle follows from who asks and how often you solved his alone: the same on every phone and on the server.
export const ASKS = { // one short line: English, Chinese
  riddle: ['Answer three riddles.', '答对三个谜语。'], match: ['Find the stones that belong together.', '找出成对的石头。'],
  next: ['Which stone comes next?', '下一块是哪块石头？'], path: ['Step on every stone once.', '每块石头只踩一次，走完全部。'],
};
const Q = (en, zh, ...a) => ({ ask: [en, zh], options: a }); // the first answer is the right one; the puzzle shuffles them
export const RIDDLES = [
  Q('I grow when it rains and hide when it is dry. I cover old stones.', '下雨我就长，天干我就躲，老石头上都是我。', ['Moss', '青苔'], ['Sand', '沙子'], ['Smoke', '烟'], ['Glass', '玻璃']),
  Q('The more you take away, the bigger I get.', '越拿走，我越大。', ['A hole', '洞'], ['A hill', '小山'], ['A cloud', '云'], ['A tree', '树']),
  Q('I follow you all day, but in the dark I am gone.', '白天一直跟着你，天黑我就不见了。', ['Your shadow', '影子'], ['The wind', '风'], ['A river', '小河'], ['A star', '星星']),
  Q('I have a bed but never sleep, and a mouth but never eat.', '有床不睡觉，有口不吃饭。', ['A river', '河'], ['A bear', '熊'], ['A house', '房子'], ['A flower', '花']),
  Q('I come out at night without being called, and leave without being taken.', '晚上不叫自己来，白天没拿就不见。', ['The stars', '星星'], ['The birds', '小鸟'], ['The bees', '蜜蜂'], ['The rain', '雨']),
  Q('You can hear me, but never see or hold me.', '听得见，看不见，也抓不住。', ['An echo', '回声'], ['A bell', '铃铛'], ['A drum', '鼓'], ['A frog', '青蛙']),
  Q('I get wetter the more I dry.', '越擦干别人，自己越湿。', ['A towel', '毛巾'], ['The sun', '太阳'], ['A fish', '鱼'], ['A leaf', '叶子']),
  Q('I have many teeth but I never bite.', '牙齿很多，从来不咬人。', ['A comb', '梳子'], ['A cat', '猫'], ['A shark', '鲨鱼'], ['A shoe', '鞋子']),
  Q('I am light as a feather, yet nobody can hold me for long.', '轻得像羽毛，谁都憋不了很久。', ['Your breath', '呼吸'], ['A stone', '石头'], ['A lamp', '灯'], ['A boat', '船']),
];
export const SHAPES = 8; // so many different signs a stone can have (the picture draws them)
export function puzzleOf(kind, id, n = 0, size = 0) { // size 0, 1, 2: a little bigger
  const R = rng(hash('puzzle', id, n)), more = Math.min(2, size), die = k => Math.floor(R() * k);
  if (kind === 'riddle') return { kind, rounds: shuffle(R, RIDDLES).slice(0, 3).map(q => { const order = shuffle(R, [0, 1, 2, 3]); return { ask: q.ask, options: order.map(i => q.options[i]), right: order.indexOf(0) }; }) };
  if (kind === 'match') { const pairs = 6 + more, signs = shuffle(R, Array.from({ length: SHAPES }, (_, i) => i)).slice(0, pairs); return { kind, stones: shuffle(R, [...signs, ...signs]) }; }
  if (kind === 'next') return { kind, rounds: [0, 1, 2].map(k => { // a row that repeats (a b b a b b ..), then one with two things that change at their own pace
    const s = shuffle(R, Array.from({ length: SHAPES }, (_, i) => i)), P = [[0, 1, 1], [0, 1, 2, 1], [0, 0, 1, 2]][(k + die(3)) % 3], len = 8 + k + more, turn = k + more > 1 ? 3 : 1;
    const at = i => ({ sign: s[P[i % P.length]], tone: turn > 1 ? i % turn : 0 }), right = at(len), wrong = []; for (const c of shuffle(R, [0, 1, 2].flatMap(q => (turn > 1 ? [0, 1, 2] : [0]).map(tone => ({ sign: s[q], tone }))).concat({ sign: s[3], tone: right.tone }))) if (wrong.length < 3 && (c.sign !== right.sign || c.tone !== right.tone)) wrong.push(c);
    const options = shuffle(R, [right, ...wrong]); return { row: Array.from({ length: len }, (_, i) => at(i)), options, right: options.indexOf(right) };
  }) };
  const w = 5, h = 5, want = 14 + 3 * more; let best = []; // a walk over the field: the stones are where it went, so there always is a way
  for (let t = 0; t < 400 && best.length < want; t++) { const l = [die(w * h)]; for (;;) { const o = beside(l[l.length - 1], w, h).filter(c => !l.includes(c)); if (!o.length || l.length === want) break; l.push(o[die(o.length)]); } if (l.length > best.length) best = l; }
  return { kind, w, h, start: best[0], stones: best.slice().sort((a, b) => a - b), way: best };
}
export function beside(c, w, h) { const x = c % w, y = (c - x) / w, o = []; if (y) o.push(c - w); if (x < w - 1) o.push(c + 1); if (y < h - 1) o.push(c + w); if (x) o.push(c - 1); return o; }
export function solved(g, a) { // every good answer counts, not only the one we thought of
  if (!g || !list(a) || a.length > 64) return false;
  if (g.rounds) return a.length === g.rounds.length && a.every((v, i) => v === g.rounds[i].right);
  if (g.kind === 'match') { const seen = new Set(); return a.length * 2 === g.stones.length && a.every(p => list(p) && p.length === 2 && p.every(i => int(i, g.stones.length) && !seen.has(i) && seen.add(i)) && g.stones[p[0]] === g.stones[p[1]]); }
  return a.length === g.stones.length && a[0] === g.start && new Set(a).size === a.length && a.every((c, i) => g.stones.includes(c) && (!i || beside(a[i - 1], g.w, g.h).includes(c)));
}
// Who asks one: everybody at a temple, the guards of the castle and the haunted house, the keepers at the stones. -> { kind, id, size } or null
const TURNS = ['next', 'match', 'path', 'riddle'], RANK = { easy: 0, hard: 1, rare: 2 };
export function askerOf(id) {
  const own = (o, k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null), t = own(TRAINER, id), g = own(GUARD, id), k = own(KEEPER, id);
  if (t) return { who: 'temple', kind: TURNS[TRAINERS.indexOf(t) % 4], size: RANK[t.rank] };
  if (g) return { who: 'guard', kind: TURNS[GUARDS.indexOf(g) % 4], size: 0 };
  if (k) return { who: 'keeper', kind: TURNS[(KEEPERS.indexOf(k) + 1) % 4], size: k.n - 1 };
  return null;
}
export const solvedBy = (s, id) => { const a = askerOf(id); return a?.who === 'temple' ? s.temples?.[id]?.n | 0 : a?.who === 'guard' ? s.guards?.[id]?.n | 0 : s.keepers?.[id] | 0; }; // how often already
export const puzzleBy = (id, n) => { const a = askerOf(id); return a && puzzleOf(a.kind, id, n, a.size); };
// Eight kinds do not ask for work but for a clever head: one puzzle at their home (step kind 'think'), a little bigger at every visit. The other homes ask what they always asked.
export const PUZZLES = { mosso: 'riddle', lumi: 'riddle', geodor: 'match', zijdra: 'match', dakko: 'next', inkra: 'next', tingel: 'path', lotil: 'path' };
export const puzzleFor = (id, n = 0) => (Object.prototype.hasOwnProperty.call(PUZZLES, id) ? puzzleOf(PUZZLES[id], id, n, n) : null);
const puzzleStep = (row, n) => ({ kind: 'think', at: row.wait, r: 3, say: null, game: puzzleFor(row.id, n) });
export const AFTER = ['You solved its puzzle. Then it came with you.', '你解开了它的谜题，后来它就跟你走了。']; // the line in the book

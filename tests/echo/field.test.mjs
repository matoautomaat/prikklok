// ECHO ISLES: the turn-based fight (web/sky/echo/rules/field.js and moves.js), and whether it is a fair game.
//   node --test tests/echo/field.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, BY_ID, FAMILIES, TEMPERS } from '../../web/sky/echo/rules/species.js';
import { MOVES, LEARN_AT, learnsOf, learnt, movesOf } from '../../web/sky/echo/rules/moves.js';
import { createField, playField, STATUSES, STYLES, ROW } from '../../web/sky/echo/rules/field.js';
import { STARTERS } from '../../web/sky/echo/rules/core.js';
import { rng, shuffle } from '../../web/sky/echo/rules/rand.js';

const IDS = SPECIES.map(s => s.id), TEMPER = Object.keys(TEMPERS), ALL = Object.values(MOVES).filter(m => m.family), COMMON = SPECIES.filter(s => s.rarity === 'common').map(s => s.id);
const mean = l => l.reduce((a, b) => a + b, 0) / l.length, of = (R, l) => l[Math.floor(R() * l.length)], half = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
const both = (n, where) => { assert.ok(Array.isArray(n) && n.length === 2 && n.every(x => typeof x === 'string' && x), where); assert.match(n[1], /[\u4e00-\u9fff]/, where); };
const mk = (R, species, level, more = {}) => ({ id: species, species, stage: level >= 12 ? 1 : 0, level, temper: of(R, TEMPER), hue: 'plain', ...more });
const team = (R, n, level) => shuffle(R, IDS).slice(0, n).map(s => mk(R, s, level));
const seedOf = R => Math.floor(R() * 4294967296);
// three players: one that thinks, one that does anything, one that always takes the hardest blow
const thinks = F => F.advice();
const anything = (F, R) => { const l = F.choices(), m = l.filter(c => c.move); return of(R, m.length ? m : l); };
const hits = (F, style = 'normal') => { if (F.need === 'change') return F.advice(); const l = F.choices().filter(c => c.move), own = l.filter(c => c.style === style), w = c => { const p = F.preview(c.move, c.style); return (p.lo + p.hi) * p.hit; }; return (own.length ? own : l).reduce((a, b) => (w(b) > w(a) ? b : a)); };
function play(o, player, R, each) { const F = createField(o); let n = 0; while (!F.done) { const c = player(F, R), e = F.act(c); assert.ok(e, `refused: ${JSON.stringify(c)}`); each?.(F, e, c); assert.ok(++n < 200, 'it goes on for ever'); } return F; }
const wins = (n, make, player, R) => { const w = [], t = []; for (let k = 0; k < n; k++) { const F = play({ seed: seedOf(R), ...make(k) }, player, R); w.push(+F.result.won); t.push(F.log.length); } return { won: mean(w), turns: t }; };

// ------------------------------------------------------------------------------------------------ the data
test('ten moves of every family and the own moves of later kinds, complete in both languages, short enough for a button', () => {
  assert.ok(ALL.length >= 60); assert.equal(new Set(ALL.map(m => m.id)).size, ALL.length); // more than ten: only as somebody's own special move
  const LOOK = ['strike', 'dash', 'throw', 'beam', 'rain', 'wave', 'guard', 'heal', 'lift', 'song'], KNOWN = ['status', 'chance', 'hits', 'push', 'drain', 'heal', 'healAll', 'shield', 'free', 'guard', 'thorns', 'dodge', 'up', 'down', 'breath', 'combo', 'last', 'pierce', 'counter', 'swift'];
  for (const f in FAMILIES) { const l = ALL.filter(m => m.family === f); assert.ok(l.length >= 10, f); for (const m of l.slice(10)) assert.ok(SPECIES.some(s => s.ability === m.id && s.family === f), m.id); }
  for (const m of [...ALL, MOVES.breathe]) {
    both(m.name, m.id); both(m.text, m.id); assert.ok(m.name[0].length <= 20 && m.name[1].length <= 5 && m.text[0].length <= 70 && m.text[1].length <= 24, m.id);
    assert.ok(LOOK.includes(m.look), m.id); assert.ok(m.uses >= 3 && m.wait >= 40 && m.wait <= 160 && m.power >= 0 && m.power <= 100, m.id);
    for (const k in m.effect ?? {}) assert.ok(KNOWN.includes(k), `${m.id}: ${k}`);
    if (m.effect?.status) assert.ok(STATUSES[m.effect.status] && m.effect.chance > 0); if (m.effect?.combo) assert.ok(STATUSES[m.effect.combo[0]]);
    assert.ok(m.power || m.effect, m.id);
  }
  assert.equal(new Set(ALL.map(m => m.name[0])).size, ALL.length); assert.equal(new Set(ALL.map(m => m.name[1])).size, ALL.length);
  for (const l of [STATUSES, STYLES]) for (const k in l) { both(l[k].name, k); both(l[k].text, k); }
  assert.equal(Object.keys(STATUSES).length, 6); assert.deepEqual(new Set(Object.values(STATUSES).map(s => s.of)), new Set(Object.keys(FAMILIES)));
});
test('every kind learns eight moves, its signature first of all, and every move can be learnt', () => {
  const seen = new Set();
  for (const s of SPECIES) {
    const l = learnsOf(s.id); assert.equal(l.length, 8); assert.equal(new Set(l.map(x => x.move)).size, 8, s.id); l.forEach((x, i) => { assert.ok(MOVES[x.move], `${s.id}: ${x.move}`); assert.equal(x.level, LEARN_AT[i]); seen.add(x.move); });
    if (MOVES[s.ability]) { assert.equal(l[2].move, s.ability); assert.ok(movesOf({ species: s.id, level: 1 }).includes(s.ability)); }
    assert.ok(l.slice(0, 4).filter(x => MOVES[x.move].power >= 40).length >= 2, `${s.id} can hit from the start`); assert.ok(l.some(x => MOVES[x.move].family !== s.family), `${s.id} knows something of another family`);
    for (const level of [1, 3, 9, 30]) { const m = movesOf({ species: s.id, level }); assert.equal(m.length, Math.min(4, learnt({ species: s.id, level }).length)); assert.ok(m.some(x => MOVES[x].power >= 40)); }
  }
  const c = { species: 'mosso', level: 10, moves: ['undertow', 'nonsense', 'oldtrunk', 'undertow', 'brambles'] }; // oldtrunk comes later, nonsense never
  assert.deepEqual(movesOf(c).slice(0, 2), ['undertow', 'brambles']); assert.equal(movesOf(c).length, 4);
  for (const bad of [null, 'undertow', 5, {}]) assert.equal(movesOf({ ...c, moves: bad }).length, 4);
  const idle = ALL.filter(m => !seen.has(m.id)).map(m => m.id); assert.deepEqual(idle.filter(id => id !== 'pollenpuff'), [], 'nobody learns these'); // pollenpuff waits for a new kind
});

// ------------------------------------------------------------------------------------------------ the same everywhere
test('the same seed and the same choices give the same fight, and the server gets the same result', () => {
  const R = rng(1); let other = 0;
  for (let n = 0; n < 120; n++) {
    const lv = 2 + n % 26, o = { seed: seedOf(R), mine: team(R, 1 + n % 6, lv), theirs: team(R, 1 + n % 4, lv), kind: n % 2 ? 'wild' : 'trainer', skill: ['easy', 'hard', 'master'][n % 3] }, was = JSON.stringify(o);
    const one = createField(o), two = createField(structuredClone(o)); assert.deepEqual(one.opening, two.opening);
    while (!one.done) { const c = n % 2 ? one.advice() : anything(one, R); assert.deepEqual(one.act(c), two.act(structuredClone(c))); assert.deepEqual(one.order, two.order); }
    assert.equal(JSON.stringify(o), was, 'what you give is not changed');
    const s = playField({ ...o, choices: JSON.parse(JSON.stringify(one.log)) }); assert.ok(s.ok && s.done); assert.deepEqual(s.result, one.result);
    if (playField({ ...o, seed: o.seed + 1, choices: one.log }).result?.turns !== one.result.turns) other++;
    const cut = playField({ ...o, choices: one.log.slice(0, -1) }); assert.ok(cut.ok && !cut.done && !cut.result); assert.equal(playField({ ...o, choices: [...one.log, { leave: true }] }).ok, false);
  }
  assert.ok(other > 50);
});
test('nonsense is refused and nothing happens then', () => {
  const R = rng(2), o = { seed: 9, mine: team(R, 3, 8), theirs: team(R, 2, 8), kind: 'trainer' }, F = createField(o), was = JSON.stringify([F.sides, F.order]);
  for (const c of [null, undefined, 5, 'x', {}, { move: 'nope' }, { move: 'constructor' }, { move: F.me.moves[0].id, style: 'toString' }, { move: F.me.moves[0].id, style: 'huge' }, { move: 'breathe' }, { change: F.front[0] }, { change: 9 }, { change: '1' }, { change: -1 }, { change: null }, { lantern: 'paper' }]) assert.equal(F.act(c), null, JSON.stringify(c));
  assert.equal(JSON.stringify([F.sides, F.order]), was); assert.equal(F.log.length, 0); assert.equal(playField({ ...o, choices: [{ move: 'nope' }] }).ok, false); assert.equal(playField({ ...o, choices: 'x' }).ok, false);
});

// ------------------------------------------------------------------------------------------------ what you are told is true
test('a preview changes nothing and tells the truth: the row, the damage, the last blow', () => {
  const R = rng(3); let blows = 0, rows = 0, last = 0;
  for (let n = 0; n < 250; n++) {
    const lv = 3 + n % 25; let P = null, hp = 0;
    play({ seed: seedOf(R), mine: team(R, 1 + n % 3, lv), theirs: team(R, 1 + n % 2, lv), kind: 'trainer' }, F => {
      const was = JSON.stringify([F.sides, F.order, F.front]), l = F.choices(); for (const c of l) if (c.move) assert.ok(F.preview(c.move, c.style).ok); else assert.ok(F.previewChange(c.change).ok);
      F.advice(); assert.equal(JSON.stringify([F.sides, F.order, F.front]), was); assert.equal(F.order.length, ROW); if (F.need === 'choice') assert.deepEqual([F.order[0].s, F.order[0].i], [0, F.front[0]]);
      const c = n % 2 ? of(R, l) : F.advice(); P = c.move ? F.preview(c.move, c.style) : F.previewChange(c.change); hp = F.foe.hp + F.foe.shield; return c;
    }, R, (F, e, c) => {
      const mine = e.slice(0, e.findIndex(v => v.k === 'row') + 1 || e.length), blow = mine.filter(v => v.k === 'hit' && v.s === 1 && !v.back);
      if (blow.length && c.move) { const sum = blow.reduce((a, v) => a + v.n, 0); if (!blow.some(v => v.lucky) && hp > sum) { assert.ok(sum >= P.lo - blow.length && sum <= P.hi + blow.length, `${c.move}: ${sum} is not in ${P.lo}..${P.hi}`); blows++; } if (P.tires) { assert.ok(mine.some(v => v.k === 'tired' && v.s === 1), 'it was enough'); last++; } }
      if (mine.at(-1).k === 'row' && !mine.some(v => ['tired', 'miss'].includes(v.k) || (v.k === 'change' && v.s === 1)/* both fell: who they send now, nobody can know before */ || (v.k === 'status' && v.status === 'root'))) { assert.deepEqual(mine.at(-1).order.map(x => x.s), P.order.map(x => x.s)); rows++; }
    });
  }
  assert.ok(blows > 500 && rows > 500 && last > 50, `${blows} ${rows} ${last}`);
});
test('the events are the whole story: who follows them knows everybody\'s health', () => {
  const R = rng(4), kinds = new Set();
  for (let n = 0; n < 200; n++) {
    const lv = 3 + n % 25, o = { seed: seedOf(R), mine: team(R, 3, lv), theirs: team(R, 2, lv), kind: 'wild', skill: 'hard', catching: () => 0.03 }, F = createField(o), hp = F.sides.map(l => l.map(u => u.max)); let front = [0, 0], end = 0;
    const follow = e => { for (const v of e) {
      kinds.add(v.k);
      if (v.k === 'hit') { hp[v.s][v.i] -= v.n - v.blocked; if (hp[v.s][v.i] < 0) hp[v.s][v.i] = 0; } else if (v.k === 'hurt') hp[v.s][v.i] = Math.max(0, hp[v.s][v.i] - v.n); else if (v.k === 'heal') hp[v.s][v.i] += v.n;
      else if (v.k === 'change') { assert.equal(v.out, front[v.s]); front[v.s] = v.i; } else if (v.k === 'tired') assert.equal(hp[v.s][v.i], 0); else if (v.k === 'end') end++;
      if ('left' in v) assert.ok(v.left >= 0 && v.left <= 1); if (['turn', 'move'].includes(v.k)) assert.equal(v.i, front[v.s]);
    } };
    follow(F.opening);
    while (!F.done) { const c = n % 5 === 0 && R() < 0.3 && F.need === 'choice' ? { lantern: 'paper' } : anything(F, R); follow(F.act(c)); assert.deepEqual(hp, F.sides.map(l => l.map(u => u.hp))); assert.deepEqual(front, F.front); }
    assert.equal(end, 1); assert.equal(F.act({ leave: true }), null); assert.deepEqual(F.choices(), []); assert.equal(F.need, null);
  }
  for (const k of ['start', 'turn', 'move', 'hit', 'miss', 'heal', 'shield', 'guard', 'dodge', 'lift', 'push', 'breath', 'status', 'hurt', 'skip', 'free', 'tired', 'change', 'lantern', 'row', 'late', 'end']) assert.ok(kinds.has(k), `never seen: ${k}`);
});

// ------------------------------------------------------------------------------------------------ the rules one by one
const plain = (species, level, moves, more) => ({ id: species, species, stage: 0, level, temper: 'calm', hue: 'plain', moves, ...more });
test('quick is sooner and weaker, strong is later and harder, both cost more breath', () => {
  const F = createField({ seed: 1, mine: [plain('bambas', 12, ['leafbrush'])], theirs: [plain('mosso', 12)], kind: 'trainer' }), p = Object.fromEntries(Object.keys(STYLES).map(s => [s, F.preview('leafbrush', s)])), next = o => o.order.find(x => x.s === 0).at;
  assert.ok(p.quick.hi < p.normal.lo && p.normal.hi < p.strong.lo + 2 && next(p.quick) < next(p.normal) && next(p.normal) < next(p.strong)); assert.deepEqual([p.quick.breath, p.normal.breath, p.strong.breath], [2, 1, 2]);
  const m = F.me.moves.find(x => x.id === 'leafbrush'), had = m.left; F.act({ move: 'leafbrush', style: 'strong' }); assert.equal(m.left, had - 2);
});
test('out of breath: a move stops, and when nothing is left it catches its breath', () => {
  const used = id => Object.fromEntries(learnt({ species: 'bambas', level: 3 }).map(m => [m, MOVES[m].uses - (m === id ? 1 : 0)])), o = { seed: 3, theirs: [plain('porsela', 3)], kind: 'wild' };
  const F = createField({ ...o, mine: [plain('bambas', 3, null, { used: used('leafbrush') })] }); assert.equal(F.preview('leafbrush', 'quick').why, 'breath'); assert.ok(F.preview('leafbrush').ok); assert.equal(F.preview('peachstone').ok, false); assert.equal(F.act({ move: 'breathe' }), null);
  const E = createField({ ...o, mine: [plain('bambas', 3, null, { used: used('') })] }); assert.deepEqual(E.choices(), [{ move: 'breathe', style: 'normal' }]); assert.deepEqual(E.advice(), { move: 'breathe', style: 'normal' }); assert.ok(E.act({ move: 'breathe' })); assert.ok(E.me.moves.every(m => m.left === 3));
});
test('the six statuses: each does its one thing, one at a time, not on its own family, and it goes by itself', () => {
  const give = { burn: ['vonkel', 'lampoil'], soak: ['zijdra', 'rainveil'], root: ['mosso', 'knotroot'], dazzle: ['tingel', 'crackfluff'], stone: ['dakko', 'jadeseal'], sleepy: ['lumi', 'cradlewind'] }, R = rng(5), did = {};
  for (const id in give) for (let n = 0; n < 60; n++) {
    const [who, move] = give[id]; if (!learnt({ species: who, level: 30 }).includes(move)) { did[id] = 9; break; }
    const foe = of(R, IDS), F = createField({ seed: seedOf(R), mine: [plain(who, 30, [move], { left: 1 })], theirs: [mk(R, foe, 28, { stage: 0 })], kind: 'trainer' }); let turns = 0, on = false;
    while (!F.done && F.log.length < 12) {
      const c = F.preview(move).ok && !F.foe.status ? { move } : F.advice(), had = F.foe.status; if (c.move === move && BY_ID[foe].family === STATUSES[id].of) assert.equal(F.preview(move).status, null);
      for (const v of F.act(c)) {
        if (v.k === 'status' && v.s === 1) { assert.notEqual(BY_ID[foe].family, STATUSES[v.status].of); assert.ok(!on, 'one at a time'); if (v.status === id) { on = true; turns = 0; did[id] = (did[id] ?? 0) + 1; } else on = true; }
        if (v.k === 'turn' && v.s === 1 && on) turns++; if (v.k === 'free' && v.s === 1) { on = false; assert.ok(turns <= 3); } if (v.k === 'skip') assert.equal(v.status, 'sleepy'); if (v.k === 'hurt') assert.equal(v.status, 'burn');
      }
      if (had && F.foe.status) assert.ok(F.foe.status.turns <= STATUSES[F.foe.status.id].turns);
    }
  }
  for (const id in give) assert.ok(did[id] >= 5, `${id}: ${did[id]}`);
});
test('changing costs a turn, except when somebody is tired; a tired one stays out; who is held fast cannot go', () => {
  const R = rng(6); let forced = 0, held = 0;
  for (let n = 0; n < 80; n++) play({ seed: seedOf(R), mine: team(R, 4, 14), theirs: [mk(R, 'mosso', 15, { moves: ['knotroot', 'leafbrush'] }), ...team(R, 2, 15)], kind: 'trainer' }, anything, R, F => {
    if (F.need === 'change') { forced++; assert.ok(F.choices().every(c => 'change' in c)); assert.equal(F.act({ move: F.me.moves[0].id }), null); assert.equal(F.act({ change: F.front[0] }), null); }
    for (const u of F.sides[0]) if (u.tired) assert.equal(F.previewChange(u.i).ok, false);
    if (F.need === 'choice' && F.me.status?.id === 'root') { held++; assert.equal(F.previewChange((F.front[0] + 1) % 4).ok, false); }
  });
  assert.ok(forced > 40 && held > 5);
});
test('a lantern: only for a wild one, costs a turn, and its chance is what it says', () => {
  const R = rng(7), o = () => ({ seed: seedOf(R), mine: team(R, 2, 9), theirs: [mk(R, 'vliero', 7)], kind: 'wild' }); assert.equal(createField(o()).act({ lantern: 'paper' }), null); assert.equal(createField({ ...o(), kind: 'trainer', catching: () => 1 }).act({ lantern: 'paper' }), null);
  let got = 0; for (let n = 0; n < 2000; n++) { let i = null; const F = createField({ ...o(), catching: x => { i = x; return 0.3; } }), e = F.act({ lantern: 'jade' }), l = e.find(v => v.k === 'lantern'); assert.equal(i.lantern, 'jade'); assert.equal(i.foe, F.foe); assert.equal(i.best, 9); assert.ok(l.sways >= 1 && l.sways <= 3); got += l.caught; assert.equal(F.done, l.caught); if (l.caught) { assert.deepEqual([F.result.won, F.result.how, F.result.caught], [true, 'caught', 0]); assert.equal(e.at(-1).k, 'end'); } }
  assert.ok(Math.abs(got / 2000 - 0.3) < 0.04, String(got / 2000));
});
test('leaving always works and losing takes nothing away; the whole party learns, who fought most learns most', () => {
  const R = rng(8);
  for (let n = 0; n < 60; n++) {
    const mine = team(R, 6, 10), F = play({ seed: seedOf(R), mine, theirs: team(R, 3, 10), kind: 'trainer' }, thinks, R), { xp, team: t, won } = F.result; assert.equal(xp.length, 6); assert.deepEqual(xp.map(x => x.id), mine.map(c => c.id)); assert.ok(xp.every(x => Number.isInteger(x.n) && x.n > 0));
    const most = F.sides[0].reduce((a, b) => (b.turns > a.turns ? b : a)); assert.equal(Math.max(...xp.map(x => x.n)), xp[most.i].n); if (won) assert.deepEqual(F.result.beaten, [0, 1, 2]);
    for (const c of t) { assert.ok(c.left >= 0 && c.left <= 1); for (const m in c.used) assert.ok(c.used[m] > 0 && c.used[m] <= MOVES[m].uses); }
    const again = createField({ seed: 1, mine: mine.map((c, i) => ({ ...c, ...t[i] })), theirs: team(R, 1, 5), kind: 'wild' }); if (t.some(c => c.left > 0)) { if (!again.opening.some(v => v.k === 'hit' || v.k === 'status')) { assert.ok(!again.me.tired); again.sides[0].forEach((u, i) => assert.ok(Math.abs(u.left - t[i].left) < 0.01)); } } else assert.equal(again.result.how, 'lost'); // it goes on as it was
  }
  const F = createField({ seed: 1, mine: team(R, 1, 3), theirs: team(R, 1, 3), kind: 'wild' }), e = F.act({ leave: true }); assert.deepEqual(e.map(v => v.k), ['leave', 'end']); assert.equal(F.result.how, 'left');
});

// ------------------------------------------------------------------------------------------------ a fair game
const LV = [3, 5, 8, 12, 17, 23], one = (R, skill, more = 0) => k => ({ mine: [mk(R, of(R, IDS), LV[k % 6])], theirs: [mk(R, of(R, IDS), Math.max(1, LV[k % 6] + more))], kind: 'trainer', skill });
test('a fair fight takes 5 to 8 turns, and side or luck does not decide it', () => {
  const R = rng(20), r = wins(1500, one(R, 'master'), thinks, R), t = r.turns.sort((a, b) => a - b); assert.ok(Math.abs(r.won - 0.5) < 0.06, `won ${r.won}`);
  assert.ok(t[750] >= 5 && t[750] <= 8, `half of them within ${t[750]}`); assert.ok(t[150] >= 3 && t[1350] <= 13 && t.at(-1) < 40, `${t[150]} .. ${t[1350]}, longest ${t.at(-1)}`);
});
test('thinking helps: a clever player clearly beats one that does anything, more so with a team', () => {
  const R = rng(21), n = 900, a = wins(n, one(R, 'hard'), thinks, R).won, b = wins(n, one(R, 'hard'), anything, R).won, c = wins(n, one(R, 'hard'), F => hits(F), R).won; assert.ok(a - b > 0.2 && a - c > 0.12, `one: thinks ${a}, anything ${b}, hardest ${c}`);
  const three = k => ({ mine: team(R, 3, LV[k % 6]), theirs: team(R, 3, LV[k % 6]), kind: 'trainer', skill: 'hard' }), d = wins(300, three, thinks, R).won, e = wins(300, three, anything, R).won, f = wins(300, three, F => hits(F), R).won; assert.ok(d > 0.4 && e < 0.22 && f < 0.32, `three: thinks ${d}, anything ${e}, hardest ${f}`);
});
test('a level matters a little, five matter a lot', () => {
  const R = rng(22), at = d => wins(900, one(R, 'master', d), thinks, R).won, [m5, m1, p1, p5] = [-5, -1, 1, 5].map(at); assert.ok(m1 > 0.52 && m1 < 0.75 && p1 > 0.27 && p1 < 0.48, `one: ${m1} ${p1}`); assert.ok(m5 > 0.82 && p5 < 0.2, `five: ${m5} ${p5}`);
});
test('no kind, no family, no move and no style always wins', () => {
  const R = rng(23), kind = {}, fam = {}, move = {}, add = (o, k, v) => { (o[k] ??= []).push(v); };
  for (let k = 0; k < 8000; k++) { const c = [0, 1].map(() => { const s = of(R, IDS), level = LV[k % 6]; return mk(R, s, level, { moves: shuffle(R, learnt({ species: s, level })).slice(0, 4) }); }), F = play({ seed: seedOf(R), mine: [c[0]], theirs: [c[1]], kind: 'trainer', skill: 'master' }, thinks, R); c.forEach((x, s) => { const v = +(F.result.won === !s); add(kind, x.species, v); add(fam, BY_ID[x.species].family, v); for (const m of movesOf(x)) add(move, m, v); }); }
  for (const [o, lo, hi] of [[kind, 0.34, 0.66], [fam, 0.38, 0.62], [move, 0.32, 0.68]]) for (const k in o) { const e = 0.5 / Math.sqrt(o[k].length)/* what counting so few fights can be off */; assert.ok(o[k].length < 150 || (mean(o[k]) > lo - e && mean(o[k]) < hi + e), `${k} wins ${mean(o[k]).toFixed(2)} of ${o[k].length}`); }
  const s = Object.keys(STYLES).map(style => wins(700, one(R, 'hard'), F => hits(F, style), R).won); assert.ok(Math.max(...s) < 0.42 && Math.max(...s) - Math.min(...s) < 0.12, `always the same style: ${s}`);
});
test('a first friend wins its first fight, also when you just take what looks strongest', () => {
  const R = rng(24); for (const s of STARTERS) { const w = p => wins(400, k => ({ mine: [mk(R, s, 3)], theirs: [mk(R, of(R, COMMON), 2 + k % 2)], kind: 'wild' }), p, R).won, a = w(F => hits(F)), b = w(thinks), c = w(anything); assert.ok(a > 0.58 && b > 0.72 && c > 0.5, `${s}: hardest ${a}, thinks ${b}, anything ${c}`); }
});
test('an elder is too much for one, a good match for two, and a team can do it', () => {
  const R = rng(25), at = (n, p = thinks) => wins(300, k => ({ mine: team(R, n, LV[k % 6]), theirs: [mk(R, of(R, IDS), LV[k % 6], { elder: true })], kind: 'wild' }), p, R).won, [a, b, c, d] = [at(1), at(2), at(3), at(3, F => hits(F))]; assert.ok(a < 0.12 && b > 0.25 && b < 0.65 && c > 0.8 && d > 0.65, `${a} ${b} ${c} ${d}`);
});

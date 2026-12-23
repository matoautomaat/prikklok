// ECHO ISLES: the turn-based fight, out in the field. You choose, the phone shows it, and the server plays
// the same fight again from the seed and your choices: same seed + same choices = same fight.
//
// One stands in front on each side, the rest of the party (six at most) waits behind it. Everybody has a clock of
// its own: a move has a `wait`, a quick animal is through it sooner, and who is through it first is up. So the row of
// coming turns can be shown, and played with. Side 0 is you. What goes in and out: see createField below.
import { BY_ID, RARITY, FAMILIES } from './species.js';
import { statsOf } from './grow.js';
import { rng } from './rand.js';
import { MOVES, movesOf } from './moves.js';
import { ANGER, EMBERS, GIANT, HEAVY, HIDE, LONG, OPEN, answerTo, floorOf, giantAdvice, levelsOf, newGiant, opensBy, partOf, stops } from './giants.js'; // a giant on the other side: everything about it is there

// The way you do a move: everything in it gets weaker or stronger, and your next turn comes sooner or later.
export const STYLES = {
  normal: { name: ['Gewoon', '普通'], text: ['Zoals het is.', '照常。'], power: 1, wait: 1, breath: 1 },
  quick: { name: ['Snel', '轻快'], text: ['Zwakker, maar je bent eerder weer aan de beurt.', '威力较小，但更快再次轮到你。'], power: 0.7, wait: 0.64, breath: 2 },
  strong: { name: ['Krachtig', '沉稳'], text: ['Sterker, maar je wacht langer.', '威力更大，但要等更久。'], power: 1.4, wait: 1.42, breath: 2 },
};
// One at a time, and it goes by itself after so many turns of the one who has it. A family cannot get its own.
export const STATUSES = {
  burn: { name: ['Brandt', '灼热'], text: ['Verliest na elke beurt een beetje gezondheid.', '每次行动后失去一点体力。'], turns: 3, of: 'ember' },
  soak: { name: ['Nat', '湿透'], text: ['Klappen komen harder aan.', '受到的攻击更重。'], turns: 3, of: 'tide' },
  root: { name: ['Vast', '缠绕'], text: ['Wacht langer en kan niet wisselen.', '行动变慢，也不能换下。'], turns: 3, of: 'bloom' },
  dazzle: { name: ['Verblind', '眼花'], text: ['Mist een op de drie keer.', '三次里会有一次打不中。'], turns: 3, of: 'storm' },
  stone: { name: ['Stijf', '僵硬'], text: ['Slaat zachter.', '攻击变轻。'], turns: 3, of: 'stone' },
  sleepy: { name: ['Slaperig', '困倦'], text: ['Slaat één beurt over.', '跳过一回合。'], turns: 1, of: 'dusk' },
};
export const ROW = 6;                       // so many turns ahead are shown
const HARD = 0.92;                          // how hard blows are, compared with health
const STRONG = 1.4, WEAK = 0.72, OWN = 1.12; // family of the move against the other; a move of your own family
const TEMPO = 22;                           // added to speed: twice as quick is not twice as often
const UP = 1.3, DOWN = 0.77, LIFT = 3;      // lifted, lowered, for so many turns
const BURN = 0.055, SOAK = 1.3, ROOT = 1.35, DAZZLE = 0.34, STIFF = 0.7, SAFE = 2; // the statuses; SAFE: turns without a new one after it
const LUCK = 0.06, LUCKY = 1.4, SPREAD = 0.12; // now and then a beautiful one; and a little more or less every time
const LATE = 14, LATER = 1.08;              // when the same two have been at it for so many turns, everything hits harder and harder: it always ends
const DODGE = 0.68;                          // how surely a dodge makes the next blow miss
const SOFTEN = 0.02;                        // a level more counts, but not twice: of every level between you this part is taken off again
const GROWN = 0.58;                         // a grown one against a young one: so much is left of its blows, and it is hit so much harder. Growing up is worth about five levels, not twenty
const WILD = 0.86;                          // a wild one plays, it does not train: its blows are lighter and yours come harder (not so with an elder)
const SWAP = 80, STEP_IN = 45;              // the wait of who comes in: by choice, or because the front one is tired
const ELDER = { health: 1.75, power: 1.12, defense: 1.1 };

const against = (a, b) => (!a ? 0 : FAMILIES[a].beats === b ? 1 : FAMILIES[b].beats === a ? -1 : 0);
// Some kinds simply have more in their four numbers. Out here every kind counts about the same: who has more is hit
// a little harder. (Worked out from species.js, so a new kind is in balance by itself.)
const EVEN = [[50, 92, 58], [72, 137, 78]].map(([q, health, speed]) => ({ q, all: health * 2 * q * q / 2 * speed }));
function evenOf(species, stage) {
  const b = BY_ID[species].stages[stage].base, { q, all } = EVEN[stage];
  return b.health * (q + b.defense) * b.power * b.power / (b.power + q) * b.speed / all;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// mine, theirs: one to six creatures { id, species, stage, level, temper, hue } + { moves, left (0..1), used: { move: n }, elder }
// kind 'wild' | 'trainer'; skill 'easy' | 'hard' | 'master': how clever the other side is
// catching(info) -> chance: what a lantern does (the rules for that live elsewhere)
export function createField({ seed, mine, theirs, kind = 'wild', skill = kind === 'wild' && !theirs.some(c => c.elder) ? 'easy' : 'hard', catching = null }) {
  const R = rng(seed >>> 0), log = [], front = [0, 0], strong = new Set();
  let ev = [], now = 0, count = 0, since = 0, need = null, result = null; // since: turns since somebody new came in for a tired one

  const sides = [mine, theirs].map((list, s) => list.slice(0, 6).map((c, i) => {
    const st = statsOf(c), e = c.elder ? ELDER : null, G = GIANT[c.species], max = Math.round(st.health * (e ? e.health : G ? G.life : 1)), left = clamp(c.left ?? 1, 0, 1), hp = left > 0 ? Math.max(1, Math.round(max * left)) : 0;
    return {
      s, i, id: c.id, species: c.species, stage: c.stage ? 1 : 0, level: c.level, hue: c.hue, temper: c.temper, elder: !!c.elder, family: BY_ID[c.species].family, rarity: BY_ID[c.species].rarity,
      hp, max, power: st.power * (e ? e.power : 1), defense: st.defense * (e ? e.defense : 1), speed: st.speed, grown: c.even || c.stage ? 1 : 0, even: G ? 1 : evenOf(c.species, c.even || c.stage ? 1 : 0), giant: G ? newGiant() : null,
      moves: (G ? G.moves : movesOf(c)).map(id => ({ id, uses: MOVES[id].uses, left: clamp(MOVES[id].uses - (c.used?.[id] | 0), 0, MOVES[id].uses) })),
      status: null, safe: 0, shield: 0, guard: null, dodge: 0, struck: false, lifts: { power: 0, defense: 0, speed: 0 },
      at: 0, tired: hp <= 0, turns: 0, here: 0, gone: false,
      get left() { return this.hp / this.max; },
    };
  }));
  const giants = sides[1].some(u => u.giant), out = u => u.tired || u.gone, able = s => sides[s].filter(u => !out(u)), me = s => sides[s][front[s]], say = (k, u, more) => { ev.push({ k, s: u.s, i: u.i, ...more }); };
  for (const s of [0, 1]) front[s] = Math.max(0, sides[s].findIndex(u => !out(u)));

  // ---- the clock
  const lift = (u, stat) => (u.lifts[stat] > 0 ? UP : u.lifts[stat] < 0 ? DOWN : 1);
  const span = (u, wait) => wait / ((TEMPO + u.speed) * lift(u, 'speed')) * (u.status?.id === 'root' ? ROOT : 1); // how long this wait takes it
  function row(at0, at1) { // who is up, the coming turns: everybody doing something usual
    const u = [me(0), me(1)], at = [at0, at1], l = [];
    let sign = u[1].giant?.sign?.shape; // its next turn is the great blow it has told you of
    while (l.length < ROW) { const s = at[0] <= at[1] ? 0 : 1; l.push({ s, i: front[s], at: at[s], ...(s && sign ? { great: sign } : {}) }); if (s) sign = null; at[s] += span(u[s], 100); }
    return l;
  }
  const order = () => row(me(0).at, me(1).at);

  // ---- what a move would do: for the picture, for the clever ones, and for the move itself
  function foresee(u, x, M, style, whole = 0) { // whole: a great blow as if nobody did anything about it
    const y = STYLES[style], f = M.effect ?? {}, eff = against(M.family, x.family), P = u.power * lift(u, 'power');
    let k = HARD * x.even * M.power * y.power / 100 * P * P / (P + x.defense * lift(x, 'defense'));
    k *= (eff > 0 ? STRONG : eff < 0 ? WEAK : 1) * (M.family === u.family ? OWN : 1) * (x.status?.id === 'soak' ? SOAK : 1) * (u.status?.id === 'stone' ? STIFF : 1);
    k *= (giants ? levelsOf(u, x) : clamp(1 + SOFTEN * (x.level - u.level), 0.7, 1.3)) * (u.grown > x.grown ? GROWN : u.grown < x.grown ? 1 / GROWN : 1) * (kind !== 'wild' || u.elder || x.elder ? 1 : u.s ? WILD : 1 / WILD);
    if (f.combo && x.status?.id === f.combo[0]) k *= f.combo[1];
    if (f.last && x.left < 0.35) k *= f.last;
    if (f.counter && u.struck) k *= f.counter;
    if (f.swift) k *= clamp(span(x, 1) / span(u, 1), 0.85, 1.5);
    if (x.guard && !f.pierce && !M.great) k *= x.guard.k;
    if (x.giant) k *= x.giant.open ? OPEN : GIANT[x.species].hide ?? HIDE;
    if (u.giant) k *= ANGER[u.giant.part] * (M.great && u.giant.sign && !whole ? answerTo(u, x).k : 1);
    for (let n = giants ? LONG : LATE; n < (giants ? count : since); n++) k *= LATER;
    const shield = f.pierce ? 0 : x.shield, part = (n, of) => Math.round((n ?? 0) * y.power * of.max);
    return {
      n: k, eff: M.power ? eff : 0, lo: Math.max(M.power ? 1 : 0, Math.floor(k * (1 - SPREAD))), hi: Math.ceil(k * (1 + SPREAD)), tires: M.power > 0 && Math.floor(k * (1 - SPREAD)) >= x.hp + shield && !(x.giant?.part < 2),
      hit: M.great ? 1 : M.power ? (1 - (x.dodge || 0)) * (u.status?.id === 'dazzle' ? 1 - DAZZLE : 1) : 1,
      heal: part(f.heal, u), shield: part(f.shield, u), wait: span(u, M.wait * y.wait), breath: y.breath, turns: Math.round(LIFT * y.power),
      status: f.status && !x.status && !x.safe && STATUSES[f.status].of !== x.family ? { id: f.status, chance: Math.min(0.98, f.chance * y.power) } : null,
      push: f.push ? span(x, f.push * y.power * (x.giant ? HEAVY : 1)) : 0,
    };
  }
  // against a giant a preview also says: answers (this is the right answer to its sign, and in time), opens (its weak place)
  function aid(u, x, M, w) {
    const f = M.effect ?? {}, shape = x.giant.sign?.shape, soon = now + w.wait >= x.at, got = w.status?.id;
    return { answers: shape === 'heavy' ? stops(M, got) : shape === 'wide' ? soon && !!(f.guard || w.shield) : shape === 'aim' ? (soon && !!f.dodge) || got === 'dazzle' : false, opens: !x.giant.open && opensBy(x, M, got) };
  }
  const slot = (u, id) => (id === 'breathe' ? (u.moves.some(m => m.left > 0) ? null : { id, uses: 99, left: 99 }) : u.moves.find(m => m.id === id));

  // ---- what happens
  function hurt(x, n, more) {
    n = Math.max(1, Math.round(n));
    if (x.giant?.part < 2) n = Math.min(n, x.hp - floorOf(x) + x.shield); // no blow goes through the border of a part
    const blocked = more.k === 'hit' && !more.pierce ? Math.min(x.shield, n) : 0;
    x.shield -= blocked; x.hp = Math.max(0, x.hp - (n - blocked));
    const { k, pierce, ...rest } = more;
    say(k, x, { n, left: x.left, ...(k === 'hit' ? { blocked } : null), ...rest });
    return n - blocked;
  }
  function heal(u, n) { n = Math.min(u.max - u.hp, Math.round(n)); if (n > 0) { u.hp += n; say('heal', u, { n, left: u.left }); } }
  function change(u, stat, up, turns) { u.lifts[stat] = up * u.lifts[stat] < 0 ? 0 : up * turns; say('lift', u, { stat, up, turns }); } // up and down take each other away
  function free(u) { if (u.status) { say('free', u, { status: u.status.id }); u.status = null; u.safe = SAFE; } }
  function useMove(u, x, M, style) {
    const f = M.effect ?? {}, y = STYLES[style], w = foresee(u, x, M, style), m = u.moves.find(o => o.id === M.id), wants = M.power > 0 || f.status || f.down || f.push;
    if (m) m.left -= y.breath;
    if (style === 'strong') strong.add(u.species);
    say('move', u, { move: M.id, style, look: M.look, to: wants ? [x.s, x.i] : [u.s, u.i] });
    let hits = true, got = null; const deed = M.great ? answerTo(u, x) : null; // no luck in a great blow, and none for a giant
    if (deed) { if (!deed.k) { hits = false; say('miss', x, { from: [u.s, u.i], why: deed.by }); } }
    else if (wants && u.status?.id === 'dazzle' && R() < DAZZLE) { hits = false; say('miss', x, { from: [u.s, u.i], why: 'dazzle' }); }
    else if (M.power && x.dodge && R() < x.dodge) { hits = false; say('miss', x, { from: [u.s, u.i], why: 'dodge' }); }
    if (M.power) x.dodge = 0;
    if (hits && M.power) {
      const times = f.hits ?? 1, thorns = x.guard?.thorns ?? 0; let sum = 0;
      for (let h = 0; h < times && x.hp > (x.giant?.part < 2 ? floorOf(x) : 0); h++) {
        const lucky = R() < LUCK && !u.giant, n = w.n / times * (M.great ? 1 : 1 - SPREAD + 2 * SPREAD * R()) * (lucky ? LUCKY : 1);
        sum += hurt(x, n, { k: 'hit', from: [u.s, u.i], eff: w.eff, lucky, back: false, pierce: !!f.pierce });
      }
      x.struck = true;
      if (f.drain) heal(u, sum * f.drain);
      if (thorns && x.guard) hurt(u, sum * thorns, { k: 'hit', from: [x.s, x.i], eff: 0, lucky: false, back: true });
    }
    if (hits && x.hp > 0) {
      if (w.status && R() < w.status.chance) { x.status = { id: w.status.id, turns: STATUSES[w.status.id].turns }; got = w.status.id; say('status', x, { status: x.status.id, turns: x.status.turns }); }
      if (f.down) change(x, f.down, -1, w.turns);
      if (w.push) { x.at += w.push; say('push', x); }
      if (x.giant) { // stopped halfway its great blow, or it got what it cannot stand
        if (x.giant.sign?.shape === 'heavy' && stops(M, got)) { x.giant.sign = null; x.at = Math.max(x.at, now + span(x, 60)); say('broken', x); open(x); }
        else if (!x.giant.open && opensBy(x, M, got)) open(x);
      }
    }
    if (deed?.right) open(u);
    if (u.hp <= 0) return w.wait;
    if (f.free) free(u);
    if (w.heal) heal(u, w.heal);
    if (f.healAll) for (const o of able(u.s)) if (o !== u) heal(o, f.healAll * y.power * o.max);
    if (w.shield) { u.shield = Math.max(u.shield, w.shield); say('shield', u, { n: w.shield }); }
    if (f.guard) { u.guard = { k: 1 - Math.min(0.75, (1 - f.guard) * y.power), thorns: (f.thorns ?? 0) * y.power }; say('guard', u); }
    if (f.dodge) { u.dodge = Math.min(1, DODGE * y.power); say('dodge', u); }
    if (f.up) change(u, f.up, 1, w.turns + 1); // this turn counts too, so one more
    if (f.breath) { let n = 0; for (const o of u.moves) if (o !== m) { const b = Math.min(o.uses - o.left, f.breath); o.left += b; n += b; } if (n) say('breath', u, { n: f.breath }); }
    return w.wait;
  }
  // ---- a giant: its weak place, its three parts, and its dance (giants.js says what and when)
  function open(u) { u.giant.open = partOf(u).open + (front[1] === u.i && u.at <= now ? 1 : 0); say('open', u, { turns: partOf(u).open }); }
  function nextPart(u) { // the border of a part: it shakes everything off, roars, and is somebody else
    const g = u.giant; g.part++; g.sign = null; g.open = 0; g.step = 0; u.status = null; u.safe = 1; u.lifts = { power: 0, defense: 0, speed: 0 }; u.family = partOf(u).family; u.at = Math.max(u.at, now + span(u, 70));
    say('part', u, { part: g.part, family: u.family });
  }
  function giantTurn(u, x) { // -> how long until its next turn
    const g = u.giant; let wait;
    if (g.sign) { wait = useMove(u, x, MOVES[g.sign.move], 'normal'); g.sign = null; }
    else {
      const l = partOf(u).dance, id = l[g.step++ % l.length];
      if (id[0] !== '!') wait = useMove(u, x, MOVES[id], 'normal');
      else { const m = MOVES[id.slice(1)]; g.sign = { move: m.id, shape: m.great, at: x.i }; say('sign', u, { move: m.id, shape: m.great }); wait = Math.max(span(u, 74), me(0).at - now + 1e-6); } // always a turn of yours in between
    }
    if (g.open && --g.open <= 0) say('shut', u);
    return wait;
  }
  function comeIn(s, i, forced) {
    const was = me(s), u = sides[s][i];
    was.shield = 0; was.guard = null; was.dodge = 0; was.struck = false; was.lifts = { power: 0, defense: 0, speed: 0 };
    if (forced) since = Math.min(since, LATE - 4);
    front[s] = i; u.here = 0; u.at = now + span(u, forced ? STEP_IN : SWAP);
    say('change', u, { out: was.i, forced });
  }
  function after(u) { // the end of its turn: what it has bites, and wears off
    u.struck = false;
    if (u.hp > 0 && u.status) {
      if (u.status.id === 'burn') hurt(u, u.max * BURN * (u.giant ? EMBERS : 1), { k: 'hurt', status: 'burn' });
      if (u.hp > 0 && --u.status.turns <= 0) free(u);
    } else if (u.safe) u.safe--;
    for (const k in u.lifts) if (u.lifts[k]) u.lifts[k] -= u.lifts[k] > 0 ? 1 : -1;
    for (const x of [sides[1 - u.s][front[1 - u.s]], u]) if (x.giant?.part < 2 && x.hp <= floorOf(x)) nextPart(x); else if (x.hp <= 0 && !x.tired) { x.tired = true; x.status = null; x.guard = null; x.shield = 0; say('tired', x); }
  }
  function tick(u) { u.turns++; u.here++; count++; since++; if (giants ? count === LONG : since === LATE) ev.push({ k: 'late' }); }
  function doTurn(u, c) { // one turn of whoever is up
    const x = me(1 - u.s); let wait;
    if (c.lantern) {
      const chance = clamp(+catching(info(c.lantern)) || 0, 0, 1), r = R(), caught = r < chance;
      ev.push({ k: 'lantern', s: x.s, i: x.i, lantern: c.lantern, chance, sways: caught ? 3 : clamp(1 + Math.floor(3 * chance / Math.max(r, 0.01)), 1, 3), caught });
      if (caught) { x.gone = true; return tick(u); }
      wait = span(u, 90);
    } else if (c.change !== undefined) { comeIn(u.s, c.change, false); return tick(u); } // its clock is set already
    else wait = useMove(u, x, MOVES[c.move], c.style ?? 'normal');
    u.at = now + wait;
    after(u);
    tick(u);
  }

  // ---- the row goes on until you have to choose
  function run() {
    for (;;) {
      if (me(1).gone) return end('caught');
      if (!able(1).length) return end('beaten'); // both at once: then it is yours
      if (!able(0).length) return end('lost');
      if (me(0).tired) { need = 'change'; return; }
      if (me(1).tired) { comeIn(1, nextFoe(), true); ev.push({ k: 'row', order: order() }); continue; }
      const u = me(0).at <= me(1).at ? me(0) : me(1);
      now = u.at; u.guard = null;
      say('turn', u);
      if (u.status?.id === 'sleepy') { say('skip', u, { status: 'sleepy' }); tick(u); u.at = now + span(u, 100); after(u); ev.push({ k: 'row', order: order() }); continue; }
      if (u.s === 0) { need = 'choice'; return; }
      if (u.giant) { const wait = giantTurn(u, me(0)); u.at = now + wait; after(u); tick(u); } else doTurn(u, think(u, skill, R));
      if (!me(0).tired && !me(1).tired) ev.push({ k: 'row', order: order() });
    }
  }
  function end(how) {
    need = null;
    const won = how === 'beaten' || how === 'caught', busy = Math.max(1, ...sides[0].map(u => u.turns));
    result = {
      won, how, turns: log.length, ...(giants ? { part: me(1).giant.part } : {}), beaten: sides[1].filter(u => u.tired).map(u => u.i), caught: sides[1].find(u => u.gone)?.i ?? null, strong: [...strong],
      xp: sides[0].map(u => ({ id: u.id, n: Math.round(sides[1].reduce((n, x) => n + worth(u, x), 0) * (0.5 + 0.5 * u.turns / busy)) })),
      team: sides[0].map(u => ({ id: u.id, left: u.left, used: Object.fromEntries(u.moves.filter(m => m.left < m.uses).map(m => [m.id, m.uses - m.left])) })),
    };
    ev.push({ k: 'end', won, how });
  }
  // What somebody learns from this one: more from a higher level and a rare kind; half beaten teaches a little too.
  const worth = (u, x) => (10 + x.level * 5) * (1 + (0.55 - RARITY[x.rarity].trust)) * (x.elder ? 2.2 : x.giant ? 4 : 1) * clamp(1 + (x.level - u.level) * 0.1, 0.3, 1.6) * (out(x) ? 1 : 0.3 * (1 - x.left));

  // ---- a sensible head (the other side; and F.advice for you). Everything is counted in parts of a life: what this
  // choice takes from the other and keeps for you, minus what its wait costs.
  function rate(u, x) { // how fast u wears x down with its best usual move, and how long that takes
    let best = 0;
    for (const m of u.moves) { const M = MOVES[m.id]; if (m.left > 0 && M.power) { const w = foresee(u, x, M, 'normal'), v = w.n * w.hit / w.wait; if (v > best) best = v; } }
    return Math.max(best, 0.001);
  }
  function value(u, x, M, style, own, his) { // own, his: rate(u, x), rate(x, u)
    const w = foresee(u, x, M, style), f = M.effect ?? {}, y = STYLES[style], turn = span(x, 100), hp = x.hp + (f.pierce ? 0 : x.shield), usual = own / hp, danger = his / u.hp;
    const n = w.n * w.hit * (1 + LUCK * (LUCKY - 1)), hurtHim = Math.min(1, n / hp), rest = x.hp - n; // what is left of him
    let v = hurtHim;
    if (w.tires) v += w.hit * Math.min(0.6, 0.15 + danger * turn);
    if (rest > 0) {
      if (w.status) {
        const c = w.status.chance * w.hit, more = Math.min(3, rest / (own * turn) + 0.5); // no use on who is nearly out
        v += c * (w.status.id === 'burn' ? BURN * x.max * more / hp : w.status.id === 'soak' ? (SOAK - 1) * usual * turn * more : w.status.id === 'root' ? (1 - 1 / ROOT) * danger * turn * more : w.status.id === 'dazzle' ? DAZZLE * danger * turn * more : w.status.id === 'stone' ? (1 - STIFF) * danger * turn * more : danger * turn);
        if (u.moves.some(m => m.left > 0 && MOVES[m.id].effect?.combo?.[0] === w.status.id)) v += c * 0.12;
      }
      if (w.push) v += span(x, f.push * y.power) * danger * w.hit;
      if (f.down === 'power' && !x.lifts.power) v += (1 - DOWN) * danger * turn * Math.min(w.turns, 3);
      if (f.down === 'defense' && !x.lifts.defense) v += 0.13 * usual * turn * w.turns;
      const go = Math.min(w.turns, rest / (own * turn));
      if (f.up === 'power' && u.lifts.power <= 1) v += 0.42 * usual * turn * go;
      if (f.up === 'speed' && u.lifts.speed <= 1) v += 0.3 * (usual + 0.2 * danger) * turn * go;
      if (f.up === 'defense' && u.lifts.defense <= 1) v += 0.12 * danger * turn * go;
      if (w.heal) v += Math.min(w.heal, u.max - u.hp) / u.hp;
      if (f.drain) v += Math.min(n * f.drain, u.max - u.hp) / u.hp;
      if (w.shield) v += Math.max(0, Math.min(w.shield, his * turn * 2) - u.shield) / u.hp;
      const came = Math.min(1.5, (w.wait + now - Math.max(now, x.at)) / turn + 0.5); // so many blows before your next turn
      if (f.guard) v += came > 0 ? Math.min(0.75, (1 - f.guard) * y.power) * danger * turn * came + (f.thorns ?? 0) * y.power * f.guard * his * turn * came / hp : 0;
      if (f.dodge && came > 0) v += Math.min(1, DODGE * y.power) * danger * turn * Math.min(1, came);
      if (f.free && u.status) v += 0.08;
      if (f.breath && M.id !== 'breathe') v += 0.01;
    }
    return v - w.wait * usual * 0.95 - (y.breath - 1) * 0.012 - (m => (m && m.left <= 2 ? 0.01 : 0))(u.moves.find(m => m.id === M.id));
  }
  const odds = (u, x) => { const a = rate(u, x) / x.hp, b = rate(x, u) / u.hp; return (a - b) / (a + b); }; // -1 .. 1: how this one stands against that one
  function nextFoe() { // who comes in for a tired one
    const l = able(1);
    return (skill === 'easy' ? l[0] : l.reduce((a, b) => (odds(b, me(0)) > odds(a, me(0)) ? b : a))).i;
  }
  function think(u, how, R) {
    const x = me(1 - u.s), can = u.moves.filter(m => m.left > 0);
    if (!can.length) return { move: 'breathe', style: 'normal' };
    if (how === 'easy' && R() < 0.5) { const hits = can.filter(m => MOVES[m.id].power), l = hits.length && R() < 0.8 ? hits : can; return { move: l[Math.floor(R() * l.length)].id, style: 'normal' }; } // just does something
    const own = rate(u, x), his = rate(x, u); let best = null, top = -Infinity;
    for (const m of can) for (const style in STYLES) {
      if (m.left < STYLES[style].breath || (how === 'easy' && style !== 'normal')) continue;
      const v = value(u, x, MOVES[m.id], style, own, his) + (how === 'master' ? 0 : 0.08 * R());
      if (v > top) { top = v; best = { move: m.id, style }; }
    }
    if (how !== 'easy' && u.status?.id !== 'root' && (u.here > 0 || !count)) { // is somebody else better here? Not twice in a row
      const here = odds(u, x), cost = 0.12 + rate(x, u) * span(x, 100) / u.max; let go = null, gain = how === 'master' ? 0.3 : 0.5;
      for (const o of able(u.s)) if (o !== u && odds(o, x) - here - cost > gain) { gain = odds(o, x) - here - cost; go = o; }
      if (go && x.left > 0.3) return { change: go.i };
    }
    return best;
  }

  // ---- your side of it
  const info = lantern => ({ lantern, foe: me(1), front: me(0), best: Math.max(...sides[0].map(u => u.level)), turns: log.length, kind });
  function why(c) { // null: it can be done
    if (!c || typeof c !== 'object' || !need) return 'over';
    if (c.leave) return null;
    if (c.change !== undefined) { const u = sides[0][c.change]; return !Number.isInteger(c.change) || !u ? 'bad' : out(u) ? 'tired' : u === me(0) ? 'front' : need === 'choice' && me(0).status?.id === 'root' ? 'root' : null; }
    if (need !== 'choice') return 'change';
    if (c.lantern) return kind === 'wild' && catching && typeof c.lantern === 'string' ? null : 'bad';
    const style = c.style ?? 'normal', m = slot(me(0), c.move);
    return !m || !Object.hasOwn(STYLES, style) ? 'bad' : m.left < STYLES[style].breath ? 'breath' : null;
  }
  const F = {
    sides, front, log, kind, skill, opening: null,
    get me() { return me(0); }, get foe() { return me(1); }, get need() { return need; }, get done() { return !!result; }, get result() { return result; },
    get order() { return order(); },
    preview(move, style = 'normal') {
      const no = why({ move, style }), M = MOVES[move];
      if (no && no !== 'breath') return { ok: false, why: no };
      const u = me(0), x = me(1), w = foresee(u, x, M, style), f = M.effect ?? {}, { lifts, status } = u, t = lifts.speed;
      // the row is worked out as it is after this turn: what goes up is up, what wears off is gone
      u.lifts = { ...lifts, speed: f.up === 'speed' ? (t < 0 ? 0 : 1) : t > 0 ? t - 1 : t < 0 ? t + 1 : 0 };
      if (status && (f.free || status.turns <= 1)) u.status = null;
      const order = row(now + w.wait, x.at + w.push);
      u.lifts = lifts; u.status = status;
      return { ok: !no, why: no, order, breath: w.breath, eff: w.eff, lo: w.lo, hi: w.hi, tires: w.tires, heal: Math.min(w.heal, u.max - u.hp), shield: w.shield, status: w.status, hit: w.hit, ...(x.giant ? aid(u, x, M, w) : null) };
    },
    previewChange(i) {
      const no = why({ change: i }), was = front[0];
      if (no) return { ok: false, why: no };
      front[0] = i;
      const l = row(now + span(sides[0][i], need === 'change' ? STEP_IN : SWAP), me(1).at);
      front[0] = was;
      return { ok: true, why: null, order: l };
    },
    choices() {
      const l = [];
      if (need === 'choice') for (const m of [...me(0).moves, { id: 'breathe' }]) for (const style in STYLES) { const c = { move: m.id, style }; if (!why(c) && (m.id !== 'breathe' || style === 'normal')) l.push(c); }
      for (let i = 0; i < sides[0].length; i++) if (!why({ change: i })) l.push({ change: i });
      return l;
    },
    // what a clever friend would do; for a hint, and for the tests
    advice() {
      if (need && me(1).giant) return giantAdvice({ u: me(0), x: me(1), now, bench: able(0).filter(u => u !== me(0)), span, foresee, MOVES, STYLES, SWAP, forced: need === 'change' });
      if (need === 'change') return { change: able(0).reduce((a, b) => (odds(b, me(1)) > odds(a, me(1)) ? b : a)).i };
      return need ? think(me(0), 'master', null) : null;
    },
    act(c) {
      if (why(c)) return null;
      ev = [];
      log.push(c.leave ? { leave: true } : c.lantern ? { lantern: c.lantern } : c.change !== undefined ? { change: c.change } : { move: c.move, style: c.style ?? 'normal' });
      if (c.leave) { ev.push({ k: 'leave', s: 0 }); end('left'); return ev; }
      if (need === 'change') comeIn(0, c.change, true); else doTurn(me(0), c);
      if (!out(me(0)) && !out(me(1))) ev.push({ k: 'row', order: order() });
      run();
      return ev;
    },
  };
  for (const s of [0, 1]) me(s).at = span(me(s), 45 + 25 * R()); // the quick one begins, mostly
  if (giants) me(1).at = Math.max(me(1).at, me(0).at + 1e-3); // a giant lets you begin: nobody goes down before you have done anything
  ev.push({ k: 'start', front: [...front], order: order() });
  run();
  F.opening = ev;
  return F;
}

// The whole fight at once: what the server does with the choices the phone sent. ok false: one of them could not be.
export function playField({ choices = [], ...o }) {
  const F = createField(o);
  let ok = Array.isArray(choices) && choices.length <= 400;
  if (ok) for (const c of choices) if (!F.act(c)) { ok = false; break; }
  return { ok, done: F.done, result: F.result, strong: F.result?.strong ?? [], F };
}

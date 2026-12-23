// WOLKENTUIN, the card castle: the rules. No page, no 3D, no clock, no network: everything is plain JSON that is saved after every action.
//   const T = openCards({ who, box, creatures })   T.run, T.book, T.friends, T.start({ discipline, species }), T.act({ do, .. }), T.look(uid, at), T.on(f), T.drop(), T.close()
//   newRun(o), act(run, action) -> { run, ev, no }, look(run, uid, at), tidy(o)     the same without saving; act never changes the run you give it
// `ev` tells in order what happened, so the room can show it one after the other. The same seed and the same actions always give the same adventure.
import { BY_ID } from '../rules/species.js';
import { CARDS, CARD, MOST, RELICS, RELIC, RELIC_V as R, DISCIPLINE, TALENTS, talentId, FOE, FIGHTS, LATE, KINDS, PRICE, EVENTS, NO, NOTES, fill } from './data.js';
export { CARDS, RELICS, DISCIPLINES, TERMS, FOES, KINDS, ROADS, TALENTS } from './data.js';

const { min, max, round, floor } = Math, copy = o => JSON.parse(JSON.stringify(o)), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const VERSION = 1, HAND = 5, FULL = 10;

// ------------------------------------------------------------ chance: one number that is saved with the adventure
function roll(run) { let a = (run.rng + 0x6d2b79f5) | 0, t = Math.imul(a ^ (a >>> 15), 1 | a); run.rng = a >>> 0; t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (run, l) => l[floor(roll(run) * l.length)], mix = (run, l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = floor(roll(run) * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

// ------------------------------------------------------------ to read
export const cardOf = id => (has(CARD, id) ? CARD[id] : null);
export const values = (id, plus = 0) => { const c = CARD[id], v = {}; for (const k in c.v) v[k] = c.v[k] + (c.up[k] || 0) * plus; return v; };
export const cardText = (id, plus = 0) => fill(CARD[id].text, values(id, plus));
export const cardName = (id, plus = 0) => CARD[id].name.map(s => s + (plus ? ' ' + '+'.repeat(plus) : ''));
export const talentOf = species => { const id = talentId(species), t = TALENTS[id]; return { id, name: t.name, text: fill(t.text, t.v) }; };
export const disciplineText = id => fill(DISCIPLINE[id].text, DISCIPLINE[id].v);
export const roomText = kind => KINDS[kind];
export const nodeAt = (run, id = run.at) => run.map.find(n => n.id === id);
export const openNodes = run => (run.phase === 'map' ? nodeAt(run).next.map(id => nodeAt(run, id)).filter(n => n && !n.done) : []);
const late = b => max(0, b.turn - LATE.turn) * LATE.more;
export function intent(b, i) { const f = b.foes[i], d = FOE[f.id], way = f.risen ? d.then : d.way, q = { ...way[f.step % way.length] }; if (q.k !== 'armour') q.n += late(b); return q; }
export const intentText = q => (q.k === 'armour' ? [`Krijgt ${q.n} pantser`, `获得${q.n}点护甲`] : q.k === 'burn' ? [`Slaat: ${q.n} schade en ${q.burn} brand`, `攻击：${q.n}点伤害和${q.burn}层灼烧`] : q.times > 1 ? [`Slaat ${q.times} keer: ${q.n} schade`, `攻击${q.times}次，每次${q.n}点伤害`] : [`Slaat: ${q.n} schade`, `攻击：${q.n}点伤害`]);
// the small signs on a card: what it does with everything it can do left out of the picture, most important first
const SIGNS = {}; export function cardSigns(id, plus = 0) {
  return (SIGNS[id + plus] ||= (() => { const l = [], add = (s, n, o) => l.push({ s, n, ...o }); let no = false; const say = () => no;
    CARD[id].go({ hit(n, o = {}) { add('hit', n, o.times > 1 ? { times: o.times } : null); if (o.burn) add('burn', o.burn); }, armour: n => add('armour', n), heal: n => add('heal', n), pay: n => add('pay', n), power: n => add('power', n), energy: n => add('energy', n), draw: n => add('draw', n), mirror: () => add('mirror', 1), pal: n => add('pal', n), grow: n => add('pal', n, { grow: true }), weak: say, echoed: say, burning: say, low: say, paid: say }, values(id, plus));
    return l.slice(0, 3); })());
}
const no = id => ({ id, text: NO[id] });
export function canPlay(run, uid) { const b = run.battle, c = b?.hand.find(q => q.uid === uid); return run.phase !== 'battle' || b.over ? no('turn') : !c ? no('gone') : CARD[c.id].cost > b.energy ? no('energy') : null; }
export function canKeep(run, uid) { const n = canPlay(run, uid); return n && n.id !== 'energy' ? n : !CARD[run.battle.hand.find(q => q.uid === uid).id].echo ? no('echo') : run.battle.echo ? no('full') : n; }
export const temperable = run => run.deck.filter(c => c.plus < MOST).map(c => c.uid);
const attacks = l => l.filter(c => /hit|pal/.test(cardSigns(c.id)[0]?.s)).length, spare = (run, uids) => { const l = run.deck.filter(c => !uids.includes(c.uid)); return l.length >= 5 && attacks(l) >= 2; }; // never a deck that cannot win
export function shopOf(run) { const s = run.shop; if (!s) return null; const g = run.gold;
  return { cards: s.cards.map(id => ({ id, price: PRICE.card, ok: g >= PRICE.card })), relic: s.relic ? { id: s.relic, price: PRICE.relic, ok: g >= PRICE.relic } : null, heal: { n: min(PRICE.healed, run.maxHp - run.hp), price: PRICE.heal, ok: g >= PRICE.heal && run.hp < run.maxHp }, cut: { price: PRICE.cut, ok: g >= PRICE.cut, uids: run.deck.filter(c => spare(run, [c.uid])).map(c => c.uid) } }; }
const knows = run => ['tide', 'dusk'].includes(BY_ID[run.friend.species]?.family);
export function eventOf(run) { const e = run.event && EVENTS[run.event.id]; if (!e) return null; const bad = { trade: () => run.event.cards.length < 3, meal: () => run.gold < PRICE.meal };
  return { id: run.event.id, title: e.title, text: e.text, cards: run.event.cards, choices: e.choices.map(c => { const ok = !bad[c.id]?.(); return { id: c.id, title: c.title, text: c.no && (!ok || c.id === 'try' && !knows(run)) ? c.no : c.text, ok }; }) }; }

// ------------------------------------------------------------ a new adventure
const own = (run, id, plus = 0) => ({ uid: 'c' + ++run.serial, id, plus });
const WEIGHT = { common: 3, uncommon: 3, rare: 2 };
function offer(run, n, less = []) { // n different cards for you, at least one of your own discipline
  const l = CARDS.filter(c => !c.found && !less.includes(c.id) && (!c.discipline || c.discipline === run.discipline)), out = [];
  const take = q => { let x = roll(run) * q.reduce((s, c) => s + WEIGHT[c.rarity], 0); const c = q.find(o => (x -= WEIGHT[o.rarity]) < 0) || q[0]; if (c) { l.splice(l.indexOf(c), 1); out.push(c.id); } };
  take(l.filter(c => c.discipline)); while (out.length < n && l.length) take(l); return mix(run, out);
}
const APART = { crown: 'heart', heart: 'crown' }, fits = (run, id) => !run.relics.includes(id) && !run.relics.includes(APART[id]); // together the tenth hit would count ten times: who has one never finds the other
const relics = (run, n, less = []) => mix(run, RELICS.map(r => r.id).filter(id => fits(run, id) && !less.includes(id))).slice(0, n), SPEND = ['coin', 'mimic']; // those two only work when you can still spend something after it
export function newRun({ seed = 1, discipline = 'ronin', friend = { species: 'lampio' }, known = [] } = {}) {
  const d = has(DISCIPLINE, discipline) ? DISCIPLINE[discipline] : DISCIPLINE.ronin, run = { v: VERSION, seed: seed >>> 0, rng: seed >>> 0, serial: 0, discipline: d.id, friend: { species: friend.species, stage: friend.stage ? 1 : 0, hue: friend.hue || 'plain' }, hp: d.hp, maxHp: d.hp, gold: PRICE.start, hits: 0,
    deck: [], relics: [], map: [], at: 'gate', phase: 'map', battle: null, note: NOTES.start, reward: null, shop: null, event: null, known: known.filter(id => has(RELIC, id)), stats: { rooms: 0, foes: 0, damage: 0, biggest: 0, turns: 0, cards: {} }, result: null };
  run.deck = d.deck.map(id => own(run, id)); run.map = roads(run); return run;
}
function roads(run) { // two roads to the same hall; before the last door you may cross over, so gold is never for nothing. `road` 1 left, 2 right
  const N = (id, kind, road, step, next, more) => ({ id, kind, road, step, next, done: kind === 'gate', ...more }), [a, b] = mix(run, FIGHTS);
  return [N('gate', 'gate', 0, 0, ['event', 'hall']),
    N('event', 'event', 1, 1, ['stairs'], { event: pick(run, Object.keys(EVENTS)) }), N('stairs', 'fight', 1, 2, ['fire'], { foes: a }), N('fire', 'fire', 1, 3, ['library', 'shop']), N('library', 'library', 1, 4, ['boss']),
    N('hall', 'fight', 2, 1, ['smith'], { foes: b }), N('smith', 'smith', 2, 2, ['elite']), N('elite', 'elite', 2, 3, ['shop', 'library'], { foes: ['squire'] }), N('shop', 'shop', 2, 4, ['boss']),
    N('boss', 'boss', 0, 5, [], { foes: ['commander'] })];
}

// ------------------------------------------------------------ one action
const DO = {}; // name -> (run, action, ev): changes the run, or gives back why not
export function act(run, action) {
  const f = has(DO, action?.do) ? DO[action.do] : null, next = copy(run), ev = [], bad = f && !(next.result && !['take', 'done'].includes(action.do)) ? f(next, action, ev) : no('turn');
  return bad ? { run, ev: [], no: bad } : { run: next, ev, no: null };
}
const note = (run, k, v) => { run.note = fill(NOTES[k], v); };
function on(run) { nodeAt(run).done = true; run.stats.rooms++; run.phase = 'map'; run.battle = run.reward = run.shop = run.event = null; } // this room is done
function health(run, n) { const h = max(0, min(run.maxHp - run.hp, n)); run.hp += h; return h; }
function gain(run, id) { if (run.relics.includes(id)) return; run.relics.push(id); if (id === 'crown') { run.maxHp = round(run.maxHp * R.crown); run.hp = min(run.hp, run.maxHp); } }
function lose(run, uids) { run.deck = run.deck.filter(c => !uids.includes(c.uid)); if (run.relics.includes('mimic')) { run.maxHp += R.mimic * uids.length; run.hp += R.mimic * uids.length; } }
function better(run, uid) { const c = run.deck.find(q => q.uid === uid); if (!c) return no('gone'); if (c.plus >= MOST) return no('best'); c.plus++; note(run, 'temper', { a: CARD[c.id].name }); return null; }

DO.go = (run, a, ev) => {
  if (!openNodes(run).some(n => n.id === a.to)) return no('turn');
  const n = nodeAt(run, a.to); run.at = n.id; run.note = null;
  if (n.foes) fight(run, n.foes, ev);
  else if (n.kind === 'library') { run.phase = 'reward'; const l = run.relics.length ? [] : relics(run, 3, SPEND); run.reward = l.length ? { kind: 'relic', ids: l, gold: 0 } : { kind: 'card', ids: offer(run, 3), gold: 0 }; note(run, l.length ? 'shelf' : 'books'); }
  else if (n.kind === 'shop') { run.phase = 'shop'; run.shop = { cards: offer(run, 3), relic: relics(run, 1, run.gold - PRICE.relic >= PRICE.cut ? [] : SPEND)[0] || null }; }
  else if (n.kind === 'event') { run.phase = 'event'; run.event = { id: n.event, cards: n.event === 'merchant' ? swap(run) : [] }; }
  else run.phase = n.kind;
};
function swap(run) { if (run.deck.length < 8) return []; for (let i = 0; i < 20; i++) { const l = mix(run, run.deck).slice(0, 3).map(c => c.uid); if (spare(run, l)) return l; } return []; }
DO.rest = run => { if (run.phase !== 'fire') return no('turn'); if (run.hp >= run.maxHp) return no('well'); note(run, 'rest', { n: health(run, round(run.maxHp * PRICE.rest)) }); on(run); };
DO.temper = (run, a) => { if (run.phase !== 'fire' && run.phase !== 'smith') return no('turn'); const bad = better(run, a.uid); if (bad) return bad; on(run); };
DO.leave = run => { if (!['fire', 'smith', 'shop'].includes(run.phase)) return no('turn'); note(run, 'skip'); on(run); };
const pay = (run, n) => { if (run.gold < n) return no('gold'); run.gold -= n; return null; };
DO.buy = (run, a) => { if (run.phase !== 'shop') return no('turn'); const i = run.shop.cards.indexOf(a.id); if (i < 0) return no('gone'); const bad = pay(run, PRICE.card); if (bad) return bad; run.shop.cards.splice(i, 1); run.deck.push(own(run, a.id)); note(run, 'card', { a: CARD[a.id].name }); };
DO.relic = run => { if (run.phase !== 'shop') return no('turn'); const id = run.shop.relic; if (!id) return no('gone'); const bad = pay(run, PRICE.relic); if (bad) return bad; run.shop.relic = null; gain(run, id); note(run, 'relic', { a: RELIC[id].name }); };
DO.heal = run => { if (run.phase !== 'shop') return no('turn'); if (run.hp >= run.maxHp) return no('well'); const bad = pay(run, PRICE.heal); if (bad) return bad; note(run, 'heal', { n: health(run, PRICE.healed) }); };
DO.cut = (run, a) => { if (run.phase !== 'shop') return no('turn'); const c = run.deck.find(q => q.uid === a.uid); if (!c) return no('gone'); if (!spare(run, [c.uid])) return no('few'); const bad = pay(run, PRICE.cut); if (bad) return bad; lose(run, [c.uid]); note(run, 'cut', { a: CARD[c.id].name }); };
DO.choose = (run, a, ev) => {
  if (run.phase !== 'event') return no('turn'); const c = eventOf(run).choices.find(q => q.id === a.id); if (!c) return no('turn'); if (!c.ok) return no(a.id === 'meal' ? 'gold' : 'few');
  const cards = run.event.cards, gold = n => { run.gold += n; note(run, 'gold', { n }); }, thing = less => { const id = relics(run, 1, less)[0]; if (id) { gain(run, id); note(run, 'relic', { a: RELIC[id].name }); } return id; }, learn = id => { run.deck.push(own(run, id)); note(run, 'card', { a: CARD[id].name }); };
  if (a.id === 'steal' && roll(run) < 0.45) { gold(PRICE.woken); note(run, 'woke'); return void fight(run, ['drake'], ev); }
  if (a.id === 'wake') { note(run, 'woke'); return void fight(run, ['drake'], ev); } if (a.id === 'dare') return void fight(run, ['cook'], ev);
  if (a.id === 'steal') gold(PRICE.steal); else if (a.id === 'food') note(run, 'heal', { n: health(run, PRICE.snack) });
  else if (a.id === 'trade') { if (thing(['crown'])) lose(run, cards); else note(run, 'none'); }
  else if (a.id === 'meal') { run.gold -= PRICE.meal; note(run, 'heal', { n: health(run, PRICE.fed) }); } else if (a.id === 'help') learn('dumpling');
  else if (a.id === 'take') { run.maxHp -= PRICE.frame; run.hp = min(run.hp, run.maxHp); learn('future'); }
  else if (a.id === 'try') { if (!knows(run) || !thing()) gold(PRICE.mat); } else if (run.event.id === 'kitchen') gold(PRICE.find); else note(run, 'skip');
  on(run);
};
DO.take = (run, a) => {
  if (!['reward', 'end'].includes(run.phase) || !run.reward) return no('turn'); const { kind, ids } = run.reward, id = a.id ?? null; if (id !== null && !ids.includes(id)) return no('gone');
  if (run.phase === 'end') { run.trophy = id; run.reward = null; return; }
  if (id === null) note(run, 'skip'); else if (kind === 'card') { run.deck.push(own(run, id)); note(run, 'card', { a: CARD[id].name }); } else { gain(run, id); note(run, 'relic', { a: RELIC[id].name }); }
  if (kind === 'relic' && nodeAt(run).kind === 'library') { run.reward = { kind: 'card', ids: offer(run, 3), gold: 0 }; note(run, 'books'); return; } // and then a card, like always
  on(run);
};
DO.done = run => { if (run.phase !== 'end') return no('turn'); run.closed = true; };

// ------------------------------------------------------------ the battle
function fight(run, foes, ev) {
  run.event = null; run.phase = 'battle'; const wears = id => run.relics.includes(id);
  run.battle = { hp: run.hp, maxHp: run.maxHp, armour: 0, energy: 0, power: wears('coin') && run.gold < R.poor ? R.coin : 0, burn: 0, mirror: false, echo: null, hand: [], draw: mix(run, run.deck), discard: [], gone: [], foes: foes.map(id => ({ id, name: FOE[id].name, hp: FOE[id].hp, maxHp: FOE[id].hp, armour: 0, burn: 0, step: 0, boss: !!FOE[id].boss, elite: !!FOE[id].elite, risen: false })),
    at: 0, turn: 0, hits: run.hits, played: 0, again: wears('hourglass'), last: null, pal: 0, left: 0, struck: false, gave: false, soft: false, over: null };
  table(run, ev).begin();
}
// the verbs: what a card, a relic, a friend and an opponent can do. Every one of them says so in `ev`
function table(run, ev, at) {
  const b = run.battle, say = (t, o) => { ev.push({ t, ...o }); }, wears = id => run.relics.includes(id), T = TALENTS[talentId(run.friend.species)], tal = talentId(run.friend.species), D = DISCIPLINE[run.discipline];
  const alive = () => b.foes.map((_, i) => i).filter(i => b.foes[i].hp > 0), aim = () => { if (Number.isInteger(at) && b.foes[at]?.hp > 0) b.at = at; if (!(b.foes[b.at]?.hp > 0)) b.at = alive()[0] ?? 0; return b.at; };
  let echo = false; // is the card that is being played the Echo?
  function out(i) { const f = b.foes[i]; f.hp = 0; if (f.boss && !f.risen) { f.risen = true; f.hp = round(f.maxHp * FOE[f.id].rise); f.step = 0; f.armour = 0; f.burn = 0; say('rise', { who: i, left: f.hp }); return; } f.armour = f.burn = 0; run.stats.foes++; say('down', { who: i }); if (!alive().length) end('won'); }
  function strike(i, n, o = {}) { // one hit on an opponent. from: me, pal, bell, mirror
    const f = b.foes[i], from = o.from || 'me'; if (b.over || !(f?.hp > 0)) return; let big = false, burn = o.burn || 0;
    if (from === 'me') { n += b.power; if (!b.struck) { b.struck = true; if (tal === 'horn') { n += T.v.n; say('talent', { id: tal }); } if (tal === 'glow') { burn += T.v.n; say('talent', { id: tal }); } }
      if (wears('crown')) n *= 2; b.hits++; if (wears('heart') && b.hits % R.tenth === 0) { n *= R.times; big = true; say('relic', { id: 'heart' }); } }
    if (from === 'pal') n += b.pal; const shut = o.through ? 0 : min(f.armour, n), hp = min(f.hp, n - shut); f.armour -= shut; f.hp -= hp; run.stats.damage += hp; run.stats.biggest = max(run.stats.biggest, hp);
    say('hit', { from, to: i, n, shut, hp, left: f.hp, armour: f.armour, big, i: o.i || 0, of: o.of || 1 }); if (f.hp <= 0) return out(i); if (burn) { f.burn += burn; say('burn', { who: i, n: burn, now: f.burn }); }
  }
  function end(how) { if (b.over) return; b.over = how; b.echo = null; }
  function fall() { if (wears('phoenix') && !run.feather) { run.feather = true; b.hp = min(b.maxHp, R.stand); say('relic', { id: 'phoenix' }); say('saved', { left: b.hp }); } else { b.hp = 0; say('down', { who: 'me' }); end('lost'); } }
  function struck(i, n, k, of, burn = 0) { // an opponent hits you
    if (b.mirror) { b.mirror = false; say('mirror', { on: false }); say('hit', { from: i, to: 'me', n, shut: n, hp: 0, left: b.hp, armour: b.armour, big: false, i: k, of }); strike(i, n, { from: 'mirror', burn }); return; }
    const shut = min(b.armour, n), hp = min(b.hp, n - shut); b.armour -= shut; b.hp -= hp; say('hit', { from: i, to: 'me', n, shut, hp, left: b.hp, armour: b.armour, big: false, i: k, of }); if (b.hp <= 0) fall(); if (burn && !b.over) { b.burn += burn; say('burn', { who: 'me', n: burn, now: b.burn }); }
  }
  const V = {
    hit(n, { times = 1, burn = 0, all = false, through = false } = {}) { const l = all ? alive() : [aim()]; for (const i of l) for (let k = 0; k < times; k++) strike(i, n, { burn, through, i: k, of: times }); },
    pal(n) { strike(aim(), n, { from: 'pal' }); }, armour(n) { b.armour += n; say('armour', { who: 'me', n, now: b.armour }); },
    heal(n) { const h = min(n, b.maxHp - b.hp); if (h > 0 && b.over !== 'lost') { b.hp += h; say('heal', { who: 'me', n: h, left: b.hp }); } },
    pay(n) { const h = min(n, b.hp - 1); b.gave = true; if (h > 0) { b.hp -= h; say('pay', { n: h, left: b.hp }); } }, // giving never knocks you out
    power(n) { b.power += n; say('power', { who: 'me', n, now: b.power }); }, grow(n) { b.pal += n; say('power', { who: 'pal', n, now: b.pal }); }, energy(n) { b.energy += n; say('energy', { n, now: b.energy }); }, mirror() { b.mirror = true; say('mirror', { on: true }); },
    draw(n) { const uids = []; let mixed = false; while (n-- > 0 && b.hand.length < FULL) { if (!b.draw.length) { if (!b.discard.length) break; b.draw = mix(run, b.discard); b.discard = []; mixed = true; } const c = b.draw.pop(); b.hand.push(c); uids.push(c.uid); } if (uids.length) say('draw', { uids, mixed }); },
    weak: () => { const f = b.foes[aim()]; return f.hp <= f.maxHp / 4; }, burning: () => b.foes[aim()].burn > 0, low: () => b.hp * 2 < b.maxHp, paid: () => b.gave, echoed: () => echo || !!b.echo,
  };
  function close() { // a battle that is over: what it brings
    run.hp = b.hp; run.hits = b.hits; if (!b.over) return; run.stats.turns += b.turn; const kind = nodeAt(run).kind;
    if (b.over === 'lost') { run.phase = 'end'; run.result = 'lose'; note(run, 'lose'); say('lost', { gold: 0 }); return; }
    const gold = kind === 'boss' ? 0 : kind === 'elite' ? PRICE.elite : PRICE.fight; run.gold += gold; say('won', { gold });
    if (kind === 'boss') { nodeAt(run).done = true; run.stats.rooms++; run.phase = 'end'; run.result = 'win'; note(run, 'win'); const l = mix(run, RELICS.map(r => r.id)); run.reward = { kind: 'relic', ids: [...l.filter(id => !run.known.includes(id)), ...l.filter(id => run.known.includes(id))].slice(0, 3), gold: 0 }; return; }
    run.phase = 'reward'; const l = kind === 'elite' ? relics(run, 3) : []; run.reward = l.length ? { kind: 'relic', ids: l, gold } : { kind: 'card', ids: offer(run, 3), gold }; note(run, l.length ? 'elite' : 'won', { n: gold });
  }
  function counted() { b.played++; if (wears('bell') && b.played % R.every === 0 && !b.over) { say('relic', { id: 'bell' }); for (const i of alive()) strike(i, R.bell, { from: 'bell' }); } }
  function begin() { // your turn
    if (b.burn > 0) { const h = min(b.burn, b.hp); b.hp -= h; b.burn--; say('scorch', { who: 'me', n: h, left: b.hp, now: b.burn }); if (b.hp <= 0) fall(); if (b.over) return close(); }
    b.turn++; b.armour = 0; b.energy = 3 + b.left; b.left = 0; b.struck = b.gave = false; say('turn', { n: b.turn, energy: b.energy }); const first = b.turn === 1, does = f => { say('talent', { id: tal }); f(); };
    if (tal === 'leaf' || tal === 'wall' && first) does(() => V.armour(T.v.n)); if (tal === 'tea' && b.hp < b.maxHp) does(() => V.heal(T.v.n)); if (tal === 'moss' && !b.soft && V.low()) { b.soft = true; does(() => V.heal(T.v.n)); } if (tal === 'wind' && first) does(() => V.energy(T.v.n)); if (tal === 'drum' && b.turn % T.v.k === 0) does(() => V.pal(T.v.n));
    if (wears('banner') && !b.over) { say('relic', { id: 'banner' }); V.pal(R.banner); } if (!b.over) V.draw(max(0, HAND - b.hand.length) + (tal === 'wind' && first ? T.v.n : 0)); aim(); close();
  }
  return { V, begin, aim, close,
    play(card, mode) { echo = mode === 'echo'; aim(); say('card', { mode, uid: card.uid, id: card.id, plus: card.plus, energy: b.energy }); const c = CARD[card.id]; if (mode === 'echo') b.echo = null; c.go(V, values(card.id, card.plus));
      if (echo) { const n = D.v.n; if (D.id === 'ronin' && cardSigns(c.id).some(q => q.s === 'hit')) V.hit(n); if (D.id === 'pyro') for (const i of alive()) { b.foes[i].burn += n; say('burn', { who: i, n, now: b.foes[i].burn }); } if (D.id === 'heart') V.heal(n); if (D.id === 'beast') V.pal(n); }
      if (mode === 'play') { b.last = { id: card.id, plus: card.plus }; run.stats.cards[card.id] = (run.stats.cards[card.id] || 0) + 1; counted(); } aim(); close(); },
    keep(card) { b.echo = card; say('card', { mode: 'keep', uid: card.uid, id: card.id, plus: card.plus, energy: b.energy }); say('echo', { id: card.id }); if (tal === 'ink') { say('talent', { id: tal }); V.armour(T.v.a); V.draw(T.v.n); } counted(); aim(); close(); },
    end() { // the others
      if (wears('pouch')) b.left = min(R.keep, b.energy); b.energy = 0; if (!wears('pocket') && b.hand.length) { say('away', { uids: b.hand.map(c => c.uid) }); b.discard.push(...b.hand); b.hand = []; }
      for (const i of alive()) { const f = b.foes[i], q = intent(b, i); if (b.over || f.hp <= 0) continue; f.armour = 0; say('act', { who: i, intent: q }); f.step++;
        if (q.k === 'armour') { f.armour += q.n; say('armour', { who: i, n: q.n, now: f.armour }); } else for (let k = 0, m = q.times || 1; k < m && !b.over && f.hp > 0 && !(f.risen && f.step === 0); k++) struck(i, q.n, k, m, q.burn); }
      for (const i of alive()) { const f = b.foes[i]; if (b.over || !f.burn) continue; const h = min(f.burn, f.hp); f.hp -= h; f.burn--; run.stats.damage += h; say('scorch', { who: i, n: h, left: f.hp, now: f.burn }); if (f.hp <= 0) out(i); }
      if (b.over) close(); else begin(); } };
}
const from = (run, uid) => { const b = run.battle, i = b.hand.findIndex(c => c.uid === uid), c = b.hand[i]; b.hand.splice(i, 1); b.energy -= CARD[c.id].cost; return c; };
DO.play = (run, a, ev) => { const bad = canPlay(run, a.uid); if (bad) return bad; const b = run.battle, c = from(run, a.uid); (CARD[c.id].once ? b.gone : b.discard).push(c); table(run, ev, a.at).play(c, 'play'); };
DO.keep = (run, a, ev) => { const bad = canKeep(run, a.uid); if (bad) return bad; table(run, ev).keep(from(run, a.uid)); };
DO.echo = (run, a, ev) => { const b = run.battle; if (run.phase !== 'battle' || b.over) return no('turn'); if (!b.echo) return no('empty'); const c = b.echo; b.discard.push(c); table(run, ev, a.at).play(c, 'echo'); };
DO.again = (run, a, ev) => { const b = run.battle; if (run.phase !== 'battle' || b.over) return no('turn'); if (!b.again || !b.last) return no('again'); b.again = false; ev.push({ t: 'relic', id: 'hourglass' }); table(run, ev, a.at).play({ uid: null, ...b.last }, 'again'); };
DO.aim = (run, a) => { const b = run.battle; if (run.phase !== 'battle' || !(b.foes[a.at]?.hp > 0)) return no('turn'); b.at = a.at; };
DO.end = (run, a, ev) => { if (run.phase !== 'battle' || run.battle.over) return no('turn'); table(run, ev).end(); };

// What would it do? uid of a card in your hand, or 'echo' or 'again'. The same rules on a copy, so the answer is never wrong; what you would draw is not told.
export function look(run, uid, at) {
  const b = run.battle; if (!b) return null; const echo = uid === 'echo', again = uid === 'again', c = echo ? b.echo : again ? b.last : b.hand.find(q => q.uid === uid); if (!c) return null;
  const d = CARD[c.id], full = echo || again ? run : { ...run, battle: { ...b, energy: max(b.energy, d.cost) } }, r = act(full, echo || again ? { do: uid, at } : { do: 'play', uid, at }), why = echo || again ? r.no : canPlay(run, uid), o = { ok: !why, no: why, id: c.id, plus: c.plus, cost: echo || again ? 0 : d.cost, energy: max(0, b.energy - (echo || again ? 0 : d.cost)), damage: 0, hits: [], armour: 0, heal: 0, pay: 0, burn: 0, power: 0, draw: 0, kills: [], needsTarget: d.aim && b.foes.filter(f => f.hp > 0).length > 1, kept: !echo && !again && !canKeep(run, uid) };
  for (const e of r.ev) { if (e.t === 'hit') { o.damage += e.hp; o.hits.push({ to: e.to, n: e.n, hp: e.hp, big: e.big }); } else if (e.t === 'down') o.kills.push(e.who); else if (e.t === 'energy') o.energy += e.n; else if (e.t === 'draw') o.draw += e.uids.length; else if (['armour', 'heal', 'pay', 'burn', 'power'].includes(e.t)) o[e.t] += e.n; }
  return o;
}

// ------------------------------------------------------------ what was saved: never trusted. Good parts stay, a broken battle starts again, and what cannot be mended is null (then you simply start anew)
const num = (x, a, b, d) => (Number.isFinite(x) ? max(a, min(b, round(x))) : d), arr = x => (Array.isArray(x) ? x : []), obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export function tidy(o) { try { return mend(o); } catch { return null; } }
function mend(o) {
  if (!o || typeof o !== 'object' || o.v !== VERSION || !has(DISCIPLINE, o.discipline) || !Array.isArray(o.map)) return null;
  const run = newRun({ seed: num(o.seed, 0, 2 ** 32 - 1, 1), discipline: o.discipline, friend: { species: has(BY_ID, obj(o.friend).species) ? o.friend.species : 'lampio', stage: obj(o.friend).stage, hue: typeof obj(o.friend).hue === 'string' ? o.friend.hue : 'plain' }, known: arr(o.known) }), uids = new Set();
  const cards = l => arr(l).filter(c => c && has(CARD, c.id) && typeof c.uid === 'string' && !uids.has(c.uid) && uids.add(c.uid)).map(c => ({ uid: c.uid, id: c.id, plus: num(c.plus, 0, MOST, 0) })), things = l => [...new Set(arr(l).filter(id => has(RELIC, id)))];
  run.rng = num(o.rng, 0, 2 ** 32 - 1, run.rng); run.deck = cards(o.deck); if (run.deck.length < 5 || attacks(run.deck) < 2) return null;
  run.serial = max(num(o.serial, 0, 1e6, 0), ...run.deck.map(c => num(+c.uid.slice(1), 0, 1e6, 0))); run.relics = things(o.relics); run.maxHp = num(o.maxHp, 10, 400, run.maxHp); run.hp = num(o.hp, 0, run.maxHp, run.maxHp); run.gold = num(o.gold, 0, 9999, 0); run.hits = num(o.hits, 0, 1e6, 0); if (o.feather === true) run.feather = true;
  const s = obj(o.stats); for (const k of ['rooms', 'foes', 'damage', 'biggest', 'turns']) run.stats[k] = num(s[k], 0, 1e6, 0); for (const id in obj(s.cards)) if (has(CARD, id)) run.stats.cards[id] = num(s.cards[id], 0, 1e6, 0);
  run.note = Array.isArray(o.note) && o.note.length === 2 && o.note.every(q => typeof q === 'string') ? o.note : null;
  // the map is made again from the seed; what was done on it is put back
  for (const n of run.map) { const q = o.map.find(m => m?.id === n.id); if (!q) return null; n.done = n.kind === 'gate' || q.done === true; } const n = nodeAt(run, o.at); if (!n) return null; run.at = n.id; for (const m of run.map) if (m.step > n.step) m.done = false; // what is ahead is still to come
  const phase = o.phase, foes = arr(obj(o.battle).foes).map(f => obj(f).id), right = n.foes || (n.kind === 'event' && foes.length === 1 && ['drake', 'cook'].includes(foes[0]) ? foes : null);
  if (o.result === 'win' || o.result === 'lose') { run.result = o.result; run.phase = 'end'; run.battle = battle(o.battle, run, cards, uids, true); if (o.result === 'win' && o.reward) run.reward = reward(o.reward, 'relic'); return run; }
  if (run.hp < 1) run.hp = 1; if (n.kind === 'boss' && (n.done || phase !== 'battle')) return null;
  if (phase === 'map') { if (!n.done) on(run); return run; } if (n.done) { run.phase = 'map'; return run; }
  if (phase === 'battle' && right) { const b = battle(o.battle, run, cards, uids, false); if (b && b.foes.map(f => f.id).join() === right.join()) { run.battle = b; run.phase = 'battle'; run.hp = b.hp; } else fight(run, right, []); return run; }
  if (phase === 'reward') { run.phase = 'reward'; run.reward = reward(o.reward, 'card'); if (run.reward.kind === 'relic') run.reward.ids = run.reward.ids.filter(id => fits(run, id)); if (!run.reward.ids.length) on(run); else run.battle = battle(o.battle, run, cards, uids, true); return run; }
  if (phase === 'shop' && n.kind === 'shop') { run.phase = 'shop'; run.shop = { cards: arr(obj(o.shop).cards).filter(id => has(CARD, id)).slice(0, 3), relic: things([obj(o.shop).relic]).filter(id => fits(run, id))[0] || null }; return run; }
  if (phase === 'event' && n.kind === 'event') { const l = arr(obj(o.event).cards).filter(u => run.deck.some(c => c.uid === u)); run.phase = 'event'; run.event = { id: n.event, cards: l.length === 3 && new Set(l).size === 3 && spare(run, l) ? l : [] }; return run; }
  if ((phase === 'fire' || phase === 'smith') && n.kind === phase) { run.phase = phase; return run; }
  if (n.foes) fight(run, n.foes, []); else on(run); return run;
}
const reward = (o, kind) => { const q = obj(o), k = q.kind === 'relic' || q.kind === 'card' ? q.kind : kind; return { kind: k, ids: [...new Set(arr(q.ids).filter(id => has(k === 'card' ? CARD : RELIC, id)))].slice(0, 3), gold: num(q.gold, 0, 999, 0) }; };
function battle(o, run, cards, uids, over) { // null when it cannot go on from here
  const b = obj(o); if (!Array.isArray(b.foes) || !b.foes.length || b.foes.length > 2 || !b.foes.every(f => has(FOE, f?.id)) || !!b.over !== over) return null; uids.clear();
  const small = k => num(b[k], 0, 999, 0), q = { hp: num(b.hp, 0, run.maxHp, run.hp), maxHp: run.maxHp, armour: small('armour'), energy: num(b.energy, 0, 30, 0), power: small('power'), burn: small('burn'), mirror: b.mirror === true, echo: cards([b.echo])[0] || null, hand: cards(b.hand).slice(0, FULL), draw: cards(b.draw), discard: cards(b.discard), gone: cards(b.gone),
    foes: b.foes.map(f => ({ id: f.id, name: FOE[f.id].name, hp: num(f.hp, 0, FOE[f.id].hp, FOE[f.id].hp), maxHp: FOE[f.id].hp, armour: num(f.armour, 0, 999, 0), burn: num(f.burn, 0, 99, 0), step: num(f.step, 0, 999, 0), boss: !!FOE[f.id].boss, elite: !!FOE[f.id].elite, risen: !!FOE[f.id].boss && f.risen === true })), at: num(b.at, 0, b.foes.length - 1, 0), turn: max(1, small('turn')), hits: num(b.hits, 0, 1e6, 0), played: small('played'), again: b.again === true, last: has(CARD, b.last?.id) ? { id: b.last.id, plus: num(b.last.plus, 0, MOST, 0) } : null, pal: small('pal'), left: num(b.left, 0, 9, 0), struck: b.struck === true, gave: b.gave === true, soft: b.soft === true, over: over ? (b.over === 'lost' ? 'lost' : 'won') : null };
  if (!over && (q.hp < 1 || !q.foes.some(f => f.hp > 0) || uids.size !== run.deck.length || run.deck.some(c => !uids.has(c.uid)))) return null; return q; // every card of the deck is somewhere, once
}

// ------------------------------------------------------------ the keeper: your adventure and your little book, on this device only
const BOOK = () => ({ runs: 0, wins: 0, won: {}, best: { hit: 0, turns: 0 }, seen: [], trophies: [] });
export function tidyBook(o) { const s = BOOK(), q = obj(o); s.runs = num(q.runs, 0, 1e6, 0); s.wins = num(q.wins, 0, s.runs, 0); for (const id in DISCIPLINE) if (obj(q.won)[id] > 0) s.won[id] = num(q.won[id], 0, 1e6, 0); s.best = { hit: num(obj(q.best).hit, 0, 1e6, 0), turns: num(obj(q.best).turns, 0, 1e6, 0) }; s.seen = [...new Set(arr(q.seen).filter(id => has(CARD, id)))]; s.trophies = [...new Set(arr(q.trophies).filter(id => has(RELIC, id)))]; return s; }
// the creatures you have, one of each kind (the grown one first); nobody yet: three that you may borrow
export function friendsOf(creatures) {
  const by = new Map(); for (const c of arr(creatures)) if (has(BY_ID, c?.species) && BY_ID[c.species].stages && !(by.get(c.species)?.stage >= (c.stage ? 1 : 0))) by.set(c.species, { id: c.id, species: c.species, stage: c.stage ? 1 : 0, hue: c.hue || 'plain', loan: false });
  const l = by.size ? [...by.values()] : ['kwaki', 'lotil', 'lampio'].map(species => ({ id: null, species, stage: 0, hue: 'plain', loan: true })); return l.map(f => ({ ...f, name: BY_ID[f.species].stages[f.stage].name, talent: talentOf(f.species) }));
}
export function openCards({ who = 'me', box = null, creatures = [], dice = Math.random } = {}) {
  const KEY = 'wolkentuin.cards.' + who, ears = new Set(), read = () => { try { return obj(JSON.parse(box.getItem(KEY))); } catch { return {}; } }; // no box, a private window or rubbish: an empty book
  const k = read(), friends = friendsOf(creatures); let book = tidyBook(k.book), run = tidy(k.run);
  const save = () => { try { box.setItem(KEY, JSON.stringify({ book, run })); } catch { /* full or private: then only until you leave */ } }, tell = (r, a) => { for (const f of [...ears]) try { f(run, r.ev, a); } catch (e) { console.error(e); } return r; };
  const learn = (was, now) => { book = { ...book, seen: [...new Set([...book.seen, ...now.deck.map(c => c.id)])] }; if (now.result && !was.result) { const win = now.result === 'win', t = book.best.turns; book = { ...book, runs: book.runs + 1, wins: book.wins + (win ? 1 : 0), won: win ? { ...book.won, [now.discipline]: (book.won[now.discipline] || 0) + 1 } : book.won, best: { hit: max(book.best.hit, now.stats.biggest), turns: win ? (t ? min(t, now.stats.turns) : now.stats.turns) : t } }; } if (now.trophy && !was.trophy && !book.trophies.includes(now.trophy)) book = { ...book, trophies: [...book.trophies, now.trophy] }; };
  return { friends, get run() { return run; }, get book() { return book; },
    start({ discipline, species, seed } = {}) { const f = friends.find(q => q.species === species) || friends[0]; run = newRun({ seed: seed ?? floor(dice() * 2 ** 32), discipline, friend: f, known: book.trophies }); learn(run, run); save(); return tell({ run, ev: [], no: null }, { do: 'start' }); },
    act(a) { if (!run) return { run, ev: [], no: no('turn') }; const r = act(run, a); if (r.no) return r; learn(run, r.run); run = r.run.closed ? null : r.run; save(); return tell({ run, ev: r.ev, no: null }, a); },
    look: (uid, at) => (run ? look(run, uid, at) : null), on(f) { ears.add(f); return () => ears.delete(f); }, drop() { run = null; save(); tell({ ev: [] }, { do: 'drop' }); }, close() { save(); ears.clear(); } };
}

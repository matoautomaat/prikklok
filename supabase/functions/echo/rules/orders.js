// CHEN'S GARDEN: a guest would like something, you make it and bring it. What the service decides: when somebody asks, for what, how good it was and what it is worth.
// The page never says what it earned: it sends what your hands did (the list of cook.js), and here it is worked out again from the seed the service gave.
//   goOrder(x, no)   args.do:
//     'in'     you come in: nobody asks yet                                      -> { orders: [], wait, made }    wait: ms until somebody may ask for something; made: how often you made each dish, so how hard the next is
//     'ask'    does somebody want something by now?                              -> { orders, wait, fresh? }      fresh: { id, thing }
//     'drop'   id: the wish goes quietly                                         -> { orders, wait }
//     'cook'   dish: you begin to make it                                        -> { ticket: { id, dish, seed, level } }     good for one plate; the next one takes its place
//     'bring'  ticket, log, and id: the wish it is for (none: just a present)    -> { orders, wait, tier, got: { coins, xp }, levels?, gained?, opened? }     'gone': the wish or the ticket is over
//              seed, level: only when the ticket came after you had begun: what the page began with. Never easier than the ticket says, and it is all played again here
//     'out'    you leave: no wishes and no food any more                         -> { orders: [], wait }
// Kept in the player's own things: p.orders = { n: the last number given, last: when somebody asked, from: not before, thing: the last wish, open: [{ id, thing, at }] (two at most),
// pan: { id, dish, seed, level, at } | null, made: { dish: how often, up to 9 } }. A number is given once and paid once, ever. Nothing is lost by failing, leaving or staying away.
import { DISHES, RATE, levelOf, replay } from './cook.js';
import { oneOf } from './mood.js';
import { gain } from './hero.js';
import { PURSE } from './house.js';

export const MOST = 2, FIRST = [7000, 15000], GAP = 45000, STAYS = 6 * 60000, KEEPS = 20 * 60000, SLACK = 1500; // ms: the first one after you came in, between two, how long a wish and a plate last at the service, how far two clocks may differ
export const PAY = [null, { coins: 2, part: .15 }, { coins: 3, part: .25 }, { coins: 4, part: .4 }]; // by how good it was (tier in cook.js). part: of what one ordinary animal of your own level is worth
export const xpFor = (level, tier) => (PAY[tier] ? Math.max(1, Math.round(oneOf(level) * PAY[tier].part)) : 0);
export const MENU = [...new Set(Object.values(DISHES).map(d => d.thing))];
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), whole = v => (Number.isSafeInteger(v) && v >= 0 && v < 9e15 ? v : 0), seen = l => l.map(({ id, thing }) => ({ id, thing }));
export function goOrder(x, no) {
  const { p, now, args: a } = x, was = p.orders && typeof p.orders === 'object' ? p.orders : {}, o = p.orders = { n: whole(was.n), last: Math.min(whole(was.last), now), from: Math.min(whole(was.from), now + FIRST[1]), thing: MENU.includes(was.thing) ? was.thing : '', open: (Array.isArray(was.open) ? was.open : []).filter(q => q && MENU.includes(q.thing) && now - q.at < STAYS), pan: was.pan && own(DISHES, was.pan.dish) && now - was.pan.at < KEEPS ? was.pan : null, made: was.made && typeof was.made === 'object' ? was.made : {} };
  const wait = () => (o.open.length >= MOST ? GAP : Math.max(0, Math.max(o.last ? o.last + GAP : 0, o.from) - now)), say = (more = {}) => ({ orders: seen(o.open), wait: wait(), ...more });
  switch (a.do) {
    case 'in': o.open = []; o.pan = null; o.from = now + Math.round(FIRST[0] + x.roll() * (FIRST[1] - FIRST[0])); return say({ made: { ...o.made } });
    case 'out': o.open = []; o.pan = null; return say();
    case 'drop': o.open = o.open.filter(q => q.id !== a.id); return say();
    case 'ask': {
      if (!o.from || wait() > 0) return say(); const l = MENU.filter(k => k !== o.thing && !o.open.some(q => q.thing === k)); // never the same twice running
      const q = { id: ++o.n, thing: l[Math.min(l.length - 1, Math.floor(x.roll() * l.length))], at: now }; o.open.push(q); o.last = now; o.thing = q.thing; return say({ fresh: seen([q])[0] });
    }
    case 'cook': { if (!own(DISHES, a.dish)) no('bad'); const { at, ...ticket } = o.pan = { id: ++o.n, dish: a.dish, seed: Math.floor(x.roll() * 2147483648), level: levelOf(o.made[a.dish] | 0), at: now }; return { ticket }; }
    case 'bring': {
      const pan = o.pan; if (!pan || pan.id !== a.ticket) no('gone'); const own_ = a.seed !== undefined, seed = own_ ? a.seed : pan.seed, level = own_ ? a.level : pan.level; if (own_ && (!Number.isInteger(seed) || seed < 0 || seed >= 2147483648 || !Number.isInteger(level) || level < pan.level || level > 2)) no('bad'); const q = a.id === undefined ? null : o.open.find(k => k.id === a.id) || no('gone'); if (q && q.thing !== DISHES[pan.dish].thing) no('bad');
      let r = null; try { r = replay(pan.dish, seed, level, a.log); } catch { /* nothing hands can do */ } if (!r || !PAY[r.tier] || now - pan.at + SLACK < a.log[a.log.length - 2] * 1000 / RATE) no('bad'); // or faster than time goes
      o.pan = null; o.made = { ...o.made, [pan.dish]: Math.min(9, (o.made[pan.dish] | 0) + 1) }; if (!q) return say({ tier: r.tier, got: { coins: 0, xp: 0 } }); o.open = o.open.filter(k => k !== q);
      const coins = PAY[r.tier].coins, xp = p.hero ? xpFor(p.hero.level, r.tier) : 0; p.coins = Math.min(PURSE, (p.coins | 0) + coins); x.part('coins'); let up = {}; if (xp) { up = gain(p.hero, xp); x.part('hero'); } return say({ tier: r.tier, got: { coins, xp }, ...up });
    }
    default: return no('bad');
  }
}

// The five giants of the dark mountain in the open: no button and no screen. You walk into the lair. Who has never bowed for you sees you
// when you come near: it looks, growls, and then it begins. Or you strike first. One that has bowed lies there in peace until you strike it.
// The land (echo/peak.js) has the body and knows who bowed; this only says who begins, and when.
//   const L = createLair({ C, p, land: () => parts.resto?.lair, tickets, hero, sees, reach, clock })
//   L.near() -> { g, B, d } | null     L.hand() -> the one your blow reaches     L.update(dt, may) -> the one that begins now
//   L.won(id, s) -> beaten: AGAIN (or s) seconds without a new fight, except beside a friend who fights it. After opening the page again: giant_rest.js
//   L.mood(id) -> 'red' | 'yellow' | null (not in real time)     L.rest(seconds)     L.turns(id) -> true: this one still fights turn by turn
import { lairSpot } from './profile_open.js';

export const NOTICE = 7.5, SIGN = .9, KEEPS = 11, ASK = 24, BODY = 2.8; // metres it sees you; seconds of its sign; you are out of it again; a ticket is asked; half of its body
export const JOIN = 15; // metres from its own place: so far you can join a friend's fight with it (integration.js: joining)
export const AGAIN = 600; // seconds a beaten one stays away or leaves you alone; also for who sails off and comes back (giant_rest.js)
export const FAR_TOO_STRONG = 10; // so many levels above you it leaves the first blow to you
export function createLair({ C, p, land, tickets, hero, sees, reach, clock, enters = () => false, friend = () => false, out = () => false /* WATCH: you may not fight this one now (watch.js) */, stands = g => g.team[0][1] }) { // stands(g): the level it has for you now (echo/rules/story_form.js)
  // enters(id): it has an entrance of its own (entrance.js): no sign first, it sleeps until that begins
  const all = (C.guards || []).filter(g => g.giant).map(g => ({ ...g, at: lairSpot(g) }));
  let eye = null, still = 0, asked = 0, T = 0; const beaten = new Map(); // id -> when it may fight again
  const keeps = g => g.notice ? g.notice + 3 : KEEPS; // a guard of a land can bring its own notice and begins (places/bellwater.js)
  const flat = g => Math.hypot(p.x - g.at.x, p.z - g.at.z);
  function near(too = false) { // too: also the one that a friend fights now (echo/mates_pack.js)
    const L = land(); if (!L) return null;
    let g = null, d = ASK;
    for (const q of all) { const k = flat(q); if (k < d && Math.abs(p.y - q.at.y) < 4) { d = k; g = q; } }
    const B = g && !out(g.id) && ((!(beaten.get(g.id) > T) || L.free?.(g.id) /* a quest asks for it */) && L.body(g.id) || too && L.lent?.(g.id)); return B ? { g, B, d } : null;
  }
  const bowed = g => !g.begins && !g.wild && land().bowed(g.id); // only the five bow and are yours; who lives outside (wild: the empress, 牛肉面) comes at you again once AGAIN is over
  const mood = id => { const g = all.find(q => q.id === id), L = land(); if (!g || !L || turns(id)) return null; return bowed(g) || !g.begins && hero().level + FAR_TOO_STRONG < stands(g) ? 'yellow' : 'red'; };
  const turns = id => tickets.why(id) === 'asleep';
  const ticket = g => tickets.get([g.id], clock());
  const arm = g => reach() + (bowed(g) ? 9 : BODY); // from here your blow reaches it
  // TOGETHER: friend(reach, id): your blow reaches the giant of a friend where you see it, also when he has drawn it away from its own place. span(g): so far from that place a kept blow still counts
  const theirs = n => n.d < JOIN && !!land().lent?.(n.g.id) && friend(arm(n.g), n.g.id), span = g => { const n = near(true); return n?.g.id === g.id && theirs(n) ? JOIN : arm(g); };
  function hand() { const n = near(true); return n && !turns(n.g.id) && (n.d < arm(n.g) && sees(p, n.g.at) || theirs(n)) ? n : null; }
  const sleeper = () => { const n = near(true); return n && n.g.id === 'holle' && turns('holle') && n.d < arm(n.g) ? n : null; }; // it wakes only when the other four have bowed: a blow at it says so (integration.js)
  function update(dt, may, busy = false) { // busy: a fight runs. No ticket is asked then: for a minute the service would give the very one you fight on (tickets.js)
    T += dt; still = Math.max(0, still - dt);
    const n = near(true), L = land();
    if (L) { L.realtime = id => !turns(id); L.enters = enters; }
    if (!n) { if (eye) { L?.calm?.(eye.g.id); eye = null; } return null; }
    if ((asked -= dt) <= 0) { asked = .25; if (!busy && L.heard(n.g.id)) tickets.want(n.g.id, [n.g.id], clock()); }
    if (eye && (eye.g !== n.g || !may || n.d > keeps(n.g))) { L.calm(eye.g.id); eye = null; } // you walked back out in time
    if (!L.body(n.g.id)) { eye = null; return null; } // a friend fights it: joining is your own choice, it never begins by itself
    if (!may || still || !ticket(n.g) || !sees(p, n.g.at)) return null;
    if (!eye) { if (n.d < (L.fresh?.(n.g.id) ? keeps(n.g) : n.g.notice || NOTICE) && L.awake(n.g.id) && mood(n.g.id) === 'red') { eye = { g: n.g, t: 0 }; if (enters(n.g.id)) eye.t = SIGN; else L.notice(n.g.id); } return null; }
    return (eye.t += dt) >= SIGN && !(n.g.begins && n.d > n.g.begins) ? n : null; // BELLHART: it only looks until you come this near
  }
  const about = () => all.find(q => flat(q) < JOIN && Math.abs(p.y - q.at.y) < 4)?.id || null; // WATCH: whose place you stand at, whatever it does
  return { near, about, hand, sleeper, arm, span, update, bowed, mood, turns, ticket, won(id, s = AGAIN) { beaten.set(id, T + s); eye = null; }, rest(s) { still = Math.max(still, s); eye = null; }, begun() { eye = null; }, get eye() { return eye?.g.id || null; }, all };
}

// After a win the giant lies down on its own place again. Are you standing there, or so close that the lens would be inside it?
export const inItsPlace = (g, me) => Math.hypot(me.x - g.x, me.z - g.z) < .8 * Math.hypot(g.stand.x - g.x, g.stand.z - g.z);

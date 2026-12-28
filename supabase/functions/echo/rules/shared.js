// TOGETHER: who beats it beats it for everybody (the owner, 27-12). Here the service decides whether that is true, and who is paid for it.
// Nothing the page of a friend says counts, and nothing your own page says about him either. Your page only names his ticket. Then the service looks:
//   1. that ticket belongs to somebody else, his fight was played again here, and exactly this animal fell in it (p.felled, written by felled() below);
//   2. both fights were going on at the same time (the id of a wild animal says which visit it is, that of a giant does not);
//   3. you had a ticket for it yourself (endOpen), and in your own recording at least one blow of yours really reached it: its life or its shield went down.
//      A pack is one fight: a blow on one of them counts for all of them, else who shares the work ("you that one, I this one") would be paid for a third.
//      Without any blow it is dead for you as well, only nothing is paid.
// Your own reward then, by your own level, once: every animal is in p.gone or in p.felled afterwards.
// His fight may come in later than yours, or much later (no line). Then yours is kept here, played and all, without its recording (h.held), and is settled the next time somebody asks: the page after a moment,
// else the next hunt or the next time you open the game. Is his win refused, then what you beat yourself before that moment is paid and the animal stands there again.
//   judge(x, h, { r, open, big }) -> { wait: true, sure, maybe, roots } or { r, pay: [ids], gone: [ids], refused: [ids], by, roots }, r: as the engine gave it, with the right result
//   felled(p, hunt, from, tick, ids, by)     what fell in it, for who fought beside you
export const SLACK = 120000, LOST = 600000, MOST = 12; // ms: a fight counts its own steps, and a film, a menu or a slow phone makes it longer; so long an unknown ticket, or the fight of a friend after you fell, is waited for; fights kept
export const WATCHED = 15e5; // WATCH (watch.js): so long who fell in a battle with a giant waits for the friends who go on
const KEEP = 3 * 864e5, TICKET = /^[a-z0-9][a-z0-9-]{1,59}$/i, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const bad = () => { throw Object.assign(new Error('bad'), { code: 'bad' }); };

// { id of the animal: ticket of the friend }, at most as many as can stand in a fight
export function claimsOf(v) {
  if (v === undefined) return {}; if (!isObj(v)) bad(); const l = Object.entries(v); if (l.length > 12) bad();
  for (const [id, hunt] of l) if (!id || id.length > 60 || typeof hunt !== 'string' || !TICKET.test(hunt)) bad(); return Object.fromEntries(l);
}
// roots: { id: the fight in which it really fell, { id, from, to } }: whoever names your fight for it is judged by that one, so one win never travels on from phone to phone
// maybe: { id: { other: ticket } }: by your own hand, but after a friend's win that is not known to be true yet. True only for who can say so himself (sure() below)
export function felled(p, hunt, from, tick, ids, by = [], roots = {}, maybe = {}) {
  const has = o => Object.keys(o).length > 0; if (!ids.length && !has(maybe)) return; const q = { id: hunt, from, to: from + Math.ceil(tick * 1000 / 60), ids: ids.slice(0, 12), ...(by.length && { by: [...new Set(by)] }), ...(has(roots) && { roots }), ...(has(maybe) && { maybe }) };
  p.felled = [...(p.felled || []).filter(o => o.id !== hunt), q].slice(-MOST);
}
const root = (q, id) => q.roots?.[id] ?? q;
const meets = (a, b) => a.from <= b.to + SLACK && b.from <= a.to + SLACK;

export async function judge(x, h, { r, open, big }) {
  const { p, now } = x, claims = h.claims || {}, mine = { from: open.at, to: open.at + r.tick * 1000 / 60 }, heard = r.shared || [], own = r.own || {}, lost = r.result === 'lose';
  const pack = big ? null : h.animals?.some(w => w.herd > 1 || w.demon), hit = id => r.struck?.includes(id) || !!pack && r.struck?.some(k => h.animals.some(w => w.id === k));
  // Who fell himself and still struck it: he has his part in it when the friend wins it after that
  const after = lost ? Object.keys(claims).filter(id => id !== 'echo' && !r.fallen.includes(id) && hit(id) && (big ? id === big : h.animals?.some(w => w.id === id))) : [];
  const all = [...heard.map(q => q.id), ...after]; if (!all.length) return { r, pay: r.fallen, gone: r.fallen, refused: [], by: [] };
  const roots = {}, rows = x.t.won ? await x.t.won([...new Set(all.map(id => claims[id]).filter(Boolean))]) : [], state = {};
  const sure = tick => heard.every(q => q.tick >= tick || q.id === 'echo' || state[q.id] === 'yes' || state[q.id] === 'had'); // everything you heard before that step was true
  // He beat it after he had heard of others: true when each of those was yours, by your own hand, before you heard of this one
  const mineBefore = (needs, id) => { const t = heard.find(q => q.id === id)?.tick ?? Infinity; return Object.entries(needs).every(([k, hunt]) => hunt === h.id && own[k] <= t && r.fallen.includes(k) && !heard.some(q => q.id === k) && sure(own[k])); };
  for (const id of all) {
    const ticket = claims[id], l = rows.filter(q => q.id === ticket), won = l.find(q => q.win)?.win, at = won && root(won, id), fell = after.includes(id); let s = 'no';
    if (x.trust) s = 'yes'; // the game without a service: nobody else's fight is known there, and nothing leaves the browser
    else if (!ticket || ticket === h.id) s = 'no';
    else if (id === 'echo') s = l.length || now - mine.to < LOST ? l.length ? 'yes' : 'wait' : 'no'; // its Echo is worth nothing: that he fought beside you is enough
    else if (won?.ids?.includes(id) || won?.maybe?.[id] && mineBefore(won.maybe[id], id)) s = (x.battle && fell ? at.from > x.battle || !meets(at, mine) && !(at.from > mine.from && at.from <= mine.to + WATCHED) : !meets(at, mine)) /* WATCH: the same battle, he may have come back into it after you fell; what began after it was over is another one */ ? 'no' : (p.felled || []).some(q => q.id !== h.id && q.ids.includes(id) && (q.by?.includes(ticket) || root(q, id).id === at.id || meets(root(q, id), at))) ? 'had' : 'yes'; // had: true, and you had your part of it in another fight already
    else if (l.some(q => q.state === 'open' || q.state === 'held')) s = fell && now - mine.to > (x.battle ? WATCHED : LOST) ? 'no' : now - mine.to < KEEP ? 'wait' : 'no';
    else if (x.battle && fell && l.length) s = now - mine.to < WATCHED && now < x.battle + 2e4 ? 'wait' : 'no'; // WATCH: he fell as well, and may come back once; not any more when it is over
    else if (!l.length) s = now - mine.to < LOST ? 'wait' : 'no';
    state[id] = s; if (s === 'yes' || s === 'had') roots[id] = { id: at?.id ?? ticket, from: at?.from ?? mine.from, to: at?.to ?? mine.to };
  }
  // It waits: what fell by your own hand is true for others when all you heard before it was. And what you heard of a friend and is known to be true is told on, with the fight it really fell in:
  // else three at one pack wait for each other for ever (a needs c for the one and b for the other, b needs a, c needs a), and nobody is paid
  const waits = () => { const hand = r.fallen.filter(id => !heard.some(q => q.id === id)), l = hand.filter(id => sure(own[id] ?? Infinity)), maybe = {}; for (const id of hand) if (!l.includes(id)) maybe[id] = Object.fromEntries(heard.filter(q => q.id !== 'echo' && q.tick < (own[id] ?? Infinity)).map(q => [q.id, claims[q.id] || ''])); return { wait: true, sure: [...l, ...heard.filter(q => q.id !== 'echo' && (state[q.id] === 'yes' || state[q.id] === 'had')).map(q => q.id)], maybe, roots }; };
  const is = (l, s) => l.filter(id => state[id] === s);
  const wrong = heard.find(q => state[q.id] === 'no');
  if (!wrong && is(all, 'wait').length) return waits();
  const by = is(all, 'yes').map(id => claims[id]).filter(Boolean);
  if (wrong) { // from that step on your fight was easier than it was: what came after it does not count
    const good = heard.filter(q => q.tick < wrong.tick && q.id !== 'echo').map(q => q.id); if (is(good, 'wait').length) return waits();
    const pay = r.fallen.filter(id => own[id] < wrong.tick || good.includes(id) && state[id] !== 'had' && hit(id));
    return { r: { ...r, result: 'escape', fallen: pay }, pay, gone: [...new Set([...pay, ...good])], refused: heard.filter(q => state[q.id] === 'no' && q.id !== 'echo').map(q => q.id), by, roots };
  }
  const yes = is(after, 'yes'), theirs = heard.map(q => q.id), pay = [...r.fallen.filter(id => !theirs.includes(id) || state[id] !== 'had' && hit(id)), ...yes];
  const won = big ? pay.includes(big) : lost ? yes.length > 0 && !h.animals.some(w => (open.animals || []).some(a => a.id === w.id) && !pay.includes(w.id)) : r.result === 'win';
  return { r: { ...r, result: won ? 'win' : big && r.result === 'win' ? 'escape' : r.result, fallen: pay }, pay, gone: [...new Set([...r.fallen, ...yes])], refused: [], by, roots };
}

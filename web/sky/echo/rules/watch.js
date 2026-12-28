// WATCH: together at a giant you may come back once. After your second fall you watch until the battle is over (the owner, 28-12). Alone nothing changes.
// The count lies in your own row, p.falls = [{ id: giant, n, at, hunts: [your fights that ended so], over?: when that battle ended }]: a reload, another phone or leaving and coming back does not
// change it. Only a loss that was played again here counts, and only beside a friend: your page names his ticket, and that ticket has to be there, of somebody else.
// The battle is over when the giant falls, or when nobody fights it any more. That last thing only the pages see (a phone without a line tells nobody that it is gone), so your page
// says it with the question for the next ticket (`over`). A page that lies there wins another try, never a reward: what is paid is decided in shared.js.
// Only fetched when somebody has fallen beside a friend: the first picture does without.
export const FALLS = 2; // so many falls, and you watch. The one number: the page takes it from here too (combat/watch.js)
export const KEEP = 15e5; // ms: a battle nobody has said a word about for so long is over
const TICKET = /^[a-z0-9][a-z0-9-]{1,59}$/i, of = (p, id, now) => p.falls?.find(q => q.id === id && !q.over && now - q.at < KEEP);
export const fallsOf = (p, id, now) => of(p, id, now)?.n || 0;
export const mustWatch = (p, id, now) => fallsOf(p, id, now) >= FALLS;
export const inBattle = (p, id, hunt) => { const q = p.falls?.find(q => q.id === id && q.hunts.includes(hunt)); return q ? q.over || Infinity : 0; }; // until when that battle went on: only a fight of a friend that began before that belongs to it. 0: no battle
export const close = (p, id, now) => { for (const q of p.falls || []) if (q.id === id) q.over ??= now; }; // over without a win: a clean count, and a win of a friend that is still on its way finds you
export const clean = (p, id) => { p.falls = (p.falls || []).filter(q => q.id !== id); if (!p.falls.length) delete p.falls; };
// Your fight with it ended with you on the ground, beside the one with that ticket -> how often you have fallen in this battle, 0: it does not count
export async function fell(x, id, hunt, ticket) {
  const { p, now } = x; if (typeof ticket !== 'string' || !TICKET.test(ticket) || ticket === hunt) return 0;
  if (x.t.won && !(await x.t.won([ticket])).length) return 0; // nobody has it
  const q = of(p, id, now); if (q?.hunts.includes(hunt)) return q.n;
  const was = q || { n: 0, hunts: [] }; if (p.falls?.some(o => o.id === id && o.hunts.includes(hunt))) return 0; p.falls = [...(p.falls || []).filter(o => o !== q), { id, n: was.n + 1, at: now, hunts: [...was.hunts, hunt].slice(-6) }].slice(-8); return was.n + 1;
}

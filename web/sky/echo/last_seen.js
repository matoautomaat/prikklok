// WOLKENTUIN, playing together: when somebody was last in the game (the owner, 29-12-2026: "i want to see last online of players").
// Only who has "Play together" on sees it and is in it: a first name and how long ago the service last saved that game. Nothing of the staff app, no hours, no work.
//   agoWords(ms, zh, now)        -> 'just now' · '5 min ago' · '3 hours ago' · 'yesterday' · '3 days ago'
//   away(seen, online, zh, now)  -> [{ name, text }] without who is online now, the last one first
//   createSeen({ ask, on, was, keep })   -> { list, tell(on), look(), dispose }   ask(args): store.do('seen', args)   was: the service may still have you in the list from an earlier visit; keep(v): remember that on the phone
//     so who turned it off without a line, and closed the game, is taken out the next time
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const W = { now: ['just now', '刚刚'], min: ['{n} min ago', '{n}分钟前'], hour: ['1 hour ago', '1小时前'], hours: ['{n} hours ago', '{n}小时前'], yesterday: ['yesterday', '昨天'], days: ['{n} days ago', '{n}天前'], long: ['more than a month ago', '一个多月前'] };
const midnight = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export function agoWords(ms, zh = false, now = Date.now()) {
  const word = (k, n) => W[k][zh ? 1 : 0].replace('{n}', n), a = Math.max(0, ms);
  if (a < 2 * MIN) return word('now'); if (a < HOUR) return word('min', Math.floor(a / MIN));
  const days = Math.round((midnight(now) - midnight(now - a)) / DAY); // nights in between, by the clock of the phone
  if (!days || a < 6 * HOUR) { const n = Math.floor(a / HOUR); return word(n === 1 ? 'hour' : 'hours', n); }
  return days === 1 ? word('yesterday') : days <= 31 ? word('days', days) : word('long');
}
export function away(seen, online = [], zh = false, now = Date.now()) {
  const here = new Map(); for (const n of online) here.set(n, (here.get(n) || 0) + 1);
  return seen.slice().sort((a, b) => b.at - a.at).filter(q => { const n = here.get(q.name) || 0; if (n) here.set(q.name, n - 1); return !n; }).map(q => ({ name: q.name, text: agoWords(now - q.at, zh, now) })); // two with one first name: as many go as are online
}
const AGAIN = 5 * MIN, SOON = 45000; // so often it is asked while you play (that also keeps your own time right), and at most so often when you open the list
export function createSeen({ ask, on = () => {}, was = false, keep = () => {}, clock = () => Date.now() }) {
  let list = [], told = was, want = false, last = -1e12, busy = false, gone = false;
  async function go(args) {
    if (busy || gone) return; busy = true; last = clock(); if (!args.off) keep(true); /* before we ask: an answer that is lost may have counted */
    try { const a = await ask(args); if (args.off) keep(false); if (gone) return; if (args.off) { told = false; list = []; } else { told = true; const t = clock(); list = (a?.seen || []).map(q => ({ name: String(q.name), at: t - q.ago })); } on(); } catch { /* no line: what we knew stays, later again */ } finally { busy = false; }
  }
  function tell(v) { // called often: is playing together on, and is the picture looked at
    if (v === told && (!v || clock() - last < AGAIN)) return;
    if (v !== want) { want = v; last = -1e12; } if (clock() - last > SOON) go(v ? {} : { off: true }); // at once when the switch turns, later again when it failed
  }
  return { get list() { return list; }, tell, look() { if (told && clock() - last > SOON) go({}); }, dispose() { gone = true; } };
}

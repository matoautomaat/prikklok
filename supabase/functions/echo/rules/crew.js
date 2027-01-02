// ECHO ISLES: THE PARTY. Two to four people who do the stories of the princesses together. In the code it is a `crew`: `party` is already the team of six animals.
// The service decides everything; the phone only asks. There is no table: each player keeps their own half in their own save.
//   p.mark   the made-up mark of this player (server.js: who), written by the service. Nobody ever hears a staff number, and here nobody needs one
//   p.asks = [{ to: mark, until, off?, no? }]     whom you invited, two minutes long. It stands with who asked; only who was asked can take it
//   p.crew = { id, at, land?, news: [{ q, m, by: mark, at, got?, page? }], asked: { story: 1 }, with?: { figure: mark } } or null     with: who walks along with me came by the step of that friend, and walks beside them. Everybody whose save has the same id is in the party. Written only when that player asked and the other said yes
//   p.dirty = [parts]     what a friend's step changed in this save: goes along with the next answer, whatever was asked
// WHO IS LOCKED: db.tx gets `near` and locks everybody concerned in one go, always in the same order (db.js). So two members who act at once wait for each other and never block each other.
//   begin(x)     before the action: who is in it, and is the party still alive        share(x)     after it: what is new in my stories is written for everybody for whom it is the next step
//   goCrew(x, no) { do: 'look' { land } | 'ask' { who } | 'join' { who } | 'no' { who } | 'leave' | 'catch' { story, yes } }       view(x) -> { mates, behind, asks, asked, me, off }: what the phone may know
// Guests (docs/GUESTS.md on its own branch) need nothing here: a mark is a mark. Only db.js has to find, lock and save players of the other set.
import { STORIES, isOn, leftOf, marksOf, storyOf } from './crew_story.js';
export const MOST = 4, ASK = 120_000, IDLE = 12 * 3_600_000, NEWS = 8, ASKS = 6, HERE = 90_000, GONE = 3 * 60_000; // GONE: a friend who has not played for so long keeps the end of a story that stands for one day
const MARK = /^[0-9a-f]{12}$/, LAND = /^[a-z]{2,16}$/, LIMIT = { crystals: 99, dumplings: 299, lanterns: 99 };
const open = (l, now) => (Array.isArray(l) ? l.filter(q => q.until > now) : []);
const inCrew = (x, id) => (id && x.t.near ? x.t.near.filter(r => r.p.crew?.id === id) : []);

const touch = (r, ...parts) => { r.p.dirty = [...new Set([...(r.p.dirty ?? []), ...parts])]; r.p.rev++; r.moved = true; };
const keep = async (x, l) => { for (const r of l) if (r.moved) { r.moved = false; await x.t.saveMate(r.ref, r.p); } };
function give(p, g) { // a gift of a story, in the bag of a friend: the same limits as your own (core.js: x.give)
  const b = p.bag, out = {}; for (const k of ['crystals', 'dumplings']) if (g[k]) { b[k] = Math.min(LIMIT[k], (b[k] | 0) + g[k]); out[k] = g[k]; }
  for (const k in g.lanterns ?? {}) { b.lanterns[k] = Math.min(LIMIT.lanterns, (b.lanterns[k] | 0) + g.lanterns[k]); (out.lanterns ??= {})[k] = g.lanterns[k]; } return out;
}
const tell = (p, n) => { p.crew.news = [...(p.crew.news ?? []), n].slice(-NEWS); };

export async function begin(x) {
  const { p, now, t } = x; x.mates = inCrew(x, p.crew?.id); x.had = marksOf(p.tales, now);
  if (!p.crew || !t.near) return; // nobody was locked: this action cannot move a story
  if (!x.mates.length || [t.was ?? now, ...x.mates.map(r => r.seen)].every(at => now - at > IDLE)) await quit(x, true);
}
async function quit(x, all = false) { // the last but one goes: then there is no party any more
  const rest = x.mates, over = all || rest.length < 2; x.p.crew = null; x.part('crew'); x.mates = []; for (const r of rest) { if (over) r.p.crew = null; touch(r, 'crew'); } await keep(x, rest);
}

export async function share(x) {
  const { p, now, mates, had } = x; if (!p.crew || !mates?.length) return; // the phone draws whoever walks along once: with the one who did it
  const has = marksOf(p.tales, now), deeds = [];
  for (const q of STORIES) for (const m of has[q.id]) if (!had[q.id].includes(m)) deeds.push({ q, m, before: had[q.id] });
  for (const g of x.fell ?? []) for (const q of STORIES) { const m = q.beats?.[g]; if (m && !deeds.some(d => d.q === q && d.m === m)) deeds.push({ q, m, help: true }); } // who is done already, or not that far, still helps the others
  for (const { q, m, before, help } of deeds) {
    const walks = q.who?.[m]; if (walks && !help && p.crew.with) delete p.crew.with[walks];
    const group = q.group ?? (k => k), n = { q: q.id, m, by: p.mark, at: now }; const apart = k => q.apart?.findIndex(l => l.includes(k)) ?? -1, free = (x.fell ?? []).some(g => q.beats?.[g] === m) /* a won giant helps whoever can use it */, lasts = q.day && m === q.marks.at(-1); let any = !help;
    const got = mates.map(r => { // is it the next step for this friend? Everything I had done before it, they have done too
      const T = r.p.tales ??= {}, done = q.has(T, now); if (done(m) || !q.can(T, now, m) || lasts && now - r.seen > GONE || !help && !free && !before.every(k => group(k) === group(m) || q.back?.includes(k) || apart(k) >= 0 && apart(m) >= 0 && apart(k) !== apart(m) || done(k))) return null;
      const out = q.set(T, now, m) ?? {}; any = true; if (walks) (r.p.crew.with ??= {})[walks] = p.mark; return { ...(out.gift && { got: give(r.p, out.gift), first: out.first }), ...(out.page && { page: out.page }) };
    });
    if (!any || p.crew.news?.some(o => o.q === n.q && o.m === m && now - o.at < 6e5 && !got.some(Boolean))) continue; // she went for a walk and came home again: that is no news
    tell(p, n); x.part('crew'); mates.forEach((r, i) => { tell(r.p, { ...n, ...(got[i] ? { ...got[i], mine: true } : {}) }); touch(r, 'crew', ...(got[i] ? ['tales'] : []), ...(got[i]?.got ? ['bag'] : [])); });
  }
  await keep(x, mates);
}

// Whose story is further than yours: asked once in a party. Only a big quest, or one that somebody of the party is doing now
const ahead = (q, mine, his, now) => { if (!isOn(q, his, now)) return false; const a = q.has(mine, now), b = q.has(his, now); return !q.marks.every(a) && q.marks.some(m => b(m) && !a(m)); };
const asks = (p, q) => !p.crew.asked?.[q.id] && (q.id === 'snow' || q.id === 'rose' || !!p.crew.news?.some(n => n.q === q.id));
function behind(p, rows, now) { for (const q of STORIES) if (asks(p, q)) { const r = rows.find(r => ahead(q, p.tales, r.tales, now)); if (r) return { q: q.id, who: r.mark }; } return null; }

const here = (p, args) => (p.together === true && typeof args.land === 'string' && LAND.test(args.land) ? args.land : null); // whoever does not play together is not seen
export async function goCrew(x, no) {
  const { p, now, args, t } = x, who = args.who, other = () => { if (typeof who !== 'string' || !MARK.test(who) || who === p.mark) no('bad'); return t.near?.find(r => r.p.mark === who) ?? no('gone'); };
  if (!p.mark || !t.near) no('not_now'); // no secret on the server: then there is no playing together at all
  const mine = open(p.asks, now); if (mine.length !== (p.asks?.length ?? 0)) p.asks = mine;
  switch (args.do) {
    case 'look': if (p.crew) { p.crew.land = here(p, args); x.part('crew', 'tales', 'bag'); /* always: an answer to this can get lost, and then nobody knows what was in it */ } return {};
    case 'ask': {
      const r = other(); if (p.together !== true) no('not_now'); if (p.crew && r.p.crew?.id === p.crew.id) return { invited: who, again: true }; if (x.mates.length + 1 >= MOST) no('full');
      const had = mine.find(q => q.to === who && !(q.off && r.p.together === true)); /* they have just switched it on: a new one */ if (had) return { invited: who, until: had.until, ...(had.off && { deaf: true }), again: true }; if (mine.length >= ASKS) no('slow');
      const q = { to: who, until: now + ASK, ...(r.p.together !== true && { off: 1 }) }; p.asks = [...mine.filter(o => o.to !== who), q]; return { invited: who, until: q.until, ...(q.off && { deaf: true }) };
    }
    case 'join': {
      const r = other(); if (p.crew && r.p.crew?.id === p.crew.id) return { joined: who, again: true };
      const q = open(r.p.asks, now).find(q => q.to === p.mark && !q.off && !q.no); if (!q) no('gone'); const rest = inCrew(x, r.p.crew?.id); if (rest.length >= MOST) no('full');
      if (p.crew) await quit(x); const id = r.p.crew?.id ?? await t.newId(); r.p.crew ??= { id, at: now, news: [], asked: {} }; r.p.asks = r.p.asks.filter(o => o !== q);
      p.crew = { id, at: now, news: [], asked: {}, land: here(p, args) }; x.part('crew'); x.mates = rest.length ? rest : [r]; for (const m of x.mates) touch(m, 'crew'); await keep(x, x.mates); return { joined: who };
    }
    case 'no': { const r = other(), q = open(r.p.asks, now).find(q => q.to === p.mark); if (q && !q.no) { q.no = 1; r.moved = true; await keep(x, [r]); } return { refused: who }; }
    case 'leave': if (p.crew) await quit(x); return { quit: true };
    case 'catch': {
      const q = typeof args.story === 'string' ? storyOf(args.story) : null; if (!q || typeof args.yes !== 'boolean') no('bad'); if (!p.crew) no('gone');
      p.crew.asked = { ...p.crew.asked, [q.id]: 1 }; x.part('crew'); if (!args.yes) return { caught: null };
      const r = x.mates.filter(r => ahead(q, p.tales, r.p.tales, now)).sort((a, b) => marksOf(b.p.tales, now)[q.id].length - marksOf(a.p.tales, now)[q.id].length)[0]; if (!r) return { caught: null, again: true };
      q.before?.(p, now); const T = p.tales ??= {}, his = q.has(r.p.tales, now); for (const m of q.marks) if (his(m) && !q.has(T, now)(m)) { q.set(T, now, m); if (q.who?.[m]) (p.crew.with ??= {})[q.who[m]] = r.p.mark; } q.since?.(T, r.p.tales, now); // what it would give for the last mark is never reached: a finished story is nobody's to catch up with
      x.part('tales'); x.had = marksOf(T, now); return { caught: q.id, with: r.p.mark }; // and it is no deed: nobody else gets anything for it
    }
    default: return no('bad');
  }
}

export async function view(x, all) { // all: somebody asked for the party itself, so also who invites you
  const { p, now, t } = x, rows = p.crew ? (await t.crew(p.crew.id)).filter(r => r.mark !== p.mark) : [];
  const on = T => { const last = p.crew.news?.findLast(n => isOn(storyOf(n.q), T, now))?.q, q = last ? storyOf(last) : STORIES.find(q => isOn(q, T, now)); return q ? { q: q.id, m: leftOf(q, T, now) } : null; };
  const walks = (T, w) => Object.fromEntries(STORIES.flatMap(q => q.walks?.(T, now) ?? []).map(k => [k, w?.[k] ? 1 : 2])); // 2: by their own step
  return { mates: rows.map(r => ({ who: r.mark, name: r.name, land: r.land ?? null, on: now - r.seen < HERE, story: on(r.tales), walks: walks(r.tales, r.with) })), ...(p.crew && { walks: walks(p.tales, p.crew.with) }), behind: p.crew ? behind(p, rows, now) : null,
    ...(all && p.mark ? { me: p.mark, asked: open(p.asks, now).map(({ to, until, no }) => ({ who: to, until, ...(no && { no: true }) })), ...called(p, await t.asks(p.mark, now)) } : {}) };
}
const called = (p, l) => ({ asks: p.together === true ? l.filter(q => !q.off && q.id !== (p.crew?.id ?? 0)).map(({ mark, name, until }) => ({ who: mark, name, until })) : [], ...(p.together !== true && l.length ? { off: true } : {}) });

// ECHO ISLES: a db for core.js that lives in memory: play.html and the tests use it. The real
// one (supabase/functions/echo/db.js) has the same few functions on Postgres.
//   const db = memoryDb({ data, onChange, people })
// data: what db.dump() gave earlier (keep it in localStorage); onChange(db): after every action that counted;
// people: { id: name } so colleagues can be found; demo: a few made-up colleagues to play with.
const copy = x => (x === undefined ? x : structuredClone(x));

export function memoryDb({ data = null, onChange = null, people = {}, demo = false, boards = null } = {}) { // boards: { get(id), put(T) }, tables that another page sees too (boxBoards)
  const S = { players: {}, creatures: {}, duels: {}, fights: {}, next: 1, ...copy(data) }, busy = new Map();
  const names = { ...people }, friends = demo ? DEMO : [];
  const teamOf = id => { const p = S.players[id]; return p ? p.team.fight.map(c => S.creatures[c]).filter(c => c && c.staff === id) : []; };
  const crewOf = id => S.players[id]?.crew?.id, lock = async id => { const wait = busy.get(id) ?? Promise.resolve(); let go; busy.set(id, new Promise(r => { go = r; })); await wait; return go; };
  const members = (staff, who) => { const ask = who && Object.keys(S.players).find(id => S.players[id].mark === who), crews = [crewOf(staff), ask && crewOf(ask)].filter(Boolean); return Object.keys(S.players).filter(id => id === ask || crews.includes(crewOf(id))); }; // THE PARTY: as in db.js
  const FOR = p => /ashyoke|uninvited|"t_/.test(JSON.stringify([p?.hunt, p?.hunts, p?.near]));
  async function tx(staff, fn, near = null) { // one at a time per person; when it fails nothing has happened
    let ids = [staff], opens = [], wide; const wide_ = () => near && (near.who || crewOf(staff)) && !(near.fights && !FOR(S.players[staff]));
    for (;;) { ids = [staff]; if (wide = wide_()) ids = [...new Set([staff, ...members(staff, near.who)])].sort(); opens = []; for (const id of ids) opens.push(await lock(id)); if (wide ? members(staff, near.who).every(id => ids.includes(id)) : !wide_()) break; for (const f of opens) f(); }
    try {
      const mates = new Map(), w = { player: undefined, put: new Map(), gone: new Set(), duels: new Map(), fights: new Map() };
      const out = await fn({
        // THE PARTY (crew.js)
        was: S.players[staff]?.pace?.at ?? null, near: !near || near.fights && !wide ? null : ids.filter(id => id !== staff).map(id => ({ ref: id, name: names[id] ?? id, seen: S.players[id].pace?.at ?? 0, p: copy(S.players[id]) })),
        saveMate: async (id, p) => { mates.set(id, copy(p)); },
        crew: async id => Object.keys(S.players).filter(k => k !== staff && (mates.get(k) ?? S.players[k]).crew?.id === id).map(k => { const p = mates.get(k) ?? S.players[k]; return { mark: p.mark, name: names[k] ?? k, seen: S.players[k].pace?.at ?? 0, land: p.crew.land ?? null, with: copy(p.crew.with ?? {}), tales: copy(p.tales) }; }),
        asks: async (mark, now) => Object.keys(S.players).filter(k => k !== staff).flatMap(k => ((mates.get(k) ?? S.players[k]).asks ?? []).filter(q => q.to === mark && q.until > now && !q.no).map(q => ({ mark: S.players[k].mark, name: names[k] ?? k, until: q.until, off: !!q.off, id: crewOf(k) ?? null }))),
        board: async id => copy(boards ? boards.get(id) : S.boards?.[id]) ?? null, saveBoard: async T => { if (boards) boards.put(copy(T)); else (S.boards ??= {})[T.id] = copy(T); }, // BOARD GAMES
        player: async () => copy(S.players[staff]) ?? null,
        savePlayer: async p => { w.player = copy(p); },
        creatures: async () => Object.values(S.creatures).filter(c => c.staff === staff).map(({ staff: _, ...c }) => copy(c)),
        newId: async () => 'c' + S.next++,
        saveCreature: async c => { w.put.set(c.id, copy({ ...c, staff })); },
        removeCreature: async id => { w.gone.add(id); },
        addDuel: async d => { const id = 'd' + S.next++; w.duels.set(id, copy({ id, staff, won: null, ...d })); return id; },
        duel: async id => copy(S.duels[id]) ?? null,
        endDuel: async (id, won, now) => { w.duels.set(id, { ...copy(S.duels[id]), won, done: now }); },
        addFight: async f => { const id = 'f' + S.next++; w.fights.set(id, copy({ id, staff, result: null, ...f })); return id; },
        fight: async id => copy(S.fights[id]) ?? null,
        endFight: async (id, result, now) => { w.fights.set(id, { ...copy(S.fights[id]), result: copy(result), done: now }); },
        rivals: async me => [...Object.keys(S.players).filter(id => id !== me && S.players[id].share && teamOf(id).length === 3).map(id => ({ id, name: names[id] ?? '?', team: copy(teamOf(id)) })), ...copy(friends)],
        rival: async id => copy(friends.find(f => f.id === id)) ?? (S.players[id]?.share ? { id, name: names[id] ?? '?', team: copy(teamOf(id)) } : null),
        houses: async me => [...Object.keys(S.players).filter(id => id !== me && S.players[id].house).map(id => ({ id, name: names[id] ?? '?' })), ...friends.map(f => ({ id: f.id, name: f.name }))],
        seen: async (me, n, now) => [...Object.keys(S.players).filter(id => id !== me && S.players[id].together === true).map(id => ({ name: names[id] ?? '?', at: S.players[id].seen ?? 0 })), ...friends.map((f, i) => ({ name: f.name, at: now - [3e5, 72e5, 9e7, 26e7][i % 4] }))],
        house: async id => { const f = friends.find(q => q.id === id); return f ? { id, name: f.name, house: DEMO_HOUSE } : S.players[id]?.house ? { id, name: names[id] ?? '?', house: copy(S.players[id].house) } : null; },
        running: async ids => Object.entries(S.players).filter(([id]) => id !== staff).flatMap(([, p]) => (p.near || []).filter(h => !h.out && !h.held).flatMap(h => h.animals || [])).filter(w => ids.includes(w.id)).map(copy),
        won: async tickets => Object.entries(S.players).filter(([id]) => id !== staff).flatMap(([, p]) => [...(p.felled || []).filter(q => tickets.includes(q.id)).map(q => ({ id: q.id, win: copy(q) })), ...[...(p.near || []), ...(p.hunts || []), p.hunt].filter(h => h && tickets.includes(h.id)).map(h => ({ id: h.id, state: h.out ? 'done' : h.held ? 'held' : 'open' }))]).concat(Object.values(S.fights).filter(f => f.staff !== staff && f.result && tickets.includes(f.id)).map(f => ({ id: f.id, state: 'done' }))), // TOGETHER
        visits: async (me, since) => Object.values(S.duels).filter(d => d.vs === 'r:' + me && d.won !== null && d.done > since).length,
      });
      if (w.player) S.players[staff] = w.player;
      for (const [id, p] of mates) S.players[id] = p;
      for (const [id, c] of w.put) S.creatures[id] = c;
      for (const id of w.gone) delete S.creatures[id];
      for (const [id, d] of w.duels) S.duels[id] = d;
      for (const [id, f] of w.fights) S.fights[id] = f;
      for (const l of [S.duels, S.fights]) for (const d of Object.values(l).filter(d => d.staff === staff).sort((a, b) => b.at - a.at).slice(30)) delete l[d.id];
      if (onChange) onChange(db);
      return out;
    } finally { for (const f of opens) f(); }
  }
  const db = { tx, dump: () => copy(S), S };
  return db;
}
// BOARD GAMES: the tables in this browser, so two tabs (play.html?friends=1) sit at the same one
export const boxBoards = (box, KEY = 'echo.boards') => { const all = () => { try { return JSON.parse(box.getItem(KEY)) || {}; } catch { return {}; } }; return { get: id => all()[id], put(T) { const l = Object.entries({ ...all(), [T.id]: T }).sort((a, b) => b[1].at - a[1].at).slice(0, 12); try { box.setItem(KEY, JSON.stringify(Object.fromEntries(l))); } catch { /* private window */ } } }; };
const D = (id, name, ...team) => ({ id, name, team: team.map(([species, stage, level, temper, hue = 'plain']) => ({ species, stage, level, temper, hue })) });
const DEMO = [
  D('demo1', 'Mei', ['bambas', 1, 14, 'playful'], ['porsela', 0, 11, 'calm'], ['tingel', 0, 12, 'shy']),
  D('demo2', 'Bram', ['vonkel', 1, 13, 'brave', 'dawn'], ['dakko', 0, 12, 'proud'], ['theepo', 0, 12, 'calm']),
  D('demo3', 'Lina', ['vliero', 0, 9, 'brave'], ['mosso', 1, 12, 'calm', 'jade'], ['zijdra', 0, 10, 'playful']),
  D('demo4', 'Joost', ['geodor', 1, 15, 'brave'], ['mosso', 0, 9, 'calm'], ['lumi', 0, 13, 'shy']),
];
const DEMO_HOUSE = { put: [['bed', 4, -11, 0], ['carpet', -2, -8, 0], ['tea', -1, -7, 0], ['sofa', -1, -9, 0], ['shelf', -6, -11, 0], ['bonsai', -4, -11, 0], ['painting', -1, 0, 0], ['scroll', 0, -7, 1], ['floorlamp', 3, -11, 0], ['pond', 6, 5, 0], ['bench', 7, 3, 0], ['bed_f', -5, 2, 0], ['parasol', -8, 6, 0], ['stonelamp', 2, 10, 0], ['stonelamp', -3, 10, 0]].map(([k, x, z, r], i) => ({ id: i + 1, k, x, z, r })) };

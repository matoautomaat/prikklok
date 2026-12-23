// How long does it take? A made-up player: gathers, crafts, fights, catches, plays the temples. node pace.mjs [seed] [hours]
const R0 = '/home/user/prikklok-turtle/web/sky/echo/rules/';
const [{ createCore, applyAnswer, emptyState }, { memoryDb }, C, T, { createField }, { wildsAt }, { HOMES, FINDS }, { rng, shuffle }, { BY_ID }, { canGrow }] = await Promise.all(['core', 'memory', 'catch', 'temples', 'field', 'wilds', 'homes', 'rand', 'species', 'grow'].map(f => import(R0 + f + '.js')));
const MIN = 60000, homes = [...HOMES, ...HOMES.filter(h => h.area === 'moon').map(h => ({ ...h, id: h.id.replace('moon', 'crown'), area: 'crown' }))];
export async function pace(seed = 1, hours = 8, clever = 0.6, { solo = 0, nocatch = false } = {}) { // solo: only so many ever go along
  let now = 1.76e12 + seed * 3e8, S = emptyState(), n = 0, play = 0; const t0 = now, R = rng(seed), core = createCore(memoryDb(), { HOMES: homes, FINDS }), log = [], cnt = { fights: 0, turns: 0, lost: 0, caught: 0, thrown: 0, made: {}, lvlup: 0, wild: [], temple: [], when: [] };
  const go = async (a, x = {}, ms = 2000) => { now += ms; play += ms; const r = await core.run({ staff: 'me', action: a, args: { rid: 'rid-' + n++, ...x }, now, roll: R }); S = applyAnswer(S, r); return r; };
  const lvl = () => { const p = S.party.map(id => S.creatures.find(c => c.id === id)).map(c => c.level); return p.reduce((a, b) => a + b, 0) / p.length; };
  await go('hello'); await go('start', { species: ['bambas', 'vonkel', 'porsela'][seed % 3] });
  const fight = async (args) => {
    const a = await go('fight', args, 25000), F = createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill, catching: a.luck && C.catchingOf(a.luck) });
    while (!F.done) { const ch = F.choices(), m = ch.filter(c => c.move && (c.style === 'normal')); F.act(F.need === 'change' || R() < clever || !m.length ? F.advice() : m[Math.floor(R() * m.length)]); }
    const e = await go('fightEnd', { fight: a.fight, choices: F.log }, F.log.length * 4500 + 3000); cnt.fights++; (args.wild ? cnt.wild : cnt.temple).push(F.log.length); if (args.wild) cnt.when.push([Math.round(play / MIN), a.theirs[0].level, Math.max(...a.mine.map(c => c.level)), F.log.length, e.how, e.xp.reduce((n, x) => n + x.ups, 0)]); cnt.turns += F.log.length; if (e.how === 'lost') cnt.lost++; return e;
  };
  let lastRest = 0; const tries = {};
  while (play < hours * 60 * MIN) {
    for (const c of S.creatures) if (canGrow(c, S.bag.shards)) await go('grow', { id: c.id });
    const best = S.creatures.slice().sort((a, b) => b.level + b.stage * 3 - a.level - a.stage * 3).slice(0, solo || 6).map(c => c.id); if (best.join() !== S.party.join()) await go('team', { party: best, ...(S.creatures.length >= 3 ? {} : {}) }, 5000);
    if (S.creatures.some(c => S.party.includes(c.id) && ((c.left ?? 1) < 0.5)) || S.party.length && now - lastRest > 6 * MIN) { await go('rest', {}, 40000); lastRest = now; }
    // gather what is near: 12 seconds each
    const z = S.roads[S.roads.length - 1], areas = S.roads.slice(-2), ids = shuffle(R, [...C.LODES, ...FINDS].filter(l => (l.area === 'camp' ||  areas.includes(l.area)) && !(S.back[l.id] > now + 4000))).slice(0, 4).map(l => l.id); if (ids.length) await go('gather', { ids }, 12000 * ids.length);
    for (const k of ['sky', 'gold', 'jade', 'paper']) { const m = Math.min(C.canMake(k, S.bag), k === 'paper' ? 9 - S.bag.lanterns.paper : k === 'jade' ? 4 - S.bag.lanterns.jade : k === 'gold' ? 3 - S.bag.lanterns.gold : 9); if (m > 0) { await go('craft', { make: k, n: m }, 3000); cnt.made[k] = (cnt.made[k] | 0) + m; } }
    for (const id of S.party) if (S.bag.dumplings > 6) await go('feed', { id, n: 1 }, 3000).catch(() => {});
    const t = T.TRAINERS.find(t => !S.temples[t.id] && t.rank !== 'rare' && T.trainerAt(t, now + 65000, { won: S.temples, roads: S.roads }).there && lvl() >= Math.min(30, t.team[0][2] - 1 + Math.max(0, (tries[t.id] | 0) - 1)) && (solo || nocatch || S.creatures.length >= Math.min(6, 2 + S.roads.length))) ?? T.TRAINERS.find(t => !S.temples[t.id] && t.rank === 'rare' && T.trainerAt(t, now + 65000, { won: S.temples, roads: S.roads }).there && lvl() >= t.team[0][2] - 1);
    if (t) { await go('rest', {}, 40000); const l = lvl(); tries[t.id] = (tries[t.id] | 0) + 1; const e = await fight({ trainer: t.id }); log.push(`${String(Math.round(play / MIN)).padStart(4)} min  ${t.id.padEnd(12)} ${e.won ? 'won ' : 'LOST'} at level ${l.toFixed(1)} (${S.creatures.length} friends, ${e.turns} turns)`); if (!e.won) now += 0; continue; }
    const ws = wildsAt(now + 25000, homes).filter(w => w.area === z && !S.gone.includes(w.id)), w = ws.length ? ws.reduce((a, b) => (Math.abs(b.level - lvl()) < Math.abs(a.level - lvl()) ? b : a)) : null;
    if (!w) { await go('hello', {}, 20000); continue; }
    const e = await fight({ wild: w.id }), have = S.creatures.filter(c => c.species === w.species).length; cnt.lvlup += e.xp.reduce((a, b) => a + b.ups, 0);
    if (!nocatch && e.how === 'beaten' && have < 2 && S.creatures.length < 30) { const k = ['paper', 'jade', 'gold', 'sky'].find(k => S.bag.lanterns[k] > 0 && (BY_ID[w.species].rarity === 'common' || k !== 'paper')) ?? 'paper'; if (S.bag.lanterns[k]) { cnt.thrown++; if ((await go('catch', { wild: w.id, lantern: k }, 8000)).ok) cnt.caught++; } }
  }
  return { log, cnt, S, lvl: lvl() };
}
if (process.argv[1]?.endsWith('pace.mjs')) { const r = await pace(+(process.argv[2] ?? 1), +(process.argv[3] ?? 8), +(process.argv[4] ?? 0.6)); const q = l => { l = l.slice().sort((a, b) => a - b); return [0.1, 0.5, 0.9].map(p => l[Math.floor(p * l.length)]).join('/'); }; console.log(r.log.join('\n')); console.log('choices in a wild fight', q(r.cnt.wild), r.cnt.wild.length + 'x, at a temple', q(r.cnt.temple)); if (process.argv[5] === 'wild') console.log(r.cnt.when.map(w => w.join(' ')).join('\n')); delete r.cnt.wild; delete r.cnt.temple; delete r.cnt.when; console.log(JSON.stringify(r.cnt), 'level', r.lvl.toFixed(1), 'turns per fight', (r.cnt.turns / r.cnt.fights).toFixed(1), JSON.stringify(r.S.bag), r.S.creatures.length, 'friends'); }

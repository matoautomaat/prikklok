// forty players, each with a habit, from the first friend on.  node forty.mjs [hours] [from] [to] [map]   map 'now' = the present map: no stones, no temples
const R0 = '/home/user/prikklok-turtle/web/sky/echo/rules/';
const [{ createCore, applyAnswer, emptyState }, { memoryDb }, C, T, { createField, playField }, { wildsAt }, { HOMES, FINDS }, { rng, shuffle }, { BY_ID, MAX_LEVEL }, { canGrow }] = await Promise.all(['core', 'memory', 'catch', 'temples', 'field', 'wilds', 'homes', 'rand', 'species', 'grow'].map(f => import(R0 + f + '.js')));
const MIN = 6e4, H = +(process.argv[2] ?? 5), A = +(process.argv[3] ?? 0), Z = +(process.argv[4] ?? 40), NOW = process.argv[5] === 'now';
const homes = NOW ? HOMES : [...HOMES, ...HOMES.filter(h => h.area === 'moon').map(h => ({ ...h, id: h.id.replace('moon', 'crown'), area: 'crown' }))];
const any = (R, l) => l[Math.floor(R() * l.length)], moves = (F, st) => F.choices().filter(c => c.move && (!st || c.style === st)), hard = (F, l) => l.reduce((a, b) => { const v = c => { const p = F.preview(c.move, c.style); return (p.lo + p.hi) * p.hit; }; return v(b) > v(a) ? b : a; });
const HAB = {
  careful: { pick: F => F.advice(), rest: 1 },
  reckless: { pick: (F, R) => (F.need === 'change' ? any(R, F.choices()) : hard(F, moves(F, 'strong').length ? moves(F, 'strong') : moves(F))), brave: 3 },
  onefriend: { pick: F => F.advice(), rest: 1, solo: 1 },
  quick: { pick: (F, R) => (F.need === 'change' ? any(R, F.choices()) : any(R, moves(F, 'quick').length ? moves(F, 'quick') : moves(F))) },
  unlucky: { pick: (F, R) => (R() < 0.5 ? F.advice() : F.need === 'change' ? any(R, F.choices()) : any(R, moves(F))), dice: 0.93, rest: 1 },
  nocatch: { pick: (F, R) => (R() < 0.6 ? F.advice() : F.need === 'change' ? any(R, F.choices()) : any(R, moves(F))), nocatch: 1, rest: 1 },
  child: { pick: (F, R) => (F.need === 'change' ? any(R, F.choices()) : any(R, moves(F))) }, // taps anything, never goes to the camp
  first: { pick: F => (F.need === 'change' ? F.choices()[0] : moves(F)[0]), rest: 1 }, // always the first button
};
const names = Object.keys(HAB), bad = [], big = { fight: 0, fightEnd: 0, hello: 0, any: 0 }; let same = 0;
const med = (l, p = 0.5) => l.length ? l.slice().sort((a, b) => a - b)[Math.floor(p * (l.length - 1))] : 0;
for (let k = A; k < Z; k++) {
  const name = names[k % names.length], h = HAB[name], R = rng(1000 + k), db = memoryDb(), core = createCore(db, { HOMES: homes, FINDS });
  let now = 1.77e12 + k * 4e8, S = emptyState(), n = 0, play = 0, lastRest = 0, streak = 0, worst = 0, tired = 0, lone = 0; const cnt = { f: 0, lost: 0, wild: [], temple: [], thrown: 0, got: 0, slow: 0 }, roads = {}, tries = {}, stuckAt = [];
  const roll = () => (h.dice ? 1 - (1 - R()) * (1 - h.dice * 0.5) : R());
  const go = async (a, x = {}, ms = 2000) => { now += ms; play += ms; const r = await core.run({ staff: 'me', action: a, args: { rid: 'rid-' + n++, ...x }, now, roll }); const s = JSON.stringify(r).length; big.any = Math.max(big.any, s); if (a in big) big[a] = Math.max(big[a], s); const old = S; S = applyAnswer(S, r); for (const c of S.creatures) { if (!(c.level >= 1 && c.level <= MAX_LEVEL && Number.isFinite(c.xp)) || (c.left !== undefined && !(c.left >= 0 && c.left < 1))) bad.push([name, k, a, JSON.stringify(c)]); const o = old.creatures.find(q => q.id === c.id); if (o && o.level > c.level) bad.push([name, k, 'level down', c.id]); } return r; };
  const lvl = () => { const p = S.party.map(id => S.creatures.find(c => c.id === id)).map(c => c.level); return p.reduce((a, b) => a + b, 0) / p.length; };
  const fight = async args => {
    let a; for (let q = 0; ; q++) { try { a = await go('fight', args, q ? 60000 : 25000); break; } catch (e) { if (e.code !== 'tired' || q > 5) { if (e.code === 'gone' || e.code === 'slow') return null; throw e; } tired++; } }
    const o = { seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill, catching: a.luck && C.catchingOf(a.luck) }, F = createField(o); let q = 0;
    while (!F.done) { const c = h.pick(F, R), e = F.act(c); if (!e) { bad.push([name, k, 'refused', JSON.stringify(c), F.need]); F.act({ leave: true }); } if (++q > 390) { bad.push([name, k, 'endless']); F.act({ leave: true }); } }
    const r = playField({ ...o, choices: JSON.parse(JSON.stringify(F.log)) }); if (JSON.stringify(r.result) !== JSON.stringify(F.result)) bad.push([name, k, 'other result']); else same++;
    const e = await go('fightEnd', { fight: a.fight, choices: F.log }, F.log.length * 4500 + 3000); if (e.how !== F.result.how) bad.push([name, k, 'server says other']);
    cnt.f++; cnt[args.wild ? 'wild' : 'temple'].push(F.log.length); if (e.how === 'lost') { cnt.lost++; worst = Math.max(worst, ++streak); } else streak = 0; return e;
  };
  try {
    await go('hello'); await go('start', { species: ['bambas', 'vonkel', 'porsela'][k % 3] });
    while (play < H * 60 * MIN) {
      if (R() < 0.02) await go('hello');
      for (const c of S.creatures) if (canGrow(c, S.bag.shards)) await go('grow', { id: c.id });
      const best = S.creatures.slice().sort((a, b) => b.level + b.stage * 3 - a.level - a.stage * 3).slice(0, h.solo || 6).map(c => c.id); if (best.join() !== S.party.join()) await go('team', { party: best }, 5000);
      if (h.rest && (S.creatures.some(c => S.party.includes(c.id) && (c.left ?? 1) < 0.5) || now - lastRest > 6 * MIN)) { await go('rest', {}, 40000); lastRest = now; }
      const z = NOW ? ['meadow', 'grove', 'falls', 'ember', 'crags', 'moon'][Math.min(5, Math.floor(lvl() / 4))] : S.roads[S.roads.length - 1], areas = NOW ? [z] : S.roads.slice(-2), ids = shuffle(R, [...(NOW ? [] : C.LODES), ...FINDS].filter(l => (l.area === 'camp' || areas.includes(l.area)) && !(S.back[l.id] > now + 4000))).slice(0, 4).map(l => l.id); if (ids.length) await go('gather', { ids }, 12000 * ids.length);
      for (const m of ['sky', 'gold', 'jade', 'paper']) { const q = Math.min(C.canMake(m, S.bag), 9 - S.bag.lanterns[m]); if (q > 0) await go('craft', { make: m, n: q }, 3000); }
      for (const id of S.party) if (S.bag.dumplings > 6) await go('feed', { id, n: 1 }, 3000).catch(() => {});
      const t = NOW ? null : T.TRAINERS.find(t => !S.temples[t.id] && t.rank !== 'rare' && T.trainerAt(t, now + 65000, { won: S.temples, roads: S.roads }).there && lvl() >= Math.min(30, t.team[0][2] - 1 - (h.brave | 0) + Math.max(0, (tries[t.id] | 0) - 1)));
      if (t) { if (h.rest) await go('rest', {}, 40000); tries[t.id] = (tries[t.id] | 0) + 1; const L0 = lvl(), n0 = S.party.length, ls = ""; const e = await fight({ trainer: t.id }); if (e) console.log("TT", t.id, e.won ? 1 : 0, L0.toFixed(1), n0, 0, tries[t.id], name); if (e?.won && t.rank === 'hard') roads[t.area] = Math.round(play / MIN) + '/' + tries[t.id]; continue; }
      const ws = wildsAt(now + 25000, homes).filter(w => w.area === z && !S.gone.includes(w.id)), w = ws.length ? ws.reduce((a, b) => (Math.abs(b.level - lvl()) < Math.abs(a.level - lvl()) ? b : a)) : null;
      if (!w) { await go('hello', {}, 20000); cnt.slow++; continue; }
      const e = await fight({ wild: w.id }); if (!e) continue;
      if (!h.nocatch && e.how === 'beaten' && S.creatures.filter(c => c.species === w.species).length < 2 && S.creatures.length < 30) { const m = ['paper', 'jade', 'gold', 'sky'].find(q => S.bag.lanterns[q] > 0); if (m) { cnt.thrown++; if ((await go('catch', { wild: w.id, lantern: m }, 8000)).ok) cnt.got++; } else lone++; }
    }
  } catch (e) { bad.push([name, k, 'STOP', e.code ?? e.stack.slice(0, 300), Math.round(play / MIN)]); }
  console.log(String(k).padStart(2), name.padEnd(9), 'lvl', lvl().toFixed(1).padStart(4), `fights ${cnt.f} lost ${cnt.lost} (${worst} in a row, tired ${tired}x, no animal ${cnt.slow}x)`, `wild ${med(cnt.wild)}/${med(cnt.wild, 0.9)}/${med(cnt.wild, 1)}`, `temple ${med(cnt.temple)}/${med(cnt.temple, 1)}`, `thrown ${cnt.thrown} got ${cnt.got} none ${lone}`, Object.entries(roads).map(([a, b]) => a + ' ' + b).join(', '));
}
console.log('same twice:', same, '| largest answers', JSON.stringify(big), '| faults', bad.length); for (const b of bad.slice(0, 12)) console.log('  ', b.join(' '));

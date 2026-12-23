S.me.x = 99; const P = S.crowd.people[0]; S.run(1);
await out('a_pair', S.strip({ n: 1, w: 800, h: 600, cam: S.on(P, 2.4, 1.3, 1.6, 0.8) }));
const F = S.by('g13'); await out('a_fam', S.strip({ n: 1, w: 800, h: 600, cam: S.on(F, 2.6, 0.9, 1.6, 0.8) }));
const s = S.crowd.servers[0]; await out('a_server', S.strip({ n: 1, w: 500, h: 700, cam: S.on(s, 2.6, 0.3, 1.4, 0.85) }));
log.push(S.crowd.people.map(p => [p.r.id, p.on, p.at?.id, p.act, +p.x.toFixed(2), +p.z.toFixed(2)].join(' ')).join(' | '));

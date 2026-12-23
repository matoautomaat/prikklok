for (let i = 0; i < 80 && !g.parts.wild; i++) await nap(100);
await g.store.do('start', { species: "vonkel" }); g.sync(); g.around(); await nap(1500);
const l = [...g.parts.wild.list.values()], pick = l.find(o => (o.wild || o.q || o).species === "mosso") || l[0]; const q = pick.wild || pick.q || pick, b = pick.b?.B || pick.B || g.parts.wild.at(q.id); const z = g.parts.wild.at(q.id)?.root.position;
if (!z) return 'no body ' + Object.keys(pick) + ' ' + l.length;
g.set(z.x + 2.2, z.y + 0.5, z.z + 1.5, 0); await nap(900); g.look(); const o = g.offer; if (!o) return 'no offer, near: ' + !!g.parts.wild.near; o.do(); for (let i = 0; i < 60 && !g.parts.duel?.site; i++) await nap(100);
return [q.species, q.level, o.label, g.parts.duel?.phase, !!g.parts.duel?.site, g.scene];

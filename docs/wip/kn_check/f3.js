for (const [id, sp] of [[0]]) { log(await run('return JSON.stringify(g.starters?.map(q => [q.x, q.z, q.id || q.species]))')); }
const q = JSON.parse(await run('return JSON.stringify(g.starters.map(q => [q.x ?? q.b?.x, q.z ?? q.b?.z]))').catch(() => '[]')); log(q);
if (q[0]) { log('d', await walk(q[0][0], q[0][1], 1.9, 10)); await go(1); await shot('f3a'); log(await text(), await info()); await tap('.sky-do'); await go(4); await shot('f3b'); log(await text()); }

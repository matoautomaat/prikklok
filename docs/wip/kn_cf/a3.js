log(await run(`const m = await import('/sky/places/isles.js'); window.__C = g.C || g.course || m.makeCourse(); return Object.keys(g).join()`)); await run('window.__put && 0');
for (const id of ['k_camp1', 'k_camp2', 'k_camp3']) { await catRun(id, 9); } log(await text()); await shot('a_cat3');

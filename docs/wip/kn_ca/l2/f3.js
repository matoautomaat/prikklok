const id = process.env.ID, t0 = Date.now();
const st = () => run(`return P.duel?.on ? P.duel.phase + ' ' + P.duel.field.sides[1][0].hp + '/' + P.duel.field.sides[1][0].max + ' ' + P.duel.field.need : 'off ' + g.state`);
let turn = 0; const near = (R = 1.8) => run(`const o = [...P.wild.list].map(q => q[1]).filter(o => o.B?.body && o.b && o.wild.species === '${id}').sort((a, b) => Math.hypot(a.b.x - g.p.x, a.b.z - g.p.z) - Math.hypot(b.b.x - g.p.x, b.b.z - g.p.z))[0]; if (!o) return ''; const a = Math.atan2(g.p.x - o.b.x, g.p.z - o.b.z) + ${turn++ ? 1.1 : 0}; await __put(o.b.x + Math.sin(a) * ${R}, o.b.y + .2, o.b.z + Math.cos(a) * ${R}, a + Math.PI); await go(.9); return g.offer?.key?.includes(o.wild.id) ? g.offer.key : 'other ' + g.offer?.key.replace(/fight|pet/, '')`);
let s = await st();
if (/^off/.test(s)) { let k = await near(); if (/pet$/.test(k)) { await tap('.sky-do'); await go(1.6); await shot('F_' + id + '_pet'); await go(6); log('pet hearts/trust', await run(`return JSON.stringify(P.touch?.now ?? null)?.slice(0, 80)`)); } for (let i = 0; i < 14 && !/fight$/.test(k); i++) { k = await near(2.9); await go(.4); } log('offer', k); if (!/fight$/.test(k)) return; await tap('.sky-do'); await go(2); }
let n = +(await run('return window.__n || 0')), done = false;
while (Date.now() - t0 < 40000) { s = await st(); if (/^off/.test(s)) { done = true; break; }
  if (!/^ask/.test(s)) { await go(.8); continue; } n++; await run(`window.__n = ${n}`); const [hp, max] = s.split(' ')[1].split('/').map(Number);
  if (n === 1) { await go(.6); await shot('F_' + id + '_1'); log('panel', (await text()).slice(0, 240)); }
  if (/change/.test(s)) { log('must change'); await tap('.du [data-change][aria-disabled=false]'); }
  else if (hp < max * .6 || n > 5) { await tap('.du [data-tray=lantern]'); await go(.5); if (!await run('return window.__lampshot')) { await shot('F_' + id + '_2'); await run('window.__lampshot = 1'); } await tap('.du [data-lantern=paper]'); }
  else await tap(`.du .du-grid .du-mv[aria-disabled=false]:nth-child(${1 + n % 2})`);
  await go(1); log(n, s, await info()); if (n === 1) await shot('F_' + id + '_3'); }
if (done) { await go(1.5); await run('window.__n = 0; window.__lampshot = 0'); await shot('F_' + id + '_9'); }
log(done ? 'DONE' : 'MORE', id, s, 'turns', n, await run(`const m = await import('/sky/echo/dex.js'), c = g.store.state.creatures; return JSON.stringify(m.countOf(g.store.state)) + ' have ' + c.length + ' last ' + c.at(-1).species + ' lamps ' + g.store.state.bag.lanterns.paper`));

// query: place=peak&hour=0.4
if (!await ready()) return 'no duel'; const out = {};
for (const id of ['nian', 'krakel', 'holle', 'diepbek', 'donderwiek']) {
  const q = g.C.guards.find(x => x.id === id), s = q.stand; Object.assign(g.p, { x: s.x, y: s.y + 0.1, z: s.z, vx: 0, vy: 0, vz: 0, yaw: s.yaw }); await nap(1500); await shoot('c_' + id + '_0');
  if (!await fight(id, 9, { x: (q.x + s.x) / 2, y: q.y, z: (q.z + s.z) / 2, yaw: q.yaw })) return 'no ' + id; await secs(1.7); await shoot('c_' + id + '_1'); await run(asks); await shoot('c_' + id + '_2'); if (await upTo(() => G()?.f.giant.sign, 16)) await shoot('c_' + id + '_3'); out[id] = [D.site?.gap, calls()]; D.stop(); await nap(200);
}
return out;

S.me.x = 99; S.run(0.5); const s = S.crowd.servers[0], B = S.crowd.bodies, M = B.mesh.skeleton.boneTexture.image.data;
B.update(0.016, {x:s.x,y:1.4,z:s.z+3}, () => true); const NB = M.length ? null : 0;
const bones = s.rest.length, nb = bones + 7; const wp = b => { const o = (s.i * nb + b) * 16, r = s.rest[b]; const w = [0,1,2].map(i => M[o+12+i] + M[o+i]*r[0] + M[o+4+i]*r[1] + M[o+8+i]*r[2]); const dx=w[0]-s.x, dz=w[2]-s.z, c=Math.cos(s.yaw), q=Math.sin(s.yaw); return [(dx*c-dz*q)/s.size, (w[1]-s.y)/s.size, (dx*q+dz*c)/s.size].map(v=>+v.toFixed(3)); };
for (const [n,b] of [['ual',4],['fal',5],['hal',6],['uar',7],['far',8],['har',9]]) log.push(n + ' ' + wp(b) + ' rest ' + s.rest[b]);
log.push('goal R ' + [...s.g.slice(12,25)].map(v=>+v.toFixed(3)) + '\nnow R ' + [...s.c.slice(12,25)].map(v=>+v.toFixed(3)) + '\nnow L ' + [...s.c.slice(25,38)].map(v=>+v.toFixed(3)));
log.push(JSON.stringify(s.limb.map(l => [l.l1,l.l2,l.joint,[...l.up].map(v=>+v.toFixed(2)),[...l.low].map(v=>+v.toFixed(2)),l.U,l.E,l.H,l.S])));

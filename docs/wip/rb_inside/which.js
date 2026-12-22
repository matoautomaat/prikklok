const f=g.resto.where('front'); g.set(f.x,f.y,f.z,f.yaw||0); await nap(1600); const inn=g.resto.P.inn, c=g.w.camera; c.updateMatrixWorld(); inn.group.updateWorldMatrix(true,true);
const V=c.position.constructor, out=[]; for (const s of inn.seats) { const v=inn.group.localToWorld(new V(s.x,s.y,s.z)).project(c); if (v.z<1 && Math.abs(v.x-.634)<.22 && Math.abs(v.y+.40)<.2) out.push([s.id,s.x,s.y,s.z,s.yaw,v.x.toFixed(2),v.y.toFixed(2)].join(' ')); }
const p=inn.group.worldToLocal(c.position.clone()); return out.join(' | ')+' cam '+p.toArray().map(q=>q.toFixed(2)).join(' ');

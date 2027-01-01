// Who walks with you has a place at your table in The Dancing Ladle: the princess beside you on the bench or across from you, your animals on a cushion at the open end of the table.
//   const C = createCompany({ X, D })     C.sit(seat, friends)     C.update(dt)     C.cheer()     C.go()     C.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FLOOR, SEATS, TABLES, at } from '../../places/hotpot_plan.js';
import { seatAt } from './things.js';
const { hypot, sign, min } = Math;
export function createCompany({ X }) {
  const { w } = X, guest = () => X.parts?.guest, pack = () => X.pack?.(); let her = null, place = null, spots = [], pads = null, seat = null, t = 0, door = null;
  function cushion() { const l = [0xb5372f, 0x2e7f80].map((c, i) => { const g = new T.CylinderGeometry(.40, .44, .11, 20).translate(0, .055, 0), e = new T.TorusGeometry(.42, .025, 5, 22).rotateX(Math.PI / 2).translate(0, .08, 0), both = [[g, c], [e, 0xd9a24a]].map(([q, k]) => { const o = new T.Color(k), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let j = 0; j < n; j++) o.toArray(a, j * 3); q.setAttribute('color', new T.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; }), m = new T.Mesh(T.mergeGeometries(both), w.look.toon({ kind: 'plain', vertexColors: true, glow: .2 })); m.name = 'hotpot cushion ' + i; m.visible = false; m.receiveShadow = true; w.scene.add(m); return m; }); return l; }
  const C = {
    get her() { return her; }, get spots() { return spots; },
    sit(s, friends) {
      C.go(); seat = s; t = 0; const q = TABLES.find(k => k.id === s.table), e = sign(s.x - at(q.a, q.b)[0]), a = sign(q.a), [dx, dz] = at(q.a - a * 2, q.b - e * .5), taken = [...friends.values()].some(f => f.table === s.table), all = SEATS.filter(k => k.table === s.table && k.id !== s.id).map(seatAt); // beside you first, then across
      door = [dx, dz]; place = taken ? null : all.sort((m, n) => hypot(m.x - s.x, m.z - s.z) - hypot(n.x - s.x, n.z - s.z))[0]; const l = (pack()?.list || []).filter(o => o.B && !o.ridden).slice(0, 2); pads ||= l.length ? cushion() : null;
      spots = l.map((o, i) => { const [x, z] = at(q.a - a * (1.55 + o.b.r * .5), q.b - e * (.05 + i * 1.05)); const m = pads[i], k = min(1.5, Math.max(.7, o.b.r / .42)); m.position.set(x, FLOOR, z); m.scale.set(k, 1, k); m.visible = true; return { id: o.id, x, z }; });
    },
    update(dt) {
      if (!seat) return; t += dt; const g = guest(), P = pack(); if (!her && place && t > 1.2 && g?.ready && g.hold?.(true)) { her = g.figure; her.P?.stay?.(true); her.P?.play?.('sit'); } if (her) { if (g?.figure !== her) her = null; else { const [cx, cz] = [place.x, place.z]; her.place(cx, FLOOR + .03, cz, place.yaw); her.fade?.(1); if (t % 5 < 2.4) her.lookAt?.(seat.x, FLOOR + 1.25, seat.z); else her.lookAt?.(null); } }
      for (const q of spots) { const o = P?.list.find(k => k.id === q.id); if (!o?.B || o.ridden || o.puff) continue; P.stay(q.id); const d = hypot(o.b.x - q.x, o.b.z - q.z); if (d > .3 && (q.late = (q.late || 0) + dt) > 7) { q.late = 0; P.nav.stop(o.b); w.fx?.burst?.('puff', o.b.x, o.b.y + .2, o.b.z, { n: 4, scale: .5 }); P.nav.put(o.b, q.x, FLOOR, q.z, Math.atan2(seat.x - q.x, seat.z - q.z)); w.fx?.burst?.('puff', q.x, FLOOR + .2, q.z, { n: 5, scale: .5 }); } /* left outside behind a wall: here it is */ else if (d > .3) { if (!o.b.going && !o.b.J?.on && !((q.wait = (q.wait || 0) - dt) > 0)) { q.wait = 1.2; P.nav.go(o.b, q.x, q.z, d > 2.5 ? 2.2 : 1.1); } } else P.nav.turn?.(o.b, seat.x, seat.z); }
    },
    cheer() { pack()?.greet?.(); }, go() { if (her) { const g = guest(); her.P?.stay?.(false); her.P?.play?.('idle'); her.lookAt?.(null); if (door && g?.figure === her) { her.place(door[0], FLOOR, door[1], place?.yaw ?? 0); w.fx?.burst?.('puff', door[0], FLOOR + .2, door[1], { n: 5, scale: .5 }); } /* out of the bench, onto the floor */ g?.hold?.(false); } her = place = seat = null; spots = []; if (pads) for (const m of pads) m.visible = false; },
    dispose() { C.go(); if (pads) for (const m of pads) { m.geometry.dispose(); m.removeFromParent(); } },
  }; return C;
}

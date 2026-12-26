// WOLKENTUIN: the way to the demon castle as you see it. Where everything is comes from places/demon.js (C.demon); the pieces are drawn by createKeep({ w, list, lava }).
//   const V = await createWay(X)    V.near  V.update(dt, t)  V.dispose()
// The rings of embers: stand in one for a moment and it throws you in a bow to a court, or back to the gate. One at the gate burns when the great one of that court is beaten
// (store.state.giants, as echo/peak.js); while nobody lives there yet, when you have been there.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createKeep } from '../keep/look.js';
import { createDens } from './dens.js';
import { wayOf } from '../rules/keep_groups.js';
import { loadArt } from '../keep/stones.js';

const { sin, cos, PI, hypot, abs, min, max } = Math, WAIT = 0.55;

export function listOf(D) { // everything to draw, in the words of the pieces: y is the top of what you stand on, the foot of the rest
  const L = [], LOOK = { pier: 'kp_slab', step: 'kp_slab', slab: 'kp_slab', yard: 'kp_slab', court: 'kp_slab', throne: 'kp_slab', walk: 'kp_way', sink: 'kp_sink', glide: 'kp_round', ledge: 'kp_round', stair: 'kp_round', hall: 'kp_round', grate: 'kp_grate', tile: 'kp_tile', log: 'kp_log', belt: 'kp_belt', dial: 'kp_dial', crust: 'kp_crust', coal: 'kp_coal', coalr: 'kp_coalr', arm: 'kp_arm', bar: 'kp_bar', swing: 'kp_bar', hub: 'kp_hub', landing: 'kp_landing', rotor: 'kp_rotor', post: 'kp_post' };
  for (const { what, s } of D.parts) L.push({ look: LOOK[what], what, x: s.x, y: s.y, z: s.z, hx: s.hx, hz: s.hz, r: s.r, h: s.h, yaw: 0, ...(what === 'belt' ? { yaw: -PI / 2, hx: s.hz, hz: s.hx, v: abs(s.conv[0]) } : what === 'log' ? { r: s.hz, s: Object.assign(s, { roll: t => t * .87 % (PI * 2) }) } : s.move || s.blink || s.crumble || s.swivel || s.spin ? { s } : {}) });
  for (const q of L) if (q.what === 'walk') q.free = (x, y, z) => y > .02 && D.parts.some(({ s }) => s.x !== q.x || s.z !== q.z ? s.hx === undefined ? hypot(q.x + x - s.x, q.z + z - s.z) < s.r + .1 : abs(q.x + x - s.x) < s.hx + .1 && abs(q.z + z - s.z) < s.hz + .1 : false); // where a bridge meets the next floor it has no posts and no chain
  const put = (look, x, y, z, o = {}) => L.push({ look, x, y, z, yaw: 0, ...o }), { KEEP, COURTS, YARDS, gate, lift, throne, LAVA } = D;
  put('kp_gate', gate.x, gate.y, gate.z, { yaw: PI / 2 }); put('kp_keep', KEEP.x, KEEP.floor, KEEP.z, { r: KEEP.r, R: KEEP.out, h: KEEP.roof - 1.2 - KEEP.floor }); put('kp_round', KEEP.x, KEEP.floor - .3, KEEP.z, { r: KEEP.out + .5, h: 6 });
  for (const [a, r, h] of [[-19, 2.6, 44], [19.4, 2.2, 34]]) put('kp_tower', KEEP.x + a, LAVA, KEEP.z - 17, { r, h }); put('kp_tower', KEEP.x - 21, LAVA, KEEP.z + 12, { r: 2.8, h: 50 }); put('kp_tower', KEEP.x - 17, LAVA, KEEP.z + 21, { r: 2.2, h: 38 }); put('kp_lift', lift.x, KEEP.floor, lift.z, { r: 1.5, h: 16 });
  { const W = D.wheel, q = D.jet; put('kp_crown', W.x, W.y, W.z, { s: W.arms[0], arm: W.r }); put('kp_pillar', W.x, LAVA, W.z, { r: 1.5, h: W.y - LAVA - 1.3 }); for (const a of [0, 1, 2, 3]) put('kp_posts', W.x + sin(a * PI / 2) * (W.r + 1), [W.y, W.y - .2, W.y, W.y + .2][a], W.z + cos(a * PI / 2) * (W.r + 1), { yaw: a * PI / 2 + PI, w: 2.7 }); // the turning bridge
    for (const h of D.hammers) { put('kp_hammer', h.x, h.y, h.z, { L: h.L, r: h.r, s: { x: h.x, y: h.y, z: h.z, yaw: PI / 2, roll: t => -h.ang(t) } }); put('kp_gallows', h.x, h.y - 7.95, h.z, { h: 7.95, w: 4 }); }
    const g = D.parts.find(q => q.what === 'log').s; for (const a of [-1, 1]) put('kp_bearing', g.x + a * (g.hx + .15), LAVA, g.z, { h: g.y - g.hz - LAVA }); put('kp_round', q.x, q.y0 - .5, q.z, { r: 1.2, h: 1.2 }); put('kp_lift', q.x, q.y0 - .4, q.z, { r: 1.5, h: 6, on: q.on }); } put('kp_throne', throne.x, throne.y, throne.z, { yaw: PI / 2 });
  for (const q of COURTS) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = q.x + a * 11.6, z = q.z + b * 11.6; if (a > 0 && b > 0) continue; /* there is a ring */ put(q.n % 2 ? 'kp_brazier' : 'kp_candles', x, q.y, z, { r: .7 }); }
  for (const y of YARDS) { put('kp_candles', y.x + y.half - .7, y.y, y.z - y.half + .7, { r: .6 }); if (y.role !== 'crowd') put('kp_brazier', y.x + y.half - .7, y.y, y.z + y.half - .7); }
  for (const y of YARDS) { const { door, perch } = wayOf(y), far = y.half + 1.25; if (door) put('kp_den', y.x + door[0] * far, y.y, y.z + door[1] * far, { yaw: Math.atan2(-door[0], -door[1]) }); if (perch) put('kp_perch', y.x + perch[0] * (y.half + 4.6), y.y, y.z + perch[1] * (y.half + 4.6), { yaw: Math.atan2(-perch[0], -perch[1]) }); } // where they come from (rules/keep_groups.js)
  const g = COURTS[2]; for (const a of [-1, 1]) for (const b of [-1, 1]) put('kp_chain', g.x + a * 12, g.y, g.z + b * 12, { to: [g.x + a * 5, g.y + 26, g.z + b * 5] });
  const S = 21; for (let i = 0; i < 34; i++) { const a = i * 2.39996, k = (i * 37 % S) / S, x = D.LAKE.x + cos(a) * D.LAKE.hx * (.93 + .12 * k), z = D.LAKE.z + sin(a) * D.LAKE.hz * (.93 + .12 * k); if (x < -76 && !YARDS.some(q => hypot(q.x - x, q.z - z) < q.half + 8)) put('kp_spike', x, LAVA - .5, z, { r: 3 + 4 * k, h: 7 + 15 * (1 - k) }); }
  for (const r of D.rings) put('kp_ring', r.x, r.y, r.z, { r: 1.2, ring: r });
  return L;
}

// only with the painted pack: things that stand beside the way, out of reach; and the two spouts on the front of the keep, where lava falls from
// Everything is measured from the yards and courts, so it goes along when they move; and it stands AWAY metres from every floor, so it never comes between you and the lens.
const AWAY = 8;
export function extras(D) {
  const L = [], put = (look, x, y, z, o = {}) => L.push({ look, x, y, z, yaw: 0, ...o }), free = (x, z, r) => D.parts.every(({ s }) => s.r !== undefined && s.hx === undefined ? hypot(x - s.x, z - s.z) > s.r + r : abs(x - s.x) > s.hx + r || abs(z - s.z) > s.hz + r) && hypot(x - D.KEEP.x, z - D.KEEP.z) > 27;
  const on = (look, x, y, z, yaw, r) => { if (!free(x, z, r + 3)) return; put('dk_pillar', x, y, z, { r, h: y - D.LAVA + .6 }); put(look, x, y, z, { yaw }); }, [k] = D.COURTS;
  { const x = k.x - 17.2, z = k.z + 7.5; put('dk_bell', x, k.y - .4, z, { yaw: PI / 2 }); for (const [a, b] of [[0, 0], [1.4, 2.4], [-1.2, -2.2]]) put('kp_spike', x + a, D.LAVA - 4.6 + a * .3, z + b, { r: 3, h: 8 }); }
  D.YARDS.slice(0, 2).forEach(y => { for (const s of [-1, 1]) on('dk_lord', y.x, y.y + .6, y.z + s * (y.half + AWAY), s < 0 ? 0 : PI, 1.5); }); // four hooded lords look at who walks to the first court
  for (const q of D.COURTS.slice(0, 2)) for (const s of [-1, 1]) on('dk_banner', q.x - 8, q.y + .4, q.z + s * (q.half + AWAY), s < 0 ? 0 : PI, .9);
  const z = k.z - k.half - 11; if (free(k.x, z, 4)) put('dk_wall', k.x, D.LAVA, z, { n: 4 });
  return L;
}
const spouts = D => [-1, 1].map(s => { const a = s * 27 * PI / 180, { KEEP } = D; return { x: KEEP.x + cos(a) * 20.5, z: KEEP.z + sin(a) * 20.5, y: KEEP.floor + 4.7, foot: D.LAVA, a, wide: .85 }; });

export async function createWay(X) {
  const art = await loadArt(X.w), { C, w, p, me, t, save, ui, store } = X, D = C.demon, ids = D.COURTS.map(q => q.id), told = k => save.told('dc.' + k), tell = k => save.tell('dc.' + k);
  const lives = id => C.guards.some(g => g.id === id), open = n => !n || (lives(ids[n - 1]) ? store?.state?.giants?.[ids[n - 1]]?.n > 0 : told('b' + n));
  const play = (n, o) => (X.sound?.has?.(n) ? X.sound.play(n, o) : X.audio?.play?.(n, o));
  const all = listOf(D), rings = all.filter(q => q.look === 'kp_ring'), K = createKeep({ w, art, falls: art ? spouts(D) : [], list: all.filter(q => q.look !== 'kp_ring').concat(art ? extras(D) : []), lava: [{ x: D.LAKE.x, y: D.LAVA, z: D.LAKE.z, hx: D.LAKE.hx, hz: D.LAKE.hz }] });
  const far = me.x > -44; let rise = far ? 0 : 1, still = 0, from = null, inside = null, close = null, gate = far ? 0 : 1, hot = false; K.root.position.y = far ? -26 : 0; if (!far) { K.build(); K.gate(1); } /* you are there already: the bars are up, or they would stay down behind you */ // it comes up out of the haze while you walk to it

  // ---- the rings: one shape for all of them
  const geo = new THREE.TorusGeometry(1.15, .1, 5, 24).rotateX(PI / 2), mat = w.look.toon({ kind: 'plain', color: '#FF9A3C', glow: .95 }), fire = new THREE.InstancedMesh(geo, mat, rings.length * 3), m4 = new THREE.Matrix4(); fire.frustumCulled = false; fire.name = 'dc_rings'; K.root.add(fire);
  function burn(now) { let n = 0; for (const { ring: r } of rings) { if (!open(r.open) || hypot(r.x - me.x, r.z - me.z) > 80) continue; for (let i = 0; i < 3; i++) { const k = (now * .45 + i / 3) % 1, s = 1 - .45 * k; fire.setMatrixAt(n++, m4.makeScale(s, 1 - k * .8, s).setPosition(r.x, r.y + .08 + (i ? k * 1.5 : 0), r.z)); } } fire.count = n; fire.visible = n > 0; fire.instanceMatrix.needsUpdate = true; }

  function step(dt) {
    if (X.war?.() || !p.ground) { still = 0; return; }
    const q = D.COURTS.find(c => abs(p.x - c.x) < c.half && abs(p.z - c.z) < c.half && abs(p.y - c.y) < 1);
    if (q && q !== from) { from = q; const n = q.n; if (n < 4 && !lives(q.id) && !told('b' + n)) { tell('b' + n); ui.say(t('dc.short'), { icon: 'lantern', ms: 4200 }); play('fanfare', { vol: .5 }); } } else if (!q) from = null;
    const r = rings.find(o => open(o.ring.open) && hypot(p.x - o.x, p.z - o.z) < .95 && abs(p.y - o.y) < .6)?.ring; still = r ? still + dt : 0;
    if (r && still > WAIT) { still = 0; const l = hypot(r.to.x - p.x, r.to.z - p.z); D.throwTo(p, r.to, min(3.4, 1.5 + l / 75), D.arc(p, r.to, l)); play('lift'); w.fx.burst?.('stars', r.x, r.y + .3, r.z); X.input?.tick?.(20); }
  }
  // the island behind you is the heaviest thing in the picture. 1: far off in the red haze its trees, houses and people are not drawn, only the turtle; 2: from inside the keep (doors to the north and the south) you never see it
  // By layers, so nobody else's `visible` is touched. Only what was drawn is taken, and exactly that is given back (look.js uses the same for what is still being painted). Looked at again now and then: parts of the island may still come in
  const OVER = /^(herd|veil|folk|gong|cannon|boat|lt_jetty)$/, taken = new Map(), take = q => { if (q.layers.mask) { taken.set(q, q.layers.mask); q.layers.mask = 0; } }; let away = 0, again = 0;
  function hush(k, dt = 0) {
    again -= dt; if (k === away && !(k && again < 0)) return; away = k; again = 1.5; if (!k) { for (const [q, m] of taken) q.layers.mask = m; taken.clear(); }
    for (const g of w.scene.children) for (const o of [g, ...g.children]) if (o.isGroup && (o.name === 'nature' || o.name === 'turtle')) o.visible = o.name === 'nature' ? !k : k < 2; else if (k && OVER.test(o.name)) o.traverse(take);
  }
  const dens = createDens({ w, K, list: all.filter(q => q.look === 'kp_den') });
  let told_ = false; function lava() { const q = p.breeze; if (q?.bow && q.lava && !hot) { play('steam'); w.fx.burst?.('stars', q.x0, D.LAVA + .4, q.z0); w.fx.burst?.('steam', q.x0, D.LAVA + .4, q.z0); X.input?.tick?.(30); if (!told_ && !told('lava')) { tell('lava'); ui.say(t('dc.lava'), { icon: 'lantern', ms: 3000 }); } told_ = true; } hot = !!(q?.bow && q.lava); }

  return {
    near: null, K, rings, open,
    update(dt, now) {
      const on = me.x < 14 && me.y < 60 || me.x < -40; K.root.visible = on && K.ready; if (!on) return; if (!K.ready && me.x < -40) K.build(); /* you are at the gate already: all at once, you never walk on what you cannot see */ if (K.ready && rise < 1) { rise = min(1, rise + dt / 2.4); K.root.position.y = -26 * (1 - rise) ** 2; }
      const small = me.x < -44; if (K.ready && small !== close) { close = small; for (const o of K.root.children) if (/^keep-(move|belt)|^dc_rings/.test(o.name)) o.layers.mask = small ? 1 : 0; } // from the lawn nobody sees the small things that move
      const d = hypot(me.x - D.gate.x, me.z - D.gate.z); if (gate < 1 && d < 13) { gate = min(1, gate + dt / 1.4); K.gate(gate); }
      const { KEEP } = D, deep = hypot(me.x - KEEP.x, me.z - KEEP.z) < KEEP.r + .3 && me.y > KEEP.floor - 1 && me.y < KEEP.roof - 2; if (deep !== inside) { inside = deep; K.inside(deep); }
      hush(deep ? 2 : me.x < -103 || away && me.x < -98 ? 1 : 0, dt);
      K.update(dt, now, me, 1); dens.update(dt); burn(now); step(dt); lava();
    },
    dispose() { hush(0); fire.dispose(); geo.dispose(); dens.dispose(); K.dispose(); },
  };
}

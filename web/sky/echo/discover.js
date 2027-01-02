// WOLKENTUIN: the things to discover come to life (docs/echo-isles/DISCOVER.md). A land lays them down with places/discover.js; here they get their
// picture, near, light and far, their one button and what the service keeps of them. Nothing is fetched before you come near one of its kind.
//   createDiscover(X) -> { near, busy, view, update(dt, eye, night), pose(at, x), hands(r), stop(), dispose(), list }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { coarse } from './cells.js';
import { sight } from './wild.js';
import { LIFE } from './discover/life.js';
import { STORY, WORDS } from './discover/words.js';

const FETCH = 210, SIT = .42, REACH = { bench: 3, nest: 3, flock: 7, cave: 8, wreck: 8, harp: 4, ruin: 7, spring: 5, gate: 5, tree: 8, den: 9, shrine: 7, park: 8 }, HIGH = { bench: 1.4, nest: .5, flock: 1, cave: 3, wreck: 4.5, harp: 2.6, ruin: 2, spring: 1, gate: 2.4, tree: 8, den: 3, shrine: 2, park: 2 };
const { sin, cos, hypot, min, max, abs, atan2 } = Math, wrap = a => atan2(sin(a), cos(a)), soft = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };

export async function createDiscover({ w, C, me, p, X, cam, fx, audio, ui, t, store, save, input }) {
  if (!C.discover?.length) return null;
  t.add(Object.fromEntries(Object.entries(WORDS).map(([k, v]) => ['ds.' + k, v])));
  const alone = () => {}; // gather.js leaves a piece with its own onBeforeRender by itself: a batch that is made anew is away for a moment, and with it the crown of the tree
  const ready = g => !g || g.children.every(m => m.layers.mask); // look.js keeps a new part unseen until the graphics card has it: the next form comes only when all of it is there, never a tree without its crown
  const low = w.tier === 'low', NEAR = low ? 8 : w.tier === 'high' ? 34 : 26, LIGHT = low ? 26 : 70, FAR = o => (low ? 28 + REACH[o.kind] * o.size * 7 : 260), /* low: the far one is as fine as the light one and a single drawing; what is small is not drawn where it would be a few dots */ seen = sight(w), packs = new Map(), stones = new Map(), farMats = new Map(), own = [], joined = [], list = [];
  let T = 0, near = null, tick = 0, closed = false, seat = null, pull = 0, making = false, boards = null;

  // ---------------------------------------------------------------- what the lives may use
  const at = (o, x, y, z) => { const c = cos(o.yaw), s = sin(o.yaw), k = o.size; return [o.x + (x * c + z * s) * k, o.y + y * k, o.z + (z * c - x * s) * k]; };
  const local = o => { const c = cos(o.yaw), s = sin(o.yaw), dx = me.x - o.x, dz = me.z - o.z; return [(dx * c - dz * s) / o.size, (me.y - o.y) / o.size, (dx * s + dz * c) / o.size]; };
  const flat = (o, x, z) => { const l = local(o); return hypot(l[0] - x, l[2] - z); };
  const stoneOf = (m, hue) => { const k = m.uuid + hue; if (!stones.has(k)) { const c = m.clone(); c.color.setRGB(...hue); stones.set(k, c); } return stones.get(k); };
  const farOf = hue => { const k = hue.join(); if (!farMats.has(k)) { const c = w.look.toon({ vertexColors: true, kind: 'plain' }).clone(); c.color.setRGB(...hue.map(v => 1 + (v - 1) * .6)); farMats.set(k, c); } return farMats.get(k); };
  function dress(o, g, shade) { // the stone in the colour of the land; its lights are its own
    for (const m of g.children) { if (!m.isMesh) continue; if (m.name === 'stone') m.material = stoneOf(m.material, o.hue); else if (m.name === 'leaves' && o.leaf) { const c = m.geometry.attributes.color, q = new THREE.BufferAttribute(new Float32Array(c.count * 3), 3); for (let i = 0; i < c.count; i++) q.setXYZ(i, c.getX(i) * o.leaf[0], c.getY(i) * o.leaf[1], c.getZ(i) * o.leaf[2]); m.geometry = m.geometry.clone().setAttribute('color', q); joined.push(m.geometry); } /* a park; in the colours and not in the paint: that would forget how leaves turn to the lens */ else if (m.name === 'glow' || m.name === 'crystal') { o.lit[m.name] ||= m.material.clone(); m.material = o.lit[m.name]; } if (!shade) m.castShadow = false; else if (m.name === 'glow') m.castShadow = false; } return g;
  }
  const hang = (o, g) => { g.traverse(m => { if (m.isMesh) m.onBeforeRender = alone; }); g.traverse(m => { m.updateMatrix(); m.matrixAutoUpdate = false; }); w.scene.add(g); g.updateMatrixWorld(true); o.all.push(g); return g; };
  const place = (m, o, x, y, z, yaw = 0) => { m.position.set(...at(o, x, y, z)); m.rotation.y = o.yaw + yaw; m.scale.setScalar(o.size); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true); return m; };
  const H = {
    low, me, look: w.look, at, local, flat, place, seen: o => o.seen,
    ground(x, z, y = 0) { if (C.ground) return C.ground(x, z); const f = floorAt(C, x, z, y + 1.2); return f > y - 6 ? f : y; }, /* a land without C.ground: what you would stand on there */ eye: () => w.camera.position, speed: () => hypot(p.vx || 0, p.vz || 0), air: () => !p.ground, ready: () => store.state.started !== undefined && store.state.rev > 0,
    had: o => !!store.state.discovered?.includes(o.id), fade: (o, r) => max(0, 1 - o.d / r), play: (n, q) => audio?.play?.(n, q), note: (o, n, vol, on) => audio?.play?.('note', { n, on, vol: vol * max(0, 1 - o.d / 30) }),
    fx: (k, [x, y, z], q) => fx?.burst?.(k, x, y, z, q), tick: n => input?.tick?.(n), hero: null,
    mesh(m, o) { m.name = 'discover-' + o.kind; w.scene.add(m); own.push(m); o.all.push(m); m.castShadow = false; return m; },
    glow(o, k, v) { const m = o.lit[k]; if (m) m.glow = v; },
    make(o, name, x, y, z, yaw = 0, k = 1, flip = 1) { const g = dress(o, w.pieces.make(low ? name + '_lo' : name), !low); place(g, o, x, y, z, yaw); g.scale.set(o.size * k * flip, o.size * k, o.size * k); if (flip < 0) for (const m of g.children) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; } g.userData = { x: g.position.x, y: g.position.y }; g.visible = false; return hang(o, g); },
    // a few flat things in one drawing: l = [[name, x, y, size], ...]
    join(o, l, x, y, z) {
      const g = dress(o, w.pieces.make(l[0][0]), false), pos = [], nor = [], uvs = [], col = [], idx = []; let mat = null, n = 0; for (const [name, dx, dy, k] of l) for (const m of w.pieces.make(name).children) { const a = m.geometry.attributes, c = a.position.count; mat = m; for (let i = 0; i < c; i++) { pos.push(a.position.getX(i) * k + dx, a.position.getY(i) * k + dy, a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); if (a.uv) uvs.push(a.uv.getX(i), a.uv.getY(i)); if (a.color) col.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } const ix = m.geometry.index; for (let i = 0; i < (ix ? ix.count : c); i++) idx.push((ix ? ix.getX(i) : i) + n); n += c; }
      const b = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['color', col, 3]]) if (v.length) b.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); b.setIndex(idx); const q = new THREE.Mesh(b, g.children[0].material); q.name = mat.name; joined.push(b); const G = new THREE.Group(); G.add(q); place(G, o, x, y, z); G.userData = { x: G.position.x, y: G.position.y }; G.visible = false; return hang(o, G);
    },
    // the same thing a few times in one drawing for every material
    many(o, name, n, shade) { const g = dress(o, w.pieces.make(low ? name + '_lo' : name), shade), l = g.children.filter(m => m.isMesh).map(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, n); q.castShadow = shade && m.castShadow && !low; q.receiveShadow = true; q.frustumCulled = false; q.visible = false; q.name = 'discover-' + name; w.scene.add(q); o.all.push(q); o.many.push(q); return q; }); return { each: f => l.forEach(f), done: () => { for (const q of l) q.instanceMatrix.needsUpdate = true; }, show: v => { for (const q of l) q.visible = v && o.seen; } }; },
    nearest(o, l, r) { let b = null, e = r; for (const q of l) { const d = flat(o, q.x, q.z); if (d < e) { e = d; b = q; } } return b; },
    // may the button be here? x, y, z: what you look at; tall: how much higher or lower you may stand
    spot(o, x, y, z, r, q, tall = 2.2) { const d = flat(o, x, z); if (d > r || abs(local(o)[1] - y + .6) > tall) return null; const a = at(o, x, y, z); return { d: d * .8, x: a[0], y: a[1], z: a[2], icon: q.icon, label: t('ds.' + q.label), name: q.name ? t('ds.' + q.name) : undefined, id: o.id + '.' + (q.id ?? q.label), use: q.use }; },
    say: (k, icon, ms = 3400) => ui.say(t('ds.' + k), { icon, ms }), once(o, k, icon) { if (!calm() || save?.told?.('ds.' + k)) return; save?.tell?.('ds.' + k); H.say(k, icon); },
    tale(o, k) { const l = STORY[k]; let n = 0; for (const c of o.id) n += c.charCodeAt(0); return t.of(l[(n + (o.read = (o.read ?? -1) + 1)) % l.length]); }, story: (o, k) => { audio?.play?.('pick'); ui.say(H.tale(o, k), { icon: 'book', ms: 6500 }); },
    // the service keeps it, once; the story comes at once, the gift behind it
    async keep(o, tale, answer, line) {
      const again = H.had(o); if (tale) H.story(o, tale); else if (line) H.say(line, 'star', 3600); if (again || o.asked) return; o.asked = true; audio?.play?.('find'); X.react?.('wow');
      try { const r = await store.do('discover', { id: o.id, ...(answer ? { answer } : {}) }); if (closed || r.again || !r.got) return; const g = r.got, sum = q => Object.values(q || {}).reduce((a, b) => a + b, 0), l = [['crystals', g.crystals], ['dumplings', g.dumplings], ['stones', sum(g.stones)]].filter(q => q[1] > 0).map(([k, n]) => t('ds.' + (n === 1 && k === 'stones' ? 'stone' : k), { n })); if (l.length) later.push({ t: tale ? 5.2 : 0, w: t('ds.got', { w: l.join(' + ') }) }); }
      catch { o.asked = false; } // without a line the store keeps it and sends it later; refused: it may be asked again
    },
    kit: { w, me, p, X, cam, audio, ui, t, store, save, input }, boards: b => { boards = b; }, held: o => seat?.o === o && !seat.out, up: o => { if (seat?.o === o) seat.out = true; }, // the tables of a park (tables/park.js)
    sits: o => seat?.o === o && !seat.out && seat.u > .9,
    sit(o, s) { const [x, y, z] = at(o, s.x, s.y, s.z); seat = { o, x, top: y, z, yaw: o.yaw + s.yaw, view: s.view, u: 0, out: false, hold: !!s.hold }; p.vx = p.vz = 0; pull = 0; cam?.glide?.(1.4); if (cam) { cam.yaw = seat.yaw + (s.turn ?? 0); cam.pitch = s.pitch ?? .16; } },
  };

  // ---------------------------------------------------------------- putting them there
  for (const q of C.discover) { const o = Object.assign(q, { d: 1e9, all: [], many: [], lit: {}, show: '', seen: false, made: false }); o.life = LIFE[o.kind](o, H); list.push(o); }
  const pack = k => { if (!packs.has(k)) packs.set(k, Promise.resolve(k === 'park' && w.pieces.isles?.()) /* its leaves are on that sheet, and Disney Park does not bring it */.then(() => w.pieces.add(`./assets/discover/${k}.pack`, {}, false)).then(() => true, () => { packs.delete(k); return false; })); return packs.get(k); };
  async function make(o) {
    making = true; try {
      if (o.kind !== 'flock') { if (!await pack(o.kind) || closed) { o.wait = T + 8; return; }
        for (const [k, name] of [['hi', 'd_' + o.kind], ['lo', `d_${o.kind}_lo`], ['far', `d_${o.kind}_far`]]) { const g = w.pieces.make(name); if (k === 'far') for (const m of g.children) { m.material = farOf(o.hue); m.castShadow = false; const a = m.geometry, i = a?.index; if (C.crag && w.tier !== 'high' && i?.count > 3000) { const b = new THREE.BufferGeometry(); for (const n in a.attributes) b.setAttribute(n, a.attributes[n]); b.setIndex(coarse(a.attributes.position.array, i.array, 0.9)); b.boundingSphere = a.boundingSphere; b.boundingBox = a.boundingBox; m.geometry = b; joined.push(b); } /* a cave from 70 m: a wider net is enough */ } else dress(o, g, k === 'hi' && !low); g.position.set(o.x, o.y, o.z); g.rotation.y = o.yaw; g.scale.setScalar(o.size); g.visible = false; o[k] = hang(o, g); } }
      o.life.build?.(); o.made = true;
    } catch (e) { console.warn('sky: discover ' + o.kind, e?.message); o.wait = 1e9; } finally { making = false; }
  }
  // a line that comes by itself waits until a fight or a film is over: under it nobody would see it
  const later = [], calm = () => !['is-quiet', 'rt-film'].some(k => ui.root?.classList.contains(k)) && (ui.root?.dataset.view ?? 'play') === 'play';
  const free = () => p.ground && !(p.dead > 0) && !p.rail && !p.vine;

  return {
    list, get boards() { return boards; }, get near() { return near; }, get busy() { return !!seat; }, get view() { return seat && !seat.out ? seat.view : null; }, get seat() { return seat; }, stop() { if (seat) seat.out = true; },
    update(dt, camera, night = 0) {
      T += dt; for (const q of later) q.t -= dt; if (later[0]?.t <= 0 && calm()) ui.say(later.shift().w, { icon: 'star', ms: 3200 }); if (seat && !seat.out && hypot(p.x - seat.x, p.z - seat.z) > 5) { seat = null; X.anim = null; X.face = undefined; } /* carried away while you sat */ const e = camera.position; let next = null;
      for (const o of list) {
        o.d = hypot(o.x - me.x, o.z - me.z); const r = hypot(o.x - e.x, o.z - e.z), k = o.size; if (!o.made) { if (r < FETCH && !(o.wait > T) && (!next || r < next.r)) next = { o, r }; continue; }
        o.seen = r < REACH[o.kind] * k + 4 || seen(o.x, o.y + HIGH[o.kind] * k, o.z, REACH[o.kind] * k * 1.25); const g = REACH[o.kind] * k * .5, s = r < NEAR + g + (o.show === 'hi' ? 2 : 0) ? 'hi' : r < LIGHT + g + (o.show === 'lo' ? 3 : 0) ? 'lo' : r < FAR(o) + (o.show ? 3 : 0) ? 'far' : ''; o.show = s;
        if (o.hi) { if (!s || !o[o.on] || ready(o[s])) o.on = s; for (const k of ['hi', 'lo', 'far']) if (o[k]) o[k].visible = false; if (o[o.on]) o[o.on].visible = o.seen; } o.life.update(dt, o.d, night);
      }
      if (next && !making && (T > 5 || next.r < 30)) make(next.o); // the start of the land goes first
      if (seat) { seat.u = max(0, min(1, seat.u + (seat.out ? -dt * 2.2 : dt * 1.7))); if (seat.out && seat.u <= 0) { seat = null; X.anim = null; X.face = undefined; } }
      if ((tick -= dt) > 0) return; tick = .1; near = null; if (seat) { near = seat.out || seat.hold ? null : { id: 'up', d: 0, x: seat.x, y: seat.top, z: seat.z, at: null, icon: 'hand', label: t('ds.up'), use: () => { if (seat) seat.out = true; } }; return; }
      if (free()) for (const o of list) if (o.made && o.d < REACH[o.kind] * o.size + 5) { const q = o.life.offer(); if (q && (!near || q.d < near.d)) near = q; }
    },
    pose(q, x) { if (!seat) return; const s = seat, k = soft(s.u); q.x += (s.x - q.x) * k; q.z += (s.z - q.z) * k; q.y += (s.top - SIT - q.y) * k; q.yaw += wrap(s.yaw - q.yaw) * min(1, k * 1.6); q.vx = q.vz = q.vy = 0; Object.assign(x, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, anim: k > .3 ? 'sit' : null, face: k > .5 ? 'happy' : undefined }); },
    hands(r) { if (seat?.hold) return; pull = hypot(r.x, r.z) > .45 ? pull + 1 / 60 : 0; if (seat && seat.u > .9 && (pull > .18 || r.jump)) { seat.out = true; pull = 0; } },
    dispose() { closed = true; for (const o of list) { o.life.dispose?.(); for (const g of o.all) g.removeFromParent(); for (const m of o.many) m.dispose?.(); for (const k in o.lit) o.lit[k].dispose(); Object.assign(o, { hi: null, lo: null, far: null }); } for (const m of own) { m.geometry.dispose(); m.material.map?.dispose?.(); m.material.dispose?.(); m.dispose?.(); } for (const m of [...joined, ...stones.values(), ...farMats.values()]) m.dispose(); },
  };
}

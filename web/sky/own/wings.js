// ECHO ISLES, the trophy wings (echo/rules/wear.js says who has them): a teal sail with copper ribs, and a broad amber fan with a bell at each tip.
// They open only when you stand still for a moment on safe ground, and fold away as soon as you move, fight, glide or stand under something low. Only to look at: nothing of the game knows of them.
//   const W = createWings({ w, C, me, quiet, store, save, ui, lang })     quiet(): may yours be open now (no fight, no ride, not indoors)?
//   W.update(dt)  every picture: everybody in w.people.list with look.wings     W.show(c, dt)  open at once, for the book     W.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { WINGS, cleanWings } from '../echo/rules/wear.js';

export const WAIT = 1.5, FREE = 3.1, FAR = 32; // seconds still; so much air above your feet; further away nobody sees them
const { sin, cos, PI, min, max, hypot, abs } = Math, soft = u => u * u * (3 - 2 * u), AT = [0.075, 1.13, -0.135]; // where one wing begins, on somebody who stands at 0
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// may somebody have them open here? C: the land (near(x, z) gives what stands there). p: his feet
export function roomAt(C, x, y, z) {
  for (const s of C?.near?.(x, z) || []) { if (s.gone) continue; const top = s.cy, foot = top - (s.h || 0); if (!(top > y + 0.7) || foot > y + FREE) continue;
    if (s.kind === 'land') { if (foot > y + 0.7 && s.sd(x, z) < 0) return false; continue; } // an island that hangs low over you; the hill beside you is no wall
    const dx = abs(x - s.cx), dz = abs(z - s.cz), wide = foot < y + 1.9 ? 0.7 : 0.3; if (s.kind === 'cyl' ? hypot(dx, dz) < s.r + wide : dx < s.hx + wide && dz < s.hz + wide) return false; }
  return true;
}
// -> { ok, t }: how long it has been good. One of these for each figure
export function still(S, x, y, z, dt, may) { const v = dt > 0 && S.x != null ? hypot(x - S.x, y - S.y, z - S.z) / dt : 0; S.x = x; S.y = y; S.z = z; S.t = may && v < 0.25 ? S.t + dt : 0; return S.t >= WAIT; }

function maker() { // one side, seen from behind to the right (x > 0); the other side is its mirror
  const P = [], K = [], I = [], put = (v, c) => { P.push(...v); K.push(...c); return P.length / 3 - 1; };
  return { P, K, I, put, tri: (...l) => I.push(...l), rib(l, r, c, c2 = c) { // a thin stick along points, four sides
    let was = null; l.forEach((q, i) => { const a = l[max(0, i - 1)], b = l[min(l.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = hypot(dx, dy) || 1, k = r * (1 - 0.6 * i / (l.length - 1)), col = mix(c, c2, i / (l.length - 1)), ring = [[-dy / n * k, dx / n * k, 0], [0, 0, k], [dy / n * k, -dx / n * k, 0], [0, 0, -k]].map(o => put([q[0] + o[0], q[1] + o[1], q[2] + o[2]], col)); if (was) for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; I.push(was[j], was[m], ring[j], was[m], ring[m], ring[j]); } was = ring; }); } };
}
const spoke = (a, l, bow, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, r = l * u; return [cos(a) * r - sin(a) * bow * sin(u * PI) * l, sin(a) * r + cos(a) * bow * sin(u * PI) * l, -0.10 * u - 0.16 * u * u]; }); // from the shoulder outwards, and a little back
function sail() { // four ribs, cloth between them that hangs in a bow at its edge
  const m = maker(), teal = rgb('#1f7f80'), light = rgb('#7fd0c4'), deep = rgb('#0f4a55'), copper = rgb('#b8693a'), shine = rgb('#e8a76c'), R = [[1.12, 1.02, 0.10], [0.62, 1.22, 0.09], [0.10, 1.12, 0.05], [-0.48, 0.86, -0.02]].map(q => spoke(...q)), N = 7, ACROSS = 6;
  for (let k = 0; k < 3; k++) { const a = R[k], b = R[k + 1], rows = []; for (let i = 0; i <= N; i++) { const u = i / N, row = []; for (let j = 0; j <= ACROSS; j++) { const v = j / ACROSS, sag = 1 - 0.20 * sin(v * PI) * u * u, c = mix(mix(deep, teal, min(1, u * 1.8)), light, max(0, u - 0.55) * 1.5 * (0.6 + 0.4 * sin(v * PI))); row.push(m.put([0, 1, 2].map(d => (a[i][d] + (b[i][d] - a[i][d]) * v) * (d < 2 ? sag : 1) + (d === 2 ? -0.05 * sin(v * PI) * u : 0)), c)); } rows.push(row); } for (let i = 0; i < N; i++) for (let j = 0; j < ACROSS; j++) m.tri(rows[i][j], rows[i + 1][j], rows[i][j + 1], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]); }
  for (const l of R) m.rib(l, 0.021, copper, shine); m.rib(R.map(l => l[4]), 0.009, copper); return m;
}
function fan() { // seven broad blades one over the other, a dark rim, and a small bell at the outer tip
  const m = maker(), amber = rgb('#d98a1f'), light = rgb('#ffd98a'), deep = rgb('#7a3c12'), gold = rgb('#e9c46a'), N = 7;
  for (let k = 0; k < 7; k++) { const a = 1.28 - k * 0.32, l = 1.18 - abs(k - 2.2) * 0.075, s = spoke(a, l, 0.03, N), lift = 0.012 * (k % 2 ? 1 : -1), L = [], O = []; for (let i = 0; i <= N; i++) { const u = i / N, w = 0.035 + 0.185 * sin(min(1, u * 1.12) * PI * 0.62) * (u > 0.86 ? Math.sqrt(max(0, 1 - ((u - 0.86) / 0.14) ** 2)) * 0.85 + 0.15 : 1), nx = -sin(a), ny = cos(a), q = s[i], c = mix(mix(deep, amber, min(1, u * 1.7)), light, max(0, u - 0.6) * 1.6); L.push([-1, 0, 1].map(d => m.put([q[0] + nx * w * d, q[1] + ny * w * d, q[2] + lift + (d ? -0.018 : 0)], d ? mix(c, deep, 0.42) : c))); }
    for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) m.tri(L[i][j], L[i + 1][j], L[i][j + 1], L[i][j + 1], L[i + 1][j], L[i + 1][j + 1]); m.rib(s, 0.011, deep, gold); }
  const tip = spoke(1.28 - 2 * 0.32, 1.18, 0.03, N)[N], c = [tip[0], tip[1] - 0.10, tip[2]], G = [[0.0, 0.055], [0.030, 0.045], [0.040, 0.012], [0.050, -0.030], [0.064, -0.050]], SIDES = 9; m.rib([tip, [c[0], c[1] + 0.05, c[2]]], 0.007, deep); let was = null; for (const [r, y] of G) { const ring = Array.from({ length: SIDES }, (_, i) => m.put([c[0] + cos(i / SIDES * 2 * PI) * r, c[1] + y, c[2] + sin(i / SIDES * 2 * PI) * r], y < -0.04 ? deep : gold)); if (was) for (let i = 0; i < SIDES; i++) { const j = (i + 1) % SIDES; m.tri(was[i], was[j], ring[i], was[j], ring[j], ring[i]); } was = ring; }
  m.rib([[c[0], c[1] - 0.03, c[2]], [c[0], c[1] - 0.085, c[2]]], 0.014, gold, deep); return m;
}
export const SHAPES = { sail, fan }; const LIGHT = { sail: 0.36, fan: 0.85 }; // amber in the shade turns brown, teal does not
export function geometry(id) { // left and right are two meshes, because they fold each their own way
  const m = SHAPES[id](), side = s => { const g = new THREE.BufferGeometry(), P = m.P.slice(), I = m.I.slice(); if (s < 0) { for (let i = 0; i < P.length; i += 3) P[i] = -P[i]; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(m.K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  return [side(-1), side(1)];
}

export function createWings({ w, C, me, quiet = () => true, store = null, save = null, ui = null, lang = 'en' }) {
  const shapes = {}, all = new Map(), zh = lang === 'zh' ? 1 : 0; const mats = {}; let had = null, t = 0;
  const shape = id => shapes[id] ||= geometry(id);
  function make(c, id) { const mat = mats[id] ||= w.look.toon({ kind: 'cloth', vertexColors: true, side: THREE.DoubleSide, glow: LIGHT[id], rim: 0.35 }) /* light comes through the cloth: you mostly see the side away from the sun */; const group = new THREE.Group(); group.name = 'trophy_wings'; for (const g of shape(id)) { const q = new THREE.Mesh(g, mat); q.frustumCulled = false; q.castShadow = false; q.receiveShadow = false; group.add(q); } group.visible = false; return { id, group, k: 0, t: 0, x: null, y: 0, z: 0, model: null }; }
  function drop(c) { const S = all.get(c); if (!S) return; S.group.removeFromParent(); all.delete(c); }
  function draw(c, S, dt, open) { // k: 0 folded .. 1 open. Opening takes its time, folding is quick
    S.k = open ? min(1, S.k + dt / 0.75) : max(0, S.k - dt / 0.22); const on = S.k > 0; if (!on) { S.group.visible = false; return; }
    if (S.model !== c.model || !S.group.parent) { S.model = c.model; const b = c.bones?.chest; if (!b) return; const r = c.skeleton.boneInverses[c.skeleton.bones.indexOf(b)]; S.group.position.set(r.elements[12], r.elements[13], r.elements[14]); b.add(S.group); w.look.meet?.(); }
    S.group.visible = true; const k = soft(S.k), breath = sin(t * 1.5 + (c.seed || 0)) * 0.035 * k; S.group.children.forEach((q, i) => { const s = i ? 1 : -1; q.position.set(s * AT[0], AT[1], AT[2]); q.rotation.set(0, s * ((1 - k) * 1.35 + 0.16 + breath), s * ((1 - k) * -0.55 + breath * 0.5)); q.scale.setScalar(0.12 + 0.62 * k); });
  }
  function each(dt, only) {
    const l = w.people.list.values?.() || w.people.list; for (const c of l) { if (only && c !== only) continue; const id = c.gone || c.mist || c.look?.who === 'masker' ? '' : cleanWings(c.look?.wings); let S = all.get(c); if (S && S.id !== id) { drop(c); S = null; } if (!id || !c.model || !c.bones) continue; if (!S) all.set(c, S = make(c, id));
      const p = c.root.position, mine = c.me || c === me; let may = c.root.visible && (!mine || quiet()) && c.calm !== false; /* friends.js: he fights, hangs or glides */ if (may && !mine && w.camera) may = p.distanceTo(w.camera.position) < FAR; if (only) { draw(c, S, dt, true); continue; }
      const calm = still(S, p.x, p.y, p.z, dt, may); if (calm && (S.look = (S.look || 0) - dt) <= 0) { S.look = 0.4; S.room = roomAt(C, p.x, p.y, p.z); } if (!calm) S.look = 0; draw(c, S, dt, calm && S.room); }
    for (const c of all.keys()) if (c.gone) drop(c);
  }
  function news() { const s = store?.state; if (!s?.wings) return; const now = Object.keys(WINGS).filter(id => s.wings[id]?.got); if (had) for (const id of now) if (!had.includes(id)) { save?.setLook({ wings: id }); if (me && save) w.people.dress(me, save.look); ui?.say?.(['Trophy wings: ' + WINGS[id].name[0] + '. Stand still to see them.', '获得翅膀：' + WINGS[id].name[1] + '。站着不动就能看到。'][zh], { icon: 'star', ms: 5200 }); } had = now; }
  return { update(dt) { t += dt; for (const id in mats) { const g = mats[id].sk?.u.skP?.value; if (g) g.w = LIGHT[id] * (1 - 0.65 * (w.look.U?.night?.value || 0)); } each(dt); news(); }, show(c, dt) { t += dt; each(dt, c); }, get open() { return [...all.values()].filter(S => S.k > 0).length; }, dispose() { for (const c of [...all.keys()]) drop(c); for (const l of Object.values(shapes)) for (const g of l) g.dispose(); } };
}

// the piece of the page about you: which ones there are, how you get them, and put on or hide
export function wingsPage({ state, look, esc, lang }) {
  const zh = lang === 'zh' ? 1 : 0, w = p => esc(p[zh]); return `<h2>${w(['Trophy wings', '战利品之翼'])}</h2><div class="oh-wings">${Object.entries(WINGS).map(([id, q]) => { const s = state?.wings?.[id], got = !!s?.got, n = s?.n | 0; return got
    ? `<button type="button" class="oh-wing" data-wings="${id}" aria-pressed="${look.wings === id}"><b>${w(q.name)}</b><small>${w(look.wings === id ? ['Tap to hide', '点一下隐藏'] : ['Tap to put on', '点一下戴上'])}</small></button>`
    : `<div class="oh-wing is-shut"><b>${w(q.name)}</b><small>${w([`Beat ${q.from[0]}. Each win: 3 in 100, certain at the 40th. You have ${n}.`, `打败${q.from[1]}。每次胜利 3%，第 40 次必得。已胜 ${n} 次。`])}</small></div>`; }).join('')}</div>`;
}
// for the card after a win
export const wingsLine = (d, word) => (!d ? '' : d.got ? `<p class="rt-won-line is-good">${word(`New: ${WINGS[d.id].name[0]}`, `获得${WINGS[d.id].name[1]}`)}</p>` : `<p class="rt-won-line">${word(`${WINGS[d.id].name[0]}: 3 in 100 a win, certain at 40. Now ${d.n}`, `${WINGS[d.id].name[1]}：每胜 3%，第 40 次必得。现在 ${d.n}`)}</p>`);

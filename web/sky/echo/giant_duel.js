// ECHO ISLES: what is different on the screen when the other one is a giant (rules/giants.js says what happens, duel.js shows it, this
// is what it borrows). Three signs, the same with every giant, each a shape on the ground that needs no words:
//   aim    a narrow ring closes round one of yours, with four teeth: this one
//   wide   the whole floor fills with rings, from the giant outwards: everybody
//   heavy  one great shadow comes down over the floor: something slow and heavy is above you
// They breathe slowly and never flash. No model yet: the animal in `like`, four times as large and dark.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { BY_ID } from './rules/species.js';
import { GIANT, SIGNS } from './rules/giants.js';

export const WAITS = { sign: 1.7, open: 0.9, shut: 0.35, broken: 0.9, part: 2.5 }; // how long each of these gets, seconds
export const COLOR = { aim: '#ff7a4a', wide: '#ffd08a', heavy: '#b9a6ff' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DARK = [0.035, 0.032, 0.055], LIFT = { nian: 0.52 }; // the drawn floor of the quarry lies 0.45 m above the one you walk on: a sign has to lie on what you see

export function createGiantShow({ scene, beasts, S, hud, t }) { // S: what duel.js lends the signature moves; hud(): the glass
  const marks = {}, { P, D } = S; let on = null;
  // ---- the body: its own model, or the animal that stands in for it
  function body(f) {
    const g = GIANT[f.species]; if (beasts.real?.(g.id)) return beasts.make(g.id, 1);
    const B = beasts.make(g.like, 1), st = BY_ID[g.like].stages[1], k = g.size / st.size, scale = B.scale.bind(B); B.standIn = true; B.h *= k; B.r = Math.min(g.r, B.r * k); B.scale = q => scale(q * k); B.scale(1);
    const dark = () => { const u = B.body?.mat?.eb; if (u) { u.ebFlash.value.set(...DARK, u.ebFlash.value.w); B.white = 0.8; } else setTimeout(dark, 60); }; dark(); return B;
  }
  const load = f => { const g = GIANT[f.species]; return beasts.load(g.id).then(() => (beasts.real?.(g.id) ? null : beasts.load(g.like))); };
  const undress = B => { if (!B?.standIn) return; const u = B.body?.mat?.eb; if (u) u.ebFlash.value.set(1, 1, 1, 0); B.white = 0; }; // the material goes back to the animal it is of

  // ---- the shapes on the ground: flat, one call, made when they are needed
  function mark(shape) {
    if (marks[shape]) return marks[shape]; const l = [], ring = (r, w, n = 56) => l.push(new THREE.RingGeometry(r - w, r, n));
    if (shape === 'aim') { ring(1, 0.09); ring(0.66, 0.03); for (let i = 0; i < 4; i++) l.push(new THREE.CircleGeometry(0.2, 3).rotateZ(Math.PI).translate(1.17, 0, 0).rotateZ(i * Math.PI / 2 + Math.PI / 4)); }
    if (shape === 'wide') for (let i = 1; i < 7; i++) ring(i / 6, i === 6 ? 0.035 : 0.02, 72);
    if (shape === 'heavy') { l.push(new THREE.CircleGeometry(0.93, 56)); ring(1, 0.06); ring(0.62, 0.03); const c = [[0.02, 0.02, 0.05], [0.62, 0.5, 1], [0.4, 0.32, 0.75]]; l.forEach((g, i) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let j = 0; j < n; j++) a.set(c[i], j * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }); } // a shadow with a bright edge: in a dark cave you see it too
    const m = new THREE.Mesh(THREE.mergeGeometries(l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: shape === 'heavy' ? '#ffffff' : COLOR[shape], vertexColors: shape === 'heavy', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    m.renderOrder = 3; m.name = 'sign_' + shape; m.frustumCulled = false; return (marks[shape] = m);
  }
  const has = (a, n) => !a.B.standIn && !!a.B.body?.form.acts?.[n];
  function pose(a, n, then) { // what its own file can do, or something near it for who stands in
    if (has(a, n)) return S.act(a, n); const lean = (to, up, sec) => { const x = a.tip, y = a.up; S.tween(sec, k => { const q = k * k * (3 - 2 * k); a.tip = x + (to - x) * q; a.up = y + (up - y) * q; }, then); };
    switch (n) {
      case 'sign_aim': S.call(a, 'mood', 'keen'); lean(0.16, 0, 0.7); break;
      case 'sign_wide': S.act(a, 'special'); lean(-0.14, 0, 0.8); break;
      case 'sign_heavy': S.act(a, 'call'); lean(-0.5, a.h * 0.09, 1.1); break;
      case 'broken': S.act(a, 'hit'); lean(0, 0, 0.45); break;
      case 'roar': S.act(a, 'call'); lean(-0.2, 0, 0.6); S.later(1.5, () => lean(0, 0, 0.5)); break;
      case 'bow': S.act(a, 'sit'); S.call(a, 'mood', 'calm'); lean(0.1, 0, 0.9); break;
      default: lean(0, 0, 0.35);
    }
  }
  function sign(a, shape) { // the turn before
    clear(); const m = mark(shape); scene.add(m); on = { a, shape, m, at: S.T, end: 0 }; pose(a, 'sign_' + shape); hud()?.word(t.of(SIGNS[shape].name), COLOR[shape]); hud()?.omen?.(shape);
    S.say('gong', { vol: 0.42, pitch: { aim: 0.72, wide: 0.55, heavy: 0.42 }[shape] }); if (shape === 'heavy') S.nod(0.5); P.spray(D.gather, a.x, a.y + a.h * 0.6, a.z, 22, a.r * 1.4, 1, { color: COLOR[shape], scale: 1.6 });
  }
  function clear() { if (!on) return; const q = on; on = null; hud()?.omen?.(null); S.call(q.a, 'glow', q.a.open ? 1.1 : 0); const o = q.m.material.opacity; S.tween(0.4, k => { if (on?.m !== q.m) q.m.material.opacity = o * (1 - k); }, () => { if (on?.m !== q.m) q.m.removeFromParent(); }); }
  function open(a, v) { // the weak place: light through the cracks
    a.open = v; S.call(a, 'glow', v ? 1.2 : 0); if (v) { const g = GIANT[a.f.species]; pose(a, 'open'); hud()?.pop(a, t('duel.open'), 'open'); S.say('crystal_in', { vol: 0.45, pitch: 0.7 }); for (let i = 0; i < 3; i++) P.dot(D.glow, a.x, a.y + a.h * 0.5, a.z, 0, 0, 0, a.r * 1.5, i * 0.18, g.glow); P.spray(D.twinkle, a.x, a.y + a.h * 0.5, a.z, 14, a.r, 1.2, { color: g.glow, scale: 1.5 }); } else pose(a, 'shut'); hud()?.weak?.(v);
  }
  let beat = 0;
  function update(real, front0, list) {
    const G = list.find(a => a.giant); if (G?.open && (beat -= real) < 0) { beat = 0.4; P.dot(D.rise ?? D.mote, G.x + (Math.random() - 0.5) * G.r, G.y + G.h * (0.25 + Math.random() * 0.4), G.z + (Math.random() - 0.5) * G.r, 0, 0.8, 0, 1.4, 0, GIANT[G.f.species].glow); }
    if (!on) return; const { m, a, shape } = on, site = S.site, T = S.T - on.at, k = clamp(T / 0.8), e = 1 - (1 - k) ** 3, slow = 0.5 + 0.5 * Math.sin(T * 2.6); let x = site.x, z = site.z, s = 1;
    if (shape === 'aim') { const b = front0 || a; x = b.x; z = b.z; s = (b.r + 0.75) * (2.6 - 1.6 * e) * (1 + 0.05 * slow); m.rotation.y = T * 0.5; } else if (shape === 'wide') { x = a.hx; z = a.hz; s = (site.gap + 4.5) * e * (1 + 0.02 * slow); } else { const b = front0 || a; x = (b.hx + site.x) / 2; z = (b.hz + site.z) / 2; s = 1.6 + 3 * e; }
    m.position.set(x, S.ground(x, z, site.y) + (LIFT[a.f.species] ?? 0.07), z); m.scale.set(s, 1, s); m.material.opacity = e * ({ aim: 0.72, wide: 0.55, heavy: 0.66 }[shape] + 0.16 * slow); S.call(a, 'glow', 0.4 + 0.8 * e + 0.25 * slow);
  }
  function dispose() { on = null; for (const k in marks) { marks[k].removeFromParent(); marks[k].geometry.dispose(); marks[k].material.dispose(); delete marks[k]; } }
  return { body, load, undress, pose, sign, clear, open, update, dispose, get shape() { return on?.shape || null; }, drop() { if (on) { on.m.removeFromParent(); on = null; } } };
}

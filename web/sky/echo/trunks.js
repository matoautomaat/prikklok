// CLOUD GARDEN: a tree right before the lens. thin() in world.js takes away what is near, dot by dot, so of a trunk the nearest part was gone and the rest hung there as grey shards.
// Here the whole tree goes, softly, as soon as the lens is near its trunk and it stands between the lens and you; when the lens has moved on it comes back. Its shadow stays, all other trees are left alone.
//   const T = createTrunks(uniform)     uniform.value: four times a Vector4 (x, z of the foot, how much of the tree is left 0..1, 1 while in use), read by thin() in world.js for whatever stands in many places (instanceMatrix, batchingMatrix)
//   T.plant(C)  the trees of this land (null: none)     T.update(dt, e, me, on)  every picture: the lens, you, are you playing     T.gone  how many are away now
// It comes in after the first picture (world.js: TRUNKS); until then every tree simply stands there. Nothing here knows three.js, so the test runs it as it is.
export const RULE = { near: 4.2, far: 5, side: 1.9, wide: 2.5, high: 6, out: .16, back: .3 }; // metres from the lens to the bark: goes, comes back; metres beside the line from the lens to you: goes, comes back (more than where it goes, so nothing flickers); so much higher or lower than you it is another floor; seconds to go and to come back
const TREE = /^(tree_\w+|elder_[ab]|bamboo|t_lanterntree)$/, THICK = { elder_a: 1, elder_b: 1, bamboo: .5 };
export function treesOf(C) { // what is drawn as a tree, and the trees that a land draws itself: those have a body called 'tree' at the same place
  const l = []; for (const d of C?.decor || []) if (TREE.test(d.name)) l.push({ x: d.x, z: d.z, y: d.y, r: (THICK[d.name] || .3) * (d.s || 1) });
  for (const s of C?.solids || []) if (s.name === 'tree' && s.kind === 'cyl' && !l.some(o => Math.abs(o.x - s.x) + Math.abs(o.z - s.z) < .1)) l.push({ x: s.x, z: s.z, y: s.y - s.h, r: s.r }); return l;
}
// does this tree have to go? was: is it away already
export function before(t, e, me, was = false) {
  const x = me.x - e.x, z = me.z - e.z, l = Math.hypot(x, z), a = t.x - e.x, b = t.z - e.z; if (l < .5 || Math.abs(t.y - me.y) > RULE.high || Math.hypot(a, b) - t.r > (was ? RULE.far : RULE.near)) return false;
  const on = (a * x + b * z) / l, off = Math.abs(a * z - b * x) / l; return on > (was ? -t.r - .6 : -t.r) && on < l - (was ? .1 : .4) && off - t.r < (was ? RULE.wide : RULE.side); // behind the lens nobody sees it; beside you or past you it stays
}
export function createTrunks(uniform) {
  let trees = []; const slots = uniform.value.map(() => null), clear = () => { slots.fill(null); for (const v of uniform.value) v.set(0, 0, 1, 0); }; clear();
  return {
    plant(C) { clear(); trees = treesOf(C); }, get gone() { return slots.filter(Boolean).length; },
    update(dt, e, me, on = true) {
      if (!trees.length) return;
      if (on) for (const t of trees) { if (Math.abs(t.x - e.x) > 7 || Math.abs(t.z - e.z) > 7 || slots.some(s => s?.t === t) || !before(t, e, me)) continue; const i = slots.indexOf(null); if (i < 0) break; slots[i] = { t, k: 1, go: true }; }
      slots.forEach((s, i) => { if (!s) return; const v = uniform.value[i]; s.go = on && before(s.t, e, me, s.go); /* on its way back it has to come as near as the first time */ s.k = s.go ? Math.max(0, s.k - dt / RULE.out) : Math.min(1, s.k + dt / RULE.back); if (s.k >= 1) { slots[i] = null; v.set(0, 0, 1, 0); } else v.set(s.t.x, s.t.z, s.k * s.k * (3 - 2 * s.k), 1); });
    },
  };
}

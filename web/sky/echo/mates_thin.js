// WOLKENTUIN, playing together: a friend who fades. His cloth is shared with everybody who wears the same, so he gets thin copies of it for that half second and then his own back.
//   const T = createThin(look, root)      T.warm() makes the programs before they are needed      T.set(k) 1: as he always is, 0: gone      T.dispose()
export const FADE = 0.5; // seconds
export function createThin(look, root) {
  let copies = new Map(), worn = null, ready = false, asked = false; // copies: a material and its thin one; worn: the meshes that wear them now, and what they had
  const thin = m => { let c = copies.get(m); if (!c) { c = m.clone(); if (Object.hasOwn(m, 'onBeforeCompile')) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } if (m.sk && c.sk) c.sk.u = m.sk.u; /* the same light and glow */ c.transparent = true; copies.set(m, c); } return c; };
  const wear = () => { if (worn) return; worn = []; root.traverse(o => { if (!o.isMesh || o.name === 'veil' || !o.material || Array.isArray(o.material) || o.material.transparent) return; const line = o.userData.line && o.layers.mask; worn.push([o, o.material, line]); if (o.userData.line) { if (line) o.layers.mask = 0; return; } o.material = thin(o.material); }); };
  const back = () => { if (!worn) return; for (const [o, m, line] of worn) { if (line) o.layers.mask = line; if (o.material === copies.get(m)) o.material = o.userData.mine || m; } for (const [o, m] of worn) if (o.userData.mine && o.userData.mine !== m) { copies.get(m)?.dispose(); copies.delete(m); } /* he put on something else meanwhile */ worn = null; };
  const free = () => { back(); for (const c of copies.values()) c.dispose(); copies.clear(); };
  return {
    get ready() { return ready; },
    warm() { if (asked) return; asked = true; if (!look?.compile) { ready = true; return; } wear(); const p = look.compile(); back(); p.then(() => { ready = true; }, () => {}); },
    set(k) { if (k >= 1 || k <= 0) return back(); if (!ready) return; /* not made yet: then he goes at once, and nothing stutters */ wear(); for (const c of copies.values()) c.opacity = k; },
    dispose: free,
  };
}

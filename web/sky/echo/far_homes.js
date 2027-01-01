// The homes of wild animals are small things in many pieces (about nine draws and 8000 triangles each). Far away they are a few dots. Where a picture is already full, this leaves the far ones out for a while.
//   createFarHomes(scene)   -> { set(on, x, z, reach, loose, herd) }   every picture: looked at again twice a second; on false: all back.   loose: also what lies on the ground to pick up and the practice camp · herd: also the wild animals
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export function createFarHomes(scene) {
  const away = new Set(), v = new THREE.Vector3(); let at = -1e9;
  const back = () => { for (const o of away) o.layers.enable(0); away.clear(); at = -1e9; };
  return { away, set(on, x = 0, z = 0, reach = 45, loose = false, herd = false) {
    if (!on) { if (away.size) back(); at = -1e9; return; } const now = performance.now(); if (now - at < 500) return; at = now;
    for (const g of scene.children) { const home = /^habitat /.test(g.name); if (!home && !(loose && /^(gathered|practice)/.test(g.name))) continue; g.traverse(o => { if (!o.isMesh) return; let far = !home; if (home) { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); v.copy(s.center).applyMatrix4(o.matrixWorld); far = Math.hypot(v.x - x, v.z - z) > reach; } if (far && !away.has(o) && o.layers.isEnabled(0)) { o.layers.disable(0); away.add(o); } else if (!far && away.delete(o)) o.layers.enable(0); }); }
    scene.traverse(o => { if (o.name !== 'herd' || !o.isMesh) return; if (herd && !away.has(o) && o.layers.isEnabled(0)) { o.layers.disable(0); away.add(o); } else if (!herd && away.delete(o)) o.layers.enable(0); });
  } };
}

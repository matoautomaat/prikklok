// THE HUNDRED WICKS: plain light for the gifts and the arrivals until view_wicks.js is there. One pool of flat rings, one of candles.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const HUE = { wickblade: '#ff9a3c', cinder: '#ff6a2a', ring: '#ffd27a', drum: '#b9a5ff', rime: '#9fe4ff', hook: '#f3e6cf', fire: '#ff7a2e' };
export function createStandView(scene) {
  const root = new THREE.Group(), disc = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), edge = new THREE.RingGeometry(.82, 1, 32).rotateX(-Math.PI / 2), arc = new THREE.RingGeometry(.35, 1, 20, 1, -.85, 1.7).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), pool = [], candles = []; root.name = 'wicks_light';
  const skin = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); scene.add(root);
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(disc, skin()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; root.add(m); pool.push({ m, left: 0 }); }
  const flame = new THREE.SphereGeometry(.13, 8, 6); flame.scale(1, 1.7, 1); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(flame, new THREE.MeshBasicMaterial({ color: '#ffd98a', fog: false })); m.visible = false; root.add(m); candles.push(m); }
  function put(geo, color, x, y, z, from, to, time, more = {}) { const o = pool.reduce((a, b) => a.left < b.left ? a : b); Object.assign(o, { left: time, time, from, to, vx: 0, vz: 0, ...more }); o.m.geometry = geo; o.m.material.color.set(color); o.m.position.set(x, y + .07, z); o.m.rotation.y = more.yaw || 0; o.m.visible = true; }
  return {
    root,
    frame(F, dt, events) {
      for (const v of events) {
        if (v.type === 'arrive') for (const q of v.list) put(disc, '#ff6a2a', q.x, v.y, q.z, .1, .75, v.time + .25);
        else if (v.type === 'burst') { put(disc, HUE.fire, v.x, v.y, v.z, .5, v.range, .28); put(edge, '#ffe0a0', v.x, v.y, v.z, .4, v.range * 1.1, .36); }
        else if (v.type === 'gift' && v.id === 'wickblade') put(arc, HUE.wickblade, v.x, v.y + .5, v.z, 1, 1.5, .42, { yaw: v.shape.yaw, vx: Math.sin(v.shape.yaw) * 14, vz: Math.cos(v.shape.yaw) * 14 });
        else if (v.type === 'gift' && v.id === 'hook') put(edge, HUE.hook, v.x, v.y, v.z, 5, .8, .24);
        else if (v.type === 'gift' && v.id !== 'ring') put(edge, HUE[v.id], v.x, v.y, v.z, .3, v.shape.range * 1.4, .34);
      }
      for (const o of pool) { if (o.left <= 0) { o.m.visible = false; continue; } const u = 1 - o.left / o.time, r = o.from + (o.to - o.from) * (1 - (1 - u) * (1 - u)); o.m.scale.set(r, 1, r); o.m.position.x += o.vx * dt; o.m.position.z += o.vz * dt; o.m.material.opacity = .75 * Math.min(1, (1 - u) * 1.8); o.left -= dt; }
      const list = F?.gifts?.candles || []; candles.forEach((m, i) => { const c = list[i]; m.visible = !!c; if (c) m.position.set(c.x, c.y + .8, c.z); });
    },
    dispose() { root.removeFromParent(); for (const g of [disc, edge, arc, flame]) g.dispose(); for (const o of pool) o.m.material.dispose(); for (const m of candles) m.material.dispose(); },
  };
}

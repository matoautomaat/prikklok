// LANTERN NIGHT: how it looks. Forty lanterns that come on one by one, a torch in every hand, and a pale stripe over the grass where the wind is going to blow.
import { POST, FULL, WARN, WIDE, X, Z } from './rules/night.js';
export const packs = ['party_night'], tune = 'night', demo = 6;
// it is night here at any hour: the whole picture gets the colour of the dark, and every light gives its warmth back on top of it
function dark(THREE) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.36, 0.42, 0.66, 1.0); }', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, toneMapped: false })); m.frustumCulled = false; m.renderOrder = -5; return m; }
function glows(THREE, n) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const f = g.createRadialGradient(32, 32, 1, 32, 32, 32); f.addColorStop(0, 'rgba(255,170,70,.42)'); f.addColorStop(0.25, 'rgba(255,128,40,.2)'); f.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  const M = new THREE.Matrix4(), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2 + 0.55), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), n); m.frustumCulled = false; m.renderOrder = -4; m.at = (i, x, z, r) => { M.makeScale(r, r, r); M.setPosition(x, 0.75, z); m.setMatrixAt(i, M); }; return m;
}
export function create(St, env) {
  St.put('pt_garden', [[0, 0, 0]], { lo: env.low }); const off = St.crowd('pt_post_off', 40, env.low), lit = St.crowd('pt_post_on', 40, env.low), fire = St.crowd('pt_fire', 5, env.low), torch = St.crowd('pt_torch', 4, env.low), pop = new Float32Array(40);
  const { THREE } = env, night = dark(THREE), warm = glows(THREE, 46); St.root.add(night, warm); const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wind = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, fog: false })); wind.visible = false; wind.renderOrder = 2; St.root.add(wind); let gust = 0;
  return {
    box: { x: 9.7, back: -6.7, front: 6.7, high: 2.2 }, tilt: 0.92, above: 2,
    draw(s, t, dt, act) {
      let w = 0; const big = innerHeight > innerWidth ? 1.35 : 1; /* upright the garden is small: everybody and every lantern a little larger */ off.clear(); lit.clear(); fire.clear(); torch.clear(); const glow = i => 1 + Math.sin(t * 0.5 + i * 2) * 0.12;
      POST.forEach((q, k) => { const on = s.l[k] > 0; pop[k] = on ? Math.max(1, (pop[k] || 1.5) - dt * 1.6) : 0; (on ? lit : off).add(q[0], 0, q[1], 0, (on ? pop[k] * 1.08 : 1) * big); if (on) warm.at(w++, q[0], q[1], 2.1 * pop[k] * (1 + Math.sin(t * 0.11 + k) * 0.05)); }); warm.at(w++, 0, 0, 4.6 * glow(0));
      fire.add(0, 0.3, 0, t * 0.05, [1, glow(0), 1]);
      act.forEach((a, i) => { a.s = 1.4 * big; const n = s.f[i], u = 0.46 * big, v = 0.28 * big, x = a.x + Math.cos(a.yaw) * u + Math.sin(a.yaw) * v, z = a.z - Math.sin(a.yaw) * u + Math.cos(a.yaw) * v; torch.add(x, 0.95 * big, z, a.yaw, 1.3 * big); if (n) { warm.at(w++, a.x, a.z, 1.5 + n * 0.45); const k = (0.3 + 0.35 * n / FULL) * 1.3 * big; fire.add(x, (0.95 + 0.42 * 1.3) * big, z, t * 0.06 + i, [k, k * glow(i + 1), k]); } });
      const [side, at, when] = s.g; wind.visible = when > 0; if (when) { const k = 1 - (when - t) / WARN; wind.position.set(side ? at : 0, 0.07, side ? 0 : at); wind.scale.set(side ? WIDE * 2 : X * 2, 1, side ? Z * 2 : WIDE * 2); wind.material.opacity = 0.16 + 0.3 * k * (0.6 + 0.4 * Math.sin(t * 0.8)); if ((gust -= dt) < 0) { gust = 0.05; const u = Math.random() * 2 - 1; env.puff(side ? at + (Math.random() - 0.5) * 2 : u * X, 0.6, side ? u * Z : at + (Math.random() - 0.5) * 2, '#e9f8ff', 1, 0.5); } }
      warm.count = w; warm.instanceMatrix.needsUpdate = true; for (const m of [off, lit, fire, torch]) m.done();
    },
    on(k, i, x, z) {
      if (k === 'light') { env.sound.pop(2 + Math.random() * 4 | 0); env.puff(x, 1.1, z, '#ffc65a', 6, 0.7); } else if (k === 'fire') { env.sound.hiss({ f: 500, to: 1500, len: 0.25, vol: 0.12 }); env.puff(x, 1, z, '#ff9a3c', 8, 0.7); } else if (k === 'spark') { env.sound.whoosh(); env.puff(x, 1.2, z, '#ffdf7a', 18, 1.3); env.wobble(i, -0.6); } else if (k === 'wind') env.sound.hiss({ f: 260, to: 900, q: 2, len: 1.5, vol: 0.26 }); else if (k === 'blow') { env.sound.hiss({ f: 1300, to: 200, q: 0.8, len: 0.7, vol: 0.32 }); env.shake(); env.voice(0, 'oh'); } else if (k === 'all') { env.sound.gold(); for (let j = 0; j < 4; j++) { env.puff(j * 4 - 6, 2, 0, env.colours[j], 20, 1.6); env.voice(j, 'wee'); } }
    },
    stop() { for (const m of [night, warm]) { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); m.dispose?.(); } geo.dispose(); wind.removeFromParent(); wind.material.dispose(); },
  };
}

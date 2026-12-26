// LOTUS BUMP: how it looks. The leaf shrinks and shivers, bubbles squash, and who falls in comes up again in a splash.
export const packs = ['party_pond'], tune = 'pond', demo = 9;
export function create(St, env) {
  const { THREE } = env; St.water(-0.32); St.put('pt_pond', [[0, 0, 0]], { lo: env.low }); St.put('pt_leaf_s', [[-9.2, -0.28, 2, 1, 1], [9.4, -0.28, -1, 3, 1.2], [-8.6, -0.28, -5, 5, 0.8], [8.6, -0.28, 5, 2, 0.9]], { lo: true }); St.put('pt_lotus', [[-9, -0.2, 4.6, 0, 1.1], [9.6, -0.2, 2, 1, 1.2]], { lo: true });
  const leaf = St.crowd('pt_leaf_big', 1, env.low), shine = St.crowd('pt_bubble', 4, true), ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.24, depthWrite: false, toneMapped: false }), 4), M = new THREE.Matrix4(); ball.frustumCulled = false; ball.renderOrder = 5; for (let i = 0; i < 4; i++) ball.setColorAt(i, new THREE.Color(env.colours[i]).lerp(new THREE.Color('#ffffff'), 0.35)); St.root.add(ball); const roll = [0, 0, 0, 0], squash = [0, 0, 0, 0]; let shiver = 0;
  return {
    box: { x: 6.7, back: -5.9, front: 6.3, high: 2.4 }, tilt: 0.82, above: 2.3,
    draw(s, t, dt, act) {
      const k = s.R / 6, late = s.t > s.end - 240 ? Math.sin(t * 1.3) * 0.012 : 0; shiver *= Math.exp(-dt * 6); leaf.clear(); leaf.add(0, -0.04 + late, 0, Math.sin(t * 0.02) * 0.03, [k * (1 + shiver * 0.03), 1, k * (1 + shiver * 0.03)]); leaf.done(); shine.clear();
      act.forEach((a, i) => { const q = s.p[i], off = q.w; squash[i] *= Math.exp(-dt * 7); roll[i] += Math.hypot(a.vx, a.vz) * dt; let r = 1.42; a.s = 1.22; a.y = 0.22 + Math.abs(Math.sin(roll[i] * 0.9)) * 0.05; a.hit = 0; a.face = q.h > 0 ? 'dizzy' : q.d > 0 ? 'effort' : undefined;
        if (off > 0) { const u = 1 - off / 48; a.ring = false; r = u > 0.75 ? (u - 0.75) * 5.2 : 0; a.y = -1.5 + Math.sin(Math.min(1, u * 1.6) * Math.PI) * 0.9; a.anim = 'wave'; a.face = 'wow'; } else if (off < 0) { r = 0; a.ring = false; a.y = -0.75; a.x = [-7.6, 7.6, -7.2, 7.2][i]; a.z = [3.6, 3.6, -3.4, -3.4][i]; a.yaw = Math.atan2(-a.x, -a.z); a.anim = 'wave'; } // out: he looks on from the water and waves
        const w = 1 + Math.sin(t * 0.25 + i) * 0.02, sq = squash[i] * Math.sin(t * 0.9); if (q.g > 0 && Math.floor(t / 4) % 2) r *= 1.05; M.makeScale(r * w * (1 + sq * 0.2), r / w * (1 - sq * 0.2), r * w); M.setPosition(a.x, a.y + r * 0.86, a.z); ball.setMatrixAt(i, M); if (r > 0.3) shine.add(a.x, a.y + r * 0.86, a.z, 0, r / 1.1 * w); });
      ball.instanceMatrix.needsUpdate = true; shine.done();
    },
    on(k, i, x, z) { if (k === 'bonk') { squash[i] = 1; shiver = 1; env.puff(x, 1, z, '#e8fbff', 10); } else if (k === 'boing') { squash[i] = Math.max(squash[i], 0.6); env.sound.boing(); } else if (k === 'wet') { env.sound.splash(); env.voice(i, 'aah'); for (const c of ['#e8fbff', '#9fe0ee']) env.puff(x, 0.1, z, c, 14, 1.4); env.word(i, '♥ −1'); if (i === env.mine) env.shake(); } else if (k === 'back') env.sound.pop(4); },
    score: s => s.pts.map(v => '♥'.repeat(v) || '·'), stop() { ball.geometry.dispose(); ball.material.dispose(); ball.dispose(); },
  };
}

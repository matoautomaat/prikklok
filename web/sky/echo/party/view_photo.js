// PICTURE DAY: how it looks. The picture in the frame is a real one: the same stage, seen by the flying camera at the moment of the flash.
import { THREE } from '../games/stage.js';
import { moods } from './bits.js';
import { LIGHT } from './rules/photo.js';
export const packs = ['party_photo'], tune = 'photo', demo = 3;
export function create(St, env) {
  St.put('pt_square', [[0, 0, 0]], { lo: env.low }); const body = St.crowd('pt_cam', 1, true, { cast: true }), lid = St.crowd('pt_cam_lid', 1, true), wr = St.crowd('pt_wing_r', 1, true), wl = St.crowd('pt_wing_l', 1, true), star = St.crowd('pt_star', 4, true), mood = moods(), wall = new THREE.Group(); wall.position.set(0, 2.6, -3.72); St.root.add(wall); St.put('pt_frame', [[0, 0, 0]], { lo: env.low, to: wall });
  const w = env.low ? 320 : 512, film = new THREE.WebGLRenderTarget(w, w * 0.625, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(44, 1.6, 0.2, 200), M = new THREE.MeshBasicMaterial({ color: '#40342c', fog: false }), glass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), M); glass.position.z = 0.02; wall.add(glass); St.root.add(eye);
  const flat = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, ...o }), pool = new THREE.Mesh(new THREE.CircleGeometry(LIGHT, 40).rotateX(-Math.PI / 2), flat({ color: '#ffffff', opacity: 0.4 })), rim = new THREE.Mesh(new THREE.RingGeometry(LIGHT - 0.2, LIGHT, 48).rotateX(-Math.PI / 2), flat({ color: '#ff9a3a' })), dot = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28).rotateX(-Math.PI / 2), flat({ color: '#ff5a3a' })), beam = new THREE.Mesh(new THREE.ConeGeometry(LIGHT, 1, 28, 1, true).translate(0, -0.5, 0), flat({ color: '#fff3c0', opacity: 0.13 })); const lights = [beam, pool, rim, dot]; lights.forEach((m, i) => { m.renderOrder = 2 + i * 0.1; m.frustumCulled = false; St.root.add(m); });
  let want = false, busy = false, pop = 0, white = 0; const down = new THREE.Vector3(0, -1, 0), way = new THREE.Vector3();
  glass.frustumCulled = false; glass.onBeforeRender = (g, scene) => { // while the stage is being drawn: draw it once more, through the other lens
    if (!want || busy) return; want = false; busy = true; const to = g.getRenderTarget(), sh = g.shadowMap.autoUpdate, off = [wall, ...lights, ...body.l, ...lid.l, ...wr.l, ...wl.l].filter(o => o.visible); for (const o of off) o.visible = false; g.shadowMap.autoUpdate = false; try { g.setRenderTarget(film); g.clear(); g.render(scene, eye); } finally { g.setRenderTarget(to); g.shadowMap.autoUpdate = sh; for (const o of off) o.visible = true; busy = false; if (!M.map) { M.map = film.texture; M.color.set('#fff'); M.needsUpdate = true; } }
  };
  return {
    box: { x: 5.6, back: -4, front: 3.7, high: 4.9 }, tilt: 0.68, above: 1.8,
    draw(s, t, dt, act) {
      const c = s.c, u = c[6] - t, close = Math.max(0, 1 - u / 45), hop = Math.sin(t * 0.13) * 0.12, y = 2.25 + hop, blink = u > 3 && u < 200 && Math.floor(t / 47) % 3 === 0 && t % 47 < 4 ? 1 : 0; white = Math.max(0, white - dt * 3); pop = Math.max(0, pop - dt * 2.2);
      const yaw = Math.PI + Math.atan2(c[2] - c[0], -(c[3] - c[1])) * -1; for (const m of [body, lid, wr, wl, star]) m.clear(); const big = 1.15 + white * 0.35, pitch = 0.3; body.add(c[0], y, c[1], yaw, big, 0, pitch); if (blink) lid.add(c[0], y, c[1], yaw, big); const f = Math.sin(t * 0.9) * 0.5, cs = Math.cos(yaw), sn = Math.sin(yaw); wr.add(c[0] + 0.62 * cs, y + 0.12, c[1] - 0.62 * sn, yaw, 1.2, f); wl.add(c[0] - 0.62 * cs, y + 0.12, c[1] + 0.62 * sn, yaw, 1.2, -f);
      const shake = u < 45 ? 1 + Math.sin(t * (0.3 + close)) * 0.05 * close : 1; for (const m of [pool, rim]) { m.position.set(c[2], m === pool ? 0.02 : 0.03, c[3]); m.scale.set(shake, 1, shake); } dot.position.set(c[2], 0.035, c[3]); dot.rotation.y = t * 0.05; pool.material.opacity = 0.5 + close * 0.25 + white * 0.4; pool.material.color.set(white > 0.1 ? '#ffffff' : '#ffffff'); rim.material.color.set(close > 0.55 ? '#ff5a3a' : '#ffa23a'); way.set(c[2] - c[0], -y, c[3] - c[1]); const L = way.length(); beam.position.set(c[0], y, c[1]); beam.quaternion.setFromUnitVectors(down, way.divideScalar(L)); beam.scale.set(1, L, 1); beam.material.opacity = 0.14 + close * 0.12 + white * 0.3; for (const m of lights) m.visible = u < 200;
      act.forEach((a, i) => { const d = Math.hypot(a.x - c[2], a.z - c[3]); if (u < 12 && d < LIGHT && !(a.hit > 0)) { a.yaw = 0; a.face = 'happy'; a.anim = ['wave', 'cheer', 'laugh', 'dance1'][i]; } if (s.l[i] === 1) star.add(a.x, a.y + 2.05 * a.s + Math.sin(t * 0.1) * 0.05, a.z, Math.sin(t * 0.08) * 0.5, 1.1); });
      mood.draw(act, dt); wall.scale.setScalar(1.18 + Math.sin(pop * Math.PI) * 0.28); for (const m of [body, lid, wr, wl, star]) m.done();
    },
    on(k, i, x, z) {
      const S = env.sound; if (k === 'beep') S.tone(x < 20 ? 1250 : 880, { len: 0.07, vol: 0.12, type: 'square' }); else if (k === 'away') { S.boing(); S.whoosh(); } else if (k === 'flash') { S.tone(1900, { to: 500, len: 0.06, vol: 0.2, type: 'square' }); S.hiss({ f: 3800, to: 900, t: 0.05, len: 0.18, vol: 0.3 }); white = 1; pop = 1; want = true; aim(x, z); env.puff(x, 2.6, z, '#ffffff', 16, 1.2); }
      else if (k === 'front') { env.word(i, '+3'); env.voice(i, 'wee'); if (i === env.mine) S.gold(); mood.set(i, 'cheer', 0.8, 'happy'); } else if (k === 'also') env.word(i, '+1');
    },
    stop() { film.dispose(); M.dispose(); glass.geometry.dispose(); for (const m of lights) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } },
  };
  function aim(x, z) { St.root.updateMatrixWorld(true); eye.position.set(x * 0.75, 1.9, z + 4.3); eye.lookAt(St.root.position.x + x, St.root.position.y + 1.6, St.root.position.z + z); eye.updateMatrixWorld(true); }
}

// SMALL GAMES: what the pictures share: the small word at your feet, a splash of sparks, fingers and keys, and a few shapes of our own.
import { THREE } from './stage.js';

const P = new THREE.Vector3();
export function createTag(root, camera, say) { // a word where it happened, for half a second
  const e = document.createElement('div'); e.className = 'gm-verdict'; root.append(e);
  return { say(k, x, y, z, tone = 0) { P.set(x, y, z).project(camera); e.style.left = (P.x * 0.5 + 0.5) * 100 + '%'; e.style.top = (0.5 - P.y * 0.5) * 100 + '%'; e.textContent = say(k === 'late' ? 'late_' : k); e.style.color = tone > 0 ? '#ffe08a' : tone < 0 ? '#ffc7b0' : '#eafff2'; e.classList.remove('is-on'); void e.offsetWidth; e.classList.add('is-on'); }, stop() { e.remove(); } };
}
export function createSparks(to, n = 16) { // light that jumps up and falls back
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = new Float32Array(n * 3), m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, transparent: true, depthWrite: false, toneMapped: false, fog: false })); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); m.frustumCulled = false; m.visible = false; to.add(m); let t = 9;
  return { at(x, y, z, col = '#ffe08a') { t = 0; m.visible = true; m.material.color.set(col); for (let i = 0; i < n; i++) { p.set([x, y, z], i * 3); v.set([(Math.random() - 0.5) * 3.4, 1.6 + Math.random() * 2.8, (Math.random() - 0.5) * 3.4], i * 3); } }, update(dt) { if (!m.visible) return; t += dt; for (let i = 0; i < n; i++) { v[i * 3 + 1] -= 8 * dt; for (let k = 0; k < 3; k++) p[i * 3 + k] += v[i * 3 + k] * dt; } m.material.opacity = Math.max(0, 1 - t / 0.75); g.attributes.position.needsUpdate = true; if (t > 0.75) m.visible = false; }, stop() { g.dispose(); m.material.dispose(); } };
}
// fingers on the glass, but not on a button or a sheet. on: { down(e), move(e), up(e), key(code) -> true when it was for the game }
export function createHands(root, on) {
  const mine = e => !e.target.closest?.('button, .gm-end, .gm-ask'), d = e => { if (mine(e)) { e.preventDefault(); on.down?.(e); } }, m = e => on.move?.(e), u = e => on.up?.(e), k = e => { if (document.activeElement?.closest?.('.gm button') && e.code === 'Enter') return; if (on.key?.(e.code, e.type === 'keydown', e.repeat)) e.preventDefault(); };
  root.addEventListener('pointerdown', d); root.addEventListener('pointermove', m); for (const q of ['pointerup', 'pointercancel']) root.addEventListener(q, u); window.addEventListener('keydown', k); window.addEventListener('keyup', k);
  return { stop() { root.removeEventListener('pointerdown', d); root.removeEventListener('pointermove', m); for (const q of ['pointerup', 'pointercancel']) root.removeEventListener(q, u); window.removeEventListener('keydown', k); window.removeEventListener('keyup', k); } };
}
// a flat ring that glows, for "here". Never hidden by what stands before it
export function ring(r0, r1, col, on = 0.9) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: on, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 4; return m; }
export const some = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const soft = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
// a tap belongs to the moment of the finger, not to the last picture: on a slow phone that is a twentieth of a second. see(t): a picture was made at t. now(): the time of the game this instant
export function createMoment() { let t = -3, at = 0; return { see(v) { t = v; at = performance.now(); }, now: (when = performance.now()) => t + Math.max(-0.3, Math.min(0.1, (when - at) / 1000)) }; }

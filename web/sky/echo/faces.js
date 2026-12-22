// ECHO ISLES: small portraits. Every round picture of a creature or a thing in the book and at the
// stone is the real one, painted once by the graphics card high above the isles in a soft morning
// light, then kept for as long as you play. At most one in every picture, so nothing hiccups.
//   faceOf(creature)                 the html of a round picture; the painting follows by itself
//   const F = createFaces({ w, C, beasts, sky })
//   F.fill(element)                  gives every round picture in there its painting, now or a little later
//   F.pump(restore)                  once a picture: paints one that is still missing. restore: put the light of the hour back
//   F.at                             { x, y, z } the stage in the air, where the book shows somebody large
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { BY_ID, FAMILIES } from './rules/species.js';
import { icon } from '../icons.js';

export const PX = 128; // of one portrait: sharp in a round of 52 points on a good phone
export const DAY = { phase: 'morning', k: 0.72, weather: 'clear', day: 1 };
const round = (key, color, ic, cls = '') => `<span class="sky-face ${cls}" style="--c:${color}">${icon(ic)}<canvas width="${PX}" height="${PX}" data-face="${key}" hidden></canvas></span>`;
export const faceOf = (c, cls) => round(`${c.species}.${c.stage ? 1 : 0}.${c.hue || 'plain'}`, FAMILIES[BY_ID[c.species].family].color, 'paw', cls);
export const ghostOf = (id, cls) => round(`${id}.0.plain.?`, '#cfc09a', 'paw', cls); // somebody you have not met: only a shape in the mist
export const thingOf = (k, cls) => round(`t_${k}`, '#d8c79f', 'home', cls);

export function createFaces({ w, C, beasts, sky }) {
  const s = C.start, at = { x: s.x, y: s.y + 160, z: s.z }, done = new Map(), want = [], cam = w.camera, gl = w.renderer.domElement; let t = 0, tries = 0;
  const put = (e, pic) => { e.getContext('2d').drawImage(pic, 0, 0); e.hidden = false; e.previousElementSibling?.remove?.(); };
  function fill(root) { for (const e of root.querySelectorAll('canvas[data-face][hidden]')) { const k = e.dataset.face, pic = done.get(k); if (pic) put(e, pic); else if (!want.some(q => q.k === k && q.root === root)) want.push({ k, root }); } }
  const known = k => (k[1] === '_' ? w.pieces?.has?.(k) : beasts && BY_ID[k.split('.')[0]]);
  // the camera before somebody of height h and width r; u: how much of the picture's height he may fill
  function look(x, y, z, h, r, u, turn) { const f = 24, d = Math.max(h, r * 1.9) / u / (2 * Math.tan(f * Math.PI / 360)), m = y + Math.max(h * 0.52, r * 0.6); cam.fov = f; if (cam.view?.enabled) cam.clearViewOffset(); cam.position.set(x + Math.sin(turn) * d, m + d * 0.13, z + Math.cos(turn) * d); cam.lookAt(x, m, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  function paint(k) {
    const x = at.x, y = at.y + 30, z = at.z; let root, B = null;
    if (k[1] === '_') { root = w.pieces.make(k); root.position.set(x, y, z); w.scene.add(root); root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root), o = b.getSize(new THREE.Vector3()); look(x, y, z, o.y, Math.max(o.x, o.z) / 2, 0.84, 0.5); }
    else { const [id, stage, hue, ghost] = k.split('.'); if (!beasts.ready(id)) { beasts.load(id).catch(() => {}); return null; } B = beasts.make(id, +stage, { hue }); root = B.root; w.scene.add(root); B.place(x, y, z, 0); B.fade(ghost ? 0.3 : 1); look(x, y, z, B.h * 1.12, B.r, 0.86, 0.42); beasts.update(0.02, t += 0.02, cam); }
    w.look.follow(x, y, z); w.look.time?.(DAY, true); w.look.render(0);
    const e = document.createElement('canvas'), n = Math.min(gl.width, gl.height); e.width = e.height = PX; const g = e.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(gl, (gl.width - n) / 2, (gl.height - n) / 2, n, n, 0, 0, PX, PX); if (B) beasts.free(B); else root.removeFromParent(); return e;
  }
  return {
    at, fill, look, get busy() { return want.length > 0; },
    pump(restore = true) {
      while (want.length && (!want[0].root.isConnected || !known(want[0].k))) want.shift(); if (!want.length) return false; const q = want[0]; let pic = done.get(q.k);
      if (!pic) { try { pic = paint(q.k); } catch (e) { console.warn('sky: no portrait of ' + q.k, e); want.shift(); return false; } if (restore && pic) w.look.time?.(sky(), true); if (!pic) { want.push(want.shift()); if (++tries > 900) { want.length = 0; tries = 0; } return false; } done.set(q.k, pic); }
      want.shift(); for (const e of q.root.querySelectorAll(`canvas[data-face="${q.k}"][hidden]`)) put(e, pic); return true;
    },
    dispose() { want.length = 0; done.clear(); },
  };
}

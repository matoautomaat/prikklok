// ECHO ISLES: small portraits. Every round picture of a creature or a thing in the book and at the
// stone is the real one, painted once by the graphics card high above the isles in a soft morning
// light, then kept (the last KEEP of them: a book of 151 must not hold them all). At most one in every picture, so nothing hiccups.
//   faceOf(creature)                 the html of a round picture; the painting follows by itself
//   const F = createFaces({ w, C, crowd, sky })
//   F.fill(element)                  gives every round picture in there its painting, now or a little later
//   F.pump(restore, soft)            once a picture: paints one that is still missing. restore: put the light of the hour back. soft: loads nobody for it
//   F.at                             { x, y, z } the stage in the air, where the book shows somebody large
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { BY_ID, FAMILIES } from './rules/species.js';
import { icon } from '../icons.js';

export const KEEP = 96, PX = 128; // of one portrait: sharp in a round of 52 points on a good phone
export const DAY = { phase: 'morning', k: 0.72, weather: 'clear', day: 1 };
const round = (key, color, ic, cls = '') => `<span class="sky-face ${cls}" style="--c:${color}">${icon(ic)}<canvas width="${PX}" height="${PX}" data-face="${key}" hidden></canvas></span>`;
export const faceOf = (c, cls) => round(`${c.species}.${c.stage ? 1 : 0}.${c.hue || 'plain'}`, FAMILIES[BY_ID[c.species].family].color, 'paw', cls);
export const ghostOf = (id, cls, stage = 0) => round(`${id}.${stage}.plain.?`, '#b9b7a6', 'paw', 'is-dark ' + (cls || '')); // somebody you have not met: only a dark shape
export const greyOf = (id, cls, stage = 0) => round(`${id}.${stage}.plain.~`, '#93a9b4', 'paw', 'is-grey ' + (cls || '')); // met, not caught: his face in a soft grey blue
export const thingOf = (k, cls) => round(`t_${k}`, '#d8c79f', 'home', cls);

// How big somebody really is as he stands (or floats) now: { lo, hi, r } from his place. Every ninth point of the body is enough.
export function sizeOf(root, x, y, z, o = {}) {
  let lo = 1e9, hi = -1e9, r = 0; const v = new THREE.Vector3(), q = new THREE.Vector3(), M = new THREE.Matrix4();
  root.updateMatrixWorld(true); root.traverse(m => {
    if (!m.isSkinnedMesh || !m.visible) return; const p = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, B = m.skeleton?.boneMatrices; if (!B || !si || !sw) return;
    for (let i = 0; i < p.count; i += 9) { v.set(0, 0, 0); let all = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (!w) continue; all += w; v.addScaledVector(q.fromBufferAttribute(p, i).applyMatrix4(M.fromArray(B, si.getComponent(i, k) * 16)), w); } if (!all) continue; v.divideScalar(all).applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y - y); hi = Math.max(hi, v.y - y); r = Math.max(r, Math.hypot(v.x - x, v.z - z)); }
  });
  if (!(hi > lo) || !Number.isFinite(hi + r)) return null; o.lo = lo; o.hi = hi; o.r = r; return o;
}

function greyed(pic) { // the same painting, its colours gone to the mist: no second time through the graphics card
  const e = document.createElement('canvas'), g = e.getContext('2d'); e.width = e.height = PX; g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'color'; g.fillStyle = '#86a3b5'; g.fillRect(0, 0, PX, PX); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(218, 229, 236, .3)'; g.fillRect(0, 0, PX, PX); return e;
}

export function createFaces({ w, C, crowd, sky }) { // crowd(): the creatures, as soon as they are there
  let beasts = null;
  const s = C.start, at = { x: s.x, y: s.y + 160, z: s.z }, done = new Map(), want = [], cam = w.camera, gl = w.renderer.domElement; let t = 0, tries = 0, lit = false, held = null, soft = false; const big = 256; let desk = null; const table = () => { if (!desk) { const raw = document.createElement('canvas'); raw.width = raw.height = big; const rg = raw.getContext('2d', { willReadFrequently: true }); desk = { raw, rg, bytes: new Uint8Array(big * big * 4), pic: rg.createImageData(big, big) }; } return desk; }; // soft: in the middle of a battle, only who is there already. held: who is not ready to be drawn yet (look.js), it waits here unseen
  const BACK = new THREE.Color('#8fb0d2'), empty = g => { const d = g.getImageData(PX * 0.3 | 0, PX * 0.3 | 0, PX * 0.4 | 0, PX * 0.4 | 0).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 28) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo < 8; };
  const put = (e, pic) => { e.getContext('2d').drawImage(pic, 0, 0); e.hidden = false; e.previousElementSibling?.remove?.(); };
  const have = k => { const p = done.get(k); if (p) { done.delete(k); done.set(k, p); } return p; }, keep = (k, p) => { done.set(k, p); while (done.size > KEEP) { const [o, q] = done.entries().next().value; done.delete(o); q.width = q.height = 0; } }; // the oldest gives its memory back
  function fill(root) { for (const e of root.querySelectorAll('canvas[data-face][hidden]')) { const k = e.dataset.face, pic = have(k); if (pic) put(e, pic); else if (!want.some(q => q.k === k && q.root === root)) want.push({ k, root }); } }
  const known = k => { beasts = crowd(); return k[1] === '_' ? w.pieces?.has?.(k) : beasts && BY_ID[k.split('.')[0]]; };
  // the camera before somebody of height h and width r; u: how much of the picture's height he may fill
  function look(x, y, z, h, r, u, turn) { const f = 24, d = Math.max(h, r * 1.9) / u / (2 * Math.tan(f * Math.PI / 360)), m = y + Math.max(h * 0.52, r * 0.6); cam.fov = f; if (cam.view?.enabled) cam.clearViewOffset(); cam.position.set(x + Math.sin(turn) * d, m + d * 0.13, z + Math.cos(turn) * d); cam.lookAt(x, m, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  const drop = () => { if (!held) return; if (held.B) beasts.free(held.B); else held.root.removeFromParent(); held = null; };
  function sit(k) { // puts it there; true as soon as it can be drawn
    if (held?.k !== k) {
      drop(); let root, B = null;
      if (k[1] === '_') root = w.pieces.make(k); else { const [id, stage, hue] = k.split('.'); if (!beasts.ready(id)) { if (!soft) beasts.load(id).catch(() => {}); return false; } B = beasts.make(id, +stage, { hue }); root = B.root; }
      w.scene.add(root); held = { k, root, B };
    }
    return held.root.visible = !w.look.isWaiting?.(held.root);
  }
  // It is painted in a corner of the screen's own picture, 256 dots wide, right before the real picture goes over it: a phone hardly notices.
  function small(on) { const R = w.renderer, q = big / R.getPixelRatio(); if (on) { R.setViewport(0, 0, q, q); R.setScissor(0, 0, q, q); R.setScissorTest(true); cam.aspect = 1; } else { R.setScissorTest(false); const s = R.getSize(new THREE.Vector2()); R.setViewport(0, 0, s.x, s.y); R.setScissor(0, 0, s.x, s.y); cam.aspect = s.x / s.y; cam.updateProjectionMatrix(); } }
  // The dots are asked for now and fetched when the card is done, some pictures later: waiting for them made a phone stand still for a moment, just when a fight began.
  let shot = null, store = null; const forget = () => { if (shot) w.renderer.getContext().deleteSync(shot.sync); shot = null; };
  function ask(k, c) { c.bindBuffer(c.PIXEL_PACK_BUFFER, store ||= c.createBuffer()); c.bufferData(c.PIXEL_PACK_BUFFER, big * big * 4, c.STREAM_READ); c.readPixels(0, 0, big, big, c.RGBA, c.UNSIGNED_BYTE, 0); c.bindBuffer(c.PIXEL_PACK_BUFFER, null); shot = { k, sync: c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0), n: 0 }; c.flush(); }
  function print(g) { const { raw, rg, bytes, pic } = table(); pic.data.set(bytes); for (let i = 3; i < bytes.length; i += 4) pic.data[i] = 255; rg.putImageData(pic, 0, 0); g.imageSmoothingQuality = 'high'; g.setTransform(1, 0, 0, -1, 0, PX); g.drawImage(raw, 0, 0, PX, PX); g.setTransform(1, 0, 0, 1, 0, 0); }
  function fetched() { // null: not there yet, or nobody on it
    const c = w.renderer.getContext(); if (c.getSyncParameter(shot.sync, c.SYNC_STATUS) !== c.SIGNALED && ++shot.n < 240) return null; const late = shot.n >= 240; forget(); if (late) return null;
    c.bindBuffer(c.PIXEL_PACK_BUFFER, store); c.getBufferSubData(c.PIXEL_PACK_BUFFER, 0, table().bytes); c.bindBuffer(c.PIXEL_PACK_BUFFER, null); const e = document.createElement('canvas'); e.width = e.height = PX; const g = e.getContext('2d', { willReadFrequently: true }); print(g); if (empty(g)) return null; drop(); return e;
  }
  function paint(k) {
    if (shot) { if (shot.k === k) return fetched(); forget(); }
    if (!sit(k)) return null; const tiny = !w.look.post && Math.min(gl.width, gl.height) >= big, sq = tiny ? 1 : Math.min(1, gl.width / gl.height); /* only the square in the middle is kept: on an upright phone that is less than half of the height */ const x = at.x, y = at.y + 30, z = at.z, { root, B } = held, e = document.createElement('canvas'); e.width = e.height = PX; const g = e.getContext('2d', { willReadFrequently: true });
    const home = [cam.position.clone(), cam.quaternion.clone(), cam.fov, cam.view && { ...cam.view }]; /* it is the camera of the game: after a battle at the stone nobody else puts it back, and the card with what you won hung in the empty air */
    if (tiny) small(true); try {
      if (!B) { root.position.set(x, y, z); root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root), o = b.getSize(new THREE.Vector3()); look(x, y, z, o.y, Math.max(o.x, o.z) / 2, 0.84 * sq, 0.5); }
      else { const ghost = k.split('.')[3]; B.place(x, y, z, 0); B.shade(ghost === '?' ? 1 : 0); look(x, y, z, B.h * 1.12, B.r, 0.86 * sq, 0.42); beasts.update(0.02, t += 0.02, cam); const b = sizeOf(root, x, y, z); if (b) look(x, y + b.lo, z, b.hi - b.lo, b.r * 0.8, 0.88 * sq, 0.42); }
      w.look.follow(x, y, z); w.look.daylight?.(true); w.look.time?.(DAY, true); const bg = w.scene.background; w.scene.background = BACK; const body = B?.body?.mesh, was = body?.onAfterRender; let drawn = !body; if (body) body.onAfterRender = () => { drawn = true; }; /* only seen where the sky is hidden: under a mountain */ try { w.look.render(0); } finally { if (body) body.onAfterRender = was; w.scene.background = bg; w.look.daylight?.(false); lit = true; } /* in a dark land a portrait gets daylight too */ if (w.look.isWaiting?.(root)) { root.visible = false; return null; } // the look saw it for the first time just now
      if (!drawn) return null; /* only the sky: nobody stood in this picture, once more */
      g.imageSmoothingQuality = 'high'; if (tiny) { const c = w.renderer.getContext(); if (c.fenceSync && c.getBufferSubData) { ask(k, c); root.visible = false; return null; } c.readPixels(0, 0, big, big, c.RGBA, c.UNSIGNED_BYTE, table().bytes); print(g); }
      else { const n = Math.min(gl.width, gl.height); g.drawImage(gl, (gl.width - n) / 2, (gl.height - n) / 2, n, n, 0, 0, PX, PX); }
    } finally { cam.position.copy(home[0]); cam.quaternion.copy(home[1]); cam.fov = home[2]; cam.view = home[3]; if (tiny) small(false); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
    if (empty(g)) return null; /* nobody on it: once more */ drop(); return e;
  }
  return {
    at, fill, look, get busy() { return want.length > 0 || !!held; },
    pump(restore = true, gentle = false) {
      soft = gentle; while (want.length && (!want[0].root.isConnected || !known(want[0].k) || !want[0].root.querySelector(`canvas[data-face="${want[0].k}"][hidden]`))) want.shift(); if (!want.length) { drop(); return false; } const q = want[0], grey = q.k.endsWith('.~'), k = grey ? q.k.slice(0, -2) : q.k; let pic = have(k);
      if (!pic) { try { pic = paint(k); } catch (e) { console.warn('sky: no portrait of ' + q.k, e); w.look.daylight?.(false); drop(); want.shift(); return false; } if (restore && lit) w.look.time?.(sky(), true); lit = false; if (!pic) { if (!held) want.push(want.shift()); if (!gentle && ++tries > 900) { want.length = 0; tries = 0; drop(); } return false; } tries = 0; keep(k, pic); }
      if (grey) { pic = greyed(pic); keep(q.k, pic); }
      want.shift(); for (const e of q.root.querySelectorAll(`canvas[data-face="${q.k}"][hidden]`)) put(e, pic); return true;
    },
    dispose() { want.length = 0; drop(); forget(); if (store) w.renderer.getContext().deleteBuffer(store); store = null; done.clear(); },
  };
}

// ECHO ISLES: making a picture. Drag to walk round yourself, two fingers (or the wheel) to come closer.
// Another pose, and everybody who walks with you looks into the lens. The picture is yours: keep it or share it.
const POSES = [null, 'wave', 'cheer', 'sit', 'dance1', 'laugh', 'gong', 'dance2'], FACE = { wave: 'happy', cheer: 'happy', laugh: 'happy', sit: 'open' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createPhoto({ w, C, cam, me, ui, audio, t, store, pack = () => null, X, input }) {
  const win = window, icon = ui.icon, btn = (k, ic, cls = '') => `<button type="button" class="sky-round ${cls}" data-p="${k}" aria-label="${t(k === 'close' ? 'close' : 'photo.' + k)}">${icon(ic)}</button>`;
  const el = ui.view('photo', 'sky-photo', `<div class="sky-shots">${btn('close', 'close')}<button type="button" class="sky-shutter" data-p="take" aria-label="${t('photo.take')}"></button>${btn('pose', 'person')}</div><i class="sky-flash"></i>
    <div class="sky-print"><figure><img alt=""><figcaption><button type="button" data-p="save">${icon('save')}${t('photo.save')}</button><button type="button" data-p="share">${icon('share')}${t('photo.share')}</button><button type="button" data-p="again">${icon('again')}${t('photo.again')}</button></figcaption></figure></div>`);
  const $ = q => el.querySelector(q), print = $('.sky-print'), img = $('img'), flash = $('.sky-flash'), share = $('[data-p=share]'), pad = w.renderer.domElement; el.append(print);
  let done = null, on = false, pose = 0, url = '', blob = null, busy = false; const V = { yaw: 0, pitch: 0.12, dist: 4 }, P = new Map(), o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 0, fov: 34, side: 0, up: 1 };

  // ---- fingers
  const down = e => { if (!on || print.classList.contains('is-on')) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const move = e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (P.size === 1) { V.yaw -= dx * 0.0062; V.pitch = clamp(V.pitch + dy * 0.0042, -0.12, 0.95); } else { const q = [...P].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p.x - q.x, p.y - q.y), b = Math.hypot(e.clientX - q.x, e.clientY - q.y); if (a > 8) V.dist = clamp(V.dist * a / Math.max(8, b), 1.8, 11); } p.x = e.clientX; p.y = e.clientY; };
  const up = e => P.delete(e.pointerId), wheel = e => { if (on) V.dist = clamp(V.dist * Math.exp(e.deltaY * 0.0012), 1.8, 11); };
  pad.addEventListener('pointerdown', down); for (const [n, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) win.addEventListener(n, f); pad.addEventListener('wheel', wheel, { passive: true });

  function wipe() { print.classList.remove('is-on'); if (url) URL.revokeObjectURL(url); url = ''; blob = null; img.removeAttribute('src'); }
  function strike(k) { pose = k; X.anim = POSES[k]; X.face = FACE[POSES[k]] || (k ? 'open' : 'happy'); }
  async function take() {
    if (busy) return; busy = true; audio.play?.('check'); w.render(0); // drawn and read in one breath: the picture is there only until the next one
    blob = await new Promise(r => pad.toBlob(r, 'image/jpeg', 0.93)); busy = false; flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on'); if (!blob || !on) return; url = URL.createObjectURL(blob); img.src = url; share.hidden = !win.navigator.canShare?.({ files: [file()] }); print.classList.add('is-on');
  }
  const file = () => new File([blob], 'echo-isles.jpg', { type: 'image/jpeg' });
  const act = {
    close: () => close(), take, pose() { strike((pose + 1) % POSES.length); for (const i of store.state.team.walk) { const B = pack()?.at?.(i); if (B && !B.busy) B.do(pose % 2 ? 'happy' : 'hop'); } audio.play?.('tap'); }, again: wipe,
    save() { const a = document.createElement('a'); a.href = url; a.download = 'echo-isles.jpg'; a.click(); const b = $('[data-p=save]'); b.lastChild.textContent = t('say.saved'); setTimeout(() => { b.lastChild.textContent = t('photo.save'); }, 2200); },
    share: () => win.navigator.share({ files: [file()] }).catch(() => {}),
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) act[b.dataset.p](); else if (e.target === print) wipe(); });

  function close() { if (!on) return; on = false; wipe(); P.clear(); X.anim = null; X.face = undefined; /* null would mean: no face ever again */ const f = done; done = null; f?.(); }
  return {
    get on() { return on; }, close,
    open(f) { done = f; on = true; V.yaw = me.yaw + Math.PI + 0.35; V.pitch = 0.1; V.dist = Math.max(3.4, 3.9 / Math.max(0.8, cam.camera?.aspect || w.camera.aspect) * 1.3); strike(0); cam.glide(0.9); },
    frame(dt) { // the lens never goes into the ground or into a hill
      o.x = me.x; o.y = me.y; o.z = me.z; o.yaw = V.yaw; o.pitch = V.pitch; o.dist = V.dist; o.up = V.dist < 3 ? 1.2 : 0.95; o.side = 0; cam.orbit(o, dt, 9); const c = w.camera.position, l = pack(); for (const i of store.state.team.walk) l?.at?.(i)?.lookAt?.(c.x, c.y, c.z);
    },
    dispose() { on = false; if (url) URL.revokeObjectURL(url); pad.removeEventListener('pointerdown', down); pad.removeEventListener('wheel', wheel); for (const [n, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) win.removeEventListener(n, f); el.remove(); },
  };
}

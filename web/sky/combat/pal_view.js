// The one that goes with you, as you see it in a fight: its own body where the rules have it (rt_pal.js), its life right under yours,
// and the name of what it does on a small sign above it. The body belongs to echo/pack.js, which takes it back when the fight is over.
import { express, fall } from './view_beast.js';
import { nameOf } from '../echo/rules/grow.js';
import { ready } from './view_ready.js';

export function createPalView({ root, w, word, lang, body }) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./pal_view.css', import.meta.url).href; document.head.append(css);
  const box = document.createElement('div'), sign = document.createElement('div'); box.className = 'rt-pal'; sign.className = 'rt-palsign';
  box.innerHTML = '<div class="rt-life"><i></i><b></b></div><small></small>'; root.append(box, sign);
  const [bar, beat] = [box.querySelector('i'), box.querySelector('b')], line = box.querySelector('small'), at = w.camera.position.clone();
  let seen = null, off = null, B = null, left = 0, was = '', down = false;
  const say = (s, ms) => { sign.textContent = s; left = ms; };
  function end() { if (!seen) return; if (B?.body && down) B.do?.('idle'); seen = B = off = null; down = false; left = 0; box.classList.remove('on', 'down'); sign.classList.remove('on'); }
  function frame(F, dt, a, events) {
    const c = F?.companions.find(q => q.pal); if (!c) return end();
    if (seen !== c) { end(); seen = c; box.classList.add('on'); }
    for (const e of events) if (e.type === 'pal' && e.pal === c) {
      if (e.what === 'skill') say(e.name[lang() === 'zh' ? 1 : 0], 1.5);
      else if (e.what === 'fall') say(word('Worn out', '倒下了'), 2.2);
      else if (e.what === 'hurt') B?.mood?.('worried');
    }
    bar.style.transform = `scaleX(${c.hp / c.max})`; beat.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (c.next - F.t) / 8))})`; box.classList.toggle('down', !c.hp);
    const text = c.hp ? `${nameOf(c, lang() === 'zh')}  ${Math.ceil(c.hp)}` : word('Back after the fight', '战斗后就回来'); if (text !== was) line.textContent = was = text;
    left -= dt;
    B = body(c.id); if (!B?.root || !Number.isFinite(c.x)) return;
    const r = B.root.position; if (!off) off = { x: r.x - c.x, y: r.y - c.y, z: r.z - c.z }; // it runs from where it was, it does not jump
    if (Math.hypot(off.x, off.z) > 12) off.x = off.y = off.z = 0;
    const k = Math.exp(-5 * dt); off.x *= k; off.y *= k; off.z *= k;
    if (!off.last || Math.hypot(c.x - off.last.x, c.z - off.last.z) > 3) off.last = { x: c.x, y: c.y, z: c.z };
    const q = off.last, m = 1 - Math.exp(-18 * dt); q.x += (c.x - q.x) * m; q.y += (c.y - q.y) * m; q.z += (c.z - q.z) * m;
    const lunge = c.cue ? Math.sin(Math.min(1, Math.max(0, c.cue.t - c.cue.duration * .7) / .3) * Math.PI) * .55 : 0;
    let yaw = B.root.rotation.y; const d = Math.atan2(Math.sin(c.yaw - yaw), Math.cos(c.yaw - yaw)); yaw += d * (1 - Math.exp(-12 * dt));
    B.place(q.x + off.x + Math.sin(yaw) * lunge, q.y + off.y, q.z + off.z + Math.cos(yaw) * lunge, yaw); B.root.visible = true; B.fade?.(1);
    B.walk(c.hp ? c.moving || Math.min(5, Math.hypot(off.x, off.z) * 4) : 0);
    if (!c.hp) { if (!down) { down = true; fall(B); } } else { if (down) { down = false; B.do('idle'); } express(B, c, null, dt); }
  }
  function project() { // after the camera stands where it stands
    const on = left > 0 && B?.root && ready(B, w); let shown = false;
    if (on) { at.setFromMatrixPosition(B.root.matrixWorld); at.y += Math.max(.7, (B.h || .6) * (B.size || 1) / (B.tall || 1)) + .3; at.project(w.camera);
      shown = Math.abs(at.z) <= 1 && Math.abs(at.x) < .98 && Math.abs(at.y) < .9;
      if (shown) sign.style.transform = `translate(-50%,-100%) translate(${Math.round((at.x + 1) * root.clientWidth / 2)}px,${Math.round((1 - at.y) * root.clientHeight / 2)}px)`; }
    sign.classList.toggle('on', shown);
  }
  return { frame, project, dispose() { end(); css.remove(); box.remove(); sign.remove(); } };
}

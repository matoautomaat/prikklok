// WOLKENTUIN: how the hidden princesses talk with you: one balloon at a time, and now and then a question with two small answers. No page, nothing stops.
//   const K = createTalk({ ui, t, w, me })     await K.say(who, [en, zh], sec)     await K.ask(who, line, [yes, no]) -> true, false, or null when you walk on; with three answers which one: 0, 1, 2     K.update(dt)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { hypot, abs, max } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const CSS = '.sky[data-view=book] .tl-layer{visibility:hidden}.tl-b{position:absolute;left:0;top:0;max-width:min(66vw,300px);padding:8px 14px 9px;border-radius:18px;background:rgba(255,252,243,.95);color:#3b3344;font:500 15.5px/1.38 var(--serif,serif);text-align:center;text-wrap:balance;box-shadow:0 3px 14px rgba(40,40,80,.22);opacity:0;transition:opacity .25s;will-change:transform;pointer-events:none}.tl-b.is-on{opacity:1}.tl-b::after{content:"";position:absolute;left:calc(50% + var(--tail,0px));bottom:-6px;width:13px;height:13px;margin-left:-6px;background:inherit;transform:rotate(45deg);border-radius:3px}.tl-b.is-high::after{bottom:auto;top:-6px}.tl-b.is-low{width:max-content;text-wrap:balance}.tl-b.is-low::after,.tl-b.is-side::after{display:none}'
  + '.tl-q{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 25%);transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;width:max-content;max-width:calc(100vw - 20px);gap:10px;pointer-events:none}.tl-q button{pointer-events:auto;min-height:44px;padding:9px 18px;border:0;border-radius:22px;background:rgba(255,252,243,.96);color:#3b3344;font:600 15px/1.2 var(--sans,sans-serif);white-space:nowrap;box-shadow:0 3px 14px rgba(40,40,80,.25)}.tl-q button:first-child{background:#e8738f;color:#fff}.tl-q button:focus-visible{outline:3px solid #ffd978}@media (orientation:landscape){.tl-q{bottom:calc(env(safe-area-inset-bottom,0px) + 14%)}}';
let css = 0, sheet = null;
import { clearOf } from './clear.js';
export const lasts = (t, l) => clamp(1.8 + t.of(l).length * (t.lang === 'zh' ? .17 : .055), 2.6, 6.5);
export function createTalk({ ui, t, w, me, top = () => 56, reach = 7, low = () => false }) { // reach: a question ends when you are further off than this, m. low(): a lens close to the faces is at work: the words stand under the picture, not over a head
  const V = new THREE.Vector3(), nap = s => new Promise(r => setTimeout(r, s * 1000)); let layer = null, b = null, q = null, look = 0, line = null;
  function open() { if (layer) return; if (!css++) { sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); } layer = ui.layer('tl-layer'); }
  function hush() { look = 0; if (b) { b.who?.talk?.(false); b.e.remove(); b = null; } }
  function say(who, line, sec = lasts(t, line), reach = 16) { /* reach: from how far you can read it; someone who calls from high up may be above the picture: then it hangs at its edge */ open(); hush(); const e = document.createElement('div'); e.className = 'tl-b'; e.textContent = t.of(line); layer.append(e); b = { e, who, T: sec, reach }; if (who?.talk && who.on) who.talk(true); return nap(sec + .1); }
  function ask(who, line, answers, tap) { // tap(which): in the tap itself, for a phone that gives sound only then
    open(); q?.end(null); say(who, line, 60); return new Promise(done => {
      const e = document.createElement('div'); e.className = 'tl-q'; const end = v => { if (!q || q.e !== e) return; e.remove(); q = null; hush(); done(v); }; q = { e, who, end, x: me.x, z: me.z, far: max(7, hypot((who?.x ?? me.x) - me.x, (who?.z ?? me.z) - me.z) + 3) }; // asked from far off by a name: walk to him and it stays; asked beside him: seven metres is walking on
      answers.forEach((a, i) => { const k = document.createElement('button'); k.type = 'button'; k.textContent = t.of(a); k.onclick = ev => { ev.stopPropagation(); tap?.(i); end(answers.length > 2 ? i : i === 0); }; e.append(k); }); layer.append(e);
    });
  }
  return {
    say, ask, hush, get on() { return !!b; }, get asks() { return !!q; }, stop() { q?.end(null); hush(); },
    update(dt) {
      const far = o => hypot((o.x ?? me.x) - me.x, (o.z ?? me.z) - me.z); if (q && (far(q.who ?? me) > Math.min(reach, q.far) || far(q) > reach)) q.end(null); /* whoever walks with you is never far: then it counts from where the question was asked */
      if (!b) return; if ((b.T -= dt) < 0) return hush(); const h = b.who?.at?.('head') ?? b.who, W = innerWidth, H = innerHeight; if (!h) return; V.set(h.x, h.y + (b.who?.aloft ? 1.25 : .22), h.z).project(w.camera); const under = low(); b.e.classList.toggle('is-low', under); if (under) { b.e.classList.add('is-on'); b.e.classList.remove('is-high', 'is-side'); b.e.style.transform = `translate(${W / 2}px,${H - (W > H ? 16 : 168)}px) translate(-50%,-100%)`; return; } const seen = V.z < 1 && (abs(V.x) < 1.1 || b.reach > 16), on = far(h) < b.reach && (seen || b.reach <= 16) /* she stands beside you or behind the camera: you read it all the same */, hw = b.e.offsetWidth / 2 + 8; b.e.classList.toggle('is-on', on); const sy = (1 - V.y) / 2 * H, tall = b.e.offsetHeight, high = sy - 12 < tall + top(); b.e.classList.toggle('is-high', on && seen && high); b.e.classList.toggle('is-side', on && !seen);
      if (on) {
        if ((look -= dt) <= 0) { look = .3; const at = q => { const l = document.querySelector?.(q), r = l && !l.hidden && l.getBoundingClientRect?.(); return r?.width ? r : null; }; line = at('.qu-line') || at('.sky-mini'); /* no quest: the small map alone */ }
        const side = V.x * (V.z < 1 ? 1 : -1) < 0 ? -9 : 9, y = !seen ? tall + (H > W ? 218 : 160) /* at her side of the picture, under the quest and the round buttons */ : high && b.reach > 16 ? tall + max(top(), sy + 44) /* under who calls, not over them */ : clamp(sy - 12, tall + top(), H - 150), free = 50 * clamp(((H > W ? 194 : 102) - y + tall) / 24, 0, 1); // as high as the round buttons on the right: beside them, not over them
        const o = clearOf(clamp(((seen ? V.x : side) + 1) / 2 * W, hw, max(hw, W - hw - free)), y, b.e.offsetWidth / 2, tall, line, W, seen ? sy : H);
        b.e.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-100%)`; b.e.style.setProperty?.('--tail', o.tail.toFixed(0) + 'px');
      }
    },
    dispose() { q?.end(null); hush(); if (layer) { layer.remove(); layer = null; if (!--css) sheet.remove(); } },
  };
}

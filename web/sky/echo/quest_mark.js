// WOLKENTUIN: you can always see where the quest is. One golden drop with a mark in it: over the place itself, seen through trees and hills, with the metres;
// at the edge of the picture with an arrow when it is beside or behind you. From 11 m on it fades and at 7 m it is gone: the last bit you find yourself.
// Is the step in another land, then it hangs over the travel ship and says the name of that land. The same sign stands on both maps and on the map of the ship.
//   createQuestMark({ C, w, me, ui, root, t, here, quest(), hide() }) -> { spot: where to go now or null, on, metres, text: what the line under the map says, dispose() }
//     quest(): the quest in the line (quest.js: now)     hide(): a fight, a film, indoors, a page
import { spotOf } from './quest_place.js';
import { GOLD, PIN } from './quest_sign.js';
import { HERD } from '../places/turtle.js';

export const NEAR = 7, FULL = 11;
export const fade = d => Math.max(0, Math.min(1, (d - NEAR) / (FULL - NEAR)));
export const landName = (k, t) => t.of(HERD[k]?.name || ['', '']);
// where it comes on the screen: over the place, or on the rim of the picture with the way it points. u, v: -1..1 as the camera sees it, back: it is behind you.
// box: what stays free of it, [left, top, right, bottom]; map: the corner of the small map and the line under it, [right, bottom]
// side: where it stood last below (-1 left, 1 right): right behind you it stays there, it does not flip to and fro
export function onScreen(u, v, back, W, H, box, map, side = 0) {
  const turn = Math.abs(u) * W / H; // how far beside you, however high or deep it lies
  if (back) { const l = Math.hypot(u, v) || 1; u = -u / l * 9; v = -Math.max(.4, Math.abs(v / l)) * 9; } // behind you: always at the side or below
  let x = (u + 1) / 2 * W, y = (1 - v) / 2 * H; const [L, T, R, B] = box, cx = W / 2, cy = (T + H - B) / 2, dx = x - cx, dy = y - cy, k = Math.min(1, (dx > 0 ? W - R - cx : cx - L) / Math.max(1e-6, Math.abs(dx)), (dy > 0 ? H - B - cy : cy - T) / Math.max(1e-6, Math.abs(dy)));
  if (!back && y > H - B && y < H && x >= L && x <= W - R) { // you see the place, low in the picture: the drop stays on it. Only the corners are for the thumbs
    const mid = H > W ? 1 : Math.max(0, Math.min(1, Math.min(x - W * .155, W * .76 - x) / (W * .07))), low = H - B + (H * .72 - H + B) * mid, y0 = y; y = Math.min(y, low); return { x, y, rim: y0 > low + 1, side, turn: Math.PI / 2 };
  }
  const rim = k < 1; if (rim) { x = cx + dx * k; y = cy + dy * k; if (y > H - B - 1) { side = side && turn < .6 ? side : dx < 0 ? -1 : 1; x = side < 0 ? L : W - R; } /* below: at the side you turn to, never beside your own figure */ } if (map && x < map[0] && y < map[1]) { if (map[1] < H - B || rim && map[1] < H * .54 /* lying: just between the line and the thumb */) y = map[1]; else x = map[0]; } return { x, y, rim, side, turn: Math.atan2(dy, dx) };
}
// it makes way for what is named or pressed there (the name with its button, a speech balloon): up, over it; when there is no room up there (a hint at the top), under it. half: half its width; up, down: how far it reaches from y; boxes: [{ left, top, right, bottom }]
export function aside(x, y, half, up, down, boxes, top = 0, out = { x: 0, y: 0 }) {
  let under = false; const y0 = y; for (let n = 0; n < 8; n++) { let hit = false; for (const b of boxes) if (x + half > b.left && x - half < b.right && y + down > b.top && y - up < b.bottom) { hit = true; const over = b.top - down - 6; if (!under && over - up >= top) y = over; else if (!under) { under = true; y = y0; break; } /* no room above: from its own place downward, never to and fro */ else y = b.bottom + up + 6; } if (!hit) break; }
  out.x = x; out.y = y; return out;
}
// the small buttons at the right: a drop beside them stays on its place and only its words move in, up to the returned x; 0: the drop itself has to make way
export function besides(x, y, half, tall, edge, W) { let to = W; for (const b of edge) if (y > b.top - 4 && y - tall < b.bottom + 4) to = Math.min(to, b.left - 2); return x + 20 < to ? to : 0; }
const CSS = `.qm{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;opacity:0;pointer-events:none;will-change:transform}.qm[hidden]{display:none}.qm>div{position:absolute;left:0;bottom:0;display:flex;flex-direction:column;align-items:center;transform:translateX(-50%)}
.qm svg{display:block;width:30px;height:30px;filter:drop-shadow(0 0 1.500px #fff8dc) drop-shadow(0 2px 3px rgba(8,22,34,.55))}.qm b{font:inherit}.qm u{text-decoration:none}.qm span{order:-1;margin-bottom:2px;padding:1px 8px 2px;border-radius:10px;font:700 12.500px/1.300 var(--sans);white-space:nowrap;text-align:center;color:#ffe9b0;background:rgba(16,34,52,.62);text-shadow:0 1px 2px rgba(8,22,34,.8)}
.qm.is-rim>div{bottom:auto;top:0;transform:translate(-50%,-50%)}.qm.is-rim b{display:none}.qm.is-rim svg{width:26px;height:26px}.qm>i{position:absolute;display:none;width:0;height:0;left:-5px;top:-8px;border:8px solid transparent;border-left:11px solid ${GOLD};border-right:0;transform-origin:5px 8px;filter:drop-shadow(0 0 1px #4a2b04)}.qm.is-rim>i{display:block}
.sky.is-quiet .qm,.sky:not([data-view=play]) .qm,.sky.is-away .qm{visibility:hidden}
.sky-mini-pin.is-quest{width:20px;height:20px;margin:-19px 0 0 -10px;border-radius:0;background:none;box-shadow:none;z-index:3}.sky-mini-pin.is-quest svg{width:100%;height:100%;filter:drop-shadow(0 0 1px #fff)}.sky-mini-pin.is-quest.is-far{opacity:1;margin:-10px 0 0 -10px}.sky-mini-pin.is-quest b{position:absolute;display:none;left:50%;top:50%;width:0;height:0;margin:-5px 0 0 12px;border:5px solid transparent;border-left:7px solid ${GOLD};border-right:0;transform-origin:-12px 5px;transform:rotate(var(--turn,0rad));filter:drop-shadow(0 0 1px #4a2b04)}.sky-mini-pin.is-quest.is-far b{display:block}
@media (min-width:600px) and (min-height:600px){.qm svg{width:36px;height:36px}.qm span{font-size:14px}.sky-mini-pin.is-quest{width:26px;height:26px;margin:-25px 0 0 -13px}.sky-mini-pin.is-quest.is-far{margin:-13px 0 0 -13px}}`;

export function createQuestMark(X) {
  const { C, w, me, ui, root, t, here, quest, hide } = X, doc = root.ownerDocument, win = doc.defaultView, V = w.camera.position.clone(), css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css);
  const layer = ui.layer('qm-layer'), e = doc.createElement('div'); e.className = 'qm'; e.hidden = true; e.innerHTML = `<i></i><div>${PIN}<span><b></b><u></u></span></div>`; layer.append(e); const arrow = e.firstChild, name = e.querySelector('b'), words = e.querySelector('u');
  let spot = null, on = false, wait = 0, d = 0, flat = 0, last = '', was = '', a = 0, W = 0, H = 0, box = [0, 0, 0, 0], map = null, rim = null, side = 0, push = 0, low = 0, same = 9, half = 30, tall_ = 50; const free = { x: 0, y: 0 }, boxes = [], edge = [], all = [], AWAY = '.sky-mini:not([hidden]), .qu-line:not([hidden]), .pl-ride, .sky-act.is-on, .sky-act.is-on .sky-tag, .tl-b.is-on, .sky-wish.is-on, .sky-say.is-on', EDGE = '.sky-tools button, .rt-mini, .on-btn, .ch-btn.is-on, .da-btn';
  const far = () => { const x = spot.x - me.x, z = spot.z - me.z, y = spot.y - me.y; flat = Math.hypot(x, z); d = Math.hypot(flat, Math.abs(y) > 3 ? y : 0); }; // a cage above your head is not here yet
  const metres = () => (t.lang === 'zh' ? `${Math.round(d)}米` : `${Math.round(d)} m`), text = () => (spot ? (spot.away ? `${landName(spot.land, t)} · ` : '') + metres() : '');
  function measure() { W = win.innerWidth; H = win.innerHeight; const tall = H > W, m = root.querySelector('.sky-mini:not([hidden])')?.getBoundingClientRect?.(), l = root.querySelector('.qu-line:not([hidden])')?.getBoundingClientRect?.(), r = root.querySelector('.pl-ride')?.getBoundingClientRect?.() /* the button to ride, by the line */; box = [54, tall ? 118 : 56, 54, tall ? H * .42 : H * .57]; map = m || l ? [Math.max(m?.right || 0, l?.right || 0, r?.right || 0) + Math.max(40, (e.lastChild.offsetWidth || 0) / 2 + 6), Math.max(m?.bottom || 0, l?.bottom || 0, r?.bottom || 0) + 52] : null; } // the thumbs keep their corners
  function settle() { const l = root.querySelector('.qu-line'); if (!l) return; if (l.hidden) { low = same = 0; return; } if (same > 3) return; const b = Math.round(l.getBoundingClientRect().bottom); same = b !== low ? 0 : l.lastChild?.lastChild?.textContent ? 9 : same + 1; low = b; } // first the line with its metres stands, then the drop comes beside it
  function around() { boxes.length = 0; for (const o of root.querySelectorAll?.(AWAY) || []) { const b = o.getBoundingClientRect(); if (b.width) boxes.push(b); } edge.length = 0; for (const o of root.querySelectorAll?.(EDGE) || []) { const b = o.getBoundingClientRect(); if (b.width && b.left > W / 2) edge.push(b); } const own = e.lastChild; half = (own.offsetWidth || 60) / 2 + 3; tall_ = own.offsetHeight || 50; all.length = 0; all.push(...boxes, ...edge); if (map) map[1] -= 25; } // what it makes way for; it may stand close under the line
  const stop = ui.each(dt => {
    if ((wait -= dt) <= 0) { wait = .25; spot = spotOf(quest(), C, here); if (spot && !spot.away) { const g = C.cow && spot.x < C.cow.gates[1].x && X.parts?.resto?.road?.next; /* the long road on the Peak, only for what lies at its end: from stone to stone, a shut gate first */ spot.stage = g || null; spot.way = g ? { x: g.x, y: g.y ?? 0, z: g.z, leap: g.at === 'stone' || g.at === 'forge' } : X.parts?.snow?.conductor?.step?.(spot.step) || spot.way; } /* up in the air: the next thing to jump to */ on = !!spot && !hide(); settle(); if (on) { far(); measure(); around(); const k = text(); if (k !== last) { last = k; name.textContent = spot.away ? landName(spot.land, t) + ' · ' : ''; words.textContent = metres(); } /* on the rim only the metres: the line under the map has the name */ } }
    if (on) far(); const to = on && same > 3 ? fade(d) : 0; a += (to - a) * Math.min(1, dt * 7); if (a < .02 && !to) { a = 0; if (!e.hidden) e.hidden = true; return; } if (!spot) return; if (e.hidden) e.hidden = false;
    w.camera.updateMatrixWorld(); // a wall behind you just pushed the lens closer
    const go = spot.stage; /* the drop hangs over the next piece of a road that bends; the metres stay those to the end */ if (go) V.set(go.x, (go.y ?? 0) + 2.2, go.z); else V.set(spot.x, spot.y + spot.up, spot.z); V.applyMatrix4(w.camera.matrixWorldInverse); const back = V.z > -1e-4; V.applyMatrix4(w.camera.projectionMatrix); const s = onScreen(V.x, V.y, back, W, H, box, map, side); side = s.side; const right = s.rim ? 0 : besides(s.x, s.y, half, tall_, edge, W); aside(s.x, s.y, s.rim ? Math.max(half, 26) : half, s.rim ? tall_ / 2 : tall_, s.rim ? tall_ / 2 : 0, right ? boxes : all, 8, free);
    if (s.rim !== rim) { rim = s.rim; e.classList.toggle('is-rim', rim); } if (rim) arrow.style.transform = `rotate(${s.turn.toFixed(2)}rad) translateX(17px)`;
    const k = `translate3d(${free.x.toFixed(1)}px,${free.y.toFixed(1)}px,0)`; if (k !== was) { was = k; e.style.transform = k; } e.style.opacity = a.toFixed(2);
    const p = Math.round(Math.max(0, half + 4 - free.x) - Math.max(0, free.x + half + 4 - (right || W))); if (p !== push) { push = p; e.lastChild.lastChild.style.transform = p ? `translateX(${p}px)` : ''; } // at the edge the words move in, the drop stays
  });
  return { get spot() { return spot; }, get on() { return on; }, get metres() { return spot ? d : null; }, get text() { return on ? text() : ''; }, el: e, dispose() { stop(); layer.remove(); css.remove(); spot = null; on = false; } };
}

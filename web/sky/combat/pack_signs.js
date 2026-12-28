// PACKS: over the leader of a pack a small crown with one dot for each of them, so you see from far how many they are. No words.
//   const signs = createPackSigns({ C, w, root })     signs.update(dt, on, list, mood, p)     mood(o) -> 'red' | 'yellow' (aggro.js)
// Red: they attack first; gold: only when you do. Nothing in a fight: there the leader wears its crown (view_signs.js) and everybody has a bar.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { clear } from '../camera.js';
import { moved } from './moods.js';

const FROM = 9, TO = 46, MANY = 4, EVERY = .25, INKS = { red: '#ff6a55', yellow: '#ffd43b' };
export function signOf(n, mood = 'yellow') { // the crown of the leader and under it one dot for each of them
  const c = INKS[mood] || INKS.yellow, w = 8 + n * 9, m = Math.max(w, 34), x = m / 2; let dots = ''; for (let i = 0; i < n; i++) dots += `<circle cx="${x + (i - (n - 1) / 2) * 9}" cy="23" r="${i ? 2.7 : 3.6}"/>`;
  return `<svg viewBox="0 0 ${m} 30" width="${m}" height="30" aria-hidden="true"><g fill="${c}" stroke="#2b1a10" stroke-width="3.200" stroke-linejoin="round" paint-order="stroke"><path d="M${x - 9} 14.500V4.500l5 4.200L${x} 2l4 6.700 5-4.200v10Z"/>${dots}</g></svg>`;
}
export function createPackSigns({ C, w, root }) {
  const box = document.createElement('div'), pool = [], v = new Vector3(), near = [], open = new Map(); let next = 0, cw = root.clientWidth, ch = root.clientHeight; box.className = 'rt-packs'; box.setAttribute('aria-hidden', 'true'); root.append(box);
  const eye = new ResizeObserver(([e]) => { cw = e.contentRect.width; ch = e.contentRect.height; }); eye.observe(root);
  const high = o => o.b.y + Math.max(.6, (o.b.h || .6) * 1.15) + .3;
  function look() { // is nothing solid between the lens and it? A few times a second is enough
    const e = w.camera.matrixWorld.elements, skip = clear.skip; clear.skip = false; open.clear(); for (const o of near) open.set(o, clear(C, e[12], e[13], e[14], o.b.x, high(o), o.b.z) > .93); clear.skip = skip;
  }
  return {
    update(dt, on, list, mood, p) {
      near.length = 0; if (on) for (const o of list) { if (!o.wild.chief || !o.B || o.bye || o.out || o.inCombat || o.lent || o.fade < .45) continue; const d = Math.hypot(o.b.x - p.x, o.b.y - p.y, o.b.z - p.z); if (d < TO) { o.signAt = d; near.push(o); } }
      near.sort((a, b) => a.signAt - b.signAt); near.length = Math.min(near.length, MANY); if ((next -= dt) <= 0) { next = EVERY; look(); } let n = 0;
      for (const o of near) {
        if (!open.get(o)) continue; v.set(o.b.x, high(o), o.b.z).project(w.camera); if (v.z > 1 || Math.abs(v.x) > .97 || Math.abs(v.y) > .97) continue;
        let el = pool[n]; if (!el) { el = pool[n] = document.createElement('i'); box.append(el); } n++;
        const key = o.wild.herd + mood(o); if (el._k !== key) { el._k = key; el.innerHTML = signOf(o.wild.herd, mood(o)); } if (el._o !== true) { el._o = true; el.hidden = false; }
        const k = .72 + .38 * Math.min(1, Math.max(0, 1 - (o.signAt - FROM) / (TO - FROM))), up = o.signAt < 14 ? 20 : 0; // near: over the mark of who attacks first (combat/moods.js)
        const x = Math.round((v.x + 1) * cw / 2), y = Math.round((1 - v.y) * ch / 2 - up); if (moved(el, x, y, k, .03)) el.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px) scale(${k.toFixed(2)})`; const fade = Math.round(Math.min(1, (TO - o.signAt) / 6) * 10) / 10; if (el._f !== fade) el.style.opacity = el._f = fade;
      }
      for (; n < pool.length; n++) if (pool[n]._o) { pool[n]._o = false; pool[n].hidden = true; }
    },
    get shown() { return pool.filter(e => e._o).length; }, dispose() { eye.disconnect(); box.remove(); },
  };
}

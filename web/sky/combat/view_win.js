// The good ending. In the world: it lies still, goes in a soft puff (view_impact.js), and its strength comes over to you as
// small lights.
// On the screen: one small card with what you got. No button to close it, nothing to choose, it goes by itself.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { glyph } from './glyph.js';
import { stoneArt } from '../echo/craft_art.js'; // the same small pictures as on the page where you make lanterns

const { sin, cos, PI, min, max } = Math, cream = 0xfff3d6, gold = 0xffd873;
export const PUFF = .55, LIGHTS = 10, SHOW = 4200; // seconds after the last blow; how many lights; how long the card stays

export function createFarewell(ink) {
  const a = new T.Vector3(), b = new T.Vector3(), v = new T.Vector3(), gone = new Map(); let fight = null, t = 0;
  const reset = F => { fight = F; t = 0; gone.clear(); };
  function draw(F, dt, { low, reduced, height, chest, leaves = () => true }) {
    if (F !== fight) reset(F);
    if (F?.result !== 'win') return;
    t += dt; const u = t - PUFF;
    if (u < 0) return;
    for (const e of F.enemies) {
      if (e.hp > 0 || !gone.has(e) && !leaves(e)) continue;
      const h = height(e) * .7;
      if (!gone.has(e)) {
        gone.set(e, u); a.set(e.x, e.y + h, e.z);
        if (!reduced) for (let i = 0; i < (low ? 7 : 15); i++) { const q = i * 2.4; ink.speck(a, v.set(sin(q) * 1.3, .5 + (i % 4) * .35, cos(q) * 1.3), i % 3 ? cream : gold, .5 + (i % 5) * .07, .07 + (i % 3) * .03, -.6); }
      }
      // Rounds of cloud that open and thin out.
      const k = min(1, (u - gone.get(e)) / .55), thin = 1 - k;
      if (thin > 0) for (let i = 0; i < (reduced ? 1 : 3); i++) ink.loop(e, h * (.35 + i * .55) + k * .35, .22 + (.75 - i * .16) * (1 - thin * thin), (.3 - i * .05) * thin + .01, i === 1 ? cream : 0xffffff, .62 * thin, i * 2 + u * 1.5);
    }
    if (reduced) return;
    // Lights: up out of the puff, then in one bend to your chest, each a moment after the other.
    const e = F.primary, n = low ? LIGHTS / 2 : LIGHTS;
    for (let i = 0; i < n; i++) {
      const s = (u - .04 - i * .018) / .4; if (s <= 0 || s >= 1) continue;
      const at = (out, s) => { const q = i * 2.4, r = .55 * sin(s * PI); out.set(e.x, e.y + height(e) * .8, e.z).lerp(chest, s * s); out.x += sin(q) * r; out.z += cos(q) * r; out.y += (.55 + (i % 3) * .22) * sin(s * PI); return out; };
      at(a, s); at(b, max(0, s - .09)); ink.stroke(b, a, .075, gold, .9, .03); ink.stroke(b, a, .03, 0xffffff, 1, .02);
    }
  }
  return { draw, reset };
}

const RANK = ['#fffefa', '#94ef83', '#79bfff', '#d2a7ff', '#ffd776', '#ff526e', '#97ffff', '#eed4ff'];
const text = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function createWinCard({ box, t, word, settings, open }) {
  const el = document.createElement('div'); el.className = 'rt-won'; el.hidden = true; box.append(el);
  let timer = 0;
  const hide = () => { clearTimeout(timer); el.hidden = true; el.classList.remove('on'); };
  // xp: number. item: an entry of ITEMS or null. materials: [{ id, n, name, color }], names in the right language.
  function show({ xp = 0, item = null, materials = [] }) {
    hide();
    const rows = [];
    if (xp > 0) rows.push(`<span class="rt-won-xp"><b>+${Math.round(xp)}</b><small>${word('experience', '经验')}</small></span>`);
    if (item) rows.push(`<button type="button" class="rt-won-item" style="--jewel:${RANK[item.rarity] || RANK[0]}"><i>${glyph(item.family, item.tint)}</i><b>${text(t.of(item.name))}</b></button>`);
    for (const m of materials.slice(0, 2)) rows.push(`<span class="rt-won-stuff" style="--jewel:${text(m.color)}"><i>${stoneArt(m.id)}</i><b>${text(m.name)}</b><small>×${m.n | 0}</small></span>`);
    el.innerHTML = `<strong role="status">${word('You won', '胜利')}</strong><div>${rows.join('')}</div>`;
    el.classList.toggle('calm', !!settings.reduced);
    [...el.lastChild.children].forEach((r, i) => r.style.setProperty('--i', i));
    const b = el.querySelector('button'); if (b) b.onclick = () => { hide(); open(item.id); };
    el.hidden = false; void el.offsetWidth; el.classList.add('on');
    timer = setTimeout(() => { el.classList.remove('on'); timer = setTimeout(hide, 420); }, item ? SHOW + 1200 : SHOW);
  }
  return { show, hide, dispose() { hide(); el.remove(); } };
}

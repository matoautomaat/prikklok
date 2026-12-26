// The numbers that jump out of a blow, and the two life bars that feel it too. Beside the animal, never over its face; a new one
// pushes the older ones up. Its own clock: the last number of a fight also gets to fly.
import { BY_ID } from '../echo/rules/species.js';

const LIFE = 820, SLOTS = 10, KEEP = 25, JOIN = 520; // ms; how many at once; pixels between two of a stack; light cuts so close together count on in one number
export const classOf = e => e.type !== 'hit' ? '' : e.to?.hp <= 0 && e.combo && e.to.id !== 'echo' ? 'last' : e.answer && !e.braced ? 'answer' : e.crit ? 'crit' : e.broke || e.tier === 'heavy' ? 'heavy' : e.tier === 'third' ? 'third' : e.tier === 'tick' ? 'tick' : e.braced ? 'braced' : '';
// How big at this moment (0..1 of its life): out in one jump, a little too far, then it stands.
export const pop = u => u < .06 ? .4 + 1.2 * (u / .06) : u < .19 ? 1.6 - .6 * (u - .06) / .13 : 1;

// THE HUNDRED WICKS: ten times as large, 4.2k instead of 4200, at most eight at once, all blows on one body within .2 s in one number.
export const tenfold = n => { const v = Math.ceil(n) * 10; return v < 1000 ? '' + v : (Math.floor(v / 100) / 10).toFixed(1).replace('.0', '') + 'k'; };
const CROWD = 8, HEAP = 200, demon = o => !!BY_ID[o?.species]?.demon;

export function createNumbers({ field, camera, settings, clock = () => performance.now() }) {
  const at = camera.position.clone(), list = []; let turn = 0, tens = false; const text = n => tens ? tenfold(n) : Math.ceil(n);
  // Away from the one who strikes when he stands beside it in the picture; otherwise left and right in turn.
  function aside(e) {
    const f = e.from; if (f) { const x = at.set(e.x, e.y + .6, e.z).project(camera).x - at.set(f.x, f.y + .6, f.z).project(camera).x; if (Math.abs(x) > .1) return x > 0 ? 1 : -1; }
    return turn++ % 2 ? 1 : -1;
  }
  function add(e) {
    if (!e.amount || !['hit', 'hurt', 'heal', 'shield'].includes(e.type)) return;
    if (demon(e.to) || demon(e.from)) tens = true; const now = clock(), kind = classOf(e), id = e.type === 'hit' ? e.to?.id : e.type;
    // Burning ticks beside a burning number: count on in the one that is still there.
    // Light cuts too: one number that grows, not three that hide the animal.
    const same = (kind === 'tick' || !kind && e.combo) && list.find(m => m.id === id && m.kind === kind && now - m.start < (kind ? 420 : JOIN));
    const heap = tens && e.type === 'hit' && list.find(m => m.id === id && now - m.start < HEAP);
    if (heap) { heap.sum += e.amount; if (kind && kind !== 'tick' && heap.kind !== 'last') { heap.kind = kind; heap.el.className = 'rt-number hit ' + kind; } heap.el.textContent = text(heap.sum); return; }
    if (same) { same.sum += e.amount; if (!kind) same.start = now - LIFE * .07; same.el.textContent = text(same.sum); return; }
    let m = list.length < (tens ? CROWD : SLOTS) ? null : list.reduce((a, b) => a.start < b.start ? a : b);
    if (!m) { const el = document.createElement('span'); field.append(el); list.push(m = { el }); }
    const s = e.to && BY_ID[e.to.species]?.stages[e.to.stage ? 1 : 0], side = e.type === 'hit' ? list.find(o => o !== m && o.id === id && now - o.start < 420)?.side || aside(e) : 1;
    for (const o of list) if (o !== m && o.id === id && o.side === side && now - o.start < LIFE) o.up += KEEP + (kind === 'crit' || kind === 'answer' || kind === 'last' ? 7 : 0);
    m.el.className = 'rt-number ' + e.type + (kind ? ' ' + kind : '');
    m.el.textContent = (e.type === 'heal' ? '+' : e.type === 'shield' ? '◇' : '') + text(e.amount);
    Object.assign(m, { id, kind, side, sum: e.amount, start: now, up: 0, lift: 0, under: 0, x: e.x, y: e.y + (e.type === 'hit' ? (e.boss ? 1.3 : (s?.size || 1) * .62) : 1.2), z: e.z, r: e.type === 'hit' ? e.to?.boss ? 1.1 : s?.r || .5 : .42 });
  }
  function draw(cw, ch, busy) {
    const now = clock(), P = camera.projectionMatrix.elements[5];
    for (const m of list) {
      const u = (now - m.start) / LIFE; if (!(u < 1)) { m.el.hidden = true; continue; }
      const far = Math.max(.5, at.set(m.x, m.y, m.z).distanceTo(camera.position)); at.project(camera);
      m.el.hidden = at.z > 1 || at.z < -1; if (m.el.hidden) continue;
      m.lift += (m.up - m.lift) * .3;
      const wide = m.r * P * ch / 2 / far, beside = Math.min(cw * .2, wide) + 20, ease = 1 - (1 - Math.min(1, u * 1.7)) ** 3;
      m.el.hidden = Math.abs(at.x) * cw / 2 > cw / 2 + wide; if (m.el.hidden) continue; // nothing of that body is in the picture: no number stuck to the edge
      const big = m.kind && m.kind !== 'tick', edge = Math.max(big ? 36 : 28, m.el.textContent.length * (big ? 13 : 9)), x = Math.min(cw - edge, Math.max(edge, (1 + at.x) * cw / 2 + m.side * (beside + (settings.reduced ? 0 : 10 * ease))));
      // Under the top bar an older one cannot go higher: then the newer ones wait below it instead of on top of it.
      let above = 0; for (const o of list) if (o !== m && o.id === m.id && o.side === m.side && o.start < m.start && now - o.start < LIFE) above += KEEP + 3;
      m.under += (above - m.under) * (above > m.under ? 1 : .2);
      const y = Math.max(84 + m.under, (1 - at.y) * ch / 2 - m.lift - (settings.reduced ? 8 : 30 * ease));
      if (busy?.(x, y)) { m.el.hidden = true; continue; }
      m.el.style.transform = 'translate(-50%,-50%) translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) scale(' + (settings.reduced ? 1 : pop(u)).toFixed(2) + ')';
      m.el.style.opacity = Math.min(1, (1 - u) * 3.4).toFixed(2);
    }
  }
  return { add, draw, clear() { tens = false; for (const m of list) { m.el.hidden = true; m.start = -1e6; } } };
}
// A pale piece stays behind in the bar and only then runs after it, so you see how much one blow took (<u> in interface.js,
// the waiting is in the css). The bar shivers with it.
export function jolt(bar, e, settings) {
  if (settings.reduced || settings.shake === false || !bar.animate || e.tier === 'tick') return;
  const k = e.type === 'hurt' || e.broke || e.tier === 'heavy' || e.crit || e.answer ? 4 : e.tier === 'third' ? 3 : 1.6;
  bar.animate([0, k, -k * .8, k * .45, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 60 + k * 45, easing: 'ease-out' });
}

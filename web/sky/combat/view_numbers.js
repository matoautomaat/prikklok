// The numbers that jump out of a blow, and the two life bars that feel it too. Beside the animal, never over its face; a new one
// pushes the older ones up. Its own clock: the last number of a fight also gets to fly.
import { BY_ID } from '../echo/rules/species.js';
import { PALETTE } from './view_look.js';
import { greatOf } from './view_force.js';

const LIFE = 820, SHORT = 600, SLOTS = 16, EACH = 4, KEEP = 19, WIDE = 32, JOIN = 520; // ms, for a big one and a small one; how many at once, and beside one body; pixels between two of a stack, small and big; light cuts so close together count on in one number
const BIG = new Set(['crit', 'answer', 'last', 'heavy', 'mighty', 'grand']), HUE = Object.fromEntries(Object.entries(PALETTE).filter(([k]) => k !== 'physical' && k !== 'shadow' && k !== 'gravity').map(([k, p]) => [k, '#' + p[1].toString(16).padStart(6, '0')])); // the dark elements stay pale: they must be read on grass too
const COUNTS = new Set([61, 65]); // many small blows of one spell: one number that counts on
export const classOf = e => e.type !== 'hit' ? e.type === 'hurt' && (e.normal || e.plain) ? 'plain' : '' /* STRIKES */ : e.to?.hp <= 0 && e.combo && e.to.id !== 'echo' ? 'last' : e.answer && !e.braced ? 'answer' : greatOf(e) > 1 ? 'grand' : e.crit ? 'crit' : greatOf(e) ? 'mighty' : e.broke || e.tier === 'heavy' ? 'heavy' : e.tier === 'third' ? 'third' : e.tier === 'tick' ? 'tick' : e.braced ? 'braced' : '';
// How big at this moment (0..1 of its life): out in one jump, a little too far, then it stands.
export const pop = u => u < .06 ? .4 + 1.2 * (u / .06) : u < .19 ? 1.6 - .6 * (u - .06) / .13 : 1;

// THE HUNDRED WICKS: ten times as large, 4.2k instead of 4200, at most eight at once, all blows on one body within .2 s in one number.
export const tenfold = n => { const v = Math.ceil(n) * 10; return v < 1000 ? '' + v : (Math.floor(v / 100) / 10).toFixed(1).replace('.0', '') + 'k'; };
const CROWD = 8, HEAP = 200, demon = o => !!BY_ID[o?.species]?.demon;

const hide = (e, v) => { if (e.hidden !== v) e.hidden = v; }; // the same again is also a change of the page
export function createNumbers({ field, camera, settings, clock = () => performance.now() }) {
  const at = camera.position.clone(), list = [], room = m => BIG.has(m.kind) ? WIDE : KEEP; let turn = 0, tens = false; const text = n => tens ? tenfold(n) : Math.ceil(n);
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
    const heap = tens && e.type === 'hit' && list.find(m => m.id === id && now - m.start < HEAP); // WICKS
    if (heap) { heap.sum += e.amount; if (kind && kind !== 'tick' && heap.kind !== 'last') { heap.kind = kind; heap.el.className = 'rt-number hit ' + kind; if (BIG.has(kind)) { heap.life = LIFE; heap.el.style.color = ''; } } heap.el.textContent = text(heap.sum); return; }
    // SUMMON ENLIGHTENMENT (61): a hundred palms, one number; the quick cuts of 65 too. It counts on while they fall, and jumps out big once more at the last.
    const palms = COUNTS.has(e.skill) && e.type === 'hit' && list.find(m => m.id === id && m.palms && now - m.start < m.life);
    if (palms) { palms.sum += e.amount; palms.el.textContent = text(palms.sum); if (kind !== 'tick') { palms.kind = kind || 'heavy'; palms.el.className = 'rt-number hit ' + palms.kind; palms.start = now; palms.life = LIFE * 1.5; } else palms.start = now - palms.life * .3; Object.assign(palms, { x: e.x, z: e.z }); return; }
    if (same) { same.sum += e.amount; if (!kind) same.start = now - same.life * .07; same.el.textContent = text(same.sum); return; }
    // Which one makes room: one that is over, else the oldest small one of this body (four is enough), else the oldest small one, a big one last.
    const lives = o => now - o.start < o.life, left = o => BIG.has(o.kind) && lives(o) ? 1 : 0, first = l => l.reduce((a, b) => (left(a) - left(b) || a.start - b.start) <= 0 ? a : b), own = list.filter(o => o.id === id && lives(o)), all = list.filter(lives);
    let m = own.length >= EACH ? first(own) : all.length >= (tens ? CROWD : SLOTS) ? first(all) : list.find(o => !lives(o));
    if (!m) { const el = document.createElement('span'); field.append(el); list.push(m = { el }); }
    const s = e.to && BY_ID[e.to.species]?.stages[e.to.stage ? 1 : 0], side = e.type === 'hit' ? list.find(o => o !== m && o.id === id && now - o.start < 420)?.side || aside(e) : kind === 'plain' ? aside(e) : 1;
    for (const o of list) if (o !== m && o.id === id && o.side === side && now - o.start < o.life) o.up += room({ kind });
    m.el.className = 'rt-number ' + e.type + (kind ? ' ' + kind : '');
    m.el.textContent = (e.type === 'heal' ? '+' : e.type === 'shield' ? '◇' : '') + text(e.amount);
    m.el.style.color = e.type === 'hit' && !BIG.has(kind) && HUE[e.element] || '';
    Object.assign(m, { id, kind, side, life: BIG.has(kind) || e.type !== 'hit' && kind !== 'plain' ? LIFE : SHORT, palms: COUNTS.has(e.skill), slip: null, bx: -1e4, by: 0, sum: e.amount, start: now, up: 0, lift: 0, under: 0, x: e.x, y: e.y + (e.type === 'hit' ? (e.boss ? 1.3 : (s?.size || 1) * .62) : 1.2), z: e.z, r: e.type === 'hit' ? e.to?.boss ? 1.1 : s?.r || .5 : .42 });
  }
  function draw(cw, ch, busy) {
    const now = clock(), P = camera.projectionMatrix.elements[5];
    for (const m of list) {
      const u = (now - m.start) / m.life; m.bx = -1e4; if (!(u < 1)) { hide(m.el, true); continue; }
      const far = Math.max(.5, at.set(m.x, m.y, m.z).distanceTo(camera.position)); at.project(camera);
      hide(m.el, at.z > 1 || at.z < -1); if (m.el.hidden) continue;
      m.lift += (m.up - m.lift) * .3;
      const wide = m.r * P * ch / 2 / far, beside = Math.min(cw * .2, wide) + 20, ease = 1 - (1 - Math.min(1, u * 1.7)) ** 3;
      hide(m.el, Math.abs(at.x) * cw / 2 > cw / 2 + wide); if (m.el.hidden) continue; // nothing of that body is in the picture: no number stuck to the edge
      const big = BIG.has(m.kind), edge = Math.max(big ? 36 : 28, m.el.textContent.length * (big ? 13 : 9)), x = Math.min(cw - edge, Math.max(edge, (1 + at.x) * cw / 2 + m.side * (beside + (settings.reduced ? 0 : 10 * ease))));
      // Under the top bar an older one cannot go higher: then the newer ones wait below it instead of on top of it.
      let above = 0; for (const o of list) if (o !== m && o.id === m.id && o.side === m.side && o.start < m.start && now - o.start < o.life) above += Math.max(room(o), room(m)) + 2;
      m.under += (above - m.under) * (above > m.under ? 1 : .2);
      let y = Math.max(84 + m.under, (1 - at.y) * ch / 2 - m.lift - (settings.reduced ? 8 : 30 * ease));
      // Many bodies struck at once: a number that would stand on another one goes above it, or below under the top bar.
      const w = m.el.textContent.length * (big ? 10 : 5.5) + 4, h = big ? 15 : 9; let to = 0;
      for (let i = 0; i < 4; i++) { const o = list.find(o => o !== m && o.id !== m.id && o.bx > -1e4 && Math.abs(o.bx - x) < o.bw + w && Math.abs(o.by - y - to) < o.bh + h - .5); if (!o) break; const up = o.by - o.bh - h; to = (up >= 84 && !(to > 0) ? up : o.by + o.bh + h) - y; }
      m.slip = m.slip === null ? to : m.slip + (to - m.slip) * .35; y += m.slip; m.bx = x; m.by = y; m.bw = w; m.bh = h;
      if (busy?.(x, y)) { hide(m.el, true); continue; }
      m.el.style.transform = 'translate(-50%,-50%) translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) scale(' + (settings.reduced ? 1 : pop(u)).toFixed(2) + ')';
      m.el.style.opacity = Math.min(1, .5 + u * 3, (1 - u) * 3.4).toFixed(2);
    }
  }
  return { add, draw, clear() { tens = false; for (const m of list) { m.el.hidden = true; m.start = -1e6; } } };
}
// A pale piece stays behind in the bar and only then runs after it, so you see how much one blow took (<u> in interface.js,
// the waiting is in the css). The bar shivers with it.
export function jolt(bar, e, settings) {
  if (settings.reduced || settings.shake === false || !bar.animate || e.tier === 'tick') return;
  const k = e.normal ? 1.4 : e.type === 'hurt' || e.broke || e.tier === 'heavy' || e.crit || e.answer ? 4 : e.tier === 'third' ? 3 : 1.6;
  bar.animate([0, k, -k * .8, k * .45, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 60 + k * 45, easing: 'ease-out' });
}

// ECHO ISLES: the name at the top. When a wild monster is near and in the picture, a small line says who it is, how strong,
// and whether one like it lives with you already: an open lantern or a full one. The first time you meet a kind it also says
// "new", and the book hears of it (once, and later when there is no connection). Which one is shown is decided in dex.js.
//   createNametag({ C, w, me, ui, audio, store, save, root, t, wilds }) -> { update(dt, show), get now, dispose() }
//   show: false in a fight, a film, indoors and in the book; then it is gone at once
import { clear } from '../camera.js';
import { FAMILIES, BY_ID, isFoe } from './rules/species.js';
import { meetingStars } from './rules/catch.js';
import { nameOf } from './rules/grow.js';
import { isHard, EASY } from './rules/hero.js';
import { icon } from '../icons.js';
import { MARK, says } from '../combat/moods.js';
import { UNMET, MET, CAUGHT, TAG, stateOf, markOf, chooseTag, worthScan } from './dex.js';

const EVERY = 0.2, CLOSE = 5, TRIES = 3; // s between two looks; so near that the stars of meeting count; how often it tries to tell the book of one kind

export function createNametag({ C, w, me, ui, audio, store, save, root, t, wilds = () => null, giants = () => null, mood = () => null }) { // mood: who attacks first, 'red' or 'yellow' (combat/aggro.js)
  // giants: the great ones of a land (echo/peak.js), as { id, on, have, b, wild }; they are not in the count of the book
  const el = document.createElement('div'), zh = t.lang === 'zh', m = { id: null, at: 0, last: 0 }, L = [], spare = [], told = new Map(); el.className = 'sky-near'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<p><i></i><b></b><span></span></p><p class="is-low"><em></em><small></small></p>'; (root.querySelector('.sky-wish')?.parentNode || root).append(el); const [dot, name, level, lamp, word] = ['i', 'b', 'span', 'em', 'small'].map(q => el.querySelector(q));
  if (save?.setDex && !save.dex && store.known) save.setDex(markOf(store.state)); // what you have now is not news in the book, what comes from here on is
  let T = 0, next = 0, shown = null, since = 0, fresh = null, key = '', button = null;

  // who is around: near enough, in the picture, and nothing solid between the lens and it
  function look() {
    for (const q of L) spare.push(q); L.length = 0; const W = wilds(), cam = w.camera, e = cam.matrixWorld.elements, k = Math.tan((cam.fov || 50) * Math.PI / 360), far = giants(); if (!W?.list && !far?.length) return;
    for (const [id, o] of [...(W?.list || []), ...(far || []).map(g => [g.id, g])]) {
      const b = o.b; if (o.giant ? !o.on : !o.B?.body || o.bye || o.gift || o.out || o.lent || !o.giant && o.wild?.stage > 1) continue; const d = Math.max(0, Math.hypot(b.x - me.x, b.z - me.z, (b.y - me.y) * 0.7) - (o.giant ? 5 : 0)); if (d > TAG.keep) continue;
      const y = b.y + Math.max(0.5, (b.h || 0.6) * 0.8), dx = b.x - e[12], dy = y - e[13], dz = b.z - e[14], f = -(dx * e[8] + dy * e[9] + dz * e[10]), sx = (dx * e[0] + dy * e[1] + dz * e[2]) / (f * k * (cam.aspect || 1)), sy = (dx * e[4] + dy * e[5] + dz * e[6]) / (f * k);
      const q = spare.pop() || {}; q.id = id; q.o = o; q.wild = o.wild; q.d = d; q.side = Math.min(1, Math.abs(sx)); q.seen = f > 0.3 && Math.abs(sx) < 0.98 && Math.abs(sy) < 0.98; L.push(q);
    }
    const skip = clear.skip; clear.skip = false; for (const q of L) if (q.seen) { const b = q.o.b, y = b.y + Math.max(0.5, (b.h || 0.6) * 0.8); q.seen = clear(C, e[12], e[13], e[14], b.x, y, b.z) > 0.93; } clear.skip = skip;
  }
  function write(q) { // only when something changed
    const s = store.state, x = q.wild, big = q.o.giant, st = big ? q.o.have ? CAUGHT : MET : stateOf(s, x.species), who = mood(q.o) /* GIANT: also the five */, mine = s.hero?.level || 1, now = `${x.id}.${st}.${fresh === x.id}.${who}.${mine}`; if (now === key) return; const other = !key.startsWith(x.id + '.'); key = now;
    if (other) { el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in'); }
    dot.style.background = FAMILIES[BY_ID[x.species].family].color; name.textContent = big ? t.of(q.o.name) : nameOf(x, zh); level.textContent = t('level', { k: x.level }) + (big || isHard(x) && mine - x.level < EASY ? ' ★' : ''); level.style.color = x.level > mine + 4 ? '#ff8f7d' : x.level > mine ? '#ffc46b' : ''; /* how it stands to you; the star: a difficult one, those have the better things */ const foe = x.demon || isFoe(x.species); lamp.innerHTML = icon(st === CAUGHT ? 'lamp1' : 'lamp0'); word.parentNode.style.display = foe ? 'none' : ''; /* a demon or a Mooguard is nobody's friend */ word.textContent = t(big ? st === CAUGHT ? 'dex.bowed' : 'dex.giant' : st === CAUGHT ? 'tag.have' : 'tag.open');
    el.querySelector('.rt-mood')?.remove(); if (who) { dot.insertAdjacentHTML('beforebegin', `<u class="rt-mood is-${who}" title="${says(who, (nl, cn) => zh ? cn : nl)}">${MARK[who]}</u>`); } dot.hidden = !!who; name.style.color = who === 'red' ? '#ff8f7d' : who ? '#ffe27a' : '';
    el.classList.toggle('is-have', st === CAUGHT); el.classList.toggle('is-new', fresh === x.id); word.parentNode.dataset.new = t('tag.new'); el.querySelector('.sky-i.is-crown')?.remove(); if (x.elder) dot.insertAdjacentHTML('afterend', icon('crown', 'is-crown'));
  }
  function off() { if (shown) { shown = null; el.classList.remove('is-on'); root.classList.remove('is-near', 'is-near-it'); } button = null; }
  function tell(q) { // the book: the first time from where you see it, later only from close by and only for a star that is still open
    if (q.wild.demon || isFoe(q.wild.species)) return; const x = q.wild, s = store.state, st = stateOf(s, x.species), stars = ['seen', ...meetingStars(store.now?.() ?? Date.now()), ...(x.stage === 1 ? ['big'] : [])]; if (!s.started || st !== UNMET && (q.d > CLOSE || !worthScan(s.pages?.[x.species], stars))) return;
    const k = x.species + (st === UNMET ? '' : '.' + stars.join('.')), n = told.get(k) || 0; if (n < 0 || n >= TRIES) return; told.set(k, -1); store.do('scan', { wild: x.id, species: x.species, ...(x.stage === 1 ? { big: true } : {}) }).then(() => {}, () => told.set(k, n + 1));
  }
  return {
    get now() { return shown; }, list: L,
    update(dt, show) {
      T += dt; if (!show) { if (shown || m.id) { off(); m.id = null; } next = T + 0.35; return; } if (T < next) return; next = T + EVERY; look();
      const n = wilds()?.near?.wild?.id ?? null, q = chooseTag(L, m, T, n); if (!q) return off(); if (q.away) return; // the one you left stands there a moment longer
      if (shown?.id !== q.id) { since = T; if (!q.o.giant && !isFoe(q.wild.species) && stateOf(store.state, q.wild.species) === UNMET) { fresh = q.id; audio.play?.('pick', { vol: 0.5 }); } } shown = q; write(q); if (!el.classList.contains('is-on')) el.classList.add('is-on'); if (!root.classList.contains('is-near')) root.classList.add('is-near'); /* the same again is also a change of the page */
      const mine = String(ui.acting || '').startsWith('wild.' + q.id); if (mine !== button) { button = mine; root.classList.toggle('is-near-it', mine); } if (T - since > 0.6 && q.seen && !q.o.giant) tell(q);
    },
    dispose() { off(); el.remove(); },
  };
}

// WOLKENTUIN: the page to make lanterns, one tab of the book (book.js). Four large pictures; under each what goes into it, with how
// many you have and how many you need. One tap makes one, hold on for more. What you can make now stands first.
//   createMake({ w, store, t, icon, audio, haptics, again }) -> { html(), after(sheet), tap(data, event), open(kind), leave(), kind, lamp() }
//     light: { way(): the nearest home that needs a hand or null, use('set' | 'lead', kind) } what you do with one (echo/light.js), or null
//     lamp(): the chosen lantern in the round, for the picture on the left: { group, h, r, update(t), dispose() }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { esc } from '../ui.js';
import { LANTERNS, MATERIALS, canMake, make, needs } from './rules/catch.js';
import { lampArt, stoneArt } from './craft_art.js';
import { lanternShape, lanternLight } from './craft_shapes.js';

export const KINDS = Object.keys(LANTERNS), MOST = 99, HOLD = 420; // ms before holding on makes more
// what you can make first is on top; the order stays as it is while the page is open, so nothing jumps away under your finger
export const orderOf = bag => [...KINDS.filter(k => canMake(k, bag)), ...KINDS.filter(k => !canMake(k, bag))];
export const mayMake = (kind, bag) => Math.max(0, Math.min(20, canMake(kind, bag), MOST - (bag.lanterns[kind] | 0)));

export function createMake({ w, store, t, icon, audio, haptics = () => false, again = () => {}, light = () => null }) {
  const bagOf = () => store.state.bag, zh = t.lang === 'zh', name = k => t.of(LANTERNS[k].name), call = n => (n.bag === 'lanterns' ? name(n.kind) : n.bag === 'crystals' ? t('make.crystals') : t('stone.' + n.kind)), art = n => (n.bag === 'lanterns' ? lampArt(n.kind) : stoneArt(n.bag === 'crystals' ? 'crystal' : n.kind));
  let kind = KINDS[0], order = KINDS, stuff = '', sheet = null, held = null, note = '', pop = 0, turned = 0, at = -9e9; const later = [];
  const seen = () => (held?.n ? make(held.kind, bagOf(), held.n) : bagOf()); // while you hold on you already see it go

  const part = n => (zh ? `${call(n)}×${n.need - n.have}` : `${n.need - n.have}× ${call(n).toLowerCase()}`), miss = k => needs(k, bagOf()).filter(n => n.have < n.need).map(part).join(zh ? '、' : ', '); // 2× jade
  function card(k) {
    const bag = seen(), can = canMake(k, bag) > 0 && (bag.lanterns[k] | 0) < MOST, have = bag.lanterns[k] | 0, N = needs(k, bag), ago = k === kind ? Math.round(performance.now() - at) : 999;
    return `<button type="button" class="mk-c${can ? ' is-can' : ''}${k === kind ? ' is-me' : ''}${ago < 620 ? ' is-made' : ''}" style="--t:${-ago}ms" data-make="${k}" aria-label="${esc([name(k), t('make.have', { n: have }), can ? t('make.one') : t('make.lack', { s: miss(k) })].join('. '))}">
      <span class="mk-art">${lampArt(k)}${have ? `<em>${have}</em>` : ''}</span><b>${esc(name(k))}</b><span class="mk-of">${N.map(n => `<i class="${n.have >= n.need ? 'is-ok' : ''}">${art(n)}<u>${Math.min(n.have, 99)}/${n.need}</u></i>`).join('')}</span></button>`;
  }
  const less = k => { const m = miss(k); return m ? t('make.lack', { s: m }) : t('make.full'); };
  const say = () => note || (stuff === 'crystal' ? t('make.crystal.of') : stuff ? `${t.of(MATERIALS[stuff].name)}. ${t('make.at.' + stuff)}` : t('make.hold'));
  // what you do with one that you have: put it down, or let it show you the way. The picture says which; tap it for the next kind that you have
  let mine = ''; const owned = () => KINDS.filter(k => (bagOf().lanterns[k] | 0) > 0), chosen = () => { const l = owned(); return l.includes(mine) ? mine : l.includes(kind) ? kind : l[0] || ''; };
  function uses() {
    const L = light(); if (!L) return ''; const k = chosen(), many = owned().length > 1; if (!k) return '<div class="mk-use is-none"></div>'; // its place is kept, so nothing jumps under your finger when you make the first one
    return `<div class="mk-use"><button type="button" class="mk-one" data-lamp="next" ${many ? '' : 'disabled'} aria-label="${esc(name(k))}">${lampArt(k)}</button><button type="button" class="mk-do" data-lamp="set">${esc(t('light.set'))}</button>${L.way() ? `<button type="button" class="mk-do" data-lamp="lead">${esc(t('light.lead'))}</button>` : ''}</div>`;
  }
  function html() {
    const bag = seen(), own = [...Object.keys(MATERIALS).map(k => [k, bag.stones[k] | 0]), ...(bag.crystals ? [['crystal', bag.crystals]] : [])];
    return `<div class="mk sky-roll"><div class="mk-g">${order.map(card).join('')}</div>${uses()}<p class="mk-say" role="status">${esc(say())}</p><div class="mk-own" role="group" aria-label="${esc(t('make.stuff'))}">${own.map(([k, n]) => `<button type="button" data-stuff="${k}" class="${n ? '' : 'is-none'}" aria-pressed="${k === stuff}" aria-label="${esc((k === 'crystal' ? t('make.crystals') : t('stone.' + k)) + ' ' + n)}">${stoneArt(k)}<b>${n}</b></button>`).join('')}</div></div>`;
  }

  // ------------------------------------------------------------ one tap, or hold on
  const buzz = () => { if (haptics()) try { navigator.vibrate?.(12); } catch { /* not on this phone */ } };
  function shine(n) { // what goes into it flies together, a flash, and there it is. It lies over the sheet: the sheet is drawn anew when the server has answered
    at = performance.now(); const box = sheet?.parentNode, c = sheet?.querySelector(`[data-make="${kind}"] .mk-art`); if (!c) return; const a = c.getBoundingClientRect(), b = box.getBoundingClientRect(), f = document.createElement('span'); box.querySelector('.mk-fx')?.remove(); c.parentNode.style.setProperty('--t', '0ms'); c.parentNode.classList.add('is-made');
    f.className = 'mk-fx'; f.setAttribute('aria-hidden', 'true'); f.style.left = a.left - b.left + a.width / 2 + 'px'; f.style.top = a.top - b.top + a.height / 2 + 'px';
    f.innerHTML = needs(kind, bagOf()).map((q, i) => `<i style="--x:${i ? 34 : -34}px">${art(q)}</i>`).join('') + Array.from({ length: 8 }, (_, i) => `<s style="--a:${i * 45 + 20}deg;--d:${26 + (i % 3) * 7}px"></s>`).join('') + (n > 1 ? `<strong>${n}</strong>` : ''); box.append(f); later.push(setTimeout(() => f.remove(), 1000));
  }
  const ding = n => { audio.play?.('note', { n: Math.min(12, 3 + n), on: 'bl', vol: 0.6 }); later.push(setTimeout(() => audio.play?.('note', { n: Math.min(14, 7 + n), on: 'bl', vol: 0.45 }), 90)); };
  function made(k, n) { if (n < 1) return; pop = 1; note = ''; stuff = ''; buzz(); store.do('craft', { make: k, n }).catch(e => { note = t(e?.code === 'network' ? 'say.offline' : e?.code === 'full' ? 'make.full' : 'say.later'); again(); }); if (n === 1) audio.play?.('gem'); else audio.play?.('finish'); }
  function choose(k) { const was = kind; kind = mine = k; note = mayMake(k, bagOf()) ? '' : less(k); stuff = ''; return was !== k; }
  function down(e) {
    const b = e.target.closest?.('[data-make]'); if (!b || e.button) return; const k = b.dataset.make, may = mayMake(k, bagOf()); stop(); held = { kind: k, id: e.pointerId, n: 0, may, x: e.clientX, y: e.clientY, bell: 0 }; if (may < 2) return;
    const more = () => { if (!held) return; if (!held.n) choose(k); if (held.n < held.may) { if (!held.n) try { sheet.setPointerCapture(held.id); } catch { /* it let go already */ } held.n++; ding(held.n); buzz(); pop = 1; again(); shine(held.n); held.bell = setTimeout(more, Math.max(110, 300 - held.n * 22)); } }; held.bell = setTimeout(more, HOLD);
  }
  function stop() { if (!held) return; clearTimeout(held.bell); held = null; }
  function up(e) { if (!held || e.pointerId !== held.id) return; const { n, kind: k } = held; stop(); if (n) { skip = performance.now() + 350; made(k, n); again(); } } // what you saw being made is made, also when the finger slid away
  function move(e) { if (held && e.pointerId === held.id && !held.n && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 12) stop(); } // you scroll
  let skip = 0;
  function tap(d) { // -> draw again
    if (d.lamp) { const k = chosen(), l = owned(); audio.play?.('tap'); if (d.lamp !== 'next') { if (k) light()?.use(d.lamp, k); return false; } mine = l[(l.indexOf(k) + 1) % l.length] || ''; if (mine) { kind = mine; note = stuff = ''; } return true; }
    if (d.stuff) { stuff = stuff === d.stuff ? '' : d.stuff; note = ''; audio.play?.('tap'); return true; }
    if (!d.make || performance.now() < skip) return false; choose(d.make); if (!mayMake(d.make, bagOf())) { audio.play?.('tap'); return true; } made(d.make, 1); ding(1); later.push(setTimeout(() => shine(1), 0)); return true;
  }

  // ------------------------------------------------------------ in the round
  const paint = w?.look?.toon({ vertexColors: true, kind: 'plain', glow: 0.34, gloss: 4 });
  function lamp() { // the same one that hangs outside
    const g = new THREE.Group(), m = new THREE.Mesh(lanternShape(kind), paint), c = new THREE.Color(lanternLight[kind]), px = document.createElement('canvas'); px.width = px.height = 64; const q = px.getContext('2d'), a = q.createRadialGradient(32, 32, 2, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,.75)'); a.addColorStop(0.4, 'rgba(255,255,255,.22)'); a.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = a; q.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(px), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.castShadow = true; m.position.y = 0.05; glow.position.y = 0.32; glow.renderOrder = 5; g.add(m, glow); let last = 0; turned = 0;
    return { group: g, h: 0.62, r: 0.26, update(tm) { const dt = Math.min(0.05, Math.max(0, tm - last)); last = tm; pop = Math.max(0, pop - dt * 1.7); turned += dt * (0.5 + pop * 9); const s = 1 + Math.sin(pop * Math.PI) * 0.16; m.rotation.y = turned; m.position.y = 0.06 + Math.sin(tm * 1.6) * 0.012 + Math.sin(pop * Math.PI) * 0.05; m.scale.setScalar(s); glow.scale.setScalar(0.95 + 0.05 * Math.sin(tm * 2.1) + pop * 0.7); glow.material.opacity = 0.5 + pop * 0.5; }, dispose() { g.removeFromParent(); map.dispose(); glow.material.dispose(); } };
  }
  return {
    html, tap, lamp, get kind() { return kind; }, get order() { return order; },
    after(el) { if (sheet === el) return; sheet = el; for (const [n, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]) el.addEventListener(n, f); el.addEventListener('contextmenu', e => { if (e.target.closest?.('[data-make]')) e.preventDefault(); }); },
    open(k) { order = orderOf(bagOf()); kind = KINDS.includes(k) ? k : order[0]; note = stuff = ''; mine = KINDS.includes(k) ? k : ''; }, leave() { const h = held; stop(); if (h?.n) made(h.kind, h.n); for (const b of later.splice(0)) clearTimeout(b); sheet?.parentNode?.querySelector('.mk-fx')?.remove(); },
  };
}

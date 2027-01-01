// WOLKENTUIN, the lands: from one flying turtle to the other. In the harbour lies the great ship with its captain (berth.js). You go on board or stand
// before the sign of a land, choose, and fly beside the captain: the lens behind the ship, clouds, wind, and the other turtle that comes nearer.
//
//   const T = await createTravel({ ...what need_() gives, cam: lent, here, from, back, go, first }) -> { update(dt, t), near, land(), sound, dispose }
//   here: the key of this land; from: where you came from (then land() plays the arrival); back: a land that did not come (you are home again)
//   renewed(): a land did not come. false: there is a new release, its own line says so (echo/release.js) and a tap opens the game again: new land files do not fit the scripts this page has
//   go(key): main.js takes this land down and builds that one: nothing of the old one stays in memory (again.js, life.go)
//
// The trip in three parts: 1. here, while the boat takes off, everything of the other land is fetched; does that fail, then the boat turns back and
// nothing has changed. 2. A veil of clouds lies over the game while it is built again (it hangs outside .sky, so it stays): never a black screen.
// 3. There the boat comes in and you step out. A tap: straight on, as soon as the other side is ready.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createTurtles } from './turtles.js';
import { createHomeShell } from './homeshell.js';
import { passBy, PASSES } from './turtle_pass.js';
import { createTurtleVoice } from './turtle_voice.js';
import { skyline } from './park/skyline.js';
import { createBerth, SHIP } from './berth.js';
import { HERD, grown } from '../places/turtle.js';
import { LANDS, openPlace, placeOf } from '../courses.js';
import { LIMIT } from '../fetch.js';
import { addHouses } from './houses.js'; // HOUSE
import { landBand } from './rules/wilds.js';
import { chip } from './bands_show.js';
import { PIN } from './quest_sign.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU), soft = u => { u = clamp(u); return u * u * (3 - 2 * u); }, out = u => 1 - (1 - clamp(u)) ** 3, nap = ms => new Promise(r => setTimeout(r, ms));
const url = p => new URL(p, import.meta.url).href;
// Allow both silent-network attempts in bytes(), plus decoding time.
const LAND_WAIT = 2 * LIMIT / 1000 + 4;
const TRIP = 1.5; // how long at least you see it fly
// who hangs where in the sky, seen from the jetty (turn, height, how far): from every land the same round, so each has its own fixed neighbours
const SLOTS = [{ a: 0.36, h: 66, d: 620 }, { a: 0.17, h: 132, d: 700, in: true }, { a: -0.42, h: 48, d: 680 }, { a: -1.15, h: 86, d: 660 }, { a: 1.12, h: 76, d: 690 }, { a: -1.98, h: 92, d: 670 }, { a: 1.66, h: 66, d: 680 }]; // four round the horizon when you look out over the rim, so from the shore each land you can visit is really to be seen, and one high above the land in the very first view (in: counted from where you look when you start)
export const ALONG = 0.8; // so much of your way the far ones go along with you
// where a tree, a house or the mountain of the land itself stands before one of them, it has another spot (measured all round from the shore: tests/sky/far.test.mjs)
const OWN = { isles: { 0: { a: 0.38, d: 680 }, 2: { a: -0.16, h: 106 }, 3: { a: -1.75 }, 5: { a: 2.58, h: 66, d: 680 } }, haunt: { 1: { a: -2.74, h: 112, in: false, d: 680 } }, fair: { 0: { a: 0.32, d: 680 }, 1: { a: 1.42, h: 104, in: false }, 4: { a: 0.88 }, 5: { a: -1.9, h: 128, d: 680 }, 6: { a: 2.62 } }, skerry: { 1: { a: .54 }, 5: { a: 2.5, h: 66, d: 680 } }, peak: { 1: { a: 2.54, h: 128, in: false, d: 680 } }, bellwater: { 1: { a: 2.42, h: 90, in: false, d: 680 }, 6: { h: 106 } }, park: { 0: { a: 0.32, d: 680 }, 5: { a: -1.12, h: 128, d: 680 }, 1: { a: 0.87, h: 112, in: false }, 3: { a: -1.68 }, 4: { a: 1.75 }, 6: { a: 2.9 } } };
export const FAN = (here, all = LANDS) => { const i = Math.max(0, all.indexOf(here)); return all.map((_, k) => all[(i + k) % all.length]).slice(1).map((key, k) => ({ key, ...SLOTS[k % SLOTS.length], ...OWN[here]?.[k] })); };
// turn of a slot from the jetty J of a land where you start at S, and where it hangs for a lens at e (x, z): the way it goes along makes it far
export const turnOf = (o, J, S) => (o.in ? wrap(S.yaw - J.yaw + o.a) : o.a);
export const hangs = (o, J, S, e) => { const q = J.yaw + turnOf(o, J, S); return { x: e.x * ALONG + Math.sin(q) * o.d, y: o.h, z: e.z * ALONG + Math.cos(q) * o.d }; };
const WORDS = { board: ['Sail along', '乘船'], where: ['Where to?', '去哪里？'], here: ['You are here', '你在这里'], wind: ['Too much wind. It will work again soon', '风太大了，等会儿再试'], friend: ['Choose a friend first. Then the ship sails', '先选一个朋友，大船才会出发'], hint: ['The travel ship is here. It takes you to other lands', '这就是云上大船，可以带你去别的天空之地'], to: ['To ', '去'], ...Object.fromEntries(Object.entries(HERD).map(([k, h]) => [k, h.name])) };
const say = (k, lang) => WORDS[k]?.[lang === 'zh' ? 1 : 0] || '';

// which models a land brings along: the isles their home.pack (split.mjs), the peak names 'isles' for its sheet but has a pack of its own, the park none (PACK false)
const packOf = (key, m) => (key === 'isles' ? 'home' : m.PACK === false ? null : !m.PACK || m.PACK === 'isles' ? key : m.PACK);

// everything of a land that comes over the line, before anything here is taken down. Fails: we stay
export async function fetchLand(key, look) {
  // PACK=false means the garden and procedural geometry suffice. A null
  // pack still means that the live module provides its own named pack.
  const [m, q] = await Promise.all([key === 'isles' ? import('../places/isles.js') : openPlace(placeOf(key)), import('../look.js')]);
  const live = key !== 'isles' && import(`./${key}.js`).catch(() => { const C = m.makeCourse({ level: 2 }); return C.live && import('.' + C.live[0].slice(6)); });
  const pack = packOf(key, m); await Promise.all([pack && q.loadPack(pack), live]);
  return m;
}

// The game caps physics at 100 ms. That cap stretched even a short crossing
// into dozens of seconds on slow GPUs. Keep the ferry on visible elapsed time
// with small steps for the camera, and stop at each asynchronous phase boundary.
export function advanceFlight(trip, elapsed) {
  let left = Math.min(1, elapsed);
  while (left > 1e-8 && trip.step) {
    const dt = Math.min(1 / 30, left);
    trip.step(dt);
    left -= dt;
  }
}

// ------------------------------------------------------------ the veil: clouds over the whole screen, moved by the browser alone, so it goes on while the game is built
let veil = null;
function cloth(doc) {
  if (doc.getElementById('sky-veil-css')) return; const s = doc.createElement('style'); s.id = 'sky-veil-css';
  s.textContent = `.sky-veil{position:fixed;inset:0;z-index:60;overflow:hidden;opacity:0;transition:opacity .55s ease;touch-action:none;user-select:none;-webkit-user-select:none}.sky-veil.on{opacity:1}
.sky-veil i{position:absolute;display:block;pointer-events:none;will-change:transform}.sky-veil .c{left:-10%;width:220%;height:46%;background-repeat:repeat-x;animation:sky-go linear infinite}
@keyframes sky-go{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}@keyframes sky-bob{from{transform:translate3d(-50%,-6px,0) rotate(-2.4deg)}to{transform:translate3d(-50%,7px,0) rotate(2.4deg)}}@keyframes sky-near{from{transform:translate3d(-50%,-50%,0) scale(.34)}to{transform:translate3d(-50%,-50%,0) scale(1)}}
.sky-veil .t{left:50%;top:33%;width:min(82vw,460px);aspect-ratio:26/19;background:center/contain no-repeat;animation:sky-near 9s cubic-bezier(.16,.6,.3,1) both}.sky-veil .b{left:50%;top:60%;width:min(27vw,150px);aspect-ratio:1/1.05;animation:sky-bob 1.9s ease-in-out infinite alternate}
.sky-veil p{position:absolute;left:0;right:0;bottom:max(8%,calc(env(safe-area-inset-bottom) + 34px));margin:0;text-align:center;font:500 25px/1.3 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Songti SC","Noto Serif SC",serif;letter-spacing:.04em;color:#fffaea}.sky-veil p span{display:inline-block;padding:5px 20px 7px;border-radius:22px;background:rgba(26,46,72,.5)}
.sky-map{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(18,34,58,.34);opacity:0;transition:opacity .22s}.sky-map.on{opacity:1}
.sky .sky-map>.sky-map-close{position:absolute;top:var(--t);right:var(--r);width:44px;height:44px;display:grid;place-items:center;transform:none;border-radius:50%;font:400 28px/1 var(--sans);color:var(--ivory);background:#173449e6}
.sky-map>div{position:relative;width:min(88vw,400px);aspect-ratio:1/1.12;border-radius:26px;overflow:hidden;background:radial-gradient(120% 70% at 50% 108%,#fff4dc 0,#bfe0f6 46%,#5fa8e6 100%);box-shadow:0 14px 44px rgba(16,34,60,.34),inset 0 0 0 1.5px rgba(255,250,234,.7);transform:scale(.94);transition:transform .25s cubic-bezier(.2,1.3,.4,1)}.sky-map.on>div{transform:none}
.sky-map h3{position:absolute;left:0;right:0;top:15px;margin:0;text-align:center;font:500 19px var(--serif);color:#fffaea;text-shadow:0 1px 6px rgba(20,50,90,.5)}
.sky-map button{position:absolute;width:42%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:0}.sky-away .sky-load,.sky-away .sky-turn{visibility:hidden!important}.sky-map button b{display:block;width:100%;aspect-ratio:26/19;background:center/contain no-repeat}.sky-map button span{margin-top:-7px;padding:2px 11px 3px;border-radius:12px;background:rgba(255,250,234,.92);font:500 14px var(--serif);color:var(--ink);white-space:nowrap}
.sky-map button em{max-width:150px;margin-top:3px;font:400 11.5px/1.25 var(--sans,system-ui);color:#34435c;text-shadow:0 0 4px rgba(255,250,234,.9)}.sky-map button:active b{transform:scale(1.06)}.sky-map button[disabled]{opacity:.82;cursor:default}.sky-map button[disabled] span{background:rgba(44,110,102,.92);color:#fffaea}.sky-map svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sky-map>div:has([data-k=park]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));padding:37px 6px 12px;max-height:94vh;height:min(94vh,512px);aspect-ratio:auto}
.sky-map>div:has([data-k=park]) button{position:relative;transform:none;left:auto!important;top:auto!important;width:100%;height:100%;min-height:0;min-width:0;justify-content:center;align-items:center}
.sky-map>div:has([data-k=park]) button b{width:100%;height:auto;min-height:0;flex:1;aspect-ratio:auto}
.sky-map>div:has([data-k=park]) button em{font-size:12px;line-height:1.1}
.sky-map>div:has([data-k=park]) svg{display:none}
.sky-map>div:has([data-k=park]) h3{top:9px}
.sky-map button.is-quest>svg,.sky-map>div:has([data-k=park]) button.is-quest>svg{display:block;position:absolute;inset:auto;left:50%;top:2px;width:34px;height:34px;margin-left:-17px;z-index:1;filter:drop-shadow(0 2px 3px rgba(16,34,60,.5))}.sky-map button.is-quest span{box-shadow:0 0 0 2px #ffc53a}
.sky-map button[data-k=park]:enabled span{background:#ffdf92;color:#493b49}
@media (orientation:landscape) and (max-height:540px){.sky-map>div:has([data-k=park]){grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));padding-top:35px;width:min(86vw,670px);height:min(92vh,430px);aspect-ratio:auto}.sky-map>div:has([data-k=park]) button em{display:none}.sky-map>div:has([data-k=park]) button span{font-size:12px}}
.sky-map>div:has([data-k=bellwater]){grid-template-rows:repeat(4,minmax(0,1fr));height:min(94vh,600px)} /* eight lands: two by four */
@media (orientation:landscape) and (max-height:540px){.sky-map>div:has([data-k=bellwater]){grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));width:min(92vw,760px)}}
@media (max-height:480px) and (orientation:landscape){.sky-map>div{width:min(84vw,700px);height:92vh;aspect-ratio:auto}.sky-map h3{top:8px;left:18px;text-align:left}.sky-map button{width:20%}}
@media (prefers-reduced-motion:reduce){.sky-veil .c,.sky-veil .b{animation-duration:60s}}`; doc.head.append(s);
}
// soft round clouds as a picture that goes on for ever sideways
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
function puffs(color, shade, seed, w = 900, h = 300) { // big heaps behind, small ones before them, each light above and in the shade below; the lowest part fades away
  let r = seed; const d = () => (r = (r * 16807) % 2147483647) / 2147483647, l = []; for (let i = 0; i < 5; i++) { const x = (i + d() * 0.7) * w / 5, q = 62 + d() * 34; for (const [o, y, k] of [[0, 0.5, 1], [-0.95, 0.62, 0.72], [0.9, 0.6, 0.78], [-1.7, 0.74, 0.5], [1.65, 0.73, 0.54], [0.35, 0.72, 0.8]]) l.push([x + o * q, h * (y + d() * 0.05), q * k]); } for (let i = 0; i < 13; i++) l.push([(i + d() * 0.5) * w / 13, h * (0.84 + d() * 0.05), 50 + d() * 16]);
  l.sort((a, b) => a[1] - b[1]); const c = l.map(([x, y, q]) => [-w, 0, w].filter(o => x + o + q > 0 && x + o - q < w).map(o => `<circle cx="${(x + o).toFixed(0)}" cy="${y.toFixed(0)}" r="${q.toFixed(0)}"/>`).join('')).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1=".35" y1="0" x2=".6" y2="1"><stop offset=".12" stop-color="${color}"/><stop offset=".8" stop-color="${blend(color, shade, 0.5)}"/></linearGradient><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#fff"/><stop offset=".98" stop-color="#000"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#f)"/></mask></defs><g fill="url(#g)" mask="url(#m)">${c}</g></svg>`)}")`;
}
export function openVeil(root, key, lang, onTap) {
  const doc = root.ownerDocument; cloth(doc); dropVeil(0); const el = doc.createElement('div'), q = (HERD[key] || HERD.isles).veil, c = (top, color, seed, s, o) => `<i class="c" style="top:${top}%;opacity:${o};background-image:${puffs(color, q[1], seed).replace(/"/g, '&quot;')};background-size:auto 100%;animation-duration:${s}s"></i>`;
  el.className = 'sky-veil'; el.setAttribute('aria-label', say(key, lang)); el.style.background = `linear-gradient(${q[0]},${q[1]} 52%,${q[2]} 86%,${q[2]})`;
  el.innerHTML = `${c(30, q[3], 11, 46, 0.55)}<i class="t" style="background-image:url(${url(`../assets/lands/${key}.webp`)})"></i>${c(48, q[3], 23, 24, 0.8)}<i class="b">${SHIP}</i>${c(66, q[3], 37, 11, 0.95)}<p><span>${say(key, lang)}</span></p>`; root.append(el); void el.offsetWidth; el.classList.add('on'); root.classList.add('sky-away'); // what the game says while it is built stays behind the clouds
  const v = veil = { el, key, at: Date.now(), tap: null }; el.addEventListener('pointerdown', e => { e.stopPropagation(); v.tap?.(); }); v.guard = setTimeout(() => { if (veil === v) { root.classList.remove('sky-away'); dropVeil(900); } }, 24000); return v; // a veil never stays: after 24 seconds you see what is under it (the way in, with its button)
}
export function dropVeil(ms = 900) { const v = veil; if (!v) return; veil = null; clearTimeout(v.guard); v.el.style.pointerEvents = 'none'; const bare = () => { if (!veil) v.el.parentNode?.classList.remove('sky-away'); v.el.remove(); }; if (!ms) { bare(); return; } v.el.style.transitionDuration = ms + 'ms'; v.el.classList.remove('on'); setTimeout(bare, ms + 60); }

WORDS.house = ['House', '小屋']; // HOUSE
// Walking up to the pier can leave momentum in the runner for several frames.
// Capture the controls here so the picker stays open until a deliberate choice.
export function openFerryMap(root, here, lang, input, done, more = null, level = 0, quest = null) { // more(el, close): a corner of its own (houses.js)
  cloth(root.ownerDocument); const el = root.ownerDocument.createElement('div'), zh = lang === 'zh' ? 1 : 0, spot = k => (LANDS.length > 4 && HERD[k].at5) || HERD[k].at, ring = LANDS.map(spot).map(([x, y]) => [x, y * 1.12, Math.atan2(y - 52, x - 50)]).sort((a, b) => a[2] - b[2]), way = ring.map(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length], mx = (x + u) / 2, my = (y + v) / 2; return `M${x} ${y}Q${(mx + (mx - 50) * 0.3).toFixed(1)} ${(my + (my - 56) * 0.3).toFixed(1)} ${u} ${v}`; }).join(''); el.className = 'sky-map';
  el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label', say('where', lang));
  el.innerHTML = `<div><svg viewBox="0 0 100 112" preserveAspectRatio="none"><g fill="none" stroke="#fffaea" stroke-width=".7" stroke-dasharray="1.6 2.2" stroke-linecap="round" opacity=".8"><path d="${way}"/></g></svg><h3>${say('where', lang)}</h3>${LANDS.map(k => `<button data-k="${k}"${k === quest ? ' class="is-quest"' : ''} ${k === here ? 'disabled' : ''} style="left:${spot(k)[0]}%;top:${spot(k)[1]}%"><b style="background-image:url(${url(`../assets/lands/${k}.webp`)})"></b>${k === quest ? PIN : ''}<span>${say(k === here ? 'here' : k, lang)}</span>${level && landBand(k) ? chip(landBand(k), level) : ''}${HERD[k].note && k !== here ? `<em>${HERD[k].note[zh]}</em>` : ''}</button>`).join('')}</div><button class="sky-map-close" type="button" aria-label="${zh ? '关闭' : 'Close'}">×</button>`;
  let open = true;
  function close(destination, dispose = false) {
    if (!open) return;
    open = false; input?.surface?.(); el.inert = true;
    if (dispose) { el.remove(); return; }
    el.classList.remove('on'); setTimeout(() => el.remove(), 240);
    done(destination);
  }
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') {
      const buttons = el.querySelectorAll('button:enabled'), first = buttons[0], last = buttons[buttons.length-1];
      if (e.target === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    }
  });
  el.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === el) close(); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!open || !b || b.disabled) return;
    input?.tick?.(8); close(b.dataset.k);
  });
  more?.(el, close); input?.surface?.('modal'); root.append(el); void el.offsetWidth; el.classList.add('on');
  el.querySelector('.sky-map-close').focus({preventScroll:true});
  return { dispose: () => close(undefined, true) };
}

// ------------------------------------------------------------ the part itself
export async function createTravel(o) {
  const { C, w, me, ui, look, pieces, root, t, lang, X, p, here, from, back, go, show, set, stay, save } = o, scene = w.scene, camera = w.camera, stage = root.parentElement || root, boat = createBerth({ ...o, word: say, fly: k => fly(k), choose: () => choose() }), J = { ...boat.spot, yaw: boat.sky }, dock = { get group() { return boat.port?.quay; } }; // J: where you arrive, and the way the others in the sky are counted from
  const kin = [], stony = () => (stone ||= import('./stone_turtles.js').then(m => m.createStoneTurtles({ look, pieces, kin })).then(q => { if (gone) q.dispose(); else Z = q; return q; }).catch(e => { stone = null; console.warn('sky: without the stone turtle', e?.message); return null; })); let stone = null, Z = null, gone = false; // Z: the look of its own that only Bellwater has (stone_turtles.js)
  if (here === 'bellwater') stony(); const T = await createTurtles({ look, pieces }), own = C.turtle ? (here === 'bellwater' && await stony() || T).near(C.turtle, boat.notch, here) : null, far = [], clean = [() => boat.dispose()]; let rider = null, trip = null, map = null, near = null, tap = null, now = 0, wind = 0;
  T.voice = createTurtleVoice(() => o.audio); if (Z) Z.voice = T.voice; // now and then the great turtle calls
  let shell = null; if (here === 'isles') createHomeShell({ T, look, pieces, at: 0 }).then(H => { if (gone) H.dispose(); else { shell = T.add(H); scene.add(H.group); } }).catch(e => console.warn('sky: without the turtle under the isles', e?.message)); // the one under the home world: it comes up out of the clouds when all else is there, and nothing waits for it
  if (own) scene.add(own.group); const young = C.young ? T.near(C.young, null, 'young') : null; if (young) { young.group.name = 'turtle_young'; scene.add(young.group); } /* a second one, grown to the first (places/peak_east.js) */ const berth = boat.berth, B = { ...berth, tilt: 0, bank: 0 };
  // the others in the sky: they stay as far as they are, whichever way you walk, and have a haze of their own
  const hazed = { id: 1, value: { value: new THREE.Vector4(40, 2600, -400, -900) } }, seat = new THREE.Vector3();
  const aim = (f, a = f.slot.a) => { const q = J.yaw + a, { d, h, i } = f.slot; f.off = [Math.sin(q) * d, h, Math.cos(q) * d]; f.group.rotation.y = q + (i % 2 ? 0.45 : -0.35) + (i % 3 === 2 ? Math.PI : 0); }; // turned a little, so you see its side and its face
  FAN(here).forEach((o, i) => { const f = T.far(HERD[o.key]?.far || o.key, hazed); f.key = o.key; if (o.key === 'bellwater') import('./stone_far.js').then(m => m.stoneSky({ f, look, pieces, veil: hazed, haze: T.haze })).catch(() => {}); /* the same stone one as when you are there */ const G = grown(HERD[o.key]?.size); f.group.scale.setScalar(G); if (o.key === 'park') clean.push(skyline(f.body)); f.slot = { ...o, i, d: o.d * (1 + (G - 1) * 0.3), a: turnOf(o, J, C.start) }; aim(f); scene.add(f.group); far.push(f); kin.push(f); });
  look.part?.(far.map(f => f.group)); clean.push(() => look.part?.([])); // the clouds stay under them
  const mist = here === 'haunt' ? 2000 : 3400;

  // ---------------------------------------------------------- the map
  function choose() {
    if (map || trip) return; if (here !== 'bellwater') stony(); // while you choose
    map = openFerryMap(root, here, lang, o.input, destination => {
      map = null;
      if (destination?.house) fly('house', { visit: destination.visit }); else if (destination) fly(destination);
    }, (el, close) => addHouses(el, { store: o.store, lang, here, visit: o.visit, go: q => close({ house: true, visit: q.visit }) }), o.store?.state?.hero?.level || 1, (q => (q?.away ? q.land : null))(o.parts?.questmark?.spot));
    sound?.play?.('sail', { vol: 0.7 });
  }

  // ---------------------------------------------------------- flying
  const put = () => boat.put(B); put();
  const eye = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, k: 0 }, ahead = () => [-Math.sin(B.yaw), -Math.cos(B.yaw)];
  function lens(dt, { back: bk = 9.2, up = 3.6, look: lk = 16, side = 0.9, high = 1.6, k = 3, hard = false, to = null, part = 0, see = null, share = 0, wide = 0 } = {}) { // behind the ship, to its open side, and it comes there softly
    bk *= 1.85; up += 3.2; high = high * 1.6 + 0.6; side = -8 - wide; // it is a big ship
    let [fx, fz] = ahead(); if (to && part > 0) { const q = Math.atan2(fx, fz), a = q + wrap(Math.atan2(to.x - B.x, to.z - B.z) - q) * part; fx = Math.sin(a); fz = Math.cos(a); } /* half way between where the boat goes and what there is to see */ const x = B.x - fx * bk - fz * side, y = B.y + up, z = B.z - fz * bk + fx * side, a = hard ? 1 : 1 - Math.exp(-dt * k); eye.x = mix(eye.x, x, a); eye.y = mix(eye.y, y, a); eye.z = mix(eye.z, z, a); eye.tx = mix(eye.tx, B.x + fx * lk, a); eye.ty = mix(eye.ty, B.y + high, a); eye.tz = mix(eye.tz, B.z + fz * lk, a);
    const w = see ? share : 0, far_ = w ? Math.hypot(see.x - eye.x, see.z - eye.z) : 0, l_ = Math.hypot(eye.tx - eye.x, eye.tz - eye.z) || 1, k_ = far_ / l_; // see: the ship keeps its place, only the look turns to what there is to see
    camera.position.set(eye.x, eye.y, eye.z); camera.up.set(0, 1, 0); if (w) camera.lookAt(mix(eye.x + (eye.tx - eye.x) * k_, see.x, w), mix(eye.y + (eye.ty - eye.y) * k_, see.y, w), mix(eye.z + (eye.tz - eye.z) * k_, see.z, w)); else camera.lookAt(eye.tx, eye.ty, eye.tz); if (Math.abs(camera.fov - 56) > 0.1) { camera.fov = mix(camera.fov, 56, hard ? 1 : 1 - Math.exp(-dt * 2)); camera.updateProjectionMatrix(); }
  }
  const from_ = () => { const d = new THREE.Vector3(); camera.getWorldDirection(d); Object.assign(eye, { x: camera.position.x, y: camera.position.y, z: camera.position.z, tx: camera.position.x + d.x * 12, ty: camera.position.y + d.y * 12, tz: camera.position.z + d.z * 12 }); };
  const run = f => new Promise(r => { const q = trip; q.step = dt => { if (f(dt, q)) { q.step = null; r(); } }; });
  const listenTap = f => { const g = e => { f(); }; root.addEventListener('pointerdown', g, true); return () => root.removeEventListener('pointerdown', g, true); };

  function fly(to, more = undefined) {
    if (trip || gone || !boat.ship) return; near = null; trip = { to, t: 0 }; let state = 'wait', pack = to === 'isles' ? 'home' : to; fetchLand(to, look).then(m => { pack = packOf(to, m) || 'base'; state = 'ready'; }, e => { console.warn('sky: that land does not come', e?.message); state = 'fail'; });
    const image = new Image(); image.src = url(`../assets/lands/${to}.webp`);
    show(async () => {
      let skip = false; const off = listenTap(() => { if (trip?.t > 0.9) skip = true; }); clean.push(off);
      try {
        from_(); const a = { x: me.x, y: me.y, z: me.z, yaw: X.yaw }, hop = boat.aboard() ? 0.25 : 1.5; o.audio?.play?.('jump'); boat.leave(); // you come beside the captain
        const goal = far.find(f => f.key === to); const face = goal && PASSES[to] && Z && passBy({ T: Z, look, scene, key: to, veil: hazed, from: berth, out: boat.H.yaw, far: goal, own: (own || shell)?.group }), least = face && !save?.told?.('face_' + to) ? PASSES[to] : TRIP; if (face) { trip.pass = face; save?.tell?.('face_' + to); } // made while you step on board, so it is there before it comes into the picture
        await run((dt, q) => { q.t += dt; const u = clamp(q.t / 0.62), k = soft(u); place(); rider = { x: mix(a.x, seat.x, k), y: mix(a.y, seat.y, k) + Math.sin(Math.PI * u) * hop, z: mix(a.z, seat.z, k), yaw: a.yaw + wrap(B.yaw + Math.PI - a.yaw) * k, air: u < 1 && hop > 1 }; boat.open = k; boat.calm = u; lens(dt, { k: 1.5 }); return u >= 1; });
        sound?.play?.('sail'); sound?.wind?.(1); if (goal && Math.abs(wrap(J.yaw + goal.slot.a - boat.H.yaw)) > 1.2) aim(goal, wrap(boat.H.yaw - J.yaw) + 0.05); /* it hung above the land behind you: you fly out over the rim, never over the roofs */ const bear = face ? face.bear : goal ? Math.atan2(-goal.off[0], -goal.off[2]) : berth.yaw; let v = 0, yaw = berth.yaw; boat.beat = 1; trip.t = 0;
        await run((dt, q) => { // away from the rim, up, and round to the other turtle
          q.t += dt; const u = q.t; v = Math.min(24, v + dt * (u < 0.7 ? 3 : 9)); B.y += 3 * dt * soft(u / 0.7); boat.steer(clamp(wrap(bear - B.yaw) * 1.6, -2.4, 2.4) + 0.12 * Math.sin(u * 1.3)); /* straight up first; the captain turns the wheel */ const turn = soft((u - 1.2) / 2.8), was = yaw; yaw = berth.yaw + wrap(bear - berth.yaw) * turn; B.yaw = yaw; B.bank = mix(B.bank, clamp(wrap(yaw - was) / Math.max(dt, 0.004) * 0.3, -0.2, 0.2), 1 - Math.exp(-dt * 4)); B.tilt = mix(B.tilt, 0.02 + 0.09 * soft(u / 1.6), 1 - Math.exp(-dt * 3));
          const [fx, fz] = ahead(); B.x += fx * v * dt; B.z += fz * v * dt; B.y += (1.4 + 3.4 * soft(u / 2)) * dt * soft(u / 0.9); wind = clamp(v / 24); ride(); const o_ = soft((u - 0.8) / 2.4); if (goal) { goal.close = 0.6 + 0.4 * Math.exp(-Math.max(0, u - 1) / 3); goal.low = soft(u / 3); } /* it comes nearer above the sail */ lens(dt, { back: mix(9.2, 11.5, o_), up: mix(3.6, 6.4, o_), look: mix(16, 34, o_), high: mix(1.6, 3.2, o_), k: 2.2 + 1.2 * soft(u / 2), ...face?.step(dt, u, B) }); if (state === 'fail') return true; return state === 'ready' && (u > least || skip && u > 0.5) || u > LAND_WAIT;
        });
        if (state !== 'ready') { ui.cloud(true, true); await nap(430); home(); ui.cloud(false, true); if (state !== 'fail' || !o.renewed || await o.renewed()) { if (!gone) ui.say(say('wind', lang), { icon: 'breeze' }); } return; } // nothing was taken down: you stand on the jetty again
        openVeil(stage, to, lang); sound?.play?.('cloud'); import('../look.js').then(m => m.forgetPacks(new RegExp(`/(base|nature|people|moves|(?:stone_)?turtle|folk|${pack})\\.pack`))).catch(() => {}); let s = 0; await run(dt => { s += dt; const [fx, fz] = ahead(); B.x += fx * v * dt; B.z += fz * v * dt; B.y += 2 * dt; ride(); lens(dt, { back: mix(11.5, 7, soft(s)), up: mix(6.4, 4.6, soft(s)), look: 34, high: 3.2, k: 4 }); return s > 0.62; }); go(to, more);
      } finally { off(); }
    }, LAND_WAIT + 6).finally(() => { if (!gone && trip && !veil) home(); });
  }
  function home() { for (const f of far) { f.close = 1; f.low = 0; aim(f); } trip?.pass?.dispose(); rider = null; trip = null; wind = 0; sound?.wind?.(0); boat.home(); Object.assign(B, berth, { tilt: 0, bank: 0 }); put(); set(J.x, J.y, J.z, J.face); }
  const place = () => { put(); boat.seat(seat); }, ride = () => { place(); rider = { x: seat.x, y: seat.y, z: seat.z, yaw: B.yaw + Math.PI }; };

  function land() { // you stand before the harbour at once and the clouds open: no second film
    if (gone || trip) return; home(); sound?.play?.('dock'); dropVeil(450); setTimeout(() => { if (!gone && !trip) stay?.(); }, 900); // from now on you live here, also when the phone puts the game away
  }
  let spin = 0, sound = null, hint = here === 'isles' && !from && !back && save.told && !save.told('boat') ? 6 : 0, first = here === 'isles'; if (from && !veil) spin = 0;
  if (back) { dropVeil(900); setTimeout(() => { if (!gone) ui.say(say('wind', lang), { icon: 'breeze' }); }, 1200); }
  import('./lands_sound.js').then(m => { if (!gone) sound = m.createLandSound(() => o.audio, { key: here, C, me }); }).catch(() => {});

  return {
    get menuOpen() { return !!map; }, get near() { return near; }, get sound() { return sound; }, get busy() { return !!trip; }, get turtle() { return own; }, get young() { return young; }, get shell() { return shell; }, far, boat, dock, fly, land, choose, home,
    update(dt, real, elapsed = dt) {
      now = real; const f = look.U?.fogN?.value; T.update(dt, real, me); Z?.update(dt, real, me); if (trip?.step) advanceFlight(trip, elapsed); if (spin > 0) { spin = Math.max(0, spin - dt / 2.4); const k = 1 - soft(spin); B.yaw = berth.yaw - Math.PI * (1 - k) * 0 ; Object.assign(B, { x: berth.x, y: berth.y, z: berth.z, tilt: 0, bank: 0, yaw: berth.yaw + Math.PI * (1 - k) }); } put();
      if (rider) { me.x = rider.x; me.y = rider.y; me.z = rider.z; X.x = rider.x; X.y = rider.y; X.z = rider.z; X.yaw = me.yaw = rider.yaw; }
      const off = trip ? 1 : C.skyOff?.(camera.position.x) ?? 1; /* deep in a great land the others are further away */ for (const q of far) { const k = (q.close ?? 1) * off; q.group.position.set(camera.position.x * ALONG + q.off[0] * k, mix(q.off[1], camera.position.y + q.slot.d * k * 0.2, q.low || 0), camera.position.z * ALONG + q.off[2] * k); } hazed.value.value.set(260, mist, -500, -1200);
      boat.update(dt, real, !!trip); const by = near?.id; near = !trip && !map && boat.ready() ? boat.near() : null; if (near?.id === 'boat.bellwater' && by !== near.id) stony(); // before its sign on the quay you go straight there, without the map: its face still has to be ready
      if (first && !trip && o.store?.state?.started === false && Math.hypot(me.x - J.x, me.z - J.z) < 5) { first = false; ui.say(say('friend', lang), { icon: 'friend', ms: 4200 }); } // no friend yet, so no button yet: say why
      if (hint && !trip && o.store?.state?.started !== false && (hint -= dt) < 0) { hint = 1; const d = Math.hypot(me.x - J.x, me.z - J.z); if (d < 24) { hint = 0; save.tell?.('boat'); ui.say(say('hint', lang), { icon: 'glide', ms: 4200 }); } } // once, the first time you come near
      sound?.update?.(dt, { me, wind, real });
    },
    dispose() { gone = true; for (const f of clean) f(); map?.dispose(); sound?.dispose?.(); T.dispose(); Z?.dispose(); },
  };
}

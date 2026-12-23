// WOLKENTUIN, the lands: from one flying turtle to the other. In the harbour of every land lies the great ship (ship.js) with its captain at
// the wheel (captain.js); signposts lead there (harbour.js, places/harbour.js). On the quay stands a small sign for every other land: one tap there and you go. On deck
// or with the captain you choose on a small map of the sky. Then you stand beside the captain, who steers: clouds, wind, and the other turtle that comes nearer.
//
//   const T = await createTravel({ ...what need_() gives, cam: lent, here, from, back, go, first }) -> { update(dt, t), near, land(), sound, dispose }
//   here: the key of this land; from: where you came from (then land() plays the arrival); back: a land that did not come (you are home again)
//   go(key): main.js takes this land down and builds that one: nothing of the old one stays in memory (again.js, life.go)
//
// The trip in three parts: 1. here, while the ship takes off, everything of the other land is fetched; does that fail, then the ship turns back and
// nothing has changed. 2. A veil of clouds lies over the game while it is built again (it hangs outside .sky, so it stays): never a black screen.
// 3. There you stand before the harbour at once. A tap: straight on, as soon as the other side is ready.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createTurtles } from './turtles.js';
import { createShip, berth as lies, onShip, outline, STERN, SEAT, UP2, floorOf } from './ship.js';
import { createHarbour, harbourWood, plates } from './harbour.js';
import { createHomeShell } from './homeshell.js';
import { HERD } from '../places/turtle.js';
import { LANDS, openPlace, placeOf } from '../courses.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU), soft = u => { u = clamp(u); return u * u * (3 - 2 * u); }, out = u => 1 - (1 - clamp(u)) ** 3, nap = ms => new Promise(r => setTimeout(r, ms));
const SAILS = [[-5.7, 2.4, 3.2, 2.6, 10], [-0.6, 2.8, 5, 2.8, 13.4], [8.95, 1.7, 2.6, 3, 7.4]]; // where the paper hangs: z, how far to the sides, how far along, from y to y
const url = p => new URL(p, import.meta.url).href;
const TRIP = 1.5; // how long at least you see it fly
// who hangs where in the sky, seen from the jetty (turn, height, how far): from every land the same round, so each has its own fixed neighbours
const SLOTS = [{ a: 0.36, h: 66, d: 620 }, { a: 0.17, h: 132, d: 700, in: true }, { a: -0.42, h: 48, d: 680 }, { a: -2.2, h: 100, d: 660 }, { a: 1.5, h: 84, d: 690 }]; // two beside the sail when you look out over the rim, one high above the land in the very first view (in: counted from where you look when you start)
export const FAN = (here, all = LANDS) => { const i = Math.max(0, all.indexOf(here)); return all.map((_, k) => all[(i + k) % all.length]).slice(1).map((key, k) => ({ key, ...SLOTS[k % SLOTS.length] })); };
const WORDS = { board: ['Meevaren', '乘船'], where: ['Waarheen?', '去哪里？'], here: ['Je bent hier', '你在这里'], to: ['Naar', '去'], wind: ['Te veel wind. Straks lukt het weer', '风太大了，等会儿再试'], friend: ['Kies eerst een vriend. Dan vaart het schip', '先选一个朋友，大船才会出发'], hint: ['Hier ligt het reisschip. Het brengt je naar andere landen', '这就是云上大船，可以带你去别的天空之地'], ...Object.fromEntries(Object.entries(HERD).map(([k, h]) => [k, h.name])) };
const say = (k, lang) => WORDS[k]?.[lang === 'zh' ? 1 : 0] || '';

// everything of a land that comes over the line, before anything here is taken down. Fails: we stay
export async function fetchLand(key, look) {
  if (key === 'isles') return (await Promise.all([import('../places/isles.js'), import('../look.js').then(q => q.loadPack('home'))]))[0]; // its course is not made here: that is a picture of 100 ms in the middle of the flight
  const [m, q] = await Promise.all([openPlace(placeOf(key)), import('../look.js')]); await Promise.all([q.loadPack(m.PACK === 'isles' ? key : m.PACK || key), import(`./${key}.js`).catch(() => { const C = m.makeCourse({ level: 2 }); return C.live && import('.' + C.live[0].slice(6)); })]); return m;
}

// ------------------------------------------------------------ the veil: clouds over the whole screen, moved by the browser alone, so it goes on while the game is built
let veil = null;
function cloth(doc) {
  if (doc.getElementById('sky-veil-css')) return; const s = doc.createElement('style'); s.id = 'sky-veil-css';
  s.textContent = `.sky-veil{position:fixed;inset:0;z-index:60;overflow:hidden;opacity:0;transition:opacity .55s ease;touch-action:none;user-select:none;-webkit-user-select:none}.sky-veil.on{opacity:1}
.sky-veil i{position:absolute;display:block;pointer-events:none;will-change:transform}.sky-veil .c{left:-10%;width:220%;height:46%;background-repeat:repeat-x;animation:sky-go linear infinite}
@keyframes sky-go{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}@keyframes sky-bob{from{transform:translate3d(-50%,-6px,0) rotate(-2.4deg)}to{transform:translate3d(-50%,7px,0) rotate(2.4deg)}}@keyframes sky-near{from{transform:translate3d(-50%,-50%,0) scale(.34)}to{transform:translate3d(-50%,-50%,0) scale(1)}}
.sky-veil .t{left:50%;top:33%;width:min(82vw,460px);aspect-ratio:26/19;background:center/contain no-repeat;animation:sky-near 9s cubic-bezier(.16,.6,.3,1) both}.sky-veil .b{left:50%;top:54%;width:min(46vw,270px);aspect-ratio:1/.9;animation:sky-bob 1.9s ease-in-out infinite alternate}
.sky-veil p{position:absolute;left:0;right:0;bottom:max(8%,calc(env(safe-area-inset-bottom) + 34px));margin:0;text-align:center;font:500 25px/1.3 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Songti SC","Noto Serif SC",serif;letter-spacing:.04em;color:#fffaea}.sky-veil p span{display:inline-block;padding:5px 20px 7px;border-radius:22px;background:rgba(26,46,72,.5)}
.sky-map{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(18,34,58,.34);opacity:0;transition:opacity .22s}.sky-map.on{opacity:1}
.sky-map>div{position:relative;width:min(88vw,400px);aspect-ratio:1/1.12;border-radius:26px;overflow:hidden;background:radial-gradient(120% 70% at 50% 108%,#fff4dc 0,#bfe0f6 46%,#5fa8e6 100%);box-shadow:0 14px 44px rgba(16,34,60,.34),inset 0 0 0 1.5px rgba(255,250,234,.7);transform:scale(.94);transition:transform .25s cubic-bezier(.2,1.3,.4,1)}.sky-map.on>div{transform:none}
.sky-map h3{position:absolute;left:0;right:0;top:15px;margin:0;text-align:center;font:500 19px var(--serif);color:#fffaea;text-shadow:0 1px 6px rgba(20,50,90,.5)}
.sky-map button{position:absolute;width:42%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:0}.sky-away .sky-load,.sky-away .sky-turn{visibility:hidden!important}.sky-map button b{display:block;width:100%;aspect-ratio:26/19;background:center/contain no-repeat}.sky-map button span{margin-top:-7px;padding:2px 11px 3px;border-radius:12px;background:rgba(255,250,234,.92);font:500 14px var(--serif);color:var(--ink);white-space:nowrap}
.sky-map button em{max-width:150px;margin-top:3px;font:400 11.5px/1.25 var(--sans,system-ui);color:#34435c;text-shadow:0 0 4px rgba(255,250,234,.9)}.sky-map button:active b{transform:scale(1.06)}.sky-map button[disabled]{opacity:.82;cursor:default}.sky-map button[disabled] span{background:rgba(44,110,102,.92);color:#fffaea}.sky-map svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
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
const SHIP = `<svg viewBox="-4 0 108 97" width="100%" height="100%"><g stroke="#4b2f2a" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M34 62V18M56 62V3M80 58V25" stroke-width="2.4"/><path d="M36 55C28 45 27 32 35 21 47 26 51 37 50 55ZM58 57C48 41 48 22 57 5 74 14 80 35 76 57ZM81 55C78 45 78 36 81 27 90 32 93 42 92 55Z" fill="#fff1d6"/><path d="M31 35C36 30 43 32 49 40 47 31 42 25 35 21ZM51 27C60 20 71 25 78 36 75 21 67 10 57 5ZM79 36C83 33 88 35 91.500 41 90 34 86 30 81 27Z" fill="#f2a184"/><path d="M29 45Q40 42 50.500 48M50.500 41Q65 37 78 46M79 45Q86 43 92.500 48" fill="none" stroke-width=".9"/><path d="M12 60C24 66 78 68 97 56 95 74 84 84 58 84 34 84 20 78 12 60Z" fill="#a8693f"/><path d="M12 60C24 66 78 68 97 56L96 62C78 73 26 72 14.500 65Z" fill="#3f8f8c"/><path d="M13.500 63C4 58 2 48 6.500 40L0 38.500C5 31 14 32 15 39 15 46 14 50 21 63Z" fill="#fdf6e4"/><path d="M88 58V50M85.500 50H90.500" fill="none"/><path d="M86.300 57.500V53.200Q88.300 51 90.300 53.200V57.500Z" fill="#2f7476"/><circle cx="88.300" cy="50.300" r="1.900" fill="#d9a074" stroke-width=".8"/><path d="M85.900 49.400H90.700L90 47.700H86.700Z" fill="#2f6e70" stroke-width=".7"/></g><g fill="#ffd877"><circle cx="30" cy="75" r="2.200"/><circle cx="44" cy="78" r="2.200"/><circle cx="58" cy="78.500" r="2.200"/><circle cx="72" cy="76" r="2.200"/><circle cx="1.500" cy="45" r="3"/><circle cx="99" cy="51" r="3"/></g><g fill="#ffd877" opacity=".3"><circle cx="1.500" cy="45" r="6.500"/><circle cx="99" cy="51" r="6.500"/></g></svg>`;
export function openVeil(root, key, lang, onTap) {
  const doc = root.ownerDocument; cloth(doc); dropVeil(0); const el = doc.createElement('div'), q = (HERD[key] || HERD.isles).veil, c = (top, color, seed, s, o) => `<i class="c" style="top:${top}%;opacity:${o};background-image:${puffs(color, q[1], seed).replace(/"/g, '&quot;')};background-size:auto 100%;animation-duration:${s}s"></i>`;
  el.className = 'sky-veil'; el.setAttribute('aria-label', say(key, lang)); el.style.background = `linear-gradient(${q[0]},${q[1]} 52%,${q[2]} 86%,${q[2]})`;
  el.innerHTML = `${c(30, q[3], 11, 46, 0.55)}<i class="t" style="background-image:url(${url(`../assets/lands/${key}.webp`)})"></i>${c(48, q[3], 23, 24, 0.8)}<i class="b">${SHIP}</i>${c(66, q[3], 37, 11, 0.95)}<p><span>${say(key, lang)}</span></p>`; root.append(el); void el.offsetWidth; el.classList.add('on'); root.classList.add('sky-away'); // what the game says while it is built stays behind the clouds
  const v = veil = { el, key, at: Date.now(), tap: null }; el.addEventListener('pointerdown', e => { e.stopPropagation(); v.tap?.(); }); v.guard = setTimeout(() => { if (veil === v) { root.classList.remove('sky-away'); dropVeil(900); } }, 24000); return v; // a veil never stays: after 24 seconds you see what is under it (the way in, with its button)
}
export function dropVeil(ms = 900) { const v = veil; if (!v) return; veil = null; clearTimeout(v.guard); v.el.style.pointerEvents = 'none'; const bare = () => { if (!veil) v.el.parentNode?.classList.remove('sky-away'); v.el.remove(); }; if (!ms) { bare(); return; } v.el.style.transitionDuration = ms + 'ms'; v.el.classList.remove('on'); setTimeout(bare, ms + 60); }

// ------------------------------------------------------------ the part itself
export async function createTravel(o) {
  const { C, w, me, ui, look, pieces, root, lang, X, p, here, from, back, go, show, set, stay, save } = o, scene = w.scene, camera = w.camera, stage = root.parentElement || root, tier = look.tier?.name || look.tier || 'medium';
  const H = C.harbour, L = lies(H), out_ = Math.sin(H.yaw), outz = Math.cos(H.yaw), J = { x: H.gate.x + Math.sin(H.gate.yaw) * 2.4, z: H.gate.z + Math.cos(H.gate.yaw) * 2.4, y: 0, yaw: H.gate.yaw }, SKY = here === 'isles' ? -0.2 : H.yaw; // J: where you stand when you arrive, before the gate, with your back to the ship; SKY: the way the others in the sky are counted from
  const T = await createTurtles({ look, pieces }), own = C.turtle ? T.near(C.turtle, { ...H, x: L.x, z: H.z, wide: 15 }) : null, far = [], clean = []; let gone = false, rider = null, trip = null, map = null, near = null, now = 0, wind = 0, ship = null, port = null, captain = null, tries = 0, wait = 0.9;
  let shell = null; if (here === 'isles') createHomeShell({ T, look, pieces, at: 0 }).then(H => { if (gone) H.dispose(); else { shell = T.add(H); scene.add(H.group); } }).catch(e => console.warn('sky: without the turtle under the isles', e?.message)); // the one under the home world: it comes up out of the clouds when all else is there, and nothing waits for it
  if (own) scene.add(own.group);
  // the ship is a real ship: you walk up the gangway and stand on its deck, also while its picture still comes in. Nothing waits for it
  const berth = { x: L.x, y: L.y, z: L.z, yaw: L.yaw }, B = { ...berth, tilt: 0, bank: 0 }, wood = harbourWood(C, here).map(q => C.more?.(q)), signs = plates(H, here); clean.push(() => wood.forEach(q => q?.away?.())); let on = 0;
  const aboard = () => { const [a, b] = onShip(berth, me.x, me.z); return outline(a, b) < 0.3 && Math.abs(me.y - berth.y - floorOf(b)) < 1.6; };
  { let y = -1e9; for (const q of C.solids) if (q.kind === 'land' && !q.wall && q.sd(J.x, J.z) < 0) y = Math.max(y, q.top(J.x, J.z)); J.y = y > -1e8 ? y : H.y; }
  async function build() {
    wait = 1e9; try {
      const s = await createShip({ look, pieces, tier, far: tier === 'low' ? 44 : tier === 'high' ? 95 : 70 }); if (gone) return s.dispose(); ship = s; scene.add(s.group); put(); port = createHarbour({ C, here, lang, ship: s, look }); scene.add(port.group);
      const m = await import('./captain.js'); if (gone) return; const k = await m.createCaptain({ look, ship: s, root, camera, lang, me }); if (gone) k.dispose(); else captain = k;
    } catch (e) { console.warn('sky: the ship', e?.message); wait = ship ? 1e9 : 6 * ++tries; if (tries > 3) wait = 1e9; }
  }
  if (from) build(); // you come with the ship: it is there when the clouds open. Else it comes after the first picture
  // the others in the sky: they stay as far as they are, whichever way you walk, and have a haze of their own
  const hazed = { id: 1, value: { value: new THREE.Vector4(40, 2600, -400, -900) } }, seat = new THREE.Vector3();
  const aim = (f, a = f.slot.a) => { const q = SKY + a, { d, h, i } = f.slot; f.off = [Math.sin(q) * d, h, Math.cos(q) * d]; f.group.rotation.y = q + (i % 2 ? 0.45 : -0.35) + (i % 3 === 2 ? Math.PI : 0); }; // turned a little, so you see its side and its face
  FAN(here).forEach((o, i) => { const f = T.far(o.key, hazed); f.slot = { ...o, i, a: o.in ? wrap(C.start.yaw - SKY + o.a) : o.a }; aim(f); scene.add(f.group); far.push(f); });
  const mist = here === 'haunt' ? 2000 : 3400;

  // ---------------------------------------------------------- the map
  function choose() {
    if (map || trip) return; cloth(root.ownerDocument); const el = root.ownerDocument.createElement('div'), zh = lang === 'zh' ? 1 : 0, spot = k => (LANDS.length > 4 && HERD[k].at5) || HERD[k].at, ring = LANDS.map(spot).map(([x, y]) => [x, y * 1.12, Math.atan2(y - 52, x - 50)]).sort((a, b) => a[2] - b[2]), way = ring.map(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length], mx = (x + u) / 2, my = (y + v) / 2; return `M${x} ${y}Q${(mx + (mx - 50) * 0.3).toFixed(1)} ${(my + (my - 56) * 0.3).toFixed(1)} ${u} ${v}`; }).join(''); el.className = 'sky-map';
    el.innerHTML = `<div role="dialog" aria-label="${say('where', lang)}"><svg viewBox="0 0 100 112" preserveAspectRatio="none"><g fill="none" stroke="#fffaea" stroke-width=".7" stroke-dasharray="1.6 2.2" stroke-linecap="round" opacity=".8"><path d="${way}"/></g></svg><h3>${say('where', lang)}</h3>${LANDS.map(k => `<button data-k="${k}" ${k === here ? 'disabled' : ''} style="left:${spot(k)[0]}%;top:${spot(k)[1]}%"><b style="background-image:url(${url(`../assets/lands/${k}.webp`)})"></b><span>${say(k === here ? 'here' : k, lang)}</span>${HERD[k].note && k !== here ? `<em>${HERD[k].note[zh]}</em>` : ''}</button>`).join('')}</div>`;
    const shut = () => { if (!map) return; map = null; el.classList.remove('on'); setTimeout(() => el.remove(), 240); }; map = { el, shut }; root.append(el); void el.offsetWidth; el.classList.add('on'); sound?.play?.('sail', { vol: 0.7 });
    el.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === el) shut(); }); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; o.input?.tick?.(8); shut(); fly(b.dataset.k); });
  }

  // ---------------------------------------------------------- flying
  function put() { if (ship) { ship.group.position.set(B.x, B.y, B.z); ship.group.rotation.set(B.tilt, B.yaw, B.bank, 'YXZ'); } }
  const eye = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, k: 0 }, ahead = () => [-Math.sin(B.yaw), -Math.cos(B.yaw)];
  function lens(dt, { back: bk = 17, up = 7, look: lk = 14, side = -8, high = 3, k = 3, hard = false, to = null, part = 0 } = {}) { // behind the ship, to its open side, and it comes there softly
    let [fx, fz] = ahead(); if (to && part > 0) { const q = Math.atan2(fx, fz), a = q + wrap(Math.atan2(to.x - B.x, to.z - B.z) - q) * part; fx = Math.sin(a); fz = Math.cos(a); } /* half way between where the ship goes and what there is to see */ const x = B.x - fx * bk - fz * side, y = B.y + up, z = B.z - fz * bk + fx * side, a = hard ? 1 : 1 - Math.exp(-dt * k); eye.x = mix(eye.x, x, a); eye.y = mix(eye.y, y, a); eye.z = mix(eye.z, z, a); eye.tx = mix(eye.tx, B.x + fx * lk, a); eye.ty = mix(eye.ty, B.y + high, a); eye.tz = mix(eye.tz, B.z + fz * lk, a);
    camera.position.set(eye.x, eye.y, eye.z); camera.up.set(0, 1, 0); camera.lookAt(eye.tx, eye.ty, eye.tz); if (Math.abs(camera.fov - 56) > 0.1) { camera.fov = mix(camera.fov, 56, hard ? 1 : 1 - Math.exp(-dt * 2)); camera.updateProjectionMatrix(); }
  }
  const from_ = () => { const d = new THREE.Vector3(); camera.getWorldDirection(d); Object.assign(eye, { x: camera.position.x, y: camera.position.y, z: camera.position.z, tx: camera.position.x + d.x * 12, ty: camera.position.y + d.y * 12, tz: camera.position.z + d.z * 12 }); };
  const run = f => new Promise(r => { const q = trip; q.step = dt => { if (f(dt, q)) { q.step = null; r(); } }; });
  const listenTap = f => { const g = e => { f(); }; root.addEventListener('pointerdown', g, true); return () => root.removeEventListener('pointerdown', g, true); };

  function fly(to) {
    if (trip || gone || !ship) return; near = null; trip = { to, t: 0 }; let state = 'wait'; fetchLand(to, look).then(() => (state = 'ready'), e => { console.warn('sky: that land does not come', e?.message); state = 'fail'; });
    const image = new Image(); image.src = url(`../assets/lands/${to}.webp`); captain?.say('go');
    show(async () => {
      let skip = false; const off = listenTap(() => { if (trip?.t > 0.9) skip = true; }); clean.push(off);
      try {
        from_(); const a = { x: me.x, y: me.y, z: me.z, yaw: X.yaw }, hop = aboard() ? 0.25 : 1.5; o.audio?.play?.('jump'); ship.reach = 1e9; // you come beside the captain
        await run((dt, q) => { q.t += dt; const u = clamp(q.t / 0.75), k = soft(u); place(); rider = { x: mix(a.x, seat.x, k), y: mix(a.y, seat.y, k) + Math.sin(Math.PI * u) * hop, z: mix(a.z, seat.z, k), yaw: a.yaw + wrap(B.yaw + Math.PI - a.yaw) * k, air: u < 1 && hop > 1 }; ship.open = soft(u); ship.calm = u; lens(dt, { k: 1.5 }); return u >= 1; });
        sound?.play?.('sail'); sound?.wind?.(1); const goal = far.find(f => f.key === to); if (goal && Math.abs(wrap(Math.atan2(goal.off[0], goal.off[2]) - H.yaw)) > 1.2) aim(goal, H.yaw + 0.05 - SKY); /* it hung above the land behind you: you fly out over the rim, never over the roofs */ const bear = goal ? Math.atan2(-goal.off[0], -goal.off[2]) : berth.yaw; let v = 0, yaw = berth.yaw; ship.beat = 1; ship.open = 1; trip.t = 0;
        await run((dt, q) => { // straight up first, away from the rim, and round to the other turtle
          q.t += dt; const u = q.t; v = Math.min(22, v + dt * (u < 0.7 ? 3 : 8)); const turn = soft((u - 0.7) / 3), was = yaw; yaw = berth.yaw + wrap(bear - berth.yaw) * turn; const w_ = wrap(yaw - was) / Math.max(dt, 0.004); B.yaw = yaw; B.bank = mix(B.bank, clamp(w_ * 0.3, -0.2, 0.2), 1 - Math.exp(-dt * 3)); B.tilt = mix(B.tilt, 0.02 + 0.09 * soft(u / 1.8), 1 - Math.exp(-dt * 2.4)); ship.steer = clamp(w_ * 2.6, -2.4, 2.4) + 0.12 * Math.sin(u * 1.3);
          const [fx, fz] = ahead(); B.x += fx * v * dt; B.z += fz * v * dt; B.y += 6 * dt * soft(u / 0.7); wind = clamp(v / 22); ride(); const o_ = soft((u - 0.8) / 2.6); if (goal) { goal.close = 0.6 + 0.4 * Math.exp(-Math.max(0, u - 1) / 3); goal.low = soft(u / 3); } /* it comes nearer beside the sails */ lens(dt, { back: mix(17, 21, o_), up: mix(7, 8.4, o_), look: mix(14, 34, o_), high: mix(3, 5, o_), side: mix(-8, -6, o_), k: 2 + 1.4 * soft(u / 2) }); if (state === 'fail') return true; return state === 'ready' && (u > TRIP || skip && u > 0.5) || u > 26;
        });
        if (state !== 'ready') { ui.cloud(true, true); await nap(430); home(); ui.cloud(false, true); captain?.say('wind'); ui.say(say('wind', lang), { icon: 'breeze' }); return; } // nothing was taken down: you stand before the harbour again
        openVeil(stage, to, lang); sound?.play?.('cloud'); import('../look.js').then(m => m.forgetPacks(new RegExp(`/(garden|nature|people|moves|turtle|ship|folk|${to})\\.pack`))).catch(() => {}); let s = 0; await run(dt => { s += dt; const [fx, fz] = ahead(); B.x += fx * v * dt; B.z += fz * v * dt; B.y += 2 * dt; ride(); lens(dt, { back: mix(21, 16, soft(s)), up: mix(8.4, 6.6, soft(s)), look: 34, high: 5, side: -6, k: 4 }); return s > 0.62; }); go(to);
      } finally { off(); }
    }, 40).finally(() => { if (!gone && trip && !veil) home(); });
  }
  function home() { for (const f of far) { f.close = 1; f.low = 0; aim(f); } rider = null; trip = null; wind = 0; sound?.wind?.(0); if (ship) { ship.beat = 0; ship.open = 0; ship.steer = 0; ship.calm = 0; ship.reach = tier === 'low' ? 44 : tier === 'high' ? 95 : 70; } Object.assign(B, berth, { tilt: 0, bank: 0 }); put(); set(J.x, J.y, J.z, J.yaw); }
  const place = () => { put(); if (ship) seat.copy(ship.at(SEAT)); }, ride = () => { place(); rider = { x: seat.x, y: seat.y, z: seat.z, yaw: B.yaw + Math.PI }; };

  function land() { // you stand before the harbour at once and the clouds open: no second film
    if (gone || trip) return; home(); sound?.play?.('dock'); dropVeil(450); setTimeout(() => { if (!gone && !trip) stay?.(); }, 900); // from now on you live here, also when the phone puts the game away
  }
  let sound = null, hint = here === 'isles' && !from && !back && save.told && !save.told('boat') ? 6 : 0, first = here === 'isles';
  if (back) { dropVeil(900); setTimeout(() => { if (!gone) ui.say(say('wind', lang), { icon: 'breeze' }); }, 1200); }
  import('./lands_sound.js').then(m => { if (!gone) sound = m.createLandSound(() => o.audio, { key: here, C, me }); }).catch(() => {});

  return {
    get near() { return near; }, get sound() { return sound; }, get busy() { return !!trip; }, get turtle() { return own; }, get shell() { return shell; }, far, get ship() { return ship; }, get port() { return port; }, get captain() { return captain; }, fly, land, choose, home,
    update(dt, real) {
      now = real; if ((wait -= dt) < 0) build(); T.update(dt, real, me); trip?.step?.(dt); put();
      if (rider) { me.x = rider.x; me.y = rider.y; me.z = rider.z; X.x = rider.x; X.y = rider.y; X.z = rider.z; X.yaw = me.yaw = rider.yaw; }
      for (const q of far) { const k = q.close ?? 1; q.group.position.set(camera.position.x * 0.8 + q.off[0] * k, mix(q.off[1], camera.position.y + q.slot.d * k * 0.2, q.low || 0), camera.position.z * 0.8 + q.off[2] * k); } hazed.value.value.set(260, mist, -500, -1200);
      if (ship) {
        on = mix(on, !trip && aboard() ? 1 : 0, 1 - Math.exp(-dt * 5)); if (!trip) { ship.calm = on; ship.steer = 0.35 * Math.sin(real * 0.33) + 0.12 * Math.sin(real * 0.9); } ship.night = look.U?.night?.value || 0; ship.update(dt, real, camera.position); captain?.update(dt, real, !!trip);
        const [cx, cz] = onShip(B, camera.position.x, camera.position.z), cy = camera.position.y - B.y; let shut = false; if (!trip && on > 0.3) for (const [z, x, l, y0, y1] of SAILS) if (Math.abs(cz - z) < l && Math.abs(cx) < x && cy > y0 && cy < y1) shut = true; ship.sails.visible = !shut; // the lens hangs in a sail: then you see yourself, not the cloth
      }
      if (!trip && !map && ship) {
        near = null; let best = 1.5; for (const q of signs) { const d = Math.hypot(me.x - q.fx, me.z - q.fz); if (d < best && Math.abs(me.y - q.y) < 1.2) { best = d; near = { id: 'boat.' + q.key, d: Math.max(0.3, d * 0.5), icon: 'ship', label: say('to', lang) + (lang === 'zh' ? '' : ' ') + say(q.key, lang), x: q.x, z: q.z, use: () => fly(q.key) }; } } // before the sign of a land: one tap and you go
        if (!near) { const [a, b] = [(me.x - H.x) * outz - (me.z - H.z) * out_, (me.x - H.x) * out_ + (me.z - H.z) * outz], quay = a > -2.4 && a < 5.2 && b > -1.7 && b < 4.2 && Math.abs(me.y - H.y) < 1.7; if (quay || aboard()) near = { id: 'boat', d: 1.1, icon: 'ship', label: say('board', lang), x: L.x, z: L.z, use: choose, at: null }; }
      } else near = null; if (map && Math.hypot(p.vx, p.vz) > 2.5) map.shut();
      if (first && !trip && o.store?.state?.started === false && Math.hypot(me.x - J.x, me.z - J.z) < 5) { first = false; ui.say(say('friend', lang), { icon: 'friend', ms: 4200 }); } // no friend yet, so no button yet: say why
      if (hint && !trip && o.store?.state?.started !== false && (hint -= dt) < 0) { hint = 1; const d = Math.hypot(me.x - J.x, me.z - J.z); if (d < 16) { hint = 0; save.tell?.('boat'); ui.say(say('hint', lang), { icon: 'ship', ms: 4200 }); } } // once, the first time you come near
      sound?.update?.(dt, { me, wind, real });
    },
    dispose() { gone = true; for (const f of clean) f(); map?.el.remove(); sound?.dispose?.(); captain?.dispose(); port?.dispose(); ship?.dispose(); T.dispose(); },
  };
}

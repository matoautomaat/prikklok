// WOLKENTUIN, the houses: the living part of the island with a house (places/house.js). It draws the house and what stands in it, opens the walls and the roof that are
// between you and the lens, and lets you decorate your own. At somebody else's (X.visit: { id, name }) you walk and look; there is no button, and the service has no way to change it.
// Decorating: the lens looks from above. Tap a thing in the tray: it stands in the nearest free place. Drag it or tap where it must go, turn it, put it away. Squares of a metre (rules/house.js); every step is kept at once.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { GOODS, SHOP, RARE, OLD, ROOM, GARDEN, MOST, span, fits, lying, newHouse } from './rules/house.js';
import { merged, shell, picture, FLOOR, WALL } from './house_things.js';
import { COIN } from './houses.js';

const { min, max, round, abs, hypot, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
const T = { deco: ['Decorate', '布置'], done: ['Done', '完成'], turn: ['Turn', '转一转'], away: ['Put away', '收起来'], in: ['House', '屋里'], out: ['Garden', '花园'], buy: ['Buy', '购买'], poor: ["Not enough coins yet. Beat animals or serve guests in Chen's Garden", '金币还不够，打败野兽或给餐厅客人上菜可以得到金币'], room: ['No free place here', '这里放不下'], of: ["{n}'s house", '{n}的小屋'], gone: ['This house is not open now', '这座小屋现在进不去'], first: ['Your own island! Tap Decorate', '这是你自己的小岛！点“布置”吧'], later: ['Decorating works again soon', '稍后就可以布置了'], full: ['The house is full', '小屋已经满了'], tip: ['Tap a thing, then tap a place', '先点一个物件，再点一个地方'] };
const CSS = `.hs-layer{position:absolute;inset:0;pointer-events:none;z-index:6}.hs-layer>*{pointer-events:auto}.hs-layer [hidden]{display:none!important}.hs-coin{width:20px;height:20px;flex:none}
.sky .hs-deco{position:absolute;right:calc(var(--r) + 50px);top:calc(var(--t) + 54px);display:flex;align-items:center;gap:7px;height:44px;padding:0 15px 0 11px;border-radius:22px;background:rgba(255,250,234,.93);color:var(--ink);font:600 15px var(--sans);box-shadow:0 3px 12px rgba(18,44,52,.28)}.hs-deco .sky-i{font-size:22px;color:var(--red)}.sky:not([data-view=play]) .hs-deco,.sky.is-quiet .hs-deco{display:none}
.hs-glass{position:absolute;inset:0;touch-action:none}.hs-top{position:absolute;left:var(--l);right:var(--r);top:var(--t);display:flex;align-items:center;gap:8px;pointer-events:none!important}.hs-top>*{pointer-events:auto}
.hs-zone{display:flex;padding:3px;border-radius:22px;background:rgba(255,250,234,.93);box-shadow:0 3px 12px rgba(18,44,52,.28)}.sky .hs-zone button{height:38px;padding:0 14px;border-radius:19px;color:var(--ink);font:600 14px var(--sans)}.sky .hs-zone button[aria-pressed=true]{background:var(--jade);color:var(--ivory)}
.hs-purse{display:flex;align-items:center;gap:5px;height:38px;padding:0 12px 0 9px;border-radius:19px;background:rgba(255,250,234,.93);color:var(--ink);font:700 15px var(--sans);font-variant-numeric:tabular-nums}.sky .hs-done{margin-left:auto;height:44px;padding:0 18px;border-radius:22px;background:var(--red);color:var(--ivory);font:600 15px var(--sans);box-shadow:0 3px 12px rgba(18,44,52,.28)}
.hs-tray{position:absolute;left:0;right:0;bottom:0;padding:9px 0 max(10px,env(safe-area-inset-bottom));background:rgba(251,245,230,.96);border-radius:20px 20px 0 0;box-shadow:0 -4px 20px rgba(18,44,52,.22)}.hs-row{display:flex;gap:8px;overflow-x:auto;overscroll-behavior:contain;touch-action:pan-x;padding:0 12px;scrollbar-width:none}.hs-row::-webkit-scrollbar{display:none}
.sky .hs-item{position:relative;flex:none;width:86px;height:112px;padding:3px 4px 5px;border-radius:14px;background:#efe5cb;color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:space-between;font:500 11.5px/1.15 var(--sans);text-align:center}.hs-item canvas{width:56px;height:56px}.hs-item span{display:flex;align-items:center;justify-content:center;min-height:26px;max-height:26px;overflow:hidden}.hs-item em{display:flex;align-items:center;gap:3px;font:700 13px/18px var(--sans);font-style:normal}.hs-item em .hs-coin{width:14px;height:14px}
.sky .hs-item.is-mine{background:#d5e8da}.hs-item.is-mine em{position:absolute;right:5px;top:4px;min-width:20px;height:20px;justify-content:center;border-radius:10px;background:var(--jade);color:var(--ivory);font-size:12px}.sky .hs-item.is-dear{opacity:.55}.sky .hs-item.is-ask{background:var(--jade);color:var(--ivory)}
.hs-pick{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(142px + max(10px,env(safe-area-inset-bottom)));display:flex;gap:8px}.sky .hs-pick button{height:46px;padding:0 15px 0 12px;display:flex;align-items:center;gap:6px;border-radius:23px;background:rgba(255,250,234,.96);color:var(--ink);font:600 14px var(--sans);white-space:nowrap;box-shadow:0 3px 14px rgba(18,44,52,.3)}.sky .hs-pick .hs-ok{background:var(--jade);color:var(--ivory)}.hs-pick .sky-i{font-size:21px}
@media (orientation:landscape) and (max-height:540px){.hs-tray{left:auto;top:0;width:calc(196px + env(safe-area-inset-right));padding:10px env(safe-area-inset-right) 0 0;border-radius:20px 0 0 20px}.hs-row{flex-wrap:wrap;align-content:flex-start;height:100%;overflow:hidden auto;touch-action:pan-y;padding:0 8px 14px}.hs-top{right:calc(206px + env(safe-area-inset-right))}.hs-pick{left:calc(50% - 98px);bottom:var(--b)}}`;

// where a thing stands in metres, from its cell
export function placeOf(q) {
  const s = span(q), g = GOODS[q.k]; if (g.at === 'wall') return q.r ? { x: q.r === 1 ? ROOM.x0 : ROOM.x1, y: FLOOR, z: s.z + s.d / 2, yaw: q.r === 1 ? PI / 2 : -PI / 2 } : { x: s.x + s.w / 2, y: FLOOR, z: ROOM.z0, yaw: 0 };
  return { x: s.x + s.w / 2, y: s.z < 0 ? FLOOR : 0, z: s.z + s.d / 2, yaw: q.r * PI / 2 };
}
// the free place nearest to where you look, or null
export function freeNear(put, k, zone, cx, cz, id = 0) {
  const g = GOODS[k], A = zone === 'in' ? ROOM : GARDEN; let best = null, m = 1e9;
  for (const r of g.at === 'wall' ? [0, 1, 3] : [0, 1]) for (let x = g.at === 'wall' ? min(0, A.x0) : A.x0; x < A.x1; x++) for (let z = g.at === 'wall' && r === 0 ? 0 : A.z0; z < (g.at === 'wall' && r === 0 ? 1 : A.z1); z++) { const q = { id, k, x, z, r }; if (!fits(put, q)) continue; const p = placeOf(q), d = hypot(p.x - cx, p.z - cz) + r * 0.6; if (d < m) { m = d; best = q; } }
  return best;
}

export async function createHouse(X) {
  const { w, C, ui, store, look, lens, input, p, root } = X, me = X.me, visit = X.visit || null, zh = X.lang === 'zh' ? 1 : 0, word = k => T[k][zh], doc = root.ownerDocument, mat = look.toon({ kind: 'wood', vertexColors: true }), glow = look.toon({ kind: 'cloth', glow: 0.9, rim: 0.3, vertexColors: true });
  const group = new THREE.Group(), made = [], bodies = []; group.name = 'house'; w.scene.add(group); let gone = false, house = null, meet = null, drawn = '', locked = false, edit = null, near = null;
  const mesh = (g, m = mat, to = group) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === mat; o.frustumCulled = false; to.add(o); return o; };
  const S = shell(), floor = mesh(S.floor), roof = mesh(S.roof), walls = {}; for (const k in S.walls) { walls[k] = new THREE.Group(); group.add(walls[k]); mesh(S.walls[k], mat, walls[k]); }

  // ------------------------------------------------------------ what stands there
  const drop = o => { o.removeFromParent(); o.geometry.dispose(); };
  function draw() {
    const put = (house?.put ?? []).filter(q => GOODS[q.k] && q.id !== edit?.sel?.id), key = JSON.stringify(put); if (key === drawn) return; drawn = key;
    for (const o of made.splice(0)) drop(o); for (const s of bodies.splice(0)) s.away();
    const at = q => ({ k: q.k, ...placeOf(q) }), add = (l, to) => { if (!l.length) return; const g = merged(l.map(at)); made.push(mesh(g.solid, mat, to)); if (g.light) made.push(mesh(g.light, glow, to)); };
    add(put.filter(q => GOODS[q.k].at !== 'wall'), group); for (const [k, r] of [['n', 0], ['w', 1], ['e', 3]]) add(put.filter(q => GOODS[q.k].at === 'wall' && q.r === r), walls[k]);
    for (const q of put) { const g = GOODS[q.k]; if (!(g.h > 0) || g.at === 'wall') continue; const s = span(q), o = placeOf(q), hx = s.w === 1 ? 0.3 : s.w / 2 - 0.12, hz = s.d === 1 ? 0.3 : s.d / 2 - 0.12; bodies.push(C.more({ kind: 'box', x: o.x, y: o.y + g.h, z: o.z, hx, hz, h: g.h + 0.1, look: 'none' })); }
  }
  const take = () => { if (!visit && store.state.house) { house = store.state.house; draw(); if (edit) { if (edit.sel?.id && !house.put.some(q => q.id === edit.sel.id)) pick(null); tray(); } } };
  const off = store.on((s, what) => { if (gone) return; take(); if (what?.refused === 'deco' || what?.refused === 'buy') ui.say(word({ no_coins: 'poor', full: 'full', no_room: 'room' }[what.code] || 'later'), { icon: 'home' }); });
  const ready = (async () => {
    if (visit) { try { const a = await store.do('house', { visit: visit.id }); house = a.visit; meet = a.visit.room; } catch { house = { put: [] }; if (!gone) setTimeout(() => { if (!gone) ui.say(word('gone'), { icon: 'home', ms: 4200 }); }, 1500); } }
    else { take(); try { const a = await store.do('house'); meet = a.room; take(); if (a.first) setTimeout(() => { if (!gone) ui.say(word('first'), { icon: 'home', ms: 5200 }); }, 2200); } catch { if (!house) { house = newHouse(store.state); locked = true; } } } // a service that does not know houses yet, or no line: you still have a house to walk in
    if (!gone) draw();
  })();

  // ------------------------------------------------------------ the picture opens: a wall or the roof between you and the lens is not drawn
  const inRoom = () => me.x > ROOM.x0 - 0.2 && me.x < ROOM.x1 + 0.2 && me.z > ROOM.z0 - 0.2 && me.z < ROOM.z1 + 0.1 && me.y < 2.5;
  const cross = (a, b, v) => (a - v) * (b - v) < 0 ? (v - a) / (b - a) : -1;
  function open_() {
    if (edit) { roof.visible = edit.zone === 'out'; for (const k in walls) walls[k].visible = edit.zone === 'out' || k !== 's'; return; }
    const e = w.camera.position, inn = inRoom(), y = me.y + 1, hits = (axis, v, a0, a1) => { const o = axis === 'z' ? 'x' : 'z', u = cross(e[axis], me[axis], v); if (u < 0) return false; const h = e.y + (y - e.y) * u, s = e[o] + (me[o] - e[o]) * u; return h < WALL + 0.3 && s > a0 - 0.4 && s < a1 + 0.4; };
    walls.n.visible = !(inn ? e.z < ROOM.z0 : hits('z', ROOM.z0, ROOM.x0, ROOM.x1)); walls.s.visible = !(inn ? e.z > ROOM.z1 - 0.1 : hits('z', ROOM.z1, ROOM.x0, ROOM.x1)); walls.w.visible = !(inn ? e.x < ROOM.x0 : hits('x', ROOM.x0, ROOM.z0, ROOM.z1)); walls.e.visible = !(inn ? e.x > ROOM.x1 : hits('x', ROOM.x1, ROOM.z0, ROOM.z1));
    let r = inn; if (!r) for (let i = 0; i <= 8 && !r; i++) { const u = i / 8, a = e.x + (me.x - e.x) * u, b = e.z + (me.z - e.z) * u, h = e.y + (y - e.y) * u; r = h > 2.4 && h < 5.9 && a > ROOM.x0 - 1.1 && a < ROOM.x1 + 1.1 && b > ROOM.z0 - 1.1 && b < ROOM.z1 + 1.1; } roof.visible = !r;
  }

  // ------------------------------------------------------------ decorating
  const css = doc.createElement('style'), layer = ui.layer('hs-layer'), mk = (cls, html, tag = 'div') => { const e = doc.createElement(tag); e.className = cls; if (tag === 'button') e.type = 'button'; e.innerHTML = html; layer.append(e); return e; }, words = k => `<span>${word(k)}</span>`; css.textContent = CSS; doc.head.append(css);
  const B = mk('hs-deco', ui.icon('home') + words('deco'), 'button'), glass = mk('hs-glass', ''), top = mk('hs-top', `<div class="hs-zone"><button type="button" data-z="in">${word('in')}</button><button type="button" data-z="out">${word('out')}</button></div><div class="hs-purse">${COIN}<b></b></div><button type="button" class="hs-done">${word('done')}</button>`), bar = mk('hs-tray', '<div class="hs-row"></div>'), hand = mk('hs-pick', `<button type="button" data-a="turn">${ui.icon('again')}${words('turn')}</button><button type="button" data-a="away">${ui.icon('back')}${words('away')}</button><button type="button" class="hs-ok" data-a="ok">${ui.icon('check')}</button>`), row = bar.firstChild;
  const show = () => { for (const e of [glass, top, bar]) e.hidden = !edit; hand.hidden = !edit?.sel; hand.firstChild.hidden = !!edit?.sel && GOODS[edit.sel.k].at === 'wall'; B.hidden = !!edit || !!visit || locked; for (const b of top.querySelectorAll('[data-z]')) b.setAttribute('aria-pressed', String(b.dataset.z === edit?.zone)); }; show();
  const tile = mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#58c48a', transparent: true, opacity: 0.5, depthWrite: false })); tile.visible = false; let held = null, grid = null, ask = null;
  const pics = new Map(), pic = k => { let c = pics.get(k); if (!c) pics.set(k, c = picture(k, 124, doc)); const o = doc.createElement('canvas'); o.width = o.height = 124; o.getContext('2d').drawImage(c, 0, 0); return o; };
  let trayed = '', filling = 0;
  function tray() { // yours first, then what you can buy
    const s = store.state, coins = s.coins | 0, mine = lying(s), ok = g => (edit.zone === 'in' ? g.at !== 'out' : g.at === 'both' || g.at === 'out'), list = [...[...RARE, ...OLD, ...SHOP].filter(g => mine[g.id] && ok(g)).map(g => ({ g, n: mine[g.id] })), ...SHOP.filter(ok).slice().sort((a, b) => a.price - b.price).map(g => ({ g }))];
    top.querySelector('b').textContent = coins; const key = edit.zone + coins + ask + list.map(q => q.g.id + (q.n || '')).join(); if (key === trayed) return; trayed = key; const turn = ++filling, was = [row.scrollLeft, row.scrollTop]; row.textContent = '';
    const todo = []; for (const { g, n } of list) { const b = doc.createElement('button'), asks = !n && ask === g.id; b.type = 'button'; b.className = 'hs-item' + (n ? ' is-mine' : asks ? ' is-ask' : g.price > coins ? ' is-dear' : ''); b.dataset.k = g.id; if (n) b.dataset.mine = 1; const c = doc.createElement('i'), name = doc.createElement('span'), em = doc.createElement('em'); c.style.cssText = 'display:block;width:56px;height:56px'; name.textContent = g.name[zh]; em.innerHTML = n ? n : (asks ? word('buy') + ' ' : '') + COIN + g.price; b.append(c, name, em); row.append(b); if (pics.has(g.id)) c.append(pic(g.id)); else todo.push([c, g.id]); }
    row.scrollLeft = was[0]; row.scrollTop = was[1]; const next = () => { if (gone || turn !== filling || !todo.length) return; const t0 = performance.now(); while (todo.length && performance.now() - t0 < 6) { const [c, k] = todo.shift(); c.append(pic(k)); } setTimeout(next, 16); }; next();
  }
  const good = q => fits(house.put, q);
  function seat(q) { // the held thing and the square under it
    const o = placeOf(q), s = span(q), wall = GOODS[q.k].at === 'wall', ok = good(q); held.position.set(o.x, o.y + (wall ? 0 : 0.03), o.z); held.rotation.y = o.yaw; tile.visible = true; tile.material.color.set(ok ? '#58c48a' : '#e0563c');
    if (wall) { tile.position.set(o.x + (q.r === 1 ? 0.03 : q.r === 3 ? -0.03 : 0), 1.62, o.z + (q.r ? 0 : 0.03)); tile.scale.set(max(0.04, s.w), 1.15, max(0.04, s.d)); } else { tile.position.set(o.x, o.y + 0.05, o.z); tile.scale.set(s.w, 0.02, s.d); } edit.now = q; return ok;
  }
  function pick(q) {
    if (held) { for (const o of [...held.children]) drop(o); held.removeFromParent(); held = null; } tile.visible = false; edit.sel = q ? { ...q } : null; edit.now = null; draw();
    if (q) { held = new THREE.Group(); const g = merged([{ k: q.k, x: 0, y: 0, z: 0, yaw: 0 }]); mesh(g.solid, mat, held); if (g.light) mesh(g.light, glow, held); group.add(held); seat(q); } show();
  }
  const send = (a, args) => store.do(a, args).catch(() => {}), tick = n => input.tick?.(n);
  function settle(q) { if (!good(q)) { seat(edit.sel); tick(24); ui.say(word('room'), { icon: 'home', ms: 1600 }); return false; } const { x, z, r, id } = q; edit.sel = { ...q }; seat(q); if (id) send('deco', { id, x, z, r }); tick(10); X.audio?.play?.('pick', { vol: 0.5 }); return true; }
  function fetch_(k) { // out of the tray: it stands at once in the nearest free place, and you hold it
    if (house.put.length >= MOST) return ui.say(word('full'), { icon: 'home' }); const q = freeNear(house.put, k, edit.zone, edit.x, edit.z, house.n + 1); if (!q) return ui.say(word('room'), { icon: 'home' });
    pick(null); send('deco', { k, x: q.x, z: q.z, r: q.r }); const o = store.state.house.put.find(e => e.id === q.id); if (o) { pick(o); const c = placeOf(o); edit.gx = c.x; edit.gz = c.z; } tick(12); X.audio?.play?.('pick');
  }
  row.addEventListener('click', e => { const b = e.target.closest('.hs-item'); if (!b || !edit) return; const k = b.dataset.k; if (b.dataset.mine) { ask = null; return fetch_(k); } if ((store.state.coins | 0) < GOODS[k].price) { tick(24); return ui.say(word('poor'), { icon: 'home', ms: 3200 }); } if (ask !== k) { ask = k; return tray(); } ask = null; const had = lying(store.state)[k] | 0; send('buy', { thing: k }); if ((lying(store.state)[k] | 0) > had) fetch_(k); tray(); }); // two taps: the first one asks
  hand.addEventListener('click', e => { const a = e.target.closest('button')?.dataset.a, q = edit?.sel; if (!q) return; if (a === 'ok') pick(null); else if (a === 'away') { pick(null); send('deco', { away: q.id }); X.audio?.play?.('fold'); } else if (a === 'turn') { const r = (q.r + 1) % 4; for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, -1], [-1, 1], [1, 1], [-1, -1]]) { const n = { ...q, r, x: q.x + dx, z: q.z + dz }; if (good(n)) return void settle(n); } const n = { ...q, r: (q.r + 2) % 4 }; if (good(n)) settle(n); else ui.say(word('room'), { icon: 'home', ms: 1600 }); } });
  const zone = z => { pick(null); ask = null; Object.assign(edit, { zone: z, x: 0, z: z === 'in' ? -5.6 : 6.6, gx: null }); net(); show(); tray(); };
  function net() { if (grid) drop(grid); const A = edit.zone === 'in' ? ROOM : GARDEN, v = [], y = edit.zone === 'in' ? FLOOR + 0.012 : 0.05; for (let x = A.x0; x <= A.x1; x++) v.push(x, y, A.z0, x, y, A.z1); for (let z = A.z0; z <= A.z1; z++) v.push(A.x0, y, z, A.x1, y, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#fffaea', transparent: true, opacity: 0.34, depthWrite: false })); grid.frustumCulled = false; group.add(grid); }
  top.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !edit) return; if (b.dataset.z) zone(b.dataset.z); else finish(); });
  B.onclick = () => { if (edit || visit || locked || !store.state.house || X.travel?.()?.busy) return; edit = { zone: 'in', x: 0, z: 0, sel: null, now: null, gx: null }; ui.quiet(true); input.surface?.('modal'); lens.take(eye); X.audio?.play?.('pick'); zone(inRoom() || me.z < 1 ? 'in' : 'out'); if (!X.save?.told?.('house.deco')) { X.save?.tell?.('house.deco'); ui.say(word('tip'), { icon: 'hand', ms: 3600 }); } };
  function finish() {
    if (!edit) return; pick(null); edit = null; ask = null; trayed = ''; if (grid) drop(grid); grid = null; draw(); ui.quiet(false); input.surface?.(); lens.release(); show(); X.audio?.play?.('fold');
    if (bodies.some(s => abs(me.x - s.x) < s.hx + 0.4 && abs(me.z - s.z) < s.hz + 0.4 && me.y < s.y - 0.05)) X.hop({ x: 0, y: me.z < 0 ? FLOOR : 0, z: me.z < 0 ? -2 : 6, yaw: PI, quick: true }); // something stands where you stood: a step aside
  }
  // the lens of decorating: from above, as near as the screen allows, a finger on the floor moves it
  const TILT = 1.02, FOV = 46, scale = () => { const W = root.clientWidth, H = root.clientHeight, side = W > H && H <= 540; return { H, side, px: side ? min((W - 215) / 12.8, (H - 12) / 10.6) : min(W / 10.4, 64) }; };
  function eye(camera, dt) {
    const { H, side, px } = scale(), d = H / (2 * px * Math.tan(FOV * PI / 360)), A = edit.zone === 'in' ? ROOM : GARDEN, k = 1 - Math.exp(-dt * 9);
    if (edit.gx != null) { edit.x += (edit.gx * 0.8 - edit.x) * k; edit.z += (edit.gz - edit.z) * k; if (hypot(edit.gx * 0.8 - edit.x, edit.gz - edit.z) < 0.05) edit.gx = null; } edit.x = clamp(edit.x, A.x0 + 3.5, A.x1 - 3.5); edit.z = clamp(edit.z, A.z0 + 2.5, A.z1 - 2.5);
    const x = edit.x + (side ? 100 / px : 0), z = edit.z + (side ? 0 : 78 / px / Math.sin(TILT)); camera.position.set(x, d * Math.sin(TILT), z + d * Math.cos(TILT)); camera.up.set(0, 1, 0); camera.lookAt(x, 0, z); if (abs(camera.fov - FOV) > 0.01) { camera.fov = FOV; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  }
  const ray = new THREE.Raycaster(), V = new THREE.Vector3(), N = new THREE.Vector2(), aim = e => { const r = glass.getBoundingClientRect(); N.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(N, w.camera); return ray.ray; };
  const onPlane = (R, axis, v) => { const t = (v - R.origin[axis]) / R.direction[axis]; return t > 0 ? V.copy(R.direction).multiplyScalar(t).add(R.origin).clone() : null; }, ground = R => onPlane(R, 'y', edit.zone === 'in' ? FLOOR : 0), box = new THREE.Box3();
  const boxOf = q => { const o = placeOf(q), s = span(q), g = GOODS[q.k]; if (g.at === 'wall') box.min.set(s.w ? s.x : o.x - 0.3, 1, s.d ? s.z : o.z - 0.1), box.max.set(s.w ? s.x + s.w : o.x + 0.3, 2.25, s.d ? s.z + s.d : o.z + 0.35); else box.min.set(s.x, o.y, s.z), box.max.set(s.x + s.w, o.y + max(0.05, g.h), s.z + s.d); return box; };
  function touched(R) { let best = null, m = 1e9; for (const q of house.put) { if ((placeOf(q).z > 0 ? 'out' : 'in') !== edit.zone) continue; const h = R.intersectBox(boxOf(q), V); if (!h) continue; const d = h.distanceTo(R.origin) + (GOODS[q.k].rug ? 500 : 0); if (d < m) { m = d; best = q; } } return best; }
  function cell(R, q, off = { x: 0, z: 0 }) { // where the finger points, for this thing
    const A = edit.zone === 'in' ? ROOM : GARDEN; if (GOODS[q.k].at === 'wall') { const L = GOODS[q.k].size[0], n = onPlane(R, 'z', ROOM.z0), f = ground(R); if (n && n.y > FLOOR && n.y < WALL + 0.5 && abs(n.x) < ROOM.x1 - 0.2) return { ...q, r: 0, z: 0, x: clamp(round(n.x - L / 2), ROOM.x0, ROOM.x1 - L) }; return f && { ...q, r: f.x < 0 ? 1 : 3, x: 0, z: clamp(round(f.z - L / 2), ROOM.z0, ROOM.z1 - L) }; }
    const g = ground(R); if (!g) return null; const s = span(q); return { ...q, x: clamp(round(g.x - off.x - s.w / 2), A.x0, A.x1 - s.w), z: clamp(round(g.z - off.z - s.d / 2), A.z0, A.z1 - s.d) };
  }
  let F = null; // the finger
  glass.addEventListener('pointerdown', e => { if (F || !edit) return; e.preventDefault(); glass.setPointerCapture?.(e.pointerId); const R = aim(e), q = touched(R), g = ground(R), sel = edit.sel, on = sel && (q?.id === sel.id || g && (() => { const s = span(sel); return GOODS[sel.k].at !== 'wall' && g.x > s.x - 0.35 && g.x < s.x + s.w + 0.35 && g.z > s.z - 0.35 && g.z < s.z + s.d + 0.35; })()); F = { id: e.pointerId, x: e.clientX, y: e.clientY, q, on, far: false, cx: edit.x, cz: edit.z, off: on && g && GOODS[sel.k].at !== 'wall' ? { x: g.x - placeOf(sel).x, z: g.z - placeOf(sel).z } : { x: 0, z: 0 } }; edit.gx = null; });
  glass.addEventListener('pointermove', e => { if (!F || F.id !== e.pointerId || !edit) return; const dx = e.clientX - F.x, dy = e.clientY - F.y; if (!F.far && hypot(dx, dy) < 8) return; F.far = true; if (F.on && edit.sel) { const n = cell(aim(e), edit.sel, F.off); if (n) seat(n); } else { const { px } = scale(); edit.x = F.cx - dx / px; edit.z = F.cz - dy / px / Math.sin(TILT); } });
  const lift = e => { if (!F || F.id !== e.pointerId) return; const f = F; F = null; if (!edit) return; if (e.type === 'pointercancel') { if (edit.sel) seat(edit.sel); return; } if (f.far) { if (f.on && edit.sel && edit.now) settle(edit.now); return; } if (f.q && f.q.id !== edit.sel?.id && !(edit.sel && GOODS[f.q.k].rug && !GOODS[edit.sel.k].rug)) { pick(f.q); tick(8); return; } if (edit.sel && !f.on) { const n = cell(aim(e), edit.sel); if (n) settle(n); } };
  glass.addEventListener('pointerup', lift); glass.addEventListener('pointercancel', lift); for (const e of [glass, bar, top, hand, B]) for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart']) e.addEventListener(k, q => q.stopPropagation(), { passive: true });
  const keys = e => { if (edit && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } }; doc.defaultView.addEventListener('keydown', keys, true);
  if (visit) setTimeout(() => { if (!gone) ui.place(word('of').replace('{n}', visit.name)); }, 1400);

  return {
    get near() { return near; }, get busy() { return edit ? 'decor' : false; }, get menuOpen() { return !!edit; }, get inside() { return !edit && inRoom() ? 1 : 0; }, get room() { return true; }, get meet() { return meet; }, get wish() { return null; },
    get debug() { return { edit, house, group, walls, roof, finish, pick, visit }; },
    first: () => Promise.race([ready, new Promise(r => setTimeout(r, 6000))]), where: () => C.start, hands() {}, pose() {}, stop: finish, update: open_,
    dispose() { finish(); gone = true; off(); doc.defaultView.removeEventListener('keydown', keys, true); css.remove(); layer.remove(); for (const s of bodies) s.away(); group.traverse(o => o.geometry?.dispose()); group.removeFromParent(); },
  };
}

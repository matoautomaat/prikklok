// ECHO ISLES: the book. The only screen of the game: on the left somebody large and alive under the open sky, on the
// right one sheet of paper. Six tabs, everything by tapping: your friends (who fights, who walks along, feeding,
// growing up), the monster book (book_dex.js), making lanterns (book_make.js), the map, the things for at home, and you.
//   createBook({ w, C, me, p, you, beasts, ui, audio, store, save, t, faces, hooks }) -> { open(tab, focus), close(), frame(dt, t), changed(what), dispose() }
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { esc, ring, hearts } from '../ui.js';
import { PEOPLE, UMBRELLA_COLOURS } from '../people.js';
import { PERSON, found } from './rules/treasures.js';
import { MEET, CHEST, bustOf, shapeOf } from './finds_hints.js';
import { wearList, peopleList } from './book_finds.js';
import { WEAR, WEAR_ID, FREE, LEFT_OUT } from './rules/wear.js';
import { BY_ID, FAMILIES, ROLES, TEMPERS, ABILITIES, HUES, MAX_LEVEL } from './rules/species.js';
import { nameOf, statsOf, xpFor, canGrow } from './rules/grow.js';
import { DUMPLING_XP } from './rules/core.js';
import { faceOf, thingOf, sizeOf, DAY } from './faces.js';
import { createDex } from './book_dex.js';
import { chipsOf, createInfo } from './duel_info.js'; // battle: what an ability does
import { movesOf } from './rules/moves.js';
import { createMake } from './book_make.js';
import { stateOf } from './dex.js';
import { createMap } from './map.js';
import { createMirror } from '../own/mirror.js'; // your own hero

const TABS = [['friends', 'friend'], ['twelve', 'twelve'], ['make', 'lantern'], ['map', 'map'], ['home', 'home'], ['me', 'person']], BIG = { s: 0, m: 1, l: 2 }, FULL = { power: 190, defense: 200, speed: 130 };
const SIZE = { swing: 'm', fountain: 'l', lanterntree: 'l', mill: 'l', teatable: 'm', drum: 'm', crystallamp: 's', tent: 'l', pinwheels: 'm', koi: 'l', moonlamp: 's', kite: 's' };

const NEAR = { mirror: [0.46, 1.37], head: [0.66, 1.38], face: [0.66, 1.38], back: [1.0, 1.12], umbrella: [2.1, 1.14, 0.42] }; // how much of you is in the picture just after you put something on: height, middle, seen from how high

export function createBook({ w, C, me, p, you, beasts, ui, audio, store, save, t, faces, hooks }) {
  const icon = ui.icon, zh = t.lang === 'zh', S = () => store.state, el = ui.view('book', 'sky-book', `<div class="sky-stage"><div class="sky-strip"></div></div>
    <nav class="sky-rail" role="tablist">${TABS.map(([k, ic]) => `<button type="button" role="tab" data-tab="${k}" aria-label="${esc(t('tab.' + k))}">${icon(ic)}</button>`).join('')}<hr><button type="button" data-photo aria-label="${esc(t('photo'))}">${icon('camera')}</button></nav>
    <div class="sky-sheet"><section class="sky-paper"></section></div><button type="button" class="sky-round is-plain sky-shut" data-do="close" aria-label="${esc(t('close'))}">${icon('close')}</button>`);
  const $ = q => el.querySelector(q), stage = $('.sky-stage'), strip = $('.sky-strip'), box = $('.sky-sheet'), sheet = box.firstChild; let tab = 'friends', on = false, pick = null, spot = null, item = null, sure = null, map = null, dirty = false;
  const mine = id => S().creatures.find(c => c.id === id), list = () => { const s = S(), k = c => (s.team.walk.includes(c.id) ? 200 : 0) + (s.team.fight.includes(c.id) ? 100 : 0) + c.level; return s.creatures.slice().sort((a, b) => k(b) - k(a)); };
  const heardOf = k => !PERSON[k].secret || peopleList(S()).some(q => q.id === k && (q.got || q.told)); // the last secret: not a word before the first giant has bowed, then only ???
  const mayBe = k => !PERSON[k] || found(S()).owned.people.includes(k); let shut = ''; // somebody you have not found yet is a dark shape; tap it and it says where to look
  const act = (q, args) => store.do(q, args).catch(() => {}), dex = createDex({ store, save, t, icon, faces, hooks, audio, again() { if (on && tab === 'twelve') dirty = true; } }), make = createMake({ w, store, t, icon, audio, haptics: () => save.settings.haptics, again() { if (on && tab === 'make') draw(); }, light: hooks.light });

  const dim = { phase: 'dusk', k: 0.95, hour: 0.80, weather: 'clear', day: 1 }, mirror = createMirror({ t, icon, esc, save, audio: k => audio.play?.(k), show: own => hooks.look({}, { ...save.look, own }), turn(to, near) { now.to = to; now.spin = 0; now.slot = near ? 'mirror' : ''; now.near = near ? Infinity : 0; }, light(k) { w.look.time?.(k === 'day' ? DAY : dim, true); w.look.torch?.(at.x + 0.5, at.y + 1.5, at.z + 0.9, k === 'day' ? 0 : 1.2); }, again: () => { if (on) draw(); } });
  // ------------------------------------------------------------ the five sheets
  const slots = (key, ic) => { const s = S(); return `<div><h2>${icon(ic)}${esc(t(key === 'fight' ? 'team' : 'walk'))}</h2><div>${[0, 1, 2].map(i => { const c = mine(s.team[key][i]); return `<button type="button" data-slot="${key}" data-i="${i}" class="${c?.id === pick ? 'is-me' : ''}" aria-label="${esc(c ? nameOf(c, zh) : t(key === 'fight' ? 'team' : 'walk'))}">${c ? faceOf(c) : `<span class="sky-face">${icon('plus')}</span>`}</button>`; }).join('')}</div></div>`; };
  const meal = c => { const have = S().bag.dumplings; return c.level >= MAX_LEVEL ? 0 : Math.min(have, Math.max(1, Math.ceil((xpFor(c.level) - c.xp) / DUMPLING_XP))); }; // one tap: to the next level, or as far as they go
  // your clothes: a row for the head, the face, the back, the umbrella and the colour. One tap and it is on, again and it is off. What you did not find yet is a dark shape; tap it and it says where to look
  let ask = ''; const has = id => found(S()).owned.wear.includes(id), wearing = q => (q.slot === 'cloth' ? save.look.palette === q.n : q.slot === 'umbrella' ? save.look.umbrella === q.n : save.look[q.slot] === q.id);
  const where = id => { const q = wearList(S()).find(o => o.id === id); return !q ? t('wear.later') : q.cats ? t('find.at', { n: q.cats }) : q.who ? t('find.of', { name: t.of(PERSON[q.who].name) }) : CHEST[q.chest] ? t.of(CHEST[q.chest]) : t('find.in', { area: t('area.' + q.area) }); };
  function wardrobe() {
    const l = save.look, dots = (L, k, cls) => L.slice(0, FREE).map(([a, b], i) => `<button type="button" role="radio" class="sky-dot ${cls}" data-look="${k}" data-v="${i}" aria-checked="${l[k] === i}" aria-label="${esc(t(k === 'palette' ? 'colour' : 'umbrella'))} ${i + 1}" style="--a:${a};--b:${b}"><i></i></button>`).join('');
    return [['head', 'wear.head'], ['face', 'wear.face'], ['back', 'wear.back'], ['umbrella', 'umbrella', () => dots(UMBRELLA_COLOURS, 'umbrella', 'is-silk')], ['cloth', 'colour', () => dots(PEOPLE[l.who].colors, 'palette', '')]].filter(([slot]) => !LEFT_OUT[l.who]?.includes(slot)).map(([slot, name, free]) => {
      const W = WEAR.filter(q => q.slot === slot), on = W.find(wearing), no = W.find(q => q.id === ask && !has(q.id));
      return `<div class="sky-pick"><h2>${esc(t(name))}${on ? `<small>${esc(t.of(on.name))}</small>` : ''}</h2><div class="sky-dots">${free ? free() : ''}${W.map(q => { const i = WEAR.indexOf(q); return has(q.id) ? `<button type="button" class="sky-wear" data-wear="${q.id}" aria-pressed="${q === on}" aria-label="${esc(t.of(q.name))}"><i style="background-position:${i % 6 * 20}% ${(i / 6 | 0) / 3 * 100}%"></i></button>` : `<button type="button" class="sky-wear is-shut" data-wear="${q.id}" aria-expanded="${q === no}" aria-label="?">${shapeOf(q.id)}</button>`; }).join('')}</div>${no ? `<p class="sky-hid">${esc(where(no.id))}</p>` : ''}</div>`;
    }).join('');
  }
  function putOn(id) { const q = WEAR_ID[id]; if (!has(id)) { ask = ask === id ? '' : id; return; } ask = ''; const on = wearing(q), k = q.slot === 'cloth' ? 'palette' : q.slot; hooks.look({ [k]: q.n ? (on ? 0 : q.n) : on ? '' : q.id }); if (!on && q.slot !== 'umbrella' && q.slot !== 'cloth') { const to = q.slot === 'back' ? Math.PI + 0.5 : 0.35, d = ((to - now.turn) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; if (Math.abs(d) > 0.9) now.spin = d * 4; } if (on) now.near = 0; else nearer(q.slot); } // it turns so that you see what you put on
  const nearer = slot => { now.slot = slot; now.near = NEAR[slot] ? real + 4 : 0; }; // and comes closer for a moment; an umbrella opens
  const PAGE = {
    friends() {
      const s = S(), c = mine(pick) || list()[0]; if (!c) return `<p class="sky-empty">${esc(t('noFriends'))}</p>`; pick = c.id; const k = BY_ID[c.species], f = FAMILIES[k.family], n = statsOf(c), a = ABILITIES[k.ability], m = meal(c), ready = canGrow(c, s.bag.shards), miss = k.grows.shards - (s.bag.shards[k.family] | 0);
      const more = c.stage ? '' : ready ? `<button type="button" class="sky-bar is-main" data-grow><span>${esc(t('grow'))}</span></button>` : `<p class="sky-soon">${icon('grow')}${esc(c.level < k.grows.level ? t('growAt', { k: k.grows.level }) : t('growNeed', { k: miss }))}</p>`;
      return `<div class="sky-name"><h1>${esc(nameOf(c, zh))}</h1>${ring(c.level, c.level >= MAX_LEVEL ? 1 : c.xp / xpFor(c.level), f.color, t('level', { k: c.level }))}</div><p class="sky-sub"><i class="sky-dot-f" style="--c:${f.color}"></i>${esc([t.of(f.name), t.of(ROLES[k.role].name), t.of(TEMPERS[c.temper]?.name), c.hue !== 'plain' && t.of(HUES[c.hue]?.name)].filter(Boolean).join(' · '))}${hearts(c.hearts | 0)}</p>
        <p class="sky-skill"><b>${esc(t.of(a.name))}.</b> ${esc(t.of(a.note))}</p>${['power', 'defense', 'speed'].map(q => `<div class="sky-stat"><span>${esc(t('bar.' + q))}</span><i style="--v:${Math.min(1, n[q] / FULL[q])};--c:${f.color}"></i></div>`).join('')}
        <div class="sky-two-b">${c.level < MAX_LEVEL ? `<button type="button" class="sky-bar" data-feed ${m ? '' : 'disabled'}><span>${icon('dumpling')}${esc(t('feed'))}${m ? `<small>${m}</small>` : ''}</span></button>` : ''}${more}</div><div class="sky-slots">${slots('fight', 'duel')}${slots('walk', 'paw')}</div><h2 class="dx-h">${esc(t('duel.i.can'))}</h2>${chipsOf(movesOf(c).map(id => ({ id })), t)}`;
    },
    twelve: () => dex.html(),
    make: () => make.html(),
    map() {
      const sky = hooks.sky(), here = hooks.area(); return `<div class="sky-mapbox"><div><canvas></canvas></div><div class="sky-areas"><p class="sky-sky"><span>${icon(sky.phase)}${esc(t('time.' + sky.phase))}</span><span>${icon(sky.weather)}${esc(t('weather.' + sky.weather))}</span></p>${C.areas.map(a => { const hid = a.key === 'moon' && !save.areas.includes('moon'); return `<button type="button" data-area="${a.key}" class="${a.key === here ? 'is-here' : ''}" ${hid ? 'disabled' : ''}><span>${esc(hid ? t('hidden') : t('area.' + a.key))}</span>${hid ? '' : icon(a.key === here ? 'person' : 'paw')}</button>`; }).join('')}</div></div>`;
    },
    home() {
      const s = S(), c = C.areas.find(a => a.key === 'camp') || C.start, L = C.spots; if (!s.things.length) return `<p class="sky-empty">${esc(t('homeNone'))}</p>`; spot = L.find(q => q.id === spot)?.id || (L.find(q => !s.spots[q.id]) || L[0])?.id; item = s.things.includes(item) ? item : s.spots[spot] || s.things[0];
      return `<h2>${esc(t('homeText'))}</h2><div class="sky-plan" role="radiogroup">${L.map((q, i) => `<button type="button" role="radio" data-spot="${q.id}" aria-checked="${q.id === spot}" aria-label="${esc(t('spot', { k: i + 1 }) + ', ' + t('size.' + q.size))}" style="left:${(50 + (q.x - c.x) * 3).toFixed(1)}%;top:${(50 + (q.z - c.z) * 3.1).toFixed(1)}%;--s:${BIG[q.size]}"><i>${s.spots[q.id] ? thingOf(s.spots[q.id]) : icon('plus')}</i></button>`).join('')}</div>
        <div class="sky-things sky-roll">${s.things.map(k => `<button type="button" data-thing="${k}" aria-pressed="${s.spots[spot] === k}">${thingOf(k)}${esc(t('t_' + k))}</button>`).join('')}</div>`;
    },
    me() {
      if (mirror.on) return mirror.html(); const l = save.look, s = save.settings;
      const slide = (k, a, b, v) => `<label class="sky-line"><span>${esc(t(k === 'sfx' ? 'sound' : k))}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="0.05" value="${v}" style="--v:${(v - a) / (b - a) * 100}%"></label>`, flip = (k, v) => `<label class="sky-line"><span>${esc(t(k))}</span><input type="checkbox" role="switch" data-set="${k}" ${v ? 'checked' : ''}><i class="sky-switch"></i></label>`;
      return `<div class="sky-roll">${mirror.row()}<div class="sky-two" role="radiogroup">${Object.keys(PEOPLE).filter(k => !PERSON[k] || (PERSON[k].live && heardOf(k))).map(k => mayBe(k) ? `<button type="button" role="radio" data-look="who" data-v="${k}" class="${now.who === k ? 'is-coming' : ''}" aria-checked="${l.who === k}">${esc(t('who.' + k))}</button>` : `<button type="button" class="is-shut" data-shut="${k}" aria-expanded="${shut === k}" aria-label="?">${PERSON[k].secret ? '<b>???</b>' : bustOf(k)}</button>`).join('')}</div>${shut && !mayBe(shut) && MEET[shut] ? `<p class="sky-hid">${esc(t.of ? t.of(MEET[shut]) : MEET[shut][t.lang === 'zh' ? 1 : 0])}</p>` : ''}${wardrobe()}
        ${hooks.together ? `${flip('together', s.together)}<p class="sky-line sky-mates" data-mates>${esc(mates())}</p>` : ''}${slide('sfx', 0, 1, s.sfx)}${slide('music', 0, 1, s.music)}<div class="sky-line"><span>${esc(t('picture'))}</span><div class="sky-two sky-seg" role="radiogroup" style="grid-template-columns:repeat(4,1fr)">${['auto', 'low', 'medium', 'high'].map(q => `<button type="button" role="radio" data-quality="${q}" aria-checked="${s.quality === q}">${esc(t('picture.' + q))}</button>`).join('')}</div></div>${slide('sens', 0.4, 2, s.sens)}${flip('minimap', s.minimap !== false)}${flip('saver', s.saver)}${flip('shake', s.shake)}${flip('haptics', s.haptics)}<p class="sky-line sky-runs"><span>${esc(t('runs'))}</span><b>${esc(hooks.runs?.() || '')}</b></p>
        <button type="button" class="sky-link sky-leave" data-leave>${esc(t('leave'))}</button></div>`;
    },
  };
  function draw(all = true) {
    dirty = false; const s = S(), roll = sheet.querySelector('.sky-roll')?.scrollTop || 0; for (const b of el.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === tab)); box.classList.toggle('is-wide', tab === 'map'); sheet.dataset.tab = tab; sheet.innerHTML = PAGE[tab](); const r = sheet.querySelector('.sky-roll'); if (r) r.scrollTop = roll;
    if (tab === 'friends') { const x = strip.scrollLeft, L = list(); strip.innerHTML = L.length < 2 ? '' : L.map(c => `<button type="button" data-c="${c.id}" aria-pressed="${c.id === pick}" aria-label="${esc(nameOf(c, zh))}">${faceOf(c)}${s.team.walk.includes(c.id) ? `<em>${icon('paw')}</em>` : ''}${canGrow(c, s.bag.shards) ? `<em class="up">${icon('grow')}</em>` : ''}</button>`).join(''); strip.scrollLeft = x; if (all) strip.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else strip.innerHTML = '';
    if (tab === 'twelve') dex.after(sheet); if (tab === 'make') make.after(sheet); faces.fill(el); if (tab === 'map') chart(); cast();
  }
  const mates = () => { const F = save.settings.together && hooks.friends?.(), n = F?.names || []; return !F ? t('together.what') : n.length ? t('together.with', { n: n.join(t.lang === 'zh' ? '、' : ', ') }) : t(F.state === 'on' ? 'together.alone' : F.state === 'none' ? 'together.none' : 'together.wait'); }; // friends: who is here now, or what the switch does
  function chart() { const e = sheet.querySelector('canvas'); if (!e) return; map ||= createMap(C); const s = S(), dots = hooks.wilds().filter(q => stateOf(s, q.species) && save.areas.includes(C.areaAt(q.x, q.z)?.key)).map(q => ({ x: q.x, z: q.z, color: FAMILIES[BY_ID[q.species].family].color })).concat(hooks.friends?.()?.dots || []); map.draw(e, { areas: save.areas, me, goal: hooks.goal?.(), dots, temples: s.temples, trials: s.trials }); }

  // ------------------------------------------------------------ who stands on the left, under the sky
  const at = faces.at, floor = new THREE.Group(), now = { key: '', B: null, thing: null, h: 1, r: 0.5, turn: 0.35, spin: 0, up: 0, slot: '', near: 0, tall: 1.62, mid: 0.78, high: 0.11 }; let real = 0;
  { const add = (r0, r1, h, y, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 64), w.look.toon({ color })); m.position.y = y; m.receiveShadow = true; floor.add(m); }; add(1, 1, 0.06, -0.03, 0xf3ead2); add(1.05, 1.02, 0.045, -0.062, 0x3f9484); add(1, 0.72, 0.16, -0.16, 0xe6d9b8); floor.visible = false; floor.userData.first = true; w.scene.add(floor); } // a low round stone with a jade edge
  function clear() { if (now.B) { delete now.B.root.userData.first; beasts.free(now.B); now.B = null; } if (now.thing) { now.thing.dispose(); now.thing = null; } now.key = ''; }
  function cast() { // the one the sheet is about
    const c = mine(pick), q = tab === 'twelve' && dex.shown(); let key = '', id = null, stage = 0, hue = 'plain', dark = false;
    if (tab === 'friends' && c) { id = c.species; stage = c.stage; hue = c.hue; key = c.id + c.stage; } else if (q) { ({ id, stage, dark, key } = q); } else if (tab === 'home' && item) key = 't_' + item; else if (tab === 'make') key = 'l_' + make.kind; else key = tab;
    if (key === now.key) return; clear(); now.key = key; now.turn = 0.35; now.spin = 0; now.up = 0;
    if (id && beasts) { const B = beasts.make(id, stage, { hue }); now.B = B; B.root.userData.first = true; /* before whatever the world still waits for, or this page stays empty */ w.scene.add(B.root); B.place(at.x, at.y, at.z, now.turn); if (dark) B.shade(1); now.h = B.h; now.r = Math.max(B.r, B.h * 0.4); now.sized = false; }
    else if (tab === 'make') { const T = now.thing = make.lamp(); T.group.userData.first = true; T.group.position.set(at.x, at.y, at.z); w.scene.add(T.group); now.h = T.h; now.r = T.r; }
    else if (key[1] === '_' && w.pieces.thing && w.pieces.has?.(key)) { const T = now.thing = w.pieces.thing(key); T.group.userData.first = true; T.group.position.set(at.x, at.y, at.z); w.scene.add(T.group); T.group.updateMatrixWorld(true); const q = new THREE.Box3().setFromObject(T.group).getSize(new THREE.Vector3()); now.h = q.y; now.r = Math.max(q.x, q.z) / 2; } else { now.h = 1.62; now.r = 0.62; }
    floor.position.set(at.x, at.y, at.z); floor.visible = on && (!!now.B || !!now.thing || tab === 'me');
  }
  const stone = () => { const r = Math.min(now.r * 0.98 + 0.06, now.h * 0.75 + 0.12); floor.scale.set(r, Math.min(1, r * 0.8 + 0.2), r); return r; }; // the stone fits who stands on it, also when his size is only known a moment later
  const see = () => (tab === 'me' && now.near > real && NEAR[now.slot]) || [now.h, now.h * 0.48];
  const cam = w.camera, X = { x: 0, y: 0, z: 0, yaw: 0, gx: 0, gz: 0, face: 'happy' }, rest = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, ground: { look: 'grass' }, jumps: 0 }, still = Object.assign(Object.create(p || null), rest);
  function aim() { // he stands in the middle of the free part of the picture, whatever its shape
    const W = w.renderer.domElement.clientWidth, H = w.renderer.domElement.clientHeight, r = stage.getBoundingClientRect(), f = 26, tan = Math.tan(f * Math.PI / 360), keep = tab === 'friends' && strip.childElementCount ? 58 : 0, rh = Math.max(80, r.height - keep), d = Math.max((now.tall * 1.02 + 0.12) / (rh * (tab === 'me' ? 0.7 : 0.6) / H), Math.max(Math.min(now.r, now.tall) * 2.5, mirror.close ? 0 : stone() * 2.5) / (r.width / H)) / (2 * tan) + now.r * 0.5;
    const px = (r.left + r.width / 2 - W / 2) / H * 2 * tan * d, py = (r.top + rh * 0.53 - H / 2) / H * 2 * tan * d, m = at.y + now.mid; if (cam.view?.enabled) cam.clearViewOffset(); cam.fov = f; cam.updateProjectionMatrix(); cam.position.set(at.x - px, m + py + d * now.high, at.z + d); cam.lookAt(at.x - px, m + py, at.z);
  }

  function coming(who) { const k = Promise.all((you?.pics || []).map(q => q.ready)); now.who = who; const done = () => { if (now.who === who) { now.who = null; if (on) { now.spin = 420; draw(false); } } }; k.then(done, done); } // somebody else has to come first: his name breathes until he stands there

  // ------------------------------------------------------------ fingers
  let drag = null; const on_ = [], listen = (o, n, f) => { o.addEventListener(n, f); on_.push(() => o.removeEventListener(n, f)); };
  listen(stage, 'pointerdown', e => { if (strip.contains(e.target)) return; drag = { id: e.pointerId, x: e.clientX, far: 0 }; stage.setPointerCapture?.(e.pointerId); });
  listen(stage, 'pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; drag.x = e.clientX; drag.far += Math.abs(d); now.turn += d * 0.011; now.spin = d * 0.5; });
  const let_ = e => { if (!drag || e.pointerId !== drag.id) return; const tap = drag.far < 8 && e.type === 'pointerup'; drag = null; if (tap) stroke(); }; listen(stage, 'pointerup', let_); listen(stage, 'pointercancel', let_);
  function stroke() { // tap somebody of your own: he likes it
    const B = now.B; if (!B) return; B.do(tab === 'friends' ? 'happy' : 'look'); audio.play?.('pick'); if (tab === 'friends' && mine(pick)) act('pet', { id: pick });
  }
  function put(key, i) { // a place in the team: this friend goes there. Tap him again to take him off (three always fight)
    const s = S(), l = s.team[key].slice(), was = l.indexOf(pick); if (was === i) { if (key === 'fight') return; l.splice(i, 1); } else if (was >= 0) { if (l[i]) l[was] = l[i]; else l.splice(was, 1); if (i < l.length) l[i] = pick; else l.push(pick); } else if (i < l.length) l[i] = pick; else l.push(pick);
    act('team', { [key]: [...new Set(l)].slice(0, 3) }); audio.play?.('tap'); now.B?.do('hop');
  }
  const info = createInfo({ host: el, t, say: () => audio.play?.('tap') }); on_.push(info.listen()); // battle
  listen(el, 'click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!b || d.do || !on) return; if (tab === 'me' && mirror.tap(d)) { draw(); if (d.mirror || d.own) (sheet.querySelector('.sky-roll') || sheet).scrollTop = 0; return; } if ('tab' in d) { mirror.leave(); if (d.tab !== 'me') now.near = 0; tab = d.tab; dex.open(); make.open(); audio.play?.('tap'); draw(); } else if ('photo' in d) hooks.photo(); else if ('leave' in d) hooks.leave(); else if (d.dex || tab === 'twelve' && !d.c) { if (dex.tap(d, e)) draw(); } else if (d.make || d.stuff || d.lamp) { if (make.tap(d, e)) draw(); } else if (d.c) { pick = d.c; if (tab === 'twelve') tab = 'friends'; audio.play?.('tap'); draw(); now.B?.do('hop'); }
    else if (d.slot) { const c = mine(S().team[d.slot][+d.i]); if (c && c.id !== pick && S().creatures.length <= 3) { pick = c.id; draw(); } else put(d.slot, +d.i); } else if ('feed' in d) { const c = mine(pick), n = c && meal(c); if (n) { act('feed', { id: c.id, n }); now.B?.do('eat', { then: () => now.B?.do('happy') }); audio.play?.('gem'); } } else if ('grow' in d) hooks.grow(mine(pick));
    else if (d.area) { audio.play?.('check'); hooks.goto(d.area); } else if (d.spot) { spot = d.spot; item = S().spots[spot] || item; audio.play?.('tap'); draw(); } else if (d.thing) { const s = S().spots, fits = q => q && BIG[SIZE[d.thing]] <= BIG[q.size]; if (!fits(C.spots.find(q => q.id === spot))) spot = (C.spots.find(q => fits(q) && s[q.id] === d.thing) || C.spots.find(q => fits(q) && !s[q.id]) || C.spots.find(fits)).id; /* too big for here: it finds a place where it does fit */ const off = s[spot] === d.thing; item = d.thing; act('place', { spot, item: off ? null : item }); audio.play?.(off ? 'tap' : 'check'); draw(); }
    else if (d.shut) { shut = shut === d.shut ? '' : d.shut; audio.play?.('tap'); draw(); }
    else if (d.wear) { putOn(d.wear); audio.play?.('tap'); draw(); }
    else if (d.look) { hooks.look({ [d.look]: d.look === 'who' ? d.v : +d.v }); if (d.look === 'who') coming(d.v); if (d.look === 'umbrella') nearer('umbrella'); else now.near = 0; audio.play?.('tap'); draw(); } else if (d.quality) { hooks.set({ quality: d.quality }); draw(); }
  });
  // the wheel of the mouse scrolls the list, wherever it stands: also on the edge of the paper or next to it. Above the row of friends it goes sideways
  listen(el, 'wheel', e => { if (!on || e.ctrlKey) return; const px = (e.deltaY || e.deltaX) * (e.deltaMode ? 33 : 1); if (strip.contains(e.target)) strip.scrollLeft += px; else if (!e.target.closest('.sky-roll')) { const r = sheet.querySelector('.sky-roll') || sheet; r.scrollTop += px; } });
  listen(el, 'input', e => { const i = e.target; if (!i.dataset.set) return; if (i.type === 'range') { i.style.setProperty('--v', `${(i.value - i.min) / (i.max - i.min) * 100}%`); hooks.set({ [i.dataset.set]: +i.value }); } else hooks.set({ [i.dataset.set]: i.checked }); });
  listen(sheet, 'pointerup', e => { if (tab !== 'map' || e.target.tagName !== 'CANVAS' || !map) return; const q = map.at(e.target, e.clientX, e.clientY), a = C.areaAt(q.x, q.z); if (a && (a.key !== 'moon' || save.areas.includes('moon'))) { audio.play?.('check'); hooks.goto(a.key); } });
  listen(window, 'resize', () => { if (on && tab === 'map') chart(); });

  return {
    open(to, focus) { on = true; if (to) tab = to; const own = focus === 'mirror'; if (own) focus = null; dex.open(tab === 'twelve' ? focus : null); make.open(tab === 'make' ? focus : null); if (focus && mine(focus)) { pick = focus; tab = to || 'friends'; } else if (focus && C.spots.some(q => q.id === focus)) spot = focus; if (!mine(pick)) pick = list()[0]?.id || null; w.look.follow(at.x, at.y, at.z); w.look.time?.(DAY, true); if (own) mirror.open(); else draw(); },
    close() { mirror.leave(); now.near = 0; on = false; dex.leave(); make.leave(); clear(); floor.visible = false; drag = null; },
    changed() { if (on) dirty = true; },
    frame(dt, tm) {
      real = tm; if (dirty) draw(false); faces.pump(false); w.look.follow(at.x, at.y, at.z); if (drag || !mirror.on) now.to = null; if (!drag) { if (now.to != null) now.turn += (((now.to - now.turn) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * (1 - Math.exp(-dt * 7)); now.turn += now.spin * dt; now.spin *= Math.exp(-dt * 4); }
      if (tab === 'me') { const e = sheet.querySelector('[data-mates]'), m = e && mates(); if (e && e.textContent !== m) e.textContent = m; }
      if (you) you.root.visible = tab === 'me'; // on the other pages somebody else stands here
      if (tab === 'me' && you) { X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = now.turn; X.face = mirror.on ? 'open' : 'happy'; X.umbrella = now.slot === 'umbrella' && now.near > real ? 1 : 0; w.people.pose(you, still, at.x, at.y, at.z, now.turn, dt, tm, X); } else if (now.B) { now.B.place(at.x, at.y, at.z, now.turn); now.B.lookAt?.(cam.position.x, cam.position.y - 0.2, cam.position.z); } now.thing?.update(tm); if (now.thing) now.thing.group.rotation.y = now.turn;
      if (now.B && !now.sized && beasts.ready(now.B.id)) { now.sized = true; beasts.update(0.02, tm, cam); const b = sizeOf(now.B.root, at.x, at.y, at.z); if (b) { now.h = b.hi; now.r = Math.max(b.r * 0.85, b.hi * 0.36); } }
      { const [h, m, u = 0.11] = see(), k = tab === 'me' ? 1 - Math.exp(-dt * 5) : 1; now.tall += (h - now.tall) * k; now.mid += (m - now.mid) * k; now.high += (u - now.high) * k; } aim(); cam.updateMatrixWorld(); beasts?.update(dt, tm, cam); w.look.render(dt);
    },
    dispose() { clear(); for (const f of on_) f(); floor.removeFromParent(); el.remove(); }, debug: { get tab() { return tab; }, get pick() { return pick; }, now, dex },
  };
}

// WOLKENTUIN: the book. The only screen of the game: on the left somebody large and alive under the open sky, on the
// right one sheet of paper. Its signs: you, your skills, your bag, your friends, the monster book, the map; and below the photo and the settings.
//   createBook({ w, C, me, p, you, beasts, ui, audio, store, save, t, faces, hooks }) -> { open(tab, focus), close(), back(), frame(dt, t), changed(what), dispose() }
// A page of its own (you.js, skills.js, bag.js, settings.js) = createX(ctx) -> { html(), after(sheet), tap(data, event) -> true: draw again, open(focus), leave(), changed(),
//   frame?(dt, t), wide?, back?() -> true: it took one step back, view?(): which of its views (another one starts at the top), dot?(): something new, around?(): places beside the figure }
// ctx = { store, save, t, zh, icon, glyph, audio, hooks, faces, beasts, w, C, stage, hero(), go(tab, focus), send(args), say(key, o), again(), figure(o), come(who), coming(), bosses(), touch() }
import { page as peace, tapPage } from './pals.js'; // PALS
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { esc, ring, hearts } from '../ui.js';
import { BY_ID, FAMILIES, TEMPERS, HUES, MAX_LEVEL } from './rules/species.js';
import { nameOf, xpFor, canGrow } from './rules/grow.js';
import { heroOf } from './rules/hero.js';
import { bowlOf, bowlPaint } from './lights.js';
import { foodPage, markOf, nextFor, snacks } from './food.js'; // FOOD
import { glyph } from '../combat/glyph.js';
import { next } from '../combat/pad_menu.js';
import { faceOf, sizeOf, DAY } from './faces.js';
import { createDex } from './book_dex.js';
import { createYou } from './you.js';
import { createBag } from './bag.js';
import { createSettings, styles } from './settings.js';
import { say as words } from './words_you.js';
import { stateOf } from './dex.js';
import { animalsOf } from './map_icons.js';
import { TALES, isDone } from './rules/tales.js'; // the story book: only a line here, once you have a page
import { createMap } from './map.js';
import { chip } from './bands_show.js';
import { createQuests, hasQuests } from './book_quest.js'; // QUESTS: a page without a sign in the rail; from the line under the map and from the map

const RAIL = [['you', 'armour'], ['skills', 'spark'], ['bag', 'bag'], ['friends', 'friend'], ['twelve', 'twelve'], ['map', 'map'], ['set', 'gear']], TABS = [...RAIL.map(q => q[0]), 'quest'], LIVE = ['you', 'skills', 'set', 'quest'];
const OLD = { me: f => ['you', f || 'wear'] /* also 'mirror' */, gear: f => ['you', f], path: f => ['skills', f], make: f => ['bag', { shelf: 'use', kind: f }], home: () => ['bag', { shelf: 'dear' }] }; // the names of before keep working
const NEAR = { head: [0.66, 1.38], face: [0.66, 1.38], back: [1.0, 1.12], umbrella: [2.1, 1.14, 0.42], wings: [2.7, 1.2, 0.2] }; // how much of you is in the picture: height, middle, seen from how high

export async function createBook({ w, C, me, p, you, beasts, ui, audio, store, save, t, faces, hooks }) {
  await styles;
  const icon = ui.icon, zh = t.lang === 'zh', say = (k, o) => words(zh, k, o), S = () => store.state, label = k => (['you', 'skills', 'bag', 'set'].includes(k) ? say('tab.' + k) : t('tab.' + k)), sign = ([k, ic]) => `<button type="button" role="tab" data-tab="${k}" aria-label="${esc(label(k))}" title="${esc(label(k))}">${icon(ic)}</button>`;
  const el = ui.view('book', 'sky-book', `<div class="sky-stage"><div class="you-around"></div><div class="bk-art"></div><div class="sky-strip"></div></div>
    <nav class="sky-rail" role="tablist">${RAIL.slice(0, 6).map(sign).join('')}<hr><button type="button" data-photo aria-label="${esc(t('photo'))}" title="${esc(t('photo'))}">${icon('camera')}</button>${sign(RAIL[6])}</nav>
    <div class="sky-sheet"><section class="sky-paper"></section><p class="bk-line" role="status"></p></div><button type="button" class="sky-round is-plain sky-shut" data-do="close" aria-label="${esc(t('close'))}">${icon('close')}</button>`);
  const $ = q => el.querySelector(q), stage = $('.sky-stage'), strip = $('.sky-strip'), around = $('.you-around'), large = $('.bk-art'), box = $('.sky-sheet'), sheet = box.firstChild, hint = $('.bk-line'); let tab = 'you', on = false, gone = false, pick = null, map = null, shown = null /* the animal the map points at */, dirty = false, view = '', real = 0, first = false;
  const mine = id => S().creatures.find(c => c.id === id), list = () => { const s = S(), k = c => (s.team.walk.includes(c.id) ? 200 : 0) + c.level; return s.creatures.slice().sort((a, b) => k(b) - k(a)); };
  const act = (q, args) => store.do(q, args).catch(() => {}), again = () => { if (on) dirty = true; }, dex = createDex({ store, save, t, icon, faces, hooks, audio, C, again() { if (on && tab === 'twelve') dirty = true; } });

  // ------------------------------------------------------------ what every page gets
  let live = null, coming = null, busy = false, quiet = 0; const fights = () => hooks.fight?.()?.settings || {};
  function whisper(q) { hint.textContent = q; hint.classList.add('is-on'); clearTimeout(quiet); quiet = setTimeout(() => hint.classList.remove('is-on'), 3200); } // one quiet line, never a window
  const ctx = {
    store, save, t, zh, icon, glyph, audio, hooks, faces, beasts, w, C, say, again, whisper, get stage() { return live || EMPTY; }, hero: () => heroOf(store.state), touch: () => ui.root.classList.contains('is-touch'), coming: () => coming, bosses: () => !!hooks.fight?.()?.bosses,
    go(to, focus) { turnTo(to, focus); audio.play?.('tap'); },
    async send(args) { if (busy) return false; busy = true; try { await store.do('hero', args); return true; } catch (e) { whisper(t(e?.code === 'network' ? 'say.offline' : 'say.later')); return false; } finally { busy = false; } },
    figure(o) { if ('stats' in o) now.stats = o.stats; now.slot = o.focus || ''; if (live) live.figure({ stats: now.stats, focus: o.focus || null, hold: !!o.hold, face: o.face, soon: o.soon }); },
    come(who) { const k = Promise.all((you?.pics || []).map(q => q.ready)); coming = who; const done = () => { if (coming === who) { coming = null; if (on) { now.spin = 420; live?.turn?.(60); draw(false); } } }; k.then(done, done); }, // somebody else has to come first: his name breathes until he stands there
  };
  const PAGES = { you: createYou(ctx), bag: createBag(ctx), set: createSettings(ctx), quest: createQuests(ctx), skills: null };
  // Your skills come in a file of their own. As long as it is not there you see which ones you have
  const plain = () => { return { html: () => `<h1>${esc(label('skills'))}</h1><p class="sky-empty">${esc(t('loading'))}</p>`, after() {}, tap: () => false, open() {}, leave() {}, changed() { ctx.figure({ stats: null }); } }; };
  const late = Promise.all([
    import('./skills.js').then(m => { if (!gone) { PAGES.skills = m.createSkills(ctx); if (on && tab === 'skills') { PAGES.skills.open(focus_); again(); } } }).catch(e => console.warn('sky: without skills', e?.message)),
    import('../combat/stage.js').then(m => { if (gone) return; live = m.createStage({ w, you, at, audio, settings: fights(), beasts, zh, p }); if (on) theatre(); }).catch(e => console.warn('sky: without the stage', e?.message)),
  ]); let focus_ = null;
  const page = () => PAGES[tab] || (tab === 'skills' ? (PAGES.none ||= plain()) : null);

  // ------------------------------------------------------------ the three pages that have no file of their own
  let asks = false; // the question whether it may have the feast is open
  const PAGE = {
    friends() {
      const s = S(), c = mine(pick) || list()[0]; if (!c) return `<p class="sky-empty">${esc(t('noFriends'))}</p>`; pick = c.id; const k = BY_ID[c.species], f = FAMILIES[k.family], q_ = peace(c, s, t);
      return `<div class="sky-name"><h1>${esc(nameOf(c, zh))}</h1>${ring(c.level, c.level >= MAX_LEVEL ? 1 : c.xp / xpFor(c.level), f.color, t('level', { k: c.level }))}</div><p class="sky-sub"><i class="sky-dot-f" style="--c:${f.color}"></i>${esc([t.of(f.name), t.of(TEMPERS[c.temper]?.name), c.hue !== 'plain' && t.of(HUES[c.hue]?.name)].filter(Boolean).join(' · '))}${hearts(c.hearts | 0)}</p>
        ${foodPage(c, s, t, { asks, here: hooks.land, C })}${q_.go}${q_.skill}${q_.next}${TALES.some(o => isDone(s.tales, o.id, k => save.told(k))) ? `<button type="button" class="sky-link" data-story>${esc(t('tl.book'))}</button>` : ''}`;
    },
    twelve: () => dex.html(),
    map() {
      const sky = hooks.sky(), here = hooks.area(); return `<div class="sky-mapbox"><div><canvas></canvas></div><div class="sky-areas"><p class="sky-sky"><span>${icon(sky.phase)}${esc(t('time.' + sky.phase))}</span><span>${icon(sky.weather)}${esc(t('weather.' + sky.weather))}</span></p>${C.areas.map(a => { const hid = a.key === 'moon' && !save.areas.includes('moon'), lv = hooks.bands?.().find(q => q.key === a.key); return `<button type="button" data-area="${a.key}" class="${a.key === here ? 'is-here' : ''}" ${hid ? 'disabled' : ''}><span>${esc(hid ? t('hidden') : t('area.' + a.key))}</span>${lv && !hid ? chip(lv.band, lv.level) : ''}${hid ? '' : icon(a.key === here ? 'person' : 'paw')}</button>`; }).join('')}${hasQuests(store, save) ? `<button type="button" class="sky-link" data-tab="quest">${esc(t.of(['Quests', '任务']))}</button>` : ''}</div></div>`;
    },
  };
  function draw(all = true) {
    dirty = false; const s = S(), P = page(), was = document.activeElement, key = el.contains(was) ? JSON.stringify({ ...was.dataset }) : '', in_ = sheet.contains(was) || around.contains(was), now_ = tab + ':' + (P?.view?.() || ''), roll = now_ === view ? sheet.querySelector('.sky-roll')?.scrollTop || 0 : 0; view = now_;
    for (const b of el.querySelectorAll('.sky-rail [data-tab]')) { b.setAttribute('aria-selected', String(b.dataset.tab === tab)); b.classList.toggle('has-dot', b.dataset.tab !== tab && !!PAGES[b.dataset.tab]?.dot?.()); }
    box.classList.toggle('is-wide', tab === 'map'); { const q = typeof P?.wide === 'function' ? P.wide() : P?.wide; el.classList.toggle('is-broad', !!q); } el.dataset.tab = sheet.dataset.tab = tab; sheet.className = 'sky-paper'; sheet.innerHTML = (P ? P.html() : PAGE[tab]()); around.innerHTML = P?.around?.() || ''; const r = sheet.querySelector('.sky-roll'); if (r) r.scrollTop = roll;
    if (tab === 'friends') { const x = strip.scrollLeft, L = list(); strip.innerHTML = L.length < 2 ? '' : L.map(c => `<button type="button" data-c="${c.id}" aria-pressed="${c.id === pick}" aria-label="${esc(nameOf(c, zh))}">${faceOf(c)}${s.team.walk.includes(c.id) ? `<em>${icon('paw')}</em>` : ''}${canGrow(c) && s.bag.feasts?.[BY_ID[c.species].family] > 0 ? `<em class="up">${icon('grow')}</em>` : ''}</button>`).join(''); strip.scrollLeft = x; if (all) strip.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else strip.innerHTML = '';
    if (tab === 'twelve') dex.after(sheet); P?.after(sheet, el); faces.fill(el); if (tab === 'map') chart(); cast();
    if (in_ && !el.contains(document.activeElement)) { const l = [...el.querySelectorAll('button,input,select')], same = l.find(b => JSON.stringify({ ...b.dataset }) === key) || sheet.querySelector('.sky-bar.is-main,[aria-pressed=true],[aria-selected=true]') || sheet.querySelector('button'); same?.focus({ preventScroll: true }); } // who uses keys stays where he was
    if (all) sheet.querySelector('.sky-roll [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  }
  const food = () => { const s = S(), c = mine(s.team.walk[0]), at = c && markOf(nextFor(c, s), C, hooks.land); return at ? { x: at.x, z: at.z, color: FAMILIES[BY_ID[c.species].family].deep } : null; };
  function chart() { const e = sheet.querySelector('canvas'); if (!e) return; map ||= createMap(C); const s = S(), dots = hooks.wilds().filter(q => stateOf(s, q.species) && save.areas.includes(C.areaAt(q.x, q.z)?.key)).map(q => ({ x: q.x, z: q.z, color: FAMILIES[BY_ID[q.species].family].color })).concat(hooks.friends?.()?.dots || []); map.draw(e, { areas: save.areas, me, bands: hooks.bands?.().filter(q => q.key !== 'moon' || save.areas.includes('moon')), goal: hooks.goal?.(), quest: hooks.quest?.(), food: food(), dots, ship: C.harbour?.ship || C.harbour || C.jetty || null, animals: animalsOf(C.key, s).filter(q => q.area !== 'moon' || save.areas.includes('moon')), show: shown, temples: s.temples, trials: s.trials, zh: t.lang === 'zh' }); }

  // ------------------------------------------------------------ who stands on the left, under the sky
  const at = faces.at, floor = new THREE.Group(), now = { key: '', B: null, thing: null, h: 1, r: 0.5, turn: 0.35, spin: 0, up: 0, slot: '', tall: 1.62, mid: 0.78, high: 0.11, stats: null };
  { const add = (r0, r1, h, y, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 64), w.look.toon({ color })); m.position.y = y; m.receiveShadow = true; floor.add(m); }; add(1, 1, 0.06, -0.03, 0xf3ead2); add(1.05, 1.02, 0.045, -0.062, 0x3f9484); add(1, 0.72, 0.16, -0.16, 0xe6d9b8); floor.visible = false; floor.userData.first = true; w.scene.add(floor); } // a low round stone with a jade edge
  function clear() { if (now.B) { delete now.B.root.userData.first; beasts.free(now.B); now.B = null; } if (now.thing) { now.thing.dispose(); now.thing = null; } now.key = ''; large.innerHTML = ''; }
  // You yourself stand on the living stage (combat/stage.js); until it is there on the round stone of this page. It leaves when the page is about somebody else.
  // it eats before you, on its stone: the bowl stands there as long as that takes
  let cup = null, cupT = 0; const eats = f => { const B = now.B; if (!B) return; cup ||= Object.assign(new THREE.Mesh(bowlOf(f), bowlPaint(w)), { name: 'its bowl' }); cup.geometry = bowlOf(f); cup.userData.first = true; cupT = 2.4; w.scene.add(cup); B.do('eat', { then: () => B.do('happy') }); audio.play?.('eat'); };
  function plate(dt) { if (!cup || cupT <= 0) return; cupT -= dt; if (cupT <= 0 || !now.B) { cupT = 0; cup.removeFromParent(); return; } const a = now.turn, r = now.B.r + 0.1; cup.position.set(at.x + Math.sin(a) * r, at.y + 0.01, at.z + Math.cos(a) * r); cup.scale.setScalar(Math.min(1, (2.4 - cupT) * 5, cupT * 5) * Math.min(1, 0.55 + now.h * 0.4)); }
  function theatre() { const want = on && LIVE.includes(tab) && !!live?.ready; if (!live || want === !!live.on) return; if (want) { clear(); floor.visible = false; live.enter(); page()?.changed(); } else live.leave(); }
  let away = []; const calm = v => { for (const o of away) o.visible = true; away = v ? w.scene.children.filter(o => o.visible && /^far_/.test(o.name)) : []; for (const o of away) o.visible = false; }; // the great turtles at the horizon do not swim behind the thing you look at
  function cast() { // the one the sheet is about
    theatre(); if (live?.on) { now.key = tab; return; }
    const c = mine(pick), q = tab === 'twelve' && dex.shown(), b = tab === 'bag' && PAGES.bag.cast(); let key = '', id = null, stage = 0, hue = 'plain', dark = false;
    if (tab === 'friends' && c) { id = c.species; stage = c.stage; hue = c.hue; key = c.id + c.stage; } else if (q) { ({ id, stage, dark, key } = q); } else if (b) key = b.key + (b.art ? '-' : ''); else key = tab;
    if (key === now.key) return; clear(); now.key = key; now.turn = 0.35; now.spin = 0; now.up = 0;
    const show = T => { now.thing = T; T.group.userData.first = true; T.group.position.set(at.x, at.y, at.z); w.scene.add(T.group); };
    if (id && beasts) { const B = beasts.make(id, stage, { hue }); now.B = B; B.root.userData.first = true; /* before whatever the world still waits for, or this page stays empty */ w.scene.add(B.root); B.place(at.x, at.y, at.z, now.turn); if (dark) B.shade(1); now.h = B.h; now.r = Math.max(B.r, B.h * 0.4); now.sized = false; now.tries = 0; }
    else if (b?.thing) { const T = b.thing(); show(T); now.h = T.h; now.r = T.r; }
    else if (b?.piece && w.pieces.thing && w.pieces.has?.(b.key)) { const T = w.pieces.thing(b.key); show(T); T.group.updateMatrixWorld(true); const q = new THREE.Box3().setFromObject(T.group).getSize(new THREE.Vector3()); now.h = q.y; now.r = Math.max(q.x, q.z) / 2; }
    else { now.h = 1.62; now.r = 0.62; if (b?.art) { large.innerHTML = b.art; faces.fill(large); now.h = 0.62; now.r = 0.3; } }
    floor.position.set(at.x, at.y, at.z); floor.visible = on && (!!now.B || !!now.thing || !!b || LIVE.includes(tab));
  }
  const stone = () => { const r = Math.min(now.r * 0.98 + 0.06, now.h * 0.75 + 0.12); floor.scale.set(r, Math.min(1, r * 0.8 + 0.2), r); return r; }; // the stone fits who stands on it, also when his size is only known a moment later
  const you_ = () => LIVE.includes(tab), see = () => (you_() && NEAR[now.slot]) || [now.h, now.h * 0.48];
  const cam = w.camera, X = { x: 0, y: 0, z: 0, yaw: 0, gx: 0, gz: 0, face: 'happy' }, rest = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, ground: { look: 'grass' }, jumps: 0 }, still = Object.assign(Object.create(p || null), rest);
  function aim() { // he stands in the middle of the free part of the picture, whatever its shape
    const W = w.renderer.domElement.clientWidth, H = w.renderer.domElement.clientHeight, r = stage.getBoundingClientRect(), f = 26, tan = Math.tan(f * Math.PI / 360), keep = tab === 'friends' && strip.childElementCount ? 58 : 0, rh = Math.max(80, r.height - keep), d = Math.max((now.tall * 1.02 + 0.12) / (rh * (you_() ? 0.7 : 0.6) / H), Math.max(Math.min(now.r, now.tall) * 2.5, stone() * 2.5) / (r.width / H)) / (2 * tan) + now.r * 0.5;
    const px = (r.left + r.width / 2 - W / 2) / H * 2 * tan * d, py = (r.top + rh * 0.53 - H / 2) / H * 2 * tan * d, m = at.y + now.mid; if (cam.view?.enabled) cam.clearViewOffset(); cam.fov = f; cam.updateProjectionMatrix(); cam.position.set(at.x - px, m + py + d * now.high, at.z + d); cam.lookAt(at.x - px, m + py, at.z);
  }


  // ------------------------------------------------------------ fingers
  let drag = null; const on_ = [], listen = (o, n, f, c) => { o.addEventListener(n, f, c); on_.push(() => o.removeEventListener(n, f, c)); };
  listen(stage, 'pointerdown', e => { if (e.target.closest('button') || strip.contains(e.target)) return; drag = { id: e.pointerId, x: e.clientX, far: 0 }; stage.setPointerCapture?.(e.pointerId); });
  listen(stage, 'pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; drag.x = e.clientX; drag.far += Math.abs(d); if (live?.on) { live.turn(d); return; } now.turn += d * 0.011; now.spin = d * 0.5; });
  const let_ = e => { if (!drag || e.pointerId !== drag.id) return; const tap = drag.far < 8 && e.type === 'pointerup'; drag = null; if (tap) stroke(); }; listen(stage, 'pointerup', let_); listen(stage, 'pointercancel', let_);
  function stroke() { // tap somebody of your own: he likes it
    const B = now.B; if (!B) return; B.do(tab === 'friends' ? 'happy' : 'look'); audio.play?.('pick'); if (tab === 'friends' && mine(pick)) act('pet', { id: pick });
  }
  // another sign of the book, or one that somebody asks for by its old name
  function turnTo(to, focus = null, first = false) {
    if (OLD[to]) [to, focus] = OLD[to](focus); if (!TABS.includes(to)) to = tab; if (!first) page()?.leave(); tab = to; focus_ = focus; shown = to === 'map' ? focus : null; dex.open(tab === 'twelve' ? focus : null); if (tab === 'friends' && focus && mine(focus)) pick = focus; if (!mine(pick)) pick = list()[0]?.id || null; asks = false;
    if (live?.on && !LIVE.includes(tab)) theatre(); calm(true); page()?.open(focus); draw();
  }
  const step = by => { const i = TABS.indexOf(tab); turnTo(TABS[(i + by + TABS.length) % TABS.length]); audio.play?.('tap'); };
  listen(el, 'click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!b || d.do === 'close' || !on) return; if ('tab' in d) { audio.play?.('tap'); turnTo(d.tab, d.show || null); } else if ('photo' in d) hooks.photo(); else if ('story' in d) hooks.story?.(); else if (page()) { if (page().tap(d, e)) draw(false); } else if (d.dex || tab === 'twelve' && !d.c) { if (dex.tap(d, e)) draw(); } else if (d.pal === 'help') hooks.help?.(); else if (d.pal) { tapPage(d, mine(pick), store); audio.play?.('tap'); draw(); } else if (d.c) { asks = false; pick = d.c; if (tab === 'twelve') tab = 'friends'; audio.play?.('tap'); draw(); now.B?.do('hop'); }
    else if ('feed' in d || d.dish) { const c = mine(pick), n = c && snacks(c, S().bag); if (d.dish || n) { act('feed', d.dish ? { id: c.id, dish: d.dish } : { id: c.id, n }); eats(d.dish || BY_ID[c.species].family); } } else if ('feast' in d || 'later' in d) { asks = 'feast' in d; audio.play?.('tap'); draw(); } else if ('grow' in d) { asks = false; hooks.grow(mine(pick)); }
    else if (d.area) { audio.play?.('check'); hooks.goto(d.area); }
  });
  // the wheel of the mouse scrolls the list, wherever it stands: also on the edge of the paper or next to it. Above the row of friends it goes sideways
  listen(el, 'wheel', e => { if (!on || e.ctrlKey) return; const px = (e.deltaY || e.deltaX) * (e.deltaMode ? 33 : 1); if (strip.contains(e.target)) strip.scrollLeft += px; else if (!e.target.closest('.sky-roll')) { const r = sheet.querySelector('.sky-roll') || sheet; r.scrollTop += px; } });
  listen(el, 'input', e => { const i = e.target, P = page(); if (P?.input ? P.input(i) : 'form' in i.dataset && P?.tap(i.dataset, e)) draw(false); });
  listen(sheet, 'pointerup', e => { if (tab !== 'map' || e.target.tagName !== 'CANVAS' || !map) return; const q = map.at(e.target, e.clientX, e.clientY), who = map.who?.(e.target, e.clientX, e.clientY); if (who) { audio.play?.('fold'); turnTo('twelve', who); return; } const a = C.areaAt(q.x, q.z); if (a && (a.key !== 'moon' || save.areas.includes('moon'))) { audio.play?.('check'); hooks.goto(a.key); } });
  listen(window, 'resize', () => { if (on && tab === 'map') chart(); });
  // Keys: the arrows go to the nearest button that way, Q and E to the sign before and after, I K and B are the same keys that open it. Esc is one step back (main.js). A controller: combat/pad_menu.js
  const middle = b => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, WAY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  listen(window, 'keydown', e => {
    if (!on || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || e.target.type === 'text' /* GUESTS: a name is typed */) return; const a = document.activeElement, way = WAY[e.code], done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (way) {
      if (a?.type === 'range' && way[0] || a?.tagName === 'SELECT' && way[1]) return; done(); ui.root.classList.add('is-keys'); if (el.contains(a) && a?.dataset.node && page()?.move?.(...way)) return draw(); const l = [...el.querySelectorAll('button:not(:disabled),input:not(:disabled),select')].filter(b => b.offsetWidth || b.type === 'checkbox');
      const i = el.contains(a) && l.includes(a) && !(first && a.dataset.do === 'close') ? next(middle(a), l.map(middle), way) : l.indexOf((tab === 'you' && around.querySelector('[aria-pressed=true],[data-place]')) || sheet.querySelector('[aria-pressed=true]:not(:disabled),.is-main:not(:disabled),button:not(:disabled)')); first = false; if (i >= 0) { l[i].focus({ preventScroll: true }); l[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    } else if (e.repeat || a?.tagName === 'SELECT') return;
    else if (e.code === 'KeyQ' || e.code === 'KeyE') { done(); step(e.code === 'KeyQ' ? -1 : 1); }
    else if (e.code === 'KeyB' || e.code === 'KeyI' && tab === 'you' || e.code === 'KeyK' && tab === 'skills') { done(); hooks.close(); }
    else if (e.code === 'KeyI' || e.code === 'KeyK') { done(); turnTo(e.code === 'KeyI' ? 'you' : 'skills'); }
  }, true);
  listen(el, 'sky-step', e => step(e.detail)); listen(el, 'sky-back', e => { if (api.back()) e.preventDefault(); });

  const low = { low: false, reduced: false }, rect = { left: 0, top: 0, width: 0, height: 0 };
  const api = {
    late, // the parts that come after: the stage and your skills
    warm() { return late.then(() => { const some = () => { if (!gone && !on && !PAGES.you.warm()) setTimeout(some, 60); }; some(); }); }, // the pictures of what you have, a few at a time
    open(to, focus) { on = first = true; busy = false; w.look.follow(at.x, at.y, at.z); w.look.time?.(DAY, true); if (focus && !to && mine(focus)) to = 'friends'; turnTo(to || tab, focus, true); },
    close() { page()?.leave(); on = false; dex.leave(); theatre(); calm(false); clear(); floor.visible = false; drag = null; hint.classList.remove('is-on'); },
    back() { const P = page(); if (!P?.back?.()) return false; audio.play?.('tap'); draw(); return true; }, // one step back in the page itself
    changed() { if (on) dirty = true; },
    get shows() { return !!live?.on && !!live.playing && !live.resting; }, // something is being shown on the stage: then not fewer pictures
    frame(dt, tm) {
      plate(dt); real = tm; if (dirty) { page()?.changed(); draw(false); } faces.pump(false); page()?.frame?.(dt, sheet, el);
      if (live?.on) { const r = stage.getBoundingClientRect(), e = around.querySelector('.you-col'), side = e ? e.offsetWidth + 6 : 0; rect.left = r.left + side; rect.width = r.width - 2 * side; rect.top = r.top; rect.height = r.height; const q = hooks.fight?.()?.settings; low.low = w.tier === 'low' || q?.particles === 'low'; low.reduced = !!q?.reduced; live.frame(dt, tm, rect, low); return; }
      w.look.follow(at.x, at.y, at.z); if (!drag) { now.turn += now.spin * dt; now.spin *= Math.exp(-dt * 4); }
      if (you) you.root.visible = you_(); // on the other pages somebody else stands here
      if (you_() && you) { X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = now.turn; X.umbrella = now.slot === 'umbrella' || now.slot === 'wings' ? 1 : 0; w.people.pose(you, still, at.x, at.y, at.z, now.turn, dt, tm, X); } else if (now.B) { now.B.place(at.x, at.y, at.z, now.turn); now.B.lookAt?.(cam.position.x, cam.position.y - 0.2, cam.position.z); } now.thing?.update(tm); if (now.thing) now.thing.group.rotation.y = now.turn;
      if (now.B && !now.sized && beasts.ready(now.B.id)) { now.sized = ++now.tries > 40; beasts.update(0.02, tm, cam); const b = sizeOf(now.B.root, at.x, at.y, at.z); /* its bones may only stand a picture later */ if (b) { now.sized = true; now.h = b.hi; now.r = Math.max(b.r * 0.85, b.hi * 0.36); } }
      { const [h, m, u = 0.11] = see(), k = you_() ? 1 - Math.exp(-dt * 5) : 1; now.tall += (h - now.tall) * k; now.mid += (m - now.mid) * k; now.high += (u - now.high) * k; } aim(); cam.updateMatrixWorld(); beasts?.update(dt, tm, cam); w.look.render(dt);
    },
    dispose() { gone = true; if (on) api.close(); live?.dispose(); PAGES.skills?.dispose?.(); clear(); cup?.removeFromParent(); for (const f of on_) f(); clearTimeout(quiet); floor.removeFromParent(); el.remove(); }, debug: { get tab() { return tab; }, get pick() { return pick; }, get stage() { return live; }, now, dex, pages: PAGES, ctx },
  };
  return api;
}
const EMPTY = { ready: false, on: false, playing: null, shown: null, resting: false, enter() {}, leave() {}, warm() {}, figure() {}, show() { return false; }, again() {}, stop() {}, turn() {}, frame() {}, dispose() {} };

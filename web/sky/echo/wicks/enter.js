// THE HUNDRED WICKS: one run (rules: echo/rules/wicks.js, the fight: combat/profile_wicks.js, combat/rt_horde.js). Like echo/depths/enter.js it
// borrows the fight of the world and gives it another floor, another runner and its own ticket: enter(), play() until you go out, leave().
import { createRace, newRunner } from '../../sim.js';
import { heading } from '../../camera.js';
import { createHunt } from '../../combat/integration.js';
import { createWicks as paint } from '../../combat/view_wicks.js';
import { AT, PLANS, START, courseOf, setupOf, ticketOf } from '../../combat/profile_wicks.js';
import { BY_ID } from '../rules/species.js';
import { TABLE } from '../rules/wicks_loot.js';
import { SPRITE } from './light.js';
import { SIGN_INK } from './signs.js';
import { newRun } from '../rules/wicks.js';
import { HUNT_VERSION } from '../../combat/profile_version.js';
import { costOf } from '../rules/wicks_gifts.js';
import { createHall } from './hall.js';
import { seeThrough } from './see.js';
import { createTurn, keepIn } from './lens.js';
import { seeBoss } from './lens_boss.js';
import { createOrbs } from './orbs.js';
import { plateOf } from './plates.js';
import { WORDS } from './words.js';
import { CSS as CARDS, cards } from './cards.js';

const nap = ms => new Promise(r => setTimeout(r, ms)), hush = () => {}, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CSS = CARDS + `.wicks{position:absolute;inset:0;pointer-events:none;color:var(--ivory);font:500 15px/1.35 var(--sans)}.wicks [hidden]{display:none!important}.wk-top{position:absolute;top:calc(var(--t) + 2px);left:50%;transform:translateX(-50%);text-align:center;font:600 13px/1.2 var(--sans);white-space:nowrap;text-shadow:0 1px 4px #000c}.wk-top b{font:700 15px/1 var(--serif);color:#ffd98a}.wk-xp{display:block;width:150px;height:6px;margin:5px auto 0;border-radius:3px;background:#0008;overflow:hidden}.wk-xp i{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,#ff8a3a,#ffe08a)}
@media (max-aspect-ratio:1/1){.rt-live .wk-top{top:calc(var(--t) + 58px)}}
.wk-top em{display:block;margin-top:6px;font:600 14px/1 var(--serif);font-style:normal;color:#ffb27a}.wk-xp.wk-boss{width:min(46vw,300px);height:9px}.wk-boss i{background:linear-gradient(90deg,#b3121b,#ff5a3a)}.wk-line{position:absolute;top:26%;left:50%;transform:translateX(-50%);font:600 18px/1.2 var(--serif);color:#ffe2ac;text-shadow:0 2px 8px #000;width:max-content;max-width:min(88%,460px);text-align:center}
.wk-sheet{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(12,7,12,.55);pointer-events:auto;text-align:center}.wk-sheet>div{width:min(100%,380px)}.wk-sheet h2{font:600 24px/1.2 var(--serif)!important;color:#ffe2ac!important;margin:0 0 8px!important}.wk-sheet p{margin:0 0 12px}.wk-go{display:flex;gap:10px}.wk-go .sky-bar{flex:1;margin:0!important;pointer-events:auto}
.wk-veil{position:absolute;inset:0;background:#120a10;opacity:0;transition:opacity .14s;pointer-events:none}.sky.is-deep .sky-pad{opacity:1;visibility:visible;pointer-events:auto!important}.sky.is-deep .sky-hud,.sky.is-deep .sky-btns,.sky.is-deep .rt-won,.sky.rt-horde .rt-enemy,.sky.rt-horde .rt-label strong{display:none!important}`;

export function createWicks(X) {
  X.t.add?.(WORDS); const { w, cam, ui, t, p, store, input } = X, look = X.parts, zh = t.lang === 'zh', me2 = newRunner('me', { look: p.look }), I2 = {}, dir = {}, room = createHall({ w, faces: look.faces }); room.paint = paint;
  let C = null, W = null, hunt = null, D = null, snap_ = null, inside = false, gone = false, layer = null, css = null, top, veil, stand_ = null, still = true, quit = null, cut = false, sent = null, see = null, open = null, run = null;
  const over = new Promise(r => { quit = r; }), ground = new Proxy({}, { get: (_, k) => C[k], set: (_, k, v) => { C[k] = v; return true; }, has: (_, k) => k in C });
  const land = { list: new Map(), hold: hush, flee: hush, fell: hush, take: hush, nav: { put: hush } }, world = Object.create(w, { scene: { value: room.scene }, hall: { value: room } });
  function put(x, z, yaw) { Object.assign(me2, { x: AT.x + x, y: AT.y, z: AT.z + z, yaw, vx: 0, vz: 0, vy: 0, ground: null, dead: 0, slide: 0, jumps: 0 }); }
  function build(T) { C = courseOf(T.plan); W = createRace({ course: C, runners: [me2], countdown: 0 }); put(0, C.half - START, Math.PI); room.build({ half: C.half, pillars: PLANS[T.plan].pillars, at: AT, stage: T.stage, seed: T.seed, doors: [], bright: 1.45 }); cut = true; }
  const driver = {
    on: true, live: true, open: false, lair: null, tale: null, card: null, mood: () => null, get fight() { return hunt?.fight || null; }, get paused() { return !!hunt?.paused; }, get deep() { return api; },
    back() { hunt?.back(); }, meet: async () => null,
    move(r, I) {
      Object.assign(p, snap_); I.x = I.z = 0; I.jump = I.slide = I.use = false; I.runScale = 1; if (hunt?.on) return hunt.move(r, I2);
      I2.x = I2.z = 0; I2.jump = I2.slide = I2.use = false; I2.runScale = 1; if (still) return; heading(cam.now?.yaw ?? cam.yaw, r.x, r.z, dir); I2.x = dir.x; I2.z = dir.z;
    },
    step() { W.step({ me: I2 }); W.ev.length = 0; if (hunt?.on) { hunt.step(); const F = hunt.tale?.F; if (F?.horde) { told(F); if (F.wait) choice(F); } } Object.assign(p, me2); },
    pose(o, dt, a) { hunt?.pose(o, dt, a); },
    frame(dt, a, L) {
      age += dt; if (C) see?.hall(AT, C.half); see?.at(me2, hunt?.tale?.F?.horde?.chest); room.update(dt, age, me2); /* starts the batches of light; the fight and the spoils fill them, finish() sends them */ hunt?.frame(dt, a, toDoors(dt, L)); if (cam.view) cam.view.clearance = null;
      if (!hunt?.on || cut) { cam.near = null; cam.view = { dist: 9.5, look: 0 }; if (cut) { cam.yaw = Math.PI; cam.pitch = .62; } cam.follow(X.me, dt, { C: ground, lookX: L.lookX, lookY: L.lookY, zoom: L.zoom || 0, snap: cut }); cut = false; }
      if (C) keepIn(w.camera, AT, C.half, me2); const F = hunt?.tale?.F; if (F?.horde) { seeBoss(w.camera, F, me2, dt); head(F); scene(F); }
    },
    presented() { const F = hunt?.tale?.F; if (F?.horde) spoils(F); hunt?.presented(); room.finish(); }, stop() { hunt?.stop(); }, dispose() { api.leave(); },
  };
  // ---- what stands and lies in the hall: the chest, the doors, what fell
  let age = 0, doors = null; const orbs = createOrbs(), plates = []; const bare = () => { for (const q of plates.splice(0)) q.dispose(); };
  function scene(F) {
    const H = F.horde; if (F !== doors?.F) { doors = null; bare(); }
    if (H.boss) room.won(1 - H.boss.hp / H.boss.max); else { const all = H.fallen + H.alive + H.left; room.won(all ? H.fallen / all : 0); }
    if (H.clear && !doors) { doors = { F }; const T = H.ticket; room.build({ half: C.half, pillars: T.pillars, at: AT, stage: T.stage, seed: T.seed, doors: H.doors.map(d => ({ i: d.i, sign: d.sign, x: d.x - AT.x, z: d.z - AT.z, yaw: 0 })), bright: 1.45 }); room.won(1); room.gate(true); room.root.traverse(o => { if (o.name === 'sign') o.scale.setScalar(1.55); }); for (const d of H.doors) { const q = plateOf(t('wk.door.' + (T.hall === 4 ? 'down' : d.sign)), d.sign); q.mesh.position.set(d.x - AT.x, 3.15, d.z - AT.z + .75); room.root.add(q.mesh); plates.push(q); } { const q = once('door'); if (q) setTimeout(() => { if (!gone && !open) say(q); }, 2000); }
    }
  }
  const swing = createTurn(); let swung = null; function toDoors(dt, L) { // once a hall, after the chest
    const F = hunt?.tale?.F, H = F?.horde; if (!H?.clear || !doors || !H.chest.open || F.wait || F.result) return L; if (swung !== F) { swung = F; swing.begin(); } if (!swing.on) return L;
    let x = 0, z = 0; for (const d of H.doors) { x += d.x / H.doors.length; z += d.z / H.doors.length; } const k = swing.step(dt, cam.yaw, Math.atan2(x - me2.x, z - me2.z), L.lookX || L.lookY, innerWidth > innerHeight ? .5 : .04); return k ? { ...L, lookX: k, lookY: (Math.min(cam.pitch, innerWidth > innerHeight ? .3 : .4) - cam.pitch) * 2.4 * dt / .0036 } : L; /* and a little up, so that you can read the words */
  }
  // The columns of light, the chest and its lid: view_wicks.js and drops.js. Here only the small drops of warm wax.
  function spoils(F) { const S = room.sprites; orbs.draw(S, age, me2); if (doors) for (const d of F.horde.doors) S.put(SPRITE.column, d.x, AT.y + .1, d.z + .5, 1.6, SIGN_INK[d.sign] || '#ffd9a0', .55 + .12 * Math.sin(age * 3)); for (const o of F.horde.wax) { const y = o.y + .45 + .08 * Math.sin(age * 4 + o.n); S.put(SPRITE.soft, o.x, y, o.z, .5, '#ff3b30', .9); S.put(SPRITE.star, o.x, y, o.z, .2, '#ffd0c0', 1); } }
  let line = null, till = 0; function say(words) { line ||= layer.appendChild(html('wk-line', '')); line.textContent = words; line.hidden = false; const n = till = performance.now() + 1900; setTimeout(() => { if (till === n) line.hidden = true; }, 1950); }
  function told(F) { for (const v of F.events) { if (v.type === 'death' && v.to && v.to !== F.player) orbs.fell(v.to, age); if (v.type === 'take') { say(t('wk.took', { n: TABLE[v.item.slot][v.item.id].name[zh ? 1 : 0] })); X.audio?.play?.('pick'); } else if (v.type === 'clear') { say(t('wk.clear')); X.audio?.play?.('level'); } } const near = F.horde.drops.find(o => o.still > .1); if (near) { const o = TABLE[near.item.slot][near.item.id]; say(o.name[zh ? 1 : 0] + ' · ' + t('wk.swap')); } }
  // ---- the glass
  const html = (cls, s, tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = s; return e; }; let shown = '', was = null;
  function head(F) { const need = F.run.level, B = F.horde.boss?.hp > 0 ? F.horde.boss : null; if (F !== was) { was = F; shown = ''; } const k = `${need}.${F.run.xp}.${F.run.coins}.${B ? Math.ceil(B.hp / B.max * 100) : ''}`; if (k === shown) return; shown = k; { const b = X.root.querySelector('.rt-player b'); if (b) b.textContent = need; } /* at your name: the level of this run */ top.hidden = false; top.innerHTML = `${esc(t('wk.hall', { s: F.run.stage, h: F.run.hall }))}<span class="wk-xp"><i style="transform:scaleX(${Math.min(1, F.run.xp / costOf(F.run.level))})"></i></span>${B ? `<em>${esc(BY_ID[B.species].stages[0].name[zh ? 1 : 0])}</em><span class="wk-xp wk-boss"><i style="transform:scaleX(${Math.max(0, B.hp / B.max)})"></i></span>` : ''}`; }
  const once = k => { if (X.save?.told?.('wk.' + k)) return ''; X.save?.tell?.('wk.' + k); return t('wk.tip.' + k); }; // one line the first time, never again
  async function choice(F) {
    if (open) return; open = F; if (line) line.hidden = true; input.reset(); input.surface('modal'); X.audio?.play?.('level');
    while (F.wait && !gone) { const i = await cards({ layer, t, zh, wait: F.wait, over, held: { ...F.run.gifts }, rolls: F.run.rolls, low: F.hero.hp < F.hero.max * .4, tip: once(F.wait.kind === 'chest' ? 'chest' : 'level'), tap: () => { X.audio?.play?.('pick'); input.tick(12); } }); if (i == null) break; F.pick(i); }
    open = null; input.surface(null);
  }
  function sheet(title, line, buttons, more = '') {
    still = true; input.reset(); input.surface('modal'); const s = html('wk-sheet', `<div><h2>${esc(title)}</h2><p>${esc(line)}</p>${more ? `<p><b>${esc(more)}</b></p>` : ''}<div class="wk-go">${buttons.map(([k, words, main]) => `<button type="button" class="sky-bar${main ? ' is-main' : ''}" data-k="${k}"><span>${esc(words)}</span></button>`).join('')}</div></div>`); layer.append(s);
    const born = performance.now(); return new Promise(ok => { const end = k => { s.remove(); input.surface(null); still = false; ok(k); }; over.then(() => end(null)); s.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || performance.now() - born < 260) return; X.audio?.play?.('pick'); end(b.dataset.k); }); });
  }
  const fade = async v => { veil.style.opacity = v ? 1 : 0; await nap(v ? 150 : 20); };
  // ---- in, round and out
  async function enter() {
    layer = ui.layer('wicks'); css = document.createElement('style'); css.textContent = CSS; document.head.append(css); veil = html('wk-veil', ''); top = html('wk-top', ''); top.hidden = true; layer.append(veil, top); veil.getBoundingClientRect();
    await Promise.all([fade(1), X.arms?.()]); if (gone) return;
    snap_ = { ...p }; stand_ = X.save.stand; X.save.stand?.call(X.save, X.C.key || 'castle', p, store.now()); X.save.stand = hush;
    const old = look.combat; look.combat = null; old?.dispose();
    run = newRun(1); room.enter(); build(ticketOf(run)); see = seeThrough(room.root.getObjectByName('stone').material); Object.assign(p, me2); inside = true; room.add(X.you.root);
    const shop = Object.create(store, { do: { value: (a, b) => { const q = store.do(a, b); if (a === 'huntEnd') { sent = q; q.catch(hush); } return q; } } }); // what the service says about a hall is read here
    hunt = createHunt({ ...X, C: ground, get W() { return W; }, w: world, p: me2, beasts: look.beasts, store: shop, parts: { wild: land }, land: 'depths', bosses: false, available: () => false, peace: () => true, ready: () => true, live: hush, idle: () => 0, hunt: hush, refused: hush, interact: hush, name: '', set: (x, y, z, yaw) => put(x - AT.x, z - AT.z, yaw) });
    look.combat = D = driver; X.root.classList.add('is-deep'); cut = true; X.audio?.music?.('battle'); await nap(120); fade(0);
  }
  async function play() { await Promise.race([rounds(), over]); }
  // ask the service, and once more when you want; null: you go out
  const mine = () => store.state.wicks || { best: { depth: 0 }, run: null };
  const line_ = e => { if (!['network', 'slow'].includes(e?.code)) console.warn('wicks', e); return sheet(t('wk.name'), t(['network', 'slow'].includes(e?.code) ? 'wk.line' : 'wk.else'), [['out', t('wk.out')], ['again', t('wk.try'), true]]); };
  async function call(op) { for (;;) { try { return await store.do('wicks', { op, version: HUNT_VERSION }); } catch (e) { if (gone || await line_(e) !== 'again') return null; if (!['network', 'slow'].includes(e?.code)) await store.do('hello').catch(hush); } } }
  const paid = g => [g?.dust && `+${g.dust} ${zh ? '星屑' : 'dust'}`, g?.crystals && `+${g.crystals} ${zh ? '水晶' : g.crystals > 1 ? 'crystals' : 'crystal'}`, ...Object.entries(g?.lanterns || {}).map(([k, n]) => `+${n} ${zh ? '灯笼' : k + ' lanterns'}`)].filter(Boolean).join(' · ');
  const deep = d => ({ s: Math.floor(d / 4) + 1, h: d % 4 + 1 });
  async function rounds() {
    { const d = mine(), w = d.run, best = d.best.depth ? ' · ' + t('wk.best', deep(d.best.depth)) : ''; let a = await sheet(t('wk.name'), (w ? t('wk.waits', { s: w.stage, h: w.hall, l: w.level }) : t('wk.how')) + best, w ? [['out', t('wk.out')], ['new', t('wk.new.run')], ['go', t('wk.on'), true]] : [['out', t('wk.out')], ['go', t('wk.go'), true]]);
      if (!a || a === 'out') return; still = true; if (a === 'new' && !await call('stop')) return; const o = await call('open'); if (!o) return; if (o.before) say(o.before.floor ? t('wk.before', { n: o.before.floor }) : t('wk.before.new')); if (o.before?.dust) setTimeout(() => { if (!gone) say(paid(o.before)); }, 2000); }
    while (!gone) {
      still = true; const a = await call('hall'); if (!a || gone) return; let end = a.end || null, how = 'left', spent = false;
      if (!end) {
        const T = a.ticket; run = T.run; await fade(1); build(T); fade(0); still = false; sent = null;
        const got = await hunt.swarm({ setup: setupOf(structuredClone(T)), hunt: a.hunt, kinds: [...new Set(['wickimp', T.boss?.id, ...T.waves.flatMap(q => [...q.kinds.map(k => k[0]), ...(q.elite || []).map(e => e.id)])].filter(Boolean))] }).catch(e => { console.warn('wicks', e); return null; }); if (gone || !got) return; still = true; how = got.how; api.last = { T, how, F: got.F, duel: got.duel }; spent = how === 'left' && got.F.horde.time >= 75;
        if (how === 'left' && !spent) return; // out by the pause: the hall waits
        let news = null, slow = setTimeout(() => say(t('wk.wait')), 900); try { news = await (sent || got.duel.finish?.()); } catch (e) { clearTimeout(slow); if (gone || await line_(e) !== 'again') return; await store.do('hello').catch(hush); continue; } clearTimeout(slow); if (gone) return;
        if (news?.won) { const words = [paid(news.got), news.prize && paid(news.prize)].filter(Boolean).join(' · '); if (words) say(words); continue; }
        end = news?.end || null; if (!end) { say(t(spent ? 'wk.left' : 'wk.once')); continue; }
      }
      const k = await sheet(t('wk.end'), t('wk.end.how', { s: end.stage, h: end.hall, l: end.level, n: end.kills }), [['out', t('wk.out')], ['go', t('wk.again'), true]], [end.record ? t('wk.record') : end.best ? t('wk.best', deep(end.best)) : '', paid(end.got)].filter(Boolean).join(' · ')); if (k !== 'go') return; if (!await call('open')) return;
    }
  }
  async function leave() {
    if (gone) return; const was = inside; if (veil) await Promise.race([fade(1), nap(200)]); if (gone) return; gone = true; inside = false; quit();
    bare(); orbs.clear(); if (was) {
      hunt?.dispose(); if (look.combat === D) look.combat = null; room.leave(); Object.assign(p, snap_); if (stand_) X.save.stand = stand_; X.audio?.music?.(null); input.surface(null); input.reset(); X.root.classList.remove('is-deep', 'rt-live', 'rt-gone', 'rt-horde'); cam.view = null; Object.assign(X.me, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); cam.yaw = p.yaw; cam.follow(X.me, 0, { C: X.C, snap: true }); X.arms?.();
    } else room.leave();
    if (veil) { veil.style.opacity = 0; setTimeout(() => { layer?.remove(); css?.remove(); }, 220); }
  }
  const api = { enter, play, leave, room, last: null, get run() { return hunt?.tale?.F?.run || run; }, get hunt() { return hunt; }, get me() { return me2; }, get W() { return W; }, get C() { return C; } };
  return api;
}

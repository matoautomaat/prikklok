// THE HUNDRED WICKS: one run (rules: echo/rules/wicks.js, the fight: combat/profile_wicks.js, combat/rt_horde.js). Like echo/depths/enter.js it
// borrows the fight of the world and gives it another floor, another runner and its own ticket: enter(), play() until you go out, leave().
import { createRace, newRunner } from '../../sim.js';
import { heading } from '../../camera.js';
import { createHunt } from '../../combat/integration.js';
import { AT, PLANS, START, after, courseOf, setupOf, ticketOf } from '../../combat/profile_wicks.js';
import { KINDS } from '../../combat/rt_horde_stand.js';
import { newRun } from '../rules/wicks.js';
import { costOf } from '../rules/wicks_gifts.js';
import { createRoom } from '../depths/room.js';
import { WORDS } from './words.js';
import { CSS as CARDS, cards } from './cards.js';
import { createStandView } from './stand_view.js';

const nap = ms => new Promise(r => setTimeout(r, ms)), hush = () => {}, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CSS = CARDS + `.wicks{position:absolute;inset:0;pointer-events:none;color:var(--ivory);font:500 15px/1.35 var(--sans)}.wicks [hidden]{display:none!important}.wk-top{position:absolute;top:calc(var(--t) + 2px);left:50%;transform:translateX(-50%);text-align:center;font:600 13px/1.2 var(--sans);white-space:nowrap;text-shadow:0 1px 4px #000c}.wk-top b{font:700 15px/1 var(--serif);color:#ffd98a}.wk-xp{display:block;width:150px;height:6px;margin:5px auto 0;border-radius:3px;background:#0008;overflow:hidden}.wk-xp i{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,#ff8a3a,#ffe08a)}
@media (max-aspect-ratio:1/1){.rt-live .wk-top{top:calc(var(--t) + 58px)}}
.wk-sheet{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(12,7,12,.55);pointer-events:auto;text-align:center}.wk-sheet>div{width:min(100%,380px)}.wk-sheet h2{font:600 24px/1.2 var(--serif)!important;color:#ffe2ac!important;margin:0 0 8px!important}.wk-sheet p{margin:0 0 12px}.wk-go{display:flex;gap:10px}.wk-go .sky-bar{flex:1;margin:0!important;pointer-events:auto}
.wk-veil{position:absolute;inset:0;background:#120a10;opacity:0;transition:opacity .14s;pointer-events:none}.sky.is-deep .sky-pad{opacity:1;visibility:visible;pointer-events:auto!important}.sky.is-deep .sky-hud,.sky.is-deep .sky-btns,.sky.is-deep .rt-won,.sky.rt-horde .rt-enemy{display:none!important}`;

export function createWicks(X) {
  X.t.add?.(WORDS); const { w, cam, ui, t, p, store, input } = X, look = X.parts, zh = t.lang === 'zh', me2 = newRunner('me', { look: p.look }), I2 = {}, dir = {}, room = createRoom(X, PLANS), flash = [];
  let C = null, W = null, hunt = null, D = null, snap_ = null, inside = false, gone = false, layer = null, css = null, top, veil, stand_ = null, still = true, quit = null, cut = false, light = null, open = null, run = null, fell = 0;
  const over = new Promise(r => { quit = r; }), ground = new Proxy({}, { get: (_, k) => C[k], set: (_, k, v) => { C[k] = v; return true; }, has: (_, k) => k in C });
  const land = { list: new Map(), hold: hush, flee: hush, fell: hush, take: hush, nav: { put: hush } }, world = Object.create(w, { scene: { value: room.scene } });
  function put(x, z, yaw) { Object.assign(me2, { x: AT.x + x, y: AT.y, z: AT.z + z, yaw, vx: 0, vz: 0, vy: 0, ground: null, dead: 0, slide: 0, jumps: 0 }); }
  function build(T) { C = courseOf(T.plan); W = createRace({ course: C, runners: [me2], countdown: 0 }); put(0, C.half - START, Math.PI); room.build(T.plan, 16 + T.stage, T.seed); cut = true; }
  const driver = {
    on: true, live: true, open: false, lair: null, tale: null, card: null, mood: () => null, get fight() { return hunt?.fight || null; }, get paused() { return !!hunt?.paused; }, get deep() { return api; },
    back() { hunt?.back(); }, meet: async () => null,
    move(r, I) {
      Object.assign(p, snap_); I.x = I.z = 0; I.jump = I.slide = I.use = false; I.runScale = 1; if (hunt?.on) return hunt.move(r, I2);
      I2.x = I2.z = 0; I2.jump = I2.slide = I2.use = false; I2.runScale = 1; if (still) return; heading(cam.now?.yaw ?? cam.yaw, r.x, r.z, dir); I2.x = dir.x; I2.z = dir.z;
    },
    step() { W.step({ me: I2 }); W.ev.length = 0; if (hunt?.on) { hunt.step(); const F = hunt.tale?.F; if (F?.horde) { flash.push(...F.events); for (const v of F.events) if (v.type === 'death' && v.to?.demon) fell++; if (F.wait) choice(F); } } Object.assign(p, me2); },
    pose(o, dt, a) { hunt?.pose(o, dt, a); },
    frame(dt, a, L) {
      hunt?.frame(dt, a, L); if (cam.view) cam.view.clearance = null;
      if (!hunt?.on || cut) { cam.near = null; cam.view = { dist: 9.5, look: 0 }; if (cut) { cam.yaw = Math.PI; cam.pitch = .62; } cam.follow(X.me, dt, { C: ground, lookX: L.lookX, lookY: L.lookY, zoom: L.zoom || 0, snap: cut }); cut = false; }
      const F = hunt?.tale?.F; light?.frame(F, hunt?.paused ? 0 : dt, flash); flash.length = 0; if (F?.horde) head(F); room.update(dt);
    },
    presented() { hunt?.presented(); }, stop() { hunt?.stop(); }, dispose() { api.leave(); },
  };
  // ---- the glass
  const html = (cls, s, tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = s; return e; }; let shown = '';
  function head(F) { const need = F.run.level, k = `${need}.${F.run.xp}`; if (k === shown) return; shown = k; top.hidden = false; top.innerHTML = `${esc(t('wk.hall', { s: F.run.stage, h: F.run.hall }))} · <b>${esc(t('wk.level', { n: F.run.level }))}</b><span class="wk-xp"><i style="transform:scaleX(${Math.min(1, F.run.xp / costOf(F.run.level))})"></i></span>`; }
  async function choice(F) {
    if (open) return; open = F; input.reset(); input.surface('modal'); X.audio?.play?.('level');
    while (F.wait && !gone) { const i = await cards({ layer, t, zh, wait: F.wait, over, tap: () => { X.audio?.play?.('pick'); input.tick(12); } }); if (i == null) break; F.pick(i); }
    open = null; input.surface(null);
  }
  function sheet(title, line, buttons) {
    still = true; input.reset(); input.surface('modal'); const s = html('wk-sheet', `<div><h2>${esc(title)}</h2><p>${esc(line)}</p><div class="wk-go">${buttons.map(([k, words, main]) => `<button type="button" class="sky-bar${main ? ' is-main' : ''}" data-k="${k}"><span>${esc(words)}</span></button>`).join('')}</div></div>`); layer.append(s);
    const born = performance.now(); return new Promise(ok => { const end = k => { s.remove(); input.surface(null); still = false; ok(k); }; over.then(() => end(null)); s.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || performance.now() - born < 260) return; X.audio?.play?.('pick'); end(b.dataset.k); }); });
  }
  const fade = async v => { veil.style.opacity = v ? 1 : 0; await nap(v ? 150 : 20); };
  // ---- in, round and out
  async function enter() {
    layer = ui.layer('wicks'); css = document.createElement('style'); css.textContent = CSS; document.head.append(css); veil = html('wk-veil', ''); top = html('wk-top', ''); top.hidden = true; layer.append(veil, top); veil.getBoundingClientRect();
    await Promise.all([fade(1), X.arms?.()]); if (gone) return;
    snap_ = { ...p }; stand_ = X.save.stand; X.save.stand?.call(X.save, X.C.key || 'castle', p, store.now()); X.save.stand = hush;
    const old = look.combat; look.combat = null; old?.dispose();
    run = newRun(1); build(ticketOf(run)); Object.assign(p, me2); inside = true; room.add(X.you.root); room.enter(); light = createStandView(room.scene);
    const shop = Object.create(store, { do: { value: (a, b) => a === 'huntEnd' ? Promise.resolve({}) : store.do(a, b) } });
    hunt = createHunt({ ...X, C: ground, get W() { return W; }, w: world, p: me2, beasts: look.beasts, store: shop, parts: { wild: land }, land: 'depths', bosses: false, available: () => false, peace: () => true, ready: () => true, live: hush, idle: () => 0, hunt: hush, refused: hush, interact: hush, name: '', set: (x, y, z, yaw) => put(x - AT.x, z - AT.z, yaw) });
    look.combat = D = driver; X.root.classList.add('is-deep'); cut = true; X.audio?.music?.('battle'); await nap(120); fade(0);
  }
  async function play() { await Promise.race([rounds(), over]); }
  async function rounds() {
    if (await sheet(t('wk.name'), t('wk.how'), [['out', t('wk.out')], ['go', t('wk.go'), true]]) !== 'go') return;
    while (!gone) {
      run = newRun(Math.floor(Math.random() * 4294967296)); fell = 0; let how = null;
      while (!gone) {
        const T = structuredClone(ticketOf(run, LOAD)); await fade(1); build(T); fade(0); still = false;
        const end = await hunt.swarm({ setup: setupOf(T), hunt: 'wicks', kinds: [...new Set(T.waves.flatMap(w => w.kinds.map(([id]) => KINDS[id].like || id)))] }); if (gone || !end) return; how = end.how; api.last = { T, how, F: end.F, duel: end.duel }; run = after(end.F);
        if (how !== 'won') break;
        run.hp = Math.min(end.F.hero.max, run.hp + Math.round(end.F.hero.max * .05)); if (run.weapon.k === 1) run.weapon = { family: 'sword', k: 1.6 }; if (++run.hall > 3) { run.hall = 1; run.stage++; run.weapon = { ...run.weapon, k: Math.round(run.weapon.k * 1160) / 1000 }; }
      }
      const k = await sheet(t(how === 'lost' ? 'wk.end' : 'wk.left'), t('wk.end.how', { s: run.stage, h: run.hall, l: run.level, n: fell }), [['out', t('wk.out')], ['go', t('wk.again'), true]]); if (k !== 'go') return;
    }
  }
  async function leave() {
    if (gone) return; const was = inside; if (veil) await Promise.race([fade(1), nap(200)]); if (gone) return; gone = true; inside = false; quit();
    if (was) {
      hunt?.dispose(); light?.dispose(); if (look.combat === D) look.combat = null; room.leave(); Object.assign(p, snap_); if (stand_) X.save.stand = stand_; X.audio?.music?.(null); input.surface(null); input.reset(); X.root.classList.remove('is-deep', 'rt-live', 'rt-gone', 'rt-horde'); cam.view = null; Object.assign(X.me, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); cam.yaw = p.yaw; cam.follow(X.me, 0, { C: X.C, snap: true }); X.arms?.();
    } else room.leave();
    if (veil) { veil.style.opacity = 0; setTimeout(() => { layer?.remove(); css?.remove(); }, 220); }
  }
  const api = { enter, play, leave, room, last: null, get run() { return hunt?.tale?.F?.run || run; }, get hunt() { return hunt; }, get me() { return me2; }, get W() { return W; }, get C() { return C; } };
  return api;
}
const LOAD = /[?&]load=(\w+)/.exec(globalThis.location?.search || '')?.[1] || 'safe';

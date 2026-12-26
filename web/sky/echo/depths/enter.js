// WOLKENTUIN, the Lantern Deep: one run through the endless rooms (rules: echo/rules/depths.js, the fight: combat/profile_depths.js).
// It borrows the fight of the open world as it is (combat/integration.js, meet): this file only gives it another floor, another runner and the
// ticket of a room. The door in the castle calls it: enter(), play() until you go out, leave().
// While you are here the runner of the world stands still at the door; the picture and the fight have one of their own (me2), copied over after every step.
import { createRace, newRunner } from '../../sim.js';
import { heading } from '../../camera.js';
import { createHunt } from '../../combat/integration.js';
import { AT, HUNT_VERSION, bless, courseOf, mapOf } from '../../combat/profile_depths.js';
import { BOON, newDepths, nextGift, roomAt } from '../rules/depths.js';
import { LANTERNS, MATERIALS } from '../rules/catch.js';
import { WORDS } from './words.js';
import { createRoom } from './room.js';
import { sign } from './signs.js';

const SMALL = { nian: .62, krakel: .6, diepbek: .6, donderwiek: .52, holle: .5 }, nap = ms => new Promise(r => setTimeout(r, ms)), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CSS = `.deep{position:absolute;inset:0;pointer-events:none;color:var(--ivory);font:500 15px/1.35 var(--sans)}.deep [hidden]{display:none!important}
.deep-top{position:absolute;top:calc(var(--t) + 2px);left:50%;transform:translateX(-50%);padding:5px 14px;border-radius:14px;background:rgba(24,16,22,.55);white-space:nowrap;font-weight:600;font-size:14px;text-align:center}.deep-top i{font-style:normal;color:#ffb0a0;margin-left:8px}.rt-live .deep-top{top:auto;bottom:max(6px,env(safe-area-inset-bottom));left:calc(var(--l) + 4px);transform:none;background:none;opacity:.75;font-size:12px;padding:0}
.deep-out{position:absolute;left:var(--l);top:var(--t);min-height:44px;padding:0 14px;border-radius:22px;background:rgba(24,16,22,.62)!important;color:var(--ivory)!important;pointer-events:auto;font:600 14px/1 var(--sans)!important;display:flex;align-items:center;gap:6px}.rt-live .deep-out{display:none}
.deep-sheet{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(16,10,16,.42);pointer-events:auto;animation:deepin .22s ease}@keyframes deepin{from{opacity:0}}
.deep-box{width:min(100%,400px);max-height:100%;overflow:auto;text-align:center}.deep-box h2{font:600 21px/1.2 var(--serif)!important;color:var(--ivory)!important;margin:0 0 6px!important;text-shadow:0 1px 5px #0008}.deep-box p{margin:0 0 8px;text-shadow:0 1px 4px #000a}.deep-box .deep-got{color:#ffe39a;font-weight:700}
.deep-cards{display:grid;gap:9px}.deep-card{display:grid!important;grid-template-columns:44px 1fr;column-gap:12px;align-items:center;text-align:left!important;padding:10px 14px!important;min-height:66px;border-radius:16px;background:#fbf3df!important;color:#2c2a33!important;box-shadow:0 3px 0 #b8924e,0 6px 16px #0006;pointer-events:auto}.deep-card:active{transform:translateY(2px)}.deep-card .sky-i{grid-row:1/3;font-size:32px;color:#a83f34}.deep-card b{font:700 16px/1.2 var(--serif)}.deep-card span{font:500 13.5px/1.3 var(--sans);color:#5a5560}.deep-card em{font-style:normal;color:#a87a28;font-size:12px;margin-left:6px}
.deep-go{display:flex;gap:10px;margin-top:10px}.deep-go .sky-bar{margin:0!important;flex:1;pointer-events:auto}
@media (min-aspect-ratio:1/1){.deep-box.is-pick{width:min(100%,760px)}.is-pick .deep-cards{grid-template-columns:repeat(3,1fr)}.is-pick .deep-card{grid-template-columns:1fr;justify-items:center;text-align:center!important;row-gap:5px;align-content:start;padding:12px 10px!important}.is-pick .deep-card .sky-i{grid-row:auto}}
.deep-veil{position:absolute;inset:0;background:#160e14;opacity:0;transition:opacity .16s;pointer-events:none}.sky.is-deep .sky-pad{opacity:1;visibility:visible;pointer-events:auto!important}.sky.is-deep .sky-hud,.sky.is-deep .sky-btns,.sky.is-deep .rt-won{display:none!important}`;

export function createDepths(X) {
  X.t.add?.(WORDS); const { w, cam, ui, t, p, store, input } = X, look = X.parts, beasts = look.beasts, zh = t.lang === 'zh', of = l => l[zh ? 1 : 0], me2 = newRunner('me', { look: p.look }), I2 = {}, dir = {}, room = createRoom(X);
  let hidden = 0, turn = 0, C = null, W = null, hunt = null, D = null, snap_ = null, inside = false, gone = false, layer = null, css = null, top, out, veil, stand_ = null, ask = null, ticket = null, sent = null, cut = false, boss = null, walk = null, still = true, quit = null;
  const over = new Promise(r => { quit = r; }), hush = () => {}, ground = new Proxy({}, { get: (_, k) => C[k], set: (_, k, v) => { C[k] = v; return true; }, has: (_, k) => k in C }); // one name for the floor of whichever room you are in
  const depths = () => store.state.depths ?? newDepths();
  const land = { list: new Map(), hold: hush, flee: hush, fell: hush, take: hush, nav: { put: hush } }; // nobody wild lives here
  // the fight talks to the same store; only the ticket is here already, and what a room gave is shown by this file
  const shop = Object.create(store, { base: { value: store } /* CARRY */, do: { value(action, args) {
    if (action === 'hunt') return Promise.resolve(ticket);
    if (action !== 'huntEnd') return store.do(action, args);
    if (args.retreat) return Promise.resolve({});
    sent = store.do(action, args); sent.catch(hush); return sent.then(a => ({ won: a.won, how: a.how }));
  } } });
  const world = Object.create(w, { scene: { value: room.scene } });
  function put(x, z, yaw) { Object.assign(me2, { x: AT.x + x, y: AT.y, z: AT.z + z, yaw, vx: 0, vz: 0, vy: 0, ground: null, dead: 0, slide: 0, jumps: 0 }); }
  function build(r) { C = courseOf(r.layout); W = createRace({ course: C, runners: [me2], countdown: 0 }); put(0, C.half - 1.6, Math.PI); room.build(r.layout, r.floor, r.seed); cut = true; }
  const shut = () => { if (hunt?.fight && ticket && !hunt.fight.blessed) bless(hunt.fight, ticket.setup); }; // life and boons, before the first step
  let waited = 0; const veiled = r => { let v = false; r.traverse(o => { if (o.isMesh && o.visible && o.layers.mask === 0) v = true; }); return v; };
  const driver = {
    on: true, live: true, open: false, lair: null, tale: null, card: null, mood: () => null, get fight() { return hunt?.fight || null; }, get paused() { return !!hunt?.paused || hidden > 0; }, get deep() { return api; },
    back() { hunt?.back(); }, meet: async () => null,
    move(r, I) {
      Object.assign(p, snap_); I.x = I.z = 0; I.jump = I.slide = I.use = false; I.runScale = 1;
      if (hunt?.on) return hunt.move(r, I2);
      I2.x = I2.z = 0; I2.jump = I2.slide = I2.use = false; I2.runScale = 1; if (still) return; heading(cam.now?.yaw ?? cam.yaw, r.x, r.z, dir); I2.x = dir.x; I2.z = dir.z;
    },
    step() { W.step({ me: I2 }); W.ev.length = 0; if (hunt?.on) { shut(); hunt.step(); } Object.assign(p, me2); if (walk && me2.z < AT.z - C.half - 2.2) { const f = walk; walk = null; f(true); } },
    pose(o, dt, a) { hunt?.pose(o, dt, a); },
    frame(dt, a, L) {
      shut(); hunt?.frame(dt, a, L); if (cam.view) cam.view.clearance = null; /* world.js puts away whoever stands between the lens and the animal: at the start of a room that is you */ if (!hunt?.on || cut) { cam.near = null; cam.view = { dist: 8.2, look: 0 }; if (turn > 0) { turn = L.lookX || L.lookY ? 0 : turn - dt; const to = Math.atan2(AT.x - me2.x, AT.z - C.half - me2.z), d = Math.atan2(Math.sin(to - cam.yaw), Math.cos(to - cam.yaw)); cam.yaw += d * (1 - Math.exp(-6 * dt)); } /* the open door may lie behind you: a soft turn, until you look round yourself */ cam.follow(X.me, dt, { C: ground, lookX: L.lookX, lookY: L.lookY, zoom: L.zoom || 0, snap: cut }); if (cut) { cam.yaw = Math.PI; cam.pitch = .5; cam.follow(X.me, dt, { C: ground }); } cut = false; }
      if (boss) for (const e of hunt?.tale?.F.enemies || []) { const B = e.boss === boss.id && bodies.at(-1); if (B && !B.deep) { B.deep = true; B.scale(SMALL[boss.id]); } }
      room.update(dt); hidden = hunt?.on && waited < 3 && veiled(X.you.root) ? 1 : 0; waited = hunt?.on ? waited + dt : 0; // your new sword still gets its paint: no blow before you see yourself
    },
    presented() { hunt?.presented(); }, stop() { hunt?.stop(); }, dispose() { api.leave(); },
  };
  const bodies = [], crowd = Object.create(beasts, { make: { value: (...a) => { const B = beasts.make(...a); bodies.push(B); return B; } } });

  // ---- the glass
  const html = (cls, s, tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = s; return e; };
  function sheet(cls, body, buttons) { // -> which one you tapped
    ask?.remove(); still = true; input.reset(); input.surface('modal'); const s = ask = html('deep-sheet', `<div class="deep-box ${cls}">${body}${buttons ? `<div class="deep-go">${buttons.map(([k, words, main]) => `<button type="button" class="sky-bar${main ? ' is-main' : ''}" data-k="${k}"><span>${esc(words)}</span></button>`).join('')}</div>` : ''}</div>`); layer.append(s); s.querySelector('button')?.focus?.({ preventScroll: true });
    const born = performance.now(); return new Promise(ok => { const end = k => { s.remove(); if (ask === s) { ask = null; input.surface(null); still = false; } ok(k); }; over.then(() => end(null)); s.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || performance.now() - born < 260 /* the thumb that was still hitting */) return; X.audio?.play?.('pick'); input.tick(12); end(b.dataset.k); }); });
  }
  const got = g => [g?.dust && `+${g.dust} ${zh ? '星屑' : 'dust'}`, g?.crystals && `+${g.crystals} ${zh ? '水晶' : g.crystals > 1 ? 'crystals' : 'crystal'}`, ...Object.entries(g?.lanterns || {}).map(([k, n]) => `+${n} ${zh ? LANTERNS[k].name[1] : k + ' lantern' + (n > 1 ? 's' : '')}`), ...Object.entries(g?.stones || {}).map(([k, n]) => `+${n} ${zh ? MATERIALS[k].name[1] : k}`)].filter(Boolean).join(' · ');
  function label(r) { const run = depths().run; top.innerHTML = r ? `${esc(r.boss ? t('dp.boss', { f: r.floor }) : t('dp.at', { f: r.floor, r: r.room + 1, n: r.rooms }))}${run ? `<i>♥ ${run.hp}</i>` : ''}` : ''; top.hidden = !r; }
  const fade = async v => { veil.style.opacity = v ? 1 : 0; await nap(v ? 170 : 20); };
  const line = e => { if (e?.code !== 'network' && e?.code !== 'slow') console.warn('depths', e); return sheet('', `<h2>${esc(t('dp.door'))}</h2><p>${esc(t(e?.code === 'kept' ? 'dp.kept' : !e?.code || ['network', 'slow'].includes(e.code) ? 'dp.line' : 'dp.else'))}</p>`, [['out', t('dp.out')], ...(e?.code === 'kept' ? [] : [['again', t('dp.again'), true]])]); };
  // ask the service, and once more when you want; null: you go out
  async function call(args) { for (;;) { try { return await store.do('deep', args); } catch (e) { if (gone) return null; const k = await line(e); if (k !== 'again') return null; if (!['network', 'slow'].includes(e?.code)) await store.do('hello').catch(hush); } } }

  // a run may have begun on another phone: then this one hears of it first
  async function start() { if (!await call({ op: 'open' })) return false; if (!depths().run) await store.do('hello').catch(hush); if (gone) return false; if (depths().run) return true; await line({ code: 'else' }); return false; }

  // ---- in, round and out
  async function enter() {
    layer = ui.layer('deep'); css = document.createElement('style'); css.textContent = CSS; document.head.append(css); veil = html('deep-veil', ''); layer.append(veil); top = html('deep-top', ''); top.hidden = true; out = html('deep-out', `${ui.icon('back')}<span>${esc(t('dp.out'))}</span>`, 'button'); out.type = 'button'; out.hidden = true; out.addEventListener('click', () => quit()); layer.append(top, out); veil.getBoundingClientRect();
    await Promise.all([fade(1), X.arms?.()]); if (gone) return;
    snap_ = { ...p }; stand_ = X.save.stand; X.save.stand?.call(X.save, X.C.key || 'castle', p, store.now()); X.save.stand = hush; // when the page closes in here you are at the door again
    const old = look.combat; look.combat = null; old?.dispose(); // two of them would take each other's buttons
    const run = depths().run, first = run ? roomAt(run) : { layout: 0, floor: 1, seed: 7 }; build(run?.pick ? { ...first, layout: 0 } : first); Object.assign(p, me2); inside = true; room.add(X.you.root); room.enter();
    hunt = createHunt({ ...X, C: ground, get W() { return W; }, w: world, p: me2, beasts: crowd, store: shop, parts: { wild: land }, land: 'depths', bosses: false, available: () => false, peace: () => true, ready: () => true, live: hush, idle: () => 0, hunt: hush, refused: hush, interact: hush, name: '', set: (x, y, z, yaw) => put(x - AT.x, z - AT.z, yaw) });
    look.combat = D = driver; X.root.classList.add('is-deep'); cut = true; X.audio?.music?.('battle'); await nap(120); fade(0);
  }
  async function fight(r) { // -> 'won' | 'lost' | 'left' | null (you go out)
    const a = await call({ op: 'room', version: HUNT_VERSION, map: mapOf(r.layout) }); if (!a || gone) return null; ticket = a; sent = null; boss = r.boss ? { id: r.boss } : null; bodies.length = 0;
    const f = r.foes[0], g = a.setup.enemies[0]; label(r); out.hidden = true; still = false;
    const end = await hunt.meet({ wild: r.boss ? undefined : { id: f.id, species: f.species, stage: f.stage, level: f.level }, giant: r.boss || undefined, x: g.x, y: g.y, z: g.z }).catch(e => { console.warn('depths', e); return { how: 'left' }; }); ticket = null; if (gone) return null; still = true;
    return end?.how === 'won' ? 'won' : end?.how === 'lost' ? 'lost' : 'left';
  }
  const answer = async () => { let slow = setTimeout(() => { top.hidden = false; top.textContent = t('dp.wait'); }, 700); try { return await sent; } finally { clearTimeout(slow); slow = 0; } };
  async function play() { await Promise.race([rounds(), over]); }
  async function rounds() {
    { // the first sheet: what this is, how deep you were
      const d = depths(), run = d.run, k = nextGift(d), more = `${d.best ? `<p>${esc(t('dp.best', { f: d.best }))}</p>` : ''}${k ? `<p class="deep-got">${esc(t('dp.gift', { f: k }))}</p>` : ''}`; label(null);
      const a = await sheet('', `<h2>${esc(t('dp.door'))}</h2>${run ? `<p>${esc(t('dp.waits', { f: run.floor, r: run.room + 1 }))}</p>` : `<p>${esc(t('dp.how'))}</p><p>${esc(t('dp.safe'))}</p>`}${more}`, run ? [['out', t('dp.out')], ['new', t('dp.new')], ['go', t('dp.on'), true]] : [['out', t('dp.out')], ['go', t('dp.go'), true]]);
      if (!a || a === 'out') return; if (a === 'new' && !await call({ op: 'stop' })) return; if (!await start()) return;
      if (depths().run.id !== run?.id) { await fade(1); build(roomAt(depths().run)); fade(0); }
    }
    let news = null;
    while (!gone) {
      let run = depths().run; if (!run) return;
      if (run.pick) {
        const n = id => run.boons.filter(b => b === id).length, head = `${news?.done ? `<h2>${esc(t('dp.done', { f: news.done }))}</h2>` : ''}${news ? `<p class="deep-got">${esc([got(news.got), news.gift && got(news.gift), news.levels ? t('dp.level', { n: store.state.hero?.level }) : ''].filter(Boolean).join(' · '))}</p>` : ''}`; label(null);
        const id = await sheet('is-pick', `${head}<h2>${esc(t('dp.pick'))}</h2><div class="deep-cards">${run.pick.map(k => { const b = BOON[k]; return `<button type="button" class="deep-card" data-k="${k}">${sign(b.icon) || ui.icon(b.icon)}<b>${esc(of(b.name))}${n(k) ? `<em>×${n(k) + 1}</em>` : ''}</b><span>${esc(of(b.text))}</span></button>`; }).join('')}</div>`);
        if (!id || !await call({ op: 'boon', id })) return; news = null; run = depths().run; const next = roomAt(run); beasts.load(next.foes[0].species).catch?.(hush); for (const f of next.foes) beasts.load(f.species).catch?.(hush);
        // the door opens; you may also go home here
        C.gate.gone = true; room.gate(true); turn = 1.2; X.sound?.play?.('door', { vol: .7 }); label(next); out.hidden = false; still = false; ui.say(t('dp.open'), { icon: 'lantern', ms: 1500 }); await new Promise(r => { walk = r; }); if (gone) return;
        out.hidden = true; still = true; await fade(1); build(next); fade(0);
      }
      const r = roomAt(depths().run), how = await fight(r); if (!how || gone) return;
      if (how === 'won') { try { news = await answer(); } catch (e) { if (!gone) await line({ code: e?.code === 'kept' ? 'kept' : 'network' }); return; } if (!news?.won) { if (await gently() !== 'again') return; await redo(r); news = null; } }
      else if (how === 'lost') {
        const best = depths().best, a = await answer().catch(() => null); if (gone) return; const e = a?.end || { floor: r.floor, rooms: 0 }; label(null);
        const k = await sheet('', `<h2>${esc(t('dp.end'))}</h2><p>${esc(t('dp.end.how', { f: e.floor }))}</p>${e.rooms ? `<p class="deep-got">${esc([t('dp.rooms', { n: e.rooms }), got(e)].filter(Boolean).join(' · '))}</p>` : ''}${best ? `<p>${esc(t('dp.best', { f: best }))}</p>` : ''}`, [['out', t('dp.out')], ['go', t('dp.once'), true]]);
        if (k !== 'go' || !await start()) return; await fade(1); build(roomAt(depths().run)); fade(0);
      } else { if (await gently() !== 'again') return; await redo(r); }
    }
  }
  const gently = () => sheet('', `<h2>${esc(t('dp.left'))}</h2><p>${esc(t('dp.left.how'))}</p>`, [['out', t('dp.out')], ['again', t('dp.again'), true]]), redo = async r => { await fade(1); build(r); fade(0); };
  async function leave() {
    if (gone) return; const was = inside; if (veil) await Promise.race([fade(1), nap(200)]); if (gone) return; gone = true; inside = false; quit(); walk = null; ask?.remove();
    if (was) {
      hunt?.dispose(); if (look.combat === D) look.combat = null; room.leave(); Object.assign(p, snap_); if (stand_) X.save.stand = stand_; X.audio?.music?.(null); input.surface(null); input.reset(); X.root.classList.remove('is-deep', 'rt-live', 'rt-gone'); cam.view = null; Object.assign(X.me, { x: p.x, y: p.y, z: p.z, yaw: p.yaw }); cam.yaw = p.yaw; cam.follow(X.me, 0, { C: X.C, snap: true }); X.arms?.();
    } else room.leave();
    if (veil) { veil.style.opacity = 0; setTimeout(() => { layer?.remove(); css?.remove(); }, 220); }
  }
  const api = { enter, play, leave, room, get run() { return depths().run; }, get hunt() { return hunt; }, get me() { return me2; }, get W() { return W; }, get C() { return C; } };
  return api;
}

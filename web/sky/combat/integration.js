// Wolkentuin field encounters. Borrow a live visitor and the existing runner for one
// encounter. The story, map, inventory and friend animations stay in their owners.
import { floorAt } from '../sim.js';
import { heading, clear, turn } from '../camera.js';
import { BY_ID } from '../echo/rules/species.js';
import { heroOf, statsOf, ITEMS } from './profile.js';
import { beginCombat } from './profile_record.js';
import { createCombatView } from './view.js';
import { createController, PAD } from './controller.js';
import { ready } from './view_ready.js';
import { combatFraming } from './framing.js';
import { createHud } from './interface.js';
import { createJournal } from './journal.js';

const mix = (a, b, t) => a + (b - a) * t;
const wait = t => new Promise(ok => setTimeout(ok, t));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const valid = y => Number.isFinite(y) && y > -1e5;
const locate = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const optionsKey = 'sky.combat.preferences';

export function createHunt(context) {
  const { root, C, w, p, me, parts, input, store, beasts, cam, ui, hunt, land, available, set, refused, t, audio } = context;
  const zh = t.lang === 'zh', word = (nl, cn) => zh ? cn : nl;
  const hero = () => heroOf(store.state);
  const settings = { assist: 1, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, particles: 'auto', shake: true, spare: true, lantern: 'none', pad: { ...PAD } };
  try { const v = JSON.parse(localStorage.getItem(optionsKey)); if (v) Object.assign(settings, v, { pad: { ...PAD, ...v.pad } }); } catch { /* private window */ }
  const saveSettings = () => { try { localStorage.setItem(optionsKey, JSON.stringify(settings)); } catch { /* temporary */ } };
  const floor = (x, z, y) => floorAt(C, x, z, y + .15);
  const visible = (a, b) => clear(C, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1;
  const models = new Map(), prev = new Map(), events = [], owned = new Set();
  const view = createCombatView({ ...context, floor, beast: e => models.get(e.id) });
  let preparing = false, previousPriority;
  let F = null, duel, encounter, active = false, disposed = false, ending = false, resolve, checkpoint, lastPitch, previousShake;
  let next, jump, cursor = null, options, slow = 0, cooldown = 0, intro = 0, showLoot, training, quiet = 0;
  const refresh = () => { options = { stats: statsOf(hero()), low: false, reduced: settings.reduced, aim: null }; };
  refresh();
  const off = store.on((s, what) => { if (!F && !what.guess) refresh(); });
  const blocked = () => journal.open || !available() || active;
  const menu = (tab, id) => {
    if (active && tab !== 'settings' || !active && !available()) return;
    input.surface('modal'); controller.reset(); journal.show(tab, id);
  };
  const back = () => {
    if (journal.open) { journal.hide(); input.surface(null); controller.reset(); return; }
    if (F && !ending && !F.capturing) menu('settings');
  };
  const journal = createJournal({ ...context, settings, saveSettings, word, back, fighting: () => !!F,
    leave: () => { back(); controller.escape(); } });
  const hud = createHud({ ...context, settings, word, menu, back, start, capture, spare() {
    if (!F?.primary.capturable || journal.open || F.capturing || ending) return;
    F.nonlethal = !F.nonlethal;
    if (encounter.wild) { settings.spare = F.nonlethal; saveSettings(); }
  } });
  const controller = createController({ root, input, cam, settings, skills: () => options.stats.skills, fight: () => F, available, menu, start, capture, back, paused: () => journal.open });
  const challenge = () => {
    if (land !== 'isles' || blocked() || !p.ground || cooldown > 0) return null;
    const x = 54, z = -20, y = floor(x, z, 2.4);
    if (Math.hypot(p.x - x, p.z - z) > 10 || Math.abs(y - p.y) > 2.5) return null;
    const iron = hero().quest === 1;
    return { x, z, y, id: iron ? 'sovereign' : 'raijin', name: iron ? word('IJzeren Vorst', '钢铁君主') : word('Raijin · Oerstorm', '雷神 · 远古风暴') };
  };
  function nearby() {
    if (blocked() || !p.ground || p.rail || p.vine || parts.resto?.inside > 0 || cooldown > 0) return null;
    const boss = challenge(); if (boss) return { boss };
    let pick, best = Infinity;
    for (const o of parts.wild?.list.values() || []) {
      if (!o.B || o.out || o.held || o.bye || o.fade < .45 || !o.here || o.gift || Math.abs(o.b.y - p.y) > 2.5) continue;
      const d = distance(p, o.b), a = Math.abs(turn(locate(p, o.b) - cam.yaw));
      if (d > 8 || a > 1.24 && d > 2.5 || !visible(p, o.b)) continue;
      const score = d + a * 2 - (training === o.wild.id ? 8 : 0);
      if (score < best) { best = score; pick = o; }
    }
    return pick;
  }
  function start() {
    const n = nearby();
    if (!n || blocked()) return;
    hunt(n.boss ? { boss: n.boss } : { B: n.B, wild: n.wild });
  }
  // An isolated browser profile for the review links, using the same spawn clock and collection.
  async function train(mode) {
    if (mode === 'raijin') { set(54, 2, -13.6, Math.PI); return; }
    const l = [...parts.wild.list.values()].filter(o => o.home.area === 'meadow' && o.home.kind === 'grass' && BY_ID[o.wild.species].rarity === 'common');
    l.sort((a, b) => Math.abs(a.home.z + 29) - Math.abs(b.home.z + 29));
    for (const o of l) {
      const q = await parts.wild.greet(o.wild.id); if (disposed || !q?.b) continue;
      for (let i = 0; i < 10; i++) {
        const a = i * .628, x = q.b.x + Math.sin(a) * 4.8, z = q.b.z + Math.cos(a) * 4.8, y = floor(x, z, q.b.y);
        if (!valid(y) || Math.abs(y - q.b.y) > .6 || !visible({ x, y, z }, q.b)) continue;
        training = q.wild.id; set(x, y, z, a + Math.PI); return;
      }
    }
  }
  function createBody(e) {
    const id = BY_ID[e.species] ? e.species : 'inkra', B = beasts.make(id, e.stage || 0);
    owned.add(B); models.set(e.id, B); w.scene.add(B.root);
    if (e.boss === 'raijin') B.scale(1.75);
    if (e.id === 'echo') B.scale(.84).glow(.35);
    return B;
  }
  function second(q) {
    const yaw = locate(p, q);
    for (const da of [2.26, -2.26, 1.32, -1.32]) {
      const x = q.x + Math.sin(yaw + da) * 2.7, z = q.z + Math.cos(yaw + da) * 2.7, y = floor(x, z, q.y);
      if (valid(y) && Math.abs(y - q.y) < .7 && visible(q, { x, y, z })) return { x, y, z, yaw: q.yaw, id: 'echo', species: q.species };
    }
  }
  async function meet(n) {
    if (active || disposed) return null;
    active = true; encounter = n; lastPitch = cam.pitch; previousShake = cam.shake; cam.near = null;
    const q = n.wild, visitor = q && parts.wild.list.get(q.id), boss = n.boss?.id || n.giant;
    const point = visitor?.b || n.boss || n;
    const primary = { id: q?.id || boss, x: point.x, y: point.y, z: point.z, yaw: locate(point, p), species: q?.species || n.giant || 'inkra', stage: q?.stage || (boss ? 1 : 0), boss };
    if (visitor) { parts.wild.hold(q.id); visitor.inCombat = true; }
    if (n.B) models.set(primary.id, n.B);
    const enemies = [primary], extra = q && second(primary);
    if (extra) enemies.push(extra);
    const cp = p.last || (land === 'peak' ? C.checkpoints[p.cp] : p);
    checkpoint = { x: cp.x, y: cp.y, z: cp.z, yaw: cp.yaw ?? p.yaw };
    let result;
    try {
      if (!n.B) await beasts.load(primary.species);
      if (disposed) return;
      duel = await beginCombat(store, { player: p, enemies, nonlethal: settings.spare, land, C });
      if (disposed) return;
      // A downloaded model can still be masked while its shader compiles.
      // Queue taps but hold the fight clock until both actors have appeared.
      preparing = true; previousPriority = n.B?.root.userData.first;
      F = duel.F; next = null; intro = 0; ending = false; quiet = 0;
      for (const e of F.enemies) {
        const B = models.get(e.id) || createBody(e); B.root.userData.first = true; B.root.visible = true; B.lookAt(null).walk(0).fade(1); B.do('idle');
      }
      input.reset(); controller.reset(); hud.begin(F, n); root.classList.add('rt-live');
      p.slide = p.act = p.stun = p.buffer = 0;
      result = await new Promise(ok => { resolve = ok; });
      return result;
    } finally {
      if (!disposed && duel && !result?.won && result?.how !== 'caught' && result?.how !== 'lost') await duel.retreat().catch(() => {});
      if (n.B && F) n.B.root.userData.first = previousPriority;
      preparing = false;
      if (visitor) {
        visitor.inCombat = false; parts.wild.hold(q.id, false);
        // A charge can end metres from the nest. Hand the actual final spot
        // back before take() records where the new walking companion appears.
        const e = F?.primary;
        if (visitor.b && valid(e?.y)) parts.wild.nav.put(visitor.b, e.x, e.y, e.z, e.yaw);
        if (result?.how === 'caught') parts.wild.take(q.id);
        else if (result?.won) parts.wild.scare(q.id);
      }
      if (!disposed && n.B && result?.how !== 'caught') {
        n.B.fade(1).glow(0).walk(0).lookAt(null);
        if (n.giant) n.B.place(n.x, n.y, n.z, n.yaw);
      }
      for (const B of owned) beasts.free(B);
      owned.clear(); models.clear(); prev.clear(); events.length = 0;
      F = duel = encounter = resolve = null; ending = active = false; cooldown = .9; training = null;
      if (!disposed) {
        cam.view = null; cam.pitch = lastPitch; cam.shake = previousShake; cam.glide(.55);
        root.classList.remove('rt-live', 'rt-casting'); hud.end(); if (journal.open) back(); input.reset(); controller.reset(); refresh();
      }
    }
  }
  async function capture() {
    if (!F?.primary.canCapture || F.capturing || ending || journal.open) return;
    if (!store.state.bag.crystals) return hud.notice(word('Geen kristallen', '水晶不足'));
    const battle = F, subject = models.get(F.primary.id);
    if (!subject || !parts.befriend) return;
    cam.view = null; F.capturing = true; controller.reset(); input.reset(); root.classList.add('rt-casting');
    try {
      const ans = await parts.befriend.play(encounter.wild || F.primary, subject, { taps: taps => duel.finish(taps, store.state.bag.lanterns?.[settings.lantern] ? settings.lantern : undefined) });
      if (disposed || F !== battle) return;
      if (ans?.ok) {
        F.capture(true);
        audio.play('finish'); ui.say(t('say.friend', { n: hud.name(F.primary) }), { icon: 'heart' });
        resolve({ ...ans, how: 'caught' }); return;
      }
      if (!ans?.stopped && ans?.ok === false) F.capture(false);
      hud.notice(word('Ontsnapt · probeer opnieuw', '挣脱了，再试一次'));
    } catch (e) { refused(e); }
    finally {
      if (battle === F && !disposed) {
        F.capturing = false;
        if (F.primary.boss === 'raijin') subject.scale(1.75);
        input.reset(); root.classList.remove('rt-casting'); cam.glide(.45);
      }
    }
  }
  function restore() {
    const v = checkpoint, c = v && valid(floor(v.x, v.z, v.y)) ? v : C.start;
    Object.assign(p, { dead: 0, safe: 2, stun: 0, dive: 0, slide: 0, rail: false, vine: null, glide: false, jumps: 0, buffer: 0 });
    set(c.x, c.y, c.z, c.yaw ?? Math.PI);
  }
  async function finish(result) {
    ending = true; controller.reset(); input.reset();
    if (result === 'escape') return resolve({ how: 'left' });
    const lost = result === 'lose', battle = F;
    try {
      const a = await duel.finish();
      if (disposed || battle !== F) return;
      const item = ITEMS[a?.loot];
      if (item?.rarity >= 4) view.drop?.(F.primary.x, F.primary.y, F.primary.z, item);
      await wait(lost ? 650 : item?.rarity >= 4 ? 1600 : 860);
      if (disposed || battle !== F) return;
      if (lost) {
        ui.cloud(true, true); await wait(240);
        if (disposed || battle !== F) return;
        restore(); ui.cloud(false, true); ui.say(t('lost'), { icon: 'heart' });
      } else {
        if (item && encounter.wild) showLoot = item.id;
        audio.play('finish'); ui.say('+' + (a?.heroXP || 0) + ' XP' + (item ? '  ·  ' + t.of(item.name) : ''), { icon: 'grow' });
      }
      resolve({ ...a, won: !lost, how: lost ? 'lost' : 'won' });
    } catch (e) { if (battle === F && !disposed) { if (lost) restore(); refused(e); resolve({ how: 'left' }); } }
  }
  const direction = {};
  function move(r, I) {
    I.runScale = 1; I.slide = I.jump = false; I.x = I.z = 0;
    if (!F || F.capturing || ending) return;
    next = controller.read();
    heading(cam.now?.yaw ?? cam.yaw, r.x, r.z, direction);
    if (Math.hypot(direction.x, direction.z) > .08) next.move = Math.atan2(direction.x, direction.z);
    const h = F.hero;
    jump = r.jump || next.jump;
    next.up = !!jump;
    I.jump = !!jump && !(h.hover > 0);
    if (h.dodge > 0) return;
    I.runScale = h.speed || 1;
    I.x = direction.x; I.z = direction.z;
  }
  function step() {
    if (!F || F.capturing || ending || !next) return;
    if (p.dead > 0) { resolve({ how: 'left' }); return; }
    for (const e of F.enemies) {
      let a = prev.get(e.id); if (!a) prev.set(e.id, a = {});
      a.x = e.x; a.y = e.y; a.z = e.z; a.yaw = e.yaw; a.lift = e.lift || 0;
    }
    duel.step(next); next = null;
    for (const event of F.events) {
      events.push(event);
      if (event.type === 'perfect' || event.type === 'hurt') input.tick(18);
      if (event.type === 'splash' || event.type === 'heal' || event.type === 'reaction') parts.pack?.greet?.();
    }
    if (F.result) finish(F.result);
  }
  const framing = combatFraming(), follow = { C, still: true, lookX: 0, lookY: 0 };
  function camera(dt, L) {
    const e = F.target || F.primary, d = distance(me, e);
    intro += dt;
    if (L.lookX || L.lookY) quiet = 1.45; else quiet = Math.max(0, quiet - dt);
    if (!quiet) {
      const delta = turn(locate(me, e) - cam.yaw), target = F.locked || intro < 1 || e.boss && d > 5;
      // Keep a close boss near our forward line. A wide dead zone can
      // leave the lens behind the temple spire after a charge crosses us.
      const slack = e.boss ? .22 : w.camera.aspect < .85 ? .4 : .85;
      const adjust = target ? delta : Math.sign(delta) * Math.max(0, Math.abs(delta) - slack);
      const limit = (e.boss && d > 6 ? 3 : 2.2) * dt;
      if (d > 1.6) cam.yaw = turn(cam.yaw + Math.max(-limit, Math.min(limit, adjust * dt * 4)));
      cam.pitch += ((F.primary.boss ? .62 : .65) - cam.pitch) * (1 - Math.exp(-4 * dt));
    }
    cam.shake = previousShake && settings.shake;
    framing.dist = (F.primary.boss ? 12 : 8) + Math.min(d, 12) * .46 + (w.camera.aspect < .85 ? 2 : 0);
    framing.focus = F.target && models.get(F.target.id)?.root.position;
    framing.boss = !!F.target?.boss;
    cam.view = framing; follow.lookX = L.lookX; follow.lookY = L.lookY;
    cam.follow(me, dt, follow);
  }
  function frame(dt, a, L) {
    cooldown = Math.max(0, cooldown - dt);
    if (!F) {
      if ((slow -= dt) <= 0) { slow = .12; cursor = nearby(); }
      hud.explore(!blocked(), cursor);
      if (showLoot && !blocked()) { menu('gear', showLoot); showLoot = null; }
    } else if (!F.capturing) {
      for (const e of F.enemies) {
        const B = models.get(e.id) || createBody(e), b = prev.get(e.id) || e;
        B.place(mix(b.x, e.x, a), mix(b.y + (b.lift || 0), e.y + (e.lift || 0), a), mix(b.z, e.z, a), b.yaw + turn(e.yaw - b.yaw) * a);
        B.fade(e.hp <= 0 ? Math.max(0, B.veil - dt * 1.8) : e.id === 'echo' ? .74 : 1);
      }
      camera(dt, L); hud.update(F, events);
    }
    options.low = settings.particles === 'low' || settings.particles === 'auto' && w.tier === 'low';
    options.reduced = settings.reduced; options.aim = F && !F.capturing ? controller.preview : null;
    view.frame(F?.capturing ? null : F, journal.open ? 0 : dt, events, options);
    events.length = 0;
  }
  // Called after the renderer has updated both projection and layer masks.
  function presented() {
    if (!F || F.capturing) return;
    hud.project(F, models);
    if (!preparing) return;
    for (const e of F.enemies) if (!ready(models.get(e.id), w)) {
      if (intro > 8 && !ending) { ending = true; refused(); resolve({ how: 'left' }); }
      return;
    }
    preparing = false;
  }
  return { meet, move, step, frame, presented, train, challenge, back, get on() { return active; }, get paused() { return preparing || journal.open || !!F?.capturing || ending; },
    get fight() { return F; }, get settings() { return settings; },
    pose(X, dt, alpha) {
      options.alpha = alpha;
      view.pose(F?.capturing ? null : F, X, dt, options);
    },
    stop() { if (F?.capturing) parts.befriend?.stop(); resolve?.({ how: 'left' }); },
    dispose() { disposed = true; this.stop(); off(); controller.dispose(); journal.dispose(); hud.dispose(); view.dispose(); },
  };
}

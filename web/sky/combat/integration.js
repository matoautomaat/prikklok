// Wolkentuin field encounters. Borrow a live visitor and the existing runner for one
// encounter. The story, map, inventory and friend animations stay in their owners.
import { rank } from './who_first.js';
import { whyLost } from './beyond.js';
import { createShape, thinBody } from './giant_shape.js';
import { floorAt } from '../sim.js';
import { heading, clear, turn } from '../camera.js';
import { thinFor } from './view_inside.js';
import { wrath } from './view_wrath.js'; // WRATH
import { createSmall } from './view_giant_empress.js'; // THE EMPRESS
import { BY_ID } from '../echo/rules/species.js';
import { MATERIALS } from '../echo/rules/catch.js';
import { heroOf, statsOf, ITEMS } from './profile.js';
import { beginCombat, beginHall, beginOpen } from './profile_record.js';
import { createStay } from './mirror_stay.js'; // MIRROR
import { createCombatView } from './view.js';
import { createController } from './controller.js';
import { ready } from './view_ready.js';
import { combatFraming, threat, steer } from './framing.js';
import { createFightLens, flicker } from './fight_lens.js'; // CAMERA
import { createFilm, FILM } from './spell_scene.js'; // SPELLS-TWO
import { theirs } from './finale_early.js'; import { classOf } from '../echo/rules/spells.js'; const GREAT = id => !!id && classOf(id) === 'ultimate'; // SPEED
import { nextOf } from './rt_target.js'; // CAMERA
import { createGrowBar } from './grow_bar.js'; // GROW
import { createHud } from './interface.js';
import { createPause } from '../echo/settings.js'; // BAG
import { createPadMenu } from './pad_menu.js'; // SCREEN
import { createWaiting } from './waiting.js';
import { createCombat, stepsOf, TIMING } from './rules.js';
import { awayLine, gotAway } from './got_away.js';
import { minuteLeft, timeUp } from './time_up.js';
import { createTickets } from './tickets.js';
import { aloft, createArmed, wants } from './armed.js'; import { friendly } from '../echo/button.js';
import { createAggro, REST, strayed } from './aggro.js';
import { createMoods } from './moods.js';
import { entryAt } from './view_entry.js'; // CASTLE
import { createPackSigns } from './pack_signs.js'; // PACKS
import { createWhole } from './whole_pack.js'; // WHOLE
import { createArrive } from '../echo/keep/arrive.js';
import { groupOf, fallenXP, worthOf } from '../echo/rules/mood.js';
import { loadPrefs } from './preferences.js';
import { signsOf } from './view_ground.js'; // MARKS
import { createYards } from '../echo/camp/yards.js'; // HANDS, CAMP
import { createLair } from './lair.js'; import { wonAt } from './giant_rest.js'; // GIANT
import { createEntrance, enters } from './entrance.js'; // ENTRANCE
import { createKept } from './kept_blow.js'; // GIANT
import { createSeen, createSteady } from './seen_first.js'; // SEEN
import { createAlongside } from './along.js'; // TOGETHER
import { createTogether } from './won_together.js'; // TOGETHER
import { createWatch, FALLS, lineOf } from './watch.js'; // WATCH
import { COVER, giantLens } from './view_giant_cam.js'; import { createWonCam } from './won_cam.js'; import { createClaspLine } from './clasp_line.js'; // GIANT, WON, CLASP
import { createScene, worth } from './scene.js';
import { createFinale } from './finale.js'; // FINALE
import { gemsNow } from './rt_spells.js'; import { CHARGES } from '../echo/rules/spells.js'; import { ahead as saved } from './rt_carry.js'; // FULL
import { door } from './rt_does_mirror.js'; // MIRROR
import { readReward, inOrder } from './reward_words.js'; // REWARD
import { places, FAR } from './find_spot.js'; // FINDS
import { keepFinds } from './recent.js'; // FINDS
import { createDuelLens } from './duel/lens.js'; // DUEL
import { withDuelEntrance } from './duel/entrance.js'; // DUEL
import { isDuel } from './rt_duel.js'; import { uncut } from './duel/uncut.js'; // DUEL
export { prepare } from './spell_kit.js'; // main.js waits for it before it makes the fights
const WAIT = 1.5; // FINALE: seconds that a last blow waits for a film that is not there yet

const mix = (a, b, t) => a + (b - a) * t;
const wait = t => new Promise(ok => setTimeout(ok, t));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const valid = y => Number.isFinite(y) && y > -1e5;
const locate = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const DRAW = { bow: 10, staff: 8, book: 7, wand: 8 }, WEAPON = 2.75; // metres a first blow reaches
const SOFT = 10, BRAWL = .8; // HANDS: how quickly the lens takes up a turn; how much further things are simplified in a fight (world.js)
const IDLE = 10, AWAY = 4; // seconds without a hand on the game: a fight ends, and no red one begins
const LAST = 20 * 60; // the last twenty seconds are announced

// Fallen so far down that no jump brings you back: how long that is so, in steps. After APART the animal goes its way and you go on.
export const APART = 6 * 60;
export const apart = (F, was = 0) => F.primary.hp > 0 && !F.target && F.player.ground && Math.abs(F.primary.y - F.player.y) > 5 ? was + 1 : 0;

export function createHunt(context) {
  const { root, C, w, p, me, parts, input, store, beasts, cam, ui, hunt, land, bosses = true, available, set, refused, t, audio, idle = () => 0, live = () => {}, peace = () => false, ready: built = () => true } = context, steady = createSteady(), settled = () => built() || steady.on && !(w.look.own > 0);
  const zh = t.lang === 'zh', word = (nl, cn) => zh ? cn : nl;
  const hero = () => heroOf(store.state);
  const settings = loadPrefs(); // HANDS: preferences.js
  const floor = (x, z, y) => floorAt(C, x, z, y + .15);
  const visible = (a, b) => clear(C, a.x, a.y + 1, a.z, b.x, b.y + 1, b.z) === 1;
  const models = new Map(), high = new Map(), prev = new Map(), events = [], owned = new Set();
  const view = createCombatView({ ...context, floor, beast: e => e && (models.get(e.id) || parts.pack?.at(e.id)) || undefined }); // who walks with you helps with its own body
  const mirror = createStay({ ...context, view, floor, visible }); // MIRROR: your three copies between two fights
  let preparing = false, began = 0, brawl = 0, spin = 0, previousPriority;
  let own = null; // the fight you left yourself (got_away.js)
  let F = null, duel, encounter, active = false, disposed = false, ending = false, resolve, checkpoint, lastPitch, previousShake;
  let next, cursor = null, options, slow = 0, cooldown = 0, intro = 0, training, quiet = 0, lone = 0;
  const refresh = () => { options = { stats: statsOf(hero()), low: false, reduced: settings.reduced, aim: null }; };
  refresh();
  const off = store.on((s, what) => { if ((!F || loose) && !what.guess) refresh(); /* REWARD: also what you put on right after a win */ if (what.answer || what.refused) older(); });
  // The service decides, also when its answer comes much later: after the lift, or after the page was closed.
  const line = createWaiting({ root, word });
  let owed = store.unsettled > 0;
  function tell({ answer: a, code }) {
    if (code) {
      if (code !== 'network' && code !== 'kept') unpaid(code === 'old' ? word('The game was updated. Your last fight no longer counts', '游戏已更新，上一场战斗无法计入') : word('Your last fight could not be counted anymore', '上一场战斗已失效，无法计入')); // REWARD
    } else if (denied(a), a.creature) { // caught in a fight, before that became something else
      if (parts.wild?.list.has(a.wild)) parts.wild.take(a.wild);
      ui.say(t('say.friend', { n: hud.name(a.creature) }), { icon: 'heart', ms: 4200 });
    } else reward(a, { late: true }); // REWARD
  }
  // What an animal leaves behind: for making lanterns, never the animal itself.
  const materials = a => Object.entries(a?.got?.stones || {}).filter(([k, n]) => MATERIALS[k] && n > 0).map(([id, n]) => ({ id, n, name: t.of(MATERIALS[id].name), color: MATERIALS[id].color }));
  // REWARD: everything a win was worth goes to one small card (view_win.js), from the answer of the service alone. -> was there anything?
  function reward(a, more = {}, before = null) {
    const r = readReward(a, before); if (r) keepFinds(context.save?.who, r); /* FINDS */ if (r) hud.card.show({ ...r, ...more, materials: materials(a) });
    return !!r;
  }
  // FINDS: what the service has given lies beside the one that left it (view_drop.js). fell: where they lay, by id. Too far away by now: only the card tells.
  function lay(a, fell) {
    const e = fell.get(a?.fallen?.[0]?.id) || fell.values().next().value, list = inOrder(readReward(a)?.gained || []).slice(0, 3); if (!e || !list.length || distance(p, e) > FAR) return;
    const at = places({ floor, visible, p, e, n: list.length, r: e.r });
    at.forEach((q, i) => view.drop(q.x, q.y, q.z, ITEMS[list[i].id], { double: list[i].dust > 0 }));
  }
  const lying = () => new Map(F.enemies.filter(e => e.hp <= 0 && e.id !== 'echo').map(e => [e.id, { x: e.x, y: e.y, z: e.z, r: Math.min(2.5, models.get(e.id)?.r || .5) }]));
  function unpaid(text) { if (!hud.card.fail(text)) ui.say(text, { icon: 'paw', ms: 4200 }); } // in the middle of the next fight: one line
  const beat = (a, at = store.now()) => { if (a?.won && a.giant) wonAt(a.giant, at); }; // GIANT: a win that counted: it stays away, also after opening the page again
  function older() { for (const o of store.late?.() || []) { beat(o.answer, o.args?.open?.at); if (!disposed) tell(o); } }
  // You walk on; what the service says comes when it comes.
  function settleLater(answer) {
    owed = true;
    answer.then(a => { beat(a); if (disposed) return; if (a.how === 'old') line.renew(); tell({ answer: a }); }, e => { if (disposed || e?.code === 'kept') return; if (e?.code === 'old') line.renew(); tell({ code: e?.code || 'refused' }); });
  }
  const blocked = () => pause.open || watch_.on || !available() || active || !!rise?.on || finale.on /* a giant does not rise behind the film of a friend */;
  const angry = () => { for (const o of parts.wild?.list.values() || []) if (o.anger) return true; return false; }; // GROW
  const fighting = () => active ? F : null; // not a swing in the air and not the moment after the last blow
  // BAG: your things, your skills and the settings are pages of the book. In a fight only a small sheet lies over the field.
  const menu = (tab, id) => {
    if (F?.wait || finale.on /* no sheet behind a film: Escape skips it */) return; // WICKS
    if (active) { if (tab === 'settings') { input.surface('modal'); controller.reset(); pause.show(); } return; }
    if (available()) { controller.reset(); context.openBook?.(tab === 'settings' ? 'set' : tab, id); }
  };
  const back = () => {
    if (pause.open) { pause.hide(); input.surface(null); controller.reset(); return; }
    if (active && F && !ending) menu('settings');
  };
  const yard = createYards({ land, C, w, floor, settings }); // CAMP: echo/camp/yards.js. HANDS: the straw figures
  const toYard = () => { const q = yard.stand(); set(q.x, q.y, q.z, q.yaw); }; // HANDS: from the page of a spell
  const pause = createPause({ root, t, settings, back, leave: () => { back(); own = F; controller.escape(); } }); // BAG
  // SCREEN: a reason to go on after a win: who is awake close by.
  const nearest = () => { let b = null, d = 45; for (const o of parts.wild?.list.values() || []) { if (!o.B || !o.here || o.bye || o.out || o.gift || o.inCombat || Math.abs(foot(o) - p.y) > 8 || o.wild.level > hero().level + 4) continue; const q = distance(o.b, p); if (q < d) { d = q; b = o; } } return b && { name: hud.name({ species: b.wild.species, stage: b.wild.stage }), level: b.wild.level }; };
  const hud = createHud({ ...context, settings, word, menu, back, start, near: nearest, shared: e => parts.friends?.pack?.bar(e) || parts.friends?.along?.bar(e) });
  const grow = createGrowBar({ root, plate: root.querySelector('.rt-player strong'), word, settings, hero, name: () => context.name || t('who.' + context.save.look.who) }); // GROW
  const padMenu = createPadMenu({ root, open: () => menu('gear'), free: () => !blocked() }); // SCREEN: a controller in the menus
  const controller = createController({ root, input, cam, settings, skills: () => options.stats.skills, fight: fighting, available, menu, start, roll, back, pick: (x, y) => hud.pick(x, y), paused: () => pause.open });
  const challenge = () => {
    if (!bosses || land !== 'isles' || blocked() || !p.ground || cooldown > 0) return null;
    const x = 54, z = -20, y = floor(x, z, 2.4);
    if (Math.hypot(p.x - x, p.z - z) > 10 || Math.abs(y - p.y) > 2.5) return null;
    const iron = hero().quest === 1;
    return { x, z, y, id: iron ? 'sovereign' : 'raijin', name: iron ? word('Iron Sovereign', '钢铁君主') : word('Raijin · Primal Storm', '雷神 · 远古风暴') };
  };
  function nearby() {
    if (blocked() || !p.ground || p.rail || p.vine || parts.resto?.inside > 0.5 || cooldown > 0) return null;
    const boss = challenge(); if (boss) return { boss };
    let pick, best = Infinity;
    for (const o of parts.wild?.list.values() || []) {
      if (!free(o) || lets(o) || Math.abs(foot(o) - p.y) > 2.5 || !arrive.up(o, parts.wild.list.values(), store.now() / 1000) /* CASTLE */) continue;
      const d = distance(p, o.b), a = Math.abs(turn(locate(p, o.b) - cam.yaw));
      if (d > 8 || a > 1.24 && d > 2.5 || !visible(p, o.b)) continue;
      const score = rank({ d, a, within: d <= reach(o), chosen: training === o.wild.id, tale: o.wild.tale }); // who_first.js
      if (score < best) { best = score; pick = o; }
    }
    return pick;
  }
  // ------------------------------------------------ the open world: a blow begins it, or a red one does. No button, no wait, no other picture.
  const free = o => o.B && !o.out && !o.bye && !o.gift && o.here && !o.inCombat && !(o.held && !o.anger && !o.alarm?.till) && o.fade >= .45 && !(o.come > 0) && !strayed(o);
  const wilds = () => parts.wild, team = () => (store.state.team?.walk || []).map(id => store.state.creatures?.find(c => c.id === id)).filter(Boolean);
  const strength = () => JSON.stringify([options.stats, team().map(c => [c.id, c.level])]);
  const tickets = createTickets({ store, land, map: C.seed, me: () => power, old: () => line.renew(), often: ids => !!parts.resto?.changes?.(ids) && beside.beside(), over: id => watch_.over(id), told: (id, n = FALLS) => watch_.told(id, n) });
  const joint = createTogether({ friends: () => parts.friends }); // TOGETHER: who beats it beats it for everybody (won_together.js)
  const watch_ = createWatch({ root, zh, C, cam, me, friends: () => parts.friends, tickets, joint, spot: id => lair?.all.find(g => g.id === id)?.at, own: () => (active || rise?.on) && (open?.giant?.id || rise?.at?.id) || null, talk: (s, icon) => ui.say(s, { icon }), sound: () => audio.play?.('pick') }); // WATCH: who fell twice beside friends sees how they go on (watch.js)
  // The service did not find the win of a friend: what you did yourself is paid, and the animal stands there again
  function denied(a) { if (!a?.refused?.length) return; joint.refused(a.refused); for (const id of a.refused) { parts.wild?.again?.(id); parts.friends?.foes?.again?.(id); } if (!disposed) ui.say(word('That win did not arrive. The creature is still there', '这次胜利没有送达，它还在原地'), { icon: 'paw' }); }
  const beside = createAlongside({ p, wilds, friends: () => parts.friends, tickets, now: () => store.now(), floor }); // TOGETHER: along.js
  const cry = (o, kind) => parts.wild?.sound?.(o, kind, 1);
  const lets = o => !!parts.resto?.lets?.(o.wild); // STORY FORM: the guards of the Horned Gate, while you carry the key or walk with her: they do not come, and your weapon does not point at them
  const aggro = createAggro({ C, p, wilds, hero, sees: visible, lets, say(o, kind) { cry(o, kind); if (kind === 'notice') moods.tell(o); } });
  const whole = createWhole({ p, wilds, floor, visible }); // WHOLE
  const packs = createPackSigns({ C, w, root }); // PACKS
  const moods = createMoods({ root, w, word, name: q => hud.name(q) });
  // GIANT: the five of the dark mountain, in their own lair (lair.js)
  const lair = C.guards?.some(g => g.giant) && land !== 'isles' ? createLair({ C, p, land: () => parts.resto?.lair, tickets, hero, sees: visible, reach: () => DRAW[options.stats.family] || WEAPON, out: id => watch_.must(id), friend: (r, id) => parts.friends?.foes?.hit?.(p, r, 'giant')?.q.id === id, clock: () => store.now(), enters, stands: g => parts.resto?.stands?.(g.id, g.team[0][1]) ?? g.team[0][1] }) : null; // STORY FORM
  // The weapon button is only there with something to fight around you (armed.js).
  const racing = () => !!parts.resto?.race?.along; // the race to the castle with a friend (echo/race_mates.js): the big button jumps, and nobody attacks you
  const armed = createArmed({ p, list: () => racing() ? [] : parts.wild?.list.values() || [], free: o => free(o) && !lets(o), hot: o => wants(o, aggro.mood(o)), straw: d => racing() ? null : yard?.near(p, d), giant: () => { if (racing()) return null; const n = lair?.near(); return n ? { d: n.d, tame: lair.bowed(n.g), hot: lair.mood(n.g.id) === 'red' } : beside.near(); }, grounds: C.demon ? [...C.demon.YARDS, ...C.demon.COURTS] : [] });
  let power = strength(), open = null, loose = null, waitFor = 0, told = false, lastEnd = 0, was = { x: p.x, z: p.z }, looked = 0;
  // Nobody may attack you now: you do something else, or your hands are not on the game.
  const mayAttack = () => !blocked() && p.ground && !p.rail && !p.vine && !(p.dead > 0) && !document.hidden && idle() < AWAY && !peace() && !parts.rose?.calm && !racing() && settled();
  // Who fights along: real neighbours of the same home, awake, near it and in its sight. How many depends on how strong you are.
  const arrive = createArrive();
  function pack(first, now) {
    if (first.wild.herd > 1) { const t = tickets.get([first.wild.id], now); return t ? whole.ready(first, o => t.ids.includes(o.wild.id)) : [first]; } // WHOLE: who strikes one of a pack has them all, also who sleeps, is shy or is only just coming
    const most = first.wild.demon ? 8 : groupOf(options.stats.level, first.wild.area, land), l = [first]; // KEEP: demons come all together
    if (most > 1) for (const o of parts.wild.list.values()) {
      if (l.length >= most) break;
      if (o === first || o.home !== first.home || !free(o) || !first.wild.demon && (o.pose === 'sleep' || o.wild.temper === 'shy' || distance(o.b, first.b) > (BY_ID[o.wild.species]?.foe ? 13.5 : 9) /* THE HERD comes with everybody (profile_open.js: REACH.first) */ || Math.abs(foot(o) - foot(first)) > 1.5 || !visible(first.b, o.b))) continue;
      l.push(o);
    }
    return l;
  }
  // Where it stands; a bird that flies a round is counted from the ground under it (it was out of reach of every blow before).
  const foot = o => o.b.base ?? o.b.y;
  const spotOf = o => ({ id: o.wild.id, x: o.b.x, y: foot(o), z: o.b.z, yaw: o.b.yaw, species: o.wild.species });
  // The clock of the world runs on without a jump: the same moment, said in the time of the service.
  function moment(ticket) {
    const now = Math.floor(store.now()), w0 = Math.round(context.W.t * 1000) % 1440000, at = Math.round((now - w0) / 1440000) * 1440000 + w0, from = Math.max(ticket.at, lastEnd);
    return Math.abs(at - now) < 3000 && at >= from && at <= now ? at : Math.max(now, from);
  }
  function engage(first, mine, with_ = null) { // with_: beside a friend, where his animals stand (along.js)
    if (active || disposed || !p.ground || !free(first)) return false;
    let l = with_ ? with_.list : pack(first, store.now()); const now = store.now(), ids = l.map(o => o.wild.id);
    let ticket = tickets.get(ids, now); if (!ticket && l.length > 1) { l = [first]; ticket = tickets.get([first.wild.id], now); }
    if (!ticket) return false;
    settle(true);
    const startled = mine && aggro.own(first) !== 'red';
    for (const list of l.length > 1 ? [l, [first]] : [l]) {
      const animals = with_ ? with_.spots.slice(0, list.length) : list.map(spotOf), echo = list.length === 1 && (with_ ? with_.echo : second(animals[0]));
      for (const extra of echo ? [[echo], []] : [[]]) try {
        duel = beginOpen(store, { C, W: context.W, player: p, ticket, animals: [...animals, ...extra], startled: startled && !with_, at: moment(ticket), along: !!with_ || beside.beside() });
        l = list; break;
      } catch (e) { duel = null; if (e?.code === 'old') { tickets.used(ticket); line.renew(); return false; } }
      if (duel) break;
    }
    if (!duel) return false;
    tickets.used(ticket);
    const cp = p.last || (lair ? C.checkpoints[p.cp] : p);
    checkpoint = { x: cp.x, y: cp.y, z: cp.z, yaw: cp.yaw ?? p.yaw };
    active = true; ending = false; F = duel.F; next = null; intro = spin = 0; framing.clear(); quiet = mine ? 1 : 0; waitFor = 0;
    lastPitch = cam.pitch; previousShake = cam.shake; cam.near = null;
    open = { list: l, first, home: first.home.id, told: 0 }; encounter = { wild: first.wild, B: first.B };
    for (const o of l) { high.set(o.wild.id, Math.max(0, o.b.y - foot(o))); parts.wild.hold(o.wild.id); o.anger = o.alarm = null; o.inCombat = true; models.set(o.wild.id, o.B); o.B.lookAt(null).walk(0); o.b.off = true; }
    for (const o of parts.wild.list.values()) if (o.home === first.home && !o.inCombat && o.B && o.pose !== 'sleep' && distance(o.b, p) < 9) { o.anger = o.alarm = null; o.held = false; parts.wild.flee?.(o.wild.id, 9); } // who does not fight makes room
    const echo = F.enemies.find(e => e.id === 'echo'); if (echo) createBody(echo);
    for (const e of F.enemies) models.get(e.id).root.visible = true;
    p.slide = p.act = p.stun = p.buffer = 0;
    controller.reset(); if (mine) controller.strike(); hud.begin(F, encounter); root.classList.add('rt-live', 'rt-open'); live(true);
    return true;
  }
  // ENTRANCE: it rests until you come near or strike; then it rises and roars (entrance.js), and only after that the fight begins, with the blow you gave.
  const rise = lair && withDuelEntrance(createEntrance({ root, zh, C, camera: w.camera, cam, me, K: view.giants.K, audio, settings, voice: () => view.giants.voice || null }), { root, zh, C, camera: w.camera, cam, me, K: view.giants.K, audio, settings, court: () => parts.resto?.duel?.court }); /* DUEL */
  function enter(n, mine) {
    const g = n.g, ticket = lair.ticket(g); if (!rise || !enters(g.id) || parts.resto?.lair?.lent?.(g.id) /* TOGETHER: a friend fights it already, so it has risen: your blow is the first one of your part */) return rouse(n, mine); if (blocked() || disposed || !p.ground || !ticket) return false;
    settle(true); const land = parts.resto.lair, bowed = !!land.bowed?.(g.id), B = land.take(g.id); if (!B?.body) { land.back(g.id); return rouse(n, mine); }
    lair.begun(); controller.reset(); p.slide = p.act = p.buffer = 0; p.yaw = locate(p, g.at); cam.near = cam.view = null; asked = 0;
    rise.start({ g, B, level: ticket.setup.animals[0]?.level || g.team?.[0]?.[1], bowed, end: () => { if (disposed || active) return false; if (!(p.dead > 0) && rouse(n, mine)) return true; land.back(g.id); lair.rest(1); if (mine && !(p.dead > 0)) kept.press(n); return false; } }); return true;
  }
  let asked = 0; function rising_(dt) { // while it rises: its ticket stays fresh; you fall or the land is left: it lies down again
    const { id } = rise.at; if ((asked -= dt) < 0) { asked = .5; tickets.want(id, [id], store.now()); } if (p.dead > 0) { rise.stop(); parts.resto?.lair?.back(id); return; } if (!pause.open) rise.frame(dt);
  }
  // GIANT: it saw you, or your blow reached it. The body is the one that stood there; nothing is loaded and nobody waits.
  function rouse({ g }, mine) {
    if (active || disposed || !p.ground || watch_.must(g.id)) return false;
    const ticket = lair.ticket(g); if (!ticket) return false;
    settle(true);
    try { duel = beginOpen(store, { C, W: context.W, player: p, ticket, animals: [{ id: g.id, ...g.at }], startled: false, at: moment(ticket) }); }
    catch (e) { duel = null; if (e?.code === 'old') { tickets.used(ticket); line.renew(); } else lair.rest(1); return false; }
    tickets.used(ticket); lair.begun();
    { const q = g.back || g.stand; checkpoint = { x: q.x, y: q.y, z: q.z, yaw: q.yaw }; } // beaten: you stand in its lair again, and can go on at once
    active = true; ending = false; F = duel.F; next = null; intro = spin = 0; framing.clear(); quiet = mine ? 1 : 0; waitFor = 0;
    lastPitch = cam.pitch; previousShake = cam.shake; cam.near = null;
    const B = parts.resto.lair.take(g.id); B.lookAt(null).walk(0).fade(1); B.root.visible = true; if (B.what === 'bow') B.do('idle'); models.set(g.id, B);
    open = { list: [], home: null, giant: g }; encounter = { giant: g.id };
    p.slide = p.act = p.stun = p.buffer = 0;
    controller.reset(); if (mine) controller.strike(); hud.begin(F, encounter); root.classList.add('rt-live', 'rt-open'); live(true);
    return true;
  }
  let fallen = null; const shape = createShape(), thinner = dt => { const B = fallen, to = thinBody(shape.balls(B), w.camera.position, p); if (B.body && Math.abs(to - B.veil) > .01) B.fade(to < B.veil ? to : Math.min(to, B.veil + dt * 3)); }; // beaten, and the service still has to answer: the lens is never inside what lies there (giant_shape.js)
  // GIANT: it is over. Whoever has bowed or won stays where it is; the land takes its body back and shows what came of it.
  async function giantOver(result) {
    const B = result === 'lose' && joint.beside(duel, F), W = result === 'lose' ? watch_.fell(open.giant.id) : null, lost = W?.n < FALLS ? lineOf('once', zh) : t('lost'); // you fell, and friends still fight it: do they win, then so do you. WATCH: once more, and after that you watch
    const down_ = F /* WATCH */, mine = duel, g = open.giant, free = timeUp({ F, own: own === F, name: hud.name }) || gotAway({ F, own: own === F }) && awayLine(F), why = result === 'lose' && !free ? whyLost(F.enemies, F.stats?.level, word) : null, before = hero().level, answer = result === 'escape' || B ? null : mine.finish(null, W?.by); if (B) { const q = mine.finish(B, W?.by); settleLater(q); q.then(a => { if (a?.won && !disposed && !active) { lair.rest(8); parts.resto?.lair?.won(g.id, a); } }, () => {}); } else if (!answer) mine.keep?.(); else answer.then(a => beat(a), () => {}); // CARRY
    ending = true; controller.reset();
    const fell_ = F?.primary; if (result === 'win' && isDuel(fell_)) { await view.giants.last(wait); if (disposed || duel !== mine) return; } /* DUEL: it dies first, and you see it (one fresh press ends that); then what it was worth */
    if (result === 'win') { audio.play('finish', { vol: .7 }); pay(answer, hud.name(fell_), before); await wait(4300); } else if (result === 'lose') await wait(650);
    while (finale.on && !disposed) await wait(100); // FINALE: who lies on the ground sees the film of a friend to its end
    if (disposed || duel !== mine) return;
    if (result === 'lose') { ui.cloud(true, true); root.classList.add('rt-gone'); await wait(240); if (disposed || duel !== mine) return; }
    if (result === 'win' && !isDuel(fell_)) /* DUEL: its home takes the last scene over at once */ fallen = models.get(g.id) || null; const down = cam.pitch, before_ = lastPitch; leave(result); if (fallen) wonCam.begin(fallen, down, lens.yours ? null : before_); /* WON */ settle(true); lair.rest(result === 'win' ? 8 : 3); if (result === 'win') { lair.won(g.id); parts.resto.lair.fell?.(g.id); }
    if (result === 'lose') { parts.resto.lair.back(g.id); restore(); ui.cloud(false, true); } // SCREEN: the thumb that still walks goes on walking
    if (result === 'win') watch_.won(g.id); const out = !!W && watch_.begin(g.id, down_); // WATCH
    if (!answer) { if (!B) parts.resto.lair.back(g.id); if (free) ui.say(word(...free), { icon: 'paw' }); else if (B && !out) ui.say(lost, { icon: 'heart', ms: W ? 5200 : undefined }); return; }
    if (W && !out) ui.say(lost, { icon: 'heart', ms: 5200 }); const a = await Promise.race([answer, wait(20000).then(() => null)]) /* TOGETHER: the fight of a friend can be long on its way: then the card comes later */.catch(e => { if (result === 'lose' && e?.code !== 'kept') tell({ code: e?.code || 'refused' }); else if (e?.code === 'kept') owed = true; return null; });
    if (disposed) return;
    if (a?.how === 'old') line.renew();
    fallen = null; if (result === 'win') { if (!a?.won) lair.won(g.id, 60); /* as long as the land waits */ parts.resto.lair.won(g.id, a && a.won ? a : null); } else if (!W) ui.say(why || (a?.hint ? t.of(a.hint) : t('lost')), { icon: !why && a?.hint ? 'lantern' : 'heart', ms: why || a?.hint ? 6500 : undefined });
  }
  // HANDS: the straw figure begins and ends like any fight in the open, but nothing is asked of the service or written down.
  function exercise() {
    settle(true);
    duel = yard.begin({ W: context.W, player: p, stats: parts.camp?.stats?.(hero()) /* CAMP: the spells the drill master handed you */ || options.stats });
    active = true; ending = false; F = duel.F; mirror.yard(F); next = null; intro = spin = 0; framing.clear(); quiet = 1; waitFor = 0;
    lastPitch = cam.pitch; previousShake = cam.shake; cam.near = null;
    open = { list: [], home: null, practice: true }; encounter = { practice: duel };
    for (const e of F.enemies) models.set(e.id, yard.body(e.id));
    p.slide = p.act = p.stun = p.buffer = 0;
    controller.reset(); controller.strike(); hud.begin(F, encounter); root.classList.add('rt-live', 'rt-open'); live(true);
  }
  // Swinging where nobody stands, and the breath after the last blow: the same hero with nobody to hit, never recorded or sent.
  const nobody = () => ({ id: 'air', species: 'mosso', dummy: true, x: p.x + 9, y: p.y - 60, z: p.z, yaw: 0 });
  let rolled = 0; // the pause after a dodge in the open
  function roll() { if (rolled > 0 || blocked() || !p.ground || p.rail || p.vine) return; rolled = TIMING.dodgeCd; air(true); }
  function air(dodge = false) {
    if (F || disposed) { if (loose) loose[dodge ? 'dodge' : 'press'] = true; return; }
    const sight = (a, b) => !b.dummy && !a.dummy && visible(a, b);
    F = createCombat({ player: p, enemies: [nobody()], stats: options.stats, seed: 1, floor, visible: sight });
    loose = { press: !dodge, dodge, left: .1, home: null };
  }
  function drift() { // one step of that
    const g = F.enemies.find(e => e.dummy); g.x = p.x + 9; g.z = p.z; g.y = p.y - 60; g.hp = g.max; F.result = null;
    const go = !loose.dodge ? null : { move: Math.hypot(p.vx, p.vz) > 1 ? Math.atan2(p.vx, p.vz) : p.yaw }; // STRAIGHT: the way you run, and standing still the way you look; without `move` a dodge steps back (rt_hero.js evade)
    F.step({ attack: loose.press, dodge: loose.dodge, ...go, assist: 0 }); loose.press = loose.dodge = false; loose.left -= 1 / 60;
    for (const e of F.events) if (e.to !== g) events.push(e);
    const out = F.result; F.result = loose.how || null; // the farewell of the last one still plays (view_win.js)
    if (out || loose.left <= 0 && !F.hero.action && !F.hero.pending && !F.hero.dodge || !available() || p.dead > 0 || p.rail) settle(true);
  }
  // Everything of the last fight is put away: the fallen are gone, the borrowed bodies go back.
  function settle(now) {
    if (!loose || !now) return;
    // DEATHS: who is still dying finishes that by itself, also while you already fight the next one.
    if (loose.fallen) for (const id of loose.fallen) if (!view.keep(models.get(id), () => parts.wild?.fell(id))) parts.wild?.fell(id);
    for (const B of owned) if (B.put) B.put(); else if (!view.keep(B, () => beasts.free(B))) beasts.free(B);
    owned.clear(); models.clear(); prev.clear(); high.clear(); F = loose = null;
  }
  // Out of the fight at once: you run on in the same step.
  function leave(how) {
    if (!open.practice) duel.unused?.(); /* AGAIN */ const ticket = duel.hunt; mirror.after(F, how, open.practice); const down = F.enemies.filter(e => e.hp <= 0 && e.id !== 'echo').map(e => e.id); if (!open.practice) for (const id of down) parts.friends?.told?.(id, ticket); const stood = open.list.filter(o => !down.includes(o.wild.id));
    C.apart?.(false);
    for (const o of open.list) {
      const e = F.enemies.find(q => q.id === o.wild.id); if (o.b) o.b.off = false;
      if (!stood.includes(o)) continue;
      o.inCombat = false; o.held = false; if (o.b && valid(e?.y)) parts.wild.nav.put(o.b, e.x, e.y, e.z, e.yaw);
      o.B?.fade(1).glow(0).walk(0).lookAt(null); models.delete(o.wild.id); aggro.home(o);
    }
    if (open.giant) models.delete(open.giant.id); else if (open.practice) aggro.calm(REST.enter); else if (how === 'win') aggro.calm(REST.won); else if (how === 'lose') aggro.calm(REST.lost); else { aggro.calm(REST.fled, open.home); aggro.calm(REST.away); }
    F.enemies = F.enemies.filter(e => e.hp <= 0); F.enemies.push(createCombat({ player: p, enemies: [nobody()], floor, visible: () => false }).primary);
    F.warnings.length = F.fields.length = 0; F.target = null; F.locked = false;
    const sight = F.visible; F.visible = (a, b) => !a.dummy && !b.dummy && sight(a, b);
    if (!open.practice) lastEnd = Math.ceil(duel.open.at + F.frame * 1000 / 60);
    loose = { press: false, left: down.length || owned.size ? 1.5 : .05, fallen: down, how: how === 'win' ? 'win' : null };
    active = ending = false; scene.end(); held = null; duel = encounter = open = null; cooldown = 0;
    cam.view = null; if (!lens.yours && lastPitch != null) cam.pitch = lastPitch; /* CAMERA */ cam.shake = previousShake; film.give(cam); /* SPELLS-TWO */ aside(); /* COURIER */ if (duelLens.on) { duelLens.end(); cam.glide(.01); cam.follow(me, 0, { C, snap: 'soft' }); } /* DUEL */ cam.glide(.9);
    root.classList.remove('rt-live', 'rt-open', 'rt-gone'); hud.end(); controller.reset(); refresh(); live(false);
    return down;
  }
  // What it was worth, without a picture to close: a line at once, and a second one when the service has said what lay there.
  function pay(answer, names, before, lost = false) {
    const fell = lying(); // FINDS
    let slowly = setTimeout(() => { slowly = 0; owed = true; hud.card.quiet(); }, 2500); hud.card.wait(names, lost); // REWARD
    answer.then(a => {
      clearTimeout(slowly); if (disposed) return; hud.card.quiet();
      if (a.how === 'old') { line.renew(); return; }
      denied(a); reward(a, { names, lost }, before); lay(a, fell); // REWARD, FINDS
    }, e => {
      clearTimeout(slowly); if (disposed) return; hud.card.quiet();
      if (e?.code === 'kept') { owed = true; return; }
      if (e?.code === 'old') line.renew(); tell({ code: e?.code || 'refused' });
    });
  }
  async function over(result) {
    if (open.giant) return giantOver(result); // GIANT
    const mine = duel, before = hero().level, why = result === 'lose' ? whyLost(F.enemies, F.stats?.level, word) : null, names = F.enemies.filter(e => e.hp <= 0 && e.id !== 'echo').map(e => hud.name(e)).join(' + ');
    const B = result === 'lose' && joint.beside(mine, F); // you fell beside friends who still fight it: do they win, then so do you
    if (names) pay(mine.finish(B || null), names, before, result === 'lose'); else if (B) settleLater(mine.finish(B)); else mine.keep?.(); // nobody fell: then only your charges are news (CARRY)
    if (result !== 'lose') { const free = !names && (timeUp({ F, own: own === F, name: hud.name }) || gotAway({ F, own: own === F }) && awayLine(F)); if (result === 'win') audio.play('finish', { vol: .7 }); leave(result); if (free) ui.say(word(...free), { icon: 'paw' }); /* one of them fell: then the card speaks */ return; }
    ending = true; controller.reset(); await wait(650); if (disposed || duel !== mine) return;
    ui.cloud(true, true); root.classList.add('rt-gone'); await wait(240); if (disposed || duel !== mine) return;
    leave('lose'); settle(true); restore(); ui.cloud(false, true); /* SCREEN: no input.reset(), a thumb on the stick stays */ if (!names) ui.say(why || t('lost'), { icon: 'heart', ms: why ? 6500 : undefined }); // one of them fell: the card tells that, and one thing speaks at a time
  }
  // Broken off halfway (you fell off the edge, the page closes): who had fallen already still counts.
  function halfway() {
    struck(); if (F?.result === 'win' && !duel.waiting) { const mine = duel, g = open.giant; settleLater(mine.finish()); leave('win'); settle(true); if (g) { lair.rest(8); lair.won(g.id, 60); parts.resto?.lair?.won(g.id, null); } return; } // FINALE
    const sent = duel.broken?.(), g = open.giant; if (sent) settleLater(sent);
    leave('escape'); settle(true); if (g) { parts.resto?.lair?.back(g.id); lair.rest(3); } // GIANT
  }
  const reach = o => DRAW[options.stats.family] ? DRAW[options.stats.family] + (o.b.r || .4) + .9 : WEAPON + (o.b.r || .4) + 2.4; // REACH: with a sword the first blow brings you there (rt_reach.js)
  const blow = () => (DRAW[options.stats.family] ? DRAW[options.stats.family] + .9 : WEAPON + 2.4); // the same for what a friend fights
  // TOGETHER: your own part of a friend's fight begins at once, with a blow (mine) or with the small sign. ask: only whether it could
  let coming = 0;
  function along(ask, hit = beside.hit(8.5), mine = false) {
    if (active || disposed || !hit || blocked() || !p.ground || p.rail || p.vine || cooldown > 0) return false; if (ask) return true;
    const go = () => { if (!settled() || !tickets.get([hit.q.f.id === 'echo' ? beside.ids(hit)[0] : hit.q.id], store.now())) return false; const w = beside.ready(hit); return !!w && engage(w.list[0], mine, w); };
    if (go()) return true; if (mine) air(); if (coming || store.offline) { if (store.offline) ui.say(word('No connection for a moment', '暂时没有网络'), { icon: 'offline' }); return false; }
    const id = coming = performance.now(), ids = beside.ids(hit).slice(0, 1); beside.ask(); // the ticket is still on its way: it begins with that same blow
    tickets.soon(ids, 2500).then(got => { if (coming !== id) return; coming = 0; if (got && !disposed && !active && !blocked() && p.ground && !hit.S.over && Math.hypot(hit.q.E.x - p.x, hit.q.E.z - p.z) < 10) go(); }); return false;
  }
  const lost = () => ui.say(word('No connection for a moment', '暂时没有网络'), { icon: 'offline' }), soon = () => { if (!told) { told = true; ui.say(word('The world is just coming in. Your fight starts soon', '世界正在载入，战斗马上开始'), { icon: 'paw', ms: 2600 }); } };
  // SEEN: who is near you is drawn before the scenery, and a fight waits for the one it begins with (seen_first.js)
  const seen = createSeen({ look: w.look }), giant = () => parts.resto?.lair?.body(lair?.near(true)?.g.id), close = () => { const l = [...parts.wild?.list.values() || []].filter(o => o.B && o.b && distance(p, o.b) < 16).sort((a, b) => distance(p, a.b) - distance(p, b.b)).map(o => o.B), g = giant(); return g ? [g, ...l] : l; };
  const big_ = () => settled() && seen.shown(giant());
  // GIANT: a blow that came too early for the world or for the ticket begins the fight a moment later (kept_blow.js)
  const kept = lair && createKept({ near: () => lair.near(true), reach: lair.span, free: () => !blocked() && !(p.dead > 0) && !lair.turns(lair.near(true)?.g.id), ready: big_, ticket: g => p.ground && lair.ticket(g), begin: n => enter(n, true), early: soon, none: id => { if (tickets.why(id) === 'old') line.renew(); else lost(); },
    sign: id => { if (!enters(id) && parts.resto?.lair?.body(id)) parts.resto.lair.notice(id); }, calm: id => { if (!active) parts.resto?.lair?.calm(id); } });
  function start() {
    if (blocked() || cooldown > 0) return;
    if (yard?.near(p, DRAW[options.stats.family] || WEAPON) && p.ground) { exercise(); return; } // HANDS
    const big = lair?.hand(), own = nearby(), his = !big && beside.hit(blow()), mate = his && !(own?.wild && distance(p, own.b) <= reach(own) && distance(p, own.b) < his.d - 1.2) && his; if (mate) { along(false, mate, true); return; } // TOGETHER: a friend fights here, and so do you; only one of your own that is clearly nearer goes first
    if (big) { if (big_() && lair.ticket(big.g)) { if (!enter(big, true)) air(); } else { air(); if (store.offline) lost(); else kept.press(big); } return; } // GIANT
    if (!own && lair?.sleeper()) { air(); refused({ code: 'asleep' }); return; } // your sword is lit before it, so the blow gets an answer
    const n = nearby();
    if (n?.boss) { hunt({ boss: n.boss }); return; }
    if (!n?.wild || distance(p, n.b) > reach(n)) { air(); return; }
    if (settled() && seen.shown(n.B) && engage(n, true)) return;
    air(); surprise(n);
  }
  // The blow has landed, but the ticket is still on its way: it jumps up, and when the ticket comes in time the fight begins with that same blow.
  function surprise(o) {
    if (waitFor) return;
    o.B.do?.('hop'); cry(o, 'notice'); parts.wild.hold(o.wild.id); const mine = waitFor = performance.now(), ids = [o, ...whole.mates(o)].map(q => q.wild.id); /* WHOLE: all of them, or it begins with this one alone */
    // Just after loading the last pictures still come in: the blow is kept and begins the fight as soon as they are there, and a line says why it waits.
    if (!settled() || !seen.shown(o.B)) soon();
    const full = async () => { while ((!settled() || !seen.shown(o.B)) && !disposed && waitFor === mine && performance.now() - mine < 9000) await wait(80); };
    if (!store.offline) tickets.want(o.home.id, ids, store.now());
    (store.offline ? Promise.resolve(null) : full().then(() => tickets.soon([o.wild.id], 2500) /* as long as along(): an answer after 1.6 s is slow, not "no connection" */)).then(got => {
      if (disposed) return;
      if (waitFor !== mine) { if (!o.inCombat && !o.anger) o.held = false; return; } // another fight began meanwhile: this one is let go, or it stood still for ever and no blow counted
      waitFor = 0;
      if (got && !blocked() && p.ground && free({ ...o, held: false }) && distance(p, o.b) < reach(o) + 4) { o.held = false; if (engage(o, true)) return; }
      const his = o.lent && !blocked() && beside.hit(8.5); if (his) { along(false, his, true); return; } // AGAIN: meanwhile a friend fights it: your blow counts there
      if (o.B && !o.inCombat) { o.held = false; parts.wild.flee?.(o.wild.id, 6); }
      if (!got && tickets.why(o.home.id) === 'old') line.renew(); // there is a line, but this page is too old for it: say that, with the way out
      else if (!got) ui.say(word('No connection for a moment', '暂时没有网络'), { icon: 'offline' });
    });
  }
  // Ten times a second: who lives near, and is there a ticket for them? Then the pictures and the sounds of a fight are made ready too.
  function ahead() {
    if (blocked() || store.offline || !store.state.started) return;
    if (parts.friends) { power = strength(); if (beside.ask()) return; } // TOGETHER: what a friend fights here goes first
    let first = null, best = 16;
    for (const o of parts.wild?.list.values() || []) { if (!o.B || o.bye || o.inCombat || o.out || o.gift || !o.here || Math.abs(foot(o) - p.y) > 5) continue; const d = distance(o.b, p) + Math.max(0, Math.abs(foot(o) - p.y) - 1.5) * 3; if (d < best) { best = d; first = o; } }
    if (!first) return;
    power = strength();
    const l = [first]; for (const o of parts.wild.list.values()) if (o !== first && o.home === first.home && o.here && !o.bye && !o.inCombat && l.length < (first.wild.demon ? 8 : 5)) l.push(o);
    tickets.want(first.home.id, l.map(o => o.wild.id), store.now());
    if (settled()) warm(first); // the ticket is only a few words; the pictures wait until the world is there
  }
  // TOGETHER: a friend fights this giant, and you may join (echo/mates_pack.js): your own ticket, your own part.
  const joining = () => { if (active || disposed || !lair || !p.ground || blocked() || !settled()) return null; { const id = lair.about(); if (watch_.sign(id)) return { g: lair.all.find(g => g.id === id), watch: true }; } const n = lair.near(true); return n && n.d < 15 && !lair.turns(n.g.id) && !parts.resto?.lair?.body(n.g.id) && lair.ticket(n.g) ? n : null; };
  const join = () => { const n = !blocked() && joining(); return n?.watch ? watch_.begin(n.g.id) : n ? rouse(n, false) : false; };
  const warmed = new Set(); let spare = null;
  function warm(o) {
    const kind = o.wild.species;
    if (!warmed.has(kind)) { warmed.add(kind); view.warm(kind); return; }
    if (spare?.species === kind || o.temper?.bold < 0 || distance(p, o.b) > 12 || !beasts.ready(kind)) return; // one thing at a time
    if (spare) beasts.free(spare.B);
    const B = beasts.make(kind, 0); B.fade(0); B.root.visible = false; w.scene.add(B.root); spare = { species: kind, B }; // the body of its Echo, unseen, so its paint is ready
  }
  function look(dt) {
    if (Math.hypot(p.x - was.x, p.z - was.z) > 6) { aggro.calm(REST.enter); if (loose) settle(true); } // you were put somewhere else
    was.x = p.x; was.z = p.z;
    if ((looked -= dt) <= 0) { looked = .1; if (lair && !active) power = strength(); /* not in every picture: only a ticket asks for it */ seen.step(active ? open?.list?.map(o => o.B).filter(Boolean) || [] : close()); ahead(); }
    if (lair) { if (!active && !rise.on) { const n = lair.near(true); if (n && enters(n.g.id)) { view.giants.ready(n.g.id); rise.near(n.g.id); } else if (n?.g.id === 'sivarre') view.giants.ready('sivarre'); /* DUEL: your mirror image has its paint before the first blow */ } if (kept.step()) return; const g = lair.update(dt, mayAttack() && seen.shown(giant()), active); if (g && !blocked()) { enter(g, false); return; } } // GIANT
    const o = aggro.update(dt, mayAttack(), q => !!tickets.get([q.wild.id], store.now()) && arrive.up(q, parts.wild.list.values(), store.now() / 1000) /* CASTLE: the whole yard */ && seen.shown(q.B));
    if (o && !blocked() && !engage(o, false) && tickets.get([o.wild.id], store.now())) { aggro.home(o); aggro.calm(REST.fled, o.home.id); } // no fight can stand here (you are on the deck of the boat, or on a visitor's table): it does not stay and stare at you, it goes home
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
    if (e.species === 'skitter') { const B = createSmall(w.look, w.scene); B.root.userData.first = 2; owned.add(B); models.set(e.id, B); return B; } // THE EMPRESS: her small ones
    const id = BY_ID[e.species] ? e.species : 'inkra', stage = e.demon ? 1 : e.stage || e.id === 'echo' && BY_ID[id].wild || 0 /* its Echo is as grown as it is itself, never its young */, mine = !stage && !e.boss && spare?.species === id && spare, B = mine ? spare.B : beasts.make(id, stage);
    if (mine) { spare = null; B.root.visible = true; }
    owned.add(B); models.set(e.id, B); B.root.userData.first ||= 2; /* QUIET: who joins a fight that is going on is no scenery: it is drawn at once */ w.scene.add(B.root);
    if (e.boss === 'raijin') B.scale(1.75);
    if (e.demon) { if (e.role === 'elite') B.scale(1.35); B.root.visible = true; } // WICKS
    if (e.id === 'echo') B.scale(.84).glow(.35);
    return B;
  }
  function second(q) {
    if (BY_ID[q.species]?.foe) return; // THE HERD: it brings its own neighbours, never an Echo
    const yaw = locate(p, q);
    for (const da of [2.26, -2.26, 1.32, -1.32]) {
      const x = q.x + Math.sin(yaw + da) * 2.7, z = q.z + Math.cos(yaw + da) * 2.7, y = floor(x, z, q.y);
      if (valid(y) && Math.abs(y - q.y) < .7 && visible(q, { x, y, z })) return { x, y, z, yaw: q.yaw, id: 'echo', species: q.species };
    }
  }
  async function meet(n) {
    if (active || disposed) return null;
    settle(true); aggro.clear();
    active = true; encounter = n; lastPitch = cam.pitch; previousShake = cam.shake; cam.near = null;
    const q = n.wild, visitor = q && parts.wild.list.get(q.id), boss = n.boss?.id || n.giant;
    const point = visitor?.b || n.boss || n;
    if (boss === 'ashyoke') beasts.load('mooguard').catch(() => {}); // HIS HERD: their bodies are there before he calls them
    const primary = { id: q?.id || boss, x: point.x, y: point.y, z: point.z, yaw: locate(point, p), species: q?.species || n.giant || 'inkra', stage: q?.stage || (boss ? 1 : 0), boss };
    if (visitor) { parts.wild.hold(q.id); visitor.inCombat = true; }
    if (n.B) models.set(primary.id, n.B);
    const enemies = [primary], extra = q && second(primary);
    if (extra) enemies.push(extra);
    const cp = p.last || (lair ? C.checkpoints[p.cp] : p);
    checkpoint = { x: cp.x, y: cp.y, z: cp.z, yaw: cp.yaw ?? p.yaw };
    let result, slowly;
    try {
      if (!n.B) await beasts.load(primary.species);
      if (disposed) return;
      slowly = setTimeout(() => line.busy(true), 1200);
      duel = await beginCombat(store, { W: context.W, player: p, enemies, land, C });
      clearTimeout(slowly); line.busy(false);
      if (disposed) { duel.retreat().catch(() => {}); return; }
      // A downloaded model can still be masked while its shader compiles.
      // Queue taps but hold the fight clock until both actors have appeared.
      preparing = true; began = performance.now(); previousPriority = n.B?.root.userData.first;
      F = duel.F; next = null; intro = spin = 0; framing.clear(); ending = false; quiet = lone = 0;
      for (const e of F.enemies) {
        const B = models.get(e.id) || createBody(e); B.root.userData.first = 2; B.root.visible = true; B.lookAt(null).walk(0).fade(1); B.do('idle');
      }
      input.reset(); controller.reset(); hud.begin(F, n); root.classList.add('rt-live');
      p.slide = p.act = p.stun = p.buffer = 0;
      result = await new Promise(ok => { resolve = ok; });
      return result;
    } catch (e) {
      // The page is older than the service: say so, with a way out. The animal stays unharmed.
      if (disposed || e?.code !== 'old') throw e;
      line.renew(); result = { how: 'left' };
      return result;
    } finally {
      C.apart?.(false); clearTimeout(slowly); line.busy(false); if (F) mirror.after(F, F.result);
      // Not awaited: without a line it waits in the queue behind the fight itself, and you walk on.
      if (duel && !result?.won && result?.how !== 'lost') duel.retreat().catch(() => {});
      if (n.B && F) n.B.root.userData.first = previousPriority;
      preparing = false;
      if (visitor) {
        visitor.inCombat = false; parts.wild.hold(q.id, false);
        // A charge can end metres from the nest: it goes on from where it really stands.
        const e = F?.primary;
        if (visitor.b && valid(e?.y)) parts.wild.nav.put(visitor.b, e.x, e.y, e.z, e.yaw);
        if (result?.won && !view.keep(n.B, () => parts.wild.fell(q.id))) parts.wild.fell(q.id); // this one does not come back (DEATHS: once it has gone)
      }
      if (!disposed && n.B) {
        n.B.fade(1).glow(0).walk(0).lookAt(null);
        if (n.giant) n.B.place(n.x, n.y, n.z, n.yaw);
      }
      for (const B of owned) if (B.put) B.put(); else if (!view.keep(B, () => beasts.free(B))) beasts.free(B); // DEATHS
      owned.clear(); models.clear(); prev.clear(); events.length = 0;
      F = duel = encounter = resolve = null; ending = active = false; cooldown = .9; training = null;
      if (!disposed) {
        cam.view = null; cam.pitch = lastPitch; cam.shake = previousShake; cam.glide(.55);
        root.classList.remove('rt-live', 'rt-gone'); hud.end(); if (pause.open) back(); input.reset(); controller.reset(); refresh();
      }
    }
  }
  // WICKS: one hall. Nobody is asked first and nobody stands there yet: they come up out of the floor. -> { how: 'won' | 'lost' | 'left', F, duel }
  async function swarm({ setup, hunt, kinds = [] }) {
    if (active || disposed) return null;
    settle(true); await Promise.all(kinds.map(id => beasts.load(id))); if (disposed) return null;
    active = true; encounter = { horde: true }; lastPitch = cam.pitch; previousShake = cam.shake; cam.near = null; checkpoint = { ...setup.start };
    try {
      duel = beginHall(store, { C, W: context.W, player: p, setup, hunt });
      F = duel.F; next = null; intro = spin = 0; framing.clear(); ending = false; quiet = lone = 0; options.stats = F.stats;
      input.reset(); controller.reset(); hud.begin(F, encounter); root.classList.add('rt-live', 'rt-horde'); p.slide = p.act = p.stun = p.buffer = 0; live(true);
      return await new Promise(ok => { resolve = ok; });
    } finally {
      for (const B of owned) if (!view.keep(B, () => beasts.free(B))) beasts.free(B);
      owned.clear(); models.clear(); prev.clear(); events.length = 0; F = duel = encounter = resolve = null; ending = active = false; cooldown = .4;
      if (!disposed) { cam.view = null; cam.pitch = lastPitch; cam.shake = previousShake; cam.glide(.55); root.classList.remove('rt-live', 'rt-gone', 'rt-horde'); hud.end(); if (pause.open) back(); controller.reset(); refresh(); live(false); }
    }
  }
  // The fallen are gone from the list after a second: their bodies finish the fall by themselves and go back.
  function sweepFallen() {
    for (const [id, B] of models) if (!F.enemies.some(e => e.id === id)) { models.delete(id); prev.delete(id); owned.delete(B); if (!view.keep(B, () => beasts.free(B))) beasts.free(B); }
  }
  function restore() {
    const v = checkpoint, c = v && valid(floor(v.x, v.z, v.y)) ? v : C.start;
    Object.assign(p, { dead: 0, safe: 2, stun: 0, dive: 0, slide: 0, rail: false, vine: null, glide: false, jumps: 0, buffer: 0 });
    set(c.x, c.y, c.z, c.yaw ?? Math.PI);
  }
  async function finish(result) {
    ending = true; controller.reset(); input.reset();
    if (F.horde?.ticket) { const got = { how: result === 'win' ? 'won' : result === 'lose' ? 'lost' : 'left', F, duel }; if (result === 'lose') await wait(900); return resolve?.(got); } // WICKS
    if (result === 'escape') {
      if (F.frame >= stepsOf(F)) ui.say(word('The creature goes on its way. Try again in a bit', '它悠闲地走开了，待会儿再试试吧'), { icon: 'paw' });
      return resolve({ how: 'left' });
    }
    const lost = result === 'lose', battle = F, mine = hero().level;
    try {
      const B = lost && joint.beside(duel, F) || null /* TOGETHER: friends still fight it */, answer = duel.finish(B), a = await Promise.race([answer, wait(lost ? 1500 : 5000).then(() => null)]);
      if (disposed || battle !== F) return;
      if (!a && (!lost || B)) settleLater(answer); // a lost fight has nothing to wait for
      if (a?.how === 'old') throw Object.assign(new Error('old'), { code: 'old' }); // begun before an update: closed, nothing lost (main.js says so)
      const item = ITEMS[a?.loot]; if (!lost && a) lay(a, lying()); // FINDS
      await wait(lost ? 650 : item?.rarity >= 4 ? 1600 : 1200);
      if (disposed || battle !== F) return;
      if (lost) {
        ui.cloud(true, true); root.classList.add('rt-gone'); await wait(240); // no bars and buttons on the white
        if (disposed || battle !== F) return;
        restore(); ui.cloud(false, true); ui.say(t('lost'), { icon: 'heart' });
      } else {
        audio.play('finish');
        if (a) reward(a, { names: hud.name(F.primary) }, mine); // REWARD
      }
      resolve({ ...a, won: !lost, how: lost ? 'lost' : 'won' });
    } catch (e) {
      if (battle !== F || disposed) return;
      if (lost) restore();
      else if (e?.code === 'kept') { owed = true; return resolve({ won: true, how: 'won' }); } // the service stumbled over it: kept, tried again later
      else if (e?.code === 'old') line.renew();
      else tell(e);
      resolve({ how: 'left' });
    }
  }
  const direction = {}; let dry = -1e9;
  function move(r, I) {
    I.runScale = 1; I.slide = I.jump = false; I.x = I.z = 0;
    if (!F || ending) return;
    next = controller.read();
    if (F.primary?.tide) dry = performance.now(); // SKERROK: who waits on a dry rock for the wave to pass is there
    if (F.frame < 2) dry = performance.now() + 5000; // who watched a giant come in had both hands still for as long: ten seconds from the first blow on
    if (open && idle() > IDLE && !controller.holding && performance.now() - dry > 5000) next.escape = true; // nobody is holding the phone: they go home, nothing lost
    heading(cam.now?.yaw ?? cam.yaw, r.x, r.z, direction);
    const scale = Math.max(1, Math.hypot(direction.x, direction.z));
    next.x = direction.x / scale; next.z = direction.z / scale;
    next.up = !!(r.jump || next.jump);
    if (!open?.practice && !finale.on) joint.look(duel, F); /* TOGETHER */ duel.prepare(next, I);
  }
  function step() {
    if (loose && F) { drift(); return; }
    if (!F || ending || !next) return;
    if (p.dead > 0 && open) { ui.say(word('You fell off the edge. The creature is still there', '你掉下去了，它还在原地'), { icon: 'paw' }); halfway(); return; }
    if (p.dead > 0) { ui.say(word('You fell off the edge. The creature is still there', '你掉下去了，它还在原地'), { icon: 'paw' }); resolve({ how: 'left' }); return; }
    for (const e of F.enemies) {
      let a = prev.get(e.id); if (!a) prev.set(e.id, a = {});
      a.x = e.x; a.y = e.y; a.z = e.z; a.yaw = e.yaw; a.lift = e.lift || 0;
    }
    duel.step(); next = null; const last = F.finale && F.events.find(e => e.type === 'finale'); // FINALE: a great spell ends it. Its long film in place of the short one; the next step lets the giant fall
    const fallXP = e => { const w = open.list.find(o => o.wild.id === e.id)?.wild; return w?.demon ? worthOf({ level: e.level, mine: Math.min(F.stats.level, store.state.hero?.level || 1), share: w.pay }) : fallenXP({ level: e.level, mine: F.stats.level, many: Math.max(open.list.length, w?.herd || 1), leads: w?.herd ? !!w.chief : e.leads }); }; // as the service pays it (rules/hunt.js)
    for (const event of F.events) {
      if (last && (event.type === 'spell' || event === last)) { if (event === last) epic(event); continue; }
      if (event.type === 'death' && open && !open.giant) { const k = parts.friends?.along?.key(event.to); if (k) parts.friends.foes.fell(k); } /* TOGETHER: beaten for everybody: the picture of a friend's fight with it does not stand there any more */ events.push(event); if (active && worth(event) && !FILM[event.skill] /* SPELLS-TWO: these have their front view in the spell itself */) scene.begin(event.skill, event.skill === 55 ? door(F, event.yaw) : null, F.stats.who);
      if (event.type === 'perfect' || event.type === 'hurt') input.tick(event.normal || event.plain ? 6 : 18); if (event.type === 'knock') { input.tick(event.great ? 70 : 45); wrath(root, event, settings.reduced); } // STRIKES: normal, of an animal; plain, of a demon. WRATH
      if (open && event.type === 'death' && event.to?.id !== 'echo' && F.pack && !F.result) hud.notice(hud.name(event.to) + '  ·  +' + fallXP(event.to) + ' XP');
      if (event.type === 'caught' && !event.guest) hud.notice(word('Dodge to break free!', '闪避，挣脱出来！'), 1500, 1); // THE EMPRESS
      if (event.type === 'anvilcall') hud.notice(word('His hide turns to stone: beat the three cows first', '他的皮硬如岩石：先打倒三头牛'), 3200, 1500); // HIS HERD
      if (event.type === 'splash' || event.type === 'heal' && !event.tick || event.type === 'reaction') parts.pack?.greet?.();
    }
    for (const event of F.events) { const s = active && claspSays(F, event); if (s) hud.notice(word(...s), 4200, 2600); } // CLASP
    const minute = minuteLeft(F); if (minute) hud.notice(word(...minute), 3600, 2400);
    if (F.frame === stepsOf(F) - LAST && !F.result && !open?.practice) hud.notice(word('Twenty more seconds, then the creature moves on', '还有二十秒，它就要走了'), 2600, 1800);
    if (F.result) { open ? over(F.result) : finish(F.result); return; }
    if (!open?.practice && (lone = apart(F, lone)) >= (F.dropped ? 20 * 60 : APART)) { lone = 0; ui.say(word('You fell too far down. The creature is still there', '你掉得太远了，它还在原地'), { icon: 'paw' }); own = F; open ? controller.escape() : resolve({ how: 'left' }); }
  }
  const framing = combatFraming(); const follow = { C, still: true, lookX: 0, lookY: 0 }, tallLens = giantLens(w.camera, cam), wonCam = createWonCam({ cam, C, me, lens: tallLens, view: framing, balls: B => shape.balls(B) }) /* WON */; // GIANT
  // The moment of an ultimate: no step is taken while it stands there (scene.js).
  const scene = createScene({ root, zh, memory: context.save, camera: w.camera, bodies: () => [...models.values()].map(B => B.root), giant: () => !!F?.enemies.some(e => e.boss && e.hp > 0), free: (a, b) => clear(C, a.x, a.y, a.z, b.x, b.y, b.z) });
  // FINALE (finale.js): the long film of a great spell that ends a giant, a boss or a lord. No step is taken while it is on, so nobody is hurt and the recording knows nothing of it.
  const you = context.you, finale = createFinale({ root, w, C, zh, audio, floor, cam, input, settings, beast: e => e && uncut(models.get(e.id)) || undefined });
  // Its film is still on its way (a great spell in the first moments of a fight, a slow line): the short front view stands there meanwhile, 1.5 s at most, and no step is taken. Then the film, or, if it is not there even now, the blow as always.
  let held = null; const letGo = () => { if (held) scene.end(); held = null; };
  function waits(dt) { if (!held || pause.open) return; held.left -= dt; const o = held.o; if (F !== held.F || !F?.finale) letGo(); else if (finale.ready(o.skill)) { held = null; epic(o); } else if (held.left <= 0 || !scene.on) letGo(); }
  function epic(o) { const { skill, to, late } = o; duel?.hold?.(); /* decided: safe on the phone before the first picture */ if (!finale.ready(skill)) { finale.load(skill); held = { o, F, left: o.full ? WAIT * 2 : WAIT }; scene.end(); film.give(cam); aside(); controller.reset(); scene.begin(skill, null, F.stats.who, held.left + .3); return false; } scene.end(); film.give(cam); aside(); controller.reset(); return finale.begin(skill, { me: you, p, e: to, yaw: Math.atan2(to.x - p.x, to.z - p.z), late, live: !!o.live, F, stats: options.stats, back: () => { cam.glide(.6); } }); }
  // A friend's great spell ends the giant that you fight too, or fought until a moment ago: you see his film, he is the one in it. Your own fight waits as long.
  let fought = null; async function watch(o) { // o: { skill, late, id, who, me, p, stats, foe, since }
    const at = performance.now(), mine = () => active && F && (!F.result || F.result === 'lose' && !root.classList.contains('rt-gone')) /* who lies there sees it with his own giant: giantOver() waits */ && F.enemies.find(e => e.boss && e.id === o.id && e.hp > 0) || null, near = () => fought?.id === o.id && performance.now() - fought.at < 90000 && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 45;
    if (finale.on || rise?.on /* you see a giant wake up yourself */ || pause.open || disposed || !mine() && !near()) return; if (!finale.ready(o.skill)) await finale.load(o.skill); for (let n = 0; n < 20 && !mine() && near() && o.foe && !o.foe.B; n++) await wait(50); /* how big it is on the screen is measured at the start */ const since = o.since + (performance.now() - at) / 1000, e = mine() || near() && o.foe?.e; if (!e || since > 5 || finale.on || rise?.on || pause.open || disposed) return;
    scene.end(); film.give(cam); aside(); controller.reset(); finale.begin(o.skill, { own: false, who: o.who, me: o.me, p: o.p, e, foeBody: mine() ? null : () => uncut(o.foe.B), yaw: Math.atan2(e.x - o.p.x, e.z - o.p.z), late: o.late, live: !!o.live, F: null, stats: o.stats, since, back: () => { cam.glide(.6); } });
  }
  // The page closes or you leave in the middle of it: the blow still lands, so the victory is yours.
  function struck() { if (!F?.finale || F.result || !duel) return; letGo(); finale.finish(); duel.step(); }
  // Your page goes out of the picture in the middle of it, and a phone may never bring it back: the blow lands now and the recording is kept at once (store.js). giantOver() gets the same answer.
  const parting = e => { if (e.type !== 'pagehide' && !root.ownerDocument.hidden || !active || !F?.finale || F.result || F.horde || F.finale.full && !F.finale.ends /* FULL: he lives on: nothing is won yet */) return; struck(); if (F.result === 'win') duel.finish()?.catch?.(() => {}); }, page = root.ownerDocument.defaultView;
  root.ownerDocument.addEventListener('visibilitychange', parting); page.addEventListener('pagehide', parting);
  // The films of your great spells come while the giant is near or rises, and at the latest with the first step of a fight with a boss: you can walk in with a full one.
  // FULL: and in every fight, and before one, as soon as all three are saved or nearly: then it plays against anybody (rt_full.js)
  function fetchWhole() { if (finale.on) return; const had = active && F ? null : cursor && saved(store).v; for (const id of options.stats.skills) if (classOf(id) === 'ultimate') { const n = active && F ? gemsNow(F, id) : had?.[id] || 0; if (n >= CHARGES - 1) finale.load(id); if (n >= CHARGES && active && F?.target?.hp > 0) finale.soon(id, F.target, !!F.hero.action?.skill); } }
  function fetchFilm() { fetchWhole(); if (finale.on || !(active ? F?.enemies.some(e => e.boss && e.hp > 0) : rise?.on || lair?.near(true))) { if (!finale.on && !active) finale.rest(); return; } const foe = active && F.enemies.find(e => e.boss && e.hp > 0); for (const id of options.stats.skills) if (classOf(id) === 'ultimate') { finale.load(id); if (foe) finale.soon(id, foe, !!F.hero.action?.skill, gemsNow(F, id) > 0); /* with no use saved his own film cannot come yet: the beginning of the fight is for the fight */ } if (foe && parts.friends) for (const id of theirs(parts.friends.folk, p, options.stats.skills)) { finale.load(id, true); finale.soon(id, foe, !!F.hero.action?.skill); } }
  // The body and the lights show how far the scene is, the fight itself has not moved: its own time goes back at once.
  function posed(draw) { if (finale.on && !finale.mine) { const back = finale.foe(); try { draw(); } finally { back(); } return; } if (finale.mine && F) { const was = F.hero.action, back = finale.foe(); F.hero.action = finale.act; try { draw(); } finally { F.hero.action = was; back(); } return; } const a = scene.on && F?.hero.action; if (!a) return draw(); const was = a.t; a.t = Math.max(was, a.contact * .97 * scene.part); try { draw(); } finally { a.t = was; } }
  const lens = createFightLens({ C, cam, camera: w.camera, view: framing }), flick = flicker(); // CAMERA
  const film = createFilm({ camera: w.camera, C, cam, near: () => w.scene.children.filter(o => o.visible && o.name.startsWith('beast-') && !F.enemies.some(e => models.get(e.id)?.root === o)).map(o => o.position), body: e => view.giants.body(e) }); // SPELLS-TWO: the front view of the greatest spells
  const duelLens = createDuelLens({ C, cam, camera: w.camera, view: framing }); // DUEL: the one fight with a camera of its own
  function camera(dt, L) {
    { const e = F.primary; if (isDuel(e)) { intro += dt; cam.shake = previousShake && settings.shake; duelLens.reduced = settings.reduced; duelLens.frame(dt, F, e, view.giants.at(e), me, events, L); film.step(F, dt, settings.reduced); aside(); scene.step(dt); waits(dt); if (!finale.on) scene.lens(me); return; } duelLens.end(); } // DUEL
    // HANDS: the lens turns for whoever is about to hit you, just far enough to see it (framing.js)
    const lord = F.horde?.boss?.hp > 0 ? F.horde.boss : null, first = lord || F.primary; // WICKS: while a boss stands the lens is his, also when you hit a small one
    const e = lord || F.target || F.primary, drawn = view.giants.is(F.primary) && e === F.primary ? view.giants.at(e) : e, d = distance(me, drawn), danger = threat(F), seen = danger || F.target;
    const huge = view.giants.is(F.primary), small = !huge && !first.boss; // GIANT
    if (tallLens.won = F.result === 'win') me.vx = me.vz = 0; /* WON: the fight stands still, and so do you: the lens kept leading a run that was over, and you stood at the edge of the picture */ if (!intro) { tallLens.reset(); lens.begin(quiet); framing.steep = small ? framing.steep : 0; framing.through = false; }
    const way = flick(L.lookX, dt); if (way && !input.touch && F.locked && F.enemies.length > 1) { const q = nextOf(F, way); if (q && q !== F.target) controller.choose(q.id); } // CAMERA: a flick of the view, while you hold one: the next on that side. Not on glass: a drag there only turns the view
    intro += dt;
    if (L.lookX || L.lookY) quiet = 1.2; else quiet = Math.max(0, quiet - dt);
    if (small) lens.step(dt, { me, F, turned: !!(L.lookX || L.lookY), reduced: settings.reduced, touch: input.touch, indoors: cam.indoors > .5 && !cam.walls /* ROOM: the haunted house */ }), F.horde && (framing.dist += .7); // WICKS: a crowd needs room · CAMERA: a little aside, so that you see both (fight_lens.js)
    else {
    const mid = huge && w.camera.aspect < .85 ? view.giants.away(F.primary, me) : d; // upright a metre counts: how far away you really see it
    if (huge) tallLens.round(framing, dt, C, me, tallLens.ahead(drawn, me, dt), Math.max(d, view.giants.room(F.primary)), quiet > 0, view.giants.body(F.primary), mid); // GIANT: rock or a pillar behind you: round you to a side where there is room
    if (!quiet) {
      const it = huge && w.camera.aspect < .85 || huge && mid < 1.6 ? { ...e, x: me.x + Math.sin(tallLens.line) * 2, z: me.z + Math.cos(tallLens.line) * 2 } : drawn === e ? e : { ...e, x: drawn.x, z: drawn.z }, adjust = steer({ e: it, danger: intro > 1 && (danger === e ? it : danger), me, yaw: cam.yaw - (huge ? tallLens.side : 0), now: cam.now, fov: w.camera.fov, aspect: w.camera.aspect, tight: huge && w.camera.aspect < .85 /* GIANT: half the slack is out of a narrow picture */ || F.locked || intro < 1 || e.boss && d > 5 });
      const limit = huge && Math.abs(Math.sin((Math.atan2(drawn.x - me.x, drawn.z - me.z) + tallLens.side - cam.yaw) / 2)) > .6 ? danger ? COVER.spin : 2.2 /* GIANT: it ran past you and stands behind you now */ : huge && !danger ? COVER.calm /* it is in sight and nobody strikes: no need for a quick turn */ : e.boss && d > 6 ? 3 : danger && danger !== e ? 2.8 : 2.2;
      // It sets off and stops softly, never with a jerk.
      spin += ((d > 1.6 || huge || danger && danger !== e ? Math.max(-limit, Math.min(limit, adjust * 4)) : 0) - spin) * (1 - Math.exp(-SOFT * dt));
      cam.yaw = turn(cam.yaw + spin * dt);
      if (!huge) cam.pitch += ((first.boss ? .62 : .65) - cam.pitch) * (1 - Math.exp(-4 * dt));
    } else spin = 0;
    }
    cam.shake = previousShake && settings.shake;
    // The bosses of the temple; for a small animal fight_lens.js has done it. Your own zoom counts.
    if (!small) framing.dist = ((first.boss ? 12 : 6) + Math.min(d, 12) * .46 + (w.camera.aspect < .85 ? 2 : 0)) * Math.max(.8, Math.min(1.35, cam.zoom || 1));
    framing.watch(seen && models.get(seen.id)?.root.position, seen?.yaw || 0, danger ? .45 * (danger.size || 1) : 0, !!seen?.boss, dt);
    if (huge) tallLens.aim(framing, dt, d, view.giants.top(F.primary), quiet > 0, me); else { framing.look = framing.slim = 0; framing.fov = small ? lens.wide : 0; } // GIANT: you and the whole giant in one picture
    framing.through = huge && !!C.under; // GIANT: in a cave the lens may stand in the rock behind you (camera.js)
    framing.room = F.hero.flight === 'dive' ? .9 : Math.max(0, (framing.room || 0) - dt * 1.8); // SPELLS: the whole bird of fire stays in the picture
    cam.view = framing; follow.lookX = L.lookX; follow.lookY = L.lookY; follow.zoom = L.zoom || 0;
    const walls = cam.walls; if (huge && !C.under) cam.walls = null; /* GIANT: it knows the rock from C and has looked for a free side; between walls camera.js would climb until it saw only your crown */
    cam.follow(me, dt, follow); cam.walls = walls; film.step(F, dt, settings.reduced); /* SPELLS-TWO */ aside(); scene.step(dt); waits(dt); if (!finale.on) scene.lens(me); rise?.after(dt); /* ENTRANCE */
  }
  const claspSays = createClaspLine(); let hushed = 0; const still = () => active && (!F || !F.player.action && !F.enemies.some(e => e.hp > 0 && e.cue));
  // COURIER: who hangs before the machine while it changes is not drawn for that moment. Only those put away here come back here.
  const away = new Map(), shown = id => { away.get(id).visible = true; away.delete(id); };
  function aside() { cam.hidden = film.hidden; cam.stage = film.stage; for (const id of away.keys()) if (!film.hidden.has(id)) shown(id); for (const id of film.hidden) { const r = models.get(id)?.root; if (r) { r.visible = false; away.set(id, r); } } }
  function frame(dt, a, L) {
    if (lair) { watch_.step(dt, lair.about()); if (watch_.on) { fought = { id: watch_.on, at: performance.now() }; if (!finale.on) watch_.frame(dt, L); } } // WATCH
    if (wonCam.on) { if (active || finale.on) wonCam.stop(false); else wonCam.step(dt, L); } /* WON */ if (fallen) thinner(dt);
    cooldown = Math.max(0, cooldown - dt); rolled = Math.max(0, rolled - dt);
    // HANDS: a fight costs strokes: on a phone what stands further off takes its light form sooner as long as it lasts.
    const wish = active && w.tier !== 'high' ? BRAWL : parts.wild?.lot ? .45 /* PACKS: also when you come to one, on the lightest setting */ : 0;
    if (brawl !== wish) w.brawl = brawl = wish > brawl ? Math.min(wish, brawl + dt) : Math.max(wish, brawl - dt * .5);
    w.great = active && w.tier !== 'high' && F && (film.on || scene.on || GREAT(F.hero.action?.skill)) ? new Set(F.enemies.map(e => models.get(e.id)?.root)) : null; // SPEED: quiet.js
    steady.step(); const calm = active || !!rise?.on || !!kept?.on || waitFor > 0 && performance.now() - waitFor < 9000; const mood = calm ? active ? 2 : 1 : 0; if (hushed !== mood) { hushed = mood; still.fight = active; w.look.quiet = calm ? still : null; } // QUIET: scenery that is still on its way waits for a quiet moment, also while your first blow waits
    look(dt); moods.update(!active && !blocked() && !parts.rose?.calm, parts.wild?.list.values() || [], aggro.mood, p); packs.update(dt, !active && !blocked() && !parts.rose?.calm, parts.wild?.list.values() || [], aggro.mood, p);
    if (!active) {
      if ((slow -= dt) <= 0) { slow = .12; cursor = nearby(); armed.look(); view.mine?.(options.stats.skills); for (const id of options.stats.skills) if (classOf(id) === 'ultimate') finale.want(id); fetchFilm(); if (owed && !store.unsettled) owed = false; if (!active) line.saved(owed); }
      if (cursor && !cursor.boss && !cursor.B) cursor = null; // it was put away since the last look
      const near = yard?.near(p, DRAW[options.stats.family] || WEAPON) || lair?.hand() || beside.hit(blow()) || /* GIANT, TOGETHER */ cursor && (cursor.boss || distance(p, cursor.b) < reach(cursor)); hud.explore(!blocked(), near ? cursor || near : null, aloft(p, root.classList.contains('rt-foe')) || !(armed.on || cursor || near) || armed.away && !near || !cursor && !near && root.classList.contains('has-act') && !armed.big && !armed.foe && !beside.near(), rolled / TIMING.dodgeCd, parts.resto?.near?.id === 'cards'); controller.idle();
    }
    if (F) {
      if (F.horde) sweepFallen(); // WICKS
      for (const e of F.enemies) {
        if (e.dummy) { models.get(e.id)?.rise?.(e.lift || 0); continue; } // SPELLS-TWO: a straw figure in the air
        const B = models.get(e.id) || createBody(e), b = prev.get(e.id) || e;
        const come = entryAt(e); // CASTLE: it climbs, falls or runs in
        const up = high.get(e.id) || 0; if (up) high.set(e.id, up > .02 ? up * Math.exp(-7 * dt) : 0); // who flew comes down to you, not in one jump
        B.place(mix(b.x, e.x, a) + (come?.x || 0), mix(b.y + (b.lift || 0), e.y + (e.lift || 0), a) + up + (come?.y || 0), mix(b.z, e.z, a) + (come?.z || 0), b.yaw + turn(e.yaw - b.yaw) * a);
        // The last blow ends it: it lies still for a moment and is gone in the puff.
        B.fade(e.hp > 0 ? e.id === 'echo' ? .74 : e.boss ? 1 : whole.veil(e.id, thinFor(B.root.position, B, w.camera.position, p) /* the lens inside it, or it stands before you */, dt) : view.fading(e) ? Math.max(0, B.veil - dt * 3) : B.veil);
      }
      if (active && F.primary.boss) fought = { id: F.primary.id, at: performance.now() }; if (finale.on) dry = performance.now() + 5000; /* who watches a film is there, and has as long after it as after the coming of a giant */ if (active && !finale.on) { camera(dt, L); hud.update(F, events, dt); fetchFilm(); }
    }
    if (grow.step(dt, { fight: active, danger: ending || waitFor > 0 || kept?.on || angry(), away: pause.open || !active && !available() })) view.sound({ type: 'level' }); // GROW
    yard?.push(p, !F || !!F.practice); yard?.frame(pause.open ? 0 : dt, events, p); // HANDS
    if (rise?.on) rising_(dt); options.rising = !!rise?.on; // ENTRANCE
    options.low = settings.particles === 'low' || settings.particles === 'auto' && w.tier === 'low';
    options.reduced = settings.reduced; options.signs = signsOf(settings) /* MARKS */; options.aim = active && F ? controller.preview : null;
    mirror.step(pause.open ? 0 : dt, active && !!F, options.stats.skills); posed(() => view.frame(F, pause.open ? 0 : dt, events, options));
    events.length = 0; if (finale.on) finale.frame(pause.open); // FINALE: after the bodies, its lens is the last to speak
  }
  // LENS: the bodies move after the lens. On a slow phone a giant has run or turned a metre by then: a second look (main.js, right before the picture)
  function outside() { if (F && active && film.on && !finale.on) film.settle(F, e => { models.get(e.id)?.root.updateMatrixWorld(); return view.giants.body(e); }); }
  // Called after the renderer has updated both projection and layer masks.
  function presented() {
    if (!F || !active) return;
    if (!finale.on) hud.project(F, models);
    if (!preparing) return;
    for (const e of F.enemies) if (!ready(models.get(e.id), w)) {
      if (intro > 8 && !ending) { ending = true; refused(); resolve({ how: 'left' }); }
      return;
    }
    // No blow before you can see where it goes. Never for long: a slow card gets its marks a moment later.
    if (intro < 4 && performance.now() - began < 4000 && view.waiting()) return;
    preparing = false; controller.latest();
  }
  older();
  return { menu, mirror: mirror.walk, practice: yard && toYard /* BAG */, joining, join, mustWatch: id => watch_.must(id) /* WATCH: this player fell twice beside friends at this giant and watches: ask it at every way into a fight */, watching: () => watch_.on, along, meet, swarm, move, step, frame, outside, presented, train, challenge, back, bosses, get on() { return active || !!rise?.on || !!watch_.on; }, waits: key => armed.foe && !blocked() && friendly(key) /* one that wants to fight you is near, and you can: Carry, Talk and Pet wait (main.js) */, get rising() { return rise?.told || null; }, rise, get live() { return active || !!loose; }, get paused() { return preparing || pause.open || ending || scene.on || finale.on || !!F?.wait; },
    get view() { return wonCam.view; } /* WON */, get fight() { return fighting(); }, get tale() { return F && { F, on: active, hunt: duel?.hunt /* TOGETHER */, kind: !active ? 'air' : open?.giant || encounter?.giant ? 'giant' : open?.practice ? 'yard' : F.primary.boss ? 'boss' : 'wild' }; } /* for who plays along (echo/mates_say.js): to look at, never to touch */, watch, stance: () => finale.foe(), get film() { const S = finale.S; return S ? { who: finale.who, at: S.me.p, yaw: S.me.yaw, act: finale.act, id: S.def.id, t: S.t, long: S.def.long, shot: S.def.shots.findIndex(q => S.t < q.to), marks: S.kit.marks } : null; }, get open() { return !!open; }, mood: o => o?.giant ? lair?.mood(o.id.replace('giant.', '')) ?? null : o ? aggro.mood(o) : null /* it just made way for the next one: gone from the list, its name still on the screen */, lair, aggro, tickets, get settings() { return settings; }, card: hud.card,
    pose(X, dt, alpha) {
      options.alpha = alpha;
      posed(() => view.pose(F || watch_.lost, X, dt, options)); watch_.pose(X); if (finale.mine) { X.yaw = finale.S.me.yaw; you.root.visible = true; }
    },
    stop() { const at = rise?.at; if (at) { rise.stop(); parts.resto?.lair?.back(at.id); } if (open) halfway(); else { struck(); if (F?.result === 'win' && !ending) { finish('win'); return; } } resolve?.({ how: 'left' }); }, // FINALE
    dispose() { disposed = true; root.ownerDocument.removeEventListener('visibilitychange', parting); page.removeEventListener('pagehide', parting); rise?.dispose(); watch_.dispose(); seen.dispose(); if (hushed) w.look.quiet = null; w.brawl = brawl = 0; this.stop(); if (spare) beasts.free(spare.B); off(); controller.dispose(); padMenu.dispose(); pause.dispose(); moods.dispose(); packs.dispose(); grow.dispose(); scene.dispose(); finale.dispose(); hud.dispose(); yard?.dispose(); view.dispose(); line.dispose(); },
  };
}

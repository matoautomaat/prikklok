// WOK WARS. Ties the rules (sim.js), the picture
// (world.js), the screens (ui.js), the hands (input.js), the sound (audio.js)
// and the other phones (net.js) together. Has nothing to do with working hours.
import { createWorld, stepSound } from './world.js';
import { createRace, newRunner, floorAt, DT } from './sim.js';
import { dailySeed } from './course.js';
import { lookFromAvatar } from './chefs.js';
import { createUI } from './ui.js';
import { createInput } from './input.js';
import { createProfile, CATALOG, reward, starTimes } from './profile.js';
import { deviceTier, lowerTier, createPace } from './device.js';
import { texts } from './texts.js';
import { createAudio } from './audio.js';
import { createNet, GRACE } from './net.js';

const BOTS = ['Wonton', 'Gember', 'Sesam', 'Tofu', 'Bao', 'Pepertje', 'Lotus', 'Miso', 'Paksoi', 'Kroepoek', 'Lychee'];
const COLORS = ['#F2B632', '#D9303A', '#2FA37A', '#4FA3E0', '#F28AB2', '#8E6BD0', '#F58A1F', '#A8CB6A', '#28B7C6', '#C9A45C', '#FF7FAE', '#8A5A3C'];
const TRAIL = {
  flour: { colors: ['#FFFFFF', '#F6EBD8'], shape: 'puff', size: 0.35, size1: 0.8, life: 0.7, alpha: 0.7 }, stars: { colors: ['#FFE27A', '#FFFFFF'], shape: 'star', size: 0.5, size1: 0.1, life: 0.8, glow: 1.8 },
  petals: { colors: ['#F7A8C0', '#FFD0DC'], shape: 'petal', size: 0.3, life: 1.6 }, steam: { colors: ['#FFFFFF'], shape: 'soft', size: 0.6, size1: 1.5, life: 1, alpha: 0.4 },
  sparks: { colors: ['#FFB02E', '#FF6A2A'], shape: 'star', size: 0.35, size1: 0.05, life: 0.5, g: 5, glow: 2.5 }, rainbow: { colors: ['#E5484D', '#F2B632', '#3BC48A', '#4FA3E0', '#8E6BD0'], shape: 'dot', size: 0.4, size1: 0.1, life: 0.9 },
};
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const HITS = ['bar', 'ball', 'swing', 'steamer', 'ice', 'soy', 'whirl', 'rice'];
const LEAD = 4.5; // how long before the start the host sets the clock (net.js)
const TRIAL_SEED = [0, 4101, 4202, 4303];

const styles = () => new Promise(res => {
  if (document.getElementById('wok-css')) return res();
  const l = document.createElement('link'); l.id = 'wok-css'; l.rel = 'stylesheet'; l.href = new URL('./wok.css', import.meta.url).href; l.onload = l.onerror = () => res(); document.head.append(l);
});

export async function start({ root, me, lang = 'nl', avatarColors = null, net: netCfg = null, onExit = () => {} }) {
  root.classList.add('wok');
  await styles();
  const canvas = document.createElement('canvas'); canvas.className = 'wok-canvas'; canvas.setAttribute('aria-hidden', 'true'); root.append(canvas);
  const t = texts(lang), profile = createProfile(me.id), audio = createAudio(), set = profile.settings;
  audio.set({ sfx: set.sfx, music: set.music });
  let closed = false, world = null, raf = 0, last = 0, acc = 0;
  let G = null; // the race being played
  let mode = 'load', paused = false, spin = 0, preview = null, auto = 'medium', pace = null;
  let net = null;
  let stopList = null, inRoom = false, players = [], late = null; // late: the race that was already running when you came in
  const myLook = () => ({ ...lookFromAvatar(me.avatar, avatarColors), ...profile.look() });
  const nameOf = (me.name || '').trim().split(/\s+/)[0]; // colleagues see a first name
  const netId = 'p' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join(''); // and never who you are in the app

  const on = {
    tap: () => { audio.unlock(); audio.play('ui_tap'); },
    play: o => solo(o), exit: () => close(), menu: () => { leaveNet(); menu(); },
    preview: eq => { preview = eq; mode = 'wardrobe'; dressMe(); }, equip: () => { audio.play('ui_equip'); }, buy: () => { audio.play('ui_buy'); }, spin: dx => { spin += dx * 0.01; },
    pause: () => pause(), resume: () => resume(), restart: () => again(), again: () => again(),
    spectate: d => spectate(d), settings: () => applySettings(),
    rooms: () => openRooms(), create: o => enter(n => n.create(o)), join: c => enter(n => n.join(c)), start: () => go(), leave: () => { leaveNet(); openRooms(); },
    ready: v => net?.setReady(v), level: l => { if (net?.room.isHost) net.setLevel(l); }, emote: k => net?.emote(k), rematch: () => { net?.rematchVote(); audio.play('ui_equip'); },
  };
  const again = () => { const o = G?.opt; if (!o) return menu(); solo({ ...o, seed: o.mode === 'race' ? undefined : o.seed }); };
  const ui = createUI(root, { t, profile, on });
  const input = createInput(root, canvas, set);
  input.onPause(() => pause());
  const unlock = () => audio.unlock(); root.addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  const vis = () => { if (document.hidden) { audio.suspend(); if (G && !G.net && mode === 'race') pause(); } else { audio.resume(); last = 0; } };
  document.addEventListener('visibilitychange', vis);
  const onResize = () => world?.resize(); addEventListener('resize', onResize);

  function applySettings() { audio.set({ sfx: set.sfx, music: set.music }); quality(); }
  function quality() { const q = set.quality === 'auto' ? auto : set.quality; if (world?.setQuality(q)) pace?.reset(); }

  // ------------------------------------------------------------ loading
  ui.loading(0);
  const touch = matchMedia('(pointer: coarse)').matches;
  await new Promise(r => setTimeout(r, 30)); // let the loading screen appear first
  auto = deviceTier(touch); // measured: a good computer gets the rich picture, a phone the light one
  let failed = false; // what is still on its way then may not bring the loading screen back
  try {
    world = await createWorld(canvas, { quality: set.quality === 'auto' ? auto : set.quality, onProgress: v => { if (!failed) ui.loading(v * 0.95); } });
  } catch (e) {
    console.error(e); failed = true; ui.loading(null);
    ui.message(t('errTitle'), t('errText'), [{ label: t('back'), kind: 'gold', do: () => close() }]);
    return { close };
  }
  if (closed) { world.dispose(); return { close }; }
  // whoever picks a picture in the settings keeps it; only on 'auto' the game may choose a simpler one
  pace = createPace({ sharp: v => world.sharpness(v), lower: () => { if (set.quality !== 'auto' || auto === 'low') return false; auto = lowerTier(auto); world.setQuality(auto); return true; } });

  // ------------------------------------------------------------ the mountain behind the menu
  let stage = null; // { W, me }
  function setStage() {
    if (stage && world.course === stage.W.C) return;
    const W = createRace({ seed: dailySeed(), level: 1, runners: [newRunner('me')], countdown: 1e9 });
    world.chefs.clear(); world.build(W.C);
    stage = { W, p: W.runners[0] }; const p = stage.p; p.ground = W.C.solids[0]; p.x = 0; p.y = 0; p.z = 0;
    world.chefs.make('me', myLook());
  }
  function dressMe() { const c = world?.chefs.list.get('me'); if (c) world.chefs.dress(c, { ...lookFromAvatar(me.avatar, avatarColors), ...profile.look(preview || undefined) }); }
  function menu() {
    if (closed) return;
    G = null; mode = 'menu'; paused = false; preview = null; spin = 0; input.detach(); setStage(); dressMe();
    audio.music('menu'); audio.zone(0);
    ui.hud(false);
    ui.menu({ name: nameOf, coins: profile.coins, best: [1, 2, 3].map(l => profile.bestOf(l)), stars: [1, 2, 3].map(l => profile.starsOf(l)), dailyBest: profile.bestDaily(dailySeed()), online: !!netCfg });
  }

  // ------------------------------------------------------------ a race
  function solo({ mode: m = 'race', level = 1, seed } = {}) {
    const s = m === 'trial' ? TRIAL_SEED[level] : m === 'daily' ? dailySeed() : seed ?? 1 + Math.floor(Math.random() * 1e6);
    if (m === 'daily') level = 2;
    const mine = newRunner('me', { name: nameOf }), rs = [mine];
    if (m !== 'trial') {
      const names = BOTS.slice().sort(() => Math.random() - 0.5), form = m === 'daily' ? 0.6 : profile.form(level); // the chefs are about as good as you are
      for (let i = 0; i < 7; i++) rs.push(newRunner('b' + i, { name: names[i], bot: { skill: Math.max(0, Math.min(1.15, form - 0.3 + i * 0.075 + Math.random() * 0.08)) }, look: randomLook(i) }));
      rs.sort(() => Math.random() - 0.5); const i = rs.indexOf(mine), k = 4 + Math.floor(Math.random() * 4); [rs[i], rs[k]] = [rs[k], rs[i]]; // you start in the second row, so nobody stands between you and the camera
    }
    begin({ opt: { mode: m, level, seed: s }, runners: rs, seed: s, level, ghost: m === 'trial' ? readGhost(profile.getGhost('l' + level)) : null });
  }
  function randomLook(i) { const o = pick(CATALOG.outfit), s = pick(CATALOG.scarf), skins = ['#F6D3B3', '#E8B48C', '#C98A5E', '#8A5A3C'], hairs = ['short', 'long', 'bun', 'spiky', 'curly', 'tails']; return { head: i === 3 ? 'bao' : 'chef', skin: pick(skins), hair: pick(hairs), hairColor: pick(['#2A1C16', '#5A3420', '#B5763A', '#1C1C22']), hat: pick(CATALOG.hat).id, back: Math.random() < 0.5 ? 'none' : pick(CATALOG.back).id, jacket: o.jacket, apron: o.apron, pants: o.pants, shoes: o.shoes, scarf: s.color }; }

  function begin({ opt, runners, seed, level, ghost = null, online = false, watch = false }) {
    stage = null; world.chefs.clear();
    const W = createRace({ seed, level, runners, countdown: online ? LEAD : 3.2 });
    W.online = online; W.timed = opt.mode !== 'race'; world.build(W.C); // help after many falls costs time only where times are compared
    runners.forEach((p, i) => {
      p.color = p.id === 'me' || p.me ? '#FFFFFF' : COLORS[i % COLORS.length];
      p.r = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
      world.chefs.make(p.id, p.me || p.id === 'me' ? myLook() : p.look || randomLook(i), { label: online && !p.me && !p.isBot ? p.name : null, me: p.id === 'me' });
    });
    if (ghost) { const c = world.chefs.make('ghost', myLook(), { shadow: false }); for (const m of c.mats.values()) { m.transparent = true; m.opacity = 0.32; m.depthWrite = false; } }
    const mine = runners.find(p => p.id === 'me' || p.me) || Object.assign(newRunner('nobody'), { done: 1, remote: true, r: {} });
    const seen = watch ? runners.find(p => !p.left) || runners[0] : mine;
    G = { opt, W, me: mine, watch: seen, ghost, rec: [], net: online, count: 4, zone: -1, hudT: 0, step: 0, over: 0, snap: true, passed: 0, final: false };
    mode = 'race'; paused = false; acc = 0; last = 0;
    ui.hud(true); if (watch) ui.spectate({ name: seen.name }); else input.attach(); audio.music('race'); audio.zone(0); world.podium(false);
    G.hint = !set.tutorialDone && !watch; ui.hint?.(G.hint); // the first race: what the keys or buttons do, in small words next to them
  }

  function step() {
    const { W } = G, p = G.me, i = input.read(), yaw = world.cam.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
    G.lookX = (G.lookX || 0) + i.lookX; G.lookY = (G.lookY || 0) + i.lookY;
    if (i.emote && W.clock > -9) emote(i.emote);
    for (const q of W.runners) { q.r.x = q.x; q.r.y = q.y; q.r.z = q.z; q.r.yaw = q.yaw; q.r.dead = q.dead; }
    if (G.net) netIn(DT);
    W.step({ [p.id]: { x: fx * -i.z - fz * i.x, z: fz * -i.z + fx * i.x, jump: i.jump, slide: i.slide, use: i.use } });
    // a jump to another place is not a movement
    for (const q of W.runners) if (Math.hypot(q.x - q.r.x, q.z - q.r.z) > 3 || q.r.dead > 0 !== q.dead > 0) { q.r.x = q.x; q.r.y = q.y; q.r.z = q.z; q.r.yaw = q.yaw; }
    if (!p.done && W.clock >= 0 && G.step++ % 6 === 0 && G.rec.length < 6000) G.rec.push([p.x, p.y, p.z, p.yaw, p.ground ? 1 : 0]);
    events();
  }
  function emote(k) { const p = G.me; if (p.stun > 0 || (p.emoteT > 1.4)) return; k = k === 'dance' ? profile.equipped.dance : k; G.W.emote(p, k); if (G.net) net.emote(k); }

  // ------------------------------------------------------------ what happened, to eyes and ears
  function events() {
    const { W } = G, mine = G.watch, fx = world.fx, ev = W.ev; if (!ev.length) return;
    W.ev = [];
    for (const e of ev) {
      const p = W.runners.find(q => q.id === e.id), isMe = p === mine, d = Math.hypot(e.x - mine.x, e.y - mine.y, e.z - mine.z), far = d > 34, o = { dist: isMe ? 0 : d, vol: isMe ? 1 : 0.55 }, c = p && world.chefs.list.get(p.id);
      if (G.net && p) netOut(e, p);
      switch (e.type) {
        case 'go': audio.play('go'); break;
        case 'jump': audio.play('jump', o); if (!far) fx.dust(e.x, e.y, e.z, 4); if (c) c.squash = 0.18; break;
        case 'jump2': audio.play('jump2', o); if (!far) fx.burst(e.x, e.y + 0.2, e.z, 8, { speed: 2.4, up: 0.4, colors: ['#FFFFFF', '#FFE9A6'], life: 0.4, size: 0.3, size1: 0.05, shape: 'star', glow: 1.4 }); break;
        case 'land': audio.play('land', { ...o, vol: o.vol * Math.min(1, -e.v / 14) }); if (c) c.squash = Math.max(-0.34, e.v * 0.022); if (!far) fx.dust(e.x, e.y, e.z, e.v < -13 ? 12 : 6); break;
        case 'bounce': audio.play('bounce', o); if (c) c.squash = 0.3; if (!far) fx.bounce(e.x, e.y, e.z); break;
        case 'pop': audio.play('pop', o); if (c) c.squash = 0.35; break;
        case 'crack': audio.play('mantle', o); if (!far) fx.dust(e.x, e.y, e.z, 8, ['#B98A5A', '#8A6238']); break;
        case 'slide': audio.play('slide', o); if (!far) fx.dust(e.x, e.y, e.z, 7); break;
        case 'mantle': audio.play('mantle', o); break;
        case 'hit': audio.play('hit', o); audio.play('yelp', { ...o, vol: o.vol * 0.8, pitch: 0.85 + (e.id.length * 7 + e.id.charCodeAt(e.id.length - 1)) % 5 * 0.1 }); if (!far) fx.hit(e.x, e.y + 0.8, e.z); if (isMe) { world.hurt(); ui.hurt(); vibrate(40); } break;
        case 'splash': audio.play('splash', o); if (!far) fx.splash(e.x, e.y, e.z, world.splashColors[e.zone] || world.splashColors[3]); if (isMe) vibrate(30); break;
        case 'swept': audio.play('swept', o); if (!far) fx.dust(e.x, e.y + 0.3, e.z, 14, ['#FFFFFF', '#D8C7A8']); break;
        case 'respawn': if (isMe) { audio.play('respawn'); if (Math.hypot(p.x - world.cam.x, p.z - world.cam.z) > 6) G.snap = true; if (e.help && W.timed) ui.toast(t('helped')); } if (!far) fx.sparkle(e.x, e.y + 0.6, e.z, ['#BFF7DD', '#FFFFFF'], 12); break;
        case 'check': if (isMe && G.me === p) { audio.play('check'); for (; G.passed < e.cp;) world.passed(++G.passed); fx.sparkle(e.x, e.y + 0.6, e.z, ['#8FF0C4', '#FFFFFF'], 14); } break;
        case 'coin': audio.play('coin'); fx.sparkle(e.x, e.y + 1, e.z); break;
        case 'pick': audio.play('pick', o); if (!far) fx.sparkle(e.x, e.y + 1, e.z, ['#FF8A5C', '#FFE27A'], 12); break;
        case 'power': power(e, p, o, far, isMe); break;
        case 'shieldbreak': audio.play('shieldbreak', o); fx.burst(e.x, e.y + 0.8, e.z, 14, { speed: 5, up: 4, colors: ['#D9B36A', '#A8803C'], life: 0.7, size: 0.35, shape: 'paper', g: 12 }); break;
        case 'rice': audio.play('sticky', o); fx.burst(e.x, e.y + 0.8, e.z, 14, { speed: 2, up: 3, colors: ['#FFFFFF', '#F4F0E4'], life: 0.8, size: 0.4, shape: 'dot', g: 9 }); break;
        case 'emote': audio.play(e.k === 'laugh' ? 'laugh' : 'emote', o); break;
        case 'finish': finish(p, e, isMe); break;
      }
    }
  }
  const vibrate = ms => { if (touch) try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
  function power(e, p, o, far, isMe) {
    const fx = world.fx, k = e.k;
    audio.play({ soy: 'soy', shield: 'shield', chili: 'chili', bounce: 'bounceup', rice: 'rice', whirl: 'whirl', dash: 'dash' }[k] || 'power', o);
    if (far) return;
    if (k === 'whirl') for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 4, r = 0.6 + i * 0.09; fx.emit(e.x + Math.cos(a) * r, e.y + 0.3 + i * 0.03, e.z + Math.sin(a) * r, -Math.sin(a) * 6, 1.5, Math.cos(a) * 6, { color: i % 2 ? '#FFFFFF' : '#BFD9E8', life: 0.6, size: 0.5, size1: 1, shape: 'puff', alpha: 0.7 }); }
    else if (k === 'dash' || k === 'chili') fx.burst(e.x, e.y + 0.6, e.z, 16, { speed: 4, up: 2, colors: ['#FF6A2A', '#FFD15C', '#D9303A'], life: 0.6, size: 0.6, size1: 0.1, shape: 'soft', glow: 1.8 });
    else if (k === 'bounce') fx.bounce(e.x, e.y, e.z); else fx.sparkle(e.x, e.y + 0.9, e.z);
  }
  function finish(p, e, isMe) {
    const { W } = G, f = W.C.finish;
    if (W.finished === 1) { world.gong(); audio.play('gong', { dist: isMe ? 0 : 20 }); }
    world.fx.confetti(f.x, f.y + 6, f.z, 60);
    if (p === G.me) {
      G.over = 0.001; audio.play('finish'); audio.play('crowd_cheer'); ui.banner(t('banner.finish'), 'gold'); input.detach(); vibrate(60);
      if (G.net) net.finish(p.done);
    }
  }

  // ------------------------------------------------------------ every frame
  function draw(dt) {
    const { W, me: p } = G, a = Math.min(1, acc / DT), C = W.C, lerp = (x, y) => x + (y - x) * a, watch = G.watch;
    for (const q of W.runners) {
      const c = world.chefs.list.get(q.id), x = lerp(q.r.x, q.x), y = lerp(q.r.y, q.y), z = lerp(q.r.z, q.z), yaw = q.r.yaw + wrap(q.yaw - q.r.yaw) * a, g = q.ground;
      q.d = { x, y, z };
      let gx = 0, gz = 0; if (g) { gx = (g.cx - g.px) / DT; gz = (g.cz - g.pz) / DT; }
      world.chefs.pose(c, q, x, y, z, yaw, dt, W.t, q.done ? { anim: q.place && q.place < 4 ? 'cheer' : 'wave', face: 'happy' } : {});
      // names stay readable but small, and nobody stands in front of the lens
      const cam = world.camera.position, far = Math.hypot(x - cam.x, y + 1 - cam.y, z - cam.z);
      if (q !== watch && far < 2.7) c.model.visible = false;
      { // whoever runs between the camera and you becomes see-through
        const w = watch.d || watch, dx = w.x - cam.x, dy = w.y + 0.8 - cam.y, dz = w.z - cam.z, l2 = dx * dx + dy * dy + dz * dz, u = ((x - cam.x) * dx + (y + 0.8 - cam.y) * dy + (z - cam.z) * dz) / l2;
        const inWay = q !== watch && u > 0.1 && u < 0.97 && Math.hypot(x - cam.x - dx * u, y + 0.8 - cam.y - dy * u, z - cam.z - dz * u) < 0.8, was = c.veil || 0;
        c.veil = Math.max(0, Math.min(1, was + (inWay ? dt : -dt) * 9)); if (c.veil !== was && q.id !== 'ghost') for (const m of c.mats.values()) { m.opacity = 1 - 0.9 * c.veil; if (m.transparent !== c.veil > 0) { m.transparent = c.veil > 0; m.needsUpdate = true; } }
      }
      if (c.label) { const k = Math.min(2, 0.3 + far * 0.042); c.label.visible = far > 2.7 && far < 46; c.label.scale.set(2.4 * k, 0.6 * k, 1); c.label.position.y = 1.72 + k * 0.3; }
      // steps, trails, shields
      const sp = Math.hypot(q.vx, q.vz), near = Math.hypot(x - watch.x, z - watch.z) < 26;
      if (near && g && sp > 2) {
        q.walk = (q.walk || 0) + sp * dt;
        if (q.walk > 1.6) { q.walk = 0; audio.step(stepSound(g.look), { vol: q === watch ? 0.5 : 0.16 }); if (g.look === 'floured' || sp > 7.4) world.fx.dust(x, y, z, 2); }
      }
      const tr = TRAIL[c.look?.trail];
      if (near && tr && sp > 3 && Math.random() < dt * 24) world.fx.emit(x + (Math.random() - 0.5) * 0.4, y + 0.3 + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.4, 0, 0.7, 0, { ...tr, color: pick(tr.colors) });
      if (near && q.chili > 0 && Math.random() < dt * 60) world.fx.emit(x, y + 0.4 + Math.random() * 0.5, z, -q.vx * 0.2, 1.2, -q.vz * 0.2, { color: pick(['#FF6A2A', '#FFD15C', '#E5282D']), life: 0.45, size: 0.7, size1: 0.1, shape: 'soft', glow: 1.8 });
      if (near && q.stun > 0.2 && Math.random() < dt * 16) world.fx.emit(x + (Math.random() - 0.5), y + 1.3, z + (Math.random() - 0.5), 0, 0.6, 0, { color: '#FFE27A', life: 0.5, size: 0.4, shape: 'star', glow: 1.5 });
      if (near && q.sticky > 0 && Math.random() < dt * 20) world.fx.emit(x + (Math.random() - 0.5) * 0.7, y + 0.1, z + (Math.random() - 0.5) * 0.7, 0, 0.2, 0, { color: '#FFFFFF', life: 0.7, size: 0.35, shape: 'dot' });
      if (g && g.surf === 'slide' && near && Math.random() < dt * 30) world.fx.emit(x, y + 0.15, z, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3, { color: '#DDF4FF', life: 0.5, size: 0.25, shape: 'dot', g: 9 });
      if (q.shield > 0 || q.bubble) bubble(q, x, y, z);
    }
    if (G.ghost) ghostPose(dt);
    world.shadows(W.runners.filter(q => q.dead <= 0 && Math.hypot(q.x - watch.x, q.z - watch.z) < 40).map(q => ({ ...q.d, me: q === G.me && !G.podium && !q.done, floor: q.ground ? q.d.y : floorAt(C, q.x, q.z, q.y + 0.2) })));
    const sp = Math.hypot(watch.vx, watch.vz);
    if (G.podium) podiumView(dt);
    else if (W.clock < -0.05) intro(dt);
    else if (watch.dead <= 0) { world.follow({ ...watch.d, ground: watch.ground }, dt, { lookX: G.lookX, lookY: G.lookY, still: sp < 1, snap: G.snap }); G.snap = false; } // who falls: the camera waits, then glides back with you
    G.lookX = G.lookY = 0;
    world.update(W, a, dt, { focus: G.podium ? C.finish : watch.d });
    audio.wind(Math.max(0, Math.min(1, (Math.max(sp, -watch.vy) - 8) / 9)));

    // the screen
    const n = Math.ceil(-W.clock);
    if (W.clock < 0 && n < G.count && n > 0 && n <= 3) { G.count = n; ui.countdown(n); audio.play('count'); }
    else if (W.clock >= 0 && G.count > 0) { G.count = 0; ui.countdown(0); }
    const zone = C.zoneAt(watch.x, watch.z);
    if (zone !== G.zone && W.clock > 0 && watch.ground && watch.dead <= 0) { const k = C.checkpoints[watch.cp].zone; if (k !== G.zone) { G.zone = k; audio.zone(k); if (k === 5 && !G.final) { G.final = true; audio.music('final'); } } }
    if ((G.hudT -= dt) <= 0) {
      G.hudT = 0.1; const ord = W.order();
      ui.hudUpdate({ place: ord.indexOf(watch) + 1, total: ord.length, time: Math.max(0, (!p.remote && p.done) || W.clock + (p.penalty || 0)), zone: Math.max(0, G.zone), power: p.power, active: { chili: p.chili, shield: p.shield, sticky: p.sticky }, coins: p.coins, finished: !!watch.done, left: hurry(), top: Math.max(0, Math.round((C.length - C.progress(watch)))),
        progress: ord.map(q => ({ id: q.id, s: Math.max(0, Math.min(1, q.done ? 1 : C.progress(q) / C.length)), me: q === p, color: q.color })), best: G.opt?.mode === 'trial' ? profile.bestOf(G.opt.level) : null });
    }
    if (G.hint && W.clock > 12) { G.hint = false; ui.hint?.(false); }
    // after the finish: watch a little, then the podium
    if (G.over && !G.podium && !paused) {
      G.over += dt;
      if (!G.net && G.over > (W.runners.length > 1 ? 4.2 : 2.4)) endRace();
      if (G.net && G.over > 3 && G.watch === p && W.runners.some(q => !q.done && !q.left)) spectate(1);
    }
  }

  // together: the race ends a while after the first colleague is up; the last part of that is shown
  function hurry() {
    if (!G.net || G.me.done) return 0; let first = Infinity;
    for (const q of G.W.runners) if (q.done && !q.isBot && q.done < first) first = q.done;
    const s = GRACE - (G.W.clock - first); return s > 0 && s <= 45 ? Math.ceil(s) : 0;
  }

  // a shield is a glassy bubble of bamboo rings
  function bubble(q, x, y, z) { if (q.shield > 0 && Math.random() < 0.5) { const a = world.scene ? Math.random() * 6.28 : 0; world.fx.emit(x + Math.cos(a) * 0.85, y + 0.2 + Math.random() * 1.2, z + Math.sin(a) * 0.85, -Math.sin(a) * 2, 0.4, Math.cos(a) * 2, { color: '#D9C27A', life: 0.45, size: 0.42, size1: 0.2, shape: 'ring', glow: 1.3 }); } }

  // the countdown: first a look up at the summit, where you have to go, then down to yourself
  function intro(dt) {
    const p = G.watch, left = -G.W.clock, u = Math.max(0, Math.min(1, (left - 0.7) / 1.6));
    world.follow({ ...p.d, ground: p.ground }, dt, { snap: G.snap, up: u * u * (3 - 2 * u), still: true }); G.snap = false;
  }

  // ------------------------------------------------------------ the ghost of your best run
  function readGhost(s) { if (!s) return null; try { const d = JSON.parse(s); return Array.isArray(d.p) && d.p.length > 9 && d.v === 3 && d.seed === TRIAL_SEED[d.level] ? d : null; } catch { return null; } }
  function writeGhost() { const q = []; for (const r of G.rec) q.push(Math.round(r[0] * 20), Math.round(r[1] * 20), Math.round(r[2] * 20), Math.round(wrap(r[3]) * 20), r[4]); return JSON.stringify({ v: 3, seed: G.opt.seed, level: G.opt.level, p: q }); }
  const IDLE = { vx: 0, vy: 0, vz: 0, stun: 0, safe: 0, slide: 0, climb: 0, air: 0, dead: 0, emoteT: 0, y: 0 };
  const gp = { vx: 0, vy: 0, vz: 0, stun: 0, safe: 0, slide: 0, climb: 0, ground: null, air: 0, dead: 0, emoteT: 0 };
  function ghostPose(dt) {
    const c = world.chefs.list.get('ghost'), g = G.ghost.p, n = g.length / 5 - 1, f = Math.max(0, G.W.clock) * 10, i = Math.min(n - 1, Math.floor(f)), u = Math.min(1, f - i), at = (k, j) => g[(i + j) * 5 + k] / 20, l = k => at(k, 0) + (at(k, 1) - at(k, 0)) * u;
    const x = l(0), y = l(1), z = l(2), jump = Math.hypot(at(0, 1) - at(0, 0), at(2, 1) - at(2, 0)) > 3;
    gp.vx = jump ? 0 : (at(0, 1) - at(0, 0)) * 10; gp.vz = jump ? 0 : (at(2, 1) - at(2, 0)) * 10; gp.vy = (at(1, 1) - at(1, 0)) * 10; gp.ground = g[i * 5 + 4] ? {} : null; gp.air = gp.ground ? 0 : 1; if (f >= n) gp.vx = gp.vz = 0;
    world.chefs.pose(c, gp, x, y, z, at(3, 0) + wrap(at(3, 1) - at(3, 0)) * u, dt, G.W.t);
    c.root.visible = !jump && Math.hypot(x - G.me.x, y - G.me.y, z - G.me.z) > 1.3;
  }

  // ------------------------------------------------------------ the end
  function endRace(rows = null) {
    if (!G || G.podium) return;
    const { W, me: p, opt } = G;
    if (!G.net) { // let the others finish at once
      for (let i = 0; i < 60 * 240 && W.runners.some(q => !q.done); i++) { W.step({}); W.ev.length = 0; if (W.clock > 420) break; }
      acc = 0;
    }
    const ord = W.order();
    rows ||= ord.map((q, i) => ({ id: q.id, place: i + 1, name: q === p ? nameOf : q.name, time: q.done || null, me: q === p, dnf: !q.done }));
    const mine = rows.find(r => r.me) || { place: null }, raced = !p.remote, time = (raced && p.done) || null; // whoever only watched earns nothing
    let best = null, isBest = false;
    if (time && opt && opt.mode !== 'race') { const r = profile.record({ level: opt.level, seed: opt.seed, daily: opt.mode === 'daily', time }); best = r.best; isBest = r.isBest; if (isBest && opt.mode === 'trial') profile.setGhost('l' + opt.level, writeGhost()); }
    else if (time && opt && opt.mode === 'race') best = null;
    const S = raced ? profile.addStars(W.level, time, starTimes(W.level, W.C)) : null, total = rows.length, rw = raced && reward({ place: time ? mine.place : null, total, coins: p.coins, level: W.level, best: isBest, stars: S.fresh });
    if (raced) {
      if (opt?.mode === 'race') profile.addForm(W.level, time ? mine.place : null, total);
      profile.addCoins(rw.total); profile.addRace(total > 1 && mine.place === 1);
      if (!set.tutorialDone) profile.setSettings({ tutorialDone: true });
    }
    ui.hint?.(false); input.detach(); ui.hud(false); mode = 'result';
    // on the podium
    const f = W.C.finish, spots = [[0, 1.5], [-2.7, 1.0], [2.7, 0.65]];
    G.podium = { t: 0 }; world.podium(total > 1);
    // seen from the arch; the podium looks back at the course
    const rx = -f.fz, rz = f.fx;
    ord.forEach((q, i) => {
      const c = rows.findIndex(r => r.id === q.id), k = c < 0 ? i : c, s = total > 1 && k < 3 ? spots[k] : null, side = s ? s[0] : total === 1 ? 0 : ((k - 3) % 5 - 2) * 2, fwd = s ? 3.4 : total === 1 ? 3.4 : 6.2 + Math.floor((k - 3) / 5) * 1.4;
      q.x = f.x + f.fx * fwd + rx * side; q.z = f.z + f.fz * fwd + rz * side; q.y = f.y + (s ? s[1] : 0); q.yaw = Math.atan2(-f.fx, -f.fz); q.vx = q.vy = q.vz = 0; q.dead = q.stun = q.safe = 0; q.ground = W.C.solids[f.id];
      Object.assign(q.r, { x: q.x, y: q.y, z: q.z, yaw: q.yaw }); q.act = total === 1 ? 'dance1' : k === 0 ? 'dance1' : k === 1 ? 'dance2' : k === 2 ? 'cheer' : k % 3 === 0 ? 'wave' : k % 3 === 1 ? 'laugh' : 'sad'; if (q === p && k < 3) q.act = profile.equipped.dance;
    });
    audio.music(total === 1 || (mine.place && mine.place <= 3) ? 'win' : 'lose'); audio.play('confetti'); audio.play('crowd_cheer');
    ui.spectate(null); G.shown = { mode: G.net ? 'rooms' : opt.mode, level: W.level, time, best, isBest, place: time ? mine.place : null, rows, reward: rw || null, coins: profile.coins, canRematch: G.net, votes: null, stars: S, watched: !raced }; ui.result(G.shown);
  }
  function podiumView(dt) {
    const f = G.W.C.finish, P = G.podium, land = world.camera.aspect > 1.1; P.t += dt;
    for (const q of G.W.runners) { const c = world.chefs.list.get(q.id); world.chefs.pose(c, q, q.x, q.y, q.z, q.yaw, 0, G.W.t, { anim: q.act, face: q.act === 'sad' ? null : 'happy' }); if (c.label) { c.label.visible = true; c.label.scale.set(1.7, 0.42, 1); c.label.position.y = 1.85; } }
    const a = Math.sin(P.t * 0.25) * 0.22, rx = -f.fz, rz = f.fx, d = land ? 11 : 15, s = land ? -3.4 : 0, cx = f.x + f.fx * 3.4, cz = f.z + f.fz * 3.4;
    world.view(cx - f.fx * d * Math.cos(a) + rx * (Math.sin(a) * d + s), f.y + (land ? 3.6 : 4.4), cz - f.fz * d * Math.cos(a) + rz * (Math.sin(a) * d + s), cx + rx * s, f.y + (land ? 2 : -1.2), cz + rz * s, land ? 42 : 50, Math.min(1, dt * 4 + (P.t < 0.1 ? 1 : 0)));
    if (Math.random() < dt * 1.4) world.fx.confetti(f.x + (Math.random() - 0.5) * 9, f.y + 5, f.z + f.fz + (Math.random() - 0.5) * 9, 18);
  }

  // ------------------------------------------------------------ pause, watching, first steps
  function pause() {
    if (!G || mode !== 'race' || paused || G.podium) return;
    paused = !G.net; input.detach(); if (paused) audio.wind(0);
    ui.pause({ mode: G.net ? 'rooms' : G.opt.mode, online: G.net });
  }
  function resume() { if (!G) return; paused = false; last = 0; if (!G.me.done) input.attach(); }
  function spectate(d) { const l = G.W.runners.filter(q => !q.left && (!q.done || q === G.watch)); if (!l.length) return; G.watch = l[(l.indexOf(G.watch) + d + l.length) % l.length]; G.snap = true; ui.spectate({ name: G.watch.name || nameOf }); }

  // ------------------------------------------------------------ together
  const errText = e => { const k = 'err.' + (e?.code || 'offline'); return t.has(k) ? t(k) : t('err.offline'); };
  function openRooms(error = null) {
    if (!netCfg) return menu();
    if (mode !== 'menu') menu();
    mode = 'rooms';
    const dressed = JSON.stringify(myLook());
    if (net && !inRoom && net.dressed !== dressed) { net.destroy(); net = null; } // other clothes on
    if (!net) {
      net = createNet({ ...netCfg, me: { id: netId, name: nameOf, look: myLook() } }); net.dressed = dressed;
      net.on('players', l => { players = l; leavers(); lobby(); }); net.on('room', () => lobby());
      net.on('starting', info => startOnline(info));
      net.on('event', e => netEvent(e));
      net.on('results', rows => { if (G?.net) endRace(rows.map(r => ({ ...r, id: String(r.id), dnf: !r.done }))); });
      net.on('correction', k => { const p = G?.net && G.me; if (p) { Object.assign(p, { x: k.x, y: k.y, z: k.z, cp: k.cp, vx: 0, vy: 0, vz: 0, stun: 0, dead: 0, done: 0, ground: null, node: 0 }); } });
      net.on('hostchanged', h => { if (G?.net && !G.podium) takeBots(h); });
      net.on('status', s => { if (inRoom) ui.connection(s === 'lost' ? 'lost' : 'ok'); });
      net.on('closed', () => { if (inRoom) { inRoom = false; if (G) menu(); ui.connection('closed'); } });
    }
    const show = l => { if (mode === 'rooms' && !inRoom) ui.rooms({ rooms: (l || []).map(r => ({ code: r.code, host: r.host, count: r.players, max: r.max, level: r.level })), busy: false, error }); };
    show([]); stopList?.(); stopList = net.listRooms(show);
  }
  async function enter(f) {
    ui.rooms({ rooms: [], busy: true }); late = null;
    try { await f(net); inRoom = true; stopList?.(); stopList = null; mode = 'lobby'; audio.play('ui_equip'); if (late && net.room.state === 'race') startOnline(late); else lobby(); late = null; }
    catch (e) { inRoom = false; if (mode === 'rooms') openRooms(errText(e)); }
  }
  function lobby() {
    if (!inRoom || closed) return;
    if (G?.podium && G.shown) { const n = players.filter(p => !p.lost && (p.again || p.ready)).length, max = players.filter(p => !p.lost).length; if (n !== G.votes) { G.votes = n; ui.result({ ...G.shown, votes: n ? { n, max } : null }); } return; }
    if (G || net.room.state === 'race') return;
    ui.lobby({ code: net.room.code, players: players.map(p => ({ id: String(p.id), name: p.name, ready: p.ready, host: p.host, me: p.me })), level: net.room.level, isHost: net.room.isHost, max: Math.max(8, players.length) });
    crowd();
  }
  // everybody in the room stands in the kitchen behind the list
  function crowd() {
    if (!stage) setStage();
    const seen = new Set();
    players.filter(p => !p.me).forEach((p, i) => { const id = 'r' + p.id; seen.add(id); if (!world.chefs.list.has(id)) world.chefs.make(id, p.look || randomLook(i), { label: p.name }); });
    for (const id of [...world.chefs.list.keys()]) if (id !== 'me' && !seen.has(id)) world.chefs.remove(id);
    stage.crowd = [...seen];
  }
  function go() {
    if (!net?.room.isHost) return;
    const n = Math.max(0, 8 - players.length), level = net.room.level, base = [0, 0.05, 0.3, 0.55][level], names = BOTS.slice().sort(() => Math.random() - 0.5);
    try { net.start({ bots: Array.from({ length: n }, (_, i) => ({ id: 'bot' + (i + 1), name: names[i], look: randomLook(i), skill: Math.min(1, base + i * 0.075) })) }); } catch (e) { ui.toast(errText(e)); }
  }
  function startOnline(info) {
    if (closed) return;
    if (!inRoom) { late = info; return; }
    const host = net.room.isHost;
    const away = info.watch || !!players.find(p => p.me)?.gone; // came in later, or came back: you watch along
    const rs = info.order.map(id => {
      const b = info.bots.find(q => q.id === id), q = b || players.find(p => String(p.id) === String(id)), me = !b && String(id) === netId, mine = me && !away;
      const p = newRunner(String(id), { name: mine ? nameOf : q?.name || '?', look: q?.look || null, bot: b && host ? { skill: b.skill } : null });
      p.me = mine; p.remote = !mine && !(b && host); p.isBot = !!b; p.skill = b?.skill; if (me && away) { p.left = true; p.y = -90; } return p;
    });
    mode = 'race'; begin({ opt: { mode: 'rooms', level: info.level, seed: info.seed }, runners: rs, seed: info.seed, level: info.level, online: true, watch: away });
  }
  // who walked out of a race disappears in a puff of flour
  function leavers() {
    if (!G?.net || G.podium) return;
    for (const q of players) if (q.gone && !q.me) {
      const p = G.W.runners.find(r => r.id === String(q.id)); if (!p || p.left || p.done) continue;
      world.fx.burst(p.x, p.y + 0.8, p.z, 24, { speed: 3, up: 2, colors: TRAIL.flour.colors, life: 0.8, size: 0.6, size1: 1.4, shape: 'puff' });
      p.left = true; if (p === G.watch) spectate(1);
      p.remote = true; p.y = -90; p.cp = 0; p.vx = p.vy = p.vz = 0; p.ground = null;
    }
  }
  // where the others are, before every step
  const AFAR = { cx: 0, cz: 0, px: 0, pz: 0, cy: 0, look: 'counter' };
  function netIn(dt) {
    const { W } = G, c = W.clock + dt;
    for (const p of W.runners) if (p.remote && !p.left && p !== G.me) {
      const o = net.remote(p.id, c); if (!o) continue;
      const was = !!p.ground, stun = p.stun, dead = p.dead;
      p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx; p.vy = o.vy; p.vz = o.vz; p.yaw = o.yaw; p.cp = o.cp; p.coins = o.coins;
      p.stun = o.stun ? 0.5 : 0; p.dead = o.dead ? 0.5 : 0; p.slide = o.slide; p.climb = o.climb; p.shield = o.shield; p.chili = o.chili; p.sticky = o.sticky; p.flip = o.flip; if (o.safe) p.safe = Math.max(p.safe, 0.1);
      p.ground = o.ground ? AFAR : null; p.air = o.ground ? 0 : p.air + dt; p.emote = o.emote; p.emoteT = o.emoteT;
      if (o.trail && o.ground) W.drop(p);
      if (was && !o.ground && o.vy > 5) W.emit('jump', p); else if (!was && o.ground && p.air0 > 0.3) W.emit('land', p, { v: -8 }); p.air0 = p.air;
      if (!stun && p.stun) W.emit('hit', p, {}); if (!dead && p.dead) W.emit(W.C.wet(p.x) ? 'splash' : 'swept', p, { zone: W.C.zoneAt(p.x, p.z) });
    }
  }
  // what happened to my runner (and, for the host, to the bots) goes to the others
  function netOut(e, p) {
    if (e.type === 'shove') { if (e.by === 'tackle') net.sendEvent('tackle', { to: p.id, id: e.from }); return; }
    if (p.remote) return;
    if (e.type === 'claim') net.sendEvent('pick', { item: e.i, id: p.id });
    else if (e.type === 'power' && !e.net) net.sendEvent('power', { k: e.k, id: p.id });
  }
  function netEvent(e) {
    if (e.type === 'emote') { if (G?.net) { if (String(e.id) !== G.me.id) audio.play(e.k === 'laugh' ? 'laugh' : 'emote', { vol: 0.5 }); } else { ui.lobbyEmote(String(e.id), e.k); audio.play('emote'); if (stage) { stage.emotes ||= {}; stage.emotes[String(e.id) === netId ? 'me' : 'r' + e.id] = { k: e.k, till: performance.now() + 2600 }; } } return; }
    if (!G?.net || G.podium) return;
    const { W } = G, p = W.runners.find(q => q.id === String(e.id)); if (!p) return;
    if (e.type === 'pick') { if (!e.k) return; const it = W.C.items[e.item]; if (it) it.until = e.until + LEAD; p.power = e.k; W.emit('pick', p, { k: e.k }); }
    else if (e.type === 'power') { if (p.remote) { p.power = null; W.emit('power', p, { k: e.k, net: true }); } }
    else if (e.type === 'hit') { if (!p.remote) W.knock(p, e.vx, e.vy, e.vz, e.by || 'tackle'); }
    else if (e.type === 'rice') { if (p.remote) W.emit('rice', p, { from: String(e.from) }); else W.stick(p, String(e.from)); }
    else if (e.type === 'finish') { p.place = e.place; W.finished = Math.max(W.finished, e.place); if (p.remote && !p.done) { p.done = e.time || W.clock; W.emit('finish', p, { place: e.place }); } }
  }
  function takeBots(h) {
    const { W } = G;
    for (const p of W.runners) if (p.isBot) { p.remote = !h.me; p.bot = h.me ? { skill: p.skill ?? 0.5 } : null; }
    for (const b of h.bots || []) { const p = W.runners.find(q => q.id === b.id); if (p) Object.assign(p, { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, yaw: b.yaw, cp: b.cp, node: b.node, falls: b.falls, done: b.done || 0, stun: 0, dead: 0, ground: null }); }
  }
  function leaveNet() { stopList?.(); stopList = null; players = []; if (inRoom) { inRoom = false; net?.leave(); } }

  // ------------------------------------------------------------ the loop
  function loop(ts) {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0.016; last = ts;
    world.resize();
    if (G) {
      if (G.net && !G.podium) { // everybody's kitchen runs on the same clock
        const c = net.clock(), W = G.W; if (c - W.clock > 3) { W.t += c - W.clock; W.clock = c; } // away for a while: join in where the race is now
        acc = Math.max(0, c - W.clock); let n = 0; while (acc >= DT && n++ < 200) { acc -= DT; step(); if (!G || G.podium) break; }
        if (G && !G.podium) { if (!G.me.remote) net.sendState(G.me); if (net.room.isHost) net.sendBots(G.W.runners.filter(p => p.isBot && !p.remote)); }
      } else if (!paused && !G.podium) { acc += dt; let n = 0; while (acc >= DT && n++ < 7) { acc -= DT; step(); if (!G || G.podium) break; } if (acc > DT) acc = 0; }
      if (G) draw(paused ? 0 : dt);
    } else if (stage) {
      const p = stage.p, c = world.chefs.list.get('me'), land = world.camera.aspect > 1.1, shop = mode === 'wardrobe', now = ts / 1000;
      const em = stage.emotes?.me, act = em && em.till > ts ? em.k : shop && preview?.dance && preview.dance !== profile.equipped.dance ? preview.dance : shop ? 'idle' : now % 14 > 10 ? profile.equipped.dance : now % 14 > 8 && now % 14 < 9.5 ? 'wave' : 'idle';
      stage.W.t += dt; world.chefs.pose(c, p, p.x, p.y, p.z, spin + 0.15, dt, now, { anim: shop && preview ? preview.dance && act !== 'idle' ? act : 'idle' : act, face: 'happy' });
      (stage.crowd || []).forEach((id, i) => { // the others in the room, in two rows
        const q = world.chefs.list.get(id), em = stage.emotes?.[id]; if (!q) return; const k = i + 1, x = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.25, z = -0.8 - (i % 3) * 0.7;
        world.chefs.pose(q, { ...IDLE, ground: p.ground }, x, 0, z, 0, dt, now, { anim: em && em.till > ts ? em.k : 'idle', face: 'happy' });
      });
      const side = land ? (shop ? 1.15 : 1.0) : 0, d = land ? 4 : shop ? 7 : 7, up = land ? 0.5 : shop ? -1.25 : 0.12;
      world.view(p.x - side + Math.sin(now * 0.3) * 0.12, 1.1, p.z + d, p.x - side, up + 0.35, p.z, land ? 40 : 46, 0.2);
      world.shadows([{ x: p.x, y: p.y, z: p.z, floor: 0 }]);
      world.update(stage.W, 1, dt, { focus: { x: p.x, y: p.y, z: p.z } });
    }
    if (G && !paused && G.W.clock > 1) pace.frame(dt); else pace.clear(); // before drawing: another size wipes the picture
    world.render(dt);
  }

  function close() {
    if (closed) return; closed = true;
    cancelAnimationFrame(raf); leaveNet(); net?.destroy(); input.detach(); input.destroy?.(); audio.close(); world?.dispose(); ui.destroy?.();
    root.removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', vis);
    root.replaceChildren(); root.classList.remove('wok', 'is-touch'); onExit();
  }

  menu();
  raf = requestAnimationFrame(loop);
  return { close, get debug() { return { world, ui, input, get G() { return G; }, on, profile }; } };
}

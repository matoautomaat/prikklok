// WOLKENTUIN: a princess who walks with you, as long as you like: until you send her home or ask somebody else (rules/tales.js, the server keeps it). She follows
// as your own animals do (pack.js, on your other side), floats beside you under her own umbrella when you glide or when there is no ground for her, steps aside
// and cheers when you fight. She never fights and nothing can hurt her. Only the princess of the ice has to go when her palace melts: then she says so at the
// next quiet moment and is gone in snow light, for she is in her cage again (rules/snow.js).
//   guest.id     who walks with you, or null       guest.visit({ id, a, line, talk })     a word, the first time a kiss on the cheek, and the question
//   guest.bring(id, from)     whom you asked comes along: the men of echo/vesper/hall.js
//   guest.near   something for the button: she herself, and the princess of the castle       guest.calm(on)     a fight begins or is over       guest.view     for the lens
import { createPack } from './pack.js';
import { createNav } from './nav.js';
import { charms } from './befriend.js';
import { MEN, TALE, guestOf } from './rules/tales.js';
import { isStanding } from './rules/snow.js';
import { drift, wide, ahead } from './tales/beside.js';
import { createTalk, lasts } from './tales/talk.js';
const { hypot, sin, cos, min, max, atan2, abs, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), nap = s => new Promise(r => setTimeout(r, s * 1000));
const YES = ['Will you come with me?', '你愿意和我一起走吗？'], NO = ['Another time', '下次吧'], STAY = ['Stay with me', '再陪我走走'], HOME = ['Time to go home', '该回家啦'], GO = ['Then I will go home now. Thank you for the walk!', '那我先回家啦，谢谢你陪我走走！'], ICE = ['I feel the ice calling me back ...', '我听见冰在呼唤我回去……'], ASK = ['It is a lovely day for a walk ...', '今天真适合出去走走……'];
const ALONG = [['It smells of summer here.', '这里有夏天的味道。'], ['Where shall we go next?', '接下来去哪儿？'], ['Your friend likes me, I think.', '你的小伙伴好像挺喜欢我。'], ['I had almost forgotten how far you can see from here.', '我都快忘了，从这里能看这么远。']];
export function createGuest(X) {
  const { W, C, w, me, p, ui, fx, look, store, save, t, audio, parts, land = 'isles', busy = () => false } = X, nav = createNav(C), charm = charms(w, nav), cid = charm.join(), talk = createTalk({ ui, t, w, me });
  let G = null, coming = null, closed = false, wait = 0, lost = 0, view = null, fighting = false, cheer = 0, calmFor = 0, along = 0, hold = null, inside = false, asking = false; const N = {}; let near = null;
  const tales = () => store.state.tales ?? {}, want = () => guestOf(tales(), store.now()), sound = (n, o) => (X.audio ?? audio)?.play?.(n, o), kissed = id => save.told('tl.k.' + id);

  // ------------------------------------------------------------ she comes, she goes
  async function come(id, from) {
    if (coming || closed) return; coming = id; try {
      const m = await import('./tales/figure.js'), B = await m.createFigure({ w, look, id }); if (closed || want()?.id !== id) { B.end(); coming = null; return; }
      const pack = createPack({ W, C, w, me, person: true, say: () => {}, beasts: { load: () => Promise.resolve(), ready: () => true, make: () => B, free: () => {} } }); if (from) (nav.hand ||= new Map()).set(id, { x: from.x, y: from.y, z: from.z, yaw: from.yaw });
      w.herOwn = true; G = { id, B, pack, air: 0, bye: 0, y: 0, vy: 0 }; pack.tight = inside; pack.set([{ id, species: id, stage: 0, temper: 'calm' }]); if (fighting) pack.calm(true);
    } catch (e) { console.warn('sky: she can not come along', e?.message); wait = 20; } coming = null;
  }
  function gone() { if (!G) return; const g = G; G = null; w.herOwn = false; parts.ride?.two?.let(g.B); g.pack.dispose(); g.B.end(); }
  const pos = () => G.B.root.position, seen = () => G?.pack.at(G.id);
  function goodbye(quick = false) { if (G?.held) X.parts.carry?.let(); if (!G || G.bye || G.melt) return; if (!seen()) return gone(); if (!G.air) lift(); if (G.sat) { parts.ride?.two?.let(G.B); G.sat = false; G.B.float(true); } G.bye = .001; if (!quick) { talk.say(G.B.P, G.B.words?.go || GO, 3.2); sound('note', { n: 7, on: 'bl', vol: .5 }); } if (want()?.id === G.id) store.do('tale', { home: true }).catch(() => {}); }
  function lift() { if (!G.pack.ride(G.id)) return false; G.air = .001; const q = pos(); G.x = q.x; G.y = q.y; G.z = q.z; G.yaw = G.B.yaw; G.B.float(true); return true; }

  const hold_ = on => { if (!G) return false; if (on) { if (G.held || G.air || G.bye || G.melt || !seen() || !G.pack.ride(G.id)) return false; return G.held = true; } if (!G.held) return false; G.held = false; const P = G.B.P; G.B.place(P.x, P.y, P.z, P.yaw); G.pack.ride(null); if (fighting) G.pack.calm(true); return true; }; // in your arms (carry.js)
  // under her umbrella: beside you as long as you glide, and then softly down
  function air(dt) {
    G.air += dt; const B = G.B, down = !aloft(), A = parts.ride?.two;
    if (!G.bye && A && !(w.herSnow && !G.sat) /* that place is for Eira while she is lost */ && A.want(B, G)) { G.sat = true; return; } if (G.sat) { G.sat = false; if (down) { G.air = G.high = 0; B.place(G.x, G.y, G.z, G.yaw); G.pack.ride(null); if (fighting) G.pack.calm(true); return; } B.float(true); } // behind you on your animal (ride_along.js)
    if (G.bye) { G.bye += dt; if (G.bye < 2.4) { const k = min(1, dt * 3.2); if (B.P.move !== 'wave' && G.bye < .3) B.P.play('wave', { once: true, then: () => B.P.play('float') }); G.yaw += wrap(atan2(me.x - G.x, me.z - G.z) - G.yaw) * k; G.y += dt * .25; const e = w.camera.matrixWorld.elements, h = hypot(e[8], e[10]) || 1, fx_ = -e[8] / h, fz_ = -e[10] / h, q = min(1, dt * 2.6); G.x += (me.x + fx_ * 1.9 - fz_ * .9 - G.x) * q; G.z += (me.z + fz_ * 1.9 + fx_ * .9 - G.z) * q; } else { const u = G.bye - 2.4; G.y += dt * (.6 + u * 1.5); G.x += dt * sin(G.yaw + 2.4) * u; G.z += dt * cos(G.yaw + 2.4) * u; B.fade(max(0, 1 - (u - 1.6) / 1.2)); if (u > 2.8) return gone(); } B.place(G.x, G.y, G.z, G.yaw); return; }
    const landed = drift(G, me, dt, { down, wide: wide(w, riding()), ahead: ahead(w), high: riding() ? .5 : .12, nav, fx }); B.place(G.x, G.y, G.z, G.yaw); if (!down) G.high = G.air;
    if (landed || down && G.air - (G.high || 0) > 6) { B.float(false); G.air = G.high = 0; G.pack.ride(null); if (fighting) G.pack.calm(true); } // over nothing: she is beside you again in a moment (pack.js)
  }
  const riding = () => !!parts.ride?.on, aloft = () => p.glide || riding() || G.hover;
  // no ground for her beside you (a mast, a narrow beam, a ledge): after a second she floats there, and as soon as there is room she walks again
  function room(dt) {
    const o = G.pack.list[0]; if (!o || G.held || G.bye || G.melt || p.dead > 0 || parts.resto?.ride) { lost = 0; return; }
    if (G.hover) { if ((lost -= dt) > 0) return; lost = .5; if (p.ground && nav.find(me.x, me.y, me.z, G.B.r, 1.5, 4.2, Math.random, o.b)) { G.hover = false; lost = 0; } return; }
    if (G.air || fighting || o.B && o.puff !== 2) { lost = 0; return; } if ((lost += dt) < 1.1) return; const x = me.x - cos(me.yaw) * 1.6, z = me.z + sin(me.yaw) * 1.6, y = me.y + .3;
    if (!o.B) { (nav.hand ||= new Map()).set(G.id, { x, y, z, yaw: me.yaw }); return; } G.B.place(x, y, z, me.yaw); if (lift()) { G.hover = true; G.B.fade(1); lost = .5; fx?.burst?.('puff', x, y + .8, z, { n: 4 }); }
  }
  // her palace has melted while she was with you: not in a fight, not on an animal, not in your arms. A word, snow light, and she is gone
  function melting(dt) {
    if (!G.melt) { if (!(calmFor > .6 && free() && !G.air && !G.held && !talk.on && seen()) || !G.pack.ride(G.id)) return; G.melt = .001; G.B.stop(); G.B.P.play('idle'); G.B.mood('worried'); talk.say(G.B.P, ICE, 3.6); sound('note', { n: 9, on: 'bl', vol: .5 }); return; }
    const q = pos(), was = G.melt; G.melt += dt; const u = G.melt - 3.4; G.B.place(q.x, q.y, q.z, G.B.yaw + wrap(atan2(me.x - q.x, me.z - q.z) - G.B.yaw) * min(1, dt * 4)); G.B.lookAt(me.x, me.y + 1.5, me.z);
    if (Math.floor(G.melt / .22) !== Math.floor(was / .22) && u > -.6) { fx?.burst?.(u < .7 ? 'glow' : 'fireflies', q.x, q.y + .3 + max(0, u) * .8, q.z, { n: 5, scale: .8 }); fx?.burst?.('puff', q.x, q.y + .2 + max(0, u) * .7, q.z, { n: 4, scale: .5 }); }
    if (u > 0) G.B.fade(max(0, 1 - u / 1.5)); if (u > 1.6) { gone(); store.do('tale', { home: true }).catch(() => {}); }
  }

  // ------------------------------------------------------------ a kiss on the cheek: two people, one lens, two seconds
  function around_(a, b, y) { // a bow in the line she walks, so she goes around the pot and not through it
    const l = hypot(b.x - a.x, b.z - a.z) || 1, X_ = -(b.z - a.z) / l, Z_ = (b.x - a.x) / l, hits = q => { let n = 0; for (let i = 1; i < 10; i++) { const u = i / 10, x = a.x + (b.x - a.x) * u + X_ * q * sin(u * PI), z = a.z + (b.z - a.z) * u + Z_ * q * sin(u * PI); for (const s of C.near(x, z)) if (!s.gone && s.kind !== 'land' && s.y > y + .3 && s.y - (s.h ?? 1) < y + 1.2 && (s.r ? hypot(x - s.x, z - s.z) < s.r + .22 : s.hx && abs(x - s.x) < s.hx + .2 && abs(z - s.z) < s.hz + .2)) n++; } return n; };
    let best = 0, least = 99; for (const q of [0, .7, -.7, 1.2, -1.2]) { const n = hits(q); if (n < least) { least = n; best = q; } } return { x: X_ * best, z: Z_ * best };
  }
  async function kiss(a) {
    // both a little towards the lens: you on one side, she on the side where she already stands, half a step behind your cheek
    const e = w.camera.matrixWorld.elements, to = atan2(e[12] - me.x, e[14] - me.z), side = (a.x - p.x) * cos(to) - (a.z - p.z) * sin(to) < 0 ? -1 : 1, yaw = to - side * .3; hold = { x: p.x, y: p.y, z: p.z, yaw, t: 0 }; view = { dist: 2.7, up: 1.35 };
    const x = p.x + cos(to) * .37 * side - sin(to) * .06, z = p.z - sin(to) * .37 * side - cos(to) * .06, face = atan2(p.x - x, p.z - z) + side * .35, from = { x: a.x, z: a.z }, bow = around_(from, { x, z }, a.y);
    a.look(me.x, me.y + 1.5, me.z); const n = max(6, min(26, hypot(x - a.x, z - a.z) * 16)); for (let i = 1; i <= n && !closed; i++) { const u = i / n, k = u * u * (3 - 2 * u), h = atan2(x - from.x, z - from.z); a.set(from.x + (x - from.x) * k + bow.x * sin(k * PI), p.y, from.z + (z - from.z) * k + bow.z * sin(k * PI), a.yaw + wrap((u > .75 ? face : h) - a.yaw) * .25); await nap(.034); } if (closed) return; a.set(x, p.y, z, face); await nap(.15);
    a.play('kiss', { once: true }); await nap(.62); if (closed) return; if (X.X) X.X.face = 'happy'; sound('pet', { vol: .7 }); charm.hearts(p.x + sin(yaw) * .1, p.y + 1.72, p.z + cos(yaw) * .1, 7, .26, .085); X.feel?.tick?.(18); await nap(1.35); if (X.X) X.X.face = undefined; view = null; hold = null; a.look(null);
  }
  async function back(a, home) { const bow = around_(a, home, home.y), n = max(8, min(60, hypot(home.x - a.x, home.z - a.z) * 18)), from = { x: a.x, y: a.y, z: a.z }, h = atan2(home.x - a.x, home.z - a.z); for (let i = 1; i <= n && !closed; i++) { const u = i / n, k = u * u * (3 - 2 * u); a.set(from.x + (home.x - from.x) * k + bow.x * sin(k * PI), from.y + (home.y - from.y) * k, from.z + (home.z - from.z) * k + bow.z * sin(k * PI), a.yaw + wrap((u > .85 ? home.yaw : h) - a.yaw) * .2); await nap(.034); } }
  async function visit({ id, a, line = null, talk: K = talk, gone: off = () => closed }) {
    if (asking || G?.bye || G?.melt) return; asking = true; const home = { x: a.x, y: a.y, z: a.z, yaw: a.yaw }; try {
      if (line) await K.say(a, line, lasts(t, line)); if (off() || fighting) return;
      if (!kissed(id) && !busy() && hypot(a.x - me.x, a.z - me.z) < 5 && abs(a.y - me.y) < 1.2 && p.ground) { await kiss(a); save.tell('tl.k.' + id); if (off()) return; }
      if (want()?.id !== id && !busy()) {
        if (await K.ask(a, ASK, [YES, NO])) { const from = { x: a.x, y: a.y, z: a.z, yaw: a.yaw }; if (G) goodbye(true); a.play('cheer', { once: true }); try { await store.do('tale', { walk: id }); if (!closed) { while (G && !closed) await nap(.2); await come(id, from); return; } } catch (e) { ui.say(t(e?.code === 'network' || !e?.code ? 'say.offline' : 'say.later'), { icon: 'heart' }); } }
      }
      if (!closed && hypot(a.x - home.x, a.z - home.z) > .3) await back(a, home);
    } finally { asking = false; hold = null; view = null; }
  }
  async function bring(id, from) { // you asked him yourself, so nobody asks again
    if (asking || closed || G?.bye) return false; if (want()?.id === id) return true; asking = true; try { if (G) goodbye(true); await store.do('tale', { walk: id }); while (G && !closed) await nap(.2); if (!closed) await come(id, from); return true; }
    catch (e) { ui.say(t(e?.code === 'network' || !e?.code ? 'say.offline' : 'say.later'), { icon: 'heart' }); return false; } finally { asking = false; }
  }
  // the princess of the sky castle: she climbed down long ago (echo/castle.js), and may come along too
  const castle = () => (land === 'castle' && save.told('cs.done') ? parts.resto?.A?.princess ?? null : null); let hid = false;
  function around() {
    near = null; if (asking || talk.asks || fighting || busy()) return; const put = (id, a, d, label, use) => { if (!near || d < near.d) near = Object.assign(N, { id, d, x: a.x, y: a.y, z: a.z, icon: 'person', label, name: t.of(TALE[id]?.who || G?.B.words?.who || ''), use }); };
    const c = castle(); if (c?.on && !hid && !c.taken) { const d = hypot(c.x - me.x, c.z - me.z); if (d < 2.6 && abs(c.y - me.y) < 1.7) put('braid', c, d, t('tl.talk'), () => { const l = TALE.braid.later; c.play('wave', { once: true }); visit({ id: 'braid', a: c, line: l[along++ % l.length] }); }); }
    if (G && !G.air && !G.held && !G.melt && seen() && calmFor > 1.2) { const q = pos(), d = hypot(q.x - me.x, q.z - me.z); if (d < 2.2 && abs(q.y - me.y) < 1.2) put(G.id, q, d + .7, t('tl.talk'), async () => { const g = G; asking = true; const r = await talk.ask(g.B.P, (L => L[along++ % L.length])(g.B.words?.along || ALONG), [STAY, HOME]); asking = false; if (r === false && G === g) goodbye(); }); }
  }
  const free = () => p.ground && !p.glide && !fighting && !busy() && !asking && !(p.dead > 0) && !p.rail && !p.vine && !parts.discover?.busy && !parts.trials?.run && !parts.resto?.busy && !parts.village?.busy && !parts.ride?.on && !parts.tales?.all?.some(o => o.step?.kind === 'route' && o.play?.state.length);
  return {
    get id() { return G && !G.bye && !G.melt ? G.id : null; }, get out() { return G?.id ?? null; }, // out: also while she waves and flies home, so there are never two of her
    get near() { return near; }, get busy() { return !!hold || talk.asks || asking && !fighting; }, get view() { return view; }, get figure() { return G?.B ?? null; }, get ready() { return !!G && !G.air && !G.bye && !G.melt && !G.held && !!seen(); }, get castle() { return hid ? null : castle(); }, hold: hold_, visit, bring, goodbye, talk,
    set tight(v) { inside = v; if (G) G.pack.tight = v; },
    calm(on) { fighting = on; cheer = 1.5; if (on) { talk.stop(); if (G) G.hover = false; } if (G && !G.air) G.pack.calm(on); },
    update(dt, now) {
      talk.update(dt); charm.update(dt, cid); calmFor = hypot(me.vx, me.vz) < .4 && p.ground ? calmFor + dt : 0;
      const g = want(), c = castle(); if (c && hid !== (G?.id === 'braid')) { hid = !hid; c.show(!hid); }
      if (hold) { hold.t += dt; Object.assign(p, { x: hold.x, z: hold.z, vx: 0, vz: 0 }); p.yaw = wrap(p.yaw + wrap(hold.yaw - p.yaw) * min(1, dt * 7)); if (hold.t > 6) hold = view = null; }
      if (!G) { if (g && !coming && !asking && (wait -= dt) <= 0) come(g.id); around(); return; }
      if (g?.id !== G.id && !G.bye) { if (G.id === 'ice' && !isStanding(tales().snow, store.now()) && !g) melting(dt); else goodbye(true); } // her ice has gone; or somebody else, or another page of yours sent her home
      if (!G) return; if (!G.air && !G.held && !G.melt && (p.glide || riding()) && !fighting && !G.bye && seen()) lift(); room(dt);
      G.pack.update(dt, now); if (G.air) air(dt); if (!G) return; if (fighting && !G.air && !G.held && (cheer -= dt) <= 0) { cheer = 3.5 + Math.random() * 3; G.B.cheer(); } G.B.update(dt); around();
    },
    stop() { talk.stop(); }, dispose() { closed = true; talk.dispose(); gone(); },
  };
}

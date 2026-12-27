// WOLKENTUIN: a princess who walks with you for a while. Who may ask whom, and how long she stays: rules/tales.js, the server keeps it. She follows as your
// own animals do (pack.js, on your other side), comes down beside you under her own umbrella when you glide, steps aside and cheers when you fight, and
// after about ten minutes of play she says goodbye; never in the middle of something. She never fights and nothing can hurt her.
//   guest.id     who walks with you, or null       guest.visit({ id, a, line, talk })     a word, the first time a kiss on the cheek, and the question
//   guest.bring(id, from)     whom you asked comes along: the men of echo/vesper/hall.js
//   guest.near   something for the button: she herself, and the princess of the castle       guest.calm(on)     a fight begins or is over       guest.view     for the lens
import { createPack } from './pack.js';
import { createNav } from './nav.js';
import { charms } from './befriend.js';
import { MEN, TALE, guestOf, restOf } from './rules/tales.js';
import { createTalk, lasts } from './tales/talk.js';
const { hypot, sin, cos, min, max, atan2, abs, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), nap = s => new Promise(r => setTimeout(r, s * 1000));
const YES = ['Will you come with me?', '你愿意和我一起走吗？'], NO = ['Another time', '下次吧'], STAY = ['Stay with me', '再陪我走走'], HOME = ['Time to go home', '该回家啦'], GO = ['I have to go home now. Thank you for the walk!', '我该回家了，谢谢你陪我走走！'], ASK = ['It is a lovely day for a walk ...', '今天真适合出去走走……'];
const ALONG = [['It smells of summer here.', '这里有夏天的味道。'], ['Where shall we go next?', '接下来去哪儿？'], ['Your friend likes me, I think.', '你的小伙伴好像挺喜欢我。'], ['I had almost forgotten how far you can see from here.', '我都快忘了，从这里能看这么远。']];
export function createGuest(X) {
  const { W, C, w, me, p, ui, fx, look, store, save, t, audio, parts, land = 'isles', busy = () => false } = X, nav = createNav(C), charm = charms(w, nav), cid = charm.join(), talk = createTalk({ ui, t, w, me });
  let G = null, coming = null, closed = false, T = 0, spent = 0, wait = 0, view = null, fighting = false, cheer = 0, calmFor = 0, along = 0, hold = null, inside = false, asking = false; const N = {}; let near = null;
  const tales = () => store.state.tales ?? {}, want = () => guestOf(tales()), sound = (n, o) => (X.audio ?? audio)?.play?.(n, o), kissed = id => save.told('tl.k.' + id);

  // ------------------------------------------------------------ she comes, she goes
  async function come(id, from) {
    if (coming || closed) return; coming = id; try {
      const m = await import('./tales/figure.js'), B = await m.createFigure({ w, look, id }); if (closed || want()?.id !== id) { B.end(); coming = null; return; }
      const pack = createPack({ W, C, w, me, person: true, say: () => {}, beasts: { load: () => Promise.resolve(), ready: () => true, make: () => B, free: () => {} } }); if (from) (nav.hand ||= new Map()).set(id, { x: from.x, y: from.y, z: from.z, yaw: from.yaw });
      w.herOwn = true; G = { id, B, pack, air: 0, bye: 0, y: 0, vy: 0 }; pack.tight = inside; pack.set([{ id, species: id, stage: 0, temper: 'calm' }]); if (fighting) pack.calm(true);
    } catch (e) { console.warn('sky: she can not come along', e?.message); wait = 20; } coming = null;
  }
  function gone() { if (!G) return; const g = G; G = null; w.herOwn = false; g.pack.dispose(); g.B.end(); }
  const pos = () => G.B.root.position, seen = () => G?.pack.at(G.id);
  function goodbye(quick = false) { if (G?.held) X.parts.carry?.let(); if (!G || G.bye) return; if (!seen()) return gone(); if (!G.air) lift(); G.bye = .001; if (!quick) { talk.say(G.B.P, G.B.words?.go || GO, 3.2); sound('note', { n: 7, on: 'bl', vol: .5 }); } if (want()?.id === G.id) store.do('tale', { home: true }).catch(() => {}); }
  function lift() { if (!G.pack.ride(G.id)) return false; G.air = .001; const q = pos(); G.x = q.x; G.y = q.y; G.z = q.z; G.yaw = G.B.yaw; G.B.float(true); return true; }

  const hold_ = on => { if (!G) return false; if (on) { if (G.held || G.air || G.bye || !seen() || !G.pack.ride(G.id)) return false; return G.held = true; } if (!G.held) return false; G.held = false; const P = G.B.P; G.B.place(P.x, P.y, P.z, P.yaw); G.pack.ride(null); if (fighting) G.pack.calm(true); return true; }; // in your arms (carry.js)
  // under her umbrella: beside you as long as you glide, and then softly down
  function air(dt) {
    G.air += dt; const B = G.B, down = !p.glide || G.away; let k = min(1, dt * 3.2);
    if (G.bye) { G.bye += dt; if (G.bye < 2.4) { if (B.P.move !== 'wave' && G.bye < .3) B.P.play('wave', { once: true, then: () => B.P.play('float') }); G.yaw += wrap(atan2(me.x - G.x, me.z - G.z) - G.yaw) * k; G.y += dt * .25; const e = w.camera.matrixWorld.elements, h = hypot(e[8], e[10]) || 1, fx_ = -e[8] / h, fz_ = -e[10] / h, q = min(1, dt * 2.6); G.x += (me.x + fx_ * 1.9 - fz_ * .9 - G.x) * q; G.z += (me.z + fz_ * 1.9 + fx_ * .9 - G.z) * q; } else { const u = G.bye - 2.4; G.y += dt * (.6 + u * 1.5); G.x += dt * sin(G.yaw + 2.4) * u; G.z += dt * cos(G.yaw + 2.4) * u; B.fade(max(0, 1 - (u - 1.6) / 1.2)); if (u > 2.8) return gone(); } B.place(G.x, G.y, G.z, G.yaw); return; }
    const far = hypot(me.x - G.x, me.z - G.z); if (far > 14 || abs(me.y - G.y) > 14) { G.x = me.x - cos(me.yaw) * 1.6; G.z = me.z + sin(me.yaw) * 1.6; G.y = me.y + 1; fx?.burst?.('puff', G.x, G.y + .8, G.z, { n: 4 }); }
    const s = me.yaw, tx = me.x - cos(s) * 1.6 + sin(s) * .7, tz = me.z + sin(s) * 1.6 + cos(s) * .7, floor = nav.floor(G.x, G.z, G.y + .4); let ty = me.y + .12 + .12 * sin(T * 1.7);
    if (down) ty = floor > -1e8 ? floor : me.y; k = min(1, dt * (far > 3 ? 5 : 3.2)); const vx = (tx - G.x) * k, vz = (tz - G.z) * k; G.x += vx; G.z += vz; G.y += max(-dt * 4.5, min(dt * 9, (ty - G.y) * (down ? 1 : k))); if (floor > -1e8 && G.y < floor) G.y = floor;
    G.yaw = wrap(G.yaw + wrap(s - G.yaw) * min(1, dt * 4)); B.place(G.x, G.y, G.z, G.yaw); if (down && floor > -1e8 && G.y - floor < .06) { B.float(false); G.air = 0; G.away = false; G.pack.ride(null); fx?.burst?.('puff', G.x, G.y + .05, G.z, { n: 3, scale: .6 }); }
    else if (down && G.air > 6) { G.air = 0; B.float(false); G.pack.ride(null); } // over nothing: she is beside you again in a moment (pack.js)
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
    if (asking || G?.bye) return; asking = true; const home = { x: a.x, y: a.y, z: a.z, yaw: a.yaw }; try {
      if (line) await K.say(a, line, lasts(t, line)); if (off() || fighting) return;
      if (!kissed(id) && !busy() && hypot(a.x - me.x, a.z - me.z) < 5 && abs(a.y - me.y) < 1.2 && p.ground) { await kiss(a); save.tell('tl.k.' + id); if (off()) return; }
      if (want()?.id !== id && !restOf(tales(), id, store.now()) && !busy()) {
        if (await K.ask(a, ASK, [YES, NO])) { const from = { x: a.x, y: a.y, z: a.z, yaw: a.yaw }; if (G) goodbye(true); a.play('cheer', { once: true }); try { await store.do('tale', { walk: id }); spent = 0; if (!closed) { while (G && !closed) await nap(.2); await come(id, from); return; } } catch (e) { ui.say(t(e?.code === 'tired' ? 'tl.tired' : e?.code === 'network' || !e?.code ? 'say.offline' : 'say.later'), { icon: 'heart' }); } }
      }
      if (!closed && hypot(a.x - home.x, a.z - home.z) > .3) await back(a, home);
    } finally { asking = false; hold = null; view = null; }
  }
  async function bring(id, from) { // you asked him yourself, so nobody asks again
    if (asking || closed || G?.bye) return false; if (want()?.id === id) return true; asking = true; try { if (G) goodbye(true); await store.do('tale', { walk: id }); spent = 0; while (G && !closed) await nap(.2); if (!closed) await come(id, from); return true; }
    catch (e) { ui.say(t(e?.code === 'tired' ? (Object.hasOwn(MEN, id) ? 'say.later' : 'tl.tired') : e?.code === 'network' || !e?.code ? 'say.offline' : 'say.later'), { icon: 'heart' }); return false; } finally { asking = false; }
  }
  // the princess of the sky castle: she climbed down long ago (echo/castle.js), and may come along too
  const castle = () => (land === 'castle' && save.told('cs.done') ? parts.resto?.A?.princess ?? null : null); let hid = false;
  function around() {
    near = null; if (asking || talk.asks || fighting || busy()) return; const put = (id, a, d, label, use) => { if (!near || d < near.d) near = Object.assign(N, { id, d, x: a.x, y: a.y, z: a.z, icon: 'person', label, name: t.of(TALE[id]?.who || G?.B.words?.who || ''), use }); };
    const c = castle(); if (c?.on && !hid && !c.taken) { const d = hypot(c.x - me.x, c.z - me.z); if (d < 2.6 && abs(c.y - me.y) < 1.7) put('braid', c, d, t('tl.talk'), () => { const l = TALE.braid.later; c.play('wave', { once: true }); visit({ id: 'braid', a: c, line: l[along++ % l.length] }); }); }
    if (G && !G.air && !G.held && seen() && calmFor > 1.2) { const q = pos(), d = hypot(q.x - me.x, q.z - me.z); if (d < 2.2 && abs(q.y - me.y) < 1.2) put(G.id, q, d + .7, t('tl.talk'), async () => { const g = G; asking = true; const r = await talk.ask(g.B.P, (L => L[along++ % L.length])(g.B.words?.along || ALONG), [STAY, HOME]); asking = false; if (r === false && G === g) goodbye(); }); }
  }
  const free = () => p.ground && !p.glide && !fighting && !busy() && !asking && !(p.dead > 0) && !p.rail && !p.vine && !parts.trials?.run && !parts.resto?.busy && !parts.village?.busy && !parts.discover?.busy && !parts.ride?.on && !parts.tales?.all?.some(o => o.step?.kind === 'route' && o.play?.state.length);
  function tell(k = 0) { if (spent < 1 || !want()) return; const s = Math.round(spent); spent = k; store.do('tale', { spent: s }).catch(() => { spent += s; }); }
  let every = 30;
  return {
    get id() { return G && !G.bye ? G.id : null; }, get out() { return G?.id ?? null; }, // out: also while she waves and flies home, so there are never two of her
    get near() { return near; }, get busy() { return !!hold || talk.asks || asking && !fighting; }, get view() { return view; }, get figure() { return G?.B ?? null; }, get ready() { return !!G && !G.air && !G.bye && !G.held && !!seen(); }, get castle() { return hid ? null : castle(); }, hold: hold_, get left() { const g = want(); return g ? max(0, g.left - spent) : 0; }, visit, bring, goodbye, talk,
    set tight(v) { inside = v; if (G) G.pack.tight = v; },
    calm(on) { fighting = on; cheer = 1.5; if (on) talk.stop(); if (G && !G.air) G.pack.calm(on); },
    update(dt, now) {
      T += dt; talk.update(dt); charm.update(dt, cid); calmFor = hypot(me.vx, me.vz) < .4 && p.ground ? calmFor + dt : 0;
      const g = want(), c = castle(); if (c && hid !== (G?.id === 'braid')) { hid = !hid; c.show(!hid); }
      if (hold) { hold.t += dt; Object.assign(p, { x: hold.x, z: hold.z, vx: 0, vz: 0 }); p.yaw = wrap(p.yaw + wrap(hold.yaw - p.yaw) * min(1, dt * 7)); if (hold.t > 6) hold = view = null; }
      if (!G) { if (g && !coming && !asking && (wait -= dt) <= 0) come(g.id); around(); return; }
      if (!g && !G.bye || g && g.id !== G.id && !G.bye) goodbye(true); // somebody else, or another page of yours sent her home
      if (g && !G.bye) { spent += dt; if ((every -= dt) <= 0) { every = 30; tell(); } if (g.left - spent <= 0 && calmFor > .6 && free() && seen() && !G.held) goodbye(); }
      if (!G) return; if (!G.air && !G.held && p.glide && !fighting && !G.bye && seen()) lift();
      G.pack.update(dt, now); if (G.air) air(dt); if (!G) return; if (fighting && !G.air && !G.held && (cheer -= dt) <= 0) { cheer = 3.5 + Math.random() * 3; G.B.cheer(); } G.B.update(dt); around();
    },
    stop() { talk.stop(); }, dispose() { closed = true; tell(); talk.dispose(); gone(); },
  };
}

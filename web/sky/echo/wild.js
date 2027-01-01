// WOLKENTUIN, the wild ones: they graze, nap under a tree, chase a butterfly, play tag, look for a dry place when it rains
// and notice you. What they do when you come near depends on their temper: a curious one comes to look when you stand still,
// a proud one stays where it is, a shy one only lets you come if you walk slowly.
//
//   const wild = createWild({ W, C, w, beasts, me, sky, say })
//   wild.set(wildsAt(now, C.homes))   as often as you like; who is new comes, who has left walks off
//   wild.update(dt, t)                every picture
//   wild.near                         { wild, B, d } the one you could stroke or challenge now, or null (one object, used again and again)
//   wild.take(id)                     it became a friend: it goes to your companions (pack.js) or in a trail of light to the camp
//   wild.fell(id)                     beaten in a fight: it is gone, at once
//   wild.scare(id)                    it did not want to (yet): it hops away, turns round and says goodbye
//   help(key)                         a word of help for the player ('say.shy'), a key of texts.js
//   sky() -> { phase, weather }       skyAt() of rules/clock.js; without it I look at the clock myself
//   say(kind, o)                      sounds: 'notice' 'call' 'happy' 'eat' 'yawn' 'hop' 'splash' with { species, x, y, z }; without it they go into W.ev as { type: 'echo', kind }
import { nextOf, placeAt } from './march.js'; // the patrols of the Horned Kingdom
import { createNav, actor, plan, drop, idle, gaze, feel, act, live, show, comes, dice, clamp, wrap, TAU } from './nav.js';
import { charms } from './befriend.js';
import { BY_ID, TEMPERS, isFoe } from './rules/species.js';
import { skyAt } from './rules/clock.js';
import { oneOf, LIFE } from './rules/wilds.js';
import { createOff } from './bands_show.js';
import { HERDS } from './reach.js';
import { createHerds } from './herd.js'; // PACKS
import { createLife } from './herd_life.js'; // LIFE
import { createRespawn, createYards, unseen, AWAY, POLITE, KEEP_OFF } from './respawn.js'; // RESPAWN
import { thinFor } from '../combat/view_inside.js';
import { turnOf, diceFor, napOf, nearest, LONG } from './same_wild.js';

const SOON = 86, COME = 60, RISE = 30 /* who climbs out of the lava waits till you are near enough to see it */, GONE = 74, FAR = 30, MOST = { high: 10, medium: 8, low: 6 }; // metres: get the model, appear, disappear; how many at once
const NIGHT = { lampio: 1, oeli: 1, trommo: 0.5, lumi: 1, inkra: 1, vonkel: 0.5, dakko: 0.5 }, WETTISH = { lampio: 0.5, sleet: 0.5, lotil: 1, zegella: 1, kwaki: 1, porsela: 1, zijdra: 1, inkra: 1, dakko: 1 }; // who likes the night, who likes rain
const PACE = { quad: [1, 4.6], hopper: [1.3, 5.4], bird: [0.85, 3.8], crab: [0.6, 2.7], slide: [0.55, 2.3], float: [1, 4], flyer: [1.6, 6], serpent: [1.2, 5] }; // walk and run of a small one
export const bodyOf = (id, stage = 0) => { const s = BY_ID[id], f = s?.stages[stage] || s?.stages[0] || { size: 0.5, r: 0.35 }, p = s?.foe ? s.pace || [.62, 2.4] /* THE HERD: heavy hooves */ : PACE[s?.rig] || PACE.quad, k = 0.75 + f.size * 0.45, wing = s?.rig === 'flyer' || s?.rig === 'float' || s?.rig === 'serpent'; return { r: f.r, h: f.size, walk: p[0] * k, run: p[1] * k, wing, wet: s?.rig === 'crab' || s?.rig === 'float' || s?.rig === 'serpent', draft: s?.rig === 'crab' ? 0.22 : -0.04 }; };
export const voice = (W, say) => say || ((kind, o) => { W.ev?.push({ type: 'echo', kind, id: null, ...o }); });
export const heaven = sky => { let s = null, t = -9; return at => { if (at - t > 1 || at < t) { t = at; s = (typeof sky === 'function' ? sky() : sky) || skyAt(Date.now()); } return s; }; };
// is this place in the picture? With a wide edge, so nobody sees the moment itself
export function sight(w) {
  const c = w?.camera; return (x, y, z, r = 1.5) => { const e = c?.matrixWorld?.elements; if (!e) return false; const dx = x - e[12], dy = y - e[13], dz = z - e[14], f = -(dx * e[8] + dy * e[9] + dz * e[10]); if (f < -r) return false; const s = Math.abs(dx * e[0] + dy * e[1] + dz * e[2]), u = Math.abs(dx * e[4] + dy * e[5] + dz * e[6]), k = Math.tan((c.fov || 50) * Math.PI / 360); return s < f * k * (c.aspect || 1) * 1.1 + r && u < f * k * 1.1 + r; };
}

export function createWild({ W, C, w, beasts, me, sky = null, say = null, help = null, same = null }) {
  const nav = createNav(C), off_road = createOff(C, nav), list = new Map(), homes = new Map((C.homes || []).map(h => [h.id, h])), tell = voice(W, say), now = heaven(sky), seen = sight(w), charm = charms(w, nav), cid = charm.join(), herds = createHerds({ nav, off: off_road, sky: () => now(T) }), Y = { wild: null, B: null, d: 0 }; // Y: the answer of `near`
  let who = me, whoStill = 0, whoPace = 0; // the person an animal looks at: you, or a friend who is nearer (same_wild.js)
  const fallen = new Map(), OVER = 3 /* PACKS: so many more than MOST may be there, for a pack is shown whole or not at all */, AWHILE = 40 /* a beaten pack */, REST = 15, SHOW = 14, ROOM = 7, CLOSE = 4, NIGH = 2.5, SOFT = 17, LATER = 7, ABOVE = 2; let late = false; // BUSY: when who fell; so many seconds nobody comes back there; after so many more also while you look; never nearer to you than this; from here on it may come softly while you look; who comes first: one of every home before the second of any, and who is on your own floor
  let kept = null, keptT = 0, close = null, still = 0, pace = 0, turn = 0, T = 0, alive = 0;
  const sound = (o, kind, vol = 1) => tell(kind, { species: o.wild.species, stage: o.wild.stage || 0, x: o.b.x, y: o.b.y, z: o.b.z, vol });

  const placeOf = q => isFoe(q.species) ? q.home + '.' + q.slot : oneOf(q.id); // THE HERD: a guard keeps his post when the next six minutes begin: the same body with a new id, not a second one that pushes him off it
  function set(l) {
    for (const o of list.values()) o.here = false; late = false; const slots = new Map(); for (const o of list.values()) if (o.wild.life != null) slots.set(placeOf(o.wild), o);
    for (const q of l) { const o = list.get(q.id); if (o) { o.here = true; o.wild = q; if (o.over) { o.over = o.bye = false; if (o.B) { quit(o); o.want = 1; } } /* TOGETHER: it had just turned to go when a friend began to fight it */ if (o.slow && !o.B) o.rest = Math.min(o.rest, (inYard(q) ? yards : respawn).left(q) ?? o.rest); /* RESPAWN: by the shared clock, also after a pause or on a slow phone */ continue; } const home = q.place ?? homes.get(q.home); if (!home || !BY_ID[q.species]) continue;
      const old = q.life != null && slots.get(placeOf(q)); if (old && follow(old, q)) continue; const left = ours(q, home) ? respawn.left(q) : inYard(q) ? yards.left(q) : null; // RESPAWN
      list.set(q.id, actor({ wild: q, home, here: true, B: null, b: null, R: dice(q.seed ^ 0x51ab), aware: 0, trust: 0, calm: 0, next: 0, back: q.life != null || left != null || !!q.place /* of a tale: you stand there already, so it walks in */, rest: left != null ? left : q.place ? 2 - SHOW : q.life == null || ours(q, home) ? 0 : Math.max(0, (q.herd ? AWHILE : REST) - (T - (fallen.get(placeOf(q)) ?? -99))), slow: left != null, young: 0, mode: '', mt: 0, mate: null, bug: -1, run: 0, met: false, dt: 0, tick: 0, wait: 0, bye: false, told: 0, temper: TEMPERS[q.temper] || TEMPERS.calm })); }
    staying();
    for (const [id, o] of list) if (!o.here && !o.bye && (!o.held || o.won && o.lent)) { /* never out of a fight or a song: it goes at the next round, when you are done */ if (!o.B) list.delete(id); else leave(o); }
  }
  // A yard of the demon castle gets another group every 90 seconds, of other kinds and another number, so nobody can take over a body. While you are near the group that stands there it stays a while
  // (its ticket is good for another 90 seconds), and the next one waits until all of them have gone: never two groups in one yard
  function staying() { if (!same?.with) for (const o of list.values()) if (!o.here && inYard(o.wild) && o.B && !o.bye && !o.lent && clock() - o.wild.until < LIFE * .6 && Math.hypot(o.home.x - me.x, o.home.y - me.y, o.home.z - me.z) < 24) o.here = late = true; }
  const taken = o => { for (const q of list.values()) if (q.B && q.wild.home === o.wild.home && lifeOf(q.wild) !== lifeOf(o.wild)) return true; return false; };
  // BUSY: the next life of an animal that nobody beat: it stays where it is and only gets its new id. While it fights, or you are close to it (the ticket
  // of the service is for the old id, which is good for another 90 seconds), that waits. -> true: nobody new is needed
  function follow(o, q) {
    if (q.since < o.wild.since) { if (o.inCombat) return false; list.delete(o.wild.id); o.wild = q; o.here = true; o.won = false; if (!o.lent) o.bye = false; list.set(q.id, o); return true; } // TOGETHER: a friend still fights the life before this one (same_fight.js)
    const over = clock() - o.wild.until, near = o.near2 < 16 || q.herd && mates(o).some(m => m.near2 < 16 || m.inCombat) /* PACKS: the next life is for all of them at once */; if (!o.bye && !o.out && (o.inCombat || o.held && !o.lent || o.lent && !o.won && over < LIFE * 0.9 || near && o.B && !o.lent && !same?.with /* with friends everybody gets the next one at the same moment */ && over < LIFE * 0.6)) { o.here = true; late = true; return true; }
    if (o.lent || o.bye || o.gift || o.inCombat) { if (o.lent) { vanish(o); list.delete(o.wild.id); if (!o.won) ended(q, AWAY - REST); } return false; }
    list.delete(o.wild.id); o.wild = q; o.here = true; list.set(q.id, o); return true;
  }
  // TOGETHER: a phone shows only a few at once. Friends who stand together count from the middle of their group, so they get the same few; else each from himself
  const hub = { x: 0, y: 0, z: 0, on: false }, GROUP = 26;
  function middle() { hub.on = false; if (!same?.with) return; let n = 1, x = me.x, y = me.y, z = me.z; for (const f of same.folk) if (Math.hypot(f.x - me.x, f.z - me.z) < GROUP) { n++; x += f.x; y += f.y; z += f.z; } if (n < 2) return; hub.on = true; hub.x = x / n; hub.y = y / n; hub.z = z / n; }
  const turnFor = (o, d, dy) => { if (hub.on) { const h = o.home; d = Math.hypot(h.x - hub.x, h.y - hub.y, h.z - hub.z); dy = h.y - hub.y; } return (o.back ? d + Math.abs(dy) * ABOVE + o.wild.slot * (o.wild.demon || many(o) || o.wild.tale ? .01 /* a group is whole before the next one comes */ : LATER) : d) - (guards(o) || o.wild.tale /* STORY: they are what you came for */ ? HERD : 0); }; // BUSY
  // AFAR (a play test, 27-12-2026: on a slow phone the pack you walk to was missing at 40, 28 and 20 metres, while the few places went to animals behind you and to who lives alone): packs go before
  // who lives alone, and what you walk to goes before what is behind you. Not for who stands close by, and beside friends the side you walk to does not count: they have to choose the same ones. A better phone has places enough
  const AFAR = { back: 30, alone: 16, near: 10, edge: [.68, .4] /* from the edge of the picture on, 47 to 66 degrees aside, it counts as behind you */ }, ahead = { x: 0, z: 0, px: NaN, pz: NaN, fresh: 0 };
  function facing(dt) { // where you walk, not where you look: who only looks round sees nobody come and go. Put down somewhere else: what you look at then
    const e = w.camera?.matrixWorld?.elements, x = me.x - ahead.px, z = me.z - ahead.pz, n = Math.hypot(x, z), far = !(n < 6); ahead.px = me.x; ahead.pz = me.z; if (far) ahead.fresh = 1.5; /* the lens still has to turn */ else ahead.fresh -= dt; if (ahead.fresh > 0) { const m = e ? Math.hypot(e[8], e[10]) : 0; ahead.x = m > .05 ? -e[8] / m : 0; ahead.z = m > .05 ? -e[10] / m : 0; return; }
    if (n < dt * .6 || !dt) return; const k = Math.min(1, dt * .8); ahead.x += (x / n - ahead.x) * k; ahead.z += (z / n - ahead.z) * k;
  }
  function rank(o, d, dy) { const h = o.home, far = clamp(((hub.on ? Math.hypot(h.x - hub.x, h.y - hub.y, h.z - hub.z) : d) - AFAR.near) / 10, 0, 1); let v = turnFor(o, d, dy); if (w.tier !== 'low' || !far || guards(o) || o.wild.demon || o.wild.tale) return v; if (!(many(o) > 1)) v += AFAR.alone * far; if (!hub.on) { const x = o.home.x - me.x, z = o.home.z - me.z, n = Math.hypot(x, z) || 1; const m = Math.hypot(ahead.x, ahead.z); if (m > .3) v += AFAR.back * far * clamp((AFAR.edge[0] - (x * ahead.x + z * ahead.z) / n / m) / (AFAR.edge[0] - AFAR.edge[1]), 0, 1); } return v; }
  // PACKS
  const life = createLife({ nav, clock: () => clock(), sound }), planOf = o => herds.plan(o.wild, o.home, clock()); // LIFE: what they do before you come
  const mates = o => { const l = []; if (o.wild.herd) for (const q of list.values()) if (q !== o && q.home === o.home) l.push(q); return l; };
  const LATE = [5, 12, 9]; // PLACE: the few places on a slow phone were taken when you came near: such a pack fades in softly after so many seconds although you look, first from SOFT metres, later from so near; and who stands farther away makes room for it sooner
  const fits = (o, max) => alive < max && !(many(o) > max + OVER - alive) || many(o) > 1 && alive < max + OVER && kin(o).some(m => m.B) || o.wild.tale && alive < max + OVER || inYard(o.wild) && alive < max + OVER && yardUp(o) /* the fifth of a yard found no place, and came when you had won: it seemed to be back at once */;
  // LIGHT: on the lightest setting a pack that you come to has the picture to itself: who lives alone further off stays away, and the others are in a simpler form (beasts.js), and what stands further off too (world.js: brawl)
  let lot = false; function crowd() { let n = 0; if (w.tier === 'low') for (const o of list.values()) if ((o.wild.herd > 1 && o.wild.chief || isFoe(o.wild.species) && !o.wild.slot && o.home.slots > 1) && o.B && Math.hypot(o.home.x - me.x, o.home.y - me.y, o.home.z - me.z) < (lot ? 27 : 22)) n = o.wild.herd || o.home.slots; if (lot !== !!n) { lot = !!n; beasts.spare = lot; } return lot; }
  function together(o) { // what the pack does now, each at its own place in it
    const P = herds.spot(o, clock()), G = planOf(o); if (life.go(o, G, P)) return; if (!P) { plan(o, 'do', 'sit', 3); return; } const d = Math.hypot(P.x - o.b.x, P.z - o.b.z), t = Math.min(P.left, 3 + o.R() * 3), wet = ['rain', 'storm'].includes(now(T).weather);
    if (d > .5) plan(o, 'go', P.x, d > 6 ? o.b.run * .6 : o.b.walk * (o.wild.chief ? .85 : 1.05), P.z);
    if (P.act === 'sleep') { if (o.pose !== 'sleep') plan(o, 'do', 'sit', .8 + o.wild.slot * .5); plan(o, 'do', 'sleep', P.left); }
    else if (P.act === 'graze' && !wet) { plan(o, 'do', 'eat', t); plan(o, 'run', q => { if (q.near2 < 14) sound(q, 'eat', .4); }); plan(o, 'wait', .3 + o.R() * .8); }
    else if (P.act === 'watch' || o.wild.chief && P.act === 'roam') { const a = P.yaw + o.R() - .5; plan(o, 'look', o.b.x + Math.sin(a) * 6, o.b.y + .8, o.b.z + Math.cos(a) * 6, 1.4 + o.R()); plan(o, 'do', 'look', 0); }
    else if (P.act === 'roam') plan(o, 'turn', P.cx, 0, P.cz, 1 + o.R()); else plan(o, 'do', 'sit', t);
  }
  const many = o => o.wild.herd || (o.home.roam && o.home.slots > 1 ? o.home.slots : 0); // of how many it is one: their packs have no leader and no `herd`, but they come and go as a pack
  const kin = o => { const l = []; if (many(o)) for (const q of list.values()) if (q !== o && q.home === o.home) l.push(q); return l; };
  const guards = o => isFoe(o.wild.species) && !o.home.roam; // packs of foes that roam a land (places/foes.js) wait their turn like every other pack; they had pushed out the one you walked to
  const HERD = 20, yardUp = o => { for (const q of list.values()) if (q !== o && q.B && !q.bye && q.wild.home === o.wild.home) return true; return false; }, brawling = o => { if (isFoe(o.wild.species) || inYard(o.wild)) for (const q of list.values()) if (q.inCombat && q.home === o.home) return true; return false; }; // THE HERD: it is there with all of them, before who only lives near; and nobody of it turns up in the middle of a fight
  const clock = () => (same?.now ? same.now() : Date.now());
  // RESPAWN: a beaten one is back two minutes after its own defeat (respawn.js). The gate with a door of its own and who belongs to a tale keep their own rules; a yard of the demon castle stays empty for six minutes (createYards)
  let shelf = null; try { shelf = globalThis.window?.localStorage ?? null; } catch { /* closed */ }
  const respawn = createRespawn({ now: () => clock(), memory: shelf }), ours = (q, home) => !!home && !home.closed && !q.place && !q.demon && !q.elder && !q.tale && !q.boss;
  const yards = createYards({ now: () => clock(), memory: shelf }), inYard = q => !!q.yard && !!q.place, lifeOf = q => q.id.split('.').slice(-2).join(), groupOf = q => q.home + '.' + lifeOf(q), downs = new Map() /* group -> places of who fell */, shared = new Set() /* groups that a friend fought */;
  const quiet = (o, d) => (inYard(o.wild) ? unseen(o.rest, d, seen(o.home.x, o.home.y + .8, o.home.z, (o.home.half || 5) + 1)) : d > KEEP_OFF || o.rest < -POLITE);
  function cleared(q) { // who has no body when the last one falls did not fight along: he waits too, or he would seem to be back at once
    const all = [...list.values()].filter(o => o.wild.home === q.home && o.wild.id !== q.id), up = all.filter(o => o.B && !(o.won && o.lent) && lifeOf(o.wild) === lifeOf(q)), key = groupOf(q), n = downs.get(key)?.add(q.slot) || new Set([q.slot]); downs.delete(key); downs.set(key, n); if (downs.size > 12) downs.delete(downs.keys().next().value);
    // TOGETHER: on the page of who began it one of the group had no body yet, so it was in nobody's fight; here it stood there. All the others are beaten: it goes too, and the yard is empty for everybody
    const over = shared.has(key) && up.length < n.size && up.every(o => !o.fought && !o.inCombat && !o.lent); yards.fell(q, over ? [] : up.map(o => o.wild.slot)); if (over) for (const o of up) if (!o.bye) { leave(o); o.over = false; /* also while it is still on the list */ }
    for (const o of all) if (!o.B) { const left = yards.left(o.wild); if (left != null) { o.rest = left; o.back = o.slow = true; } }
  }
  function ended(q, already = 0) { // who fell, and who is on the list for that place already waits as long
    if (inYard(q)) { cleared(q); return; } const home = homes.get(q.home); if (!ours(q, home)) { if (q.life != null) fallen.set(placeOf(q), T); return; } respawn.fell(q, already);
    for (const o of list.values()) if (!o.B && o.home === home && o.wild.id !== q.id) { const left = respawn.left(o.wild); if (left != null) { o.rest = Math.max(o.rest, left); o.back = o.slow = true; } }
  }
  const find = id => list.get(id) || (typeof id === 'string' && [...list.values()].find(o => o.wild.life != null && oneOf(o.wild.id) === oneOf(id))) || null; // whoever it is, in whatever life
  // BUSY: you stand on its own place, or nearly. It comes from a few steps off, on your floor, with an open way home, out of the picture when that can be
  const off = (x, y, z) => Math.hypot(x - me.x, y - me.y, z - me.z), room = o => (o.rest < -SHOW * 2.5 ? ROOM - 3 : o.rest < -SHOW * 1.5 ? ROOM - 2 : ROOM); // a small room has no seven metres
  // Q: its own place; the middle of its home can be a pool or a rock that nobody walks to
  function besides(o, b, Q) {
    const h = Q, least = room(o); let best = null; const m = o.wild.herd > 1 && mates(o).find(q => q.B && !q.bye && !q.out); /* WHOLE: a pack comes in from one side, together */ if (m) for (let i = 0; i < 14; i++) { const P = nav.find(m.b.x, m.b.y, m.b.z, b.r, 1, 4, o.R, b, 3); if (!P || Math.abs(P.y - h.y) > 1.5 || off(P.x, P.y, P.z) < least) continue; const at = { x: P.x, y: P.y, z: P.z }; nav.put(b, at.x, at.y, at.z); if (nav.straight(b, h.x, h.z)) return at; }
    for (let i = 0; i < 16; i++) {
      const P = nav.find(h.x, h.y, h.z, b.r, 3, 12, o.R, b, 3); if (!P || Math.abs(P.y - h.y) > 1.5 || off(P.x, P.y, P.z) < least) continue; const at = { x: P.x, y: P.y, z: P.z }; nav.put(b, at.x, at.y, at.z);
      if (!nav.straight(b, h.x, h.z)) continue; if (!seen(at.x, at.y + 0.4, at.z)) return at; best = at; } if (o.rest >= -SHOW) return null; if (best) return best;
    // a pool, a ledge: no straight way leads in from outside. Then in its own home, where it could have come at first too, as far from you as it can and never nearer than CLOSE
    // INDOORS (a home on wood): a kitchen has no four metres. Then nearer, but in the room with you, and never in the grass behind its wall
    const inside = o.home.kind === 'wood', way = P => { if (!inside) return true; nav.put(b, P.x, P.y, P.z); return nav.straight(b, h.x, h.z); }; let most = inside ? NIGH : CLOSE, same = !inside;
    for (let i = 0; i < 40; i++) { const P = nav.find(o.home.x, o.home.y, o.home.z, b.r, 0, Math.max(4, o.home.r * 1.5), o.R, b, 3), d = P && Math.abs(P.y - h.y) < 1.5 ? off(P.x, P.y, P.z) : 0; if (d <= (inside ? NIGH : most)) continue;
      const w = way(P); if (!w && (same || d <= CLOSE || Math.abs(P.y - h.y) > .3) || w === same && d <= most) continue; best = { x: P.x, y: P.y, z: P.z }; most = d; same = w; } if (best) nav.put(b, best.x, best.y, best.z); return best;
  }
  function appear(o, by = null) { // by: a place for certain, when it finds none itself (bring)
    const h = o.home, q = o.wild, B = beasts.make(q.species, q.stage || 0, { hue: q.hue || 'plain' }); if (!B) return; const f = bodyOf(q.species, q.stage); f.r = B.r || f.r; f.h = B.h || f.h;
    const b = nav.join({ ...f, tag: 'wild', x: h.x, y: h.y, z: h.z, yaw: o.R() * TAU }), a = (q.slot || 0) * 2.3 + o.R(); let P = atPost(o) || q.herd && herds.spot(o, clock()) || h.path && onPath(o, b) || off_road(h.x + Math.sin(a) * h.r * 0.5, h.y, h.z + Math.cos(a) * h.r * 0.5, b.r, 0, h.r, o.R, b, 24) || nav.find(h.x, h.y, h.z, b.r, 0, h.r * 2.4, o.R, b, 40), own = P && { x: P.x, y: P.y, z: P.z }; let near = P && o.back && off(P.x, P.y, P.z) < room(o) + 0.5; if (near) P = besides(o, b, own);
    if (by) { P = by; near = false; } const at_ = postOf(o); if (at_ && !near) { P = atPost(o); own = h; } /* you stand on its post: it comes from the side and walks there */ if (!P) { nav.leave(b); beasts.free(B); o.wait = near ? 2 : 5; return; }
    let at = P; if (same?.with && !q.herd) { at = { ...P }; o.b = b; const q = spot(o, true); if (q && !(o.back && off(q.x, q.y, q.z) < ROOM)) at = q; o.turn = null; } nav.put(b, at.x, at.y, at.z, at_ ? at_[2] : b.yaw); o.b = b; o.B = B; o.young = o.slow ? 2 : 0; if (o.slow && inYard(q)) { yards.back(q); for (const m of list.values()) if (m.wild.home === q.home) m.slow = false; } o.slow = false; /* RESPAWN: it only looks round at first */ b.o = o; o.fade = 0; o.want = 1; o.shown = -1; o.pose = ''; o.mood = ''; if (q.chief) B.scale?.(BY_ID[q.species].wild ? 1.3 : 1.15); B.mate = q.herd > 1 && !q.chief; w.scene?.add(B.root); alive++; if (B.root) B.root.visible = false; drop(o); o.next = 0; o.mode = ''; o.come = 0; if (h.enter && !o.wild.statue && !by /* brought into a fight: it is there at once */) { comes(o); w.fx?.burst(h.enter === 'wall' ? 'puff' : 'steam', b.x + (h.enter === 'wall' ? 0 : o.cx), b.y + .2, b.z + (h.enter === 'wall' ? 0 : o.cz), { n: 4 }); } if (near) plan(o, 'go', own.x, f.walk, own.z);
    if (h.kind === 'air' && b.wing) { b.up = 1.2; b.lift = 1.2; }
  }
  // THE HERD: a home with `posts` ([x, z, yaw] for each of its places): guards. They stand there and look out; come near, and they cross their poles and lower them at you
  const onPath = (o, b) => { const p = placeAt(o.home, o.wild.slot, clock()); return nav.find(p.x, o.home.y, p.z, b.r, 0, .8, o.R, b, 20); };
  const postOf = o => o.home.posts?.[o.wild.slot] || null, atPost = o => { const q = postOf(o); return q && { x: q[0], y: o.home.y, z: q[1] }; }, BARS = ['bar_l', 'bar_r', 'bar_m'], BAR = 11.5;
  function watch(o, d) {
    const q = postOf(o); if (!q) return false; const b = o.b, off = Math.hypot(b.x - q[0], b.z - q[1]), dy = Math.abs(who.y - b.y), bar = BARS[o.wild.slot % 3];
    if (off > .55) { if (o.B.what === bar) o.B.do('idle'); if (idle(o) && !b.going) plan(o, 'go', q[0], b.walk * 1.7, q[1]); return true; }
    if (d < (o.bar ? BAR + 2 : BAR) && dy < 3) { gaze(o, who.x, who.y + 1.1, who.z); if (o.B.what !== bar && !o.B.busy) { if (!o.bar) { quit(o); sound(o, 'call', .8); } o.bar = true; feel(o, 'keen'); o.B.do(bar); } if (o.B.what === bar && idle(o) && o.B.now?.hold !== undefined) nav.turn(b, who.x, who.z); return true; }
    if (o.bar) { o.bar = false; o.B.do('idle'); feel(o, 'calm'); }
    if (idle(o) && (o.next -= .016) <= 0) { plan(o, 'turn', b.x + Math.sin(q[2]) * 5, 0, b.z + Math.cos(q[2]) * 5, .8); if (o.R() < .5) plan(o, 'do', 'look', 0); o.next = 4 + o.R() * 5; } return true;
  }
  function vanish(o) { if (!o.B) return; if (o.bug >= 0) { charm.flit(o.bug, false); o.bug = -1; } nav.leave(o.b); w.scene?.remove(o.B.root); beasts.free(o.B); o.B = o.b = null; alive--; if (o.mate) { o.mate.mate = null; o.mate = null; } if (close === o) close = null; }

  // ---------------------------------------------------------- by itself
  const roam = o => o.home.r * 1.7 + 1.5;
  function wander(o, far = 1, k = 1) { const h = o.home, P = off_road(h.x, h.y, h.z, o.b.r, 0, roam(o) * far, o.R, o.b); if (!P) return false; plan(o, 'look', P.x, P.y + o.b.h * 0.5, P.z, 0.35 + o.R() * 0.5); plan(o, 'go', P.x, o.b.walk * k * (0.85 + o.R() * 0.3), P.z); return true; }
  const DOES = { // what it may do when nobody disturbs it, and how gladly
    graze: { p: (o, s) => (o.kind === 'float' || o.kind === 'serpent' ? 0.3 : 3) * (s.phase === 'morning' ? 1.6 : 1), go(o) { const b = o.b; for (let i = 0; i < 2 + o.R() * 2; i++) { const P = off_road(b.x, b.y, b.z, b.r, 0.5, 1.8, o.R, b); if (P && Math.hypot(P.x - o.home.x, P.z - o.home.z) < roam(o)) plan(o, 'go', P.x, b.walk * 0.7, P.z); plan(o, 'do', 'eat', 1.8 + o.R() * 2); plan(o, 'run', q => { if (q.near2 < 14) sound(q, 'eat', 0.5); }); plan(o, 'wait', 0.3 + o.R() * 0.8); } } },
    stroll: { p: () => 2, go(o) { wander(o); plan(o, 'do', 'look', 0); } },
    gaze: { p: () => 1, go(o) { const a = o.R() * TAU; plan(o, 'look', o.b.x + Math.sin(a) * 6, o.b.y + 0.4 + o.R() * 2, o.b.z + Math.cos(a) * 6, 1.4 + o.R()); plan(o, 'do', 'look', 0); } },
    sit: { p: (o, s) => (s.phase === 'dusk' ? 1.6 : 0.8), go(o) { plan(o, 'do', 'sit', 5 + o.R() * 7); } },
    nap: { p: (o, s) => { const n = NIGHT[o.wild.species] || 0; return s.phase === 'night' ? 5 * (1 - n) + 0.05 : s.phase === 'noon' ? 0.9 + n * 5 : s.phase === 'morning' ? 0.3 + n * 5 : n * 1.5; }, go(o) { const h = o.home, c = nav.cover(h.x, h.z, h.r * 2 + 4); if (c) { const a = Math.atan2(h.x - c.x, h.z - c.z) + (o.R() - 0.5), P = nav.find(c.x + Math.sin(a) * 1.7, h.y, c.z + Math.cos(a) * 1.7, o.b.r, 0, 1, o.R, o.b); if (P) plan(o, 'go', P.x, o.b.walk * 0.8, P.z); } plan(o, 'do', 'sit', 1.6); plan(o, 'run', q => { if (q.near2 < 14) sound(q, 'yawn', 0.5); }); plan(o, 'do', 'sleep', 22 + o.R() * 30); plan(o, 'do', 'wake', 1.4); plan(o, 'do', 'look', 0); } },
    bug: { p: (o, s) => (s.phase === 'night' || s.weather === 'rain' || s.weather === 'storm' || o.near2 > 34 ? 0 : o.wild.temper === 'playful' ? 2.4 : 0.9), go(o) { o.mode = 'bug'; o.mt = 7 + o.R() * 5; } },
    tag: { p: (o, s) => (o.near2 > 40 || s.phase === 'night' ? 0 : 2.6), go(o) { const m = mateOf(o); if (!m) return; for (const q of [o, m]) { drop(q); q.mode = 'tag'; q.mt = 9 + o.R() * 5; } o.mate = m; m.mate = o; o.lead = true; m.lead = false; plan(o, 'do', 'play', 0.9); plan(m, 'do', 'play', 0.9); } },
    soar: { p: o => (o.kind === 'flyer' && o.home.kind !== 'wood' ? 4 : 0), go(o) { o.mode = 'soar'; o.mt = 14 + o.R() * 12; o.turn = o.R() < 0.5 ? 1 : -1; } },
    swim: { p: o => (o.b.wet && o.home.kind === 'water' ? 3 : 0), go(o) { wander(o, 0.7, 0.8); wander(o, 0.7, 0.8); plan(o, 'do', 'happy', 0); plan(o, 'run', q => splash(q)); } },
    joy: { p: (o, s) => (WETTISH[o.wild.species] && (s.weather === 'rain' || s.weather === 'storm') ? 3 : 0.4), go(o) { plan(o, 'do', 'happy', 0); plan(o, 'run', q => sound(q, 'happy', 0.6)); wander(o, 0.6, 1.3); } },
  };
  const APART = new Set(['nap', 'bug', 'tag']), /* together: a sleep has its own turns, and the two games hang on how near you are */ NAMES = Object.keys(DOES), STERN = new Set(['graze', 'stroll', 'gaze']) /* THE HERD: they keep watch, no games and no sleep */, weigh = new Float64Array(NAMES.length);
  const splash = o => { if (nav.deep(o.b.x, o.b.z, nav.floor(o.b.x, o.b.z, o.b.y + 0.3)) > 0.05) { w.fx?.burst('water', o.b.x, o.b.y + 0.05, o.b.z, { scale: 0.45 }); sound(o, 'splash', 0.5); } };
  function mateOf(o) { for (const q of list.values()) if (q !== o && q.B && q.home === o.home && !q.mode && !q.mate && q.aware < 0.3 && q.pose !== 'sleep' && q.want === 1) return q; return null; }
  function choose(o, s) {
    if (o.wild.herd) { together(o); return; } // PACKS
    if (hides(o)) { plan(o, 'do', 'sit', 40); return; }
    if (o.home.path) { const P = nextOf(o.home, o.wild.slot, o.b, clock()); if (P) plan(o, 'go', P.x, P.far ? o.b.run * .55 : o.b.walk * (o.wild.slot ? 1.08 : 1), P.z); else { const a = o.R() * TAU; plan(o, 'turn', o.b.x + Math.sin(a) * 5, 0, o.b.z + Math.cos(a) * 5, .8); plan(o, 'do', 'look', 0); } return; } // a patrol (march.js)
    const wet = s.weather === 'rain' || s.weather === 'storm';
    if (wet && !WETTISH[o.wild.species] && !o.b.wet && !isFoe(o.wild.species)) { shelter(o); return; }
    let sum = 0; for (let i = 0; i < NAMES.length; i++) sum += weigh[i] = ((same?.with && APART.has(NAMES[i])) || isFoe(o.wild.species) && !STERN.has(NAMES[i]) ? 0 : Math.max(0, DOES[NAMES[i]].p(o, s)) * (o.last === i ? 0.35 : 1)); let r = o.R() * sum, i = 0; while (i < NAMES.length - 1 && (r -= weigh[i]) > 0) i++; o.last = i; DOES[NAMES[i]].go(o);
  }
  // while you play together: the place of this turn, the same on every phone, and then off to it. A sleep is under its tree and lasts a few turns
  const hides = o => !!BY_ID[o.wild.species].hides && !o.anger && !o.inCombat; // ONLY TO FIGHT: a wreck in the sand, one of the reeds
  const napping = (o, k) => { if (isFoe(o.wild.species)) return false; const s = now(T), n = DOES.nap.p(o, s) * 1.6; return !(s.weather === 'rain' || s.weather === 'storm') && napOf(o.wild.seed, k, n / (n + 6)); };
  function spot(o, only = false) {
    const own = postOf(o); if (own) return only ? { x: own[0], y: o.home.y, z: own[1] } : null;
    const k = BY_ID[o.wild.species].hides ? 0 /* it keeps its place */ : turnOf(o.wild.seed, same.now()), nap = napping(o, k), h = o.home; o.R = diceFor(o.wild.seed, nap ? Math.floor(k / LONG) : k); const c = nap && nav.cover(h.x, h.z, h.r * 2 + 4), a = c ? Math.atan2(h.x - c.x, h.z - c.z) + (o.R() - 0.5) : 0;
    const P = c && nav.find(c.x + Math.sin(a) * 1.7, h.y, c.z + Math.cos(a) * 1.7, o.b.r, 0, 1, o.R, o.b) || off_road(h.x, h.y, h.z, o.b.r, 0, roam(o), o.R, o.b, 24); if (only || !P) return P && { x: P.x, y: P.y, z: P.z };
    const x = P.x, z = P.z, d = Math.hypot(x - o.b.x, z - o.b.z); if (nap && o.pose === 'sleep' && d < 1.5) return null; if (o.mode) quit(o); else drop(o); o.last = -1; o.next = 0;
    if (d > 0.4) plan(o, 'go', x, d > 7 ? o.b.run * 0.6 : o.b.walk, z); if (nap) { plan(o, 'do', 'sit', 1.6); plan(o, 'do', 'sleep', 70); } return null;
  }
  function shelter(o) {
    const b = o.b, h = o.home, c = nav.cover(h.x, h.z, h.r * 2 + 9); if (c && Math.hypot(c.x - b.x, c.z - b.z) > 2.6) { const P = nav.find(c.x, h.y, c.z, b.r, 0.7, 2.3, o.R, b, 20); if (P && nav.straight(b, P.x, P.z, 22)) { plan(o, 'go', P.x, b.run * 0.6, P.z); plan(o, 'do', 'happy', 0); plan(o, 'do', 'sit', 8 + o.R() * 8); return; } }
    plan(o, 'do', 'sit', 6 + o.R() * 8); plan(o, 'do', 'look', 0);
  }
  // games that go on from picture to picture
  function playing(o, dt) {
    const b = o.b, h = o.home; o.mt -= dt;
    if (o.mode === 'tag') {
      const m = o.mate; if (!m || !m.B || o.mt <= 0) { if (m) { m.mode = ''; m.mate = null; drop(m); nav.turn(m.b, b.x, b.z); plan(m, 'do', 'happy', 0); } o.mode = ''; o.mate = null; drop(o); if (m) { plan(o, 'turn', m.b.x, 0, m.b.z, 0.8); plan(o, 'do', 'happy', 0); plan(o, 'do', 'sit', 3); sound(o, 'happy', 0.6); } return; }
      if (!idle(o)) { live(nav, o, dt, me); return; }
      if (o.lead) { if (!b.going || b.stuck > 0.5) { const P = nav.find(h.x, h.y, h.z, b.r, h.r * 0.4, roam(o), o.R, b); if (P) nav.go(b, P.x, P.z, b.run * 0.62); } }
      else { const d = Math.hypot(m.b.x - b.x, m.b.z - b.z); nav.go(b, m.b.x, m.b.z, d < b.r + m.b.r + 0.7 ? b.walk : b.run * 0.68); if (d < b.r + m.b.r + 0.55 && o.mt > 1.5) { o.lead = true; m.lead = false; nav.stop(m.b); nav.stop(b); plan(m, 'do', 'hop', 0.7); w.fx?.burst('puff', (b.x + m.b.x) / 2, b.y + 0.2, (b.z + m.b.z) / 2, { n: 3, scale: 0.6 }); } }
      gaze(o, m.b.x, m.b.y + m.b.h * 0.6, m.b.z);
    } else if (o.mode === 'bug') {
      if (o.bug < 0) { o.bug = charm.flit(-1, true); if (o.bug < 0) { o.mode = ''; return; } o.ba = o.R() * TAU; }
      o.ba += dt * (0.55 + 0.35 * Math.sin(T * 1.3 + o.ba)); const r = h.r * (0.7 + 0.35 * Math.sin(o.ba * 1.7)), x = h.x + Math.sin(o.ba) * r, z = h.z + Math.cos(o.ba) * r, y = Math.max(h.y, b.y) + b.h + 0.35 + 0.25 * Math.sin(T * 2.7); charm.flit(o.bug, true, x, y, z); gaze(o, x, y, z); const d = Math.hypot(x - b.x, z - b.z);
      if (o.mt <= 0) { charm.flit(o.bug, false); o.bug = -1; o.mode = ''; nav.stop(b); drop(o); plan(o, 'look', x, y + 2, z, 1); plan(o, 'do', o.R() < 0.5 ? 'happy' : 'sit', 2); return; }
      if ((o.hopT = (o.hopT || 0) - dt) <= 0 && d < b.r + 0.75 && !o.B.busy) { o.hopT = 1.6 + o.R(); nav.stop(b); o.B.do('hop'); if (o.near2 < 16) sound(o, 'hop', 0.4); } else if (!o.B.busy) { if (d > b.r + 0.35 && nav.free(x, h.y + 0.5, z, b.r, b)) nav.go(b, x, z, d > 2 ? b.run * 0.5 : b.walk); else nav.stop(b); }
    } else if (o.mode === 'soar') { // a round in the air, and then down again
      const far = o.home.r + 3.4, a = Math.atan2(b.x - h.x, b.z - h.z) + 0.75 * o.turn; b.up = o.mt > 2.5 ? 2.2 + 1.1 * Math.sin(T * 0.4 + b.id) : 0.35; nav.go(b, h.x + Math.sin(a) * (o.mt > 2.5 ? far : 1), h.z + Math.cos(a) * (o.mt > 2.5 ? far : 1), o.mt > 2.5 ? b.run * 0.62 : b.walk);
      if (o.mt <= 0) { const ok = nav.floor(b.x, b.z, b.y) > -1e9 && (b.wing = false, nav.free(b.x, b.y, b.z, b.r, b)); b.wing = true; if (ok || o.mt < -9) { b.up = 0; o.mode = ''; nav.stop(b); drop(o); plan(o, 'wait', 1.4); plan(o, 'do', 'look', 0); } else if (nav.floor(h.x, h.z, h.y + 0.4) > -1e9) nav.go(b, h.x, h.z, b.walk); }
    }
  }
  const quit = o => { if (o.bug >= 0) { charm.flit(o.bug, false); o.bug = -1; } if (o.mate) { const m = o.mate; m.mate = null; m.mode = ''; o.mate = null; } if (o.mode === 'soar') o.b.up = 0.0; life.down(o); o.mode = ''; drop(o); };

  // ---------------------------------------------------------- and with you
  function meet(o, dt, d) {
    const b = o.b, e = o.temper, near = e.near, dx = b.x - who.x, dz = b.z - who.z, quick = whoPace > 3.4, sleeping = o.pose === 'sleep'; if (hides(o)) return false;
    // asleep it hears you late; awake it feels you coming
    const reach = sleeping ? (quick ? near * 0.7 : 2) : near * (quick ? 1.25 : 1); o.aware = clamp(o.aware + (d < reach ? dt * (0.9 + (1 - d / reach) * 2.2) : -dt * 0.35)); o.met = o.aware > 0.02 && (o.met || o.aware >= 0.5); if (!o.met) return false;
    const eye = who.y + 1.1;
    if (!o.told) { // the moment it sees you: ears up, still for a second
      o.told = 1; quit(o); if (sleeping) { plan(o, 'do', 'wake', 1.1); } plan(o, 'look', who.x, eye, who.z, 0.9); plan(o, 'do', 'look', 0.8); sound(o, 'notice', 0.8); feel(o, e.bold < 0 ? 'worried' : e.bold > 0.5 ? 'keen' : 'calm'); o.next = 1.5; return true;
    }
    if (d < near * 1.6 && !sleeping) gaze(o, who.x, eye, who.z);
    if (isFoe(o.wild.species)) { if (idle(o) && (o.next -= dt) <= 0) { plan(o, 'turn', who.x, 0, who.z, 1); feel(o, 'keen'); if (o.R() < 0.35) { plan(o, 'do', 'call', 0); sound(o, 'call', 0.8); } else plan(o, 'do', 'idle', 0.8); o.next = 2 + o.R() * 2.5; } return true; } // THE HERD: it stands and stares you down
    if (e.bold < 0) { // shy: slow and still make it trust you, a run makes it go
      if (quick && d < near * 0.9) { o.trust = Math.max(0, o.trust - dt * (o.glad ? 0.22 : 1.5)); if (!o.glad && o.run <= 0 && d < near * 0.75) { flee(o, near + 3); if (who === me) help?.('say.shy'); } } // once it likes you, a few quick steps are fine
      else if (d < near * 1.2) o.trust = clamp(o.trust + dt * (whoPace < 0.5 ? 0.3 : 0.17)); o.run -= dt;
      const room = near * (0.95 - 0.8 * o.trust);
      if (o.trust > 0.85 && !o.glad) { o.glad = true; drop(o); feel(o, 'happy'); plan(o, 'turn', who.x, 0, who.z, 0.9); plan(o, 'do', 'happy', 0); sound(o, 'happy', 0.7); o.next = 1.2; }
      if (o.glad && whoStill > 0.7 && d > 2.2 && idle(o) && (o.next -= dt) <= 0 && leash(o, who.x, who.z)) { const go = d > 4.5 ? d * 0.45 : d - 1.7; plan(o, 'go', b.x - dx / d * go, b.walk * 1.2, b.z - dz / d * go); plan(o, 'do', 'look', 0.7); o.next = 0.4 + o.R() * 0.6; } // you stood still: now it comes to you
      if (o.trust < 0.4) { if (o.glad) feel(o, 'worried'); o.glad = false; }
      if (d < room - 0.5 && !b.going && o.run <= 0) { const a = Math.atan2(dx, dz) + (o.R() - 0.5) * 0.9, l = 1.6 + o.R(), x = b.x + Math.sin(a) * l, z = b.z + Math.cos(a) * l; drop(o); if (leash(o, x, z) && nav.straight(b, x, z)) { plan(o, 'go', x, b.walk * 1.15, z); plan(o, 'turn', who.x, 0, who.z, 0.7); } else { flee(o, near); if (quick && who === me) help?.('say.shy'); /* LIFE: no room for a step aside: it runs at once, and you hear why */ } }
    } else if (e.bold > 0.3) { // curious: stands, looks, comes closer in two goes, sniffs
      if (quick && d < 2.6 && o.run <= 0) { o.run = 1.4; const a = Math.atan2(dx, dz), x = b.x + Math.sin(a) * 1.8, z = b.z + Math.cos(a) * 1.8; if (nav.straight(b, x, z)) { drop(o); plan(o, 'go', x, b.run * 0.6, z); plan(o, 'turn', who.x, 0, who.z, 0.6); } } o.run -= dt;
      if (idle(o) && (o.next -= dt) <= 0) {
        if (whoStill > 0.7 && d > 2.3 && leash(o, who.x, who.z)) { const go = d > 4.2 ? d * 0.5 : d - 1.75, x = b.x - dx / d * go, z = b.z - dz / d * go; plan(o, 'go', x, b.walk * (e.bold > 0.8 ? 1.7 : 1.2), z); plan(o, 'do', 'look', 0.8); o.next = 0.3 + o.R() * 0.6; }
        else if (d < 2.6 && whoStill > 0.7) { plan(o, 'turn', who.x, 0, who.z, 0.7); if (e.bold > 0.8 && o.R() < 0.45) { const a = Math.atan2(dx, dz) + (o.R() < 0.5 ? 1 : -1) * 1.5, x = who.x + Math.sin(a) * 2.1, z = who.z + Math.cos(a) * 2.1; plan(o, 'go', x, b.run * 0.45, z); plan(o, 'turn', who.x, 0, who.z, 0.7); plan(o, 'do', 'play', 0); } else plan(o, 'do', o.R() < 0.6 ? 'happy' : 'sit', o.R() < 0.6 ? 0 : 3); if (o.R() < 0.6) sound(o, 'happy', 0.6); feel(o, 'happy'); o.next = 1 + o.R() * 1.6; }
        else { plan(o, 'turn', who.x, 0, who.z, 0.8); o.next = 0.8 + o.R(); }
      }
    } else if (o.wild.temper === 'proud') { // does not give way, and lets you know it
      if (idle(o) && (o.next -= dt) <= 0) { plan(o, 'turn', who.x, 0, who.z, 1); if (d < 3.6 && o.R() < 0.6) { plan(o, 'do', 'call', 0); sound(o, 'call', 0.8); feel(o, 'keen'); } else plan(o, 'do', 'idle', 0.8); o.next = 1.6 + o.R() * 2; }
    } else if (idle(o) && (o.next -= dt) <= 0) { if (d < 2.4) { plan(o, 'turn', who.x, 0, who.z, 0.9); plan(o, 'do', o.R() < 0.5 ? 'happy' : 'sit', 2); feel(o, 'happy'); o.next = 2 + o.R() * 2; } else { DOES[o.R() < 0.7 ? 'graze' : 'gaze'].go(o); o.next = 0.5; } } // calm: goes on with its meal
    return true;
  }
  const leash = (o, x, z) => Math.hypot(x - o.home.x, z - o.home.z) < o.home.r * 2 + 7;
  function flee(o, far) { // to the place round its home that is best away from you
    const b = o.b, h = o.home; let best = null, m = -9; for (let i = 0; i < 9; i++) { const P = nav.find(h.x, h.y, h.z, b.r, h.r * 0.5, h.r * 2 + 4, o.R, b, 3); if (!P) continue; const l = Math.hypot(P.x - who.x, P.z - who.z), v = Math.min(l, far + 3) - (Math.abs(wrap(Math.atan2(P.x - b.x, P.z - b.z) - Math.atan2(b.x - who.x, b.z - who.z))) > 1.8 ? 5 : 0); if (v > m) { m = v; best = { x: P.x, z: P.z }; } }
    o.run = 1.8; quit(o); if (!best) return; plan(o, 'go', best.x, b.run * 0.9, best.z); plan(o, 'turn', who.x, 0, who.z, 0.7); plan(o, 'do', 'look', 0.8); sound(o, 'notice', 0.7); feel(o, 'worried'); w.fx?.burst('puff', b.x, b.y + 0.1, b.z, { n: 3, scale: 0.6 });
  }
  function leave(o) { // its time is over: a last look, and off it goes
    o.bye = o.over = true; o.byeT = 0; quit(o); if (o.near2 < 12) { plan(o, 'look', me.x, me.y + 1.1, me.z, 0.8); plan(o, 'do', 'call', 0); } away(o);
  }
  function away(o) { const b = o.b; let best = null, m = -1; for (let i = 0; i < 12; i++) { const P = nav.find(b.x, b.y, b.z, b.r, 5, 13, o.R, b, 2); if (!P) continue; const l = Math.hypot(P.x - me.x, P.z - me.z); if (l > m && (l > 6 || i > 6)) { m = l; best = { x: P.x, z: P.z }; } } if (best) plan(o, 'go', best.x, b.walk * 1.6, best.z); else plan(o, 'wait', 1); }

  // ---------------------------------------------------------- every picture
  function update(dt, t) {
    T += dt; pace += (Math.hypot(me.vx || 0, me.vz || 0) - pace) * Math.min(1, dt * 9); still = pace < 0.4 ? still + dt : 0; middle(); const s = now(t ?? T), max = Math.max(3, (MOST[w.tier] || 7) - Math.max(0, (nav.guests || 0) - 1)); crowd();
    const more = HERDS * (w.reach || 0); /* REACH */ turn++; // near the camp your own creatures come first
    let best = null, bd = 3.6, wait = null, wd = Infinity, last = null, ld = 0, leaving = 0; facing(dt); let brawl = null; if (w.tier === 'low') for (const o of list.values()) if (o.inCombat) { brawl = o.home; break; } // AFAR: while you fight on the lightest setting, who lives elsewhere and stands further off goes, and comes back after it
    if (kept) { keptT -= dt; let all = true; for (const o of list.values()) if (o.home === kept && !o.B && !o.bye) all = false; if (all || keptT <= 0) kept = null; } // AFAR: a place that was made free is for those it was made free for
    for (const [id, o] of list) {
      const b = o.b, whole = many(o) ? Math.hypot(o.home.x - me.x, o.home.z - me.z, o.home.y - me.y) : 0, dx = (b ? b.x : o.home.x) - me.x, dz = (b ? b.z : o.home.z) - me.z, dy = (b ? b.y : o.home.y) - me.y, d = Math.sqrt(dx * dx + dz * dz + dy * dy); o.near2 = d; o.kind ||= BY_ID[o.wild.species].rig;
      if (!o.B) { if (o.bye) { list.delete(id); continue; } o.due = d < COME + more ? (o.due || 0) + dt : 0; /* PLACE */ if (o.won && o.lent || brawling(o) || inYard(o.wild) && taken(o) || o.home.closed?.(o)) continue; if (d < SOON + more && !beasts.ready(o.wild.species)) { if (!o.asked) { o.asked = true; Promise.resolve(beasts.load(o.wild.species)).catch(() => { o.asked = false; }); } } else if ((!o.back || (o.rest -= dt) <= 0) && d < (o.home.enter && !same?.with && !(o.slow && inYard(o.wild)) ? RISE : COME + more) && (!o.slow || quiet(o, d)) /* RESPAWN: not beside you */ && !(lot && !many(o) && !o.wild.tale /* STORY: who stands before a hidden princess counts as a pack */ && d > (isFoe(o.wild.species) ? 17 /* further off it would be sent away again at once, and had pushed a pack out for that */ : 13)) && (!kept || o.home === kept) && rank(o, whole || d, dy) < wd && (o.wait -= dt) <= 0 && (d > (o.back ? SOFT : FAR) || o.back && same?.with /* at the same moment for everybody: it only fades in */ || o.back && o.rest < -SHOW || many(o) && (o.due > LATE[0] && d > SOFT || o.due > LATE[1] && d > LATE[2]) /* PLACE */ || !seen(o.home.x, o.home.y + 0.4, o.home.z, o.home.r + 1.5))) { wait = o; wd = rank(o, whole || d, dy); } continue; }
      if (o.young > 0) o.young -= dt;
      if (o.inCombat) continue; // the field encounter owns this rig, including its capture animation
      if (o.out || o.want === 0) leaving++; else if (!(o.wild.tale && d < 34 + Math.abs(dy))) { const v = rank(o, whole || d, dy); if (v > ld) { ld = v; last = o; } } // AFAR: who already goes makes room, nobody else has to
      o.dt += dt; if (d > 34 && (turn + b.id) % (d > 50 ? 3 : 2)) continue; const st = Math.min(0.1, o.dt); o.dt = 0; // far away: fewer steps
      if (o.won && o.lent && o.fade <= 0) { vanish(o); continue; } // a friend beat it: it takes no place among the few that you see
      if (o.gift) { gift(o, st); if (!o.B) list.delete(id); continue; }
      if (o.bye) { o.byeT += st; if ((!seen(b.x, b.y + 0.3, b.z, 1) || d > 26 || d < 6 && o.byeT > 2.5 /* nobody can hit it any more: it does not stand before you like that */ || o.byeT > (same?.with || inYard(o.wild) /* it cannot leave its yard */ ? 5 : 30)) && o.byeT > 0.4) o.want = 0; else if (idle(o)) away(o); live(nav, o, st, me); if (o.fade <= 0) { vanish(o); list.delete(id); continue; } }
      else if (d > GONE + more) { o.want = 0; if (o.fade <= 0 || !seen(b.x, b.y, b.z)) { vanish(o); continue; } }
      else {
        if (nav.song?.r && !o.held && !o.out && Math.hypot(b.x - nav.song.x, b.z - nav.song.z) < nav.song.r) { quit(o); o.out = true; away(o); } // two are playing here: it trots off and leaves them the room
        if (!o.wild.tale && (lot && !many(o) && !guards(o) && d > (isFoe(o.wild.species) ? 27 : 18) /* let in at 17: one that walks up and down there came and went */ || brawl && o.home !== brawl && d > 16 && !isFoe(o.wild.species)) && !o.held && o !== close) { o.out = true; if (brawl) for (const m of mates(o)) if (m.B && !m.held && !m.inCombat) m.out = true; } // LIGHT
        if (o.out && o.fade <= 0) { vanish(o); o.out = false; o.wait = 6; continue; } o.want = o.out || o.lent ? 0 : 1; if (o.lent) o.held = true;
        who = same?.with ? nearest(me, same.folk, b) : me; whoPace = who === me ? pace : who.pace || 0; whoStill = who === me ? still : who.still || 0; const busy = o.held || !o.wild.statue && (watch(o, who === me ? d : Math.hypot(who.x - b.x, who.z - b.z)) || meet(o, st, who === me ? d : Math.hypot(who.x - b.x, who.y - b.y, who.z - b.z))); if (o.held || o.wild.statue /* CASTLE: it does not stir */) { live(nav, o, st, me); } else if (!busy) { if (o.told) { o.told = 0; o.glad = false; feel(o, 'calm'); o.turn = null; } if (o.wild.herd) { const k = herds.plan(o.wild, o.home, clock()).turn; if (o.part !== k) { o.part = k; if (o.pose !== 'sleep' || herds.plan(o.wild, o.home, clock()).act !== 'sleep') { drop(o); together(o); } } } else if (same?.with) { const k = turnOf(o.wild.seed, same.now()); if (o.turn !== k) { o.turn = k; spot(o); } } if (o.mode) playing(o, st); else { live(nav, o, st, me); if (idle(o) && (o.next -= st) <= 0) { o.next = 0.4 + o.R() * 1.4; choose(o, s); } } } else live(nav, o, st, me);
        const level = Math.abs(dy) < 2.6, l = Math.sqrt(dx * dx + dz * dz) - b.r; if (level && l < bd && !(o.run > 0.3 && o.temper.bold < 0) && !o.held) { bd = l; best = o; }
      }
      nav.move(b, st, me); if (b.landed) w.fx?.burst('puff', b.x, b.y + 0.05, b.z, { n: 3, scale: 0.5 }); o.thin = d < 9 && w.camera ? thinFor(b, o.B, w.camera.position, me) : 1; /* a big one before the lens */ show(o, st);
    }
    if (brawl && wait && wait.home !== brawl) wait = null;
    if (wait && fits(wait, max)) appear(wait);
    else if (last && !(wait && wait.home === last.home) && last !== close && !last.bye && !last.gift && !last.held) { // too many: who comes last makes room, softly
      const shown = d => d.near2 < 34 && seen(d.b.x, d.b.y + .4, d.b.z), room = alive - leaving, enough = wait && (many(wait) > 1 ? room + many(wait) <= max + OVER && room < max : room < max);
      if (wait && !enough && ld > wd + (hub.on ? 3 : many(last) > 1 && w.tier === 'low' && !(many(wait) > 1 && wd < AFAR.near) /* you stand in its home: it is never empty for a pack next door */ && shown(last) ? 14 : many(wait) > 1 && (wd < 20 || w.tier === 'low') ? wd < 20 ? 2 /* PLACE */ : 5 : wait.back ? 9 : 14) || room > max + (many(last) || last.wild.tale || inYard(last.wild) ? OVER : 0) && ld > 24) { if (w.tier === 'low' && wait && !enough) { kept = wait.home; keptT = 4; } last.out = true; for (const m of kin(last)) if (m.B && !m.held) m.out = true; }
    }
    if (best && close && best !== close && close.B && !(close.run > 0.3)) { const l = Math.hypot(close.b.x - me.x, close.b.z - me.z) - close.b.r; if (l < 4 && l < bd + 0.6) { best = close; bd = l; } } close = best; if (best) { Y.wild = best.wild; Y.B = best.B; Y.d = Math.max(0, bd); }
    life.notice(list.values(), me, same?.with ? same.folk : null, T, planOf); charm.update(dt, cid); // LIFE
  }
  // it became a friend. When it walks with you now, pack.js takes over from this very place; else it flies to the camp as a trail of light
  function take(id) { const o = list.get(id); if (!o || !o.B) { list.delete(id); return null; } quit(o); const b = o.b; nav.born = { species: o.wild.species, hue: o.wild.hue || 'plain', x: b.x, y: b.y, z: b.z, yaw: b.yaw, used: false }; o.gift = nav.born; o.gt = 0; o.want = 1; if (close === o) close = null; return nav.born; }
  function gift(o, dt) { const g = o.gift, b = o.b; o.gt += dt; if (g.used) { vanish(o); return; } if (o.gt < 0.5) { show(o, dt); return; } const u = clamp((o.gt - 0.5) / 1.1); o.B.glow?.(u); o.want = u < 0.5 ? 1 : 0; b.y += dt * u * 2.2; if ((o.sp = (o.sp || 0) - dt) <= 0) { o.sp = 0.08; w.fx?.burst('fireflies', b.x, b.y + b.h * 0.5, b.z, { n: 2 }); } show(o, dt); if (u >= 1 && o.fade <= 0) { if (nav.born === g) nav.born = null; vanish(o); } }
  function scare(id) { const o = list.get(id); if (!o || !o.B) return; o.held = false; o.told = 1; quit(o); const b = o.b, a = Math.atan2(b.x - me.x, b.z - me.z); let P = null; for (let i = 0; i < 7 && !P; i++) { const c = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.45, x = b.x + Math.sin(c) * 2, z = b.z + Math.cos(c) * 2; if (nav.free(x, b.y + 0.3, z, b.r, b) && nav.F > b.y - 0.6) P = { x, y: nav.F, z }; } if (P) plan(o, 'leap', P.x, P.y, P.z); plan(o, 'turn', me.x, 0, me.z, 0.9); plan(o, 'do', 'call', 0); feel(o, 'calm'); sound(o, 'call', 0.8); o.bye = true; o.over = false; o.byeT = -2.5; away(o); }
  // THE HERD: beaten after the next six minutes had begun: who is on the list for that place already waits as long as any other
  const later = o => { if (isFoe(o.wild.species)) for (const q of list.values()) if (q !== o && !q.B && q.home === o.home && q.wild.slot === o.wild.slot) q.rest = Math.max(q.rest, REST); };
  const beaten = new Map(); // id -> { home, slot }, for again()
  function fell(id) { const o = list.get(id); if (!o) return; beaten.set(id, o.wild); if (beaten.size > 12) beaten.delete(beaten.keys().next().value); ended(o.wild); if (o.wild.life != null) later(o); vanish(o); list.delete(id); }
  C.wilds = () => list; // who stands before a gate (echo/peak_gate.js)
  return { get lot() { return lot; }, /* a pack stands near, on the lightest setting */
    set, update, take, scare, fell, sound, again(id) { const q = beaten.get(id); if (q) { beaten.delete(id); (inYard(q) ? yards : respawn).undo(q); if (q.life != null) fallen.delete(placeOf(q)); } }, // TOGETHER: the win of a friend did not count: it stands there again
    flee(id, far) { const o = list.get(id); if (o?.B && !o.inCombat) { o.held = false; o.told = 1; flee(o, far); } }, // sound, flee: combat/aggro.js
    // Practice arrives beside an actual visitor. Bring it into view even if the camera is already on it.
    async greet(id) { const o = list.get(id); if (!o) return; await beasts.load(o.wild.species); if (list.get(id) !== o) return; if (!o.B) appear(o); return o; },
    get near() { return close ? Y : null; },
    lend(id, on = true, won = false) { const o = find(id); if (!o) return false; if (on && inYard(o.wild)) { o.fought = true; shared.add(groupOf(o.wild)); if (shared.size > 12) shared.delete(shared.values().next().value); } if (on && won && !o.won) { o.won = true; ended(o.wild, o.wild.id !== id && o.wild.life != null ? Math.min(AWAY - REST, Math.max(0, (clock() - o.wild.since) / 1000)) /* it fell in the life before this one */ : 0); if (o.wild.life != null) later(o); } else if (!on) o.won = false; /* a friend beat it: the next one comes for you when it comes for him */ if (o.won && o.wild.life != null && o.wild.id !== id) { vanish(o); list.delete(o.wild.id); late = true; return true; } /* it was the life before this one: this one comes a little later, as for him */ if (!!o.lent !== on) { o.lent = on; if (!o.inCombat) { o.held = on; if (o.B && on) quit(o); o.turn = null; } } return true; }, // a friend fights this one: his is the one you see, yours is out of the picture until he is done
    bring(id, by = null) { const o = list.get(id); if (o && !o.B && beasts.ready(o.wild.species)) { o.rest = -99; if (inYard(o.wild)) o.slow = false; /* a friend fights there: the yard is not back for that */ appear(o); if (!o.B && by) appear(o, by); /* WHOLE: you stand where it would come */ } return o?.B ? o : null; }, // TOGETHER: you join a fight for one that had not come to you yet
    hold(id, on = true) { const o = list.get(id); if (o?.B) { o.held = on; if (on) { o.fought = true; quit(o); o.bye = o.out = false; o.want = 1; } } }, // while you sing to it nobody else moves it
    at(id) { return list.get(id)?.B || null; }, get list() { return list; }, find, get late() { return late; }, nav,
    dispose() { for (const o of list.values()) vanish(o); list.clear(); charm.dispose(); delete C.wilds; },
  };
}

// WOLKENTUIN: the training camp near the ship (echo/camp/plan.js says where). The ground, the tent and the flags: camp/build.js. The straw figures that you hit are
// part of the fight itself (combat/practice.js, camp/yards.js). Here: the drill master, who greets you, gives a tip, and hands you the next three of all the spells you own.
//   createCamp({ ... }) -> { near, update(dt, now), stats(hero) the strength with the spells of now or null, set, dispose() }
// Nothing is built before you come near, nothing is saved, nothing is won here.
import { balloonRoom } from './tales/clear.js';
import { createNav, clamp, wrap } from './nav.js';
import { MASTER, campOf, inCamp, place } from './camp/plan.js';
import { setsOf, statsWith } from './camp/sets.js';
import { DO, LINES, NAME } from './camp/words.js';
import { balloonCss } from './captain.js';
import { breather } from './crowd_pack.js';
import { heroOf } from './rules/hero.js';
const SEE = 95, BUILD = 85, FOLK = 42, COOL = 25, // further off nothing in it moves or calculates (a phone gets hot)
  TALK = 2.7, { sin, cos, atan2, hypot, min, max, abs } = Math;

export const coverOf = fight => `.qu-card, .sky${fight ? '.rt-film' : '.is-quiet'}, .sky-book.is-on, .on-pop:not([hidden])`; // the screen is quiet during every fight: there only a film counts, or she would never speak while you train
export async function createCamp({ w, C, me, store, root, lang, audio, parts, land, arms, first = null }) {
  const c = campOf(land); if (!c) return null;
  const nav = createNav(C), zh = lang === 'zh' ? 1 : 0, ground = (x, z) => { const f = nav.floor(x, z, 60); return f > -1e8 ? f : 0; }, doc = root.ownerDocument;
  const [mx, mz] = place(c, MASTER.x, MASTER.z), my = ground(mx, mz); let K = null, B = null, P = null, G = null, building = 0, calling = 0, tries = 0, closed = false, T = 0, near = null, tick = 0, fight = 0, V = null;
  let posed = false, set = 0, sets = [], who = '', names = null, left = 0, talk = 0, wave = 0, met = 0, tip = 0, look = 1, lx = 0, glad = 0, n = 0, asked = 0, busy = false;
  balloonCss(doc); const hang = balloonRoom(doc), e = doc.createElement('div'); e.className = 'sky-cap'; root.append(e);
  const shown = () => !w.look.isWaiting?.(B.group) && !w.look.isWaiting?.(K.group);
  const word = (k, more = null) => { const l = LINES[k], q = l[n++ % l.length][zh]; e.textContent = more ? q.replace(/\{([abc])\}/g, (_, i) => more['abc'.indexOf(i)] || '') : q; left = more || k === 'tip' ? 5.2 : 3; talk = 1.9; };
  const hero = () => heroOf(store.state), fresh = h => { const now = [h.level, h.gear.weapon, h.gear.offhand, h.skills.join(), (h.won || []).join()].join('|'); if (now !== who) { who = now; sets = setsOf(h); set = 0; } return sets; };
  import_first(); async function import_first() { if (!first) try { const m = await import('./camp/first.js'); if (!closed) first = m.layCamp({ land, w, C }); } catch (x) { console.warn('sky: camp ground', x?.message); } } // mostly it came with the land (main.js)
  let real = null, drawn = 0; const swap = dt => { real ||= w.scene.getObjectByName('camp figures'); drawn = real?.visible && !w.look.isWaiting?.(real) ? drawn + Math.min(dt, .1) : 0; if (drawn > .5) first.away(); /* new things only begin to wait a moment after they hang there */ }; // those you can hit are there
  let covered = false; const cover = () => !!doc.querySelector(coverOf(!!parts.combat?.on)) || !!parts.travel?.menuOpen || !!parts.resto?.menuOpen; // a card, a film or a page is open: what she says waits
  async function build() { building = 1; try { const m = await import('./camp/build.js'); if (closed) return; K = m.buildCamp({ c, look: w.look, ground, low: w.tier === 'low' }); w.scene.add(K.group); building = 2; } catch (x) { console.warn('sky: camp', x?.message); building = 0; tries++; } }
  async function call() { calling = 1; try { const m = await import('./village_body.js'); if (closed) return; const b = await m.createBodies(w.look, [{ id: 'd1', with: [], gait: {} }], { pack: 'drillmaster', breath: breather(), ground }); if (closed) return b.dispose();
    G = m.G; B = b; P = b.all[0]; P.x = mx; P.y = my; P.z = mz; P.yaw = c.yaw; P.on = true; P.hidden = false; P.goals(); P.snap(); w.scene.add(b.group); calling = 2; } catch (x) { console.warn('sky: drill master', x?.message); calling = 0; tries++; } }
  async function spells() { if (!names) { const { SKILLS } = await import('../combat/rt_skills.js'); names = id => (zh ? SKILLS[id]?.zh : SKILLS[id]?.name) || ''; } return names; }
  // the one button: the next three of everything you own, and round again to your own
  async function next() { if (busy) return; busy = true; try { const call = await spells(), l = fresh(hero()); if (closed) return; if (l.length < 2) return word('tip'); set = (set + 1) % l.length; audio?.play?.('pick'); glad = .8; word(set ? 'set' : 'own', l[set].map(call)); } finally { busy = false; } }
  function pose(dt) {
    const g = P.g, dx = me.x - P.x, dz = me.z - P.z, d = hypot(dx, dz), on = !!parts.combat?.on; P.goals(); P.toes = .3; g[G.brow] = .6; g[G.lean] = .01; g[G.sx] = 1.15; let free = true;
    if ((look -= dt) < 0) { const r = (sin(T * 91.7) * 43758.5) % 1; look = 2 + abs(r) * 3; lx = r * .7; } g[G.yaw] = lx; g[G.down] = .03;
    const to = d < 14 ? atan2(dx, dz) : c.yaw; P.yaw = wrap(P.yaw + clamp(wrap(to - P.yaw), -1.9 * dt, 1.9 * dt)); // she follows what you do with her whole body
    if (d < 14) { const a = clamp(wrap(to - P.yaw), -1.1, 1.1); g[G.yaw] = a; g[G.down] = clamp(-atan2(me.y - P.y, d), -.4, .4); g[G.twist] = a * .2; g[G.sx] = 1.35; }
    const hand = (s, x, y, z, k) => P.hand(s, x, y + P.hip0 + g[G.hy], z, k);
    if (d < 8 && !on && shown() && !(covered && met <= 0)) { if (met <= 0) { wave = 1.9; word('hello'); } met = 40; } else met -= dt;
    if (wave > 0) { wave -= dt; if (wave < 1.65) { const k = sin((1.9 - wave) * 10.5); hand('R', .27 + .055 * k, .58 + .012 * k, .13, 'wave'); free = false; } }
    if (glad > 0) { glad -= dt; g[G.joy] = 1; if (free) { const k = sin(T * 9); hand('R', .06, .34, .24 + .03 * k, 'fold'); hand('L', .06, .34, .24 - .03 * k, 'fold'); free = false; } }
    if (free) { if (sin(T * .21) > -.3) { hand('L', .21, .05, .02, 'edge'); hand('R', .21, .05, .02, 'edge'); } else { hand('L', -.02, .1, .17, 'fold'); hand('R', -.035, .125, .19, 'fold'); } }
    if (talk > 0) { talk -= dt; g[G.tx] = .8; g[G.ty] = max(0, .45 + .4 * sin(T * 13)) * (sin(T * 4.1) > -.6 ? 1 : 0); }
    if (on && parts.combat?.tale?.kind === 'yard' && d < 16) { fight += dt; if (fight > 14 && left <= 0) { fight = 2; word('tip'); } } else if (fight > 6 && d < 16) { fight = 0; glad = 2.2; word('done'); } else if (!on) fight = 0;
  }
  return {
    get near() { return near; }, get says() { return left > 0; }, get camp() { return c; }, get set() { return sets[set] || null; }, get master() { return P; }, get built() { return K; }, next,
    stats(h) { const l = fresh(h); return set && inCamp(c, me.x, me.z, 6) ? statsWith(h, l[set]) : null; },
    update(dt, night = 0) {
      T += dt; if (!covered) left -= dt; const eye = w.camera.position, d = hypot(eye.x - c.at[0], eye.z - c.at[1]), mine = hypot(me.x - c.at[0], me.z - c.at[1]);
      if (!building && d < BUILD && tries < 4 && (T > 2 || mine < 14)) build(); if (!calling && building === 2 && d < FOLK && tries < 4) call();
      if (mine < 26 && !parts.combat && store.state.started && (asked -= dt) < 0) { asked = 4; arms?.(); } // a land without animals fetches the fight only for the camp
      if (mine > 30 && set) set = 0; // away from here you have your own again
      if (K) { K.group.visible = d < SEE; if (d < SEE) K.update(T, mine < COOL, night); } if (first) { first.root.visible = d < SEE; if (first.stand.parent) swap(dt); }
      if (B) { const on = d < 55; B.group.visible = on; if (on && (mine < COOL || !posed)) { posed = true; pose(dt); B.light?.(night); B.update(dt, eye, () => true, true); } }
      if ((tick -= dt) < 0) { tick = .1; covered = cover(); const k = P && hypot(me.x - P.x, me.z - P.z); near = P && shown() && k < TALK && abs(me.y - P.y) < 1.5 && !parts.combat?.on ? { id: 'master', d: k, x: P.x, y: P.y + 1.3, z: P.z, icon: 'hand', label: DO[fresh(hero()).length > 1 ? 'other' : 'talk'][zh], name: NAME[zh], use: next } : null; }
      if (left > 0) covered = cover(); let on = false; if (P && left > 0 && !covered && d < 26 && shown()) { V ||= me.clone?.() || new w.camera.position.constructor(); V.set(P.x, P.y + 2.12, P.z).project(w.camera); on = V.z < 1 && (parts.combat?.on ? V.x > -.5 && V.x < .32 : abs(V.x) < 1.1) /* never over the buttons of a fight */ && V.y < 1.3; if (on) { const W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight, h = e.offsetWidth / 2 + 8, war = !!parts.combat?.on, right = war && W > H ? W * .75 : W, low = war && W <= H ? H * .7 : H - 130; /* in a fight left of the spells, upright above them */ hang(e, clamp((V.x + 1) / 2 * W, h, right - h), clamp((1 - V.y) / 2 * H - 10, e.offsetHeight + 56, low), (1 - V.y) / 2 * H, W); } }
      if (e.classList.contains('on') !== on) e.classList.toggle('on', on);
    },
    dispose() { closed = true; e.remove(); first?.dispose(); K?.dispose(); B?.dispose(); },
  };
}

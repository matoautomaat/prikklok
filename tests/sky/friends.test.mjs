// WOLKENTUIN: colleagues in your land (web/sky/echo/friends.js): the switch, who is drawn, the wave and running along. The world, the page and the line are pretend.
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createFriends } from '../../web/sky/echo/friends.js';
import { createRace } from '../../web/sky/echo/race.js';
import { createTogether, raceWord } from '../../web/sky/echo/together.js';
import { createProfile } from '../../web/sky/profile.js';
import { texts } from '../../web/sky/texts.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { makeCourse } from '../../web/sky/places/peak.js';

const ROOM = 'sky-0123456789abcdef', nap = ms => new Promise(r => setTimeout(r, ms));
function setup(t_, make = createFriends) {
  const made = [];
  const all = new Set(), log = [], line = ({ topic, msg, up }) => { const q = { topic, msg }; all.add(q); setTimeout(() => all.has(q) && up(true), 1); return { get up() { return all.has(q); }, send(k, o) { if (!all.has(q)) return false; const text = JSON.stringify(o); log.push(k); for (const e of all) if (e !== q && e.topic === topic) setTimeout(() => e.msg(k, JSON.parse(text)), 1); return true; }, close() { all.delete(q); } }; };
  const on = { doc: {}, win: {} }, listen = k => ({ addEventListener: (n, f) => { (on[k][n] ||= new Set()).add(f); }, removeEventListener: (n, f) => on[k][n]?.delete(f) }), fire = (k, n) => on[k][n]?.forEach(f => f());
  const g = new Proxy({}, { get: (o, k) => (k === 'measureText' ? s => ({ width: s.length * 20 }) : o[k] ?? (() => {})), set: (o, k, v) => { o[k] = v; return true; } });
  const doc = { hidden: false, ...listen('doc'), createElement: () => ({ getContext: () => g }) }, win = { performance, ...listen('win') }; doc.defaultView = win;
  const people = { list: new Map(), posed: [], make(id, look) { const c = { id, look, root: new THREE.Group(), model: { visible: true } }; this.list.set(id, c); return c; }, dress(c, l) { c.look = l; }, remove(id) { this.list.delete(id); }, pose(c, p, x, y, z, yaw, dt, t, X) { this.posed.push({ id: c.id, x, y, z, anim: X.anim }); c.root.position.set(x, y, z); c.root.visible = true; } };
  const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 4, 8); const w = { renderer: { domElement: { ownerDocument: doc } }, scene: new THREE.Scene(), camera, people, look: {} }, said = [], asked = [], P = { calm: false, trials: null, started: [] }, me = { x: 0, y: 1, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: {} }, X = { anim: null };
  const F = make({ w, C: { near: () => [] }, me, X, ui: { say: s => said.push(s) }, audio: {}, save: { look: { who: 'lan' } }, t: texts('nl'), call: async a => { asked.push(a); return { room: ROOM, name: 'An', now: 0, until: 864e5 }; }, here: 'isles', line, trials: () => P.trials, climb: () => P.climb || null, quiet: () => P.calm, fight: () => P.own || null });
  const mate = (n, at) => { const o = { at, heard: [] }; o.T = createTogether({ ask: async () => ({ room: ROOM, name: n, now: 0, until: 864e5 }), line, me: () => ({ look: { who: 'bo' } }), here: 'isles', on: { wave: q => o.heard.push('wave ' + q.name), run: (q, id, s) => o.heard.push(`${q.name} ${id} ${s}`), race: (q, m) => o.ear?.({ id: q.id, name: q.name }, m) } }); made.push(R.last = o); return o; }, R = {};
  let tm = 0; const go = async (n, ...mates) => { for (let i = 0; i < n; i++) { F.update(0.05, tm += 0.05); for (const m of mates) m.T.update({ vx: 0, vy: 0, vz: 0, yaw: 0, ground: true, ...m.at }); await nap(5); } };
  const till = async (f, ...mates) => { for (let i = 0; i < 1500 && !f(); i++) await go(1, ...mates); assert.ok(f(), String(f)); }; // a real clock: it takes as long as it takes, also on a busy machine
  t_?.after(() => { F.dispose(); for (const m of made) m.T.close(); });
  return { get last() { return R.last; }, till, F, w, people, all, log, said, asked, P, me, X, doc, on, fire, mate, go };
}

test('off until you turn it on, and off again at once', async t => {
  assert.equal(createProfile('x', { getItem: () => null, setItem() {} }).settings.together, false); assert.equal(createProfile('x', { getItem: () => JSON.stringify({ settings: { together: 'yes' } }), setItem() {} }).settings.together, false);
  const s = setup(t); await s.go(5); assert.deepEqual([s.asked.length, s.all.size, s.log.length, s.F.state], [0, 0, 0, 'off']); s.F.set(true); await s.till(() => s.F.state === 'on'); assert.deepEqual(s.asked, ['together']); assert.equal(s.all.size, 1); assert.equal(s.F.state, 'on');
  const b = s.mate('Bo Peeters', { x: 2, y: 1, z: -3 }); await s.till(() => s.people.list.size && b.T.people.size, b); assert.deepEqual(s.F.names, ['Bo']); assert.deepEqual(s.said, ['Bo is here too']); assert.equal(s.people.list.size, 1); assert.equal(s.F.dots.length, 1);
  s.F.set(false); assert.equal(s.all.size, 1, 'only the other one is still there'); assert.equal(s.people.list.size, 0); assert.equal(s.F.near, null); assert.equal(s.log.at(-1), 'b'); for (let i = 0; i < 400 && b.T.people.size; i++) await nap(20) /* six seconds: who stands still says little, and a goodbye can be written by somebody else */; assert.equal(b.T.people.size, 0, 'and he sees you no more'); const n = s.log.length; await s.go(10); assert.equal(s.log.length, n); b.T.close(); s.F.dispose();
});

test('out of view is gone, in view is back; and nothing stays behind at the end', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.F.figs.size === 1 && b.T.people.size, b); s.doc.hidden = true; s.fire('doc', 'visibilitychange'); assert.equal(s.F.figs.size, 0); assert.equal(s.all.size, 1); for (let i = 0; i < 400 && b.T.people.size; i++) await nap(20) /* six seconds: who stands still says little, and a goodbye can be written by somebody else */; assert.equal(b.T.people.size, 0); s.F.set(true); assert.equal(s.all.size, 1, 'not while it is hidden');
  s.doc.hidden = false; s.fire('doc', 'visibilitychange'); await s.till(() => s.F.figs.size === 1, b); s.F.dispose(); b.T.close(); assert.equal(s.all.size, 0); assert.equal(s.w.scene.children.length, 0); assert.ok(Object.values(s.on).every(o => Object.values(o).every(q => q.size === 0)));
});

test('the page loaded again, or another land: you are the same made-up sign for the others, only in this tab and on this day', async t => {
  const M = new Map(), box = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v), removeItem: k => M.delete(k) }, s = setup(t); s.doc.defaultView.sessionStorage = box; s.F.set(true); await s.till(() => s.F.state === 'on'); const id = s.F.talk.id; assert.equal(M.size, 0, 'taken out while in use: a copy of the tab is somebody else');
  s.doc.hidden = true; s.fire('doc', 'visibilitychange'); const o = JSON.parse(M.get('sky.mate')); assert.deepEqual([o.id, o.name], [id, 'An']); s.doc.hidden = false; s.fire('doc', 'visibilitychange'); await s.till(() => s.F.state === 'on'); assert.equal(s.F.talk.id, id); assert.equal(M.size, 0); s.F.dispose(); assert.equal(M.size, 1);
  const n = setup(t); n.doc.defaultView.sessionStorage = box; n.F.set(true); await n.till(() => n.F.state === 'on'); assert.equal(n.F.talk.id, id, 'the page again'); n.F.dispose(); M.set('sky.mate', JSON.stringify({ ...o, d: 3 })); const z = setup(t); z.doc.defaultView.sessionStorage = box; z.F.set(true); await z.till(() => z.F.state === 'on'); assert.notEqual(z.F.talk.id, id, 'another day'); z.F.dispose();
});

test('how often you may speak goes on counting when you leave and come back, in another land and when you load the page again', async t => {
  const M = new Map(), box = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v), removeItem: k => M.delete(k) }, again = async mod => { const { createFriends: make } = await import('../../web/sky/echo/friends.js' + mod), s = setup(t, make); s.doc.defaultView.sessionStorage = box; const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); s.F.set(true); await s.till(() => [...s.F.talk?.people.values() || []].some(P => P.hears), b); return s; };
  const s = await again(''); assert.equal(s.F.talk.say({ m: 'een' }), 0); assert.ok(s.F.talk.say({ m: 'twee' }) > 0); s.F.set(false); s.F.set(true); await s.till(() => s.F.talk.people.size, s.last); const wait = s.F.talk.say({ m: 'drie' }); assert.ok(wait > 0 && wait <= 1500, `off and on: ${wait}`); s.F.dispose(); s.last.T.close(); assert.equal(JSON.parse(M.get('sky.mate')).s.length, 1);
  const real = Date.now, o = JSON.parse(M.get('sky.mate')), now = real(); o.s = [5, 4, 3, 2.5, 2.2, 2].map(q => now - q * 1000); M.set('sky.mate', JSON.stringify(o)); const n = await again('?again'); const left = n.F.talk.say({ m: 'vier' }); assert.ok(left > 5000 && left <= 15000, `six just now, before the page was loaded again: ${left}`); n.F.dispose();
});

test('you wave, and you can wave back', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.F.near && b.T.people.size, b); assert.match(s.F.near.id, /^wave\./); assert.equal(s.F.near.label, 'Wave'); assert.equal(s.F.near.name, 'Bo'); s.F.near.use(); assert.equal(s.X.anim, 'wave'); await s.go(1, b); assert.equal(s.F.near, null, 'not twice at once'); for (let i = 0; i < 200 && !b.heard.length; i++) await nap(5); assert.deepEqual(b.heard, ['wave An']); await s.go(40, b); assert.equal(s.X.anim, null);
  b.T.wave(); await s.till(() => /^back\./.test(s.F.near?.id), b); assert.equal(s.F.near.label, 'Wave back'); assert.equal(s.people.posed.at(-1).anim, 'wave'); s.F.near.use(); s.me.vx = 5; await s.go(2, b); assert.equal(s.X.anim, null, 'walking on stops it'); s.F.dispose(); b.T.close();
});

test('run along with who just began, and hear each other’s time', async t => {
  const s = setup(t); s.P.trials = { now: null, last: { id: 'run_grove', s: 50 }, start: id => { s.P.started.push(id); return true; } }; s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -12 }); await s.till(() => s.F.figs.size && b.T.people.size, b); await s.go(5, b); assert.equal(s.F.near, null, 'too far to wave'); assert.deepEqual(b.heard, [], 'an old time is not told');
  b.T.run('run_meadow', 0); await s.till(() => s.F.near, b); assert.equal(s.F.near.label, 'Walk along'); s.F.near.use(); assert.deepEqual(s.P.started, ['run_meadow']); s.P.trials.now = { id: 'run_meadow', t: 0 }; await s.till(() => b.heard.length, b); assert.equal(s.F.near, null); assert.deepEqual(b.heard, ['An run_meadow 0']);
  b.T.run('run_meadow', 41.27); await s.till(() => s.said.length > 1, b); assert.equal(s.said.at(-1), 'Bo: 41.3 s'); s.P.trials.now = null; s.P.trials.last = { id: 'run_meadow', s: 44.5 }; await s.till(() => b.heard.length > 1, b); assert.equal(b.heard.at(-1), 'An run_meadow 44.5'); s.F.dispose(); b.T.close();
});

test('the race to the sky castle: strike the gong and who stands near it runs along, with both times; and off is off', async t => {
  const s = setup(t), told = []; let ms = 0; const spot = { start: { x: 0, y: 1, z: 0 }, finish: { x: 0, y: 40, z: 9, r: 4 }, common: () => ms, clock: () => ms, free: () => true }, mine = createRace({ ...spot, me: s.me, on: { mate: q => told.push([q.name, q.s]) } }), at = { x: 1, y: 1, z: 1, ground: {} }, his = createRace({ ...spot, me: at }); s.P.climb = mine; s.F.set(true);
  const b = s.mate('Bo', { x: 1, y: 1, z: 1 }); his.join({ send: m => b.T.race(m), hear: f => { b.ear = f; return () => { b.ear = null; }; } }); await s.till(() => s.F.figs.size === 1 && b.T.people.size, b);
  mine.press(); await s.till(() => his.phase === 'count', b); assert.equal(his.id, mine.id); await s.till(() => mine.mates.size === 1, b); ms = 2500; mine.update(); his.update(); assert.deepEqual([mine.phase, his.phase], ['run', 'run']);
  Object.assign(at, { x: 0, y: 40, z: 9 }); for (let y = 1; y <= 40; y += 3) { at.y = y; ms += 1000; his.update(); } at.y = 40; ms += 1000; his.update(); assert.equal(his.phase, 'done'); await s.till(() => told.length, b); assert.equal(told[0][0], 'Bo'); assert.equal(told[0][1], his.s); assert.equal(mine.phase, 'run');
  s.F.set(false); mine.press(); await s.go(5, b); assert.equal(his.phase, 'done', 'off is off: he hears nothing of it'); s.P.climb = null; mine.dispose(); his.dispose();
  for (const bad of [null, 5, {}, { start: 1 }, { start: 1, id: 'abcdefgh' }, { start: 1, id: 'ABCDEFGH', at: 1 }, { done: 1, id: 'abcdefgh', s: 'x' }, { in: 1, stop: 1, id: 'abcdefgh' }]) assert.equal(raceWord(bad), null); assert.deepEqual(raceWord({ in: 1, id: 'abcdefgh', note: 'hello' }), { in: 1, id: 'abcdefgh' });
});

test('a fight or a film is yours alone, never more than five figures, and nobody stands inside you', async t => {
  const s = setup(t); s.F.set(true); const L = Array.from({ length: 8 }, (_, i) => s.mate('P' + i, { x: i * 3, y: 1, z: 0 })); await s.till(() => s.F.figs.size === 8 && s.people.list.size >= 5, ...L); await s.go(20, ...L); assert.equal(s.people.list.size, 5); const q = s.people.posed.filter(o => Math.abs(o.z) < 1.5 && Math.abs(o.x) < 1.5); assert.ok(q.length); assert.ok(q.every(o => Math.hypot(o.x, o.z) > 0.7));
  s.P.calm = true; await s.go(2, ...L); assert.equal(s.F.near, null); assert.ok([...s.F.figs.values()].every(f => !f.tag.visible && !(f.c?.root.visible))); s.F.dispose(); for (const m of L) m.T.close();
});

test('a nearby player loads ahead of scenery and only offers a wave with a visible body', async t => {
  const s = setup(t);
  s.w.look.isWaiting = () => true;
  s.F.set(true);
  const b = s.mate('Bo', { x: 2, y: 1, z: -3 });
  await s.till(() => s.people.list.size, b);
  await s.go(5, b);
  const f = [...s.F.figs.values()][0];
  assert.ok(f.c.root.userData.first);
  assert.ok(f.tag.parent.userData.first);
  assert.equal(s.F.near, null);
  assert.equal(f.tag.visible, false);
  s.w.look.isWaiting = () => false;
  await s.go(1, b);
  assert.ok(f.c.root.visible && f.tag.visible);
  assert.equal(f.c.root.userData.first, false);
  s.F.near.use();
  s.F.set(false);
  assert.equal(s.X.anim, null);
  assert.equal(s.F.near, null);
});

test('while you fight yourself a friend stays in the picture, a step aside, with a softer name and no question to wave', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 0.3, y: 1, z: -3 }); await s.till(() => s.F.near && s.F.show, b); const f = [...s.F.figs.values()][0]; assert.ok(f.c.root.visible); const was = f.tag.material.opacity;
  s.P.own = { x: 0, z: -6 }; await s.go(40, b); assert.ok(f.c.root.visible && f.tag.visible, 'still there'); assert.ok(Math.abs(f.x) > 1.2, 'not between you and your animal: ' + f.x); assert.ok(f.tag.material.opacity < was); assert.equal(s.F.near, null);
  s.P.own = null; await s.go(40, b); assert.ok(Math.abs(f.x - 0.3) < 0.1, 'and back where he is: ' + f.x); assert.ok(s.F.near);
});

test('one friend whose figure goes wrong: he is not seen, his name is, and the other one goes on; when it is over he stands there again', async t => {
  const s = setup(t), was = console.error, seen = []; console.error = (...a) => seen.push(a.join(' ')); t.after(() => { console.error = was; }); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }), c = s.mate('Cy', { x: -2, y: 1, z: -4 });
  await s.till(() => [...s.F.figs.values()].filter(f => f.c && f.seen).length === 2, b, c); const B = [...s.F.figs.values()].find(f => f.P.name === 'Bo'), C = [...s.F.figs.values()].find(f => f.P.name === 'Cy'), pose = s.people.pose; let bad = true;
  s.people.pose = function (k, ...a) { if (bad && k === B.c) throw new Error('no look yet'); return pose.call(this, k, ...a); };
  const n = s.people.posed.length; await s.go(12, b, c); assert.equal(B.c.root.visible, false, 'never in the bare pose'); assert.equal(B.tag.visible, true); assert.equal(C.c.root.visible, true); assert.ok(s.people.posed.slice(n).filter(q => q.id === C.c.id).length > 9); assert.equal(seen.length, 1, 'said once');
  bad = false; await s.go(2, b, c); assert.equal(B.c.root.visible, true);
});

test('the animal a friend is fighting stays in your land after its visit, through the friends part itself, and main.js asks for it', async t => {
  const C = makeCourse(), s = setup(t, o => createFriends({ ...o, C: Object.assign(C, { near: () => [] }) })), w = wildsAt(1.8e12, C.homes)[0], now = w.until + 1000, l = wildsAt(now, C.homes); assert.equal(s.F.stay(l, now), l);
  s.F.foes.all.set('b', { kind: 'wild', over: null, P: { id: 'b', name: 'Bo' }, L: [{ id: w.id, seen: true, f: {} }] }); assert.ok(s.F.stay(l, now).some(q => q.id === w.id)); assert.equal(s.F.stay(l, now).length, l.length); s.F.foes.all.clear(); assert.equal(s.F.stay(l, now), l);
  assert.match((await import('node:fs')).readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), /parts\.friends\?\.stay\?\.\(l, now\)/);
});

test('a friend in a palace that you do not have fades in half a second, name and all, and comes back; where he is stays known', async t => {
  const G = { in: false }, s = setup(t, o => createFriends({ ...o, haze: () => ({ hides: () => G.in, near: () => false }) })); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.people.list.size && b.T.people.size, b); await s.go(6, b); const f = [...s.F.figs.values()][0], body = f.c.root; assert.equal(f.thin, 1); assert.equal(body.visible, true); const shown = f.tag.visible;
  G.in = true; await s.go(4, b); assert.ok(f.thin > 0 && f.thin < 1, 'half way: ' + f.thin); assert.equal(body.visible, true); await s.go(8, b); assert.equal(f.thin, 0); assert.equal(body.visible, false); assert.equal(f.tag.visible, false); assert.equal(s.F.dots.length, 1); assert.deepEqual(s.F.names, ['Bo']); assert.equal(s.F.figs.size, 1);
  G.in = false; await s.go(12, b); assert.equal(f.thin, 1); assert.equal(f.tag.visible, shown); s.F.dispose(); b.T.close();
});
test('an animal that eats its feast is grown for a friend when the light is over, not before', async t => {
  const pal = stage => ({ creatures: [{ id: 'c1', species: 'bambas', stage, hue: 'plain' }], team: { walk: ['c1'] } }), G = { word: '' }, store = { state: pal(0) }, s = setup(t, o => createFriends({ ...o, store, busy: () => G.word }));
  s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }), an = () => [...b.T.people.values()][0], stage = () => an()?.mates?.[0]?.stage; await s.till(() => stage() === 0, b);
  G.word = 'feast.bloom'; store.state = pal(1); await s.till(() => an().doing?.what === 'feast.bloom', b); await s.go(60, b); assert.equal(stage(), 0, 'still young while it eats');
  G.word = ''; await s.till(() => stage() === 1, b);
});

test('a friend who can be helped goes before the pat on a wild animal: Pet has no place while you can join', async t => {
  let J = null; const s = setup(t, o => createFriends({ ...o, joining: () => J })); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.F.near && b.T.people.size, b); assert.match(s.F.near.id, /^wave\./); assert.equal(s.F.joins, false, 'a wave is no help');
  s.F.pack.of = () => [{ name: 'Bo' }]; J = { id: 'nian', x: 1, y: 1, z: 1 }; await s.go(2, b); assert.equal(s.F.near.id, 'pack.nian'); assert.equal(s.F.joins, true); J = null; await s.go(2, b); assert.equal(s.F.joins, false);
  const main = fs.readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), line = main.split('\n').find(l => l.includes("put(n.d - 0.6, 'wild.'")); assert.match(line, /k = isFoe\(q\.species\) \|\| parts\.friends\?\.busy\(q\) \|\|.*\?\.mood/); // that joining goes before Carry, Talk and Pet: button.test.mjs
});

test('an animal of the pack that a friend is fighting wants no pat while that fight runs, near or far; another home does', async () => {
  const { busyWith } = await import('../../web/sky/echo/same_fight.js'), S = { kind: 'wild', over: null, L: [{ id: 'grove6.0.1.77' }, { id: 'grove6.1.1.77', dead: true }] }, all = new Map([['b', S]]);
  assert.equal(busyWith(all, { id: 'grove6.2.1.77', home: 'grove6' }), true, 'also one that has not been seen in the fight yet'); assert.equal(busyWith(all, { id: 'grove60.0.1.77', home: 'grove60' }), false); assert.equal(busyWith(all, { id: 'x', home: 'grove' }), false);
  S.over = 'win'; assert.equal(busyWith(all, { home: 'grove6' }), false); assert.equal(busyWith(new Map([['b', { kind: 'giant', L: [{ id: 'grove6.0', giant: true }] }]]), { home: 'grove6' }), false); assert.equal(busyWith(null, { home: 'grove6' }), false);
});

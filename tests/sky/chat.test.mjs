// WOLKENTUIN: talking with colleagues (web/sky/echo/chat.js and the word 't' of together.js): what gets through, how often, both languages, somebody you do not want to hear, and versions that do not know it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { cleanText, wordOf, createLimit, createTogether, LONG, SAYS, HEARS } from '../../web/sky/echo/together.js';
import { createChat, spot, apart, room, reads, QUICK, FACES, KEPT } from '../../web/sky/echo/chat.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { texts } from '../../web/sky/texts.js';

const ROOM = 'sky-0123456789abcdef0123456789abcdef';
function clock() { let now = 1000, n = 0; const L = new Map(), T = { now: () => now, random: rng(7), setTimeout(f, ms) { L.set(++n, { f, at: now + ms }); return n; }, clearTimeout(h) { L.delete(h); } }; T.go = async ms => { const end = now + ms; for (;;) { await null; await null; await null; const q = [...L.entries()].filter(([, o]) => o.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!q) break; L.delete(q[0]); now = Math.max(now, q[1].at); q[1].f(); } now = end; }; return T; }
function hall(T) { const all = new Set(), log = []; return { log, line({ topic, msg, up }) { const me = { topic, msg, on: false }; all.add(me); T.setTimeout(() => { me.on = true; up(true); }, 10); return { me, get up() { return me.on; }, send(k, o) { const s = JSON.stringify(o); log.push([k, o, s]); for (const q of all) if (q !== me && q.on && q.topic === topic) T.setTimeout(() => q.msg(k, JSON.parse(s)), 30); return true; }, close() { me.on = false; all.delete(me); } }; } }; }
function phone(T, H, name, extra = {}) { const P = { words: [], at: { x: 0, y: 1, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true } }; P.T = createTogether({ ask: async () => ({ room: ROOM, name, now: 0, until: 864e5 }), line: o => (P.line = H.line(o)), me: () => ({ look: { who: 'bo' } }), here: 'isles', T, on: { word: (q, v) => P.words.push([q.name, v]), ...extra } }); return P; }
const run = async (T, L, s) => { for (let i = 0; i < s * 10; i++) { await T.go(100); for (const p of L) p.T.update(p.at); } };

test('only plain text comes through: no tricks, but every language and the small faces stay', () => {
  for (const [a, b] of [['  Hallo \n\t Mila  ', 'Hallo Mila'], ['你好，朋友！', '你好，朋友！'], ['👍🏽 ❤️ 👨‍👩‍👧 🏳️‍🌈 🇧🇪 1️⃣', '👍🏽 ❤️ 👨‍👩‍👧 🏳️‍🌈 🇧🇪 1️⃣'], ['a\u202Eb\u2066c\u200Bd\uFEFF', 'abcd'], ['a\u200db', 'ab'], ['\u0000\u0007x\u001b[31m', 'x[31m'], ['z' + '\u0301'.repeat(40) + 'e', 'ź\u0301\u0301e'], ['\u3164\u2800\u00AD \u200d', ''], ['e\u0301te\u0301', 'été'], ['x\ud800y', 'xy'], ['<b>dag</b>', '<b>dag</b>']]) assert.equal(cleanText(a), b, JSON.stringify(a));
  for (const bad of [null, undefined, 5, {}, [], ['a'], true, '', '   ']) assert.equal(cleanText(bad), '');
  assert.equal([...cleanText('饺'.repeat(500))].length, LONG); assert.equal([...cleanText('😄'.repeat(500))].length, LONG); assert.equal([...cleanText('x'.repeat(1e6))].length, LONG); assert.doesNotMatch(cleanText('a' + '👨‍👩‍👧'.repeat(60)), /\u200d$|\p{Cs}/u);
  const z = cleanText('ab' + '\u0301\u0302\u0303'.repeat(30)); assert.ok((z.match(/\p{M}/gu) || []).length <= 2); assert.equal(cleanText(cleanText('a \u200d\u0301\u0302\u0303 👍🏽')), cleanText('a \u200d\u0301\u0302\u0303 👍🏽'), 'twice is the same');
  assert.deepEqual(wordOf({ q: 'hello', m: 'x', extra: 1 }), { q: 'hello' }); assert.deepEqual(wordOf({ m: ' dag ' }), { m: 'dag' }); for (const bad of [null, 5, [], {}, { q: 'Hello' }, { q: '../x' }, { q: 'constructor'.repeat(3) }, { q: 5 }, { q: null, m: 'x' }, { m: '' }, { m: { a: 1 } }]) assert.equal(wordOf(bad), null, JSON.stringify(bad));
});

test('not too often: one in a second and a half and six in twenty seconds, and a flood of somebody else is cut off', async () => {
  const ok = createLimit(SAYS); assert.equal(ok(0), 0); assert.equal(ok(500), 1000); assert.equal(ok(1499), 1); let n = 1; for (let t = 1500; t < 20000; t += 100) if (!ok(t)) n++; assert.equal(n, 6); assert.equal(ok(20000), 0); assert.ok(HEARS.every(([k], i) => k > SAYS[i][0]), 'a good phone is never cut off');
  const T = clock(), H = hall(T), a = phone(T, H, 'Mila'), b = phone(T, H, 'Jun'), c = phone(T, H, 'Li'); assert.equal(a.T.say({ m: 'x' }), -1, 'nobody there yet'); await run(T, [a, b, c], 3);
  assert.equal(a.T.say({ m: ' Hoi\u202E Jun ' }), 0); assert.ok(a.T.say({ m: 'nog iets' }) > 0); assert.equal(a.T.say({ m: ' ' }), -1); assert.equal(a.T.say({ q: 'NO' }), -1); await run(T, [a, b, c], 1.5); assert.deepEqual(b.words, [['Mila', { m: 'Hoi Jun' }]]); assert.deepEqual(a.words, []);
  assert.equal(a.T.say({ q: 'hello' }), 0); await run(T, [a, b, c], 1); assert.deepEqual(b.words.at(-1), ['Mila', { q: 'hello' }]); const said = H.log.filter(m => m[0] === 't'); assert.deepEqual(Object.keys(said[0][1]), ['i', 'm']); assert.ok(said.every(m => m[2].length < 500));
  await run(T, [a, b, c], 21); b.words.length = 0; const i = a.T.id; for (let k = 0; k < 200; k++) { b.line.me.msg('t', { i, m: 'flood ' + k }); await T.go(50); } assert.ok(b.words.length <= 7, `${b.words.length} of 200`); c.T.say({ m: 'ik ook' }); await run(T, [a, b, c], 0.5); assert.deepEqual(b.words.at(-1), ['Li', { m: 'ik ook' }], 'somebody else is still heard');
  const n0 = b.words.length; for (const bad of [{}, { m: 'who?' }, { i: 'zzzzzzzzzz', m: 'a stranger' }, { i: b.T.id, m: 'as if it were me' }, { i: c.T.id, m: ['x'] }, { i: c.T.id, q: '__proto__' }]) b.line.me.msg('t', bad); assert.equal(b.words.length, n0);
  for (const p of [a, b, c]) p.T.close(); assert.equal(a.T.say({ m: 'x' }), -1, 'off is off');
});

test('a version that does not know the word leaves it alone, and the other way round', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'Mila'), old = phone(T, H, 'Oud', { word: undefined }); await run(T, [a, old], 3); a.T.say({ m: 'hallo' }); await run(T, [a, old], 1); assert.equal(old.T.people.size, 1); assert.equal(old.T.state, 'on'); // the game of before: no one listens to 'word'
  const n = H.log.length; old.line.me.msg('zz', { i: a.T.id, m: 'a word of later' }); a.line.me.msg('zz', { i: old.T.id, q: 'later' }); await run(T, [a, old], 1); assert.equal(a.words.length, 0); assert.equal(a.T.people.size, 1); assert.ok(H.log.length - n < 6); a.T.close(); old.T.close();
});

test('every ready phrase is there in both languages, short enough, and its word gets over the line', () => {
  const nl = texts('nl'), zh = texts('zh'); assert.equal(new Set(QUICK).size, QUICK.length); for (const q of QUICK) { const k = 'chat.q.' + q; assert.ok(nl.has(k), k); assert.deepEqual(wordOf({ q }), { q }); assert.notEqual(nl(k), zh(k)); assert.match(zh(k), /\p{Script=Han}/u); assert.doesNotMatch(nl(k), /\p{Script=Han}/u); for (const t of [nl, zh]) assert.equal(cleanText(t(k)), t(k)); }
  for (const f of FACES) assert.equal(cleanText(f), f); for (const t of [nl, zh]) for (const k of ['chat', 'chat.say', 'chat.send', 'chat.me', 'chat.slow', 'chat.nobody', 'chat.mute', 'chat.unmute', 'chat.muted', 'chat.still', 'chat.key']) assert.ok(t(k)); assert.match(nl('together.what'), /chatten.*niets bewaard/); assert.match(zh('together.what'), /聊天.*不会保存/);
  for (const s of ['👍', 'Hallo!', 'x'.repeat(100), '饺'.repeat(100)]) assert.ok(reads(s) >= 5 && reads(s) <= 8);
});

test('a balloon stays on the glass, beside the small map, and two do not lie over each other', () => {
  const S = { W: 390, H: 844, top: 56, low: 694, map: { x: 284, y: 196 } }, b = { w: 200, h: 60, x: 195, y: 400 }; let seed = 4711, o = spot(b, S); assert.deepEqual([o.x, o.y, o.out, o.side], [195, 400, false, '']);
  for (const [x, y, behind, side] of [[-300, 300], [900, 100], [390, 60], [200, -500], [200, 3000], [0, 0, true, -1], [0, 0, true, 1], [380, 150]]) { o = spot({ ...b, x, y, behind, side }, S); assert.ok(o.x - 100 >= 7 && o.x + 100 <= 383, `${x}: ${o.x}`); assert.ok(o.y - 60 >= 56 && o.y <= 694, `${y}: ${o.y}`); assert.ok(o.x + 100 <= 284 || o.y - 60 >= 196, `over the map: ${x} ${y}`); }
  assert.equal(spot({ ...b, behind: true, side: -1 }, S).side, 'l'); assert.equal(spot({ ...b, x: 900 }, S).side, 'r');
  const L = apart([{ x: 100, y: 300, w: 150, h: 50 }, { x: 140, y: 310, w: 150, h: 50 }, { x: 120, y: 290, w: 150, h: 50 }, { x: 350, y: 300, w: 60, h: 50 }]); for (const p of L) for (const q of L) if (p !== q) assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2 || p.y <= q.y - q.h || q.y <= p.y - p.h);
  for (const Z of [S, { W: 844, H: 390, top: 56, low: 223, map: { x: 738, y: 200 } }, { W: 844, H: 390, top: 56, low: 57, map: { x: 738, y: 200 } }, { W: 375, H: 667, top: 56, low: 167, map: { x: 269, y: 200 } }]) for (let k = 0; k < 300; k++) { // six who talk at once, any glass, also with the keyboard up
    const r = () => ((k * 7919 + (seed = (seed * 16807) % 2147483647)) % 1000) / 1000, Q = Array.from({ length: 6 }, (_, n) => { const b = { n, w: 60 + r() * (Math.min(Z.W * 0.62, 300) - 60), h: 50 + r() * 26 }, o = spot({ ...b, x: r() * Z.W * 1.4 - Z.W * 0.2, y: r() * Z.H, behind: r() < 0.2, side: r() - 0.5 }, Z); return Object.assign(b, { X: o.x, y0: o.y }); }); room(Q, Z); const V = Q.filter(b => !b.no); if (Z.low > 160) assert.ok(V.length && !Q.find(b => b.n === 5).no, 'the newest is always there');
    for (const p of V) { assert.ok(p.y - p.h >= 4 && p.y <= Z.low + 1 && p.x - p.w / 2 >= 2 && p.x + p.w / 2 <= Z.W, 'on the free glass'); assert.ok(p.x + p.w / 2 <= Z.map.x || p.y - p.h >= Z.map.y, 'not over the map'); for (const q of V) if (p !== q) assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2 || p.y <= q.y - q.h || q.y <= p.y - p.h, 'not over each other'); }
  }
});

// ---------------------------------------------------------------- the glass, pretend: as much of a page as chat.js asks for
function page() {
  const ears = o => { o.ear = {}; o.addEventListener = (n, f) => (o.ear[n] ||= new Set()).add(f); o.removeEventListener = (n, f) => o.ear[n]?.delete(f); o.fire = (n, e = {}) => { const q = { target: o, preventDefault() { q.defaultPrevented = true; }, stopPropagation() {}, ...e }; for (const f of [...(o.ear[n] || [])]) f(q); return q; }; return o; };
  const win = ears({ innerWidth: 390, innerHeight: 844, scrollX: 0, scrollY: 0, scrollTo() {} }), doc = { defaultView: win, activeElement: null }; let made = 0;
  const el = tag => { made++; const cls = new Set(), e = ears({ tagName: tag.toUpperCase(), kids: [], dataset: {}, attrs: {}, text: '', value: '', offsetWidth: 120, offsetHeight: 50, clientWidth: 390, clientHeight: 844, style: { setProperty() {} }, ownerDocument: doc,
    classList: { add: k => cls.add(k), remove: (...k) => k.forEach(q => cls.delete(q)), contains: k => cls.has(k), toggle: (k, v = !cls.has(k)) => { v ? cls.add(k) : cls.delete(k); return v; } }, setAttribute(k, v) { e.attrs[k] = v; }, append(...l) { for (const c of l) { c.up = e; e.kids.push(c); } }, replaceChildren(...l) { e.kids = []; e.append(...l); }, remove() { if (e.up) e.up.kids = e.up.kids.filter(q => q !== e); }, contains: q => q === e || e.kids.some(k => k.contains(q)), closest: () => null, querySelector: () => null, getBoundingClientRect: () => ({ left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 }), focus() { doc.activeElement = e; e.fire('focus'); }, blur() { if (doc.activeElement === e) { doc.activeElement = null; e.fire('blur'); } } });
    Object.defineProperty(e, 'className', { get: () => [...cls].join(' '), set: v => { cls.clear(); v.split(' ').filter(Boolean).forEach(k => cls.add(k)); } }); Object.defineProperty(e, 'textContent', { get: () => e.text + e.kids.map(k => k.textContent).join(''), set: v => { e.kids = []; e.text = String(v); } }); Object.defineProperty(e, 'innerHTML', { get: () => e.html || '', set: v => { e.html = v; } }); return e; };
  doc.createElement = el; const root = el('div'); return { win, doc, root, el, find: (k, o = root) => { const L = []; (function go(e) { if (e.classList.contains(k)) L.push(e); e.kids.forEach(go); })(o); return L; } };
}
function setup(lang = 'nl') {
  const G = page(), figs = new Map(), sent = [], played = [], P = { calm: false, answer: 0 }, camera = new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 500); camera.position.set(0, 3, 8); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); let each = null; const X = {};
  const H = createChat({ w: { camera }, me: { x: 0, y: 0, z: 0 }, X, ui: { layer: c => { const e = G.el('div'); e.className = c; G.root.append(e); return e; }, each: f => { each = f; return () => { each = null; }; } }, audio: { play: (n, o) => played.push([n, o.vol]) }, t: texts(lang), root: G.root, quiet: () => P.calm, menu: () => !!P.menu, input: { reset() { P.let = (P.let || 0) + 1; } }, figs, send: v => { if (!P.answer) sent.push(v); return P.answer; } });
  const mate = (id, name, x = 1) => { const F = { P: { id, name }, x, y: 0, z: 0 }; figs.set(id, F); return F.P; }, tick = (s = 0.1) => { for (let i = 0; i < Math.max(1, Math.round(s * 20)); i++) each?.(0.05); };
  return { ...G, H, figs, sent, played, P, X, mate, tick, get running() { return !!each; }, btn: G.find('ch-btn')[0], field: G.find('ch-in')[0], go: G.find('ch-go')[0], balloons: () => G.find('sky-b').map(e => e.textContent), log: () => G.find('ch-r').map(e => e.kids.map(k => k.textContent).join(': ')) };
}

test('the button is only there while a colleague is; what he says is a balloon and can be read back in your own language', () => {
  const s = setup('zh'); s.tick(); assert.ok(!s.btn.classList.contains('is-on')); s.win.fire('keydown', { code: 'KeyT', target: null }); assert.equal(s.H.open, false, 'nobody there: no key either'); const m = s.mate('aaaaaaaaaa', 'Mila'); s.tick(); assert.ok(s.btn.classList.contains('is-on'));
  s.H.heard(m, { q: 'hello' }); s.tick(); assert.deepEqual(s.balloons(), ['Mila你好！']); assert.equal(s.H.over(m.id), true); assert.equal(s.H.speaker.id, m.id); assert.ok(s.played.at(-1)[1] < 0.5, 'soft'); s.H.heard(m, { q: 'notyet' }); assert.equal(s.balloons().length, 1, 'a phrase of a later version is not shown');
  s.H.heard(m, { m: '<img src=x onerror=alert(1)>' }); s.tick(); assert.deepEqual(s.balloons(), ['Mila<img src=x onerror=alert(1)>'], 'one balloon each, as plain text'); assert.ok(s.find('sky-b')[0].kids.every(k => !k.html)); s.btn.onclick(); assert.equal(s.H.open, true); assert.deepEqual(s.log(), ['Mila: 你好！', 'Mila: <img src=x onerror=alert(1)>']);
  s.field.value = ' 一起去 吧 '; s.go.onclick(); assert.deepEqual(s.sent, [{ m: '一起去 吧' }]); assert.equal(s.field.value, ''); s.tick(); assert.equal(s.balloons().length, 2); assert.equal(s.log().at(-1), '你: 一起去 吧'); assert.ok(s.X.face, 'you move your mouth'); s.tick(9); assert.equal(s.balloons().length, 0); assert.equal(s.X.face, undefined); assert.equal(s.H.speaker, null);
  for (let i = 0; i < 40; i++) s.H.heard(m, { m: 'n' + i }); assert.equal(s.H.lines.length, KEPT); s.figs.clear(); s.H.gone(m); s.tick(); assert.equal(s.H.open, true, 'who is typing keeps the line: else the rest of the words would be steps'); assert.ok(s.btn.classList.contains('is-on')); s.btn.onclick(); s.tick(); assert.equal(s.H.open, false); assert.ok(!s.btn.classList.contains('is-on')); assert.equal(s.balloons().length, 0); s.H.dispose(); assert.equal(s.root.kids.length, 0); assert.equal(s.running, false); assert.ok([...Object.values(s.win.ear), ...Object.values(s.root.ear)].every(q => q.size === 0)); assert.equal(s.H.lines.length, 0, 'nothing stays');
});

test('too quick: what you typed stays, and a phrase does not fold the line', () => {
  const s = setup(); s.mate('aaaaaaaaaa', 'Mila'); s.tick(); s.btn.onclick(); s.field.value = 'nog iets'; s.P.answer = 900; s.go.onclick(); assert.equal(s.field.value, 'nog iets'); assert.equal(s.log().length, 0); assert.ok(s.go.classList.contains('is-wait')); s.P.answer = 9000; s.go.onclick(); assert.equal(s.find('ch-note')[0].textContent, 'Even rustig aan'); s.P.answer = -1; s.go.onclick(); assert.match(s.find('ch-note')[0].textContent, /niemand/); s.H.dispose();
});

test('a name you tap is not heard any more, also when he goes and comes back, until you tap it again', () => {
  const s = setup(), a = s.mate('aaaaaaaaaa', 'Mila'), b = s.mate('bbbbbbbbbb', 'Jun'); s.tick(); s.H.heard(a, { m: 'een' }); s.H.heard(b, { m: 'twee' }); s.btn.onclick(); s.find('ch-n')[0].onclick(); assert.deepEqual(s.log(), ['Jun: twee']); assert.deepEqual(s.balloons(), ['Juntwee']); s.H.heard(a, { m: 'drie' }); assert.equal(s.H.lines.length, 2);
  s.figs.delete(a.id); const again = s.mate('cccccccccc', 'Mila'); s.H.heard(again, { m: 'vier' }); assert.deepEqual(s.log(), ['Jun: twee']); s.H.dispose(); const n = setup(), c = n.mate('dddddddddd', 'Mila'); n.tick(); n.H.heard(c, { m: 'vijf' }); assert.equal(n.H.lines.length, 0, 'the next land too'); n.btn.onclick(); n.find('is-still')[0].onclick(); n.H.heard(c, { m: 'zes' }); assert.deepEqual(n.log(), ['Mila: zes']); assert.equal(n.find('is-still').length, 0); n.H.dispose();
});

test('a fight, a photo or the book: no button, no balloon, no line; what is said waits as a small dot', () => {
  const s = setup(), m = s.mate('aaaaaaaaaa', 'Mila'); s.tick(); s.H.heard(m, { m: 'een' }); s.btn.onclick(); s.P.calm = true; s.tick(); assert.equal(s.H.open, false); assert.ok(s.find('ch-layer')[0].classList.contains('is-off')); assert.equal(s.balloons().length, 0); const n = s.played.length; s.H.heard(m, { m: 'twee' }); assert.equal(s.played.length, n, 'no sound either'); assert.equal(s.balloons().length, 0); s.win.fire('keydown', { code: 'KeyT', target: null }); assert.equal(s.H.open, false);
  s.P.calm = false; s.tick(); assert.ok(s.btn.classList.contains('has-news')); s.btn.onclick(); assert.ok(!s.btn.classList.contains('has-news')); assert.equal(s.log().length, 2); s.H.fold(); s.root.dataset.view = 'photo'; s.tick(); s.H.heard(m, { m: 'drie' }); assert.equal(s.balloons().length, 0); assert.equal(s.H.news, 1); s.H.dispose();
});

test('keys: T and Enter open it, Escape closes it, Enter sends, and not while the Chinese keyboard is choosing', () => {
  const s = setup(); s.mate('aaaaaaaaaa', 'Mila'); s.tick(); const box = s.find('ch')[0], key = (o, code, more) => o.fire('keydown', { code, key: code, target: null, ...more });
  assert.ok(key(s.win, 'KeyT').defaultPrevented); assert.equal(s.H.open, true); assert.equal(s.doc.activeElement, s.field); assert.equal(s.P.let, 1, 'keys that were down are let go'); key(box, 'Escape', { target: s.field }); assert.equal(s.H.open, false); key(s.win, 'Enter', { defaultPrevented: true }); assert.equal(s.H.open, false, 'Enter was for the button on the glass'); key(s.win, 'KeyT', { ctrlKey: true }); key(s.win, 'KeyT', { target: { tagName: 'INPUT' } }); assert.equal(s.H.open, false); key(s.win, 'Enter'); assert.equal(s.H.open, true);
  s.field.value = 'ni hao'; key(box, 'Enter', { target: s.field, isComposing: true }); key(box, 'Enter', { target: s.field, keyCode: 229 }); assert.equal(s.sent.length, 0); key(box, 'Enter', { target: s.field }); assert.deepEqual(s.sent, [{ m: 'ni hao' }]); assert.equal(s.H.open, true); key(box, 'Enter', { target: s.field }); assert.equal(s.H.open, false, 'an empty Enter: back to walking'); let stopped = 0; s.H.unfold(); box.fire('keydown', { key: 'w', code: 'KeyW', target: s.field, stopPropagation() { stopped++; } }); assert.equal(stopped, 1, 'the game does not hear what you type');
  s.root.fire('pointerdown', { target: s.root }); assert.equal(s.H.open, false, 'a tap on the world'); s.P.menu = true; s.tick(); key(s.win, 'KeyT'); assert.equal(s.H.open, false, 'not under a list'); s.H.dispose();
});

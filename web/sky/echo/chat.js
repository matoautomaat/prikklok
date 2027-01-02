// WOLKENTUIN: talking with colleagues in your land. No robot: people type or tap something, and it stands in a small balloon above who says it, as with the characters of the game.
// It belongs to "Samen spelen" (echo/friends.js makes it and brings the words over the line: together.js). Nothing is kept: the last lines are in the memory of this page and gone when you leave the land.
//   const H = createChat({ w, me, X, ui, audio, t, root, quiet, menu, input, figs, send, up })
//      figs: Map id -> { P: { id, mark, name }, x, y, z }, who is here     send({ q } | { m }) -> 0 said, more: ms to wait, less: nobody there     up(): the line is there     quiet(): a fight or a film     menu(): a list of a part lies over the picture     input: the hands (input.js), let go when you begin to type
//   H.heard(P, { q } | { m })     H.gone(P)     H.speaker -> { id, x, y, z } who speaks now, to look at     H.face(id) -> a face while he speaks     H.over(id): his balloon has his name, the tag can go     H.clear()     H.dispose()
//
// On the glass: a round button under the small map, only there while a colleague is here. It opens one low line: faces, ready phrases and a field to type in. The game goes on.
// The keyboard of a phone: we put the line above it ourselves and the page never moves (see `keyboard`).
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { cleanText, LONG } from './together.js';

export const QUICK = ['hello', 'here', 'follow', 'race', 'help', 'well', 'thanks', 'wait', 'yes', 'look', 'pretty', 'tea', 'dumpling', 'cloud', 'sleepy', 'bye']; // travels as this word, everybody reads it in his own language: 'chat.q.*' in texts.js. New ones may be added; one that is not known here is not shown
export const FACES = ['😄', '😂', '😍', '😮', '😢', '👍', '❤️', '🎉', '🥟'];
export const KEPT = 12, SPEAK = 2.6, HEAR = 30; // lines to read back, seconds somebody is looked at at most, metres you turn your head for
export const reads = s => Math.min(8, Math.max(5, 4 + [...s].reduce((n, c) => n + (/\p{Script=Han}/u.test(c) ? 0.12 : 0.055), 0))); // seconds a balloon stays
// Who you do not want to hear: only the mark of that person (together.js), never a name, so a namesake is still heard. It stays on this phone until you tap the name again
const muted = new Set(), QUIET = 'sky.quiet', told = new WeakSet(), sign = P => P.mark || P.id;
export const silenced = mark => muted.has(mark); // somebody you do not want to hear
export function recall(win) { try { const o = JSON.parse(win.localStorage.getItem(QUIET)); for (const i of o?.i?.slice(-40) || []) if (/^[a-z0-9]{8,12}$/.test(i)) muted.add(i); } catch { /* closed, or never */ } }
function retain(win) { try { if (muted.size) win.localStorage.setItem(QUIET, JSON.stringify({ i: [...muted].slice(-40) })); else win.localStorage.removeItem(QUIET); } catch { /* closed */ } }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), svg = d => `<svg class="sky-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TALK = svg('<path d="M6 8.500h20a2 2 0 0 1 2 2v9.500a2 2 0 0 1-2 2H15l-5.500 5V22H6a2 2 0 0 1-2-2v-9.500a2 2 0 0 1 2-2Z"/><path d="M10.500 15.200h.01M16 15.200h.01M21.500 15.200h.01" stroke-width="3"/>'), SEND = svg('<path d="M16 25V8M9 14.500 16 7.500l7 7"/>'), SHUT = svg('<path d="M8 12.500l8 8 8-8"/>');

// Which balloon stands where, px. Pure, so it can be tested. b: { x, y (the head on the glass), behind, side, w, h }; S: { W, H, top, low, map: { x, y } } the free glass; map: what stands at the top right, its left side and its underside
export function spot(b, S, o = {}) {
  const hw = b.w / 2 + 8, out = b.behind || b.x < 0 || b.x > S.W || b.y < -20 || b.y > S.H + 40; let x = b.x, y = b.y; o.side = '';
  if (out) { if (b.behind || x < 0 || x > S.W) { o.side = (b.behind ? b.side : x - S.W / 2) < 0 ? 'l' : 'r'; x = o.side === 'l' ? 0 : S.W; } if (b.behind) y = S.H * 0.42; }
  x = clamp(x, hw, Math.max(hw, S.W - hw)); const top = Math.min(S.top, Math.max(6, S.low - b.h)) + b.h; y = clamp(y, top, Math.max(top, S.low));
  if (S.map && x + b.w / 2 > S.map.x - 6 && y - b.h < S.map.y + 6) { if ((out || S.map.x - 6 < b.w + 16) && S.map.y + 8 + b.h <= S.low) y = S.map.y + 8 + b.h; else x = S.map.x - 6 - b.w / 2; } // never over the buttons at the right
  const l = S.map?.left; if (l && x - b.w / 2 < l.x + 6 && y - b.h < l.y + 6) { if (l.y + 8 + b.h <= S.low) y = l.y + 8 + b.h; else x = Math.max(x, l.x + 6 + b.w / 2); } // nor over the small map at the left
  o.x = x; o.y = y; o.out = out; return o;
}
const cross = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && a.y > b.y - b.h - 9 && a.y - a.h < b.y + 9, corner = (b, S) => !!S.map && b.x + b.w / 2 > S.map.x - 5 && b.y - b.h < S.map.y + 5, leftish = (b, S) => !!S.map?.left && b.x - b.w / 2 < S.map.left.x + 5 && b.y - b.h < S.map.left.y + 5;
export function apart(L, S = null) { // two who stand together: the balloon of the one goes above that of the other
  L.sort((a, b) => b.y - a.y); for (let i = 1; i < L.length; i++) for (let n = 0; n < i; n++) for (let j = 0; j < i; j++) { const a = L[i], b = L[j]; if (!cross(a, b)) continue; a.y = b.y - b.h - 10; if (S && leftish(a, S)) a.x = Math.max(a.x, S.map.left.x + 6 + a.w / 2); if (S && corner(a, S)) a.x = Math.min(a.x, S.map.x - 6 - a.w / 2); } return L;
}
export function room(L, S) { // all balloons on the free glass, the newest first; for which there is no room is not shown (b.no): it can be read back in the line
  const K = []; for (const b of [...L].sort((a, b) => b.n - a.n)) {
    const Q = apart([...K, b].map(o => Object.assign(o, { x: o.X, y: o.y0 })), S); b.no = Q.some((a, i) => a.y - a.h < Math.max(4, S.top - 6) /* the row of buttons at the top stays free */ || a.y > S.low + 1 || a.x - a.w / 2 < 2 || corner(a, S) || leftish(a, S) || Q.some((o, j) => j > i && cross(a, o))); if (!b.no) K.push(b);
  }
  apart(K.map(o => Object.assign(o, { x: o.X, y: o.y0 })), S); return L;
}

export function createChat({ w, me, X = {}, ui, audio, t, root, quiet = () => false, menu = () => false, input = null, figs, send, up = () => true }) {
  const doc = root.ownerDocument, win = doc.defaultView, V = new THREE.Vector3(), mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const layer = ui.layer('ch-layer'), sky = mk('div', 'ch-sky'), btn = mk('button', 'sky-round ch-btn'), box = mk('div', 'ch'), log = mk('div', 'ch-log'), quick = mk('div', 'ch-q'), phrases = mk('div', 'ch-w'), smiles = mk('div', 'ch-f'), line = mk('div', 'ch-line'), field = mk('input', 'ch-in'), go = mk('button', 'ch-go'), honest = mk('p', 'ch-all', t('chat.all')), hush = mk('p', 'ch-still');
  for (const b of [btn, go]) b.type = 'button'; btn.innerHTML = TALK; btn.setAttribute('aria-label', t('chat')); btn.title = t('chat.key'); go.innerHTML = SEND; go.setAttribute('aria-label', t('chat.send')); log.setAttribute('role', 'log');
  Object.assign(field, { type: 'text', placeholder: t('chat.say'), autocomplete: 'off', spellcheck: false, enterKeyHint: 'send' }); field.setAttribute('aria-label', t('chat.say')); field.setAttribute('autocapitalize', 'sentences'); field.name = 'wolk'; // a name no phone knows an address for
  const chip = (cls, text, v) => { const b = mk('button', cls, text); b.type = 'button'; b.onclick = () => { if (tell(v) && doc.activeElement !== field) fold(); }; return b; };
  for (const q of QUICK) if (t.has('chat.q.' + q)) phrases.append(chip('ch-p', t('chat.q.' + q), { q })); for (const f of FACES) smiles.append(chip('ch-s', f, { m: f }));
  quick.append(smiles, phrases); line.append(field, go); honest.hidden = hush.hidden = true; box.append(honest, hush, log, quick, line); layer.append(sky, btn, box);

  let open = false, seen = false, hid = false, news = 0, count = 0, lookT = 0, speaker = null, mine = false, note = '', noteT = null, waitT = null, dead = false; const lines = [], talks = new Map(), map = { x: 0, y: 0, on: false }, S = { W: 0, H: 0, top: 0, low: 0, map: null };
  recall(win); const still = P => muted.has(sign(P)), hidden = () => quiet() || menu() || root.classList.contains('is-quiet') || (root.dataset.view || 'play') !== 'play', words = v => (v.q ? t.has('chat.q.' + v.q) ? t('chat.q.' + v.q) : '' : v.m);

  // ---------------------------------------------------------------- saying and hearing
  function tell(v) {
    const text = words(v); if (!text) return false; const r = send(v); if (r < 0) { hint(t('chat.nobody')); return false; }
    if (r > 0) { go.classList.add('is-wait'); clearTimeout(waitT); waitT = setTimeout(() => go.classList.remove('is-wait'), r); if (r > 1600) hint(t('chat.slow')); return false; } // too quick: what you typed stays where it is
    audio.play?.('tap', { vol: 0.5 }); add('me', null, text); balloon('me', '', text); return true;
  }
  function heard(P, v) {
    const text = words(v); if (dead || !text || still(P)) return; add(P.id, P.name, text, sign(P)); if (hidden()) { news++; return; } // a fight, a photo, the book: it waits
    balloon(P.id, P.name, text); audio.play?.('pick', { vol: 0.32 });
  }
  function add(id, name, text, mark = '') { lines.push({ id, mark, name, text }); if (lines.length > KEPT) lines.shift(); if (open) write(); }
  function hint(text) { note = text; clearTimeout(noteT); noteT = setTimeout(() => { note = ''; if (open) write(); }, 3500); if (open) write(); }
  function copy() { lines.push({ id: null, name: '', text: t('chat.copy'), warn: true }); if (lines.length > KEPT) lines.shift(); if (open) write(); else { news++; if (!hidden()) mark(); } } // somebody writes under your name
  function mute(P) { muted.add(sign(P)); retain(win); for (const { P: q } of [...figs.values(), { P }]) if (still(q)) { pop(q.id); if (speaker?.id === q.id) speaker = null; } hint(t('chat.muted', { n: P.name })); } // the person: also on his other phone
  function unmute(P) { muted.delete(sign(P)); retain(win); write(); }
  function write() { // who you do not hear now (above the list, so it never scrolls away), and the last lines
    const L = [], Q = [...figs.values()].map(F => F.P).filter((P, i, A) => still(P) && A.findIndex(q => sign(q) === sign(P)) === i); hush.hidden = !Q.length; hush.replaceChildren(mk('span', '', t('chat.still'))); for (const P of Q) { const b = mk('button', 'ch-n is-still', P.name); b.type = 'button'; b.setAttribute('aria-label', t('chat.unmute', { n: P.name })); b.onclick = () => unmute(P); hush.append(b); }
    for (const l of lines) { if (l.warn) { L.push(mk('p', 'ch-note', l.text)); continue; } if (l.name && still(l)) continue; const r = mk('p', 'ch-r'), b = mk(l.name ? 'button' : 'b', 'ch-n', l.name || t('chat.me')); if (l.name) { b.type = 'button'; b.title = t('chat.mute', { n: l.name }); b.setAttribute('aria-label', b.title); b.onclick = () => mute(l); } r.append(b, mk('span', '', l.text)); L.push(r); }
    if (note) L.push(mk('p', 'ch-note', note)); log.replaceChildren(...L); log.hidden = !L.length; log.scrollTop = log.scrollHeight; tall();
  }

  // ---------------------------------------------------------------- the balloons
  function balloon(id, name, text) {
    pop(id); const e = mk('div', 'sky-b' + (FACES.includes(text) ? ' is-face' : '')); if (name) e.append(mk('b', '', name)); const s = mk('span', '', text); if (/\p{Script=Han}/u.test(text)) s.lang = 'zh'; e.append(s); sky.append(e);
    const n = [...text].length, W = s.getBoundingClientRect?.().width, old = e.offsetWidth; if (W && old && s.getClientRects?.().length > 1) e.style.width = Math.ceil(Math.max(W, e.firstChild.getBoundingClientRect().width)) + (old - e.clientWidth) + parseFloat(win.getComputedStyle(e).paddingLeft) * 2 + 1 + 'px'; // two lines: not wider than the words
    talks.set(id, { id, e, n: ++count, T: reads(text), talk: Math.min(SPEAK, 0.7 + n * 0.05), w: e.offsetWidth, h: e.offsetHeight, x: 0, y: 0, lift: null, side: '' }); speaker = { id, x: 0, y: 0, z: 0, T: SPEAK + 0.6 };
  }
  function pop(id) { const b = talks.get(id); if (b) { talks.delete(id); b.e.remove(); } }
  const where = id => (id === 'me' ? { x: X.x ?? me.x, y: X.y ?? me.y, z: X.z ?? me.z } : figs.get(id)), L = [];
  function draw(dt) {
    L.length = 0; const c = w.camera; S.W = root.clientWidth; S.H = root.clientHeight; S.top = 56; S.low = open ? S.H - lift - high - 12 : Math.min(S.H - 150, map.low || 1e9); S.map = map.on ? map : null;
    if (speaker) { const q = where(speaker.id); if (!q || (speaker.T -= dt) < 0) speaker = null; else { speaker.x = q.x; speaker.y = q.y + 1.35; speaker.z = q.z; } }
    for (const b of talks.values()) {
      const q = where(b.id); b.T -= dt; b.talk -= dt; if (!q || q.x == null || b.T < -0.3) { pop(b.id); continue; }
      V.set(q.x, q.y + 1.86, q.z).applyMatrix4(c.matrixWorldInverse); b.behind = V.z > -0.25; b.right = V.x; if (!b.behind) V.applyMatrix4(c.projectionMatrix); const px = b.behind ? 0 : (V.x + 1) / 2 * S.W, py = b.behind ? 0 : (1 - V.y) / 2 * S.H - 10; // the point of the balloon is just above the head
      const o = spot({ x: px, y: py, behind: b.behind, side: b.right, w: b.w, h: b.h }, S, b.o ||= {}); b.X = o.x; b.y0 = o.y; b.px = px; L.push(b);
    }
    room(L, S);
    for (const b of L) { const up = b.y - b.y0; b.lift = b.lift == null || !b.on ? up : b.lift + (up - b.lift) * Math.min(1, dt * 12); const side = b.o.side || (b.o.out || Math.abs(b.lift) > 90 ? 'n' : ''); if (side !== b.side) { b.side = side; b.e.dataset.side = side; } const tail = side ? 0 : Math.round(clamp(b.px - b.x, 20 - b.w / 2, b.w / 2 - 20)); if (tail !== b.tail) { b.tail = tail; b.e.style.setProperty('--tail', tail + 'px'); } // at the edge of the glass the point still stands above the head
      b.e.style.transform = `translate(${b.x.toFixed(1)}px,${(b.y0 + b.lift).toFixed(1)}px) translate(-50%,-100%)`; const on = b.T > 0 && !b.no; if (on !== b.on) { b.on = on; b.e.classList.toggle('is-on', on); } }
  }

  // ---------------------------------------------------------------- the line
  let high = 0, lift = 0, known = 0, pinned = null, checks = null, scroll = null; const vv = win.visualViewport || null, coarse = () => root.classList.contains('is-touch');
  const tall = () => { high = open ? box.offsetHeight : 0; root.style.setProperty('--ch-h', Math.round(high + lift) + 'px'); };
  function unfold() { if (open || !seen || dead) return; open = true; news = 0; mark(); honest.hidden = told.has(win); told.add(win); /* the first time in every visit: who can read along, and how not to hear somebody */ write(); root.classList.add('is-chat'); place(); box.classList.add('is-on'); btn.innerHTML = SHUT; btn.setAttribute('aria-expanded', 'true'); tall(); log.scrollTop = log.scrollHeight; if (!coarse()) field.focus({ preventScroll: true }); }
  function fold() { if (!open) return; open = false; field.blur(); root.classList.remove('is-chat'); box.classList.remove('is-on'); btn.innerHTML = TALK; btn.setAttribute('aria-expanded', 'false'); tall(); }
  const mark = () => btn.classList.toggle('has-news', news > 0);
  const long = () => { const n = [...field.value.normalize('NFC').trim()].length - LONG; if (n > 0) hint(t('chat.long', { n })); return n > 0; }; // nothing is cut off: you make it shorter yourself
  // Letters that are still to become Chinese characters are never sent. A space ends them: the first choice, or on a keyboard with plain letters the word itself.
  // Only an Android phone without Chinese also `composes` a plain word; there it must look like Chinese (two syllables, or characters came out of this keyboard before).
  let mix = null, han = false, ended = 0, down = 0; const nav = win.navigator || {}, plain = /Android/i.test(nav.userAgent || '') && t.lang !== 'zh' && !(nav.languages || []).some(l => /^zh/i.test(l));
  const half = s => /[a-z\u3105-\u312f\u31a0-\u31ef]/i.test(s || '') && (!plain || han || /\s|'(?!(?:ll|re|ve)$)[a-z]{2}|[\u3105-\u312f\u31a0-\u31ef]|\p{Script=Han}/iu.test(s));
  function send_() { const at = down || Date.now(); down = 0; if (half(mix) || ended > at - 80) { ended = 0; return hint(t('chat.choose')); } say(); } // the button. Some computers turn the letters loose the moment you press it: that is not a choice either
  function say() { if (long()) return; const m = cleanText(field.value); if (!m) { if (!coarse()) fold(); return; } if (tell({ m })) { field.value = ''; go.classList.remove('is-on'); } }

  // The keyboard of a phone lies over the page. We ask for the field without scrolling and put the line above the keyboard ourselves, before it is there, so the phone has no reason to move the page;
  // the game keeps its own size (some phones make the page lower), and when the keyboard goes everything is where it was.
  function keyboard() {
    if (!pinned) return; if (root.clientWidth !== pinned.w && win.innerWidth !== pinned.w) { free(); pin(); } // the phone was turned round
    const k = vv && vv.scale < 1.05 ? Math.round(root.clientHeight - vv.offsetTop - vv.height) : 0; if (k > 90) lift = known = k; else if (!pinned.wait) lift = 0; else return; box.style.setProperty('--kb', lift + 'px'); root.classList.toggle('is-keys', lift > 0); tall();
  }
  function pin() { root.style.height = root.clientHeight + 'px'; root.style.bottom = 'auto'; pinned = { w: win.innerWidth, wait: true }; soon(); }
  function soon() { clearTimeout(checks); checks = setTimeout(() => { if (pinned) { pinned.wait = false; keyboard(); } }, 1100); } // no keyboard after a second: there is one on the table
  function free() { pinned = null; clearTimeout(checks); root.style.height = root.style.bottom = ''; }
  function typing() { if (!coarse()) return; if (pinned) { pinned.wait = true; soon(); } else { scroll = [win.scrollX, win.scrollY]; pin(); } lift = known && root.clientHeight > known + 120 ? known : Math.round(root.clientHeight * (root.clientHeight > root.clientWidth ? 0.42 : 0.55)); box.style.setProperty('--kb', lift + 'px'); root.classList.add('is-keys'); tall(); }
  function typed() { if (!pinned) return; lift = 0; box.style.setProperty('--kb', '0px'); root.classList.remove('is-keys'); tall(); clearTimeout(checks); let n = 0; const back = () => { if (doc.activeElement === field && open) return; if (scroll && (win.scrollX !== scroll[0] || win.scrollY !== scroll[1])) win.scrollTo(...scroll); if (vv && vv.height < root.clientHeight - 90 && n++ < 8) checks = setTimeout(back, 120); else free(); }; checks = setTimeout(back, 60); }

  // ---------------------------------------------------------------- hands and keys
  const off = [], on = (o, n, f, q) => { o?.addEventListener?.(n, f, q); off.push(() => o?.removeEventListener?.(n, f, q)); };
  btn.onclick = () => (open ? fold() : unfold()); go.onclick = send_; on(go, 'pointerdown', () => { down = Date.now(); }); on(field, 'focus', () => { input?.reset?.(); /* a key that was still down stops walking: from here on you type */ typing(); }); on(field, 'blur', typed);
  on(field, 'touchend', e => { if (doc.activeElement === field) return; e.preventDefault(); typing(); field.focus({ preventScroll: true }); }, { passive: false });
  on(field, 'input', e => { go.classList.toggle('is-on', !!field.value.trim()); if (!e.isComposing) long(); });
  on(field, 'compositionstart', () => { mix = ''; }); on(field, 'compositionupdate', e => { mix = e.data || ''; }); on(field, 'compositionend', e => { mix = null; ended = half(e.data) ? Date.now() : 0; han ||= /\p{Script=Han}/u.test(e.data || ''); long(); });
  on(box, 'mousedown', e => { if (e.target !== field) e.preventDefault(); }); // a tap on a phrase does not take the keyboard away
  on(btn, 'mousedown', e => e.preventDefault());
  on(box, 'keydown', e => { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return; /* the Chinese keyboard is still choosing */ if (e.key === 'Escape') { e.preventDefault(); fold(); } else if (e.key === 'Enter' && e.target === field) { e.preventDefault(); if (!e.repeat) say(); } });
  on(win, 'keydown', e => { if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || open || !seen || hid || !['KeyT', 'Enter', 'NumpadEnter'].includes(e.code) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.code !== 'KeyT' && doc.activeElement?.closest?.('button')) return; e.preventDefault(); unfold(); }); // Enter is for the button on the glass first (main.js), T always
  on(root, 'pointerdown', e => { if (open && !box.contains(e.target) && !btn.contains(e.target)) fold(); }, true); // the world again: what you typed stays
  on(vv, 'resize', keyboard); on(vv, 'scroll', keyboard);

  function place() { // at the right in one line under the book and the button with your friends; the small map is at the left
    const R = root.getBoundingClientRect(); if (!R.width) return; const rect = q => { const r = root.querySelector(q)?.getBoundingClientRect(); return r && r.width > 20 && r.height > 20 ? r : null; }, m = rect('[data-minimap], .sky-mini'), b = rect('.sky-tools [data-do=book]'), f = rect('.on-btn');
    const y = f ? f.bottom - R.top + 6 : b ? b.bottom - R.top + 12 : 60, x = b ? R.right - b.right : 14;
    const cut = m && R.height <= 480 && R.width > R.height ? Math.max(0, Math.round(m.right - R.left + 8 - (R.width - (box.offsetWidth || 0) - (box.cut || 0)) / 2)) : 0; if (cut !== (box.cut || 0)) { box.cut = cut; box.style.setProperty('--cut', cut + 'px'); } // a phone lying down: the line begins beside the small map
    if (x !== btn.X || y !== btn.Y) { btn.X = x; btn.Y = y; btn.style.right = Math.max(0, x) + 'px'; btn.style.top = y + 'px'; } const l = rect('.qu-line:not([hidden])'), d = rect('.da-btn:not([hidden])'), a = root.classList.contains('has-act') && rect('.sky-act'); // the quest line under the small map, a button under ours (dancing), the big button of what you can do here
    map.on = true; map.x = R.width - x - 40; map.y = Math.max(y + 40, d ? d.bottom - R.top : 0); map.low = a ? Math.max(120, a.top - R.top - 6) : 0; map.left = m && { x: Math.max(m.right, l ? l.right : 0) - R.left, y: Math.max(m.bottom, l ? l.bottom : 0) - R.top };
  }
  function update(dt) {
    if (dead) return; const h = hidden(); if (h !== hid) { hid = h; layer.classList.toggle('is-off', h); if (h) { fold(); for (const id of [...talks.keys()]) pop(id); speaker = null; } else mark(); }
    const here = figs.size > 0 && up(); if (here !== seen && (here || !open)) { seen = here; if (here) place(); /* first to its place, then it shows */ btn.classList.toggle('is-on', here); } /* who is typing keeps the line when the last colleague drops out for a moment: else the rest of the words would be steps */ const lips = !hid && face('me'); if (lips) { X.face = lips; mine = true; } else if (mine) { mine = false; X.face = undefined; }
    if (hid) return; if ((lookT -= dt) < 0) { lookT = 0.5; if (here || talks.size) place(); } if (talks.size || speaker) draw(dt);
  }
  const face = id => { const b = talks.get(id); return b && b.talk > 0 ? Math.sin(b.talk * 17 + Math.sin(b.talk * 7) * 2) > -0.15 ? 'hup' : 'smile' : null; };
  const stop = ui.each?.(dt => update(dt));
  return {
    heard, update, face, get speaker() { return speaker; }, get open() { return open; }, get lines() { return lines; }, get news() { return news; }, get talks() { return talks; }, over: id => !!talks.get(id)?.on, tell, unfold, fold, copy, mute, unmute, still,
    gone(P) { pop(P.id); if (speaker?.id === P.id) speaker = null; },
    clear() { fold(); lines.length = 0; news = 0; mark(); for (const id of [...talks.keys()]) pop(id); speaker = null; field.value = ''; if (mine) { mine = false; X.face = undefined; } },
    dispose() { if (dead) return; this.clear(); dead = true; free(); stop?.(); for (const f of off) f(); for (const k of [noteT, waitT, checks]) clearTimeout(k); root.classList.remove('is-chat', 'is-keys'); layer.remove(); },
  };
}

// WOLKENTUIN: dancing together. While a friend is near there is one small button with the dances. Your friends see you dance, and with one tap they dance along
// in the same beat (why that is so: dances.js). You stop by walking away, or with the same button. The music is made by the synth of the game, one loop for each dance; a dance with `song` has a recording (dance_song.js).
// Your friends hear of it by the one word that already tells them what you do (mates_say.js, `doing`): 'dance.sunny'. An older page simply sees you stand.
//   const D = createDance({ root, ui, t, X, p, w, same, audio, mates, may, pals })     mates() friends.js or null     may() you stand free     pals() your animals that walk along
//     D.word for `busy` of friends.js     D.mate(F, V, dt) from friends.js, before a friend is drawn     D.offer(F) the button "Dance along", or null     D.start(k) D.stop()
<<<<<<< HEAD
import { DANCES, NAMES, SIX, WORD, danceOf, beatOf } from './dances.js';
=======
import { DANCES, NAMES, WORD, danceOf, beatOf, tempo } from './dances.js';
>>>>>>> origin/main
import { createDancer } from './dance_body.js';
import { doingOf } from './mates_say.js';
import { popOf, sheet } from './online.js';
import { TUNES, penta } from './music.js';
import { createSong } from './dance_song.js';

const GROUPS = NAMES.filter(k => DANCES[k].group); export const NEAR = 25, HEARD = 16, JOIN = 9; // metres: a friend for whom the button is there, how far you hear his music, how near to dance along by the big button
const WORDS = { dance: ['Dance', '跳舞'], along: ['Dance along', '一起跳'], stop: ['Stop dancing', '停下'] };
// one eighth of a dance, as notes. note(what, midi, loud, seconds, { at, off, to }) as say() in music.js
export function eighth(note, d, i) {
  const at = (row, n = i) => (row ? row[n % row.length] : '.'), len = 30 / d.bpm, F = o => ({ to: 'hand', off: 0.12, ...o }), n = at(d.lead);
  if (/[0-9a-e]/.test(n)) { let k = 1; while (k < 8 && at(d.lead, i + k) === '-') k++; let m = d.key + penta(parseInt(n, 16)); if (d.voice === 'fl') while (m < 69) m += 12; note(d.voice, m, d.vol, len * k * (d.voice === 'fl' ? 0.95 : 1.6), F(d.voice === 'fl' ? { up: 0.03 } : null)); }
  const o = at(d.bass); if (/[0-9]/.test(o)) note('bs', d.key + penta(+o) - 24, 0.42, len * (at(d.bass, i + 1) === '-' ? 6 : 1.7), F()); const c = at(d.chord); if (/[0-9a]/.test(c)) for (const q of [0, 2]) note('gz', d.key + penta(parseInt(c, 16) + q), 0.13, len * 1.2, F());
  const b = at(d.bell); if (/[0-9a-e]/.test(b)) note('bl', d.key + penta(parseInt(b, 16)) + (d.key < 60 ? 12 : 0), 0.15, 0, F()); for (const k in d.drum) { const v = +at(d.drum[k]); if (v) note(k, 0, (v / 9) ** 1.3 * 0.55, 0, F()); }
}
TUNES.dance_beat ||= (note, key, o = {}) => { const d = DANCES[o.dance]; if (d) eighth((w, m, v, l, q) => note(w, m, v, l, { ...q, at: (q?.at || 0) + (o.at || 0) }), d, o.i); };

export function createDance({ root, ui, t, X, p, w, same, audio, mates = () => null, may = () => true, pals = () => [] }) {
  const doc = root.ownerDocument, zh = t.lang === 'zh' ? 1 : 0, clock = () => same.now(), me = createDancer(clock), song = createSong({ audio, clock }), layer = ui.layer('da-layer'), btn = doc.createElement('button'); sheet(doc); btn.type = 'button'; btn.className = 'sky-round da-btn'; btn.hidden = true; layer.append(btn);
  const SVG = '<svg class="sky-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.500 23.500V8l12-2.500V21"/><path d="M12.500 12.500l12-2.500"/><circle cx="9" cy="23.500" r="3.500"/><circle cx="21" cy="21" r="3.500"/></svg>';
  const pop = popOf(root, layer, btn), icon = v => { btn.innerHTML = v ? ui.icon('pause') : SVG; btn.setAttribute('aria-label', WORDS[v ? 'stop' : 'dance'][zh]); btn.title = btn.getAttribute('aria-label'); }; icon(false); let dance = '', near = false, tick = 0, tune = '', beat = -1, hush = false, dead = false, body = null;
  for (const k of [...NAMES.filter(k => DANCES[k].song), ...SIX]) /* those with a song on top */ { const b = doc.createElement('button'); b.type = 'button'; b.className = 'da-row'; b.dataset.dance = k; b.innerHTML = ui.icon(DANCES[k].icon) + '<span></span>'; b.lastChild.textContent = DANCES[k].name[zh]; b.onclick = () => { pop.show(false); start(k); }; pop.e.append(b); }
  btn.addEventListener('click', () => { if (dance) return stop(); audio.play?.('tap', { vol: 0.5 }); pop.show(!pop.open); });
  const free = () => may() && !!p.ground && Math.hypot(p.vx, p.vz) < 1.2 && !(p.dead > 0) && !p.rail && !p.vine;
  function start(k) {
    if (!DANCES[k] || !free() || X.anim && X.anim !== 'wave' && !dance) return false; const c = w.camera.position; if (!dance) p.yaw = X.yaw = Math.atan2(c.x - p.x, c.z - p.z); // you turn to the lens: the camera stays yours
    dance = k; me.set(k); X.anim = 'idle'; body = (c, dt) => { me.body(c, dt); }; X.body = body; icon(true); return true;
  }
  function stop() { if (!dance) return; dance = ''; me.set(''); if (X.anim === 'idle') X.anim = null; X.face = undefined; if (X.look === me.eyes) X.look = undefined; icon(false); }
  function music(k, vol) { // an eighth is written a moment before it sounds, so a slow picture does not make it stumble
<<<<<<< HEAD
    const M = !!k; if (M !== hush) { hush = M; audio.music?.(M ? 'off' : 'walk'); } if (k !== tune) { tune = k; beat = -1; } const rec = k && DANCES[k].song && !song.failed(DANCES[k]); song.play(rec ? DANCES[k] : null, vol); if (!k || rec) return;
=======
    if (tempo.bpm) { hush = false; tune = ''; return; } // the DJ plays: you dance on that
    const M = !!k; if (M !== hush) { hush = M; audio.music?.(M ? 'off' : 'walk'); } if (k !== tune) { tune = k; beat = -1; } if (!k) return;
>>>>>>> origin/main
    const d = DANCES[k], len = 30000 / d.bpm, ahead = 160, i = Math.floor((clock() + ahead) / len); if (i === beat) return; const late = beat < 0 || i - beat > 2 || i < beat; beat = i; if (late) return; const n = d.beats * 2; audio.play?.('dance_beat', { dance: k, i: ((i % n) + n) % n, at: Math.max(0, (i * len - clock()) / 1000), vol });
  }
  function together(figs) { // the places in a pose that they make together: everybody works it out for everybody
    for (const k of GROUPS) { const list = []; if (dance === k) list.push({ id: mates()?.talk?.id || '', x: p.x, z: p.z, yaw: p.yaw, D: me }); for (const F of figs?.values() || []) if (F.dance === k && F.dancer && F.o?.x != null) list.push({ id: F.P.id, x: F.o.x, z: F.o.z, yaw: F.o.yaw, D: F.dancer }); if (list.length) { const at = DANCES[k].group(list, w.camera.position); for (const q of list) q.D.part = at.get(q.id); } }
  }
  const who = F => danceOf(F.P.tale && F.P.track ? doingOf(F.P).what : F.P.doing?.what);
  const end = ui.each(dt => {
    if (dead) return; const figs = mates()?.figs; if ((tick -= dt) <= 0) { tick = 0.3; near = false; for (const F of figs?.values() || []) if (F.o?.x != null && F.d < NEAR) near = true; const v = near && may() || !!dance; if (btn.hidden === v) { btn.hidden = !v; if (!v) pop.show(false); } for (const b of pop.e.children) b.classList.toggle('is-on', b.dataset.dance === dance); together(figs); }
    if (dance) { if (!free() || X.anim !== 'idle' || X.body !== body) stop(); else { X.face = me.face; X.look = me.look(p.x, p.y, p.z, X.yaw ?? p.yaw); const d = DANCES[dance]; if (d.hop) { const b = Math.floor(beatOf(d, clock())); if (b !== me.pal) { me.pal = b; if (d.hop(b)) for (const B of pals()) if (B && Math.hypot(B.root.position.x - p.x, B.root.position.z - p.z) < 7) B.do?.('hop'); } } } }
    if (!dance && body && X.body === body && !me.on) { X.body = null; body = null; }
    let k = dance, vol = 1; if (!k && may()) { let far = HEARD; for (const F of figs?.values() || []) if (F.dance && F.d < far) { far = F.d; k = F.dance; } vol = Math.max(0.12, 1 - far / HEARD); } music(k, vol);
  });
  return {
    start, stop, btn, pop, get word() { return dance ? WORD + dance : ''; }, get dance() { return dance; }, get me() { return me; }, get tune() { return tune; }, song,
    mate(F, V) { const k = F.fight || F.wave > 0 || Math.hypot(F.o.vx, F.o.vz) > 1.5 ? '' : who(F); F.dance = k; const D = F.dancer ||= k ? createDancer(clock) : null; if (!D) return; D.set(k); if (!k && !D.on) { if (V.body === D.body) V.body = undefined; return; } V.anim = 'idle'; V.body = D.body; V.face = D.face ?? V.face; V.look = D.look(F.o.x, F.o.y, F.o.z, F.o.yaw); },
    offer(F) { return F.dance && F.dance !== dance && F.d < JOIN && free() ? { id: 'dance.' + F.P.id + F.dance, d: 0.9, icon: 'hand', label: WORDS.along[zh], use: () => start(F.dance) } : null; },
    dispose() { if (dead) return; stop(); music('', 0); song.stop(); dead = true; end(); if (X.body === body) X.body = null; pop.dispose(); layer.remove(); },
  };
}

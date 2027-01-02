// THE ENTRANCE OF A GIANT. It rests in its own way until you come near or strike; then it notices you, rises, roars, its name stands large, and the fight begins.
// Only pictures and sound: the rules begin after it (integration.js), so nobody is hurt, no second of the fight is lost and a replay knows nothing of it.
//   const E = createEntrance({ root, zh, C, camera, cam, me, K, audio, settings, voice })     K: the tools of view_giant.js     voice(): giant_voice.js, when it is there
//   E.start({ g, B, level, bowed, end })   end(): called once, also after a tap      E.frame(dt)      E.on      E.skip()      E.stop(): away without end()
//   E.told -> [id, 'wake' | 'quick' | 'honor'] | null     for who plays along: a second player sees it rise too (rising, below)
// What a giant does: entrance_peak.js, entrance_lands.js. What happens at one moment: entrance_words.js. Where the lens is: entrance_lens.js.
import { compile, sample } from '../echo/beasts/_move.js';
import { ENTRANCE as LANDS } from './entrance_lands.js';
import { PEAK, HONOR, HONOR_SAYS, SAYS } from './entrance_peak.js';
import { word, voiced, call } from './entrance_words.js';
import { createLens } from './entrance_lens.js';

export const ALL = { ...LANDS, ...PEAK }, TAP = .5, NAME = 1.7; // seconds before a tap ends it; how long its name stands
export const enters = id => !!ALL[id] || id === 'sivarre'; // DUEL: duel/entrance.js
// which of the three: a bowed one rises and nods, the first time of a visit is the long one, and after that the short one
export const planOf = (id, seen, bowed) => { const E = ALL[id]; if (seen) return { kind: 'quick', clip: E.quick, roar: E.at, end: E.quick.dur, sees: 0, up: 0, does: [], voice: E.voice }; if (bowed && HONOR[id]) { const H = HONOR[id]; return { ...H, kind: 'honor', clip: H.wake }; } return { ...E, kind: 'wake', clip: E.wake }; };

const zero = new Float32Array(256);
// From the pose it lies in into the clip that starts with that same pose: without this it would show it twice for a tenth of a second.
export function begin(B, clip, name, at = 0) {
  const c = compile(clip), M = B.body.move; B.stop(); zero.fill(0); sample(c, at, zero); for (let i = 0; i < M.act.length; i++) M.carry[i] -= zero[i]; B.start(c, name); B.time = at; M.blend = .22;
}

const CSS = `.en{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden;color:#fff6e4;text-align:center}
.en i{position:absolute;left:0;right:0;height:9%;background:#05060c;transition:transform .32s ease-out}.en i:first-child{top:0;transform:translateY(-101%)}.en i:nth-child(2){bottom:0;transform:translateY(101%)}.en.is-on i{transform:none}
.en p{position:absolute;left:8%;right:8%;bottom:calc(9% + 12px);margin:0;font:600 clamp(16px,2.6vmax,23px)/1.3 var(--serif,serif);text-shadow:0 1px 3px #000c,0 0 14px #000a;opacity:0;transition:opacity .28s}.en p.is-on{opacity:1}
.en div{position:absolute;left:4%;right:4%;bottom:calc(9% + 10px);opacity:0;transform:scale(1.18);transition:opacity .16s,transform .4s cubic-bezier(.1,.8,.2,1)}.en div::before{content:'';position:absolute;inset:-14px 0 -6px;z-index:-1;background:radial-gradient(closest-side,#0a0c1c9c,#0a0c1c00)}.en div.is-on{opacity:1;transform:none}
.en b{display:block;font:700 clamp(29px,6.2vmax,58px)/1.06 var(--serif,serif);letter-spacing:.02em;text-wrap:balance;text-shadow:0 2px 5px #000d,0 0 26px #0009}.en span{display:block;margin-top:5px;font:600 clamp(14px,2.2vmax,20px)/1.2 var(--serif,serif);color:#ffd98f;text-shadow:0 1px 4px #000d}
.en u{position:absolute;left:50%;top:46%;width:30vmax;height:30vmax;margin:-15vmax;border-radius:50%;border:1.6vmax solid #fff3;opacity:0}.en u.is-on{animation:en-ring .75s ease-out}.en u+u.is-on{animation-delay:.14s}@keyframes en-ring{0%{opacity:.75;transform:scale(.12)}100%{opacity:0;transform:scale(3.4)}}
@media (orientation:portrait){.en i{height:7%}.en p{bottom:calc(7% + 18px)}.en div{bottom:calc(7% + 26px)}}
.rt-film .sky-hud,.rt-film .sky-hud>*,.rt-film .sky-btns,.rt-film .sky-pad,.rt-film .sky-hint,.rt-film .sky-turn,.rt-film .rt-diamond,.rt-film .rt-journey,.rt-film .sky-mini{visibility:hidden!important;pointer-events:none!important}.rt-film .rt-diamond,.rt-film .sky-tb{display:none!important}`;

export function createEntrance({ root, zh, C, camera, cam, me, K, audio, settings = {}, voice = () => null, doc = globalThis.document, win = globalThis.window }) {
  const lens = createLens({ C, camera, cam, me, K }), seen = new Set(), $ = {}; let S = null;
  function build() {
    if ($.el || !doc) return; const css = doc.createElement('style'); css.textContent = CSS; $.el = doc.createElement('div'); $.el.className = 'en'; $.el.setAttribute('aria-live', 'polite');
    $.el.innerHTML = '<i></i><i></i><p></p><div><b></b><span></span></div><u></u><u></u>'; $.el.append(css); $.line = $.el.querySelector('p'); $.name = $.el.querySelector('div'); $.b = $.el.querySelector('b'); $.lv = $.el.querySelector('span'); $.rings = [...$.el.querySelectorAll('u')]; root.append($.el);
  }
  const lit = (el, on) => el?.classList.toggle('is-on', !!on), tap = () => { if (S && S.t > TAP) skip(); };
  const key = e => { if (!e.repeat && ['Space', 'Enter', 'Escape', 'NumpadEnter'].includes(e.code)) tap(); };
  const pad = () => { for (const q of win?.navigator?.getGamepads?.() || []) if (q?.buttons.slice(0, 4).some(b => b.pressed)) return true; return false; };

  function start({ g, B, level, bowed = false, end }) {
    if (S || !B?.body || !enters(g.id)) return false; const P = planOf(g.id, seen.has(g.id), bowed), R = B.root.position; seen.add(g.id);
    build(); S = { g, B, P, end, t: 0, next: 0, pad: pad(), from: { x: R.x, y: R.y, z: R.z, yaw: B.root.rotation.y }, to: g.at || g };
    B.root.visible = true; B.fade(1).walk(0).lookAt(null); begin(B, P.clip, 'enter'); near(g.id);
    root.classList.add('rt-film'); lit($.el, 1); if ($.b) { $.b.textContent = g.name?.[zh ? 1 : 0] || ''; $.lv.textContent = level ? (zh ? '等级 ' : 'Level ') + level : ''; const l = SAYS[g.id] === null ? ['', ''] : (P.kind === 'honor' ? HONOR_SAYS : SAYS)[g.id] || SAYS.any; $.line.textContent = l[zh ? 1 : 0]; }
    root.addEventListener('pointerdown', tap, true); win?.addEventListener('keydown', key, true); lens.begin(g, B, P); return true;
  }
  function roar() {
    const { g, B, P } = S, V = voice(), said = V?.roar?.(g.id, 'start', { vol: P.kind === 'honor' ? .7 : 1 });
    V?.came?.(g.id); /* it has roared: the fight begins without a second one */ if (said) V.under?.(said.words, zh, said.seconds); else if (!voiced(audio?.tap, P.voice)) K.sound.play('roar', 1, 0, P.rate || .8);
    K.quake(1); word(K, B, [0, 'wind', P.kind === 'honor' ? .5 : 1]); if (!settings.reduced && P.kind !== 'honor') { lens.ripple(); for (const r of $.rings || []) { lit(r, 0); void r.offsetWidth; lit(r, 1); } }
  }
  function frame(dt) {
    if (!S || !(dt > 0)) return; const { P, B, from, to } = S, was = S.t, t = S.t += dt, at = s => was < s && t >= s || !was && !s;
    // the place it lay in and the place it fights in can be a step apart: it goes there while it rises
    const k = Math.min(1, Math.max(0, (t - P.sees) / Math.max(.2, (P.up || .4) - P.sees))), q = k * k * (3 - 2 * k), a = to.yaw - from.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a)); B.place(from.x + (to.x - from.x) * q, from.y + (to.y - from.y) * q, from.z + (to.z - from.z) * q, from.yaw + turn * q);
    if (t >= P.sees) B.lookAt(me.x, me.y + 1.4, me.z);
    if (at(P.sees + .15) && P.kind !== 'quick') lit($.line, 1); if (at(Math.max(P.sees + 1.9, P.up - .1)) || at(P.roar - .1)) lit($.line, 0);
    while (S.next < P.does.length && t >= P.does[S.next][0]) { const d = P.does[S.next++]; if (d[1] !== 'own' || !voice()?.also?.(S.g.id, d[2], d[3])) word(K, B, d); }
    if (at(P.roar)) { roar(); lit($.name, 1); }
    lens.frame(t, dt, settings.reduced); const p = pad(); if (p && !S.pad) tap(); if (!S) return; S.pad = p; if (t >= P.end) finish();
  }
  function off() {
    const s = S; S = null; if (!s) return null; root.removeEventListener('pointerdown', tap, true); win?.removeEventListener('keydown', key, true); root.classList.remove('rt-film'); lit($.el, 0); lit($.line, 0); setTimeout(() => { if (!S) lit($.name, 0); }, Math.max(0, NAME - Math.max(0, s.t - s.P.roar)) * 1000); // its name goes a moment after the fight has begun
    if (s.B.what === 'enter') { s.B.stop(); if (s.B.body) s.B.body.move.blend = .3; } s.B.root.position.set(s.to.x, s.to.y, s.to.z); lens.end(s.to); return s;
  }
  function finish() { const s = off(); s?.end?.(); }
  function skip() { if (!S) return false; if (S.t < S.P.roar) { voice()?.came?.(S.g.id); K.sound.play('roar', .8, 0, S.P.rate || .8); lit($.name, 1); } finish(); return true; }
  const near = id => { const V = voice(); V ? V.load?.(id) : call(audio?.tap, ALL[id].voice); }; // its roar is fetched as soon as you come near
  return { start, frame, skip, near, after: dt => lens.after(dt), stop() { return !!off(); }, get on() { return !!S; }, get told() { return S ? [S.g.id, S.P.kind] : null; }, get at() { return S && { id: S.g.id, t: S.t, kind: S.P.kind, end: S.P.end }; }, seen, dispose() { off(); $.el?.remove(); } };
}

// A second player nearby: the giant that sleeps in his own land rises too, from the second the first one is at. -> true: it does
export function rising(B, id, kind, t) {
  const P = ALL[id] && planOf(id, kind === 'quick', kind === 'honor'); if (!B?.body || !P || t >= P.end - .2 || B.what === 'enter') return false; begin(B, P.clip, 'enter', Math.max(0, t)); return true;
}
// It is up there and the word of the fight is still on its way: it stands, and does not lie down for half a second first.
const STAND = { dur: 2.5, blend: .25, mood: 'keen', keys: [[0, { y: 0 }], [2.5, { y: 0 }]] };
export const stands = B => { if (B?.body) begin(B, STAND, 'enter'); };

// WOLKENTUIN, the snow quest, the end of the film: the title and her story over the last long shot, and the three sounds that the song does not have.
// The film is longer than the song. F = seconds of the film, T = the moment of the scene (shots, hands, ice). At HOLD[0] the scene stands still, only the air and the lens go on.
import { END } from './cues.js';
const { min, max } = Math, clamp = v => min(1, max(0, v)), soft = k => (k = clamp(k)) * k * (3 - 2 * k);
export const HOLD = [90.9, 102.9], OUT = END + HOLD[1] - HOLD[0]; // 108 s
export const sceneOf = F => (F <= HOLD[0] ? F : F < HOLD[1] ? HOLD[0] : F - HOLD[1] + HOLD[0]), filmOf = T => (T <= HOLD[0] ? T : T + HOLD[1] - HOLD[0]);
export const TITLE = [90, 94.9, '霜澜公主回家了', 'Princess Eira is home'];
export const STORY = [
  [95, 97.9, '她被人从雪里带走，忘了自己的名字。', 'She was taken from the snow, and forgot her own name.'],
  [97.9, 100.8, '一位朋友打开了笼子。', 'A friend opened the cage.'],
  [100.8, 103.9, '如今，她宫殿的灯火又亮了。', 'Now the lights of her palace burn again.'],
];
export const CSS = `.snowend{position:absolute;inset:0;pointer-events:none;text-align:center}.snowend .v{position:absolute;inset:56% 0 0;background:linear-gradient(#040b1a00,#040b1a99 55%,#040b1acc)}
.snowend .t,.snowend .l{position:absolute;left:3%;right:3%;bottom:max(6%,env(safe-area-inset-bottom));font-family:var(--serif,serif)}
.snowend .t span{display:block;width:max-content;max-width:100%;margin:0 auto;padding:.08em .3em;color:transparent;background:linear-gradient(100deg,#bfe6ff 0 calc(var(--g) - 16%),#fff var(--g),#bfe6ff calc(var(--g) + 16%)),#dff3ff;background-clip:text;-webkit-background-clip:text;-webkit-mask:linear-gradient(90deg,#000 calc(var(--w) - 12%),#0000 var(--w));mask:linear-gradient(90deg,#000 calc(var(--w) - 12%),#0000 var(--w));filter:drop-shadow(0 0 .12em #7fd0ffcc) drop-shadow(0 .04em .06em #04122c)}
.snowend b{font:600 min(13vh,11.4vw)/1.15 "Songti SC","Noto Serif SC","Noto Serif CJK SC",STSong,var(--serif,serif);letter-spacing:.1em}.snowend i{font:500 min(11.4vh,8.6vw)/1.2 var(--serif,serif);letter-spacing:.02em}
.snowend u{position:absolute;width:3.4em;height:3.4em;margin:-1.7em;font-size:clamp(9px,2.6vmin,18px);background:radial-gradient(#fff,#bfe8ff88 16%,#8fd4ff22 40%,#0000 66%)}
.snowend .l{text-wrap:balance;bottom:max(9%,env(safe-area-inset-bottom));text-shadow:0 1px 3px #04122c,0 0 14px #04122c}.snowend .l b{display:block;font-size:clamp(20px,min(7.4vh,5vw),46px);letter-spacing:.08em;font-weight:600}.snowend .l i{display:block;font-size:clamp(17px,min(5.8vh,4.5vw),36px)}`;
export function createEnd(root) {
  const d = document.createElement('div'); d.className = 'snowend'; d.innerHTML = `<style>${CSS}</style><div class="v"></div><div class="t"><span><b lang="zh"></b></span><span><i lang="en"></i></span><u></u><u></u></div><div class="l"><b lang="zh"></b><i lang="en"></i></div>`; root.append(d);
  const [veil, t, l] = ['.v', '.t', '.l'].map(q => d.querySelector(q)), rows = [...t.querySelectorAll('span')], dots = [...t.querySelectorAll('u')]; rows[0].firstChild.textContent = TITLE[2]; rows[1].firstChild.textContent = TITLE[3]; let shown = null;
  return (F, still) => { // everything follows from F
    const on = F > TITLE[0] - .6 && F < STORY.at(-1)[1] + .8; d.style.display = on ? '' : 'none'; if (!on) return; veil.style.opacity = soft((F - TITLE[0] + .5) / 1.4) * (1 - soft((F - STORY.at(-1)[1] + .5) / 1.1));
    t.style.opacity = F < TITLE[0] ? 0 : 1 - soft((F - TITLE[1] + .6) / .6);
    rows.forEach((r, i) => { const k = still ? 1 : clamp((F - TITLE[0] - i * .55) / 1.7), w = k * 112; r.style.setProperty('--w', w + '%'); r.style.setProperty('--g', -30 + 170 * clamp((F - TITLE[0] - 1.9 - i * .2) / 1.7) + '%'); // the light that writes, and afterwards once a shine over the ice
      const o = dots[i]; o.style.opacity = still ? 0 : Math.sin(Math.PI * clamp(k)) ** .5; o.style.left = r.offsetLeft + r.offsetWidth * min(1, w / 100 - .05) + 'px'; o.style.top = r.offsetTop + r.offsetHeight * (.5 + .2 * Math.sin(F * 9 + i * 2)) + 'px'; });
    const s = STORY.find(q => F >= q[0] && F < q[1]); if (s !== shown) { shown = s; l.children[0].textContent = s?.[2] || ''; l.children[1].textContent = s?.[3] || ''; } l.style.opacity = s ? soft((F - s[0]) / .45) * soft((s[1] - F) / .4) : 0;
  };
}

// ---- sound: made here, no file. at = when on the clock of ctx
const noise = ctx => { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } return b; };
function air(ctx, out, at, sec, type, f, q, env) { const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx); s.loop = true; p.type = type; p.frequency.value = f; p.Q.value = q; g.gain.value = 0; env(g.gain, p.frequency); s.connect(p); p.connect(g); g.connect(out); s.start(at); s.stop(at + sec); return s; }
export function crack(ctx, out, at) { // the palace breaks out of the sea: the song has no stroke there. A deep push, a break, splinters that ring
  const all = ctx.createGain(); all.gain.value = .55; all.connect(out); out = all;
  air(ctx, out, at, 1.4, 'lowpass', 420, .7, g => { g.setValueAtTime(0, at); g.linearRampToValueAtTime(.5, at + .02); g.exponentialRampToValueAtTime(.001, at + 1.3); });
  air(ctx, out, at, .4, 'highpass', 2600, .6, g => { g.setValueAtTime(0, at); g.linearRampToValueAtTime(.2, at + .006); g.exponentialRampToValueAtTime(.001, at + .34); });
  const low = ctx.createOscillator(), v = ctx.createGain(); low.frequency.setValueAtTime(92, at); low.frequency.exponentialRampToValueAtTime(38, at + .5); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(.5, at + .012); v.gain.exponentialRampToValueAtTime(.001, at + .8); low.connect(v); v.connect(out); low.start(at); low.stop(at + .9);
  for (let i = 0; i < 11; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), t = at + .03 + .05 * i + .02 * Math.sin(i * 7), n = [68, 72, 75, 80, 84, 87][i % 6] + 24; o.frequency.value = 440 * 2 ** ((n - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045 * (1 - i / 14), t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + .7); o.connect(g); g.connect(out); o.start(t); o.stop(t + .75); }
}
export function wind(ctx, out, at, sec) { return air(ctx, out, at, sec, 'bandpass', 420, .8, (g, f) => { g.setValueAtTime(0, at); g.linearRampToValueAtTime(.16, at + 2.5); g.linearRampToValueAtTime(.10, at + sec * .55); g.linearRampToValueAtTime(.14, at + sec * .75); g.linearRampToValueAtTime(0, at + sec); f.setValueAtTime(380, at); f.linearRampToValueAtTime(620, at + sec * .4); f.linearRampToValueAtTime(360, at + sec); }); }
const TUNE = [[0, 63], [.75, 68], [1.5, 72], [3, 70], [3.75, 68], [5.25, 63], [6, 65], [7.5, 68], [9.75, 72]]; // soft bells in the key of the song (A flat), over the story
export function bells(ctx, out, at) { for (const [a, n] of TUNE) for (const [r, g, d] of [[1, .10, 2.6], [2, .035, 1.6], [3.9, .012, .5]]) { const o = ctx.createOscillator(), v = ctx.createGain(), t = at + a; o.frequency.value = 440 * 2 ** ((n + 12 - 69) / 12) * r; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(v); v.connect(out); o.start(t); o.stop(t + d + .05); } }
export function createSounds(K) { // each once, when the film passes its moment
  const PLAN = [[77.95, crack], [94, (c, o, t) => wind(c, o, t, OUT - 94)], [96.2, bells]]; let was = 0, out = null;
  return {
    pass(F) { for (const [t, f] of PLAN) if (was < t && F >= t && F < t + .4) try { const a = K.audio, A = (typeof a === 'function' ? a() : a)?.tap; if (A && A.ctx.state === 'running' && A.music !== 0) { if (!out) { out = A.ctx.createGain(); out.connect(A.mus); } f(A.ctx, out, A.ctx.currentTime + .02); } } catch { /* no sound card */ } was = F; },
    stop() { was = 0; if (!out) return; const o = out; out = null; try { o.gain.setTargetAtTime(0, o.context.currentTime, .12); } catch { /* gone */ } setTimeout(() => o.disconnect(), 800); },
  };
}

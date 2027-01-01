// CLOUD GARDEN: how strong is this device? Measured once, before anything is
// loaded, so a good computer gets the rich picture and a phone never has to
// carry it. What we learn while playing (too slow after all) is remembered too.
const KEY = 'sky.device', TIERS = ['low', 'medium', 'high'];
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private window */ } };

// A known amount of arithmetic per pixel, timed until the last pixel is there.
// Returns how many thousand million of those sums it does in a second.
export function strength() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const gl = c.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return 0;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return 0; } // no graphics card at all
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 q = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0); }'));
  // 128 rounds of 2 x vec4 multiply and add: 2048 sums
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform vec4 k; out vec4 o; void main(){ vec4 a = gl_FragCoord.xyxy * 0.001, b = k; for (int i = 0; i < 128; i++) { a = a * b + k; b = b * a.yzwx + k.wzyx; a = clamp(a, -2.0, 2.0); b = clamp(b, -2.0, 2.0); } o = a + b; }'));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return 0;
  gl.useProgram(p); gl.viewport(0, 0, 512, 512); const k = gl.getUniformLocation(p, 'k'), px = new Uint8Array(4);
  const run = n => { const t = performance.now(); for (let i = 0; i < n; i++) { gl.uniform4f(k, 0.31 + i * 0.001, 0.17, 0.23, 0.41); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  run(1); let n = 2, ms = run(n); // more of it until the clock can see it
  while (ms < 18 && n < 512) { n *= ms < 4 ? 4 : 2; ms = run(n); }
  ms = Math.min(ms, run(n)); gl.getExtension('WEBGL_lose_context')?.loseContext();
  return 512 * 512 * 2048 * n / ms / 1e6;
}

export function chooseTier(sums, { touch = false, memory = 8, pixels = 2e6 } = {}) {
  const need = pixels > 3e6 ? 1.35 : 1; // a very fine screen costs more
  if (touch) return sums > 600 * need && memory >= 4 ? 'medium' : 'low';
  return sums > 1100 * need ? 'high' : sums > 170 ? 'medium' : 'low';
}

// One heavy fight or a warm phone made the picture simpler, and that stayed for two weeks: grass and things only nearby, "I see less far". So what fell gets another chance, only when a land
// opens (never while you play: the change is a hitch): five minutes after the first fall, a day after the second, and after the third not before it is measured again. Whoever then held it for ten minutes begins anew.
const AGAIN = [5 * 6e4, 864e5], HELD = 6e5;
export function risen(d, best, now) { // pure: what is known of this device -> the same, or one step richer
  const i = TIERS.indexOf(d.tier); if (i < 0 || i >= TIERS.indexOf(best) || d.lost || !(now - d.at >= (AGAIN[(d.falls || 1) - 1] ?? Infinity))) return d; // lost: its memory was full, that is no question of speed
  return { ...d, tier: TIERS[i + 1], step: 0, falls: d.falls || 1, up: now };
}
export const fallen = (d, tier, now) => ({ ...d, v: 3, tier, step: 0, at: now, falls: d.up && now - d.up < HELD ? (d.falls || 1) + 1 : 1, up: 0 });
export function deviceTier(touch) {
  const about = { touch, memory: navigator.deviceMemory || 8, pixels: innerWidth * innerHeight * Math.min(2, devicePixelRatio || 1) ** 2 };
  const d = read(); if (d.v === 3 && TIERS.includes(d.tier) && Date.now() - d.at < 14 * 864e5) { const r = risen(d, chooseTier(d.sums || 0, about), Date.now()); if (r !== d) write(r); return r.tier; } // every two weeks again
  let sums = 0; try { sums = strength(); } catch { /* the safe choice below */ }
  const tier = chooseTier(sums, about);
  write({ v: 3, tier, sums: Math.round(sums), at: Date.now() }); return tier;
}
// what strength() said when it was measured, for the speed report: only with that number can the limit in chooseTier be set by real phones. Not measured (the picture was chosen by hand): undefined
export const scoreOf = () => { const s = read().sums; return Number.isFinite(s) ? s : undefined; };
// how sharp it could be last time: start there, so the first seconds are smooth too
export const lastStep = tier => { const d = read(); return d.tier === tier && Number.isInteger(d.step) ? Math.max(0, Math.min(SHARP.length - 1, d.step - 1)) : 0; };
export const keepStep = (tier, step) => write({ ...read(), v: 3, tier, step });
// the graphics card was taken away while playing (a phone out of memory): from now on lighter pictures, two steps at most. Forgotten when it is measured again
export const lostCard = () => { const d = read(); write({ ...d, lost: Math.min(2, (d.lost || 0) + 1) }); }, leanOf = () => read().lost || 0;
// it turned out too heavy while playing: one step simpler, also next time, until it gets another chance (risen)
export function lowerTier(tier) { const t = TIERS[Math.max(0, TIERS.indexOf(tier) - 1)]; write(fallen(read(), t, Date.now())); return t; }

// Keeps the pictures even. That comes first: a screen that shows every picture equally long feels smoother than one that is sometimes faster.
// The screen has its own rhythm (60, 90 or 120 times a second); we look for the highest one this phone holds. Too slow for a while: a little
// less sharp, in small steps you do not notice; then a calmer rhythm (120 becomes 60), then the simpler picture, and only at the very end 30.
// Smooth for a long time: a step sharper again, and a step that failed is not tried twice, so it never flutters.
//   sharp(v)   draw at that part of the full sharpness; lower() -> was there a simpler picture left; keep(step) to remember it
//   turn(ms)   first thing in every requestAnimationFrame: false = leave this one out (that is how the rhythm stays even)
//   frame(dt)  for every picture that is drawn, with the seconds since the one before
//   calm(v)    fewer pictures are enough, as many as FPS says: 1 for now (you stand still: nothing is judged meanwhile), 2 to save the battery (also less sharp, and that is not remembered), 3, 4 and 5 the saver while you read, stand still or look at the world map, 0 no longer
//   may()      sharper again means a new picture to draw in: only when nothing else goes on, else it waits for the first calm moment
//   hot()      it went well for minutes and now it does not: the phone is warm. Answer true if something was done about it (calm(2)), else the picture gets simpler
const SHARP = [1, 0.94, 0.88, 0.82, 0.77, 0.72], RATES = [1 / 144, 1 / 120, 1 / 90, 1 / 60]; // Scale the game buffer only. HUD and text retain the native resolution.
export const FPS = [0, 30, 30, 15, 20, 10]; // pictures a second in every calm mode
// map: the map of the world lies over the game. near(): is there company that moves, a friend or an animal that comes at you. Only asked when all the rest is calm
export function frameMode(saver, state, active, still, push = 0, idle = 0, map = false, near = () => false) {
  if (saver) {
    if (active) return 2;
    if (state === 'book') return idle > 4 ? 3 : 2; // 3: he reads. Only the figure beside the page still breathes, 15 a second is enough for that; a finger on the glass and it is 30 again
    if (state !== 'play') return 2;
    if (map) return 5; // the map itself is moved by the browser and stays smooth
    return still > 2 && push <= 0.1 && idle > 5 && !near() ? 4 : 2; // 4: you look around. Grass and water at 20; a finger and it is 30 again
  }
  if (state === 'book') return 1;
  return state === 'play' && !active && still > 2 && push <= 0.1 && idle > 2 ? 1 : 0;
}
// seconds of the world that one picture may catch up, and in how many steps: at 10 a second the usual limit would be slow motion
export const catchUp = mode => (mode === 5 ? [0.11, 7] : [0.066, 4]);
// The way in is heavy (models, shaders): that says nothing about the phone. So the first SETTLE seconds only cost sharpness, and whoever ended at 30 tries 60 again
// after SOON windows that went well, then after three times as long, and so on. Without this one busy start kept a strong phone at 30 for the whole visit.
const SETTLE = 20, SOON = 8, RARELY = 300;
// Single long pictures (a land that arrives, a fight that begins) are no slowness: fewer pixels would not have helped. So one late picture in a window never counts, only what LASTS (windows of 1.2 seconds in a row)
// or stays UNEVEN costs sharpness, and it comes back after CLIMB windows that went well. A step that proves too much within PROOF seconds is left alone for LATER seconds, then for three times as long: no going up and down.
const LASTS = 4, UNEVEN = 6, CLIMB = 15, PROOF = 60, LATER = 120;
export function createPace({ sharp, lower, from = 0, keep = () => {}, hot = () => false, may = () => true, phone = true, most = Infinity }) { // phone: fingers on the glass. A computer that saves keeps the sharpness it had. most: pictures a second at most, for a hand 60: a screen of 120 is then shared evenly (one of 90 stays 90, its half would be less than 60)
  let i = 0, slow, n, late, bad, good, top, first, trial, stop, long, uneven; // long: windows in a row that this rhythm was held
  let period = 1 / 60, skip = 1, turns = false, prev = 0, count = 0, slower = 0, age = 0, hitch = 0, wait = SOON, well = 0; const raw = new Float32Array(48), order = new Float32Array(48), tried = {}; let r = 0, ask = 0, gap = 1, saves = null; // ask: pictures left out to hear the screen itself; saves: does the phone keep to 30 by itself, to save its battery
  let mode = 0, held = 0, up = -PROOF, ban = 0, rest = LATER, over = 0, back = 2; /* back: how sharp it was before it asked for a quicker rhythm; up: when it last became sharper; ban: until then not sharper than top; over: windows the new step was too much */ const SAVE = phone ? 4 /* 0.77: with the saver never sharper than this */ : 2, last = new Float32Array(12); let drawn = -1e9, q = 0; // held: windows that went well, since the start
  const go = k => { i = Math.max(0, Math.min(SHARP.length - 1, k)); sharp(SHARP[i]); if (mode < 2) keep(i); /* what the saver takes away says nothing about the phone */ }, clear = () => { slow = n = late = hitch = 0; prev = 0; };
  const fresh = k => { clear(); bad = good = top = first = trial = long = uneven = well = 0; stop = 0; go(k); }, reset = (k = 0) => { skip = Math.max(1, Math.floor(1 / period / most + 0.1)); age = ban = 0; up = -PROOF; rest = LATER; wait = SOON; fresh(k); };
  const fail = () => { top = i + 1; ban = age + rest; rest *= 3; go(i + 1); };
  const least = p => Math.max(1, Math.floor(1 / p / most + 0.1)); // beats of the screen for one picture, never fewer
  const rhythm = (p, s) => { period = p; skip = s; count = 0; };
  function watch(d) { // how fast is the screen itself? The quicker pictures tell it, slow ones only say that we were late
    if (d > 0.002 && d < 0.05) raw[r++] = d; if (r < raw.length) return; r = 0; order.set(raw); order.sort(); const q = order[10], p = RATES.find(v => Math.abs(q - v) < v * 0.12); if (!p) return;
    if (p < period * 0.95) { slower = 0; rhythm(p, least(p)); fresh(i); } else if (p > period * 1.05 && skip === least(period)) { if (++slower >= 4) { slower = 0; rhythm(p, least(p)); fresh(i); } } else slower = 0;
  }
  // Calm modes go by the clock, not by counting beats: even on every screen, whatever it was measured to be. A phone that gives 30 by itself gets no 20 out of that (every second beat would be 15): it stays at 30
  const own30 = () => { let m = 1; for (const d of last) { if (!d) return false; m = Math.min(m, d); } return m > 1 / 40; }, fps = () => (mode === 4 && own30() ? 30 : FPS[mode]);
  function clocked(ms) { if (ms - drawn < 1000 / fps() - Math.max(4, period * 400)) return false; drawn = ms; return true; }
  function turn(ms) {
    turns = true; const d = prev ? (ms - prev) / 1000 : 0; prev = ms; if (d) last[q++ % 12] = d;
    if (ask) { if (d && ask < 4) gap = Math.min(gap, d); if (--ask) return false; saves = gap > 1 / 40; clear(); prev = ms; if (saves) { rhythm(1 / 30, 1); fresh(0); prev = ms; } return true; }
    if (d) watch(d); if (mode) return clocked(ms); const s = skip; if (s === 1) return true;
    count += d ? Math.max(1, Math.round(d / period)) : s; if (count < s) return false; count = 0; return true;
  }
  function frame(dt) {
    if (!turns) watch(dt); if (mode && mode !== 2) { slow = n = late = 0; return; } const goal = turns ? (mode ? 1 / FPS[mode] : period * skip) : Math.max(period, 1 / 60); // who cannot leave pictures out is content with 60
    age += Math.min(dt, 0.25); if (dt > Math.max(0.045, goal * 2.5) && hitch < 2) { hitch++; return; } // a hiccup or two in a window say nothing about how fast the phone draws
    slow += Math.min(dt, 0.05); n++; if (dt > goal * 1.4) late++;
    if (n < 20 || slow < 1.2) return;
    const f = slow / n, k = f / goal, l = late > 1 ? late / n : 0; slow = n = late = hitch = 0; if (stop) { if (age < stop) return; stop = 0; bad = first = 0; } if (top && age > ban) top = 0; // given up for a while, not for good
    if (k < 1.06 && l < 0.02) { // it holds
      bad = first = over = 0; if (uneven) uneven--; long++; well++; held++; if (trial) trial--; if (i > (mode ? Math.max(top, SAVE) : top) && ++good >= CLIMB && may()) { good = 0; trial = 3; up = age; go(i - 1); return; }
      const present = period * (skip - 1) < 1 / 61; // faster than 60 is a present: asked for once, after two minutes. 60 itself is worth asking for again and again
      if (!mode && skip > least(period) && (present ? i <= top + 1 && long > 100 && !tried['up' + skip] : well > wait)) { tried['up' + skip] = true; back = i; rhythm(period, skip - 1); fresh(present ? i : Math.max(i, SHARP.length - 2)); trial = 3; }
      return;
    }
    good = Math.max(0, good - 3); long = 0; if (trial && k < 1.35 && ++over < 2) return;
    if (!trial && k < 1.12 && l < 0.12) { bad = 0; if (++uneven < UNEVEN) return; uneven = 0; if (i < SHARP.length - 1) { if (age - up < PROOF) fail(); else go(i + 1); return; } bad = LASTS; } // a little late now and then: leave it, but not when it goes on
    if (trial) { trial = 0; if (tried['up' + (skip + 1)] === true) { tried['up' + (skip + 1)] = 'no'; wait = Math.min(RARELY, wait * 3); rhythm(period, skip + 1); fresh(goal < 1 / 100 ? i : back); } else fail(); return; } // that was one too many
    well = 0; if (++bad < (goal < 1 / 100 ? 2 : LASTS)) return;
    bad = 0; if (turns && saves === null && f > 0.0315 && f < 0.035) { ask = 4; return; } // too much work, or a phone at 30 by choice? Four pictures left out, once, and we know
    first ||= f; const quick = turns && goal < 1 / 100; // more than 100 a second is a present: two small steps for it, not more
    if (i < (quick ? 2 : SHARP.length - 1)) { go(quick ? i + 1 : i + (k > 1.7 ? 3 : k > 1.35 ? 2 : 1)); return; }
    if (quick) { rhythm(period, skip + 1); fresh(from); return; }
    if (!turns && f > first * 0.93 && f > 0.0315 && f < 0.035 && period < 1 / 40) { rhythm(1 / 30, 1); fresh(0); slower = 0; return; } // fewer pixels changed nothing: the phone saves its battery at 30 pictures a second
    if (age < SETTLE) return;
    if (!mode && held > 100 && hot()) { held = 0; return; }
    if (lower()) { fresh(0); return; }
    if (turns && goal < 1 / 31) { rhythm(period, skip + 1); fresh(2); return; } // even at 30 is better than uneven at 40
    stop = age + 15;
  }
  fresh(from);
  const calm = v => { if (v === mode) return; const was = mode; mode = v; count = 99; drawn = -1e9; last.fill(0); /* the next beat is drawn at once, and the screen is heard anew: after heavy pictures every beat was late, and a screen of 60 looked like one of 30 */ slow = n = late = 0; if (v >= 2 && was >= 2) return; /* one way of saving or another: the sharpness stays */ if (v >= 2) { good = bad = uneven = 0; if (i < SAVE) go(SAVE); } else if (was >= 2) fresh(from); };
  return { turn, frame, clear, reset, calm, get mode() { return mode; }, get step() { return i; }, get saves() { return !!saves; }, get rate() { return mode ? fps() : Math.round(1 / (period * skip)); } };
}

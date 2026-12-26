// Coral Beach: the stand of the DJ. Our own track Coral Nights (art/sky/music/coral_nights.py: 96 beats a minute, 90 seconds, round and round without a gap) comes out of the
// loudspeakers: full on the dance floor, softer and duller the farther you are, muffled with a rock in between. It runs on the clock everybody shares, so friends hear the same bar.
//   const J = createDJ({ X })     J.update(dt, fighting) -> does our track have the floor?     J.next() another track, or silence     J.label  what the button says     J.pick 'night' | 'dance' | ''
//   J.beat(ms) -> how hard the lamps shine now, 0..1     J.leave() you are gone or the land closes     J.dispose()
// `dance` are the tunes of the dances, as before (party.js). The file comes when you walk up to the beach, and leaves the memory when you are far away for a while.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bytes } from '../../fetch.js';
import { DANCES, tempo } from '../dances.js';
import { STAGE } from '../../places/skerry_beach.js';
const { min, max, hypot, sin, cos, exp, floor, PI } = Math, URL_ = new URL('../../assets/music/coral_nights.mp3', import.meta.url).href;
export const SAY = { // English and Chinese; here and not in places/skerry_beach.js, because the server has a copy of that one and has nothing to do with music
  night: { button: ['Next track', '换一首'], now: ['Now playing: Coral Nights', '正在播放：珊瑚之夜'] }, dance: { button: ['Stop the music', '关掉音乐'], now: ['Now playing: beach dances', '正在播放：海滩舞曲'] }, '': { button: ['Play music', '放音乐'], now: ['The DJ takes a break', 'DJ 休息一下'] },
};
export const TRACK = { bpm: 96, bars: 36, length: 90, pad: .2, rate: 32000 }; // pad: the file begins this much earlier, and goes on this much longer, with the same music
export const PICKS = ['night', 'dance', ''], FULL = 10, HEARD = 75, OWN = 48, LOUD = .5; // metres from the stand: up to FULL full, from HEARD nothing; within OWN the music of the land waits. LOUD: as loud as the other music of the game or a little more
const PARTS = [[4, 'moon'], [12, 'shore'], [20, 'wink'], [24, 'moon'], [32, 'sunny'], [36, 'shore']]; // up to this bar the guests do this dance
export const barAt = ms => { const b = ms / 60000 * TRACK.bpm / 4 % TRACK.bars; return b < 0 ? b + TRACK.bars : b; };
export const danceAt = ms => PARTS.find(q => barAt(ms) < q[0])[1];
export const loudAt = d => (d <= FULL ? 1 : d >= HEARD ? 0 : ((HEARD - d) / (HEARD - FULL)) ** 1.8);
export const clearAt = (d, rock = 0) => max(900, 16000 * exp(-max(0, d - FULL) / 14)) * (1 - .62 * rock); // hertz: what is above it does not reach you
export function shineAt(ms) { // the lamps: on every beat where the drums are, one long breath in the quiet parts
  const bar = barAt(ms), b = bar * 4 % 1; return bar < 4 || bar >= 20 && bar < 24 ? .35 + .3 * sin(bar * PI) ** 2 : exp(-b * 3.6) * (bar >= 24 && bar < 32 ? 1 : .8);
}
export const rocksOf = C => (C.solids || []).filter(s => s.kind === 'cyl' && s.r > 1.5 && s.h > 1.8); // the big ones; palms and posts let the music by
export function behind(C, rocks, x, y, z) { // is there a rock or a hill between your ear and the loudspeakers?
  const X = STAGE.x - x, Z = STAGE.z - z, l = X * X + Z * Z, d = Math.sqrt(l), top = u => y + 1.5 + (STAGE.y + 1.2 - y - 1.5) * u; if (d < 6) return false;
  for (const s of rocks) { const u = max(0, min(1, ((s.x - x) * X + (s.z - z) * Z) / l)); if (hypot(x + X * u - s.x, z + Z * u - s.z) < s.r * .9 && top(u) < s.y + .3 && top(u) > s.y - s.h - .5) return true; }
  for (let i = 1; i * 1.5 < d - 5; i++) { const u = i * 1.5 / d; if (C.ground(x + X * u, z + Z * u) > top(u) + .2) return true; } return false;
}
let pick = 'night'; // stays as you left it until you close the game

export function createDJ({ X, get = bytes }) {
  const { C, w, me } = X, zh = X.t?.lang === 'zh' ? 1 : 0, clock = () => X.same?.now?.() ?? Date.now(), root = new THREE.Group(), n = 14; root.name = 'beach-dj'; w.scene.add(root);
  const rocks = rocksOf(C); let wall = 0, raw = null, buf = null, job = false, wait = 0, src = null, G = null, t0 = 0, off0 = 0, vol = 0, rock = 0, look = 0, rest = 0, far = 0, dead = false, held = false, wait_ = 0;
  // ---- the little lamps along the front of the stand
  const geo = new THREE.IcosahedronGeometry(.075, 0), mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), tint = [0xff8a5c, 0xffd25a, 0x58dccb, 0xff7fae].map(c => new THREE.Color(c)), col = new THREE.Color(); bulbs.name = 'beach-bulbs';
  for (let i = 0; i < n; i++) { const a = -2.7 + 5.4 * i / (n - 1), d = 1.95; M.makeTranslation(STAGE.x + a * cos(STAGE.yaw) + d * sin(STAGE.yaw), STAGE.y - .2, STAGE.z - a * sin(STAGE.yaw) + d * cos(STAGE.yaw)); bulbs.setMatrixAt(i, M); bulbs.setColorAt(i, tint[i % 4]); } bulbs.computeBoundingSphere(); root.add(bulbs);
  // ---- the file: unpacked at 32000 a second, which keeps all there is in it and a third of the memory
  async function fetch_(ctx) {
    job = true; try { raw ||= await get(URL_, { more: { priority: 'low' } }); if (dead) return; const O = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; let b; try { b = await new O(2, 1, TRACK.rate).decodeAudioData(raw.slice(0)); } catch { b = await ctx.decodeAudioData(raw.slice(0)); } if (!dead) buf = b; }
    catch (e) { wait = 30; console.warn('sky: the DJ has no record', e?.message); } finally { job = false; }
  }
  function stop(s = .12) { if (!src) return; const q = src, g = G; src = G = null; try { const T = q.context.currentTime; g.amp.gain.cancelScheduledValues(T); g.amp.gain.setTargetAtTime(0, T, s / 3); q.stop(T + s); q.onended = () => { for (const k of [q, g.low, g.amp, g.pan, g.wet]) k.disconnect(); }; } catch { /* the sound card is gone */ } vol = 0; }
  const place = (T, late = 0) => TRACK.pad + ((clock() / 1000 + late) % TRACK.length + TRACK.length) % TRACK.length;
  function start(A) {
    const { ctx } = A, T = ctx.currentTime + .03; src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = TRACK.pad; src.loopEnd = TRACK.pad + TRACK.length; G = { ctx, low: ctx.createBiquadFilter(), amp: ctx.createGain(), pan: ctx.createStereoPanner(), wet: ctx.createGain() };
    G.low.type = 'lowpass'; G.low.Q.value = .4; G.amp.gain.value = 0; G.wet.gain.value = .05; src.connect(G.low); G.low.connect(G.amp); G.amp.connect(G.pan); G.pan.connect(A.mus); G.pan.connect(G.wet); G.wet.connect(A.musWet); t0 = T; off0 = place(T, .03) - TRACK.pad; src.start(T, off0 + TRACK.pad); vol = 0;
  }
  function hold(v, fighting) { if (v === held) return; held = v; if (!X.audio) return; X.audio.quiet = v; if (!fighting) X.audio.music?.(v ? 'off' : 'walk'); } // the music of the land waits as long as something plays here
  const api = {
    root, get pick() { return pick; }, get ready() { return !!buf; }, get level() { return vol; }, get rock() { return rock; }, get playing() { return !!src; }, get source() { return src; }, clock, hold, get far() { return far; },
    get label() { return SAY[pick].button[zh]; }, get name() { return SAY[pick].now[zh]; },
    next() { pick = PICKS[(PICKS.indexOf(pick) + 1) % PICKS.length]; rest = 0; return pick; }, set(k) { if (PICKS.includes(k)) pick = k; },
    beat: ms => (pick === 'night' ? shineAt(ms) : pick === 'dance' ? .55 : .2),
    update(dt, fighting = false) {
      const A = X.audio?.tap || null, d = hypot(me.x - STAGE.x, me.z - STAGE.z), loud = !!A && A.music > 0; far = d; if (wait > 0) wait -= dt; if (fighting) rest = 2.5; else if (rest > 0) rest -= dt;
      if (pick === 'night' && loud && !buf && !job && !(wait > 0)) fetch_(A.ctx);
      const mine = pick === 'night' && (!!buf || !loud), want = mine && loud && !fighting && !(rest > 0) && d < HEARD && !DANCES[X.dance?.()?.tune]?.song; /* a dance with a song of its own: the record waits */ tempo.bpm = mine ? TRACK.bpm : 0; // the guests, you and your friends dance on this beat
      { const ms = clock(), k = this.beat(ms), s = floor(barAt(ms) * 16); for (let i = 0; i < n; i++) bulbs.setColorAt(i, col.copy(tint[i % 4]).multiplyScalar(pick ? .42 + .75 * k * ((i + s) % 4 < 2 ? 1 : .35) : .4)); bulbs.instanceColor.needsUpdate = true; }
      if (src && (!A || G.ctx !== A.ctx || pick !== 'night')) stop(); if (!want) { if (src) stop(fighting ? .25 : .5); return mine; } if (!src) start(A);
      if ((look -= dt) < 0) { // four times a second: is there a rock in between, and do we still run with the shared clock?
        look = .25; wall = behind(C, rocks, me.x, me.y, me.z) ? 1 : 0;
        const run = (off0 + A.ctx.currentTime - t0) % TRACK.length, e = place(0) - TRACK.pad - run, miss = Math.abs(e - Math.round(e / TRACK.length) * TRACK.length); if (A.ctx.currentTime > t0 && miss > .12) { stop(.2); start(A); }
      }
      rock += (wall - rock) * min(1, dt * 3); const g = loudAt(d) * (1 - .35 * rock), T = A.ctx.currentTime; vol += (g - vol) * min(1, dt * 3); G.amp.gain.setTargetAtTime(vol * LOUD, T, .05); G.low.frequency.setTargetAtTime(clearAt(d, rock), T, .08);
      const c = w.camera?.matrixWorld?.elements, side = c && d > 1 ? ((STAGE.x - me.x) * c[0] + (STAGE.z - me.z) * c[2]) / d : 0; G.pan.pan.setTargetAtTime(max(-.6, min(.6, side * d / 26)), T, .1); return mine;
    },
    leave(dt = 0) { stop(); tempo.bpm = 0; hold(false); if (buf && (wait_ += dt) > 20) { buf = null; wait_ = 0; } }, // the packed file stays: coming back costs nothing
    near() { wait_ = 0; }, dispose() { this.leave(); dead = true; raw = buf = null; root.removeFromParent(); geo.dispose(); mat.dispose(); bulbs.dispose(); },
  };
  return api;
}

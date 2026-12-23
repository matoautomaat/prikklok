// WOLKENTUIN: the small voices of the five people you play. Nobody speaks: a breath with a little tone when you jump, a puff when you land
// hard, a strain when you climb or push. Made here in code like every other sound; audio.js bakes only the voice of who you are.
//   voices({ V, N, air }) -> { g_lan_jump: [loudness, seconds, layers(), variants, stereo, hall], ... }
//   createThroat(R).ask(kind, now) -> how loud (0 = say nothing). A jump is nearly always heard (the owner's wish), a little softer when you hop on and on; the rest now and then
// f: how high the voice is, fs: how small the throat, br: how much breath, soft: how loud, v: the vowels it likes
export const WHO = {
  lan: { f: 318, fs: 1.24, br: 0.34, soft: 0.8, v: { jump: 'ia', land: 'eu', effort: 'iu', oh: 'oa' } },
  asami: { f: 236, fs: 1.15, br: 0.42, soft: 0.8, v: { jump: 'ea', land: 'ou', effort: 'eu', oh: 'ao' } },
  xin: { f: 152, fs: 1.02, br: 0.36, soft: 0.95, v: { jump: 'uo', land: 'ow', effort: 'uw', oh: 'oo' } },
  bo: { f: 112, fs: 0.94, br: 0.4, soft: 1, v: { jump: 'oa', land: 'aw', effort: 'ow', oh: 'ao' } },
  masker: { f: 84, fs: 0.84, br: 0.55, soft: 1, v: { jump: 'wo', land: 'wu', effort: 'ww', oh: 'wo' } }, // behind a mask: more breath and wood than voice
};
export const KINDS = ['jump', 'leap', 'land', 'climb', 'push', 'ouch', 'oh', 'glad', 'yawn'];

export function voices({ V, N, air, rnd }) {
  const out = {};
  for (const who in WHO) {
    const { f, fs, br, soft, v } = WHO[who], mask = who === 'masker', p = (...l) => { const k = rnd(0.95, 1.05); return l.map(x => x * f * k * rnd(0.98, 1.02)); }, add = (k, loud, sec, make, n = 3) => { out[`g_${who}_${k}`] = [loud * soft, sec, () => [make(), mask ? N({ d: sec * 0.7, f: 240, q: 1.6, g: 0.22, a: 0.03, c: 1.4 }) : []], n, false, mask ? 0.16 : 0.05]; };
    const say = o => V({ fs, br, a: 0.018, c: 1.3, ...o }), out_ = (t, d, g = 0.4) => air({ t, d, f: 1500 * fs, f2: 800 * fs, g, a: d * 0.3 });
    // "hup": breath in, lips open, a short push that goes up and falls off. High and light for the women, low and round for the men; five of each, so it is never the same twice
    add('jump', 0.3, 0.3, () => [air({ d: 0.06, f: 1700 * fs, g: 0.34, a: 0.015 }), say({ t: 0.02, d: rnd(0.13, 0.18), f: p(0.94, 1.3, 1.02), v: v.jump, br: br * 0.75, a: 0.012, c: 1.5 }), out_(0.15, 0.12, 0.35)], 5);
    add('leap', 0.3, 0.44, () => [air({ d: 0.08, f: 1500 * fs, g: 0.38, a: 0.02 }), say({ t: 0.03, d: rnd(0.23, 0.3), f: p(0.92, 1.38, 1.3, 0.96), v: v.jump, br: br * 0.75, a: 0.016, c: 1.2 }), out_(0.26, 0.16, 0.4)], 3); // a long jump, a spring, off a wall, a second jump in the air
    add('land', 0.22, 0.34, () => [say({ d: rnd(0.12, 0.16), f: p(1.12, 0.9, 0.74), v: v.land, a: 0.008, c: 1.6 }), out_(0.09, 0.22, 0.55)]);
    add('climb', 0.19, 0.42, () => [say({ d: 0.22, f: p(0.98, 1.18, 1.12), v: v.effort, br: br * 1.3, a: 0.05 }), out_(0.2, 0.2)]);
    add('push', 0.19, 0.75, () => [say({ d: 0.46, f: p(0.9, 1.0, 1.06, 0.94), v: v.effort, br: br * 1.5, a: 0.09, c: 0.8 }), out_(0.42, 0.3, 0.5)]);
    add('ouch', 0.26, 0.32, () => [say({ d: 0.24, f: p(1.15, 1.42, 1.0), v: 'ao', a: 0.01, c: 1.1 })]);
    add('oh', 0.2, 0.34, () => [say({ d: 0.27, f: p(1.04, 1.36, 1.2), v: v.oh, a: 0.03, c: 1 })]);
    add('glad', 0.17, 0.42, () => [say({ d: 0.13, f: p(1.06, 1.16), v: mask ? 'w' : 'uw', br: br * 0.6, a: 0.03 }), say({ t: 0.15, d: 0.22, f: p(1.2, 1.4, 1.26), v: mask ? 'w' : 'wu', br: br * 0.6, a: 0.03 })]);
    add('yawn', 0.15, 1.5, () => [air({ d: 0.5, f: 900 * fs, f2: 1500 * fs, g: 0.35, a: 0.3 }), say({ t: 0.4, d: 1, f: p(0.98, 1.16, 1.02, 0.7), v: mask ? 'wo' : 'aao', br: br * 1.5, a: 0.22, c: 1 })], 1);
  }
  return out;
}

// kind: [how often, seconds before the same again, loudness]
const HABIT = { jump: [0.94, 0.42, 1], leap: [1, 0.35, 1], land: [0.8, 3, 0.9], climb: [0.5, 4, 0.85], push: [0.85, 2.6, 0.9], ouch: [1, 0.4, 1], oh: [0.55, 8, 0.85], glad: [0.6, 9, 0.8], yawn: [1, 45, 0.8] };
export function createThroat(R = Math.random) {
  const last = {}; let any = -99, tired = 0, at = 0;
  return {
    get tired() { return tired; },
    ask(kind, now) {
      const h = HABIT[kind]; if (!h) return 0; tired *= Math.exp(-Math.max(0, now - at) / 18); at = now; // every sound makes the next one rarer; after half a minute of quiet it is forgotten
      const hop = kind === 'jump' || kind === 'leap', sure = hop || kind === 'ouch' || kind === 'yawn';
      if (now - (last[kind] ?? -99) < h[1] || now - any < (hop ? 0.35 : kind === 'ouch' ? 0.3 : 1.4) || R() > h[0] / (sure ? 1 : 1 + tired * 0.55)) return 0;
      last[kind] = any = now; tired += hop ? 0.35 : 1; return h[2] * (0.8 + 0.2 * R()) / (1 + tired * (hop ? 0.05 : 0.08));
    },
  };
}

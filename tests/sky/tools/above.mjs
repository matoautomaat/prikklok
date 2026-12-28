// Does a great spell stand above the rest? Used by fight_sound.cjs --above. In the page: the spell, the other fight sounds, the warnings, the music and
// what comes out of the fight's own limiter are recorded apart, next to what goes to the loudspeaker.
// After the limiters: the limiter of the desk presses spell and blows alike but not the music, so its real push is measured and laid on both; the two last
// ones (audio.js: glue, lim) press everything at one moment alike. "heard": the output at the blow against the output of the three seconds of fight before the spell's first sound.
import { lufs } from './loud.mjs';
export const listen = async () => { // runs in the page
  const { desk } = await import('/sky/combat/sound_level.js'), t = __sky.parts.audio.tap, D = desk(t), C = t.ctx, end = __rec.end; if (!end) throw new Error('the desk was not found');
  __rec.split = {}; __rec.vol = t.sfx.gain.value;
  for (const [k, l] of Object.entries({ great: [D.great], fight: [D.hit, D.you, D.small, D.giant], warn: [D.warn], music: [t.mus], end: [end] })) { const n = new AudioWorkletNode(C, 'ear', { numberOfOutputs: 1 }), o = __rec.split[k] = []; n.port.onmessage = e => { if (__rec.on) o.push([e.data[0], e.data[1].map((v, i) => (v + e.data[2][i]) / 2)]); }; for (const g of l) __rec.link.call(g, n); __rec.link.call(n, C.destination); }
};
export const fetchAll = () => { // runs in the page
  const r = __rec.ready, S = { ...__rec.split, out: __rec.chunks.map(q => [q[0], q[1].map((v, i) => (v + q[2][i]) / 2)]) }, all = Object.values(S).filter(l => l.length).flatMap(l => [l[0][0], l.at(-1)[0]]), from = all.reduce((a, b) => Math.min(a, b), 1e9), to = all.reduce((a, b) => Math.max(a, b), 0), n = Math.ceil((to - from) * r) + 256, o = {};
  for (const q in S) { const f = new Float32Array(n); for (const [t, d] of S[q]) f.set(d, Math.round((t - from) * r)); const u = new Uint8Array(f.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); o[q] = btoa(s); }
  return { r, o, vol: __rec.vol, marks: __rec.marks.map(m => m - from), starts: __rec.starts.map(q => [q.at - from, q.long, q.who]) };
};
export function report(id, W, deep) {
  const X = {}, step = Math.round(W.r * .05); for (const q in W.o) { const u = Buffer.from(W.o[q], 'base64'); X[q] = lufs.weigh(new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), W.r); }
  const sum = new Float64Array(X.great.length); for (let i = 0; i < sum.length; i++) sum[i] = X.great[i] + X.fight[i] + X.warn[i]; X.sum = sum;
  const n = sum.length / step | 0, pow = (q, i, w = 6) => { let e = 0; const a = Math.max(0, i * step), b = Math.min(sum.length, a + w * step); for (let j = a; j < b; j++) e += X[q][j] ** 2; return e / Math.max(1, b - a); }, dB = v => 10 * Math.log10(v + 1e-12), f = v => dB(v).toFixed(1).padStart(7), res = [];
  W.marks.forEach((m, c) => {
    const a = Math.max(0, Math.floor(m / .05) - 4), b = Math.min(n - 6, Math.floor((W.marks[c + 1] ?? 1e9) / .05) - 6); let top = a; for (let i = a; i < b; i++) if (pow('great', i) > pow('great', top)) top = i;
    let quiet = top; while (quiet > 0 && Array.from({ length: 12 }, (_, i) => quiet - i).some(i => i >= 0 && pow('great', i, 1) > 1e-6)) quiet--; // before its first sound
    const push = Math.min(.49, pow('end', top) / (pow('sum', top) + 1e-15)) * W.vol ** 2, g = pow('great', top) * push, o = pow('fight', top) * push + pow('music', top), was = pow('out', Math.max(0, quiet - 60), Math.min(60, Math.max(6, quiet))), before = 10 * Math.log10(pow('great', top) * .49 * W.vol ** 2 / (pow('fight', top) * .49 * W.vol ** 2 + pow('music', top)));
    const q = { gap: dB(g) - dB(o), before, all: dB(g) - dB(o + pow('warn', top) * push), heard: dB(pow('out', top)) - dB(was) }; res.push(q);
    console.log(`${id} cast ${c + 1}: ${q.gap.toFixed(1).padStart(5)} dB above fight and music after the limiters (${before.toFixed(1)} before) · with the warnings too ${q.all.toFixed(1)} · heard ${q.heard.toFixed(1)} louder than the fight before · output ${f(pow('out', top))} · limiter ${(dB(push) - dB(.49 * W.vol ** 2)).toFixed(1)} · at ${(top * .05 - m).toFixed(2)} s`);
    if (deep) { console.log('  others at the blow:', W.starts.filter(s => Math.abs(s[0] - top * .05) < .3 && !/spells\.js:.*sound_(more|spell)/.test(s[2])).map(s => `${(s[0] - top * .05).toFixed(2)} ${s[2]} ${s[1]}`).join(' | ')); console.log('   from   spell  fight  music   warn'); for (let i = Math.max(a, top - 60); i < Math.min(b, top + 30); i += 5) console.log(((i - top) * .05).toFixed(2).padStart(7), ['great', 'fight', 'music', 'warn'].map(k => f(pow(k, i, 5))).join('')); }
  });
  console.log(`${id}: lowest ${Math.min(...res.map(q => q.gap)).toFixed(1)} dB of ${res.length}, middle ${res.map(q => q.gap).sort((x, y) => x - y)[res.length >> 1].toFixed(1)}`);
}

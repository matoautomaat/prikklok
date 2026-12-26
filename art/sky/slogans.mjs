// A great spell without words of its own: everybody calls his own short slogan. Copies the frames of `go` to the end of web/sky/assets/say/<who>.mp3, byte for byte
// (nothing is encoded again), and writes the place in web/sky/echo/say_lines.js. Run once: node art/sky/slogans.mjs 59, then node art/sky/files.mjs. Needs ffmpeg, only to check.
import { execFileSync as sh } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { LINES } from '../../web/sky/echo/say_lines.js';
const at = p => new URL('../../web/sky/' + p, import.meta.url).pathname, key = 'u' + Number(process.argv[2]), RATE = [44100, 48000, 32000], KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
if (!/^u[1-9]\d?$/.test(key)) throw new Error('which spell?');
function frames(b) { // MPEG 1 layer 3
  const out = []; let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0;
  while (i + 4 <= b.length) { if (b[i] !== 255 || (b[i + 1] & 0xfe) !== 0xfa) throw new Error('no frame at ' + i); const hz = RATE[b[i + 2] >> 2 & 3], n = Math.floor(144000 * KBPS[b[i + 2] >> 4] / hz) + (b[i + 2] >> 1 & 1); out.push({ i, n, long: 1152 / hz }); i += n; }
  return out;
}
const sound = b => { const o = sh('ffmpeg', ['-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], { input: b, maxBuffer: 1e9 }); return new Float32Array(o.buffer, o.byteOffset, o.length >> 2); };
let text = readFileSync(at('echo/say_lines.js'), 'utf8');
for (const who of Object.keys(LINES)) {
  const L = LINES[who]; if (!L.go || L[key]) continue; const f = at(`assets/say/${who}.mp3`), old = readFileSync(f), F = frames(old), info = /Xing|Info/.test(old.toString('latin1', F[0].i, F[0].i + F[0].n)) ? 1 : 0;
  const upTo = Math.min(F.length, info + Math.ceil((L.go[0] + L.go[1] + .12) / F[0].long)), copy = old.subarray(F[info].i, F[upTo - 1].i + F[upTo - 1].n), all = Buffer.concat([old, copy]);
  const a = sound(old), b = sound(all), go = Math.round(L.go[0] * 44100), n = Math.round(L.go[1] * 44100); let best = 0, where = 0; // where it really came to stand
  for (let q = a.length - 3000; q < a.length + 9000; q++) { let s = 0, x = 0, y = 0; for (let i = 0; i < n; i += 97) { const u = a[go + i], v = b[q + i] || 0; s += u * v; x += u * u; y += v * v; } const c = s / Math.sqrt(x * y || 1); if (c > best) { best = c; where = q; } }
  let off = 0; for (let i = 0; i < a.length - 2400; i++) off = Math.max(off, Math.abs(a[i] - b[i])); if (best < .999 || off > .001 || all.length >= 340000) throw new Error([who, best, off, all.length].join(' '));
  writeFileSync(f, all); const from = +(where / 44100).toFixed(3); text = text.replace(new RegExp(`(  ${who}: \\{.*?)( \\},)`), `$1, ${key}: [${from}, ${L.go[1]}]$2`); console.log(who, from, L.go[1], all.length, 'the same as go:', best.toFixed(5));
}
writeFileSync(at('echo/say_lines.js'), text.replace('u57 (Hound of the Deep) and u58 (Thunder Wyrm) have', 'u57 (Hound of the Deep), u58 (Thunder Wyrm) and u59 (Iron Courier) have'));

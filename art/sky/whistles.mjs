// The line of every hero for 59 Iron Courier: no words, a whistle with two fingers, each its own little tune. Worked out from a formula, laid behind the lines that
// are there already (web/sky/assets/say/<who>.mp3); those are copied as they are. Needs ffmpeg. Run once: node art/sky/whistles.mjs, then node art/sky/files.mjs
import { execFileSync as sh } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINES } from '../../web/sky/echo/say_lines.js';
import { grain } from '../../web/sky/combat/sound_spells.js';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), HZ = 44100, { sin, PI, min, max, abs } = Math, D = mkdtempSync(join(tmpdir(), 'whistle-'));
// [seconds, from Hz, to Hz, bend] a piece; between two pieces the breath stops for a moment
const TUNES = { lan: [[.16, 1750, 2500, 0], [.4, 2300, 2050, 420]], asami: [[.12, 2350, 2350, 0], [.12, 2350, 2350, 0], [.38, 2800, 2250, 160]], xin: [[.5, 1500, 2750, -260]], bo: [[.2, 1250, 1250, 60], [.45, 1650, 1150, 260]], masker: [[.62, 1050, 1420, 330]] };
const decode = f => { const b = sh('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(HZ), '-'], { maxBuffer: 1e9 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
function whistle(tune, seed) {
  const o = [], r = grain(seed); let p = 0, a = 0, b = 0; for (let i = 0; i < HZ * .1; i++) o.push(0);
  for (const [long, f0, f1, bend] of tune) { const n = long * HZ | 0; for (let i = 0; i < n; i++) { const u = i / n, f = f0 + (f1 - f0) * u * u * (3 - 2 * u) + bend * sin(PI * u) + 9 * sin(2 * PI * 6 * i / HZ) * u; p += f / HZ; const z = r(); a += (z - a) * .5; b += (a - b) * .25; const e = min(1, u * long / .018) * min(1, (1 - u) * long / .05); o.push(e * (.62 * sin(2 * PI * p) + .05 * sin(4 * PI * p) + .1 * (a - b))); } for (let i = 0; i < HZ * .035; i++) o.push(0); }
  for (let i = 0; i < HZ * .06; i++) o.push(0); return Float32Array.from(o);
}
let text = readFileSync(join(ROOT, 'web/sky/echo/say_lines.js'), 'utf8'), n = 0;
for (const [who, tune] of Object.entries(TUNES)) {
  if (LINES[who].u59) { console.log(who, 'has it already'); continue; } const f = join(ROOT, 'web/sky/assets/say', who + '.mp3'), before = decode(f), w = whistle(tune, 5900 + n++), raw = join(D, who + '.raw'), piece = join(D, who + '_w.mp3'), all = join(D, who + '.mp3'), list = join(D, who + '.txt');
  writeFileSync(raw, Buffer.from(w.buffer)); sh('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(HZ), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '56k', piece]); writeFileSync(list, `file '${f}'\nfile '${piece}'\n`); sh('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', all]);
  const after = decode(all); let off = 0; for (let i = 0; i < before.length - HZ * .1; i++) off = max(off, abs(after[i] - before[i])); if (off > .002) throw new Error(who + ': the old lines changed ' + off);
  let from = before.length - HZ * .05 | 0, till = after.length - 1; while (abs(after[from]) < .02) from++; while (abs(after[till]) < .01) till--; const a = +(from / HZ - .02).toFixed(3), d = +((till - from) / HZ + .05).toFixed(3);
  copyFileSync(all, f); text = text.replace(new RegExp(`(  ${who}: \\{.*?)( \\},)`), `$1, u59: [${a}, ${d}]$2`); console.log(who, a, d, 'old lines within', off.toFixed(5));
}
writeFileSync(join(ROOT, 'web/sky/echo/say_lines.js'), text);

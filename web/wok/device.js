// WOK WARS: how strong is this device? Measured once, before anything is
// loaded, so a good computer gets the rich picture and a phone never has to
// carry it. What we learn while playing (too slow after all) is remembered too.
const KEY = 'prikklok.wok.device', TIERS = ['low', 'medium', 'high'];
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
  if (touch) return sums > 420 * need && memory >= 4 ? 'medium' : 'low';
  return sums > 700 * need ? 'high' : sums > 110 ? 'medium' : 'low';
}

export function deviceTier(touch) {
  const d = read(); if (d.v === 1 && TIERS.includes(d.tier) && Date.now() - d.at < 14 * 864e5) return d.tier; // every two weeks again
  let sums = 0; try { sums = strength(); } catch { /* the safe choice below */ }
  const tier = chooseTier(sums, { touch, memory: navigator.deviceMemory || 8, pixels: innerWidth * innerHeight * Math.min(2, devicePixelRatio || 1) ** 2 });
  write({ v: 1, tier, sums: Math.round(sums), at: Date.now() }); return tier;
}
// it turned out too heavy while playing: one step simpler, also next time
export function lowerTier(tier) { const t = TIERS[Math.max(0, TIERS.indexOf(tier) - 1)]; write({ ...read(), v: 1, tier: t, at: Date.now() }); return t; }

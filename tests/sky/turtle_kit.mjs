// for the tests of the turtles: reads a pack the way pieces.js does, and gives the turtles a stage without a graphics card
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

export const file = p => new URL('../../web/sky/assets/' + p, import.meta.url);
export function pack(name) {
  const b = gunzipSync(readFileSync(file(name + '.pack'))), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), S = j.bufferViews.map(q => b.subarray(28 + n + q.byteOffset, 28 + n + q.byteOffset + q.byteLength)), o = [0, 0, 0, 0, 0], out = {}, zz = q => (q >>> 1) ^ -(q & 1);
  const twos = (s, at, n, k, d) => { const a = new Float32Array(n * k); for (let c = 0; c < k; c++) { let v = 0; const lo = at + c * 2 * n; for (let i = 0; i < n; i++) a[i * k + c] = (v += zz(s[lo + i] | s[lo + n + i] << 8)) / d[c]; } return a; };
  for (const [name, l] of Object.entries(j.nodes[0].extras.pieces)) out[name] = l.map(([kind, n, m]) => {
    const N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint16Array(m), g = new THREE.BufferGeometry(); let hi = 0; for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0; i < n; i++) { v = (v + S[1][o[1] + c * n + i]) << 24 >> 24; N[i * 3 + c] = v / 127; } } for (let i = 0; i < n * 3; i++) C[i] = Math.pow(Math.min(48, S[3][o[3] + i]) / 48, 2.2); for (let i = 0; i < m; i++) { const q = S[4][o[4] + i] | S[4][o[4] + m + i] << 8; I[i] = hi - q; if (!q) hi++; }
    const f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); f('position', twos(S[0], o[0], n, 3, [1024, 1024, 1024]), 3); f('normal', N, 3); f('uv', twos(S[2], o[2], n, 2, [2048, 4096]), 2); f('color', C, 3); g.setIndex(new THREE.BufferAttribute(I, 1)); o[0] += n * 6; o[1] += n * 3; o[2] += n * 4; o[3] += n * 3; o[4] += m * 2; return { name: kind, kind, geometry: g };
  });
  return out;
}
export const tris = l => (l || []).reduce((s, p) => s + p.geometry.index.count / 3, 0);
export function stage(tier = 'medium') {
  const parts = {}, U = new Proxy({}, { get: (o, k) => (o[k] ||= { value: k === 'fogN' ? new THREE.Vector4(60, 900, 0, 0) : 0 }) }), sunk = [], toon = o => { const m = new THREE.MeshLambertMaterial(); m.kind = o.kind; if (o.map) m.map = o.map; m.vertexColors = !!o.vertexColors; return m; };
  const look = { tier, toon, outline() {}, sink: k => sunk.push(k), U, glsl: { pars: '', uniforms: {}, end: '' } }, pieces = { add: async n => { Object.assign(parts, pack(n)); }, has: n => !!parts[n], parts: n => parts[n] || [] };
  return { look, pieces, parts, sunk, maps: [new THREE.Texture(), tier === 'high' ? new THREE.Texture() : null, tier === 'low' ? null : new THREE.Texture()] };
}
// where every n-th point of a bending skin is now, in the world
export function points(mesh, n = 1) { const v = new THREE.Vector3(), l = []; for (let i = 0; i < mesh.geometry.attributes.position.count; i += n) { mesh.getVertexPosition(i, v); l.push(v.clone().applyMatrix4(mesh.matrixWorld)); } return l; }

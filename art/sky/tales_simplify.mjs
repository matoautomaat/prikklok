// Fewer triangles with the seams of the picture kept (npm: meshoptimizer; give its folder in MESHOPT). Used by tales3d.py: reads one json from stdin, writes one.
import { readFileSync } from 'node:fs';
const { MeshoptSimplifier: S } = await import((process.env.MESHOPT || 'meshoptimizer') + '/index.js'); await S.ready;
const { V, A, F, lock, targets, loose } = JSON.parse(readFileSync(0)), v = new Float32Array(V.flat()), a = new Float32Array(A.flat()), n = A[0].length, f = new Uint32Array(F.flat());
console.log(JSON.stringify(targets.map(([t, e]) => [...S.simplifyWithAttributes(f, v, 3, a, n, loose ? [.3, .3, .3, 9, 9] : [.4, .4, .4, 1.2, 1.2], new Uint8Array(lock), t * 3, e, loose ? ['Permissive'] : [])[0]])));

// Fewer triangles for the head of the storm dragon, the seams of its picture kept (npm: meshoptimizer; its folder in MESHOPT). Used by thunder_wyrm.py: one json in, one out.
import { readFileSync } from 'node:fs';
const { MeshoptSimplifier: S } = await import((process.env.MESHOPT || 'meshoptimizer') + '/index.js'); await S.ready;
const { V, A, F, lock, count, error } = JSON.parse(readFileSync(0));
console.log(JSON.stringify([...S.simplifyWithAttributes(new Uint32Array(F.flat()), new Float32Array(V.flat()), 3, new Float32Array(A.flat()), A[0].length, [.25, .25, .25, .9, .9], new Uint8Array(lock), count * 3, error, ['Permissive'])[0]]));
